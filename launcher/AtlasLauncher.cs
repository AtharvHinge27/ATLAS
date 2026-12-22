using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

namespace AtlasLauncher
{
    internal static class Program
    {
        private const string Host = "127.0.0.1";
        private const int Port = 4173;

        [STAThread]
        private static void Main()
        {
            try
            {
                string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
                string serverScript = Path.Combine(baseDir, "launcher", "server.mjs");
                string distIndex = Path.Combine(baseDir, "dist", "index.html");

                if (!File.Exists(serverScript) || !File.Exists(distIndex))
                {
                    MessageBox.Show(
                        "ATLAS build files were not found in:\n" + baseDir + "\n\nRun 'npm run build' in d:\\ATLAS first.",
                        "ATLAS Launcher",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                if (!IsPortOpen(Host, Port))
                {
                    string nodeExe = FindNodeExecutable();
                    if (string.IsNullOrEmpty(nodeExe))
                    {
                        MessageBox.Show(
                            "Node.js was not found on this machine. Please install Node.js to launch ATLAS.",
                            "ATLAS Launcher",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return;
                    }

                    var serverPsi = new ProcessStartInfo
                    {
                        FileName = nodeExe,
                        Arguments = "\"" + serverScript + "\"",
                        WorkingDirectory = baseDir,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };
                    Process.Start(serverPsi);

                    // Wait up to 4 seconds for server readiness
                    for (int i = 0; i < 40; i++)
                    {
                        if (IsPortOpen(Host, Port)) break;
                        Thread.Sleep(100);
                    }
                }

                string appUrl = "http://" + Host + ":" + Port + "/";
                string browserExe = FindAppBrowser();

                if (!string.IsNullOrEmpty(browserExe))
                {
                    string profileDir = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "ATLAS",
                        "WebAppProfile"
                    );
                    Directory.CreateDirectory(profileDir);

                    var browserPsi = new ProcessStartInfo
                    {
                        FileName = browserExe,
                        Arguments = "--app=" + appUrl +
                                    " --user-data-dir=\"" + profileDir + "\"" +
                                    " --no-first-run --no-default-browser-check",
                        UseShellExecute = false
                    };
                    Process.Start(browserPsi);
                }
                else
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = appUrl,
                        UseShellExecute = true
                    });
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Unable to launch ATLAS:\n" + ex.Message,
                    "ATLAS Launcher",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static bool IsPortOpen(string host, int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var result = client.BeginConnect(host, port, null, null);
                    bool success = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(150));
                    if (!success) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch
            {
                return false;
            }
        }

        private static string FindNodeExecutable()
        {
            string[] candidates =
            {
                @"C:\Program Files\nodejs\node.exe",
                @"C:\Program Files (x86)\nodejs\node.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Programs\nodejs\node.exe")
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c)) return c;
            }

            string pathEnv = Environment.GetEnvironmentVariable("PATH") ?? string.Empty;
            foreach (string dir in pathEnv.Split(';'))
            {
                try
                {
                    string p = Path.Combine(dir.Trim(), "node.exe");
                    if (File.Exists(p)) return p;
                }
                catch { }
            }
            return null;
        }

        private static string FindAppBrowser()
        {
            string[] candidates =
            {
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe")
            };
            foreach (string c in candidates)
            {
                if (File.Exists(c)) return c;
            }
            return null;
        }
    }
}
