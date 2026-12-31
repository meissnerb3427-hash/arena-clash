/* Nur in der Prüf-Fassung der iPhone-App (tools/ios/bauen.sh pruefen): führt aus, was tests/iphone.mjs schickt, und meldet das Ergebnis zurück. In keiner echten Fassung enthalten. */
(() => {
  const ort = 'http://localhost:9460/', fehler = [];
  // Das Spiel malt in dieser Fassung nur alle __takt Millisekunden ein Bild: Der Mac bei GitHub käme sonst nicht hinterher. 0 = volles Tempo
  const bild = requestAnimationFrame.bind(window); window.__takt = 50; window.requestAnimationFrame = f => __takt ? setTimeout(() => bild(f), __takt) : bild(f);
  addEventListener('error', e => fehler.push(e.message + ' [' + String(e.filename).split(/[\\/?]/).filter(x => /\.js$|\.html$/.test(x)).pop() + ':' + e.lineno + ':' + e.colno + ' ' + String(e.error && e.error.stack || '').split('\n').slice(0, 4).map(z => z.replace(/@.*\/([^/?]*)(\?[^:]*)?(:\d+:\d+)$/, '@$1$3')).join(' < ') + ']'));   // mit Stelle, sonst rät man
  const l = window.__finger = []; for (const t of ['touchstart', 'touchend', 'touchcancel', 'contextmenu', 'mouseup', 'click']) addEventListener(t, e => { l.push((t === 'click' ? e.isTrusted ? 'Klick vom Gerät' : e.detail ? 'Klick nachgeholt' : 'Klick vom Test' : t) + ' ' + Math.round(performance.now()) + ' ' + ((e.target.closest && e.target.closest('[id]') || e.target).id || e.target.tagName)); if (l.length > 600) l.shift(); }, true);   // was vom Finger ankommt
  addEventListener('unhandledrejection', e => fehler.push(String(e.reason && e.reason.message || e.reason)));
  (async () => {
    for (;;) try {
      const a = await (await fetch(ort + 'auftrag', { cache: 'no-store' })).json(); if (!a.n) continue;
      const d = { n: a.n }; try { d.wert = await (0, eval)('(' + a.f + ')')(a.a); } catch (e) { d.fehler = e.message; }
      d.seite = fehler.splice(0); await fetch(ort + 'antwort', { method: 'POST', body: JSON.stringify(d) });
    } catch (e) { await new Promise(r => setTimeout(r, 300)); }
  })();
})();
