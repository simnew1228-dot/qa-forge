'use strict';
/**
 * Downloads the MongoDB server binary that ships inside the installer
 * (vendor/mongodb/mongod.exe → resources/mongodb/mongod.exe), so learners
 * never need to download it themselves. Run automatically by `npm run dist`.
 */
const fs = require('fs');
const path = require('path');

const VERSION = '7.0.14';
const outDir = path.join(__dirname, '..', 'vendor', 'mongodb');
const target = path.join(outDir, 'mongod.exe');

async function main() {
  if (fs.existsSync(target) && fs.statSync(target).size > 1e6) {
    console.log(`mongod already present: ${target}`);
    return;
  }
  fs.mkdirSync(outDir, { recursive: true });
  const cacheDir = path.join(outDir, '.cache');
  process.env.MONGOMS_DOWNLOAD_DIR = cacheDir;
  process.env.MONGOMS_PLATFORM = 'win32';
  process.env.MONGOMS_ARCH = 'x64';
  const { MongoBinary } = require('mongodb-memory-server-core');
  console.log(`Downloading MongoDB ${VERSION} for Windows x64…`);
  const bin = await MongoBinary.getPath({ version: VERSION, downloadDir: cacheDir, platform: 'win32', arch: 'x64' });
  if (!bin || !fs.existsSync(bin)) throw new Error('mongod was not found after download');
  fs.copyFileSync(bin, target);
  fs.rmSync(cacheDir, { recursive: true, force: true });
  console.log(`mongod ready: ${target} (${(fs.statSync(target).size / 1e6).toFixed(1)} MB)`);
}

main().catch((err) => { console.error(err); process.exit(1); });
