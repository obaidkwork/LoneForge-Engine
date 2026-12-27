using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Navigation;
using Microsoft.Win32;
using Forms = System.Windows.Forms;
using Shape = System.Windows.Shapes.Path;

internal sealed class Setup
{
    private const string App = "LoneForge Engine";
    private const string EngineExe = App + ".exe";
    internal const string RegistryKey = @"Software\ed2dce47-7391-5be7-918a-a2e3e50368d9";
    private const int LaunchFromOriginalAccount = 20;
    private readonly Window window;
    private readonly bool machineChild;
    private readonly bool elevated;
    private readonly string temp;
    private readonly string imagePath;
    private bool machine;
    private bool busy;
    private string installed;
    private int step;
    private bool suppressScopeEvents;
    private FontFamily light;
    private FontFamily bold;
    private readonly Brush amber, amberSelection, amberEdge;
    private readonly Brush muted = new SolidColorBrush(Color.FromRgb(196,190,183));
    private static Assembly Assets { get { return Assembly.GetExecutingAssembly(); } }

    [STAThread]
    private static int Main(string[] args)
    {
        try
        {
            if (args.Length > 1 || (args.Length == 1 && args[0] != "--machine-wizard"))
                throw new InvalidOperationException("Open Setup directly to install LoneForge Engine.");
            var app = new Application();
            var setup = new Setup(args.Length == 1);
            int result = app.Run(setup.window);
            return result == 0 && setup.installed == null && setup.machineChild ? 1 : result;
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, "LoneForge Engine Setup", MessageBoxButton.OK, MessageBoxImage.Error);
            return 1;
        }
    }

    private Setup(bool runMachine)
    {

        using (var identity = WindowsIdentity.GetCurrent())
            elevated = new WindowsPrincipal(identity).IsInRole(WindowsBuiltInRole.Administrator);
        if (runMachine && !elevated)
            throw new InvalidOperationException("Windows has not approved the machine-wide install.");
        machine = runMachine;
        machineChild = runMachine;
        imagePath = Assets.Location;
        temp = CreatePrivateScratch(elevated);
        using (var source = Resource("Setup.xaml")) window = (Window)XamlReader.Load(source);
        amber = (Brush)window.FindResource("AmberBrush");
        amberSelection = (Brush)window.FindResource("AmberGlassSelection");
        amberEdge = (Brush)window.FindResource("AmberGlassEdge");
        window.Closed += delegate { RemoveScratchFiles(); };
        window.Closing += delegate(object sender, CancelEventArgs e) { e.Cancel = busy; };
        var title = Find<Border>("TitleBar");
        title.MouseLeftButtonDown += delegate(object sender, System.Windows.Input.MouseButtonEventArgs ev) {
            if (ev.ChangedButton == System.Windows.Input.MouseButton.Left)
                try { window.DragMove(); } catch (InvalidOperationException) { }
        };
        Find<Button>("CloseButton").Click += delegate { Cancel(); };
        Find<Button>("CancelButton").Click += delegate { Cancel(); };
        Find<Button>("Back").Click += delegate {
            if (step == 1 && !machineChild) { machine = false; Show(0); }
        };
        Find<Button>("Next").Click += async delegate { await Next(); };
        Find<Button>("Browse").Click += delegate {
            using (var dialog = new Forms.FolderBrowserDialog())
            {
                dialog.Description = "Select the parent folder for LoneForge Engine";
                dialog.ShowNewFolderButton = true;
                dialog.SelectedPath = Find<TextBox>("ParentFolder").Text;
                var owner = new System.Windows.Interop.WindowInteropHelper(window).Handle;
                if (dialog.ShowDialog(new NativeOwner(owner)) == Forms.DialogResult.OK)
                    Find<TextBox>("ParentFolder").Text = dialog.SelectedPath;
            }
        };
        Find<TextBox>("ParentFolder").TextChanged += delegate { UpdatePath(); };
        Find<RadioButton>("Machine").Checked += async delegate {
            if (!suppressScopeEvents && step == 0 && !busy) await SelectMachine();
        };
        Find<Image>("Logo").Source = Bitmap("Logo.png");
        Find<Image>("TitleIcon").Source = Bitmap("Mark.png");
        var icon = Find<Image>("TitleIcon").Source;
        if (icon != null) window.Icon = icon;
        SetGlyph("OwnGlyph", "user.svg");
        SetGlyph("MachineGlyph", "monitor.svg");
        SetGlyph("ShieldGlyph", "shield-check.svg");
        SetGlyph("FolderGlyph", "folder-open.svg");
        SetGlyph("SuccessGlyph", "check-circle.svg");
        LoadFonts();
        if (machineChild) ChooseInitialFolder();
        Show(machineChild ? 1 : 0);
    }

    private sealed class NativeOwner : Forms.IWin32Window
    {
        private readonly IntPtr handle;
        public NativeOwner(IntPtr handle) { this.handle = handle; }
        public IntPtr Handle { get { return handle; } }
    }

    private static Stream Resource(string name)
    {
        var s = Assets.GetManifestResourceStream(name);
        if (s == null) throw new IOException("Setup is missing a required resource.");
        return s;
    }

    private static BitmapSource Bitmap(string name)
    {
        using (var stream = Resource(name))
        {
            var b = new BitmapImage();
            b.BeginInit(); b.CacheOption = BitmapCacheOption.OnLoad; b.StreamSource = stream; b.EndInit(); b.Freeze();
            return b;
        }
    }

    private void SetGlyph(string element, string name)
    {
        using (var reader = System.Xml.XmlReader.Create(Resource(name), new System.Xml.XmlReaderSettings { DtdProcessing = System.Xml.DtdProcessing.Prohibit }))
        {
            var geometries = new GeometryGroup { FillRule = FillRule.Nonzero };
            while (reader.Read())
                if (reader.NodeType == System.Xml.XmlNodeType.Element && reader.LocalName == "path")
                {
                    string data = reader.GetAttribute("d");
                    if (!String.IsNullOrEmpty(data)) geometries.Children.Add(Geometry.Parse(data));
                }
            Find<Shape>(element).Data = geometries;
        }
    }

    internal static string CreatePrivateScratch(bool admin)
    {
        // Elevated code only runs the embedded payload from a fresh Administrator/System
        // directory under Program Files. A non-elevated temp path is never reused by the worker.
        string root = admin ? Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles)
            : Path.GetTempPath();
        string scratch = Path.Combine(root, ".LoneForge-Setup-" + Guid.NewGuid().ToString("N"));
        if (!admin) return Directory.CreateDirectory(scratch).FullName;
        if ((File.GetAttributes(root) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Windows Program Files is not available as a secure local folder.");
        var acl = new DirectorySecurity();
        acl.SetAccessRuleProtection(true, false);
        foreach (var sid in new[] { "S-1-5-32-544", "S-1-5-18" })
            acl.AddAccessRule(new FileSystemAccessRule(new SecurityIdentifier(sid), FileSystemRights.FullControl,
                InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit,
                PropagationFlags.None, AccessControlType.Allow));
        return Directory.CreateDirectory(scratch, acl).FullName;
    }

    private void Extract(string resource, string filename)
    {
        using (var input = Resource(resource))
        using (var output = new FileStream(Path.Combine(temp, filename), FileMode.CreateNew, FileAccess.Write, FileShare.None))
            input.CopyTo(output, 1024 * 1024);
    }

    private void RemoveScratchFiles()
    {
        if (!Path.GetFileName(temp).StartsWith(".LoneForge-Setup-", StringComparison.Ordinal)) return;
        foreach (var name in new[] { "Payload.exe", "Switzer-Light.otf", "Switzer-Bold.otf", "FFL.txt", "SetupResult.txt" })
            try { File.Delete(Path.Combine(temp, name)); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        try { Directory.Delete(temp, false); } catch (IOException) { } catch (UnauthorizedAccessException) { }
    }

    private void LoadFonts()
    {
        light = new FontFamily("Segoe UI");
        bold = light;
        if (Assets.GetManifestResourceInfo("Switzer-Light.otf") != null &&
            Assets.GetManifestResourceInfo("Switzer-Bold.otf") != null)
        {
            Extract("Switzer-Light.otf", "Switzer-Light.otf");
            Extract("Switzer-Bold.otf", "Switzer-Bold.otf");
            Extract("FFL.txt", "FFL.txt");
            var uri = new Uri(temp + Path.DirectorySeparatorChar, UriKind.Absolute);
            var faces = Fonts.GetFontFamilies(uri);
            light = faces.FirstOrDefault(f => f.Source.EndsWith("#Switzer Light", StringComparison.OrdinalIgnoreCase))
                ?? new FontFamily(uri, "./#Switzer Light");
            bold = faces.FirstOrDefault(f => f.Source.EndsWith("#Switzer", StringComparison.OrdinalIgnoreCase))
                ?? new FontFamily(uri, "./#Switzer");
        }
        window.FontFamily = light;
        foreach (var n in new[] { "Heading","StepCaption" }) Find<TextBlock>(n).FontFamily = bold;
        foreach (var n in new[] { "CancelButton","Back","Next","Browse" }) Find<Button>(n).FontFamily = bold;
    }

    private T Find<T>(string name) where T : FrameworkElement { return (T)window.FindName(name); }
    private void Set(string name, bool visible) { Find<FrameworkElement>(name).Visibility = visible ? Visibility.Visible : Visibility.Collapsed; }
    private TextBlock Text(string value, Brush color, double size, bool strong)
    {
        return new TextBlock { Text=value, Foreground=color, FontSize=size,
            FontFamily=strong ? bold : light, FontWeight=strong ? FontWeights.Bold : FontWeights.Normal };
    }

    private void Show(int value)
    {
        step = value;
        string[] captions = { "Who can use LoneForge?", "Choose an install folder", "Installing LoneForge Engine", "LoneForge is ready" };
        string[] sub = { "Choose which Windows accounts can use the engine.", "Pick a parent folder. Setup adds the engine folder for you.",
            "Setup is copying files to your chosen folder.", "Choose what Setup should do when you finish." };
        Find<TextBlock>("Heading").Text = captions[value];
        Find<TextBlock>("Subtitle").Text = sub[value];
        Find<TextBlock>("StepCaption").Text = "STEP 0" + (value + 1) + " OF 04";
        Find<TextBlock>("Notice").Text = "";
        var labels = new[] { "Install scope", "Install location", "Installing", "Finish" };
        var rail = Find<StackPanel>("Steps");
        rail.Children.Clear();
        for (int i = 0; i < labels.Length; i++)
        {
            var isActive = i == value;
            var color = isActive || i < value ? amber : muted;
            var panel = new StackPanel { Orientation = Orientation.Horizontal };
            var marker = Text(i < value ? "✓" : "0" + (i + 1), color, 9, true);
            marker.HorizontalAlignment = HorizontalAlignment.Center;
            marker.VerticalAlignment = VerticalAlignment.Center;
            panel.Children.Add(new Border { CornerRadius = new CornerRadius(4), BorderThickness = new Thickness(1),
                BorderBrush = isActive || i < value ? amberEdge : new SolidColorBrush(Color.FromRgb(91,83,74)), Width = 22, Height = 22,
                Child = marker, Margin = new Thickness(0,0,8,0) });
            var label = Text(labels[i], isActive ? amber : muted, 12, isActive);
            label.VerticalAlignment = VerticalAlignment.Center;
            panel.Children.Add(label);
            rail.Children.Add(new Border { Child = panel, CornerRadius = new CornerRadius(4), Padding = new Thickness(5,3,4,3),
                Margin = new Thickness(0,0,0,4), Background = isActive
                    ? amberSelection : Brushes.Transparent });
        }
        Set("ScopePanel", value == 0); Set("FolderPanel", value == 1);
        Set("ProgressPanel", value == 2); Set("FinishPanel", value == 3);
        Set("Success", value == 3); Set("CancelButton", value < 2); Set("Back", value == 1 && !machineChild);

        Find<Button>("Next").Content = new[] { "Next", "Install", "Installing…", "Finish" }[value];
        Find<Button>("Next").IsEnabled = value != 2;
        Find<Button>("CloseButton").IsEnabled = value != 2;
        if (value == 1) UpdatePath();
    }

    private async Task SelectMachine()
    {
        if (elevated)
        {
            machine = true;
            ChooseInitialFolder();
            Show(1);
            return;
        }
        try
        {
            var run = new ProcessStartInfo(imagePath, "--machine-wizard") { UseShellExecute=true, Verb="runas" };
            busy = true;
            window.IsEnabled = false;
            using (var worker = Process.Start(run))
            {
                window.Hide();
                int code = await Task.Run(() => { worker.WaitForExit(); return worker.ExitCode; });
                if (code == LaunchFromOriginalAccount)
                {
                    LaunchUnderCurrentToken(ReadLocation(true));
                    busy = false;
                    window.Close();
                    return;
                }
                if (code == 0)
                {
                    busy = false;
                    window.Close();
                    return;
                }
                window.Show();
                window.Activate();
                SelectOwn("Machine setup did not finish. No further changes were made by this window.");
            }
        }
        catch (Win32Exception ex)
        {
            if (!window.IsVisible) window.Show();
            SelectOwn(ex.NativeErrorCode == 1223 ? "Administrator approval was cancelled." : "Windows could not open the approval prompt.");
        }
        catch (Exception ex)
        {
            if (!window.IsVisible) window.Show();
            SelectOwn(ex.Message);
        }
        finally { busy = false; window.IsEnabled = true; }
    }

    private void SelectOwn(string message)
    {
        suppressScopeEvents = true;
        Find<RadioButton>("Own").IsChecked = true;
        suppressScopeEvents = false;
        machine = false;
        Notice(message);
    }

    internal static string ReadLocation(bool machineScope)
    {
        using (var root = RegistryKeyRoot(machineScope))
        using (var key = root.OpenSubKey(RegistryKey, false))
            return key == null ? null : key.GetValue("InstallLocation") as string;
    }

    private static RegistryKey RegistryKeyRoot(bool machineScope)
    {
        return Microsoft.Win32.RegistryKey.OpenBaseKey(machineScope ? RegistryHive.LocalMachine : RegistryHive.CurrentUser,
              RegistryView.Registry64);
    }

    private void ChooseInitialFolder()
    {
        var known = ReadLocation(machine);
        var root = machine ? Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles)
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs");
        if (!Directory.Exists(root) && !machine) root = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        var oldParent = String.IsNullOrEmpty(known) ? null : Path.GetDirectoryName(known);
        Find<TextBox>("ParentFolder").Text = !String.IsNullOrEmpty(oldParent) && Directory.Exists(oldParent) ? oldParent : root;
    }

    private static string Resolve(string parent)
    {
        if (parent == null || parent.Length < 3 || parent[1] != ':' || parent[2] != '\\')
            throw new IOException("Choose a folder on a local fixed drive.");
        if (parent.IndexOfAny(new[] { '"', '\r', '\n', ';' }) >= 0)
            throw new IOException("This folder name contains a character Setup cannot use.");
        string full = Path.GetFullPath(parent.Trim());
        string root = Path.GetPathRoot(full);
        if (new DriveInfo(root).DriveType != DriveType.Fixed || !Directory.Exists(full))
            throw new IOException("Choose an existing folder on a local fixed drive.");
        if (full.Length > root.Length) full = full.TrimEnd('\\');
        string resolved = String.Equals(Path.GetFileName(full), App, StringComparison.OrdinalIgnoreCase) ? full : Path.Combine(full, App);
        if (resolved.Length > 190) throw new IOException("Choose a shorter folder path.");
        return resolved;
    }

    private void UpdatePath()
    {
        if (step != 1) return;
        var t = Find<TextBlock>("Resolved");
        try
        {
            var path = Resolve(Find<TextBox>("ParentFolder").Text);
            t.Inlines.Clear();
            string parent = path.Substring(0, path.Length - App.Length);
            if (path.Length > 58)
            {
                // Keep the promised folder name visible even when the absolute path
                // cannot fit on one line. The tooltip retains the full path.
                string tail = Path.GetFileName(parent.TrimEnd('\\'));
                if (tail.Length > 22) tail = tail.Substring(tail.Length - 22);
                parent = Path.GetPathRoot(path) + "…\\" + tail + "\\";
            }
            t.Inlines.Add(new Run(parent));
            t.Inlines.Add(new Run(path.Substring(path.Length - App.Length)) { Foreground = amber, FontWeight = FontWeights.Bold });
            t.ToolTip = path;
            Find<Button>("Next").IsEnabled = true;
        }
        catch (Exception ex)
        {
            t.Text = ex.Message;
            t.ToolTip = null;
            Find<Button>("Next").IsEnabled = false;
        }
    }

    private async Task Next()
    {
        if (busy) return;
        if (step == 0)
        {
            machine = false;
            ChooseInitialFolder();
            Show(1);
        }
        else if (step == 1)
        {
            string target;
            try { target = Resolve(Find<TextBox>("ParentFolder").Text); }
            catch (Exception ex) { Notice(ex.Message); return; }
            await Install(target);
        }
        else if (step == 3) Finish();
    }

    private void Work(string label, string path, double width)
    {
        Find<TextBlock>("WorkLabel").Text = label;
        Find<TextBlock>("WorkPath").Text = path;
        Find<Border>("WorkBar").Width = width;
    }

    internal static bool BackendAlreadyOpen()
    {
        try { using (var existing = System.Threading.Mutex.OpenExisting("ed2dce47-7391-5be7-918a-a2e3e50368d9")) return true; }
        catch (System.Threading.WaitHandleCannotBeOpenedException) { return false; }
        catch (UnauthorizedAccessException) { return true; }
    }

    private async Task Install(string target)
    {
        if (BackendAlreadyOpen())
        {
            Notice("Close the other LoneForge Setup window, then try again.");
            return;
        }
        busy = true;
        Show(2);
        Work("Preparing engine files…", target, 54);
        try
        {
            string payload = Path.Combine(temp, "Payload.exe");
            await Task.Run(() => VerifyAndExtract(payload));
            Work("Copying and registering engine files…", target, 231);
            string scope = machine ? "/allusers" : "/currentuser";
            // NSIS resolves an existing parent to the final LoneForge Engine child.
            // A fresh child does not exist yet and must not be passed as the parent.
            var destination = Directory.Exists(target) ? target : Path.GetDirectoryName(target);
            var psi = new ProcessStartInfo(payload, "/S " + scope + " /D=" + destination)
                { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = temp };
            psi.EnvironmentVariables["LF_WIZARD_REPORT"] = "1";
            string report = Path.Combine(temp, "SetupResult.txt");
            if (File.Exists(report)) File.Delete(report);
            int exit;
            using (var child = Process.Start(psi))
                exit = await Task.Run(() => { child.WaitForExit(); return child.ExitCode; });
            if (exit != 0 && File.Exists(report)) throw new IOException(File.ReadAllText(report));
            if (exit != 0) throw new IOException(exit == 2
              ? "Windows rejected that folder. Choose an empty or registered LoneForge folder. For everyone, use an administrator-controlled NTFS location."
              : exit == 5 ? "Close LoneForge Engine before updating it." : "Installation did not finish (code " + exit + ").");
            var registered = ReadLocation(machine);
            if (!String.Equals(registered, target, StringComparison.OrdinalIgnoreCase) ||
                !File.Exists(Path.Combine(target, EngineExe)))
                throw new IOException("Setup could not verify the engine files in the chosen folder.");
            installed = target;
            Work("Installation complete", target, 409);
            busy = false;
            Show(3);
        }
        catch (Exception ex)
        {
            busy = false;
            Show(1);
            Notice(ex.Message);
        }
    }

    private void VerifyAndExtract(string path)
    {
        if (File.Exists(path)) File.Delete(path);
        Extract("Payload.exe", "Payload.exe");
        string expected;
        using (var r = new StreamReader(Resource("Payload.sha256"))) expected = r.ReadToEnd().Trim();
        using (var file = File.OpenRead(path))
        using (var sha = SHA256.Create())
            if (!String.Equals(BitConverter.ToString(sha.ComputeHash(file)).Replace("-", ""), expected, StringComparison.OrdinalIgnoreCase))
                throw new IOException("The embedded installer could not be verified.");
    }

    private void Notice(string message) { Find<TextBlock>("Notice").Text = message; }

    private void Finish()
    {
        try
        {
            if (Find<CheckBox>("Desktop").IsChecked == true) CreateShortcut();
            bool launch = Find<CheckBox>("Launch").IsChecked == true;
            if (launch && machineChild) Application.Current.Shutdown(LaunchFromOriginalAccount);
            else
            {
                if (launch && elevated)
                    MessageBox.Show(window, "Start LoneForge Engine from the Start menu so it does not inherit administrator permissions.", App);
                else if (launch) LaunchUnderCurrentToken(installed);
                Application.Current.Shutdown(0);
            }
        }
        catch (Exception ex) { Notice(ex.Message); }
    }

    private void CreateShortcut()
    {
        string location = Environment.GetFolderPath(machine ? Environment.SpecialFolder.CommonDesktopDirectory : Environment.SpecialFolder.DesktopDirectory);
        if (String.IsNullOrEmpty(location)) throw new IOException("Setup could not find the desktop folder.");
        string shortcutPath = Path.Combine(location, App + ".lnk");
        if (File.Exists(shortcutPath)) return;
        dynamic shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell", true));
        dynamic shortcut = shell.CreateShortcut(shortcutPath);
        shortcut.TargetPath = Path.Combine(installed, EngineExe);
        shortcut.WorkingDirectory = installed;
        shortcut.IconLocation = Path.Combine(installed, @"resources\branding\loneforge-start-menu-v2.ico") + ",0";
        shortcut.Save();
    }

    private static void LaunchUnderCurrentToken(string directory)
    {
        if (String.IsNullOrEmpty(directory) || !File.Exists(Path.Combine(directory, EngineExe)))
            throw new IOException("LoneForge Engine is not available to launch.");
        Process.Start(new ProcessStartInfo(Path.Combine(directory, EngineExe))
            { UseShellExecute = false, WorkingDirectory = directory });
    }

    private void Cancel()
    {
        if (!busy) Application.Current.Shutdown(step == 3 ? 0 : 1);
    }
}
