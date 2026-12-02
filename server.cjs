const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const root = __dirname;
const host = '127.0.0.1';
const configuredPort = Number(process.env.PORT);
const preferredPort = configuredPort || 3124;
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.woff2':'font/woff2','.mp4':'video/mp4','.ico':'image/x-icon'};
const server = http.createServer((req,res) => {
  let pathname;
  try {pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);} catch {res.writeHead(400).end();return;}
  if(pathname.endsWith('/')) pathname+='index.html';
  const file = path.resolve(root, '.' + pathname);
  if(!file.startsWith(root + path.sep) || pathname.split('/').some(p => p.startsWith('.')) || !types[path.extname(file)]) {res.writeHead(403).end();return;}
  fs.readFile(file,(err,data) => {if(err){res.writeHead(404).end('Not found');return;}res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-cache'});res.end(data);});
});

function listen(port) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };

    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

async function servesThisPortfolio(url) {
  try {
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(1500),
    });
    const index = await fs.promises.readFile(path.join(root, 'index.html'), 'utf8');
    return response.ok && await response.text() === index;
  } catch {
    return false;
  }
}

async function startPreview() {
  try {
    await listen(preferredPort);
  } catch (error) {
    if (error.code !== 'EADDRINUSE') throw error;

    const existingUrl = `http://${host}:${preferredPort}/`;
    if (await servesThisPortfolio(existingUrl)) return existingUrl;
    if (configuredPort) throw error;

    console.log(`Port ${preferredPort} is in use. Choosing an available port.`);
    await listen(0);
  }

  return `http://${host}:${server.address().port}/`;
}

startPreview().then((url) => {
  console.log(`Portfolio v2: ${url}`);
  if (!process.argv.includes('--open')) return;

  execFile('cmd.exe', ['/d', '/c', `start "" ${url}`], {
    windowsHide: true,
    windowsVerbatimArguments: true,
  }, (error) => {
    if (error) console.error(`Open ${url} in your browser.`);
  });
}).catch((error) => {
  console.error(`Portfolio v2 could not start: ${error.message}`);
  process.exitCode = 1;
});
