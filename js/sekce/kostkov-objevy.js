// =====================================================================
//  KOSTKOV – CESTA VĚKŮ (objevy, Kniha vědomostí, otázky ze školy)
//
//  V Přežití začíná hráč v době kamenné bez ničeho. Každá nová věc
//  (pazourek, měděná ruda, železná ruda…) vyvolá OBJEV: kartu s krátkým
//  výkladem a otázkou z fyziky, chemie, matematiky nebo přírodopisu.
//  Správná odpověď odemkne nové recepty a posune hráče (tým) do dalšího
//  věku. Otázky pro 4.–5. třídu; učitel je může v konzoli upravit
//  (databáze `otazky/{objev}`, pole se stejným tvarem jako níže).
// =====================================================================
import * as THREE from 'three';
import { vytvorPanel, vytvorTlacitko, pozadiPanelu, zalom } from '../ui.js';

import { VEKY, PREDMETY, OBJEVY, PORADI_OBJEVU } from './kostkov-objevy-data.js';
export { VEKY, PREDMETY, OBJEVY, PORADI_OBJEVU, vekObjevu } from './kostkov-objevy-data.js';

// ---------- karta objevu na PC (HTML) ----------
const CSS = `
.ko{position:fixed;inset:0;z-index:65;background:rgba(5,8,16,.7);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.ko[hidden]{display:none!important}
.ko-karta{width:min(640px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid var(--b,#ffd36b);border-radius:18px;padding:20px 22px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box}
.ko-vek{font:700 13px system-ui;letter-spacing:.08em;text-transform:uppercase;color:var(--b,#ffd36b)}
.ko h2{margin:0;font-size:26px;color:#fff}
.ko p{margin:0;line-height:1.5;color:#d8e2f0;font-size:16px}
.ko .ko-predmet{display:inline-block;background:#2a3550;border-radius:999px;padding:3px 10px;font-size:13px;color:#ffd36b;font-weight:700}
.ko .ko-otazka{font-size:18px;font-weight:700;color:#fff}
.ko button{font:600 16px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:12px;padding:11px 14px;cursor:pointer;text-align:left}
.ko button:hover:not(:disabled),.ko button:focus-visible{border-color:#ffd36b;outline:none}
.ko button.dobre{background:#1f7a4a;border-color:#9ff0c4}
.ko button.spatne{background:#7a2a20;border-color:#ff9f80}
.ko .ko-odpovedi{display:flex;flex-direction:column;gap:8px}
.ko .ko-vysledek{font-weight:700}
.ko .ko-mala{font-size:13px;color:#9fb3cc}
.ko-kniha{display:flex;flex-direction:column;gap:10px}
.ko-kniha details{background:#232c42;border-radius:12px;padding:10px 12px}
.ko-kniha summary{cursor:pointer;font-weight:700}
`;
let stylVlozen = false;
const el = (tag, text, trida) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (trida) e.className = trida; return e; };

// otevře kartu objevu; priVysledku(spravne) se zavolá po odpovědi, priZavreni po zavření
export function ukazKartu({ id, otazka, priVysledku, priZavreni, souboj = false }) {
  if (!stylVlozen) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); stylVlozen = true; }
  const ob = OBJEVY[id], vek = VEKY[ob.vek];
  const obal = el('div', null, 'ko'); obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', 'Objev: ' + ob.n);
  const k = el('div', null, 'ko-karta'); k.style.setProperty('--b', vek.barva);
  if (souboj) k.append(el('div', 'Vědomostní souboj · ' + PREDMETY[ob.predmet], 'ko-vek'), el('h2', 'Kdo bude nejrychlejší?'),
    el('p', 'Učitel poslal otázku všem. Nejrychlejší tým se správnou odpovědí dostane 3 body, každý další správný tým 1 bod.', 'ko-mala'), el('div', otazka.o, 'ko-otazka'));
  else {
    k.append(el('div', 'Objev · ' + vek.n, 'ko-vek'), el('h2', ob.n), el('span', PREDMETY[ob.predmet], 'ko-predmet'), el('p', ob.text));
    k.append(el('p', 'Když odpovíš správně, naučíš se: ' + ob.odemyka + '.', 'ko-mala'), el('div', otazka.o, 'ko-otazka'));
  }
  const odp = el('div', null, 'ko-odpovedi'), vysledek = el('p', '', 'ko-vysledek');
  const zavri = () => { obal.remove(); window.removeEventListener('keydown', klavesy, true); priZavreni?.(); };
  let hotovo = false;
  // pořadí odpovědí zamíchat
  const poradi = otazka.a.map((_, i) => i).sort(() => Math.random() - 0.5);
  poradi.forEach((i, n) => {
    const b = el('button', (n + 1) + ') ' + otazka.a[i]); b.type = 'button';
    b.onclick = () => {
      if (hotovo) return; hotovo = true;
      const dobre = i === otazka.s;
      b.classList.add(dobre ? 'dobre' : 'spatne');
      if (!dobre) odp.children[poradi.indexOf(otazka.s)]?.classList.add('dobre');
      vysledek.textContent = (dobre ? 'Správně! ' : 'Tentokrát ne. ') + (otazka.v || '');
      vysledek.style.color = dobre ? '#7dffb0' : '#ffb090';
      const z = el('button', dobre ? 'Super, hraju dál' : 'Rozumím, zkusím to později'); z.type = 'button'; z.onclick = zavri;
      k.append(z); z.focus();
      priVysledku?.(dobre);
    };
    odp.append(b);
  });
  k.append(odp, vysledek);
  obal.append(k); document.body.append(obal);
  odp.firstChild?.focus();
  const klavesy = (e) => {
    e.stopPropagation();
    const n = +e.key;
    if (!hotovo && n >= 1 && n <= otazka.a.length) odp.children[n - 1].click();
    else if (hotovo && (e.key === 'Enter' || e.key === 'Escape')) zavri();
  };
  window.addEventListener('keydown', klavesy, true);
  return zavri;
}

// Kniha vědomostí (PC): co už znám a co mě čeká
export function ukazKnihu({ znam, vek, priZavreni, kronika = [] }) {
  if (!stylVlozen) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); stylVlozen = true; }
  const obal = el('div', null, 'ko'); obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', 'Kniha vědomostí');
  const k = el('div', null, 'ko-karta'); k.style.setProperty('--b', VEKY[vek].barva);
  k.append(el('div', 'Teď jsi v: ' + VEKY[vek].n, 'ko-vek'), el('h2', 'Kniha vědomostí'));
  const kn = el('div', null, 'ko-kniha');
  for (const id of PORADI_OBJEVU) {
    const ob = OBJEVY[id];
    if (znam.has(id)) {
      const d = el('details'); d.append(el('summary', '✓ ' + ob.n + ' · ' + PREDMETY[ob.predmet] + ' · ' + VEKY[ob.vek].n), el('p', ob.text), el('p', 'Umíš: ' + ob.odemyka, 'ko-mala'));
      kn.append(d);
    } else kn.append(el('p', '🔒 ' + VEKY[ob.vek].n + ': ještě neobjeveno', 'ko-mala'));
  }
  if (kronika.length) {                                   // kronika kmene: co se kdy stalo
    const d = el('details'); d.open = false;
    d.append(el('summary', '📜 Kronika kmene (' + kronika.length + ' zápisů)'));
    for (const [den, text] of kronika.slice().reverse()) d.append(el('p', 'Den ' + den + ': ' + text, 'ko-mala'));
    kn.append(d);
  }
  const z = el('button', 'Zavřít (B)'); z.type = 'button';
  const zavri = () => { obal.remove(); window.removeEventListener('keydown', klavesy, true); priZavreni?.(); };
  z.onclick = zavri;
  k.append(kn, z); obal.append(k); document.body.append(obal); z.focus();
  obal.onclick = (e) => { if (e.target === obal) zavri(); };
  const klavesy = (e) => { e.stopPropagation(); if (['Escape', 'b', 'B'].includes(e.key)) zavri(); };
  window.addEventListener('keydown', klavesy, true);
  return zavri;
}

// ---------- karta objevu ve VR (3D panel s tlačítky) ----------
export function vytvorKartuVR({ id, otazka, priVysledku, priZavreni, souboj = false }) {
  const ob = OBJEVY[id], vek = VEKY[ob.vek];
  const g = new THREE.Group();
  const panel = vytvorPanel(0.62, 0.42, 1024);
  const { c, ctx, t } = panel;
  const kresli = (vysledekText, barva) => {
    pozadiPanelu(ctx, c.width, c.height);
    ctx.fillStyle = vek.barva; ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textBaseline = 'top';
    ctx.fillText((souboj ? 'VĚDOMOSTNÍ SOUBOJ · ' : 'OBJEV · ' + vek.n.toUpperCase() + ' · ') + PREDMETY[ob.predmet].toUpperCase(), 40, 30);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 52px system-ui, sans-serif'; ctx.fillText(souboj ? 'Kdo bude nejrychlejší?' : ob.n, 40, 74);
    ctx.font = '30px system-ui, sans-serif'; ctx.fillStyle = '#d8e2f0';
    let y = 150;
    for (const r of zalom(ctx, souboj ? 'Nejrychlejší tým se správnou odpovědí dostane 3 body, každý další správný tým 1 bod.' : ob.text, c.width - 80).slice(0, 6)) { ctx.fillText(r, 40, y); y += 38; }
    ctx.font = 'bold 36px system-ui, sans-serif'; ctx.fillStyle = '#ffd36b';
    y += 12;
    for (const r of zalom(ctx, vysledekText || otazka.o, c.width - 80).slice(0, 4)) { ctx.fillStyle = barva || '#ffd36b'; ctx.fillText(r, 40, y); y += 44; }
    t.needsUpdate = true;
  };
  kresli();
  panel.mesh.position.y = 0.26;
  g.add(panel.mesh);
  const tlacitka = [];
  let hotovo = false;
  otazka.a.forEach((a, i) => {
    const b = vytvorTlacitko(a, '', 0.6, 0.07, () => {
      if (hotovo) { priZavreni?.(); return; }
      hotovo = true;
      const dobre = i === otazka.s;
      kresli((dobre ? 'Správně! ' : 'Tentokrát ne. ') + (otazka.v || ''), dobre ? '#7dffb0' : '#ffb090');
      tlacitka.forEach((tl, j) => { tl.userData.text = j === i ? (dobre ? '✓ ' : '✗ ') + otazka.a[j] : otazka.a[j]; tl.userData.aktivni = j === otazka.s; tl.userData.kresli(); });
      tlacitka.push(zavritTl); zavritTl.visible = true;
      priVysledku?.(dobre);
    }, { pismo: 34 });
    b.position.set(0, -0.0 - i * 0.08, 0.002);
    g.add(b); tlacitka.push(b);
  });
  const zavritTl = vytvorTlacitko('Hraju dál', '', 0.3, 0.07, () => priZavreni?.(), { pismo: 36, naStred: true });
  zavritTl.position.set(0, -0.26, 0.002); zavritTl.visible = false; g.add(zavritTl);
  return {
    g,
    tlacitka: () => [...tlacitka.filter((x) => x !== zavritTl), ...(zavritTl.visible ? [zavritTl] : [])],
    zrus() { g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); },
  };
}
