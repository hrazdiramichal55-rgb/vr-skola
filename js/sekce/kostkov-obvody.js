// =====================================================================
//  KOSTKOV – LOGICKÉ OBVODY (informatika: logické operace „naživo“)
//
//  Bloky: vypínač, tlačítko, drát, lampa, čidlo noci, Mikrokostka
//  a hradla A ZÁROVEŇ (&), NEBO (≥1), BUĎ-ANEBO (=1) a NE.
//  Hradlo má směr podle toho, kam se hráč díval při položení:
//  výstup je vpředu (šipka nahoře), vstupy vlevo a vpravo (NE: vzadu).
//
//  Signál: vypínač, stisknuté tlačítko, čidlo v noci a Mikrokostka
//  se zapnutým výstupem napájí všechny sousedy. Drát vede signál dál
//  (souvislý drát je celý zapnutý, nebo celý vypnutý). Hradlo posílá
//  výsledek jen do bloku před sebou. Lampa svítí, když dostane signál.
//
//  Ve světě se ukládá a sdílí jen to, co dělá hráč (vypínače, tlačítka,
//  směr hradel). Zapnuté dráty, hradla a lampy si každý počítá sám.
// =====================================================================

export const VYP = 150, VYP_ZAP = 151, TLAC = 152, TLAC_ZAP = 153, DRAT = 154, DRAT_ZAP = 155,
  LAMPA = 156, LAMPA_ZAP = 157, CIDLO = 158, CIDLO_ZAP = 159, MIKRO = 160;
export const HRADLO0 = 164;                                   // 164 + typ * 8 + směr * 2 + zapnuto
export const NAZVY_HRADEL = ['Hradlo A ZÁROVEŇ', 'Hradlo NEBO', 'Hradlo BUĎ-ANEBO', 'Hradlo NE'];
export const jeHradlo = (id) => id >= HRADLO0 && id < HRADLO0 + 32;
export const typHradla = (id) => (id - HRADLO0) >> 3;
export const smerHradla = (id) => ((id - HRADLO0) >> 1) & 3;
const zapHradla = (id) => ((id - HRADLO0) & 1) === 1;
export const hradlo = (typ, smer, zap) => HRADLO0 + typ * 8 + smer * 2 + (zap ? 1 : 0);
export const jeObvod = (id) => (id >= VYP && id <= MIKRO) || jeHradlo(id);
// směry: 0 = −z (sever), 1 = +x, 2 = +z, 3 = −x
const SMERY = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
const SOUSEDE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

// id, které se ukládá a posílá ostatním (bez „zapnuto“ u věcí, co se počítají)
export function bezStavu(id) {
  if (jeHradlo(id)) return id & ~1 | (HRADLO0 & 1);
  return { [DRAT_ZAP]: DRAT, [LAMPA_ZAP]: LAMPA, [CIDLO_ZAP]: CIDLO }[id] ?? id;
}
// co padne do batohu
export function predmet(id) {
  if (jeHradlo(id)) return hradlo(typHradla(id), 0, 0);
  return { [VYP_ZAP]: VYP, [TLAC_ZAP]: TLAC, [DRAT_ZAP]: DRAT, [LAMPA_ZAP]: LAMPA, [CIDLO_ZAP]: CIDLO }[id] ?? id;
}

// ---------- bloky, těžba, výroba ----------
export function blokyObvodu() {
  const bl = {
    [VYP]:       { n: 'Vypínač',      t: [128, 128, 3], pevny: 1, barva: '#8a8a90', obvod: 1 },
    [VYP_ZAP]:   { n: 'Vypínač',      t: [129, 129, 3], pevny: 1, barva: '#4cd964', obvod: 1 },
    [TLAC]:      { n: 'Tlačítko',     t: [130, 130, 3], pevny: 1, barva: '#b04040', obvod: 1 },
    [TLAC_ZAP]:  { n: 'Tlačítko',     t: [131, 131, 3], pevny: 1, barva: '#4cd964', obvod: 1 },
    [DRAT]:      { n: 'Drát',         t: [132, 132, 132], pevny: 1, barva: '#8a6a50', obvod: 1 },
    [DRAT_ZAP]:  { n: 'Drát',         t: [133, 133, 133], pevny: 1, sviti: 1, barva: '#ff5030', obvod: 1 },
    [LAMPA]:     { n: 'Lampa',        t: [134, 134, 134], pevny: 1, barva: '#6a6a5a', obvod: 1 },
    [LAMPA_ZAP]: { n: 'Lampa',        t: [135, 135, 135], pevny: 1, sviti: 1, barva: '#ffe680', obvod: 1 },
    [CIDLO]:     { n: 'Čidlo noci',   t: [136, 3, 3],   pevny: 1, barva: '#2a4a7a', obvod: 1 },
    [CIDLO_ZAP]: { n: 'Čidlo noci',   t: [137, 3, 3],   pevny: 1, barva: '#1a2440', obvod: 1 },
    [MIKRO]:     { n: 'Mikrokostka',  t: [139, 138, 138], pevny: 1, barva: '#ffb02e', obvod: 1 },
  };
  for (let typ = 0; typ < 4; typ++) for (let smer = 0; smer < 4; smer++) for (let zap = 0; zap < 2; zap++) {
    bl[hradlo(typ, smer, zap)] = { n: NAZVY_HRADEL[typ], t: [148 + smer * 2 + zap, 140 + typ * 2 + zap, 3], pevny: 1,
      barva: zap ? '#ffb02e' : '#9a9aa0', obvod: 1, sviti: zap ? 1 : 0 };
  }
  return bl;
}
export function tezbaObvodu() {
  const t = {};
  for (const id of Object.keys(blokyObvodu()).map(Number)) t[id] = { tvrdost: 0.35, dava: predmet(id) };
  t[MIKRO] = { tvrdost: 0.8, dava: MIKRO };
  return t;
}
export function receptyObvodu({ KLACKY, KAMEN, UHLI, POCHODEN, ZELEZO }) {
  return [
    { n: 'Vypínač',      dava: [VYP, 1],   potreba: [[KLACKY, 1], [KAMEN, 1]], kde: 'truhlarna' },
    { n: 'Tlačítka',     dava: [TLAC, 2],  potreba: [[KAMEN, 1]], kde: 'truhlarna' },
    { n: 'Drát ×8',      dava: [DRAT, 8],  potreba: [[UHLI, 1], [KLACKY, 2]], kde: 'truhlarna' },
    { n: 'Lampa',        dava: [LAMPA, 1], potreba: [[POCHODEN, 1], [KAMEN, 2]], kde: 'truhlarna' },
    { n: 'Čidlo noci',   dava: [CIDLO, 1], potreba: [[UHLI, 1], [KAMEN, 2]], kde: 'truhlarna' },
    ...NAZVY_HRADEL.map((n, typ) => ({ n, dava: [hradlo(typ, 0, 0), 1], potreba: [[KAMEN, 2], [DRAT, 2]], kde: 'truhlarna' })),
    { n: 'Mikrokostka',  dava: [MIKRO, 1], potreba: [[ZELEZO, 1], [DRAT, 4], [LAMPA, 1]], kde: 'truhlarna' },
  ];
}
export const PALETA_OBVODU = [VYP, TLAC, DRAT, LAMPA, CIDLO, hradlo(0, 0, 0), hradlo(1, 0, 0), hradlo(2, 0, 0), hradlo(3, 0, 0), MIKRO];

// ---------- kresby (dlaždice 128–155) ----------
const ZNAKY = {     // 5 řádků po 5 pixelech
  '&': ['01100', '10010', '01100', '10101', '01011'],
  '≥': ['10000', '01100', '00011', '01100', '10011'],
  '=': ['00000', '11111', '00000', '11111', '00000'],
  '1': ['00100', '01100', '00100', '00100', '01110'],
};
export function kresliDlazdiceObvodu(kresli, hash) {
  const px = (fn) => { const a = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) a.push(fn(x, y) || ''); return a; };
  const kamen = (x, y) => { const v = 112 + Math.round(hash(x, y, 21) * 22); return `rgb(${v},${v},${v + 4})`; };
  const ram = (x, y) => x === 0 || y === 0 || x === 15 || y === 15;
  // vypínač: páčka dole (vyp) / nahoře (zap)
  for (const zap of [0, 1]) kresli(128 + zap, px((x, y) => {
    if (ram(x, y)) return '#4a4a50';
    if (x >= 5 && x <= 10 && y >= 11 && y <= 13) return '#5a5a60';
    const k = zap ? [[7, 10], [7, 9], [8, 8], [8, 7], [9, 6], [9, 5]] : [[7, 10], [6, 11], [5, 11], [4, 12]];
    if (k.some(([a, b]) => (x === a || x === a + 1) && y === b)) return '#7a5530';
    const hl = zap ? [9, 3] : [2, 12];
    if (x >= hl[0] && x <= hl[0] + 2 && y >= hl[1] && y <= hl[1] + 2) return zap ? '#4cd964' : '#c03838';
    return kamen(x, y);
  }));
  // tlačítko
  for (const zap of [0, 1]) kresli(130 + zap, px((x, y) => {
    if (ram(x, y)) return '#4a4a50';
    if (x >= 4 && x <= 11 && y >= 4 && y <= 11) return (x === 4 || y === 4) && !zap ? '#e06060' : zap ? (x === 4 || x === 11 || y === 4 || y === 11 ? '#4cd964' : '#802828') : '#b04040';
    return kamen(x, y);
  }));
  // drát
  for (const zap of [0, 1]) kresli(132 + zap, px((x, y) => {
    const cara = (x >= 7 && x <= 8) || (y >= 7 && y <= 8);
    if (cara) return zap ? (x === 7 || y === 7 ? '#ffb090' : '#ff5030') : (x === 7 || y === 7 ? '#c09070' : '#8a6a50');
    if (zap && ((x >= 6 && x <= 9) || (y >= 6 && y <= 9))) return '#7a2a20';
    return hash(x, y, 31) < 0.2 ? '#34343c' : '#2a2a30';
  }));
  // lampa
  for (const zap of [0, 1]) kresli(134 + zap, px((x, y) => {
    if (x <= 1 || y <= 1 || x >= 14 || y >= 14) return '#5a4a3a';
    if (x === 7 || x === 8 || y === 7 || y === 8) return zap ? '#fff4c0' : '#5a5a4a';
    return zap ? (hash(x, y, 41) < 0.3 ? '#ffd040' : '#ffe680') : (hash(x, y, 41) < 0.3 ? '#4a4a40' : '#6a6a5a');
  }));
  // čidlo noci (nahoře): ve dne modré, v noci s měsícem
  for (const zap of [0, 1]) kresli(136 + zap, px((x, y) => {
    if (ram(x, y)) return '#4a4a50';
    if (zap && (x - 8) ** 2 + (y - 7) ** 2 < 14 && (x - 10) ** 2 + (y - 5) ** 2 > 10) return '#f0f0c0';
    if (!zap && (x - 8) ** 2 + (y - 8) ** 2 < 10) return '#ffd040';
    return zap ? '#1a2440' : ((x + y) % 4 === 0 ? '#3a6aa0' : '#2a4a7a');
  }));
  // Mikrokostka: bok se zlatými piny dole, vršek s tlačítkem
  kresli(138, px((x, y) => (y >= 13 && x % 3 === 1) ? '#d8a830' : y === 12 ? '#3a4048' : '#1c2128'));
  kresli(139, px((x, y) => ram(x, y) ? '#3a4048' : (x - 8) ** 2 + (y - 8) ** 2 < 8 ? '#ffb02e' : '#1c2128'));
  // hradla z boku: kámen se značkou (& ≥1 =1 1)
  const znacky = [['&'], ['≥', '1'], ['=', '1'], ['1']];
  for (let typ = 0; typ < 4; typ++) for (const zap of [0, 1]) {
    const z = znacky[typ], sirka = z.length * 6 - 1, x0 = Math.floor((16 - sirka) / 2), y0 = 5;
    kresli(140 + typ * 2 + zap, px((x, y) => {
      if (ram(x, y)) return zap ? '#ffb02e' : '#4a4a50';
      for (let i = 0; i < z.length; i++) {
        const gx = x - x0 - i * 6, gy = y - y0;
        if (gx >= 0 && gx < 5 && gy >= 0 && gy < 5 && ZNAKY[z[i]][gy][gx] === '1') return zap ? '#ffb02e' : '#1c1c20';
      }
      if (typ === 3 && (x - 12) ** 2 + (y - 7) ** 2 <= 2.5 && (x - 12) ** 2 + (y - 7) ** 2 >= 0.5) return zap ? '#ffb02e' : '#1c1c20';   // kroužek negace
      return kamen(x, y);
    }));
  }
  // hradla shora: šipka ukazuje, kam jde výstup (směr 0 = nahoru na dlaždici)
  const sipka = (x, y) => (x >= 7 && x <= 8 && y >= 4 && y <= 12) || (y >= 3 && y <= 7 && Math.abs(x - 7.5) <= (y - 2.5));
  for (let smer = 0; smer < 4; smer++) for (const zap of [0, 1]) kresli(148 + smer * 2 + zap, px((x, y) => {
    if (ram(x, y)) return zap ? '#ffb02e' : '#4a4a50';
    // otočení pixelu zpět do směru 0
    let sx = x, sy = y;
    for (let k = 0; k < (6 - smer) % 4; k++) { const t = sx; sx = sy; sy = 15 - t; }   // vršek bloku má v atlasu převrácené osy
    return sipka(sx, sy) ? (zap ? '#ffb02e' : '#e8e8ec') : kamen(x, y);
  }));
}

// ---------- výpočet obvodů ----------
// svet = { get, zmeny, nastavVzhled(x, y, z, id), jeNoc(), mikro: { vystup(klic), nastavVstup(klic, ano) } }
export function vytvorObvody(svet) {
  const stavHradel = new Map();            // klíč → výstup hradla z minulého kroku
  const klic = (x, y, z) => x + ',' + y + ',' + z;

  function krok() {
    const bloky = new Map();               // klíč → { x, y, z, id (uložené) }
    for (const [k, id] of svet.zmeny) {
      if (!jeObvod(id) && !svet.jeZdroj?.(id, ...k.split(',').map(Number))) continue;   // i vodní kolo (dynamo)
      const [x, y, z] = k.split(',').map(Number);
      bloky.set(k, { x, y, z, id });
    }
    if (!bloky.size) { stavHradel.clear(); return; }
    const noc = svet.jeNoc();
    const napajene = new Set();
    // dává blok na pozici q signál do bloku p?
    function dava(qk, pk, b) {
      const q = bloky.get(qk); if (!q) return false;
      const id = q.id;
      if (id === VYP_ZAP || id === TLAC_ZAP) return true;
      if (svet.jeZdroj?.(id, q.x, q.y, q.z)) return true;
      if (id === CIDLO) return noc;
      if (id === MIKRO) return svet.mikro.vystup(qk);
      if (id === DRAT) return napajene.has(qk);
      if (jeHradlo(id)) {
        if (!stavHradel.get(qk)) return false;
        const d = SMERY[smerHradla(id)];
        return klic(q.x + d[0], q.y + d[1], q.z + d[2]) === pk;
      }
      return false;
    }
    // 1) dráty: souvislé kusy, zapnuté, když je napájí soused
    const navstiveno = new Set();
    for (const [k, b] of bloky) {
      if (b.id !== DRAT || navstiveno.has(k)) continue;
      const kus = [k], fronta = [b]; navstiveno.add(k);
      let zapnuto = false;
      while (fronta.length) {
        const c = fronta.pop(), ck = klic(c.x, c.y, c.z);
        for (const [dx, dy, dz] of SOUSEDE) {
          const nk = klic(c.x + dx, c.y + dy, c.z + dz), n = bloky.get(nk);
          if (!n) continue;
          if (n.id === DRAT) { if (!navstiveno.has(nk)) { navstiveno.add(nk); kus.push(nk); fronta.push(n); } }
          else if (!zapnuto && dava(nk, ck)) zapnuto = true;
        }
      }
      if (zapnuto) kus.forEach((x) => napajene.add(x));
    }
    // 2) hradla, lampy, Mikrokostky
    const novaHradla = new Map();
    for (const [k, b] of bloky) {
      const { x, y, z, id } = b;
      const vstup = (d) => dava(klic(x + d[0], y + d[1], z + d[2]), k);
      const nekdo = () => SOUSEDE.some((d) => vstup(d));
      let vzhled = id;
      if (jeHradlo(id)) {
        const typ = typHradla(id), s = smerHradla(id);
        let vysledek;
        if (typ === 3) vysledek = !vstup(SMERY[(s + 2) % 4]);
        else {
          const a = vstup(SMERY[(s + 3) % 4]), bb = vstup(SMERY[(s + 1) % 4]);
          vysledek = typ === 0 ? a && bb : typ === 1 ? a || bb : a !== bb;
        }
        novaHradla.set(k, vysledek);
        vzhled = hradlo(typ, s, stavHradel.get(k));          // ukazuje výstup, který právě posílá
      } else if (id === DRAT) vzhled = napajene.has(k) ? DRAT_ZAP : DRAT;
      else if (id === LAMPA) vzhled = nekdo() ? LAMPA_ZAP : LAMPA;
      else if (id === CIDLO) vzhled = noc ? CIDLO_ZAP : CIDLO;
      else if (id === MIKRO) svet.mikro.nastavVstup(k, nekdo());
      if (svet.get(x, y, z) !== vzhled) svet.nastavVzhled(x, y, z, vzhled);
    }
    stavHradel.clear();
    for (const [k, v] of novaHradla) stavHradel.set(k, v);
  }
  return { krok };
}
