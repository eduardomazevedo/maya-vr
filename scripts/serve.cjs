const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const bundle = path.join(root, '.vendor/aframe-1.8.0.min.js');
const certDir = path.join(root, '.certs');
const addresses = [...new Set(Object.values(os.networkInterfaces()).flat()
  .filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address))];
const sans = ['DNS:localhost', 'IP:127.0.0.1', ...addresses.map(a => `IP:${a}`)].join(',');
fs.mkdirSync(certDir, { recursive: true });
const key = path.join(certDir, 'key.pem');
const cert = path.join(certDir, 'cert.pem');
const stamp = path.join(certDir, 'addresses');
if (!fs.existsSync(key) || !fs.existsSync(cert) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== sans) {
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key,
      '-out', cert, '-days', '30', '-subj', '/CN=Maya VR', '-addext', `subjectAltName=${sans}`], { stdio: 'pipe' });
    fs.writeFileSync(stamp, sans);
  } catch (error) {
    console.error('Could not generate a local HTTPS certificate. OpenSSL must be available.', error.message);
    process.exit(1);
  }
}
const files = {
  '/': [path.join(root, 'public/index.html'), 'text/html; charset=utf-8'],
  '/index.html': [path.join(root, 'public/index.html'), 'text/html; charset=utf-8'],
  '/game.js': [path.join(root, 'public/game.js'), 'text/javascript; charset=utf-8'],
  '/polish.js': [path.join(root, 'public/polish.js'), 'text/javascript; charset=utf-8'],
  '/unicorn.js': [path.join(root, 'public/unicorn.js'), 'text/javascript; charset=utf-8'],
  '/models/unicorn.glb': [path.join(root, 'public/models/unicorn.glb'), 'model/gltf-binary'],
  '/aframe.min.js': [bundle, 'text/javascript; charset=utf-8'],
};
const port = Number(process.env.PORT || 8443);
const server = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
  const file = files[new URL(req.url, 'https://localhost').pathname];
  if (!file) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(file[0], (error, content) => {
    if (error) { res.writeHead(500); res.end('Missing asset. Restart npm run dev.'); return; }
    res.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store' });
    res.end(content);
  });
});
server.on('error', error => { console.error(error.message); process.exit(1); });
async function start() {
  if (!fs.existsSync(bundle)) {
    console.log('Downloading the prebuilt A-Frame 1.8.0 browser bundle (first run only)…');
    const response = await fetch('https://aframe.io/releases/1.8.0/aframe.min.js', {
      signal: AbortSignal.timeout(60000)
    });
    if (!response.ok) throw new Error(`A-Frame download failed: HTTP ${response.status}`);
    const content = await response.text();
    if (content.length < 100000 || !content.includes('AFRAME')) {
      throw new Error('A-Frame download did not look like a browser bundle.');
    }
    fs.mkdirSync(path.dirname(bundle), { recursive: true });
    fs.writeFileSync(`${bundle}.tmp`, content);
    fs.renameSync(`${bundle}.tmp`, bundle);
  }
  server.listen(port, '0.0.0.0', () => {
  console.log(`\nMaya VR: https://localhost:${port}`);
  addresses.forEach(ip => console.log(`Quest on the same Wi-Fi: https://${ip}:${port}`));
  console.log('\nLocal self-signed HTTPS: see README.md for certificate and Quest setup.\nKeep this terminal running. Ctrl+C stops the server.');
  });
}
start().catch(error => {
  console.error('Could not start Maya VR:', error.message);
  if (error.cause) console.error(error.cause.message);
  console.error('The first run needs internet access to aframe.io. Retry npm run dev when connected.');
  process.exit(1);
});
