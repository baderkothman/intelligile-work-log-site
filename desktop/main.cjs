const { app, BrowserWindow, dialog, Menu, protocol, session, utilityProcess } = require('electron');
const { mkdirSync, writeFileSync } = require('node:fs');
const { createServer } = require('node:net');
const { dirname, join } = require('node:path');

const scheme = 'intelligile';
const appUrl = `${scheme}://work-log`;
const loopback = '127.0.0.1';
const isMac = process.platform === 'darwin';
const startupTimeoutMs = 60_000;
let siteProcess;
let quitting = false;
let serverOutput = '';

protocol.registerSchemesAsPrivileged([{
  scheme,
  privileges: { standard: true, secure: true, supportFetchAPI: true }
}]);

function isAppUrl(url) {
  const target = new URL(url);
  return target.protocol === `${scheme}:` && target.host === 'work-log' && !target.username && !target.password;
}

function availablePort() {
  return new Promise((resolve, reject) => {
    const socket = createServer();
    socket.once('error', reject);
    socket.listen(0, loopback, () => {
      const { port } = socket.address();
      socket.close(error => error ? reject(error) : resolve(port));
    });
  });
}

function startSite(serverEntry, port) {
  return new Promise((resolve, reject) => {
    siteProcess = utilityProcess.fork(serverEntry, [], {
      cwd: dirname(serverEntry),
      env: { ...process.env, NODE_ENV: 'production', HOSTNAME: loopback, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
      serviceName: 'Work Log local server'
    });
    let ready = false;
    const recordOutput = chunk => { serverOutput = (serverOutput + chunk.toString()).slice(-8000); };
    const timeout = setTimeout(() => reject(new Error('The local server did not start within 60 seconds.')), startupTimeoutMs);
    siteProcess.stderr.on('data', recordOutput);
    siteProcess.stdout.on('data', chunk => {
      recordOutput(chunk);
      if (ready) return;
      // Wait for our child to bind its port before routing any app requests to it.
      if (serverOutput.includes('Ready in ')) {
        clearTimeout(timeout);
        ready = true;
        resolve();
      }
    });
    siteProcess.once('exit', code => {
      clearTimeout(timeout);
      siteProcess = undefined;
      const error = new Error(`The local server stopped (exit code ${code}).`);
      if (!ready) reject(error);
      else if (!quitting) fail(error);
    });
  });
}

function serveSite(port) {
  const serverUrl = `http://${loopback}:${port}`;
  protocol.handle(scheme, async request => {
    if (!isAppUrl(request.url)) return new Response(null, { status: 404 });
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 });
    if (!siteProcess) return new Response('The local work log is unavailable.', { status: 503 });

    const requested = new URL(request.url);
    const target = new URL(serverUrl);
    target.pathname = requested.pathname;
    target.search = requested.search;
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.set('accept-encoding', 'identity');

    try {
      const response = await fetch(target, { headers, method: request.method, redirect: 'manual', signal: request.signal });
      const location = response.headers.get('location');
      if (!location) return response;

      const redirect = new URL(location, target);
      if (redirect.origin !== serverUrl) return new Response(null, { status: 502 });
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set('location', `${appUrl}${redirect.pathname}${redirect.search}${redirect.hash}`);
      return new Response(response.body, { status: response.status, headers: responseHeaders });
    } catch {
      return new Response('The local work log is unavailable.', { status: 503 });
    }
  });
}

async function openWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 640,
    minHeight: 480,
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true }
  });
  const preventExternalNavigation = event => {
    if (!isAppUrl(event.url)) event.preventDefault();
  };
  win.webContents.on('will-frame-navigate', preventExternalNavigation);
  win.webContents.on('will-redirect', preventExternalNavigation);
  win.webContents.on('render-process-gone', (_, details) => {
    if (details.reason !== 'clean-exit') fail(new Error(`The app window stopped (${details.reason}, exit code ${details.exitCode}).`));
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.once('ready-to-show', () => win.show());
  await win.loadURL(appUrl);
}

function setMenu() {
  const historyItem = (label, accelerator, direction) => ({
    label,
    accelerator,
    click: (_, win) => {
      const history = win?.webContents.navigationHistory;
      if (direction === 'back' && history?.canGoBack()) history.goBack();
      if (direction === 'forward' && history?.canGoForward()) history.goForward();
    }
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    { label: 'File', submenu: [
      { label: 'Print…', accelerator: 'CommandOrControl+P', click: (_, win) => win?.webContents.print() },
      { role: isMac ? 'close' : 'quit' }
    ] },
    { role: 'editMenu' },
    { label: 'Go', submenu: [
      historyItem('Back', isMac ? 'Command+[' : 'Alt+Left', 'back'),
      historyItem('Forward', isMac ? 'Command+]' : 'Alt+Right', 'forward')
    ] },
    { label: 'View', submenu: [{ role: 'reload' }, { type: 'separator' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' }
  ]));
}

function fail(error) {
  if (quitting) return;
  quitting = true;
  let message = error.message;
  try {
    const dataPath = app.getPath('userData');
    const logPath = join(dataPath, 'startup.log');
    mkdirSync(dataPath, { recursive: true });
    writeFileSync(logPath, [
      `${app.getName()} ${app.getVersion()} (${process.platform}/${process.arch})`,
      error.stack ?? error.message,
      serverOutput
    ].join('\n\n'), 'utf8');
    message += `\n\nDiagnostic log: ${logPath}`;
  } catch {
    // Show the original error even when Windows prevents writing the diagnostic file.
  }
  dialog.showErrorBox('Intelligile Work Log', message);
  app.quit();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    } else if (protocol.isProtocolHandled(scheme)) {
      openWindow().catch(fail);
    }
  });
  app.on('before-quit', () => {
    quitting = true;
    if (app.isReady()) session.defaultSession.flushStorageData();
    siteProcess?.kill();
  });
  app.on('window-all-closed', () => {
    if (!isMac) app.quit();
  });

  app.whenReady().then(async () => {
    session.defaultSession.setPermissionRequestHandler((_, __, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);

    const port = await availablePort();
    await startSite(join(process.resourcesPath, 'work-log-site', 'server.js'), port);
    serveSite(port);
    setMenu();
    await openWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) openWindow().catch(fail);
    });
  }).catch(fail);
}
