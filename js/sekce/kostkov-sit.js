// =====================================================================
//  KOSTKOV – HRA SPOLU (více hráčů přes Firebase)
//
//  Každý se přihlásí školním účtem Google (@zsostrovum.cz). Žáci z jiných
//  škol jménem a kódem – účet jim založí učitel v konzoli (hoste/{uid}).
//  Společné světy zakládají jen učitelé (seznam „ucitele“ v databázi
//  spravuje superadmin v konzoli kostkov-konzole.html). Žáci se připojí
//  kódem. Učitel, který svět založil (a superadmin), je jeho správce:
//  může vyhodit nebo zablokovat hráče, zamknout stavění, svolat žáky
//  k sobě, přepnout den a noc, svět zavřít nebo smazat.
//  Každé připojení se zapisuje do „navstevy“ (kdo, kdy, jak dlouho).
//
//  Ve společném světě se sdílí: stavby (zmeny), návrhy z Dílny od
//  zakladatele a pozice a vzhled hráčů. Batoh má každý svůj.
//  Do databáze se ukládá jen křestní jméno a první písmeno příjmení žáka.
//
//  Firebase projekt „kostkov-skola“ (tarif Spark). Pravidla databáze
//  jsou v souboru firebase-pravidla.json v kořeni repozitáře.
//  Konfigurace níže není tajná, je vidět v každé webové stránce.
// =====================================================================

export const FIREBASE = {
  apiKey: 'AIzaSyAxAQuXGjWefWfwJoufGF_SegGGCnku-EI',
  authDomain: 'kostkov-skola.firebaseapp.com',
  databaseURL: 'https://kostkov-skola-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'kostkov-skola',
  storageBucket: 'kostkov-skola.firebasestorage.app',
  messagingSenderId: '1070328484726',
  appId: '1:1070328484726:web:fea3ae27a28a3a7d90e057',
};
export const DOMENA = 'zsostrovum.cz';
export const VELIKOST_SVETA = 384;
// týmy ve společném světě (soutěží, kdo dřív dojde dál v cestě věků); jména z Moravského krasu
export const VYCHOZI_TYMY = [
  { n: 'Mamuti', barva: '#d8913a' }, { n: 'Netopýři', barva: '#8a6ad8' }, { n: 'Krápníky', barva: '#4ab8d8' },
  { n: 'Rysi', barva: '#d8c83a' }, { n: 'Sovy', barva: '#9aa4b4' }, { n: 'Medvědi', barva: '#a0603a' },
];
export const VELIKOST_TYMU = 5;
// žebříček týmů: [{ id, n, barva, clenu, objevu, vek, vekN }] seřazený od nejlepšího
// body ze soutěže: vědomostní souboj (nejrychlejší správný tým 3, další 1) a splněné úkoly učitele (2)
function bodyTymu(tymy) {
  const body = {}, souboje = {};
  for (const [id, t] of Object.entries(tymy || {})) {
    body[id] = 0;
    for (const [k, v] of Object.entries(t.objevy || {})) {
      if (k.startsWith('ukol_')) body[id] += 2;
      if (k.startsWith('vyzva_')) body[id] += 1;               // splněná výzva s odměnou
      if (k.startsWith('soutez_')) (souboje[k] = souboje[k] || []).push([id, v?.kdy || 0]);
    }
  }
  for (const odpovedi of Object.values(souboje)) odpovedi.sort((a, b) => a[1] - b[1]).forEach(([id], i) => { body[id] += i === 0 ? 3 : 1; });
  return body;
}
export function zebricek(tymy) {
  const body = bodyTymu(tymy);
  return Object.entries(tymy || {}).map(([id, t]) => {
    const objevy = Object.keys(t.objevy || {}).filter((x) => OBJEVY[x]);
    const vek = vekObjevu(new Set(objevy));
    const ukolu = Object.keys(t.objevy || {}).filter((x) => x.startsWith('ukol_')).length;
    const uroven = Object.keys(t.objevy || {}).filter((x) => x.startsWith('uh_')).length;   // splněné úkoly kmene
    return { id, n: t.n, barva: t.barva, clenu: Object.keys(t.clenove || {}).length, jmena: Object.values(t.clenove || {}), objevu: objevy.length, vek, vekN: VEKY[vek].n, dny: t.dny || 0, ukolu, uroven, body: body[id] || 0 };
  }).sort((a, b) => b.vek - a.vek || b.dny - a.dny || b.objevu - a.objevu || a.n.localeCompare(b.n));
}                         // svět má VELIKOST × VELIKOST bloků (hra i konzole)
export const SUPERADMIN = 'hrazdira@zsostrovum.cz';       // stejný e-mail je napsaný v pravidlech databáze
import { vytvorHlas, ZPRAVY } from './kostkov-hlas.js';
import { VEKY, vekObjevu, OBJEVY } from './kostkov-objevy-data.js';
export { ZPRAVY };
const VERZE_SDK = '10.12.2';
const ZNAKY_KODU = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // bez 0/O a 1/I, ať se nepletou
const TEP = 30000;                                          // jak často se obnovuje „do kdy“ u návštěvy (ms)

// klíč v databázi z e-mailu (tečky v klíči nejdou, pravidla dělají totéž)
export const klicEmailu = (email) => (email || '').toLowerCase().replace(/\./g, ',');
export const krestniJmeno = (u) => {
  const casti = (u?.displayName || 'Hráč').trim().split(/\s+/);
  return (casti[0] + (casti[1] ? ' ' + casti[1][0] + '.' : '')).slice(0, 20);
};

let fb = null;                                            // načtené knihovny Firebase
export async function nactiFirebase() {
  if (fb) return fb;
  const z = `https://www.gstatic.com/firebasejs/${VERZE_SDK}/`;
  const [app, auth, db] = await Promise.all([import(z + 'firebase-app.js'), import(z + 'firebase-auth.js'), import(z + 'firebase-database.js')]);
  const aplikace = app.getApps().length ? app.getApp() : app.initializeApp(FIREBASE);
  fb = { ...auth, ...db, auth: auth.getAuth(aplikace), db: db.getDatabase(aplikace) };
  return fb;
}
// ---------- žáci z jiných škol (hosté) ----------
// Učitel jim v konzoli založí účet: přihlašovací jméno + kód. Ve Firebase je to účet
// e-mail/heslo s vymyšleným e-mailem login@HOST_DOMENA (nikam se neposílá).
// Do hry je pustí jen záznam hoste/{uid}, který smí zapsat jen učitel (pravidla DB).
export const HOST_DOMENA = 'hoste.kostkov-skola.firebaseapp.com';
export const jeHost = (u) => !!u?.email?.toLowerCase().endsWith('@' + HOST_DOMENA);
const bezDiakritiky = (t) => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
// co žák napíše do pole „Jméno“ → přihlašovací jméno (malá písmena, bez háčků, tečky místo mezer)
export const upravLogin = (t) => bezDiakritiky(t).toLowerCase().trim().replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '').replace(/\.{2,}/g, '.').replace(/^\.|\.$/g, '').slice(0, 30);
export const upravKod = (t) => bezDiakritiky(t).toLowerCase().replace(/\s+/g, '');
const SLOVA_KODU = ['krtek', 'liska', 'sova', 'jezek', 'rys', 'vlk', 'mlok', 'bobr', 'datel', 'jelen', 'srna', 'zajic', 'vydra', 'mamut', 'kapr', 'sumec', 'buk', 'dub', 'lipa', 'smrk', 'skala', 'potok', 'kamen', 'mech', 'houba', 'luna', 'hvezda', 'mrak'];
export const novyKodHosta = () => {
  let k = SLOVA_KODU[Math.floor(Math.random() * SLOVA_KODU.length)];
  while (k.length < 7) k += Math.floor(Math.random() * 10);
  return k;
};
// jméno do hry: „Jan Novák“ → „Jan N.“ (stejně jako u školních účtů)
export const kratkeJmeno = (t) => krestniJmeno({ displayName: t });
// druhá instance Firebase, ať se učitel při zakládání účtu neodhlásí
async function druhaAuth() {
  const f = await nactiFirebase();
  const app = await import(`https://www.gstatic.com/firebasejs/${VERZE_SDK}/firebase-app.js`);
  const druha = app.getApps().find((a) => a.name === 'zakladani') || app.initializeApp(FIREBASE, 'zakladani');
  return { f, a: f.getAuth(druha) };
}
// založí účet hosta (jen učitel); vrací { uid, login, kod, j, skola }
export async function zalozHosta(ucitel, celeJmeno, skola, prani) {
  const { f, a } = await druhaAuth();
  const zaklad = upravLogin(prani || celeJmeno) || 'zak';
  const kod = novyKodHosta();
  let login = zaklad, uzivatel = null;
  for (let i = 2; i < 40 && !uzivatel; i++) {
    try { uzivatel = (await f.createUserWithEmailAndPassword(a, login + '@' + HOST_DOMENA, kod)).user; }
    catch (e) { if (e.code !== 'auth/email-already-in-use') throw e; login = zaklad + i; }
  }
  if (!uzivatel) throw new Error('Přihlašovací jméno je obsazené, zkus jiné.');
  const zaznam = { j: kratkeJmeno(celeJmeno), cele: String(celeJmeno).trim().slice(0, 60), login, kod, skola: String(skola || '').trim().slice(0, 60), zalozil: ucitel.uid, cas: f.serverTimestamp() };
  try { await f.set(f.ref(f.db, 'hoste/' + uzivatel.uid), zaznam); }
  catch (e) { await uzivatel.delete().catch(() => {}); throw e; }
  await f.signOut(a);
  return { uid: uzivatel.uid, ...zaznam };
}
// zruší účet hosta: smaže záznam (tím ho Kostkov nepustí) a zkusí smazat i účet ve Firebase
export async function zrusHosta(uid, h) {
  const { f, a } = await druhaAuth();
  await f.remove(f.ref(f.db, 'hoste/' + uid));
  try { const x = await f.signInWithEmailAndPassword(a, h.login + '@' + HOST_DOMENA, h.kod); await x.user.delete(); } catch (e) {}
  await f.signOut(a).catch(() => {});
}
// nový kód pro hosta (zapomněl ho)
export async function novyKodProHosta(uid, h) {
  const { f, a } = await druhaAuth();
  const kod = novyKodHosta();
  const x = await f.signInWithEmailAndPassword(a, h.login + '@' + HOST_DOMENA, h.kod);
  await f.updatePassword(x.user, kod);
  await f.signOut(a);
  await f.set(f.ref(f.db, 'hoste/' + uid + '/kod'), kod);
  return kod;
}

// role přihlášeného: { ucitel, superadmin }
export async function zjistiRoli(u) {
  const f = await nactiFirebase();
  if (jeHost(u)) return { ucitel: false, superadmin: false };
  const superadmin = u.email?.toLowerCase() === SUPERADMIN;
  let ucitel = superadmin;
  if (!ucitel) { try { ucitel = (await f.get(f.ref(f.db, 'ucitele/' + klicEmailu(u.email)))).exists(); } catch (e) {} }
  return { ucitel, superadmin };
}

// ---------- správa světa (používá hra i konzole) ----------
export function spravaSveta(kod) {
  const r = (cesta) => fb.ref(fb.db, `svety/${kod}/${cesta}`);
  return {
    zamknout: (ano) => fb.set(r('stav/zamceno'), !!ano),
    zavrit: (ano) => fb.set(r('stav/uzavreno'), !!ano),
    svolat: (x, y, z) => fb.set(r('stav/svolat'), { x, y, z, t: fb.serverTimestamp() }),
    den: (noc) => fb.set(r('stav/cas'), { noc: !!noc, t: fb.serverTimestamp() }),
    vyhodit: (uid) => Promise.all([fb.set(r('vyhozeni/' + uid), fb.serverTimestamp()), fb.remove(r('hraci/' + uid))]),
    zablokovat: (uid, j) => Promise.all([fb.set(r('zakazani/' + uid), { j: j || 'Hráč', t: fb.serverTimestamp() }), fb.remove(r('hraci/' + uid))]),
    odblokovat: (uid) => fb.remove(r('zakazani/' + uid)),
    hlas: (ano) => fb.set(r('stav/hlas'), !!ano),
    rozhlas: (uid) => fb.set(r('stav/rozhlas'), uid || null),
    ztlumit: (uid, ano) => fb.set(r('stav/ztlumeni/' + uid), ano ? true : null),
    pozar: (ano) => fb.set(r('stav/bezPozaru'), !ano),
    pocasi: (typ) => fb.set(r('stav/pocasi'), typ || null),        // 'jasno' | 'snezi' | 'vanice' | null = samo
    obdobi: (o) => fb.set(r('stav/obdobi'), o || null),             // 'jaro' | 'leto' | 'podzim' | 'zima' | null = samo
    // úkol pro žáky: { id, typ: 'stavba' | 'sber' | 'text', text, sirka, delka, vec, pocet } (null = zrušit)
    ukol: (u) => fb.set(r('stav/ukol'), u ? { ...u, id: Date.now().toString(36) } : null),
    // vědomostní souboj: náhodná otázka z objevů pro všechny najednou
    soutez: () => {
      const ids = Object.keys(OBJEVY), objev = ids[Math.floor(Math.random() * ids.length)];
      return fb.set(r('stav/soutez'), { id: Date.now().toString(36), objev, i: Math.floor(Math.random() * OBJEVY[objev].otazky.length), od: fb.serverTimestamp() });
    },
    async tymy(ano, pocet = 4) {                      // zapne/vypne soutěž týmů; při zapnutí založí týmy, pokud nejsou
      if (ano) {
        const sn = await fb.get(r('tymy'));
        if (!sn.exists()) {
          const t = {};
          VYCHOZI_TYMY.slice(0, pocet).forEach((x, i) => { t['t' + (i + 1)] = { n: x.n, barva: x.barva }; });
          await fb.set(r('tymy'), t);
        }
      }
      await fb.set(r('stav/tymy'), !!ano);
    },
    noveKolo: () => fb.get(r('tymy')).then((sn) => Promise.all(Object.keys(sn.val() || {}).flatMap((t) => [fb.remove(r('tymy/' + t + '/objevy')), fb.remove(r('tymy/' + t + '/dny')), fb.remove(r('tymy/' + t + '/rano'))]))),
    async smazat(zakladatel) {
      await fb.remove(fb.ref(fb.db, `navstevy/${kod}`)).catch(() => {});
      if (zakladatel) await fb.remove(fb.ref(fb.db, `ucitelskeSvety/${zakladatel}/${kod}`)).catch(() => {});
      await fb.remove(fb.ref(fb.db, `svety/${kod}`));
    },
  };
}
const novyKod = () => Array.from({ length: 5 }, () => ZNAKY_KODU[Math.floor(Math.random() * ZNAKY_KODU.length)]).join('');
// založí svět (jen učitel); vrací kód
export async function zalozSvetUcitele(u, jmeno, nazev, dilna) {
  const f = await nactiFirebase();
  let kod = novyKod();
  for (let i = 0; i < 5 && (await f.get(f.ref(f.db, `svety/${kod}/info`)).catch(() => null))?.exists(); i++) kod = novyKod();
  const info = { nazev: (nazev || 'Svět – ' + jmeno).slice(0, 40), zakladatel: u.uid, zakladatelJmeno: jmeno, seed: (Math.random() * 1e9) | 0, vytvoreno: f.serverTimestamp() };
  await f.set(f.ref(f.db, `svety/${kod}/info`), info);
  await f.set(f.ref(f.db, `ucitelskeSvety/${u.uid}/${kod}`), { nazev: info.nazev, vytvoreno: f.serverTimestamp() });
  if (dilna) await f.set(f.ref(f.db, `svety/${kod}/dilna`), JSON.stringify(dilna));
  return kod;
}

const CSS = `
.ks-tl{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:30;font:600 15px system-ui,sans-serif;color:#fff;background:#2f6fd6;border:2px solid #bfe0ff;border-radius:12px;padding:10px 16px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4)}
.ks-tl.online{background:#1f7a4a;border-color:#9ff0c4}
.ks-tl:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}
.ks-okno{position:fixed;inset:0;z-index:60;background:rgba(5,8,16,.65);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.ks-okno[hidden]{display:none!important}
.ks-panel{width:min(600px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid #4a5a78;border-radius:16px;padding:20px 22px;display:flex;flex-direction:column;gap:14px;box-sizing:border-box}
.ks-panel h2{margin:0;color:#ffd36b;font-size:24px}
.ks-panel h3{margin:4px 0 0;color:#ffd36b;font-size:17px}
.ks-panel p{margin:0;color:#c9d6ea;line-height:1.45;font-size:15px}
.ks-panel a{color:#8fc3ff}
.ks-panel button{font:600 15px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:10px 14px;cursor:pointer}
.ks-panel button:hover:not(:disabled){background:#35466a;border-color:#8fc3ff}
.ks-panel button.hl{background:#2f6fd6;border-color:#bfe0ff}
.ks-panel button.zap{background:#8a5a12;border-color:#ffd36b}
.ks-panel button.mala{padding:5px 9px;font-size:13px}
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
.ks-seznam{display:flex;flex-direction:column;gap:6px}
.ks-seznam > div{display:flex;gap:8px;align-items:center;background:#232c42;border-radius:10px;padding:6px 10px}
.ks-seznam > div > span{flex:1}
.ks-mala{font-size:13px!important;color:#9fb3cc!important}
.ks-zpravy{position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:55;display:grid;grid-template-columns:repeat(3,auto);gap:6px;background:rgba(15,20,32,.92);border:2px solid #4a5a78;border-radius:14px;padding:10px;font:600 15px system-ui,sans-serif}
.ks-zpravy[hidden]{display:none!important}
.ks-zpravy button{color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:8px 12px;cursor:pointer;text-align:left}
.ks-zpravy button:hover,.ks-zpravy button:focus-visible{border-color:#ffd36b;outline:none}
.ks-zpravy b{color:#ffd36b;margin-right:6px}
.ks-mic{position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:31;font:700 15px system-ui,sans-serif;color:#fff;background:#b8422e;border-radius:999px;padding:6px 14px;box-shadow:0 2px 10px rgba(0,0,0,.4)}
.ks-mic[hidden]{display:none!important}
.ks-ucitel{border:2px solid #ffd36b;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px}
`;

// api = funkce hry, viz kostkov.js (sekce „hra spolu“)
export function vytvorSit(api) {
  const styl = document.createElement('style'); styl.textContent = CSS;
  const tlacitko = document.createElement('button'); tlacitko.type = 'button'; tlacitko.className = 'ks-tl'; tlacitko.textContent = 'Hrát spolu';
  const okno = document.createElement('div'); okno.className = 'ks-okno'; okno.hidden = true;
  const menuZprav = document.createElement('div'); menuZprav.className = 'ks-zpravy'; menuZprav.hidden = true;
  menuZprav.setAttribute('role', 'menu'); menuZprav.setAttribute('aria-label', 'Rychlé zprávy');
  ZPRAVY.forEach((t, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem');
    b.innerHTML = `<b>${i < 9 ? i + 1 : i === 9 ? 0 : ''}</b>`; b.append(t);
    b.onclick = () => posliZpravu(i);
    menuZprav.append(b);
  });
  const ukazatelMic = document.createElement('div'); ukazatelMic.className = 'ks-mic'; ukazatelMic.hidden = true; ukazatelMic.textContent = '🎙 Mluvíš…';
  document.body.append(styl, tlacitko, okno, menuZprav, ukazatelMic);
  tlacitko.onclick = () => { api.priOtevreni?.(); okno.hidden = false; vykresli(); };
  okno.onclick = (e) => { if (e.target === okno) zavriOkno(); };
  const zavriOkno = () => { okno.hidden = true; };

  let uzivatel = null, jmeno = '', chyba = '', prace = '';
  let role = { ucitel: false, superadmin: false };
  let svet = null;                 // { kod, info, zakladatel, spravce, stav } když jsem ve společném světě
  let odhlaseni = [];              // funkce pro zrušení posluchačů
  let posledniPoslano = 0, posledniPoz = '';
  let navsteva = null, tep = 0;    // záznam o připojení (kdo, kdy, jak dlouho)
  const hraci = new Map();         // uid → { data }
  let hlas = null, mluvimTed = false;
  let tymy = {}, mujTym = null;    // týmy ve světě a můj tým
  let posledniRanoKdy = null;
  let zakazani = {};               // uid → { j } (vidí jen správce)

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
    if (jeHost(u)) {                                 // žák z jiné školy: účet musí mít záznam od učitele
      let h = null;
      try { h = (await fb.get(fb.ref(fb.db, 'hoste/' + u.uid))).val(); } catch (e) {}
      if (!h) { chyba = 'Tento účet už neplatí. Požádej učitele o nový.'; await fb.signOut(fb.auth); uzivatel = null; return; }
      uzivatel = u; jmeno = h.j || 'Hráč'; role = { ucitel: false, superadmin: false };
      return;
    }
    if (!u.email?.toLowerCase().endsWith('@' + DOMENA) || !u.emailVerified) {
      chyba = 'Přihlas se školním účtem @' + DOMENA + '. Jiné účty Kostkov nepustí.';
      await fb.signOut(fb.auth); uzivatel = null; return;
    }
    uzivatel = u;
    // do hry jen křestní jméno a první písmeno příjmení, e-mail se nikam neukládá
    jmeno = jmeno || krestniJmeno(u);
    role = await zjistiRoli(u);
    try {                                            // otázky k objevům upravené učiteli (jinak výchozí)
      const sn = await fb.get(fb.ref(fb.db, 'otazky'));
      const o = {};
      sn.forEach((x) => { try { const v = JSON.parse(x.val()); if (Array.isArray(v)) o[x.key] = v; } catch (e) {} });
      api.nastavOtazky?.(o);
    } catch (e) {}
  }
  // přihlášení jménem a kódem (žáci z jiných škol)
  async function prihlasitKodem(login, kod) {
    login = upravLogin(login); kod = upravKod(kod);
    if (!login || !kod) { chyba = 'Napiš jméno i kód od učitele.'; vykresli(); return; }
    chyba = ''; prace = 'Přihlašuji…'; vykresli();
    try {
      const f = await nactiFirebase();
      const v = await f.signInWithEmailAndPassword(f.auth, login + '@' + HOST_DOMENA, kod);
      await zpracujUzivatele(v.user);
    } catch (e) {
      chyba = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(e.code) ? 'Jméno nebo kód nesedí. Zkontroluj je na kartičce od učitele.'
        : e.code === 'auth/too-many-requests' ? 'Moc pokusů. Počkej chvilku a zkus to znovu.'
        : e.code === 'auth/operation-not-allowed' ? 'Přihlašování jménem a kódem ještě není zapnuté. Řekni to učiteli.'
        : 'Přihlášení se nepovedlo (' + (e.code || e.message) + ').';
    }
    prace = ''; vykresli();
  }
  async function odhlasit() {
    await opustSvet();
    if (fb) await fb.signOut(fb.auth);
    jmeno = '';
    uzivatel = null; role = { ucitel: false, superadmin: false }; vykresli();
  }
  // po návratu z přesměrování (Quest) a když už je uživatel přihlášený z dřívějška
  async function zkusDrivejsiPrihlaseni() {
    try {
      const f = await nactiFirebase();
      const r = await f.getRedirectResult(f.auth).catch(() => null);
      if (r?.user) await zpracujUzivatele(r.user);
      else {
        await f.auth.authStateReady?.();
        if (f.auth.currentUser) await zpracujUzivatele(f.auth.currentUser);
      }
    } catch (e) {}
    vykresli(); obnovTlacitko();
  }

  // ---------- společný svět ----------
  async function zalozSvet() {
    if (!role.ucitel) { chyba = 'Společné světy zakládá učitel.'; vykresli(); return; }
    chyba = ''; prace = 'Zakládám svět…'; vykresli();
    try {
      const kod = await zalozSvetUcitele(uzivatel, jmeno, 'Svět – ' + jmeno, api.dilna());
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
      let snInfo;
      try { snInfo = await f.get(f.ref(f.db, `svety/${kod}/info`)); }
      catch (e) {
        chyba = String(e.message || e.code).toLowerCase().includes('permission') ? 'Do tohoto světa tě učitel nepustí.' : 'Připojení se nepovedlo (' + (e.code || e.message) + ').';
        prace = ''; vykresli(); return;
      }
      if (!snInfo.exists()) { chyba = 'Svět s kódem ' + kod + ' neexistuje.'; prace = ''; vykresli(); return; }
      const info = snInfo.val();
      const spravce = info.zakladatel === uzivatel.uid || role.superadmin;
      const [snDilna, snZmeny, snStav, snBatoh] = await Promise.all(['dilna', 'zmeny', 'stav', 'batohy/' + uzivatel.uid].map((k) => f.get(f.ref(f.db, `svety/${kod}/${k}`))));
      const stav = snStav.val() || {};
      if (stav.uzavreno && !spravce) { chyba = 'Učitel tento svět zavřel. Zkus to později.'; prace = ''; vykresli(); return; }
      await opustSvet(true);
      const zmeny = new Map();
      snZmeny.forEach((s) => { zmeny.set(s.key.replace(/_/g, ','), s.val()); });
      let dilna = null; try { dilna = snDilna.exists() ? JSON.parse(snDilna.val()) : null; } catch (e) {}
      svet = { kod, info, zakladatel: info.zakladatel === uzivatel.uid, spravce, stav };
      api.vstupDoSveta({ seed: info.seed, zmeny, dilna, zakladatel: svet.zakladatel, nazev: info.nazev, tabory: stav.tabory, hrac: typeof snBatoh.val() === 'string' ? snBatoh.val() : null });
      api.zamekStaveni?.(!!stav.zamceno && !spravce);
      const odpadl = (zprava) => () => { if (svet?.kod === kod) vyhozen(zprava); };

      // stavby ostatních
      const zm = f.ref(f.db, `svety/${kod}/zmeny`);
      const priBloku = (s) => { const [x, y, z] = s.key.split('_').map(Number); api.prijmiBlok(x, y, z, s.val()); };
      odhlaseni.push(f.onChildAdded(zm, priBloku, odpadl()), f.onChildChanged(zm, priBloku));
      // návrhy z Dílny od zakladatele
      let prvniDilna = true;
      odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/dilna`), (s) => {
        if (prvniDilna) { prvniDilna = false; return; }
        if (svet.zakladatel || !s.exists()) return;
        try { api.prijmiDilnu(JSON.parse(s.val())); } catch (e) {}
      }, () => {}));
      // ostatní hráči
      const hr = f.ref(f.db, `svety/${kod}/hraci`);
      const priHraci = (s) => { if (s.key === uzivatel.uid) return; hraci.set(s.key, s.val()); api.hrac(s.key, s.val()); vykresli(); obnovTlacitko(); };
      odhlaseni.push(f.onChildAdded(hr, priHraci, () => {}), f.onChildChanged(hr, priHraci),
        f.onChildRemoved(hr, (s) => { hraci.delete(s.key); api.hrac(s.key, null); vykresli(); obnovTlacitko(); }));
      // programy Mikrokostek
      const pr = f.ref(f.db, `svety/${kod}/programy`);
      const priProgramu = (s) => api.prijmiProgram?.(s.key.replace(/_/g, ','), s.val());
      odhlaseni.push(f.onChildAdded(pr, priProgramu, () => {}), f.onChildChanged(pr, priProgramu),
        f.onChildRemoved(pr, (s) => api.prijmiProgram?.(s.key.replace(/_/g, ','), null)));
      // učitel: zámek stavění, svolání, den a noc, zavření světa
      const prvni = { svolat: true, cas: true };
      odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/stav`), (s) => {
        const st = s.val() || {};
        svet.stav = st;
        api.zamekStaveni?.(!!st.zamceno && !svet.spravce);
        hlas?.nastavStav(st);
        if (st.tabory) api.nastavTabory?.(st.tabory);
        if (hlas && !hlas.povoleno() && mluvimTed) mluv(false);
        if (st.svolat && !prvni.svolat && !svet.spravce) api.teleport?.(st.svolat.x, st.svolat.y, st.svolat.z);
        if (st.cas && !prvni.cas) api.nastavCas?.(st.cas.noc);
        prvni.svolat = false; prvni.cas = false;
        if (st.uzavreno && !svet.spravce) vyhozen('Učitel svět zavřel.');
        vykresli();
      }, () => {}));
      // ohně, truhly a dárky od spoluhráčů
      odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/ohne`), (sn) => api.prijmiOhne?.(sn.val()), () => {}));
      const tr = f.ref(f.db, `svety/${kod}/truhly`);
      const priTruhle = (sn) => { let o = null; try { o = JSON.parse(sn.val()); } catch (e) {} api.prijmiTruhlu?.(sn.key.replace(/_/g, ','), o); };
      odhlaseni.push(f.onChildAdded(tr, priTruhle, () => {}), f.onChildChanged(tr, priTruhle),
        f.onChildRemoved(tr, (sn) => api.prijmiTruhlu?.(sn.key.replace(/_/g, ','), null)));
      const dary = f.ref(f.db, `svety/${kod}/dary/${uzivatel.uid}`);
      odhlaseni.push(f.onChildAdded(dary, (sn) => { const d = sn.val(); f.remove(sn.ref).catch(() => {}); if (d) api.prijmiDar?.(d); }, () => {}));
      // týmy: můj tým a jeho objevy, žebříček
      odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/tymy`), (sn) => {
        tymy = sn.val() || {};
        mujTym = Object.keys(tymy).find((t) => tymy[t].clenove?.[uzivatel.uid]) || null;
        api.objevyTymu?.(mujTym ? Object.keys(tymy[mujTym].objevy || {}) : []);
        const r = mujTym && tymy[mujTym].rano;                     // ráno kmene (spotřeba ze skladu)
        if (r && r.kdy && r.kdy !== posledniRanoKdy) {
          if (posledniRanoKdy !== null) api.ranoKmene?.({ ok: !!r.ok, chybi: r.chybi || '', dny: tymy[mujTym].dny || 0 });
          posledniRanoKdy = r.kdy;
        } else if (posledniRanoKdy === null) posledniRanoKdy = r?.kdy || 0;
        if (svet?.stav?.tymy && !mujTym && !svet.spravce && okno.hidden) { okno.hidden = false; }   // vyber si tým
        vykresli(); obnovTlacitko();
      }, () => {}));
      // vyhození a zablokování
      let prvniVyhozeni = true;
      odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/vyhozeni/${uzivatel.uid}`), (s) => {
        if (!prvniVyhozeni && s.exists()) vyhozen('Učitel tě odpojil ze světa.');
        prvniVyhozeni = false;
      }, () => {}));
      if (spravce) {
        odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/zakazani`), (s) => { zakazani = s.val() || {}; vykresli(); }, () => {}));
      } else {
        odhlaseni.push(f.onValue(f.ref(f.db, `svety/${kod}/zakazani/${uzivatel.uid}`), (s) => {
          if (s.exists()) vyhozen('Učitel ti zakázal vstup do tohoto světa.');
        }, odpadl('Učitel ti zakázal vstup do tohoto světa.')));
      }
      // já: vzhled jednou, pozice průběžně; po odpojení se záznam smaže
      hlas = vytvorHlas({ fb: f, kod, uid: uzivatel.uid, hlaseni: (t) => api.zprava?.(t) });
      hlas.nastavStav(svet.stav);
      const ja = f.ref(f.db, `svety/${kod}/hraci/${uzivatel.uid}`);
      await f.set(ja, { j: jmeno, v: JSON.stringify(api.mujVzhled()), x: 0, y: 0, z: 0, r: 0, t: f.serverTimestamp() });
      f.onDisconnect(ja).remove();
      // návštěva: kdo, kdy a jak dlouho (vidí učitel v konzoli)
      navsteva = f.push(f.ref(f.db, `navstevy/${kod}`));
      await f.set(navsteva, { uid: uzivatel.uid, j: jmeno, od: f.serverTimestamp(), do: f.serverTimestamp() }).catch(() => { navsteva = null; });
      if (navsteva) {
        f.onDisconnect(f.child(navsteva, 'do')).set(f.serverTimestamp());
        clearInterval(tep);
        tep = setInterval(() => { if (navsteva) f.set(f.child(navsteva, 'do'), f.serverTimestamp()).catch(() => {}); }, TEP);
      }
    } catch (e) { chyba = 'Připojení se nepovedlo (' + (e.code || e.message) + ').'; svet = null; }
    prace = ''; vykresli(); obnovTlacitko();
  }
  function vyhozen(zprava) {
    opustSvet().then(() => { chyba = zprava; okno.hidden = false; vykresli(); });
  }
  async function opustSvet(bezObnovy) {
    if (!svet) return;
    const kod = svet.kod;
    await ulozHrace(api.stavHrace?.());                // batoh a srdíčka zůstanou ve světě na příště
    odhlaseni.forEach((f) => f()); odhlaseni = [];
    for (const uid of hraci.keys()) api.hrac(uid, null);
    hraci.clear(); zakazani = {}; tymy = {}; mujTym = null; posledniRanoKdy = null;
    hlas?.zrus(); hlas = null; mluvimTed = false; ukazatelMic.hidden = true; menuZprav.hidden = true;
    clearInterval(tep);
    if (navsteva) { const n = navsteva; navsteva = null; try { await fb.set(fb.child(n, 'do'), fb.serverTimestamp()); await fb.onDisconnect(fb.child(n, 'do')).cancel(); } catch (e) {} }
    try { await fb.remove(fb.ref(fb.db, `svety/${kod}/hraci/${uzivatel.uid}`)); } catch (e) {}
    svet = null;
    api.zamekStaveni?.(false);
    if (!bezObnovy) api.zpetDoMehoSveta();
    vykresli(); obnovTlacitko();
  }

  // ---------- volá hra ----------
  function posliBlok(x, y, z, id) {
    if (!svet || !fb) return;
    fb.set(fb.ref(fb.db, `svety/${svet.kod}/zmeny/${x}_${y}_${z}`), id).catch(() => {});
  }
  function posliProgram(klic, json) {
    if (!svet || !fb) return;
    const r = fb.ref(fb.db, `svety/${svet.kod}/programy/${klic.replace(/,/g, '_')}`);
    (json ? fb.set(r, json) : fb.remove(r)).catch(() => {});
  }
  // můj batoh, lišta, srdíčka, jídlo a pozice v tomto světě (JSON)
  function ulozHrace(json) {
    if (!svet || !fb || typeof json !== 'string' || json.length > 20000) return Promise.resolve();
    return fb.set(fb.ref(fb.db, `svety/${svet.kod}/batohy/${uzivatel.uid}`), json).catch(() => {});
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
  function mluv(ano) {                    // držení tlačítka pro mluvení
    if (!svet || !hlas) return 'offline';
    if (ano && !hlas.povoleno()) return 'zakazano';
    if (ano && hlas.ztlumen()) return 'ztlumen';
    hlas.mluv(ano);
    if (mluvimTed !== !!ano) {
      mluvimTed = !!ano; ukazatelMic.hidden = !mluvimTed;
      fb.update(fb.ref(fb.db, `svety/${svet.kod}/hraci/${uzivatel.uid}`), { mluvi: mluvimTed }).catch(() => {});
    }
    return 'ok';
  }
  // objev mého týmu (ostatní ho dostanou přes posluchač týmů)
  function zapisObjev(id) {
    if (!svet || !fb || !mujTym) return false;
    fb.set(fb.ref(fb.db, `svety/${svet.kod}/tymy/${mujTym}/objevy/${id}`), { kdo: jmeno, kdy: fb.serverTimestamp() }).catch(() => {});
    return true;
  }
  async function pridejSeKTymu(t) {
    try {
      // nejdřív si přenesu svoje objevy do týmu, pak se odhlásím z ostatních týmů
      await fb.set(fb.ref(fb.db, `svety/${svet.kod}/tymy/${t}/clenove/${uzivatel.uid}`), jmeno);
      for (const jiny of Object.keys(tymy)) if (jiny !== t && tymy[jiny].clenove?.[uzivatel.uid]) await fb.remove(fb.ref(fb.db, `svety/${svet.kod}/tymy/${jiny}/clenove/${uzivatel.uid}`));
      for (const id of api.mojeObjevy?.() || []) await fb.set(fb.ref(fb.db, `svety/${svet.kod}/tymy/${t}/objevy/${id}`), { kdo: jmeno, kdy: fb.serverTimestamp() }).catch(() => {});
      api.zprava?.('Jsi v týmu ' + tymy[t].n + '! Přesouvám tě do vašeho tábora.');
      setTimeout(() => api.doTabora?.(), 1200);
    } catch (e) { chyba = 'Do týmu se nepodařilo přidat (' + (e.code || e.message) + ').'; }
    vykresli();
  }
  function kresliTymy(p) {
    if (!svet?.stav?.tymy || !Object.keys(tymy).length) return;
    const zeb = zebricek(tymy);
    const box = el('div', '', 'ks-ucitel');
    box.style.borderColor = '#8fc3ff';
    box.append(el('h3', mujTym ? 'Soutěž týmů – jsi v týmu ' + tymy[mujTym].n : 'Vyber si tým'));
    if (!mujTym && !svet.spravce) box.append(el('p', 'Tým objevuje společně: co objeví jeden, umí všichni v týmu. Týmy soutěží, kdo dřív dojde dál v cestě věků.', 'ks-mala'));
    const sez = el('div', '', 'ks-seznam');
    zeb.forEach((t, i) => {
      const r = el('div');
      const jm = el('span'); jm.innerHTML = '';
      const tecka = el('b', '● '); tecka.style.color = t.barva; jm.append(tecka, (i + 1) + '. ' + t.n + ' – úroveň ' + t.uroven + ', ' + t.vekN + ' (' + t.objevu + ' objevů, ' + t.dny + ' dní, ' + t.body + ' bodů) · ' + t.clenu + '/' + VELIKOST_TYMU + (t.jmena.length ? ': ' + t.jmena.join(', ') : ''));
      r.append(jm);
      if (!svet.spravce && t.id !== mujTym) r.append(tl(t.clenu >= VELIKOST_TYMU ? 'Plno' : 'Přidat se', () => pridejSeKTymu(t.id), 'mala'));
      if (t.clenu >= VELIKOST_TYMU && t.id !== mujTym) r.lastChild.disabled = true;
      sez.append(r);
    });
    box.append(sez);
    p.append(box);
  }
  // ohně, truhly, dárky, ráno kmene
  const kl = (k) => k.replace(/,/g, '_');
  function posliOhen(k, konec) { if (svet && fb) fb.set(fb.ref(fb.db, `svety/${svet.kod}/ohne/${kl(k)}`), konec).catch(() => {}); }
  function posliTruhlu(k, obsah) {
    if (!svet || !fb) return;
    const r = fb.ref(fb.db, `svety/${svet.kod}/truhly/${kl(k)}`);
    (obsah ? fb.set(r, JSON.stringify(obsah)) : fb.remove(r)).catch(() => {});
  }
  function darujVec(uid, id, n) {
    if (!svet || !fb) return;
    fb.push(fb.ref(fb.db, `svety/${svet.kod}/dary/${uid}`), { od: jmeno, odUid: uzivatel.uid, id, n }).catch(() => {});
  }
  // ráno zpracuje jen jeden člen: ten, kdo ho první zapíše (poslední ráno týmu je starší než 4/5 dne)
  function smimZpracovatRano() {
    if (!mujTym) return false;
    const r = tymy[mujTym].rano;
    return !r?.kdy || Date.now() - r.kdy > 60000;
  }
  function zapisRano(ok, chybi) {
    if (!svet || !fb || !mujTym) return;
    const t = tymy[mujTym];
    fb.update(fb.ref(fb.db, `svety/${svet.kod}/tymy/${mujTym}`), { rano: { ok: !!ok, chybi: chybi || '', kdy: Date.now() }, dny: (t.dny || 0) + (ok ? 1 : 0) }).catch(() => {});
  }
  function posliZpravu(i) {
    menuZprav.hidden = true;
    if (!svet || !fb || !ZPRAVY[i]) return;
    fb.update(fb.ref(fb.db, `svety/${svet.kod}/hraci/${uzivatel.uid}`), { m: { i, t: Date.now() } }).catch(() => {});
    api.mojeZprava?.(ZPRAVY[i]);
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
  const proved = (akce, hotovo) => async () => {
    try { await akce(); if (hotovo) api.zprava?.(hotovo); } catch (e) { chyba = 'Nepovedlo se (' + (e.code || e.message) + ').'; }
    vykresli();
  };
  function panelUcitele(p) {
    const s = spravaSveta(svet.kod), st = svet.stav || {};
    const u = el('div', '', 'ks-ucitel');
    u.append(el('h3', 'Učitel – správa světa'));
    const r1 = el('div', '', 'ks-radek');
    r1.append(
      tl(st.zamceno ? 'Odemknout stavění' : 'Zamknout stavění', proved(() => s.zamknout(!st.zamceno), st.zamceno ? 'Žáci zase můžou stavět.' : 'Stavění je zamčené.'), st.zamceno ? 'zap' : ''),
      tl('Svolat žáky ke mně', proved(() => { const m = api.mojePozice(); return s.svolat(m.x, m.y, m.z); }, 'Žáci jsou u tebe.')));
    const r2 = el('div', '', 'ks-radek');
    r2.append(
      tl('Den', proved(() => s.den(false))), tl('Noc', proved(() => s.den(true))),
      tl(st.uzavreno ? 'Otevřít svět' : 'Zavřít svět', proved(() => s.zavrit(!st.uzavreno), st.uzavreno ? 'Svět je otevřený.' : 'Svět je zavřený, nikdo nový se nepřipojí.'), st.uzavreno ? 'zap' : ''));
    const r3 = el('div', '', 'ks-radek');
    r3.append(
      tl(st.hlas ? 'Zakázat mikrofony' : 'Povolit mikrofony', proved(() => s.hlas(!st.hlas), st.hlas ? 'Mikrofony jsou vypnuté.' : 'Žáci můžou mluvit (drží Q nebo páčku).'), st.hlas ? 'zap' : ''),
      tl(st.rozhlas === uzivatel.uid ? 'Vypnout rozhlas' : 'Mluvit ke všem (rozhlas)', proved(() => s.rozhlas(st.rozhlas === uzivatel.uid ? null : uzivatel.uid),
        st.rozhlas === uzivatel.uid ? 'Rozhlas vypnutý.' : 'Rozhlas: drž Q a uslyší tě všichni.'), st.rozhlas === uzivatel.uid ? 'zap' : ''));
    if (!st.hlas && st.rozhlas !== uzivatel.uid) r3.lastChild.disabled = true;
    const r5 = el('div', '', 'ks-radek');
    r5.append(tl(st.tymy ? 'Vypnout soutěž týmů' : 'Zapnout soutěž týmů (4 týmy)', proved(() => s.tymy(!st.tymy), st.tymy ? 'Soutěž týmů je vypnutá.' : 'Týmy jsou zapnuté – žáci si vyberou tým.'), st.tymy ? 'zap' : ''));
    r5.append(tl(st.bezPozaru ? 'Povolit požáry' : 'Zakázat požáry', proved(() => s.pozar(!!st.bezPozaru), st.bezPozaru ? 'Oheň se zase šíří.' : 'Oheň se teď nešíří.'), st.bezPozaru ? 'zap' : ''));
    if (st.tymy) r5.append(tl('Nové kolo (smazat objevy týmů)', proved(async () => { if (confirm('Smazat všechny objevy týmů a začít soutěž znovu?')) await s.noveKolo(); }, 'Nové kolo začíná.')));
    const r6 = el('div', '', 'ks-radek');
    for (const [typ, text] of [[null, 'Počasí: samo'], ['jasno', 'Jasno'], ['snezi', 'Sněžení / déšť'], ['vanice', 'Vánice / bouřka']])
      r6.append(tl(text, proved(() => s.pocasi(typ), typ === 'vanice' ? 'Vánice! Žáci se musí schovat.' : 'Počasí nastaveno.'), (st.pocasi || null) === typ ? 'zap' : ''));
    const r7 = el('div', '', 'ks-radek');
    for (const [o, text] of [[null, 'Období: samo'], ['jaro', 'Jaro'], ['leto', 'Léto'], ['podzim', 'Podzim'], ['zima', 'Zima']])
      r7.append(tl(text, proved(() => s.obdobi(o), 'Roční období nastaveno.'), (st.obdobi || null) === o ? 'zap' : ''));
    // úkol pro žáky a vědomostní souboj
    const r8 = el('div', '', 'ks-radek');
    const typ = el('select'); for (const [v, t] of [['stavba', 'Stavba (rozměry)'], ['sber', 'Sběr do skladu'], ['text', 'Vlastní úkol (text)']]) { const o = el('option', t); o.value = v; typ.append(o); }
    const a1 = el('input'); a1.type = 'number'; a1.min = 1; a1.value = 4; a1.title = 'šířka / počet'; a1.style.width = '56px';
    const a2 = el('input'); a2.type = 'number'; a2.min = 1; a2.value = 6; a2.title = 'délka'; a2.style.width = '56px';
    const vec = el('select'); for (const [v, t] of [['poleno', 'polena'], ['maso', 'maso'], ['uzeneMaso', 'uzené maso'], ['obili', 'obilí'], ['7', 'prkna'], ['kozesina', 'kožešiny'], ['bronz', 'bronz']]) { const o = el('option', t); o.value = v; vec.append(o); }
    const text = el('input'); text.placeholder = 'poznámka / zadání'; text.maxLength = 120;
    const zadat = tl('Zadat úkol', proved(() => s.ukol(typ.value === 'stavba' ? { typ: 'stavba', sirka: +a1.value, delka: +a2.value, text: text.value }
      : typ.value === 'sber' ? { typ: 'sber', vec: vec.value, pocet: +a1.value, text: text.value } : { typ: 'text', text: text.value }), 'Úkol zadán.'));
    r8.append(el('span', 'Úkol:'), typ, a1, el('span', '×'), a2, vec, text, zadat);
    const r9 = el('div', '', 'ks-radek');
    if (st.ukol) r9.append(el('span', 'Teď platí úkol (' + st.ukol.typ + ').', 'ks-mala'), tl('Zrušit úkol', proved(() => s.ukol(null), 'Úkol zrušen.')));
    r9.append(tl('Vědomostní souboj – otázka všem', proved(() => s.soutez(), 'Otázka odeslána všem hráčům.')));
    const r4 = el('div', '', 'ks-radek');
    r4.append(tl('Mapa světa (K)', () => { zavriOkno(); api.otevriMapu?.(); }), tl('Létat (F)', () => { zavriOkno(); api.prepniLetani?.(); }));
    u.append(r1, r2, r3, r5, r6, r7, r8, r9, r4);
    const seznam = el('div', '', 'ks-seznam');
    for (const [uid, h] of hraci) {
      const ztl = !!st.ztlumeni?.[uid];
      const radek = el('div'); radek.append(el('span', (h.mluvi ? '🎙 ' : '') + (h.j || 'Hráč')),
        tl('Jít za ním', () => { api.jdiZa?.(h.x, h.y, h.z, h.j); zavriOkno(); }, 'mala'),
        tl(ztl ? 'Zrušit ztlumení' : 'Ztlumit', proved(() => s.ztlumit(uid, !ztl)), 'mala' + (ztl ? ' zap' : '')),
        tl('Vyhodit', proved(() => s.vyhodit(uid), (h.j || 'Hráč') + ' byl(a) odpojen(a).'), 'mala'),
        tl('Zablokovat', proved(() => s.zablokovat(uid, h.j), (h.j || 'Hráč') + ' má zakázaný vstup.'), 'mala'));
      seznam.append(radek);
    }
    if (!hraci.size) seznam.append(el('p', 'Zatím tu nikdo další není.', 'ks-mala'));
    u.append(el('p', 'Hráči ve světě:', 'ks-mala'), seznam);
    const zak = Object.entries(zakazani);
    if (zak.length) {
      const zs = el('div', '', 'ks-seznam');
      for (const [uid, z] of zak) { const radek = el('div'); radek.append(el('span', z.j || 'Hráč'), tl('Povolit', proved(() => s.odblokovat(uid)), 'mala')); zs.append(radek); }
      u.append(el('p', 'Zablokovaní:', 'ks-mala'), zs);
    }
    const odkaz = el('a', 'Konzole učitele – kdo hrál, kdy a jak dlouho ↗'); odkaz.href = new URL('kostkov-konzole.html', location.href).href.split('#')[0]; odkaz.target = '_blank';
    u.append(el('p', '', 'ks-mala'));
    u.lastChild.append(odkaz);
    const smaz = tl('Smazat svět', async () => {
      if (!confirm('Opravdu smazat svět ' + svet.kod + '? Stavby a záznamy o návštěvách zmizí a nejde to vrátit.')) return;
      const kod = svet.kod, zakl = svet.info.zakladatel;
      await opustSvet();
      try { await spravaSveta(kod).smazat(zakl); api.zprava?.('Svět ' + kod + ' je smazaný.'); } catch (e) { chyba = 'Smazání se nepovedlo (' + (e.code || e.message) + ').'; }
      vykresli();
    });
    u.append(smaz);
    p.append(u);
  }
  function vykresli() {
    if (okno.hidden) return;
    okno.innerHTML = '';
    const p = el('div', '', 'ks-panel');
    p.append(el('h2', 'Hrát spolu'));
    if (!uzivatel) {
      p.append(el('p', 'Ve společném světě stavíte všichni najednou a vidíte se navzájem.'));
      p.append(el('h3', 'Žáci ZŠ Ostrov u Macochy'));
      p.append(el('p', `Přihlas se školním účtem Google (@${DOMENA}).`, 'ks-mala'));
      p.append(tl('Přihlásit se školním účtem', prihlasit, 'hl'));
      p.append(el('h3', 'Žáci z jiných škol'));
      p.append(el('p', 'Napiš jméno a kód z kartičky, kterou ti dal učitel.', 'ks-mala'));
      const login = el('input', '', 'jmeno'); login.placeholder = 'Jméno, např. jan.novak'; login.setAttribute('aria-label', 'Přihlašovací jméno');
      login.autocomplete = 'username'; login.autocapitalize = 'none'; login.spellcheck = false;
      const kodH = el('input', '', 'jmeno'); kodH.type = 'password'; kodH.placeholder = 'Kód'; kodH.setAttribute('aria-label', 'Kód');
      kodH.autocomplete = 'current-password'; kodH.autocapitalize = 'none';
      const odeslat = () => prihlasitKodem(login.value, kodH.value);
      for (const v of [login, kodH]) v.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') odeslat(); };
      const rk = el('div', '', 'ks-radek'); rk.append(login, kodH);
      p.append(rk, tl('Přihlásit se jménem a kódem', odeslat));
      p.append(el('p', 'Do hry se ukládá jen tvoje křestní jméno a první písmeno příjmení. E-mail ostatní neuvidí.', 'ks-mala'));
    } else if (!svet) {
      p.append(el('p', `Přihlášen(a): ${jmeno}` + (role.superadmin ? ' · superadmin' : role.ucitel ? ' · učitel' : '')));
      if (role.ucitel) {
        const zal = el('div', '', 'ks-radek');
        zal.append(tl('Založit společný svět', zalozSvet, 'hl'));
        p.append(el('p', 'Založíš nový svět s tvými návrhy z Dílny a dostaneš kód pro žáky. Budeš v něm správce.', 'ks-mala'), zal);
        const odkaz = el('a', 'Konzole učitele (moje světy, kdo hrál a jak dlouho) ↗'); odkaz.href = new URL('kostkov-konzole.html', location.href).href.split('#')[0]; odkaz.target = '_blank';
        const pk = el('p', '', 'ks-mala'); pk.append(odkaz); p.append(pk);
      }
      const vstup = el('input'); vstup.maxLength = 5; vstup.placeholder = 'KÓD'; vstup.setAttribute('aria-label', 'Kód světa');
      vstup.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') pripojit(vstup.value); };
      const r = el('div', '', 'ks-radek'); r.append(vstup, tl('Připojit se', () => pripojit(vstup.value)));
      p.append(el('p', 'Zadej kód světa, který ti dal učitel:', 'ks-mala'), r);
      p.append(tl('Odhlásit se', odhlasit));
    } else {
      p.append(el('p', svet.zakladatel ? 'Tvůj společný svět. Řekni žákům tento kód:' : `Jsi ve světě „${svet.info.nazev || svet.info.zakladatelJmeno}“. Kód:`));
      p.append(el('div', svet.kod, 'ks-kod'));
      if (svet.stav?.zamceno && !svet.spravce) p.append(el('p', 'Učitel teď zamkl stavění. Poslouchej učitele.', 'ks-chyba'));
      kresliTymy(p);
      if (!svet.spravce) {
        const hr = el('div', '', 'ks-hraci');
        hr.append(el('span', jmeno + ' (ty)'));
        for (const h of hraci.values()) hr.append(el('span', h.j || 'Hráč'));
        p.append(el('p', 'Ve světě jsou:', 'ks-mala'), hr);
        p.append(el('p', 'Bloky, kytky a postavičky navrhl učitel. Tvůj batoh je jen tvůj.', 'ks-mala'));
      } else panelUcitele(p);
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
  const priKlavese = (e) => { if (!okno.hidden) { if (e.target.tagName === 'INPUT' && e.key !== 'Escape') return; e.stopPropagation(); if (e.key === 'Escape') zavriOkno(); } };
  window.addEventListener('keydown', priKlavese, true);
  zkusDrivejsiPrihlaseni();

  return {
    posliBlok, posliDilnu, posliPozici, posliVzhled, posliProgram, mluv,
    otevriZpravy() { if (svet) { menuZprav.hidden = !menuZprav.hidden; } return !!svet; },
    zpravyOtevrene: () => !menuZprav.hidden,
    zpravaKlavesou(n) { if (menuZprav.hidden) return false; const i = n === 0 ? 9 : n - 1; posliZpravu(i); return true; },
    aktualizujHlas(ja) { hlas?.aktualizuj(ja, hraci); },
    jeOnline: () => !!svet,
    jsemZakladatel: () => !!svet?.zakladatel,
    jsemSpravce: () => !!svet?.spravce,
    jeUcitel: () => !!(role.ucitel || role.superadmin),
    zapisObjev, posliOhen, posliTruhlu, darujVec, smimZpracovatRano, zapisRano,
    mujTym: () => (mujTym ? tymy[mujTym] : null),
    mujTymId: () => mujTym,
    indexTymu: () => (mujTym ? Object.keys(tymy).sort().indexOf(mujTym) : -1),
    nastavTabory: (n) => { if (svet?.spravce) fb.set(fb.ref(fb.db, `svety/${svet.kod}/stav/tabory`), n).catch(() => {}); },
    clenuTymu: () => (mujTym ? Object.keys(tymy[mujTym].clenove || {}).length : 1),
    bezPozaru: () => !!svet?.stav?.bezPozaru,
    pocasiUcitele: () => (['jasno', 'snezi', 'vanice'].includes(svet?.stav?.pocasi) ? svet.stav.pocasi : null),
    mojeUid: () => uzivatel?.uid || null,
    mojeJmeno: () => jmeno,
    vsechnyTymy: () => tymy,
    // zápis do objevů týmu (úkoly kmene: kdo si co vzal); null = smazat
    zapisTymu: (k, v) => { if (svet && fb && mujTym) fb.set(fb.ref(fb.db, `svety/${svet.kod}/tymy/${mujTym}/objevy/${k}`), v).catch(() => {}); },
    ukolUcitele: () => (svet?.stav?.ukol?.id ? svet.stav.ukol : null),
    soutez: () => (svet?.stav?.soutez?.id ? svet.stav.soutez : null),
    obdobiUcitele: () => (['jaro', 'leto', 'podzim', 'zima'].includes(svet?.stav?.obdobi) ? svet.stav.obdobi : null),
    // obilí ve společném světě roste u jednoho hráče: toho s nejmenším uid mezi připojenými
    jsemPestitel: () => !!svet && [uzivatel.uid, ...hraci.keys()].sort()[0] === uzivatel.uid,
    ulozHrace,
    zobrazTlacitko: (z) => { tlacitko.hidden = !z; },
    otevriOkno: () => tlacitko.click(),
    oknoOtevrene: () => !okno.hidden || !menuZprav.hidden,
    async zrus() {
      window.removeEventListener('keydown', priKlavese, true);
      await opustSvet(true);
      styl.remove(); tlacitko.remove(); okno.remove(); menuZprav.remove(); ukazatelMic.remove();
    },
  };
}
