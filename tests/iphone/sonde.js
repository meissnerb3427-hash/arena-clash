/* Nur in der Prüf-Fassung der iPhone-App (tools/ios/bauen.sh pruefen): führt aus, was tests/iphone.mjs schickt, und meldet das Ergebnis zurück. In keiner echten Fassung enthalten. */
(() => {
  const ort = 'http://localhost:9460/', fehler = [];
  addEventListener('error', e => fehler.push(e.message)); addEventListener('unhandledrejection', e => fehler.push(String(e.reason && e.reason.message || e.reason)));
  (async () => {
    for (;;) try {
      const a = await (await fetch(ort + 'auftrag', { cache: 'no-store' })).json(); if (!a.n) continue;
      const d = { n: a.n }; try { d.wert = await (0, eval)('(' + a.f + ')')(a.a); } catch (e) { d.fehler = e.message; }
      d.seite = fehler.splice(0); await fetch(ort + 'antwort', { method: 'POST', body: JSON.stringify(d) });
    } catch (e) { await new Promise(r => setTimeout(r, 300)); }
  })();
})();
