@module-federation/runtime: Force re-register does not re-request previously loaded expose chunks (classic container)

Summary
- Using the runtime API with a classic container (`entry`, `type: 'global'`, `entryGlobalName`), calling `registerRemotes([...], { force: true })` after a remote rebuild re-fetches the container script, but previously loaded async expose chunks (e.g., `__federation_expose_*`) are not requested again. The internal JSONP chunk state appears to remain "installed", so the loader short-circuits and no network request is made for the expose chunk.

Expected
- After `registerRemotes([remote], { force: true })` (or an equivalent API), the runtime should ensure the remote’s expose chunks are refetched if they changed, or provide an official way to fully evict the remote and its chunk loader state so the next `loadRemote` triggers network requests.

Actual
- The container is reinitialized, but expose chunks that were previously loaded are not re-requested; the loader believes they’re already installed. No network request is fired for `__federation_expose_*` files until we manually clear the global JSONP state and remove prior `<script>` tags.

Minimal Repro
- Repo in this zip shows:
  - Host (rsbuild) using `@module-federation/runtime` with classic container entry resolved from an MF 2.0 manifest.
  - Remote (rsbuild) exposes `./Widget`, global container `remote`, emits `mf-manifest.json` and async expose chunk(s).
  - Optional Remote2 (same idea) to demonstrate shared React.
  - `scripts/prepare-dist.mjs` and `server.mjs` to serve a single-bundle prod-like setup.

Key host code: `apps/host/src/main.js`
- Initialize via `createInstance({ name: 'host' })`.
- Resolve manifest(s) to container entry URL(s) and `registerRemotes([...])`.
- Load an expose via `federation.loadRemote('remote/Widget')`.
- To force update, call `registerRemotes([...], { force: true })` and then `loadRemote` again.

Steps to Reproduce (Dev)
1) `npm run dev:remote` (http://localhost:3001) and `npm run dev:host` (http://localhost:3000)
2) Open host, click “Load Remote 1”.
3) Edit `apps/remote/src/Widget.js` to change output; save to rebuild.
4) Click “Force Reload Remote 1” — expect re-fetch of container + expose chunk; actual: expose chunk not re-requested without workaround.

Steps to Reproduce (Prod-like single port)
1) `npm run build:run` (serves at http://localhost:5000)
2) Open host, click “Load Remote 1”.
3) Change `apps/remote/src/Widget.js`, rebuild remote (`npm run build:remote`), then `npm run bundle`.
4) Click “Force Reload Remote 1” — same result unless workaround is used.

Environment
- `@module-federation/runtime`: see package-lock in zip
- Bundler: rsbuild + `@module-federation/enhanced` (rspack)
- Browser: Chrome latest

Workaround
Before forcing re-register, evict the container and JSONP state and remove prior script tags:

```
function evictRemoteRuntime(name) {
  try { delete window[name]; } catch {}
  const chunkGlobal = name === 'remote' ? 'webpackChunk_remote' : `webpackChunk_${name}`;
  try { delete window[chunkGlobal]; } catch {}
}
function removeRemoteScripts(name) {
  const devUrl = name === 'remote' ? 'localhost:3001' : 'localhost:3002';
  const prodPrefix = `/remotes/${name}/`;
  Array.from(document.querySelectorAll('script[src]'))
    .forEach(s => {
      const src = s.getAttribute('src') || '';
      if (src.includes(devUrl) || src.includes(prodPrefix)) s.remove();
    });
}
// Then call registerRemotes([...], { force: true }) and loadRemote again
```

Request / Proposal
- Provide an official runtime API to “fully unload” a remote (container + JSONP state + injected scripts), or make `{ force: true }` imply full eviction so the next `loadRemote` fetches expose chunks again.
- Alternatively, document a recommended pattern for cache-busting expose chunks in classic container mode.
