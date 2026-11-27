// =====================================================================
//  KOSTKOV – MIKROKOSTKA (programovatelná kostka s displejem 5 × 5)
//
//  Program se skládá z bloků v editoru (kostkov-programy.js, Blockly)
//  a ukládá se jako JSON z Blockly. Tady se JSON přímo vykonává
//  vlastním interpretem (žádný eval): každá událost běží jako úloha
//  (generátor), která se po kouscích střídá s hrou, takže ani nekonečná
//  smyčka hru nezasekne.
//
//  Události: při spuštění, pořád dokola, když stiskneš kostku,
//  když vstup zapne/vypne (signál z obvodů), když přijde hráč.
//  Kostka umí: obrázek, číslo, text, bod na displeji, tón, řeč,
//  výstup do obvodů (zapnout/vypnout), čekat, proměnné, logiku.
// =====================================================================
import * as THREE from 'three';

// ---------- obrázky a písmo 5 × 5 ----------
export const OBRAZKY = {
  srdce:    ['01010', '11111', '11111', '01110', '00100'],
  srdicko:  ['00000', '01010', '01110', '00100', '00000'],
  usmev:    ['00000', '01010', '00000', '10001', '01110'],
  smutek:   ['00000', '01010', '00000', '01110', '10001'],
  ano:      ['00000', '00001', '00010', '10100', '01000'],
  ne:       ['10001', '01010', '00100', '01010', '10001'],
  nahoru:   ['00100', '01110', '10101', '00100', '00100'],
  dolu:     ['00100', '00100', '10101', '01110', '00100'],
  vlevo:    ['00100', '01000', '11111', '01000', '00100'],
  vpravo:   ['00100', '00010', '11111', '00010', '00100'],
  domecek:  ['00100', '01110', '11111', '01110', '01010'],
  hvezda:   ['00100', '11111', '01110', '01010', '10001'],
  kostka:   ['11111', '10001', '10101', '10001', '11111'],
  netopyr:  ['10001', '11011', '11111', '01110', '00000'],
};
export const NAZVY_OBRAZKU = { srdce: 'srdce', srdicko: 'malé srdce', usmev: 'úsměv', smutek: 'smutek', ano: 'ano ✓', ne: 'ne ✗',
  nahoru: 'šipka nahoru', dolu: 'šipka dolů', vlevo: 'šipka vlevo', vpravo: 'šipka vpravo', domecek: 'domeček', hvezda: 'hvězda', kostka: 'kostka', netopyr: 'netopýr' };
const PISMO = {   // sloupce znaků (5 bitů, horní bit = horní řádek)
  0: [14, 17, 17, 14], 1: [0, 18, 31, 16], 2: [25, 21, 21, 18], 3: [17, 21, 21, 10], 4: [12, 10, 31, 8], 5: [23, 21, 21, 9],
  6: [14, 21, 21, 8], 7: [1, 25, 5, 3], 8: [10, 21, 21, 10], 9: [2, 21, 21, 14],
  A: [30, 5, 5, 30], B: [31, 21, 21, 10], C: [14, 17, 17, 17], D: [31, 17, 17, 14], E: [31, 21, 21, 17], F: [31, 5, 5, 1],
  G: [14, 17, 21, 29], H: [31, 4, 4, 31], I: [17, 31, 17], J: [8, 16, 16, 15], K: [31, 4, 10, 17], L: [31, 16, 16, 16],
  M: [31, 2, 4, 2, 31], N: [31, 2, 4, 31], O: [14, 17, 17, 14], P: [31, 5, 5, 2], Q: [14, 17, 9, 22], R: [31, 5, 13, 18],
  S: [18, 21, 21, 9], T: [1, 31, 1], U: [15, 16, 16, 15], V: [7, 8, 16, 8, 7], W: [15, 16, 12, 16, 15], X: [27, 4, 4, 27],
  Y: [3, 4, 24, 4, 3], Z: [25, 21, 19, 17], ' ': [0, 0], '!': [23], '?': [1, 21, 2], '.': [16], '-': [4, 4, 4], '+': [4, 14, 4],
  ':': [10], '=': [10, 10, 10],
};
const bezDiakritiky = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
function sloupceTextu(text) {
  const s = [];
  for (const ch of bezDiakritiky(text)) { const z = PISMO[ch] || PISMO['?']; s.push(...z, 0); }
  return s;
}
const UDALOSTI = new Set(['mk_start', 'mk_porad', 'mk_stisk', 'mk_vstup', 'mk_blizko']);
export const TONY = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, H4: 494, C5: 523, D5: 587, E5: 659 };

// ---------- interpret ----------
const vstupBlok = (b, jmeno) => { const i = b.inputs?.[jmeno]; return i ? (i.block || i.shadow) : null; };
const pole = (b, jmeno) => b.fields?.[jmeno];

function vytvorKostku(mapa, x, y, z) {
  const platno = document.createElement('canvas'); platno.width = platno.height = 64;
  const tex = new THREE.CanvasTexture(platno);
  tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.012, 1.012, 1.012), new THREE.MeshBasicMaterial({ map: tex }));
  mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
  mapa.add(mesh);
  return { x, y, z, platno, tex, mesh, displej: new Uint8Array(25), zmena: true, vystup: false, vstup: false,
    blizko: false, prom: {}, ulohy: [], start: 0, program: null, udalosti: [] };
}
function kresliDisplej(k) {
  const c = k.platno.getContext('2d');
  c.fillStyle = '#1c2128'; c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#3a4048'; c.fillRect(0, 0, 64, 3); c.fillRect(0, 61, 64, 3); c.fillRect(0, 0, 3, 64); c.fillRect(61, 0, 3, 64);
  for (let i = 0; i < 25; i++) {
    const x = 8 + (i % 5) * 10, y = 6 + Math.floor(i / 5) * 10;
    c.fillStyle = k.displej[i] ? '#ffb02e' : '#3a3226';
    c.fillRect(x, y, 7, 7);
    if (k.displej[i]) { c.fillStyle = '#fff0b0'; c.fillRect(x + 2, y + 2, 3, 3); }
  }
  c.fillStyle = k.vystup ? '#4cd964' : '#2a3a2a'; c.fillRect(54, 56, 6, 4);   // kontrolka výstupu
  c.fillStyle = k.vstup ? '#ff5030' : '#3a2a2a'; c.fillRect(4, 56, 6, 4);    // kontrolka vstupu
  for (let i = 0; i < 6; i++) { c.fillStyle = '#d8a830'; c.fillRect(14 + i * 6, 58, 3, 6); }
  k.tex.needsUpdate = true; k.zmena = false;
}

// svet = { mapa, zvuky, jeNoc(), hracBlizko(x, y, z), rekni(text) }
export function vytvorMikro(svet) {
  const kostky = new Map();            // klíč → kostka
  const programy = new Map();          // klíč → JSON programu (string)
  let cas = 0;

  // výrazy (bez čekání)
  function hodnota(b, k) {
    if (!b) return 0;
    switch (b.type) {
      case 'math_number': return Number(pole(b, 'NUM')) || 0;
      case 'text': return String(pole(b, 'TEXT') ?? '');
      case 'logic_boolean': return pole(b, 'BOOL') === 'TRUE';
      case 'logic_negate': return !hodnota(vstupBlok(b, 'BOOL'), k);
      case 'logic_operation': {
        const a = hodnota(vstupBlok(b, 'A'), k);
        if (pole(b, 'OP') === 'AND') return !!a && !!hodnota(vstupBlok(b, 'B'), k);
        return !!a || !!hodnota(vstupBlok(b, 'B'), k);
      }
      case 'logic_compare': {
        const a = hodnota(vstupBlok(b, 'A'), k), c = hodnota(vstupBlok(b, 'B'), k);
        return { EQ: a == c, NEQ: a != c, LT: a < c, LTE: a <= c, GT: a > c, GTE: a >= c }[pole(b, 'OP')] ?? false;   // eslint-disable-line eqeqeq
      }
      case 'math_arithmetic': {
        const a = Number(hodnota(vstupBlok(b, 'A'), k)) || 0, c = Number(hodnota(vstupBlok(b, 'B'), k)) || 0;
        const v = { ADD: a + c, MINUS: a - c, MULTIPLY: a * c, DIVIDE: c ? a / c : 0, POWER: a ** c }[pole(b, 'OP')] ?? 0;
        return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0;
      }
      case 'math_modulo': { const a = Number(hodnota(vstupBlok(b, 'DIVIDEND'), k)) || 0, c = Number(hodnota(vstupBlok(b, 'DIVISOR'), k)) || 0; return c ? a % c : 0; }
      case 'math_random_int': {
        let a = Math.round(Number(hodnota(vstupBlok(b, 'FROM'), k)) || 0), c = Math.round(Number(hodnota(vstupBlok(b, 'TO'), k)) || 0);
        if (a > c) [a, c] = [c, a];
        return a + Math.floor(Math.random() * (c - a + 1));
      }
      case 'variables_get': return k.prom[pole(b, 'VAR')?.id] ?? 0;
      case 'mk_vstup_je': return k.vstup;
      case 'mk_noc': return svet.jeNoc();
      case 'mk_hrac_blizko': return k.blizko;
      case 'mk_cas': return Math.floor(cas - k.start);
      case 'mk_bod_sviti': {
        const x = Math.round(Number(hodnota(vstupBlok(b, 'X'), k))), y = Math.round(Number(hodnota(vstupBlok(b, 'Y'), k)));
        return x >= 0 && x < 5 && y >= 0 && y < 5 ? !!k.displej[y * 5 + x] : false;
      }
      default: return 0;
    }
  }
  const obrazek = (k, radky) => { radky.forEach((r, y) => { for (let x = 0; x < 5; x++) k.displej[y * 5 + x] = r[x] === '1' ? 1 : 0; }); k.zmena = true; };
  function* posunText(k, text) {                 // text a víc číslic jede po displeji zprava doleva
    const s = [0, 0, 0, 0, 0, ...sloupceTextu(text), 0, 0, 0, 0];
    for (let o = 0; o + 5 <= s.length; o++) {
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) k.displej[y * 5 + x] = (s[o + x] >> y) & 1;
      k.zmena = true;
      yield { cekej: 0.12 };
    }
  }
  function* ukazCislo(k, n) {
    const t = String(Number.isInteger(n) ? n : Math.round(n * 100) / 100);
    if (t.length === 1) {                        // jedna číslice stojí uprostřed
      const s = PISMO[t] || [];
      k.displej.fill(0);
      s.forEach((sl, i) => { for (let y = 0; y < 5; y++) k.displej[y * 5 + i + (s.length < 5 ? 1 : 0)] = (sl >> y) & 1; });
      k.zmena = true;
    } else yield* posunText(k, t);
  }
  function* prikazy(b, k) {
    while (b) { yield* prikaz(b, k); b = b.next?.block; }
  }
  function* prikaz(b, k) {
    switch (b.type) {
      case 'mk_obrazek': obrazek(k, OBRAZKY[pole(b, 'OBR')] || OBRAZKY.srdce); break;
      case 'mk_cislo': yield* ukazCislo(k, Number(hodnota(vstupBlok(b, 'N'), k)) || 0); break;
      case 'mk_text': yield* posunText(k, hodnota(vstupBlok(b, 'T'), k)); break;
      case 'mk_bod': {
        const x = Math.round(Number(hodnota(vstupBlok(b, 'X'), k))), y = Math.round(Number(hodnota(vstupBlok(b, 'Y'), k)));
        if (x >= 0 && x < 5 && y >= 0 && y < 5) { k.displej[y * 5 + x] = pole(b, 'CO') === 'ZAP' ? 1 : 0; k.zmena = true; }
        break;
      }
      case 'mk_smaz': k.displej.fill(0); k.zmena = true; break;
      case 'mk_ton': {
        const delka = Number(pole(b, 'DELKA')) || 0.5;
        svet.zvuky.ton?.(TONY[pole(b, 'TON')] || 440, delka * 0.5);
        yield { cekej: delka * 0.5 };
        break;
      }
      case 'mk_rekni': svet.rekni(String(hodnota(vstupBlok(b, 'T'), k)).slice(0, 80)); yield { cekej: 0.3 }; break;
      case 'mk_vystup': { const v = pole(b, 'CO') === 'ZAP'; if (k.vystup !== v) { k.vystup = v; k.zmena = true; } break; }
      case 'mk_cekej': yield { cekej: Math.max(0, Math.min(60, Number(hodnota(vstupBlok(b, 'S'), k)) || 0)) }; break;
      case 'variables_set': k.prom[pole(b, 'VAR')?.id] = hodnota(vstupBlok(b, 'VALUE'), k); break;
      case 'math_change': { const id = pole(b, 'VAR')?.id; k.prom[id] = (Number(k.prom[id]) || 0) + (Number(hodnota(vstupBlok(b, 'DELTA'), k)) || 0); break; }
      case 'controls_if': {
        const n = b.extraState?.elseIfCount || 0;
        for (let i = 0; i <= n; i++) {
          if (hodnota(vstupBlok(b, 'IF' + i), k)) { yield* prikazy(vstupBlok(b, 'DO' + i), k); return; }
        }
        if (b.extraState?.hasElse) yield* prikazy(vstupBlok(b, 'ELSE'), k);
        break;
      }
      case 'controls_repeat_ext': {
        const n = Math.min(10000, Math.max(0, Math.floor(Number(hodnota(vstupBlok(b, 'TIMES'), k)) || 0)));
        for (let i = 0; i < n; i++) { yield* prikazy(vstupBlok(b, 'DO'), k); yield 'krok'; }
        break;
      }
      case 'controls_whileUntil': {
        const dokud = pole(b, 'MODE') !== 'UNTIL';
        while (!!hodnota(vstupBlok(b, 'BOOL'), k) === dokud) { yield* prikazy(vstupBlok(b, 'DO'), k); yield 'krok'; }
        break;
      }
      default: break;
    }
  }
  function spust(k, blok, nekonecne) {
    if (k.ulohy.some((u) => u.blok === blok)) return;     // stejná událost ještě běží
    const gen = nekonecne ? (function* () { for (;;) { yield* prikazy(blok.inputs?.DO?.block, k); yield { cekej: 0.02 }; } })()
      : prikazy(blok.inputs?.DO?.block, k);
    k.ulohy.push({ gen, blok, spiDo: 0 });
  }
  const udalost = (k, typ, filtr) => {
    for (const b of k.udalosti) if (b.type === typ && (!filtr || filtr(b))) spust(k, b, typ === 'mk_porad');
  };
  function nahrajProgram(k, json) {
    k.ulohy = []; k.prom = {}; k.displej.fill(0); k.vystup = false; k.zmena = true; k.start = cas;
    k.udalosti = [];
    let data = null; try { data = json ? JSON.parse(json) : null; } catch (e) {}
    for (const b of data?.blocks?.blocks || []) if (UDALOSTI.has(b.type)) k.udalosti.push(b);
    for (const v of data?.variables || []) k.prom[v.id] = 0;
    udalost(k, 'mk_start');
    udalost(k, 'mk_porad');
  }

  return {
    programy,
    kostky,
    // podle seznamu Mikrokostek ve světě přidá nebo ubere jejich displeje
    sync(klice) {
      for (const [kl, k] of kostky) if (!klice.has(kl)) { svet.mapa.remove(k.mesh); k.mesh.geometry.dispose(); k.mesh.material.dispose(); k.tex.dispose(); kostky.delete(kl); }
      for (const kl of klice) if (!kostky.has(kl)) {
        const [x, y, z] = kl.split(',').map(Number);
        const k = vytvorKostku(svet.mapa, x, y, z);
        kostky.set(kl, k);
        nahrajProgram(k, programy.get(kl));
      }
    },
    nastavProgram(kl, json) {
      if (json) programy.set(kl, json); else programy.delete(kl);
      const k = kostky.get(kl); if (k) nahrajProgram(k, json);
    },
    stisk(kl) { const k = kostky.get(kl); if (k) udalost(k, 'mk_stisk'); },
    vystup: (kl) => !!kostky.get(kl)?.vystup,
    nastavVstup(kl, ano) {
      const k = kostky.get(kl); if (!k || k.vstup === ano) return;
      k.vstup = ano; k.zmena = true;
      udalost(k, 'mk_vstup', (b) => (pole(b, 'CO') === 'ZAP') === ano);
    },
    tik(dt) {
      cas += dt;
      for (const k of kostky.values()) {
        const blizko = svet.hracBlizko(k.x + 0.5, k.y + 0.5, k.z + 0.5);
        if (blizko !== k.blizko) { k.blizko = blizko; if (blizko) udalost(k, 'mk_blizko'); }
        for (let i = k.ulohy.length - 1; i >= 0; i--) {
          const u = k.ulohy[i];
          if (cas < u.spiDo) continue;
          for (let n = 0; n < 400; n++) {
            let r;
            try { r = u.gen.next(); } catch (e) { r = { done: true }; }
            if (r.done) { k.ulohy.splice(i, 1); break; }
            if (r.value?.cekej !== undefined) { u.spiDo = cas + r.value.cekej; break; }
          }
        }
        if (k.zmena) kresliDisplej(k);
      }
    },
    vycisti() {
      for (const k of kostky.values()) { svet.mapa.remove(k.mesh); k.mesh.geometry.dispose(); k.mesh.material.dispose(); k.tex.dispose(); }
      kostky.clear();
    },
  };
}
