import { promises as fs } from 'fs';
import path from 'path';

const root = path.resolve(process.cwd());
const hostDist = path.join(root, 'apps/host/dist');
const remoteDist = path.join(root, 'apps/remote/dist');
const remote2Dist = path.join(root, 'apps/remote2/dist');
const out = path.join(root, 'dist-bundle');

async function rimraf(p) {
  try {
    await fs.rm(p, { recursive: true, force: true });
  } catch {}
}

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}

async function copyDir(src, dest) {
  await ensureDir(dest);
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const ent of entries) {
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) await copyDir(s, d);
    else if (ent.isFile()) await fs.copyFile(s, d);
  }
}

async function rewriteManifest(manifestPath, name) {
  try {
    const raw = await fs.readFile(manifestPath, 'utf-8');
    const json = JSON.parse(raw);
    // Normalize entry to be relative to manifest, e.g. 'remote.js' or 'remote2.js'
    const base = `${name}.js`;
    if (json.entry && typeof json.entry === 'string') {
      // Strip any leading slash to keep it relative to manifest
      json.entry = json.entry.replace(/^\//, '') || base;
    } else {
      json.entry = base;
    }
    await fs.writeFile(manifestPath, JSON.stringify(json, null, 2));
  } catch (e) {
    console.warn('Failed to rewrite manifest', manifestPath, e.message);
  }
}

async function main() {
  // Clean output
  await rimraf(out);
  await ensureDir(out);

  // Copy host dist into root of bundle
  await copyDir(hostDist, out);

  // Place remotes under /remotes/<name>
  const remoteOut = path.join(out, 'remotes/remote');
  const remote2Out = path.join(out, 'remotes/remote2');
  await copyDir(remoteDist, remoteOut);
  await copyDir(remote2Dist, remote2Out);

  // Rewrite manifest entries to be relative
  await rewriteManifest(path.join(remoteOut, 'mf-manifest.json'), 'remote');
  await rewriteManifest(path.join(remote2Out, 'mf-manifest.json'), 'remote2');

  console.log('Prepared dist-bundle at', out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

