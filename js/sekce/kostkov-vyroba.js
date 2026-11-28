// =====================================================================
//  KOSTKOV – VÝROBA SKLÁDÁNÍM (okno na PC a panel ve VR)
//
//  ukol = {
//    nazev, vysledek: { id, n },
//    tvar: ['.KK', …] + dily: { K: [název dílu, id suroviny, rada] }   – skládání podle výkresu
//    postup: ['krok 1', …]                                              – seřadit kroky
//    nastroje: [{ nazev, prijme(id), rada }]                            – nástroj, který je potřeba (nespotřebuje se)
//    otazka: { o, a, s, v } | null                                      – jen při první výrobě
//  }
//  api = { ikona(id) → dataURL, platno(id) → canvas 16×16, jmeno(id), mam() → [{ id, n }],
//          priHotovo(), priZavreni(), zvuk(ok) }
//  Data tvarů a postupů jsou v kostkov-vyroba-data.js.
// =====================================================================
import * as THREE from 'three';
import { vytvorPanel, vytvorTlacitko, pozadiPanelu, zalom } from '../ui.js';

const BARVY = ['#ffd36b', '#7dd3ff', '#ff9ad0', '#9dff9a', '#ffb070', '#c8a8ff'];
const zamichej = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b.every((x, i) => x === a[i])) b.push(b.shift()); return b; };

// společná logika: co je hotové, co se dá vložit kam
function vytvorStav(ukol) {
  const role = ukol.tvar ? Object.keys(ukol.dily) : [];
  const s = {
    role, vyplneno: {}, nastroje: (ukol.nastroje || []).map(() => null), kroky: [], poradi: ukol.postup ? zamichej(ukol.postup.map((_, i) => i)) : [],
    faze: 'sklada', zprava: '', dobre: true, otazkaPoradi: ukol.otazka ? zamichej(ukol.otazka.a.map((_, i) => i)) : [], odpoved: null,
  };
  s.hotovoSkladani = () => role.every((r) => s.vyplneno[r] != null) && s.nastroje.every((x) => x != null) && (!ukol.postup || s.kroky.length === ukol.postup.length);
  // vloží surovinu `id` na díl `r` (písmeno) nebo do nástroje `n` (číslo)
  s.vloz = (cil, id, jmeno) => {
    if (typeof cil === 'number') {
      const n = ukol.nastroje[cil];
      if (n.prijme(id)) { s.nastroje[cil] = id; s.zprava = 'Správně: ' + jmeno(id).toLowerCase() + '.'; s.dobre = true; return true; }
      s.zprava = jmeno(id) + ' se nehodí. ' + n.rada; s.dobre = false; return false;
    }
    const [nazev, chce, rada] = ukol.dily[cil];
    if (id === chce) { s.vyplneno[cil] = id; s.zprava = 'Správně! ' + cap(nazev) + ': ' + jmeno(id).toLowerCase() + '.'; s.dobre = true; return true; }
    s.zprava = cap(nazev) + ' z toho neuděláš. ' + rada; s.dobre = false; return false;
  };
  s.krok = (i) => {
    if (i === s.kroky.length) { s.kroky.push(i); s.zprava = s.kroky.length === ukol.postup.length ? 'Postup je správně!' : 'Ano, to je krok ' + s.kroky.length + '.'; s.dobre = true; return true; }
    s.zprava = 'Ještě ne. Co se musí udělat dřív?'; s.dobre = false; return false;
  };
  return s;
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------- PC: HTML okno ----------
const CSS = `
.kv{position:fixed;inset:0;z-index:66;background:rgba(5,8,16,.72);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.kv-okno{width:min(760px,100%);max-height:100%;overflow:auto;background:#17213a;border:3px solid #5fa8ff;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;
  background-image:linear-gradient(rgba(95,168,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(95,168,255,.08) 1px,transparent 1px);background-size:20px 20px}
.kv h2{margin:0;font-size:24px;color:#ffd36b}
.kv p{margin:0;color:#c9d6ea;font-size:15px;line-height:1.45}
.kv-telo{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:start}
@media (max-width:620px){.kv-telo{grid-template-columns:1fr}}
.kv-vykres{display:grid;gap:4px;justify-content:start}
.kv-bunka{width:58px;height:58px;border-radius:8px;display:grid;place-items:center;box-sizing:border-box}
.kv-bunka.dil{border:3px dashed var(--b);background:rgba(20,40,80,.6);cursor:pointer}
.kv-bunka.dil.plna{border-style:solid;background:#2a3a5a}
.kv-bunka.dil.cil{background:rgba(125,255,176,.25)}
.kv-bunka img,.kv-vec img{width:40px;height:40px;image-rendering:pixelated}
.kv-legenda{display:flex;flex-direction:column;gap:4px;margin-top:8px;font-size:14px}
.kv-legenda span{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.kv h3{margin:0 0 6px;font-size:15px;color:#9fd4ff}
.kv-veci{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
.kv-vec{position:relative;height:64px;background:#232c42;border:2px solid #3d4a66;border-radius:10px;cursor:grab;padding:0;color:#fff}
.kv-vec.vybrana,.kv-vec:focus-visible{border-color:#ffd36b;outline:none}
.kv-vec span{position:absolute;right:5px;bottom:3px;font:700 13px system-ui;text-shadow:0 1px 2px #000}
.kv-nastroj{display:flex;align-items:center;gap:10px;background:#232c42;border:2px dashed #ffb070;border-radius:10px;padding:6px 10px;cursor:pointer}
.kv-nastroj.plna{border-style:solid}
.kv-nastroj .kv-bunka{width:48px;height:48px}
.kv-kroky{display:flex;flex-direction:column;gap:6px}
.kv button.kv-tl{font:600 15px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:9px 12px;cursor:pointer;text-align:left}
.kv button.kv-tl:hover:not(:disabled),.kv button.kv-tl:focus-visible{border-color:#ffd36b;outline:none}
.kv button.kv-tl:disabled{opacity:.45;cursor:default}
.kv button.kv-tl.hl{background:#1f7a4a;border-color:#9ff0c4}
.kv button.kv-tl.spatne{background:#7a2a20;border-color:#ff9f80}
.kv-hotovy{background:#1f3a2a;border:2px solid #4a8a5a;border-radius:10px;padding:8px 12px;font-size:15px}
.kv-zprava{font-weight:700;min-height:1.4em}
.kv-dole{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
`;
let styl = false;
const el = (tag, text, trida) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (trida) e.className = trida; return e; };

export function ukazSestavu(ukol, api) {
  if (!styl) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); styl = true; }
  const s = vytvorStav(ukol);
  const obal = el('div', null, 'kv'); obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', 'Výroba: ' + ukol.nazev);
  const okno = el('div', null, 'kv-okno'); obal.append(okno); document.body.append(obal);
  let vybrana = null, hotovo = false;
  const zavri = () => { obal.remove(); window.removeEventListener('keydown', klavesy, true); api.priZavreni?.(); };
  const barvaRole = (r) => BARVY[s.role.indexOf(r) % BARVY.length];
  const img = (id) => { const i = el('img'); i.src = api.ikona(id); i.alt = api.jmeno(id); return i; };
  const vloz = (cil, id) => { if (id == null) { s.zprava = 'Nejdřív vyber surovinu vpravo (klikni nebo ji přetáhni).'; s.dobre = false; kresli(); return; }
    api.zvuk?.(s.vloz(cil, id, api.jmeno)); vybrana = null; kresli(); };
  const prijmi = (prvek, cil) => {
    prvek.ondragover = (e) => { e.preventDefault(); prvek.classList.add('cil'); };
    prvek.ondragleave = () => prvek.classList.remove('cil');
    prvek.ondrop = (e) => { e.preventDefault(); const t = e.dataTransfer.getData('text/plain'); vloz(cil, /^\d+$/.test(t) ? +t : t); };
    prvek.onclick = () => vloz(cil, vybrana);
  };
  function kresli() {
    okno.innerHTML = '';
    okno.append(el('h2', 'Výroba: ' + ukol.nazev));
    if (s.faze === 'otazka') { kresliOtazku(); return; }
    okno.append(el('p', ukol.tvar
      ? 'Slož věc podle výkresu. Každá barva je jeden díl – přetáhni na něj správnou surovinu (nebo klikni na surovinu a pak na díl).'
      : 'Seřaď kroky výroby ve správném pořadí. Klikej na ně tak, jak jdou za sebou.'));
    const telo = el('div', null, 'kv-telo');
    const vlevo = el('div');
    if (ukol.tvar) {
      const sirka = Math.max(...ukol.tvar.map((r) => r.length));
      const v = el('div', null, 'kv-vykres'); v.style.gridTemplateColumns = `repeat(${sirka}, 58px)`;
      ukol.tvar.forEach((radek) => { for (let x = 0; x < sirka; x++) {
        const r = radek[x] || '.';
        const b = el('div', null, 'kv-bunka');
        if (r !== '.') {
          b.classList.add('dil'); b.style.setProperty('--b', barvaRole(r));
          b.title = cap(ukol.dily[r][0]); b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Díl: ' + ukol.dily[r][0]);
          if (s.vyplneno[r] != null) { b.classList.add('plna'); b.append(img(s.vyplneno[r])); } else prijmi(b, r);
        }
        v.append(b);
      } });
      const leg = el('div', null, 'kv-legenda');
      for (const r of s.role) {
        const d = el('div'); const z = el('span'); z.style.background = barvaRole(r);
        d.append(z, cap(ukol.dily[r][0]) + (s.vyplneno[r] != null ? ' ✓' : ''));
        leg.append(d);
      }
      vlevo.append(v, leg);
    } else {
      const k = el('div', null, 'kv-kroky');
      s.kroky.forEach((i, n) => k.append(el('div', (n + 1) + '. ' + ukol.postup[i], 'kv-hotovy')));
      if (s.kroky.length < ukol.postup.length) {
        k.append(el('h3', 'Co je krok ' + (s.kroky.length + 1) + '?'));
        for (const i of s.poradi) {
          if (s.kroky.includes(i)) continue;
          const b = el('button', ukol.postup[i], 'kv-tl'); b.type = 'button';
          b.onclick = () => { const ok = s.krok(i); api.zvuk?.(ok); kresli(); };
          k.append(b);
        }
      }
      vlevo.append(k);
    }
    // nástroje (nespotřebují se)
    ukol.nastroje?.forEach((n, i) => {
      const d = el('div', null, 'kv-nastroj' + (s.nastroje[i] != null ? ' plna' : ''));
      const b = el('div', null, 'kv-bunka');
      if (s.nastroje[i] != null) b.append(img(s.nastroje[i]));
      d.append(b, el('div', 'Potřebuješ: ' + n.nazev + (s.nastroje[i] != null ? ' ✓' : ' – přetáhni sem nástroj')));
      if (s.nastroje[i] == null) prijmi(d, i);
      d.style.marginTop = '8px';
      vlevo.append(d);
    });
    const vpravo = el('div');
    if (ukol.tvar || ukol.nastroje?.length) {
      vpravo.append(el('h3', 'Tvoje věci'));
      const m = el('div', null, 'kv-veci');
      for (const { id, n } of api.mam()) {
        const b = el('button', null, 'kv-vec' + (vybrana === id ? ' vybrana' : '')); b.type = 'button'; b.draggable = true;
        b.title = api.jmeno(id); b.setAttribute('aria-label', api.jmeno(id) + ', ' + n + ' kusů');
        b.append(img(id), el('span', String(n)));
        b.ondragstart = (e) => { e.dataTransfer.setData('text/plain', String(id)); e.dataTransfer.effectAllowed = 'copy'; };
        b.onclick = () => { vybrana = vybrana === id ? null : id; kresli(); };
        m.append(b);
      }
      vpravo.append(m);
    }
    telo.append(vlevo, vpravo);
    const zpr = el('p', s.zprava, 'kv-zprava'); zpr.style.color = s.dobre ? '#7dffb0' : '#ffb090';
    const dole = el('div', null, 'kv-dole');
    const zrusit = el('button', 'Zavřít', 'kv-tl'); zrusit.type = 'button'; zrusit.onclick = zavri;
    const dal = el('button', ukol.otazka ? 'Hotovo – ještě otázka' : 'Vyrobit!', 'kv-tl hl'); dal.type = 'button';
    dal.disabled = !s.hotovoSkladani();
    dal.onclick = () => { if (ukol.otazka) { s.faze = 'otazka'; kresli(); } else dokonci(); };
    dole.append(zrusit, dal);
    okno.append(telo, zpr, dole);
    if (!dal.disabled) dal.focus();
  }
  function kresliOtazku() {
    const o = ukol.otazka;
    okno.append(el('p', 'Než věc dokončíš, odpověz na otázku. Když nevíš, přečti si vysvětlení a zkus to znovu.'), el('h3', o.o));
    const odp = el('div', null, 'kv-kroky');
    s.otazkaPoradi.forEach((i, n) => {
      const b = el('button', (n + 1) + ') ' + o.a[i], 'kv-tl' + (s.odpoved === i ? (i === o.s ? ' hl' : ' spatne') : '')); b.type = 'button';
      b.disabled = s.odpoved != null;
      b.onclick = () => { s.odpoved = i; api.zvuk?.(i === o.s); kresli(); };
      odp.append(b);
    });
    okno.append(odp);
    const dole = el('div', null, 'kv-dole');
    if (s.odpoved != null) {
      const dobre = s.odpoved === o.s;
      const v = el('p', (dobre ? 'Správně! ' : 'Tentokrát ne. ') + (o.v || ''), 'kv-zprava'); v.style.color = dobre ? '#7dffb0' : '#ffb090';
      okno.append(v);
      const b = el('button', dobre ? 'Vyrobit!' : 'Zkusit znovu', 'kv-tl hl'); b.type = 'button';
      b.onclick = () => { if (dobre) dokonci(); else { s.odpoved = null; s.otazkaPoradi = zamichej(s.otazkaPoradi); kresli(); } };
      dole.append(b); setTimeout(() => b.focus(), 0);
    } else setTimeout(() => odp.firstChild?.focus(), 0);
    const z = el('button', 'Zavřít', 'kv-tl'); z.type = 'button'; z.onclick = zavri; dole.prepend(z);
    okno.append(dole);
  }
  function dokonci() { if (hotovo) return; hotovo = true; api.priHotovo?.(); zavri(); }
  const klavesy = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') zavri();
    const n = +e.key;
    if (s.faze === 'otazka' && s.odpoved == null && n >= 1 && n <= ukol.otazka.a.length) { s.odpoved = s.otazkaPoradi[n - 1]; api.zvuk?.(s.odpoved === ukol.otazka.s); kresli(); }
  };
  window.addEventListener('keydown', klavesy, true);
  kresli();
  return zavri;
}

// ---------- VR: panel s výkresem a tlačítky (paprsek ovladače) ----------
//  1. vyber surovinu (tlačítka vpravo), 2. klikni na díl (tlačítka dole)
export function vytvorSestavuVR(ukol, api) {
  const s = vytvorStav(ukol);
  const g = new THREE.Group();
  const panel = vytvorPanel(0.78, 0.36, 1024);
  const { c, ctx, t } = panel;
  panel.mesh.position.y = 0.2;
  g.add(panel.mesh);
  let tlacitka = [], vybrana = null, hotovo = false;
  const barvaRole = (r) => BARVY[s.role.indexOf(r) % BARVY.length];
  function kresliPanel() {
    pozadiPanelu(ctx, c.width, c.height);
    ctx.textBaseline = 'top'; ctx.fillStyle = '#ffd36b'; ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('Výroba: ' + ukol.nazev, 36, 26);
    ctx.font = '26px system-ui, sans-serif'; ctx.fillStyle = '#c9d6ea';
    const navod = s.faze === 'otazka' ? ukol.otazka.o
      : ukol.tvar ? '1) Vyber surovinu vpravo  2) klikni na díl dole' : 'Klikej na kroky ve správném pořadí.';
    let y = 84;
    for (const r of zalom(ctx, navod, c.width - 72).slice(0, 2)) { ctx.fillStyle = s.faze === 'otazka' ? '#fff' : '#c9d6ea'; ctx.fillText(r, 36, y); y += 32; }
    if (s.faze !== 'otazka' && ukol.tvar) {                  // výkres
      const sirka = Math.max(...ukol.tvar.map((r) => r.length)), vel = Math.min(58, 200 / ukol.tvar.length);
      ukol.tvar.forEach((radek, ry) => { for (let x = 0; x < sirka; x++) {
        const r = radek[x] || '.'; if (r === '.') continue;
        const px = 40 + x * (vel + 6), py = 160 + ry * (vel + 6);
        ctx.fillStyle = s.vyplneno[r] != null ? '#2a3a5a' : 'rgba(20,40,80,.8)'; ctx.fillRect(px, py, vel, vel);
        ctx.strokeStyle = barvaRole(r); ctx.lineWidth = 4; ctx.setLineDash(s.vyplneno[r] != null ? [] : [8, 6]); ctx.strokeRect(px, py, vel, vel); ctx.setLineDash([]);
        if (s.vyplneno[r] != null) { const p = api.platno(s.vyplneno[r]); ctx.imageSmoothingEnabled = false; ctx.drawImage(p, px + 6, py + 6, vel - 12, vel - 12); }
      } });
    } else if (s.faze !== 'otazka') {
      ctx.font = '26px system-ui, sans-serif';
      s.kroky.forEach((i, n) => { ctx.fillStyle = '#9dff9a'; ctx.fillText((n + 1) + '. ' + ukol.postup[i], 40, 160 + n * 34); });
    }
    if (s.zprava) {
      ctx.font = 'bold 26px system-ui, sans-serif'; ctx.fillStyle = s.dobre ? '#7dffb0' : '#ffb090';
      let yy = c.height - 80;
      for (const r of zalom(ctx, s.zprava, c.width - 72).slice(0, 2)) { ctx.fillText(r, 36, yy); yy += 32; }
    }
    t.needsUpdate = true;
  }
  const pridej = (text, podtext, x, y, w, akce, aktivni = false) => {
    const b = vytvorTlacitko(text, podtext, w, 0.055, akce, { pismo: 34, podpismo: 26 });
    b.position.set(x, y, 0.003); b.userData.aktivni = aktivni; b.userData.kresli();
    g.add(b); tlacitka.push(b);
  };
  function postavTlacitka() {
    for (const b of tlacitka) { g.remove(b); b.geometry.dispose(); b.material.map?.dispose(); b.material.dispose(); }
    tlacitka = [];
    if (s.faze === 'otazka') {
      const o = ukol.otazka;
      if (s.odpoved == null) s.otazkaPoradi.forEach((i, n) => pridej((n + 1) + ') ' + o.a[i], '', 0, -0.02 - n * 0.065, 0.74, () => { s.odpoved = i; api.zvuk?.(i === o.s); s.zprava = (i === o.s ? 'Správně! ' : 'Tentokrát ne. ') + (o.v || ''); s.dobre = i === o.s; obnov(); }));
      else if (s.odpoved === o.s) pridej('Vyrobit!', '', 0, -0.05, 0.4, () => dokonci(), true);
      else pridej('Zkusit znovu', '', 0, -0.05, 0.4, () => { s.odpoved = null; s.zprava = ''; s.otazkaPoradi = zamichej(s.otazkaPoradi); obnov(); });
    } else {
      // suroviny vpravo nahoře (jen pro výkres a nástroje)
      if (ukol.tvar || ukol.nastroje?.length) {
        api.mam().slice(0, 8).forEach(({ id, n }, i) => pridej(api.jmeno(id), '× ' + n, 0.47, 0.33 - i * 0.06, 0.16, () => { vybrana = vybrana === id ? null : id; obnov(); }, vybrana === id));
      }
      let y = -0.02;
      if (ukol.tvar) for (const r of s.role) {
        if (s.vyplneno[r] != null) continue;
        pridej('Díl: ' + ukol.dily[r][0], vybrana != null ? 'vložit: ' + api.jmeno(vybrana) : 'nejdřív vyber surovinu', -0.19, y, 0.38, () => vlozVR(r));
        y -= 0.062;
      }
      ukol.nastroje?.forEach((n, i) => { if (s.nastroje[i] != null) return; pridej('Nástroj: ' + n.nazev, vybrana != null ? 'vložit: ' + api.jmeno(vybrana) : 'vyber nástroj vpravo', 0.2, -0.02 - i * 0.062, 0.38, () => vlozVR(i)); });
      if (ukol.postup && s.kroky.length < ukol.postup.length) {
        let n = 0;
        for (const i of s.poradi) { if (s.kroky.includes(i)) continue; pridej(ukol.postup[i], '', 0, y - n * 0.062, 0.74, () => { api.zvuk?.(s.krok(i)); obnov(); }); n++; }
        y -= n * 0.062;
      }
      if (s.hotovoSkladani()) pridej(ukol.otazka ? 'Hotovo – ještě otázka' : 'Vyrobit!', '', 0, Math.min(-0.05, y), 0.4, () => { if (ukol.otazka) { s.faze = 'otazka'; s.zprava = ''; obnov(); } else dokonci(); }, true);
    }
    pridej('Zavřít', '', 0.31, 0.42, 0.14, () => { api.priZavreni?.(); });
  }
  function vlozVR(cil) {
    if (vybrana == null) { s.zprava = 'Nejdřív vpravo vyber surovinu.'; s.dobre = false; obnov(); return; }
    api.zvuk?.(s.vloz(cil, vybrana, api.jmeno)); vybrana = null; obnov();
  }
  function dokonci() { if (hotovo) return; hotovo = true; api.priHotovo?.(); api.priZavreni?.(); }
  function obnov() { kresliPanel(); postavTlacitka(); }
  obnov();
  return {
    g,
    tlacitka: () => tlacitka,
    zrus() { g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); },
  };
}
