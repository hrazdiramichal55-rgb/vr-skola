// =====================================================================
//  KOSTKOV – HRA SPOLU (více hráčů přes Firebase)
//
//  Žák se přihlásí školním účtem Google (@zsostrovum.cz). Učitel nebo
//  žák založí společný svět a dostane kód, ostatní kód zadají.
//  Ve společném světě se sdílí: stavby (zmeny), návrhy z Dílny od
//  zakladatele a pozice a vzhled hráčů. Batoh má každý svůj.
//
//  Firebase projekt „kostkov-skola“ (tarif Spark). Pravidla databáze
//  pouští jen ověřené školní účty; viz konzole Firebase → Rules.
//  Konfigurace níže není tajná, je vidět v každé webové stránce.
// =====================================================================

const FIREBASE = {
  apiKey: 'AIzaSyAxAQuXGjWefWfwJoufGF_SegGGCnku-EI',
  authDomain: 'kostkov-skola.firebaseapp.com',
  databaseURL: 'https://kostkov-skola-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'kostkov-skola',
  storageBucket: 'kostkov-skola.firebasestorage.app',
  messagingSenderId: '1070328484726',
  appId: '1:1070328484726:web:fea3ae27a28a3a7d90e057',
};
const DOMENA = 'zsostrovum.cz';
const VERZE_SDK = '10.12.2';
const ZNAKY_KODU = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // bez 0/O a 1/I, ať se nepletou

let fb = null;                                            // načtené knihovny Firebase
async function nactiFirebase() {
  if (fb) return fb;
  const z = `https://www.gstatic.com/firebasejs/${VERZE_SDK}/`;
  const [app, auth, db] = await Promise.all([import(z + 'firebase-app.js'), import(z + 'firebase-auth.js'), import(z + 'firebase-database.js')]);
  const aplikace = app.getApps().length ? app.getApp() : app.initializeApp(FIREBASE);
  fb = { ...auth, ...db, auth: auth.getAuth(aplikace), db: db.getDatabase(aplikace) };
  return fb;
}

const CSS = `
.ks-tl{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:30;font:600 15px system-ui,sans-serif;color:#fff;background:#2f6fd6;border:2px solid #bfe0ff;border-radius:12px;padding:10px 16px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}
.ks-tl.online{background:#1f7a4a;border-color:#9ff0c4}
.ks-tl:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}
.ks-okno{position:fixed;inset:0;z-index:60;background:rgba(5,8,16,.65);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.ks-okno[hidden]{display:none!important}
.ks-panel{width:min(560px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid #4a5a78;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box}
.ks-panel h2{margin:0;color:#ffd36b;font-size:24px}
.ks-panel p{margin:0;color:#c9d6ea;line-height:1.45;font-size:15px}
.ks-panel button{font:600 15px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:10px 14px;cursor:pointer}
.ks-panel button:hover:not(:disabled){background:#35466a;border-color:#8fc3ff}
.ks-panel button.hl{background:#2f6fd6;border-color:#bfe0ff}
.ks-panel button:disabled{opacity:.5;cursor:not-allowed}
.ks-panel button:focus-visible,.ks-panel input:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}
.ks-panel input{font:600 20px system-ui,sans-serif;letter-spacing:4px;text-transform:uppercase;color:#fff;background:#08101f;border:2px solid #4a5a78;border-radius:10px;padding:10px 12px;width:100%;box-sizing:border-box}
.ks-panel input.jmeno{letter-spacing:0;text-transform:none;font-size:16px}
.ks-radek{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.ks-radek > *{flex:1;min-width:140px}
.ks-kod{font:800 40px ui-monospace,monospace;letter-spacing:8px;color:#7dffb0;text-align:center;background:#0f1a14;border-radius:12px;padding:10px}
.ks-chyba{color:#ff9f80!important}
.ks-hraci{display:flex;flex-wrap:wrap;gap:6px}
.ks-hraci span{background:#2a3550;border-radius:999px;padding:4px 10px;font-size:14px}
.ks-mala{font-size:13px!important;color:#9fb3cc!important}
`;

// api = funkce hry, viz kostkov.js (sekce „hra spolu“)
export function vytvorSit(api) {
  const styl = document.createElement('style'); styl.textContent = CSS;
  const tlacitko = document.createElement('button'); tlacitko.type = 'button'; tlacitko.className = 'ks-tl'; tlacitko.textContent = 'Hrát spolu';
  const okno = document.createElement('div'); okno.className = 'ks-okno'; okno.hidden = true;
  document.body.append(styl, tlacitko, okno);
  tlacitko.onclick = () => { api.priOtevreni?.(); okno.hidden = false; vykresli(); };
  okno.onclick = (e) => { if (e.target === okno) zavriOkno(); };
  const zavriOkno = () => { okno.hidden = true; };

  let uzivatel = null, jmeno = '', chyba = '', prace = '';
  let svet = null;                 // { kod, info } když jsem ve společném světě
  let odhlaseni = [];              // funkce pro zrušení posluchačů
  let posledniPoslano = 0, posledniPoz = '';
  const hraci = new Map();         // uid → { data }

  // ---------- přihlášení ----------
  async function prihlasit() {
    chyba = ''; prace = 'Načítám přihlášení…'; vykresli();
    try {
      const f = await nactiFirebase();
      const provider = new f.GoogleAuthProvider();
      provider.setCustomParameters({ hd: DOMENA, prompt: 'select_account' });
      let vysledek;
      try { vysledek = await f.signInWithPopup(f.auth, provider); }
      catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { await f.signInWithRedirect(f.auth, provider); return; }
        throw e;
      }
      await zpracujUzivatele(vysledek.user);
    } catch (e) {
      chyba = e.code === 'auth/popup-closed-by-user' ? 'Přihlášení bylo zavřeno. Zkus to znovu.' : 'Přihlášení se nepovedlo (' + (e.code || e.message) + ').';
    }
    prace = ''; vykresli();
  }
  async function zpracujUzivatele(u) {
    if (!u) { uzivatel = null; return; }
    if (!u.email?.toLowerCase().endsWith('@' + DOMENA) || !u.emailVerified) {
      chyba = 'Přihlas se školním účtem @' + DOMENA + '. Jiné účty Kostkov nepustí.';
      await fb.signOut(fb.auth); uzivatel = null; return;
    }
    uzivatel = u;
    // do hry jen křestní jméno a první písmeno příjmení, e-mail se nikam neukládá
    const casti = (u.displayName || 'Hráč').trim().split(/\s+/);
    jmeno = jmeno || (casti[0] + (casti[1] ? ' ' + casti[1][0] + '.' : '')).slice(0, 20);
  }
  async function odhlasit() {
    await opustSvet();
    if (fb) await fb.signOut(fb.auth);
    uzivatel = null; vykresli();
  }
  // po návratu z přesměrování (Quest) a když už je uživatel přihlášený z dřívějška
  async function zkusDrivejsiPrihlaseni() {
    try {
      const f = await nactiFirebase();
      const r = await f.getRedirectResult(f.auth).catch(() => null);
      if (r?.user) await zpracujUzivatele(r.user);
      else if (f.auth.currentUser) await zpracujUzivatele(f.auth.currentUser);
    } catch (e) {}
    vykresli(); obnovTlacitko();
  }

  // ---------- společný svět ----------
  const novyKod = () => Array.from({ length: 5 }, () => ZNAKY_KODU[Math.floor(Math.random() * ZNAKY_KODU.length)]).join('');
  async function zalozSvet() {
    chyba = ''; prace = 'Zakládám svět…'; vykresli();
    try {
      const f = await nactiFirebase();
      let kod = novyKod();
      for (let i = 0; i < 5 && (await f.get(f.ref(f.db, `svety/${kod}/info`))).exists(); i++) kod = novyKod();
      const info = { nazev: 'Svět – ' + jmeno, zakladatel: uzivatel.uid, zakladatelJmeno: jmeno, seed: (Math.random() * 1e9) | 0, vytvoreno: f.serverTimestamp() };
      await f.set(f.ref(f.db, `svety/${kod}/info`), info);
      await f.set(f.ref(f.db, `svety/${kod}/dilna`), JSON.stringify(api.dilna()));
      await pripojit(kod);
    } catch (e) { chyba = 'Svět se nepodařilo založit (' + (e.code || e.message) + ').'; }
    prace = ''; vykresli();
  }
  async function pripojit(kod) {
    kod = (kod || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (kod.length !== 5) { chyba = 'Kód má 5 znaků.'; vykresli(); return; }
    chyba = ''; prace = 'Připojuji se…'; vykresli();
    try {
      const f = await nactiFirebase();
      const [snInfo, snDilna, snZmeny] = await Promise.all(['info', 'dilna', 'zmeny'].map((k) => f.get(f.ref(f.db, `svety/${kod}/${k}`))));
      if (!snInfo.exists()) { chyba = 'Svět s kódem ' + kod + ' neexistuje.'; prace = ''; vykresli(); return; }
      await opustSvet(true);
      const info = snInfo.val();
      const zmeny = new Map();
      snZmeny.forEach((s) => { zmeny.set(s.key.replace(/_/g, ','), s.val()); });
      let dilna = null; try { dilna = snDilna.exists() ? JSON.parse(snDilna.val()) : null; } catch (e) {}
      svet = { kod, info, zakladatel: info.zakladatel === uzivatel.uid };
      api.vstupDoSveta({ seed: info.seed, zmeny, dilna, zakladatel: svet.zakladatel });

      // stavby ostatních
      const zm = f.ref(f.db, `svety/${kod}/zmeny`);
      const priBloku = (s) => { const [x, y, z] = s.key.split('_').map(Number); api.prijmiBlok(x, y, z, s.val()); };
      odhlaseni.push(f.onChildAdded(zm, priBloku), f.onChildChanged(zm, priBloku));
      // návrhy z Dílny od zakladatele
      let prvniDilna = true;
      odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/dilna`), (s) => {
        if (prvniDilna) { prvniDilna = false; return; }
        if (svet.zakladatel || !s.exists()) return;
        try { api.prijmiDilnu(JSON.parse(s.val())); } catch (e) {}
      }));
      // ostatní hráči
      const hr = f.ref(f.db, `svety/${kod}/hraci`);
      const priHraci = (s) => { if (s.key === uzivatel.uid) return; hraci.set(s.key, s.val()); api.hrac(s.key, s.val()); vykresli(); obnovTlacitko(); };
      odhlaseni.push(f.onChildAdded(hr, priHraci), f.onChildChanged(hr, priHraci),
        f.onChildRemoved(hr, (s) => { hraci.delete(s.key); api.hrac(s.key, null); vykresli(); obnovTlacitko(); }));
      // já: vzhled jednou, pozice průběžně; po odpojení se záznam smaže
      const ja = f.ref(f.db, `svety/${kod}/hraci/${uzivatel.uid}`);
      await f.set(ja, { j: jmeno, v: JSON.stringify(api.mujVzhled()), x: 0, y: 0, z: 0, r: 0, t: f.serverTimestamp() });
      f.onDisconnect(ja).remove();
    } catch (e) { chyba = 'Připojení se nepovedlo (' + (e.code || e.message) + ').'; svet = null; }
    prace = ''; vykresli(); obnovTlacitko();
  }
  async function opustSvet(bezObnovy) {
    if (!svet) return;
    odhlaseni.forEach((f) => f()); odhlaseni = [];
    for (const uid of hraci.keys()) api.hrac(uid, null);
    hraci.clear();
    try { await fb.remove(fb.ref(fb.db, `svety/${svet.kod}/hraci/${uzivatel.uid}`)); } catch (e) {}
    svet = null;
    if (!bezObnovy) api.zpetDoMehoSveta();
    vykresli(); obnovTlacitko();
  }

  // ---------- volá hra ----------
  function posliBlok(x, y, z, id) {
    if (!svet || !fb) return;
    fb.set(fb.ref(fb.db, `svety/${svet.kod}/zmeny/${x}_${y}_${z}`), id).catch(() => {});
  }
  function posliDilnu(d) {
    if (!svet?.zakladatel || !fb) return;
    fb.set(fb.ref(fb.db, `svety/${svet.kod}/dilna`), JSON.stringify(d)).catch(() => {});
  }
  function posliPozici(p) {              // p = { x, y, z, r }, nejvýš ~7× za sekundu
    if (!svet || !fb) return;
    const t = performance.now();
    if (t - posledniPoslano < 140) return;
    const klic = [p.x, p.y, p.z, p.r].map((v) => v.toFixed(2)).join(',');
    if (klic === posledniPoz) return;
    posledniPoslano = t; posledniPoz = klic;
    fb.update(fb.ref(fb.db, `svety/${svet.kod}/hraci/${uzivatel.uid}`), { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), r: +p.r.toFixed(2) }).catch(() => {});
  }
  function posliVzhled() {
    if (!svet || !fb) return;
    fb.update(fb.ref(fb.db, `svety/${svet.kod}/hraci/${uzivatel.uid}`), { v: JSON.stringify(api.mujVzhled()) }).catch(() => {});
  }

  // ---------- okno ----------
  function obnovTlacitko() {
    tlacitko.classList.toggle('online', !!svet);
    tlacitko.textContent = svet ? `Společný svět ${svet.kod} · ${hraci.size + 1} ${hraci.size + 1 < 5 ? 'hráči' : 'hráčů'}` : 'Hrát spolu';
  }
  const el = (tag, text, trida) => { const e = document.createElement(tag); if (text) e.textContent = text; if (trida) e.className = trida; return e; };
  const tl = (text, akce, trida) => { const b = el('button', text, trida); b.type = 'button'; b.onclick = akce; if (prace) b.disabled = true; return b; };
  function vykresli() {
    if (okno.hidden) return;
    okno.innerHTML = '';
    const p = el('div', '', 'ks-panel');
    p.append(el('h2', 'Hrát spolu'));
    if (!uzivatel) {
      p.append(el('p', `Ve společném světě stavíte všichni najednou a vidíte se navzájem. Přihlas se školním účtem Google (@${DOMENA}).`));
      p.append(tl('Přihlásit se školním účtem', prihlasit, 'hl'));
      p.append(el('p', 'Do hry se ukládá jen tvoje křestní jméno a první písmeno příjmení. E-mail ostatní neuvidí.', 'ks-mala'));
    } else if (!svet) {
      p.append(el('p', `Přihlášen(a): ${jmeno}`));
      const zal = el('div', '', 'ks-radek');
      zal.append(tl('Založit společný svět', zalozSvet, 'hl'));
      p.append(el('p', 'Založíš nový svět s tvými návrhy z Dílny a dostaneš kód pro ostatní.', 'ks-mala'), zal);
      const vstup = el('input'); vstup.maxLength = 5; vstup.placeholder = 'KÓD'; vstup.setAttribute('aria-label', 'Kód světa');
      vstup.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') pripojit(vstup.value); };
      const r = el('div', '', 'ks-radek'); r.append(vstup, tl('Připojit se', () => pripojit(vstup.value)));
      p.append(el('p', 'Nebo zadej kód, který ti dal učitel nebo kamarád:', 'ks-mala'), r);
      p.append(tl('Odhlásit se', odhlasit));
    } else {
      p.append(el('p', svet.zakladatel ? 'Tvůj společný svět. Řekni ostatním tento kód:' : `Jsi ve společném světě hráče ${svet.info.zakladatelJmeno}. Kód:`));
      p.append(el('div', svet.kod, 'ks-kod'));
      const hr = el('div', '', 'ks-hraci');
      hr.append(el('span', jmeno + ' (ty)'));
      for (const h of hraci.values()) hr.append(el('span', h.j || 'Hráč'));
      p.append(el('p', 'Ve světě jsou:', 'ks-mala'), hr);
      p.append(el('p', svet.zakladatel ? 'Co změníš v Dílně, uvidí po chvíli všichni.' : 'Bloky, kytky a postavičky navrhl zakladatel světa. Tvůj batoh je jen tvůj.', 'ks-mala'));
      const r = el('div', '', 'ks-radek');
      r.append(tl('Odejít do mého světa', () => opustSvet()), tl('Hrát', zavriOkno, 'hl'));
      p.append(r);
    }
    if (prace) p.append(el('p', prace));
    if (chyba) p.append(el('p', chyba, 'ks-chyba'));
    if (!svet) p.append(tl('Zavřít', zavriOkno));
    okno.append(p);
    okno.querySelector('input')?.focus();
  }

  // klávesy v okně nepatří hře
  const priKlavese = (e) => { if (!okno.hidden) { e.stopPropagation(); if (e.key === 'Escape') zavriOkno(); } };
  window.addEventListener('keydown', priKlavese, true);
  zkusDrivejsiPrihlaseni();

  return {
    posliBlok, posliDilnu, posliPozici, posliVzhled,
    jeOnline: () => !!svet,
    jsemZakladatel: () => !!svet?.zakladatel,
    zobrazTlacitko: (z) => { tlacitko.hidden = !z; },
    async zrus() {
      window.removeEventListener('keydown', priKlavese, true);
      await opustSvet(true);
      styl.remove(); tlacitko.remove(); okno.remove();
    },
  };
}
