const fs = require('node:fs/promises');
const path = require('node:path');

async function build() {
  const root = path.resolve(__dirname, '..');
  const output = path.join(root, 'dist');
  const bundle = path.join(root, '.vendor/aframe-1.8.0.min.js');
  let content;
  try {
    content = await fs.readFile(bundle);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const response = await fetch('https://aframe.io/releases/1.8.0/aframe.min.js', {
      signal: AbortSignal.timeout(60000)
    });
    if (!response.ok) throw new Error(`A-Frame download failed: HTTP ${response.status}`);
    content = Buffer.from(await response.arrayBuffer());
  }
  if (content.length < 100000 || !content.includes('AFRAME')) {
    throw new Error('A-Frame download did not look like a browser bundle.');
  }
  await fs.rm(output, {recursive: true, force: true});
  await fs.cp(path.join(root, 'public'), output, {recursive: true});
  await fs.writeFile(path.join(output, 'aframe.min.js'), content);
  await fs.writeFile(path.join(output, '.nojekyll'), '');
  console.log('Static game ready in dist/');
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
