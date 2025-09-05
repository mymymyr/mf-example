import { createInstance } from '@module-federation/runtime';

const app = document.getElementById('root');

const ui = document.createElement('div');
ui.style.font = '14px/1.4 system-ui, sans-serif';
ui.innerHTML = `
  <h3>Host</h3>
  <div style="margin: 8px 0;">
    <button id="btn-load">Load Remote 1</button>
    <button id="btn-load2" style="margin-left:8px;">Load Remote 2</button>
  </div>
  <div style="margin: 8px 0;">
    <button id="btn-reload">Force Reload Remote 1</button>
    <button id="btn-reload2" style="margin-left:8px;">Force Reload Remote 2</button>
  </div>
  <div id="mount" style="margin-top:12px;"></div>
`;
app.appendChild(ui);

const mountEl = document.getElementById('mount');
let mountFn = null;
let runtimeInitialized = false;
let federation = null;
const remoteManifestDev = 'http://localhost:3001/mf-manifest.json';
const remote2ManifestDev = 'http://localhost:3002/mf-manifest.json';
const remoteManifestProd = '/remotes/remote/mf-manifest.json';
const remote2ManifestProd = '/remotes/remote2/mf-manifest.json';
const registeredRemotes = new Set();

async function resolveRemoteFromManifest(manifestUrl, name) {
  // Fetch the provided manifest URL and normalize its entry
  const res = await fetch(manifestUrl, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch manifest: ${res.status}`);
  const mf = await res.json();
  // Ensure base URL is absolute for URL resolution (handles '/remotes/...')
  const usedUrl = new URL(manifestUrl, window.location.origin).toString();

  // name provided by caller (e.g., 'remote' | 'remote2')

  // Try common top-level shapes
  let entry =
    mf.entry ||
    mf.remoteEntry ||
    mf.files?.remote ||
    mf.files?.remoteEntry ||
    mf.entrypoints?.remote ||
    mf.remote?.entry;

  // Try nested remotes section (object or array)
  const remotesObj = mf.remotes && typeof mf.remotes === 'object' ? mf.remotes : undefined;
  const remotesArr = Array.isArray(mf.remotes) ? mf.remotes : undefined;
  const byName = remotesObj?.[name];
  if (!entry && byName) {
    entry = byName.entry || byName.remoteEntry || byName.url || byName.path;
  }
  if (!entry && remotesArr && remotesArr.length) {
    const match = remotesArr.find((r) => r?.name === name) || remotesArr[0];
    if (match) entry = match.entry || match.remoteEntry || match.url || match.path;
  }

  if (!entry) {
    // Last-resort fallbacks for common dev layouts
    const base = `${name}.js`;
    const fallbackCandidates = [base, `/${base}`, `static/js/${base}`, `/static/js/${base}`];
    entry = fallbackCandidates[0];
    console.warn('Manifest missing entry. Using fallback:', entry, 'Manifest (truncated):', JSON.stringify(mf).slice(0, 200));
  }

  const absoluteEntry = new URL(entry, usedUrl).toString();

  // Derive container meta with safe fallbacks
  const type = mf.type || byName?.type || 'global';
  const entryGlobalName = mf.library?.name || mf.name || mf.entryGlobalName || byName?.entryGlobalName || name;
  const shareScope = mf.shareScope || byName?.shareScope || 'default';

  return {
    name,
    entry: absoluteEntry,
    type,
    entryGlobalName,
    shareScope,
  };
}

async function ensureRuntime() {
  if (runtimeInitialized) return;
  // Initialize runtime instance without providing React in host
  federation = createInstance({ name: 'host', version: '1.0.0' });
  // Resolve manifests into container entries and register both remotes (best-effort)
  try {
    const remoteInfo = await resolveRemoteFromManifest(getManifestUrl('remote'), 'remote');
    await federation.registerRemotes([remoteInfo]);
    registeredRemotes.add('remote');
  } catch (e) {
    console.warn('Failed to register remote:', e);
  }
  try {
    const remote2Info = await resolveRemoteFromManifest(getManifestUrl('remote2'), 'remote2');
    await federation.registerRemotes([remote2Info]);
    registeredRemotes.add('remote2');
  } catch (e) {
    console.warn('Failed to register remote2:', e);
  }
  runtimeInitialized = true;
}

async function loadWidget(remoteName, options = {}) {
  await ensureRuntime();
  function evictRemoteRuntime(name) {
    try { delete window[name]; } catch (_) {}
    const chunkGlobal = name === 'remote' ? 'webpackChunk_remote' : name === 'remote2' ? 'webpackChunk_remote2' : `webpackChunk_${name}`;
    try { delete window[chunkGlobal]; } catch (_) {}
  }
  function removeRemoteScripts(name) {
    const devUrl = name === 'remote' ? 'localhost:3001' : 'localhost:3002';
    const prodPrefix = `/remotes/${name}/`;
    const scripts = Array.from(document.querySelectorAll('script[src]'));
    scripts.forEach((s) => {
      const src = s.getAttribute('src') || '';
      if (src.includes(devUrl) || src.includes(prodPrefix)) {
        try { s.remove(); } catch (_) {}
      }
    });
  }
  // Ensure requested remote is registered; if not, try now
  if (!registeredRemotes.has(remoteName)) {
    const info = await resolveRemoteFromManifest(getManifestUrl(remoteName), remoteName);
    await federation.registerRemotes([info]);
    registeredRemotes.add(remoteName);
  }

  if (options.force) {
    // Evict previous container and its JSONP chunk cache to allow refetch
    if (remoteName) {
      evictRemoteRuntime(remoteName);
      removeRemoteScripts(remoteName);
    } else {
      evictRemoteRuntime('remote');
      evictRemoteRuntime('remote2');
      removeRemoteScripts('remote');
      removeRemoteScripts('remote2');
    }
    const infos = [];
    if (!remoteName || remoteName === 'remote') infos.push(await resolveRemoteFromManifest(getManifestUrl('remote'), 'remote'));
    if (!remoteName || remoteName === 'remote2') infos.push(await resolveRemoteFromManifest(getManifestUrl('remote2'), 'remote2'));
    await federation.registerRemotes(infos, { force: true });
  }
  const id = `${remoteName}/Widget`;
  const mod = await federation.loadRemote(id);
  mountFn = mod?.default || mod;
  // If a React root is attached from previous render, unmount before re-rendering
  if (mountEl.__mfReactRoot && typeof mountEl.__mfReactRoot.unmount === 'function') {
    mountEl.__mfReactRoot.unmount();
    delete mountEl.__mfReactRoot;
  }
  mountEl.innerHTML = '';
  mountFn?.(mountEl);
}

document.getElementById('btn-load').addEventListener('click', () => loadWidget('remote'));
document.getElementById('btn-load2').addEventListener('click', () => loadWidget('remote2'));
document.getElementById('btn-reload').addEventListener('click', () => loadWidget('remote', { force: true }));
document.getElementById('btn-reload2').addEventListener('click', () => loadWidget('remote2', { force: true }));

// Auto load once on start for convenience
loadWidget('remote');

function getManifestUrl(name) {
  const isDev = location.hostname === 'localhost' && location.port === '3000';
  if (isDev) {
    return name === 'remote' ? remoteManifestDev : remote2ManifestDev;
  }
  return name === 'remote' ? remoteManifestProd : remote2ManifestProd;
}
