// =====================================================================
//  KOSTKOV – ZVUKY A HUDBA
//  Všechno se vyrábí v prohlížeči (Web Audio), žádné soubory.
//  - společný dozvuk (prostor) a kompresor, ať zvuky drží pohromadě
//  - kroky, těžba a pokládání podle materiálu (tráva, kámen, dřevo, písek, sníh, led, voda…)
//  - příroda: ptáci ve dne, cvrčci v noci, kapky v jeskyni, vítr, hrom
//  - hudba: harfa (drnkání), flétna s vibratem, měkký podklad smyčců, basa; nálada den / noc / jeskyně
//  Hlasy postaviček čte hlasová syntéza prohlížeče česky; bez českého hlasu je „blábolení“.
// =====================================================================

export const MATERIALY = {
  kamen: 'Kámen (ťuk)',
  drevo: 'Dřevo (klap)',
  trava: 'Tráva a hlína (šust)',
  pisek: 'Písek (chrup)',
  sklo: 'Sklo (cink)',
  kov: 'Kov (cink cink)',
  sliz: 'Sliz (blob)',
};

let ctx = null, hlavni = null, efekty = null, dozvuk = null, sumBily = null, sumHnedy = null;
let zapnuto = true;

// dozvuk: impulsní odezva poskládaná z doznívajícího šumu (jako malý sál / les)
function vyrobDozvuk(delka = 2.2, utlum = 3) {
  const n = Math.floor(ctx.sampleRate * delka), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let k = 0; k < 2; k++) {
    const d = b.getChannelData(k);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, utlum);
  }
  return b;
}
function pripravit() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const komp = ctx.createDynamicsCompressor();
  komp.threshold.value = -18; komp.ratio.value = 3; komp.attack.value = 0.01; komp.release.value = 0.25;
  komp.connect(ctx.destination);
  hlavni = ctx.createGain(); hlavni.gain.value = 0.6; hlavni.connect(komp);
  dozvuk = ctx.createConvolver(); dozvuk.buffer = vyrobDozvuk();
  const dozvukZisk = ctx.createGain(); dozvukZisk.gain.value = 0.32;
  dozvuk.connect(dozvukZisk).connect(komp);
  efekty = ctx.createGain(); efekty.gain.value = 1; efekty.connect(hlavni);
  const posilaDozvuk = ctx.createGain(); posilaDozvuk.gain.value = 0.18; efekty.connect(posilaDozvuk).connect(dozvuk);
  // šum: bílý (ostrý) a hnědý (hluboký – vítr, hrom, voda)
  const n = ctx.sampleRate * 2;
  sumBily = ctx.createBuffer(1, n, ctx.sampleRate);
  sumHnedy = ctx.createBuffer(1, n, ctx.sampleRate);
  const b = sumBily.getChannelData(0), h = sumHnedy.getChannelData(0);
  let posl = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b[i] = w; posl = (posl + 0.02 * w) / 1.02; h[i] = posl * 3.5; }
  return ctx;
}
// Prohlížeč pustí zvuk až po kliknutí nebo klávese – voláme při každé akci hráče.
export function odemkni() {
  const c = pripravit();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}
export function nastavZapnuto(z) {
  zapnuto = z;
  if (!z && 'speechSynthesis' in window) speechSynthesis.cancel();
}
export const jeZapnuto = () => zapnuto;
const pripraveno = () => zapnuto && pripravit() && ctx.state === 'running';
const nahodne = (a, b) => a + Math.random() * (b - a);

// ---------- stavební kameny ----------
// tón s obálkou (útok, doznění), volitelně klesající výška
function tonik(f1, f2, delka, hlasitost, typ = 'sine', zpozdeni = 0, cil = null) {
  const t = ctx.currentTime + zpozdeni;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(f1, t);
  if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + delka);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(hlasitost, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + delka);
  o.connect(g).connect(cil || efekty);
  o.start(t); o.stop(t + delka + 0.02);
}
// krátký šum přes filtr (šust, ťuk, křup); hnedy = hluboký šum
function sumik(filtr, frekvence, q, delka, hlasitost, zpozdeni = 0, { hnedy = false, f2 = null, utok = 0.003 } = {}) {
  const t = ctx.currentTime + zpozdeni;
  const s = ctx.createBufferSource(); s.buffer = hnedy ? sumHnedy : sumBily;
  s.playbackRate.value = nahodne(0.85, 1.15);
  const f = ctx.createBiquadFilter(); f.type = filtr; f.frequency.setValueAtTime(frekvence, t); f.Q.value = q;
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + delka);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(hlasitost, t + utok);
  g.gain.exponentialRampToValueAtTime(0.0001, t + delka);
  s.connect(f).connect(g).connect(efekty);
  s.start(t, Math.random() * 1.5); s.stop(t + delka + 0.05);
}
// rezonance tělesa (dřevo, kov, sklo): několik tlumených tónů podle poměrů
function teleso(zaklad, pomery, delka, hlasitost, zpozdeni = 0) {
  pomery.forEach((p, i) => tonik(zaklad * p, zaklad * p * 0.995, delka / (1 + i * 0.6), hlasitost / (1 + i), 'sine', zpozdeni));
}

// jeden úder podle materiálu; sila 0–1.2
function uder(material, sila = 1, zpozdeni = 0) {
  const v = 0.4 * sila, r = nahodne(0.9, 1.1);
  switch (material) {
    case 'drevo':                                   // dutý klap: šum + rezonance desky
      sumik('bandpass', 1200 * r, 2, 0.05, v * 0.7, zpozdeni);
      teleso(190 * r, [1, 2.3, 3.9], 0.16, v * 0.6, zpozdeni);
      break;
    case 'trava':                                   // šust trávy a hlíny: dva rychlé šusty
      sumik('bandpass', 2400 * r, 0.9, 0.08, v * 0.55, zpozdeni, { f2: 1200 });
      sumik('lowpass', 500 * r, 0.7, 0.07, v * 0.5, zpozdeni + 0.015, { hnedy: true });
      break;
    case 'pisek':                                   // chrup: zrnité drobné cvaky
      for (let i = 0; i < 4; i++) sumik('highpass', 3500 * r, 0.7, 0.025, v * 0.35, zpozdeni + i * 0.018);
      sumik('lowpass', 800, 0.6, 0.06, v * 0.3, zpozdeni, { hnedy: true });
      break;
    case 'snih':                                    // vrzání a křupání sněhu
      for (let i = 0; i < 5; i++) sumik('bandpass', nahodne(2500, 5000), 3, 0.02, v * 0.3, zpozdeni + i * nahodne(0.012, 0.022));
      sumik('lowpass', 700, 0.7, 0.08, v * 0.35, zpozdeni, { hnedy: true });
      break;
    case 'led':
    case 'sklo':                                    // cink: vysoké nesouzvučné alikvoty
      teleso(1800 * r, [1, 1.52, 2.43, 3.1], 0.35, v * 0.3, zpozdeni);
      sumik('highpass', 6000, 0.7, 0.02, v * 0.4, zpozdeni);
      break;
    case 'kov':                                     // kov: dlouhé zvonivé doznění
      teleso(620 * r, [1, 2.76, 5.4, 8.93], 0.7, v * 0.3, zpozdeni);
      sumik('highpass', 5000, 0.7, 0.03, v * 0.45, zpozdeni);
      break;
    case 'voda':                                    // šplouch
      sumik('lowpass', 1800, 1, 0.25, v * 0.6, zpozdeni, { f2: 400 });
      tonik(nahodne(500, 900), nahodne(900, 1400), 0.06, v * 0.25, 'sine', zpozdeni + 0.03);
      break;
    case 'sliz': tonik(220 * r, 520 * r, 0.14, v * 0.7, 'sine', zpozdeni); break;
    default:                                        // kámen: tvrdé cvaknutí + tupý dunivý podklad
      sumik('bandpass', 2600 * r, 1.4, 0.035, v * 0.9, zpozdeni);
      sumik('lowpass', 400 * r, 0.8, 0.09, v * 0.6, zpozdeni, { hnedy: true });
      tonik(150 * r, 80, 0.06, v * 0.35, 'sine', zpozdeni);
  }
}

// ---------- zvuky hry ----------
export function tezba(material) { if (pripraveno()) uder(material, nahodne(0.5, 0.7)); }
export function rozbiti(material) {
  if (!pripraveno()) return;
  uder(material, 1.1);
  for (let i = 1; i <= 4; i++) uder(material, nahodne(0.25, 0.45), i * nahodne(0.035, 0.06));   // drobky se sypou
}
export function polozeni(material) {
  if (!pripraveno()) return;
  sumik('lowpass', 300, 0.7, 0.1, 0.35, 0, { hnedy: true });     // dosednutí
  uder(material, 0.7, 0.01);
}
export function krok(material) { if (pripraveno()) uder(material, nahodne(0.22, 0.32)); }
export function skok() { if (pripraveno()) { sumik('lowpass', 900, 0.7, 0.08, 0.15, 0, { hnedy: true }); sumik('bandpass', 1600, 1, 0.12, 0.05, 0.02); } }   // odraz + nádech
export function dopad() { if (pripraveno()) { sumik('lowpass', 250, 0.8, 0.18, 0.5, 0, { hnedy: true }); tonik(90, 50, 0.12, 0.25, 'sine'); } }
export function sebrani() {                          // měkké „pop“ a krátké cinknutí
  if (!pripraveno()) return;
  tonik(420, 900, 0.06, 0.12, 'sine');
  tonik(1320, 1320, 0.18, 0.06, 'sine', 0.05);
}
export function ton(f, delka = 0.25) {               // tón Mikrokostky (schválně elektronický)
  if (pripraveno()) tonik(f, f, Math.max(0.05, delka), 0.12, 'square');
}
export function jidlo() {                            // křupnutí a žvýkání
  if (!pripraveno()) return;
  for (let i = 0; i < 3; i++) { sumik('bandpass', nahodne(1200, 2200), 1.5, 0.07, 0.3, i * 0.16); sumik('lowpass', 300, 0.7, 0.08, 0.2, i * 0.16 + 0.02, { hnedy: true }); }
}
export function vyroba() {                           // ťuk nářadí a zvonivé „hotovo“
  if (!pripraveno()) return;
  uder('drevo', 0.8); uder('kov', 0.4, 0.12);
  [523, 659, 784].forEach((f, i) => pluk(f, ctx.currentTime + 0.25 + i * 0.08, 0.09, efekty));
}
export function rust() {
  if (!pripraveno()) return;
  [392, 494, 587, 784].forEach((f, i) => pluk(f, ctx.currentTime + i * 0.1, 0.07, efekty));
}
export function chyba() { if (pripraveno()) { tonik(200, 170, 0.18, 0.12, 'triangle'); tonik(160, 130, 0.22, 0.1, 'triangle', 0.15); } }
export function au() {                               // náraz do těla a zaúpění
  if (!pripraveno()) return;
  sumik('lowpass', 300, 0.8, 0.15, 0.5, 0, { hnedy: true });
  tonik(260, 160, 0.3, 0.14, 'triangle', 0.03);
}
export function klik() { if (pripraveno()) sumik('bandpass', 3000, 3, 0.02, 0.15); }
// hrom: blesk (praskot) a dlouhé dunění; sila 0–1 podle vzdálenosti
export function hrom(sila = 1) {
  if (!pripraveno()) return;
  const s = Math.max(0.15, Math.min(1, sila));
  if (s > 0.6) sumik('highpass', 1500, 0.7, 0.3, 0.4 * s);
  sumik('lowpass', 180, 0.8, 3.5, 0.9 * s, 0.05, { hnedy: true, utok: 0.15, f2: 60 });
  sumik('lowpass', 120, 0.8, 2.5, 0.6 * s, 0.6, { hnedy: true, utok: 0.3 });
}

// ---------- hudba ----------
//  Skládá se za běhu z frází: akordy (smyčce), basa, harfa (rozložené akordy) a flétna (melodie s motivy).
let hudbaZap = true;
try { hudbaZap = localStorage.getItem('vr-skola-kostkov-hudba') !== '0'; } catch (e) {}
let hudbaGain = null, dalsiDoba = 0, krokHudby = 0, motiv = null, naladaHudby = 'den';
export const jeHudba = () => hudbaZap;
export function nastavHudbu(a) {
  hudbaZap = !!a;
  try { localStorage.setItem('vr-skola-kostkov-hudba', a ? '1' : '0'); } catch (e) {}
  if (!a && hudbaGain && ctx) hudbaGain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
}
const NALADY = {
  den:     { zaklad: 62, doba: 0.36, stupnice: [0, 2, 4, 7, 9, 12, 14, 16, 19], akordy: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]], harfa: 0.7, fletna: 0.75 },
  noc:     { zaklad: 57, doba: 0.5,  stupnice: [0, 2, 3, 7, 8, 12, 14, 15], akordy: [[0, 3, 7], [-4, 0, 3], [5, 8, 12], [-5, -2, 2]], harfa: 0.55, fletna: 0.5 },
  jeskyne: { zaklad: 50, doba: 0.7,  stupnice: [0, 1, 5, 7, 8, 12, 13], akordy: [[0, 7], [1, 8], [0, 7], [-2, 5]], harfa: 0.3, fletna: 0.2 },
};
const mf = (midi) => 440 * 2 ** ((midi - 69) / 12);
// harfa / kalimba: drnknutí – rychlý útok, alikvoty, doznění
function pluk(f, kdy, hlas, cil) {
  [[1, 1], [2, 0.35], [3, 0.12]].forEach(([n, a]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f * n;
    g.gain.setValueAtTime(0.0001, kdy);
    g.gain.exponentialRampToValueAtTime(hlas * a, kdy + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, kdy + 1.6 / n);
    o.connect(g).connect(cil); o.start(kdy); o.stop(kdy + 1.7 / n);
  });
}
// flétna: sinus s vibratem a dechem
function fletna(f, kdy, delka, hlas) {
  const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
  o.type = 'sine'; o.frequency.value = f;
  lfo.frequency.value = 5; lg.gain.value = f * 0.006; lfo.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, kdy);
  g.gain.linearRampToValueAtTime(hlas, kdy + 0.08);
  g.gain.setValueAtTime(hlas * 0.85, kdy + delka * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, kdy + delka);
  o.connect(g).connect(hudbaGain);
  o.start(kdy); o.stop(kdy + delka + 0.05); lfo.start(kdy); lfo.stop(kdy + delka + 0.05);
  // dech
  const s = ctx.createBufferSource(); s.buffer = sumBily;
  const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f * 2; bf.Q.value = 2;
  const sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, kdy); sg.gain.linearRampToValueAtTime(hlas * 0.12, kdy + 0.05); sg.gain.exponentialRampToValueAtTime(0.0001, kdy + delka * 0.6);
  s.connect(bf).connect(sg).connect(hudbaGain); s.start(kdy, Math.random()); s.stop(kdy + delka);
}
// smyčce: dva rozladěné pily přes měkký filtr, pomalý náběh
function smycce(f, kdy, delka, hlas) {
  const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 900; flt.Q.value = 0.5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, kdy);
  g.gain.linearRampToValueAtTime(hlas, kdy + delka * 0.35);
  g.gain.linearRampToValueAtTime(0.0001, kdy + delka);
  flt.connect(g).connect(hudbaGain);
  for (const roz of [-6, 6]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = roz;
    o.connect(flt); o.start(kdy); o.stop(kdy + delka + 0.05);
  }
}
function basa(f, kdy, delka, hlas) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, kdy); g.gain.exponentialRampToValueAtTime(hlas, kdy + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, kdy + delka);
  o.connect(g).connect(hudbaGain); o.start(kdy); o.stop(kdy + delka + 0.05);
}
// melodický motiv: 4–6 tónů, opakuje se s obměnou (otázka – odpověď)
function novyMotiv(n) {
  const delka = 4 + Math.floor(Math.random() * 3), m = [];
  let st = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < delka; i++) {
    st = Math.max(0, Math.min(n.stupnice.length - 1, st + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]));
    m.push({ st, krok: i === 0 ? 0 : [1, 2, 2, 3][Math.floor(Math.random() * 4)] });
  }
  return m;
}
// volá hra každý snímek; noty se plánují kousek dopředu
export function hudbaTik(nalada = 'den') {
  if (!pripraveno()) return;
  prirodaTik(nalada);
  if (!hudbaZap) return;
  if (!hudbaGain) {
    hudbaGain = ctx.createGain(); hudbaGain.gain.value = 0.0001; hudbaGain.connect(hlavni);
    const posil = ctx.createGain(); posil.gain.value = 0.55; hudbaGain.connect(posil).connect(dozvuk);   // hudba víc v prostoru
  }
  hudbaGain.gain.setTargetAtTime(0.42, ctx.currentTime, 1.2);
  const n = NALADY[nalada] || NALADY.den;
  if (nalada !== naladaHudby) { naladaHudby = nalada; motiv = null; }
  const t = ctx.currentTime;
  if (dalsiDoba < t) dalsiDoba = t + 0.1;
  while (dalsiDoba < t + 0.8) {
    const k = krokHudby++, vTaktu = k % 16, takt = Math.floor(k / 16), akord = n.akordy[takt % 4], z = n.zaklad;
    if (vTaktu === 0) {
      akord.forEach((a) => smycce(mf(z - 12 + a), dalsiDoba, n.doba * 16, 0.018));
      basa(mf(z - 24 + akord[0]), dalsiDoba, n.doba * 6, 0.09);
      if (takt % 2 === 0 || !motiv) motiv = takt % 4 === 0 || !motiv ? novyMotiv(n) : motiv.map((m) => ({ ...m, st: Math.max(0, Math.min(n.stupnice.length - 1, m.st + (Math.random() < 0.5 ? 1 : -1))) }));
    }
    if (vTaktu === 8) basa(mf(z - 24 + akord[akord.length > 2 ? 2 : 0] - 12 + 12), dalsiDoba, n.doba * 5, 0.06);
    // harfa: rozložený akord na osminách, někdy pauza
    if (vTaktu % 2 === 0 && Math.random() < n.harfa) {
      const ton = akord[(vTaktu / 2) % akord.length] + (vTaktu >= 8 ? 12 : 0);
      pluk(mf(z + ton), dalsiDoba, 0.05, hudbaGain);
    }
    // flétna: motiv ve druhé polovině sudých taktů (otázka) a lichých (odpověď)
    if (motiv && Math.random() < n.fletna) {
      let pos = 4;
      for (const m of motiv) {
        pos += m.krok;
        if (pos === vTaktu) fletna(mf(z + 12 + n.stupnice[m.st]), dalsiDoba, n.doba * 2.2, 0.045);
      }
    }
    dalsiDoba += n.doba;
  }
}

// ---------- příroda: ptáci, cvrčci, kapky ----------
let dalsiPriroda = 0;
function ptak() {                                    // trylek: rychle klouzající tóny
  const t0 = nahodne(0, 0.1), zaklad = nahodne(2500, 4200), pocet = 2 + Math.floor(Math.random() * 5);
  for (let i = 0; i < pocet; i++) tonik(zaklad * nahodne(0.9, 1.15), zaklad * nahodne(1.1, 1.5), nahodne(0.05, 0.11), 0.035, 'sine', t0 + i * nahodne(0.07, 0.12));
}
function cvrcek() {                                  // cvrkot: rychlé pulzy vysokého tónu
  const f = nahodne(4200, 5200);
  for (let i = 0; i < 6; i++) tonik(f, f, 0.025, 0.018, 'sine', i * 0.045);
}
function kapka() {                                   // kapka v jeskyni s ozvěnou
  const f = nahodne(900, 1600);
  tonik(f, f * 1.8, 0.07, 0.07, 'sine');
}
function prirodaTik(nalada) {
  const t = ctx.currentTime;
  if (t < dalsiPriroda) return;
  dalsiPriroda = t + nahodne(1.5, 4.5);
  if (nalada === 'den' && Math.random() < 0.6) ptak();
  else if (nalada === 'noc' && Math.random() < 0.7) { cvrcek(); if (Math.random() < 0.4) setTimeout(() => pripraveno() && cvrcek(), 300); }
  else if (nalada === 'jeskyne' && Math.random() < 0.6) kapka();
}

// ---------- hlasy postaviček a zvířat ----------
let ceskyHlas = null, hlasyNacteny = false;
function najdiHlas() {
  if (!('speechSynthesis' in window)) return null;
  const hlasy = speechSynthesis.getVoices();
  if (hlasy.length) hlasyNacteny = true;
  ceskyHlas = hlasy.find((h) => /^cs/i.test(h.lang)) || null;
  return ceskyHlas;
}
if ('speechSynthesis' in window) {
  najdiHlas();
  speechSynthesis.addEventListener?.('voiceschanged', najdiHlas);
}
function blabol(text, vyska, hlasitost) {
  const slabik = Math.min(8, Math.max(2, Math.round(text.length / 4)));
  for (let i = 0; i < slabik; i++) {
    const f = 220 * vyska * nahodne(0.85, 1.2);
    tonik(f, f * nahodne(0.9, 1.1), 0.1, 0.1 * hlasitost, 'triangle', i * 0.12);
  }
}
// vyska 0,5 (hluboký) – 2 (pištivý); hlasitost 0–1 (podle vzdálenosti)
export function rekni(text, vyska = 1, hlasitost = 1) {
  if (!text || !zapnuto || hlasitost <= 0.05) return;
  pripravit();
  if (!hlasyNacteny) najdiHlas();
  if (ceskyHlas) {
    if (speechSynthesis.speaking) return;       // ať se nepřekřikují
    const u = new SpeechSynthesisUtterance(text);
    u.voice = ceskyHlas; u.lang = ceskyHlas.lang;
    u.pitch = Math.max(0, Math.min(2, vyska)); u.rate = 1.05; u.volume = Math.max(0.1, Math.min(1, hlasitost));
    speechSynthesis.speak(u);
  } else if (pripraveno()) blabol(text, vyska, hlasitost);
}

// materiál zabudovaných bloků hry
export function materialBloku(id, BL) {
  const def = BL[id]; if (!def) return 'kamen';
  if (def.zvuk) return def.zvuk;
  if (def.kytka) return 'trava';
  return ({ 1: 'trava', 2: 'trava', 3: 'kamen', 4: 'pisek', 5: 'drevo', 6: 'trava', 7: 'drevo', 8: 'kamen', 9: 'sklo', 10: 'voda', 11: 'kamen', 12: 'kamen', 13: 'kov', 14: 'kamen', 15: 'drevo', 16: 'drevo', 17: 'drevo',
    204: 'snih', 205: 'snih', 231: 'snih', 232: 'snih', 206: 'led', 242: 'led', 216: 'kov', 219: 'drevo', 220: 'kov', 201: 'drevo', 207: 'drevo', 208: 'drevo', 209: 'drevo', 241: 'trava' })[id] || 'kamen';
}

// vítr při sněžení a vánici: hluboký šum s poryvy, sila 0–1 (volá se 4× za sekundu)
let vitrZisk = null, vitrFiltr = null, vitrHvizd = null;
export function vitr(sila) {
  if (!ctx) return;
  if (!vitrZisk) {
    if (sila < 0.01) return;
    const zdroj = ctx.createBufferSource(); zdroj.buffer = sumHnedy; zdroj.loop = true;
    vitrFiltr = ctx.createBiquadFilter(); vitrFiltr.type = 'bandpass'; vitrFiltr.Q.value = 0.6;
    vitrZisk = ctx.createGain(); vitrZisk.gain.value = 0;
    zdroj.connect(vitrFiltr).connect(vitrZisk).connect(hlavni); zdroj.start();
    // hvízdání v silném větru
    const z2 = ctx.createBufferSource(); z2.buffer = sumBily; z2.loop = true;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1400; f2.Q.value = 12;
    vitrHvizd = ctx.createGain(); vitrHvizd.gain.value = 0;
    z2.connect(f2).connect(vitrHvizd).connect(hlavni); z2.start();
    vitrHvizd.filtr = f2;
  }
  const t = ctx.currentTime, s = zapnuto ? sila : 0, poryv = 0.7 + 0.3 * Math.sin(t * 0.5) * Math.sin(t * 1.3);
  vitrZisk.gain.setTargetAtTime(s * 0.45 * poryv, t, 0.6);
  vitrFiltr.frequency.setTargetAtTime(250 + s * 450 * poryv, t, 0.4);
  vitrHvizd.gain.setTargetAtTime(s > 0.6 ? (s - 0.6) * 0.06 * poryv : 0, t, 0.8);
  vitrHvizd.filtr.frequency.setTargetAtTime(1100 + 600 * poryv, t, 0.5);
}
