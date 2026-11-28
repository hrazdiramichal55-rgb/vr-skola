// =====================================================================
//  KOSTKOV – TRŽIŠTĚ (PC okno)
//  Výměnný obchod mezi týmy: hráč dá zboží do nabídky („dám 3 kožešiny,
//  chci 1 bronz“), kdokoli jiný ho může vyměnit. Platba zůstane v nabídce,
//  dokud si ji prodávající nevybere. Data jsou v mapě truhly (klíč „trh,…“),
//  takže se ve společném světě sdílejí stejně jako truhly.
//  api = { nabidky(), mam(), veci(), ikona(id), nazev(id), pocet(id), online(),
//          vytvor(dam, n, chci, m), kup(k), zrus(k), priZavreni() }
// =====================================================================

const CSS = `
.ktr{position:fixed;inset:0;z-index:65;background:rgba(5,8,16,.7);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.ktr-okno{width:min(760px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid #c04a3a;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box}
.ktr h2{margin:0;font-size:24px;color:#ffd36b}
.ktr h3{margin:4px 0 0;font-size:16px;color:#c9d6ea}
.ktr p{margin:0;color:#c9d6ea;font-size:14px;line-height:1.45}
.ktr-radek{display:flex;align-items:center;gap:10px;background:#232c42;border:2px solid #34405a;border-radius:10px;padding:8px 10px;flex-wrap:wrap}
.ktr-radek img{width:32px;height:32px;image-rendering:pixelated}
.ktr-radek .ktr-text{flex:1;min-width:180px;font-size:15px}
.ktr button{font:600 15px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:8px 12px;cursor:pointer}
.ktr button:hover:not(:disabled),.ktr button:focus-visible{border-color:#ffd36b;outline:none}
.ktr button:disabled{opacity:.45;cursor:default}
.ktr button.hl{background:#1f7a4a;border-color:#9ff0c4}
.ktr select,.ktr input{font:15px system-ui;background:#232c42;color:#fff;border:2px solid #4a5a78;border-radius:8px;padding:6px}
.ktr input{width:64px}
.ktr-nova{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
`;
let styl = false;
const el = (tag, text, trida) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (trida) e.className = trida; return e; };

export function ukazTrh(api) {
  if (!styl) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); styl = true; }
  const obal = el('div', null, 'ktr'); obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', 'Tržiště');
  const okno = el('div', null, 'ktr-okno'); obal.append(okno); document.body.append(obal);
  const zavri = () => { obal.remove(); window.removeEventListener('keydown', klavesy, true); api.priZavreni?.(); };
  const obrazek = (id) => { const i = el('img'); i.src = api.ikona(id); i.alt = ''; return i; };
  const popis = (id, n) => n + '× ' + api.nazev(id).toLowerCase();
  function kresli() {
    okno.innerHTML = '';
    okno.append(el('h2', 'Tržiště'), el('p', 'Výměnný obchod: nabídni, co máš navíc, a řekni, co za to chceš. Kdo má, co chceš, s tebou vymění. ' +
      (api.online() ? 'Obchodují všichni ve společném světě.' : 'Teď hraješ sám – obchod mezi týmy funguje ve společném světě.')));
    const vsechny = api.nabidky();
    okno.append(el('h3', 'Nabídky ostatních'));
    const cizi = vsechny.filter((n) => !n.moje);
    if (!cizi.length) okno.append(el('p', 'Zatím tu nikdo nic nenabízí.'));
    for (const n of cizi) {
      const r = el('div', null, 'ktr-radek');
      r.append(obrazek(n.dam[0]), el('span', 'Nabízí ' + popis(...n.dam) + ' za ' + popis(...n.chci) + ' · ' + (n.od || 'hráč') + (n.tym ? ' (' + n.tym + ')' : ''), 'ktr-text'), obrazek(n.chci[0]));
      const b = el('button', n.zbozi ? 'Vyměnit' : 'Prodáno', 'hl'); b.type = 'button';
      b.disabled = !n.zbozi || api.pocet(n.chci[0]) < n.chci[1];
      if (n.zbozi && api.pocet(n.chci[0]) < n.chci[1]) b.title = 'Nemáš ' + popis(...n.chci);
      b.onclick = () => { api.kup(n.k); kresli(); };
      r.append(b); okno.append(r);
    }
    okno.append(el('h3', 'Moje nabídky'));
    const moje = vsechny.filter((n) => n.moje);
    if (!moje.length) okno.append(el('p', 'Nemáš žádnou nabídku.'));
    for (const n of moje) {
      const r = el('div', null, 'ktr-radek');
      r.append(obrazek(n.dam[0]), el('span', 'Dávám ' + popis(...n.dam) + ' za ' + popis(...n.chci) + (n.zaplaceno ? ' · zaplaceno ' + n.zaplaceno + '!' : n.zbozi ? ' · čeká' : ''), 'ktr-text'));
      const b = el('button', n.zaplaceno ? 'Vybrat platbu' : 'Zrušit nabídku'); b.type = 'button'; b.onclick = () => { api.zrus(n.k); kresli(); };
      r.append(b); okno.append(r);
    }
    okno.append(el('h3', 'Nová nabídka'));
    const mam = api.mam();
    if (!mam.length) okno.append(el('p', 'V batohu nemáš nic na výměnu.'));
    else {
      const f = el('div', null, 'ktr-nova');
      const dam = el('select'); dam.setAttribute('aria-label', 'Co dám');
      for (const id of mam) { const o = el('option', api.nazev(id) + ' (máš ' + api.pocet(id) + ')'); o.value = String(id); dam.append(o); }
      const n = el('input'); n.type = 'number'; n.min = 1; n.value = 1; n.setAttribute('aria-label', 'Kolik dám');
      const chci = el('select'); chci.setAttribute('aria-label', 'Co chci');
      for (const id of api.veci()) { const o = el('option', api.nazev(id)); o.value = String(id); chci.append(o); }
      const m = el('input'); m.type = 'number'; m.min = 1; m.value = 1; m.setAttribute('aria-label', 'Kolik chci');
      const ok = el('button', 'Dát na tržiště', 'hl'); ok.type = 'button';
      ok.onclick = () => { if (api.vytvor(dam.value, Math.max(1, +n.value | 0), chci.value, Math.max(1, +m.value | 0))) kresli(); };
      f.append(el('span', 'Dám'), n, dam, el('span', 'a chci'), m, chci, ok);
      okno.append(f);
    }
    const z = el('button', 'Zavřít (Esc)'); z.type = 'button'; z.onclick = zavri; z.style.alignSelf = 'flex-end';
    okno.append(z);
  }
  const klavesy = (e) => { e.stopPropagation(); if (e.key === 'Escape') zavri(); };
  window.addEventListener('keydown', klavesy, true);
  obal.onclick = (e) => { if (e.target === obal) zavri(); };
  kresli();
  return zavri;
}
