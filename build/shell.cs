using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;

static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        try
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string dataDir = Path.Combine(baseDir, "ThreeGrubs-data");
            string binDir = Path.Combine(dataDir, "bin");
            Directory.CreateDirectory(binDir);

            string exe = Path.Combine(binDir, "ThreeGrubs.exe");
            using (Stream s = Assembly.GetExecutingAssembly().GetManifestResourceStream("Game.payload"))
            {
                if (s == null) throw new InvalidOperationException("payload missing");
                using (var ds = new DeflateStream(s, CompressionMode.Decompress))
                using (var fs = File.Create(exe))
                {
                    ds.CopyTo(fs);
                }
            }

            var psi = new ProcessStartInfo(exe);
            psi.UseShellExecute = false;
            psi.Arguments = "--data-dir=\"" + dataDir + "\"" + (args.Length > 0 ? " " + string.Join(" ", args) : "");
            Process.Start(psi);
        }
        catch (Exception ex)
        {
            MessageBox.Show("Launch failed: " + ex.Message, "ThreeGrubs Shell");
        }
    }
}
