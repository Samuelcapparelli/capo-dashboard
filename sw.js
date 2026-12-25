// Service Worker: App-Gerüst und Logo offline (Cache zuerst), Daten frisch (Netz zuerst, Cache als Rückfall).
// Jede Version ist ein eigener, vollständiger Cache, der nach dem Laden nie mehr verändert wird: Alte und neue Dateien
// mischen sich nicht. Ein Update kommt nur über eine neue sw.js (tools/build.mjs setzt VERSION).
const VERSION = "app-edaf6cba12"; // der Build setzt hier den Inhalts-Hash ein
const LOKAL = VERSION === "app-lokal";
const SHELL = [
  "./", "index.html", "manifest.webmanifest", "css/app.css",
  "js/theme-init.js", "js/sperre.js", "js/main.js", "js/config.js", "js/supa.js", "js/cal.js", "js/util.js", "js/store.js", "js/data.js", "js/bwl.js", "js/todos.js", "js/ui.js", "js/motion.js", "js/plan.js", "js/charts.js",
  "js/views/shared.js", "js/views/heute.js", "js/views/studium.js", "js/views/diplomarbeit.js", "js/views/content.js", "js/views/capo.js", "js/views/kalender.js", "js/views/mails.js",
  "assets/capo-logo.png", "assets/capo-mask@2x.png",
  "assets/fonts/Switzer-Regular.woff2", "assets/fonts/Switzer-Medium.woff2",
  "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/favicon.png",
];

// Update immer frisch vom Server holen: Der Browser hält Dateien von GitHub Pages 10 Minuten im eigenen Speicher. Ohne
// «reload» und ?v= landet sonst die alte Version im neuen Cache, und das iPad bleibt trotz Neustart darauf stehen.
// Jede Datei wird mit der Prüfsumme aus dem Build verglichen. Passt etwas nicht (GitHub hat noch nicht alles verteilt),
// bleibt die bisherige Version unverändert aktiv und der nächste Versuch beginnt von vorn.
const SUMMEN = {"./":"ff1b780f2b828b761659e389498f68781bfb3400bf864019e25e675466883e72","index.html":"ff1b780f2b828b761659e389498f68781bfb3400bf864019e25e675466883e72","manifest.webmanifest":"64414fb657e21625fd031e0a9a8e2e858ac9555e5a920234c93f9a5b6183a984","css/app.css":"0988cc11fc45216f8c03ae48cd9f4165af00b1c0d2158abd8220bb79cff706fc","js/theme-init.js":"1baab5310dc526e6d6e27f6ff9a915aa2edd4c8623a6b20354db94ad96f0baef","js/sperre.js":"4494e0de6fe2d20c3e84fc92f53800a2baa0142cf75bd41e5dd9f624e49efd65","js/main.js":"40f8cbb82858b54c05c2219a2ae76906fc5aabea00d440f9082562c2c4139072","js/config.js":"7dd485bfa8d0359ee20bddc52aa3bceb39ee53227dc3b64448506b3fd8c8a934","js/supa.js":"eb55fe4be0289c7ecfb28987df58bda3b7d85f4e11e34f8558e818aa5918889d","js/cal.js":"390b970443a792272cf707f9f185ceb913ee0b05709ef479b985107de3c0dd16","js/util.js":"392d3573878be899202427ebf3e36ab28c38f75cc4b88e57cbc561f0c53f8d42","js/store.js":"ea6739155a51b0ec21856d94fdaf62726f85756a29ee3427246b35f94eb517b2","js/data.js":"c117feff84d4c419c08e7b144576017c17511e66c98c2896ca176ed43a3a6f44","js/bwl.js":"d5b7d975f89f7bff7941e97de60cb93512d27e21036e933238ab7223fe4c3956","js/todos.js":"dd065b9d3948524977d705d880cd00c9757121c1dd5b9acd3bd2094eb1049adc","js/ui.js":"57f29e6fa9827f0aadb7ae7e04d086413dea39eacf96439316e07d21fc1a7265","js/motion.js":"2868f8b84366adcea1ac18fa60dee8414ea13f53739eca1fa9947aa992580cae","js/plan.js":"341e8868ed92735209aab3af28873bcd43f9e14dff533da673001eeaaac9fad8","js/charts.js":"7bc45c3c94f667212de6f5d86e182bc8b0bddd852ff289bdc5f2718135c653f9","js/views/shared.js":"9c520b14f68009a79a9ad330f0edd4c5b10df0362619c2fd8789ace1b29e600f","js/views/heute.js":"89b13563691d523f03f1141a96fa98cff8a15419e100969207b05bdb69c7288b","js/views/studium.js":"56ef8bc693bfb25552bbbe520c310739c07a435c2f1a90c491b3b130b7a1ab18","js/views/diplomarbeit.js":"4824c398f28250b58db55d42e2f9a657a15357a51c5c44107e6e2d64093a4069","js/views/content.js":"e4c00997f17b8e1617b66c1aefd86f361220857f07ad86a77aa35b2dd76fa7b9","js/views/capo.js":"2fcf5843cb87e9930c24febac9a6b108b58823fb4c253cbff60373329a5c77c5","js/views/kalender.js":"639b8864117302d4b5b717e7485a6da1476226eb52c7e25c13ee134a0932759d","js/views/mails.js":"34aa66a99845ef75586bf3fb63ad450d27a1a808a00bcac03204a4ec3acd02f3","assets/capo-logo.png":"592643bb06eae48977a715ab3af175344bf0e3c14f9e96c31c9cddaceac280b4","assets/capo-mask@2x.png":"8e2175adc0e38a4166b22a651e9d6d25fae9894a3f6a9626795b033543f8face","assets/fonts/Switzer-Regular.woff2":"aefa3d21af6adb6dd53246ff86e1d8e7eaf36a8d792dd59136cced309e3c8862","assets/fonts/Switzer-Medium.woff2":"2ea341e35c0d0d00c13adec869b573297d25326140ca40fbe354a9bee468808e","icons/apple-touch-icon.png":"859e1315fbb1e45e9af27f71be9fe65774dfc110c661614f456e204b6644cd5d","icons/icon-192.png":"8e50ee3046dfceaa8ca5f5e75e515d2155d1e061c92fdf5b8dbe0fa2a0f527f1","icons/icon-512.png":"f2ca088312a83f147998bfc66e8dea0151a6b3910249de3d14cedd790c0e0235","icons/favicon.png":"ef628a67a4e97048a01f935d30178b1cdc1722fd4363262c34d07287aad825db"}; // der Build setzt hier die Prüfsummen ein
const summe = async b => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("");
async function laden() {
  const c = await caches.open(VERSION);
  try {
    await Promise.all(SHELL.map(async u => {
      const r = await fetch(`${u}?v=${VERSION}`, { cache: "reload" });
      if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`);
      if (SUMMEN[u] && await summe(await r.clone().arrayBuffer()) !== SUMMEN[u]) throw new Error(`${u}: noch nicht aktuell`);
      await c.put(u, r);
    }));
  } catch (e) { await caches.delete(VERSION); throw e; }
}
self.addEventListener("install", e => { e.waitUntil(laden().then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const alt = (await caches.keys()).filter(k => k !== VERSION);
    // Seiten aus der Zeit vor dem 25.12.2026 (Cache «dash-…») können sich nicht selbst neu laden: einmal von hier aus
    const offen = alt.some(k => k.startsWith("dash-")) ? await self.clients.matchAll({ type: "window" }) : [];
    await Promise.all(alt.map(k => caches.delete(k)));
    await self.clients.claim();
    for (const c of offen) c.navigate(c.url).catch(() => {});
  })());
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  // Fremde Server (Supabase, Wetter) nicht anfassen: den letzten Stand hält die App selbst
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.endsWith("/version.json")) return;
  const ausCache = async () => (await caches.open(VERSION)).match(e.request, { ignoreSearch: true });
  // Eigene Daten (bwl.json): Netz zuerst, Cache als Rückfall
  if (url.pathname.includes("/data/")) {
    e.respondWith(fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(url.pathname, copy)); }
      return r;
    }).catch(async () => (await ausCache()) || Response.error()));
    return;
  }
  // App-Gerüst: Cache zuerst. Beim Entwickeln Netz zuerst, damit Änderungen sofort da sind
  e.respondWith(LOKAL
    ? fetch(e.request).catch(async () => (await ausCache()) || Response.error())
    : ausCache().then(hit => hit || fetch(e.request)));
});
