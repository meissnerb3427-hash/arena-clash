/* Arena Clash – Neue Fassungen ankommen lassen. Das Spiel bekommt fast jeden Tag ein Update, und jeder soll die neueste Fassung haben.
   Browser und installierte Web-App: Beim Öffnen holt sw.js immer die neuesten Dateien. Wer das Spiel nur aus dem Hintergrund zurückholt, hat noch die alte, dann lädt main.js die Seite neu.
   Android-App (APK): Die Spieldateien liegen fest in der App. Hier wird die neue Fassung geladen, jede Datei geprüft (SHA-256 aus version.json) und in localStorage abgelegt („ac_neu“).
   Beim nächsten Start nimmt das kleine Skript ganz oben in index.html sie statt der mitgelieferten. Kein DOM. */
(function(){
'use strict';
const AC=window.AC,HOME='https://meissnerb3427-hash.github.io/arena-clash/';
const num=v=>String(v||'').split('.').reduce((a,b)=>a*1000+(parseInt(b,10)||0),0),newer=(a,b)=>num(a)>num(b);
const get=async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error(url+': '+r.status);return r;};
const sha=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
let run=null;
const U=AC.Update={HOME,newer,
  ready:'',   // diese Fassung ist nach dem Neuladen da
  apk:'',     // diese Fassung braucht eine neue App-Datei
  at:0,       // wann zuletzt nachgesehen wurde
  same:false, // zuletzt war unsere die neueste
  wlan:false, // Android 17 lässt diese App-Datei nicht ins eigene WLAN, da hilft nur eine neue
  /* Nachsehen, ob es eine neuere Fassung gibt, und sie in der Android-App gleich laden. Ohne Internet passiert nichts. */
  check(){if(AC.LADEN==='ios')return Promise.resolve('');   // dort kommt jede neue Fassung über den App Store (Regel von Apple)
    return run||(run=look().catch(()=>{}).then(()=>{run=null;return U.ready;}));}
};
/* App-Dateien vor 5.4.2 waren für Android 17 gemacht, und dort sperrt das System ihnen das eigene WLAN: Zwei Freunde zu Hause finden sich oft nicht. Das lässt sich nicht nachladen, deshalb bittet das Spiel dort um die neue App.
   Im Namen des Browsers steht oft nur noch „Android 10“, die richtige Nummer gibt es auf Nachfrage */
const gesperrt=async()=>{if(!newer('5.4.2',window.acApp)||AC.LADEN)return false;let n=+(/Android (\d+)/.exec(navigator.userAgent)||[])[1]||0;try{n=Math.max(n,parseInt((await navigator.userAgentData.getHighEntropyValues(['platformVersion'])).platformVersion,10)||0);}catch(e){}return n>=17;};
async function look(){
  U.at=Date.now();if(window.Capacitor)U.wlan=await gesperrt();
  const app=!!window.Capacitor,m=await(await get((app?HOME:'')+'version.json')).json();U.same=!newer(m.v,AC.VERSION);
  if(U.same){U.ready=U.apk='';return;}
  if(app){
    if(newer(m.apk,window.acApp)){U.apk=m.v;return;}
    if(localStorage.getItem('ac_alt')===m.v)return;   // diese Fassung ist hier schon zweimal nicht gestartet
    await load(m);
  }
  U.ready=m.v;
}
async function load(m){
  let da=null;try{da=JSON.parse(localStorage.getItem('ac_neu'));}catch(e){}
  if(da&&da.v===m.v)return;
  const files={};
  await Promise.all(Object.entries(m.files).map(async([f,h])=>{const t=await(await get(HOME+f+'?v='+m.v)).text();if(await sha(t)!==h)throw new Error('Prüfsumme: '+f);files[f]=t;}));   // passt eine Datei nicht, wird nichts übernommen. ?v= gegen alte Kopien auf den Zwischenspeichern von GitHub
  const html=files['index.html'];delete files['index.html'];
  try{localStorage.setItem('ac_neu',JSON.stringify({v:m.v,html,files}));}catch(e){U.apk=m.v;throw e;}   // kein Platz: Dann hilft nur die neue App-Datei
}
})();
