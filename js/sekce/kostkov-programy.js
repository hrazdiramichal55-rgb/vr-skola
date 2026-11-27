// =====================================================================
//  KOSTKOV – BLOKOVÝ EDITOR PROGRAMŮ PRO MIKROKOSTKU (jen na PC)
//
//  Používá knihovnu Blockly (Apache 2.0) z jsdelivr, načítá se až při
//  prvním otevření. Program se ukládá jako JSON (Blockly serialization)
//  a vykonává ho kostkov-mikro.js. Bloky jsou česky, pro 10leté děti
//  na hodinách informatiky: události, logika (A ZÁROVEŇ, NEBO, NE),
//  podmínky, cykly, proměnné, displej, tóny a výstup do obvodů.
// =====================================================================
import { NAZVY_OBRAZKU, TONY } from './kostkov-mikro.js';

const BLOCKLY = 'https://cdn.jsdelivr.net/npm/blockly@12.3.1/';
let nacitani = null;
function nactiSkript(src) {
  return new Promise((ok, chyba) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = chyba; document.head.append(s); });
}
function nactiBlockly() {
  if (!nacitani) nacitani = (async () => {
    if (!window.Blockly) {
      await nactiSkript(BLOCKLY + 'blockly_compressed.js');
      await nactiSkript(BLOCKLY + 'blocks_compressed.js');
      await nactiSkript(BLOCKLY + 'msg/cs.js');
    }
    definujBloky(window.Blockly);
    return window.Blockly;
  })();
  return nacitani;
}

const BARVY = { udalost: 35, displej: 200, zvuk: 300, obvod: 120, cidlo: 180, cekej: 60 };
function definujBloky(B) {
  if (B.Blocks.mk_start) return;
  const udalost = (type, text, args = []) => ({ type, message0: text + ' %' + (args.length + 1), args0: [...args, { type: 'input_statement', name: 'DO' }], colour: BARVY.udalost, tooltip: text });
  const prikaz = (type, message0, args0, colour, tooltip) => ({ type, message0, args0, colour, previousStatement: null, nextStatement: null, inputsInline: true, tooltip });
  const cidlo = (type, message0, output, args0 = []) => ({ type, message0, args0, output, colour: BARVY.cidlo, inputsInline: true });
  B.defineBlocksWithJsonArray([
    udalost('mk_start', 'při spuštění'),
    udalost('mk_porad', 'pořád dokola'),
    udalost('mk_stisk', 'když stiskneš kostku'),
    { ...udalost('mk_vstup', 'když vstup %1', [{ type: 'field_dropdown', name: 'CO', options: [['zapne', 'ZAP'], ['vypne', 'VYP']] }]), message0: 'když vstup %1 %2' },
    udalost('mk_blizko', 'když přijde hráč blízko'),
    prikaz('mk_obrazek', 'ukaž obrázek %1', [{ type: 'field_dropdown', name: 'OBR', options: Object.entries(NAZVY_OBRAZKU).map(([k, n]) => [n, k]) }], BARVY.displej, 'Rozsvítí obrázek na displeji 5 × 5.'),
    prikaz('mk_cislo', 'ukaž číslo %1', [{ type: 'input_value', name: 'N' }], BARVY.displej, 'Ukáže číslo. Delší čísla jedou po displeji.'),
    prikaz('mk_text', 'ukaž text %1', [{ type: 'input_value', name: 'T' }], BARVY.displej, 'Text pojede po displeji.'),
    prikaz('mk_bod', '%1 bod x %2 y %3', [{ type: 'field_dropdown', name: 'CO', options: [['rozsviť', 'ZAP'], ['zhasni', 'VYP']] },
      { type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }], BARVY.displej, 'x a y jsou od 0 do 4. Bod 0 0 je vlevo nahoře.'),
    prikaz('mk_smaz', 'zhasni displej', [], BARVY.displej),
    prikaz('mk_ton', 'zahraj tón %1 na %2', [{ type: 'field_dropdown', name: 'TON', options: Object.keys(TONY).map((t) => [t.replace('H', 'H').replace('4', '').replace('5', '′'), t]) },
      { type: 'field_dropdown', name: 'DELKA', options: [['1 dobu', '1'], ['½ doby', '0.5'], ['¼ doby', '0.25'], ['2 doby', '2']] }], BARVY.zvuk),
    prikaz('mk_rekni', 'řekni %1', [{ type: 'input_value', name: 'T' }], BARVY.zvuk, 'Kostka to řekne nahlas.'),
    prikaz('mk_vystup', 'výstup %1', [{ type: 'field_dropdown', name: 'CO', options: [['zapni', 'ZAP'], ['vypni', 'VYP']] }], BARVY.obvod, 'Pošle signál do drátů a lamp kolem kostky.'),
    prikaz('mk_cekej', 'počkej %1 s', [{ type: 'input_value', name: 'S', check: 'Number' }], BARVY.cekej),
    cidlo('mk_vstup_je', 'vstup je zapnutý', 'Boolean'),
    cidlo('mk_noc', 'je noc', 'Boolean'),
    cidlo('mk_hrac_blizko', 'hráč je blízko', 'Boolean'),
    cidlo('mk_cas', 'sekund od spuštění', 'Number'),
    cidlo('mk_bod_sviti', 'bod x %1 y %2 svítí', 'Boolean', [{ type: 'input_value', name: 'X', check: 'Number' }, { type: 'input_value', name: 'Y', check: 'Number' }]),
  ]);
  // čeština pro A ZÁROVEŇ / NEBO, ať odpovídá hradlům ve světě
  B.Msg.LOGIC_OPERATION_AND = 'a zároveň';
  B.Msg.LOGIC_OPERATION_OR = 'nebo';
  B.Msg.LOGIC_NEGATE_TITLE = 'ne %1';
}

const cislo = (n) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    { kind: 'category', name: 'Události', colour: BARVY.udalost, contents: ['mk_start', 'mk_porad', 'mk_stisk', 'mk_vstup', 'mk_blizko'].map((type) => ({ kind: 'block', type })) },
    { kind: 'category', name: 'Displej', colour: BARVY.displej, contents: [
      { kind: 'block', type: 'mk_obrazek' },
      { kind: 'block', type: 'mk_cislo', inputs: { N: cislo(7) } },
      { kind: 'block', type: 'mk_text', inputs: { T: { shadow: { type: 'text', fields: { TEXT: 'AHOJ' } } } } },
      { kind: 'block', type: 'mk_bod', inputs: { X: cislo(2), Y: cislo(2) } },
      { kind: 'block', type: 'mk_smaz' },
      { kind: 'block', type: 'mk_bod_sviti', inputs: { X: cislo(2), Y: cislo(2) } },
    ] },
    { kind: 'category', name: 'Zvuk', colour: BARVY.zvuk, contents: [
      { kind: 'block', type: 'mk_ton' },
      { kind: 'block', type: 'mk_rekni', inputs: { T: { shadow: { type: 'text', fields: { TEXT: 'Ahoj!' } } } } },
    ] },
    { kind: 'category', name: 'Obvody a čidla', colour: BARVY.obvod, contents: ['mk_vystup', 'mk_vstup_je', 'mk_noc', 'mk_hrac_blizko', 'mk_cas'].map((type) => ({ kind: 'block', type })) },
    { kind: 'category', name: 'Logika', colour: 210, contents: [
      { kind: 'block', type: 'controls_if' },
      { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
      { kind: 'block', type: 'logic_operation', fields: { OP: 'AND' } },
      { kind: 'block', type: 'logic_operation', fields: { OP: 'OR' } },
      { kind: 'block', type: 'logic_negate' },
      { kind: 'block', type: 'logic_compare' },
      { kind: 'block', type: 'logic_boolean' },
    ] },
    { kind: 'category', name: 'Opakování', colour: 120, contents: [
      { kind: 'block', type: 'controls_repeat_ext', inputs: { TIMES: cislo(4) } },
      { kind: 'block', type: 'controls_whileUntil' },
      { kind: 'block', type: 'mk_cekej', inputs: { S: cislo(1) } },
    ] },
    { kind: 'category', name: 'Čísla', colour: 230, contents: [
      { kind: 'block', type: 'math_number' },
      { kind: 'block', type: 'math_arithmetic', inputs: { A: cislo(1), B: cislo(1) } },
      { kind: 'block', type: 'math_random_int', inputs: { FROM: cislo(1), TO: cislo(6) } },
      { kind: 'block', type: 'math_modulo', inputs: { DIVIDEND: cislo(7), DIVISOR: cislo(2) } },
      { kind: 'block', type: 'text' },
    ] },
    { kind: 'category', name: 'Proměnné', colour: 330, custom: 'VARIABLE' },
  ],
};

// ---------- ukázkové programy ----------
const b = (type, extra = {}) => ({ type, ...extra });
const dalsi = (...bloky) => { for (let i = bloky.length - 2; i >= 0; i--) bloky[i].next = { block: bloky[i + 1] }; return bloky[0]; };
const val = (blok) => ({ block: blok });
const n = (x) => b('math_number', { fields: { NUM: x } });
export const UKAZKY = [
  { n: 'Srdíčko po stisku', popis: 'Klikni na kostku a ukáže srdce.', program: { blocks: { languageVersion: 0, blocks: [
    b('mk_stisk', { x: 30, y: 30, inputs: { DO: val(dalsi(b('mk_obrazek', { fields: { OBR: 'srdce' } }), b('mk_cekej', { inputs: { S: val(n(1)) } }), b('mk_smaz'))) } }),
  ] } } },
  { n: 'Hrací kostka', popis: 'Po stisku hodí náhodné číslo 1 až 6.', program: { blocks: { languageVersion: 0, blocks: [
    b('mk_stisk', { x: 30, y: 30, inputs: { DO: val(dalsi(b('mk_ton', { fields: { TON: 'C5', DELKA: '0.25' } }),
      b('mk_cislo', { inputs: { N: val(b('math_random_int', { inputs: { FROM: val(n(1)), TO: val(n(6)) } })) } }))) } }),
  ] } } },
  { n: 'Počítadlo stisků', popis: 'Proměnná počet: kolikrát jsi kostku stiskl.', program: { variables: [{ name: 'počet', id: 'pocet' }], blocks: { languageVersion: 0, blocks: [
    b('mk_start', { x: 30, y: 30, inputs: { DO: val(dalsi(b('variables_set', { fields: { VAR: { id: 'pocet' } }, inputs: { VALUE: val(n(0)) } }),
      b('mk_cislo', { inputs: { N: val(b('variables_get', { fields: { VAR: { id: 'pocet' } } })) } }))) } }),
    b('mk_stisk', { x: 30, y: 170, inputs: { DO: val(dalsi(b('math_change', { fields: { VAR: { id: 'pocet' } }, inputs: { DELTA: val(n(1)) } }),
      b('mk_cislo', { inputs: { N: val(b('variables_get', { fields: { VAR: { id: 'pocet' } } })) } }))) } }),
  ] } } },
  { n: 'Noční hlídač (A ZÁROVEŇ)', popis: 'Když je noc a zároveň je hráč blízko, zapne výstup (lampu na drátu).', program: { blocks: { languageVersion: 0, blocks: [
    b('mk_porad', { x: 30, y: 30, inputs: { DO: val(b('controls_if', { extraState: { hasElse: true }, inputs: {
      IF0: val(b('logic_operation', { fields: { OP: 'AND' }, inputs: { A: val(b('mk_noc')), B: val(b('mk_hrac_blizko')) } })),
      DO0: val(dalsi(b('mk_vystup', { fields: { CO: 'ZAP' } }), b('mk_obrazek', { fields: { OBR: 'netopyr' } }))),
      ELSE: val(dalsi(b('mk_vystup', { fields: { CO: 'VYP' } }), b('mk_smaz'))) } })) } }),
  ] } } },
  { n: 'Ukazatel vstupu (NE)', popis: 'Ukáže ✓, když je vstup vypnutý, a ✗, když je zapnutý – jako hradlo NE.', program: { blocks: { languageVersion: 0, blocks: [
    b('mk_porad', { x: 30, y: 30, inputs: { DO: val(b('controls_if', { extraState: { hasElse: true }, inputs: {
      IF0: val(b('logic_negate', { inputs: { BOOL: val(b('mk_vstup_je')) } })),
      DO0: val(b('mk_obrazek', { fields: { OBR: 'ano' } })), ELSE: val(b('mk_obrazek', { fields: { OBR: 'ne' } })) } })) } }),
  ] } } },
];

const CSS = `
.kp{position:fixed;inset:0;z-index:70;background:rgba(5,8,16,.7);display:grid;place-items:center;padding:10px;font-family:system-ui,sans-serif;color:#fff}
.kp-okno{width:min(1280px,100%);height:min(860px,100%);background:#1b2233;border:3px solid #ffb02e;border-radius:16px;display:flex;flex-direction:column;overflow:hidden}
.kp-hlava{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 14px;border-bottom:2px solid #33405a}
.kp-hlava h2{margin:0;font-size:20px;color:#ffd36b;flex:1;min-width:200px}
.kp button,.kp select{font:600 15px system-ui,sans-serif;color:#fff;background:#2a3550;border:2px solid #4a5a78;border-radius:10px;padding:8px 14px;cursor:pointer}
.kp button:hover{border-color:#8fc3ff}
.kp button.hl{background:#c07a10;border-color:#ffd36b}
.kp button:focus-visible,.kp select:focus-visible{outline:3px solid #ffd36b;outline-offset:2px}
.kp-plocha{flex:1;min-height:0;position:relative}
.kp-pata{padding:8px 14px;font-size:13px;color:#9fb3cc;border-top:2px solid #33405a}
.kp-chyba{padding:20px;color:#ff9f80}
`;

// otevře editor; program = JSON (string) nebo null; vrací funkci pro zavření
export function otevriEditor({ program, nazev = 'Mikrokostka', priUlozeni, priZavreni }) {
  const styl = document.createElement('style'); styl.textContent = CSS;
  const obal = document.createElement('div'); obal.className = 'kp';
  obal.innerHTML = `<div class="kp-okno" role="dialog" aria-label="Program Mikrokostky">
    <div class="kp-hlava"><h2></h2>
      <select aria-label="Ukázkové programy"><option value="">Ukázky…</option>${UKAZKY.map((u, i) => `<option value="${i}">${u.n}</option>`).join('')}</select>
      <button type="button" data-a="smazat">Vyčistit</button>
      <button type="button" data-a="ulozit" class="hl">Uložit a spustit</button>
      <button type="button" data-a="zavrit">Zavřít</button></div>
    <div class="kp-plocha"><p class="kp-chyba" hidden></p></div>
    <div class="kp-pata">Přetahuj bloky zleva. Program začíná žlutými bloky Události. Kostku pak ve světě stiskneš pravým tlačítkem (v brýlích bočním tlačítkem).</div>
  </div>`;
  obal.querySelector('h2').textContent = 'Program: ' + nazev;
  document.body.append(styl, obal);
  const plocha = obal.querySelector('.kp-plocha');
  let ws = null, zavreno = false;
  const zavri = () => {
    if (zavreno) return; zavreno = true;
    window.removeEventListener('resize', priZmeneVelikosti);
    ws?.dispose(); obal.remove(); styl.remove(); priZavreni?.();
  };
  const priZmeneVelikosti = () => { if (ws) window.Blockly.svgResize(ws); };
  window.addEventListener('resize', priZmeneVelikosti);
  const ulozit = () => {
    if (!ws) return;
    const data = window.Blockly.serialization.workspaces.save(ws);
    priUlozeni?.(JSON.stringify(data));
  };
  obal.addEventListener('click', (e) => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'zavrit') { ulozit(); zavri(); }
    if (a === 'ulozit') { ulozit(); zavri(); }
    if (a === 'smazat' && ws && confirm('Smazat celý program?')) ws.clear();
  });
  obal.querySelector('select').addEventListener('change', (e) => {
    const u = UKAZKY[+e.target.value]; e.target.value = '';
    if (!u || !ws) return;
    if (ws.getAllBlocks(false).length && !confirm('Nahradit současný program ukázkou „' + u.n + '“?')) return;
    window.Blockly.serialization.workspaces.load(u.program, ws);
  });
  nactiBlockly().then((B) => {
    if (zavreno) return;
    ws = B.inject(plocha, {
      toolbox: TOOLBOX, renderer: 'zelos', trashcan: true, sounds: false,
      zoom: { controls: true, wheel: true, startScale: 0.85 }, grid: { spacing: 24, length: 2, colour: '#2a3550', snap: true },
      theme: B.Theme.defineTheme('kostkov', { base: B.Themes.Classic, componentStyles: {
        workspaceBackgroundColour: '#141a28', toolboxBackgroundColour: '#1b2233', toolboxForegroundColour: '#fff',
        flyoutBackgroundColour: '#232c42', flyoutOpacity: 1, scrollbarColour: '#4a5a78' } }),
    });
    try { if (program) B.serialization.workspaces.load(JSON.parse(program), ws); } catch (e) {}
    if (!ws.getAllBlocks(false).length) B.serialization.workspaces.load(UKAZKY[0].program, ws);
  }).catch(() => {
    const p = plocha.querySelector('.kp-chyba'); p.hidden = false;
    p.textContent = 'Editor se nenačetl. Je počítač připojený k internetu?';
  });
  return zavri;
}
