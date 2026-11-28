// =====================================================================
//  KOSTKOV – OKNO TRUHLY (PC)
//  Vlevo batoh, vpravo truhla. Klik na věc ji přesune celou na druhou
//  stranu (pokud se vejde). Batoh má omezené místo, truhla 27 míst.
//  Ve společném světě je obsah truhly sdílený (kostkov-sit.js).
// =====================================================================

const CSS = `
.kt{position:fixed;inset:0;z-index:65;background:rgba(5,8,16,.7);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.kt-okno{width:min(820px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid #a8743a;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box}
.kt h2{margin:0;font-size:24px;color:#ffd36b}
.kt-sloupce{display:grid;grid-template-columns:1fr 1fr;gap:16px}
@media (max-width:600px){.kt-sloupce{grid-template-columns:1fr}}
.kt h3{margin:0 0 6px;font-size:16px;color:#c9d6ea}
.kt-mrizka{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
.kt button.kt-vec{position:relative;height:64px;background:#232c42;border:2px solid #3d4a66;border-radius:10px;cursor:pointer;padding:0}
.kt button.kt-vec:hover,.kt button.kt-vec:focus-visible{border-color:#ffd36b;outline:none}
.kt button.kt-vec img{width:38px;height:38px;image-rendering:pixelated}
.kt button.kt-vec span{position:absolute;right:5px;bottom:3px;font:700 14px system-ui;text-shadow:0 1px 2px #000}
.kt-prazdne{color:#9fb3cc;font-size:14px}
.kt-mala{font-size:13px;color:#9fb3cc;margin:0}
.kt-zavrit{align-self:flex-end;font:600 15px system-ui;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:9px 16px;cursor:pointer}
`;
let styl = false;
const el = (tag, text, trida) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (trida) e.className = trida; return e; };

// api = { nazev, popis, akce() → [{ text, pri }], batoh(), truhla() → [{ id, n, nazev, ikona }], mista() → { batoh, truhla },
//         doTruhly(id), zTruhly(id), priZavreni() }   (stejné okno slouží i hranici dřeva a saním)
export function ukazTruhlu(api) {
  if (!styl) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); styl = true; }
  const obal = el('div', null, 'kt'); obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', api.nazev || 'Truhla');
  const okno = el('div', null, 'kt-okno'); obal.append(okno); document.body.append(obal);
  const zavri = () => { obal.remove(); window.removeEventListener('keydown', klavesy, true); api.priZavreni?.(); };
  const sloupec = (nadpis, veci, akce, prazdne) => {
    const d = el('div'); d.append(el('h3', nadpis));
    const m = el('div', null, 'kt-mrizka');
    for (const v of veci) {
      const b = el('button', null, 'kt-vec'); b.type = 'button'; b.title = v.nazev + ' (' + v.n + ')'; b.setAttribute('aria-label', v.nazev + ', ' + v.n + ' kusů');
      const i = el('img'); i.src = v.ikona; i.alt = '';
      b.append(i, el('span', String(v.n)));
      b.onclick = () => { akce(v.id); kresli(); };
      m.append(b);
    }
    if (!veci.length) m.append(el('p', prazdne, 'kt-prazdne'));
    d.append(m);
    return d;
  };
  function kresli() {
    okno.innerHTML = '';
    const m = api.mista();
    const nazev = api.nazev || 'Truhla';
    okno.append(el('h2', nazev), el('p', api.popis || 'Klikni na věc a přesune se na druhou stranu. Batoh má omezené místo – zásoby si ukládej sem.', 'kt-mala'));
    const s = el('div', null, 'kt-sloupce');
    s.append(sloupec('Batoh · ' + m.batoh + ' míst', api.batoh(), api.doTruhly, 'Batoh je prázdný.'),
      sloupec(nazev + ' · ' + m.truhla + ' míst', api.truhla(), api.zTruhly, 'Je tu prázdno.'));
    const dole = el('div'); dole.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap';
    for (const a of api.akce?.() || []) { const b = el('button', a.text, 'kt-zavrit'); b.type = 'button'; b.onclick = () => { zavri(); a.pri(); }; dole.append(b); }
    const z = el('button', 'Zavřít (Tab)', 'kt-zavrit'); z.type = 'button'; z.onclick = zavri;
    dole.append(z);
    okno.append(s, dole);
  }
  const klavesy = (e) => { e.stopPropagation(); if (['Escape', 'Tab', 'e', 'E'].includes(e.key)) zavri(); };
  window.addEventListener('keydown', klavesy, true);
  obal.onclick = (e) => { if (e.target === obal) zavri(); };
  kresli();
  return zavri;
}
