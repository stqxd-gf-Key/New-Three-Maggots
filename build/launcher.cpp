// ThreeGrubs native launcher (C++17, Win32 + WebView2)
// Embeds game files as RCDATA, extracts to <exe>\ThreeGrubs-data\app,
// then hosts the game in its own Win32 window via WebView2 (no Edge app window).
#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <wrl.h>
#include <WebView2.h>
#include <filesystem>
#include <fstream>
#include <string>
#include <vector>
#include <algorithm>
#include <cctype>
#include <cstring>
#include <stdexcept>
#include <iterator>
#include "cpp_files.h"

#pragma comment(lib, "user32.lib")
#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "ole32.lib")
#pragma comment(lib, "oleaut32.lib")
#pragma comment(lib, "advapi32.lib")
#pragma comment(lib, "shlwapi.lib")

namespace fs = std::filesystem;
using namespace Microsoft::WRL;

static const wchar_t* kClassName = L"ThreeGrubsNativeWindow";

static std::wstring ExePath() {
    std::vector<wchar_t> buf(32768);
    DWORD n = GetModuleFileNameW(nullptr, buf.data(), (DWORD)buf.size());
    if (n == 0 || n >= buf.size()) return L"";
    return std::wstring(buf.data(), n);
}

static fs::path ExeDir() {
    std::wstring p = ExePath();
    return p.empty() ? fs::current_path() : fs::path(p).parent_path();
}

static std::wstring Env(const wchar_t* name) {
    DWORD n = GetEnvironmentVariableW(name, nullptr, 0);
    if (!n) return L"";
    std::vector<wchar_t> buf(n);
    GetEnvironmentVariableW(name, buf.data(), n);
    return std::wstring(buf.data());
}

static std::wstring KnownFolder(REFKNOWNFOLDERID id) {
    PWSTR p = nullptr;
    if (FAILED(SHGetKnownFolderPath(id, 0, nullptr, &p)) || !p) return L"";
    std::wstring s(p);
    CoTaskMemFree(p);
    return s;
}

static std::string WideToUtf8(const std::wstring& s) {
    if (s.empty()) return "";
    int n = WideCharToMultiByte(CP_UTF8, 0, s.c_str(), (int)s.size(), nullptr, 0, nullptr, nullptr);
    std::string out(n, 0);
    WideCharToMultiByte(CP_UTF8, 0, s.c_str(), (int)s.size(), out.data(), n, nullptr, nullptr);
    return out;
}

static std::wstring Utf8ToWide(const std::string& s) {
    if (s.empty()) return L"";
    int n = MultiByteToWideChar(CP_UTF8, 0, s.c_str(), (int)s.size(), nullptr, 0);
    std::wstring out(n, 0);
    MultiByteToWideChar(CP_UTF8, 0, s.c_str(), (int)s.size(), out.data(), n);
    return out;
}

static std::wstring TrimQuotes(std::wstring s) {
    while (!s.empty() && (s.front() == L'"' || s.front() == L'\'')) s.erase(s.begin());
    while (!s.empty() && (s.back() == L'"' || s.back() == L'\'')) s.pop_back();
    return s;
}

static bool CanWrite(const fs::path& dir) {
    std::error_code ec;
    fs::create_directories(dir, ec);
    fs::path probe = dir / L".threegrubs-write-test";
    std::ofstream f(probe, std::ios::binary);
    if (!f) return false;
    f.close();
    fs::remove(probe, ec);
    return true;
}

static std::wstring ReadText(const fs::path& p) {
    std::ifstream f(p, std::ios::binary);
    if (!f) return L"";
    std::string s((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
    std::string t;
    for (char c : s) if (!std::isspace((unsigned char)c)) t.push_back(c);
    return Utf8ToWide(t);
}

static void WriteText(const fs::path& p, const std::wstring& text) {
    std::ofstream f(p, std::ios::binary | std::ios::trunc);
    std::string s = WideToUtf8(text);
    f.write(s.data(), (std::streamsize)s.size());
}

static void CopyDir(const fs::path& src, const fs::path& dst) {
    std::error_code ec;
    fs::copy(src, dst, fs::copy_options::recursive | fs::copy_options::overwrite_existing, ec);
}

static bool HasWebStorage(const fs::path& profile);

static void MigrateLegacy(const fs::path& dataDir) {
    std::wstring local = KnownFolder(FOLDERID_LocalAppData);
    if (local.empty()) return;
    fs::path legacy = fs::path(local) / L"ThreeGrubs";
    std::error_code ec;
    if (!fs::exists(legacy, ec)) return;
    if (fs::weakly_canonical(dataDir, ec) == fs::weakly_canonical(legacy, ec)) return;
    if (HasWebStorage(dataDir / L"profile")) return;
    CopyDir(legacy, dataDir);
}

static void WriteFileUtf8(const fs::path& p, const std::string& s);

static std::string B64Encode(const std::vector<unsigned char>& in) {
    static const char* tbl = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    std::string out;
    int val = 0, bits = -6;
    for (unsigned char c : in) {
        val = (val << 8) + c;
        bits += 8;
        while (bits >= 0) {
            out.push_back(tbl[(val >> bits) & 63]);
            bits -= 6;
        }
    }
    if (bits > -6) out.push_back(tbl[((val << 8) >> (bits + 8)) & 63]);
    while (out.size() % 4) out.push_back('=');
    return out;
}

// 旧 SDL 原生档只有虫币/行动/撤离/击杀/出战蛆，导入成最小 Web 存档；
// 完整 Web 存档字段由游戏启动时补默认值。
static bool HasWebStorage(const fs::path& profile) {
    auto check = [](const fs::path& p) {
        std::error_code ec;
        return fs::exists(p / L"leveldb", ec) && !fs::is_empty(p / L"leveldb", ec);
    };
    return check(profile / L"Default" / L"Local Storage") ||
        check(profile / L"EBWebView" / L"Default" / L"Local Storage");
}

static void ImportNativeSave(const fs::path& dataDir, const fs::path& profile) {
    fs::path bridge = dataDir / L"save.bridge";
    fs::path native = dataDir / L"native-save.dat";
    std::error_code ec;
    if (fs::exists(native, ec) == false) return;
    if (HasWebStorage(profile)) return;
    if (fs::exists(bridge, ec) && fs::file_size(bridge, ec) > 16) {
        std::ifstream bf(bridge, std::ios::binary);
        char head[6] = {};
        bf.read(head, 6);
        if (std::string(head, 6) == "GRUB2:") return;
    }
    std::ifstream f(native, std::ios::binary);
    if (!f) return;
    std::vector<unsigned char> b((std::istreambuf_iterator<char>(f)), {});
    if (b.size() < 6 + 8 + 4 * 4) return;
    const char nkey[] = "ThreeGrubsSDL|2026|save";
    for (size_t i = 0; i < b.size(); i++) b[i] ^= (unsigned char)nkey[i % (sizeof(nkey) - 1)];
    if (std::string((char*)b.data(), 6) != "GRUB2N") return;
    size_t p = 6;
    long long credits = 0;
    int raids = 0, extracts = 0, kills = 0, worm = 0;
    memcpy(&credits, b.data() + p, 8); p += 8;
    memcpy(&raids, b.data() + p, 4); p += 4;
    memcpy(&extracts, b.data() + p, 4); p += 4;
    memcpy(&kills, b.data() + p, 4); p += 4;
    memcpy(&worm, b.data() + p, 4);
    credits = credits < 0 ? 0 : (credits > 2199000000LL ? 2199000000LL : credits);
    const char* wormName = worm == 1 ? "yellow" : worm == 2 ? "purple" : "green";
    std::string json = "{\"version\":1,\"economyV2\":true,\"credits\":" + std::to_string(credits) +
        ",\"activeWorm\":\"" + wormName + "\",\"stats\":{\"raids\":" + std::to_string(raids) +
        ",\"extracts\":" + std::to_string(extracts) + ",\"kills\":" + std::to_string(kills) + "}}";
    std::vector<unsigned char> out(json.begin(), json.end());
    const char wkey[] = "ThreeGrubs|2026|local";
    for (size_t i = 0; i < out.size(); i++) out[i] ^= (unsigned char)wkey[i % (sizeof(wkey) - 1)];
    WriteFileUtf8(bridge, "GRUB2:" + B64Encode(out));
}

// 旧的 Edge 应用窗口把 localStorage 放在 profile\Default；
// WebView2 用 profile\EBWebView\Default。把旧存档拷过去，保持等级/虫币。
static void MigrateWebViewStorage(const fs::path& profile) {
    std::error_code ec;
    fs::path oldLS = profile / L"Default" / L"Local Storage";
    fs::path newLS = profile / L"EBWebView" / L"Default" / L"Local Storage";
    if (!fs::exists(oldLS, ec)) return;
    bool newHasLevel = fs::exists(newLS / L"leveldb", ec) && !fs::is_empty(newLS / L"leveldb", ec);
    if (newHasLevel) return;
    fs::remove_all(newLS, ec);
    fs::create_directories(newLS.parent_path(), ec);
    CopyDir(oldLS, newLS);
}

static fs::path ResolveDataDir(const std::vector<std::wstring>& args) {
    for (const auto& a : args) {
        const std::wstring p = L"--data-dir=";
        if (a.rfind(p, 0) == 0) {
            std::wstring v = TrimQuotes(a.substr(p.size()));
            if (!v.empty()) return fs::absolute(v);
        }
    }
    std::wstring env = TrimQuotes(Env(L"THREEGRUBS_DATA"));
    if (!env.empty()) return fs::absolute(env);

    fs::path exeDir = ExeDir();
    fs::path portable = exeDir / L"ThreeGrubs-data";
    std::error_code ec;
    if (fs::exists(portable, ec) || CanWrite(exeDir)) return portable;

    std::wstring local = KnownFolder(FOLDERID_LocalAppData);
    return fs::path(local.empty() ? L"." : local) / L"ThreeGrubs";
}

static void ExtractApp(const fs::path& appDir, const std::wstring& version) {
    std::error_code ec;
    fs::create_directories(appDir, ec);
    for (int i = 0; i < kFileCount; i++) {
        HRSRC res = FindResourceW(nullptr, MAKEINTRESOURCEW(kFiles[i].id), RT_RCDATA);
        if (!res) throw std::runtime_error("embedded resource missing");
        DWORD size = SizeofResource(nullptr, res);
        HGLOBAL h = LoadResource(nullptr, res);
        void* data = h ? LockResource(h) : nullptr;
        if (!data) throw std::runtime_error("cannot load resource");
        fs::path dst = appDir / kFiles[i].path;
        fs::create_directories(dst.parent_path(), ec);
        std::ofstream out(dst, std::ios::binary | std::ios::trunc);
        if (!out) throw std::runtime_error("cannot write game file");
        out.write((const char*)data, (std::streamsize)size);
    }
    WriteText(appDir / L"version.txt", version);
}

static std::wstring FileUrl(const fs::path& p) {
    std::wstring ws = fs::absolute(p).wstring();
    std::replace(ws.begin(), ws.end(), L'\\', L'/');
    std::string u = WideToUtf8(ws);
    std::string enc;
    static const char* hex = "0123456789ABCDEF";
    for (unsigned char c : u) {
        if (std::isalnum(c) || c == '/' || c == ':' || c == '-' || c == '_' || c == '.' || c == '~') {
            enc.push_back((char)c);
        } else {
            enc.push_back('%');
            enc.push_back(hex[c >> 4]);
            enc.push_back(hex[c & 15]);
        }
    }
    return L"file:///" + Utf8ToWide(enc);
}

struct AppState {
    HWND hwnd = nullptr;
    ComPtr<ICoreWebView2Controller> controller;
    ComPtr<ICoreWebView2> webview;
    std::wstring url;
    bool failed = false;
    bool fullscreen = false;
    bool hotkeyRegistered = false;
    RECT windowedRect{};
    LONG_PTR windowedStyle = 0;
};

static void EnterFullscreen(AppState* app) {
    if (!app || !app->hwnd || app->fullscreen) return;
    WINDOWPLACEMENT wp{};
    wp.length = sizeof(wp);
    if (GetWindowPlacement(app->hwnd, &wp)) {
        app->windowedRect = wp.rcNormalPosition;
        if (IsIconic(app->hwnd)) ShowWindow(app->hwnd, SW_RESTORE);
    } else {
        GetWindowRect(app->hwnd, &app->windowedRect);
    }
    app->windowedStyle = GetWindowLongPtrW(app->hwnd, GWL_STYLE);
    HMONITOR mon = MonitorFromWindow(app->hwnd, MONITOR_DEFAULTTONEAREST);
    MONITORINFO mi{};
    mi.cbSize = sizeof(mi);
    GetMonitorInfoW(mon, &mi);
    int x = mi.rcMonitor.left, y = mi.rcMonitor.top;
    int w = mi.rcMonitor.right - mi.rcMonitor.left;
    int h = mi.rcMonitor.bottom - mi.rcMonitor.top;
    SetWindowLongPtrW(app->hwnd, GWL_STYLE, WS_POPUP | WS_VISIBLE);
    SetWindowPos(app->hwnd, HWND_TOP, x, y, w, h, SWP_FRAMECHANGED | SWP_SHOWWINDOW);
    app->fullscreen = true;
    if (app->webview) {
        app->webview->ExecuteScript(L"window.__tgSetFs&&window.__tgSetFs(true)",
            Callback<ICoreWebView2ExecuteScriptCompletedHandler>(
                [](HRESULT, LPCWSTR) -> HRESULT { return S_OK; }).Get());
    }
}

static void ExitFullscreen(AppState* app) {
    if (!app || !app->hwnd || !app->fullscreen) return;
    SetWindowLongPtrW(app->hwnd, GWL_STYLE, app->windowedStyle);
    SetWindowPos(app->hwnd, nullptr, app->windowedRect.left, app->windowedRect.top,
        app->windowedRect.right - app->windowedRect.left,
        app->windowedRect.bottom - app->windowedRect.top,
        SWP_FRAMECHANGED | SWP_NOZORDER | SWP_SHOWWINDOW);
    app->fullscreen = false;
    if (app->webview) {
        app->webview->ExecuteScript(L"window.__tgSetFs&&window.__tgSetFs(false)",
            Callback<ICoreWebView2ExecuteScriptCompletedHandler>(
                [](HRESULT, LPCWSTR) -> HRESULT { return S_OK; }).Get());
    }
}

static void ToggleFullscreen(AppState* app) {
    if (app->fullscreen) ExitFullscreen(app);
    else EnterFullscreen(app);
}

static UINT SystemDpi() {
    HDC dc = GetDC(nullptr);
    UINT dpi = dc ? (UINT)GetDeviceCaps(dc, LOGPIXELSX) : 96;
    if (dc) ReleaseDC(nullptr, dc);
    return dpi < 72 ? 96 : dpi;
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    AppState* app = reinterpret_cast<AppState*>(GetWindowLongPtrW(hwnd, GWLP_USERDATA));
    switch (msg) {
    case WM_CREATE: {
        auto* cs = reinterpret_cast<CREATESTRUCTW*>(lParam);
        SetWindowLongPtrW(hwnd, GWLP_USERDATA, (LONG_PTR)cs->lpCreateParams);
        return 0;
    }
    case WM_SIZE:
        if (app && app->controller) {
            RECT rc;
            GetClientRect(hwnd, &rc);
            app->controller->put_Bounds(rc);
        }
        return 0;
    case WM_ERASEBKGND: {
        HDC dc = (HDC)wParam;
        RECT rc;
        GetClientRect(hwnd, &rc);
        HBRUSH b = CreateSolidBrush(RGB(8, 9, 10));
        FillRect(dc, &rc, b);
        DeleteObject(b);
        return 1;
    }
    case WM_APP + 1:
        if (app && app->failed && IsWindow(hwnd)) {
            MessageBoxW(hwnd, L"无法启动 WebView2 运行时。\n请安装 Microsoft Edge WebView2 Runtime 后重试。",
                L"三个蛆行动", MB_ICONERROR | MB_OK);
            DestroyWindow(hwnd);
        }
        return 0;
    case WM_HOTKEY:
        if (app && wParam == 1) ToggleFullscreen(app);
        return 0;
    case WM_DESTROY:
        UnregisterHotKey(hwnd, 1);
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

static std::string ReadFileUtf8(const fs::path& p) {
    std::ifstream f(p, std::ios::binary);
    if (!f) return "";
    std::string s((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
    return s;
}

static void WriteFileUtf8(const fs::path& p, const std::string& s) {
    std::error_code ec;
    fs::create_directories(p.parent_path(), ec);
    fs::path tmp = p;
    tmp += L".tmp";
    {
        std::ofstream f(tmp, std::ios::binary | std::ios::trunc);
        if (!f) return;
        f.write(s.data(), (std::streamsize)s.size());
    }
    MoveFileExW(tmp.c_str(), p.c_str(), MOVEFILE_REPLACE_EXISTING);
}

static std::wstring JsQuote(const std::wstring& s) {
    std::wstring out;
    for (wchar_t c : s) {
        if (c == L'\\' || c == L'\'') out.push_back(L'\\');
        out.push_back(c);
    }
    return out;
}

static void CreateWebView(AppState* app, const fs::path& profile, const fs::path& dataDir) {
    MigrateWebViewStorage(profile);
    ImportNativeSave(dataDir, profile);
    std::wstring userData = profile.wstring();
    fs::path bridgePath = dataDir / L"save.bridge";
    std::wstring bridge = Utf8ToWide(ReadFileUtf8(bridgePath));
    if (bridge.size() > 2 * 1024 * 1024) bridge.clear();

    std::wstring initJs =
        L"(function(){try{";
    if (!bridge.empty()) {
        initJs += L"localStorage.setItem('three_grubs_save_v1','" + JsQuote(bridge) + L"');";
    }
    initJs += L"}catch(e){}"
        L"window.__tgNativeFs=false;window.__tgSetFs=function(v){window.__tgNativeFs=!!v;try{document.dispatchEvent(new Event('fullscreenchange'));}catch(e){}};"
        L"try{Object.defineProperty(Document.prototype,'fullscreenElement',{configurable:true,get:function(){return window.__tgNativeFs?document.documentElement:null;}});}catch(e){}"
        L"try{Element.prototype.requestFullscreen=function(){try{window.chrome.webview.postMessage('__tg_fs_on');}catch(e){}return Promise.resolve();};Document.prototype.exitFullscreen=function(){try{window.chrome.webview.postMessage('__tg_fs_off');}catch(e){}return Promise.resolve();};}catch(e){}"
        L"function __tgSync(){try{var v=localStorage.getItem('three_grubs_save_v1');"
        L"if(v&&v.length<2097152){window.chrome.webview.postMessage(v);}}catch(e){}}"
        L"__tgSync();setInterval(__tgSync,500);})();";

    auto controllerHandler = Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
        [app, bridgePath, initJs](HRESULT result, ICoreWebView2Controller* controller) -> HRESULT {
            if (FAILED(result) || !controller) {
                app->failed = true;
                PostMessageW(app->hwnd, WM_APP + 1, 0, 0);
                return S_OK;
            }
            app->controller = controller;
            app->controller->get_CoreWebView2(&app->webview);
            ComPtr<ICoreWebView2Settings> settings;
            if (SUCCEEDED(app->webview->get_Settings(&settings)) && settings) {
                settings->put_AreDefaultContextMenusEnabled(FALSE);
                settings->put_AreDevToolsEnabled(FALSE);
                settings->put_IsStatusBarEnabled(FALSE);
            }

            // HTML5 全屏（游戏里的「全屏」按钮）交给原生窗口处理
            EventRegistrationToken fsToken{};
            app->webview->add_ContainsFullScreenElementChanged(
                Callback<ICoreWebView2ContainsFullScreenElementChangedEventHandler>(
                    [app](ICoreWebView2* sender, IUnknown*) -> HRESULT {
                        BOOL full = FALSE;
                        if (SUCCEEDED(sender->get_ContainsFullScreenElement(&full))) {
                            if (full) EnterFullscreen(app);
                            else ExitFullscreen(app);
                        }
                        return S_OK;
                    }).Get(), &fsToken);

            // F11 / Alt+Enter 切换全屏
            EventRegistrationToken keyToken{};
            app->controller->add_AcceleratorKeyPressed(
                Callback<ICoreWebView2AcceleratorKeyPressedEventHandler>(
                    [app](ICoreWebView2Controller*, ICoreWebView2AcceleratorKeyPressedEventArgs* args) -> HRESULT {
                        COREWEBVIEW2_KEY_EVENT_KIND kind;
                        if (SUCCEEDED(args->get_KeyEventKind(&kind)) && kind == COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN) {
                            UINT key = 0;
                            args->get_VirtualKey(&key);
                            bool alt = (GetKeyState(VK_MENU) & 0x8000) != 0;
                            if ((key == VK_F11 && !app->hotkeyRegistered) || (key == VK_RETURN && alt)) {
                                ToggleFullscreen(app);
                                args->put_Handled(TRUE);
                            }
                        }
                        return S_OK;
                    }).Get(), &keyToken);

            app->webview->AddScriptToExecuteOnDocumentCreated(initJs.c_str(),
                Callback<ICoreWebView2AddScriptToExecuteOnDocumentCreatedCompletedHandler>(
                    [](HRESULT, LPCWSTR) -> HRESULT { return S_OK; }).Get());

            EventRegistrationToken token{};
            app->webview->add_WebMessageReceived(
                Callback<ICoreWebView2WebMessageReceivedEventHandler>(
                    [app, bridgePath](ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
                        LPWSTR msg = nullptr;
                        if (SUCCEEDED(args->TryGetWebMessageAsString(&msg)) && msg) {
                            std::wstring s(msg);
                            CoTaskMemFree(msg);
                            if (s == L"__tg_fs_on") { EnterFullscreen(app); return S_OK; }
                            if (s == L"__tg_fs_off") { ExitFullscreen(app); return S_OK; }
                            if (s.rfind(L"GRUB2:", 0) == 0 && s.size() < 2 * 1024 * 1024) {
                                static std::wstring last;
                                if (s != last) {
                                    last = s;
                                    WriteFileUtf8(bridgePath, WideToUtf8(s));
                                }
                            }
                        }
                        return S_OK;
                    }).Get(), &token);

            RECT rc;
            GetClientRect(app->hwnd, &rc);
            app->controller->put_Bounds(rc);
            app->webview->Navigate(app->url.c_str());
            return S_OK;
        });

    auto envHandler = Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
        [app, controllerHandler](HRESULT result, ICoreWebView2Environment* env) -> HRESULT {
            if (FAILED(result) || !env) {
                app->failed = true;
                PostMessageW(app->hwnd, WM_APP + 1, 0, 0);
                return S_OK;
            }
            env->CreateCoreWebView2Controller(app->hwnd, controllerHandler.Get());
            return S_OK;
        });

    HRESULT hr = CreateCoreWebView2EnvironmentWithOptions(nullptr, userData.c_str(), nullptr, envHandler.Get());
    if (FAILED(hr)) {
        app->failed = true;
        MessageBoxW(app->hwnd, L"无法创建 WebView2 环境。\n请安装 Microsoft Edge WebView2 Runtime。",
            L"三个蛆行动", MB_ICONERROR | MB_OK);
    }
}

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE, PWSTR, int) {
    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);

    int argc = 0;
    LPWSTR* argv = CommandLineToArgvW(GetCommandLineW(), &argc);
    std::vector<std::wstring> args;
    for (int i = 1; i < argc; i++) args.emplace_back(argv[i]);
    if (argv) LocalFree(argv);

    bool extractOnly = false, fullscreen = false;
    for (const auto& a : args) {
        if (a == L"--extract-only" || a == L"--selftest") extractOnly = true;
        if (a == L"--fullscreen" || a == L"-f") fullscreen = true;
    }

    try {
        fs::path dataDir = ResolveDataDir(args);
        fs::path appDir = dataDir / L"app";
        fs::path profile = dataDir / L"profile";

        MigrateLegacy(dataDir);
        std::error_code ec;
        fs::create_directories(dataDir, ec);

        std::wstring ver = ReadText(appDir / L"version.txt");
        if (ver != kVersion) ExtractApp(appDir, kVersion);

        if (extractOnly) {
            std::vector<wchar_t> tmp(32768);
            DWORD n = GetTempPathW((DWORD)tmp.size(), tmp.data());
            fs::path marker = fs::path(std::wstring(tmp.data(), n)) / L"threegrubs-extract.txt";
            WriteText(marker, dataDir.wstring());
            return 0;
        }

        fs::path index = appDir / L"index.html";
        if (!fs::exists(index, ec)) throw std::runtime_error("index.html missing");
        fs::create_directories(profile, ec);

        WNDCLASSEXW wc{};
        wc.cbSize = sizeof(wc);
        wc.style = CS_HREDRAW | CS_VREDRAW;
        wc.lpfnWndProc = WndProc;
        wc.hInstance = hInstance;
        wc.hIcon = LoadIconW(hInstance, MAKEINTRESOURCEW(1));
        wc.hIconSm = wc.hIcon;
        wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
        wc.hbrBackground = CreateSolidBrush(RGB(8, 9, 10));
        wc.lpszClassName = kClassName;
        RegisterClassExW(&wc);

        AppState app;
        app.url = FileUrl(index);

        int sw = GetSystemMetrics(SM_CXSCREEN);
        int sh = GetSystemMetrics(SM_CYSCREEN);
        RECT work{};
        SystemParametersInfoW(SPI_GETWORKAREA, 0, &work, 0);
        int workW = work.right - work.left, workH = work.bottom - work.top;
        UINT dpi = SystemDpi();
        DWORD style = WS_OVERLAPPEDWINDOW;
        int w = MulDiv(1440, dpi, 96);
        int h = MulDiv(900, dpi, 96);
        if (w > workW) w = workW;
        if (h > workH) h = workH;
        RECT rc{0, 0, w, h};
        AdjustWindowRectEx(&rc, style, FALSE, 0);
        int ww = rc.right - rc.left, wh = rc.bottom - rc.top;
        if (ww > workW) ww = workW;
        if (wh > workH) wh = workH;
        int x = work.left + (workW - ww) / 2;
        int y = work.top + (workH - wh) / 2;

        app.hwnd = CreateWindowExW(0, kClassName, L"三个蛆行动 · OPERATION THREE GRUBS",
            style, x, y, ww, wh, nullptr, nullptr, hInstance, &app);
        if (!app.hwnd) throw std::runtime_error("cannot create window");

        ShowWindow(app.hwnd, SW_SHOWNORMAL);
        app.hotkeyRegistered = RegisterHotKey(app.hwnd, 1, MOD_NOREPEAT, VK_F11) != 0;
        if (fullscreen) EnterFullscreen(&app);
        UpdateWindow(app.hwnd);
        CreateWebView(&app, profile, dataDir);

        MSG msg;
        while (GetMessageW(&msg, nullptr, 0, 0)) {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
        app.controller.Reset();
        app.webview.Reset();
    } catch (const std::exception& e) {
        std::wstring msg = L"启动失败：\n";
        msg += Utf8ToWide(e.what());
        MessageBoxW(nullptr, msg.c_str(), L"三个蛆行动", MB_ICONERROR | MB_OK);
    }
    CoUninitialize();
    return 0;
}
