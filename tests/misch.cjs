// Zwei Fassungen im selben Raum: Der Gastgeber hat schon die neue, der Freund noch die von gestern, oder umgekehrt. Spielt alles aus lag.cjs durch,
// der Gast kommt dabei aus einer eigenen Welt mit den Spieldateien der anderen Fassung. Aufruf, eine ältere Fassung liegt in einem eigenen Ordner:
//   git worktree add ../alt 80ce059
//   GAST=../alt node tests/misch.cjs     (neuer Gastgeber, alter Gast)
//   HOST=../alt node tests/misch.cjs     (alter Gastgeber, neuer Gast)
// Was hier durchfällt, darf nur sein, was auch die alte Fassung allein nicht kann (HOST=../alt GAST=../alt). Kommt etwas anderes dazu, gehört AC.NET hochgezählt.
const fs = require('fs'), path = require('path'), vm = require('vm'), Module = require('module');
const HIER = path.join(__dirname, '..'), ort = v => path.resolve(process.env[v] || HIER), HOST = ort('HOST'), GAST = ort('GAST');
const f = path.join(__dirname, 'lag.cjs'); let s = fs.readFileSync(f, 'utf8'); const dateien = [...s.matchAll(/require\('\.\.\/(\w+\.js)'\)/g)].map(m => m[1]);

// Der Gast: eigene Welt, aber derselbe gestellte Zufall wie beim Gastgeber
const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => Math.random();
const welt = vm.createContext({ console, Math: M, setTimeout, clearTimeout, setInterval, clearInterval, atob, btoa, performance });
globalThis.gastWelt = () => { for (const d of dateien) vm.runInContext(fs.readFileSync(path.join(GAST, d), 'utf8'), welt, { filename: path.join(GAST, d) }); return vm.runInContext('AC', welt); };

const mal = (a, b) => { if (!s.includes(a)) throw new Error('lag.cjs hat sich geändert, nicht gefunden: ' + a); s = s.split(a).join(b); };
for (const d of dateien) mal(`require('../${d}')`, `require(${JSON.stringify(path.join(HOST, d))})`);
mal('const AC = globalThis.AC,', 'const GASTAC = globalThis.gastWelt(), AC = globalThis.AC,'); mal('new AC.ClientView(', 'new GASTAC.ClientView(');
const nummer = o => /AC\.VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(o, 'data.js'), 'utf8'))[1]; console.log(`Gastgeber ${nummer(HOST)}, Gast ${nummer(GAST)}`);
const m = new Module(f, module); m.filename = f; m.paths = module.paths; m._compile(s, f);
