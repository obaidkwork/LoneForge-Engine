// Standalone shell for the local, offline Windows export.
const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('node:path');
const { fileURLToPath } = require('node:url');
const game = require('./game.json');

const gameDirectory = path.join(__dirname, 'game');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');

let window;
app.whenReady().then(() => {
  const gameSession = session.defaultSession;
  gameSession.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false)
  );
  gameSession.setPermissionCheckHandler(() => false);
  gameSession.webRequest.onBeforeRequest(
    { urls: ['file:///*', 'http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    ({ url }, callback) => {
      let allowed = false;
      try {
        const relative = path.relative(gameDirectory, fileURLToPath(url));
        allowed = !!relative && !path.isAbsolute(relative) &&
          relative !== '..' && !relative.startsWith('..' + path.sep);
      } catch {
        // Web and invalid/non-local file requests aren't allowed in this export.
      }
      callback({ cancel: !allowed });
    }
  );

  Menu.setApplicationMenu(null);
  window = new BrowserWindow({
    width: game.width,
    height: game.height,
    useContentSize: true,
    title: game.title,
    backgroundColor: '#171717',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  void window.loadFile(path.join(gameDirectory, 'index.html'));
  window.on('closed', () => { window = null; });
});
app.on('window-all-closed', () => app.quit());
