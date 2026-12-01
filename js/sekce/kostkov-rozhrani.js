// =====================================================================
//  KOSTKOV – ROZHRANÍ NA PC
//  Dole srdíčka a 6 míst v ruce, nahoře hodiny a úkol.
//  Klávesa E otevře batoh (6 míst v ruce + batoh, přetahování myší,
//  vyhození přetažením ven z okna) s výrobou z ruky. Pravé tlačítko na
//  truhlárně nebo peci otevře jejich výrobu. Esc otevře Nastavení.
//  Vše je obyčejné HTML přes 3D scénu.
//
//  Hra předá objekt "api" s funkcemi, které rozhraní volá
//  (viz vytvorRozhrani níže); rozhraní samo nic nepočítá.
// =====================================================================

const CSS = `
.kr{position:fixed;inset:0;pointer-events:none;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#fff;z-index:20}
.kr *{box-sizing:border-box}
.kr [hidden],.kr[hidden]{display:none!important}
.kr-horni{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;max-width:calc(100% - 32px)}
.kr-hodiny{font-weight:700;font-size:15px;background:rgba(0,0,0,.55);padding:3px 12px;border-radius:8px}
.kr-ukol{font-size:15px;background:rgba(0,0,0,.55);padding:6px 14px;border-radius:8px;text-align:center;line-height:1.35}
.kr-ukol.spatne{color:#ff9f80}.kr-ukol.dobre{color:#7dffb0}
.kr-dole{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px}
.kr-jidlo{margin-left:18px;font-size:17px;letter-spacing:0}
.kr-srdce{font-size:22px;letter-spacing:1px;text-shadow:0 1px 3px #000;white-space:nowrap;min-height:26px}
.kr-lista{display:flex;gap:4px;padding:5px;background:rgba(0,0,0,.45);border:2px solid rgba(0,0,0,.6);border-radius:6px}
.kr-slot{width:52px;height:52px;position:relative;border:2px solid rgba(255,255,255,.22);border-radius:4px;background:rgba(40,46,60,.55);display:grid;place-items:center}
.kr-slot.on{border-color:#ffd36b;box-shadow:0 0 0 2px #7a4a12 inset;background:rgba(80,70,40,.6)}
.kr-slot img{width:34px;height:34px;image-rendering:pixelated}
.kr-slot .c{position:absolute;right:3px;bottom:1px;font-size:13px;font-weight:700;text-shadow:1px 1px 0 #000}
.kr-slot .n{position:absolute;left:3px;top:0;font-size:10px;color:rgba(255,255,255,.6)}
.kr-nazev{font-size:14px;font-weight:600;text-shadow:0 1px 3px #000;min-height:18px;transition:opacity .4s}
.kr-kriz{position:absolute;left:50%;top:50%;width:20px;height:20px;transform:translate(-50%,-50%)}
.kr-kriz::before,.kr-kriz::after{content:"";position:absolute;background:#fff;mix-blend-mode:difference}
.kr-kriz::before{left:9px;top:0;width:2px;height:20px}.kr-kriz::after{top:9px;left:0;height:2px;width:20px}
.kr-zablesk{position:absolute;inset:0;background:radial-gradient(transparent 35%,rgba(220,0,0,.65));opacity:0}
.kr-okno{position:absolute;inset:0;background:rgba(5,8,16,.6);display:grid;place-items:center;pointer-events:auto;padding:12px}
.kr-panel{width:min(980px,100%);max-height:100%;overflow:auto;background:#1b2233;border:3px solid #4a5a78;border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.6);display:flex;flex-direction:column}
.kr-menu{display:flex;gap:6px;flex-wrap:wrap;padding:10px 14px;border-bottom:2px solid #2c3850;align-items:center}
.kr-menu h2{margin:0 auto 0 0;font-size:22px;color:#ffd36b}
.kr button{font:inherit;font-size:14px;font-weight:600;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:8px;padding:7px 12px;cursor:pointer}
.kr button:hover:not(:disabled){background:#35466a;border-color:#8fc3ff}
.kr button:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}
.kr button:disabled{opacity:.45;cursor:not-allowed}
.kr button.hl{background:#2f6fd6;border-color:#bfe0ff}
.kr-telo{display:grid;grid-template-columns:1.1fr 1fr;gap:16px;padding:14px;min-height:0}
.kr-sloupec{display:flex;flex-direction:column;gap:10px;min-width:0}
.kr-sloupec h3{margin:0;font-size:16px;color:#9fd4ff}
.kr-mrizka{display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:6px}
.kr-mrizka .kr-slot{width:auto;aspect-ratio:1;height:auto;pointer-events:auto;cursor:pointer}
.kr-mrizka .kr-slot:hover{border-color:#8fc3ff}
.kr-recepty{display:flex;flex-direction:column;gap:6px}
.kr-recept{display:grid;grid-template-columns:44px 1fr auto;gap:10px;align-items:center;background:#232c42;border:2px solid #34405a;border-radius:10px;padding:6px 8px}
.kr-recept img{width:36px;height:36px;image-rendering:pixelated}
.kr-recept b{display:block;font-size:15px}
.kr-recept small{color:#9fb3cc;font-size:13px}
.kr-recept.ne{opacity:.6}
.kr-tip{color:#9fb3cc;font-size:13px;line-height:1.4}
.kr-mala{display:flex;gap:4px;flex-wrap:wrap}
.kr-mala .kr-slot{pointer-events:auto;cursor:pointer;width:48px;height:48px}
.kr-slot.tah{opacity:.4}
.kr-slot.cil{border-color:#7dffb0;background:rgba(40,90,60,.6)}
.kr-kos{border:2px dashed #c05040;border-radius:10px;padding:10px;text-align:center;color:#ffb0a0;font-size:14px;pointer-events:auto}
.kr-kos.cil{background:rgba(160,50,40,.4)}
.kr-nastaveni{display:flex;flex-direction:column;gap:8px;padding:16px;max-width:520px;width:100%;align-self:center}
.kr-nastaveni button{font-size:16px;padding:11px 14px;text-align:left}
@media (max-width:760px){.kr-telo{grid-template-columns:1fr}.kr-slot{width:40px;height:40px}.kr-slot img{width:26px;height:26px}}
`;

const NAZVY_STANIC = { batoh: 'Batoh', truhlarna: 'Truhlárna', pec: 'Tavicí pec', ohniste: 'Ohniště', vysokapec: 'Vysoká pec', spalek: 'Štípací špalek', kozlik: 'Pilařský kozlík', nastaveni: 'Nastavení' };

export function vytvorRozhrani(api) {
  const root = document.createElement('div');
  root.className = 'kr';
  root.innerHTML = `<style>${CSS}</style>
    <div class="kr-zablesk"></div>
    <div class="kr-kriz"></div>
    <div class="kr-horni"><div class="kr-hodiny"></div><div class="kr-ukol"></div></div>
    <div class="kr-dole"><div class="kr-nazev"></div><div class="kr-srdce"></div><div class="kr-lista"></div></div>
    <div class="kr-okno" hidden></div>`;
  root.hidden = true;
  document.body.append(root);
  const $ = (s) => root.querySelector(s);
  const lista = $('.kr-lista'), srdce = $('.kr-srdce'), hodiny = $('.kr-hodiny'), ukol = $('.kr-ukol'),
    okno = $('.kr-okno'), zablesk = $('.kr-zablesk'), nazev = $('.kr-nazev'), kriz = $('.kr-kriz');

  const sloty = Array.from({ length: 6 }, (_, i) => {
    const s = document.createElement('div'); s.className = 'kr-slot';
    s.innerHTML = `<span class="n">${i + 1}</span><img alt=""><span class="c"></span>`;
    lista.append(s); return s;
  });
  const naplnSlot = (el, id, pocet) => {
    const img = el.querySelector('img'), c = el.querySelector('.c');
    if (id == null) { img.removeAttribute('src'); img.style.visibility = 'hidden'; c.textContent = ''; el.title = ''; return; }
    img.src = api.ikona(id); img.style.visibility = 'visible';
    c.textContent = pocet > 1 ? pocet : '';
    el.title = api.nazev(id);
  };

  let posledni = '', posledniOkno = '', nazevCas = 0, stanice = null, oznacenySlot = null;

  // --- každý snímek: lišta, srdíčka, hodiny, úkol ---
  function aktualizuj(viditelne) {
    root.hidden = !viditelne;
    if (!viditelne) return;
    const s = api.stav();
    zablesk.style.opacity = s.zablesk.toFixed(2);
    kriz.hidden = !!stanice;
    const klic = JSON.stringify([s.lista, s.vybranySlot, s.pocty, s.zivoty, s.maxZivotu, s.jidlo, s.maxJidla, s.voda, s.maxVody, s.teplo, s.maxTepla, s.mista, s.hodiny, s.text, s.textTrida, s.tvoreni]);
    if (klic === posledni) return;
    posledni = klic;
    s.lista.forEach((id, i) => { if (!sloty[i]) return; naplnSlot(sloty[i], id, s.tvoreni ? 0 : s.pocty[i]); sloty[i].classList.toggle('on', i === s.vybranySlot); });
    srdce.innerHTML = (s.maxZivotu ? Array.from({ length: s.maxZivotu }, (_, i) =>
      `<span style="color:${i < s.zivoty ? '#ff4a5a' : 'rgba(255,255,255,.3)'}">♥</span>`).join('') : '')
      + (s.maxJidla ? '<span class="kr-jidlo" title="Jídlo – když dojde, máš hlad">' + Array.from({ length: s.maxJidla }, (_, i) =>
        `<span style="opacity:${i < s.jidlo ? 1 : 0.25}">🍞</span>`).join('') + '</span>' : '')
      + (s.maxVody ? '<span class="kr-jidlo" title="Voda – když dojde, máš žízeň">' + Array.from({ length: s.maxVody }, (_, i) =>
        `<span style="opacity:${i < s.voda ? 1 : 0.25}">💧</span>`).join('') + '</span>' : '')
      + (s.maxTepla ? '<span class="kr-jidlo" title="Teplo – když dojde, mrzneš">' + Array.from({ length: s.maxTepla }, (_, i) =>
        (i < s.teplo ? '<span>🔥</span>' : '<span style="opacity:.6">❄</span>')).join('') + '</span>' : '')
      + (s.mista ? '<span class="kr-jidlo" title="Místa v batohu">🎒 ' + s.mista + '</span>' : '');
    hodiny.textContent = s.hodiny;
    ukol.textContent = s.text;
    ukol.className = 'kr-ukol ' + (s.textTrida || '');
    // okno se překreslí jen při změně věcí, ne kvůli hodinám nebo úkolu
    const klicOkna = JSON.stringify([s.lista, s.vBatohu, s.pocty, s.nasobe, s.vybranySlot, api.polozkyBatohu(), s.tvoreni, s.zvukText]);
    if (stanice && klicOkna !== posledniOkno) { posledniOkno = klicOkna; vykresliOkno(); }
  }
  function ukazNazev(t) {
    nazev.textContent = t; nazev.style.opacity = 1;
    clearTimeout(nazevCas); nazevCas = setTimeout(() => { nazev.style.opacity = 0; }, 1600);
  }

  // --- okno batohu / truhlárny / pece ---
  function otevri(kde) { stanice = kde; oznacenySlot = null; okno.hidden = false; posledni = ''; vykresliOkno(); api.priOtevreni?.(); }
  function zavri() { if (!stanice) return; stanice = null; okno.hidden = true; okno.innerHTML = ''; api.priZavreni?.(); }
  const tl = (text, akce, trida) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
    if (trida) b.className = trida;
    b.onclick = (e) => { e.stopPropagation(); akce(b); };
    return b;
  };
  let jisteNovy = false;
  function vykresliOkno() {
    const s = api.stav();
    const scrollRecepty = okno.querySelector('.kr-recepty')?.parentElement?.scrollTop;
    okno.innerHTML = '';
    const panel = document.createElement('div'); panel.className = 'kr-panel';
    panel.onclick = (e) => e.stopPropagation();
    okno.onclick = () => zavri();

    // horní menu
    const menu = document.createElement('div'); menu.className = 'kr-menu';
    const h = document.createElement('h2'); h.textContent = NAZVY_STANIC[stanice];
    if (stanice === 'nastaveni') {                         // Esc: nastavení se vším na jednom místě
      menu.append(h, tl('Pokračovat ve hře', () => zavri(), 'hl'));
      panel.append(menu);
      const n = document.createElement('div'); n.className = 'kr-nastaveni';
      const pridat = (text, akce, trida) => n.append(tl(text, akce, trida));
      pridat('▶ Pokračovat ve hře', () => zavri(), 'hl');
      pridat('🔊 ' + s.zvukText + ' (klikni pro změnu)', () => { api.akce.zvuk(); posledni = ''; vykresliOkno(); });
      pridat(s.tvoreni ? '🧱 Hra: Tvoření (přepnout na Přežití)' : '🔥 Hra: Přežití (přepnout na Tvoření)', () => { api.akce.prepniHru(); vykresliOkno(); });
      pridat('🏕 Tábory kmenů: ' + (s.taboryText || '?') + ' (klikni pro změnu)', () => { api.akce.tabory?.(); posledni = ''; setTimeout(() => vykresliOkno(), 300); });
      pridat('🥽 Otáčení ve VR: ' + (s.otaceniText || '?') + ' (klikni pro změnu)', () => { api.akce.otaceniVR?.(); posledni = ''; setTimeout(() => vykresliOkno(), 0); });
      pridat('🖥 Grafika: ' + (s.grafikaText || '?') + ' (klikni pro změnu)', () => { api.akce.grafika?.(); posledni = ''; setTimeout(() => vykresliOkno(), 0); });
      pridat('🗺 Mapa světa (K)', () => { zavri(); api.akce.mapa(); });
      if (!s.tvoreni) pridat('📋 Úkoly kmene (U) – rozdělte si je v týmu', () => { zavri(); api.akce.ukoly(); });
      if (!s.tvoreni) pridat('📖 Kniha vědomostí (B)', () => { zavri(); api.akce.kniha(); });
      pridat('🎒 Batoh a výroba (Tab)', () => { otevri('batoh'); });
      pridat('👥 Hrát spolu', () => { zavri(); api.akce.hratSpolu(); });
      if (s.muzeLetat) pridat('🕊 Létat (F)', () => { zavri(); api.akce.letat(); });
      if (s.remeslo) pridat('🛠 Řemeslo: ' + s.remeslo + ' (klikni = další)', () => { api.akce.remeslo(); posledni = ''; setTimeout(() => vykresliOkno(), 0); });
      if (!s.tvoreni) pridat(s.ukolText ? '📋 Zkontrolovat úkol od učitele' : '📏 Změřit stavbu (stoupni si dovnitř)', () => { zavri(); api.akce.ukol(); });
      if (s.ukolText) { const u = document.createElement('div'); u.className = 'kr-tip'; u.textContent = s.ukolText; n.append(u); }
      pridat('🪑 Zpět ke stolu', () => { zavri(); api.akce.stul(); });
      pridat(jisteNovy ? '⚠ Opravdu nový svět? Klikni znovu' : '🌍 Nový svět (začít od nuly)', () => {
        if (!jisteNovy) { jisteNovy = true; vykresliOkno(); return; }
        jisteNovy = false; zavri(); api.akce.novySvet();
      });
      const ovl = document.createElement('div'); ovl.className = 'kr-tip';
      ovl.textContent = 'Ovládání: WASD chůze · myš rozhlížení · mezerník skok · Shift běh · levé tlačítko těžit / udeřit · pravé položit, použít, sníst, dát spoluhráči · 1–6 a kolečko místa v ruce · E batoh · U úkoly kmene · B kniha vědomostí a kronika · K mapa · G sáně, vůz, loďka · F létání · Q mluvit · T zprávy · V vidím se · N čas · M zvuk · H hudba · Esc nastavení';
      n.append(ovl);
      const ver = document.createElement('div'); ver.className = 'kr-tip'; ver.textContent = 'Kostkov – verze ' + (s.verze || '?'); n.append(ver);
      panel.append(n);
      okno.append(panel);
      return;
    }
    menu.append(h, tl('Nastavení (Esc)', () => otevri('nastaveni')), tl('Zavřít (Tab)', () => zavri(), 'hl'));
    panel.append(menu);

    const telo = document.createElement('div'); telo.className = 'kr-telo';
    // levý sloupec: věci v batohu + lišta
    const vlevo = document.createElement('div'); vlevo.className = 'kr-sloupec';
    if (!s.tvoreni) {
      // místa: 0–5 v ruce, 6+ v batohu; přetáhnout = prohodit, přetáhnout ven = vyhodit
      const pocty = s.pocty;
      let tazene = null;
      const misto = (id, i, maly) => {
        const el = document.createElement('div'); el.className = 'kr-slot' + (i === s.vybranySlot ? ' on' : '');
        el.innerHTML = (i < 6 ? `<span class="n">${i + 1}</span>` : '') + '<img alt=""><span class="c"></span>';
        naplnSlot(el, id, pocty[i]);
        el.draggable = id != null;
        el.setAttribute('aria-label', id != null ? api.nazev(id) + ' ' + pocty[i] + '×' : 'prázdné místo');
        el.ondragstart = (e) => { tazene = i; e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; el.classList.add('tah'); };
        el.ondragend = () => { el.classList.remove('tah'); };
        el.ondragover = (e) => { e.preventDefault(); el.classList.add('cil'); };
        el.ondragleave = () => el.classList.remove('cil');
        el.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); const z = +e.dataTransfer.getData('text/plain'); api.prohod(z, i); posledni = ''; vykresliOkno(); };
        el.onclick = () => {
          if (i < 6) { api.vyberSlot(i); vykresliOkno(); return; }
          api.prohod(s.vybranySlot, i); posledni = ''; vykresliOkno();   // klik v batohu: prohodit s vybraným místem v ruce
        };
        if (maly) el.style.width = el.style.height = '52px';
        return el;
      };
      const h3r = document.createElement('h3'); h3r.textContent = 'V ruce (6 míst)';
      const ruka = document.createElement('div'); ruka.className = 'kr-mala';
      s.lista.forEach((id, i) => ruka.append(misto(id, i, true)));
      const h3b2 = document.createElement('h3'); h3b2.textContent = 'Batoh (' + s.vBatohu.length + ' míst' + (s.vBatohu.length < 18 ? ', s koženým vakem 18' : '') + ')';
      const bat = document.createElement('div'); bat.className = 'kr-mala';
      s.vBatohu.forEach((id, j) => bat.append(misto(id, 6 + j, true)));
      const kos = document.createElement('div'); kos.className = 'kr-kos'; kos.textContent = '🗑 Sem přetáhni věc, kterou chceš vyhodit na zem';
      kos.ondragover = (e) => { e.preventDefault(); kos.classList.add('cil'); };
      kos.ondragleave = () => kos.classList.remove('cil');
      kos.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); api.vyhod(+e.dataTransfer.getData('text/plain')); posledni = ''; vykresliOkno(); };
      const tipB = document.createElement('div'); tipB.className = 'kr-tip';
      tipB.textContent = 'Přetáhni věc myší mezi rukou a batohem. Klik na věc v batohu ji prohodí s vybraným místem v ruce. Věc vyhodíš přetažením do koše nebo ven z okna. Na jedno místo se vejde 16 kusů (jídlo 8, nástroj 1).';
      // na sobě: hlava, tělo, nohy, záda (přetáhni sem oblečení; klik = svléct)
      const h3s = document.createElement('h3'); h3s.textContent = 'Na sobě (přetáhni sem oblečení)';
      const sobe = document.createElement('div'); sobe.className = 'kr-mala';
      for (const { m, n, id } of s.nasobe) {
        const el = document.createElement('div'); el.className = 'kr-slot';
        el.innerHTML = `<span class="n">${n}</span><img alt=""><span class="c"></span>`;
        naplnSlot(el, id, 0); el.style.width = el.style.height = '52px';
        el.title = id ? api.nazev(id) + ' – klikni a svlékneš' : n + ': nic';
        el.ondragover = (e) => { e.preventDefault(); el.classList.add('cil'); };
        el.ondragleave = () => el.classList.remove('cil');
        el.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); api.oblecZMista(+e.dataTransfer.getData('text/plain')); posledni = ''; vykresliOkno(); };
        el.onclick = () => { if (id) { api.svlec(m); posledni = ''; vykresliOkno(); } };
        sobe.append(el);
      }
      vlevo.append(h3r, ruka, h3b2, bat, h3s, sobe, kos, tipB);
      // přetažení ven z okna = vyhodit
      okno.ondragover = (e) => e.preventDefault();
      okno.ondrop = (e) => { if (e.target !== okno) return; e.preventDefault(); api.vyhod(+e.dataTransfer.getData('text/plain')); posledni = ''; vykresliOkno(); };
      void tazene;
    }
    const h3 = document.createElement('h3'); h3.textContent = s.tvoreni ? 'Všechny bloky' : 'Věci v batohu';
    const tip = document.createElement('div'); tip.className = 'kr-tip';
    tip.textContent = oznacenySlot === null
      ? 'Klikni na věc a dá se do vybraného políčka lišty (dole). Políčko vybereš klávesou 1–6 nebo kliknutím níže.'
      : `Teď klikni na věc, která patří do políčka ${oznacenySlot + 1}.`;
    const mrizka = document.createElement('div'); mrizka.className = 'kr-mrizka';
    const polozky = api.polozkyBatohu();
    if (!polozky.length) { const p = document.createElement('div'); p.className = 'kr-tip'; p.textContent = 'Batoh je prázdný. Vytěž něco ze světa.'; mrizka.append(p); }
    for (const { id, pocet } of polozky) {
      const el = document.createElement('div'); el.className = 'kr-slot';
      el.innerHTML = '<img alt=""><span class="c"></span>';
      naplnSlot(el, id, pocet);
      el.onclick = () => { api.priradSlot(oznacenySlot ?? s.vybranySlot, id); oznacenySlot = null; posledni = ''; vykresliOkno(); };
      mrizka.append(el);
    }
    const h3b = document.createElement('h3'); h3b.textContent = 'Lišta';
    const mala = document.createElement('div'); mala.className = 'kr-mala';
    s.lista.forEach((id, i) => {
      const el = document.createElement('div'); el.className = 'kr-slot' + (i === (oznacenySlot ?? s.vybranySlot) ? ' on' : '');
      el.innerHTML = `<span class="n">${i + 1}</span><img alt=""><span class="c"></span>`;
      naplnSlot(el, id, s.tvoreni ? 0 : api.pocet(id));
      el.onclick = () => { oznacenySlot = i; api.vyberSlot(i); vykresliOkno(); };
      mala.append(el);
    });
    if (s.tvoreni) vlevo.append(h3, tip, mrizka, h3b, mala);

    // pravý sloupec: výroba
    const vpravo = document.createElement('div'); vpravo.className = 'kr-sloupec';
    const h3c = document.createElement('h3');
    h3c.textContent = { batoh: 'Výroba z ruky', truhlarna: 'Výroba na truhlárně', pec: 'Tavení v tavicí peci', ohniste: 'Ohniště', vysokapec: 'Vysoká pec' }[stanice] || 'Výroba';
    vpravo.append(h3c);
    if (s.tvoreni) {
      const t = document.createElement('div'); t.className = 'kr-tip'; t.textContent = 'V Tvoření se nic vyrábět nemusí, všechny bloky máš vlevo.'; vpravo.append(t);
    } else {
      const sez = document.createElement('div'); sez.className = 'kr-recepty';
      for (const { r, lze, uzMa, popis } of api.recepty(stanice)) {
        const radek = document.createElement('div'); radek.className = 'kr-recept' + (lze && !uzMa ? '' : ' ne');
        const img = document.createElement('img'); img.src = api.ikona(r.dava[0]); img.alt = '';
        const txt = document.createElement('div');
        txt.innerHTML = `<b></b><small></small>`;
        txt.querySelector('b').textContent = r.n + (r.dava[1] > 1 ? ' ×' + r.dava[1] : '');
        txt.querySelector('small').textContent = uzMa ? 'už máš' : popis;
        const b = tl('Vyrobit', () => { api.vyrob(r); posledni = ''; vykresliOkno(); });
        b.disabled = !lze || uzMa;
        radek.append(img, txt, b);
        sez.append(radek);
      }
      vpravo.append(sez);
      const t = document.createElement('div'); t.className = 'kr-tip';
      t.textContent = {
        batoh: 'Vidíš jen to, co už umíš. Nové věci odemknou objevy (B = Kniha vědomostí). Stanice: truhlárna, ohniště, tavicí pec, vysoká pec – polož je a klikni na ně pravým tlačítkem.',
        truhlarna: 'Prkna, klacky a kamenné nástroje si uděláš i v batohu (Tab).',
        ohniste: 'Na ohništi se peče jídlo a z kmenů vzniká dřevěné uhlí.',
        pec: 'Tavicí pec: z rudy a uhlí vznikne kov. Bronz = 3 měď + 1 cín.',
        vysokapec: 'Vysoká pec je žhavější: taví železo a dělá ocel.',
      }[stanice] || '';
      vpravo.append(t);
    }
    const ovl = document.createElement('div'); ovl.className = 'kr-tip';
    ovl.textContent = 'Esc = Nastavení (zvuk, mapa, kniha, hra spolu, nový svět a celé ovládání).';
    vpravo.append(ovl);
    telo.append(vlevo, vpravo);
    panel.append(telo);
    okno.append(panel);
    if (scrollRecepty) panel.scrollTop = scrollRecepty;
  }

  return {
    aktualizuj, otevri, zavri, ukazNazev,
    jeOtevreno: () => !!stanice,
    zrus() { clearTimeout(nazevCas); root.remove(); },
  };
}
