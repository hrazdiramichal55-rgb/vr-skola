// =====================================================================
//  KOSTKOV – TABULE ÚKOLŮ KMENE (PC okno, klávesa U)
//  Úkoly podle věků s háčkem, když jsou splněné. Ve společném světě si je
//  členové týmu rozdělují („Vezmu si to“) a vidí, kdo co dělá. Dole je
//  úroveň každého týmu = počet splněných úkolů.
//  api = { veky() → [{ n, barva, ukoly: [{ id, n, popis, hotovo, kdo, moje }] }],
//          tymy() → [{ n, barva, uroven, celkem, muj }], online(), mujTym(),
//          vezmu(id), pustim(id), priZavreni() }
// =====================================================================

const CSS = `
.kuk{position:fixed;inset:0;z-index:65;background:rgba(5,8,16,.7);display:grid;place-items:center;padding:12px;font-family:system-ui,sans-serif;color:#fff}
.kuk-okno{width:min(820px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid #7dd3ff;border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:10px;box-sizing:border-box}
.kuk h2{margin:0;font-size:24px;color:#ffd36b}
.kuk p{margin:0;color:#c9d6ea;font-size:14px;line-height:1.45}
.kuk details{background:#202a40;border-radius:12px;padding:8px 12px}
.kuk summary{cursor:pointer;font-weight:700;font-size:16px;display:flex;align-items:center;gap:10px}
.kuk-pruh{flex:1;height:10px;background:#34405a;border-radius:6px;overflow:hidden;min-width:80px}
.kuk-pruh i{display:block;height:100%;background:#7dffb0}
.kuk-ukol{display:grid;grid-template-columns:28px 1fr auto;gap:10px;align-items:center;padding:7px 0;border-top:1px solid #2e3a54}
.kuk-ukol b{font-size:15px}
.kuk-ukol small{display:block;color:#9fb3cc;font-size:13px;margin-top:2px}
.kuk-ukol .kdo{color:#ffd36b;font-size:13px}
.kuk-ukol.hotovo b{color:#7dffb0}
.kuk-ukol.hotovo small{opacity:.7}
.kuk button{font:600 14px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:7px 11px;cursor:pointer}
.kuk button:hover,.kuk button:focus-visible{border-color:#ffd36b;outline:none}
.kuk button.hl{background:#1f7a4a;border-color:#9ff0c4}
.kuk-tymy{display:flex;flex-direction:column;gap:6px}
.kuk-tym{display:grid;grid-template-columns:160px 1fr 110px;gap:10px;align-items:center;font-size:14px}
`;
let styl = false;
const el = (tag, text, trida) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (trida) e.className = trida; return e; };

export function ukazUkoly(api) {
  if (!styl) { const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); styl = true; }
  const obal = el('div', null, 'kuk'); obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', 'Úkoly kmene');
  const okno = el('div', null, 'kuk-okno'); obal.append(okno); document.body.append(obal);
  const zavri = () => { obal.remove(); window.removeEventListener('keydown', klavesy, true); clearInterval(obnova); api.priZavreni?.(); };
  const otevrene = new Set();
  function kresli() {
    const scroll = okno.scrollTop;
    okno.innerHTML = '';
    okno.append(el('h2', '📋 Úkoly kmene'), el('p', api.online() && api.mujTym()
      ? 'Rozdělte si úkoly v týmu: klikni na „Vezmu si to“ a ostatní uvidí, že na tom pracuješ. Splněné úkoly mají zelený háček a zvyšují úroveň týmu.'
      : 'Úkoly tě provedou celou cestou od doby ledové k autu. Splněné mají zelený háček. Ve společném světě si je rozdělíte v týmu.'));
    const vyzvy = api.vyzvy?.() || [], bon = api.bonusy?.() || [];
    if (vyzvy.length) {
      okno.append(el('h2', '🏅 Výzvy s odměnou'));
      for (const v of vyzvy) {
        const r = el('div', null, 'kuk-ukol');
        r.append(el('span', '🏅'));
        const t = el('div'); t.append(el('b', v.n + ': ' + v.popis), el('small', 'Odměna: ' + v.odmena));
        const pruh = el('span', null, 'kuk-pruh'); const i = el('i'); i.style.width = (100 * v.postup / v.cil) + '%'; i.style.background = '#ffd36b'; pruh.append(i);
        t.append(pruh); r.append(t, el('span', Math.floor(v.postup) + '/' + v.cil));
        okno.append(r);
      }
      if (bon.length) okno.append(el('p', 'Aktivní bonus: ' + bon.join(', ')));
      okno.append(el('h2', '📋 Úkoly podle věků'));
    }
    const veky = api.veky();
    veky.forEach((v, i) => {
      const hot = v.ukoly.filter((u) => u.hotovo).length;
      const d = el('details');
      if (otevrene.has(i) || (!otevrene.size && hot < v.ukoly.length && veky.slice(0, i).every((w) => w.ukoly.every((u) => u.hotovo)))) { d.open = true; otevrene.add(i); }
      d.ontoggle = () => { if (d.open) otevrene.add(i); else otevrene.delete(i); };
      const s = el('summary'); const nadpis = el('span', v.n); nadpis.style.color = v.barva;
      const pruh = el('span', null, 'kuk-pruh'); const vypln = el('i'); vypln.style.width = (100 * hot / v.ukoly.length) + '%'; pruh.append(vypln);
      s.append(nadpis, pruh, el('span', hot + '/' + v.ukoly.length));
      d.append(s);
      for (const u of v.ukoly) {
        const r = el('div', null, 'kuk-ukol' + (u.hotovo ? ' hotovo' : ''));
        r.append(el('span', u.hotovo ? '✅' : u.moje ? '👉' : '⬜'));
        const t = el('div'); t.append(el('b', u.n), el('small', u.popis));
        if (u.kdo && !u.hotovo) t.append(el('span', '🙋 ' + u.kdo + (u.moje ? ' (ty)' : '') + ' na tom pracuje', 'kdo'));
        r.append(t);
        if (!u.hotovo && api.online() && api.mujTym()) {
          const b = el('button', u.moje ? 'Pustit' : u.kdo ? 'Převzít' : 'Vezmu si to', u.moje ? '' : 'hl'); b.type = 'button';
          b.onclick = () => { if (u.moje) api.pustim(u.id); else api.vezmu(u.id); setTimeout(kresli, 400); };
          r.append(b);
        } else r.append(el('span'));
        d.append(r);
      }
      okno.append(d);
    });
    const tymy = api.tymy();
    if (tymy.length) {
      okno.append(el('h2', '🏆 Úrovně týmů'));
      const w = el('div', null, 'kuk-tymy');
      for (const t of tymy) {
        const r = el('div', null, 'kuk-tym');
        const jm = el('b', (t.muj ? '★ ' : '● ') + t.n); jm.style.color = t.barva;
        const pruh = el('span', null, 'kuk-pruh'); const vypln = el('i'); vypln.style.width = (100 * t.uroven / Math.max(1, t.celkem)) + '%'; vypln.style.background = t.barva; pruh.append(vypln);
        r.append(jm, pruh, el('span', 'úroveň ' + t.uroven + ' / ' + t.celkem));
        w.append(r);
      }
      okno.append(w);
    }
    const z = el('button', 'Zavřít (U)'); z.type = 'button'; z.onclick = zavri; z.style.alignSelf = 'flex-end';
    okno.append(z);
    okno.scrollTop = scroll;
  }
  const obnova = setInterval(kresli, 3000);                  // co splnili spoluhráči, se ukáže samo
  const klavesy = (e) => { e.stopPropagation(); if (['Escape', 'u', 'U'].includes(e.key)) zavri(); };
  window.addEventListener('keydown', klavesy, true);
  obal.onclick = (e) => { if (e.target === obal) zavri(); };
  kresli();
  return zavri;
}
