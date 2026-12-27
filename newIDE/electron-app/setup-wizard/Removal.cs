using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Security.Principal;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;

internal sealed class Removal
{
    const string App = "LoneForge Engine";
    const string Frontend = "LoneForge Uninstall.exe";
    const string Backend = "Uninstall LoneForge Engine.exe";
    const string Title = "LoneForge Engine Uninstall";
    readonly Window window;
    readonly bool machine;
    readonly bool elevated;
    readonly string target;
    readonly string temp;
    readonly FontFamily light, bold;
    readonly Brush amber, amberSelection, amberEdge;
    readonly Brush muted = ColorBrush("#C4C0BB");
    bool busy;
    int step;
    static Assembly Self { get { return Assembly.GetExecutingAssembly(); } }

    [STAThread]
    static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0)
            {
                var origin = Path.GetDirectoryName(Self.Location);
                args = new[] { Same(origin, Setup.ReadLocation(true)) ? "/allusers" : "/currentuser" };
            }
            if ((args.Length != 1 && args.Length != 3) ||
                (args[0] != "/allusers" && args[0] != "/currentuser"))
                throw new IOException("Open Uninstall from Windows Settings or the installed engine folder.");
            bool machine = args[0] == "/allusers";
            bool admin = new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator);
            string target = RegisteredTarget(machine);
            // Never elevate a copy from user-writable temporary storage. The all-users
            // path asks Windows to elevate the original, registered NSIS backend only.
            if (args.Length == 1)
            {
                if (!Same(Self.Location, Path.Combine(target, Frontend)))
                    throw new IOException("This uninstaller is not in the registered engine folder.");
                var temp = Setup.CreatePrivateScratch(admin);
                var copy = Path.Combine(temp, Frontend);
                File.Copy(Self.Location, copy, false);
                using (var child = Process.Start(new ProcessStartInfo(copy, args[0] + " --review " + Process.GetCurrentProcess().Id)
                    { UseShellExecute=false, CreateNoWindow=true, WorkingDirectory=temp })) { }
                return 0;
            }
            int parent;
            var path = Path.GetDirectoryName(Self.Location);
            if (args[1] != "--review" || !Int32.TryParse(args[2], out parent) ||
                !Path.GetFileName(path).StartsWith(".LoneForge-Setup-", StringComparison.Ordinal))
                throw new IOException("Open Uninstall from Windows Settings.");
            try
            {
                using (var original = Process.GetProcessById(parent))
                    if (!original.WaitForExit(10000)) throw new IOException("Close the other uninstall window, then try again.");
            }
            catch (ArgumentException) { }
            var app = new Application();
            return app.Run(new Removal(machine, admin, target, path).window);
        }
        catch (Exception ex)
        {
            MessageBox.Show(ex.Message, Title, MessageBoxButton.OK, MessageBoxImage.Error);
            return 1;
        }
    }

    static bool Same(string a, string b) { return String.Equals(a, b, StringComparison.OrdinalIgnoreCase); }
    static string RegisteredTarget(bool machine)
    {
        var registered = Setup.ReadLocation(machine);
        if (String.IsNullOrEmpty(registered) || registered.Length < 3 || registered.Length > 190 ||
            registered[1] != ':' || registered[2] != '\\' ||
            registered.IndexOfAny(new[] { '"', '\r', '\n', ';' }) >= 0 ||
            !Same(Path.GetFullPath(registered), registered) ||
            !Same(Path.GetFileName(registered), App) ||
            new DriveInfo(Path.GetPathRoot(registered)).DriveType != DriveType.Fixed)
            throw new IOException("Windows could not verify the installed engine folder.");
        for (var dir = new DirectoryInfo(registered); dir != null; dir = dir.Parent)
            if (!dir.Exists || (dir.Attributes & FileAttributes.ReparsePoint) != 0)
                throw new IOException("The registered installation folder is not a standard local directory.");
        var backend = Path.Combine(registered, Backend);
        if (!File.Exists(backend) || (File.GetAttributes(backend) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Windows could not verify the uninstall component.");
        return registered;
    }

    Removal(bool machine, bool elevated, string target, string scratch)
    {
        this.machine = machine; this.elevated = elevated; this.target = target; temp = scratch;
        using (var source = new StreamReader(Resource("Setup.xaml")))
        {
            string markup = source.ReadToEnd().Replace("LoneForge Engine Setup", Title)
                .Replace("Installation complete", "Uninstall complete");
            window = (Window)XamlReader.Parse(markup);
        }
        amber = (Brush)window.FindResource("AmberBrush");
        amberSelection = (Brush)window.FindResource("AmberGlassSelection");
        amberEdge = (Brush)window.FindResource("AmberGlassEdge");
        Find<Image>("Logo").Source = Bitmap("Logo.png");
        window.Icon = Find<Image>("TitleIcon").Source = Bitmap("Mark.png");
        var glyph = Find<System.Windows.Shapes.Path>("SuccessGlyph");
        glyph.Data = Geometry.Parse("M 8,0 A 8,8 0 1 0 8,16 A 8,8 0 1 0 8,0 Z M 4,8 L 5.4,6.7 L 7.2,8.6 L 10.6,5.1 L 12,6.4 L 7.2,11.2 Z");
        var uri = new Uri(temp + Path.DirectorySeparatorChar, UriKind.Absolute);
        light = new FontFamily("Segoe UI"); bold = light;
        if (Self.GetManifestResourceInfo("Switzer-Light.otf") != null)
        {
            foreach (var name in new[] { "Switzer-Light.otf", "Switzer-Bold.otf", "FFL.txt" })
                Extract(name);
            var faces = Fonts.GetFontFamilies(uri);
            light = faces.FirstOrDefault(f => f.Source.EndsWith("#Switzer Light", StringComparison.OrdinalIgnoreCase))
                ?? new FontFamily(uri, "./#Switzer Light");
            bold = faces.FirstOrDefault(f => f.Source.EndsWith("#Switzer", StringComparison.OrdinalIgnoreCase))
                ?? new FontFamily(uri, "./#Switzer");
        }
        window.FontFamily = light;
        foreach (var name in new[] { "Heading", "StepCaption", "WorkLabel" }) Find<TextBlock>(name).FontFamily = bold;
        foreach (var name in new[] { "CancelButton", "Next" }) Find<Button>(name).FontFamily = bold;
        window.Closing += (o, e) => e.Cancel = busy;
        Find<Border>("TitleBar").MouseLeftButtonDown += (o, e) => {
            if (e.ChangedButton == System.Windows.Input.MouseButton.Left)
                try { window.DragMove(); } catch (InvalidOperationException) { }
        };
        Find<Button>("CancelButton").Click += (o, e) => Cancel();
        Find<Button>("CloseButton").Click += (o, e) => Cancel();
        Find<Button>("Next").Click += async (o, e) => {
            if (step == 2) Application.Current.Shutdown(0);
            else if (step == 0 && !busy) await Remove();
        };
        Show(0);
    }
    static Stream Resource(string name)
    {
        var resource = Self.GetManifestResourceStream(name);
        if (resource == null) throw new IOException("Uninstall is missing a required resource.");
        return resource;
    }
    void Extract(string name)
    {
        using (var input = Resource(name))
        using (var file = new FileStream(Path.Combine(temp, name), FileMode.CreateNew, FileAccess.Write, FileShare.None))
            input.CopyTo(file);
    }
    static BitmapSource Bitmap(string name)
    {
        using (var file = Resource(name))
        {
            var image = new BitmapImage();
            image.BeginInit(); image.CacheOption = BitmapCacheOption.OnLoad; image.StreamSource = file;
            image.EndInit(); image.Freeze(); return image;
        }
    }
    T Find<T>(string name) where T : FrameworkElement { return (T)window.FindName(name); }
    void Visible(string name, bool yes) { Find<FrameworkElement>(name).Visibility = yes ? Visibility.Visible : Visibility.Collapsed; }
    static Brush ColorBrush(string color) { return (Brush)new BrushConverter().ConvertFromString(color); }
    TextBlock Text(string value, int size, Brush color, bool strong)
    {
        return new TextBlock { Text=value, FontSize=size, Foreground=color, FontFamily=strong ? bold : light,
            FontWeight=strong ? FontWeights.Bold : FontWeights.Normal };
    }
    Border Card(string label, string detail, bool highlight, bool path)
    {
        var top = Text(label, 13, ColorBrush("#F5F5F5"), true);
        top.Margin = new Thickness(0,0,0,3);
        var bottom = Text(detail, 12, muted, false);
        if (path) { bottom.TextTrimming = TextTrimming.CharacterEllipsis; bottom.ToolTip = detail; }
        else bottom.TextWrapping = TextWrapping.Wrap;
        var content = new StackPanel();
        content.Children.Add(top); content.Children.Add(bottom);
        return new Border { CornerRadius=new CornerRadius(4), Margin=new Thickness(0,0,0,8),
            Padding=new Thickness(11,8,11,8), Child=content,
            BorderBrush=highlight ? amberEdge : ColorBrush("#4E4943"),
            BorderThickness=highlight ? new Thickness(2,0,0,0) : new Thickness(1),
            Background=highlight ? amberSelection : ColorBrush("#252421") };
    }
    void Show(int value)
    {
        step = value;
        Find<TextBlock>("Heading").Text = new[] {
            "Uninstall LoneForge Engine?", "Uninstalling LoneForge Engine", "LoneForge Engine was removed" }[value];
        Find<TextBlock>("Subtitle").Text = new[] {
            "Review what will be removed before continuing.",
            "Please leave this window open until removal finishes.", "You can close this window." }[value];
        Find<TextBlock>("StepCaption").Text = "STEP 0" + (value+1) + " OF 03";
        Find<TextBlock>("Notice").Text = "";
        var labels = new[] { "Review", "Uninstalling", "Finish" };
        var rail = Find<StackPanel>("Steps");
        rail.Children.Clear();
        for (int i=0; i<labels.Length; i++)
        {
            bool active = i == value;
            var badge = Text(i < value ? "\u2713" : "0" + (i+1), 9, i <= value ? amber : muted, true);
            if (i < value) badge.FontFamily = new FontFamily("Segoe UI");
            badge.HorizontalAlignment=HorizontalAlignment.Center; badge.VerticalAlignment=VerticalAlignment.Center;
            var row = new StackPanel { Orientation=Orientation.Horizontal };
            row.Children.Add(new Border { Child=badge, Width=22, Height=22, BorderThickness=new Thickness(1),
                BorderBrush=i <= value ? amberEdge : ColorBrush("#5B534A"), CornerRadius=new CornerRadius(4), Margin=new Thickness(0,0,8,0) });
            var name = Text(labels[i], 12, active ? amber : muted, active);
            name.VerticalAlignment=VerticalAlignment.Center;
            row.Children.Add(name);
            rail.Children.Add(new Border { Child=row, CornerRadius=new CornerRadius(4), Padding=new Thickness(5,3,4,3),
                Margin=new Thickness(0,0,0,4), Background=active ? amberSelection : Brushes.Transparent });
        }
        var content = Find<StackPanel>("ScopePanel");
        content.Children.Clear();
        if (value == 0)
        {
            content.Children.Add(Card("Removes the engine and its shortcuts", target, false, true));
            content.Children.Add(Card("Keeps your projects and preferences", "Your project files and settings will not be removed.", true, false));
            if (machine && !elevated)
                content.Children.Add(Text("Windows may ask for admin approval for an all-users install.", 11, muted, false));
        }
        if (value == 2)
            content.Children.Add(Card("Projects and preferences kept", "Your files and settings are still where you left them.", true, false));
        Visible("ScopePanel", value != 1); Visible("FolderPanel", false); Visible("FinishPanel", false);
        Visible("ProgressPanel", value == 1); Visible("Success", value == 2);
        Visible("Back", false); Visible("CancelButton", value == 0);
        Find<Button>("CloseButton").IsEnabled = value != 1;
        var next = Find<Button>("Next");
        next.Content = new[] { "Uninstall", "Uninstalling...", "Finish" }[value];
        next.IsEnabled = value != 1;
        next.IsDefault = value == 2; // Enter on Review must not start removal by default.
        var bar = Find<Border>("WorkBar");
        var translation = new TranslateTransform();
        bar.RenderTransform = translation;
        if (value == 1)
        {
            Find<TextBlock>("WorkLabel").Text = "Removing engine files and shortcuts...";
            Find<TextBlock>("WorkPath").Text = target;
            Find<TextBlock>("WorkPath").ToolTip = target;
            bar.Width = 106;
            translation.BeginAnimation(TranslateTransform.XProperty, new DoubleAnimation(0, 295, TimeSpan.FromSeconds(1.35))
            { AutoReverse=true, RepeatBehavior=RepeatBehavior.Forever });
        }
    }
    void Cancel()
    {
        if (!busy) Application.Current.Shutdown(step == 2 ? 0 : 1);
    }
    bool Gone()
    {
        return String.IsNullOrEmpty(Setup.ReadLocation(machine)) && !File.Exists(Path.Combine(target, App + ".exe"));
    }
    async Task Remove()
    {
        busy = true;
        Show(1);
        try
        {
            if (!Same(target, RegisteredTarget(machine))) throw new IOException("The registered install folder changed. Reopen Uninstall.");
            if (Setup.BackendAlreadyOpen()) throw new IOException("Close LoneForge Setup before uninstalling.");
            if (Process.GetProcessesByName(App).Length != 0) throw new IOException("Close LoneForge Engine before uninstalling.");
            var backend = Path.Combine(target, Backend);
            ProcessStartInfo start;
            if (machine && !elevated)
                start = new ProcessStartInfo(backend, "/S /allusers") { UseShellExecute=true, Verb="runas", WorkingDirectory=Environment.SystemDirectory };
            else
            {
                var copy = Path.Combine(temp, Backend);
                // To obtain NSIS's actual exit code and avoid holding its installed
                // executable open, run a copy with the stock terminal _?= argument.
                File.Copy(backend, copy, true);
                start = new ProcessStartInfo(copy, "/S " + (machine ? "/allusers" : "/currentuser") + " _?=" + target)
                    { UseShellExecute=false, CreateNoWindow=true, WorkingDirectory=temp };
            }
            int exit;
            using (var child = Process.Start(start))
                exit = await Task.Run(() => { child.WaitForExit(); return child.ExitCode; });
            if (exit != 0) throw new IOException(exit == 5 ? "Close LoneForge Engine and try again." :
                "Windows did not finish removing the engine (code " + exit + ").");
            // When Windows elevates the installed NSIS exe, its first process may
            // return before the stock temporary copy does. Never report early success.
            if (machine && !elevated)
            {
                var deadline = DateTime.UtcNow.AddSeconds(60);
                while (!Gone() && DateTime.UtcNow < deadline) await Task.Delay(400);
            }
            if (!Gone()) throw new IOException("Uninstall could not verify removal. Close LoneForge Engine and try again.");
            Show(2);
        }
        catch (Exception ex)
        {
            Show(0);
            var windows = ex as Win32Exception;
            Find<TextBlock>("Notice").Text = windows != null && windows.NativeErrorCode == 1223
                ? "Administrator approval was cancelled. Nothing was removed." : ex.Message;
        }
        finally { busy = false; }
    }
}