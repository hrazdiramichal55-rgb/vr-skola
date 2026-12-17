// =====================================================================
//  SEKCE: Kostkov – kostičkový svět, který si žáci postaví sami
//
//  Dva pohledy:
//   • Stavebnice – celý svět je zmenšený na stole před hráčem.
//     Funguje v brýlích i na PC. Klidný režim pro první zkoušky.
//   • Uvnitř světa – hráč chodí po světě. Na PC jako počítačová hra
//     (myš + WASD), v brýlích páčkami. Přepínač „Hraju na PC / ve VR“
//     je na paletě; v nasazených brýlích se hraje vždy ve VR.
//
//  Hra má dvě varianty (přepíná se na paletě):
//   • Přežití – batoh je na začátku prázdný. Spoušť se drží, dokud se blok
//     nevytěží. Z kmene se vyrobí prkna, klacky a nástroje, krumpáčem pak
//     kámen. Panel nahoře radí, co udělat dál. Tabulky TEZBA a RECEPTY níže.
//   • Tvoření – všechny bloky bez omezení, těží se jedním stiskem.
//
//  Ovládání v brýlích:
//   spoušť = těžit (v Přežití držet), boční tlačítko (grip) = položit blok,
//   A / X = další / předchozí blok, paleta bloků je u levé ruky.
//   Uvnitř světa: levá páčka chůze, pravá páčka do stran otáčení,
//   pravá páčka nahoru skok. Na schod vysoký jeden blok se vyleze samo.
//  Ovládání na PC:
//   stavebnice: levé tlačítko = těžit (v Přežití držet), pravé = položit,
//   1–9 = výběr bloku, táhnutím myši se otáčí pohled.
//   uvnitř světa: myš = rozhlížení, WASD = chůze, mezerník = skok, Shift = běh,
//   E nebo Esc = pustit myš a klikat na paletu (batoh, výroba, zpět ke stolu).
//
//  Dílna (kostkov-dilna.js): děti si na PC samy navrhnou bloky, kytky, druhy
//  stromů, postavičky (kostkov-postavy.js) a pravidla (gravitace, skok…).
//
//  Stavby i návrhy se ukládají v prohlížeči (na každém počítači a brýlích zvlášť).
// =====================================================================
import * as THREE from 'three';
import { vytvorTlacitko, vytvorPanel, pozadiPanelu, zaobleny, stitek } from '../ui.js';
import { vychoziDilna, otevriDilnu, bunkyStromu, prumernaBarva, SILA_UROVNE, opravDilnu } from './kostkov-dilna.js';
import { vytvorSit, ZPRAVY, VELIKOST_SVETA } from './kostkov-sit.js';
import { vytvorPostavy, sestavPostavu } from './kostkov-postavy.js';
import * as zvuky from './kostkov-zvuky.js';
import { vytvorRozhrani } from './kostkov-rozhrani.js';
import { blokyObvodu, tezbaObvodu, receptyObvodu, kresliDlazdiceObvodu, vytvorObvody, jeObvod, jeHradlo, typHradla, hradlo, bezStavu,
  PALETA_OBVODU, VYP, VYP_ZAP, TLAC, TLAC_ZAP, MIKRO } from './kostkov-obvody.js';
import { vytvorMikro } from './kostkov-mikro.js';
import { otevriEditor } from './kostkov-programy.js';
import { OBJEVY, VEKY, vekObjevu, ukazKartu, ukazKnihu, vytvorKartuVR } from './kostkov-objevy.js';
import { ukazTruhlu } from './kostkov-truhla.js';
import { ukazSestavu, vytvorSestavuVR } from './kostkov-vyroba.js';
import { sestavy } from './kostkov-vyroba-data.js';
import { ukazTrh } from './kostkov-trh.js';
import { ukazUkoly } from './kostkov-ukoly.js';

const NX = VELIKOST_SVETA, NZ = VELIKOST_SVETA, NY = 40, CH = 16, NCX = NX / CH, NCZ = NZ / CH, MORE = 9;
const KLIC = 'vr-skola-kostkov-v1';
const VERZE_PREZITI = 2;
const VERZE_HRY = '3.3 · 17. 12. 2026';   // zvyšovat při každém nahrání na web (je vidět v Nastavení a u stolu)   // 2 = Přežití od doby ledové; starší uložené hry začnou Přežití znovu (stavby zůstanou)
const PLOCHA = NX * NZ / 4096;                             // kolikrát je svět větší než původní 64 × 64
const STUL = { y: 0.78, z: -0.9, meritko: 1.2 / NX };   // stůl se světem širokým 1,2 m
const OTOCENI = Math.PI / 6;                               // gravitaci, skok a rychlost nastavují děti v Dílně (Pravidla)
let SIRKA = 0.3, VYSKA = 1.6;                               // hráč v blocích (1 blok = 1 m); mění se podle velikosti „Moje postava“

// ---------- bloky ----------
const A = 0, TRAVA = 1, HLINA = 2, KAMEN = 3, PISEK = 4, KMEN = 5, LISTI = 6, PRKNA = 7, CIHLY = 8, SKLO = 9, VODA = 10, PODLOZI = 11;
const UHLI_RUDA = 12, ZELEZO_RUDA = 13, PEC = 14, POCHODEN = 15, POSTEL = 16, TRUHLARNA = 17;
const POLE = 18, PLOT = 19, OBILI0 = 140, OBILI_ZRALE = 143;   // statek: zorané pole, plot a obilí ve 4 fázích růstu
const LISTI_JABLKA = 144, LISTI_HRUSKY = 145, LISTI_SVESTKY = 146, ZEBRIK = 147;   // ovocné stromy a žebřík
const MED_RUDA = 148, CIN_RUDA = 149, VYSOKA_PEC = 196, OHNISTE = 197;              // cesta věků
const SNIH_TRAVA = 198, OHEN_HORI = 199, OHEN = 200, TRUHLA = 201, SKLAD = 202;
const POSTEL_HLAVA = 203, SNIH_VRSTVA = 204, SNIH_BLOK = 205;
const SNIH_VRSTVA2 = 231, SNIH_VRSTVA3 = 232;
const jeLed = (id) => id === LED || id === LED_TENKY;
const BALVAN = 234, KLADKA = 235, PULBLOK = 236, SLUNECNI_HODINY = 237, CLANEK = 238, MLYN = 239, PRAMEN = 240, HLINA_PUL = 241, LED_TENKY = 242, HROMOSVOD = 243;   // fyzika: páka, kladka, šikmá plocha, slunce, článek                                     // sníh přibývá: tenká vrstva → třetina → dvě třetiny bloku
const VRSTVY_SNEHU = [SNIH_VRSTVA, SNIH_VRSTVA2, SNIH_VRSTVA3];
const jeSnih = (id) => id === SNIH_VRSTVA || id === SNIH_VRSTVA2 || id === SNIH_VRSTVA3;
const LED = 206, HRANICE = 207, SPALEK = 208, KOZLIK = 209;
const KOVADLINA = 216, CEDULE = 217, TRZISTE = 218, VODNI_KOLO = 219, KOLEJ = 220;
const HERMANEK = 226, JITROCEL = 227, MATA = 228, VCELI_UL = 229, UL = 230;   // léčivé byliny, divoký a postavený úl
const KOMIN = 221, ZELEZITA_PUDA = 222, MEDENKA = 223, CINOVY_STERK = 224, UHELNY_VYCHOZ = 225;   // komín; ložiska rud prozradí zbarvená půda   // kovárna, písmo, obchod, vodní kolo, železnice
const KRAPNIK_STROP = 210, KRAPNIK_DNO = 211, MALBA_MAMUT = 212, MALBA_SOB = 213, MALBA_KUN = 214, MALBA_RUKA = 215;   // jeskyně: krápníky, malby   // led na vodě, hranice dřeva, štípací špalek, pilařský kozlík                    // postel na dva bloky, sníh    // doba ledová: sníh, hořící ohniště, požár, truhla, sklad kmene
// t = [horní, boční, spodní] dlaždice v atlasu, barva = proužek na tlačítku
const BL = {
  [TRAVA]:   { n: 'Tráva',   t: [0, 1, 2],    pevny: 1, barva: '#62a043' },
  [HLINA]:   { n: 'Hlína',   t: [2, 2, 2],    pevny: 1, barva: '#7e5a3c' },
  [KAMEN]:   { n: 'Kámen',   t: [3, 3, 3],    pevny: 1, barva: '#8a8a90' },
  [PISEK]:   { n: 'Písek',   t: [4, 4, 4],    pevny: 1, barva: '#ddcd96' },
  [KMEN]:    { n: 'Kmen',    t: [6, 5, 6],    pevny: 1, barva: '#684e30' },
  [LISTI]:   { n: 'Listí',   t: [7, 7, 7],    pevny: 1, barva: '#3e7632' },
  [PRKNA]:   { n: 'Prkna',   t: [8, 8, 8],    pevny: 1, barva: '#ba9058' },
  [CIHLY]:   { n: 'Cihly',   t: [9, 9, 9],    pevny: 1, barva: '#9e4a3a' },
  [SKLO]:    { n: 'Sklo',    t: [10, 10, 10], pevny: 1, pruhl: 1, barva: '#c8e6f0' },
  [VODA]:    { n: 'Voda',    t: [11, 11, 11], pevny: 0, pruhl: 1, barva: '#3470c4' },
  [PODLOZI]: { n: 'Podloží', t: [12, 12, 12], pevny: 1, barva: '#444' },
  [UHLI_RUDA]:   { n: 'Uhelná ruda',  t: [13, 13, 13],    pevny: 1, barva: '#3a3a3e' },
  [ZELEZO_RUDA]: { n: 'Železná ruda', t: [14, 14, 14],    pevny: 1, barva: '#b08a6a' },
  [PEC]:         { n: 'Pec',          t: [113, 112, 113], pevny: 1, barva: '#6a6a70' },
  [POCHODEN]:    { n: 'Pochodeň',     t: [116, 116, 116], pevny: 0, kytka: 1, sviti: 1, barva: '#ffb030' },
  [POSTEL]:      { n: 'Postel',       t: [170, 115, 8],   pevny: 1, vyska: 0.56, barva: '#c03838' },   // nohy postele (hlava je POSTEL_HLAVA)
  [TRUHLARNA]:   { n: 'Truhlárna',    t: [117, 118, 8],   pevny: 1, barva: '#a8742f' },
  [POLE]:        { n: 'Pole',         t: [119, 2, 2],     pevny: 1, barva: '#5a3c22' },
  [PLOT]:        { n: 'Plot',         t: [124, 124, 124], pevny: 1, pruhl: 1, barva: '#a07848' },
  [OBILI0]:      { n: 'Obilí – klíček',  t: [120, 120, 120], pevny: 0, kytka: 1, barva: '#5aa040' },
  [OBILI0 + 1]:  { n: 'Obilí – roste',   t: [121, 121, 121], pevny: 0, kytka: 1, barva: '#6ab040' },
  [OBILI0 + 2]:  { n: 'Obilí – skoro',   t: [122, 122, 122], pevny: 0, kytka: 1, barva: '#9ab840' },
  [OBILI_ZRALE]: { n: 'Zralé obilí',     t: [123, 123, 123], pevny: 0, kytka: 1, barva: '#e0c050' },
  [LISTI_JABLKA]:  { n: 'Listí s jablky',  t: [125, 125, 125], pevny: 1, barva: '#d83a2a' },
  [LISTI_HRUSKY]:  { n: 'Listí s hruškami', t: [126, 126, 126], pevny: 1, barva: '#c8d040' },
  [LISTI_SVESTKY]: { n: 'Listí se švestkami', t: [127, 127, 127], pevny: 1, barva: '#5a3a8a' },
  [ZEBRIK]:        { n: 'Žebřík',          t: [156, 156, 156], pevny: 0, pruhl: 1, barva: '#9a6a3a' },
  [MED_RUDA]:      { n: 'Měděná ruda',     t: [157, 157, 157], pevny: 1, barva: '#3a9a7a' },
  [CIN_RUDA]:      { n: 'Cínová ruda',     t: [158, 158, 158], pevny: 1, barva: '#c8ccd4' },
  [VYSOKA_PEC]:    { n: 'Vysoká pec',      t: [160, 159, 113], pevny: 1, barva: '#8a4a3a' },
  [OHNISTE]:       { n: 'Ohniště',         t: [164, 164, 164], pevny: 0, kytka: 1, barva: '#6a4a3a' },
  [OHEN_HORI]:     { n: 'Hořící ohniště',  t: [161, 161, 161], pevny: 0, kytka: 1, sviti: 1, barva: '#ff8a1e' },
  [OHEN]:          { n: 'Oheň',            t: [165, 165, 165], pevny: 0, kytka: 1, sviti: 1, barva: '#ff6a1e' },
  [TRUHLA]:        { n: 'Truhla',          t: [167, 166, 8],   pevny: 1, barva: '#9a6a3a' },
  [SKLAD]:         { n: 'Sklad kmene',     t: [169, 168, 8],   pevny: 1, barva: '#a07448' },
  [POSTEL_HLAVA]:  { n: 'Postel',          t: [114, 115, 8],   pevny: 1, vyska: 0.56, barva: '#c03838' },
  [SNIH_VRSTVA]:   { n: 'Sníh',            t: [162, 162, 162], pevny: 0, vyska: 0.15, barva: '#f0f6fa' },
  [SNIH_VRSTVA2]:  { n: 'Hlubší sníh',     t: [162, 162, 162], pevny: 0, vyska: 0.35, barva: '#f0f6fa' },
  [SNIH_VRSTVA3]:  { n: 'Hluboký sníh',    t: [162, 162, 162], pevny: 0, vyska: 0.62, barva: '#f0f6fa' },
  [BALVAN]:        { n: 'Balvan',          t: [205, 205, 205], pevny: 1, barva: '#7a7a82' },
  [KLADKA]:        { n: 'Kladka',          t: [206, 207, 206], pevny: 1, barva: '#8a6a3a' },
  [PULBLOK]:       { n: 'Půlblok (rampa)', t: [8, 8, 8],       pevny: 1, vyska: 0.5, barva: '#ba9058' },
  [SLUNECNI_HODINY]: { n: 'Sluneční hodiny', t: [208, 3, 3],   pevny: 1, vyska: 0.3, barva: '#a8a8b0' },
  [HLINA_PUL]:     { n: 'Hlína ½',         t: [2, 2, 2],       pevny: 1, vyska: 0.5, barva: '#7e5a3c' },
  [HROMOSVOD]:     { n: 'Hromosvod',       t: [191, 191, 191], pevny: 1, barva: '#b87333' },
  [PRAMEN]:        { n: 'Pramen',          t: [3, 3, 3],       pevny: 1, barva: '#5f87b0' },
  [MLYN]:          { n: 'Větrný mlýn',     t: [190, 189, 8],   pevny: 1, barva: '#c8b890' },
  [CLANEK]:        { n: 'Ovocný článek',   t: [209, 209, 209], pevny: 1, vyska: 0.6, barva: '#d8783a', obvod: 1 },
  [SNIH_BLOK]:     { n: 'Blok sněhu',      t: [162, 162, 162], pevny: 1, barva: '#e8f0f4' },
  [SNIH_TRAVA]:    { n: 'Zasněžená tráva', t: [162, 163, 2],   pevny: 1, barva: '#e8f0f4' },
  [LED]:           { n: 'Led',             t: [171, 171, 171], pevny: 1, pruhl: 1, barva: '#bfe4f4' },
  [LED_TENKY]:     { n: 'Tenký led',       t: [171, 171, 171], pevny: 1, pruhl: 1, vyska: 0.9, barva: '#d8f0fa' },
  [HRANICE]:       { n: 'Hranice dřeva',   t: [173, 172, 173], pevny: 1, barva: '#8a5a30' },
  [SPALEK]:        { n: 'Štípací špalek',  t: [174, 175, 6],   pevny: 1, vyska: 0.6, barva: '#7a5530' },
  [KOZLIK]:        { n: 'Pilařský kozlík', t: [176, 177, 8],   pevny: 1, barva: '#a8743a' },
  [KRAPNIK_STROP]: { n: 'Krápník (stalaktit)', t: [178, 178, 178], pevny: 0, kytka: 1, barva: '#d8cbb0' },
  [KRAPNIK_DNO]:   { n: 'Krápník (stalagmit)', t: [179, 179, 179], pevny: 0, kytka: 1, barva: '#d8cbb0' },
  [MALBA_MAMUT]:   { n: 'Malba mamuta',    t: [3, 180, 3],     pevny: 1, barva: '#a83a1a' },
  [MALBA_SOB]:     { n: 'Malba soba',      t: [3, 181, 3],     pevny: 1, barva: '#a83a1a' },
  [MALBA_KUN]:     { n: 'Malba koně',      t: [3, 182, 3],     pevny: 1, barva: '#a83a1a' },
  [MALBA_RUKA]:    { n: 'Otisk ruky',      t: [3, 183, 3],     pevny: 1, barva: '#a83a1a' },
  [KOVADLINA]:     { n: 'Kovadlina',       t: [184, 185, 3],   pevny: 1, barva: '#5a5a64' },
  [CEDULE]:        { n: 'Cedule',          t: [186, 186, 186], pevny: 0, kytka: 1, barva: '#a8743a' },
  [TRZISTE]:       { n: 'Tržiště',         t: [187, 188, 8],   pevny: 1, barva: '#c04a3a' },
  [VODNI_KOLO]:    { n: 'Vodní kolo',      t: [190, 189, 8],   pevny: 1, barva: '#7a5530' },
  [KOLEJ]:         { n: 'Koleje',          t: [191, 8, 8],     pevny: 0, vyska: 0.12, barva: '#6a6a70' },
  [KOMIN]:         { n: 'Komín',           t: [193, 192, 192], pevny: 1, barva: '#8a4a3a' },
  [ZELEZITA_PUDA]: { n: 'Železitá (rezavá) půda', t: [194, 194, 2], pevny: 1, barva: '#b0502a' },
  [MEDENKA]:       { n: 'Skála s měděnkou', t: [195, 195, 3],  pevny: 1, barva: '#3aa07a' },
  [CINOVY_STERK]:  { n: 'Cínový štěrk',    t: [196, 196, 4],   pevny: 1, barva: '#d8dce4' },
  [UHELNY_VYCHOZ]: { n: 'Uhelný výchoz',   t: [197, 197, 2],   pevny: 1, barva: '#2a2a2e' },
  [HERMANEK]:      { n: 'Heřmánek',        t: [198, 198, 198], pevny: 0, kytka: 1, barva: '#f0f0d8' },
  [JITROCEL]:      { n: 'Jitrocel',        t: [199, 199, 199], pevny: 0, kytka: 1, barva: '#4a8a3a' },
  [MATA]:          { n: 'Máta',            t: [200, 200, 200], pevny: 0, kytka: 1, barva: '#5ab86a' },
  [VCELI_UL]:      { n: 'Divoký včelí úl', t: [202, 201, 202], pevny: 1, barva: '#c8a040' },
  [UL]:            { n: 'Včelí úl',        t: [203, 204, 8],   pevny: 1, barva: '#d8b050' },
};
Object.assign(BL, blokyObvodu());               // logické obvody a Mikrokostka (kostkov-obvody.js)
// dlaždice 112–116 jsou kresby pece, postele a pochodně (posledního řádku atlasu se Dílna nedotkne)
const PRVNI_REZERVOVANA = 112;
const PALETA = [TRAVA, HLINA, KAMEN, PISEK, KMEN, LISTI, PRKNA, CIHLY, SKLO, UHLI_RUDA, ZELEZO_RUDA, TRUHLARNA, PEC, POCHODEN, POSTEL, POLE, PLOT, OBILI_ZRALE, ZEBRIK, LISTI_JABLKA, MED_RUDA, CIN_RUDA, OHNISTE, OHEN_HORI, TRUHLA, SKLAD, SNIH_TRAVA, SNIH_VRSTVA, SNIH_BLOK, VYSOKA_PEC, LED, HRANICE, SPALEK, KOZLIK, KRAPNIK_STROP, KRAPNIK_DNO, MALBA_MAMUT, MALBA_SOB, MALBA_KUN, MALBA_RUKA, KOVADLINA, CEDULE, TRZISTE, VODNI_KOLO, KOLEJ, KOMIN, ZELEZITA_PUDA, MEDENKA, CINOVY_STERK, UHELNY_VYCHOZ, HERMANEK, JITROCEL, MATA, VCELI_UL, UL, BALVAN, KLADKA, PULBLOK, SLUNECNI_HODINY, CLANEK, MLYN, HLINA_PUL, LED_TENKY, HROMOSVOD, ...PALETA_OBVODU];   // + vlastní bloky, kytky a sazenice z Dílny

// ---------- režim Přežití: nástroje, těžba a výroba ----------
// Na začátku je batoh prázdný. Rukou jde vytěžit dřevo, z něj se vyrobí
// prkna, klacky a dřevěné nástroje, krumpáčem pak kámen a kamenné nástroje.
const KLACKY = 'klacky';
const NASTROJE = {   // sila = kolikrát rychleji než ruka
  drevKrumpac: { n: 'Kamenný krumpáč', druh: 'krumpac', sila: 2.5 },
  drevSekera:  { n: 'Kamenná sekera',  druh: 'sekera',  sila: 2.5 },
  drevLopata:  { n: 'Kamenná lopata',  druh: 'lopata',  sila: 2.5 },
  kamKrumpac:  { n: 'Bronzový krumpáč', druh: 'krumpac', sila: 5 },
  kamSekera:   { n: 'Bronzová sekera',  druh: 'sekera',  sila: 5 },
  kamLopata:   { n: 'Bronzová lopata',  druh: 'lopata',  sila: 5 },
  zelKrumpac:  { n: 'Ocelový krumpáč', druh: 'krumpac', sila: 8 },
  zelSekera:   { n: 'Ocelová sekera',  druh: 'sekera',  sila: 8 },
  zelLopata:   { n: 'Ocelová lopata',  druh: 'lopata',  sila: 8 },
  drevMotyka:  { n: 'Kamenná motyka',  druh: 'motyka',  sila: 2.5 },
  kamMotyka:   { n: 'Bronzová motyka',  druh: 'motyka',  sila: 5 },
  zelMotyka:   { n: 'Ocelová motyka',  druh: 'motyka',  sila: 8 },
};
const UHLI = 'uhli', ZELEZO = 'zelezo';
// statek: jídlo a věci od zvířat
const SEMINKA = 'seminka', OBILI = 'obili', JABLKO = 'jablko', CHLEB = 'chleb', VEJCE = 'vejce', SMAZENE = 'smazeneVejce',
  MLEKO = 'mleko', VLNA = 'vlna', BUCHTA = 'buchta', HRUSKA = 'hruska', SVESTKA = 'svestka';
const PAZOUREK = 'pazourek', MED = 'med', CIN = 'cin', BRONZ = 'bronz', OCEL = 'ocel';   // cesta věků
// doba ledová: lov, oheň, oblečení
const MASO = 'maso', PECENE = 'peceneMaso', KOZESINA = 'kozesina', KOST = 'kost', OSTEP = 'ostep', KRESADLO = 'kresadlo',
  JEHLA = 'jehla', ODEV = 'odev', VAK = 'vak';
const SNIH = 'snih', CEPICE = 'cepice', BOTY = 'boty';
// dřevo podle doby (polena, pily) a zima (brusle, sáně)
const POLENO = 'poleno', BRUSLE = 'brusle', SANE = 'sane', PILA = 'pila', OCEL_PILA = 'ocelPila';
// ryby, uzené a zkažené jídlo
// hrnčířství, voda a loďky
// kolo, obchod, pára a motory
const PAKA = 'paka', KLESTE = 'kleste', TEPLOMER = 'teplomer', KOMPAS = 'kompas', POLENO_SUCHE = 'polenoSuche';   // fyzika
const MED_JIDLO = 'medJidlo', VOSK = 'vosk', CAJ_HERMANEK = 'cajHermanek', CAJ_MATA = 'cajMata';   // včely a čaje
const KOLO = 'kolo', VUZ = 'vuz', MINCE = 'mince', LOKOMOTIVA = 'lokomotiva', MOTOR = 'motor', KAROSERIE = 'karoserie', KOLA_AUTA = 'kolaAuta', AUTO = 'auto', LIH = 'lih';
const LAHEV = 'lahev', LAHEV_CISTA = 'lahevCista', KBELIK = 'kbelik', KBELIK_VODA = 'kbelikVoda', DZBAN = 'dzban', DZBAN_VODA = 'dzbanVoda';   // nádoby na vodu
const SUROVY_HRNEC = 'surovyHrnec', HRNEC = 'hrnec', HRNEC_VODA = 'hrnecVoda', HRNEC_CISTA = 'hrnecCista', POLEVKA = 'polevka', VOR = 'vor', CLUN = 'clun';
const RYBA = 'ryba', PECENA_RYBA = 'pecenaRyba', UZENE = 'uzeneMaso', UZENA_RYBA = 'uzenaRyba', ZKAZENE = 'zkazene', UDICE = 'udice';
const JEDINE = new Set([OSTEP, KRESADLO, JEHLA, ODEV, VAK, CEPICE, BOTY, BRUSLE, SANE, PILA, OCEL_PILA, UDICE, VOR, CLUN, VUZ, LOKOMOTIVA, AUTO, MOTOR, KAROSERIE, KOLA_AUTA, 'paka', 'kleste', 'teplomer', 'kompas']);
// oblečení: kam se obléká a kolik °C přidá (vak na zádech zvětší batoh)
const OBLECENI = { [CEPICE]: 'hlava', [ODEV]: 'telo', [BOTY]: 'nohy', [VAK]: 'zada', [BRUSLE]: 'brusle' };
const HREJE = { [CEPICE]: 4, [ODEV]: 8, [BOTY]: 4 };
// roční období: 10 minut každé (rok ≈ jedna hodina); posun teploty [doba ledová, potom] a růst obilí
const OBDOBI = ['jaro', 'leto', 'podzim', 'zima'], NAZVY_OBDOBI = { jaro: 'Jaro', leto: 'Léto', podzim: 'Podzim', zima: 'Zima' };
const DELKA_OBDOBI = 600000;
const POSUN_TEPLOTY = { jaro: [0, -4], leto: [6, 6], podzim: [-2, -4], zima: [-6, -16] };
const RUST_V_OBDOBI = { jaro: 1, leto: 1.5, podzim: 0.5, zima: 0 };
const MISTA_NA_SOBE = [['hlava', 'Hlava'], ['telo', 'Tělo'], ['nohy', 'Nohy'], ['zada', 'Záda'], ['brusle', 'Brusle']];
// jak dobře materiál izoluje (1 = výborně, dřevo); kámen a cihly vedou teplo víc, sklo nejvíc
const IZOLACE = { 221: 0.4, 212: 0.4, 213: 0.4, 214: 0.4, 215: 0.4, 206: 0.6, 207: 1, 208: 1, 209: 1, 205: 0.85, 203: 1, 7: 1, 5: 0.95, 201: 1, 202: 1, 2: 0.7, 1: 0.7, 198: 0.85, 4: 0.6, 3: 0.4, 8: 0.45, 9: 0.15, 6: 0.5, 196: 0.4 };          // má se jen jeden kus (jako nástroj)
const PALIVO = { klacky: 30, 7: 45, 5: 120, uhli: 240, 6: 10, poleno: 75, polenoSuche: 110 };   // kolik sekund hoří: klacky, prkna, kmen, uhlí, listí, poleno
const DO_HRANICE = new Set(['poleno', 'polenoSuche', KLACKY, KMEN]);                        // co se skládá do hranice dřeva
const JIDLO = { [JABLKO]: 2, [CHLEB]: 5, [SMAZENE]: 4, [MLEKO]: 3, [BUCHTA]: 8, [HRUSKA]: 2, [SVESTKA]: 1, [MASO]: 1, [PECENE]: 6,
  [RYBA]: 1, [PECENA_RYBA]: 4, [UZENE]: 4, [UZENA_RYBA]: 3, [ZKAZENE]: 1, [POLEVKA]: 7, [MED_JIDLO]: 4 };   // kolik nasytí (z 10)
// co se kazí a jak rychle (1 = syrové maso); uzené a sušené se nekazí
const KAZI_SE = { [MASO]: 1, [RYBA]: 1, [PECENE]: 0.35, [PECENA_RYBA]: 0.35, [MLEKO]: 0.6, [VEJCE]: 0.25 };
const MASITE = new Set([MASO, ZKAZENE, KOST, PECENE, RYBA]);                    // čím se dá krmit vlk
const LISTI_OVOCE = { jablko: LISTI_JABLKA, hruska: LISTI_HRUSKY, svestka: LISTI_SVESTKY };   // druh ovoce → listí s ovocem
const OVOCE_Z_LISTI = { [LISTI_JABLKA]: JABLKO, [LISTI_HRUSKY]: HRUSKA, [LISTI_SVESTKY]: SVESTKA };
const DRUH_OVOCE = { [LISTI_JABLKA]: 'jablko', [LISTI_HRUSKY]: 'hruska', [LISTI_SVESTKY]: 'svestka' };
const KRMIVO = new Set([OBILI, SEMINKA]);                                       // čím se krmí zvířata
const PRODUKT_ZVIRETE = { vejce: VEJCE, mleko: MLEKO, vlna: VLNA };
// tvrdost = kolik sekund trvá rukou, nastroj = co těžbu zrychlí,
// nutny = bez nástroje to nejde, dava = co padne do batohu, sance = [předmět, pravděpodobnost]
const TEZBA = {
  [TRAVA]: { tvrdost: 0.9, nastroj: 'lopata', dava: HLINA, navic: [SEMINKA, 0.25] },
  [HLINA]: { tvrdost: 0.8, nastroj: 'lopata', dava: HLINA },
  [PISEK]: { tvrdost: 0.8, nastroj: 'lopata', dava: PISEK, navic: [PAZOUREK, 0.3] },   // v písku a štěrku u vody se najde pazourek
  [KMEN]:  { tvrdost: 3,   nastroj: 'sekera', dava: KMEN },
  [PRKNA]: { tvrdost: 2.5, nastroj: 'sekera', dava: PRKNA },
  [LISTI]: { tvrdost: 0.35, dava: null, sance: [KLACKY, 0.35], navic: [JABLKO, 0.12] },   // klacky (větvičky) se sbírají z listí
  [KAMEN]: { tvrdost: 6,   nastroj: 'krumpac', nutny: true, dava: KAMEN },
  [CIHLY]: { tvrdost: 7,   nastroj: 'krumpac', nutny: true, dava: CIHLY },
  [SKLO]:  { tvrdost: 0.5, dava: null },
  [UHLI_RUDA]:   { tvrdost: 5, nastroj: 'krumpac', nutny: true, dava: UHLI },
  [ZELEZO_RUDA]: { tvrdost: 7, nastroj: 'krumpac', nutny: true, uroven: 5, dava: ZELEZO_RUDA },   // jen kamenným a lepším
  [PEC]:         { tvrdost: 5, nastroj: 'krumpac', nutny: true, dava: PEC },
  [POCHODEN]:    { tvrdost: 0.1, dava: POCHODEN },
  [POSTEL]:      { tvrdost: 1.2, nastroj: 'sekera', dava: POSTEL },
  [TRUHLARNA]:   { tvrdost: 2.5, nastroj: 'sekera', dava: TRUHLARNA },
  [POLE]:        { tvrdost: 0.8, nastroj: 'lopata', dava: HLINA },
  [PLOT]:        { tvrdost: 1.5, nastroj: 'sekera', dava: PLOT },
  [OBILI0]:      { tvrdost: 0.1, dava: SEMINKA },
  [OBILI0 + 1]:  { tvrdost: 0.1, dava: SEMINKA },
  [OBILI0 + 2]:  { tvrdost: 0.1, dava: SEMINKA },
  [OBILI_ZRALE]: { tvrdost: 0.1, dava: OBILI, navic: [SEMINKA, 1], navicKolik: 2 },
  [LISTI_JABLKA]:  { tvrdost: 0.35, dava: JABLKO },
  [LISTI_HRUSKY]:  { tvrdost: 0.35, dava: HRUSKA },
  [LISTI_SVESTKY]: { tvrdost: 0.35, dava: SVESTKA },
  [ZEBRIK]:        { tvrdost: 0.6, nastroj: 'sekera', dava: ZEBRIK },
  [MED_RUDA]:      { tvrdost: 5, nastroj: 'krumpac', nutny: true, dava: MED_RUDA },
  [CIN_RUDA]:      { tvrdost: 5, nastroj: 'krumpac', nutny: true, dava: CIN_RUDA },
  [VYSOKA_PEC]:    { tvrdost: 6, nastroj: 'krumpac', nutny: true, dava: VYSOKA_PEC },
  [OHNISTE]:       { tvrdost: 0.5, dava: OHNISTE },
  [OHEN_HORI]:     { tvrdost: 0.5, dava: OHNISTE },
  [OHEN]:          { tvrdost: 0.1, dava: null },
  [TRUHLA]:        { tvrdost: 2, nastroj: 'sekera', dava: TRUHLA },
  [SKLAD]:         { tvrdost: 2.5, nastroj: 'sekera', dava: SKLAD },
  [POSTEL_HLAVA]:  { tvrdost: 1.2, nastroj: 'sekera', dava: POSTEL },
  [SNIH_VRSTVA]:   { tvrdost: 0.25, nastroj: 'lopata', dava: 'snih' },
  [BALVAN]:        { tvrdost: 4, nastroj: 'krumpac', dava: KAMEN, navic: [KAMEN, 1], navicKolik: 3 },
  [KLADKA]:        { tvrdost: 1.5, nastroj: 'sekera', dava: KLADKA },
  [PULBLOK]:       { tvrdost: 1.2, nastroj: 'sekera', dava: PULBLOK },
  [SLUNECNI_HODINY]: { tvrdost: 2, nastroj: 'krumpac', dava: SLUNECNI_HODINY },
  [CLANEK]:        { tvrdost: 0.5, dava: CLANEK },
  [MLYN]:          { tvrdost: 2, nastroj: 'sekera', dava: MLYN },
  [HLINA_PUL]:     { tvrdost: 0.5, nastroj: 'lopata', dava: HLINA },
  [HROMOSVOD]:     { tvrdost: 1.5, nastroj: 'krumpac', dava: HROMOSVOD },
  [PRAMEN]:        { tvrdost: 3, nastroj: 'krumpac', dava: KAMEN },
  [SNIH_VRSTVA2]:  { tvrdost: 0.35, nastroj: 'lopata', dava: 'snih', navic: ['snih', 1], navicKolik: 1 },
  [SNIH_VRSTVA3]:  { tvrdost: 0.45, nastroj: 'lopata', dava: 'snih', navic: ['snih', 1], navicKolik: 2 },
  [SNIH_BLOK]:     { tvrdost: 0.5, nastroj: 'lopata', dava: SNIH_BLOK },
  [SNIH_TRAVA]:    { tvrdost: 1, nastroj: 'lopata', dava: HLINA, navic: [SEMINKA, 0.1] },
  [LED]:           { tvrdost: 1.4, nastroj: 'krumpac', dava: LED },
  [LED_TENKY]:     { tvrdost: 0.4, dava: LED },
  [HRANICE]:       { tvrdost: 2, nastroj: 'sekera', dava: HRANICE },
  [SPALEK]:        { tvrdost: 2, nastroj: 'sekera', dava: SPALEK },
  [KOZLIK]:        { tvrdost: 2, nastroj: 'sekera', dava: KOZLIK },
  [KRAPNIK_STROP]: { tvrdost: 3, nastroj: 'krumpac', nutny: true, dava: null },
  [KRAPNIK_DNO]:   { tvrdost: 3, nastroj: 'krumpac', nutny: true, dava: null },
  [MALBA_MAMUT]:   { tvrdost: 6, nastroj: 'krumpac', nutny: true, dava: MALBA_MAMUT },
  [MALBA_SOB]:     { tvrdost: 6, nastroj: 'krumpac', nutny: true, dava: MALBA_SOB },
  [MALBA_KUN]:     { tvrdost: 6, nastroj: 'krumpac', nutny: true, dava: MALBA_KUN },
  [MALBA_RUKA]:    { tvrdost: 6, nastroj: 'krumpac', nutny: true, dava: MALBA_RUKA },
  [KOVADLINA]:     { tvrdost: 4, nastroj: 'krumpac', nutny: true, dava: KOVADLINA },
  [CEDULE]:        { tvrdost: 0.5, nastroj: 'sekera', dava: CEDULE },
  [TRZISTE]:       { tvrdost: 2, nastroj: 'sekera', dava: TRZISTE },
  [VODNI_KOLO]:    { tvrdost: 2, nastroj: 'sekera', dava: VODNI_KOLO },
  [KOLEJ]:         { tvrdost: 1, nastroj: 'krumpac', dava: KOLEJ },
  [KOMIN]:         { tvrdost: 4, nastroj: 'krumpac', nutny: true, dava: KOMIN },
  [ZELEZITA_PUDA]: { tvrdost: 0.9, nastroj: 'lopata', dava: HLINA },
  [MEDENKA]:       { tvrdost: 5, nastroj: 'krumpac', nutny: true, dava: KAMEN, navic: [MED_RUDA, 0.35] },
  [CINOVY_STERK]:  { tvrdost: 0.9, nastroj: 'lopata', dava: PISEK, navic: [CIN_RUDA, 0.3] },
  [UHELNY_VYCHOZ]: { tvrdost: 0.9, nastroj: 'lopata', dava: HLINA, navic: [UHLI, 0.5] },
  [HERMANEK]:      { tvrdost: 0.1, dava: HERMANEK },
  [JITROCEL]:      { tvrdost: 0.1, dava: JITROCEL },
  [MATA]:          { tvrdost: 0.1, dava: MATA },
  [VCELI_UL]:      { tvrdost: 1, nastroj: 'sekera', dava: VOSK },
  [UL]:            { tvrdost: 2, nastroj: 'sekera', dava: UL },
};
Object.assign(TEZBA, tezbaObvodu());
// kde = kde se recept vyrábí: 'ruka' (v batohu), 'truhlarna', 'pec'
// kde = kde se recept vyrábí: 'ruka' (v batohu), 'truhlarna', 'ohniste', 'pec' (tavicí), 'vysokapec'
// objev = co je potřeba nejdřív objevit (karta objevu s otázkou ze školy, viz kostkov-objevy.js)
const RECEPTY = [
  // doba kamenná
  // dřevo: z kmene se na špalku naštípají polena a (klíny) prkna; pila přijde až s kovem
  { n: 'Štípací špalek',   dava: [SPALEK, 1],       potreba: [[KMEN, 1]], nastroj: 'sekera', kde: 'ruka', objev: 'pazourek' },
  { n: 'Polena ×4',        dava: [POLENO, 4],       potreba: [[KMEN, 1]], nastroj: 'sekera', kde: 'spalek', objev: 'pazourek' },
  { n: 'Štípaná prkna ×2', dava: [PRKNA, 2],        potreba: [[KMEN, 1]], nutne: [PAZOUREK], nastroj: 'sekera', kde: 'spalek', objev: 'pazourek' },
  { n: 'Třísky a klacky ×3', dava: [KLACKY, 3],     potreba: [[POLENO, 1]], nastroj: 'sekera', kde: 'spalek', objev: 'pazourek' },
  { n: 'Hranice dřeva',    dava: [HRANICE, 1],      potreba: [[POLENO, 4], [KLACKY, 2]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Kamenný krumpáč',  dava: ['drevKrumpac', 1], potreba: [[PAZOUREK, 1], [KLACKY, 2]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Kamenná sekera',   dava: ['drevSekera', 1],  potreba: [[PAZOUREK, 1], [KLACKY, 2]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Kamenná lopata',   dava: ['drevLopata', 1],  potreba: [[PAZOUREK, 1], [KLACKY, 1]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Truhlárna',        dava: [TRUHLARNA, 1],    potreba: [[PRKNA, 4]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Ohniště',          dava: [OHNISTE, 1],      potreba: [[KLACKY, 4], [PAZOUREK, 1]], kde: 'ruka', objev: 'ohen' },
  { n: 'Pochodně',         dava: [POCHODEN, 4],     potreba: [[UHLI, 1], [KLACKY, 1]], kde: 'ruka', objev: 'ohen' },
  { n: 'Křesadlo',         dava: [KRESADLO, 1],     potreba: [[PAZOUREK, 2]], kde: 'ruka', objev: 'ohen' },
  { n: 'Oštěp',            dava: [OSTEP, 1],        potreba: [[KLACKY, 2], [PAZOUREK, 1]], kde: 'ruka', objev: 'lov' },
  { n: 'Pečené maso',      dava: [PECENE, 1],       potreba: [[MASO, 1]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Kostěná jehla',    dava: [JEHLA, 1],        potreba: [[KOST, 1]], kde: 'ruka', objev: 'odev' },
  { n: 'Kožešinový oděv',  dava: [ODEV, 1],         potreba: [[KOZESINA, 4]], nutne: [JEHLA], kde: 'ruka', objev: 'odev' },
  { n: 'Kožený vak',       dava: [VAK, 1],          potreba: [[KOZESINA, 3]], nutne: [JEHLA], kde: 'ruka', objev: 'odev' },
  { n: 'Kožešinová čepice', dava: [CEPICE, 1],       potreba: [[KOZESINA, 1]], nutne: [JEHLA], kde: 'ruka', objev: 'odev' },
  { n: 'Kožešinové boty',  dava: [BOTY, 1],         potreba: [[KOZESINA, 2]], nutne: [JEHLA], kde: 'ruka', objev: 'odev' },
  { n: 'Blok sněhu',       dava: [SNIH_BLOK, 1],    potreba: [[SNIH, 4]], kde: 'ruka' },
  { n: 'Udice',            dava: [UDICE, 1],        potreba: [[KLACKY, 2], [KOST, 1]], kde: 'ruka', objev: 'zima' },
  { n: 'Pečená ryba',      dava: [PECENA_RYBA, 1],  potreba: [[RYBA, 1]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Uzené maso ×2',    dava: [UZENE, 2],        potreba: [[MASO, 2], [POLENO, 1]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Uzená ryba ×2',    dava: [UZENA_RYBA, 2],   potreba: [[RYBA, 2], [POLENO, 1]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Vor',              dava: [VOR, 1],          potreba: [[KMEN, 4], [KLACKY, 4]], kde: 'ruka', objev: 'plavba' },
  { n: 'Vydlabaný člun',   dava: [CLUN, 1],         potreba: [[KMEN, 2]], nastroj: 'sekera', kde: 'spalek', objev: 'plavba' },
  { n: 'Malba mamuta',     dava: [MALBA_MAMUT, 1],  potreba: [[KAMEN, 1], [UHLI, 1], [HLINA, 1]], kde: 'ruka', objev: 'malby' },
  { n: 'Malba soba',       dava: [MALBA_SOB, 1],    potreba: [[KAMEN, 1], [UHLI, 1], [HLINA, 1]], kde: 'ruka', objev: 'malby' },
  { n: 'Malba koně',       dava: [MALBA_KUN, 1],    potreba: [[KAMEN, 1], [UHLI, 1], [HLINA, 1]], kde: 'ruka', objev: 'malby' },
  { n: 'Otisk ruky',       dava: [MALBA_RUKA, 1],   potreba: [[KAMEN, 1], [HLINA, 1]], kde: 'ruka', objev: 'malby' },
  { n: 'Kostěné brusle',   dava: [BRUSLE, 1],       potreba: [[KOST, 2], [KOZESINA, 1]], kde: 'ruka', objev: 'zima' },
  { n: 'Sáně',             dava: [SANE, 1],         potreba: [[PRKNA, 4], [KOST, 2], [KOZESINA, 1]], kde: 'truhlarna', objev: 'zima' },
  { n: 'Heřmánkový čaj',   dava: [CAJ_HERMANEK, 1], potreba: [[HRNEC_CISTA, 1], [HERMANEK, 2]], kde: 'ohniste', objev: 'byliny' },
  { n: 'Mátový čaj',       dava: [CAJ_MATA, 1],     potreba: [[HRNEC_CISTA, 1], [MATA, 2]], kde: 'ohniste', objev: 'byliny' },
  { n: 'Včelí úl',         dava: [UL, 1],           potreba: [[PRKNA, 4], [VOSK, 1]], kde: 'truhlarna', objev: 'vcely' },
  { n: 'Svíčky ×2',        dava: [POCHODEN, 2],     potreba: [[VOSK, 1], [KLACKY, 1]], kde: 'ruka', objev: 'vcely' },
  { n: 'Páka',             dava: [PAKA, 1],         potreba: [[KLACKY, 2], [KAMEN, 1]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Půlbloky ×2',      dava: [PULBLOK, 2],      potreba: [[PRKNA, 1]], kde: 'truhlarna', objev: 'pazourek' },
  { n: 'Sluneční hodiny',  dava: [SLUNECNI_HODINY, 1], potreba: [[KAMEN, 1], [KLACKY, 1]], kde: 'ruka', objev: 'pazourek' },
  { n: 'Kladka',           dava: [KLADKA, 1],       potreba: [[PRKNA, 2], [KLACKY, 2], [KOZESINA, 1]], kde: 'truhlarna', objev: 'kolo' },
  { n: 'Kovářské kleště',  dava: [KLESTE, 1],       potreba: [[BRONZ, 1], [KLACKY, 2]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Teploměr',         dava: [TEPLOMER, 1],     potreba: [[MED, 1], [ZELEZO, 1]], kde: 'kovadlina', objev: 'zelezo' },
  { n: 'Hromosvod',        dava: [HROMOSVOD, 1],    potreba: [[ZELEZO, 2], [MED, 1]], kde: 'kovadlina', objev: 'zelezo' },
  { n: 'Kompas',           dava: [KOMPAS, 1],       potreba: [[ZELEZO, 1], [KAMEN, 1]], kde: 'truhlarna', objev: 'zelezo' },
  { n: 'Větrný mlýn',      dava: [MLYN, 1],         potreba: [[PRKNA, 4], [KOZESINA, 2], [ZELEZO, 1]], kde: 'truhlarna', objev: 'vodnikolo' },
  { n: 'Ovocný článek',    dava: [CLANEK, 1],       potreba: [[MED, 1], [ZELEZO, 1], [JABLKO, 1]], kde: 'truhlarna', objev: 'elektrina' },
  { n: 'Komín ×2',         dava: [KOMIN, 2],        potreba: [[KAMEN, 3], [HLINA, 1]], kde: 'ruka', objev: 'pristresek' },
  { n: 'Truhla',           dava: [TRUHLA, 1],       potreba: [[PRKNA, 8]], kde: 'truhlarna', objev: 'pristresek' },
  { n: 'Sklad kmene',      dava: [SKLAD, 1],        potreba: [[PRKNA, 8], [KOZESINA, 2]], kde: 'truhlarna', objev: 'pristresek' },
  { n: 'Dřevěné uhlí ×2',  dava: [UHLI, 2],         potreba: [[KMEN, 2]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Smažené vejce',    dava: [SMAZENE, 1],      potreba: [[VEJCE, 1]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Chléb',            dava: [CHLEB, 1],        potreba: [[OBILI, 3]], kde: 'ohniste', objev: 'zemedelstvi' },
  { n: 'Kožená láhev',     dava: [LAHEV, 1],        potreba: [[KOZESINA, 1]], nutne: [JEHLA], kde: 'ruka', objev: 'odev' },
  { n: 'Velký hliněný džbán', dava: [DZBAN, 1],     potreba: [[HLINA, 6]], kde: 'ohniste', objev: 'keramika' },
  { n: 'Plechový kbelík',  dava: [KBELIK, 1],       potreba: [[ZELEZO, 2]], kde: 'kovadlina', objev: 'zelezo' },
  { n: 'Syrový hrnec',     dava: [SUROVY_HRNEC, 1], potreba: [[HLINA, 3]], kde: 'ruka', objev: 'keramika' },
  { n: 'Vypálený hrnec',   dava: [HRNEC, 1],        potreba: [[SUROVY_HRNEC, 1], [POLENO, 2]], kde: 'ohniste', objev: 'keramika' },
  { n: 'Převařená voda',   dava: [HRNEC_CISTA, 1],  potreba: [[HRNEC_VODA, 1]], kde: 'ohniste', objev: 'keramika' },
  { n: 'Voda ze sněhu',    dava: [HRNEC_CISTA, 1],  potreba: [[HRNEC, 1], [SNIH, 3]], kde: 'ohniste', objev: 'keramika' },
  { n: 'Polévka',          dava: [POLEVKA, 1],      potreba: [[HRNEC_CISTA, 1], [MASO, 1], [OBILI, 1]], kde: 'ohniste', objev: 'keramika' },
  { n: 'Kamenná motyka',   dava: ['drevMotyka', 1], potreba: [[PAZOUREK, 1], [KLACKY, 2]], kde: 'ruka', objev: 'zemedelstvi' },
  { n: 'Postel',           dava: [POSTEL, 1],       potreba: [[PRKNA, 4], [KLACKY, 1]], kde: 'truhlarna', objev: 'pazourek' },
  { n: 'Vlněná postel',    dava: [POSTEL, 1],       potreba: [[VLNA, 3], [PRKNA, 3]], kde: 'truhlarna', objev: 'pazourek' },
  { n: 'Ploty',            dava: [PLOT, 3],         potreba: [[PRKNA, 2], [KLACKY, 4]], kde: 'truhlarna', objev: 'pazourek' },
  { n: 'Žebříky ×3',       dava: [ZEBRIK, 3],       potreba: [[KLACKY, 6]], kde: 'truhlarna', objev: 'pazourek' },
  // doba bronzová
  { n: 'Tavicí pec',       dava: [PEC, 1],          potreba: [[KAMEN, 8]], kde: 'truhlarna', objev: 'med' },
  { n: 'Měď',              dava: [MED, 1],          potreba: [[MED_RUDA, 1], [UHLI, 1]], kde: 'pec', objev: 'med' },
  { n: 'Cín',              dava: [CIN, 1],          potreba: [[CIN_RUDA, 1], [UHLI, 1]], kde: 'pec', objev: 'bronz' },
  { n: 'Bronz ×4',         dava: [BRONZ, 4],        potreba: [[MED, 3], [CIN, 1]], kde: 'pec', objev: 'bronz' },
  { n: 'Bronzový krumpáč', dava: ['kamKrumpac', 1],  potreba: [[BRONZ, 2], [KLACKY, 2]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Bronzová sekera',  dava: ['kamSekera', 1],   potreba: [[BRONZ, 2], [KLACKY, 2]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Bronzová lopata',  dava: ['kamLopata', 1],   potreba: [[BRONZ, 1], [KLACKY, 2]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Bronzová motyka',  dava: ['kamMotyka', 1],  potreba: [[BRONZ, 1], [KLACKY, 2]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Buchta',           dava: [BUCHTA, 1],       potreba: [[OBILI, 3], [VEJCE, 1], [MLEKO, 1]], kde: 'pec', objev: 'zemedelstvi' },
  { n: 'Bronzová pila',    dava: [PILA, 1],         potreba: [[BRONZ, 2], [KLACKY, 1]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Pilařský kozlík',  dava: [KOZLIK, 1],       potreba: [[PRKNA, 3], [KLACKY, 4]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Řezaná prkna ×4',  dava: [PRKNA, 4],        potreba: [[KMEN, 1]], nutne: [PILA], kde: 'kozlik', objev: 'bronz' },
  { n: 'Klacky ×4',        dava: [KLACKY, 4],       potreba: [[PRKNA, 1]], nutne: [PILA], kde: 'kozlik', objev: 'bronz' },
  // doba železná
  { n: 'Vysoká pec',       dava: [VYSOKA_PEC, 1],   potreba: [[KAMEN, 10], [BRONZ, 2]], kde: 'truhlarna', objev: 'zelezo' },
  { n: 'Železo',           dava: [ZELEZO, 1],       potreba: [[ZELEZO_RUDA, 1], [UHLI, 2]], kde: 'vysokapec', objev: 'zelezo' },
  { n: 'Ocel',             dava: [OCEL, 1],         potreba: [[ZELEZO, 2], [UHLI, 1]], kde: 'vysokapec', objev: 'ocel' },
  { n: 'Ocelový krumpáč',  dava: ['zelKrumpac', 1],  potreba: [[OCEL, 2], [KLACKY, 2]], kde: 'truhlarna', objev: 'ocel' },
  { n: 'Ocelová sekera',   dava: ['zelSekera', 1],   potreba: [[OCEL, 2], [KLACKY, 2]], kde: 'truhlarna', objev: 'ocel' },
  { n: 'Ocelová lopata',   dava: ['zelLopata', 1],   potreba: [[OCEL, 1], [KLACKY, 2]], kde: 'truhlarna', objev: 'ocel' },
  { n: 'Ocelová motyka',   dava: ['zelMotyka', 1],  potreba: [[OCEL, 1], [KLACKY, 2]], kde: 'truhlarna', objev: 'ocel' },
  { n: 'Kovadlina',        dava: [KOVADLINA, 1],    potreba: [[KAMEN, 4], [BRONZ, 1]], kde: 'truhlarna', objev: 'bronz' },
  { n: 'Dřevěné kolo',     dava: [KOLO, 1],         potreba: [[PRKNA, 2], [KLACKY, 1]], kde: 'truhlarna', objev: 'kolo' },
  { n: 'Vůz',              dava: [VUZ, 1],          potreba: [[KOLO, 4], [PRKNA, 6]], kde: 'truhlarna', objev: 'kolo' },
  { n: 'Cedule',           dava: [CEDULE, 1],       potreba: [[PRKNA, 1], [KLACKY, 1], [UHLI, 1]], kde: 'ruka', objev: 'pismo' },
  { n: 'Tržiště',          dava: [TRZISTE, 1],      potreba: [[PRKNA, 4], [KOZESINA, 2]], kde: 'truhlarna', objev: 'obchod' },
  { n: 'Mince ×5',         dava: [MINCE, 5],        potreba: [[BRONZ, 1]], kde: 'kovadlina', kovani: 3, objev: 'obchod' },
  { n: 'Vodní kolo',       dava: [VODNI_KOLO, 1],   potreba: [[PRKNA, 6], [ZELEZO, 2]], kde: 'truhlarna', objev: 'vodnikolo' },
  { n: 'Prkna z vodní pily ×8', dava: [PRKNA, 8],   potreba: [[KMEN, 1]], kde: 'vodnikolo', objev: 'vodnikolo' },
  { n: 'Koleje ×8',        dava: [KOLEJ, 8],        potreba: [[ZELEZO, 2], [PRKNA, 2]], kde: 'kovadlina', kovani: 3, objev: 'para' },
  { n: 'Parní lokomotiva', dava: [LOKOMOTIVA, 1],   potreba: [[OCEL, 4], [ZELEZO, 4], [MED, 2]], kde: 'kovadlina', kovani: 6, objev: 'para' },
  { n: 'Motor',            dava: [MOTOR, 1],        potreba: [[OCEL, 4], [MED, 2]], kde: 'kovadlina', kovani: 6, objev: 'motor' },
  { n: 'Karoserie',        dava: [KAROSERIE, 1],    potreba: [[OCEL, 6], [SKLO, 2]], kde: 'kovadlina', kovani: 5, objev: 'motor' },
  { n: 'Kola auta',        dava: [KOLA_AUTA, 1],    potreba: [[OCEL, 2], [KOZESINA, 2]], kde: 'kovadlina', kovani: 4, objev: 'motor' },
  { n: 'Auto',             dava: [AUTO, 1],         potreba: [[MOTOR, 1], [KAROSERIE, 1], [KOLA_AUTA, 1], [PRKNA, 2]], kde: 'truhlarna', objev: 'motor' },
  { n: 'Líh ×2',           dava: [LIH, 2],          potreba: [[OBILI, 4], [HRNEC_CISTA, 1]], vraci: HRNEC, kde: 'ohniste', objev: 'motor' },
  { n: 'Ocelová pila',     dava: [OCEL_PILA, 1],    potreba: [[OCEL, 2], [KLACKY, 1]], kde: 'truhlarna', objev: 'ocel' },
  { n: 'Řezaná prkna ×6',  dava: [PRKNA, 6],        potreba: [[KMEN, 1]], nutne: [OCEL_PILA], kde: 'kozlik', objev: 'ocel' },
];
// kovové nástroje a pily se kovou na kovadlině
for (const r of RECEPTY) if (/^(Bronzov|Ocelov)/.test(r.n) && r.kde === 'truhlarna') { r.kde = 'kovadlina'; r.kovani = 5; }
// tvary a postupy výroby skládáním (kostkov-vyroba-data.js)
const SESTAVY = sestavy({ KLACKY, PAZOUREK, BRONZ, OCEL, UHLI, KOST, KOZESINA, SNIH, KMEN, POLENO, PRKNA, VLNA, KAMEN, MED_RUDA, CIN_RUDA, HLINA, KOLO, MOTOR, KAROSERIE, KOLA_AUTA, MED, ZELEZO, SKLO, OBILI, VOSK });
// nástroje, které se při výrobě nespotřebují: jak se jmenuje jejich místo a nápověda
const MISTO_NASTROJE = { [JEHLA]: ['nástroj na šití', 'Kůže se sešívá. Čím se šije?'], [PAZOUREK]: ['klíny na štípání', 'Klín musí být tvrdý a ostrý – z kamene, který se štípe.'],
  [PILA]: ['nástroj na řezání', 'Kmen se podél řeže pilou.'], [OCEL_PILA]: ['tenký nástroj na řezání', 'Tenká prkna nařeže jen ocelová pila.'] };
// kdy se objev nabídne: když hráč poprvé získá danou věc
const SPOUSTECE = { [KOZESINA]: 'odev', [PAZOUREK]: 'pazourek', [SEMINKA]: 'zemedelstvi', [MED_RUDA]: 'med', [MED]: 'bronz', [ZELEZO_RUDA]: 'zelezo', [ZELEZO]: 'ocel', [OCEL]: 'para' };
// doba elektřiny: obvody a Mikrokostka (drát je z mědi)
for (const r of receptyObvodu({ KLACKY, KAMEN, UHLI, POCHODEN, ZELEZO })) {
  if (r.dava[0] === 154) r.potreba = [[MED, 1]];
  RECEPTY.push({ ...r, objev: 'elektrina' });
}
for (const r of RECEPTY) if (!r.kde) r.kde = 'truhlarna';      // nástroje
const PORADI_BATOHU = [KMEN, POLENO, PRKNA, KLACKY, UHLI, PILA, OCEL_PILA, BRUSLE, SANE, UDICE, RYBA, PECENA_RYBA, UZENE, UZENA_RYBA, ZKAZENE, SUROVY_HRNEC, HRNEC, HRNEC_VODA, HRNEC_CISTA, LAHEV, LAHEV_CISTA, KBELIK, KBELIK_VODA, DZBAN, DZBAN_VODA, POLEVKA, VOR, CLUN,
  MALBA_MAMUT, MALBA_SOB, MALBA_KUN, MALBA_RUKA, KOLO, VUZ, MINCE, LOKOMOTIVA, MOTOR, KAROSERIE, KOLA_AUTA, AUTO, LIH, KOVADLINA, CEDULE, TRZISTE, VODNI_KOLO, KOLEJ, KOMIN,
  MED_JIDLO, VOSK, CAJ_HERMANEK, CAJ_MATA, HERMANEK, JITROCEL, MATA, UL, PAKA, KLESTE, TEPLOMER, KOMPAS, POLENO_SUCHE, KLADKA, PULBLOK, SLUNECNI_HODINY, CLANEK, MLYN, ZELEZO, ZELEZO_RUDA, POCHODEN, TRUHLARNA, PEC, POSTEL, PAZOUREK, KRESADLO, OSTEP, JEHLA, ODEV, CEPICE, BOTY, VAK, MASO, PECENE, KOZESINA, KOST, SNIH, SNIH_BLOK, LED, TRUHLA, SKLAD, HRANICE, SPALEK, KOZLIK, MED_RUDA, CIN_RUDA, MED, CIN, BRONZ, OCEL, OHNISTE, VYSOKA_PEC, CHLEB, JABLKO, HRUSKA, SVESTKA, SMAZENE, BUCHTA, MLEKO, VEJCE, OBILI, SEMINKA, VLNA, PLOT, ZEBRIK, ...PALETA_OBVODU, HLINA, PISEK, KAMEN, CIHLY, LISTI, SKLO];
const NAZVY_PREDMETU = { [KLACKY]: 'Klacky', [UHLI]: 'Uhlí', [ZELEZO]: 'Železo', [SEMINKA]: 'Semínka', [OBILI]: 'Obilí', [JABLKO]: 'Jablko',
  [CHLEB]: 'Chléb', [VEJCE]: 'Vejce', [SMAZENE]: 'Smažené vejce', [MLEKO]: 'Mléko', [VLNA]: 'Vlna', [BUCHTA]: 'Buchta',
  [HRUSKA]: 'Hruška', [SVESTKA]: 'Švestka', [PAZOUREK]: 'Pazourek', [MED]: 'Měď', [CIN]: 'Cín', [BRONZ]: 'Bronz', [OCEL]: 'Ocel',
  [MASO]: 'Syrové maso', [PECENE]: 'Pečené maso', [KOZESINA]: 'Kožešina', [KOST]: 'Kost', [OSTEP]: 'Oštěp', [KRESADLO]: 'Křesadlo',
  [JEHLA]: 'Kostěná jehla', [ODEV]: 'Kožešinový oděv', [VAK]: 'Kožený vak', [SNIH]: 'Sněhová koule', [CEPICE]: 'Kožešinová čepice', [BOTY]: 'Kožešinové boty',
  [POLENO]: 'Poleno', [BRUSLE]: 'Kostěné brusle', [SANE]: 'Sáně', [PILA]: 'Bronzová pila', [OCEL_PILA]: 'Ocelová pila',
  [RYBA]: 'Syrová ryba', [PECENA_RYBA]: 'Pečená ryba', [UZENE]: 'Uzené maso', [UZENA_RYBA]: 'Uzená ryba', [ZKAZENE]: 'Zkažené jídlo', [UDICE]: 'Udice',
  [SUROVY_HRNEC]: 'Syrový hliněný hrnec', [HRNEC]: 'Hrnec', [HRNEC_VODA]: 'Hrnec s vodou z jezera', [HRNEC_CISTA]: 'Hrnec čisté vody', [LAHEV]: 'Kožená láhev', [LAHEV_CISTA]: 'Láhev čisté vody', [KBELIK]: 'Plechový kbelík', [KBELIK_VODA]: 'Kbelík s vodou', [DZBAN]: 'Velký hliněný džbán', [DZBAN_VODA]: 'Džbán s vodou', [POLEVKA]: 'Polévka', [VOR]: 'Vor', [CLUN]: 'Vydlabaný člun',
  [PAKA]: 'Páka', [KLESTE]: 'Kovářské kleště', [TEPLOMER]: 'Teploměr', [KOMPAS]: 'Kompas', [POLENO_SUCHE]: 'Suché poleno',
  [MED_JIDLO]: 'Med', [VOSK]: 'Včelí vosk', [CAJ_HERMANEK]: 'Heřmánkový čaj', [CAJ_MATA]: 'Mátový čaj',
  [KOLO]: 'Dřevěné kolo', [VUZ]: 'Vůz', [MINCE]: 'Mince', [LOKOMOTIVA]: 'Parní lokomotiva', [MOTOR]: 'Motor', [KAROSERIE]: 'Karoserie', [KOLA_AUTA]: 'Kola auta', [AUTO]: 'Auto', [LIH]: 'Líh (palivo)' };
const nazevPredmetu = (id) => NAZVY_PREDMETU[id] || NASTROJE[id]?.n || BL[id]?.n || '?';
// tvary slov podle počtu: 1 kámen, 3 kameny, 8 kamenů
const KRATCE1 = { [POLENO]: 'poleno', [KMEN]: 'kmen', [PRKNA]: 'prkno', [KLACKY]: 'klacek', [KAMEN]: 'kámen', [UHLI]: 'uhlí', [ZELEZO]: 'železo', [ZELEZO_RUDA]: 'ruda' };
const KRATCE = { [POLENO]: 'polena', [KMEN]: 'kmeny', [PRKNA]: 'prkna', [KLACKY]: 'klacky', [KAMEN]: 'kameny', [UHLI]: 'uhlí', [ZELEZO]: 'železa', [ZELEZO_RUDA]: 'rudy' };
const KRATCE5 = { [POLENO]: 'polen', [KMEN]: 'kmenů', [PRKNA]: 'prken', [KLACKY]: 'klacků', [KAMEN]: 'kamenů', [UHLI]: 'uhlí', [ZELEZO]: 'železa', [ZELEZO_RUDA]: 'rud' };
const slovo = (id, k) => (k === 1 ? KRATCE1 : k < 5 ? KRATCE : KRATCE5)[id] || nazevPredmetu(id).toLowerCase();

// ---------- náhoda a šum ----------
function hash(x, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function rng(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
function sum(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, s) { let t = 0, amp = 1, f = 1, n = 0; for (let o = 0; o < 4; o++) { t += sum(x * f, z * f, s + o) * amp; n += amp; amp *= .5; f *= 2; } return t / n; }

// ---------- textury (vlastní pixel art, 16 × 16 px) ----------
// Atlas má 16 × 8 dlaždic: řádek 0 jsou bloky hry, od dlaždice 16 kresby z Dílny.
const TS = 16, DLAZDIC = 16, RADKU = 16, PRVNI_VLASTNI = 16;   // dlaždice 128+ = obvody a Mikrokostka
function vytvorAtlas() {
  const atlas = document.createElement('canvas'); atlas.width = TS * DLAZDIC; atlas.height = TS * RADKU;
  const actx = atlas.getContext('2d'); const img = actx.createImageData(atlas.width, TS);
  const j = (c, v, k) => [c[0] * (1 - k / 2 + k * v), c[1] * (1 - k / 2 + k * v), c[2] * (1 - k / 2 + k * v)];
  const tile = (i, seed, fn) => {
    const r = rng(seed);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const c = fn(x, y, r()), o = (y * atlas.width + i * TS + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = c[3] ?? 255;
    }
  };
  const G = [96, 156, 64], D = [126, 90, 60];
  tile(0, 11, (x, y, v) => j(G, v, .3));
  tile(1, 12, (x, y, v) => (y < 3 || (y === 3 && hash(x, 1, 5) < .6) || (y === 4 && hash(x, 2, 5) < .25)) ? j(G, v, .3) : j(D, v, .3));
  tile(2, 13, (x, y, v) => j(D, v, .3));
  tile(3, 14, (x, y, v) => { const b = hash(x >> 1, y >> 1, 3) < .25 ? .8 : 1; return j([128 * b, 128 * b, 133 * b], v, .18); });
  tile(4, 15, (x, y, v) => j([222, 206, 150], v, .12));
  tile(5, 16, (x, y, v) => { const s = x % 4 === 0 ? .75 : 1; return j([104 * s, 78 * s, 48 * s], v, .2); });
  tile(6, 17, (x, y, v) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.5 ? j([104, 78, 48], v, .2) : j(Math.floor(d) % 2 ? [178, 140, 88] : [158, 122, 74], v, .1); });
  tile(7, 18, (x, y, v) => v < .12 ? [36, 70, 30] : j([62, 118, 50], v, .35));
  tile(8, 19, (x, y, v) => (y % 4 === 3 || x === ((y >> 2) % 2 ? 3 : 11)) ? [128, 94, 54] : j([186, 144, 88], v, .12));
  tile(9, 20, (x, y, v) => (y % 4 === 3 || (x + ((y >> 2) % 2 ? 4 : 0)) % 8 === 7) ? j([198, 190, 174], v, .08) : j([158, 74, 58], v, .2));
  tile(10, 21, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? [222, 240, 246, 255] : ((x - y === 4 || x - y === 5) && x > 2 && x < 10) ? [255, 255, 255, 120] : [200, 230, 240, 40]);
  tile(11, 22, (x, y, v) => [...j([52, 112, 196], v, .12), 170]);
  tile(12, 23, (x, y, v) => v < .4 ? [50, 50, 55] : j([86, 86, 92], v, .2));
  actx.putImageData(img, 0, 0);
  return atlas;
}

// Stěny krychle: d = směr, s = stínování, k = která dlaždice (0 horní, 1 boční, 2 spodní)
const STENY = [
  { d: [-1, 0, 0], s: .8,  k: 1, c: [[0,1,0,0,1],[0,0,0,0,0],[0,1,1,1,1],[0,0,1,1,0]] },
  { d: [1, 0, 0],  s: .8,  k: 1, c: [[1,1,1,0,1],[1,0,1,0,0],[1,1,0,1,1],[1,0,0,1,0]] },
  { d: [0, -1, 0], s: .55, k: 2, c: [[1,0,1,1,0],[0,0,1,0,0],[1,0,0,1,1],[0,0,0,0,1]] },
  { d: [0, 1, 0],  s: 1,   k: 0, c: [[0,1,1,1,1],[1,1,1,0,1],[0,1,0,1,0],[1,1,0,0,0]] },
  { d: [0, 0, -1], s: .68, k: 1, c: [[1,0,0,0,0],[0,0,0,1,0],[1,1,0,0,1],[0,1,0,1,1]] },
  { d: [0, 0, 1],  s: .68, k: 1, c: [[0,0,1,0,0],[1,0,1,1,0],[0,1,1,0,1],[1,1,1,1,1]] },
];

export default {
  id: 'kostkov',
  nazev: 'Kostkov',
  popis: 'Postav si vlastní svět',
  barva: '#f2b544',
  napovedaPC: 'Kostičkový svět na stole. V Dílně (tlačítko na panelu vpravo) si nakreslíš vlastní bloky, kytky, stromy a postavičky a nastavíš pravidla hry. Na panelu taky přepneš, jestli hraješ na PC, nebo ve VR. Na PC klikni na „Vstoupit do světa“ a chodíš jako v počítačové hře (WASD, myš, Tab = batoh, E = holé ruce). Začínáš s prázdným batohem: podrž levé tlačítko na kmeni stromu a ve Výrobě si udělej prkna, klacky a nástroje.',

  spust(app) {
    const { scene, camera, renderer } = app;
    // ---------- kvalita grafiky (pro slabší školní počítače) ----------
    //  nízká: menší rozlišení vykreslování, kratší dohled, bez stínů v rozích; hra ji sama zapne, když seká.
    const GRAFIKA = {
      nizka:   { n: 'Nízká (slabý počítač)', rozliseni: 0.6, dohled: 40, stiny: false, stavba: 2 },
      stredni: { n: 'Střední', rozliseni: 0.85, dohled: 56, stiny: true, stavba: 4 },
      vysoka:  { n: 'Vysoká', rozliseni: 1, dohled: 72, stiny: true, stavba: 6 },
    };
    let grafika = 'stredni', grafikaRucne = false;
    try { const g2 = localStorage.getItem('kostkov-grafika'); if (GRAFIKA[g2]) { grafika = g2; grafikaRucne = true; } } catch (e) {}
    const kvalita = () => GRAFIKA[grafika];
    const puvodniRozliseni = renderer.getPixelRatio();
    function nastavGrafiku(g, rucne) {
      grafika = g; if (rucne) { grafikaRucne = true; try { localStorage.setItem('kostkov-grafika', g); } catch (e) {} }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * kvalita().rozliseni);
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (typeof postavVse === 'function' && rezimHotov) postavVse();
    }
    let rezimHotov = false;
    // měření plynulosti: když hra dlouho seká, sníží kvalitu sama
    let fpsSnimky = 0, fpsOd = 0, fpsSpatne = 0;
    function hlidejPlynulost(dt) {
      if (renderer.xr.isPresenting || grafikaRucne && grafika === 'nizka') return;
      fpsSnimky++; fpsOd += dt;
      if (fpsOd < 4) return;
      const fps = fpsSnimky / fpsOd; fpsSnimky = 0; fpsOd = 0;
      fpsSpatne = fps < 24 ? fpsSpatne + 1 : 0;
      if (fpsSpatne >= 2 && grafika !== 'nizka') {
        fpsSpatne = 0;
        nastavGrafiku(grafika === 'vysoka' ? 'stredni' : 'nizka', false);
        ukazZpravu('Hra se sekala (' + Math.round(fps) + ' snímků za s), snížil jsem kvalitu grafiky na: ' + kvalita().n + '. Změníš ji v Nastavení (Esc).', true);
      }
    }
    // v Kostkovu vlevo nahoře jen tlačítko Hlavní nabídka (text nápovědy překážel)
    const napoveda = document.getElementById('napoveda');
    const skryteNapovedy = napoveda ? [...napoveda.children].filter((e) => e.id !== 'tlacitkoMenu' && !e.hidden) : [];
    for (const e of skryteNapovedy) e.style.display = 'none';
    if (napoveda) { napoveda.dataset.kostkov = '1'; napoveda.style.background = 'transparent'; napoveda.style.boxShadow = 'none'; napoveda.style.border = 'none'; napoveda.style.padding = '0'; }
    const koren = new THREE.Group();
    const NEBE = new THREE.Color(0x8ec5e6);
    scene.background = NEBE.clone();

    // ---------- data světa ----------
    const svetData = new Uint8Array(NX * NY * NZ);
    // světlo 0–15 v každém místě: 15 pod širým nebem, svítící bloky 14 a ubývá o 2 na blok.
    // Podzemí bez pochodní je tma. Listí a průhledné bloky světlo pouští.
    const svetlo = new Uint8Array(NX * NY * NZ);
    const LISTOVE = new Set([LISTI, LISTI_JABLKA, LISTI_HRUSKY, LISTI_SVESTKY]);
    const nepropousti = (id) => !!id && !!BL[id]?.pevny && !BL[id].pruhl && !BL[id].kytka && !LISTOVE.has(id) && (BL[id].vyska ?? 1) >= 1;   // snížený blok světlo propustí (žádný stín za ním)
    const JASY = Array.from({ length: 16 }, (_, l) => 0.05 + 0.95 * (l / 15) ** 1.5);
    // přepočítá světlo v obdélníku [x0..x1] × [z0..z1]; počítá se v okolí širším o `okraj`
    function prepocitejSvetlo(x0, x1, z0, z1, okraj) {
      x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(NX - 1, x1); z1 = Math.min(NZ - 1, z1);
      const X0 = Math.max(0, x0 - okraj), X1 = Math.min(NX - 1, x1 + okraj), Z0 = Math.max(0, z0 - okraj), Z1 = Math.min(NZ - 1, z1 + okraj);
      const W = X1 - X0 + 1, D = Z1 - Z0 + 1, L = new Uint8Array(W * D * NY);
      const li = (x, y, z) => (y * D + (z - Z0)) * W + (x - X0);
      const fronta = [];
      for (let z = Z0; z <= Z1; z++) for (let x = X0; x <= X1; x++) {
        let nebe = true;
        for (let y = NY - 1; y >= 0; y--) {
          const id = svetData[(y * NZ + z) * NX + x], i = li(x, y, z);
          if (nebe && nepropousti(id) && !(tvarIdx.size && tvarIdx.has((y * NZ + z) * NX + x))) nebe = false;
          if (nebe) L[i] = 15;
          if (id && BL[id]?.sviti) { L[i] = Math.max(L[i], 14); fronta.push(x, y, z); }
        }
      }
      // světlo z nebe zatéká kousek pod převisy a do vchodů jeskyní
      for (let z = Z0; z <= Z1; z++) for (let x = X0; x <= X1; x++) for (let y = 0; y < NY; y++) {
        if (L[li(x, y, z)] !== 15) continue;
        if ((x > X0 && L[li(x - 1, y, z)] < 13) || (x < X1 && L[li(x + 1, y, z)] < 13) || (z > Z0 && L[li(x, y, z - 1)] < 13)
          || (z < Z1 && L[li(x, y, z + 1)] < 13) || (y > 0 && L[li(x, y - 1, z)] < 13)) fronta.push(x, y, z);
      }
      for (let h = 0; h < fronta.length; h += 3) {
        const x = fronta[h], y = fronta[h + 1], z = fronta[h + 2], v = L[li(x, y, z)] - 2;
        if (v <= 0) continue;
        for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
          const nx = x + dx, ny = y + dy, nz = z + dz;
          if (nx < X0 || nx > X1 || nz < Z0 || nz > Z1 || ny < 0 || ny >= NY) continue;
          const ni = li(nx, ny, nz);
          if (L[ni] >= v || nepropousti(svetData[(ny * NZ + nz) * NX + nx])) continue;
          L[ni] = v; fronta.push(nx, ny, nz);
        }
      }
      for (let y = 0; y < NY; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) svetlo[(y * NZ + z) * NX + x] = L[li(x, y, z)];
    }
    const jasV = (x, y, z) => (y >= NY || x < 0 || z < 0 || x >= NX || z >= NZ) ? 1 : y < 0 ? 0 : JASY[svetlo[(y * NZ + z) * NX + x]];
    const idx = (x, y, z) => (y * NZ + z) * NX + x;
    const uvnitr = (x, y, z) => x >= 0 && x < NX && z >= 0 && z < NZ && y >= 0 && y < NY;
    const get = (x, y, z) => uvnitr(x, y, z) ? svetData[idx(x, y, z)] : A;
    const setRaw = (x, y, z, id) => { if (uvnitr(x, y, z)) svetData[idx(x, y, z)] = id; };

    let seed = 1, zmeny = new Map();
    let MACOCHA = null;                           // propast { x, z, r } (počítá generuj)
    let zivotyNactene = null;
    let jidlo = 10, posledniJidlo = -1, dalsiHlad = 0, statek = {};
    let dozravani = [];
    let objevy = new Set(), objevyTymu = new Set(), prezitiZnovu = false;
    let izolacePristresku = 0;
    let nasobe = { hlava: null, telo: null, nohy: null, zada: null, brusle: null };   // co má hráč na sobě
    let umim = {};                     // kolikrát hráč složil recept podle výkresu (3× = umí ho a vyrábí rychle)
    let kour = 0;                                   // kolik kouře hráč dýchá (0–12)
    let teplo = 10, dalsiZima = 0, teplotaPocit = 10, vPristresku = false, kontrolaTepla = 0, posledniTeplo = -1;
    let truhly = new Map(), ohne = new Map(), horeni = new Map();   // obsah truhel, kdy dohoří ohniště, požár   // co jsem objevil (sám / s týmem ve společném světě)
    let otazkyUcitele = {};                            // otázky upravené učitelem (z databáze), jinak výchozí                       // natrhané ovoce: [x, y, z, id listí, kdy dozraje (Date.now)]
    let programyNactene = [];                // programy Mikrokostek [[klíč, JSON], …]
    let stavbaZamcena = false;               // učitel ve společném světě zamkl stavění   // nasycení (0–10) a splněné úkoly statku
    let denCas = 0.1;                             // 0 = východ slunce, 0,25 = poledne, 0,5 = západ, 0,75 = půlnoc
    let hra = 'preziti', batoh = {};              // hra: 'preziti' nebo 'tvoreni'
    // V Přežití má hráč 6 míst v ruce (lišta dole) a 6 míst v batohu (s koženým vakem 12).
    // Na každém místě je hromádka jedné věci; počty se rozdělí podle `stoh` (16, jídlo 8, nástroj 1).
    const RUKA = 6;
    let lista = Array(RUKA).fill(null), vybranySlot = 0;   // místa v ruce (id věcí)
    let vBatohu = Array(12).fill(null);                     // místa v batohu (id věcí)
    let ovladani = 'pc', ovladaniUlozene = false; // ovladani: 'pc' (myš a klávesnice) nebo 'vr' (brýle)
    try {
      const s = JSON.parse(localStorage.getItem(KLIC) || 'null');
      if (s && s.seed) {
        seed = s.seed; zmeny = new Map(s.zmeny || []);
        if (s.hra) hra = s.hra === 'tvoreni' ? 'preziti' : s.hra;   // po načtení vždy Přežití (Tvoření zapne jen přihlášený učitel)
        if (s.batoh) batoh = s.batoh;
        if (Array.isArray(s.lista)) lista = Array.from({ length: RUKA }, (_, i) => s.lista[i] ?? null);
        if (Array.isArray(s.vBatohu)) vBatohu = s.vBatohu.map((x) => (x == null ? null : x)).slice(0, 18);
        if (Number.isInteger(s.slot)) vybranySlot = Math.min(RUKA - 1, Math.max(0, s.slot));
        if (s.ovladani) { ovladani = s.ovladani; ovladaniUlozene = true; }
        if (s.zvuk === false) zvuky.nastavZapnuto(false);
        if (Number.isFinite(s.cas)) denCas = s.cas;
        if (Number.isFinite(s.zivoty)) zivotyNactene = s.zivoty;
        if (Number.isFinite(s.jidlo)) jidlo = Math.min(10, Math.max(0, s.jidlo));
        if (Array.isArray(s.programy)) programyNactene = s.programy;
        if (Array.isArray(s.objevy)) objevy = new Set(s.objevy.filter((x) => OBJEVY[x]));
        if (Number.isFinite(s.teplo)) teplo = Math.min(10, Math.max(0, s.teplo));
        if (s.nasobe && typeof s.nasobe === 'object') nasobe = { ...nasobe, ...s.nasobe };
        if (s.umim && typeof s.umim === 'object') umim = s.umim;
        if (s.verzePreziti !== VERZE_PREZITI) {          // hra z dřívější verze: Přežití znovu od doby ledové
          objevy = new Set(); batoh = {}; lista = Array(RUKA).fill(null); vBatohu = Array(12).fill(null); statek = {}; teplo = 10; jidlo = 10; zivotyNactene = null;
          prezitiZnovu = true;
        }
        if (Array.isArray(s.truhly)) truhly = new Map(s.truhly.filter((t) => Array.isArray(t) && t[1] && typeof t[1] === 'object'));
        if (Array.isArray(s.ohne)) ohne = new Map(s.ohne.filter((t) => Array.isArray(t)));
        if (Array.isArray(s.dozravani)) dozravani = s.dozravani.filter((d) => Array.isArray(d) && d.length === 5).slice(0, 500);
        if (s.statek && typeof s.statek === 'object') statek = s.statek;
      } else seed = (Math.random() * 1e9) | 0;
    } catch (e) { seed = (Math.random() * 1e9) | 0; }
    const stav = () => JSON.stringify({ seed, zmeny: [...zmeny], hra, batoh, ovladani, zvuk: zvuky.jeZapnuto(), cas: +denCas.toFixed(4), zivoty, lista, vBatohu, slot: vybranySlot, jidlo: +jidlo.toFixed(2), statek,
      programy: mikro ? [...mikro.programy] : programyNactene, dozravani, objevy: [...objevy], verzePreziti: VERZE_PREZITI, nasobe, umim,
      teplo: +teplo.toFixed(2), truhly: [...truhly], ohne: [...ohne] });
    let ulozCas = 0;
    let sit = null;                                  // hra spolu (kostkov-sit.js)
    const OTACENI_VR = { plynule: 'Plynule páčkou', skoky: 'Páčkou po skocích', hlavou: 'Jen hlavou' };
    let otaceniVR = 'plynule';
    try { const o2 = localStorage.getItem('kostkov-otaceni-vr'); if (OTACENI_VR[o2]) otaceniVR = o2; } catch (e) {}
    // ve společném světě se stavby ukládají do databáze hned; batoh, srdíčka a jídlo hráče
    // posílám ke světu nejvýš jednou za 3 s (svety/{kod}/batohy/{uid})
    const stavHrace = () => JSON.stringify({ batoh, lista, vBatohu, slot: vybranySlot, zivoty, jidlo: +jidlo.toFixed(2), statek, objevy: [...objevy], teplo: +teplo.toFixed(2), verzePreziti: VERZE_PREZITI, nasobe, umim,
      x: +H.pos.x.toFixed(2), y: +H.pos.y.toFixed(2), z: +H.pos.z.toFixed(2) });
    let ulozCasSit = 0;
    const uloz = () => {
      if (sit?.jeOnline()) {
        if (!ulozCasSit) ulozCasSit = setTimeout(() => { ulozCasSit = 0; sit?.ulozHrace(stavHrace()); }, 3000);
        return;
      }
      clearTimeout(ulozCas);
      ulozCas = setTimeout(() => { try { localStorage.setItem(KLIC, stav()); } catch (e) {} }, 300);
    };
    const pocet = (id) => batoh[id] || 0;
    // batoh má omezené místo: 6 v ruce + 12 v batohu (s koženým vakem 18), na místo nejvýš 16 kusů (jídlo 8, nástroj 1)
    const stoh = (id) => (NASTROJE[id] || JEDINE.has(id) ? 1 : JIDLO[id] ? 8 : 16);
    const mistBatohu = () => (nasobe.zada === VAK ? 18 : 12);   // kožený vak na zádech = větší batoh
    // obléknout věc (z batohu na sebe) / svléknout (zpět do batohu)
    function oblec(id) {
      const misto = OBLECENI[id];
      if (!misto) { ukazZpravu(nazevPredmetu(id) + ' se obléct nedá.', false); return false; }
      if (pocet(id) < 1) return false;
      if (nasobe[misto]) { if (!svlec(misto)) return false; }
      pridej(id, -1); nasobe[misto] = id; srovnejMista();
      zvuky.sebrani(); ukazZpravu('Máš na sobě: ' + nazevPredmetu(id).toLowerCase() + '.' + (HREJE[id] ? ' Hřeje +' + HREJE[id] + ' °C.' : id === VAK ? ' Batoh má teď 18 míst.' : ''), true);
      aktualizujVyber(); prekresli(); uloz(); return true;
    }
    function svlec(misto) {
      const id = nasobe[misto]; if (!id) return false;
      if (id === VAK && sloty() > RUKA + 12) { ukazZpravu('Vak nejde sundat – věci by se nevešly do batohu. Nejdřív něco vylož.', false); return false; }
      nasobe[misto] = null; srovnejMista();
      if (!pridej(id, 1)) pustPredmet(id, 1, H.pos.x, H.pos.y + 1, H.pos.z, 0.3);
      aktualizujVyber(); prekresli(); uloz(); return true;
    }
    const kapacita = () => (hra === 'tvoreni' ? Infinity : RUKA + mistBatohu());
    const sloty = (b = batoh) => Object.entries(b).reduce((a, [id, k]) => (typeof k === 'number' ? a + Math.ceil(k / stoh(id)) : a), 0);
    function vejdeSe(id, k, b = batoh, kap = kapacita()) {         // kolik kusů se ještě vejde
      if (kap === Infinity) return k;
      const st = stoh(id), ted = b[id] || 0, volnoVeStohu = ted % st ? st - (ted % st) : 0;
      return Math.max(0, Math.min(k, volnoVeStohu + Math.max(0, kap - sloty(b)) * st));
    }
    const pridej = (id, k) => {
      if (k > 0) k = Math.min(k, vejdeSe(id, k));
      if (k > 0 && SPOUSTECE[id]) setTimeout(() => zkusObjev(SPOUSTECE[id]), 500);   // nová surovina = možná objev
      if (!k) return 0;
      batoh[id] = pocet(id) + k;
      if (batoh[id] <= 0) delete batoh[id];
      if (hra === 'tvoreni') { if (k > 0 && !lista.includes(id)) { const i = lista.indexOf(null); if (i >= 0) lista[i] = id; } }
      else srovnejMista();
      return k;
    };
    // každá hromádka má své místo: chybějící místa přidá (nejdřív do ruky), přebytečná odebere (nejdřív z batohu)
    function srovnejMista() {
      if (hra === 'tvoreni') return;
      const kap = mistBatohu();
      if (vBatohu.length !== kap) vBatohu = Array.from({ length: kap }, (_, i) => vBatohu[i] ?? null);
      const mista = [...lista, ...vBatohu];
      for (let i = 0; i < mista.length; i++) if (mista[i] != null && pocet(mista[i]) <= 0) mista[i] = null;
      for (const id of Object.keys(batoh)) {
        const i2 = /^\d+$/.test(id) ? +id : id;
        const treba = Math.ceil(pocet(i2) / stoh(i2));
        let ma = mista.filter((x) => x === i2).length;
        for (let i = mista.length - 1; i >= 0 && ma > treba; i--) if (mista[i] === i2) { mista[i] = null; ma--; }
        for (let i = 0; i < mista.length && ma < treba; i++) if (mista[i] == null) { mista[i] = i2; ma++; }
      }
      lista = mista.slice(0, RUKA); vBatohu = mista.slice(RUKA);
    }
    // kolik kusů leží na každém místě (plné hromádky napřed, v ruce dřív než v batohu)
    function poctyMist() {
      const mista = [...lista, ...vBatohu], zbyva = {};
      return mista.map((id) => {
        if (id == null) return 0;
        if (zbyva[id] === undefined) zbyva[id] = pocet(id);
        const n = Math.min(zbyva[id], hra === 'tvoreni' ? zbyva[id] : stoh(id));
        zbyva[id] -= n; return n;
      });
    }
    // přetažení: prohodit dvě místa (0–5 ruka, 6+ batoh)
    function prohodMista(a, b) {
      if (hra === 'tvoreni' || a === b) return;
      const mista = [...lista, ...vBatohu];
      if (a < 0 || b < 0 || a >= mista.length || b >= mista.length) return;
      [mista[a], mista[b]] = [mista[b], mista[a]];
      lista = mista.slice(0, RUKA); vBatohu = mista.slice(RUKA);
      aktualizujVyber(); prekresli(); uloz();
    }
    // vyhodit hromádku z místa na zem před sebe
    function vyhodMisto(i) {
      if (hra === 'tvoreni') { if (i < RUKA) { lista[i] = null; aktualizujVyber(); prekresli(); uloz(); } return; }
      const mista = [...lista, ...vBatohu], id = mista[i];
      if (id == null) return;
      const n = poctyMist()[i];
      mista[i] = null; lista = mista.slice(0, RUKA); vBatohu = mista.slice(RUKA);
      batoh[id] = pocet(id) - n; if (batoh[id] <= 0) delete batoh[id];
      srovnejMista();
      const smer = new THREE.Vector3(-Math.sin(pc.yaw), 0, -Math.cos(pc.yaw));
      const vec = pustPredmet(id, n, H.pos.x + smer.x * 1.2, H.pos.y + 1.2, H.pos.z + smer.z * 1.2, 0.3);
      if (vec) { vec.vyhozeno = true; vec.v.x += smer.x * 3; vec.v.z += smer.z * 3; }   // hodit dál před sebe
      ukazZpravu('Vyhodil(a) jsi: ' + n + '× ' + nazevPredmetu(id).toLowerCase() + '.', true);
      aktualizujVyber(); prekresli(); uloz();
    }

    // ---------- Dílna: vlastní bloky, kytky, stromy, postavičky a pravidla ----------
    // Dílna už ve hře není: bloky, stromy, zvířata a pravidla jsou pevně dané (výchozí)
    let dilna = vychoziDilna();
    const pravidla = () => dilna.pravidla;
    const atlasCanvas = vytvorAtlas();
    let tex = null;
    let vlastniIds = [];                    // vlastní bloky, kytky a sazenice (pro paletu a batoh)
    function kresliDlazdici(index, px, pozadi) {
      const ctx = atlasCanvas.getContext('2d');
      const x0 = (index % DLAZDIC) * TS, y0 = Math.floor(index / DLAZDIC) * TS;
      ctx.clearRect(x0, y0, TS, TS);
      if (pozadi) { ctx.fillStyle = pozadi; ctx.fillRect(x0, y0, TS, TS); }
      px.forEach((b, i) => { if (b) { ctx.fillStyle = b; ctx.fillRect(x0 + i % 16, y0 + (i >> 4), 1, 1); } });
    }
    const barvaBloku = (id) => BL[id]?.barva || '#888888';
    // obrázek předmětu pro lištu a batoh (data URL): bloky z atlasu, ostatní nakreslené
    const ikony = new Map(), platnaIkon = new Map(), texPredmetu = new Map();
    let drzenyId;                          // co má hráč právě v ruce (model se přestaví při změně)
    function ikonaPredmetu(id) {
      if (ikony.has(id)) return ikony.get(id);
      const c = document.createElement('canvas'); c.width = c.height = 16;
      const ctx = c.getContext('2d');
      const bod = (x, y, b) => { ctx.fillStyle = b; ctx.fillRect(x, y, 1, 1); };
      const def = BL[id];
      if (def) {
        const t = def.kytka || (def.vyska ?? 1) < 0.3 ? def.t[0] : def.t[1];   // nízké bloky (koleje) shora
        ctx.drawImage(atlasCanvas, (t % DLAZDIC) * TS, Math.floor(t / DLAZDIC) * TS, TS, TS, 0, 0, 16, 16);
      } else if (NASTROJE[id]) {
        // každý druh má jiný tvar, materiál poznáš podle barvy: kámen šedý s koženou vazbou, bronz zlatavý, ocel stříbrná
        const kamen = id.startsWith('drev'), bronz = id.startsWith('kam');
        const [sv, zak, tm] = kamen ? ['#9a9aa4', '#6a6a74', '#3e3e46'] : bronz ? ['#ffd890', '#d0943a', '#8a5a20'] : ['#ffffff', '#c4ccd8', '#6a7484'];
        const nasada = (x, y) => { bod(x, y, '#5a3a1c'); bod(x + 1, y, '#9a6a3a'); };
        const vazba = (x, y) => { if (kamen) { bod(x, y, '#c8a070'); bod(x + 1, y, '#a07448'); bod(x, y + 1, '#a07448'); bod(x + 1, y + 1, '#c8a070'); } };
        const druh = NASTROJE[id].druh;
        if (druh === 'krumpac') {                       // T: oblouk se dvěma hroty nahoře, násada svisle
          for (let y = 4; y <= 15; y++) nasada(7, y);
          const oblouk = [[1, 6], [2, 5], [3, 4], [4, 3], [5, 3], [6, 2], [7, 2], [8, 2], [9, 2], [10, 3], [11, 3], [12, 4], [13, 5], [14, 6]];
          for (const [x, y] of oblouk) { bod(x, y, sv); bod(x, y + 1, zak); }
          bod(0, 7, tm); bod(15, 7, tm); bod(1, 7, tm); bod(14, 7, tm);
          vazba(7, 4);
        } else if (druh === 'sekera') {                 // násada svisle vlevo, velké klínové ostří vpravo
          for (let y = 1; y <= 15; y++) nasada(4, y);
          for (let y = 1; y <= 9; y++) for (let x = 6; x <= 14; x++) {
            const sirka = 4 + Math.round(4 * Math.sin(((y - 1) / 8) * Math.PI));
            if (x - 6 < sirka && (y > 1 || x < 10)) bod(x, y, x - 6 === sirka - 1 ? sv : y === 1 || y === 9 ? tm : zak);
          }
          vazba(4, 4);
        } else if (druh === 'lopata') {                 // rukojeť nahoře, násada, široký list dole
          for (let x = 5; x <= 10; x++) bod(x, 0, '#7a5530');
          for (let y = 1; y <= 8; y++) nasada(7, y);
          for (let y = 8; y <= 15; y++) for (let x = 4; x <= 11; x++) {
            const okraj = y >= 13 ? (y - 12) : 0;
            if (x >= 4 + okraj && x <= 11 - okraj) bod(x, y, x === 4 + okraj || x === 11 - okraj ? tm : y === 8 ? sv : zak);
          }
          vazba(7, 7);
        } else if (druh === 'motyka') {                 // násada svisle vpravo, čepel vodorovně doleva a dolů
          for (let y = 3; y <= 15; y++) nasada(11, y);
          for (let x = 2; x <= 12; x++) { bod(x, 2, sv); bod(x, 3, zak); }
          for (let y = 4; y <= 7; y++) { bod(2, y, zak); bod(3, y, y === 7 ? tm : sv); }
          vazba(11, 3);
        } else {
          for (let y = 0; y <= 5; y++) for (let x = 10; x <= 15; x++) if ((x - 12.5) ** 2 + (y - 2.5) ** 2 <= 7) bod(x, y, zak);
          for (let i = 0; i < 10; i++) bod(2 + i, 13 - i, '#8a5a30');
        }
      } else if (id === KLACKY) {
        for (let i = 0; i < 11; i++) { bod(3 + i, 13 - i, '#6a4524'); bod(4 + i, 13 - i, '#9a6a3a'); }
      } else if (id === UHLI) {
        for (let y = 3; y < 14; y++) for (let x = 3; x < 14; x++) if ((x - 8) ** 2 + (y - 8.5) ** 2 < 26) bod(x, y, hash(x, y, 77) < 0.2 ? '#555560' : '#1e1e22');
      } else if (id === ZELEZO) {
        for (let y = 6; y <= 11; y++) for (let x = 2 + (11 - y) * 0.6; x <= 13 - (11 - y) * 0.6; x++) bod(Math.round(x), y, y === 6 || y === 11 ? '#9aa0aa' : '#dfe3ea');
      } else if (id === SEMINKA) {
        for (let k = 0; k < 9; k++) { const x = 3 + (k * 5) % 10, y = 4 + (k * 7) % 9; bod(x, y, '#c8b060'); bod(x + 1, y, '#a08840'); bod(x, y + 1, '#8a7030'); }
      } else if (id === OBILI) {
        for (const s of [4, 8, 12]) for (let y = 1; y < 16; y++) {
          if (y < 7) { bod(s - 1, y, '#e8c850'); bod(s, y, '#c8a030'); bod(s + 1, y, y % 2 ? '#e8c850' : '#d8b040'); } else bod(s, y, '#b89a40');
        }
      } else if (id === JABLKO) {
        for (let y = 4; y < 15; y++) for (let x = 2; x < 15; x++) if ((x - 8) ** 2 + (y - 9.5) ** 2 < 30) bod(x, y, (x - 6) ** 2 + (y - 7) ** 2 < 3 ? '#ff9a8a' : x > 10 && y > 10 ? '#a8241a' : '#d83a2a');
        bod(8, 2, '#6a4a2a'); bod(8, 3, '#6a4a2a'); bod(9, 2, '#4a9a3a'); bod(10, 1, '#4a9a3a');
      } else if (id === SNIH) {
        for (let y = 3; y < 14; y++) for (let x = 3; x < 14; x++) if ((x - 8) ** 2 + (y - 8.5) ** 2 < 26) bod(x, y, (x - 6) ** 2 + (y - 6) ** 2 < 5 ? '#ffffff' : x > 9 && y > 10 ? '#b8cce0' : '#e4eef8');
      } else if (id === CEPICE || id === BOTY) {
        const [a, tm] = ['#a07448', '#6a4a2a'];
        if (id === CEPICE) { for (let y = 4; y < 13; y++) for (let x = 2; x < 14; x++) if ((x - 8) ** 2 / 36 + (y - 11) ** 2 / 50 < 1 && y < 12) bod(x, y, y > 9 ? tm : a); bod(8, 3, '#f0ead8'); bod(7, 3, '#f0ead8'); }
        else for (const ox of [1, 8]) for (let y = 4; y < 14; y++) for (let x = ox; x < ox + 6; x++) if (y > 9 || x < ox + 3) bod(x, y, y === 13 ? tm : a);
      } else if (id === MASO || id === PECENE) {
        const [a, b2, c2] = id === MASO ? ['#d85a5a', '#a83a3a', '#f4e0d8'] : ['#a8602a', '#7a3e18', '#e8c8a0'];
        for (let y = 4; y < 13; y++) for (let x = 2; x < 13; x++) if ((x - 7) ** 2 / 26 + (y - 8.5) ** 2 / 16 < 1) bod(x, y, x > 9 && y > 9 ? b2 : a);
        for (let i = 0; i < 4; i++) { bod(11 + i, 11 + (i >> 1), c2); bod(12 + i, 11 + (i >> 1), c2); }
      } else if (id === KOZESINA || id === ODEV || id === VAK) {
        const [a, tm] = ['#a07448', '#6a4a2a'];
        if (id === ODEV) { for (let y = 2; y < 15; y++) for (let x = 2; x < 14; x++) if ((y < 6 && (x < 5 || x > 10)) || (y >= 4 && x >= 4 && x <= 11)) bod(x, y, (x + y) % 4 === 0 ? tm : a); }
        else if (id === VAK) { for (let y = 4; y < 15; y++) for (let x = 3; x < 13; x++) if ((x - 8) ** 2 / 25 + (y - 10) ** 2 / 30 < 1) bod(x, y, y < 6 ? tm : a); bod(8, 3, tm); bod(7, 2, tm); bod(9, 2, tm); }
        else for (let y = 3; y < 14; y++) for (let x = 2; x < 14; x++) if (Math.abs(x - 8) + Math.abs(y - 8) * 0.6 < 7 - hash(x, y, 2) * 2) bod(x, y, hash(x, y, 3) < 0.25 ? tm : a);
      } else if (id === KOST || id === JEHLA) {
        if (id === JEHLA) { for (let i = 0; i < 11; i++) bod(3 + i, 13 - i, '#f0ead8'); bod(13, 2, '#f0ead8'); bod(12, 2, '#4a4a4a'); }
        else { for (let i = 0; i < 9; i++) { bod(4 + i, 11 - i, '#f0ead8'); bod(5 + i, 11 - i, '#d8d0bc'); } for (const [x, y] of [[3, 11], [3, 12], [4, 12], [13, 3], [13, 2], [12, 2]]) bod(x, y, '#f0ead8'); }
      } else if (id === OSTEP) {
        for (let i = 0; i < 12; i++) { bod(2 + i, 14 - i, '#7a5530'); bod(3 + i, 14 - i, '#9a6a3a'); }
        for (const [x, y] of [[13, 1], [14, 1], [14, 2], [12, 2], [13, 2], [13, 3], [14, 0]]) bod(x, y, '#3a3a42');
      } else if (id === KRESADLO) {
        for (let y = 5; y < 12; y++) for (let x = 2; x < 8; x++) if (Math.abs(x - 5) + Math.abs(y - 8) < 4) bod(x, y, '#3a3a42');
        for (let y = 6; y < 13; y++) for (let x = 8; x < 14; x++) if (Math.abs(x - 11) + Math.abs(y - 9) < 4) bod(x, y, '#c8a040');
        bod(8, 4, '#ffe070'); bod(9, 3, '#ffb030'); bod(7, 3, '#ffe070');
      } else if (id === PAZOUREK) {
        for (let y = 3; y < 14; y++) for (let x = 3; x < 14; x++) if (Math.abs(x - 8) + Math.abs(y - 8) * 0.8 < 6 - (x > 10 ? 1 : 0)) bod(x, y, (x + y) % 5 === 0 ? '#c8c0b0' : x < 7 ? '#4a4a52' : '#2e2e36');
      } else if (id === MED || id === CIN || id === BRONZ || id === OCEL) {
        const [sv, zakl, tm] = { [MED]: ['#ffb080', '#d8783a', '#a04e20'], [CIN]: ['#ffffff', '#c8ccd4', '#8a90a0'],
          [BRONZ]: ['#ffd890', '#c8923a', '#8a5a20'], [OCEL]: ['#f0f4ff', '#a8b4c8', '#5a6478'] }[id];
        for (let y = 5; y <= 11; y++) for (let x = 2 + (11 - y) * 0.5; x <= 13 - (11 - y) * 0.5; x++) bod(Math.round(x), y, y === 5 ? sv : y === 11 ? tm : zakl);
      } else if (id === HRUSKA) {
        for (let y = 3; y < 15; y++) for (let x = 2; x < 15; x++) if ((x - 8) ** 2 / (y < 8 ? 6 : 22) + (y - 10) ** 2 / 24 < 1) bod(x, y, x > 10 && y > 10 ? '#9aa020' : (x - 6) ** 2 + (y - 9) ** 2 < 3 ? '#f0f080' : '#c8d040');
        bod(8, 1, '#6a4a2a'); bod(8, 2, '#6a4a2a'); bod(9, 1, '#4a9a3a');
      } else if (id === SVESTKA) {
        for (let y = 4; y < 15; y++) for (let x = 3; x < 14; x++) if ((x - 8) ** 2 / 20 + (y - 9.5) ** 2 / 28 < 1) bod(x, y, (x - 6) ** 2 + (y - 7) ** 2 < 3 ? '#9a7ac8' : x === 8 ? '#3a2060' : '#5a3a8a');
        bod(8, 2, '#6a4a2a'); bod(8, 3, '#6a4a2a'); bod(9, 2, '#4a9a3a');
      } else if (id === CHLEB) {
        for (let y = 5; y < 13; y++) for (let x = 1; x < 15; x++) if ((x - 7.5) ** 2 / 46 + (y - 9) ** 2 / 14 < 1)
          bod(x, y, y > 10 ? '#a0602a' : (x + y) % 4 === 0 && y < 9 ? '#f0c080' : '#c8843a');
      } else if (id === VEJCE) {
        for (let y = 3; y < 15; y++) for (let x = 3; x < 14; x++) if ((x - 8) ** 2 / 20 + (y - 9) ** 2 / 30 < 1) bod(x, y, x > 9 && y > 9 ? '#d8ccb0' : '#f6efdc');
      } else if (id === SMAZENE) {
        for (let y = 2; y < 15; y++) for (let x = 1; x < 15; x++) if ((x - 8) ** 2 + (y - 8.5) ** 2 < 36 + hash(x, y, 4) * 10) bod(x, y, '#fafaf4');
        for (let y = 6; y < 12; y++) for (let x = 5; x < 12; x++) if ((x - 8) ** 2 + (y - 8.5) ** 2 < 6) bod(x, y, (x === 7 && y === 7) ? '#ffe080' : '#f0b020');
      } else if (id === MLEKO) {
        for (let y = 4; y < 15; y++) for (let x = 4; x < 12; x++) bod(x, y, x === 4 || x === 11 || y === 14 ? '#9aa0aa' : y < 6 ? '#ffffff' : '#e8eef4');
        for (let x = 5; x < 11; x++) bod(x, 3, '#9aa0aa'); bod(3, 6, '#9aa0aa'); bod(12, 6, '#9aa0aa');
      } else if (id === VLNA) {
        for (const [cx, cy] of [[5, 9], [10, 8], [8, 11], [8, 6]]) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++)
          if ((x - cx) ** 2 + (y - cy) ** 2 < 12) bod(x, y, (x + y) % 5 === 0 ? '#d8d4c8' : '#f4f2ea');
      } else if (id === BUCHTA) {
        for (let y = 6; y < 14; y++) for (let x = 2; x < 14; x++) bod(x, y, y < 8 ? '#f4e0b0' : y === 13 ? '#a8682a' : '#d89a50');
        bod(5, 5, '#c03030'); bod(10, 5, '#c03030'); bod(5, 4, '#4a9a3a'); bod(10, 4, '#4a9a3a');
      } else if ([LAHEV, LAHEV_CISTA].includes(id)) {
        for (let y = 5; y < 15; y++) for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < (y < 7 ? 2 : 4.5)) bod(x, y, y === 14 ? '#5a3a1e' : '#8a5a30');
        for (let y = 2; y < 5; y++) { bod(7, y, '#5a3a1e'); bod(8, y, '#5a3a1e'); }
        if (id === LAHEV_CISTA) for (let x = 5; x < 11; x++) bod(x, 9, '#8ad0ff');
      } else if ([KBELIK, KBELIK_VODA].includes(id)) {
        for (let y = 5; y < 15; y++) for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < 5.5 - (y - 5) * 0.2) bod(x, y, x % 3 ? '#a8b0b8' : '#7a828a');
        for (let x = 3; x < 13; x++) bod(x, 2 + Math.round(Math.abs(x - 7.5) * 0.4), '#5a6068');
        if (id === KBELIK_VODA) for (let x = 3; x < 13; x++) bod(x, 5, '#4a8ad0');
      } else if ([DZBAN, DZBAN_VODA].includes(id)) {
        for (let y = 2; y < 16; y++) { const w = y < 4 ? 3 : 6.5 - Math.abs(y - 10) * 0.45; for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < w) bod(x, y, (y === 7 || y === 12) && x % 2 ? '#7a3e1a' : '#b8683a'); }
        if (id === DZBAN_VODA) for (let x = 5; x < 11; x++) bod(x, 2, '#5a7a8a');
      } else if ([SUROVY_HRNEC, HRNEC, HRNEC_VODA, HRNEC_CISTA, POLEVKA].includes(id)) {
        const [a, tm] = id === SUROVY_HRNEC ? ['#9a8a74', '#6a5e4e'] : ['#c0703a', '#7a3e1a'];
        for (let y = 3; y < 15; y++) {
          const w = y < 5 ? 5 : y === 5 ? 4 : 6 - Math.abs(y - 9.5) * 0.35;
          for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < w) bod(x, y, y === 3 || y === 14 ? tm : id !== SUROVY_HRNEC && (y === 8 || y === 11) && x % 2 ? tm : a);   // pásky = lineární keramika
        }
        const obsah = { [HRNEC_VODA]: '#5a7a8a', [HRNEC_CISTA]: '#8ad0ff', [POLEVKA]: '#c8803a' }[id];
        if (obsah) for (let x = 4; x < 12; x++) bod(x, 3, obsah);
        if (id === HRNEC_CISTA || id === POLEVKA) { bod(6, 1, '#e8f0f8'); bod(7, 0, '#e8f0f8'); bod(9, 1, '#e8f0f8'); bod(10, 0, '#e8f0f8'); }
      } else if (id === PAKA || id === KLESTE || id === TEPLOMER || id === KOMPAS || id === POLENO_SUCHE) {
        if (id === PAKA) { for (let i = 0; i < 14; i++) { bod(1 + i, 12 - Math.round(i * 0.5), '#7a5530'); bod(1 + i, 13 - Math.round(i * 0.5), '#9a6a3a'); } for (let y = 11; y < 15; y++) for (let x = 5; x < 9; x++) if (Math.abs(x - 6.5) < (y - 10) * 0.6) bod(x, y, '#8a8a90'); }
        else if (id === KLESTE) { for (let i = 0; i < 9; i++) { bod(3 + i, 13 - i, '#7a5530'); bod(12 - i, 13 - i, '#7a5530'); } for (let y = 1; y < 5; y++) { bod(7, y, '#d8a050'); bod(8, y, '#d8a050'); } }
        else if (id === TEPLOMER) { for (let y = 1; y < 12; y++) { bod(7, y, '#e8f0f8'); bod(8, y, y > 6 ? '#d83a2a' : '#e8f0f8'); } for (let y = 11; y < 15; y++) for (let x = 6; x < 10; x++) bod(x, y, '#d83a2a'); for (let y = 2; y < 11; y += 2) bod(10, y, '#5a6478'); }
        else if (id === KOMPAS) { for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7) bod(x, y, d > 6 ? '#8a5a20' : '#f0ead8'); } for (let i = 0; i < 5; i++) { bod(7, 2 + i, '#d83a2a'); bod(8, 2 + i, '#d83a2a'); bod(7, 8 + i, '#3a3a40'); bod(8, 8 + i, '#3a3a40'); } }
        else { for (let y = 4; y < 13; y++) for (let x = 1; x < 15; x++) if (Math.abs(y - 8.5) < 4.5 - (x < 3 ? 1 : 0)) bod(x, y, x > 11 ? ((x - 13) ** 2 + (y - 8.5) ** 2 < 3 ? '#d8b878' : '#c8a060') : (y + x) % 5 === 0 ? '#6a5a40' : '#8a7050'); }
      } else if (id === MED_JIDLO || id === VOSK) {
        if (id === MED_JIDLO) { for (let y = 4; y < 15; y++) for (let x = 3; x < 13; x++) bod(x, y, y < 6 ? '#8a5a30' : x === 3 || x === 12 ? '#c8a050' : y > 7 ? '#f0a820' : '#ffd060'); bod(7, 2, '#ffd060'); bod(7, 3, '#ffd060'); }
        else for (let y = 4; y < 13; y++) for (let x = 2; x < 14; x++) bod(x, y, (Math.abs(((x + (y >> 1)) % 4) - 2) < 1) ? '#f0d890' : '#d8b860');
      } else if (id === CAJ_HERMANEK || id === CAJ_MATA) {
        for (let y = 3; y < 15; y++) { const w = y < 5 ? 5 : 6 - Math.abs(y - 9.5) * 0.35; for (let x = 0; x < 16; x++) if (Math.abs(x - 7.5) < w) bod(x, y, y === 3 ? (id === CAJ_HERMANEK ? '#f0d070' : '#7ad08a') : '#c0703a'); }
        bod(6, 1, '#e8f0f8'); bod(9, 0, '#e8f0f8');
      } else if (id === KOLO || id === KOLA_AUTA) {
        const [a, b2] = id === KOLO ? ['#7a5530', '#a8743a'] : ['#1a1a1a', '#9aa0aa'];
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 7.5 && d > 5.5) bod(x, y, a); else if (d < 2) bod(x, y, b2); else if (d < 5.5 && (Math.abs(x - 7.5) < 1 || Math.abs(y - 7.5) < 1)) bod(x, y, b2); }
      } else if (id === VUZ) {
        for (let x = 1; x < 15; x++) for (let y = 4; y < 9; y++) bod(x, y, y === 4 ? '#6a4524' : '#a8743a');
        for (const cx of [4, 11]) for (let y = 8; y < 15; y++) for (let x = cx - 3; x <= cx + 3; x++) if (Math.abs(Math.hypot(x - cx, y - 11.5) - 2.6) < 0.8) bod(x, y, '#5a3a1c');
      } else if (id === MINCE) {
        for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 5.8) bod(x, y, d > 4.6 ? '#8a5a20' : (x === 7 || x === 8) && y > 4 && y < 11 ? '#8a5a20' : '#d8a050'); }
      } else if (id === LIH) {
        for (let y = 2; y < 15; y++) for (let x = 4; x < 12; x++) if (y > 5 || (x > 5 && x < 10)) bod(x, y, y < 4 ? '#6a4524' : x === 4 || x === 11 ? '#9ab0c0' : y > 8 ? '#e8f0d0' : '#c8d8e0');
      } else if (id === MOTOR || id === KAROSERIE || id === AUTO || id === LOKOMOTIVA) {
        if (id === MOTOR) { for (let y = 4; y < 13; y++) for (let x = 2; x < 14; x++) bod(x, y, (x + y) % 3 === 0 ? '#5a6478' : '#8a94a8'); for (const x of [4, 7, 10]) for (let y = 1; y < 4; y++) bod(x, y, '#c8ccd4'); }
        else if (id === LOKOMOTIVA) { for (let y = 5; y < 12; y++) for (let x = 1; x < 11; x++) bod(x, y, '#2a2a30'); for (let y = 2; y < 12; y++) for (let x = 10; x < 15; x++) bod(x, y, '#7a2a1a'); for (let y = 1; y < 5; y++) { bod(3, y, '#3a3a40'); bod(4, y, '#3a3a40'); } for (const x of [3, 8, 12]) { bod(x, 13, '#b02a18'); bod(x + 1, 13, '#b02a18'); bod(x, 14, '#b02a18'); bod(x + 1, 14, '#b02a18'); } }
        else { const c2 = id === AUTO ? '#c0302a' : '#9aa0aa'; for (let y = 6; y < 12; y++) for (let x = 1; x < 15; x++) bod(x, y, c2); for (let y = 3; y < 6; y++) for (let x = 4; x < 11; x++) bod(x, y, x === 4 || x === 10 ? c2 : '#9ad0f0'); if (id === AUTO) for (const x of [4, 11]) for (let y = 11; y < 15; y++) for (let xx = x - 1; xx <= x + 1; xx++) bod(xx, y, '#1a1a1a'); }
      } else if (id === VOR || id === CLUN) {
        if (id === VOR) { for (let y = 4; y < 13; y++) for (let x = 2; x < 14; x++) bod(x, y, (y - 4) % 3 === 0 ? '#4e3a24' : (y - 4) % 3 === 1 ? '#8a5a30' : '#6a4524'); for (const x of [4, 11]) for (let y = 3; y < 14; y++) bod(x, y, '#c8a070'); }
        else { for (let x = 1; x < 15; x++) { const h = x < 3 || x > 12 ? 1 : 3; for (let y = 10 - h; y <= 10; y++) bod(x, y, y === 10 - h ? '#9a6a3a' : '#7a5530'); } for (let x = 3; x < 13; x++) bod(x, 8, '#3a2410'); }
      } else if (id === RYBA || id === PECENA_RYBA || id === UZENA_RYBA) {
        const [a, b2, c2] = id === RYBA ? ['#8aa8c0', '#5a7890', '#d8e4ee'] : id === PECENA_RYBA ? ['#c8843a', '#8a5420', '#f0c890'] : ['#8a5a30', '#5a3a1c', '#c89a5a'];
        for (let y = 5; y < 12; y++) for (let x = 2; x < 12; x++) if ((x - 7) ** 2 / 25 + (y - 8.5) ** 2 / 10 < 1) bod(x, y, y < 7 ? b2 : y > 9 ? c2 : a);
        for (let y = 5; y < 12; y++) if (Math.abs(y - 8.5) <= (y > 8 ? 12 - y : y - 4)) { bod(12, y, a); bod(13, y, b2); bod(14, y, a); }
        bod(4, 7, '#111111');
      } else if (id === UZENE) {
        for (let y = 4; y < 13; y++) for (let x = 2; x < 13; x++) if ((x - 7) ** 2 / 26 + (y - 8.5) ** 2 / 16 < 1) bod(x, y, (x + y) % 4 === 0 ? '#3a1a0c' : x > 9 && y > 9 ? '#5a2a12' : '#7a3a1a');
        for (let i = 0; i < 4; i++) { bod(11 + i, 11 + (i >> 1), '#e8c8a0'); bod(12 + i, 11 + (i >> 1), '#e8c8a0'); }
      } else if (id === ZKAZENE) {
        for (let y = 4; y < 13; y++) for (let x = 2; x < 13; x++) if ((x - 7) ** 2 / 26 + (y - 8.5) ** 2 / 16 < 1) bod(x, y, hash(x, y, 61) < 0.3 ? '#6a8a3a' : '#7a6a4a');
        bod(5, 2, '#6a8a3a'); bod(9, 1, '#6a8a3a'); bod(12, 3, '#6a8a3a');
      } else if (id === UDICE) {
        for (let i = 0; i < 13; i++) { bod(1 + i, 14 - i, '#6a4524'); bod(2 + i, 14 - i, '#9a6a3a'); }
        for (let y = 2; y < 12; y++) bod(14, y, '#d8d8d8');
        bod(13, 12, '#f0ead8'); bod(13, 13, '#f0ead8'); bod(14, 13, '#f0ead8'); bod(15, 12, '#f0ead8');
      } else if (id === POLENO) {
        for (let y = 4; y < 13; y++) for (let x = 1; x < 15; x++) if (Math.abs(y - 8.5) < 4.5 - (x < 3 ? 1 : 0))
          bod(x, y, x > 11 ? ((x - 13) ** 2 + (y - 8.5) ** 2 < 3 ? '#c89a5a' : '#a8743a') : (y + x) % 5 === 0 ? '#4e3a24' : '#684e30');
      } else if (id === BRUSLE) {
        for (let x = 1; x < 15; x++) { bod(x, 12, '#f0ead8'); bod(x, 13, x > 12 ? '#f0ead8' : '#d8d0bc'); }
        bod(14, 11, '#f0ead8'); bod(15, 10, '#f0ead8');
        for (let y = 4; y < 12; y++) for (let x = 3; x < 11; x++) if (y > 8 || x < 7) bod(x, y, y === 10 || x === 4 ? '#6a4a2a' : '#a07448');
      } else if (id === SANE) {
        for (let x = 1; x < 14; x++) bod(x, 13, '#f0ead8');
        bod(14, 12, '#f0ead8'); bod(15, 11, '#f0ead8'); bod(15, 10, '#f0ead8');
        for (const x of [3, 7, 11]) { bod(x, 12, '#6a4524'); bod(x, 11, '#6a4524'); }
        for (let x = 2; x < 14; x++) { bod(x, 10, '#a8743a'); bod(x, 9, '#8a5a30'); }
        for (let y = 5; y < 9; y++) for (let x = 4; x < 11; x++) bod(x, y, '#6a4a2a');
      } else if (id === PILA || id === OCEL_PILA) {
        const [a, b2] = id === PILA ? ['#d8a050', '#8a5a20'] : ['#e2e6ee', '#7a8494'];
        for (let x = 5; x < 16; x++) { bod(x, 7, a); bod(x, 8, a); if (x % 2) bod(x, 9, b2); }
        for (let y = 5; y < 11; y++) for (let x = 0; x < 5; x++) if (!(x > 1 && x < 4 && y > 6 && y < 9)) bod(x, y, '#7a5530');
      } else { ctx.fillStyle = '#888'; ctx.fillRect(4, 4, 8, 8); }
      const url = c.toDataURL();
      ikony.set(id, url); platnaIkon.set(id, c);
      return url;
    }
    function obrazekSazenice(druh) {                 // malý stromek z barev kmene a listí
      const k = barvaBloku(druh.kmen), l = druh.listi ? barvaBloku(druh.listi) : k;
      const px = Array(256).fill('');
      for (let y = 9; y < 16; y++) { px[y * 16 + 7] = k; px[y * 16 + 8] = k; }
      for (let y = 2; y < 10; y++) for (let x = 3; x < 13; x++) if ((x - 7.5) ** 2 / 25 + (y - 5.5) ** 2 / 16 <= 1) px[y * 16 + x] = l;
      return px;
    }
    function registrujVlastni() {
      ikony.clear(); platnaIkon.clear(); drzenyId = undefined;
      texPredmetu.forEach((t) => t.dispose()); texPredmetu.clear();
      for (const id of vlastniIds) { delete BL[id]; delete TEZBA[id]; }
      vlastniIds = [];
      let dlazdice = PRVNI_VLASTNI;
      const volno = () => dlazdice < PRVNI_REZERVOVANA;
      for (const b of dilna.bloky) {
        if (!volno()) break;
        kresliDlazdici(dlazdice, b.px, '#ffffff');
        BL[b.id] = { n: b.n, t: [dlazdice, dlazdice, dlazdice], pevny: 1, barva: prumernaBarva(b.px), vlastni: 1, zvuk: b.zvuk, sviti: b.sviti };
        const nastroj = b.nastroj === 'ruka' ? null : b.nastroj, nutny = !!nastroj && b.nutny;
        TEZBA[b.id] = { tvrdost: b.tvrdost, nastroj, nutny, uroven: nutny ? SILA_UROVNE[b.uroven] : 0, dava: b.id };
        vlastniIds.push(b.id); dlazdice++;
      }
      for (const k of dilna.kytky) {
        if (!volno()) break;
        kresliDlazdici(dlazdice, k.px);
        BL[k.id] = { n: k.n, t: [dlazdice, dlazdice, dlazdice], pevny: 0, kytka: 1, barva: prumernaBarva(k.px, '#e05050') };
        TEZBA[k.id] = { tvrdost: 0.15, dava: k.id };
        vlastniIds.push(k.id); dlazdice++;
      }
      for (const s of dilna.stromy) {
        if (!volno()) break;
        kresliDlazdici(dlazdice, obrazekSazenice(s));
        BL[s.id] = { n: 'Sazenice: ' + s.n, t: [dlazdice, dlazdice, dlazdice], pevny: 0, kytka: 1, sazenice: s, barva: s.listi ? barvaBloku(s.listi) : barvaBloku(s.kmen) };
        TEZBA[s.id] = { tvrdost: 0.15, dava: s.id };
        vlastniIds.push(s.id); dlazdice++;
      }
      if (tex) tex.needsUpdate = true;
    }
    // bloky ze smazaných návrhů zmizí ze světa i z batohu
    function vycistiNezname() {
      for (let i = 0; i < svetData.length; i++) { const id = svetData[i]; if (id && !BL[id]) svetData[i] = A; }
      for (const [k, id] of zmeny) if (id && !BL[id]) zmeny.set(k, A);
      for (const k of Object.keys(batoh)) if (/^\d+$/.test(k) && !BL[+k]) delete batoh[k];
    }
    // kresby nových bloků: rudy, pec, postel, pochodeň
    {
      const px = (fn) => { const a = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) a.push(fn(x, y) || ''); return a; };
      const kamen = (x, y) => { const b = hash(x >> 1, y >> 1, 3) < .25 ? 0.8 : 1, v = 0.9 + hash(x, y, 9) * 0.2; const c = Math.round(128 * b * v); return '#' + [c, c, Math.round(c * 1.04)].map((n) => Math.min(255, n).toString(16).padStart(2, '0')).join(''); };
      const skvrny = (x, y, s) => hash(x >> 1, y >> 1, s) < 0.18 && hash(x, y, s + 1) < 0.85;
      kresliDlazdici(13, px((x, y) => skvrny(x, y, 41) ? (hash(x, y, 2) < 0.5 ? '#1a1a1c' : '#2c2c30') : kamen(x, y)));
      kresliDlazdici(14, px((x, y) => skvrny(x, y, 57) ? (hash(x, y, 3) < 0.5 ? '#d9a27a' : '#b97c55') : kamen(x, y)));
      kresliDlazdici(112, px((x, y) => (x >= 4 && x <= 11 && y >= 8 && y <= 13) ? (y >= 11 ? (hash(x, y, 7) < 0.5 ? '#ff8a1e' : '#ffd040') : '#1c1c1e')
        : (y === 0 || y === 15 || x === 0 || x === 15) ? '#4a4a50' : kamen(x, y)));
      kresliDlazdici(113, px((x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? '#4a4a50' : kamen(x, y)));
      kresliDlazdici(114, px((x, y) => y < 5 ? (x === 0 || x === 15 || y === 0 ? '#d8d8d0' : '#f4f4ee') : (x + y) % 6 === 0 ? '#a82c2c' : '#c03838'));
      kresliDlazdici(115, px((x, y) => y < 6 ? ((x + y) % 6 === 0 ? '#a82c2c' : '#c03838') : y < 9 ? '#f4f4ee' : (x % 5 === 0 ? '#5a3e22' : '#7a5530')));
      const prkno = (x, y) => (y % 4 === 3) ? '#7a5530' : (x + y * 3) % 7 === 0 ? '#9a6a3a' : '#b0844a';
      // truhlárna: nahoře deska s pilkou a kladívkem, z boku nohy stolu
      kresliDlazdici(117, px((x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? '#6a4524'
        : (y >= 3 && y <= 5 && x >= 2 && x <= 10) ? (y === 5 && x % 2 ? '#8a8a90' : '#c8c8d0')
        : (x >= 11 && x <= 13 && y >= 3 && y <= 12) ? (y <= 5 ? '#6a6a70' : '#7a4a22') : prkno(x, y)));
      kresliDlazdici(118, px((x, y) => y < 4 ? prkno(x, y) : (x <= 2 || x >= 13) ? '#6a4524' : y === 9 ? '#7a5530' : ''));
      kresliDlazdici(116, px((x, y) => (x === 7 || x === 8) && y >= 6 ? '#7a5530' : (y >= 2 && y <= 5 && x >= 6 && x <= 9) ? (y <= 3 ? '#ffe070' : '#ff9a20') : (y === 1 && (x === 7 || x === 8)) ? '#fff4b0' : ''));
    }
    kresliDlazdiceObvodu(kresliDlazdici, hash);
    {                                                  // listí s ovocem (125–127) a žebřík (156)
      const px = (fn) => { const a = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) a.push(fn(x, y) || ''); return a; };
      const listi = (x, y) => { const v = hash(x, y, 18); return v < 0.12 ? '#244620' : v < 0.5 ? '#3e7632' : '#4a8a3a'; };
      const plody = [[3, 3], [10, 2], [6, 8], [12, 9], [2, 12], [9, 13]];
      [['#d83a2a', '#ff8a7a'], ['#c8d040', '#f0f090'], ['#5a3a8a', '#9a7ac8']].forEach(([b, svetla], i) => kresliDlazdici(125 + i, px((x, y) => {
        for (const [a, c] of plody) { const d = (x - a) ** 2 + (y - c) ** 2; if (d <= 2) return d === 0 ? svetla : b; }
        return listi(x, y);
      })));
      const kamen = (x, y) => { const v = 112 + Math.round(hash(x, y, 21) * 22); return `rgb(${v},${v},${v + 4})`; };
      const skvrny = (x, y, s) => hash(x >> 1, y >> 1, s) < 0.2 && hash(x, y, s + 1) < 0.85;
      kresliDlazdici(157, px((x, y) => skvrny(x, y, 71) ? (hash(x, y, 72) < 0.5 ? '#3a9a7a' : '#d8783a') : kamen(x, y)));   // měď
      kresliDlazdici(158, px((x, y) => skvrny(x, y, 81) ? (hash(x, y, 82) < 0.5 ? '#f0f2f6' : '#a8b0c0') : kamen(x, y)));   // cín
      kresliDlazdici(159, px((x, y) => (x >= 5 && x <= 10 && y >= 9 && y <= 13) ? (y >= 11 ? (hash(x, y, 9) < 0.5 ? '#ff6a1e' : '#ffd040') : '#2a1a14')
        : (y % 4 === 3 || (x + (y >> 2) * 4) % 8 === 7) ? '#5a3428' : '#8a4a3a'));                                        // vysoká pec z cihel
      kresliDlazdici(160, px((x, y) => (x - 7.5) ** 2 + (y - 7.5) ** 2 < 16 ? (hash(x, y, 4) < 0.5 ? '#ff8a1e' : '#2a1a14') : '#6a3a2e'));
      kresliDlazdici(161, px((x, y) => (y >= 12 && (x + y) % 3 !== 0) ? '#6a4524' : (y >= 4 && y < 12 && Math.abs(x - 7.5) < (12 - y) * 0.6)
        ? ((x + y * 2) % 3 === 0 ? '#ffe070' : y > 8 ? '#ff6a1e' : '#ffb030') : ''));                                    // ohniště
      {                                                // sníh, ohniště bez ohně, plameny, truhla
        const ac = atlasCanvas.getContext('2d'), travaBok = ac.getImageData(16, 0, 16, 16).data;
        const snih = (x, y) => { const v = hash(x, y, 33); return v < 0.15 ? '#d0e0ec' : v < 0.3 ? '#f8fcff' : '#eaf2f8'; };
        kresliDlazdici(162, px((x, y) => snih(x, y)));
        kresliDlazdici(163, px((x, y) => (y < 3 || (y === 3 && hash(x, 3, 34) < 0.6)) ? snih(x, y)
          : `rgb(${travaBok[(y * 16 + x) * 4]},${travaBok[(y * 16 + x) * 4 + 1]},${travaBok[(y * 16 + x) * 4 + 2]})`));
        const kameny = (x, y) => (y >= 12 && (x <= 3 || x >= 12 || y === 15)) ? (hash(x, y, 5) < 0.5 ? '#8a8a90' : '#6a6a70') : '';
        kresliDlazdici(164, px((x, y) => kameny(x, y) || ((y === 11 || y === 12) && x > 3 && x < 12 ? (x % 3 ? '#6a4524' : '#4a3018') : '')));
        kresliDlazdici(165, px((x, y) => { const v = hash(x, y, 66); const vyska = 4 + Math.abs(Math.sin(x * 1.7)) * 9;
          return y > 15 - vyska ? (y > 12 ? (v < 0.5 ? '#ff4a10' : '#ff8a1e') : v < 0.3 ? '#ffe070' : '#ffb030') : ''; }));
        const prkno = (x, y) => (y % 4 === 3) ? '#6a4a28' : (x + y * 3) % 7 === 0 ? '#8a5a30' : '#a8743a';
        kresliDlazdici(166, px((x, y) => (x === 0 || x === 15 || y === 0 || y === 15) ? '#4a3018' : (y >= 6 && y <= 7) ? '#3a2410'
          : (x >= 7 && x <= 8 && y >= 6 && y <= 9) ? '#c8c8d0' : prkno(x, y)));
        kresliDlazdici(167, px((x, y) => (x === 0 || x === 15 || y === 0 || y === 15) ? '#4a3018' : prkno(x, y)));
        const kuze = (x, y) => (hash(x, y, 8) < 0.2 ? '#7a5434' : '#a07448');
        kresliDlazdici(168, px((x, y) => (x === 0 || x === 15) ? '#4a3018' : y < 6 ? kuze(x, y) : (x >= 6 && x <= 9 && y >= 7) ? '#2a1a10' : prkno(x, y)));
        kresliDlazdici(170, px((x, y) => (x === 0 || x === 15) ? '#7a5530' : (x + y) % 6 === 0 ? '#a82c2c' : (y % 8 === 3 ? '#e8d0b0' : '#c03838')));
        kresliDlazdici(169, px((x, y) => (x === 0 || x === 15 || y === 0 || y === 15) ? '#4a3018' : kuze(x, y)));
      }
      // led, hranice dřeva (konce polen, kůra), štípací špalek, pilařský kozlík (171–177)
      kresliDlazdici(171, px((x, y) => { const v = hash(x, y, 91); return (x - y === 3 || x - y === 4 || (x - y === -6 && x > 4)) ? 'rgba(255,255,255,0.85)' : v < 0.15 ? 'rgba(150,200,230,0.8)' : 'rgba(190,228,246,0.75)'; }));
      kresliDlazdici(172, px((x, y) => { const cx = (x & 7) - 3.5, cy = (y & 7) - 3.5, d = Math.hypot(cx, cy); return d > 3.9 ? '#3a2410' : d > 3 ? '#684e30' : Math.floor(d * 1.3) % 2 ? '#c89a5a' : '#a8743a'; }));
      kresliDlazdici(173, px((x, y) => (y % 4 === 0) ? '#3a2410' : ((x + (y >> 2) * 5) % 9 === 0 ? '#4e3a24' : (y % 4 === 1 ? '#7a5530' : '#684e30'))));
      kresliDlazdici(174, px((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); if (x === 8 && y > 2 && y < 13) return '#3a2410'; return d > 6.5 ? '#684e30' : Math.floor(d) % 2 ? '#b28c58' : '#9e7a4a'; }));
      kresliDlazdici(175, px((x, y) => (x % 4 === 0 ? '#4e3a24' : hash(x, y, 93) < 0.2 ? '#5a4228' : '#684e30')));
      kresliDlazdici(176, px((x, y) => (y >= 5 && y <= 10) ? (y === 5 || y === 10 ? '#6a4524' : (x + y * 3) % 7 === 0 ? '#8a5a30' : '#a8743a') : (x === 3 || x === 12) ? '#5a3a1c' : '#3a2a1c'));
      kresliDlazdici(177, px((x, y) => (Math.abs(x - y) <= 1 || Math.abs(x + y - 15) <= 1) ? '#7a5530' : y < 3 ? '#a8743a' : '#2a1e14'));
      {
        const vapenec = (x, y) => (hash(x, y, 95) < 0.25 ? '#b8a888' : (x + y) % 5 === 0 ? '#f0e6d0' : '#d8cbb0');
        kresliDlazdici(178, px((x, y) => (Math.abs(x - 7.5) < (16 - y) * 0.28 + 0.4 ? vapenec(x, y) : '')));   // visí ze stropu
        kresliDlazdici(179, px((x, y) => (Math.abs(x - 7.5) < (y + 1) * 0.28 + 0.4 ? vapenec(x, y) : '')));    // roste ze země
        const skala = (x, y) => { const v = 104 + Math.round(hash(x, y, 97) * 30); return `rgb(${v + 10},${v + 2},${v - 6})`; };
        const okr = '#a83a1a', cerna = '#2a2220';
        const obrazy = [
          (x, y) => ((x - 7) ** 2 / 25 + (y - 7) ** 2 / 12 < 1 || (x >= 3 && x <= 4 && y > 8 && y < 13) || (x >= 9 && x <= 10 && y > 8 && y < 13) || (x === 1 && y > 6 && y < 12) || (x === 2 && y === 11) ? okr
            : (x === 2 && (y === 7 || y === 8)) ? '#e8e0d0' : ''),                                                             // mamut s chobotem a klem
          (x, y) => ((x - 8) ** 2 / 16 + (y - 9) ** 2 / 5 < 1 || ((x === 4 || x === 11) && y > 10 && y < 14) || (x === 12 && y > 5 && y < 9) || (x === 13 && y === 5)
            || (y === 3 && x > 9 && x < 15) || ((x === 10 || x === 14) && y === 2) ? cerna : ''),                              // sob s parohy
          (x, y) => ((x - 7) ** 2 / 20 + (y - 8) ** 2 / 6 < 1 || (x >= 11 && x <= 12 && y >= 4 && y <= 7) || (x >= 12 && x <= 14 && y >= 3 && y <= 4)
            || ((x === 4 || x === 10) && y > 9 && y < 14) || (x === 2 && y > 7 && y < 12) ? (y < 8 ? cerna : okr) : ''),        // kůň
          (x, y) => { const ruka = (x >= 5 && x <= 10 && y >= 8 && y <= 13) || ([5, 7, 9].includes(x) && y >= 3 && y < 8) || (x === 11 && y >= 6 && y < 10) || (x === 3 && y >= 7 && y < 10) || (x === 4 && y === 9);
            return ruka ? '' : (Math.hypot(x - 7.5, y - 8) < 7.5 && hash(x, y, 99) < 0.8 ? okr : ''); },                         // otisk ruky: barva vyfoukaná kolem dlaně
        ];
        obrazy.forEach((fn, i) => kresliDlazdici(180 + i, px((x, y) => fn(x, y) || skala(x, y))));
      }
      {
        const kov = (x, y) => (hash(x, y, 77) < 0.2 ? '#4a4a54' : '#62626e');
        const prk = (x, y) => (y % 4 === 3 ? '#6a4a28' : (x + y * 3) % 7 === 0 ? '#8a5a30' : '#a8743a');
        kresliDlazdici(184, px((x, y) => (y >= 4 && y <= 11 && x >= 1 && x <= 14) ? (y === 4 ? '#9a9aa8' : kov(x, y)) : '#5a5a60'));               // kovadlina shora
        kresliDlazdici(185, px((x, y) => (y < 5 ? kov(x, y) : y < 11 ? (x >= 5 && x <= 10 ? kov(x, y) : '') : (x >= 2 && x <= 13 ? '#4a4a54' : '')) || '#6a6a70'));
        kresliDlazdici(186, px((x, y) => (y >= 2 && y <= 9 && x >= 1 && x <= 14) ? (y === 2 || y === 9 || x === 1 || x === 14 ? '#6a4524' : (y === 5 || y === 7) && x > 3 && x < 12 && x % 3 ? '#2a1a10' : '#c8945a')
          : (x >= 7 && x <= 8 && y > 9) ? '#6a4524' : ''));                                                                                       // cedule na kůlu
        kresliDlazdici(187, px((x, y) => ((x >> 2) % 2 ? '#c04a3a' : '#f0e0c0')));                                                               // pruhovaná stříška
        kresliDlazdici(188, px((x, y) => (y < 4 ? ((x >> 2) % 2 ? '#c04a3a' : '#f0e0c0') : y < 9 ? '' : prk(x, y)) || '#3a2a1c'));
        kresliDlazdici(189, px((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 2 ? '#3a2410' : d < 7.5 && (Math.abs(x - 7.5) < 1 || Math.abs(y - 7.5) < 1) ? '#7a5530' : d >= 6 && d < 7.5 ? '#5a3a1c' : prk(x, y); }));
        kresliDlazdici(190, px((x, y) => prk(x, y)));
        const cihla = (x, y) => (y % 4 === 3 || (x + ((y >> 2) % 2 ? 4 : 0)) % 8 === 7) ? '#6a3a2a' : hash(x, y, 31) < 0.3 ? '#7a4232' : '#9a5040';
        kresliDlazdici(192, px((x, y) => cihla(x, y)));                                                                             // komín z boku
        kresliDlazdici(193, px((x, y) => (x >= 3 && x <= 12 && y >= 3 && y <= 12) ? (hash(x, y, 33) < 0.3 ? '#2a2a2a' : '#141414') : cihla(x, y)));   // průduch
        const hlinaB = (x, y) => { const v = hash(x, y, 13); return v < 0.3 ? '#6a4a30' : '#7e5a3c'; };
        kresliDlazdici(194, px((x, y) => (hash(x >> 1, y >> 1, 41) < 0.55 ? (hash(x, y, 42) < 0.5 ? '#b0502a' : '#c8682a') : '#8a4a2a')));        // rezavá půda
        kresliDlazdici(195, px((x, y) => (hash(x >> 1, y >> 1, 43) < 0.35 ? (hash(x, y, 44) < 0.5 ? '#3aa07a' : '#2a8a9a') : (hash(x, y, 45) < 0.3 ? '#7a7a80' : '#8a8a90'))));   // měděnka
        kresliDlazdici(196, px((x, y) => (hash(x, y, 46) < 0.18 ? '#4a4a52' : hash(x, y, 47) < 0.5 ? '#d8dce4' : '#b8bcc4')));                      // cínový štěrk
        kresliDlazdici(197, px((x, y) => (hash(x >> 1, y >> 1, 48) < 0.6 ? (hash(x, y, 49) < 0.3 ? '#3a3a40' : '#1e1e22') : hlinaB(x, y))));      // uhelný výchoz
        const stonek = (x, y) => (x === 7 || x === 8) && y > 7 ? '#3a7a2a' : '';
        kresliDlazdici(198, px((x, y) => { for (const [a, b] of [[4, 4], [11, 5], [7, 8]]) { const d = Math.hypot(x - a, y - b); if (d < 1.2) return '#f0c020'; if (d < 2.6) return '#fafaf0'; } return (x === 4 || x === 11 || x === 7) && y > 5 ? '#4a8a3a' : ''; }));   // heřmánek
        kresliDlazdici(199, px((x, y) => (Math.abs(x - 7.5) < 3.5 - Math.abs(y - 10) * 0.5 && y > 5) ? ((x === 7 || x === 8) ? '#2a6a2a' : '#4a8a3a') : stonek(x, y) || ((x === 7 || x === 8) && y >= 1 && y < 5 ? '#8a7a4a' : '')));   // jitrocel
        kresliDlazdici(200, px((x, y) => { const v = hash(x, y, 51); return ((x - 7.5) ** 2 / 20 + (y - 7) ** 2 / 30 < 1 && v < 0.75) ? (v < 0.2 ? '#3a8a4a' : '#5ab86a') : stonek(x, y); }));   // máta
        const plast = (x, y) => (Math.abs(((x + (y >> 1)) % 4) - 2) < 1 ? '#c8a040' : '#a8802a');
        kresliDlazdici(201, px((x, y) => (x >= 3 && x <= 12 && y >= 2) ? ((x - 7.5) ** 2 + (y - 9) ** 2 < 4 ? '#3a2410' : plast(x, y)) : '#684e30'));   // divoký úl na kmeni
        kresliDlazdici(202, px((x, y) => plast(x, y)));
        kresliDlazdici(203, px((x, y) => (y % 4 === 3 ? '#8a5a30' : '#d8b050')));
        kresliDlazdici(204, px((x, y) => (y % 5 === 4 ? '#8a5a30' : y > 10 && x >= 6 && x <= 9 ? '#2a1a10' : '#c8a050')));
        kresliDlazdici(205, px((x, y) => { const v = hash(x >> 1, y >> 1, 81); return (x + y) % 9 === 0 ? '#5a5a62' : v < 0.3 ? '#6a6a72' : v < 0.7 ? '#82828a' : '#92929a'; }));   // balvan
        kresliDlazdici(206, px((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 2 ? '#3a3a40' : d < 6 ? (Math.abs(d - 4) < 0.8 ? '#5a3a1c' : '#9a6a3a') : prk(x, y); }));   // kladka shora (kolo)
        kresliDlazdici(207, px((x, y) => (x === 7 || x === 8) ? '#c8a070' : y < 4 ? prk(x, y) : (Math.hypot(x - 7.5, y - 9) < 4 ? '#9a6a3a' : '')));   // kladka z boku: kolo a lano
        kresliDlazdici(208, px((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 1.2) return '#3a2410'; if (x > 7 && Math.abs(y - 7.5) < 0.8) return '#4a4a52'; if (d > 6 && d < 7 && (Math.round(Math.atan2(y - 7.5, x - 7.5) * 12 / Math.PI) % 2 === 0)) return '#3a3a40'; return d < 7.5 ? '#b8b8c0' : ''; }) );   // sluneční hodiny
        kresliDlazdici(209, px((x, y) => (Math.hypot(x - 7.5, y - 8) < 6 ? (x < 4 ? '#d8783a' : x > 11 ? '#9aa0aa' : (x + y) % 5 === 0 ? '#c03030' : '#d83a2a') : '')));   // jablko s mědí a železem
        kresliDlazdici(191, px((x, y) => (x === 3 || x === 4 || x === 11 || x === 12) ? '#9aa0aa' : (y % 4 === 1 || y % 4 === 2) ? '#6a4524' : '#5a4a3a'));   // koleje
      }
      kresliDlazdici(156, px((x, y) => (x === 2 || x === 3 || x === 12 || x === 13) ? (x === 2 || x === 12 ? '#6a4524' : '#8a5a30')
        : (y % 4 === 1 || y % 4 === 2) && x > 3 && x < 12 ? (y % 4 === 1 ? '#b0844a' : '#7a5530') : ''));
    }
    {                                                  // kresby statku: pole, obilí, plot
      const px = (fn) => { const a = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) a.push(fn(x, y) || ''); return a; };
      kresliDlazdici(119, px((x, y) => (y % 4 < 2) ? (hash(x, y, 5) < 0.3 ? '#3a2412' : '#4a3018') : (hash(x, y, 6) < 0.3 ? '#7a5030' : '#6a4426')));
      const stebla = [2, 5, 8, 11, 14];
      const obili = (od, barva, klasy) => px((x, y) => {
        if (!stebla.includes(x) && !stebla.includes(x - 1)) return '';
        const s = stebla.includes(x) ? x : x - 1, v = od + (s * 7) % 3;
        if (y < v) return '';
        if (klasy && y < v + 5) return (x === s) ? '#e8c850' : '#c8a030';
        return x === s ? barva : (y % 3 ? barva : '');
      });
      kresliDlazdici(120, obili(12, '#5aa040'));
      kresliDlazdici(121, obili(8, '#5aa040'));
      kresliDlazdici(122, obili(4, '#8ab040'));
      kresliDlazdici(123, obili(1, '#c8a840', true));
      kresliDlazdici(124, px((x, y) => ((x >= 1 && x <= 3) || (x >= 12 && x <= 14)) ? (x === 1 || x === 14 ? '#6a4a28' : '#9a7040')
        : ((y >= 3 && y <= 5) || (y >= 9 && y <= 11)) ? (y === 5 || y === 11 ? '#7a5530' : '#b08450') : ''));
    }
    registrujVlastni();

    // Strom podle druhu z Dílny. "nastav" zapisuje bloky (při růstu sazenice se i ukládají).
    function strom(x, y, z, druh, nastav = setRaw) {
      const kmen = BL[druh.kmen] && !BL[druh.kmen].kytka ? druh.kmen : KMEN;
      const listi = druh.listi ? (BL[druh.listi] && !BL[druh.listi].kytka ? druh.listi : LISTI) : 0;
      let i = 0;
      const nahoda = () => hash(x * 7 + (i++), z * 13, seed + 3);
      for (const [dx, dy, dz, t] of bunkyStromu(druh, nahoda)) {
        const id = t === 'k' ? kmen : listi; if (!id) continue;
        const X = x + dx, Y = y + dy, Z = z + dz;
        if (!uvnitr(X, Y, Z)) continue;
        const ted = get(X, Y, Z);
        let co = id;
        if (t !== 'k' && LISTI_OVOCE[druh.ovoce] && hash(X * 3 + Y, Z * 5, seed + 77) < 0.22) co = LISTI_OVOCE[druh.ovoce];
        if (ted === A || jeSnih(ted) || BL[ted]?.kytka || (t === 'k' && ted === listi)) nastav(X, Y, Z, co);
      }
    }
    const PRAMENY = [];
    function generuj() {
      svetData.fill(0);
      const vysky = new Int16Array(NX * NZ);
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const hory = Math.max(0, fbm(x / 80, z / 80, seed + 333) - 0.52) * 55;      // pohoří: vysoké skalnaté vrcholy
        const h = Math.max(3, Math.min(NY - 5, Math.floor(fbm(x / 34, z / 34, seed) * 22 + fbm(x / 14, z / 14, seed + 99) * 7 - 1 + hory)));
        vysky[z * NX + x] = h;
        for (let y = 0; y <= Math.max(h, MORE); y++) {
          let id;
          if (y === 0) id = PODLOZI;
          else if (y < h - 3) id = KAMEN;
          else if (y < h) id = h <= MORE + 1 ? PISEK : HLINA;
          else if (y === h) id = h <= MORE + 1 ? PISEK : h >= 24 ? KAMEN : TRAVA;   // nad hranicí lesa jen skála   // kopce: tráva, na ní jen tenká vrstva sněhu (ne celá zasněžená kostka)
          else id = VODA;
          svetData[idx(x, y, z)] = id;
        }
        if (h >= 14 && h > MORE + 1 && h + 1 < NY) svetData[idx(x, h + 1, z)] = h >= 26 ? SNIH_VRSTVA3 : h >= 20 ? SNIH_VRSTVA2 : SNIH_VRSTVA;   // na horách víc sněhu
      }
      // prameny: vysoko v horách vyvěrá voda a stéká dolů jako potok
      PRAMENY.length = 0;
      for (let i = 0; i < Math.round(3 * PLOCHA); i++) {
        const X = 4 + Math.floor(hash(i, 71, seed + 1300) * (NX - 8)), Z = 4 + Math.floor(hash(71, i, seed + 1301) * (NZ - 8)), h = vysky[Z * NX + X];
        if (h < 22) continue;
        svetData[idx(X, h, Z)] = PRAMEN; if (h + 1 < NY) svetData[idx(X, h + 1, Z)] = A;
        PRAMENY.push([X, h, Z]);
      }
      // uhlí a železo v kameni: žíly 3–6 bloků
      const zila = (id, kolik, sul, hluboko) => {
        for (let i = 0; i < kolik; i++) {
          let X = Math.floor(hash(i, id, seed + sul) * NX), Z = Math.floor(hash(id, i, seed + sul + 1) * NZ);
          const h = vysky[Z * NX + X], yMax = hluboko ? Math.min(6, h - 4) : h - 3;
          if (yMax < 1) continue;
          let Y = 1 + Math.floor(hash(i, X, seed + sul + 2) * yMax);
          const delka = 3 + Math.floor(hash(Z, i, seed + sul + 3) * 4);
          for (let k = 0; k < delka; k++) {
            if (get(X, Y, Z) === KAMEN) setRaw(X, Y, Z, id);
            const smer = Math.floor(hash(k, i, seed + sul + id) * 6);
            if (smer === 0) X++; else if (smer === 1) X--; else if (smer === 2) Z++; else if (smer === 3) Z--; else if (smer === 4) Y++; else Y = Math.max(1, Y - 1);
          }
        }
      };
      zila(UHLI_RUDA, Math.round(45 * PLOCHA), 301, false);
      zila(ZELEZO_RUDA, Math.round(25 * PLOCHA), 401, true);
      zila(MED_RUDA, Math.round(35 * PLOCHA), 501, false);
      zila(CIN_RUDA, Math.round(25 * PLOCHA), 601, false);
      // ložiska: na povrchu je prozradí zbarvená půda (rezavá = železo, zelená = měď, světlý štěrk = cín, černá = uhlí),
      // pod ní je v kameni hodně rudy. Na mapě (K) jsou vidět jako barevné skvrny.
      const lozisko = (ruda, povrch, kolik, sul) => {
        for (let i = 0; i < kolik; i++) {
          const X = 8 + Math.floor(hash(i, sul, seed + 700) * (NX - 16)), Z = 8 + Math.floor(hash(sul, i, seed + 701) * (NZ - 16));
          if (vysky[Z * NX + X] <= MORE + 1) continue;
          const r = 2.5 + hash(i, X, seed + 702) * 2;
          for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
            const x = X + dx, z = Z + dz; if (!uvnitr(x, 0, z)) continue;
            const d = Math.hypot(dx, dz) + (hash(x, z, seed + 703) - 0.5) * 1.6, h = vysky[z * NX + x];
            if (d > r || h <= MORE + 1) continue;
            if (hash(x, z, seed + 704 + sul) < 0.8) { setRaw(x, h, z, povrch); if (get(x, h + 1, z) === SNIH_VRSTVA) setRaw(x, h + 1, z, A); }
            for (let y = Math.max(1, h - 9); y <= h - 4; y++) if (get(x, y, z) === KAMEN && hash(x * 7 + y, z, seed + 705 + sul) < 0.55 * (1 - d / (r + 1.5))) setRaw(x, y, z, ruda);
          }
        }
      };
      lozisko(ZELEZO_RUDA, ZELEZITA_PUDA, 10, 11); lozisko(MED_RUDA, MEDENKA, 10, 12); lozisko(CIN_RUDA, CINOVY_STERK, 8, 13); lozisko(UHLI_RUDA, UHELNY_VYCHOZ, 14, 14);
      // propast Macocha: svislá propast s jezírkem na dně, z ní podzemní řeka (jako Punkva) do dómu s krápníky
      {
        const mx = Math.floor(NX * 0.72 + (hash(1, 2, seed + 900) - 0.5) * NX * 0.12), mz = Math.floor(NZ * 0.3 + (hash(3, 4, seed + 900) - 0.5) * NZ * 0.12);
        const rx = 5, rz = 7, DNO = 2;
        MACOCHA = { x: mx + 0.5, z: mz + 0.5, r: rz };
        const kutej = (X, Y, Z, id) => { if (uvnitr(X, Y, Z) && Y > 0) svetData[idx(X, Y, Z)] = id; };
        const vyskaV = (X, Z) => (uvnitr(X, 0, Z) ? vysky[Z * NX + X] : 0);
        for (let dz = -rz - 3; dz <= rz + 3; dz++) for (let dx = -rx - 3; dx <= rx + 3; dx++) {
          const X = mx + dx, Z = mz + dz; if (!uvnitr(X, 0, Z)) continue;
          const e = (dx / rx) ** 2 + (dz / rz) ** 2 + (hash(X, Z, seed + 901) - 0.5) * 0.25, h = vyskaV(X, Z);
          if (e < 1) {
            for (let y = DNO + 1; y < NY; y++) svetData[idx(X, y, Z)] = A;
            svetData[idx(X, DNO, Z)] = e < 0.35 ? VODA : KAMEN;         // jezírko na dně
            svetData[idx(X, 1, Z)] = KAMEN;
          } else if (e < 1.8) {                                         // kolem propasti skalní stěny
            for (let y = DNO; y <= h; y++) { const id = svetData[idx(X, y, Z)]; if (id && id !== VODA) svetData[idx(X, y, Z)] = KAMEN; }
          }
        }
        // podzemní řeka: tunel od dna propasti, vlní se; po dně teče voda
        let tx = mx, tz = mz, uhel = hash(5, 6, seed + 902) * Math.PI * 2;
        let x0 = mx, x1 = mx, z0 = mz, z1 = mz;
        for (let i = 0; i < 46; i++) {
          uhel += (hash(i, 7, seed + 903) - 0.5) * 0.5;
          tx += Math.cos(uhel); tz += Math.sin(uhel);
          const X = Math.round(tx), Z = Math.round(tz);
          for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
            if (a * a + b * b > 5) continue;
            const h = vyskaV(X + a, Z + b);
            for (let y = DNO; y <= DNO + 4; y++) if (y < h - 1) kutej(X + a, y, Z + b, y === DNO && a * a + b * b <= 1 ? VODA : A);
            kutej(X + a, DNO - 1, Z + b, KAMEN);
          }
          x0 = Math.min(x0, X - 7); x1 = Math.max(x1, X + 7); z0 = Math.min(z0, Z - 7); z1 = Math.max(z1, Z + 7);
        }
        const DX = Math.round(tx), DZ = Math.round(tz);              // dóm na konci řeky
        for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) for (let y = DNO; y <= DNO + 6; y++) {
          if ((a * a + b * b) / 36 + ((y - DNO - 2) ** 2) / 16 > 1 || y >= vyskaV(DX + a, DZ + b) - 1) continue;
          kutej(DX + a, y, DZ + b, A);
        }
        // krápníky: pod skalním stropem visí, na suché podlaze rostou
        for (let Z = Math.max(0, z0); Z <= Math.min(NZ - 1, z1); Z++) for (let X = Math.max(0, x0); X <= Math.min(NX - 1, x1); X++)
          for (let y = DNO; y <= DNO + 6; y++) {
            if (svetData[idx(X, y, Z)] !== A) continue;
            const nad = svetData[idx(X, y + 1, Z)], pod = svetData[idx(X, y - 1, Z)], r = hash(X * 3 + y, Z, seed + 904);
            if (nad === KAMEN && r < 0.16) svetData[idx(X, y, Z)] = KRAPNIK_STROP;
            else if (pod === KAMEN && r > 0.9) svetData[idx(X, y, Z)] = KRAPNIK_DNO;
          }
      }

      // vlastní bloky z Dílny: ostrůvky na povrchu, nebo ruda v kameni (v podzemí / hluboko)
      for (const b of dilna.bloky) {
        if (!BL[b.id] || b.vyskyt === 'nikde' || !b.cetnost) continue;
        const kolik = Math.round(b.cetnost * PLOCHA * (b.vyskyt === 'povrch' ? 4 : b.vyskyt === 'hluboko' ? 5 : 9));
        for (let i = 0; i < kolik; i++) {
          const x = Math.floor(hash(i, b.id, seed + 11) * NX), z = Math.floor(hash(b.id, i, seed + 13) * NZ);
          const h = vysky[z * NX + x];
          if (b.vyskyt === 'povrch') {
            const r = 1 + Math.floor(hash(i, z, seed + 17) * 2);
            for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
              if (dx * dx + dz * dz > r * r + 0.5) continue;
              const X = x + dx, Z = z + dz; if (!uvnitr(X, 0, Z)) continue;
              const h2 = vysky[Z * NX + X];
              if ([TRAVA, PISEK, HLINA].includes(get(X, h2, Z))) setRaw(X, h2, Z, b.id);
            }
          } else {
            const yMin = b.vyskyt === 'hluboko' ? 1 : 2, yMax = b.vyskyt === 'hluboko' ? Math.min(4, h - 4) : h - 4;
            if (yMax < yMin) continue;
            let X = x, Y = yMin + Math.floor(hash(i, x, seed + 19) * (yMax - yMin + 1)), Z = z;
            const delka = 3 + Math.floor(hash(z, i, seed + 23) * 4);     // žíla 3–6 bloků
            for (let k = 0; k < delka; k++) {
              if (get(X, Y, Z) === KAMEN) setRaw(X, Y, Z, b.id);
              const smer = Math.floor(hash(k, i, seed + b.id) * 6);
              if (smer === 0) X++; else if (smer === 1) X--; else if (smer === 2) Z++; else if (smer === 3) Z--; else if (smer === 4) Y++; else Y = Math.max(1, Y - 1);
            }
          }
        }
      }
      // stromy a kytky z Dílny (četnost 0–10)
      const druhy = dilna.stromy.filter((s) => s.cetnost > 0);
      const soucet = druhy.reduce((a, s) => a + s.cetnost, 0);
      for (let z = 3; z < NZ - 3; z++) for (let x = 3; x < NX - 3; x++) {
        const h = vysky[z * NX + x];
        if (get(x, h, z) !== TRAVA && get(x, h, z) !== SNIH_TRAVA) continue;
        if (soucet && hash(x, z, seed + 7) < soucet * 0.0018) {
          let r = hash(x, z, seed + 8) * soucet;
          strom(x, h + 1, z, druhy.find((s) => (r -= s.cetnost) < 0) || druhy[0]);
          if (hash(x, z, seed + 62) < 0.07) {                  // divoký včelí úl na kmeni
            const [a2, b2] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(hash(z, x, seed + 63) * 4)];
            if (get(x + a2, h + 3, z + b2) === A && get(x, h + 3, z) !== A) setRaw(x + a2, h + 3, z + b2, VCELI_UL);
          }
          continue;
        }
        if (get(x, h + 1, z) !== A) continue;
        if (get(x, h, z) === TRAVA) {                          // léčivé byliny na louce
          const b = hash(x, z, seed + 61);
          if (b < 0.004) { setRaw(x, h + 1, z, b < 0.0015 ? HERMANEK : b < 0.0028 ? JITROCEL : MATA); continue; }
        }
        for (const k of dilna.kytky) if (k.cetnost > 0 && hash(x, z, seed + k.id) < k.cetnost * 0.004) { setRaw(x, h + 1, z, k.id); break; }
      }
      // balvany: velké kameny na povrchu, odvalíš je jen pákou
      for (let i = 0; i < Math.round(5 * PLOCHA); i++) {
        const x = 4 + Math.floor(hash(i, 71, seed) * (NX - 8)), z = 4 + Math.floor(hash(71, i, seed) * (NZ - 8)), h = vysky[z * NX + x];
        if (h > MORE + 1 && h + 1 < NY && get(x, h + 1, z) === A && get(x, h, z) !== A) setRaw(x, h + 1, z, BALVAN);
      }
      postavChramATabory(vysky);
      for (const [k, id] of zmeny) { const [x, y, z] = k.split(',').map(Number); setRaw(x, y, z, id); }
    }
    // ---------- tábory kmenů a rozbořený chrám uprostřed ----------
    //  Počet táborů volí učitel (společný svět: stav/tabory) nebo hráč (sám: Nastavení). Tábory leží v kruhu
    //  kolem chrámu, každý kmen (tým) se objevuje ve svém táboře. Vše se generuje ze semínka → všem stejně.
    let pocetTaboru = 4;
    try { const t2 = +localStorage.getItem('kostkov-tabory'); if (t2 >= 2 && t2 <= 8) pocetTaboru = t2; } catch (e) {}
    let TABORY = [], CHRAM = null;
    function srovnej(x0, z0, r, vyska, povrch) {          // zarovná kruh terénu na výšku, nad ním vzduch
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        const x = x0 + dx, z = z0 + dz; if (!uvnitr(x, 0, z) || dx * dx + dz * dz > r * r + r) continue;
        for (let y = 1; y < NY; y++) {
          if (y < vyska - 3) { if (!svetData[idx(x, y, z)]) svetData[idx(x, y, z)] = KAMEN; }
          else if (y < vyska) svetData[idx(x, y, z)] = HLINA;
          else if (y === vyska) svetData[idx(x, y, z)] = povrch;
          else svetData[idx(x, y, z)] = A;
        }
      }
    }
    function postavChramATabory(vysky) {
      const cx = Math.floor(NX / 2), cz = Math.floor(NZ / 2);
      const vyskaV = (x, z) => vysky[Math.max(0, Math.min(NZ - 1, z)) * NX + Math.max(0, Math.min(NX - 1, x))];
      // chrám: kamenná plošina 15 × 15, sloupy různě ulomené, zbytky zdí, oltář s truhlou, kameny kolem
      const hc = Math.max(MORE + 2, Math.min(18, vyskaV(cx, cz)));
      CHRAM = { x: cx, y: hc + 1, z: cz };
      srovnej(cx, cz, 11, hc, TRAVA);
      const S = (x, y, z, id) => { if (uvnitr(x, y, z)) svetData[idx(x, y, z)] = id; };
      for (let dz = -7; dz <= 7; dz++) for (let dx = -7; dx <= 7; dx++) S(cx + dx, hc, cz + dz, (Math.abs(dx) === 7 || Math.abs(dz) === 7) ? KAMEN : hash(dx, dz, seed + 4100) < 0.25 ? TRAVA : CIHLY);
      for (let i = -1; i <= 1; i++) S(cx + i, hc, cz + 8, KAMEN);                                  // schod ke vchodu
      for (let dz = -6; dz <= 6; dz += 3) for (const dx of [-6, 6]) {                              // sloupy, některé zlomené
        const v = 1 + Math.floor(hash(dx, dz, seed + 4101) * 5);
        for (let y = 1; y <= v; y++) S(cx + dx, hc + y, cz + dz, y === v && v >= 5 ? KAMEN : CIHLY);
      }
      for (let dx = -5; dx <= 5; dx++) {                                                            // zadní zeď se zbytky
        const v = Math.floor(hash(dx, 9, seed + 4102) * 4);
        for (let y = 1; y <= v; y++) S(cx + dx, hc + y, cz - 6, KAMEN);
      }
      for (let y = 1; y <= 2; y++) for (let dx = -1; dx <= 1; dx++) S(cx + dx, hc + y, cz - 3, y === 2 && dx ? A : CIHLY);   // oltář
      S(cx, hc + 3, cz - 3, TRUHLA);
      S(cx, hc + 1, cz - 4, POCHODEN); S(cx - 2, hc + 1, cz - 3, POCHODEN); S(cx + 2, hc + 1, cz - 3, POCHODEN);
      for (let i = 0; i < 14; i++) {                                                                // spadlé kameny a mech (listí) kolem
        const a = hash(i, 1, seed + 4103) * Math.PI * 2, r = 4 + hash(i, 2, seed + 4103) * 6;
        const x = Math.round(cx + Math.cos(a) * r), z = Math.round(cz + Math.sin(a) * r);
        if (Math.abs(x - cx) <= 7 && Math.abs(z - cz) <= 7 && !(Math.abs(x - cx) <= 1 && z - cz >= -4 && z - cz <= -2)) S(x, hc + 1, z, i % 3 ? KAMEN : LISTI);
        else if (Math.abs(x - cx) > 7 || Math.abs(z - cz) > 7) S(x, hc + 1, z, i % 2 ? BALVAN : KAMEN);
      }
      // tábory v kruhu
      TABORY = [];
      for (let t = 0; t < pocetTaboru; t++) {
        const uhel = t / pocetTaboru * Math.PI * 2 + 0.4;
        let r = 46, x = cx, z = cz, h = 0;
        for (; r < 110; r += 4) {                                                                   // najdi suchou rovinku
          x = Math.round(cx + Math.cos(uhel) * r); z = Math.round(cz + Math.sin(uhel) * r); h = vyskaV(x, z);
          if (h > MORE + 1 && h < 22) break;
        }
        h = Math.max(MORE + 2, Math.min(21, h));
        srovnej(x, z, 7, h, TRAVA);
        const T = { x, y: h + 1, z, n: t + 1 };
        TABORY.push(T);
        S(x, h + 1, z, OHNISTE);                                                                     // ohniště uprostřed
        for (const [ox, oz] of [[-4, -3], [3, -3], [-4, 3]]) {                                       // tři chýše 3 × 3 se vchodem
          for (let dz = 0; dz < 3; dz++) for (let dx = 0; dx < 3; dx++) for (let y = 1; y <= 3; y++) {
            const kraj = dx === 0 || dx === 2 || dz === 0 || dz === 2, dvere = dx === 1 && dz === (oz < 0 ? 2 : 0) && y <= 2;
            S(x + ox + dx, h + y, z + oz + dz, y === 3 ? PRKNA : kraj && !dvere ? (dx !== 1 && dz !== 1 ? KMEN : PRKNA) : A);
          }
        }
        S(x + 4, h + 1, z + 3, TRUHLA); S(x + 4, h + 1, z + 4, HRANICE);
        for (let y = 1; y <= 3; y++) S(x + 3, h + y, z + 4, PLOT);                                    // stožár s pochodní
        S(x + 3, h + 4, z + 4, POCHODEN);
      }
    }
    function mistoStartu() {                                // kde se objevím: ve svém táboře (tým), jinak v prvním
      const i = sit?.jeOnline?.() ? sit?.indexTymu?.() ?? -1 : 0;
      const T = TABORY[i >= 0 ? i % TABORY.length : 0];
      return T ? [T.x + 1, T.z + 1] : [NX / 2, NZ / 2];
    }
    function nastavPocetTaboru(n, ulozit) {
      n = Math.max(2, Math.min(8, n | 0)); if (n === pocetTaboru) return;
      pocetTaboru = n; if (ulozit) try { localStorage.setItem('kostkov-tabory', n); } catch (e) {}
      generuj(); vycistiNezname(); postavVse();
      ukazZpravu('Ve světě je teď ' + n + ' táborů kmenů.', true);
    }

    // ---------- scéna: svet (otáčení, měřítko) > mapa (posun) > kusy světa ----------
    const svet = new THREE.Group(), mapa = new THREE.Group();
    svet.add(mapa); koren.add(svet);

    tex = new THREE.CanvasTexture(atlasCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const matPevny = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true });
    const matPruhl = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const matKytky = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
    // svítící bloky (lucerna, pochodeň) v noci neztmavnou
    const matSviti = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true });
    const matSvitiKytky = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
    const MATERIALY = [matPevny, matPruhl, matKytky, matSviti, matSvitiKytky];

    // průhledné okolí: sousední stěna se kreslí, když je vedle vzduch, sklo, voda nebo kytka
    const pruhledny = (id) => !id || BL[id]?.pruhl || BL[id]?.kytka || (BL[id]?.vyska ?? 1) < 1;   // nižší blok (postel, sníh) nezakryje souseda
    const kusy = [];
    // ---- stíny v rozích (ambient occlusion) ----
    const plny = (x, y, z) => { if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 0) return true; const id = get(x, y, z); const d = id && BL[id]; return !!d && !!d.pevny && !d.pruhl && !d.kytka && (d.vyska ?? 1) >= 1; };
    const aoVrchol = (x, y, z, f, px, py, pz) => {      // 0..3 plných sousedů u rohu stěny → tmavší roh
      const bx = x + f.d[0], by = y + f.d[1], bz = z + f.d[2];
      const o = [px * 2 - 1, py * 2 - 1, pz * 2 - 1];
      const osy = [0, 1, 2].filter((a) => f.d[a] === 0);
      const a1 = [0, 0, 0], a2 = [0, 0, 0]; a1[osy[0]] = o[osy[0]]; a2[osy[1]] = o[osy[1]];
      const s1 = plny(bx + a1[0], by + a1[1], bz + a1[2]), s2 = plny(bx + a2[0], by + a2[1], bz + a2[2]);
      const r = plny(bx + a1[0] + a2[0], by + a1[1] + a2[1], bz + a1[2] + a2[2]);
      return s1 && s2 ? 3 : (s1 ? 1 : 0) + (s2 ? 1 : 0) + (r ? 1 : 0);
    };
    const AO = [1, 0.8, 0.66, 0.52];
    // dělený blok: až 4 kvádříky (sloupky 0,5 × 0,5, výška po čtvrtinách); voda v něm sahá do 0,88
    function kresliTvar(o, oVoda, x, y, z, def, tv, uv) {
      const vodaV = 0;                                   // hladinu kreslí prestavVoduKusu
      const kvadr = (oo, x0, y0, z0, x1, y1, z1, tiles, vidim, svit) => {
        for (const f of STENY) {
          if (!vidim(f)) continue;
          const n = oo.p.length / 3, t = tiles[f.k];
          const st = f.s * f.s * svit;
          for (const [px, py, pz, ux, uy] of f.c) {
            const X = px ? x1 : x0, Y = py ? y1 : y0, Z = pz ? z1 : z0;
            oo.p.push(x + X, y + Y, z + Z);
            // výřez dlaždice podle polohy (aby textura nebyla zmáčknutá)
            const [ua, va] = uv(t, 0, 0), [ub, vb] = uv(t, 1, 1);
            const uu = f.d[0] ? (pz ? z1 : z0) : (px ? x1 : x0), vv = f.d[1] ? (pz ? z1 : z0) : (py ? y1 : y0);
            oo.u.push(ua + (ub - ua) * (f.d[0] < 0 || f.d[2] > 0 ? uu : uu), va + (vb - va) * (f.d[1] ? vv : vv));
            oo.c.push(st, st, st);
          }
          oo.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
        }
      };
      const svit = jasV(x, y + 1, z), venku = (dx, dy, dz) => { const id2 = get(x + dx, y + dy, z + dz); return pruhledny(id2) || (!!id2 && !!tvarBloku(x + dx, y + dy, z + dz)); };
      for (let i = 0; i < 4; i++) {
        const v = tv[i] / 4; if (v <= 0) continue;
        const sx = (i & 1) * 0.5, sz = (i >> 1) * 0.5;
        kvadr(o, sx, 0, sz, sx + 0.5, v, sz + 0.5, def.t, (f) => {
          if (f.d[1] === 1) return v < 1 || venku(0, 1, 0);
          if (f.d[1] === -1) return venku(0, -1, 0);
          const j = (i & 1) + f.d[0], k = (i >> 1) + f.d[2];
          if (j < 0 || j > 1 || k < 0 || k > 1) return venku(f.d[0], 0, f.d[2]);    // vnější stěna bloku
          return tv[j + k * 2] < tv[i];                                                // vnitřní: jen když je soused nižší
        }, svit);
      }
      if (vodaV) for (let i = 0; i < 4; i++) {                                         // hladina nad nižšími sloupky
        const v = tv[i] / 4; if (v >= vodaV - 0.005) continue;
        const sx = (i & 1) * 0.5, sz = (i >> 1) * 0.5;
        kvadr(oVoda, sx, v, sz, sx + 0.5, vodaV, sz + 0.5, BL[VODA].t, (f) => f.d[1] === 1, 1);
      }
    }
    function postavKus(cx, cz) {
      const out = [0, 1, 2, 3, 4].map(() => ({ p: [], u: [], c: [], i: [] }));   // 0 pevné, 1 průhledné, 2 kytky, 3 svítící, 4 svítící kytky
      const e = .002;
      const uv = (t, ux, uy) => {
        const sl = t % DLAZDIC, ra = Math.floor(t / DLAZDIC);
        return [(sl + (ux ? 1 - e : e)) / DLAZDIC, 1 - (ra + (uy ? e : 1 - e)) / RADKU];
      };
      for (let y = 0; y < NY; y++) for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) {
        const id = svetData[idx(x, y, z)]; if (!id) continue;
        if (id === VODA && W.size && W.has(idx(x, y, z))) continue;   // dynamickou vodu kreslí prestavVoduKusu podle litrů
        const def = BL[id];
        if (def.kytka) {                                      // kytka = dva zkřížené obrázky
          const o = out[def.sviti ? 4 : 2];
          for (const [ax, az, bx, bz] of [[.15, .15, .85, .85], [.15, .85, .85, .15]]) {
            const n = o.p.length / 3;
            o.p.push(x + ax, y, z + az, x + bx, y, z + bz, x + ax, y + 1, z + az, x + bx, y + 1, z + bz);
            o.u.push(...uv(def.t[0], 0, 0), ...uv(def.t[0], 1, 0), ...uv(def.t[0], 0, 1), ...uv(def.t[0], 1, 1));
            const j = def.sviti ? 1 : jasV(x, y, z);
            o.c.push(j, j, j, j, j, j, j, j, j, j, j, j);
            o.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
          }
          continue;
        }
        const pr = !!def.pruhl, o = out[pr ? 1 : def.sviti ? 3 : 0];
        const tv = tvarIdx.size ? tvarBloku(x, y, z) : null;
        if (tv) { kresliTvar(o, out[1], x, y, z, def, tv, uv); continue; }
        for (const f of STENY) {
          const sous = get(x + f.d[0], y + f.d[1], z + f.d[2]);
          const ukaz = pr ? (!sous || (sous !== id && pruhledny(sous))) : pruhledny(sous) || (tvarIdx.size > 0 && !!sous && !!tvarBloku(x + f.d[0], y + f.d[1], z + f.d[2]));   // za kulatým kmenem je vidět
          const vys = def.vyska ?? 1;
          if (!ukaz && !(vys < 1 && f.d[1] === 1)) continue;          // vršek nižšího bloku je vidět vždy
          const t = def.t[f.k], n = o.p.length / 3, st = f.s * f.s * (def.sviti ? 1 : jasV(x + f.d[0], y + f.d[1], z + f.d[2]));   // stín a světlo
          const nizsi = id === VODA && get(x, y + 1, z) !== VODA;
          const ao = [];
          for (const [px, py, pz, ux, uy] of f.c) {
            o.p.push(x + px, y + (py ? (nizsi ? .88 : vys) : 0), z + pz);
            o.u.push(...uv(t, ux, uy));
            const a = pr || def.sviti || !kvalita().stiny ? 1 : AO[aoVrchol(x, y, z, f, px, py, pz)];
            ao.push(a);
            o.c.push(st * a, st * a, st * a);
          }
          if (ao[0] + ao[3] < ao[1] + ao[2]) o.i.push(n, n + 1, n + 3, n, n + 3, n + 2);   // úhlopříčka podle stínu, ať roh nebliká
          else o.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
        }
      }
      const slot = kusy[cx + cz * NCX] || (kusy[cx + cz * NCX] = [null, null, null, null, null]);
      postavene.add(cx + cz * NCX);
      out.forEach((o, k) => {
        if (slot[k]) { mapa.remove(slot[k]); slot[k].geometry.dispose(); slot[k] = null; }
        if (!o.i.length) return;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
        g.setIndex(o.i); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, MATERIALY[k]);
        if (k === 1) m.renderOrder = 1;
        mapa.add(m); slot[k] = m;
      });
    }
    // Velký svět se staví postupně: každý snímek pár kousků nejblíž hráči (ve VR méně).
    // Kousky daleko od hráče se nestaví vůbec a hotové se schovají (dál je stejně mlha).
    const postavene = new Set();
    function postavVse() {                         // nový nebo přegenerovaný svět: všechno postavit znovu
      obnovTvarIdx(); nactiVodu();
      prepocitejSvetlo(0, NX - 1, 0, NZ - 1, 0);
      postavene.clear();
      for (const slot of kusy) if (slot) for (const m of slot) if (m) m.visible = false;
    }
    function stavejPostupne() {
      const vr = renderer.xr.isPresenting;
      let fx = NX / 2, fz = NZ / 2, R = vr ? 96 : Infinity;
      if (rezim === 'uvnitr') { fx = H.pos.x; fz = H.pos.z; R = vr ? 64 : kvalita().dohled; }
      const kandidati = [];
      for (let cz = 0; cz < NCZ; cz++) for (let cx = 0; cx < NCX; cx++) {
        const i = cx + cz * NCX, d = Math.hypot((cx + 0.5) * CH - fx, (cz + 0.5) * CH - fz);
        const blizko = d <= R + CH;
        const slot = kusy[i];
        if (slot) for (const m of slot) if (m) m.visible = blizko && postavene.has(i);
        if (blizko && !postavene.has(i)) kandidati.push([d, cx, cz]);
      }
      kandidati.sort((a, b) => a[0] - b[0]);
      const rozpocet = vr ? 2 : (postavene.size < 16 ? 16 : kvalita().stavba);
      for (let k = 0; k < Math.min(rozpocet, kandidati.length); k++) postavKus(kandidati[k][1], kandidati[k][2]);
    }
    // změna bloků v obdélníku: přepočítat světlo do 7 bloků kolem a znovu postavit dotčené kousky
    function prestavOblast(x0, x1, z0, z1, kusySet) {
      prepocitejSvetlo(x0 - 7, x1 + 7, z0 - 7, z1 + 7, 7);
      const s = kusySet || new Set();
      for (let cz = Math.max(0, Math.floor((z0 - 8) / CH)); cz <= Math.min(NCZ - 1, Math.floor((z1 + 8) / CH)); cz++)
        for (let cx = Math.max(0, Math.floor((x0 - 8) / CH)); cx <= Math.min(NCX - 1, Math.floor((x1 + 8) / CH)); cx++)
          if (postavene.has(cx + cz * NCX)) s.add(cx + ',' + cz);
      if (!kusySet) for (const k of s) { const [a, b] = k.split(',').map(Number); postavKus(a, b); }
      return s;
    }
    const prestavOkoli = (x, z) => prestavOblast(x, x, z, z);
    // ---------- dělené bloky: 2 × 2 sloupky v půdorysu, každý 0–4 čtvrtiny výšky ----------
    //  Tvar je v `truhly` pod klíčem 'tvar,x,y,z' → ukládá se i sdílí ve společném světě. Materiál (id) zůstává.
    const DELITELNE = new Set([TRAVA, HLINA, PISEK, KAMEN, PRKNA, CIHLY, SNIH_BLOK, SNIH_TRAVA, ZELEZITA_PUDA, MEDENKA, CINOVY_STERK, UHELNY_VYCHOZ, POLE, LED, HLINA_PUL]);
    const W = new Map();                 // idx → litry
    const wAktivni = new Set(), wSpici = new Set(), wZmeny = new Set(), wKusyPrestavet = new Set();
    const wKus = new Map();              // kousek → Set idx (kreslení)
    const MIN_VRSTVA = 3, MAX_BUNEK = 3500, HLADINA_ZDROJE = 0.88;
    const S4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const idxXYZ = (i) => { const x = i % NX, r = (i - x) / NX, z = r % NZ; return [x, (r - z) / NZ, z]; };
    const kusVody = (x, z) => Math.floor(x / CH) + Math.floor(z / CH) * NCX;
    let vodaMeni = false;                // nastavBlok volaný vodou nesmaže litry
    const MEKKE = new Set([HLINA, HLINA_PUL, PISEK, TRAVA, SNIH_TRAVA, ZELEZITA_PUDA, UHELNY_VYCHOZ, CINOVY_STERK, POLE]);
    const vodniMeshe = new Map();
    const tvarIdx = new Set();                         // idx bloků s tvarem (rychle pro světlo)
    const tvarBloku = (x, y, z) => (tvarIdx.size && tvarIdx.has(idx(x, y, z)) ? truhly.get('tvar,' + x + ',' + y + ',' + z)?.h : null) || null;
    function obnovTvarIdx() { tvarIdx.clear(); for (const k of truhly.keys()) if (k.startsWith('tvar,')) { const [, x, y, z] = k.split(',').map(Number); tvarIdx.add(idx(x, y, z)); } }
    function nastavTvar(x, y, z, h) {
      const k = 'tvar,' + x + ',' + y + ',' + z;
      if (h && h.some((v) => v < 4)) { const o = { h: h.slice() }; truhly.set(k, o); tvarIdx.add(idx(x, y, z)); sit?.posliTruhlu?.(k, o); }
      else if (truhly.has(k)) { truhly.delete(k); tvarIdx.delete(idx(x, y, z)); sit?.posliTruhlu?.(k, null); }
      else return;
      prestavOblast(x, x, z, z);
    }
    // sloupek (0–3) podle místa, kam paprsek trefil
    function sloupekZasahu(h) {
      const p = h.p || [h.x + 0.5, h.y + 0.5, h.z + 0.5];
      const fx = p[0] - h.n[0] * 0.01 - h.x, fz = p[2] - h.n[2] * 0.01 - h.z;
      return (fx >= 0.5 ? 1 : 0) + (fz >= 0.5 ? 2 : 0);
    }
    function ubercast(h) {
      if (!DELITELNE.has(h.id)) return false;
      const nastr = NASTROJE[drzim()]?.druh, potreba = TEZBA[h.id]?.nastroj;
      if (!nastr || nastr !== potreba) return false;                // jen správný nástroj ubírá po kouscích (lopata hlínu, krumpáč kámen)
      if (get(h.x, h.y + 1, h.z) && !tvarBloku(h.x, h.y, h.z)) return false;   // když na bloku něco stojí, vytěží se celý
      const t2 = tvarBloku(h.x, h.y, h.z)?.slice() || [4, 4, 4, 4];
      let s2 = sloupekZasahu(h);
      if (!t2[s2]) s2 = t2.indexOf(Math.max(...t2));
      t2[s2]--;
      if (Math.max(...t2) <= 0) { nastavTvar(h.x, h.y, h.z, null); return false; }   // poslední kousek → normální vytěžení (dá materiál)
      nastavTvar(h.x, h.y, h.z, t2);
      zkontrolujVodu(h.x, h.y, h.z);
      if (!statek.vrstvy) { statek.vrstvy = 1; ukazZpravu('Blok se dá ubírat po kouscích: půdorys má 4 díly a každý 4 vrstvy. Lopata bere hlínu a písek, krumpáč kámen. Celý materiál dostaneš, až zmizí poslední kousek.', true); }
      return true;
    }
    function pridejCast(h) {
      const t2 = tvarBloku(h.x, h.y, h.z)?.slice(); if (!t2) return false;
      let s2 = h.n[1] === 1 ? sloupekZasahu(h) : t2.indexOf(Math.min(...t2));
      if (t2[s2] >= 4) s2 = t2.indexOf(Math.min(...t2));
      if (t2[s2] >= 4) return false;
      t2[s2]++; nastavTvar(h.x, h.y, h.z, t2); return true;
    }
    // ---------- voda po litrech: 1 blok = 100 l ----------
    //  Nádoby: hrnec 5 l, kožená láhev 1 l, plechový kbelík 10 l, velký hliněný džbán 20 l.
    //  Do vyhloubeného bloku (tvar) nebo do jamky (prázdné místo na zemi = nádrž) se lije po litrech, hladina roste.
    const NADOBY = {
      [HRNEC]: { kap: 5, plna: HRNEC_VODA }, [HRNEC_VODA]: { kap: 5, prazdna: HRNEC }, [HRNEC_CISTA]: { kap: 5, prazdna: HRNEC, cista: 1 },
      [LAHEV]: { kap: 1, plna: LAHEV_CISTA }, [LAHEV_CISTA]: { kap: 1, prazdna: LAHEV, cista: 1 },
      [KBELIK]: { kap: 10, plna: KBELIK_VODA }, [KBELIK_VODA]: { kap: 10, prazdna: KBELIK },
      [DZBAN]: { kap: 20, plna: DZBAN_VODA }, [DZBAN_VODA]: { kap: 20, prazdna: DZBAN },
    };
    const DOUSEK = 0.5;                                // jeden doušek = půl litru
    const objemBunky = (tv) => tv.reduce((a, h2) => a + (4 - h2) * 6.25, 0);     // volné místo v litrech (sloupek ¼ plochy, ¼ výšky = 6,25 l)
    function hladina(tv, L) {                          // výška hladiny (0–1) pro L litrů v bloku s tvarem tv
      if (L <= 0) return 0;
      let lo = 0, hi = 1;
      for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2, v = tv.reduce((a, h2) => a + 25 * Math.max(0, m - h2 / 4), 0); if (v < L) lo = m; else hi = m; }
      return Math.min(0.97, hi);
    }
    const otevrena = (id) => (pocet(id) > 0 ? statek.nadoby?.[id] ?? NADOBY[id]?.kap : NADOBY[id]?.kap);    // kolik litrů je v rozpité nádobě
    function ubyvaZNadoby(id, l) {                     // odlije l litrů z nádoby v ruce; vrátí, kolik opravdu
      statek.nadoby = statek.nadoby || {};
      const zbylo = otevrena(id), vzal = Math.min(zbylo, l);
      if (zbylo - vzal <= 0.01) { delete statek.nadoby[id]; pridej(id, -1); pridej(NADOBY[id].prazdna, 1); }
      else statek.nadoby[id] = +(zbylo - vzal).toFixed(2);
      return vzal;
    }
    function naplnNadobu(id, l) {                      // prázdnou nádobu naplní l litry (může být jen částečně)
      const n = NADOBY[id]; if (!n?.plna) return;
      pridej(id, -1); pridej(n.plna, 1);
      statek.nadoby = statek.nadoby || {};
      if (l < NADOBY[n.plna].kap - 0.01) statek.nadoby[n.plna] = +l.toFixed(2); else delete statek.nadoby[n.plna];
    }
    // voda v buňce (jamka na zemi, vyhloubený blok, rozlitá voda) – litry v mapě W
    function vodaVBunce(x, y, z) {
      if (!uvnitr(x, y, z)) return null;
      const id = get(x, y, z), i = idx(x, y, z);
      if (id === VODA && !W.has(i)) return null;                 // jezero: nekonečné, bere se jinak
      const cap = kapacitaVody(x, y, z); if (cap <= 0) return null;
      if (!id && !pevne(x, y - 1, z) && !W.has(i)) return null;   // ve vzduchu nad propastí ne
      return { L: W.get(i) || 0, max: cap, nadrz: !tvarIdx.has(i) };
    }
    function nastavVoduVBunce(b, x, y, z, L) { nastavW(x, y, z, Math.max(0, Math.min(b.max, L))); aktivujVodu(x, y, z); }
    // kam míří nádoba: na vyhloubený blok, nebo na zem (jamka nad ní)
    function cilNadoby(ray) {
      const h = trefBlok(ray); if (!h || h.vzdalenost > 5) return null;
      let b = vodaVBunce(h.x, h.y, h.z); if (b) return { b, x: h.x, y: h.y, z: h.z };
      b = vodaVBunce(h.x, h.y + 1, h.z); if (b) return { b, x: h.x, y: h.y + 1, z: h.z };
      return null;
    }
    function pouzijNadobu(id, ray, voda) {
      const n = NADOBY[id]; if (!n || pocet(id) <= 0) return false;
      const cil = cilNadoby(ray);
      if (n.plna) {                                    // prázdná: nabrat z jezera/řeky (nekonečné) nebo z nádrže
        if (voda && W.has(idx(voda.x, voda.y, voda.z))) { const l = Math.min(n.kap, W.get(idx(voda.x, voda.y, voda.z))); nastavW(voda.x, voda.y, voda.z, W.get(idx(voda.x, voda.y, voda.z)) - l); aktivujVodu(voda.x, voda.y, voda.z); naplnNadobu(id, l); ukazZpravu('Nabral(a) jsi ' + l.toFixed(1).replace('.', ',') + ' l.', true); }
        else if (voda) { naplnNadobu(id, n.kap); ukazZpravu('Nabral(a) jsi ' + n.kap + ' l vody.' + (id === HRNEC ? ' Před pitím ji převař na ohništi.' : ''), true); }
        else if (id === LAHEV && pocet(HRNEC_CISTA) > 0) { const l = ubyvaZNadoby(HRNEC_CISTA, 1); naplnNadobu(LAHEV, l); ukazZpravu('Do láhve jsi přelil(a) ' + l.toString().replace('.', ',') + ' l převařené vody. Je na cesty.', true); }
        else if (cil && cil.b.L > 0.05) { const l = Math.min(n.kap, cil.b.L); nastavVoduVBunce(cil.b, cil.x, cil.y, cil.z, cil.b.L - l); naplnNadobu(id, l); ukazZpravu('Nabral(a) jsi ' + l.toFixed(1).replace('.', ',') + ' l. V nádrži zbývá ' + Math.round(cil.b.L - l) + ' l.', true); }
        else return false;
        machni(); aktualizujVyber(); prekresli(); uloz(); return true;
      }
      // plná: nalít do nádrže / záhonu, jinak se napít
      if (cil && cil.b.L < cil.b.max - 0.05 && !(n.cista && !pocet(KBELIK_VODA) && false)) {
        if (cil.b.nadrz && !statek.nadrzNapoveda) { statek.nadrzNapoveda = 1; ukazZpravu('Liješ vodu do jamky. Celý blok je 100 l (= 0,1 m³, váží 100 kg), takže musíš chodit víckrát – hladina pomalu stoupá. Do hlíny a písku se voda pomalu vsakuje.', true); }
        const l = ubyvaZNadoby(id, Math.min(otevrena(id), cil.b.max - cil.b.L));
        nastavVoduVBunce(cil.b, cil.x, cil.y, cil.z, cil.b.L + l);
        if (!cil.b.nadrz || cil.b.L + l < 99.5) ukazZpravu('Nalil(a) jsi ' + l.toFixed(1).replace('.', ',') + ' l. Je tam ' + Math.round(cil.b.L + l) + ' / ' + Math.round(cil.b.max) + ' l.', true);
        else ukazZpravu('Jamka je plná: V = 100 l = 0,1 m³, m = ρ · V = 1 kg/l · 100 l = 100 kg vody. Celý blok!', true);
        machni(); aktualizujVyber(); prekresli(); uloz(); return true;
      }
      if (napij(2, null)) {                            // doušek 0,5 l = 2 dílky žízně
        ubyvaZNadoby(id, DOUSEK);
        if (!n.cista && Math.random() < 0.25) zran(1, 'Nepřevařená voda – bolí tě břicho. Příště ji převař.');
        else ukazZpravu('Napil(a) ses (0,5 l). ' + (pocet(id) ? 'V nádobě zbývá ' + otevrena(id).toString().replace('.', ',') + ' l.' : 'Nádoba je prázdná.'), true);
        aktualizujVyber();
      }
      return true;
    }
    function nastavBlok(x, y, z, id) {
      if (tvarIdx.has(idx(x, y, z))) nastavTvar(x, y, z, null);
      if (!vodaMeni && W.size && W.has(idx(x, y, z)) && id !== A && id !== VODA && !BL[id]?.kytka) nastavW(x, y, z, 0);   // blok vytlačil vodu
      if (!vodaMeni && W.size) aktivujVodu(x, y, z);   // jiný blok = tvar pryč
      const ulozit = jeObvod(id) ? bezStavu(id) : id;
      setRaw(x, y, z, id); zmeny.set(x + ',' + y + ',' + z, ulozit);
      prestavOkoli(x, z); uloz();
      sit?.posliBlok(x, y, z, ulozit);
    }
    generuj(); vycistiNezname(); postavVse(); nastavGrafiku(grafika, false); rezimHotov = true;
    uloz();                                        // ať se svět při příštím otevření nezmění

    // podstavec a tráva pod stolem (jen ve stavebnici)
    const podstavec = new THREE.Mesh(
      new THREE.BoxGeometry(NX + 2, STUL.y / STUL.meritko, NZ + 2),
      new THREE.MeshBasicMaterial({ color: 0x6b4a2e }));
    podstavec.position.y = -STUL.y / STUL.meritko / 2 - 0.02;
    svet.add(podstavec);
    const podlaha = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshBasicMaterial({ color: 0x4f7a3e }));
    podlaha.rotation.x = -Math.PI / 2;
    koren.add(podlaha);

    const obrys = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)),
      new THREE.LineBasicMaterial({ color: 0x111111 }));
    obrys.visible = false; mapa.add(obrys);

    // ---------- den a noc ----------
    // Nebe mění barvu, po obloze jde slunce a měsíc, v noci svítí hvězdy a svět ztmavne.
    const BARVA_DEN = new THREE.Color(0x8ec5e6), BARVA_NOC = new THREE.Color(0x0b1430), BARVA_SOUMRAK = new THREE.Color(0xf2a65a);
    const nebeSkupina = new THREE.Group(); koren.add(nebeSkupina);
    const slunce = new THREE.Mesh(new THREE.CircleGeometry(8, 24), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false }));
    const mesic = new THREE.Mesh(new THREE.CircleGeometry(6, 24), new THREE.MeshBasicMaterial({ color: 0xe4ebf5, fog: false }));
    const hvezdy = (() => {
      const poz = [];
      for (let i = 0; i < 500; i++) {
        const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 0.95);
        poz.push(Math.cos(a) * Math.sin(b) * 140, Math.cos(b) * 140, Math.sin(a) * Math.sin(b) * 140);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
      return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    })();
    nebeSkupina.add(slunce, mesic, hvezdy);
    const barvaNebe = new THREE.Color(), stredNebe = new THREE.Vector3();
    let posledniJas = -1, hodinyText = '';
    function ztmav(mat, jas) {
      if (!mat.userData.zaklad) mat.userData.zaklad = mat.color.clone();
      mat.color.copy(mat.userData.zaklad).multiplyScalar(jas);
    }
    function ztmavVse(jas) {
      [matPevny, matPruhl, matKytky, podlaha.material, podstavec.material].forEach((m) => ztmav(m, jas));
      mapa.children.forEach((g) => {                            // postavičky, zvířata a moje postava
        if (!g.userData?.nohy) return;
        g.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => ztmav(m, jas)); });
      });
    }
    const jeNoc = () => Math.sin(denCas * Math.PI * 2) < -0.05;
    function textHodin() {
      const min = Math.floor(((6 + denCas * 24) % 24) * 4) * 15;      // po čtvrthodinách
      const h = Math.floor(min / 60), m = min % 60;
      return (jeNoc() ? 'Noc ' : 'Den ') + h + ':' + String(m).padStart(2, '0') + ' · ' + NAZVY_OBDOBI[obdobiTed()];
    }
    function aktualizujDen(dt) {
      const delka = pravidla().delkaDne;
      if (delka > 0) denCas = (denCas + dt / (delka * 60)) % 1; else denCas = 0.25;
      const uhel = denCas * Math.PI * 2, vyska = Math.sin(uhel);
      const den = THREE.MathUtils.smoothstep(vyska, -0.15, 0.2);
      barvaNebe.copy(BARVA_NOC).lerp(BARVA_DEN, den).lerp(BARVA_SOUMRAK, Math.exp(-((vyska * 5) ** 2)) * 0.55);
      scene.background.copy(barvaNebe);
      if (scene.fog) scene.fog.color.copy(barvaNebe);
      // obloha jde s hráčem (kamerou)
      camera.getWorldPosition(stredNebe);
      nebeSkupina.position.copy(stredNebe);
      slunce.position.set(Math.cos(uhel) * 120, vyska * 120 * ({ zima: 0.5, jaro: 0.8, leto: 1, podzim: 0.8 }[obdobiTed()]), -30);   // v zimě je slunce nízko
      mesic.position.set(-Math.cos(uhel) * 120, -vyska * 120, 30);
      slunce.lookAt(stredNebe); mesic.lookAt(stredNebe);
      slunce.visible = vyska > -0.2; mesic.visible = vyska < 0.2;
      hvezdy.material.opacity = (1 - den) * 0.9; hvezdy.visible = hvezdy.material.opacity > 0.02;
      const jas = 0.32 + 0.68 * den;
      if (Math.abs(jas - posledniJas) > 0.01) { posledniJas = jas; ztmavVse(jas); }
      const t = textHodin();
      if (t !== hodinyText) { hodinyText = t; kresliHlavicku(); }
    }
    const preskocCas = (o) => { denCas = (denCas + o) % 1; posledniJas = -1; uloz(); };

    // ---------- hráč (uvnitř světa) ----------
    const H = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), zem: false };
    let rezim = 'stul', otoceniStolu = 0, otoceni = 0;

    const pevne = (x, y, z) => {
      if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 0) return true;
      if (y >= NY) return false;
      const id = svetData[idx(x, y, z)]; return id && BL[id].pevny;
    };

    // postavičky z Dílny
    const postavy = vytvorPostavy(mapa, { NX, NZ, NY, get, pevne, VODA, TRAVA, hash, nasobekPoctu: Math.sqrt(PLOCHA),
      priReci: (def) => zvuky.rekni(def.rec, def.hlas ?? 1, rezim === 'stul' ? 0.6 : 1),
      ohrada: (x, y, z) => get(Math.floor(x), Math.floor(y), Math.floor(z)) === PLOT,
      TRAVY: new Set([TRAVA, SNIH_TRAVA]),
      ochoceno: () => znamObjev('chov'),
      priUlovu: (def, p) => {                        // ulovené zvíře: maso, kožešina a kosti zůstanou na zemi
        if (hra !== 'preziti') return;
        const v = def.velikost || 1;
        pustPredmet(MASO, Math.max(1, Math.round(v * 2)), p.x, p.y + 0.6, p.z, 0.6);
        pustPredmet(KOZESINA, v >= 0.8 ? 1 + Math.floor(v) : 1, p.x, p.y + 0.6, p.z, 0.6);
        pustPredmet(KOST, Math.max(1, Math.round(v)), p.x, p.y + 0.6, p.z, 0.6);
        if (remeslo() === 'lovec') pustPredmet(KOZESINA, 1, p.x, p.y + 0.6, p.z, 0.6);
        statek.ulovene = statek.ulovene || {};
        if (!statek.ulovene[def.n]) { statek.ulovene[def.n] = 1; zapisKroniky('Poprvé jsme ulovili: ' + def.n.toLowerCase()); }
        pustUlomky({ x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z), id: SNIH_TRAVA, n: [0, 1, 0] }, 14, 0.8);
        statek.ulovil = 1; pocitej('ulov');
        ukazZpravu('Ulovil(a) jsi: ' + def.n.toLowerCase() + '. Seber maso, kožešinu a kosti.', true);
      },
      priKroku: (p) => pridejStopu(p),
      priSteku: (def) => { if (rezim === 'uvnitr') ukazZpravu('Pes štěká – blízko je ' + def.n.toLowerCase() + '! Dravci se psa bojí.', false); },
      priUtoku: (def) => {                           // medvěd nebo žralok kousl hráče
        if (rezim !== 'uvnitr' || hra !== 'preziti' || !maxZivotu()) return;
        zran(1, def.n + ' tě zranil! Uteč, nebo ho odežeň ranou (levé tlačítko).');
        for (let i = 0; i < 2; i++) { const gp = ovladac(i).userData.zdroj?.gamepad; vibruj(gp, 1, 150); }
      },
      priProduktu: (def, p) => {                     // nakrmené zvíře za chvíli něco dá
        const vec = PRODUKT_ZVIRETE[def.produkt];
        if (!vec || hra !== 'preziti') return;
        if (!pridej(vec, 1)) pustPredmet(vec, 1, p.x, p.y + 0.5, p.z, 0.3);
        aktualizujVyber();
        leticiText('+1 ' + nazevPredmetu(vec), { x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z) });
        zvuky.sebrani();
        ukazZpravu(def.n + ' ti dala: ' + nazevPredmetu(vec).toLowerCase() + '.', true);
        prekresli(); uloz();
      } });
    const vsechnyPostavy = () => [...dilna.postavy.filter((p) => p.chovani !== 'nasleduje' && p.n !== 'Robot Bob'), ...dilna.zvirata.map((z) => ({ ...z, zvire: true, rec: z.zvuk }))];
    postavy.rozmisti(vsechnyPostavy(), seed); setTimeout(() => obnovPsa(), 0);
    // ---------- logické obvody a Mikrokostky ----------
    const mikro = vytvorMikro({
      mapa, zvuky, jeNoc: () => jeNoc(),
      hracBlizko: (x, y, z) => rezim === 'uvnitr' && Math.hypot(H.pos.x - x, H.pos.y + 1 - y, H.pos.z - z) < 3,
      rekni: (t) => zvuky.rekni(t, 1.3, rezim === 'stul' ? 0.6 : 1),
    });
    for (const [k, j] of programyNactene) if (typeof k === 'string' && typeof j === 'string') mikro.programy.set(k, j);
    const kusyKPrestaveni = new Set();
    const obvody = vytvorObvody({
      get: (x, y, z) => get(x, y, z), get zmeny() { return zmeny; }, jeNoc: () => jeNoc(), mikro,
      jeZdroj: (id, x, y, z) => (id === VODNI_KOLO && toceKolo(x, y, z)) || id === CLANEK || (id === MLYN && toceMlyn(x, y, z)),           // vodní kolo s vodou = dynamo
      nastavVzhled: (x, y, z, id) => {
        const svitiloPred = !!BL[get(x, y, z)]?.sviti;
        setRaw(x, y, z, id);
        if (svitiloPred !== !!BL[id]?.sviti) prestavOblast(x, x, z, z, kusyKPrestaveni);   // lampa zhasla / rozsvítila se
        else kusyKPrestaveni.add(Math.floor(x / CH) + ',' + Math.floor(z / CH));
      },
    });
    let casObvodu = 0, dalsiUder = 0;
    function aktualizujObvody(dt) {
      casObvodu += dt;
      if (casObvodu >= 0.125) {                      // obvody počítám 8× za sekundu
        casObvodu = 0;
        const klice = new Set();
        for (const [k, id] of zmeny) if (id === MIKRO) klice.add(k);
        mikro.sync(klice);
        obvody.krok();
        for (const k of kusyKPrestaveni) { const [a, b] = k.split(',').map(Number); postavKus(a, b); }
        kusyKPrestaveni.clear();
      }
      mikro.tik(dt);
    }
    // směr pohledu hráče ve světě (0 = −z, 1 = +x, 2 = +z, 3 = −x) – kam bude mířit výstup hradla
    function smerPohledu() {
      const d = new THREE.Vector3(); camera.getWorldDirection(d);
      d.applyQuaternion(mapa.getWorldQuaternion(new THREE.Quaternion()).invert());
      return Math.abs(d.x) > Math.abs(d.z) ? (d.x > 0 ? 1 : 3) : (d.z > 0 ? 2 : 0);
    }
    // editor programu (jen PC)
    let zavritEditor = null;
    function otevriProgram(h) {
      if (renderer.xr.isPresenting) { ukazZpravu('Program se skládá na počítači. V brýlích ho spustíš stiskem kostky.', false); return; }
      if (zavritEditor) return;
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      const kl = h.x + ',' + h.y + ',' + h.z;
      zavritEditor = otevriEditor({
        program: mikro.programy.get(kl) || null, nazev: 'Mikrokostka ' + kl.replace(/,/g, ' '),
        priUlozeni: (json) => { mikro.nastavProgram(kl, json); sit?.posliProgram?.(kl, json); uloz(); ukazZpravu('Program běží. Stiskni kostku pravým tlačítkem.', true); },
        priZavreni: () => { zavritEditor = null; },
      });
    }
    const rostouci = [];                     // zasazené sazenice, které za chvíli vyrostou
    function narazi() {
      const p = H.pos;
      for (let y = Math.floor(p.y); y <= Math.floor(p.y + VYSKA - 1e-4); y++)
        for (let z = Math.floor(p.z - SIRKA); z <= Math.floor(p.z + SIRKA - 1e-4); z++)
          for (let x = Math.floor(p.x - SIRKA); x <= Math.floor(p.x + SIRKA - 1e-4); x++)
            if (pevne(x, y, z)) {
              const tv = tvarIdx.size ? tvarBloku(x, y, z) : null;
              if (!tv) return true;
              for (let i = 0; i < 4; i++) {                            // dělený blok: srážka jen se skutečnými sloupky
                if (!tv[i]) continue;
                const x0 = x + (i & 1) * 0.5, z0 = z + (i >> 1) * 0.5;
                if (p.x + SIRKA > x0 && p.x - SIRKA < x0 + 0.5 && p.z + SIRKA > z0 && p.z - SIRKA < z0 + 0.5 && p.y < y + tv[i] / 4 - 1e-4) return true;
              }
            }
      return false;
    }
    function posunOsa(a, d) {
      const kroky = Math.max(1, Math.ceil(Math.abs(d) / .2)), s = d / kroky;
      for (let i = 0; i < kroky; i++) {
        H.pos[a] += s;
        if (narazi()) {
          H.pos[a] -= s;
          let lo = 0, hi = 1;
          for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; H.pos[a] += s * m; if (narazi()) hi = m; else lo = m; H.pos[a] -= s * m; }
          H.pos[a] += s * lo;
          return true;
        }
      }
      return false;
    }
    // vodorovný posun, na schod vysoký jeden blok vyleze sám
    function posunVodorovne(a, d) {
      if (!d) return;
      const pred = H.pos.clone();
      if (!posunOsa(a, d) || !H.zem) return;
      for (const krok of [0.26, 0.51]) {                         // malý schod (dělený blok) vyleze hned
        H.pos.copy(pred); H.pos.y += krok;
        if (!narazi() && !posunOsa(a, d)) return;
      }
      H.pos.copy(pred); H.pos.y += 1.01;
      if (narazi()) { H.pos.copy(pred); posunOsa(a, d); return; }
      if (posunOsa(a, d)) { H.pos.copy(pred); posunOsa(a, d); }
    }
    function najdiZem(sx, sz) {
      for (let r = 0; r < 40; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = sx + dx, z = sz + dz; if (!uvnitr(x, 0, z)) continue;
        for (let y = NY - 1; y > 0; y--) {
          const id = get(x, y, z); if (!id) continue;
          if (id !== VODA && id !== LISTI && !pevne(x, y + 1, z) && !pevne(x, y + 2, z)) { H.pos.set(x + .5, y + 1, z + .5); return; }
          break;
        }
      }
      H.pos.set(NX / 2 + .5, NY - 2, NZ / 2 + .5);
    }

    // ---------- paleta: batoh, výroba a tlačítka ----------
    const paleta = new THREE.Group();
    let pohled = 'batoh', vybranyPredmet = null, stranka = 0;
    let cas = 0, zprava = '', zpravaDobra = true, zpravaDo = 0;

    const hlavicka = vytvorPanel(0.56, 0.15, 768);
    hlavicka.mesh.position.y = 0.27;
    paleta.add(hlavicka.mesh);

    function dalsiUkol() {
      const t = dalsiUkolZaklad();
      if (!uvnitrPC()) return t;
      return t.replace('Ve Výrobě udělej truhlárnu', 'Stiskni E a v batohu vyrob truhlárnu')
        .replace('Otevři Výrobu a udělej', 'Stiskni Tab a udělej').replace('Ve Výrobě udělej', 'V batohu (Tab) udělej')
        .replace('Vyber truhlárnu v batohu a polož ji do světa.', 'Vyber truhlárnu na liště a polož ji pravým tlačítkem.')
        .replace(/Na truhlárně vyrob/g, 'Klikni pravým na truhlárnu a vyrob')
        .replace('vyrob pec a polož ji', 'vyrob na truhlárně pec a polož ji')
        .replace('utav v peci', 'klikni pravým na pec a utav');
    }
    function dalsiUkolZaklad() {
      const drz = renderer.xr.isPresenting ? 'drž spoušť' : 'drž levé tlačítko';
      if (maxJidla() && jidlo <= 3) return pocet(OBILI) >= 3 && znamObjev('zemedelstvi') ? 'Máš hlad! Upeč na ohništi chléb ze 3 obilí a sněz ho.'
        : Object.keys(JIDLO).some((j) => pocet(j)) ? 'Máš hlad! Vyber jídlo na liště a sněz ho (jako když pokládáš blok).'
          : 'Máš hlad! Hledej ovocné stromy nebo těž listí – padá z něj ovoce.';
      if (maxVody() && vody() <= 3) return 'Máš žízeň! ' + (pocet(HRNEC_CISTA) ? 'Vypij čistou vodu z hrnce (pravé tlačítko).' : 'Klikni pravým s prázdnou rukou na vodu (v zimě vysekej díru do ledu), nebo sněz sníh.');
      const uk = ukolUcitele();
      if (uk && !ukolSplnen(uk) && !karta) return 'Úkol od učitele: ' + popisUkolu(uk) + (uk.typ !== 'text' ? ' Až budete hotovi: Esc → Zkontrolovat úkol.' : '');
      if (karta) return karta.vyroba ? 'Slož výrobek podle výkresu (nebo seřaď postup).' : 'Objev! Přečti si kartu a odpověz na otázku.';
      if (maxTepla() && teplo <= 3) return 'Mrzneš! ' + (maBlok(OHEN_HORI) ? 'Běž k hořícímu ohni.' : 'Rozdělej oheň, schovej se do přístřešku nebo do jeskyně.');
      const ma = (...n) => n.some((x) => pocet(x) > 0);
      // doba kamenná
      if (!znamObjev('pazourek')) return pocet(PAZOUREK) ? 'Objevil jsi pazourek – odpověz na kartu objevu.'
        : `Doba ledová. Je zima a nemáš nic! Kopej rukou písek u vody (${drz}) – najdeš pazourek. Klacky padají z listí.`;
      if (!ma('drevKrumpac', 'kamKrumpac', 'zelKrumpac')) {
        if (pocet(KLACKY) < 2) return `Klacky (větvičky) najdeš v listí – ${drz} na listí stromu.`;
        return 'Ve Výrobě vyrob kamenný krumpáč a sekeru: pazourek + 2 klacky.';
      }
      if (!znamObjev('ohen')) return 'S nástrojem v ruce můžeš objevit oheň – odpověz na kartu objevu.';
      if (!maBlok(OHEN_HORI)) {
        if (!pocet(KRESADLO)) return 'Vyrob křesadlo (2 pazourky) a ohniště (4 klacky + pazourek).';
        if (!maBlok(OHNISTE)) return pocet(OHNISTE) ? 'Polož ohniště na kámen nebo hlínu, ne vedle dřeva! Kolem dej kameny.' : 'Ve Výrobě udělej ohniště: 4 klacky + pazourek.';
        return 'Vezmi do ruky klacky a přilož je do ohniště. Pak ho zapal křesadlem (pravé tlačítko).';
      }
      if (!statek.pristresek) return 'Postav kolem ohně přístřešek: stěny a střechu. Uvnitř se rychle ohřeješ. Jeskyně taky poslouží.';
      if (!znamObjev('lov')) return 'Přišel čas lovit – odpověz na kartu objevu Lov.';
      if (!pocet(OSTEP) && !statek.ulovil) return 'Vyrob oštěp: 2 klacky + pazourek.';
      if (!statek.ulovil) return 'Ulov soba nebo zajíce: míř a klikej oštěpem. Zbude maso, kožešina a kosti.';
      if (!statek.upekl) return 'Upeč maso na hořícím ohništi (pravé tlačítko na oheň). Pečené zasytí mnohem víc.';
      if (!znamObjev('odev')) return 'Sbírej kožešiny z ulovených zvířat – objevíš oděv.';
      if (!nasobe.telo) return pocet(ODEV) ? 'Oblékni si kožešinový oděv: v batohu (Tab) ho přetáhni na Tělo, nebo ho vezmi do ruky a klikni pravým.'
        : 'Z kosti udělej kostěnou jehlu a ušij kožešinový oděv ze 4 kožešin. Pak si ho oblékni.';
      if (!maTruhlarnu() && !pocet(TRUHLARNA) && pocet(PRKNA) < 4) {
        if (!maBlok(SPALEK)) return pocet(SPALEK) ? 'Polož štípací špalek na zem.' : pocet(KMEN) ? 'Ve Výrobě udělej z kmene štípací špalek (potřebuješ sekeru).' : `Pokácej strom – ${drz} na kmeni. Celý strom spadne!`;
        return pocet(KMEN) ? 'Klikni pravým na špalek: z kmene naštípej prkna (klíny z pazourku) a polena na oheň.' : `Na prkna potřebuješ kmeny – ${drz} na kmeni stromu.`;
      }
      if (!maTruhlarnu()) return pocet(TRUHLARNA) ? 'Vyber truhlárnu v batohu a polož ji do světa.' : 'Ve Výrobě udělej truhlárnu ze 4 prken.';
      if (!maBlok(TRUHLA)) return pocet(TRUHLA) ? 'Polož truhlu do přístřešku.' : 'Batoh má jen 18 míst. Na truhlárně vyrob truhlu (8 prken) a ukládej do ní zásoby.';
      if (jeNoc() && !pocet(POSTEL) && !maPostel()) return 'Je noc! Na truhlárně vyrob postel, polož ji a lehni si.';
      if (!maBlok(HRANICE)) return pocet(HRANICE) ? 'Polož hranici dřeva blízko ohniště (ale ne těsně – mohla by chytit!).' : 'Naštípej na špalku polena a postav z nich hranici dřeva. Z ní se do ohně přikládá samo.';
      if (znamObjev('zima') && !statek.sane) return pocet(SANE) ? 'Polož sáně na zem, nalož na ně dřevo a klávesou G je připřáhni.' : 'Na truhlárně postav sáně (prkna, kosti, kožešina) a z kostí brusle na zamrzlé jezero.';
      if (!znamObjev('zemedelstvi')) return 'Těž trávu a hledej semínka – objevíš konec doby ledové a zemědělství.';
      if (!znamObjev('chov')) return 'Zasej obilí a sklid ho – pak objevíš chov zvířat a ochočíš ovce, slepice a krávy.';
      // doba bronzová
      if (!znamObjev('med')) return pocet(MED_RUDA) ? 'Objevil jsi měděnou rudu – odpověz na kartu objevu.'
        : 'Hledej na mapě (K) zelené skvrny – měděnku na skalách. Pod ní v kameni je měděná ruda.';
      if (!maPec()) return pocet(PEC) ? 'Polož tavicí pec do světa.' : 'Na truhlárně postav tavicí pec z 8 kamenů.';
      if (!znamObjev('bronz')) return pocet(UHLI) ? 'V tavicí peci utav měď: měděná ruda + uhlí.' : 'Potřebuješ uhlí: na ohništi spal 2 kmeny na dřevěné uhlí, nebo najdi v kameni černé skvrny.';
      if (!ma('kamKrumpac', 'zelKrumpac')) {
        if (pocet(BRONZ) >= 2) return 'Na truhlárně vyrob bronzový krumpáč.';
        if (!pocet(CIN) && !pocet(CIN_RUDA)) return 'Najdi cínový štěrk (na mapě světlé skvrny) – pod ním je cínová ruda.';
        if (!pocet(CIN)) return 'V tavicí peci utav cín: cínová ruda + uhlí.';
        return 'V tavicí peci smíchej bronz: 3 měď + 1 cín (počítej poměr 3 : 1).';
      }
      if (!pocet(PILA) && !pocet(OCEL_PILA)) return 'Teď máš kov na pilu! Na truhlárně vyrob bronzovou pilu – z kmene nařežeš 4 prkna.';
      if (!maBlok(KOZLIK)) return pocet(KOZLIK) ? 'Polož pilařský kozlík do světa.' : 'Na truhlárně postav pilařský kozlík. Na něm se kmeny řežou pilou.';
      // doba železná
      if (!znamObjev('zelezo')) return pocet(ZELEZO_RUDA) ? 'Objevil jsi železnou rudu – odpověz na kartu objevu.'
        : 'Hledej rezavou půdu (na mapě rezavé skvrny) a kopej pod ní bronzovým krumpáčem – je tam železná ruda.';
      if (!maBlok(VYSOKA_PEC)) return pocet(VYSOKA_PEC) ? 'Polož vysokou pec do světa.' : 'Na truhlárně postav vysokou pec: 10 kamenů + 2 bronzy.';
      if (!znamObjev('ocel')) return 'Ve vysoké peci utav železo: železná ruda + 2 uhlí.';
      if (!ma('zelKrumpac')) return pocet(OCEL) >= 2 ? 'Na truhlárně vyrob ocelový krumpáč.' : 'Ve vysoké peci udělej ocel: 2 železa + 1 uhlí.';
      // doba elektřiny
      if (!znamObjev('elektrina')) return 'Máš ocel – odpověz na kartu objevu Elektřina.';
      const motyka = ma('drevMotyka', 'kamMotyka', 'zelMotyka');
      if (!statek.oral && znamObjev('zemedelstvi')) return motyka ? 'Statek: vyber motyku a použij ji na trávu – vznikne pole.' : 'Statek: vyrob motyku a zorej pole.';
      if (!statek.nakrmil) return 'Statek: vezmi obilí do ruky – zvířata půjdou za tebou. Nakrm je!';
      const hladova = postavy.hladovych();
      if (hladova) return 'Statek: ' + (hladova === 1 ? 'jedno zvíře má' : hladova < 5 ? hladova + ' zvířata mají' : hladova + ' zvířat má') + ' hlad. Nakrm je obilím!';
      return 'Doba elektřiny! Z mědi vyrob dráty, postav obvod s lampou a naprogramuj Mikrokostku. Další věky (průmysl a auto) brzy.';
    }
    function kresliHlavicku() {
      const { c, ctx, t } = hlavicka;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffd36b';
      ctx.font = 'bold 46px system-ui, sans-serif';
      ctx.fillText(hra === 'tvoreni' ? 'Kostkov · Tvoření' : (pohled === 'vyroba' ? 'Výroba' : pohled === 'truhla' ? 'Truhla' : 'Batoh ' + sloty() + '/' + kapacita()) + ' · ' + VEKY[vek()].n, 30, 20);
      if (hodinyText) {                                 // hodiny vpravo nahoře
        ctx.textAlign = 'right'; ctx.fillStyle = jeNoc() ? '#b9c8ff' : '#ffe9a0';
        ctx.font = 'bold 38px system-ui, sans-serif';
        ctx.fillText(hodinyText, c.width - 30, 26);
        ctx.textAlign = 'left';
      }
      ctx.font = '30px system-ui, sans-serif';
      ctx.fillStyle = zprava ? (zpravaDobra ? '#7dffb0' : '#ff9f80') : '#ffffff';
      ctx.fillText(zprava || (hra === 'tvoreni' ? 'Všechny bloky bez omezení, těží se jedním stiskem.' : dalsiUkol()), 30, 84, c.width - 60);
      if (hra === 'preziti') {
        const mam = Object.keys(NASTROJE).filter((k) => pocet(k)).map((k) => NASTROJE[k].n.toLowerCase());
        ctx.fillStyle = '#9fd4ff';
        ctx.font = '28px system-ui, sans-serif';
        const max = maxZivotu(), mj = maxJidla(), sirkaSrdci = (max ? Math.min(20, max) * 22 + 20 : 0) + (mj ? mj * 22 + 16 : 0);
        ctx.fillText('Nástroje: ' + (mam.join(', ') || 'jen ruce'), 30, 136, c.width - 60 - sirkaSrdci);
        if (max) {                                      // srdíčka vpravo dole
          ctx.font = '26px system-ui, sans-serif'; ctx.textAlign = 'left';
          for (let i = 0; i < max; i++) {
            ctx.fillStyle = i < (zivoty ?? max) ? '#ff4a5a' : 'rgba(255,255,255,0.25)';
            ctx.fillText('♥', c.width - 30 - (max - i) * 22, 134);
          }
        }
        if (maxTepla()) {                               // teplo: ve VR jako číslo pod hodinami
          ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'right';
          ctx.fillStyle = teplo <= 3 ? '#8fd8ff' : '#ffb060';
          ctx.fillText((teplo <= 3 ? '❄ ' : '🔥 ') + Math.ceil(teplo) + '/10 · ' + Math.round(teplotaPocit) + ' °C' + (maxVody() ? ' · 💧 ' + Math.ceil(vody()) + '/10' : ''), c.width - 30, 92);
          ctx.textAlign = 'left';
        }
        if (mj) {                                       // nasycení vlevo od srdíček
          ctx.font = '20px system-ui, sans-serif'; ctx.textAlign = 'left';
          const od = c.width - 30 - (max ? max * 22 + 16 : 0) - mj * 22;
          for (let i = 0; i < mj; i++) {
            ctx.globalAlpha = i < Math.ceil(jidlo) ? 1 : 0.25;
            ctx.fillText('🍞', od + i * 22, 136);
          }
          ctx.globalAlpha = 1;
        }
      }
      t.needsUpdate = true;
    }
    function ukazZpravu(text, dobra, tichy) {
      if (!dobra && !tichy) zvuky.chyba();
      zprava = text; zpravaDobra = dobra; zpravaDo = cas + 2.5;
      kresliHlavicku();
    }

    // tlačítko slotu, které jde přepisovat (text, podtext, barva, vypnuto)
    function slot(sirka, vyska) {
      const W = 512, V = Math.round(512 * vyska / sirka);
      const c = document.createElement('canvas'); c.width = W; c.height = V;
      const ctx = c.getContext('2d'), t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sirka, vyska), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      mesh.userData = { akce: () => mesh.userData.pri?.(), hover: false, aktivni: false, text: '', podtext: '', barva: null, vypnuto: false };
      mesh.userData.kresli = () => {
        const u = mesh.userData;
        ctx.clearRect(0, 0, W, V);
        ctx.globalAlpha = u.vypnuto ? 0.45 : 1;
        zaobleny(ctx, 4, 4, W - 8, V - 8, 22,
          u.aktivni ? '#2f6fd6' : u.hover && !u.vypnuto ? '#2a4470' : '#1c2c4a',
          u.aktivni ? '#bfe0ff' : u.hover && !u.vypnuto ? '#8fc3ff' : '#3d5a88', 5);
        let x = 28;
        if (u.barva) { ctx.fillStyle = u.barva; ctx.beginPath(); ctx.roundRect(22, 22, 14, V - 44, 7); ctx.fill(); x = 56; }
        ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.font = `bold ${u.podtext ? 60 : 72}px system-ui, sans-serif`;
        ctx.fillText(u.text, x, V / 2 - (u.podtext ? 26 : 0), W - x - 20);
        if (u.podtext) {
          ctx.fillStyle = '#9fd4ff'; ctx.font = '40px system-ui, sans-serif';
          ctx.fillText(u.podtext, x, V / 2 + 36, W - x - 20);
        }
        ctx.globalAlpha = 1;
        t.needsUpdate = true;
      };
      mesh.userData.kresli();
      return mesh;
    }

    const mrizka = Array.from({ length: 9 }, (_, i) => {
      const b = slot(0.17, 0.06);
      b.position.set((i % 3 - 1) * 0.185, 0.155 - Math.floor(i / 3) * 0.07, 0);
      paleta.add(b);
      return b;
    });

    const poradiBatohu = () => [...PORADI_BATOHU, ...vlastniIds];
    // co jde vzít do ruky: bloky, jídlo, semínka a obilí, motyka
    const drzitelne = (id) => !!(BL[id] || JIDLO[id] || KRMIVO.has(id) || NASTROJE[id]?.druh === 'motyka');
    const polozitelne = () => hra === 'tvoreni' ? [...PALETA, ...vlastniIds] : poradiBatohu().filter((id) => BL[id] && pocet(id) > 0);
    function vyber(id) {                                   // výběr z palety = taky místo v ruce
      const i = lista.indexOf(id);
      if (i >= 0) vybranySlot = i;
      else if (hra === 'tvoreni') lista[vybranySlot] = id;
      else { const j = vBatohu.indexOf(id); if (j >= 0) { prohodMista(vybranySlot, RUKA + j); return; } }
      vybranyPredmet = BL[id] ? id : null; prekresli();
    }
    // lišta: prázdné věci zmizí, vybraný blok se dá pokládat
    let holeRuce = false;                                  // E = holé ruce (napít se z dlaní, hladit, trhat) – nástroj zůstane v liště
    const drzim = () => (holeRuce ? null : lista[vybranySlot]);
    function prepniRuce() {
      holeRuce = !holeRuce; aktualizujVyber(); prekresli();
      ukazZpravu(holeRuce ? '✋ Holé ruce – klikni pravým na vodu a napij se z dlaní. (E = zpátky ' + (lista[vybranySlot] != null ? nazevPredmetu(lista[vybranySlot]) : 'na předmět') + ')' : '🧰 V ruce: ' + (lista[vybranySlot] != null ? nazevPredmetu(lista[vybranySlot]) : 'nic'), true);
    }
    function aktualizujVyber() {
      if (hra === 'preziti') srovnejMista();
      const id = drzim();
      vybranyPredmet = id != null && BL[id] ? id : null;
    }
    function vyberSlot(i) {
      vybranySlot = (i + RUKA) % RUKA; holeRuce = false;
      aktualizujVyber();
      const id = lista[vybranySlot];
      if (id != null) rozhrani?.ukazNazev(nazevPredmetu(id));
      prekresli(); uloz();
    }
    function naplnListu() {                                // po přepnutí Přežití / Tvoření
      if (hra === 'tvoreni') lista = Array.from({ length: RUKA }, (_, i) => [...PALETA, ...vlastniIds][i] ?? null);
      else { lista = Array(RUKA).fill(null); vBatohu = Array(mistBatohu()).fill(null); srovnejMista(); }
      vybranySlot = 0; aktualizujVyber();
    }
    function posunVyber(o) {
      const s = polozitelne(); if (!s.length) return;
      const i = s.indexOf(vybranyPredmet);
      vyber(s[(i + o + s.length) % s.length]);
    }
    // je ve světě položený blok (pec, postel, truhlárna)?
    const maBlok = (blok) => { for (const id of zmeny.values()) if (id === blok) return true; return false; };
    const maPostel = () => maBlok(POSTEL), maPec = () => maBlok(PEC), maTruhlarnu = () => maBlok(TRUHLARNA);
    const naTruhlarne = (r) => r.kde === 'truhlarna';
    const maNastroj = (druh) => Object.keys(NASTROJE).some((k) => NASTROJE[k].druh === druh && pocet(k) > 0);
    const maNutne = (id) => pocet(id) > 0 || (id === PILA && pocet(OCEL_PILA) > 0);
    const maSuroviny = (r) => r.potreba.every(([id, k]) => pocet(id) >= k) && (!r.nutne || r.nutne.every(maNutne)) && (!r.nastroj || maNastroj(r.nastroj));
    const popisNastroju = (r) => { const n = [r.nastroj ? 'sekera' : null, ...(r.nutne || []).map((id) => nazevPredmetu(id).toLowerCase())].filter(Boolean); return n.length ? ' · nástroj: ' + n.join(', ') : ''; };
    const STANICE = { truhlarna: [TRUHLARNA, 'na truhlárně'], pec: [PEC, 'v tavicí peci'], ohniste: [OHEN_HORI, 'na hořícím ohništi'], vysokapec: [VYSOKA_PEC, 've vysoké peci'],
      spalek: [SPALEK, 'na štípacím špalku'], kozlik: [KOZLIK, 'na pilařském kozlíku'], kovadlina: [KOVADLINA, 'na kovadlině'], vodnikolo: [VODNI_KOLO, 'u vodního kola'] };
    const maStanici = (kde) => !STANICE[kde] || maBlok(STANICE[kde][0]);
    const lzeVyrobit = (r) => maSuroviny(r) && maStanici(r.kde) && znamRecept(r);
    // objevy: v Tvoření umí hráč všechno; v Přežití jen to, co objevil sám nebo jeho tým
    const PREDPOKLADY = { lov: ['ohen'], odev: ['lov'], zima: ['odev'], pes: ['lov'], plavba: ['zima'], malby: ['ohen'], keramika: ['zemedelstvi'],
      byliny: ['ohen'], vcely: ['zemedelstvi'], kolo: ['chov'], remesla: ['zemedelstvi'], obchod: ['bronz'], pismo: ['bronz'], vodnikolo: ['zelezo'], para: ['ocel'], motor: ['elektrina'], pristresek: ['ohen'], zemedelstvi: ['odev', 'pristresek'], chov: ['zemedelstvi'],
      med: ['zemedelstvi'], bronz: ['med'], zelezo: ['bronz'], ocel: ['zelezo'], elektrina: ['para'] };
    // platí jen objevy, ke kterým známe i všechny předchozí (staré uložené objevy tak nepřeskočí dobu ledovou)
    function platneObjevy() {
      const vse = new Set([...objevy, ...objevyTymu]), platne = new Set();
      for (const id of Object.keys(OBJEVY)) if (vse.has(id) && (PREDPOKLADY[id] || []).every((x) => platne.has(x))) platne.add(id);
      return platne;
    }
    const znamObjev = (id) => hra === 'tvoreni' || platneObjevy().has(id);
    const znamRecept = (r) => !r.objev || znamObjev(r.objev);
    const vek = () => vekObjevu(platneObjevy());
    const PODMINKY = {
      lov: () => pocet(KLACKY) > 0 || pocet(PAZOUREK) > 0, odev: () => pocet(KOZESINA) > 0, zima: () => pocet(KOST) > 0 || pocet(KOZESINA) > 0, pes: () => !!statek.krmilVlka,
      plavba: () => pocet(KMEN) >= 2 && rezim === 'uvnitr' && blizkoVody(),
      malby: () => pocet(UHLI) > 0 && rezim === 'uvnitr' && vJeskyni(),
      keramika: () => pocet(HLINA) > 0,
      byliny: () => pocet(HERMANEK) + pocet(JITROCEL) + pocet(MATA) > 0, vcely: () => vyr(MED_JIDLO) || pocet(VOSK) > 0,
      kolo: () => pocet(PRKNA) >= 2, remesla: () => true, obchod: () => pocet(BRONZ) > 0 || pocet(MINCE) > 0, pismo: () => true,
      vodnikolo: () => pocet(ZELEZO) > 0 && rezim === 'uvnitr' && blizkoVody(), para: () => pocet(OCEL) > 0 && pocet(UHLI) > 0, motor: () => pocet(OCEL) >= 2, pristresek: () => !!statek.pristresek,
      chov: () => pocet(OBILI) > 0,
      pazourek: () => pocet(PAZOUREK) > 0, zemedelstvi: () => pocet(SEMINKA) > 0 || pocet(OBILI) > 0, med: () => pocet(MED_RUDA) > 0,
      bronz: () => pocet(MED) > 0, zelezo: () => pocet(ZELEZO_RUDA) > 0, ocel: () => pocet(ZELEZO) > 0, elektrina: () => pocet(OCEL) > 0,
      ohen: () => ['drevKrumpac', 'drevSekera', 'drevLopata'].some((n) => pocet(n) > 0),
    };
    let karta = null, odlozeno = {}, dalsiKontrolaObjevu = 0;
    function zkusObjev(id) {
      if (hra !== 'preziti' || !OBJEVY[id] || znamObjev(id) || karta || zavritEditor || (odlozeno[id] || 0) > cas) return;
      if (!PODMINKY[id]?.() || PREDPOKLADY[id]?.some((x) => !znamObjev(x))) return;
      const sada = Array.isArray(otazkyUcitele[id]) && otazkyUcitele[id].length ? otazkyUcitele[id] : OBJEVY[id].otazky;
      const otazka = sada[Math.floor(Math.random() * sada.length)];
      const priVysledku = (dobre) => {
        if (dobre) {
          objevy.add(id); sit?.zapisObjev?.(id);
          zvuky.vyroba(); prekresli(); uloz();
          ukazZpravu('Objev: ' + OBJEVY[id].n + '! Umíš: ' + OBJEVY[id].odemyka + '.', true);
          zapisKroniky('Objevili jsme: ' + OBJEVY[id].n); pocitej('objev');
        } else { odlozeno[id] = cas + 25; zvuky.chyba(); }
      };
      if (renderer.xr.isPresenting) {                          // VR: karta jako panel před hráčem
        const k = vytvorKartuVR({ id, otazka, priVysledku, priZavreni: () => zavriKartu() });
        umistiPredHrace(k.g);
        karta = { vr: k };
      } else {
        if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
        pc.klavesy = {};
        karta = { zavri: ukazKartu({ id, otazka, priVysledku, priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); } }) };
      }
    }
    function umistiPredHrace(g) {
      const p = new THREE.Vector3(), smer = new THREE.Vector3();
      camera.getWorldPosition(p); camera.getWorldDirection(smer); smer.y = 0; smer.normalize();
      g.position.copy(p).addScaledVector(smer, 0.85); g.position.y = p.y - 0.15;
      g.lookAt(p.x, g.position.y, p.z);
      scene.add(g);
    }
    function zavriKartu() {
      if (!karta) return;
      if (karta.vr) { scene.remove(karta.vr.g); karta.vr.zrus(); }
      else karta.zavri?.();
      karta = null;
    }
    function otevriKnihu() {
      if (renderer.xr.isPresenting || karta) return;
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      karta = { zavri: ukazKnihu({ znam: new Set([...objevy, ...objevyTymu]), vek: vek(), kronika: statek.kronika || [], priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); } }) };
    }
    // naStanici = vyrábí se přímo u truhlárny / pece (okno na PC), pak se nehledá ve světě
    // Výroba v Přežití: věc se nejdřív složí podle výkresu (nebo se seřadí postup) a poprvé
    // se odpoví na otázku (kostkov-vyroba.js). Kdo ji jednou složil, umí ji a dál ji vyrábí rychle.
    let vyrabim = null;                                    // rychlá výroba: { r, hotovo }
    // skládá se jen u důležitých věcí (nástroje, stanice, vozidla, přístroje); ostatní se vyrobí rovnou
    const DULEZITE = new Set([TRUHLARNA, PEC, VYSOKA_PEC, KOVADLINA, VODNI_KOLO, MLYN, OHNISTE, SPALEK, KOZLIK, TRZISTE, SANE, VUZ, VOR, CLUN, LOKOMOTIVA, AUTO, UDICE, BRUSLE, KOMPAS, TEPLOMER, HROMOSVOD, KLADKA]);
    const skladaSe = (r) => !!(NASTROJE[r.dava[0]] || r.kovani || DULEZITE.has(r.dava[0]));
    function vyrob(r, naStanici = false) {
      if ((NASTROJE[r.dava[0]] || JEDINE.has(r.dava[0])) && pocet(r.dava[0])) return;
      if (!znamRecept(r)) { ukazZpravu('Tohle ještě neumíš. Nejdřív objev: ' + OBJEVY[r.objev].n + '.', false); return; }
      if (!naStanici && !maStanici(r.kde)) { ukazZpravu('Tohle se dělá ' + STANICE[r.kde][1] + '. Postav ji (ho) a polož do světa.', false); return; }
      if (!maSuroviny(r)) { ukazZpravu('Na ' + r.n.toLowerCase() + ' ti chybí suroviny' + (r.nastroj && !maNastroj(r.nastroj) ? ' (potřebuješ sekeru)' : r.nutne?.some((id) => !maNutne(id)) ? ' nebo nástroj' : '') + '.', false); return; }
      if (hra !== 'preziti') { dokonciVyrobu(r); return; }
      if (vyrabim) { ukazZpravu('Ještě vyrábíš: ' + vyrabim.r.n.toLowerCase() + '…', false); return; }
      if ((umim[r.n] || 0) >= 1 || !skladaSe(r)) {          // už to umím, nebo je to obyčejná věc: chvíli to trvá a je hotovo
        const doba = (r.kde === 'pec' || r.kde === 'vysokapec' ? 4 : r.kde === 'ruka' ? 1.5 : 2.5) * (remeslo() === 'kovar' && r.kde === 'kovadlina' ? 0.5 : 1);
        vyrabim = { r, hotovo: cas + doba };
        ukazZpravu('Vyrábím: ' + r.n + '…', true); zvuky.klik?.();
        return;
      }
      otevriSestavu(r);
    }
    function dokonciRychlouVyrobu() {
      if (!vyrabim || cas < vyrabim.hotovo) return;
      const r = vyrabim.r; vyrabim = null;
      if (maSuroviny(r)) dokonciVyrobu(r); else ukazZpravu('Výroba se nepovedla – chybí suroviny.', false);
    }
    // úkol pro okno skládání: výkres s díly, postup, nástroje a otázka
    function ukolVyroby(r) {
      const d = SESTAVY[r.n] || {};
      const potreba = r.potreba.map(([id]) => id);
      let tvar = d.tvar || null, dily = d.dily || null;
      if (tvar && !(Object.values(dily).every(([, id]) => potreba.includes(id)) && potreba.every((id) => Object.values(dily).some(([, i]) => i === id)))) tvar = null;
      if (!tvar && !d.postup) {                             // bez výkresu: jeden díl na každou surovinu
        dily = {}; potreba.forEach((id, i) => { dily['ABCDEF'[i]] = [nazevPredmetu(id).toLowerCase(), id, 'Sem patří jiná surovina.']; });
        tvar = [Object.keys(dily).join('')];
      }
      const nastroje = [];
      if (r.nastroj) nastroje.push({ nazev: 'nástroj na štípání', prijme: (id) => NASTROJE[id]?.druh === r.nastroj, rada: 'Dřevo se štípe ostrou sekerou.' });
      for (const id of r.nutne || []) {
        const [nazev, rada] = MISTO_NASTROJE[id] || [nazevPredmetu(id).toLowerCase(), 'Potřebuješ jiný nástroj.'];
        nastroje.push({ nazev, prijme: (x) => x === id || (id === PILA && x === OCEL_PILA), rada });
      }
      return { nazev: r.n, tvar: d.postup ? null : tvar, dily, postup: d.postup || null, nastroje, otazka: null,                                      // otázky při výrobě už nejsou
        kovani: r.kovani ? (remeslo() === 'kovar' ? 3 : r.kovani) : 0 };
    }
    function otevriSestavu(r) {
      if (karta) return;
      if (r.kovani && hra === 'preziti' && !pocet(KLESTE)) {
        if (maxZivotu()) zran(1, 'Au! Rozžhavený kov pálí – kov dobře vede teplo. Vyrob si kovářské kleště s dřevěnými rukojeťmi (na truhlárně).');
        return;
      }
      const api = {
        ikona: ikonaPredmetu, platno: (id) => { ikonaPredmetu(id); return platnaIkon.get(id); }, jmeno: nazevPredmetu,
        mam: () => [...new Set([...poradiBatohu(), ...Object.keys(NASTROJE)])].filter((id) => pocet(id) > 0).map((id) => ({ id, n: pocet(id) })),
        zvuk: (ok) => (ok ? zvuky.klik?.() : zvuky.chyba()),
        priHotovo: () => {
          if (!maSuroviny(r)) { ukazZpravu('Výroba se nepovedla – chybí suroviny.', false); return; }
          umim[r.n] = (umim[r.n] || 0) + 1;
          dokonciVyrobu(r);
          if (umim[r.n] === 1) setTimeout(() => ukazZpravu('Teď to umíš! ' + r.n + ' příště vyrobíš rychle, bez skládání.', true), 1800);
        },
      };
      const ukol = ukolVyroby(r);
      if (renderer.xr.isPresenting) {
        const k = vytvorSestavuVR(ukol, { ...api, priZavreni: () => zavriKartu() });
        umistiPredHrace(k.g);
        karta = { vr: k, vyroba: true };
        return;
      }
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      karta = { vyroba: true, zavri: ukazSestavu(ukol, { ...api, priZavreni: () => { karta = null; if (uvnitrPC() && !rozhrani.jeOtevreno()) zamkniMys(); } }) };
    }
    function dokonciVyrobu(r) {
      for (const [id, k] of r.potreba) pridej(id, -k);
      if (!statek.vyrobeno?.[r.dava[0]]) pocitej('vyroba');
      statek.vyrobeno = { ...(statek.vyrobeno || {}), [r.dava[0]]: 1 };
      if (r.kde === 'ohniste' && JIDLO[r.dava[0]]) pocitej('vareni');
      if (r.vraci) pridej(r.vraci, 1);
      if (r.n === 'Převařená voda' && H.pos.y > MORE + 4) setTimeout(() => ukazZpravu('Tady nahoře vřela voda už při ' + bodVaru().toFixed(1).replace('.', ',') + ' °C – na kopci je menší tlak vzduchu, a proto nižší bod varu.', true), 1500);                       // hrnec zůstane
      if (remeslo() === 'kuchar' && r.kde === 'ohniste' && JIDLO[r.dava[0]]) { pridej(r.dava[0], 1); ukazZpravu('Kuchař uvařil o porci víc!', true); }
      const dal = pridej(r.dava[0], r.dava[1]);
      if (dal < r.dava[1]) { pustPredmet(r.dava[0], r.dava[1] - dal, H.pos.x, H.pos.y + 1, H.pos.z, 0.3); ukazZpravu('Batoh je plný – výrobek leží na zemi.', false); }
      if (r.dava[0] === PECENE) statek.upekl = 1;
      if (NASTROJE[r.dava[0]]) setTimeout(() => zkusObjev('ohen'), 600);   // s nástrojem v ruce objevíš oheň
      aktualizujVyber();
      ukazZpravu('Vyrobeno: ' + r.n + (r.dava[1] > 1 ? ' ×' + r.dava[1] : ''), true);
      zvuky.vyroba();
      prekresli(); uloz();
    }

    function prekresli() {
      let polozky;
      if (hra === 'tvoreni') {
        polozky = polozitelne().map((id) => ({ text: BL[id].n, barva: BL[id].barva, pri: () => vyber(id), aktivni: vybranyPredmet === id }));
      } else if (pohled === 'truhla' && otevrenaTruhla) {
        const t = otevrenaTruhla;
        polozky = [{ text: '◀ Zpět do batohu', barva: '#ffd36b', pri: () => { otevrenaTruhla = null; pohled = 'batoh'; prekresli(); } },
          ...(t.akce?.() || []).map((a) => ({ text: a.text, barva: '#a8743a', pri: () => { a.pri(); otevrenaTruhla = null; pohled = 'batoh'; prekresli(); } })),
          { text: 'Uložit vše', podtext: 'kromě nástrojů a lišty', barva: '#b08a50', pri: () => { for (const id of Object.keys(batoh)) { const i2 = /^\d+$/.test(id) ? +id : id; if (!NASTROJE[i2] && !JEDINE.has(i2) && !lista.includes(i2) && (!t.filtr || t.filtr(i2))) t.doTruhly(i2); } prekresli(); } },
          ...Object.entries(t.obsah).filter(([, n]) => typeof n === 'number').map(([id, n]) => { const i2 = /^\d+$/.test(id) ? +id : id; return { text: nazevPredmetu(i2), podtext: '× ' + n + ' · vzít', barva: BL[i2]?.barva || '#b08a50', pri: () => { t.zTruhly(i2); prekresli(); } }; })];
      } else if (pohled === 'ukoly') {
        const zbyva = UKOLY_HRY.filter((u) => !ukolHotov(u));
        polozky = [{ text: '◀ Zpět do batohu', podtext: 'splněno ' + pocetHotovych() + ' z ' + UKOLY_HRY.length, barva: '#ffd36b', pri: () => { pohled = 'batoh'; prekresli(); } },
          ...seznamVyzev().map((v) => ({ text: '🏅 ' + v.n + ' ' + Math.floor(v.postup) + '/' + v.cil, podtext: v.popis + ' · ' + v.odmena, barva: '#ffd36b', vypnuto: true })),
          ...zbyva.map((u) => { const p2 = prirazeni(u.id), moje = p2?.uid === mojeId();
            return { text: (moje ? '👉 ' : p2 ? '🙋 ' : '') + u.n, podtext: p2 ? (moje ? 'tvůj úkol · klik = pustit' : p2.kdo + ' · klik = převzít') : (sit?.mujTymId?.() ? u.popis.slice(0, 40) + ' · klik = vezmu si to' : u.popis.slice(0, 48)),
              barva: VEKY[u.vek].barva, aktivni: moje, pri: () => { if (!sit?.mujTymId?.()) return; if (moje) pustUkol(u.id); else vezmiUkol(u.id); setTimeout(() => prekresli(), 500); } }; })];
      } else if (pohled === 'trh') {
        polozky = [{ text: '◀ Zpět do batohu', barva: '#ffd36b', pri: () => { pohled = 'batoh'; prekresli(); } },
          ...nabidky().map((n) => n.moje
            ? { text: 'Moje: ' + n.dam[1] + '× ' + nazevPredmetu(n.dam[0]), podtext: (n.zaplaceno ? 'zaplaceno ' + n.zaplaceno + ' · ' : '') + 'vybrat', barva: '#a8743a', pri: () => { zrusNabidku(n.k); prekresli(); } }
            : { text: n.dam[1] + '× ' + nazevPredmetu(n.dam[0]), podtext: 'za ' + n.chci[1] + '× ' + nazevPredmetu(n.chci[0]).toLowerCase() + (n.zbozi ? '' : ' · prodáno'), barva: '#c04a3a', vypnuto: !n.zbozi, pri: () => { kupNabidku(n.k); prekresli(); } })];
      } else if (pohled === 'batoh') {
        const mam = [...poradiBatohu(), ...Object.keys(NASTROJE).filter((k) => NASTROJE[k].druh === 'motyka')].filter((id) => pocet(id) > 0);
        const vRuceV = drzim();
        const vyhodit = vRuceV != null ? [{ text: 'Vyhodit z ruky', podtext: nazevPredmetu(vRuceV), barva: '#c05040', pri: () => vyhodMisto(vybranySlot) }] : [];
        for (const [m, n] of MISTA_NA_SOBE) if (nasobe[m]) vyhodit.push({ text: 'Svléct: ' + nazevPredmetu(nasobe[m]), podtext: n, barva: '#a07448', pri: () => svlec(m) });
        if (hra === 'preziti' && znamObjev('remesla')) vyhodit.push({ text: 'Řemeslo: ' + (remeslo() ? REMESLA[remeslo()][0] : 'vybrat'), podtext: 'klikni = další', barva: '#7a9a5a', pri: () => prepniRemeslo() });
        vyhodit.push({ text: ukolUcitele() ? 'Zkontrolovat úkol' : 'Změřit stavbu', podtext: 'stoupni si dovnitř', barva: '#5a7aa0', pri: () => zkontrolujUkol() });
        if (hra === 'preziti') vyhodit.unshift({ text: '📋 Úkoly kmene', podtext: pocetHotovych() + '/' + UKOLY_HRY.length + ' splněno', barva: '#7dd3ff', pri: () => otevriUkoly() });
        const blizkeSane = tahnu || nejblizsiSane(3);
        if (blizkeSane) vyhodit.unshift({ text: tahnu ? 'Odpřáhnout sáně' : 'Připřáhnout sáně', podtext: 'pojedou za tebou', barva: '#a8743a', pri: () => { prepniTah(blizkeSane); prekresli(); } });
        polozky = mam.length
          ? [...vyhodit, ...mam.map((id) => ({
              text: nazevPredmetu(id), podtext: '× ' + pocet(id) + (JIDLO[id] ? '  (jídlo)' : drzitelne(id) ? '' : '  (na výrobu)'),
              barva: BL[id]?.barva || (JIDLO[id] ? '#e0a040' : '#b08a50'), pri: drzitelne(id) ? () => vyber(id) : null,
              aktivni: lista[vybranySlot] === id }))]
          : [{ text: 'Batoh je prázdný', podtext: 'vytěž dřevo ze stromu', vypnuto: true }];
      } else {
        polozky = RECEPTY.filter(znamRecept).map((r) => {
          const uzMa = (NASTROJE[r.dava[0]] || JEDINE.has(r.dava[0])) && pocet(r.dava[0]) > 0;
          return {
            text: r.n + (r.dava[1] > 1 ? ' ×' + r.dava[1] : ''),
            podtext: uzMa ? 'už máš' : r.potreba.map(([id, k]) => k + ' ' + slovo(id, k)).join(' + ') + popisNastroju(r) + (STANICE[r.kde] ? ' ' + STANICE[r.kde][1] : ''),
            barva: NASTROJE[r.dava[0]] ? '#f2b544' : '#b08a50', vypnuto: uzMa || !lzeVyrobit(r), pri: () => vyrob(r) };
        });
      }
      // víc než 9 položek → stránky po 8 a deváté tlačítko „Další“
      if (polozky.length > 9) {
        const stran = Math.ceil(polozky.length / 8);
        if (stranka >= stran) stranka = 0;
        const s = stranka;
        polozky = [...polozky.slice(s * 8, s * 8 + 8),
          { text: 'Další ▸', podtext: `strana ${s + 1} z ${stran}`, barva: '#ffd36b', pri: () => { stranka = (s + 1) % stran; prekresli(); } }];
      } else stranka = 0;
      mrizka.forEach((b, i) => {
        const p = polozky[i];
        b.visible = !!p;
        if (!p) return;
        Object.assign(b.userData, { text: p.text, podtext: p.podtext || '', barva: p.barva || null, vypnuto: !!p.vypnuto, aktivni: !!p.aktivni, pri: p.pri || null });
        b.userData.kresli();
      });
      tlVyroba.visible = hra === 'preziti';
      tlVyroba.userData.text = pohled === 'vyroba' ? 'Zpět do batohu' : 'Výroba';
      tlVyroba.userData.kresli();
      tlHra.userData.text = hra === 'preziti' ? 'Přežití' : 'Tvoření';
      tlHra.userData.kresli();
      tlOvladani.userData.text = ovladani === 'pc' ? 'Hraju na PC' : 'Hraju ve VR';
      tlOvladani.userData.kresli();
      tlZvuk.userData.text = !zvuky.jeZapnuto() ? 'Ticho' : zvuky.jeHudba() ? 'Zvuk i hudba' : 'Jen zvuky';
      tlZvuk.userData.kresli();
      tlOtaceni.userData.text = { plynule: 'Otáčení: plynule', skoky: 'Otáčení: skoky', hlavou: 'Otáčení: hlavou' }[otaceniVR];
      tlOtaceni.userData.kresli();
      popisRezimu();
      kresliHlavicku();
    }

    const tlVyroba = vytvorTlacitko('Výroba', '', 0.17, 0.06, () => {
      pohled = pohled === 'vyroba' ? 'batoh' : 'vyroba';
      stranka = 0;
      prekresli();
    }, { pismo: 60, naStred: true });
    tlVyroba.position.set(-0.185, -0.06, 0);
    const tlDilna = vytvorTlacitko('Dílna', '', 0.17, 0.06, () => {
      if (renderer.xr.isPresenting) { ukazZpravu('Dílna je na počítači. Co tam navrhneš, uvidíš i v brýlích.', false); return; }
      otevriDilnuHry();
    }, { pismo: 64, naStred: true });
    tlDilna.position.set(0, -0.06, 0);
    const tlZvuk = vytvorTlacitko('', '', 0.17, 0.06, () => {
      // dokola: zvuk i hudba → jen zvuky → ticho → zvuk i hudba
      if (zvuky.jeZapnuto() && zvuky.jeHudba()) zvuky.nastavHudbu(false);
      else if (zvuky.jeZapnuto()) zvuky.nastavZapnuto(false);
      else { zvuky.nastavZapnuto(true); zvuky.nastavHudbu(true); }
      zvuky.odemkni(); zvuky.klik();
      prekresli(); uloz();
    }, { pismo: 60, naStred: true });
    tlZvuk.position.set(0.185, -0.06, 0);
    const tlRezim = vytvorTlacitko('', '', 0.54, 0.1, () => {
      if (rezim === 'uvnitr') { nastavRezim('stul'); return; }
      if (renderer.xr.isPresenting || ovladani === 'pc') vstup();
      else ukazZpravu('Nasaď si brýle a dole stiskni ENTER VR.', false);
    }, { pismo: 34, podpismo: 22, akcent: '#f2b544' });
    tlRezim.position.set(0, -0.145, 0);
    // přepínač PC / VR (v brýlích je vždy VR)
    const tlOvladani = vytvorTlacitko('', '', 0.17, 0.06, () => {
      if (renderer.xr.isPresenting) { ukazZpravu('V brýlích se hraje vždy ve VR.', false); return; }
      ovladani = ovladani === 'pc' ? 'vr' : 'pc';
      ovladaniUlozene = true;
      if (rezim === 'uvnitr') nastavRezim('stul');
      ukazZpravu(ovladani === 'pc' ? 'Hraješ na PC: myš a klávesnice.' : 'Hraješ ve VR: nasaď brýle a stiskni ENTER VR.', true);
      prekresli(); uloz();
    }, { pismo: 60, naStred: true });
    tlOvladani.position.set(-0.185, -0.235, 0);
    const tlHra = vytvorTlacitko('', '', 0.17, 0.06, () => {
      // Tvoření (všechno zdarma) smí zapnout jen přihlášený učitel; žáci hrají Přežití
      if (hra === 'preziti' && !sit?.jeUcitel?.()) { ukazZpravu('Tvoření (všechno zdarma) může zapnout jen učitel. Přihlas se učitelským účtem v Hrát spolu.', false); zvuky.chyba?.(); return; }
      hra = hra === 'preziti' ? 'tvoreni' : 'preziti';
      pohled = 'batoh'; stranka = 0;
      naplnListu();
      prekresli(); uloz();
    }, { pismo: 60, naStred: true });
    tlHra.position.set(0, -0.235, 0);
    let potvrzeni = false;
    const tlNovy = vytvorTlacitko('Nový svět', '', 0.17, 0.06, () => {
      if (!potvrzeni) { potvrzeni = true; tlNovy.userData.text = 'Smazat?'; tlNovy.userData.kresli(); return; }
      potvrzeni = false; tlNovy.userData.text = 'Nový svět'; tlNovy.userData.kresli();
      novySvet();
    }, { pismo: 60, naStred: true });
    function novySvet() {
      if (sit?.jeOnline()) { ukazZpravu('Ve společném světě nejde začít nový svět. Nejdřív odejdi do svého světa.', false); return; }
      seed = (Math.random() * 1e9) | 0; zmeny = new Map(); batoh = {};
      // nový svět = úplně od nuly: i objevy, statek, teplo, jídlo, truhly a ohně
      objevy = new Set(); statek = {}; teplo = 10; jidlo = 10; zivoty = null; posledniJidlo = -1; posledniTeplo = -1;
      nasobe = { hlava: null, telo: null, nohy: null, zada: null, brusle: null }; umim = {};
      truhly = new Map(); ohne = new Map(); horeni = new Map(); dozravani = [];
      while (lezici.length) zrusLezici(0);
      zavriKartu(); odlozeno = {};
      generuj(); postavVse();
      naplnListu();
      prekresli(); uloz();
      if (rezim === 'uvnitr') { najdiZem(...mistoStartu()); H.vel.set(0, 0, 0); }
      ukazZpravu(hra === 'preziti' ? 'Nový svět: doba ledová, nemáš nic. Hodně štěstí!' : 'Nový svět je připravený.', true);
    }
    tlNovy.position.set(0.185, -0.235, 0);
    const tlOtaceni = vytvorTlacitko('', '', 0.17, 0.06, () => { prepniOtaceniVR(); prekresli(); }, { pismo: 50, naStred: true });   // místo Dílny: otáčení ve VR
    tlOtaceni.position.set(0, -0.06, 0);
    paleta.add(tlVyroba, tlZvuk, tlOtaceni, tlRezim, tlOvladani, tlHra, tlNovy);
    const tlacitkaPalety = [...mrizka, tlVyroba, tlZvuk, tlOtaceni, tlRezim, tlOvladani, tlHra, tlNovy];
    koren.add(paleta);

    // ---------- těžba držením spouště ----------
    let tezba = { klic: null, postup: 0 }, bzuceni = 0;
    // praskliny: 8 stupňů pixelových čar, které s postupem těžby přibývají
    const STUPNU = 8;
    const texPraskliny = [];
    {
      let sem = 12345;
      const r = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
      const cary = [];                                  // body čar, postupně odhalované
      for (let c = 0; c < 7; c++) {
        let x = 7 + r() * 2, y = 7 + r() * 2;
        const uhel = c / 7 * Math.PI * 2 + r() * 0.6, body = [];
        for (let k = 0; k < 9; k++) {
          body.push([Math.floor(x), Math.floor(y)]);
          x += Math.cos(uhel + (r() - 0.5) * 1.4); y += Math.sin(uhel + (r() - 0.5) * 1.4);
        }
        cary.push(body);
      }
      for (let s = 0; s < STUPNU; s++) {
        const c = document.createElement('canvas'); c.width = c.height = 16;
        const ctx = c.getContext('2d');
        const delka = Math.round(2 + (s / (STUPNU - 1)) * 7), pocetCar = Math.min(7, 2 + s);
        for (let i = 0; i < pocetCar; i++) for (const [x, y] of cary[i].slice(0, delka)) {
          if (x < 0 || y < 0 || x > 15 || y > 15) continue;
          ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(x, y, 1, 1);
          if (s > 3) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 1, y, 1, 1); }
        }
        const t = new THREE.CanvasTexture(c);
        t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
        texPraskliny.push(t);
      }
    }
    const prasklina = new THREE.Mesh(new THREE.BoxGeometry(1.004, 1.004, 1.004),
      new THREE.MeshBasicMaterial({ map: texPraskliny[0], transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    prasklina.visible = false; mapa.add(prasklina);
    // úlomky, které při těžbě odletují z bloku
    const ulomky = [], geoUlomku = new THREE.BoxGeometry(0.09, 0.09, 0.09), matUlomku = new Map();
    function pustUlomky(h, kolik, sila = 1) {
      const barva = barvaBloku(h.id);
      if (!matUlomku.has(barva)) matUlomku.set(barva, new THREE.MeshBasicMaterial({ color: barva }));
      const n = h.n || [0, 1, 0];
      for (let i = 0; i < kolik && ulomky.length < 80; i++) {
        const m = new THREE.Mesh(geoUlomku, matUlomku.get(barva));
        m.position.set(h.x + .5 + n[0] * .52 + (Math.random() - .5) * (n[0] ? .1 : .8),
          h.y + .5 + n[1] * .52 + (Math.random() - .5) * (n[1] ? .1 : .8),
          h.z + .5 + n[2] * .52 + (Math.random() - .5) * (n[2] ? .1 : .8));
        m.scale.setScalar(0.6 + Math.random() * 0.8);
        const v = new THREE.Vector3(n[0] * 1.5 + (Math.random() - .5) * 2.5, 1.5 + Math.random() * 2 + n[1], n[2] * 1.5 + (Math.random() - .5) * 2.5).multiplyScalar(sila);
        mapa.add(m);
        ulomky.push({ m, v, zivot: 0, delka: 0.45 + Math.random() * 0.4 });
      }
    }
    function aktualizujUlomky(dt) {
      for (let i = ulomky.length - 1; i >= 0; i--) {
        const u = ulomky[i];
        u.zivot += dt; u.v.y -= 12 * dt;
        u.m.position.addScaledVector(u.v, dt);
        u.m.rotation.x += dt * 6; u.m.rotation.y += dt * 4;
        if (u.zivot > u.delka) { mapa.remove(u.m); ulomky.splice(i, 1); }
      }
    }
    const letajici = [];
    const vibruj = (gp, sila, ms) => { try { gp?.hapticActuators?.[0]?.pulse(sila, ms); } catch (e) {} };

    function casTezby(id) {
      const t = TEZBA[id]; if (!t) return null;
      if (id === BALVAN && hra === 'preziti' && !pocet(PAKA)) return { nelze: true, zprava: 'Balvan je moc těžký. Odvalíš ho pákou (2 klacky + kámen jako podpěra): dlouhé rameno = malá síla.' };
      let sila = 1, nastroj = null, nastrojId = null;
      if (t.nastroj) for (const [k, n] of Object.entries(NASTROJE))
        if (n.druh === t.nastroj && pocet(k) && n.sila > sila) { sila = n.sila; nastroj = n.n; nastrojId = k; }
      if (t.nutny && (!nastroj || sila < (t.uroven || 0))) {
        const cim = { krumpac: 'krumpáčem', sekera: 'sekerou', lopata: 'lopatou' }[t.nastroj];
        return { nelze: true, zprava: BL[id].n + ' jde vytěžit jen ' + (t.uroven >= 5 ? 'bronzovým nebo ocelovým ' : '') + cim + '.' };
      }
      return { cas: t.tvrdost / sila * (maBonus('silak') ? 0.5 : 1) * (remeslo() === 'stavitel' && !/ruda/i.test(BL[id]?.n || '') ? 0.67 : 1), nastroj, nastrojId };
    }
    function zrusTezbu() { tezba.klic = null; tezba.postup = 0; tezba.info = null; }
    function tez(h, dt, gp, nasobek = 1) {
      if (!h || stavbaZamcena) { zrusTezbu(); return; }
      const klic = h.x + ',' + h.y + ',' + h.z;
      if (tezba.klic !== klic) {
        tezba = { klic, x: h.x, y: h.y, z: h.z, postup: 0, info: casTezby(h.id) };
        if (tezba.info?.cas && DELITELNE.has(h.id) && NASTROJE[drzim()]?.druh === TEZBA[h.id]?.nastroj) tezba.info.cas *= 0.3;   // kousek bloku jde rychle
        if (tezba.info?.nelze) ukazZpravu(tezba.info.zprava, false);
      }
      if (!tezba.info || tezba.info.nelze) return;
      tezba.postup += dt * nasobek * pravidla().tezba / tezba.info.cas;
      if ((bzuceni += dt) > 0.22) { bzuceni = 0; vibruj(gp, 0.25, 25); zvuky.tezba(zvuky.materialBloku(h.id, BL)); pustUlomky(h, 3, 0.7); }
      if (tezba.postup >= 1) { pustUlomky(h, 16, 1); dokonciTezbu(h); vibruj(gp, 0.8, 70); zrusTezbu(); }
    }
    function leticiText(text, h) {
      const naStole = rezim === 'stul';
      const s = stitek(text, { sirka: naStole ? 0.12 : 0.4, pismo: 44, vzdyViditelny: true });
      s.position.copy(mapa.localToWorld(new THREE.Vector3(h.x + .5, h.y + 1.2, h.z + .5)));
      s.material.transparent = true;
      koren.add(s);
      letajici.push({ s, zivot: 0, rychlost: naStole ? 0.06 : 0.5 });
    }
    // ---------- věci ležící na zemi: vytěžené věci padají a hráč je sebere, když k nim dojde ----------
    const lezici = [];
    let zpravaPlno = 0;
    function pustPredmet(id, kolik, x, y, z, rozhoz = 1) {
      if (id == null || kolik <= 0) return;
      if (rezim !== 'uvnitr') {                       // na stole se nechodí → rovnou do batohu
        const dal = pridej(id, kolik); aktualizujVyber();
        if (dal < kolik) ukazZpravu('Batoh je plný – ' + nazevPredmetu(id).toLowerCase() + ' se nevešlo.', false);
        leticiText('+' + kolik + ' ' + nazevPredmetu(id), { x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) });
        setTimeout(zvuky.sebrani, 120); prekresli(); uloz(); return;
      }
      let tex = texPredmetu.get(id);
      if (!tex) {
        ikonaPredmetu(id);
        tex = new THREE.CanvasTexture(platnaIkon.get(id));
        tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
        texPredmetu.set(id, tex);
      }
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, alphaTest: 0.3 }));
      sp.scale.setScalar(0.42); sp.position.set(x, y, z); mapa.add(sp);
      lezici.push({ sp, id, kolik, v: new THREE.Vector3((Math.random() - 0.5) * 2 * rozhoz, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 2 * rozhoz), zivot: 0, lezi: false });
      if (lezici.length > 250) zrusLezici(0);
      return lezici[lezici.length - 1];
    }
    function zrusLezici(i) { const p = lezici[i]; mapa.remove(p.sp); p.sp.material.dispose(); lezici.splice(i, 1); }
    function seberZeZeme() {                              // E: sebere všechny věci do 3 bloků (i vyhozené)
      if (rezim !== 'uvnitr') return false;
      let n = 0, plno = false;
      for (let i = lezici.length - 1; i >= 0; i--) {
        const p = lezici[i], q = p.sp.position;
        if (Math.hypot(H.pos.x - q.x, H.pos.y + 0.7 - q.y, H.pos.z - q.z) > 3) continue;
        if (hra === 'preziti' && !vejdeSe(p.id, 1)) { plno = true; continue; }
        const dal = hra === 'preziti' ? pridej(p.id, p.kolik) : p.kolik; n += dal;
        rozhrani?.ukazNazev?.('+' + dal + ' ' + nazevPredmetu(p.id));
        if (dal < p.kolik) p.kolik -= dal; else zrusLezici(i);
      }
      if (n) { zvuky.sebrani(); aktualizujVyber(); prekresli(); uloz(); return true; }
      if (plno) { ukazZpravu('Batoh je plný – nic dalšího se nevejde.', false); return true; }
      return false;
    }
    function aktualizujLezici(dt) {
      for (let i = lezici.length - 1; i >= 0; i--) {
        const p = lezici[i], q = p.sp.position;
        p.zivot += dt;
        if (p.zivot > 300 || q.y < -5) { zrusLezici(i); continue; }
        const dx = H.pos.x - q.x, dy = H.pos.y + 0.7 - q.y, dz = H.pos.z - q.z, d = Math.hypot(dx, dy, dz);
        if (p.vyhozeno && d > 2.6) p.vyhozeno = false;          // vyhozenou věc sebereš, až když od ní odejdeš a vrátíš se
        if (rezim === 'uvnitr' && hra === 'preziti' && !p.vyhozeno && p.zivot > 0.6 && d < 1.8 && !vejdeSe(p.id, 1) && cas > (zpravaPlno || 0)) {
          zpravaPlno = cas + 5; ukazZpravu('Batoh je plný (' + kapacita() + ' míst). Dej věci do truhly nebo něco vyhoď.', false);
        }
        if (rezim === 'uvnitr' && hra === 'preziti' && !p.vyhozeno && p.zivot > 0.6 && d < 1.8 && vejdeSe(p.id, 1) > 0) {   // přitáhne se k hráči
          if (d < 0.55) {
            const dal = pridej(p.id, p.kolik); aktualizujVyber(); zvuky.sebrani();
            rozhrani?.ukazNazev?.('+' + dal + ' ' + nazevPredmetu(p.id));
            if (dal < p.kolik) { p.kolik -= dal; p.lezi = false; p.v.set(0, 2, 0); prekresli(); uloz(); continue; }
            zrusLezici(i); prekresli(); uloz(); continue;
          }
          q.x += dx / d * dt * 7; q.y += dy / d * dt * 7; q.z += dz / d * dt * 7; p.lezi = false; continue;
        }
        if (p.lezi) {
          const bx = Math.floor(q.x), bz = Math.floor(q.z);
          if (pevne(bx, p.zem, bz)) { let y = p.zem; while (y < NY && pevne(bx, y, bz)) y++; p.zem = y; }   // někdo sem postavil blok → věc vyskočí na jeho vršek
          else if (!pevne(bx, p.zem - 1, bz)) { p.lezi = false; p.v.set(0, 0, 0); continue; }                  // zem pod ní zmizela → padá
          p.sp.position.y = p.zem + 0.25 + Math.sin(p.zivot * 3) * 0.05; continue;
        }
        p.v.y -= 14 * dt; p.v.x *= 0.97; p.v.z *= 0.97;
        q.x += p.v.x * dt; q.z += p.v.z * dt; q.y += p.v.y * dt;
        const yb = Math.floor(q.y - 0.21), pod = get(Math.floor(q.x), yb, Math.floor(q.z));
        if (p.v.y < 0 && pod && BL[pod]?.pevny) { p.zem = yb + 1; p.lezi = true; p.v.set(0, 0, 0); }
      }
    }
    // změna mnoha bloků najednou (kácení stromu): jedno přepočítání světla a kousků
    function nastavBloky(seznam) {
      if (!seznam.length) return;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, y, z, id] of seznam) {
        setRaw(x, y, z, id); zmeny.set(x + ',' + y + ',' + z, id); sit?.posliBlok(x, y, z, id);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      }
      prestavOblast(x0, x1, z0, z1); uloz();
    }
    // kmen podetnutý zespodu: celý strom padne, kmeny a listí se rozsypou po zemi
    const jeKmen = (id) => id === KMEN || dilna.stromy.some((s) => s.kmen === id);
    function kaceni(h) {
      const kmenId = h.id, kmeny = [], videno = new Set([h.x + ',' + h.y + ',' + h.z]), fronta = [[h.x, h.y, h.z]];
      while (fronta.length && kmeny.length < 48) {
        const [x, y, z] = fronta.shift();
        for (const [dx, dy, dz] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1]]) {
          const X = x + dx, Y = y + dy, Z = z + dz, k = X + ',' + Y + ',' + Z;
          if (Y < h.y || videno.has(k) || get(X, Y, Z) !== kmenId) continue;
          videno.add(k); kmeny.push([X, Y, Z]); fronta.push([X, Y, Z]);
        }
      }
      if (!kmeny.length) return;
      const listove = new Set([...LISTOVE, ...dilna.stromy.map((s) => s.listi).filter(Boolean)]);
      const listi = new Map();
      for (const [x, y, z] of kmeny.length ? [[h.x, h.y, h.z], ...kmeny] : []) {
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = -1; dy <= 3; dy++) {
          const X = x + dx, Y = y + dy, Z = z + dz;
          if (Y < h.y || listi.size > 220) continue;
          const id = get(X, Y, Z);
          if (listove.has(id)) listi.set(X + ',' + Y + ',' + Z, [X, Y, Z, id]);
        }
      }
      if (!listi.size) return;                         // bez listí to není strom (třeba srub z kmenů)
      const zmenit = [];
      const dava = TEZBA[kmenId]?.dava ?? kmenId;
      for (const [x, y, z] of kmeny) { zmenit.push([x, y, z, A]); pustPredmet(dava, 1, x + 0.5, y + 0.5, z + 0.5, 0.8); }
      for (const [x, y, z, id] of listi.values()) {
        zmenit.push([x, y, z, A]);
        if (OVOCE_Z_LISTI[id]) pustPredmet(OVOCE_Z_LISTI[id], 1, x + 0.5, y + 0.5, z + 0.5, 0.6);
        const r = Math.random();
        if (r < 0.05) {
          const druhy = dilna.stromy.filter((s) => OVOCE_Z_LISTI[id] ? s.ovoce === DRUH_OVOCE[id] : s.listi && (BL[s.listi] ? s.listi : LISTI) === id);
          if (druhy.length) pustPredmet(druhy[Math.floor(Math.random() * druhy.length)].id, 1, x + 0.5, y + 0.5, z + 0.5, 0.6);
        } else if (r < 0.12) pustPredmet(KLACKY, 1, x + 0.5, y + 0.5, z + 0.5, 0.6);
        if (Math.random() < 0.15) pustUlomky({ x, y, z, id, n: [0, 1, 0] }, 2, 0.6);
      }
      nastavBloky(zmenit);
      zvuky.rozbiti(zvuky.materialBloku(kmenId, BL));
      leticiText('Strom padá!', { x: h.x, y: h.y + 2, z: h.z });
    }
    // ovoce: natrhání (pravé tlačítko na listí s ovocem), padání a dozrávání
    function natrhej(h) {
      const plod = OVOCE_Z_LISTI[h.id]; if (!plod) return false;
      nastavBlok(h.x, h.y, h.z, LISTI); machni(); zvuky.sebrani();
      if (hra === 'preziti') pustPredmet(plod, 1, h.x + 0.5, h.y + 0.3, h.z + 0.5, 0.2);
      dozravani.push([h.x, h.y, h.z, h.id, Date.now() + 120000]);
      return true;
    }
    let dalsiOvoce = 0;
    function aktualizujOvoce() {
      if (cas < dalsiOvoce) return;
      dalsiOvoce = cas + 4;
      if (sit?.jeOnline() && !sit.jsemPestitel()) return;
      const ted = Date.now();
      if (obdobiTed() === 'zima') return;                       // v zimě ovoce nedozrává ani nepadá
      for (let i = dozravani.length - 1; i >= 0; i--) {
        const [x, y, z, id, kdy] = dozravani[i];
        if (kdy > ted) continue;
        dozravani.splice(i, 1);
        if (get(x, y, z) === LISTI) nastavBlok(x, y, z, id);   // ovoce zase dozrálo
      }
      // občas spadne zralé ovoce ze stromu blízko hráče
      if (rezim !== 'uvnitr' || hra !== 'preziti' || Math.random() > 0.35) return;
      for (let pokus = 0; pokus < 40; pokus++) {
        const x = Math.floor(H.pos.x + (Math.random() - 0.5) * 28), z = Math.floor(H.pos.z + (Math.random() - 0.5) * 28);
        for (let y = NY - 1; y > 0; y--) {
          const id = get(x, y, z);
          if (!id) continue;
          if (OVOCE_Z_LISTI[id]) {
            nastavBlok(x, y, z, LISTI);
            pustPredmet(OVOCE_Z_LISTI[id], 1, x + 0.5, y - 0.2, z + 0.5, 0.3);
            dozravani.push([x, y, z, id, ted + 120000]);
            return;
          }
          if (!LISTOVE.has(id) && id !== KMEN) break;
        }
      }
    }

    function dokonciTezbu(h) {
      const t = TEZBA[h.id];
      if (jeKmen(h.id) && hra === 'preziti') setTimeout(() => kaceni(h), 0);
      let ziskal = t.dava;
      if (!ziskal && t.sance && Math.random() < t.sance[1]) ziskal = t.sance[0];
      if (vytez(h) === 'cast') { prekresli(); uloz(); return; }   // jen kousek bloku – materiál dostaneš, až zmizí celý
      if (!ziskal) {                                   // z listí občas padne sazenice stromu
        const druhy = dilna.stromy.filter((s) => OVOCE_Z_LISTI[h.id] ? s.ovoce === DRUH_OVOCE[h.id] : s.listi && (BL[s.listi] ? s.listi : LISTI) === h.id);
        if (druhy.length && Math.random() < 0.12) ziskal = druhy[Math.floor(Math.random() * druhy.length)].id;
      }
      if (ziskal) {                                    // vytěžená věc spadne na zem, hráč ji sebere
        pustPredmet(ziskal, 1, h.x + 0.5, h.y + 0.5, h.z + 0.5, 0.5);
        if (ziskal === OBILI) statek.sklidil = 1;
      }
      if (t.navic && Math.random() < t.navic[1]) {      // něco navíc: semínka, jablko
        const kolik = t.navicKolik ? 1 + Math.floor(Math.random() * t.navicKolik) : 1;
        pustPredmet(t.navic[0], kolik, h.x + 0.5, h.y + 0.6, h.z + 0.5, 0.5);
      }
      prekresli(); uloz();
    }

    // ---------- Dílna: otevření a použití návrhů ve hře ----------
    let zavritDilnu = null, konec = false;
    function otevriDilnuHry() {
      ukazZpravu('Dílna už ve hře není.', false); return;
      if (zavritDilnu) return;
      if (sit?.jeOnline() && !sit.jsemZakladatel()) { ukazZpravu('Ve společném světě mění Dílnu jen ten, kdo svět založil.', false); return; }
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      zavritDilnu = otevriDilnu({
        dilna,
        zakladniBloky: [KMEN, LISTI, PRKNA, KAMEN, CIHLY, SKLO, PISEK, HLINA, TRAVA].map((id) => ({ id, n: BL[id].n, barva: BL[id].barva })),
        priZavreni: (d, { novySvet }) => {
          zavritDilnu = null; if (konec) return;
          dilna = d;
          if (sit?.jeOnline()) { aplikujDilnu(false); sit.posliDilnu(dilna); if (novySvet) ukazZpravu('Ve společném světě nejde začít nový svět.', false); return; }
          aplikujDilnu(novySvet); sit?.posliVzhled();
        },
      });
    }
    function aplikujDilnu(novySvet) {
      registrujVlastni();
      if (novySvet) { seed = (Math.random() * 1e9) | 0; zmeny = new Map(); batoh = {}; generuj(); }
      vycistiNezname();
      postavVse();
      postavy.rozmisti(vsechnyPostavy(), seed); obnovPsa();
      nastavVelikostHrace(); postavAvatar();
      posledniJas = -1;                                // nové postavičky taky ztmavnou
      if (rezim === 'uvnitr') while (narazi() && H.pos.y < NY) H.pos.y += 1;   // větší postava se nezasekne
      rostouci.length = 0;
      lista = lista.map((id) => (id == null || BL[id] || NASTROJE[id] || NAZVY_PREDMETU[id] ? id : null));
      aktualizujVyber();
      stranka = 0;
      if (novySvet && rezim === 'uvnitr') { najdiZem(...mistoStartu()); H.vel.set(0, 0, 0); }
      prekresli(); uloz();
      ukazZpravu(novySvet ? 'Nový svět s tvými návrhy je hotový!' : 'Tvoje návrhy jsou ve hře.', true);
    }
    // zasazená sazenice po chvíli vyroste ve strom
    function rustSazenic() {
      for (let i = rostouci.length - 1; i >= 0; i--) {
        const r = rostouci[i];
        if (cas < r.za) continue;
        rostouci.splice(i, 1);
        if (get(r.x, r.y, r.z) !== r.id || !BL[r.id]?.sazenice) continue;
        const dotcene = new Set();
        const nastav = (X, Y, Z, id) => { setRaw(X, Y, Z, id); zmeny.set(X + ',' + Y + ',' + Z, id); dotcene.add(Math.floor(X / CH) + ',' + Math.floor(Z / CH)); sit?.posliBlok(X, Y, Z, id); };
        nastav(r.x, r.y, r.z, A);
        strom(r.x, r.y, r.z, BL[r.id].sazenice, nastav);
        prestavOblast(r.x - 4, r.x + 4, r.z - 4, r.z + 4, dotcene);
        for (const k of dotcene) { const [a, b] = k.split(',').map(Number); postavKus(a, b); }
        leticiText('Vyrostl strom!', r);
        zvuky.rust();
        uloz();
      }
    }

    function popisRezimu() {
      if (rezim === 'stul') {
        tlRezim.userData.text = 'Vstoupit do světa  · v' + VERZE_HRY.split(' ')[0];
        tlRezim.userData.podtext = renderer.xr.isPresenting ? 'kam míříš paprskem, tam se objevíš'
          : ovladani === 'pc' ? 'chůze s myší a klávesnicí, kam míříš, tam se objevíš' : 'nasaď brýle a stiskni ENTER VR';
      } else {
        tlRezim.userData.text = 'Zpět ke stavebnici';
        tlRezim.userData.podtext = 'svět se zase zmenší na stůl';
      }
      tlRezim.userData.kresli();
    }

    // ---------- přepínání režimů ----------
    let mlha = null;
    const PC_STUL = { pozice: [0.3, 1.75, 0.85], cil: [0.25, 0.95, -0.75] };   // pohled na stůl na PC
    function nastavRezim(r) {
      const bylUvnitrPC = rezim === 'uvnitr' && !renderer.xr.isPresenting;
      rezim = r;
      if (r === 'stul') {
        svet.scale.setScalar(STUL.meritko);
        svet.position.set(0, STUL.y, STUL.z);
        svet.rotation.y = otoceniStolu;
        mapa.position.set(-NX / 2, 0, -NZ / 2);
        scene.fog = null;
        podstavec.visible = podlaha.visible = true;
        if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
        if (app.orbit) app.orbit.enabled = true;
        if (bylUvnitrPC && app.orbit) {
          camera.position.set(...PC_STUL.pozice);
          app.orbit.target.set(...PC_STUL.cil);
        }
      } else {
        svet.scale.setScalar(1);
        svet.position.set(0, 0, 0);
        podstavec.visible = podlaha.visible = false;
        mlha = mlha || new THREE.Fog(NEBE, 22, 56);
        scene.fog = mlha;
        if (!renderer.xr.isPresenting && app.orbit) app.orbit.enabled = false;   // na PC řídí pohled myš
      }
      popisRezimu();
    }
    let posledniMireni = null;   // blok, na který se naposledy mířilo
    function vstup() {
      const cil = posledniMireni;
      najdiZem(cil ? cil.x : NX / 2, cil ? cil.z : NZ / 2);
      H.vel.set(0, 0, 0);
      otoceni = 0; pc.yaw = 0; pc.pitch = -0.25; bylUvnitr = true;
      nastavRezim('uvnitr');
      if (!renderer.xr.isPresenting) zamkniMys();
    }

    // ---------- umístění palety: u stolu, u levé ruky (VR), v rohu obrazovky (PC) ----------
    let kdePaleta = '';                               // první snímek paletu umístí
    function hloubkaPalety(naObrazovce) {
      paleta.traverse((o) => { if (o.material) o.material.depthTest = !naObrazovce; o.renderOrder = naObrazovce ? 1000 : 0; });
    }
    function umistiPaletu(vVR) {
      if (rezim === 'uvnitr' && vVR) {                 // VR: paleta u levé ruky
        if (kdePaleta === 'obrazovka') hloubkaPalety(false);
        paleta.visible = true;
        prichytPaletuKRuce();
        kdePaleta = 'ruka';
        return;
      }
      const kde = rezim === 'stul' ? 'stul' : 'obrazovka';
      paleta.visible = kde === 'stul';                  // na PC ve světě je místo palety lišta dole a batoh (E)
      if (kde !== kdePaleta) {
        paleta.parent?.remove(paleta);
        hloubkaPalety(kde === 'obrazovka');
        paleta.rotation.set(0, 0, 0);
        if (kde === 'stul') {
          koren.add(paleta);
          paleta.scale.setScalar(1);
          paleta.position.set(0.78, 1.18, -0.55);
          paleta.lookAt(0, 1.3, 0.3);
        } else {
          camera.add(paleta);
          paleta.scale.setScalar(0.36);
        }
        kdePaleta = kde;
      }
      if (kde === 'obrazovka') {                        // pravý horní roh, i když se změní velikost okna
        const v = 0.6 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        paleta.position.set(v * camera.aspect - 0.11, v - 0.135, -0.6);
      }
    }

    // ---------- míření na bloky ----------
    const rc = new THREE.Raycaster();
    const inv = new THREE.Matrix4(), tmpM = new THREE.Matrix4();
    const o3 = new THREE.Vector3(), d3 = new THREE.Vector3();
    const paprsekOvladace = (o) => {
      tmpM.identity().extractRotation(o.matrixWorld);
      rc.ray.origin.setFromMatrixPosition(o.matrixWorld);
      rc.ray.direction.set(0, 0, -1).applyMatrix4(tmpM);
      return rc.ray;
    };
    const mys = new THREE.Vector2();
    const paprsekMysi = (x, y) => {
      const r = renderer.domElement.getBoundingClientRect();
      mys.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      rc.setFromCamera(mys, camera);
      return rc.ray;
    };
    const mirisNaPaletu = (ray) => { rc.ray.copy(ray); return rc.intersectObjects(tlacitkaPalety, false).some((z) => z.object.visible); };

    // Krokování po blocích (DDA). Vrací zasažený blok, stranu a vzdálenost ve scéně.
    // jak vysoko blok opravdu sahá (pro míření, rámeček a praskliny): sníh, koleje, postel a nízké rostliny
    const VYSKA_ROSTLIN = { [OBILI0]: 0.3, [OBILI0 + 1]: 0.5, [OBILI0 + 2]: 0.75, [OBILI_ZRALE]: 0.9, [POCHODEN]: 0.7, [OHNISTE]: 0.35,
      [OHEN_HORI]: 0.8, [HERMANEK]: 0.5, [JITROCEL]: 0.45, [MATA]: 0.55 };
    const sirkaZasahu = (id) => (BL[id]?.kytka && id !== KRAPNIK_STROP && id !== KRAPNIK_DNO && id !== OHEN ? 0.6 : 1);   // rostliny jsou úzké
    function vyskaZasahu(id) {
      const b = BL[id]; if (!b) return 1;
      if (b.kytka) return VYSKA_ROSTLIN[id] ?? (id === KRAPNIK_STROP || id === KRAPNIK_DNO || id === CEDULE || id === OHEN ? 1 : 0.6);
      return b.vyska ?? 1;
    }
    function trefBlok(ray, sVodou = false) {
      mapa.updateMatrixWorld(true);
      inv.copy(mapa.matrixWorld).invert();
      const o = o3.copy(ray.origin).applyMatrix4(inv), d = d3.copy(ray.direction).transformDirection(inv);
      const max = rezim === 'stul' ? 220 : tretiOsoba && !renderer.xr.isPresenting ? 11 : 7;
      let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
      const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
      const dx = Math.abs(1 / d.x), dy = Math.abs(1 / d.y), dz = Math.abs(1 / d.z);
      let tx = sx > 0 ? (x + 1 - o.x) * dx : (o.x - x) * dx;
      let ty = sy > 0 ? (y + 1 - o.y) * dy : (o.y - y) * dy;
      let tz = sz > 0 ? (z + 1 - o.z) * dz : (o.z - z) * dz;
      let n = [0, 0, 0], t = 0;
      while (t <= max) {
        const id = get(x, y, z);
        // nízký blok (sníh, koleje, postel) trefí paprsek jen v jeho skutečné výšce, jinak letí dál k bloku za ním
        const vys = id ? vyskaZasahu(id) : 1;
        const tDal = Math.min(tx, ty, tz);
        let nadNim = vys < 1 && Math.min(o.y + d.y * t, o.y + d.y * tDal) > y + vys;
        if (!nadNim && id && sirkaZasahu(id) < 1) {                 // úzká rostlina: paprsek musí projít blízko jejího středu (a pod její výškou)
          const pul = sirkaZasahu(id) / 2; let blizko = false;
          for (let i = 0; i <= 6 && !blizko; i++) { const tt = t + (tDal - t) * i / 6, px = o.x + d.x * tt - x - 0.5, pz = o.z + d.z * tt - z - 0.5, py = o.y + d.y * tt - y;
            if (Math.abs(px) <= pul && Math.abs(pz) <= pul && py <= vys) blizko = true; }
          nadNim = !blizko;
        }
        const tv = id && tvarIdx.size ? tvarBloku(x, y, z) : null;
        if (tv) {                                                       // dělený blok: paprsek proti každému sloupku zvlášť
          let nej = null;
          for (let i = 0; i < 4; i++) {
            if (!tv[i]) continue;
            const b0 = [x + (i & 1) * 0.5, y, z + (i >> 1) * 0.5], b1 = [b0[0] + 0.5, y + tv[i] / 4, b0[2] + 0.5];
            let tmin = -Infinity, tmax = Infinity, osa = -1;
            const oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
            for (let a = 0; a < 3; a++) {
              if (Math.abs(dd[a]) < 1e-9) { if (oo[a] < b0[a] || oo[a] > b1[a]) { tmin = Infinity; break; } continue; }
              let t1 = (b0[a] - oo[a]) / dd[a], t2 = (b1[a] - oo[a]) / dd[a]; if (t1 > t2) [t1, t2] = [t2, t1];
              if (t1 > tmin) { tmin = t1; osa = a; } tmax = Math.min(tmax, t2);
            }
            if (tmin <= tmax && tmin >= 0 && (!nej || tmin < nej.t)) { const nn = [0, 0, 0]; if (osa >= 0) nn[osa] = -Math.sign(dd[osa]); nej = { t: tmin, n: nn }; }
          }
          if (nej) return { x, y, z, n: nej.n, id, p: [o.x + d.x * nej.t, o.y + d.y * nej.t, o.z + d.z * nej.t], vzdalenost: nej.t * (rezim === 'stul' ? STUL.meritko : 1) };
        } else
        if (id && !nadNim && (id !== VODA || sVodou) && !(sVodou && (BL[id]?.kytka || (BL[id]?.vyska ?? 1) < 0.5))) return { x, y, z, n, id, p: [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t], vzdalenost: t * (rezim === 'stul' ? STUL.meritko : 1) };
        if (tx < ty && tx < tz) { x += sx; t = tx; tx += dx; n = [-sx, 0, 0]; }
        else if (ty < tz) { y += sy; t = ty; ty += dy; n = [0, -sy, 0]; }
        else { z += sz; t = tz; tz += dz; n = [0, 0, -sz]; }
      }
      return null;
    }
    function vytez(h) {
      if (!h || h.id === PODLOZI) return;
      if (stavbaZamcena) { ukazZpravu('Učitel zamkl stavění.', false); return; }
      const mokro = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].some(([a, b, c]) => get(h.x + a, h.y + b, h.z + c) === VODA);
      zvuky.rozbiti(zvuky.materialBloku(h.id, BL));
      machni();
      if (h.id === POSTEL || h.id === POSTEL_HLAVA) {      // postel zmizí celá (obě poloviny)
        const druha = h.id === POSTEL ? POSTEL_HLAVA : POSTEL;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (get(h.x + dx, h.y, h.z + dz) === druha) { nastavBlok(h.x + dx, h.y, h.z + dz, A); break; }
      }
      if (h.id === MIKRO) { const kl = h.x + ',' + h.y + ',' + h.z; mikro.nastavProgram(kl, null); sit?.posliProgram?.(kl, null); }
      if (h.id === TRUHLA || h.id === SKLAD || h.id === HRANICE || h.id === CEDULE) {   // vytěžená truhla (hranice): věci se vysypou na zem
        const kl = h.x + ',' + h.y + ',' + h.z, obsah = truhly.get(kl) || {};
        for (const [id, n] of Object.entries(obsah)) if (typeof n === 'number') pustPredmet(/^\d+$/.test(id) ? +id : id, n, h.x + 0.5, h.y + 0.5, h.z + 0.5, 0.6);
        truhly.delete(kl); sit?.posliTruhlu?.(kl, null);
      }
      if (hra !== 'preziti') pustUlomky(h, 10, 0.8);
      if (jeKmen(h.id)) pocitej('kmen');
      if (h.id === BALVAN && hra === 'preziti') ukazZpravu('Páka balvan odvalila! Rameno páky je 4× delší než k podpěře, tak stačila čtvrtinová síla (F₁ · r₁ = F₂ · r₂).', true);
      if ([UHLI_RUDA, ZELEZO_RUDA, MED_RUDA, CIN_RUDA].includes(h.id)) pocitej('ruda');
      if (ubercast(h)) return 'cast';                    // vhodný nástroj ubírá blok po kouscích (¼ výšky, ¼ půdorysu)
      nastavBlok(h.x, h.y, h.z, (jeLed(h.id) && get(h.x, h.y - 1, h.z) === VODA) || (mokro && h.y <= MORE) ? VODA : A);   // pod ledem je voda
      zkontrolujOkoli(h.x, h.y, h.z); zkontrolujVodu(h.x, h.y, h.z);          // co tam stálo, může spadnout; voda může vtéct
      // co stálo na vytěženém bloku (kytka, pochodeň, sníh, koleje, cedule, obilí, ohniště), nevisí ve vzduchu: spadne jako věc
      const nad = get(h.x, h.y + 1, h.z);
      if (nad && nad !== VODA && !BL[nad]?.pevny && (BL[nad]?.kytka || (BL[nad]?.vyska ?? 1) < 1)) {
        if (hra === 'preziti' && TEZBA[nad]?.dava != null && nad !== OHEN && nad !== OHEN_HORI) pustPredmet(TEZBA[nad].dava, 1, h.x + 0.5, h.y + 1.3, h.z + 0.5, 0.5);
        if (nad === CEDULE) { const kl = klicB(h.x, h.y + 1, h.z); truhly.delete(kl); sit?.posliTruhlu?.(kl, null); }
        nastavBlok(h.x, h.y + 1, h.z, A);
      }
    }
    // pravé tlačítko / grip: nakrmit zvíře, sníst jídlo, nebo položit blok
    function pouzij(ray) {
      const vRuce = drzim();
      const sane = saneNaPaprsku(ray, rezim === 'uvnitr' ? 4 : Infinity);
      if (sane && hra === 'preziti') { otevriSane(sane); machni(); return; }
      if (naLodi) { if (vRuce === UDICE && pocet(UDICE) > 0) rybar(ray); else vystup(); return; }
      const lod = lodNaPaprsku(ray, rezim === 'uvnitr' ? 4 : Infinity);
      if (lod && hra === 'preziti') { nastup(lod); return; }
      if (vRuce === UDICE && hra === 'preziti' && pocet(UDICE) > 0) { rybar(ray); return; }
      if (hra === 'preziti' && rezim === 'uvnitr') {
        const hv = trefBlok(ray, true), voda = hv?.id === VODA && hv.vzdalenost < 5 ? hv : null;
        if ((vRuce === VOR || vRuce === CLUN) && pocet(vRuce) > 0) { if (voda) polozLod(vRuce, voda); else ukazZpravu('Loďku polož na vodu.', false); return; }
        if ((vRuce === LOKOMOTIVA || vRuce === AUTO) && pocet(vRuce) > 0) { polozVozidlo(vRuce, trefBlok(ray)); return; }
        if ((vRuce === SANE || vRuce === VUZ) && pocet(vRuce) > 0) { const hb = trefBlok(ray); if (hb && !get(hb.x, hb.y + 1, hb.z)) postavSane(hb.x + 0.5, hb.y + 1, hb.z + 0.5, vRuce); return; }
        if (pouzijNadobu(vRuce, ray, voda)) return;
        if ((vRuce == null || pocet(vRuce) <= 0) && voda) { napijZVody(voda); return; }
        if (vRuce == null || pocet(vRuce) <= 0) { const c = cilNadoby(ray); if (c && c.b.L >= DOUSEK && napij(2, 'Napil(a) ses z dlaní (0,5 l). Zbývá ' + Math.round(c.b.L - DOUSEK) + ' l.')) { nastavVoduVBunce(c.b, c.x, c.y, c.z, c.b.L - DOUSEK); return; } }
        if ((vRuce === HERMANEK || vRuce === JITROCEL || vRuce === MATA) && pocet(vRuce) > 0 && !(trefBlok(ray)?.id in { [OHNISTE]: 1, [OHEN_HORI]: 1 })) { pouzijBylinu(vRuce); return; }
        if ((vRuce === CAJ_HERMANEK || vRuce === CAJ_MATA) && pocet(vRuce) > 0) {
          pridej(vRuce, -1); pridej(HRNEC, 1); statek.voda = Math.min(10, vody() + 3); posledniVoda = -1; aktualizujVyber(); machni(); zvuky.jidlo();
          if (!vylec(vRuce === CAJ_HERMANEK ? 'nachlazeni' : 'otrava', 999, vRuce === CAJ_HERMANEK ? 'Heřmánkový čaj tě zahřál a utišil kašel.' : 'Mátový čaj uklidnil žaludek.')) ukazZpravu('Dobrý čaj! (Léčí, když jsi nemocný.)', true);
          prekresli(); uloz(); return;
        }

        if (vRuce === SNIH && pocet(SNIH) > 0 && !(trefBlok(ray)?.id in { [OHNISTE]: 1, [OHEN_HORI]: 1 })) {
          if (napij(1, 'Sníh trochu zahnal žízeň, ale hodně tě ochladil. Lepší je rozpustit ho v hrnci u ohně.')) { pridej(SNIH, -1); teplo = Math.max(0, teplo - 1.5); aktualizujVyber(); }
          return;
        }
      }
      if (MASITE.has(vRuce) && hra === 'preziti' && pocet(vRuce) > 0 && rezim === 'uvnitr') {   // krmení vlka masem
        const r = postavy.nakrmMasem(ray, 4);
        if (r?.vlk) { krmVlka(r, vRuce); return; }
      }
      if (OBLECENI[vRuce] && pocet(vRuce) > 0 && hra === 'preziti') { oblec(vRuce); return; }   // oblečení v ruce = obléct
      if (sit?.jeOnline() && vRuce != null && pocet(vRuce) > 0 && hra === 'preziti') {   // dát věc spoluhráči
        const box = new THREE.Box3();
        for (const [uid, h] of spoluhraci) {
          box.setFromObject(h.g);
          const bod = ray.intersectBox(box, new THREE.Vector3());
          if (!bod || bod.distanceTo(ray.origin) > (rezim === 'uvnitr' ? 4 : Infinity)) continue;
          const n = Math.min(pocet(vRuce), stoh(vRuce));
          pridej(vRuce, -n); aktualizujVyber(); machni(); prekresli(); uloz();
          sit.darujVec?.(uid, vRuce, n);
          ukazZpravu('Dal(a) jsi hráči ' + (h.j || '') + ': ' + n + '× ' + nazevPredmetu(vRuce).toLowerCase() + '.', true);
          return;
        }
      }
      if (stavbaZamcena && !JIDLO[vRuce]) { ukazZpravu('Učitel zamkl stavění.', false); return; }
      if (KRMIVO.has(vRuce) && (hra === 'tvoreni' || pocet(vRuce) > 0)) {
        const v = postavy.nakrm(ray, rezim === 'uvnitr' ? 5 : Infinity);
        if (v) {
          machni();
          if (v === 'nakrmeno') {
            if (hra === 'preziti') { pridej(vRuce, -1); aktualizujVyber(); }
            statek.nakrmil = 1; zvuky.jidlo(); prekresli(); uloz();
          }
          return;
        }
      }
      const h = trefBlok(ray);
      const stanice = h && (h.id === KLADKA || h.id === SLUNECNI_HODINY || h.id === VCELI_UL || h.id === UL || h.id === KOVADLINA || h.id === CEDULE || h.id === TRZISTE || h.id === VODNI_KOLO || h.id === SPALEK || h.id === KOZLIK || h.id === HRANICE || h.id === TRUHLARNA || h.id === PEC || h.id === OHNISTE || h.id === OHEN_HORI || h.id === TRUHLA || h.id === SKLAD || h.id === VYSOKA_PEC || h.id === POSTEL || h.id === POSTEL_HLAVA || h.id === VYP || h.id === VYP_ZAP || h.id === TLAC || h.id === MIKRO || !!OVOCE_Z_LISTI[h.id]);
      if (!stanice && JIDLO[vRuce] && hra === 'preziti') { jez(vRuce); return; }
      poloz(h);
    }
    function jez(id) {
      if (pocet(id) < 1) return;
      if (id === ZKAZENE) {                                  // zkažené jídlo: je ti špatně
        pridej(id, -1); aktualizujVyber(); machni(); jidlo = Math.min(maxJidla(), jidlo + 1);
        zran(1, 'Fuj, zkažené jídlo! Je ti špatně. Maso uchovej v chladu, nebo ho vyuď.'); onemocnej('otrava', 'Otrávil(a) ses zkaženým jídlem.'); prekresli(); uloz(); return;
      }
      if (!maxJidla()) { ukazZpravu('Hlad je v Pravidlech vypnutý, jíst nemusíš.', false); return; }
      if (jidlo >= maxJidla() - 0.5) { ukazZpravu('Nemáš hlad. Jídlo si schovej na potom.', false); return; }
      jidlo = Math.min(maxJidla(), jidlo + JIDLO[id]);
      pridej(id, -1); aktualizujVyber(); machni(); zvuky.jidlo();
      if (id === POLEVKA) { pridej(HRNEC, 1); statek.voda = Math.min(10, vody() + 3); posledniVoda = -1; }   // hrnec zůstane, polévka i zažene žízeň
      if (id === CHLEB) statek.chleb = 1;
      ukazZpravu('Mňam! ' + nazevPredmetu(id) + ' tě zasytil' + ({ [JABLKO]: 'o', [VEJCE]: 'o', [SMAZENE]: 'o', [MLEKO]: 'o', [BUCHTA]: 'a' }[id] || '') + '.', true);
      posledniJidlo = -1; prekresli(); uloz();
    }
    function poloz(h) {
      if (!h) return;
      if (stavbaZamcena) { ukazZpravu('Učitel zamkl stavění.', false); return; }
      const vRuceO = drzim();
      if (h.id === OHNISTE || h.id === OHEN_HORI) {               // ohniště: přiložit, zapálit
        if (PALIVO[vRuceO] && pocet(vRuceO) > 0) { prilozit(h, vRuceO); return; }
        // prázdná ruka: přiložit poleno z hranice dřeva v okolí (hořícímu ohni, jen když dohořívá)
        const zbyva = ((ohne.get(klicB(h.x, h.y, h.z)) || 0) - Date.now()) / 1000;
        if (vRuceO !== KRESADLO && (h.id === OHNISTE || zbyva < 25) && prilozitZHranice(h)) return;
        if (h.id === OHNISTE) {
          if (vRuceO === KRESADLO) zapal(h);
          else ukazZpravu(zbyvaPaliva(h.x, h.y, h.z) > 0 ? popisOhne(h.x, h.y, h.z) + ' Zapal ho křesadlem.' : 'Vezmi do ruky klacky nebo polena a přilož je. Pak ohniště zapal křesadlem.', zbyvaPaliva(h.x, h.y, h.z) > 0);
          return;
        }
        ukazZpravu(popisOhne(h.x, h.y, h.z), true);               // hořící oheň: kolik zbývá paliva
      }
      if (h.id === TRUHLA || h.id === SKLAD || h.id === HRANICE) { otevriTruhlu(h); return; }
      if (h.id === TRZISTE) { otevriTrziste(); return; }
      if (h.id === VCELI_UL || h.id === UL) { vybratUl(h); return; }
      if (h.id === KLADKA) { kladka(h); return; }
      if (h.id === SLUNECNI_HODINY) { slunecniHodiny(); return; }
      if (h.id === CEDULE) { upravCeduli(h); return; }
      const stanice = { [TRUHLARNA]: 'truhlarna', [PEC]: 'pec', [OHEN_HORI]: 'ohniste', [VYSOKA_PEC]: 'vysokapec', [SPALEK]: 'spalek', [KOZLIK]: 'kozlik', [KOVADLINA]: 'kovadlina', [VODNI_KOLO]: 'vodnikolo' }[h.id];
      if (stanice) {                                       // otevřít výrobu u stanice
        if (uvnitrPC()) { rozhrani.otevri(stanice); return; }
        pohled = 'vyroba'; stranka = 0; prekresli();
        ukazZpravu('Výroba ' + STANICE[stanice][1] + ' je ve Výrobě na panelu.', true);
        return;
      }
      if (h.id === VYP || h.id === VYP_ZAP) {             // přepnout vypínač
        nastavBlok(h.x, h.y, h.z, h.id === VYP ? VYP_ZAP : VYP); machni(); zvuky.klik?.(); return;
      }
      if (h.id === TLAC) {                                 // tlačítko: zapnuto na 1 sekundu
        nastavBlok(h.x, h.y, h.z, TLAC_ZAP); machni(); zvuky.klik?.();
        setTimeout(() => { if (get(h.x, h.y, h.z) === TLAC_ZAP) nastavBlok(h.x, h.y, h.z, TLAC); }, 1000);
        return;
      }
      if (h.id === MIKRO) { mikro.stisk(h.x + ',' + h.y + ',' + h.z); machni(); zvuky.klik?.(); return; }
      if (natrhej(h)) return;                              // natrhat ovoce ze stromu
      if (h.id === POSTEL || h.id === POSTEL_HLAVA) {      // „položit“ na postel = lehnout si
        if (jeNoc()) { preskocCas((1 - denCas) % 1); zvuky.rust(); ukazZpravu('Dobré ráno! Prospal jsi noc.', true); }
        else ukazZpravu('Spát se dá jen v noci.', false);
        return;
      }
      const vRuce = drzim();
      const tvH = tvarBloku(h.x, h.y, h.z);
      if (tvH && vRuce === h.id && pocet(vRuce) > 0) {   // stejným materiálem v ruce kousek přidáš zpátky
        if (pridejCast(h)) { if (hra === 'preziti' && Math.random() < 0.25) pridej(vRuce, -1); machni(); aktualizujVyber(); prekresli(); uloz(); }
        return;
      }
      if (NASTROJE[vRuce]?.druh === 'lopata' && DELITELNE.has(h.id) && TEZBA[h.id]?.nastroj === 'lopata' && !get(h.x, h.y + 1, h.z)) {   // pravým lopatou: snížit celý blok o čtvrtinu
        const t2 = tvarBloku(h.x, h.y, h.z)?.slice() || [4, 4, 4, 4], max = Math.max(...t2);
        for (let i = 0; i < 4; i++) if (t2[i] === max) t2[i]--;
        if (Math.max(...t2) <= 0) { nastavBlok(h.x, h.y, h.z, A); pridej(TEZBA[h.id].dava ?? h.id, 1); } else nastavTvar(h.x, h.y, h.z, t2);
        zvuky.tezba(zvuky.materialBloku(h.id, BL)); pustUlomky(h, 4, 0.4); machni(); zkontrolujVodu(h.x, h.y, h.z);
        if (!statek.skopnul) { statek.skopnul = 1; ukazZpravu('Pravým tlačítkem lopatou snížíš celý blok o čtvrtinu. Levým (těžbou) ubereš jen jeden kousek – blok má 4 × 4 = 16 dílků. Materiál zůstane stejný.', true); }
        aktualizujVyber(); prekresli(); uloz(); return;
      }
      if (NASTROJE[vRuce]?.druh === 'motyka' && (h.id === TRAVA || h.id === HLINA)) {   // zorat pole
        if (h.n[1] !== 1 || get(h.x, h.y + 1, h.z)) { ukazZpravu('Motykou se orá shora a nad hlínou musí být volno.', false); return; }
        nastavBlok(h.x, h.y, h.z, POLE); machni();
        zvuky.tezba(zvuky.materialBloku(HLINA, BL)); pustUlomky(h, 6, 0.6);
        statek.oral = 1; prekresli(); uloz();
        return;
      }
      if (vRuce === SEMINKA) {                                  // zasít obilí
        if (h.id !== POLE || h.n[1] !== 1 || get(h.x, h.y + 1, h.z)) { ukazZpravu('Semínka se sejí na pole. Nejdřív zorej trávu motykou.', false); return; }
        if (hra === 'preziti' && pocet(SEMINKA) < 1) return;
        nastavBlok(h.x, h.y + 1, h.z, OBILI0); machni();
        zvuky.polozeni(zvuky.materialBloku(TRAVA, BL));
        if (hra === 'preziti') { pridej(SEMINKA, -1); aktualizujVyber(); }
        statek.zasel = 1; pocitej('seti'); prekresli(); uloz();
        return;
      }
      const naSnih = jeSnih(h.id);                 // blok položený na sníh vrstvu nahradí (nevisí nad zemí)
      const x = naSnih ? h.x : h.x + h.n[0], y = naSnih ? h.y : h.y + h.n[1], z = naSnih ? h.z : h.z + h.n[2];
      if (!uvnitr(x, y, z)) return;
      const ted = get(x, y, z); if (ted && ted !== VODA && !jeSnih(ted)) return;

      if (rezim === 'uvnitr') {
        const p = H.pos;
        if (x + 1 > p.x - SIRKA && x < p.x + SIRKA && z + 1 > p.z - SIRKA && z < p.z + SIRKA && y + 1 > p.y && y < p.y + VYSKA) return;
      }
      const vybrany = hra === 'tvoreni' ? (vybranyPredmet ?? PALETA[0]) : vybranyPredmet;
      const id = jeHradlo(vybrany) ? hradlo(typHradla(vybrany), smerPohledu(), 0) : vybrany;   // hradlo míří výstupem od hráče
      if (id == null && drzim() != null) { ukazZpravu(nazevPredmetu(drzim()) + ' se nedá položit.', false); return; }
      if (hra === 'preziti' && (!BL[id] || pocet(vybrany) < 1)) { ukazZpravu('Nemáš co položit. Nejdřív něco vytěž.', false); return; }
      let hlava = null;
      if (id === POSTEL) {                                  // postel je dlouhá dva bloky: hlava ve směru pohledu
        const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][smerPohledu()];
        hlava = [x + d[0], y, z + d[1]];
        const tam = get(...hlava);
        if (!uvnitr(...hlava) || (tam && tam !== VODA && !jeSnih(tam) && !BL[tam]?.kytka) || !pevne(hlava[0], y - 1, hlava[2])) {
          ukazZpravu('Postel je dlouhá dva bloky. Potřebuješ před sebou dvě volná místa na rovné zemi.', false); return;
        }
      }
      nastavBlok(x, y, z, id);
      if (hra === 'preziti') zkontrolujOkoli(x, y, z);
      if (id === KOLEJ && hra === 'preziti' && !statek.kolejeInfo) { statek.kolejeInfo = 1; ukazZpravu('Ocelová kolejnice se v létě prodlouží (tepelná roztažnost) – proto mezi kolejnicemi nechávají mezery.', true); }
      if (hra === 'preziti') { statek.postavil = { ...(statek.postavil || {}), [id]: 1 }; pocitej('stavba'); }
      if (hlava) nastavBlok(...hlava, POSTEL_HLAVA);
      machni();
      if (id === PLOT) statek.plot = 1;
      if (id === SKLAD) {
        const kl = x + ',' + y + ',' + z, obsah = { _tym: sit?.mujTymId?.() || 'ja' };
        truhly.set(kl, obsah); sit?.posliTruhlu?.(kl, obsah);
      }
      if (id === MIKRO && !renderer.xr.isPresenting) setTimeout(() => otevriProgram({ x, y, z }), 60);   // nová Mikrokostka = rovnou program
      if (id === CEDULE) { nastavCeduli(klicB(x, y, z), TEXTY_CEDULI[0]); setTimeout(() => upravCeduli({ x, y, z }), 60); }
      zvuky.polozeni(zvuky.materialBloku(id, BL));
      if (BL[id].sazenice) rostouci.push({ x, y, z, id, za: cas + 2.5 });
      if (hra === 'preziti') {
        pridej(vybrany, -1);
        aktualizujVyber();
        prekresli(); uloz();
      }
    }

    // ---------- PC: myš a klávesy ----------
    //  Stavebnice: kliká se myší přímo na bloky, táhnutím se otáčí pohled.
    //  Uvnitř světa: myš je „zamčená“ (pohled z očí, míří se křížkem uprostřed),
    //  E nebo Esc myš pustí, aby šlo klikat na paletu vpravo nahoře.
    const el = renderer.domElement;
    const pc = { yaw: 0, pitch: 0, klavesy: {} };
    let OKO = 1.5;                                            // výška očí nad nohama (bloky)
    let tretiOsoba = false;                                   // V = pohled zezadu, hráč vidí svou postavu
    const mujHrac = () => vychoziDilna().hrac;
    function nastavVelikostHrace() {
      const v = mujHrac().velikost;
      VYSKA = 1.6 * v; SIRKA = 0.3 * Math.min(1, v); OKO = 1.5 * v;
    }
    nastavVelikostHrace();

    // moje postava: na stole stojí tam, kde jsem byl naposledy, na PC ji vidím zezadu (klávesa V)
    let avatar = null, bylUvnitr = false, fazeKroku = 0;
    function postavAvatar() {
      if (avatar) {
        mapa.remove(avatar);
        avatar.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose(); x.dispose(); }); });
      }
      avatar = sestavPostavu(mujHrac());
      const jmeno = stitek(mujHrac().n, { sirka: 0.9, pismo: 40 });
      jmeno.position.y = avatar.userData.vyska + 0.4;
      avatar.add(jmeno);
      avatar.visible = false;
      mapa.add(avatar);
    }
    postavAvatar();
    function aktualizujAvatar(dt) {
      const ukaz = (rezim === 'stul' && bylUvnitr) || (uvnitrPC() && tretiOsoba);
      avatar.visible = ukaz;
      if (!ukaz) return;
      avatar.position.copy(H.pos);
      if (uvnitrPC()) avatar.rotation.y = pc.yaw + Math.PI;
      const rych = rezim === 'uvnitr' ? Math.hypot(H.vel.x, H.vel.z) : 0;
      fazeKroku += dt * (4 + rych * 2);
      const kyv = rych > 0.3 ? Math.sin(fazeKroku) * 0.6 : 0;
      const { nohy, ruce } = avatar.userData;
      nohy[0].rotation.x = kyv; nohy[1].rotation.x = -kyv; ruce[0].rotation.x = -kyv; ruce[1].rotation.x = kyv;
    }
    let stisk = null, mysXY = null, mysDrzi = false, zamceno = false;
    // zamekSelhal: poslední pokus o zamčení myši nevyšel (např. hned po Esc nebo ho prohlížeč nepovolí).
    // Pak se dá rozhlížet táhnutím a bloky těžit podržením tlačítka přímo na nich; další klik zkusí zamknout znovu.
    let zamekSelhal = false, neuspechyZamku = 0;   // po 2 neúspěších v řadě zůstane ovládání táhnutím
    const uvnitrPC = () => rezim === 'uvnitr' && !renderer.xr.isPresenting;
    const paprsekStred = () => { mys.set(0, 0); rc.setFromCamera(mys, camera); return rc.ray; };
    // Zamknutí myši: prohlížeč ho odmítne asi sekundu po Esc – pak to hra zkusí znovu,
    // a když to nejde, ukáže velký nápis „Klikni do hry“ (klik kamkoli do světa myš zamkne).
    let odemcenoKdy = 0, opakovaniZamku = 0;
    function zamkniMys(opakovani = false) {
      if (!el.requestPointerLock) { zamekSelhal = true; return; }
      if (!opakovani) opakovaniZamku = 0;
      const zkus = () => {
        if (zamceno || !uvnitrPC() || !nicNeniOtevreno()) return;
        try { const p = el.requestPointerLock(); p?.catch?.(() => { zamekSelhal = true; }); } catch (e) { zamekSelhal = true; }
      };
      const cekat = Math.max(0, 1150 - (performance.now() - odemcenoKdy));
      if (cekat > 0) setTimeout(zkus, cekat); else zkus();
      setTimeout(() => {
        if (zamceno || !uvnitrPC()) return;
        zamekSelhal = true; neuspechyZamku++;
        if (opakovaniZamku++ < 2) zamkniMys(true);
      }, cekat + 700);
    }
    const otocPohled = (dx, dy, citlivost) => {
      pc.yaw -= dx * citlivost;
      pc.pitch = Math.max(-1.5, Math.min(1.5, pc.pitch - dy * citlivost));
    };
    const priDolu = (e) => {
      zvuky.odemkni();
      if (uvnitrPC() && zamceno) {                            // zamčená myš: míří se křížkem uprostřed
        stisk = { b: e.button, zamceno: true };
        mysDrzi = e.button === 0;
        return;
      }
      stisk = { x: e.clientX, y: e.clientY, b: e.button, t: performance.now() };
      mysXY = [e.clientX, e.clientY];
      // uvnitř světa bez zámku se těží podržením jen tehdy, když zamčení nejde
      mysDrzi = e.button === 0 && (!uvnitrPC() || zamekSelhal);
    };
    const priNahoru = (e) => {
      mysDrzi = false;
      if (!stisk || renderer.xr.isPresenting) return;
      const b = stisk.b;
      if (stisk.zamceno) {
        stisk = null;
        const ray = paprsekStred().clone();
        if (b === 2) pouzij(ray); else if (b === 0 && hra === 'tvoreni') vytez(trefBlok(ray));
        return;
      }
      const posun = Math.hypot(e.clientX - stisk.x, e.clientY - stisk.y);
      const kratky = performance.now() - stisk.t < 300;
      stisk = null;
      if (posun > 5) return;                                  // bylo to táhnutí
      const ray = paprsekMysi(e.clientX, e.clientY).clone();
      if (mirisNaPaletu(ray)) return;                         // tlačítka obslouží jádro
      if (uvnitrPC() && b === 0 && nicNeniOtevreno()) { zamkniMys(); return; }   // klik do světa = zamknout myš
      if (b === 2) pouzij(ray); else if (b === 0 && hra === 'tvoreni') vytez(trefBlok(ray));
    };
    // rozhlížení: se zamčenou myší stačí pohyb, jinak táhnutí se stisknutým tlačítkem
    const priPohybuMysi = (e) => {
      if (zamceno) otocPohled(e.movementX || 0, e.movementY || 0, 0.0022);
    };
    const priPohybu = (e) => {
      if (zamceno) return;
      // táhnutí uvnitř světa: pohyb se počítá z posunu kurzoru (spolehlivé ve všech prohlížečích)
      if (uvnitrPC() && stisk && e.buttons && mysXY) otocPohled(e.clientX - mysXY[0], e.clientY - mysXY[1], 0.004);
      mysXY = [e.clientX, e.clientY];
      if (stisk && Math.hypot(e.clientX - stisk.x, e.clientY - stisk.y) > 5) mysDrzi = false;   // otáčí pohledem
    };
    const priKlavese = (e) => {
      zvuky.odemkni();
      if (zavritEditor || karta) return;
      if (e.code === 'Escape' && !rozhrani.jeOtevreno() && !zamceno) { otevriNastaveni(); return; }                            // v editoru programu píše dítě do bloků
      if (e.code === 'KeyP' && !rozhrani.jeOtevreno()) {   // P = program Mikrokostky, na kterou míříš
        const h = zamceno ? trefBlok(paprsekStred()) : mysXY ? trefBlok(paprsekMysi(mysXY[0], mysXY[1])) : null;
        if (h?.id === MIKRO) { otevriProgram(h); return; }
      }
      if (rozhrani.jeOtevreno()) {                         // otevřený batoh: jen E / Esc ho zavře
        if (e.code === 'Tab' || e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault(); rozhrani.zavri(); }
        return;
      }
      pc.klavesy[e.code] = true;
      const n = +e.key, s = polozitelne();
      if (e.code === 'KeyK') { prepniMapu(); return; }
      if (e.code === 'KeyB' && !rozhrani.jeOtevreno()) { otevriKnihu(); return; }
      if (e.code === 'KeyT') { if (!sit?.otevriZpravy()) ukazZpravu('Rychlé zprávy fungují ve společném světě (Hrát spolu).', false); return; }
      if (e.code === 'KeyQ' && !e.repeat) { mluvKlavesou(true); return; }
      if (sit?.zpravyOtevrene() && /^Digit\d$/.test(e.code)) { sit.zpravaKlavesou(+e.code.slice(5)); return; }
      if (n >= 1 && n <= 9) { if (uvnitrPC()) { if (n <= RUKA) vyberSlot(n - 1); } else if (s[n - 1] !== undefined) vyber(s[n - 1]); }
      if (e.code === 'KeyN') preskocCas(0.25);         // posunout čas o čtvrt dne
      if (e.code === 'KeyM') { zvuky.nastavZapnuto(!zvuky.jeZapnuto()); prekresli(); uloz(); }
      if (e.code === 'KeyH') { zvuky.nastavHudbu(!zvuky.jeHudba()); ukazZpravu(zvuky.jeHudba() ? 'Hudba hraje.' : 'Hudba je vypnutá.', true); prekresli(); }
      if (e.code === 'KeyU' && hra === 'preziti') { otevriUkoly(); return; }
      if (e.code === 'KeyZ' && rezim === 'uvnitr') { zavolej(); return; }
      if (e.code === 'KeyG' && rezim === 'uvnitr') {
        const k = tahnu || nejblizsiSane(3);
        const l = !k && nejblizsiLod(3);
        if (k) prepniTah(k); else if (l) vytahniLod(l); else ukazZpravu('Sáně nebo loďka musí být blízko tebe (do 3 bloků).', false);
        return;
      }
      if (!uvnitrPC()) return;
      if (e.code === 'Space') e.preventDefault();
      if (e.code === 'Tab') { e.preventDefault(); rozhrani.otevri('batoh'); }    // Tab = batoh
      if (e.code === 'KeyE') { if (!seberZeZeme()) prepniRuce(); }                 // E = sebrat ze země, jinak holé ruce / předmět
      if (e.code === 'KeyV') tretiOsoba = !tretiOsoba;
      if (e.code === 'KeyF') prepniLetani();
    };
    const priPusteniKlavesy = (e) => { pc.klavesy[e.code] = false; if (e.code === 'KeyQ') mluvKlavesou(false); };
    // mluvení: PC drží Q, VR drží stisknutou páčku
    let mluvimKlavesou = false;
    function mluvKlavesou(ano) {
      if (ano === mluvimKlavesou) return;
      mluvimKlavesou = ano;
      const v = sit?.mluv(ano);
      if (!ano) return;
      if (v === 'offline') ukazZpravu('Mluvit jde ve společném světě (Hrát spolu).', false);
      else if (v === 'zakazano') ukazZpravu('Mikrofony teď učitel nepovolil.', false);
      else if (v === 'ztlumen') ukazZpravu('Učitel tě ztlumil.', false);
      if (v !== 'ok') mluvimKlavesou = false;
    }
    const priZtrateFokusu = () => { pc.klavesy = {}; mysDrzi = false; };
    const priKolecku = (e) => { if (uvnitrPC() && !rozhrani.jeOtevreno()) vyberSlot(vybranySlot + (e.deltaY > 0 ? 1 : -1)); };
    // Esc ve hře: prohlížeč pustí myš → otevřít Nastavení (pokud se právě neotevírá jiné okno)
    const nicNeniOtevreno = () => !rozhrani.jeOtevreno() && !karta && !zavritEditor && rezimMapy !== 2 && !sit?.oknoOtevrene?.();
    function otevriNastaveni() { if (uvnitrPC() && nicNeniOtevreno()) rozhrani.otevri('nastaveni'); }
    const priZamceni = () => {
      const byl = zamceno;
      zamceno = document.pointerLockElement === el;
      if (zamceno) { zamekSelhal = false; neuspechyZamku = 0; } else odemcenoKdy = performance.now();
      mysDrzi = false; stisk = null;
      if (byl && !zamceno) setTimeout(otevriNastaveni, 80);
    };
    el.addEventListener('pointerdown', priDolu);
    el.addEventListener('pointerup', priNahoru);
    document.addEventListener('pointermove', priPohybu);
    document.addEventListener('mousemove', priPohybuMysi);
    window.addEventListener('keydown', priKlavese);
    window.addEventListener('keyup', priPusteniKlavesy);
    window.addEventListener('blur', priZtrateFokusu);
    el.addEventListener('wheel', priKolecku, { passive: true });
    document.addEventListener('pointerlockchange', priZamceni);
    const priChybeZamku = () => { zamekSelhal = true; };
    document.addEventListener('pointerlockerror', priChybeZamku);

    // zaměřovací křížek a nápověda dole (jen při chůzi na PC)
    const hud = document.createElement('div');
    hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif';
    hud.innerHTML =
      '<div style="position:absolute;left:50%;top:50%;width:20px;height:20px;transform:translate(-50%,-50%)">' +
      '<div style="position:absolute;left:9px;top:0;width:2px;height:20px;background:#fff;mix-blend-mode:difference"></div>' +
      '<div style="position:absolute;top:9px;left:0;height:2px;width:20px;background:#fff;mix-blend-mode:difference"></div></div>' +
      '<div data-zablesk style="position:absolute;inset:0;background:radial-gradient(transparent 35%, rgba(220,0,0,.65));opacity:0"></div>' +
      '<div data-srdce style="position:absolute;left:50%;bottom:64px;transform:translateX(-50%);font-size:24px;letter-spacing:2px;text-shadow:0 1px 3px #000;white-space:nowrap"></div>' +
      '<div data-rada style="position:absolute;left:50%;bottom:16px;transform:translateX(-50%);max-width:calc(100% - 32px);' +
      'background:rgba(0,0,0,.65);color:#fff;padding:8px 14px;border-radius:8px;font-size:14px;line-height:1.4;text-align:center"></div>';
    hud.hidden = true;
    document.body.appendChild(hud);
    // vrstva nad hrou: velký nápis „Klikni do hry“ (když myš není zamčená) a kouřový závoj
    const prekryv = document.createElement('div');
    prekryv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:19;font-family:system-ui,sans-serif';
    prekryv.innerHTML = '<div data-blesk style="position:absolute;inset:0;background:#f4f8ff;opacity:0;transition:opacity .15s"></div><div data-kour style="position:absolute;inset:0;background:radial-gradient(rgba(120,120,120,.35), rgba(60,60,60,.85));opacity:0"></div>'
      + '<div data-klikni style="position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);background:rgba(10,14,22,.82);border:2px solid #ffd36b;border-radius:14px;padding:14px 22px;font-size:22px;font-weight:700;color:#fff;text-align:center;display:none">🖱 Klikni do hry<br><span style="font-size:15px;font-weight:400;color:#c9d6ea">pak se rozhlížíš pohybem myši</span></div>';
    document.body.append(prekryv);
    const hudKlikni = prekryv.querySelector('[data-klikni]'), hudKour = prekryv.querySelector('[data-kour]'), hudBlesk = prekryv.querySelector('[data-blesk]');
    function aktualizujPrekryv() {
      const pc2 = uvnitrPC();
      const vrTl = document.getElementById('VRButton');            // tlačítko „VR NOT SUPPORTED / ENTER VR“ zakrývá lištu → při hře na PC schovat
      if (vrTl) vrTl.style.visibility = pc2 ? 'hidden' : '';
      hudKlikni.style.display = pc2 && !zamceno && nicNeniOtevreno() && !sit?.oknoOtevrene?.() ? 'block' : 'none';
      hudKour.style.opacity = pc2 ? Math.min(0.85, kour / 12).toFixed(2) : '0';
    }
    const hudRada = hud.querySelector('[data-rada]'), hudSrdce = hud.querySelector('[data-srdce]'), hudZablesk = hud.querySelector('[data-zablesk]');
    let srdceText = '';
    let hudText = '';
    function aktualizujHud() {
      const ukaz = uvnitrPC();
      hud.hidden = !ukaz;
      if (!ukaz) return;
      const max = maxZivotu();
      const st = max ? Array.from({ length: max }, (_, i) => i < (zivoty ?? max) ? '<span style="color:#ff4a5a">♥</span>' : '<span style="color:rgba(255,255,255,.3)">♥</span>').join('') : '';
      if (st !== srdceText) { srdceText = st; hudSrdce.innerHTML = st; }
      hudZablesk.style.opacity = zablesk.toFixed(2);
      const t = zamceno
        ? 'WASD chůze · mezerník skok · Shift běh · ' + (hra === 'preziti' ? 'drž levé tlačítko = těžit' : 'levé tlačítko = těžit') +
          ' · pravé = položit · 1–9 / kolečko = blok · Tab = batoh a výroba · E = holé ruce (napít se) · V = vidím se · N = posunout čas'
        : zamekSelhal
          ? 'Myš se nepodařilo zamknout, klikni do světa znovu. Zatím: táhni myší = rozhlížení · WASD chůze · ' +
            'podrž levé tlačítko na bloku = těžit · pravé = položit · V = vidím se · N = posunout čas'
          : 'Klikni do světa a otáčej se myší. Táhnutím se rozhlížíš i teď. Batoh a výroba jsou na panelu vpravo nahoře.';
      if (t !== hudText) { hudText = t; hudRada.textContent = t; }
    }

    // ---------- rozhraní na PC: lišta, srdíčka, batoh, truhlárna, pec ----------
    const rozhrani = vytvorRozhrani({
      ikona: ikonaPredmetu, nazev: nazevPredmetu, pocet,
      stav: () => ({
        lista, vybranySlot, pocty: poctyMist(), vBatohu, nasobe: MISTA_NA_SOBE.map(([m, n]) => ({ m, n, id: nasobe[m] })), zivoty: zivoty ?? maxZivotu(), maxZivotu: maxZivotu(), hodiny: hodinyText + prilohyHud() + ((statek.mokro || 0) > 0.3 ? ' · 💧 promoklý' : '') + Object.keys(BONUSY).filter(maBonus).map((b) => ' · ' + BONUSY[b].split(' – ')[0]).join('') + (statek.nemoc ? ' · ' + NEMOCI[statek.nemoc.druh] : '') + (hra === 'preziti' ? ' · ' + VEKY[vek()].n + (maxTepla() && rezim === 'uvnitr' ? ' · ' + Math.round(teplotaPocit) + ' °C' : '') : ''),
        jidlo: Math.ceil(jidlo), maxJidla: maxJidla(), voda: Math.ceil(vody()), maxVody: rezim === 'uvnitr' ? maxVody() : 0, teplo: Math.ceil(teplo), maxTepla: maxTepla(),
        mista: hra === 'preziti' ? sloty() + '/' + kapacita() : '',
        text: zprava || (mujUkol() ? '📋 Tvůj úkol: ' + mujUkol().n + ' – ' + mujUkol().popis + ' (U = všechny úkoly)' : dalsiUkol()), textTrida: zprava ? (zpravaDobra ? 'dobre' : 'spatne') : '',
        tvoreni: hra === 'tvoreni', zvuk: zvuky.jeZapnuto(), zablesk, muzeLetat: muzeLetat(),
        verze: VERZE_HRY,
        grafikaText: kvalita().n,
        otaceniText: OTACENI_VR[otaceniVR],
        taboryText: pocetTaboru + (sit?.jeOnline?.() && !sit?.jsemSpravce?.() ? ' (volí učitel)' : ''),
        zvukText: !zvuky.jeZapnuto() ? 'Ticho' : zvuky.jeHudba() ? 'Zvuk i hudba' : 'Jen zvuky',
        remeslo: hra === 'preziti' && znamObjev('remesla') ? (remeslo() ? REMESLA[remeslo()][0] + ' – ' + REMESLA[remeslo()][1] : 'zatím žádné') : '',
        ukolText: ukolUcitele() ? 'Úkol od učitele: ' + popisUkolu(ukolUcitele()) + (ukolSplnen(ukolUcitele()) ? ' ✓ splněno' : '') : '',
      }),
      polozkyBatohu: () => hra === 'tvoreni'
        ? polozitelne().map((id) => ({ id, pocet: 0 }))
        : [...poradiBatohu(), ...Object.keys(NASTROJE)].filter((id) => pocet(id) > 0).map((id) => ({ id, pocet: pocet(id) })),
      recepty: (kde) => RECEPTY
        .filter((r) => znamRecept(r) && (kde === 'batoh' ? r.kde === 'ruka' : kde === 'truhlarna' ? (r.kde === 'ruka' || r.kde === 'truhlarna') : r.kde === kde))
        .map((r) => ({ r, lze: maSuroviny(r), uzMa: !!(NASTROJE[r.dava[0]] || JEDINE.has(r.dava[0])) && pocet(r.dava[0]) > 0,
          popis: r.potreba.map(([id, k]) => k + ' ' + slovo(id, k)).join(' + ') + popisNastroju(r) + ((umim[r.n] || 0) >= 1 ? ' · umíš ✓' : hra === 'preziti' && skladaSe(r) ? ' · poprvé se skládá' : '') })),
      vyrob: (r) => { vyrob(r, true); aktualizujVyber(); },
      priradSlot: (i, id) => {
        const j = lista.indexOf(id);
        if (j >= 0 && j !== i) lista[j] = lista[i];           // prohodit, ať věc není na liště dvakrát
        lista[i] = id; vybranySlot = i; aktualizujVyber(); prekresli(); uloz();
      },
      vyberSlot: (i) => vyberSlot(i),
      prohod: (a, b) => prohodMista(a, b),
      oblecZMista: (i) => { const id = [...lista, ...vBatohu][i]; if (id != null) oblec(id); },
      svlec: (m) => svlec(m),
      vyhod: (i) => vyhodMisto(i),
      akce: {
        dilna: () => otevriDilnuHry(),
        stul: () => nastavRezim('stul'),
        prepniHru: () => tlHra.userData.akce(),
        zvuk: () => tlZvuk.userData.akce(),
        tabory: () => {
          if (sit?.jeOnline?.()) { if (!sit.jsemSpravce?.()) { ukazZpravu('Počet táborů volí učitel.', false); return; } sit.nastavTabory?.(pocetTaboru >= 8 ? 2 : pocetTaboru + 1); return; }
          nastavPocetTaboru(pocetTaboru >= 8 ? 2 : pocetTaboru + 1, true);
        },
        otaceniVR: () => prepniOtaceniVR(),
        grafika: () => nastavGrafiku(grafika === 'nizka' ? 'stredni' : grafika === 'stredni' ? 'vysoka' : 'nizka', true),
        novySvet: () => novySvet(),
        mapa: () => prepniMapu(2),
        kniha: () => otevriKnihu(),
        hratSpolu: () => sit?.otevriOkno?.(),
        letat: () => prepniLetani(),
        remeslo: () => prepniRemeslo(),
        ukoly: () => otevriUkoly(),
        ukol: () => zkontrolujUkol(),
      },
      priOtevreni: () => { if (document.pointerLockElement === el) document.exitPointerLock(); pc.klavesy = {}; mysDrzi = false; },
      priZavreni: () => {                            // po zavření okna: čisté klávesy a znovu zamknout myš
        pc.klavesy = {}; mysDrzi = false; stisk = null; zamekSelhal = false; neuspechyZamku = 0;
        if (uvnitrPC()) zamkniMys();
      },
    });

    // ---------- hra spolu: ostatní hráči a společný svět ----------
    const spoluhraci = new Map();                    // uid → { g, cil, r, faze, v }
    const smerHrace = new THREE.Vector3();
    function zrusSpoluhrace(uid) {
      const h = spoluhraci.get(uid); if (!h) return;
      mapa.remove(h.g);
      h.g.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose(); x.dispose(); }); });
      spoluhraci.delete(uid);
    }
    function aktualizujSpoluhrace(dt) {
      for (const h of spoluhraci.values()) {
        if (h.bublina && cas > h.bublinaDo) { h.g.remove(h.bublina); h.bublina.material.map.dispose(); h.bublina.material.dispose(); h.bublina = null; }
        const p = h.g.position, pred = p.clone();
        p.lerp(h.cil, Math.min(1, dt * 10));
        let dr = h.r - h.g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
        h.g.rotation.y += dr * Math.min(1, dt * 10);
        const rych = Math.hypot(p.x - pred.x, p.z - pred.z) / Math.max(dt, 1e-3);
        h.faze += dt * (4 + rych * 2);
        const kyv = rych > 0.3 ? Math.sin(h.faze) * 0.6 : 0;
        const { nohy, ruce } = h.g.userData;
        nohy[0].rotation.x = kyv; nohy[1].rotation.x = -kyv; ruce[0].rotation.x = -kyv; ruce[1].rotation.x = kyv;
      }
    }
    const vytvorSitHry = () => vytvorSit({
      dilna: () => dilna,
      mujVzhled: () => vychoziDilna().hrac,
      priOtevreni: () => { if (document.pointerLockElement === renderer.domElement) document.exitPointerLock(); pc.klavesy = {}; },
      vstupDoSveta: ({ seed: s, zmeny: z, dilna: d, zakladatel, hrac: ulozeny, tabory }) => {
        if (tabory >= 2 && tabory <= 8) pocetTaboru = tabory | 0; else pocetTaboru = 4;
        seed = s; zmeny = z; batoh = {}; zivoty = null; jidlo = 10; statek = {}; objevy = new Set(); objevyTymu = new Set();
        teplo = 10; truhly = new Map(); ohne = new Map(); horeni = new Map();     // truhly a ohně přijdou ze společného světa
        let mujStav = null; try { mujStav = ulozeny ? JSON.parse(ulozeny) : null; } catch (e) {}   // můj batoh z minula v tomto světě
        if (mujStav) {
          if (mujStav.batoh && typeof mujStav.batoh === 'object') batoh = mujStav.batoh;
          if (Number.isFinite(mujStav.zivoty)) zivoty = mujStav.zivoty;
          if (Number.isFinite(mujStav.jidlo)) jidlo = Math.min(10, Math.max(0, mujStav.jidlo));
          if (mujStav.statek && typeof mujStav.statek === 'object') statek = mujStav.statek;
          if (Array.isArray(mujStav.objevy) && mujStav.verzePreziti === VERZE_PREZITI) objevy = new Set(mujStav.objevy.filter((x) => OBJEVY[x]));
          if (mujStav.verzePreziti !== VERZE_PREZITI) { batoh = {}; statek = {}; mujStav.lista = null; }   // batoh ze staré verze hry neplatí
          if (Number.isFinite(mujStav.teplo)) teplo = mujStav.teplo;
          if (mujStav.umim && typeof mujStav.umim === 'object') for (const [k, n] of Object.entries(mujStav.umim)) umim[k] = Math.max(umim[k] || 0, n | 0);
          if (mujStav.nasobe && typeof mujStav.nasobe === 'object' && mujStav.verzePreziti === VERZE_PREZITI) nasobe = { hlava: null, telo: null, nohy: null, zada: null, brusle: null, ...mujStav.nasobe };
        }
        mikro.vycisti(); mikro.programy.clear();          // programy přijdou ze společného světa
        if (d) dilna = opravDilnu(d);
        registrujVlastni(); generuj(); vycistiNezname(); postavVse();
        postavy.rozmisti(vsechnyPostavy(), seed); nastavVelikostHrace(); postavAvatar(); setTimeout(() => obnovPsa(), 0);
        posledniJas = -1; rostouci.length = 0; naplnListu();
        if (Array.isArray(mujStav?.lista)) {
          lista = Array.from({ length: RUKA }, (_, i) => mujStav.lista[i] ?? null);
          if (Array.isArray(mujStav.vBatohu)) vBatohu = mujStav.vBatohu.slice(0, 18);
          vybranySlot = Math.min(RUKA - 1, Math.max(0, mujStav.slot | 0)); aktualizujVyber();
        }
        najdiZem(...mistoStartu()); H.vel.set(0, 0, 0);
        if (mujStav && [mujStav.x, mujStav.y, mujStav.z].every(Number.isFinite)) {      // tam, kde jsem minule skončil
          H.pos.set(mujStav.x, mujStav.y, mujStav.z);
          while (narazi() && H.pos.y < NY + 10) H.pos.y += 1;
        }
        prekresli();
        ukazZpravu(zakladatel ? 'Společný svět je založený. Řekni ostatním kód!' : mujStav ? 'Vítej zpátky! Batoh máš, jak jsi ho nechal.' : 'Jsi ve společném světě. Ahoj!', true);
      },
      stavHrace: () => stavHrace(),
      zpetDoMehoSveta: () => {
        let st = null; try { st = JSON.parse(localStorage.getItem(KLIC) || 'null'); } catch (e) {}
        seed = st?.seed || (Math.random() * 1e9) | 0;
        zmeny = new Map(st?.zmeny || []); batoh = st?.batoh || {}; zivoty = Number.isFinite(st?.zivoty) ? st.zivoty : null;
        jidlo = Number.isFinite(st?.jidlo) ? st.jidlo : 10; statek = st?.statek || {};
        objevy = new Set((st?.objevy || []).filter((x) => OBJEVY[x])); objevyTymu = new Set();
        teplo = Number.isFinite(st?.teplo) ? st.teplo : 10; truhly = new Map(st?.truhly || []); ohne = new Map(st?.ohne || []); horeni = new Map(); if (st?.umim) umim = { ...st.umim, ...umim };
        mikro.vycisti(); mikro.programy.clear();
        for (const [k, j] of st?.programy || []) if (typeof j === 'string') mikro.programy.set(k, j);
        if (Array.isArray(st?.lista)) lista = Array.from({ length: RUKA }, (_, i) => st.lista[i] ?? null);
        vBatohu = Array.isArray(st?.vBatohu) ? st.vBatohu.slice(0, 18) : Array(12).fill(null);
        dilna = vychoziDilna();
        registrujVlastni(); generuj(); vycistiNezname(); postavVse();
        postavy.rozmisti(vsechnyPostavy(), seed); nastavVelikostHrace(); postavAvatar(); setTimeout(() => obnovPsa(), 0);
        posledniJas = -1; rostouci.length = 0; aktualizujVyber();
        if (rezim === 'uvnitr') { najdiZem(...mistoStartu()); H.vel.set(0, 0, 0); }
        prekresli();
        ukazZpravu('Jsi zpátky ve svém světě.', true);
      },
      prijmiOhne: (o) => { for (const [k, v] of Object.entries(o || {})) if (typeof v === 'number') ohne.set(k.replace(/_/g, ','), v); },
      nastavTabory: (n) => { if (n >= 2 && n <= 8 && n !== pocetTaboru) nastavPocetTaboru(n, false); },
      doTabora: () => { najdiZem(...mistoStartu()); H.vel.set(0, 0, 0); ukazZpravu('Jsi ve svém táboře.', true); },
      prijmiTruhlu: (k, obsah) => {
        if (obsah && typeof obsah === 'object') truhly.set(k, obsah); else truhly.delete(k);
        if (k.startsWith('w,')) { const [, x, y, z] = k.split(',').map(Number); nastavW(x, y, z, obsah?.l || 0, true); }
        if (k.startsWith('tvar,')) { const [, x, y, z] = k.split(',').map(Number); if (obsah) tvarIdx.add(idx(x, y, z)); else tvarIdx.delete(idx(x, y, z)); prestavOblast(x, x, z, z); }
      },
      prijmiDar: ({ od, id, n }) => {
        const i2 = /^\d+$/.test(String(id)) ? +id : id;
        if (!nazevPredmetu(i2) || nazevPredmetu(i2) === '?' || !(n > 0)) return;
        const dal = pridej(i2, n); if (dal < n) pustPredmet(i2, n - dal, H.pos.x, H.pos.y + 1, H.pos.z, 0.3);
        aktualizujVyber(); prekresli(); uloz(); zvuky.sebrani();
        ukazZpravu((od || 'Spoluhráč') + ' ti dal(a): ' + n + '× ' + nazevPredmetu(i2).toLowerCase() + '.', true);
      },
      ranoKmene: (r) => ranoKmene(r),
      objevyTymu: (seznam) => {
        const pred = objevyTymu.size; objevyTymu = new Set(seznam.filter((x) => OBJEVY[x]));
        if (objevyTymu.size > pred && pred) ukazZpravu('Tvůj tým udělal objev! Teď jste v: ' + VEKY[vek()].n + '.', true);
        prekresli();
      },
      mojeObjevy: () => [...objevy],
      nastavOtazky: (o) => { otazkyUcitele = o && typeof o === 'object' ? o : {}; },
      prijmiProgram: (kl, json) => { if (json === null || typeof json === 'string') mikro.nastavProgram(kl, json); },
      prijmiBlok: (x, y, z, id) => {
        if (!uvnitr(x, y, z) || get(x, y, z) === id) return;
        if (id && !BL[id]) return;                     // blok z návrhu, který ještě nedorazil
        setRaw(x, y, z, id); zmeny.set(x + ',' + y + ',' + z, id); prestavOkoli(x, z);
      },
      zamekStaveni: (ano) => { stavbaZamcena = ano; if (ano) { zrusTezbu(); ukazZpravu('Učitel zamkl stavění. Poslouchej učitele.', false); } },
      teleport: (x, y, z) => {
        H.pos.set(x, y, z); H.vel.set(0, 0, 0);
        while (narazi() && H.pos.y < NY) H.pos.y += 1;
        ukazZpravu('Učitel tě svolal k sobě.', true);
      },
      nastavCas: (noc) => { denCas = noc ? 0.75 : 0.25; posledniJas = -1; ukazZpravu(noc ? 'Učitel zapnul noc.' : 'Učitel zapnul den.', true); },
      mojePozice: () => ({ x: +H.pos.x.toFixed(2), y: +H.pos.y.toFixed(2), z: +H.pos.z.toFixed(2) }),
      zprava: (t) => ukazZpravu(t, true),
      prijmiDilnu: (d) => { dilna = opravDilnu(d); aplikujDilnu(false); ukazZpravu('Zakladatel změnil Dílnu.', true); },
      hrac: (uid, data) => {
        if (!data) { zrusSpoluhrace(uid); return; }
        let h = spoluhraci.get(uid);
        if (!h || h.v !== data.v) {                    // nový hráč nebo změnil vzhled
          const stara = h?.g.position.clone();
          zrusSpoluhrace(uid);
          let vzhled = null; try { vzhled = opravDilnu({ hrac: JSON.parse(data.v) }).hrac; } catch (e) { vzhled = opravDilnu({}).hrac; }
          const g = sestavPostavu(vzhled);
          const jm = stitek(data.j || 'Hráč', { sirka: 0.9, pismo: 40 });
          jm.position.y = g.userData.vyska + 0.4; g.add(jm);
          mapa.add(g);
          h = { g, cil: new THREE.Vector3(), r: 0, faze: 0, v: data.v };
          if (stara) g.position.copy(stara); else g.position.set(data.x, data.y, data.z);
          spoluhraci.set(uid, h);
          posledniJas = -1;
        }
        h.cil.set(data.x || 0, data.y || 0, data.z || 0);
        h.r = (data.r || 0) + Math.PI;
        h.j = data.j || 'Hráč';
        // rychlá zpráva: bublina nad hlavou na 5 s
        if (data.m && data.m.t !== h.zpravaT && ZPRAVY[data.m.i]) {
          const prvni = h.zpravaT === undefined; h.zpravaT = data.m.t;
          if (!prvni || Date.now() - data.m.t < 5000) {
            if (h.bublina) { h.g.remove(h.bublina); h.bublina.material.map.dispose(); h.bublina.material.dispose(); }
            h.bublina = stitek(ZPRAVY[data.m.i], { sirka: 1.4, pismo: 44 });
            h.bublina.position.y = h.g.userData.vyska + 0.95; h.bublina.material.depthTest = false; h.bublina.renderOrder = 6;
            h.g.add(h.bublina); h.bublinaDo = cas + 5;
            zvuky.klik?.();
          }
        }
        // mikrofon nad hlavou, když mluví
        if (!!data.mluvi !== !!h.mluvi) {
          h.mluvi = !!data.mluvi;
          if (!h.ikonaMic) { h.ikonaMic = stitek('🎙', { sirka: 0.35, pismo: 64 }); h.ikonaMic.position.y = h.g.userData.vyska + 0.7; h.g.add(h.ikonaMic); }
          h.ikonaMic.visible = h.mluvi;
        }
      },
      mojeZprava: (t) => ukazZpravu('Ty: ' + t, true),
      otevriMapu: () => prepniMapu(2),
      prepniLetani: () => { if (rezim !== 'uvnitr') nastavRezim('uvnitr'); prepniLetani(); },
      jdiZa: (x, y, z, j) => {
        if (rezim !== 'uvnitr') { ukazZpravu('Nejdřív vstup do světa.', false); return; }
        H.pos.set(x + 1, y, z); H.vel.set(0, 0, 0);
        while (narazi() && H.pos.y < NY) H.pos.y += 1;
        ukazZpravu('Jsi u hráče ' + (j || '') + '.', true);
      },
    });
    sit = vytvorSitHry();

    function ovladaniPC() {
      const k = pc.klavesy, fx = -Math.sin(pc.yaw), fz = -Math.cos(pc.yaw);
      let mx = 0, mz = 0;
      const ovlada = true;                                    // chodit jde i s puštěnou myší
      if (ovlada) {
        if (k.KeyW || k.ArrowUp) { mx += fx; mz += fz; }
        if (k.KeyS || k.ArrowDown) { mx -= fx; mz -= fz; }
        if (k.KeyA || k.ArrowLeft) { mx += fz; mz -= fx; }
        if (k.KeyD || k.ArrowRight) { mx -= fz; mz += fx; }
      }
      const delka = Math.hypot(mx, mz);
      const rychlost = pravidla().rychlost * (letani ? 3.5 : 1) * (k.ShiftLeft || k.ShiftRight ? 1.7 : 1) * (maxTepla() && teplo <= 0 ? 0.65 : 1) * nasobekChuze();
      stoupani = letani ? ((k.Space ? 1 : 0) - (k.KeyC ? 1 : 0)) * pravidla().rychlost * 2.5 : 0;
      zebrikVstup = (k.KeyW || k.ArrowUp || k.Space ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      if (delka) pohyb.set(mx / delka * rychlost, 0, mz / delka * rychlost); else pohyb.set(0, 0, 0);
      if (naLodi && k.Space) { k.Space = false; vystup(); }
      else if (ovlada && k.Space && H.zem && !letani) { H.vel.y = pravidla().skok; zvuky.skok(); }
      // kamera stojí v očích hráče, orbit jen otočí pohled k bodu před ním
      const cp = Math.cos(pc.pitch);
      const smer = new THREE.Vector3(-Math.sin(pc.yaw) * cp, Math.sin(pc.pitch), -Math.cos(pc.yaw) * cp);
      if (tretiOsoba) {                                        // kamera 4 bloky za hlavou, dívá se na postavu
        const hlavaHrace = new THREE.Vector3(0, OKO + 0.3, 0);
        camera.position.copy(hlavaHrace).addScaledVector(smer, -4);
        app.orbit?.target.copy(hlavaHrace);
        if (!app.orbit) camera.lookAt(hlavaHrace);
      } else {
        camera.position.set(0, OKO, 0);
        app.orbit?.target.set(smer.x, OKO + smer.y, smer.z);
        if (!app.orbit) camera.lookAt(smer.x, OKO + smer.y, smer.z);
      }
    }

    // ---------- VR: ztmavení okrajů při chůzi (proti nevolnosti) ----------
    const vinetaCanvas = document.createElement('canvas'); vinetaCanvas.width = vinetaCanvas.height = 256;
    {
      const c = vinetaCanvas.getContext('2d'), g = c.createRadialGradient(128, 128, 50, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)');   // barvu dává materiál (černá, při zranění červená)
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    }
    const vineta = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(vinetaCanvas), color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    vineta.position.z = -0.2; vineta.renderOrder = 999; vineta.visible = false;
    const kameraPridana = !camera.parent;
    if (kameraPridana) scene.add(camera);
    camera.add(vineta);

    // ---------- předmět v ruce (PC vpravo dole, VR v pravém ovladači) ----------
    const ruka = new THREE.Group();          // drží model předmětu; animuje se máchnutím
    const drzak = new THREE.Group();         // připíná se ke kameře nebo k ovladači
    drzak.add(ruka); drzak.visible = false;
    let mavnuti = 0, modelRuky = null;
    const matRuky = [];                      // materiály modelu (ztmavují se v noci)
    function texDlazdice(t) {
      const c = document.createElement('canvas'); c.width = c.height = 16;
      c.getContext('2d').drawImage(atlasCanvas, (t % DLAZDIC) * TS, Math.floor(t / DLAZDIC) * TS, TS, TS, 0, 0, 16, 16);
      const x = new THREE.CanvasTexture(c);
      x.magFilter = THREE.NearestFilter; x.minFilter = THREE.NearestFilter; x.colorSpace = THREE.SRGBColorSpace;
      return x;
    }
    function zahodModelRuky() {
      if (!modelRuky) return;
      ruka.remove(modelRuky);
      modelRuky.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      matRuky.forEach((m) => { m.map?.dispose(); m.dispose(); });
      matRuky.length = 0; modelRuky = null;
    }
    // plochý předmět (nástroj, klacky, kytka) – každý pixel ikony je malá kostička
    function vytlacenyPredmet(id) {
      ikonaPredmetu(id);
      const c = platnaIkon.get(id); const d = c.getContext('2d').getImageData(0, 0, 16, 16).data;
      const body = [];
      for (let i = 0; i < 256; i++) if (d[i * 4 + 3] > 100) body.push(i);
      const P = 1 / 16;
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff }); matRuky.push(m);
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(P, P, P * 1.4), m, Math.max(1, body.length));
      const mat4 = new THREE.Matrix4(), barva = new THREE.Color();
      body.forEach((i, k) => {
        mat4.makeTranslation((i % 16) * P - 0.5 + P / 2, 0.5 - (i >> 4) * P - P / 2, 0);
        im.setMatrixAt(k, mat4);
        barva.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, THREE.SRGBColorSpace);
        im.setColorAt(k, barva);
      });
      im.count = body.length;
      return im;
    }
    function postavModelRuky(id) {
      zahodModelRuky();
      const g = new THREE.Group();
      const def = id != null ? BL[id] : null;
      if (id == null) {                                      // prázdná ruka = pěst
        const m = new THREE.MeshBasicMaterial({ color: dilna.hrac?.ruce || '#e3b48a' }); matRuky.push(m);
        const pest = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.26), m);
        pest.position.set(0.02, -0.06, 0.04); pest.rotation.set(0.35, 0.3, 0);
        g.add(pest);
        g.userData.pest = true;
      } else if (def && !def.kytka) {                        // blok = kostička s texturami
        const strany = [def.t[1], def.t[1], def.t[0], def.t[2], def.t[1], def.t[1]].map((t) => {
          const m = new THREE.MeshBasicMaterial({ map: texDlazdice(t), transparent: !!def.pruhl, alphaTest: 0.1 }); matRuky.push(m); return m;
        });
        const k = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), strany);
        k.rotation.set(0.15, 0.7, 0);
        g.add(k);
      } else {                                               // nástroj, klacky, uhlí, kytka
        const p = vytlacenyPredmet(id);
        p.scale.setScalar(0.3);
        p.rotation.set(0, -1.15, 0.1);
        g.add(p);
      }
      modelRuky = g; ruka.add(g);
    }
    function ztmavRuku(jas) {
      matRuky.forEach((m) => { m.userData.zaklad ??= m.color.clone(); m.color.copy(m.userData.zaklad).multiplyScalar(jas); });
    }
    // co je v ruce: při těžbě nástroj, kterým se těží, jinak vybrané políčko lišty
    function coDrzim() {
      if (tezba.info?.nastrojId && tezba.postup > 0) return tezba.info.nastrojId;
      const id = drzim();
      if (id == null) return null;
      return hra === 'preziti' && pocet(id) <= 0 ? null : id;
    }
    function pravyGrip() {
      for (let i = 0; i < 2; i++)
        if (ovladac(i).userData.zdroj?.handedness === 'right') return renderer.xr.getControllerGrip(i);
      return null;
    }
    function aktualizujRuku(dt, vVR, tezimTed) {
      let rodic = null;
      if (vVR) rodic = pravyGrip();
      else if (rezim === 'uvnitr' && !tretiOsoba) rodic = camera;
      if (drzak.parent !== rodic) {
        drzak.parent?.remove(drzak);
        if (rodic) rodic.add(drzak);
        if (vVR) { drzak.position.set(0, -0.01, 0.02); drzak.rotation.set(-0.9, 0, 0); drzak.scale.setScalar(0.85); }
        else { drzak.position.set(0.3, -0.27, -0.5); drzak.rotation.set(0, 0, 0); drzak.scale.setScalar(1); }
      }
      drzak.visible = !!rodic && !zavritDilnu;
      if (!drzak.visible) return;
      const id = coDrzim();
      if (id !== drzenyId) { drzenyId = id; postavModelRuky(id); }
      ztmavRuku(posledniJas > 0 ? posledniJas : 1);
      if (vVR && modelRuky?.userData.pest) modelRuky.visible = false;   // ve VR je vidět ovladač, pěst netřeba
      else if (modelRuky) modelRuky.visible = true;
      // máchání: při těžbě dokola, po kliknutí jednou
      if (tezimTed && !vVR) mavnuti = (mavnuti + dt * 3.2) % 1;
      else if (mavnuti > 0) mavnuti = Math.min(1, mavnuti + dt * 4) % 1;
      const s = Math.sin(mavnuti * Math.PI);
      if (!vVR) {
        ruka.rotation.set(-s * 0.9, s * 0.3, s * 0.2);
        ruka.position.set(-s * 0.06, s * 0.03 + Math.sin(cas * 7) * 0.006 * Math.min(1, pohyb.length()), -s * 0.08);
      } else { ruka.rotation.set(0, 0, 0); ruka.position.set(0, 0, 0); }
    }
    const machni = () => { if (mavnuti === 0) mavnuti = 0.001; };

    // ---------- VR: těžba přímo rukou (dotkni se bloku nástrojem nebo pěstí) ----------
    const spickaRuky = new THREE.Vector3(), minulaSpicka = [new THREE.Vector3(), new THREE.Vector3()], mamMinulou = [false, false];
    function dotekRukou(dt) {
      if (rezim !== 'uvnitr' || hra !== 'preziti') return null;
      let nejlepsi = null;
      for (let i = 0; i < 2; i++) {
        const o = ovladac(i); if (!o.userData.zdroj) continue;
        const grip = renderer.xr.getControllerGrip(i);
        const delka = o.userData.zdroj.handedness === 'right' && drzenyId && NASTROJE[drzenyId] ? 0.24 : 0.08;
        spickaRuky.set(0, 0, -delka);
        grip.localToWorld(spickaRuky);
        mapa.worldToLocal(spickaRuky);
        const rychlost = mamMinulou[i] ? spickaRuky.distanceTo(minulaSpicka[i]) / Math.max(dt, 1e-3) : 0;
        const smer = spickaRuky.clone().sub(minulaSpicka[i]);
        minulaSpicka[i].copy(spickaRuky); mamMinulou[i] = true;
        const x = Math.floor(spickaRuky.x), y = Math.floor(spickaRuky.y), z = Math.floor(spickaRuky.z);
        const id = get(x, y, z);
        if (!id || id === VODA || !TEZBA[id]) continue;
        // stěna, do které ruka vjela = opačně ke směru pohybu
        const ax = Math.abs(smer.x), ay = Math.abs(smer.y), az = Math.abs(smer.z);
        const n = ax >= ay && ax >= az ? [-Math.sign(smer.x) || 1, 0, 0] : ay >= az ? [0, -Math.sign(smer.y) || 1, 0] : [0, 0, -Math.sign(smer.z) || 1];
        const kandidat = { h: { x, y, z, id, n }, gp: o.userData.zdroj.gamepad, rychlost };
        if (!nejlepsi || rychlost > nejlepsi.rychlost) nejlepsi = kandidat;
      }
      return nejlepsi;
    }

    // ---------- VR: ovladače ----------
    const drzeno = new Map();
    const nove = (klic, stav) => { const bylo = drzeno.get(klic); drzeno.set(klic, stav); return stav && !bylo; };
    const OSA_Y = new THREE.Vector3(0, 1, 0);
    const vpred = new THREE.Vector3(), vpravo = new THREE.Vector3(), pohyb = new THREE.Vector3(), hlava = new THREE.Vector3();
    const ovladac = (i) => renderer.xr.getController(i);

    function otoc(o) {
      // otáčí se kolem hlavy, ne kolem středu místnosti
      hlava.set(camera.position.x, 0, camera.position.z);
      const a = hlava.clone().applyAxisAngle(OSA_Y, -otoceni);
      const b = hlava.clone().applyAxisAngle(OSA_Y, -(otoceni + o));
      H.pos.add(a).sub(b);
      otoceni += o;
    }

    // otáčení ve VR: hlavou vždycky; pravou páčkou plynule (výchozí), po skocích 30°, nebo vypnuto
    function prepniOtaceniVR() {
      otaceniVR = otaceniVR === 'plynule' ? 'skoky' : otaceniVR === 'skoky' ? 'hlavou' : 'plynule';
      try { localStorage.setItem('kostkov-otaceni-vr', otaceniVR); } catch (e) {}
      ukazZpravu('Otáčení ve VR: ' + OTACENI_VR[otaceniVR] + '.', true);
    }
    function ovladaniVR(dt) {
      let jdu = 0;
      let packa = false;
      for (let i = 0; i < 2; i++) if (ovladac(i).userData.zdroj?.gamepad?.buttons[3]?.pressed) packa = true;
      if (packa !== mluvimKlavesou) mluvKlavesou(packa);
      for (let i = 0; i < 2; i++) {
        const zdroj = ovladac(i).userData.zdroj, gp = zdroj?.gamepad;
        if (!gp) continue;
        const ruka = zdroj.handedness, osaX = gp.axes[2] || 0, osaY = gp.axes[3] || 0;
        const tlAX = !!gp.buttons[4]?.pressed;
        if (ruka === 'left') {
          if (nove('X', tlAX)) posunVyber(-1);
          if (rezim === 'uvnitr' && Math.hypot(osaX, osaY) > 0.15) {
            camera.getWorldDirection(vpred); vpred.y = 0; vpred.normalize();
            vpravo.set(-vpred.z, 0, vpred.x);
            pohyb.copy(vpred).multiplyScalar(-osaY).addScaledVector(vpravo, osaX).applyAxisAngle(OSA_Y, -otoceni);
            const k = pravidla().rychlost * (letani ? 3.5 : 1) * (maxTepla() && teplo <= 0 ? 0.65 : 1) * nasobekChuze() * Math.min(1, Math.hypot(osaX, osaY));
            if (pohyb.lengthSq() > 0) pohyb.normalize().multiplyScalar(k);
            jdu = Math.hypot(osaX, osaY);
            zebrikVstup = Math.abs(osaY) > 0.3 ? -Math.sign(osaY) : 0;
          } else if (rezim === 'uvnitr') pohyb.set(0, 0, 0);
        } else if (ruka === 'right') {
          if (nove('A', tlAX)) posunVyber(1);
          if (otaceniVR === 'plynule' && Math.abs(osaX) > 0.2) {              // plynulé otáčení: rychlost podle vychýlení páčky
            const o = -Math.sign(osaX) * (Math.abs(osaX) - 0.2) / 0.8 * 2.2 * dt;
            if (rezim === 'uvnitr') otoc(o); else { otoceniStolu += o; svet.rotation.y = otoceniStolu; }
          }
          const doStran = otaceniVR === 'skoky' && Math.abs(osaX) > 0.6 ? Math.sign(osaX) : 0;
          if (nove('otoc' + doStran, doStran !== 0) && doStran) {
            if (rezim === 'uvnitr') otoc(-doStran * OTOCENI);
            else { otoceniStolu -= doStran * OTOCENI; svet.rotation.y = otoceniStolu; }
          }
          if (doStran === 0) { drzeno.set('otoc1', false); drzeno.set('otoc-1', false); }
          if (letani) stoupani = Math.abs(osaY) > 0.3 ? -osaY * pravidla().rychlost * 2.5 : 0;
          else if (rezim === 'uvnitr' && osaY < -0.7 && naLodi) { if (cas > (H.vystupCas || 0)) { H.vystupCas = cas + 1; vystup(); } }
          else if (rezim === 'uvnitr' && osaY < -0.7 && H.zem) { H.vel.y = pravidla().skok; zvuky.skok(); }
        }
      }
      return jdu;
    }

    // ---------- životy (jen v Přežití) ----------
    let zivoty = zivotyNactene, posledniZraneni = -99, casPodVodou = 0, dalsiLeceni = 0, zablesk = 0;
    const maxZivotu = () => (hra === 'preziti' ? pravidla().srdce : 0);
    const slovoSrdce = (n) => n === 1 ? 'srdíčko' : n >= 2 && n <= 4 ? 'srdíčka' : 'srdíček';
    function zran(kolik, proc) {
      const max = maxZivotu();
      if (!max || rezim !== 'uvnitr' || kolik <= 0) return;
      zivoty = Math.max(0, (zivoty ?? max) - kolik);
      posledniZraneni = cas; zablesk = 1;
      zvuky.au();
      if (zivoty <= 0) { ozivit(); return; }
      ukazZpravu(proc + ' Zbývá ' + zivoty + ' ' + slovoSrdce(zivoty) + '.', false, true);
      kresliHlavicku(); uloz();
    }
    function ozivit() {
      zivoty = maxZivotu(); jidlo = 10; posledniJidlo = -1; teplo = 10; statek.voda = 10; posledniVoda = -1;
      let postel = null;
      for (const [k, id] of zmeny) if (id === POSTEL) postel = k;
      if (postel) {
        const [x, y, z] = postel.split(',').map(Number);
        H.pos.set(x + .5, y + 1, z + .5);
        while (narazi() && H.pos.y < NY) H.pos.y += 1;
      } else najdiZem(...mistoStartu());
      H.vel.set(0, 0, 0);
      ukazZpravu(postel ? 'Au! Došly ti životy. Začínáš znovu u postele.' : 'Au! Došly ti životy. Začínáš uprostřed světa. Postav si postel!', false, true);
      kresliHlavicku(); uloz();
    }
    function aktualizujZivoty(dt) {
      const max = maxZivotu();
      zablesk = Math.max(0, zablesk - dt * 1.5);
      if (!max) return;
      if (zivoty === null || zivoty > max) { zivoty = max; kresliHlavicku(); }
      if (rezim === 'uvnitr') {
        const podVodou = get(Math.floor(H.pos.x), Math.floor(H.pos.y + OKO), Math.floor(H.pos.z)) === VODA;
        casPodVodou = podVodou ? casPodVodou + dt : 0;
        if (casPodVodou > 10) { casPodVodou = 8; zran(1, 'Topíš se! Vyplav nahoru.'); }
      }
      // když se chvíli nezraníš a nemáš hlad, srdíčka se doplňují
      const najedeny = (!maxJidla() || jidlo >= 6) && (!maxTepla() || teplo >= 3);
      if (zivoty < max && najedeny && cas - posledniZraneni > 6 && cas > dalsiLeceni) {
        zivoty++; dalsiLeceni = cas + 4; if (maxJidla()) jidlo = Math.max(0, jidlo - 0.3); kresliHlavicku();
      }
    }
    // hlad: nasycení pomalu ubývá (rychleji při chůzi), na nule ubírá srdíčka
    const maxJidla = () => (hra === 'preziti' && pravidla().hlad > 0 ? 10 : 0);
    function aktualizujHlad(dt) {
      if (!maxJidla()) return;
      const jde = rezim === 'uvnitr' && (Math.abs(H.vel.x) + Math.abs(H.vel.z)) > 0.3;
      jidlo = Math.max(0, jidlo - dt * pravidla().hlad / 75 * (jde ? 1.6 : 1));
      if (jidlo <= 0 && maxZivotu() && cas > dalsiHlad) { dalsiHlad = cas + 10; zran(1, 'Máš hlad! Sněz jablko nebo chléb.'); }
      const cele = Math.ceil(jidlo);
      if (cele !== posledniJidlo) { posledniJidlo = cele; kresliHlavicku(); }
    }
    // obilí roste po kouscích; u vody (do 3 bloků) rychleji
    let dalsiRust = 0;
    function rustPoli() {
      if (cas < dalsiRust) return;
      dalsiRust = cas + 2;
      if (sit?.jeOnline() && !sit.jsemPestitel()) return;       // ve společném světě obilí „pěstuje“ jen jeden připojený hráč
      let zmena = false;
      for (const [k, id] of zmeny) {
        if (id < OBILI0 || id >= OBILI_ZRALE) continue;
        const [x, y, z] = k.split(',').map(Number);
        if (get(x, y - 1, z) !== POLE) continue;
        let uVody = false;
        for (let dx = -3; dx <= 3 && !uVody; dx++) for (let dz = -3; dz <= 3 && !uVody; dz++)
          if (get(x + dx, y - 1, z + dz) === VODA || get(x + dx, y, z + dz) === VODA) uVody = true;
        const zemedelec = (remeslo() === 'zemedelec' && Math.hypot(x - H.pos.x, z - H.pos.z) < 16 ? 2 : 1) * (prsi ? 1.5 : 1);
        if (Math.random() < (uVody ? 0.09 : 0.035) * RUST_V_OBDOBI[obdobiTed()] * zemedelec) { nastavBlok(x, y, z, id + 1); zmena = true; }
      }
      if (zmena) uloz();
    }

    // ---------- mapa světa (K: malá v rohu → velká → vypnuto) ----------
    const CSS_MAPY = `.km{position:fixed;z-index:40;background:rgba(10,14,22,.85);border:2px solid #4a5a78;border-radius:12px;padding:8px;font:600 13px system-ui,sans-serif;color:#fff}
.km[hidden]{display:none!important}
.km.mala{top:56px;right:14px;width:200px}
.km.velka{inset:0;margin:auto;width:min(92vw,86vh);height:fit-content;padding:12px}
.km canvas{display:block;width:100%;aspect-ratio:1;image-rendering:pixelated;border-radius:8px;cursor:default}
.km.velka.klik canvas{cursor:crosshair}
.km p{margin:6px 0 0;color:#c9d6ea}`;
    const stylMapy = document.createElement('style'); stylMapy.textContent = CSS_MAPY;
    const obalMapy = document.createElement('div'); obalMapy.className = 'km mala'; obalMapy.hidden = true;
    const platnoMapy = document.createElement('canvas'); platnoMapy.width = platnoMapy.height = NX * 2;
    platnoMapy.setAttribute('role', 'img'); platnoMapy.setAttribute('aria-label', 'Mapa světa s hráči');
    const popisMapy = document.createElement('p');
    obalMapy.append(platnoMapy, popisMapy);
    document.body.append(stylMapy, obalMapy);
    let rezimMapy = 0, terenMapy = null, terenCas = -99, dalsiMapa = 0;   // 0 vypnuto, 1 malá, 2 velká
    function prepniMapu(na) {
      rezimMapy = na ?? (rezimMapy + 1) % 3;
      obalMapy.hidden = rezimMapy === 0;
      obalMapy.className = 'km ' + (rezimMapy === 2 ? 'velka' : 'mala') + (rezimMapy === 2 && muzeLetat() ? ' klik' : '');
      popisMapy.textContent = rezimMapy === 2 ? (muzeLetat() ? 'Klikni do mapy a přeletíš tam. ' : 'Žlutá šipka jsi ty, modré tečky ostatní hráči. ') + 'Ložiska rud: rezavá skvrna = železo, zelená = měď, světlá = cín, černá = uhlí. K = zavřít.' : 'K = větší mapa';
      if (rezimMapy === 2 && document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      terenCas = -99; dalsiMapa = 0;
    }
    function nakresliTeren() {                     // barvy nejvyšších bloků, stínované podle výšky
      const c = document.createElement('canvas'); c.width = c.height = NX;
      const ctx = c.getContext('2d'), img = ctx.createImageData(NX, NZ);
      const vyska = new Int16Array(NX * NZ), barva = new THREE.Color();
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        let y = NY - 1; while (y > 0 && !get(x, y, z)) y--;
        vyska[z * NX + x] = y;
        const id = get(x, y, z);
        barva.set(BL[id]?.barva || '#000000');
        const sousedni = x > 0 ? vyska[z * NX + x - 1] : y;
        const st = Math.min(1.25, Math.max(0.6, 0.75 + y / NY * 0.4 + (y - sousedni) * 0.08));
        const o = (z * NX + x) * 4;
        img.data[o] = Math.min(255, barva.r * 255 * st); img.data[o + 1] = Math.min(255, barva.g * 255 * st); img.data[o + 2] = Math.min(255, barva.b * 255 * st); img.data[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return c;
    }
    function aktualizujMapu() {
      if (!rezimMapy || cas < dalsiMapa) return;
      dalsiMapa = cas + 0.25;
      if (cas - terenCas > 6) { terenMapy = nakresliTeren(); terenCas = cas; }
      const ctx = platnoMapy.getContext('2d'), k = platnoMapy.width / NX;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(terenMapy, 0, 0, platnoMapy.width, platnoMapy.height);
      ctx.font = `600 ${rezimMapy === 2 ? 14 : 18}px system-ui, sans-serif`; ctx.textAlign = 'center';
      for (const h of spoluhraci.values()) {
        const x = h.g.position.x * k, y = h.g.position.z * k;
        ctx.fillStyle = h.mluvi ? '#ff5a3c' : '#8fc3ff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.strokeText(h.j || 'Hráč', x, y - 10); ctx.fillText(h.j || 'Hráč', x, y - 10);
      }
      // já: šipka ve směru pohledu
      let r = pc.yaw;
      if (renderer.xr.isPresenting) { camera.getWorldDirection(smerHrace); smerHrace.applyAxisAngle(OSA_Y, -otoceni); r = Math.atan2(-smerHrace.x, -smerHrace.z); }
      ctx.save(); ctx.translate(H.pos.x * k, H.pos.z * k); ctx.rotate(-r);
      ctx.fillStyle = '#ffd36b'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    platnoMapy.addEventListener('click', (e) => {
      if (rezimMapy !== 2 || !muzeLetat()) return;
      const b = platnoMapy.getBoundingClientRect();
      const x = Math.floor((e.clientX - b.left) / b.width * NX), z = Math.floor((e.clientY - b.top) / b.height * NZ);
      if (x < 0 || z < 0 || x >= NX || z >= NZ) return;
      let y = NY - 1; while (y > 0 && !get(x, y, z)) y--;
      if (rezim !== 'uvnitr') nastavRezim('uvnitr');
      H.pos.set(x + 0.5, y + 1, z + 0.5); H.vel.set(0, 0, 0);
      while (narazi() && H.pos.y < NY + 10) H.pos.y += 1;
      ukazZpravu('Přeletěl(a) jsi na místo ' + x + ', ' + z + '.', true);
      prepniMapu(1);
    });

    // ---------- teplota: doba ledová, přístřešek, oheň, oblečení ----------
    function maxTepla() { return hra === 'preziti' && pravidla().zima > 0 ? 10 : 0; }
    function dobaLedova() { return !znamObjev('zemedelstvi'); }
    function spocitejTeplotu() {
      const frac = posledniJas > 0 ? Math.max(0, Math.min(1, (posledniJas - 0.32) / 0.68)) : 1;
      const [den, noc] = zakladTeploty();
      let t = noc + (den - noc) * frac;
      const x = Math.floor(H.pos.x), y = Math.floor(H.pos.y + 1), z = Math.floor(H.pos.z);
      t -= Math.max(0, y - 14) * 0.6;                            // na kopcích je chladněji
      // izolace podle materiálu: dřevo vede teplo nejhůř (nejlépe izoluje), kámen víc, sklo nejvíc
      const izolace = (id) => IZOLACE[id] ?? 0.5;
      const materialy = [];
      let strecha = 0;
      for (let yy = y + 1; yy < NY; yy++) { const id = get(x, yy, z); if (nepropousti(id)) { if (!strecha) materialy.push(izolace(id)); strecha++; } }
      let steny = 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        for (let d = 1; d <= 4; d++) {
          const a = get(x + dx * d, y, z + dz * d), b = get(x + dx * d, y - 1, z + dz * d);
          if (nepropousti(a) || nepropousti(b)) { steny++; materialy.push(izolace(nepropousti(a) ? a : b)); break; }
        }
      vPristresku = strecha > 0 && steny >= 3;
      izolacePristresku = materialy.length ? materialy.reduce((p, q) => p + q, 0) / materialy.length : 0;
      const zimaPocasi = 2 * silaSnehu + 6 * silaVanice;           // sněžení −2 °C, vánice −8 °C (v přístřešku jen trochu)
      t -= vPristresku ? zimaPocasi * 0.2 : zimaPocasi;
      if (strecha >= 4 && steny >= 3) t = Math.max(t, 8);       // jeskyně: stálých 8 °C
      else if (vPristresku) t += 4 + 10 * izolacePristresku;   // dřevěný dům +14 °C, kamenný asi +8 °C
      let ohen = 0;
      for (let dx = -5; dx <= 5; dx++) for (let dy = -2; dy <= 3; dy++) for (let dz = -5; dz <= 5; dz++) {
        const id = get(x + dx, y + dy, z + dz);
        if (id === OHEN_HORI || id === OHEN) ohen = Math.max(ohen, 26 * (1 - Math.hypot(dx, dy, dz) / 6));
      }
      t += ohen * (vPristresku ? 1 + 0.6 * izolacePristresku : 1);   // teplo od ohně se v dobře izolovaném domě udrží
      for (const id of Object.values(nasobe)) if (id) t += (HREJE[id] || 0) * (1 - 0.6 * (statek.mokro || 0));   // oblečení hřeje, promoklé méně
      if (get(x, Math.floor(H.pos.y + 0.4), z) === VODA) t -= 10;
      return t;
    }
    // teplota venku pod širým nebem (na ní závisí, jestli voda zamrzá)
    function teplotaVenku() {
      const frac = posledniJas > 0 ? Math.max(0, Math.min(1, (posledniJas - 0.32) / 0.68)) : 1;
      const [den, noc] = zakladTeploty();
      return noc + (den - noc) * frac - 2 * silaSnehu - 6 * silaVanice;
    }
    function aktualizujTeplo(dt) {
      if (!maxTepla() || rezim !== 'uvnitr') return;
      kontrolaTepla -= dt;
      if (kontrolaTepla <= 0) { kontrolaTepla = 0.5; teplotaPocit = spocitejTeplotu(); if (vPristresku) statek.pristresek = 1; }
      if (teplotaPocit < 10) teplo = Math.max(0, teplo - dt * pravidla().zima * (10 - teplotaPocit) / 360);
      else teplo = Math.min(10, teplo + dt * (teplotaPocit - 10) / 40);
      if (teplo <= 0 && maxZivotu() && cas > dalsiZima) { dalsiZima = cas + 10; zran(1, 'Mrzneš! Rozdělej oheň, schovej se nebo se obleč.'); }
      const c = Math.ceil(teplo);
      if (c !== posledniTeplo) { posledniTeplo = c; kresliHlavicku(); }
    }
    // ---------- počasí: jasno, sněžení, vánice ----------
    //  Mění se každé 2,5 minuty podle času a semínka světa, takže ve společném světě
    //  mají všichni stejné. Učitel ho může nastavit (stav/pocasi). Sněží jen v Přežití.
    //  Při sněžení napadá sníh, v mrazu zamrzá voda (od břehu), v teple led a sníh tají.
    const USEK_POCASI = 150000;
    // pravděpodobnost [jasno, sněžení] (zbytek je vánice) podle doby a ročního období
    const SANCE_POCASI = { ledova: { jaro: [0.45, 0.85], leto: [0.8, 1], podzim: [0.45, 0.85], zima: [0.3, 0.7] },
      potom: { jaro: [0.85, 1], leto: [1, 1], podzim: [0.85, 1], zima: [0.45, 0.85] } };
    function pocasiUseku(n) {
      const h = hash(n, 17, seed), [a, b] = SANCE_POCASI[dobaLedova() ? 'ledova' : 'potom'][obdobiTed()];
      return h < a ? 'jasno' : h < b ? 'snezi' : 'vanice';
    }
    // když je teplo (přes den nad 4 °C), padá místo sněhu déšť a místo vánice je bouřka
    const pocasiTed = () => {
      if (hra !== 'preziti') return 'jasno';
      const t = sit?.pocasiUcitele?.() || pocasiUseku(Math.floor(Date.now() / USEK_POCASI));
      if (zakladTeploty()[0] > 4 && (t === 'snezi' || t === 'vanice')) return t === 'snezi' ? 'dest' : 'bourka';
      return t;
    };
    let prsi = false;
    // duha: po dešti, když svítí slunce – stojíš zády ke slunci a kapky lámou světlo na barvy
    let duha = null, duhaDo = 0;
    function ukazDuhu() {
      if (duha) { mapa.remove(duha); duha.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
      duha = new THREE.Group();
      ['#ff3b30', '#ff9500', '#ffd60a', '#34c759', '#0a84ff', '#5e5ce6', '#bf5af2'].forEach((c, i) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(70 - i * 1.6, 0.8, 4, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
        duha.add(m);
      });
      const sx = slunce.position.x, sz = slunce.position.z, d = Math.hypot(sx, sz) || 1;
      duha.position.set(H.pos.x - sx / d * 110, 0, H.pos.z - sz / d * 110);      // naproti slunci
      duha.rotation.y = Math.atan2(sx, sz);
      mapa.add(duha); duhaDo = cas + 45;
      ukazZpravu('Duha! Je vždycky naproti slunci. Kapky deště lámou sluneční světlo a rozloží ho na barvy – jako hranol.', true);
    }
    let silaSnehu = 0, silaVanice = 0, varovanoUsek = -1, posledniPocasi = '', dalsiPocasi = 0, dalsiPadani = 0, dalsiMraz = 0, dalsiVitr = 0;
    // vločky: body kolem hráče (souřadnice světa); dopadnou na nejvyšší blok sloupce, takže střecha je zastaví
    const VLOCEK = 2400;
    const polohyVlocek = new Float32Array(VLOCEK * 3), dnoVlocek = new Float32Array(VLOCEK);
    const geoVlocek = new THREE.BufferGeometry();
    geoVlocek.setAttribute('position', new THREE.BufferAttribute(polohyVlocek, 3));
    const texVlocky = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
      const g = x.createRadialGradient(8, 8, 0, 8, 8, 8); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 16, 16); return new THREE.CanvasTexture(c);
    })();
    const vlocky = new THREE.Points(geoVlocek, new THREE.PointsMaterial({ map: texVlocky, size: 0.16, transparent: true, depthWrite: false, opacity: 0.95, fog: false }));
    vlocky.frustumCulled = false; vlocky.visible = false; mapa.add(vlocky);
    let vlockyPripraveny = false;
    const vrchSloupce = (x, z) => { for (let y = NY - 1; y >= 0; y--) if (get(x, y, z)) return y + 1; return 0; };
    function novaVlocka(i, kdekoli) {
      const R = renderer.xr.isPresenting ? 11 : 16;
      const x = H.pos.x + (Math.random() * 2 - 1) * R, z = H.pos.z + (Math.random() * 2 - 1) * R;
      polohyVlocek[i * 3] = x; polohyVlocek[i * 3 + 2] = z;
      polohyVlocek[i * 3 + 1] = H.pos.y + (kdekoli ? Math.random() * 14 - 3 : 6 + Math.random() * 6);
      dnoVlocek[i] = vrchSloupce(Math.floor(x), Math.floor(z));
    }
    const SEDA = new THREE.Color(0xc4ccd4), sedaTed = new THREE.Color();
    const NA_SNIH = new Set([TRAVA, HLINA, KAMEN, PISEK, SNIH_TRAVA, CIHLY, PRKNA, KMEN, LISTI, LED, SNIH_BLOK, PODLOZI]);
    function blizkoOhne(x, y, z, r) {
      for (let dx = -r; dx <= r; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -r; dz <= r; dz++) {
        const id = get(x + dx, y + dy, z + dz); if (id === OHEN_HORI || id === OHEN) return true;
      }
      return false;
    }
    function aktualizujPocasi(dt) {
      const uvnitrSveta = rezim === 'uvnitr', hraju = uvnitrSveta && hra === 'preziti';
      // 1) jaké je počasí (1× za sekundu) a varování před vánicí
      if (cas > dalsiPocasi) {
        dalsiPocasi = cas + 1;
        const typ = pocasiTed();
        if (typ !== posledniPocasi) {
          if (posledniPocasi && hraju) {
            if (typ === 'vanice') ukazZpravu('Vánice! Hustě sněží a mrzne. Schovej se do přístřešku k ohni!', false);
            else if (typ === 'dest') ukazZpravu('Prší. Obilí roste rychleji, ale oheň pod širým nebem může zhasnout. Nezmokni!', true);
            else if (typ === 'bourka') ukazZpravu('Bouřka! Schovej se do domu. Blesk může zapálit stromy i dřevo.', false);
            else if (posledniPocasi === 'vanice') ukazZpravu('Vánice skončila.', true);
            else if (typ === 'snezi') ukazZpravu('Začalo sněžit. Venku je chladněji.', true);
          }
          posledniPocasi = typ;
        }
        const n = Math.floor(Date.now() / USEK_POCASI);
        if (hraju && !sit?.pocasiUcitele?.() && typ !== 'vanice' && varovanoUsek !== n && pocasiUseku(n + 1) === 'vanice' && (n + 1) * USEK_POCASI - Date.now() < 35000) {
          varovanoUsek = n; ukazZpravu('Blíží se vánice! Za chvíli bude hustě sněžit a mrznout. Běž do přístřešku k ohni.', false);
        }
      }
      const typ = posledniPocasi || 'jasno';
      const prselo = prsi;
      prsi = typ === 'dest' || typ === 'bourka';
      if (prselo && !prsi && !jeNoc() && rezim === 'uvnitr') ukazDuhu();
      silaSnehu += ((typ === 'jasno' ? 0 : 1) - silaSnehu) * Math.min(1, dt * 0.25);
      silaVanice += ((typ === 'vanice' ? 1 : 0) - silaVanice) * Math.min(1, dt * 0.25);
      // 2) vločky
      const vr = renderer.xr.isPresenting;
      const kolik = uvnitrSveta ? Math.floor(VLOCEK * (vr ? 0.35 : 1) * Math.min(1, silaSnehu * (0.5 + 0.5 * silaVanice) * 1.2)) : 0;
      vlocky.visible = kolik > 10;
      if (vlocky.visible) {
        if (!vlockyPripraveny) { for (let i = 0; i < VLOCEK; i++) novaVlocka(i, true); vlockyPripraveny = true; }
        const R = vr ? 11 : 16, pad = prsi ? 9 : 1.3 + silaVanice * 1.8, vitr = prsi ? (typ === 'bourka' ? 3 : 0.8) : 0.4 + silaVanice * 7;
        for (let i = 0; i < kolik; i++) {
          const o = i * 3;
          polohyVlocek[o] += (vitr * -Math.sin(vitrSmer) * 1.4 + Math.sin(cas * 1.3 + i) * 0.4) * dt;
          polohyVlocek[o + 2] += vitr * Math.cos(vitrSmer) * 1.4 * dt;
          polohyVlocek[o + 1] -= pad * (0.8 + (i % 7) * 0.06) * dt;
          polohyVlocek[o + 2] += Math.cos(cas * 0.9 + i * 0.7) * 0.35 * dt;
          let preletela = false;                                // vítr ji odnesl z okolí → přiletí z druhé strany
          for (const j of [0, 2]) {
            const d = polohyVlocek[o + j] - (j ? H.pos.z : H.pos.x);
            if (d > R) { polohyVlocek[o + j] -= 2 * R; preletela = true; } else if (d < -R) { polohyVlocek[o + j] += 2 * R; preletela = true; }
          }
          if (polohyVlocek[o + 1] < dnoVlocek[i] || Math.abs(polohyVlocek[o + 1] - H.pos.y) > 18) novaVlocka(i, Math.abs(polohyVlocek[o + 1] - H.pos.y) > 18);
          else if (preletela || (i + Math.floor(cas * 10)) % 40 === 0) dnoVlocek[i] = vrchSloupce(Math.floor(polohyVlocek[o]), Math.floor(polohyVlocek[o + 2]));   // vločka je nad jiným sloupcem
        }
        geoVlocek.setDrawRange(0, kolik);
        geoVlocek.attributes.position.needsUpdate = true;
        if (prsi) { vlocky.material.color.setRGB(0.55, 0.68, 0.85).multiplyScalar(Math.max(0.5, posledniJas)); vlocky.material.size = 0.07; }
        else { vlocky.material.color.setScalar(Math.max(0.45, posledniJas)); vlocky.material.size = 0.16; }
      }
      // 3) mlha a zatažené nebe
      if (uvnitrSveta && scene.fog) {
        const sn = silaSnehu, v = silaVanice;
        const dk = Math.min(1, (kvalita().dohled - 8) / 48);              // mlha podle dohledu (nízká kvalita = blíž)
        scene.fog.near = (22 - 8 * sn - 11 * v) * dk; scene.fog.far = (56 - 16 * sn - 26 * v) * dk;
        const rano = Math.max(0, 1 - Math.abs((((denCas + 0.5) % 1) - 0.5) - 0.02) / 0.09), udoli = Math.max(0, Math.min(1, (17 - H.pos.y) / 6));
        const ml = rano * udoli * (0.5 + 0.5 * Math.max(blato, prsi ? 1 : 0.4));   // ráno v údolí: studený vlhký vzduch → mlha
        if (ml > 0.05) {
          scene.fog.near *= 1 - 0.85 * ml; scene.fog.far *= 1 - 0.65 * ml;
          if (ml > 0.4 && !statek.mlha) { statek.mlha = 1; ukazZpravu('Ranní mlha v údolí: v noci studený vzduch stéká dolů a vodní pára v něm zkondenzuje na drobné kapičky. Na kopci je jasno.', true); }
        }
        sedaTed.copy(SEDA).multiplyScalar(Math.max(0.2, posledniJas));
        scene.background.lerp(sedaTed, 0.45 * sn + 0.4 * v);
        scene.fog.color.copy(scene.background);
      }
      // 4) vítr (v přístřešku tišší)
      if (cas > dalsiVitr) { dalsiVitr = cas + 0.25; zvuky.vitr?.(uvnitrSveta ? Math.min(1, silaSnehu * 0.25 + silaVanice * 0.75) * (vPristresku ? 0.35 : 1) : 0); }
      // 5) sníh napadá, voda zamrzá, led taje (ve společném světě to řídí jen jeden hráč)
      if (!hraju || stavbaZamcena || (sit?.jeOnline() && !sit.jsemPestitel())) return;
      if (silaSnehu > 0.4 && !prsi && cas > dalsiPadani) {
        dalsiPadani = cas + (silaVanice > 0.5 ? 1 : 3);
        for (let pokus = 0; pokus < 4; pokus++) {
          const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 14), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 14);
          if (!uvnitr(x, 0, z)) continue;
          const y = vrchSloupce(x, z) - 1, vrch = y >= 0 ? get(x, y, z) : A;
          if (vrch === SNIH_VRSTVA || (vrch === SNIH_VRSTVA2 && (silaVanice > 0.5 || Math.random() < 0.35))) {   // sníh na sněhu: vrstva roste
            if (Math.hypot(x + 0.5 - H.pos.x, z + 0.5 - H.pos.z) < 1.5 || blizkoOhne(x, y, z, 3)) continue;
            nastavBlok(x, y, z, vrch === SNIH_VRSTVA ? SNIH_VRSTVA2 : SNIH_VRSTVA3); break;
          }
          if (y < 0 || y >= NY - 1 || !NA_SNIH.has(vrch)) continue;
          if (Math.hypot(x + 0.5 - H.pos.x, z + 0.5 - H.pos.z) < 1.5 || blizkoOhne(x, y + 1, z, 3)) continue;
          nastavBlok(x, y + 1, z, SNIH_VRSTVA); break;
        }
      }
      if (cas > dalsiMraz) {
        const venku = teplotaVenku();
        dalsiMraz = cas + (silaVanice > 0.5 ? 0.3 : 0.9);
        for (let pokus = 0; pokus < 8; pokus++) {
          const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 18), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 18);
          if (!uvnitr(x, 0, z)) continue;
          const y = vrchSloupce(x, z) - 1, id = y >= 0 ? get(x, y, z) : A;
          if (venku < -5 && id === VODA) {                   // mráz: hladina zamrzá nejdřív u břehu
            const breh = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = get(x + a, y, z + b); return n && n !== VODA; });
            if (Math.random() < (breh ? 0.9 : 0.12) && !blizkoOhne(x, y, z, 3)) { nastavBlok(x, y, z, LED_TENKY); break; }   // nejdřív tenký led
          } else if (venku < -10 && id === LED_TENKY && Math.random() < 0.3) { nastavBlok(x, y, z, LED); break;          // ve velkém mrazu zesílí
          } else if (venku > 2 && (id === LED || id === LED_TENKY || jeSnih(id)) && Math.random() < 0.5) {   // teplo: led a sníh tají (sníh po vrstvách)
            nastavBlok(x, y, z, id === LED || id === LED_TENKY ? (get(x, y - 1, z) === VODA || id === LED_TENKY ? VODA : A) : id === SNIH_VRSTVA3 ? SNIH_VRSTVA2 : id === SNIH_VRSTVA2 ? SNIH_VRSTVA : A);
            if (id !== LED && id !== SNIH_VRSTVA && Math.random() < 0.5) { const y2 = vrchSloupce(x, z); if (!get(x, y2, z) && y2 < NY) tajiSnih(x, y2, z); }
            break;
          }
        }
      }
    }

    // ---------- sáně: táhnou se za hráčem a vezou věci ----------
    //  Data jsou v mapě truhly pod klíčem „sane,<id>“: { _sane: { x, y, z, r, t: kdo táhne }, …věci }.
    //  Ve společném světě se posílají jako truhly (kostkov-sit.js), takže je vidí všichni.
    const KAPACITA_SANI = 9;
    const saneModely = new Map();                      // klíč → { g, cil, r, lano }
    const mojeId = () => (sit?.jeOnline() ? sit.mojeUid?.() || 'ja' : 'ja');
    let tahnu = null, dalsiPosilaniSani = 0;
    const jeSane = (k) => k.startsWith('sane,');
    const tahnuSane = () => !!tahnu && truhly.has(tahnu);
    const BARVY_SANI = [0x8a5a30, 0xe8e0d0, 0x6a4a2a, 0x3a2a1c];
    const matSane = BARVY_SANI.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    const geoKrabice = new THREE.BoxGeometry(1, 1, 1);
    const geoKolaVozu = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 10);
    function modelSani(druh) {
      const g = new THREE.Group();
      const dil = (m, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(geoKrabice, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); g.add(b); return b; };
      if (druh === VUZ) {                                                  // vůz: korba na čtyřech kolech
        dil(matSane[0], 1.0, 0.1, 1.6, 0, 0.45, 0);
        for (const x of [-0.5, 0.5]) dil(matSane[2], 0.06, 0.3, 1.6, x, 0.62, 0);
        for (const z of [-0.8, 0.8]) dil(matSane[2], 1.0, 0.3, 0.06, 0, 0.62, z);
        for (const x of [-0.56, 0.56]) for (const z of [-0.55, 0.55]) { const k = new THREE.Mesh(geoKolaVozu, matSane[3]); k.rotation.z = Math.PI / 2; k.position.set(x, 0.32, z); g.add(k); }
        dil(matSane[3], 0.05, 0.05, 0.8, 0, 0.4, 1.15);
        dil(matSane[2], 0.8, 0.35, 1.2, 0, 0.75, 0).name = 'naklad';
        return g;
      }
      dil(matSane[0], 0.8, 0.08, 1.3, 0, 0.25, 0);                                       // ložná plocha z prken
      for (const x of [-0.33, 0.33]) { dil(matSane[1], 0.07, 0.07, 1.5, x, 0.04, 0); dil(matSane[1], 0.07, 0.22, 0.07, x, 0.14, 0.74); }   // kostěné skluznice se zvednutou špičkou
      for (const z of [-0.45, 0.45]) for (const x of [-0.33, 0.33]) dil(matSane[0], 0.06, 0.18, 0.06, x, 0.14, z);   // sloupky
      dil(matSane[3], 0.5, 0.03, 0.03, 0, 0.26, 0.72);                                   // příčka na řemen
      dil(matSane[2], 0.6, 0.3, 0.9, 0, 0.44, -0.05).name = 'naklad';
      return g;
    }
    // výška povrchu pod saněmi (sníh, led i voda – saně po vodě plavou)
    function vyskaZeme(x, z, y0) {
      const bx = Math.floor(x), bz = Math.floor(z);
      for (let y = Math.min(NY - 1, Math.floor(y0) + 2); y >= 0; y--) {
        const id = get(bx, y, bz);
        if (id && !BL[id]?.kytka) return y + (BL[id]?.vyska ?? 1);
      }
      return 0;
    }
    const posliSane = (k) => { sit?.posliTruhlu?.(k, truhly.get(k) || null); uloz(); };
    function postavSane(x, y, z, druh = SANE) {
      const k = 'sane,' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      truhly.set(k, { _sane: { x, y: vyskaZeme(x, z, y), z, r: pc.yaw + Math.PI, t: null, druh } });
      pridej(druh, -1); statek.sane = 1; aktualizujVyber(); machni(); zvuky.polozeni?.('drevo');
      posliSane(k); prekresli();
      ukazZpravu((druh === VUZ ? 'Vůz stojí. ' : 'Sáně stojí. ') + 'Pravým tlačítkem nalož věci, klávesou G (ve VR v Batohu) připřáhneš.', true);
    }
    function nejblizsiSane(r) {
      let nej = null, d = r;
      for (const [k, m] of saneModely) { const v = Math.hypot(m.cil.x - H.pos.x, m.cil.z - H.pos.z); if (v <= d) { d = v; nej = k; } }
      return nej;
    }
    const boxSani = new THREE.Box3(), bodSani = new THREE.Vector3();
    function saneNaPaprsku(ray, max) {
      let nej = null, d = max;
      for (const [k, m] of saneModely) {
        boxSani.setFromObject(m.g);
        if (!ray.intersectBox(boxSani, bodSani)) continue;
        const v = bodSani.distanceTo(ray.origin);
        if (v <= d) { d = v; nej = k; }
      }
      return nej;
    }
    function prepniTah(k) {
      const o = truhly.get(k); if (!o?._sane) return;
      if (tahnu === k) { tahnu = null; o._sane.t = null; o._sane.vx = (H.vel.x || 0); o._sane.vz = (H.vel.z || 0); posliSane(k); ukazZpravu('Sáně jsi odpřáhl(a). Na ledu ještě kus dojedou – mají hybnost.', true); return; }
      if (o._sane.t && o._sane.t !== mojeId() && spoluhraci.has(o._sane.t)) { ukazZpravu('Tyhle sáně už táhne někdo jiný.', false); return; }
      if (tahnu) { const p = truhly.get(tahnu); if (p?._sane) { p._sane.t = null; posliSane(tahnu); } }
      tahnu = k; o._sane.t = mojeId(); posliSane(k);
      ukazZpravu('Táhneš sáně! Po sněhu a ledu jedou lehce, po trávě ztěžka. G = odpřáhnout.', true);
    }
    function slozSane(k) {
      const o = truhly.get(k); if (!o) return;
      if (Object.entries(o).some(([, n]) => typeof n === 'number' && n > 0)) { ukazZpravu('Nejdřív ze saní vylož všechny věci.', false); return; }
      const druh = o._sane?.druh || SANE;
      if (!vejdeSe(druh, 1)) { ukazZpravu('Batoh je plný.', false); return; }
      if (tahnu === k) tahnu = null;
      truhly.delete(k); sit?.posliTruhlu?.(k, null);
      pridej(druh, 1); aktualizujVyber(); prekresli(); uloz();
      ukazZpravu('Sáně jsou složené v batohu.', true);
    }
    function otevriSane(k) {
      const vuz = truhly.get(k)?._sane?.druh === VUZ;
      otevriUloziste(k, { nazev: vuz ? 'Vůz' : 'Sáně', kapacita: vuz ? 18 : KAPACITA_SANI,
        popis: 'Na saních vozíš dřevo a zásoby (9 hromádek). Klávesa G je připřáhne a pojedou za tebou.',
        akce: () => [
          { text: tahnu === k ? 'Odpřáhnout sáně (G)' : 'Připřáhnout sáně (G)', pri: () => prepniTah(k) },
          { text: 'Složit sáně do batohu', pri: () => slozSane(k) },
        ] });
    }
    // jak rychle se jde: brusle na ledu zrychlí, mimo led zpomalí; sáně mimo sníh brzdí; vánice fouká proti
    function nasobekChuze() {
      if (letani || hra !== 'preziti' || rezim !== 'uvnitr') return 1;
      if (maBonus('rychlik')) return 1.3 * nasobekChuzeZaklad();
      return nasobekChuzeZaklad();
    }
    let schodSani = 0, zpravaSchodu = 0;
    function nasobekChuzeZaklad() {
      const kVahy = nasobekVahy();
      if (tahnuSane() && schodSani > cas) {
        if (cas > zpravaSchodu) { zpravaSchodu = cas + 20; ukazZpravu('Do schodu se náklad táhne ztěžka. Postav rampu z půlbloků – po šikmé ploše stačí menší síla.', false); }
        return 0.45 * kVahy * nasobekChuzeZaklad2();
      }
      return kVahy * nasobekChuzeZaklad2();
    }
    function nasobekChuzeZaklad2() {
      const x = Math.floor(H.pos.x), z = Math.floor(H.pos.z);
      const pod = get(x, Math.floor(H.pos.y - 0.05), z), uNohou = get(x, Math.floor(H.pos.y + 0.05), z);
      const zasnezeno = jeLed(pod) || pod === SNIH_TRAVA || pod === SNIH_BLOK || jeSnih(uNohou);
      let k = 1;
      if (uNohou === SNIH_VRSTVA3) k *= 0.65; else if (uNohou === SNIH_VRSTVA2) k *= 0.85;   // v hlubokém sněhu se brodíš
      if (nasobe.brusle === BRUSLE) k *= jeLed(pod) ? 2.2 : 0.55;
      if (tahnuSane()) {
        const vuz = truhly.get(tahnu)?._sane?.druh === VUZ;
        if (vuz ? zasnezeno : !zasnezeno) k *= vuz ? 0.75 : 0.6;   // sáně jedou po sněhu, vůz po zemi (ve sněhu vázne)
      }
      if (silaVanice > 0.3 && !vPristresku) k *= 1 - 0.25 * silaVanice;
      if (blato > 0.2 && [HLINA, HLINA_PUL, POLE].includes(pod) && !jeSnih(uNohou)) {        // rozbahněná hlína
        k *= 1 - 0.4 * blato;
        if (tahnuSane() && truhly.get(tahnu)?._sane?.druh === VUZ) k *= 0.6;               // vůz se v blátě boří
        if (!statek.blato && blato > 0.5) { statek.blato = 1; ukazZpravu('Po dešti je hlína rozbahněná – boříš se a jde se pomalu. Po trávě nebo dlážděné cestě to jde líp.', true); }
      }
      return k;
    }
    function aktualizujSane(dt) {
      for (const [k, o] of truhly) {
        if (!jeSane(k) || !o?._sane) continue;
        let m = saneModely.get(k);
        if (!m) {
          m = { g: modelSani(o._sane.druh), cil: new THREE.Vector3(o._sane.x, o._sane.y, o._sane.z), r: o._sane.r || 0, lano: null };
          m.g.position.copy(m.cil); m.g.rotation.y = m.r; mapa.add(m.g); saneModely.set(k, m);
        }
        if (k !== tahnu) {
          m.cil.set(o._sane.x, o._sane.y, o._sane.z); m.r = o._sane.r || 0;
          const yz = vyskaZeme(m.cil.x, m.cil.z, m.cil.y + 0.5);              // zem pod saněmi zmizela → klesnou (nelevitují)
          if (yz < m.cil.y - 0.05) { m.cil.y = yz; o._sane.y = yz; }
        }
        m.g.getObjectByName('naklad').visible = Object.values(o).some((n) => typeof n === 'number' && n > 0);
      }
      for (const [k, m] of saneModely) if (!truhly.has(k)) {
        mapa.remove(m.g); if (m.lano) { mapa.remove(m.lano); m.lano.geometry.dispose(); m.lano.material.dispose(); }
        saneModely.delete(k); if (tahnu === k) tahnu = null;
      }
      // tažené saně jdou za mnou na laně dlouhém 2 bloky
      if (tahnu && rezim === 'uvnitr') {
        const o = truhly.get(tahnu), m = saneModely.get(tahnu);
        if (o?._sane && m) {
          if (o._sane.t && o._sane.t !== mojeId()) tahnu = null;                  // převzal je někdo jiný
          else {
            const dx = H.pos.x - m.cil.x, dz = H.pos.z - m.cil.z, d = Math.hypot(dx, dz);
            if (d > 8) { const k = tahnu; tahnu = null; o._sane.t = null; posliSane(k); ukazZpravu('Lano se vysmeklo – sáně zůstaly stát.', false); }
            else {
              if (d > 2) { m.cil.x += dx / d * (d - 2); m.cil.z += dz / d * (d - 2); }
              if (d > 0.3) m.r = Math.atan2(dx, dz);
              const predY = m.cil.y;
              m.cil.y = vyskaZeme(m.cil.x, m.cil.z, Math.max(m.cil.y, H.pos.y));
              if (m.cil.y - predY > 0.6) schodSani = cas + 0.8;              // celý blok nahoru = schod (půlblok je rampa)
              const s = o._sane, pohnul = Math.abs(s.x - m.cil.x) + Math.abs(s.z - m.cil.z) + Math.abs(s.y - m.cil.y) > 0.05;
              s.x = +m.cil.x.toFixed(2); s.y = +m.cil.y.toFixed(2); s.z = +m.cil.z.toFixed(2); s.r = +m.r.toFixed(2); s.t = mojeId();
              if (pohnul && cas > dalsiPosilaniSani) { dalsiPosilaniSani = cas + 0.3; posliSane(tahnu); }
            }
          }
        }
      }
      for (const [k, m] of saneModely) {
        m.g.position.lerp(m.cil, Math.min(1, dt * (k === tahnu ? 20 : 8)));
        let d = m.r - m.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.g.rotation.y += d * Math.min(1, dt * 8);
        const jas = Math.max(0.3, posledniJas);
        matSane.forEach((mt, i) => mt.color.setHex(BARVY_SANI[i]).multiplyScalar(jas));
        // lano k tomu, kdo táhne
        const t = truhly.get(k)?._sane?.t;
        const kam = k === tahnu ? H.pos : t && spoluhraci.get(t)?.g?.position;
        if (kam) {
          if (!m.lano) { m.lano = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x5a3a1c })); m.lano.frustumCulled = false; mapa.add(m.lano); }
          const pos = m.lano.geometry.attributes.position;
          pos.setXYZ(0, m.g.position.x + Math.sin(m.g.rotation.y) * 0.72, m.g.position.y + 0.26, m.g.position.z + Math.cos(m.g.rotation.y) * 0.72);
          pos.setXYZ(1, kam.x, kam.y + 0.9, kam.z); pos.needsUpdate = true;
          m.lano.visible = true;
        } else if (m.lano) m.lano.visible = false;
      }
    }

    // ---------- roční období ----------
    //  Jaro, léto, podzim, zima po 10 minutách (rok ≈ jedna vyučovací hodina), podle času a semínka
    //  světa – ve společném světě všem stejně; učitel ho může nastavit (stav/obdobi).
    //  Mění teplotu, počasí, růst obilí, ovoce a barvu listí a trávy.
    function obdobiTed() { return sit?.obdobiUcitele?.() || OBDOBI[Math.floor(Date.now() / DELKA_OBDOBI + hash(3, 5, seed) * 4) % 4]; }
    function zakladTeploty() {                             // [den, noc] °C pod širým nebem
      const [den, noc] = dobaLedova() ? [-4, -14] : [16, 6], posun = POSUN_TEPLOTY[obdobiTed()][dobaLedova() ? 0 : 1];
      return [den + posun, noc + posun];
    }
    let posledniObdobi = '', dalsiObdobi = 0;
    const BARVY_OBDOBI = {                                 // tráva, listí (dvě barvy)
      jaro: [[112, 178, 72], [86, 158, 64], [120, 186, 80]], leto: [[96, 156, 64], [62, 118, 50], [74, 138, 58]],
      podzim: [[150, 148, 62], [196, 120, 40], [170, 70, 30]], zima: [[112, 122, 84], [70, 92, 62], [92, 84, 60]],
    };
    function obarviObdobi(o) {
      const [trava, l1, l2] = BARVY_OBDOBI[o];
      const rgb = (c, v, k) => 'rgb(' + c.map((x) => Math.round(Math.min(255, x * (1 - k / 2 + k * v)))).join(',') + ')';
      const px = (fn) => { const a = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) a.push(fn(x, y)); return a; };
      kresliDlazdici(0, px((x, y) => rgb(trava, hash(x, y, 11), 0.3)));
      kresliDlazdici(1, px((x, y) => (y < 3 || (y === 3 && hash(x, 1, 5) < .6) || (y === 4 && hash(x, 2, 5) < .25)) ? rgb(trava, hash(x, y, 12), 0.3) : rgb([126, 90, 60], hash(x, y, 13), 0.3)));
      kresliDlazdici(7, px((x, y) => { const v = hash(x, y, 18); return v < 0.12 ? 'rgb(36,50,30)' : rgb(hash(x >> 1, y >> 1, 19) < 0.5 ? l1 : l2, v, 0.35); }));
      for (const id of [TRAVA, LISTI]) { ikony.delete(id); platnaIkon.delete(id); }
      if (tex) tex.needsUpdate = true;
    }
    function aktualizujObdobi() {
      if (cas < dalsiObdobi) return;
      dalsiObdobi = cas + 2;
      const o = obdobiTed();
      if (o === posledniObdobi) return;
      const prvni = !posledniObdobi;
      posledniObdobi = o; obarviObdobi(o);
      if (prvni || hra !== 'preziti' || rezim !== 'uvnitr') return;
      ukazZpravu({ jaro: 'Jaro! Taje sníh, příroda se probouzí. Je čas sít.', leto: 'Léto! Je teplo, obilí rychle roste a ovoce zraje.',
        podzim: 'Podzim! Sklízej a chystej zásoby jídla a dřeva na zimu.', zima: 'Zima! Mrzne, voda zamrzá a obilí neroste. Snad máš zásoby.' }[o], o !== 'zima');
    }

    // ---------- jídlo se kazí ----------
    //  Syrové maso a ryby v teple rychle zkazí, pečené pomaleji. Zmrzlé vydrží (zima, sníh, sklep).
    //  Uzené maso a ryby se nekazí. Zkažené jídlo udělá zle, ale hodí se jako návnada na ryby.
    let dalsiKazeni = 0;
    const rychlostKazeni = (t) => (t < 0 ? 0.05 : t < 8 ? 0.35 : 1);
    function zkazit(pocetKusu, druh, t) { let n = 0; for (let i = 0; i < pocetKusu; i++) if (Math.random() < 0.05 * KAZI_SE[druh] * rychlostKazeni(t)) n++; return n; }
    function teplotaTruhly(k, venku) {
      if (jeSane(k)) return venku;
      const [x, y, z] = k.split(',').map(Number);
      const nad = vrchSloupce(x, z) - 1 - y;                // kolik bloků je nad truhlou
      if (nad >= 4) return 5;                                // sklep pod zemí: stálý chlad
      if (nad > 0) return venku + 8;                         // pod střechou je tepleji
      return venku;
    }
    function aktualizujKazeni() {
      if (cas < dalsiKazeni || hra !== 'preziti') return;
      dalsiKazeni = cas + 30;
      const venku = teplotaVenku();
      const vBatohu = vPristresku ? venku + 10 : venku;
      const zkazene = [];
      for (const id of Object.keys(KAZI_SE)) {
        const n = pocet(id) ? zkazit(pocet(id), id, vBatohu) : 0;
        if (!n) continue;
        pridej(id, -n); const dal = pridej(ZKAZENE, n);
        if (dal < n) pustPredmet(ZKAZENE, n - dal, H.pos.x, H.pos.y + 1, H.pos.z, 0.3);
        zkazene.push(n + '× ' + nazevPredmetu(id).toLowerCase());
      }
      // polena v hranici schnou: pod střechou vždy, venku jen když neprší
      for (const [k, obsah] of truhly) {
        if (!obsah?.poleno || k.includes('_') || !/^-?\d+,-?\d+,-?\d+$/.test(k)) continue;
        const [x, y, z] = k.split(',').map(Number);
        if (get(x, y, z) !== HRANICE) continue;
        const kryto = vrchSloupce(x, z) - 1 > y;
        if (!kryto && prsi) continue;
        const n = Math.min(obsah.poleno, Math.random() < (kryto ? 0.5 : 0.3) ? 1 : 0);
        if (!n) continue;
        obsah.poleno -= n; if (!obsah.poleno) delete obsah.poleno;
        obsah.polenoSuche = (obsah.polenoSuche || 0) + n; sit?.posliTruhlu?.(k, obsah);
      }
      if (zkazene.length) {
        aktualizujVyber(); prekresli(); uloz();
        ukazZpravu('Zkazilo se ti: ' + zkazene.join(', ') + '. V teple se jídlo kazí rychle – vyuď ho nebo ho dej do chladu.', false);
      }
      if (sit?.jeOnline() && !sit.jsemPestitel()) return;      // truhly hlídá jen jeden hráč
      for (const [k, obsah] of truhly) {
        let zmena = false;
        for (const id of Object.keys(KAZI_SE)) {
          const n = obsah[id] ? zkazit(obsah[id], id, teplotaTruhly(k, venku)) : 0;
          if (!n) continue;
          obsah[id] -= n; if (!obsah[id]) delete obsah[id];
          obsah[ZKAZENE] = (obsah[ZKAZENE] || 0) + n; zmena = true;
        }
        if (zmena) sit?.posliTruhlu?.(k, obsah);
      }
      uloz();
    }

    // ---------- rybaření ----------
    //  S udicí v ruce klikni pravým na vodu (nebo do díry v ledu). Splávek čeká, až ryba zabere –
    //  pak rychle klikni znovu. Návnada (zkažené jídlo) a díra v ledu ryby přilákají rychleji.
    let rybareni = null;                                   // { x, y, z, zabere, okno, splavek }
    const matSplavku = new THREE.MeshBasicMaterial({ color: 0xe8402a });
    const geoSplavku = new THREE.SphereGeometry(0.09, 8, 6);
    function zrusRybareni() { if (rybareni?.splavek) mapa.remove(rybareni.splavek); rybareni = null; }
    function rybar(ray) {
      if (rybareni) {                                        // druhé kliknutí: zaseknout
        if (rybareni.okno && cas < rybareni.okno) {
          const kolik = Math.random() < 0.2 ? 2 : 1;
          const dal = pridej(RYBA, kolik);
          if (dal < kolik) pustPredmet(RYBA, kolik - dal, H.pos.x, H.pos.y + 1, H.pos.z, 0.3);
          pustUlomky({ x: rybareni.x, y: rybareni.y, z: rybareni.z, id: VODA, n: [0, 1, 0] }, 10, 0.7);
          zvuky.sebrani(); pocitej('ryba'); if (!statek.rybar) zapisKroniky('Chytili jsme první rybu'); statek.rybar = 1;
          const ob = obdobiTed(), druhRyby = ob === 'zima' ? ['štiku', 'Štika je dravec a loví i v zimě pod ledem.'] : ob === 'leto' ? ['kapra', 'Kapr má rád teplou vodu – v létě je nejčilejší.'] : ['pstruha', 'Pstruh žije ve studené čisté vodě, třeba v Punkvě.'];
          ukazZpravu('Chytil(a) jsi ' + (kolik === 2 ? '2 ryby' : druhRyby[0]) + '! ' + druhRyby[1] + ' Syrová ryba se rychle kazí.', true);
          aktualizujVyber(); prekresli(); uloz();
          zrusRybareni(); return;
        }
        ukazZpravu(rybareni.okno ? 'Pozdě, ryba utekla.' : 'Ještě nezabírá. Čekej, až se splávek potopí – pak klikni.', false);
        if (!rybareni.okno) return;
        zrusRybareni(); return;
      }
      const h = trefBlok(ray, true);
      if (!h) return;
      if (h.id === LED) { ukazZpravu('Led je moc tlustý. Vysekej do něj díru krumpáčem a rybař v ní.', false); return; }
      if (h.id !== VODA) { ukazZpravu('S udicí klikni na vodu.', false); return; }
      const podLedem = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => jeLed(get(h.x + a, h.y, h.z + b))).length >= 2;
      let cekani = 5 + Math.random() * 9;
      if (podLedem) cekani *= 0.7;
      cekani *= { jaro: 0.8, leto: 1, podzim: 0.8, zima: 1.5 }[obdobiTed()];   // na jaře a na podzim ryby berou nejlíp                           // pod ledem se ryby shlukují u díry (je tam vzduch a světlo)
      let navnada = '';
      if (pocet(ZKAZENE) > 0) { pridej(ZKAZENE, -1); cekani *= 0.5; navnada = ' Návnadu (zkažené jídlo) jsi nastražil(a) na háček.'; aktualizujVyber(); }
      const splavek = new THREE.Mesh(geoSplavku, matSplavku);
      splavek.position.set(h.x + 0.5, h.y + 0.95, h.z + 0.5); mapa.add(splavek);
      rybareni = { x: h.x, y: h.y, z: h.z, zabere: cas + cekani, okno: 0, splavek, odX: H.pos.x, odZ: H.pos.z };
      machni(); zvuky.polozeni?.('voda');
      ukazZpravu('Nahodil(a) jsi udici. Čekej, až se splávek potopí – pak rychle klikni pravým.' + navnada + (podLedem ? ' Pod ledem ryby zabírají rychleji.' : ''), true);
    }
    function aktualizujRybareni() {
      const r = rybareni; if (!r) return;
      if (drzim() !== UDICE || Math.hypot(H.pos.x - r.odX, H.pos.z - r.odZ) > 4 || rezim !== 'uvnitr' || get(r.x, r.y, r.z) !== VODA) { zrusRybareni(); return; }
      r.splavek.position.y = r.y + 0.95 + Math.sin(cas * 3) * 0.03 - (r.okno && cas < r.okno ? 0.25 : 0);
      if (!r.okno && cas > r.zabere) {
        r.okno = cas + 1.6;
        pustUlomky({ x: r.x, y: r.y, z: r.z, id: VODA, n: [0, 1, 0] }, 6, 0.5); zvuky.klik?.();
        for (let i = 0; i < 2; i++) vibruj(ovladac(i).userData.zdroj?.gamepad, 0.8, 120);
        ukazZpravu('Zabírá! Klikni pravým hned teď!', true);
      } else if (r.okno && cas > r.okno) {                   // nestihl: ryba utekla, čeká se na další
        r.okno = 0; r.zabere = cas + 4 + Math.random() * 8;
        ukazZpravu('Ryba utekla. Čekej na další.', false);
      }
    }

    // ---------- pes: ochočený vlk ----------
    //  Vlka 3× nakrm masem (nebo kostí, zkaženým jídlem). Po objevu „Pes“ se z něj stane tvůj pes:
    //  chodí s tebou, štěká, když se blíží dravec, a medvědi a vlci se ho bojí.
    //  Psa vidí jen jeho majitel (zvířata počítá každý počítač sám).
    function vzorPsa() {
      const vlk = dilna.zvirata.find((z) => z.n === 'Vlk');
      return { ...(vlk || {}), n: 'Pes', hlava: '#b07a48', telo: '#a06a38', nohy: '#6a4424', velikost: 0.75, chovani: 'nasleduje', rychlost: 2.4, zvuk: 'Haf!', rec: '', produkt: '', lovne: false, zvire: true };
    }
    function obnovPsa() {
      if (!statek.pes || hra !== 'preziti') return;
      postavy.pridejPsa(vzorPsa(), H.pos.x + 1.5, H.pos.y + 0.5, H.pos.z + 1.5);
    }
    function krmVlka(r, vRuce) {
      pridej(vRuce, -1); aktualizujVyber(); machni(); zvuky.jidlo();
      statek.krmilVlka = 1;
      if (r.krat >= 3 && znamObjev('pes')) {
        postavy.udelejPsa(r.p, vzorPsa()); statek.pes = 1; zapisKroniky('Ochočili jsme vlka – máme psa!');
        ukazZpravu('Vlk ti věří! Teď je to tvůj pes. Chodí s tebou a štěká, když se blíží dravec.', true);
      } else if (r.krat >= 3) ukazZpravu('Vlk ti věří. Až objevíš ochočení psa (karta objevu), bude tvůj.', true);
      else ukazZpravu('Vlk si vzal jídlo a chvíli neútočí. Krm ho dál (' + r.krat + '/3).', true);
      prekresli(); uloz();
    }

    // ---------- stopy ve sněhu ----------
    //  Zvířata za sebou ve sněhu nechávají stopy. Když na stopu zamíříš, hra řekne, čí je.
    const DRUH_STOPY = { Sob: 'kopyto', Mamut: 'kulata', 'Zajíc': 'zajic', Vlk: 'tlapa', Pes: 'tlapa', 'Medvěd': 'medved' };
    const POPIS_STOPY = {
      kopyto: 'rozdělené kopyto ze dvou půlek – sudokopytník (sob, ovce, prase, kráva)', kulata: 'obří kulatá stopa – mamut',
      zajic: 'dvě dlouhé a dvě malé stopy za sebou – zajíc, který skáče', tlapa: 'tlapka se 4 prsty a drápky – psovitá šelma (vlk, pes)',
      medved: 'velká tlapa s 5 prsty – medvěd! Buď opatrný',
    };
    const texStopy = {};
    for (const druh of Object.keys(POPIS_STOPY)) {
      const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
      x.fillStyle = 'rgba(90,110,140,0.75)';
      const ovl = (cx, cy, rx, ry) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); };
      if (druh === 'kopyto') { ovl(12, 16, 4, 9); ovl(20, 16, 4, 9); }
      else if (druh === 'kulata') ovl(16, 16, 14, 14);
      else if (druh === 'zajic') { ovl(11, 8, 3, 7); ovl(21, 8, 3, 7); ovl(16, 21, 3, 3); ovl(16, 28, 3, 3); }
      else if (druh === 'tlapa') { ovl(16, 20, 6, 6); for (const [a, b] of [[9, 11], [14, 7], [19, 7], [24, 11]]) ovl(a, b, 2.6, 3); }
      else { ovl(16, 21, 9, 8); for (const [a, b] of [[6, 10], [11, 6], [16, 5], [21, 6], [26, 10]]) ovl(a, b, 2.8, 3.2); }
      const t = new THREE.CanvasTexture(c); texStopy[druh] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.9 });
    }
    const geoStopy = new THREE.PlaneGeometry(1, 1);
    const stopy = [];                                      // { m, druh, kdo, kdy }
    function pridejStopu(p) {
      if (rezim !== 'uvnitr' || hra !== 'preziti' || p.pes || Math.hypot(p.x - H.pos.x, p.z - H.pos.z) > 30) return;
      const x = Math.floor(p.x), z = Math.floor(p.z), y = Math.floor(p.y + 0.05);
      const tu = get(x, y, z), pod = get(x, y - 1, z);
      let vyska;
      if (jeSnih(tu)) vyska = y + BL[tu].vyska + 0.01; else if (!tu && (pod === SNIH_TRAVA || pod === SNIH_BLOK)) vyska = y + 0.01; else return;
      const druh = DRUH_STOPY[p.def.n] || 'kopyto', vel = 0.28 * Math.max(0.6, Math.min(2, p.def.velikost || 1));
      let st = stopy.length >= 240 ? stopy.shift() : null;
      if (st) mapa.remove(st.m);
      const m = new THREE.Mesh(geoStopy, texStopy[druh]);
      const bok = (p.leva ? 1 : -1) * 0.14 * (p.def.velikost || 1);
      m.position.set(p.x + Math.cos(p.smer) * bok, vyska, p.z - Math.sin(p.smer) * bok);
      m.rotation.order = 'YXZ'; m.rotation.y = p.smer; m.rotation.x = -Math.PI / 2;
      m.scale.setScalar(vel); m.renderOrder = 2;
      mapa.add(m);
      stopy.push({ m, druh, kdo: p.def.n, kdy: Date.now() });
    }
    let dalsiStopy = 0, posledniStopa = null;
    function aktualizujStopy(dt, h) {
      if (cas < dalsiStopy) return;
      dalsiStopy = cas + 0.3;
      const ted = Date.now();
      while (stopy.length && ted - stopy[0].kdy > 150000) mapa.remove(stopy.shift().m);   // stopy zaváté sněhem
      if (!h || rezim !== 'uvnitr' || hra !== 'preziti') return;
      let nej = null, d = 0.9;
      for (const st of stopy) { const v = Math.hypot(st.m.position.x - (h.x + 0.5), st.m.position.z - (h.z + 0.5)); if (v < d && Math.abs(st.m.position.y - h.y - 1) < 1.2) { d = v; nej = st; } }
      if (!nej || nej === posledniStopa) return;
      posledniStopa = nej;
      const s2 = Math.round((ted - nej.kdy) / 1000);
      ukazZpravu('Stopa: ' + POPIS_STOPY[nej.druh] + '. Je stará ' + s2 + ' s – ' + (s2 < 30 ? 'zvíře je blízko!' : 'zvíře už odešlo dál.'), true);
    }

    // ---------- žízeň a čistá voda ----------
    //  Voda 0–10 (💧) ubývá jako jídlo, v létě rychleji. Pít jde z jezera (může bolet břicho),
    //  z podzemní řeky (voda je přefiltrovaná horninou), sníh (ochladí) nebo převařenou vodu z hrnce.
    const maxVody = () => (hra === 'preziti' ? maxJidla() : 0);
    const vody = () => (statek.voda ?? 10);
    let dalsiZizen = 0, posledniVoda = -1;
    function aktualizujZizen(dt) {
      if (!maxVody() || rezim !== 'uvnitr') return;
      statek.voda = Math.max(0, vody() - dt * pravidla().hlad / 70 * (obdobiTed() === 'leto' ? 1.4 : 1));
      if (statek.voda <= 0 && maxZivotu() && cas > dalsiZizen) { dalsiZizen = cas + 12; zran(1, 'Máš žízeň! Napij se: pravé tlačítko na vodu, nebo převař vodu v hrnci.'); }
      const c = Math.ceil(statek.voda); if (c !== posledniVoda) { posledniVoda = c; kresliHlavicku(); }
    }
    function napij(kolik, zprava) {
      if (vody() >= 9.5) { ukazZpravu('Nemáš žízeň.', false); return false; }
      statek.voda = Math.min(10, vody() + kolik); posledniVoda = -1;
      machni(); zvuky.jidlo(); if (zprava) ukazZpravu(zprava, true); prekresli(); uloz(); return true;
    }
    function napijZVody(h) {
      const podzemni = vrchSloupce(h.x, h.z) - 1 > h.y + 1;          // nad vodou je skála: podzemní řeka
      if (!napij(3, podzemni ? 'Podzemní voda je čistá – prosákla horninou, která ji přefiltrovala.' : null)) return;
      if (!podzemni && Math.random() < 0.25) { zran(1, 'Voda z jezera nebyla čistá – bolí tě břicho. Převař ji v hrnci, nebo pij z podzemní řeky.'); onemocnej('otrava', 'Z nečisté vody máš otravu.'); }
      else if (!podzemni) ukazZpravu('Napil(a) ses. Voda z jezera ale může mít bakterie – bezpečnější je převařená.', true);
    }

    // ---------- loďky: vor a vydlabaný člun ----------
    //  Polož na vodu (pravé tlačítko s vorem v ruce), nastup pravým tlačítkem na loďku,
    //  pluj WASD / páčkou, vystup mezerníkem nebo pravým tlačítkem. G u loďky = vytáhnout do batohu.
    //  Data jsou v mapě truhly pod klíčem „lod,<id>“ (sdílí se jako truhly).
    const lodeModely = new Map();
    let naLodi = null, dalsiPosilaniLodi = 0;
    const RYCHLOST_LODI = { [VOR]: 2.2, [CLUN]: 3.6 };
    const matDreva = [new THREE.MeshBasicMaterial({ color: 0x7a5530 }), new THREE.MeshBasicMaterial({ color: 0x5a3a1c }), new THREE.MeshBasicMaterial({ color: 0x9a6a3a })];
    function modelLode(druh) {
      const g = new THREE.Group();
      const dil = (m, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(geoKrabice, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); g.add(b); };
      if (druh === CLUN) {
        dil(matDreva[0], 0.8, 0.12, 2.2, 0, 0.06, 0);
        for (const x of [-0.36, 0.36]) dil(matDreva[2], 0.08, 0.35, 2.1, x, 0.24, 0);
        for (const z of [-1.06, 1.06]) dil(matDreva[2], 0.8, 0.35, 0.08, 0, 0.24, z);
        dil(matDreva[1], 0.64, 0.02, 1.9, 0, 0.13, 0);
      } else {
        for (const x of [-0.54, -0.18, 0.18, 0.54]) dil(matDreva[x === -0.18 || x === 0.54 ? 0 : 2], 0.34, 0.3, 1.8, x, 0.12, 0);
        for (const z of [-0.6, 0.6]) dil(matDreva[1], 1.5, 0.06, 0.12, 0, 0.29, z);
      }
      return g;
    }
    function polozLod(druh, h) {
      if (get(h.x, h.y + 1, h.z)) { ukazZpravu('Loďku polož na volnou hladinu.', false); return; }
      const k = 'lod,' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      truhly.set(k, { _lod: { x: h.x + 0.5, y: h.y + 0.88, z: h.z + 0.5, r: pc.yaw, druh, t: null } });
      pridej(druh, -1); aktualizujVyber(); machni(); zvuky.polozeni?.('drevo');
      sit?.posliTruhlu?.(k, truhly.get(k)); prekresli(); uloz();
      ukazZpravu('Loďka je na vodě. Klikni na ni pravým a nastup. Mezerník = vystoupit.', true);
    }
    function polozVozidlo(druh, h) {
      if (!h) return;
      if (druh === LOKOMOTIVA && h.id !== KOLEJ) { ukazZpravu('Lokomotivu postav na koleje.', false); return; }
      if (druh === AUTO && (get(h.x, h.y + 1, h.z) || !BL[h.id]?.pevny)) { ukazZpravu('Auto postav na rovnou zem.', false); return; }
      const k = 'lod,' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      const y = druh === LOKOMOTIVA ? h.y + 0.12 : h.y + 1;
      truhly.set(k, { _lod: { x: h.x + 0.5, y, z: h.z + 0.5, r: pc.yaw + Math.PI, druh, t: null } });
      pridej(druh, -1); aktualizujVyber(); machni(); zvuky.polozeni?.('kov');
      sit?.posliTruhlu?.(k, truhly.get(k)); prekresli(); uloz();
      ukazZpravu(nazevPredmetu(druh) + ' stojí. Klikni na ni (něj) pravým a nastup. G = zpět do batohu.', true);
    }
    function lodNaPaprsku(ray, max) {
      let nej = null, d = max;
      for (const [k, m] of lodeModely) {
        boxSani.setFromObject(m.g);
        if (!ray.intersectBox(boxSani, bodSani)) continue;
        const v = bodSani.distanceTo(ray.origin); if (v <= d) { d = v; nej = k; }
      }
      return nej;
    }
    function nastup(k) {
      const o = truhly.get(k)?._lod; if (!o) return;
      if (o.t && o.t !== mojeId() && spoluhraci.has(o.t)) { ukazZpravu('V loďce už někdo sedí.', false); return; }
      naLodi = k; o.t = mojeId(); sit?.posliTruhlu?.(k, truhly.get(k));
      H.pos.set(o.x, o.y + 0.2, o.z); H.vel.set(0, 0, 0); letani = false;
      if (o.druh === AUTO) {
        ukazZpravu('Řídíš auto! WASD = jet, mezerník = vystoupit. Palivo (líh) se bere z batohu.', true);
        if (!statek.auto) { statek.auto = 1; zapisKroniky('Postavili jsme auto! Z doby ledové až k motorům.'); setTimeout(() => ukazZpravu('Gratuluju! Z doby ledové bez ničeho až k autu – tohle je cesta lidstva!', true), 3500); }
      } else if (o.druh === LOKOMOTIVA) {
        ukazZpravu('Jedeš lokomotivou! W = jet ve směru, kam se díváš, S = couvat. Uhlí se bere z batohu. Mezerník = vystoupit.', true);
        if (!statek.vlak) { statek.vlak = 1; zapisKroniky('Poprvé jsme jeli parní lokomotivou'); }
      } else {
        ukazZpravu('Pluješ! WASD (ve VR páčka) = veslovat. Mezerník (páčka nahoru) = vystoupit.', true);
        if (!statek.plul) zapisKroniky('Poprvé jsme pluli po vodě');
      }
      statek.plul = 1;
    }
    function vystup() {
      const k = naLodi; if (!k) return;
      const o = truhly.get(k)?._lod;
      naLodi = null;
      if (o) { o.t = null; sit?.posliTruhlu?.(k, truhly.get(k)); uloz(); }
      // nejbližší břeh, kam se dá stoupnout
      const bx = Math.floor(H.pos.x), bz = Math.floor(H.pos.z);
      for (let r = 1; r <= 4; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        const y = vrchSloupce(bx + dx, bz + dz) - 1, id = get(bx + dx, y, bz + dz);
        if (y < 0 || id === VODA || !id || !pevne(bx + dx, y, bz + dz)) continue;
        H.pos.set(bx + dx + 0.5, y + 1, bz + dz + 0.5); H.vel.set(0, 0, 0); ukazZpravu('Vystoupil(a) jsi na břeh.', true); return;
      }
      H.pos.y += 1.2; ukazZpravu('Vystoupil(a) jsi do vody – plav ke břehu!', false);
    }
    function vytahniLod(k) {
      if (naLodi === k) return;
      const o = truhly.get(k)?._lod; if (!o) return;
      if (o.t && o.t !== mojeId() && spoluhraci.has(o.t)) { ukazZpravu('V loďce někdo sedí.', false); return; }
      if (!vejdeSe(o.druh, 1)) { ukazZpravu('Batoh je plný.', false); return; }
      truhly.delete(k); sit?.posliTruhlu?.(k, null);
      pridej(o.druh, 1); aktualizujVyber(); prekresli(); uloz();
      ukazZpravu(nazevPredmetu(o.druh) + ' je zpátky v batohu.', true);
    }
    const nejblizsiLod = (r) => { let nej = null, d = r; for (const [k, m] of lodeModely) { const v = Math.hypot(m.g.position.x - H.pos.x, m.g.position.z - H.pos.z); if (v <= d) { d = v; nej = k; } } return nej; };
    // plavba: loďka jede jen po hladině; hráč sedí uvnitř
    function plavba(dt) {
      const o = truhly.get(naLodi)?._lod;
      if (!o) { naLodi = null; return; }
      const v = RYCHLOST_LODI[o.druh] || 2.2, delka = Math.hypot(pohyb.x, pohyb.z);
      if (o.druh === AUTO || o.druh === LOKOMOTIVA) jedVozidlem(o, dt);
      else if (delka > 0.01) {
        const nx = o.x + pohyb.x / delka * v * dt * Math.min(1, delka / pravidla().rychlost), nz = o.z + pohyb.z / delka * v * dt * Math.min(1, delka / pravidla().rychlost);
        const sx = Math.floor(nx), sz = Math.floor(nz), y = vrchSloupce(sx, sz) - 1, id = get(sx, y, sz);
        if (id === VODA) {
          const poVetru = (pohyb.x * vitrX() + pohyb.z * vitrZ()) / Math.max(0.01, delka);          // vítr v zádech pomáhá, proti větru brzdí
          const k2 = 1 + 0.5 * poVetru;
          o.x += (nx - o.x) * k2; o.z += (nz - o.z) * k2; o.y = y + 0.88; o.r = Math.atan2(pohyb.x, pohyb.z);
          if (!statek.plachta && poVetru > 0.4) { statek.plachta = 1; ukazZpravu('Vítr fouká do zad a loďka pluje rychleji! Proti větru se vesluje ztěžka.', true); }
        }
        else if (jeLed(id) && cas > (o.ledZprava || 0)) { o.ledZprava = cas + 4; ukazZpravu('Led! Loďka dál nepluje. Vysekej si cestu krumpáčem.', false); }
      }
      H.pos.set(o.x, o.y + 0.2, o.z); H.vel.set(0, 0, 0); H.zem = true;
      if (cas > dalsiPosilaniLodi) { dalsiPosilaniLodi = cas + 0.3; o.t = mojeId(); sit?.posliTruhlu?.(naLodi, truhly.get(naLodi)); uloz(); }
    }
    function aktualizujLode(dt) {
      for (const [k, o] of truhly) {
        if (!k.startsWith('lod,') || !o?._lod) continue;
        let m = lodeModely.get(k);
        if (!m) { m = { g: o._lod.druh === AUTO || o._lod.druh === LOKOMOTIVA ? modelVozidla(o._lod.druh) : modelLode(o._lod.druh) }; m.g.position.set(o._lod.x, o._lod.y, o._lod.z); m.g.rotation.y = o._lod.r || 0; mapa.add(m.g); lodeModely.set(k, m); }
        const L = o._lod, kolebani = L.druh === AUTO || L.druh === LOKOMOTIVA ? 0 : Math.sin(cas * 1.6 + L.x) * 0.03;
        m.g.position.x += (L.x - m.g.position.x) * Math.min(1, dt * (k === naLodi ? 30 : 6));
        m.g.position.z += (L.z - m.g.position.z) * Math.min(1, dt * (k === naLodi ? 30 : 6));
        m.g.position.y = L.y + kolebani;
        let d = (L.r || 0) - m.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); m.g.rotation.y += d * Math.min(1, dt * 5);
      }
      for (const [k, m] of lodeModely) if (!truhly.has(k)) { mapa.remove(m.g); lodeModely.delete(k); if (naLodi === k) naLodi = null; }
      const jas = Math.max(0.3, posledniJas);
      matDreva.forEach((mt, i) => mt.color.setHex([0x7a5530, 0x5a3a1c, 0x9a6a3a][i]).multiplyScalar(jas));
    }

    // ---------- krápníky a propast Macocha ----------
    let dalsiKrapnik = 0, posledniKrapnik = '';
    function aktualizujJeskyne(h) {
      if (cas < dalsiKrapnik || rezim !== 'uvnitr') return;
      dalsiKrapnik = cas + 0.5;
      if (h && (h.id === KRAPNIK_STROP || h.id === KRAPNIK_DNO) && posledniKrapnik !== h.x + ',' + h.z) {
        posledniKrapnik = h.x + ',' + h.z;
        ukazZpravu(h.id === KRAPNIK_STROP ? 'Krápník (stalaktit) visí ze stropu. Kapající voda z něj zanechává vápenec – roste asi 1 cm za 100 let!'
          : 'Krápník ze země (stalagmit) roste vzhůru, kam dopadají kapky ze stropu. Tenhle je starý tisíce let.', true);
      }
      const UKAZATELE = {
        [ZELEZITA_PUDA]: 'Rezavá půda! Je zbarvená železem (rez = oxid železa). Pod ní hluboko v kameni bývá železná ruda.',
        [MEDENKA]: 'Zelenomodré skvrny na skále – měděnka (malachit). Prozrazuje měděnou rudu v kameni pod sebou.',
        [CINOVY_STERK]: 'Těžký světlý štěrk s tmavými krystalky – cínový štěrk. Pod ním je cínová ruda.',
        [UHELNY_VYCHOZ]: 'Černá zem – uhelný výchoz. Uhelná sloj tu vychází až k povrchu, pod ní je uhlí.',
      };
      if (h && UKAZATELE[h.id] && !(statek.ukazatele || {})[h.id]) { statek.ukazatele = { ...(statek.ukazatele || {}), [h.id]: 1 }; ukazZpravu(UKAZATELE[h.id], true); }
      if (!statek.macocha && MACOCHA && Math.hypot(H.pos.x - MACOCHA.x, H.pos.z - MACOCHA.z) < MACOCHA.r + 4) {
        statek.macocha = 1; zapisKroniky('Našli jsme propast Macochu');
        ukazZpravu('Propast Macocha! Vznikla tak, že se propadl strop obrovské jeskyně. Na dně teče podzemní řeka – v té je čistá voda.', true);
      }
    }

    const blizkoVody = () => { const x = Math.floor(H.pos.x), z = Math.floor(H.pos.z); for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (get(x + dx, vrchSloupce(x + dx, z + dz) - 1, z + dz) === VODA) return true; return false; };
    const vJeskyni = () => { const x = Math.floor(H.pos.x), y = Math.floor(H.pos.y + 1.5), z = Math.floor(H.pos.z); return y >= 0 && y < NY && vrchSloupce(x, z) - 1 > y + 2 && svetlo[(y * NZ + z) * NX + x] < 12; };

    // ---------- řemesla: každý v týmu umí něco líp ----------
    const REMESLA = {
      lovec: ['🏹 Lovec', 'silnější rána a z úlovku kožešina navíc'],
      kovar: ['🔨 Kovář', 'kuje 3 ranami místo 5 a na kovadlině vyrábí 2× rychleji'],
      zemedelec: ['🌾 Zemědělec', 'obilí kolem něj roste 2× rychleji'],
      stavitel: ['🧱 Stavitel', 'těží bloky o třetinu rychleji'],
      kuchar: ['🍲 Kuchař', 'na ohništi uvaří o porci víc'],
    };
    const remeslo = () => (znamObjev('remesla') ? statek.remeslo || null : null);
    function prepniRemeslo() {
      if (!znamObjev('remesla')) { ukazZpravu('Řemesla se objeví v mladší době kamenné (objev Řemesla).', false); return; }
      const klice = Object.keys(REMESLA), i = klice.indexOf(statek.remeslo);
      statek.remeslo = klice[(i + 1) % klice.length];
      ukazZpravu('Tvoje řemeslo: ' + REMESLA[statek.remeslo][0] + ' – ' + REMESLA[statek.remeslo][1] + '. Domluvte se v týmu, ať každý umí něco jiného!', true);
      prekresli(); uloz();
    }

    // ---------- kronika kmene ----------
    function zapisKroniky(text) {
      if (hra !== 'preziti') return;
      statek.kronika = (statek.kronika || []).concat([[statek.dnu || 1, text]]).slice(-80);
      uloz();
    }

    // ---------- cedule: jen hotové nápisy (učitel a sólo hra i vlastní text) ----------
    const TEXTY_CEDULI = ['Tábor kmene', 'Sklad', 'Ohniště', 'Kovárna', 'Pole', 'Studna – čistá voda', 'Pozor, medvěd!', 'Pozor, propast!', 'Tržiště', 'Dům', 'Jeskyně', 'Přístav', 'Sem ne!', '→ Tudy', '← Tudy', 'Vítejte!'];
    const smiVlastniText = () => !sit?.jeOnline() || !!sit.jsemSpravce?.();
    const textyCeduli = () => { const t = sit?.mujTym?.()?.n; return t ? [...TEXTY_CEDULI, 'Tým ' + t] : TEXTY_CEDULI; };
    function nastavCeduli(k, text) {
      const o = truhly.get(k) || {}; o._cedule = String(text).slice(0, 30);
      truhly.set(k, o); sit?.posliTruhlu?.(k, o); uloz();
    }
    function upravCeduli(h) {
      const k = klicB(h.x, h.y, h.z), ted = truhly.get(k)?._cedule || TEXTY_CEDULI[0], texty = textyCeduli();
      if (renderer.xr.isPresenting || !uvnitrPC()) {                 // VR: další nápis
        nastavCeduli(k, texty[(texty.indexOf(ted) + 1) % texty.length]); ukazZpravu('Cedule: ' + truhly.get(k)._cedule, true); return;
      }
      if (karta) return;
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      const obal = document.createElement('div'); obal.className = 'ko'; obal.setAttribute('role', 'dialog'); obal.setAttribute('aria-label', 'Nápis na ceduli');
      const okno = document.createElement('div'); okno.className = 'ko-karta';
      const h2 = document.createElement('h2'); h2.textContent = 'Co bude na ceduli?';
      const sez = document.createElement('div'); sez.className = 'ko-odpovedi';
      const zavri = () => { obal.remove(); window.removeEventListener('keydown', kl, true); karta = null; if (uvnitrPC()) zamkniMys(); };
      for (const t of texty) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (t === ted) b.className = 'dobre'; b.onclick = () => { nastavCeduli(k, t); zavri(); }; sez.append(b); }
      okno.append(h2, sez);
      if (smiVlastniText()) {
        const vstup = document.createElement('input'); vstup.maxLength = 30; vstup.placeholder = 'Vlastní nápis (max 30 znaků)'; vstup.value = TEXTY_CEDULI.includes(ted) ? '' : ted;
        vstup.style.cssText = 'font:16px system-ui;padding:10px;border-radius:10px;border:2px solid #4a5a78;background:#232c42;color:#fff';
        const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Napsat vlastní nápis'; ok.onclick = () => { if (vstup.value.trim()) nastavCeduli(k, vstup.value.trim()); zavri(); };
        okno.append(vstup, ok);
      } else { const p = document.createElement('p'); p.className = 'ko-mala'; p.textContent = 'Ve společném světě se píšou jen hotové nápisy. Vlastní text může napsat učitel.'; okno.append(p); }
      obal.append(okno); document.body.append(obal);
      const kl = (e) => { e.stopPropagation(); if (e.key === 'Escape') zavri(); };
      window.addEventListener('keydown', kl, true);
      karta = { zavri };
    }
    const stitkyCeduli = new Map();                    // klíč → { s, text }
    let dalsiCedule = 0;
    function aktualizujCedule() {
      if (cas < dalsiCedule) return;
      dalsiCedule = cas + 1;
      const vidim = new Set();
      if (rezim === 'uvnitr') for (const [k, id] of zmeny) {
        if (id !== CEDULE) continue;
        const [x, y, z] = k.split(',').map(Number);
        if (Math.hypot(x - H.pos.x, z - H.pos.z) > 32) continue;
        const text = truhly.get(k)?._cedule || TEXTY_CEDULI[0];
        vidim.add(k);
        let c = stitkyCeduli.get(k);
        if (c && c.text !== text) { mapa.remove(c.s); c.s.material.map.dispose(); c.s.material.dispose(); c = null; }
        if (!c) { const s2 = stitek(text, { sirka: 1.1, pismo: 40 }); s2.position.set(x + 0.5, y + 1.45, z + 0.5); mapa.add(s2); c = { s: s2, text }; stitkyCeduli.set(k, c); }
      }
      for (const [k, c] of stitkyCeduli) if (!vidim.has(k)) { mapa.remove(c.s); c.s.material.map.dispose(); c.s.material.dispose(); stitkyCeduli.delete(k); }
    }

    // ---------- tržiště: výměnný obchod mezi týmy ----------
    //  Nabídka je v mapě truhly pod klíčem „trh,<id>“: { _trh: { od, uid, tym, dam: [id, n], chci: [id, n] }, [zboží]: n, [platba]: n }.
    const cisloId = (id) => (/^\d+$/.test(id) ? +id : id);
    const nabidky = () => [...truhly].filter(([k, o]) => k.startsWith('trh,') && o?._trh).map(([k, o]) => {
      const t = o._trh;
      return { k, dam: t.dam, chci: t.chci, od: t.od, tym: t.tym, moje: t.uid === mojeId(), zbozi: o[t.dam[0]] || 0, zaplaceno: o[t.chci[0]] || 0 };
    });
    function vytvorNabidku(dam, n, chci, m) {
      dam = cisloId(dam); chci = cisloId(chci);
      if (pocet(dam) < n || n < 1 || m < 1) { ukazZpravu('Tolik toho nemáš.', false); return false; }
      if (nabidky().filter((x) => x.moje).length >= 5) { ukazZpravu('Můžeš mít nejvýš 5 nabídek.', false); return false; }
      const k = 'trh,' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      const o = { _trh: { od: sit?.mojeJmeno?.() || 'Já', uid: mojeId(), tym: sit?.mujTym?.()?.n || '', dam: [dam, n], chci: [chci, m] }, [dam]: n };
      pridej(dam, -n); truhly.set(k, o); sit?.posliTruhlu?.(k, o);
      aktualizujVyber(); prekresli(); uloz();
      ukazZpravu('Nabídka je na tržišti: ' + n + '× ' + nazevPredmetu(dam).toLowerCase() + ' za ' + m + '× ' + nazevPredmetu(chci).toLowerCase() + '.', true);
      return true;
    }
    function kupNabidku(k) {
      const o = truhly.get(k), t = o?._trh; if (!t) return;
      const [dam, n] = t.dam, [chci, m] = t.chci;
      if ((o[dam] || 0) < n) { ukazZpravu('Tohle už někdo koupil.', false); return; }
      if (pocet(chci) < m) { ukazZpravu('Na tohle potřebuješ ' + m + '× ' + nazevPredmetu(chci).toLowerCase() + '.', false); return; }
      if (!vejdeSe(dam, n)) { ukazZpravu('Batoh je plný.', false); return; }
      pridej(chci, -m); o[chci] = (o[chci] || 0) + m; o[dam] -= n; if (!o[dam]) delete o[dam];
      pridej(dam, n); sit?.posliTruhlu?.(k, o);
      aktualizujVyber(); prekresli(); uloz(); zvuky.sebrani();
      ukazZpravu('Vyměnil(a) jsi ' + m + '× ' + nazevPredmetu(chci).toLowerCase() + ' za ' + n + '× ' + nazevPredmetu(dam).toLowerCase() + '.', true);
      if (!statek.obchodoval) { statek.obchodoval = 1; zapisKroniky('První obchod na tržišti'); }
    }
    function zrusNabidku(k) {                          // vrátit neprodané zboží a vybrat platbu
      const o = truhly.get(k), t = o?._trh; if (!t || t.uid !== mojeId()) return;
      for (const [id, n] of Object.entries(o)) if (typeof n === 'number' && n > 0) { const i2 = cisloId(id), d = pridej(i2, n); if (d < n) pustPredmet(i2, n - d, H.pos.x, H.pos.y + 1, H.pos.z, 0.3); }
      truhly.delete(k); sit?.posliTruhlu?.(k, null);
      aktualizujVyber(); prekresli(); uloz(); ukazZpravu('Vybral(a) jsi svou nabídku z tržiště.', true);
    }
    function otevriTrziste() {
      if (renderer.xr.isPresenting || !uvnitrPC()) { pohled = 'trh'; stranka = 0; prekresli(); ukazZpravu('Tržiště je na panelu. Nové nabídky se zakládají na počítači.', true); return; }
      if (karta) return;
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      karta = { zavri: ukazTrh({
        nabidky, ikona: ikonaPredmetu, nazev: nazevPredmetu, pocet,
        mam: () => Object.keys(batoh).map(cisloId).filter((id) => pocet(id) > 0 && !NASTROJE[id]),
        veci: () => [...new Set([...PORADI_BATOHU, MINCE].filter((id) => !BL[id] || id < 150))],
        online: () => !!sit?.jeOnline(),
        vytvor: vytvorNabidku, kup: kupNabidku, zrus: zrusNabidku,
        priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); },
      }) };
    }

    // ---------- úkoly od učitele: stavba podle zadání, sběr do skladu ----------
    //  Učitel zadá úkol (stav/ukol). Stavbu změří hráč zevnitř (Esc → Změřit stavbu):
    //  hra spočítá vnitřní rozměry, plochu a obvod. Splněný úkol se zapíše týmu (objevy/ukol_<id>).
    function zmerStavbu() {
      const x0 = Math.floor(H.pos.x), y = Math.floor(H.pos.y + 0.05), z0 = Math.floor(H.pos.z);
      if (!pevne(x0, y - 1, z0)) return { ok: false, zprava: 'Stoupni si na podlahu uvnitř stavby.' };
      const strecha = (x, z) => { for (let yy = y + 2; yy < Math.min(NY, y + 8); yy++) if (pevne(x, yy, z)) return true; return false; };
      const videno = new Set([x0 + ',' + z0]), fronta = [[x0, z0]];
      while (fronta.length) {
        const [x, z] = fronta.pop();
        if (videno.size > 400) return { ok: false, zprava: 'Tady není uzavřená stavba – podlaha pokračuje ven. Postav stěny dokola.' };
        if (!strecha(x, z)) return { ok: false, zprava: 'Stavba nemá celou střechu – nad místem ' + x + ', ' + z + ' je nebe.' };
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, nz = z + dz, kl = nx + ',' + nz;
          if (videno.has(kl) || !uvnitr(nx, y, nz)) continue;
          if (pevne(nx, y, nz) || pevne(nx, y + 1, nz)) continue;        // stěna
          if (!pevne(nx, y - 1, nz)) return { ok: false, zprava: 'V podlaze je díra nebo je stavba otevřená.' };
          videno.add(kl); fronta.push([nx, nz]);
        }
      }
      const body = [...videno].map((k) => k.split(',').map(Number));
      const xs = body.map((b) => b[0]), zs = body.map((b) => b[1]);
      const sirka = Math.max(...xs) - Math.min(...xs) + 1, delka = Math.max(...zs) - Math.min(...zs) + 1, plocha = body.length;
      const obdelnik = plocha === sirka * delka;
      return { ok: true, sirka, delka, plocha, obdelnik, obvod: obdelnik ? 2 * (sirka + delka) : null,
        zprava: 'Vnitřek stavby: ' + sirka + ' × ' + delka + ' bloků, plocha ' + plocha + ' m²' + (obdelnik ? ', obvod ' + 2 * (sirka + delka) + ' m.' : ' (není to obdélník).') };
    }
    const ukolUcitele = () => sit?.ukolUcitele?.() || null;
    const ukolSplnen = (u) => !!u && (statek['ukol_' + u.id] || objevyTymu.has('ukol_' + u.id));
    function popisUkolu(u) {
      if (u.typ === 'stavba') return 'Postavte dům s vnitřkem ' + u.sirka + ' × ' + u.delka + ' bloků a se střechou.' + (u.text ? ' ' + u.text : '');
      if (u.typ === 'sber') return 'Nasbírejte do skladu kmene ' + u.pocet + '× ' + nazevPredmetu(cisloId(u.vec)).toLowerCase() + '.' + (u.text ? ' ' + u.text : '');
      return u.text || '';
    }
    function zkontrolujUkol() {
      const u = ukolUcitele();
      if (!u || u.typ === 'text') { const m = zmerStavbu(); ukazZpravu(m.zprava, m.ok); return; }
      if (ukolSplnen(u)) { ukazZpravu('Tenhle úkol už máte splněný!', true); return; }
      let ok = false, zprava = '';
      if (u.typ === 'stavba') {
        const m = zmerStavbu(); zprava = m.zprava;
        ok = m.ok && m.obdelnik && ((m.sirka === +u.sirka && m.delka === +u.delka) || (m.sirka === +u.delka && m.delka === +u.sirka));
        if (m.ok && !ok) zprava += ' Zadání je ' + u.sirka + ' × ' + u.delka + '.';
      } else if (u.typ === 'sber') {
        const vec = cisloId(u.vec), tym = sit?.mujTymId?.() || 'ja';
        let n = 0;
        for (const [k, id] of zmeny) if (id === SKLAD && truhly.get(k) && (!sit?.jeOnline() || truhly.get(k)._tym === tym)) n += truhly.get(k)[vec] || 0;
        ok = n >= +u.pocet; zprava = 've skladu kmene je ' + n + ' z ' + u.pocet + '.';
      }
      if (ok) {
        statek['ukol_' + u.id] = 1; sit?.zapisObjev?.('ukol_' + u.id); zvuky.vyroba();
        zapisKroniky('Splnili jsme úkol: ' + popisUkolu(u)); ukazZpravu('Úkol splněn! ' + zprava, true);
      } else ukazZpravu('Úkol ještě není splněný: ' + zprava, false);
      uloz();
    }

    // ---------- vědomostní souboj (učitel pošle otázku všem; nejrychlejší tým 3 body) ----------
    let posledniSoutez = null;
    function aktualizujSoutez() {
      const so = sit?.soutez?.();
      if (!so || so.id === posledniSoutez) return;
      if (posledniSoutez === null && Date.now() - (so.od || 0) > 90000) { posledniSoutez = so.id; return; }   // stará otázka z minula
      if (karta || rezim !== 'uvnitr') return;
      const ob = OBJEVY[so.objev], otazka = ob?.otazky?.[so.i];
      posledniSoutez = so.id;
      if (!otazka) return;
      const priVysledku = (dobre) => {
        if (dobre && !sit?.mujTym?.()?.objevy?.['soutez_' + so.id]) { sit?.zapisObjev?.('soutez_' + so.id); zapisKroniky('Správná odpověď ve vědomostním souboji'); }
        ukazZpravu(dobre ? 'Správně! Tvůj tým dostal body.' : 'Tentokrát ne.', dobre);
      };
      if (renderer.xr.isPresenting) {
        const k = vytvorKartuVR({ id: so.objev, otazka, priVysledku, priZavreni: () => zavriKartu(), souboj: true });
        umistiPredHrace(k.g); karta = { vr: k };
      } else {
        if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
        pc.klavesy = {};
        karta = { zavri: ukazKartu({ id: so.objev, otazka, priVysledku, souboj: true, priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); } }) };
      }
    }

    // ---------- vodní kolo: pohání vodní pilu a dává proud do obvodů ----------
    const kolaModely = new Map();
    let dalsiKola = 0;
    const toceKolo = (x, y, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => get(x + a, y, z + b) === VODA || get(x + a, y - 1, z + b) === VODA);
    const geoKola = new THREE.CylinderGeometry(0.9, 0.9, 0.18, 12), geoLopatky = new THREE.BoxGeometry(0.2, 0.22, 1.9);
    const matKola = new THREE.MeshBasicMaterial({ color: 0x7a5530 }), matLopatek = new THREE.MeshBasicMaterial({ color: 0x5a3a1c });
    function aktualizujVodniKola(dt) {
      if (cas > dalsiKola) {
        dalsiKola = cas + 2;
        const vidim = new Set();
        if (rezim === 'uvnitr') for (const [k, id] of zmeny) {
          if (id !== VODNI_KOLO && id !== MLYN) continue;
          const [x, y, z] = k.split(',').map(Number);
          if (Math.hypot(x - H.pos.x, z - H.pos.z) > 40) continue;
          vidim.add(k);
          if (kolaModely.has(k)) continue;
          const g = new THREE.Group(), kolo = new THREE.Group();
          if (id === MLYN) {                                   // větrník: 4 dlouhé lopatky nad blokem
            for (let i = 0; i < 4; i++) { const r2 = new THREE.Group(), l = new THREE.Mesh(geoLopatky, matLopatek); l.scale.set(0.5, 1, 0.75); l.position.z = 0.75; r2.add(l); r2.rotation.x = i * Math.PI / 2; kolo.add(r2); }
            g.add(kolo); g.position.set(x + 0.5, y + 1.5, z + 0.5); mapa.add(g); kolaModely.set(k, { g, kolo, x, y, z, mlyn: true }); continue;
          }
          const disk = new THREE.Mesh(geoKola, matKola); disk.rotation.z = Math.PI / 2; kolo.add(disk);
          for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(geoLopatky, matLopatek); l.rotation.x = i * Math.PI / 4; kolo.add(l); }
          g.add(kolo); g.position.set(x + 0.5, y + 0.5, z + 0.5);
          const voda = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => get(x + a, y, z + b) === VODA || get(x + a, y - 1, z + b) === VODA);
          if (voda) { g.position.x += voda[0] * 0.65; g.position.z += voda[1] * 0.65; if (voda[1]) g.rotation.y = Math.PI / 2; }
          mapa.add(g); kolaModely.set(k, { g, kolo, x, y, z });
        }
        for (const [k, m] of kolaModely) if (!vidim.has(k) || get(m.x, m.y, m.z) !== (m.mlyn ? MLYN : VODNI_KOLO)) { mapa.remove(m.g); kolaModely.delete(k); }
      }
      for (const m of kolaModely.values()) {
        if (m.mlyn) { m.g.rotation.y = Math.atan2(vitrX(), vitrZ()) + Math.PI / 2; if (toceMlyn(m.x, m.y, m.z)) m.kolo.rotation.x += dt * 3 * vitrSila; }   // natočí se do větru
        else if (toceKolo(m.x, m.y, m.z)) m.kolo.rotation.x += dt * 1.2;
      }
    }

    // ---------- vozidla na kolejích a na silnici (lokomotiva, auto) ----------
    //  Používají stejná data jako loďky (klíč „lod,…“, druh). Lokomotiva jezdí jen po kolejích a pálí uhlí,
    //  auto jede po zemi (vyjede o 1 blok) a spotřebovává líh. Palivo bere z batohu.
    const SMERY4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    function jedVozidlem(o, dt) {
      const rych = o.druh === AUTO ? 8 : 7;
      const vpred = Math.hypot(pohyb.x, pohyb.z) > 0.01;
      if (!vpred) return;
      // palivo
      if (!(o.palivo > 0)) {
        const pal = o.druh === AUTO ? LIH : UHLI;
        if (pocet(pal) > 0) { pridej(pal, -1); o.palivo = o.druh === AUTO ? 120 : 90; aktualizujVyber(); ukazZpravu('Přiloženo palivo: ' + nazevPredmetu(pal).toLowerCase() + '.', true); }
        else { if (cas > (o.zpravaPaliva || 0)) { o.zpravaPaliva = cas + 4; ukazZpravu(o.druh === AUTO ? 'Došel líh! Vyrob líh z obilí (na ohništi).' : 'Došlo uhlí! Parní stroj bez ohně nejede.', false); } return; }
      }
      o.palivo -= dt;
      if (o.druh === AUTO) {
        const d = Math.hypot(pohyb.x, pohyb.z), nx = o.x + pohyb.x / d * rych * dt, nz = o.z + pohyb.z / d * rych * dt;
        const sx = Math.floor(nx), sz = Math.floor(nz), y = vrchSloupce(sx, sz) - 1, id = get(sx, y, sz);
        const yZeme = y + (BL[id]?.vyska ?? 1);
        if (id && id !== VODA && !BL[id]?.kytka && yZeme - o.y <= 1.1 && o.y - yZeme < 4) { o.x = nx; o.z = nz; o.y = yZeme; o.r = Math.atan2(pohyb.x, pohyb.z); }
        else if (cas > (o.zpravaCesty || 0)) { o.zpravaCesty = cas + 3; ukazZpravu(id === VODA ? 'Auto do vody nesmí!' : 'Tudy auto nevyjede – je to moc strmé.', false); }
        return;
      }
      // lokomotiva: po kolejích; W jede dopředu ve směru pohledu, S couvá
      const kolej = (x, z, y) => [y, y + 1, y - 1].find((yy) => get(x, yy, z) === KOLEJ);
      const cx = Math.floor(o.x), cz = Math.floor(o.z);
      if (o.smer == null) o.smer = Math.round(((-pc.yaw % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 2)) % 4;
      const chci = Math.round(((Math.atan2(pohyb.x, -pohyb.z) % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 2)) % 4;   // 0 sever (−z), 1 východ…
      if (chci === (o.smer + 2) % 4) o.smer = chci;                       // couvání = otočit směr
      const [dx, dz] = SMERY4[o.smer];
      let nx = o.x + dx * rych * dt, nz = o.z + dz * rych * dt;
      const tx = Math.floor(nx), tz = Math.floor(nz);
      if (tx !== cx || tz !== cz) {                                     // vjíždí do další buňky
        let y = kolej(tx, tz, Math.floor(o.y));
        if (y === undefined) {                                          // zatáčka: koleje vlevo nebo vpravo
          const moz = [(o.smer + 1) % 4, (o.smer + 3) % 4].find((s2) => kolej(cx + SMERY4[s2][0], cz + SMERY4[s2][1], Math.floor(o.y)) !== undefined);
          if (moz === undefined) { o.x = cx + 0.5; o.z = cz + 0.5; if (cas > (o.zpravaCesty || 0)) { o.zpravaCesty = cas + 3; ukazZpravu('Konec kolejí.', false); } return; }
          o.smer = moz; o.x = cx + 0.5; o.z = cz + 0.5; return;
        }
        o.y = y + 0.12;
      }
      // drž se středu koleje
      if (dx) nz = Math.floor(o.z) + 0.5; else nx = Math.floor(o.x) + 0.5;
      o.x = nx; o.z = nz; o.r = Math.atan2(dx, dz);
    }
    function modelVozidla(druh) {
      const g = new THREE.Group();
      const m = (c) => new THREE.MeshBasicMaterial({ color: c });
      const dil = (mat, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(geoKrabice, mat); b.scale.set(sx, sy, sz); b.position.set(x, y, z); g.add(b); return b; };
      const kolo = m(0x1a1a1a);
      if (druh === AUTO) {
        dil(m(0xc0302a), 1.2, 0.45, 2.2, 0, 0.55, 0); dil(m(0xc0302a), 1.1, 0.4, 1.1, 0, 0.98, -0.2);
        dil(m(0x9ad0f0), 1.12, 0.3, 0.05, 0, 1.0, 0.36);
        for (const x of [-0.62, 0.62]) for (const z of [-0.7, 0.7]) dil(kolo, 0.18, 0.5, 0.5, x, 0.28, z);
        dil(m(0xffe070), 0.25, 0.12, 0.05, -0.4, 0.6, 1.1); dil(m(0xffe070), 0.25, 0.12, 0.05, 0.4, 0.6, 1.1);
      } else {
        dil(m(0x2a2a30), 0.9, 0.8, 1.6, 0, 0.75, 0.25); dil(m(0x3a3a40), 0.25, 0.6, 0.25, 0, 1.4, 0.8);   // kotel a komín
        dil(m(0x7a2a1a), 1.0, 1.0, 0.8, 0, 0.85, -0.85);                                               // budka strojvůdce
        for (const x of [-0.5, 0.5]) for (const z of [-0.7, 0, 0.7]) dil(m(0xb02a18), 0.12, 0.45, 0.45, x, 0.25, z);
      }
      return g;
    }

    // ---------- kouř z ohně, komín a dušení; plamen podle paliva ----------
    //  Kouř stoupá z hořícího ohniště. Když je nad ohněm střecha, kouř zůstane v místnosti
    //  a hráč se dusí. Pomůže komín (bloky Komín přímo nad ohništěm až ven) nebo díra ve střeše.
    //  Plamen ukazuje, kolik zbývá paliva: velký žlutý = hodně, oranžový = středně, malý rudý = dohořívá.
    const odvetrano = (x, y, z) => { for (let yy = y + 1; yy < NY; yy++) { const id = get(x, yy, z); if (id && id !== KOMIN && BL[id]?.pevny) return false; } return true; };
    const stropNad = (x, y, z) => { for (let yy = y + 1; yy < NY; yy++) { const id = get(x, yy, z); if (id && id !== KOMIN && BL[id]?.pevny) return yy; } return NY + 8; };
    const zbyvaPaliva = (x, y, z) => Math.max(0, ((ohne.get(klicB(x, y, z)) || 0) - Date.now()) / 1000);
    function popisOhne(x, y, z) {
      const s2 = Math.round(zbyvaPaliva(x, y, z));
      if (!s2) return 'V ohništi není žádné palivo.';
      const plamen = s2 > 60 ? 'velký žlutý' : s2 > 20 ? 'oranžový' : 'malý rudý – dohořívá';
      return 'Palivo vydrží ještě ' + (s2 >= 60 ? Math.floor(s2 / 60) + ' min ' : '') + (s2 % 60) + ' s (asi ' + Math.max(1, Math.round(s2 / PALIVO.poleno)) + ' polen). Plamen je ' + plamen + '.'
        + (get(x, y, z) === OHEN_HORI && !odvetrano(x, y, z) ? ' Pozor: nad ohněm není komín – kouř zůstává uvnitř!' : '');
    }
    const KOUR_N = 420;
    const polohyKoure = new Float32Array(KOUR_N * 3), rychKoure = new Float32Array(KOUR_N * 3), zivotKoure = new Float32Array(KOUR_N), stropKoure = new Float32Array(KOUR_N);
    const geoKoure = new THREE.BufferGeometry(); geoKoure.setAttribute('position', new THREE.BufferAttribute(polohyKoure, 3));
    const texKoure = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
      const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
    const oblacek = new THREE.Points(geoKoure, new THREE.PointsMaterial({ map: texKoure, size: 0.7, color: 0x8a8a8a, transparent: true, opacity: 0.55, depthWrite: false }));
    oblacek.frustumCulled = false; oblacek.visible = false; mapa.add(oblacek);
    zivotKoure.fill(-1);
    const plameny = new Map();                          // klíč ohniště → sprite plamene
    const matPlamene = (barva) => new THREE.SpriteMaterial({ map: texKoure, color: barva, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    let zdrojeKoure = [], dalsiZdrojeKoure = 0, dalsiKour = 0, dalsiZpravaKoure = 0, dalsiDuseni = 0, dalsiKapka = 0;
    const SEDA_KOURE = new THREE.Color(0x6a6a6a);
    function aktualizujKour(dt) {
      if (kour > 1 && scene.fog && rezim === 'uvnitr') {        // zakouřeno: šedá mlha (hlavně pro brýle)
        scene.fog.near = Math.min(scene.fog.near, 1); scene.fog.far = Math.min(scene.fog.far, 40 - kour * 2.6);
        scene.fog.color.lerp(SEDA_KOURE, Math.min(0.8, kour / 12));
      }
      if (cas > dalsiZdrojeKoure) {                    // hořící ohně v okolí (nejvýš 6 nejbližších)
        dalsiZdrojeKoure = cas + 0.5;
        const ohneBlizko = [];
        if (rezim === 'uvnitr') for (const [k, id] of zmeny) {
          if (id !== OHEN_HORI) continue;
          const [x, y, z] = k.split(',').map(Number), d = Math.hypot(x - H.pos.x, z - H.pos.z, (y - H.pos.y) * 0.5);
          if (d < 28) ohneBlizko.push({ k, x, y, z, d, odv: odvetrano(x, y, z), strop: stropNad(x, y, z) });
        }
        zdrojeKoure = ohneBlizko.sort((a, b) => a.d - b.d).slice(0, 6);
        for (const [k, sp] of plameny) if (!zdrojeKoure.some((o) => o.k === k)) { mapa.remove(sp); sp.material.dispose(); plameny.delete(k); }
      }
      // plameny
      for (const o of zdrojeKoure) {
        let sp = plameny.get(o.k);
        if (!sp) { sp = new THREE.Sprite(matPlamene(0xffd040)); sp.position.set(o.x + 0.5, o.y + 0.65, o.z + 0.5); mapa.add(sp); plameny.set(o.k, sp); }
        const zb = zbyvaPaliva(o.x, o.y, o.z), sila = zb > 60 ? 1 : zb > 20 ? 0.75 : 0.45;
        sp.material.color.setHex(zb > 60 ? 0xffd040 : zb > 20 ? 0xff8a1e : 0xd8401a);
        sp.scale.setScalar((0.7 + 0.6 * sila) * (0.92 + Math.sin(cas * 11 + o.x) * 0.08));
      }
      // kouř: částice stoupají, pod stropem se rozlévají do stran
      oblacek.visible = zdrojeKoure.length > 0;
      if (oblacek.visible) {
        const porce = Math.max(1, Math.floor(KOUR_N / zdrojeKoure.length));
        for (let i = 0; i < KOUR_N; i++) {
          const o = i * 3;
          if (zivotKoure[i] <= 0) {
            const zdroj = zdrojeKoure[Math.floor(i / porce) % zdrojeKoure.length];
            if (Math.random() > dt * 1.2) { polohyKoure[o + 1] = -999; continue; }
            polohyKoure[o] = zdroj.x + 0.5 + (Math.random() - 0.5) * 0.3; polohyKoure[o + 1] = zdroj.y + 0.9; polohyKoure[o + 2] = zdroj.z + 0.5 + (Math.random() - 0.5) * 0.3;
            rychKoure[o] = (Math.random() - 0.5) * 0.3 + vitrX() * 1.2; rychKoure[o + 1] = 0.9 + Math.random() * 0.5; rychKoure[o + 2] = (Math.random() - 0.5) * 0.3 + vitrZ() * 1.2;   // vítr kouř odnáší
            zivotKoure[i] = zdroj.odv ? 5 : 12; stropKoure[i] = zdroj.strop - 0.35;
          }
          zivotKoure[i] -= dt;
          polohyKoure[o] += rychKoure[o] * dt; polohyKoure[o + 1] += rychKoure[o + 1] * dt; polohyKoure[o + 2] += rychKoure[o + 2] * dt;
          if (polohyKoure[o + 1] > stropKoure[i]) {                    // narazil na strop: rozlévá se
            polohyKoure[o + 1] = stropKoure[i] - Math.random() * 0.6; rychKoure[o + 1] = 0;
            rychKoure[o] = (Math.random() - 0.5) * 1.4; rychKoure[o + 2] = (Math.random() - 0.5) * 1.4;
          }
          if (pevne(Math.floor(polohyKoure[o]), Math.floor(polohyKoure[o + 1]), Math.floor(polohyKoure[o + 2]))) { rychKoure[o] *= -1; rychKoure[o + 2] *= -1; }
        }
        geoKoure.attributes.position.needsUpdate = true;
        oblacek.material.color.setScalar(0.55 * Math.max(0.4, posledniJas));
      }
      // dušení: neodvětraný oheň v přístřešku
      if (cas < dalsiKour) return;
      dalsiKour = cas + 1;
      if (rezim !== 'uvnitr' || hra !== 'preziti') { kour = Math.max(0, kour - 2); return; }
      const dymi = zdrojeKoure.filter((o) => !o.odv && o.d < 8 && o.strop < NY && H.pos.y + 1 < o.strop).length;
      if (dymi && vPristresku) kour = Math.min(12, kour + 1.2 * dymi); else kour = Math.max(0, kour - 2);
      if (kour > 3 && cas > dalsiZpravaKoure) {
        dalsiZpravaKoure = cas + 12;
        ukazZpravu('Je tu plno kouře! Oheň pod střechou potřebuje komín (bloky Komín nad ohništěm až ven) nebo díru ve střeše přímo nad ohněm.', false);
      }
      if (kour >= 9 && maxZivotu() && cas > dalsiDuseni) { dalsiDuseni = cas + 5; zran(1, 'Dusíš se kouřem! Vyběhni ven, uhas oheň, nebo postav komín.'); }
    }

    // ---------- úkoly kmene (tabule, klávesa U) ----------
    //  Cesta hrou rozdělená na úkoly podle věků. Splněný úkol se zapíše týmu (objevy/uh_<id>),
    //  takže ho vidí všichni členové i učitel. Úkol si člen týmu „vezme“ (objevy/vezme_<id>).
    //  Úroveň týmu = počet splněných úkolů (žebříček v konzoli).
    const vyr = (id) => !!statek.vyrobeno?.[id] || pocet(id) > 0;
    const postavil = (id) => !!statek.postavil?.[id] || (!sit?.jeOnline() && maBlok(id));
    const UKOLY_HRY = [
      // doba ledová
      { id: 'pazourek', vek: 0, n: 'Najdi pazourek', popis: 'Kopej rukou písek u vody, pazourek se v něm skrývá.', test: () => pocet(PAZOUREK) > 0 || znamObjev('pazourek') },
      { id: 'nastroje', vek: 0, n: 'Vyrob kamennou sekeru a krumpáč', popis: 'Klacky z listí + pazourek. Výroba v batohu (E).', test: () => vyr('drevSekera') && vyr('drevKrumpac') },
      { id: 'ohen', vek: 0, n: 'Rozdělej oheň', popis: 'Ohniště, přilož klacky nebo polena a křísni křesadlem.', test: () => !!statek.zapalil },
      { id: 'spalek', vek: 0, n: 'Postav štípací špalek', popis: 'Z kmene se sekerou. Na něm naštípeš polena a prkna.', test: () => postavil(SPALEK) },
      { id: 'hranice', vek: 0, n: 'Postav hranici dřeva', popis: 'Z polen. Z hranice se do ohně přikládá samo.', test: () => postavil(HRANICE) },
      { id: 'pristresek', vek: 0, n: 'Postav přístřešek', popis: 'Stěny a střecha kolem ohně – uvnitř je teplo.', test: () => !!statek.pristresek },
      { id: 'komin', vek: 0, n: 'Postav komín', popis: 'Bez komína se pod střechou dusíš kouřem.', test: () => postavil(KOMIN) },
      { id: 'lov', vek: 0, n: 'Ulov zvíře', popis: 'Oštěpem. Zbude maso, kožešina a kosti.', test: () => !!statek.ulovil },
      { id: 'peceni', vek: 0, n: 'Upeč maso', popis: 'Na hořícím ohništi. Syrové se rychle kazí.', test: () => !!statek.upekl },
      { id: 'odev', vek: 0, n: 'Obleč si kožešinový oděv', popis: 'Ušij ho kostěnou jehlou ze 4 kožešin.', test: () => !!nasobe.telo },
      { id: 'truhla', vek: 0, n: 'Postav truhlu na zásoby', popis: 'Na truhlárně z 8 prken.', test: () => postavil(TRUHLA) },
      { id: 'sklad', vek: 0, n: 'Postav sklad kmene', popis: 'Každé ráno z něj kmen sní jídlo a spálí dřevo.', test: () => postavil(SKLAD) },
      { id: 'uzeni', vek: 0, n: 'Vyuď maso na zimu', popis: 'Na ohništi z 2 kusů masa a polena. Uzené se nekazí.', test: () => vyr(UZENE) },
      { id: 'ryba', vek: 0, n: 'Chyť rybu', popis: 'Udice z klacků a kosti. V zimě rybař v díře v ledu.', test: () => !!statek.rybar },
      { id: 'pes', vek: 0, n: 'Ochoč vlka', popis: 'Třikrát ho nakrm masem nebo kostí.', test: () => !!statek.pes },
      { id: 'sane', vek: 0, n: 'Postav sáně', popis: 'Na vožení dřeva a zásob po sněhu.', test: () => !!statek.sane },
      { id: 'med', vek: 0, n: 'Získej med z divokého úlu', popis: 'Úly jsou na kmenech stromů. Včely uklidní kouř z pochodně.', test: () => vyr(MED_JIDLO) },
      // mladší doba kamenná
      { id: 'pole', vek: 1, n: 'Zorej pole a zasej obilí', popis: 'Motykou zoreš trávu, semínka jsou z trávy.', test: () => !!statek.zasel },
      { id: 'chleb', vek: 1, n: 'Upeč chléb', popis: 'Ze 3 obilí na ohništi.', test: () => !!statek.chleb },
      { id: 'hrnec', vek: 1, n: 'Vypal hrnec a převař vodu', popis: 'Hrnec z hlíny vypálíš na ohništi.', test: () => vyr(HRNEC_CISTA) },
      { id: 'chov', vek: 1, n: 'Nakrm ochočené zvíře', popis: 'Ovce, slepice a krávy přijdou za obilím.', test: () => !!statek.nakrmil },
      { id: 'plavba', vek: 1, n: 'Pluj na voru nebo člunu', popis: 'Vor ze 4 kmenů a 4 klacků.', test: () => !!statek.plul },
      { id: 'remeslo', vek: 1, n: 'Vyber si řemeslo', popis: 'Esc → Řemeslo. Každý v týmu ať umí něco jiného.', test: () => !!statek.remeslo },
      { id: 'byliny', vek: 1, n: 'Vyleč se bylinou', popis: 'Heřmánek, jitrocel nebo máta rostou na trávě.', test: () => !!statek.lecil },
      // doba bronzová
      { id: 'pec', vek: 2, n: 'Postav tavicí pec', popis: 'Na truhlárně z 8 kamenů.', test: () => postavil(PEC) },
      { id: 'bronz', vek: 2, n: 'Odlij bronz', popis: 'Měď a cín v poměru 3 : 1 v tavicí peci.', test: () => vyr(BRONZ) },
      { id: 'kovadlina', vek: 2, n: 'Postav kovadlinu a vykovej nástroj', popis: 'Kovej, když je kov žlutý až oranžový.', test: () => postavil(KOVADLINA) && (vyr('kamKrumpac') || vyr('kamSekera')) },
      { id: 'obchod', vek: 2, n: 'Obchoduj na tržišti', popis: 'Vyměň zboží s jiným týmem.', test: () => !!statek.obchodoval },
      { id: 'vuz', vek: 2, n: 'Postav vůz', popis: 'Ze 4 kol a prken. Uveze 18 hromádek.', test: () => vyr(VUZ) },
      // doba železná
      { id: 'vysokapec', vek: 3, n: 'Postav vysokou pec', popis: 'Z 10 kamenů a 2 bronzů.', test: () => postavil(VYSOKA_PEC) },
      { id: 'ocel', vek: 3, n: 'Vyrob ocel', popis: 'Železo s trochou uhlíku ve vysoké peci.', test: () => vyr(OCEL) },
      { id: 'vodnikolo', vek: 3, n: 'Postav vodní kolo', popis: 'K tekoucí vodě. Pohání pilu a vyrábí proud.', test: () => postavil(VODNI_KOLO) },
      // doba páry, elektřiny a motorů
      { id: 'vlak', vek: 4, n: 'Jeď parní lokomotivou', popis: 'Koleje a lokomotiva z kovadliny, palivo je uhlí.', test: () => !!statek.vlak },
      { id: 'mikro', vek: 5, n: 'Naprogramuj Mikrokostku', popis: 'Obvody a blokové programování.', test: () => postavil(MIKRO) },
      { id: 'auto', vek: 6, n: 'Postav auto a projeď se', popis: 'Motor, karoserie, kola a sedadla. Palivo je líh.', test: () => !!statek.auto },
    ];
    const ukolHotov = (u) => !!statek['uh_' + u.id] || objevyTymu.has('uh_' + u.id);
    const pocetHotovych = () => UKOLY_HRY.filter(ukolHotov).length;
    const prirazeni = (id) => sit?.mujTym?.()?.objevy?.['vezme_' + id] || null;
    const mujUkol = () => UKOLY_HRY.find((u) => !ukolHotov(u) && prirazeni(u.id)?.uid === mojeId());
    let dalsiKontrolaUkolu = 0;
    function kontrolujUkolyHry() {
      if (hra !== 'preziti' || cas < dalsiKontrolaUkolu) return;
      dalsiKontrolaUkolu = cas + 3;
      for (const u of UKOLY_HRY) {
        if (ukolHotov(u) || !u.test()) continue;
        statek['uh_' + u.id] = 1; sit?.zapisObjev?.('uh_' + u.id);
        if (prirazeni(u.id)) sit?.zapisTymu?.('vezme_' + u.id, null);
        zvuky.vyroba(); zapisKroniky('Splněný úkol: ' + u.n);
        ukazZpravu('✅ Úkol splněn: ' + u.n + '! Úroveň ' + pocetHotovych() + ' z ' + UKOLY_HRY.length + '. (U = úkoly)', true);
        uloz(); break;
      }
    }
    function vezmiUkol(id) {
      if (!sit?.jeOnline() || !sit.mujTymId?.()) return;
      sit.zapisTymu?.('vezme_' + id, { kdo: sit.mojeJmeno?.() || 'hráč', uid: mojeId(), kdy: Date.now() });
      ukazZpravu('Vzal(a) jsi si úkol: ' + UKOLY_HRY.find((u) => u.id === id)?.n + '. Tým to vidí na tabuli (U).', true);
    }
    const pustUkol = (id) => sit?.zapisTymu?.('vezme_' + id, null);
    function otevriUkoly() {
      if (renderer.xr.isPresenting || !uvnitrPC()) { pohled = 'ukoly'; stranka = 0; prekresli(); return; }
      if (karta) return;
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      karta = { zavri: ukazUkoly({
        vyzvy: () => seznamVyzev(), bonusy: () => Object.keys(BONUSY).filter(maBonus).map((b) => BONUSY[b] + ' (ještě ' + Math.ceil(bonusy[b] - cas) + ' s)'),
        veky: () => VEKY.map((v, i) => ({ n: v.n, barva: v.barva, ukoly: UKOLY_HRY.filter((u) => u.vek === i).map((u) => {
          const p2 = prirazeni(u.id); return { id: u.id, n: u.n, popis: u.popis, hotovo: ukolHotov(u), kdo: p2?.kdo || '', moje: p2?.uid === mojeId() };
        }) })).filter((v) => v.ukoly.length),
        tymy: () => (sit?.jeOnline() ? Object.entries(sit.vsechnyTymy?.() || {}).map(([id, t]) => ({ n: t.n, barva: t.barva, muj: id === sit.mujTymId?.(),
          uroven: Object.keys(t.objevy || {}).filter((k) => k.startsWith('uh_')).length, celkem: UKOLY_HRY.length })).sort((a, b) => b.uroven - a.uroven) : []),
        online: () => !!sit?.jeOnline(), mujTym: () => sit?.mujTymId?.() || null,
        vezmu: vezmiUkol, pustim: pustUkol,
        priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); },
      }) };
    }
    // ---------- bouřka: blesky a hrom ----------
    //  Blesk uhodí do nejvyššího místa v okolí. Strom nebo dřevo může chytit.
    //  Hrom přijde se zpožděním: zvuk letí asi 340 m/s (3 s ≈ 1 km).
    let dalsiBlesk = 0, bleskCara = null, bleskDo = 0, pocetBlesku = 0;
    const matBlesku = new THREE.LineBasicMaterial({ color: 0xf0f4ff });
    function aktualizujBourku(dt) {
      if (bleskCara && cas > bleskDo) { mapa.remove(bleskCara); bleskCara.geometry.dispose(); bleskCara = null; }
      if (posledniPocasi !== 'bourka' || rezim !== 'uvnitr' || hra !== 'preziti' || cas < dalsiBlesk) return;
      dalsiBlesk = cas + 6 + Math.random() * 10;
      // nejvyšší ze 6 náhodných míst do 32 bloků
      let cil = null;
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 32), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 32);
        if (!uvnitr(x, 0, z)) continue;
        const y = vrchSloupce(x, z) - 1;
        if (!cil || y > cil[1]) cil = [x, y, z];
      }
      if (!cil) return;
      // hromosvod do 8 bloků přitáhne blesk a svede ho bezpečně do země
      let svod = null;
      for (let dz = -8; dz <= 8 && !svod; dz++) for (let dx = -8; dx <= 8; dx++) { const X = cil[0] + dx, Z = cil[2] + dz, Y = vrchSloupce(X, Z) - 1; if (get(X, Y, Z) === HROMOSVOD) { svod = [X, Y, Z]; break; } }
      if (svod) cil = svod;
      const [x, y, z] = cil, body = [];
      let bx = x + 0.5, bz = z + 0.5;
      for (let yy = y + 40; yy > y + 1; yy -= 4) { body.push(new THREE.Vector3(bx, yy, bz)); bx += (Math.random() - 0.5) * 1.6; bz += (Math.random() - 0.5) * 1.6; }
      body.push(new THREE.Vector3(x + 0.5, y + 1, z + 0.5));
      bleskCara = new THREE.Line(new THREE.BufferGeometry().setFromPoints(body), matBlesku); bleskCara.frustumCulled = false;
      mapa.add(bleskCara); bleskDo = cas + 0.25;
      hudBlesk.style.opacity = '0.6'; setTimeout(() => { hudBlesk.style.opacity = '0'; }, 120);
      const d = Math.hypot(x + 0.5 - H.pos.x, z + 0.5 - H.pos.z), zpozdeni = d * 3 / 1000 * 60;   // zmenšený svět: 1 blok ≈ 60 m
      setTimeout(() => zvuky.hrom?.(Math.max(0.2, 1 - d / 40)), Math.min(4000, zpozdeni * 1000));
      pocetBlesku++;
      if (pocetBlesku > 1 && pocetBlesku <= 6) ukazZpravu('Blesk! Hrom přišel za ' + (d * 60 / 340).toFixed(1).replace('.', ',') + ' s → bouřka je asi ' + (d * 60 / 1000).toFixed(1).replace('.', ',') + ' km daleko (zvuk letí 340 m/s, 3 s ≈ 1 km).', false);
      if (pocetBlesku === 1) ukazZpravu('Bouřka! Blesk uhodí do nejvyššího místa – neschovávej se pod osamělý strom. Počítej sekundy mezi bleskem a hromem: 3 s ≈ 1 km.', false);
      const ridim = !sit?.jeOnline() || sit.jsemPestitel();
      if (svod) { if (d < 40 && !statek.svod) { statek.svod = 1; ukazZpravu('Blesk uhodil do hromosvodu a kovový drát ho svedl do země – dům je v bezpečí. Kov dobře vede elektřinu.', true); } return; }
      if (ridim && HORLAVE(get(x, y, z)) && pravidla().pozar > 0 && !sit?.bezPozaru?.()) { zapalBlok(x, y, z); if (d < 30) ukazZpravu('Blesk zapálil strom! Oheň se může šířit.', false); }
      if (d < 2.5 && !vPristresku && maxZivotu()) zran(3, 'Zasáhl tě blesk! Při bouřce se schovej do domu, ne pod strom.');
    }

    // ---------- nemoci a léčivé byliny ----------
    //  Nachlazení (dlouho v mrazu nebo promoklý v dešti) a otrava (zkažené jídlo, nečistá voda).
    //  Nemoc sama přejde za 3 minuty, byliny ji zkrátí: heřmánek na nachlazení, máta na žaludek,
    //  jitrocel na rány (vrátí srdíčka). Čaj z hrnce léčí nejlépe.
    const NEMOCI = { nachlazeni: '🤒 nachlazení', otrava: '🤢 otrava' };
    let mrazCas = 0, mokroCas = 0, dalsiNemoc = 0;
    function onemocnej(druh, proc) {
      if (hra !== 'preziti' || statek.nemoc) return;
      statek.nemoc = { druh, zbyva: 180 };
      ukazZpravu(proc + ' ' + (druh === 'nachlazeni' ? 'Pomůže teplo a heřmánek (nejlépe čaj).' : 'Pomůže máta (nejlépe mátový čaj) a čistá voda.'), false);
      uloz();
    }
    function vylec(druh, o, text) {
      const n = statek.nemoc;
      if (!n || (druh && n.druh !== druh)) return false;
      n.zbyva -= o;
      if (n.zbyva <= 0) { statek.nemoc = null; statek.lecil = 1; ukazZpravu(text + ' Jsi zdravý!', true); }
      else ukazZpravu(text + ' Je ti líp, ale ještě nejsi úplně zdravý.', true);
      uloz(); return true;
    }
    let praskaniLedu = 0;
    function aktualizujNemoci(dt) {
      if (hra !== 'preziti' || rezim !== 'uvnitr') return;
      mrazCas = maxTepla() && teplo <= 0 ? mrazCas + dt : 0;
      mokroCas = prsi && silaSnehu > 0.5 && !vPristresku && !naLodi ? mokroCas + dt : Math.max(0, mokroCas - dt * 2);
      const uOhne = blizkoOhne(Math.floor(H.pos.x), Math.floor(H.pos.y), Math.floor(H.pos.z), 3);
      const voda2 = get(Math.floor(H.pos.x), Math.floor(H.pos.y + 0.4), Math.floor(H.pos.z)) === VODA;
      statek.mokro = Math.max(0, Math.min(1, (statek.mokro || 0) + (voda2 ? dt / 5 : prsi && !vPristresku ? dt / 60 : uOhne ? -dt / 25 : -dt / (teplotaVenku() > 10 ? 60 : 240))));   // v mrazu se suší pomalu
      // tenký led praská pod vahou – propadneš se do ledové vody
      const podNohama = get(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.2), Math.floor(H.pos.z));
      if (podNohama === LED_TENKY && H.zem && !letani && !naLodi) {
        praskaniLedu += dt * nasobekVahy();
        if (praskaniLedu > 0.6 && !statek.ledPraska) { statek.ledPraska = 1; ukazZpravu('Led pod tebou praská! Je tenký – rychle na břeh!', false); }
        if (praskaniLedu > 2) {
          praskaniLedu = 0; statek.ledPraska = 0;
          nastavBlok(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.2), Math.floor(H.pos.z), VODA); zkontrolujVodu(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.2), Math.floor(H.pos.z));
          statek.mokro = 1; teplo = Math.max(0, teplo - 3); zvuky.tezba?.(zvuky.materialBloku(LED, BL));
          ukazZpravu('Propadl(a) ses tenkým ledem! Jsi celý mokrý – rychle k ohni se usušit, jinak zmrzneš. Mokré oblečení nehřeje, voda odvádí teplo 25× rychleji než vzduch.', false);
          uloz();
        }
      } else praskaniLedu = Math.max(0, praskaniLedu - dt);
      if (statek.mokro > 0.4 && teplotaVenku() < 5 && !uOhne) teplo = Math.max(0, teplo - dt * statek.mokro * 0.05);   // mokrý v zimě rychle chladne
      if (mrazCas > 25) { mrazCas = 0; if (Math.random() < 0.5) onemocnej('nachlazeni', 'Nachladil(a) ses – byl(a) jsi moc dlouho v mrazu!'); }
      if (mokroCas > 60) { mokroCas = 0; if (Math.random() < 0.4) onemocnej('nachlazeni', 'Promokl(a) jsi v dešti a nachladil(a) ses.'); }
      const n = statek.nemoc;
      if (!n) return;
      n.zbyva -= dt;
      if (n.druh === 'otrava') { jidlo = Math.max(0, jidlo - dt * 0.01); statek.voda = Math.max(0, vody() - dt * 0.012); }
      else teplo = Math.max(0, teplo - dt * 0.008);
      if (cas > dalsiNemoc) { dalsiNemoc = cas + 30; if ((zivoty ?? 10) > 3 && maxZivotu()) zran(1, n.druh === 'otrava' ? 'Bolí tě břicho (otrava).' : 'Kašleš a máš horečku (nachlazení).'); }
      if (n.zbyva <= 0) { statek.nemoc = null; ukazZpravu('Nemoc přešla. Jsi zdravý!', true); uloz(); }
    }
    function pouzijBylinu(id) {
      if (pocet(id) < 1) return false;
      if (id === JITROCEL) {
        if (!maxZivotu() || (zivoty ?? 10) >= maxZivotu()) { ukazZpravu('Jitrocel se přikládá na rány. Teď žádné nemáš.', false); return true; }
        pridej(id, -1); zivoty = Math.min(maxZivotu(), (zivoty ?? 10) + 2); statek.lecil = 1; machni();
        ukazZpravu('Přiložil(a) jsi jitrocel na ránu: zastavuje krvácení a hojí. +2 srdíčka.', true); aktualizujVyber(); prekresli(); uloz(); return true;
      }
      const druh = id === HERMANEK ? 'nachlazeni' : 'otrava';
      if (statek.nemoc?.druh !== druh) { ukazZpravu(id === HERMANEK ? 'Heřmánek pomáhá při nachlazení. Teď nejsi nachlazený.' : 'Máta pomáhá při bolení břicha. Teď ti nic není.', false); return true; }
      pridej(id, -1); machni(); aktualizujVyber();
      vylec(druh, 70, id === HERMANEK ? 'Rozžvýkal(a) jsi heřmánek – tlumí zánět.' : 'Rozžvýkal(a) jsi mátu – uklidní žaludek.');
      prekresli(); return true;
    }

    // ---------- včely a med ----------
    //  Divoké úly visí na kmenech stromů, včelí úl si postavíš sám. Med se nekazí.
    //  Bez kouře z pochodně (nebo hořícího ohně do 4 bloků) včely bodají. V zimě med nedávají.
    function vybratUl(h) {
      const k = klicB(h.x, h.y, h.z), hotovo = (statek.ule || {})[k] || 0, ted = Date.now();
      if (obdobiTed() === 'zima') { ukazZpravu('V zimě včely přezimují v úlu a živí se zásobami medu. Teď jim ho neber.', false); return; }
      if (hotovo > ted) { ukazZpravu('Včely zatím nový med nenanosily. Zkus to za ' + Math.ceil((hotovo - ted) / 60000) + ' min.', false); return; }
      if (h.id === UL && !kytkyBlizko(h.x, h.y, h.z)) { ukazZpravu('Včely nemají v okolí žádné květy. Úl postav k loukám s kytkami a bylinami.', false); return; }
      const kour = drzim() === POCHODEN || blizkoOhne(h.x, h.y, h.z, 4);
      if (!kour) { if (maxZivotu()) zran(1, 'Včely tě poštípaly! Kouř z pochodně (v ruce) je uklidní.'); return; }
      const med = h.id === UL ? 3 : 2;
      const d1 = pridej(MED_JIDLO, med); if (d1 < med) pustPredmet(MED_JIDLO, med - d1, H.pos.x, H.pos.y + 1, H.pos.z, 0.3);
      const d2 = pridej(VOSK, 1); if (!d2) pustPredmet(VOSK, 1, H.pos.x, H.pos.y + 1, H.pos.z, 0.3);
      statek.ule = { ...(statek.ule || {}), [k]: ted + (h.id === UL ? 180000 : 300000) };
      statek.vyrobeno = { ...(statek.vyrobeno || {}), [MED_JIDLO]: 1 }; pocitej('med');
      machni(); zvuky.sebrani(); aktualizujVyber(); prekresli(); uloz();
      ukazZpravu('Kouř včely uklidnil. Vybral(a) jsi ' + med + '× med a vosk. Med se nikdy nezkazí!', true);
    }
    const KVETY = () => new Set([HERMANEK, JITROCEL, MATA, ...dilna.kytky.map((x) => x.id)]);
    function kytkyBlizko(x, y, z) {
      const kv = KVETY();
      for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) for (let dy = -2; dy <= 2; dy++) if (kv.has(get(x + dx, y + dy, z + dz))) return true;
      return false;
    }

    // ---------- výzvy s odměnou ----------
    //  Vedle úkolů kmene jsou vždy 3 výzvy (pokácej 10 stromů, chyť 3 ryby…). Za splnění je odměna:
    //  věci nebo bonus na 3 minuty (silák = těžba 2×, rychlonožka = chůze +30 %, uzdravení) a bod pro tým.
    //  Pak se objeví nová výzva. Počítadla: statek.pocitadla, aktivní výzvy: statek.vyzvy [{ id, od }].
    const pocitej = (co, kolik = 1) => { if (hra !== 'preziti') return; statek.pocitadla = statek.pocitadla || {}; statek.pocitadla[co] = (statek.pocitadla[co] || 0) + kolik; };
    const BONUSY = { silak: '💪 Silák – těžíš 2× rychleji', rychlik: '👟 Rychlonožka – chodíš o 30 % rychleji' };
    let bonusy = {};                                       // druh → do kdy (cas)
    const maBonus = (b) => (bonusy[b] || 0) > cas;
    const VYZVY = [
      { id: 'drevorubec', n: 'Dřevorubec', popis: 'Pokácej 10 kmenů', co: 'kmen', cil: 10, odmena: [[POLENO, 8]], bonus: 'silak' },
      { id: 'lovec', n: 'Lovec', popis: 'Ulov 2 zvířata', co: 'ulov', cil: 2, odmena: [[KOZESINA, 2]], bonus: 'rychlik' },
      { id: 'rybar', n: 'Rybář', popis: 'Chyť 3 ryby', co: 'ryba', cil: 3, odmena: [[UZENA_RYBA, 3]], vek: 0, objev: 'zima' },
      { id: 'stavitel', n: 'Stavitel', popis: 'Postav 30 bloků', co: 'stavba', cil: 30, odmena: [[PRKNA, 6]], bonus: 'silak' },
      { id: 'pruzkumnik', n: 'Průzkumník', popis: 'Ujdi 300 bloků', co: 'chuze', cil: 300, odmena: [[POCHODEN, 4]], bonus: 'rychlik' },
      { id: 'kuchar', n: 'Kuchař', popis: 'Uvař na ohništi 3 jídla', co: 'vareni', cil: 3, odmena: [[MED_JIDLO, 2]], objev: 'ohen' },
      { id: 'hornik', n: 'Horník', popis: 'Vytěž 5 kusů rudy', co: 'ruda', cil: 5, odmena: [[UHLI, 4]], bonus: 'silak', objev: 'pazourek' },
      { id: 'zasobovac', n: 'Zásobovač', popis: 'Ulož 10 věcí do truhly, skladu nebo hranice', co: 'ulozeno', cil: 10, odmena: [], bonus: 'zdravi', objev: 'pristresek' },
      { id: 'ucenec', n: 'Učenec', popis: 'Udělej 2 nové objevy', co: 'objev', cil: 2, odmena: [[PAZOUREK, 2], [KLACKY, 4]], bonus: 'rychlik' },
      { id: 'vcelar', n: 'Včelař', popis: 'Vyber med z úlu 2×', co: 'med', cil: 2, odmena: [[VOSK, 2]], objev: 'byliny' },
      { id: 'remeslnik', n: 'Řemeslník', popis: 'Vyrob 5 různých věcí', co: 'vyroba', cil: 5, odmena: [[KLACKY, 6]], bonus: 'silak' },
      { id: 'zemedelec', n: 'Zemědělec', popis: 'Zasej 6 semínek', co: 'seti', cil: 6, odmena: [[CHLEB, 2]], objev: 'zemedelstvi' },
    ];
    const vyzvaPostup = (v, a) => Math.min(v.cil, ((statek.pocitadla || {})[v.co] || 0) - a.od);
    const popisOdmeny = (v) => [...v.odmena.map(([id, n]) => n + '× ' + nazevPredmetu(id).toLowerCase()), v.bonus === 'zdravi' ? 'uzdravení (srdíčka, jídlo, teplo)' : v.bonus ? BONUSY[v.bonus].split(' – ')[0] + ' na 3 min' : null].filter(Boolean).join(' + ');
    function novaVyzva() {
      const aktivni = (statek.vyzvy || []).map((a) => a.id);
      const mozne = VYZVY.filter((v) => !aktivni.includes(v.id) && (!v.objev || znamObjev(v.objev)) && v.id !== statek.posledniVyzva);
      if (!mozne.length) return null;
      const v = mozne[Math.floor(Math.random() * mozne.length)];
      return { id: v.id, od: (statek.pocitadla || {})[v.co] || 0 };
    }
    let dalsiVyzvy = 0;
    function kontrolujVyzvy() {
      if (hra !== 'preziti' || cas < dalsiVyzvy) return;
      dalsiVyzvy = cas + 1;
      statek.vyzvy = (statek.vyzvy || []).filter((a) => VYZVY.some((v) => v.id === a.id));
      while (statek.vyzvy.length < 3) { const n = novaVyzva(); if (!n) break; statek.vyzvy.push(n); }
      for (const a of statek.vyzvy) {
        const v = VYZVY.find((x) => x.id === a.id);
        if (vyzvaPostup(v, a) < v.cil) continue;
        for (const [id, n] of v.odmena) { const d = pridej(id, n); if (d < n) pustPredmet(id, n - d, H.pos.x, H.pos.y + 1, H.pos.z, 0.3); }
        if (v.bonus === 'zdravi') { zivoty = maxZivotu(); jidlo = maxJidla() || jidlo; teplo = 10; statek.voda = 10; posledniJidlo = posledniVoda = posledniTeplo = -1; }
        else if (v.bonus) bonusy[v.bonus] = cas + 180;
        statek.splnenychVyzev = (statek.splnenychVyzev || 0) + 1;
        sit?.zapisObjev?.('vyzva_' + Date.now().toString(36));          // bod pro tým
        zvuky.vyroba(); zapisKroniky('Splněná výzva: ' + v.n);
        ukazZpravu('🏅 Výzva splněna: ' + v.n + '! Odměna: ' + popisOdmeny(v) + '.', true);
        statek.posledniVyzva = v.id;
        statek.vyzvy = statek.vyzvy.filter((x) => x !== a);
        aktualizujVyber(); prekresli(); uloz();
        break;
      }
    }
    const seznamVyzev = () => (statek.vyzvy || []).map((a) => { const v = VYZVY.find((x) => x.id === a.id); return v && { n: v.n, popis: v.popis, postup: vyzvaPostup(v, a), cil: v.cil, odmena: popisOdmeny(v) }; }).filter(Boolean);

    // =====================================================================
    //  FYZIKA SVĚTA: statika staveb, sypký písek, tekoucí voda a eroze, vítr,
    //  dech pod vodou, váha nákladu, páka, kladka, ozvěna, kompas, teploměr…
    //  Změny bloků řídí jen jeden hráč ve společném světě (jako obilí).
    // =====================================================================
    const ridimSvet = () => !sit?.jeOnline() || sit.jsemPestitel();

    // ---------- statika: nepodepřený blok postavený hráčem spadne ----------
    //  Blok je podepřený, když vede souvislá řada pevných bloků (ve stejné výšce) k bloku,
    //  pod kterým je pevná zem. Jak dlouhý převis materiál unese: kámen 6, prkna 4, hlína 1, písek 0.
    const PREVIS = { [KAMEN]: 6, [CIHLY]: 6, [KMEN]: 4, [PRKNA]: 4, [SNIH_BLOK]: 2, [LED]: 3, [HLINA]: 1, [PISEK]: 0, [SKLO]: 2 };
    const previsBloku = (id) => PREVIS[id] ?? 4;
    const jePostaveny = (x, y, z) => zmeny.has(klicB(x, y, z));
    function podeprene(x, y, z) {
      const id = get(x, y, z), lim = previsBloku(id);
      if (pevne(x, y - 1, z)) return true;
      if (!lim) return false;
      const videno = new Set([klicB(x, y, z)]); let fronta = [[x, z]];
      for (let krok = 0; krok < lim && fronta.length; krok++) {
        const dalsi = [];
        for (const [a, b] of fronta) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = a + dx, nz = b + dz, k = klicB(nx, y, nz);
          if (videno.has(k) || !pevne(nx, y, nz) || BL[get(nx, y, nz)]?.kytka) continue;
          videno.add(k);
          if (pevne(nx, y - 1, nz)) return true;
          dalsi.push([nx, nz]);
        }
        fronta = dalsi;
      }
      return false;
    }
    let frontaStatiky = [], dalsiStatika = 0, zpravaStatiky = 0;
    const zkontrolujOkoli = (x, y, z) => { for (const [dx, dy, dz] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 0, 0]]) frontaStatiky.push([x + dx, y + dy, z + dz]); };
    function spadni(x, y, z) {                         // blok spadne dolů na první pevnou zem (do vody se potopí)
      const id = get(x, y, z);
      let yy = y - 1; while (yy > 0 && (!get(x, yy, z) || get(x, yy, z) === VODA || BL[get(x, yy, z)]?.kytka || jeSnih(get(x, yy, z)))) yy--;
      nastavBlok(x, y, z, A);
      if (yy + 1 < y) nastavBlok(x, yy + 1, z, id);
      pustUlomky({ x, y: yy + 1, z, id, n: [0, 1, 0] }, 8, 0.6);
      zvuky.dopad?.(); zkontrolujOkoli(x, y, z);
      return yy + 1;
    }
    function aktualizujStatiku() {
      if (!frontaStatiky.length || cas < dalsiStatika || hra !== 'preziti' || !ridimSvet()) return;
      dalsiStatika = cas + 0.12;
      const fronta = frontaStatiky.splice(0, 12), hotovo = new Set();
      for (const [x, y, z] of fronta) {
        const k = klicB(x, y, z); if (hotovo.has(k) || !uvnitr(x, y, z)) continue; hotovo.add(k);
        const id = get(x, y, z);
        if (!id || !BL[id]?.pevny || BL[id]?.kytka || LISTOVE.has(id) || id === PODLOZI) continue;
        const sype = id === PISEK || id === SNIH_BLOK;
        if (!sype && !jePostaveny(x, y, z)) continue;          // přírodní skály a jeskyně stojí
        if (podeprene(x, y, z)) continue;
        const dopad = spadni(x, y, z);
        if (sype) sesypej(x, dopad, z);
        if (cas > zpravaStatiky && Math.hypot(x - H.pos.x, z - H.pos.z) < 20) {
          zpravaStatiky = cas + 8;
          ukazZpravu(sype ? 'Písek se sesypal – sypký materiál drží jen na pevném podkladu.' : BL[id].n + ' spadl(o) – převis byl moc dlouhý. Podepři stavbu sloupem (kámen unese převis 6, prkna 4, hlína 1).', false);
        }
      }
    }
    // písek na hromadě: když je o 2 výš než soused, sesype se k němu (sypný úhel)
    function sesypej(x, y, z) {
      for (let i = 0; i < 4; i++) {
        let nej = null;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h2 = vrchSloupce(x + dx, z + dz); if (h2 < y - 1 && (!nej || h2 < nej[2])) nej = [x + dx, z + dz, h2]; }
        if (!nej || get(x, y, z) !== PISEK) return;
        nastavBlok(x, y, z, A); nastavBlok(nej[0], nej[2], nej[1], PISEK);
        x = nej[0]; z = nej[1]; y = nej[2];
      }
    }

    // ---------- VODA PO LITRECH (dynamická voda) ----------
    //  Každá buňka může držet 0–100 l (1 blok = 100 l). Voda nejdřív padá dolů, pak teče do stran
    //  k nižší hladině, až se hladiny vyrovnají (spojené nádoby). Tenká vrstva (pod 3 l) už neteče – louže.
    //  Jezera a moře z mapy jsou nekonečný zdroj: prokopeš-li drážku POD jejich hladinu, voda do ní poteče.
    //  Prameny dolévají, tající sníh a déšť přidávají, měkká půda vsakuje, v horku se odpařuje,
    //  silný proud vymílá měkké dno (eroze). Skoro plná buňka (95 l) se změní na vodní blok (plave se v ní).
    const jeZdrojVody = (x, y, z) => { const id = get(x, y, z); return (id === VODA && !W.has(idx(x, y, z))) || id === PRAMEN; };
    function kapacitaVody(x, y, z) {
      if (!uvnitr(x, y, z)) return 0;
      const id = get(x, y, z);
      if (!id || BL[id]?.kytka || jeSnih(id)) return 100;          // přes sníh voda teče (a rozpustí ho)
      if (id === VODA) return W.has(idx(x, y, z)) ? 100 : 0;
      const tv = tvarIdx.size ? tvarBloku(x, y, z) : null;
      return tv ? objemBunky(tv) : 0;
    }
    function vyskaHladiny(x, y, z, l) {
      const tv = tvarIdx.size ? tvarBloku(x, y, z) : null;
      return y + (tv ? hladina(tv, l) : l / 100);
    }
    function litryDoVysky(x, y, z, h) {   // kolik litrů je potřeba, aby hladina sahala do výšky h (absolutně)
      const m = Math.max(0, Math.min(1, h - y)), tv = tvarIdx.size ? tvarBloku(x, y, z) : null;
      return tv ? tv.reduce((a, h2) => a + 25 * Math.max(0, m - h2 / 4), 0) : m * 100;
    }
    function aktivujVodu(x, y, z) {
      for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
        const X = x + dx, Y = y + dy, Z = z + dz; if (uvnitr(X, Y, Z)) wAktivni.add(idx(X, Y, Z));
      }
    }
    const zkontrolujVodu = aktivujVodu;
    function nastavW(x, y, z, l, zeSite = false) {
      const i = idx(x, y, z), byl = W.get(i) || 0;
      l = Math.max(0, Math.min(100, l));
      if (Math.abs(l - byl) < 0.02 && l > 0.05) return;
      const ki = kusVody(x, z);
      if (l < 0.05) { W.delete(i); wKus.get(ki)?.delete(i); }
      else { W.set(i, l); let s2 = wKus.get(ki); if (!s2) wKus.set(ki, s2 = new Set()); s2.add(i); }
      if (!zeSite && (Math.round(l) !== Math.round(byl) || l < 0.05 || byl < 0.05)) wZmeny.add(i);   // posílat jen znatelné změny
      if (Math.round(l / 2) !== Math.round(byl / 2) || l < 0.05 || byl < 0.05) wKusyPrestavet.add(ki);   // překreslit jen viditelnou změnu
      if (zeSite) return;
      const id = get(x, y, z);
      if (jeSnih(id) && l > 1) { vodaMeni = true; nastavBlok(x, y, z, A); vodaMeni = false; }
      if (!get(x, y, z) && l >= 99 && !tvarIdx.has(i)) prepniVodniBlok(x, y, z, VODA);
      else if (id === VODA && l < 60) prepniVodniBlok(x, y, z, A);
    }
    // plná buňka ↔ vodní blok: nic se nepřekresluje ani nepřepočítává světlo (vodu kreslí vodní mesh, voda světlo nestíní)
    function prepniVodniBlok(x, y, z, id) {
      setRaw(x, y, z, id); zmeny.set(x + ',' + y + ',' + z, id); sit?.posliBlok(x, y, z, id);
    }
    let dalsiKrokVody = 0, dalsiProbuzeni = 0, dalsiUlozeniVody = 0, dalsiPrestavbaVody = 0, dalsiPramen = 0, dalsiVsak = 0, dalsiDest = 0;
    function krokVody() {
      const seznam = [...wAktivni].sort((a, b) => a - b);     // nižší buňky dřív (idx roste s výškou)
      wAktivni.clear();
      let n = 0, plno = W.size > MAX_BUNEK;
      const t0 = performance.now();
      for (const i of seznam) {
        if (++n > 1200 || (n % 64 === 0 && performance.now() - t0 > 3)) { wAktivni.add(i); continue; }   // nejvýš ~3 ms za krok
        const [x, y, z] = idxXYZ(i);
        if (Math.abs(x - H.pos.x) > 60 || Math.abs(z - H.pos.z) > 60) { if (W.has(i)) wSpici.add(i); continue; }
        const cap = kapacitaVody(x, y, z);
        let l = W.get(i) || 0;
        if (cap <= 0) { if (l && get(x, y, z) !== VODA) nastavW(x, y, z, 0); continue; }
        const l0 = l;
        // zdroje kolem (jezero, pramen): dolévají do své hladiny
        if (!plno) for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
          if (!jeZdrojVody(x + dx, y + dy, z + dz) || (dy < 0 && get(x, y - 1, z) !== PRAMEN)) continue;   // pramen vyvěrá i nahoru
          const cil = dy > 0 ? cap : Math.min(cap, litryDoVysky(x, y, z, y + HLADINA_ZDROJE));
          if (l < cil) l = Math.min(cil, l + 30);
        }
        if (l > 0.05 && y > 0) {                                 // 1) pád dolů
          const capD = kapacitaVody(x, y - 1, z);
          if (capD > 0) {
            const ld = W.get(idx(x, y - 1, z)) || 0, p = Math.min(l, capD - ld);
            if (p > 0.01) { nastavW(x, y - 1, z, ld + p); l -= p; aktivujVodu(x, y - 1, z); }
          } else if (get(x, y - 1, z) === VODA && !W.has(idx(x, y - 1, z))) l = 0;   // vtekla do jezera
        }
        if (l > MIN_VRSTVA) {                                    // 2) do stran k nižší hladině
          const S = vyskaHladiny(x, y, z, l), kam = [];
          for (const [dx, dz] of S4) {
            const X = x + dx, Z = z + dz, c2 = kapacitaVody(X, y, Z);
            if (c2 <= 0) { if (get(X, y, Z) === VODA && !W.has(idx(X, y, Z)) && S > y + HLADINA_ZDROJE + 0.01) kam.push([X, Z, y + HLADINA_ZDROJE, 0, Infinity, true]); continue; }
            const l2 = W.get(idx(X, y, Z)) || 0, dolu = kapacitaVody(X, y - 1, Z) > (W.get(idx(X, y - 1, Z)) || 0) + 0.5;
            const S2 = dolu ? y - 0.5 : vyskaHladiny(X, y, Z, l2);   // pod sousedem je volno → voda tam steče (svah)
            if (S - S2 > 0.004) kam.push([X, Z, S2, l2, c2, false]);
          }
          const podil = 1 / (kam.length + 1);
          let odteklo = 0;
          for (const [X, Z, S2, l2, c2, jezero] of kam) {
            let p = Math.min((S - S2) * 100 * podil * 0.9, l - MIN_VRSTVA, c2 - l2);
            if (p <= 0.01) continue;
            if (!jezero) { nastavW(X, y, Z, l2 + p); aktivujVodu(X, y, Z); }
            l -= p; odteklo += p;
          }
          // eroze: silný proud vymílá měkké dno a břehy
          if (odteklo > 6 && Math.random() < 0.002 * odteklo) {
            const [ex, ey, ez] = Math.random() < 0.5 ? [x, y - 1, z] : [x + (Math.random() < 0.5 ? 1 : -1), y, z];
            if (MEKKE.has(get(ex, ey, ez)) && ey > 1 && !zmeny.has(ex + ',' + ey + ',' + ez)) {
              nastavBlok(ex, ey, ez, A); aktivujVodu(ex, ey, ez);
              if (!statek.eroze && Math.hypot(x - H.pos.x, z - H.pos.z) < 20) { statek.eroze = 1; ukazZpravu('Proud vymlel kus břehu – tekoucí voda pomalu prohlubuje koryto (eroze).', true); }
            }
          }
        }
        if (Math.abs(l - l0) > 0.05) { nastavW(x, y, z, l); aktivujVodu(x, y, z); }
        else if (l !== l0) nastavW(x, y, z, l);
      }
    }
    // tající sníh, déšť, prameny, vsakování a odpar
    function pridejVodu(x, y, z, l) { if (kapacitaVody(x, y, z) > 0) { nastavW(x, y, z, (W.get(idx(x, y, z)) || 0) + l); aktivujVodu(x, y, z); } }
    function aktualizujPrameny() {
      if (rezim !== 'uvnitr' || !ridimSvet()) return;
      if (cas > dalsiPramen) {
        dalsiPramen = cas + 2;
        for (const [x, y, z] of PRAMENY) if (Math.hypot(x - H.pos.x, z - H.pos.z) < 60 && get(x, y, z) === PRAMEN) aktivujVodu(x, y + 1, z), aktivujVodu(x + 1, y, z), aktivujVodu(x - 1, y, z), aktivujVodu(x, y, z + 1), aktivujVodu(x, y, z - 1);
        if (cas > dalsiProbuzeni) {                              // spící voda u hráče se znovu počítá
          dalsiProbuzeni = cas + 4;
          for (const i of wSpici) { const [x, , z] = idxXYZ(i); if (Math.abs(x - H.pos.x) < 56 && Math.abs(z - H.pos.z) < 56) { wAktivni.add(i); wSpici.delete(i); } }
        }
      }
      if (prsi && cas > dalsiDest) {                             // déšť: kapky se slévají v louže a v jamkách
        dalsiDest = cas + 1;
        for (let k = 0; k < 10; k++) {
          const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 24), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 24);
          if (!uvnitr(x, 0, z)) continue;
          const y = vrchSloupce(x, z); if (y >= NY || get(x, y - 1, z) === VODA || LISTOVE.has(get(x, y - 1, z))) continue;
          if (W.size > 1500 || (MEKKE.has(get(x, y - 1, z)) && !W.has(idx(x, y, z)))) continue;   // do půdy se déšť vsákne, louže jen na skále a v jamkách s vodou
          pridejVodu(x, y, z, 1.5);
        }
      }
      if (cas > dalsiVsak) {                                     // vsakování do měkké půdy, odpar v horku
        dalsiVsak = cas + 4;
        const horko = teplotaVenku() > 15 && !jeNoc() && !prsi;
        let n = 0;
        for (const [i, l] of W) {
          if (++n > 600) break;
          const [x, y, z] = idxXYZ(i);
          if (Math.abs(x - H.pos.x) > 60 || Math.abs(z - H.pos.z) > 60) continue;
          const pod = get(x, y - 1, z), id = get(x, y, z);
          let ub = (pod === PISEK ? 0.8 : MEKKE.has(pod) ? 0.15 : 0) * 4;
          if (horko && id !== VODA && l < 30) ub += 0.3;
          if (l < MIN_VRSTVA && !ub) ub = 0.2;                     // tenká louže časem zmizí
          if (ub > 0) {
            nastavW(x, y, z, l - ub); if (Math.floor((l - ub) / 5) !== Math.floor(l / 5)) aktivujVodu(x, y, z);
            if (pod === PISEK && !statek.vsak && Math.hypot(x - H.pos.x, z - H.pos.z) < 16) { statek.vsak = 1; ukazZpravu('Voda se vsakuje do země. Písek propustí vodu rychle, hlína pomalu a skálou neprojde – tak vzniká podzemní voda a prameny.', true); }
          }
        }
      }
    }
    // kreslení: hladina v každém kousku zvlášť (rychlé, bez přepočtu světla)
    function prestavVoduKusu(ki) {
      const stary = vodniMeshe.get(ki); if (stary) { mapa.remove(stary); stary.geometry.dispose(); vodniMeshe.delete(ki); }
      const bunky = wKus.get(ki); if (!bunky?.size) return;
      const o = { p: [], u: [], c: [], i: [] }, t = BL[VODA].t[0];
      const sl = t % DLAZDIC, ra = Math.floor(t / DLAZDIC), e = 0.002;
      const U = (f) => (sl + e + f * (1 - 2 * e)) / DLAZDIC, V = (f) => 1 - (ra + e + f * (1 - 2 * e)) / RADKU;
      const quad = (pts, st) => { const n2 = o.p.length / 3; for (const [px, py, pz, a, b] of pts) { o.p.push(px, py, pz); o.u.push(U(a), V(b)); o.c.push(st, st, st); } o.i.push(n2, n2 + 1, n2 + 2, n2 + 2, n2 + 1, n2 + 3); };
      for (const i of bunky) {
        const [x, y, z] = idxXYZ(i), l = W.get(i); if (!l) continue;
        const tv = tvarIdx.size ? tvarBloku(x, y, z) : null;
        const nad = get(x, y + 1, z), vodaNad = (W.get(idx(x, y + 1, z)) || 0) > 0.05 || nad === VODA;
        const h = tv ? hladina(tv, l) : (vodaNad && l > 97 ? 1 : Math.min(0.99, Math.max(0.02, l / 100)));
        const st = Math.max(0.35, jasV(x, y + 1, z));
        const cols = tv ? [0, 1, 2, 3].filter((c) => tv[c] / 4 < h - 0.004).map((c) => [(c & 1) * 0.5, (c >> 1) * 0.5, 0.5, tv[c] / 4]) : [[0, 0, 1, 0]];
        for (const [ox, oz, w2, dno] of cols) {
          const x0 = x + ox, z0 = z + oz, x1 = x0 + w2, z1 = z0 + w2, y0 = y + dno, y1 = y + h;
          if (!(vodaNad && h >= 1)) quad([[x0, y1, z1, 0, 1], [x1, y1, z1, 1, 1], [x0, y1, z0, 0, 0], [x1, y1, z0, 1, 0]], st);   // hladina (ne pod další vodou)
          for (const [dx, dz] of S4) {                                                                        // boky, kde vedle není voda
            if (tv) { const cx2 = (ox ? 1 : 0) + dx, cz2 = (oz ? 1 : 0) + dz; if (cx2 >= 0 && cx2 <= 1 && cz2 >= 0 && cz2 <= 1) continue; }   // uvnitř bloku navazuje sousední sloupek
            const n2 = get(x + dx, y, z + dz); if (n2 && BL[n2]?.pevny && !BL[n2]?.kytka && !BL[n2]?.pruhl && !tvarBloku(x + dx, y, z + dz)) continue;
            const ls = W.get(idx(x + dx, y, z + dz)) || 0;
            if (ls >= l || (n2 === VODA && !W.has(idx(x + dx, y, z + dz)))) continue;
            const y0s = Math.max(y0, y + Math.min(0.99, ls / 100));                                         // bok jen nad hladinou souseda
            const ax = dx > 0 ? x1 : x0, az = dz > 0 ? z1 : z0;
            if (dx) quad([[ax, y0s, dx > 0 ? z0 : z1, 0, 0], [ax, y0s, dx > 0 ? z1 : z0, 1, 0], [ax, y1, dx > 0 ? z0 : z1, 0, h], [ax, y1, dx > 0 ? z1 : z0, 1, h]], st * 0.8);
            else quad([[dz > 0 ? x1 : x0, y0s, az, 0, 0], [dz > 0 ? x0 : x1, y0s, az, 1, 0], [dz > 0 ? x1 : x0, y1, az, 0, h], [dz > 0 ? x0 : x1, y1, az, 1, h]], st * 0.8);
          }
        }
      }
      if (!o.i.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
      g.setIndex(o.i); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, matPruhl); m.renderOrder = 1;
      mapa.add(m); vodniMeshe.set(ki, m);
    }
    // uložení a sdílení: truhly 'w,x,y,z' = { l }
    function ulozVodu(vse) {
      let n = 0;
      for (const i of wZmeny) {
        if (!vse && ++n > 80) break;
        wZmeny.delete(i);
        const [x, y, z] = idxXYZ(i), k = 'w,' + x + ',' + y + ',' + z, l = W.get(i);
        if (l) { const o2 = { l: +l.toFixed(1) }; truhly.set(k, o2); sit?.posliTruhlu?.(k, o2); }
        else if (truhly.has(k)) { truhly.delete(k); sit?.posliTruhlu?.(k, null); }
      }
    }
    function nactiVodu() {                                       // po načtení světa (i převod starých jamek)
      W.clear(); wKus.clear(); wAktivni.clear(); wSpici.clear();
      for (const m of vodniMeshe.values()) { mapa.remove(m); m.geometry.dispose(); }
      vodniMeshe.clear();
      for (const [k, o2] of [...truhly]) {
        let x, y, z, l;
        if (k.startsWith('w,')) { [, x, y, z] = k.split(',').map(Number); l = o2?.l; }
        else if (k.startsWith('nadrz,')) { [, x, y, z] = k.split(',').map(Number); l = o2?.vodaL; truhly.delete(k); }
        else if (k.startsWith('tvar,') && o2?.vodaL) { [, x, y, z] = k.split(',').map(Number); l = o2.vodaL; delete o2.vodaL; }
        else continue;
        if (!(l > 0) || !uvnitr(x, y, z)) continue;
        const i = idx(x, y, z), ki = kusVody(x, z);
        W.set(i, l); let s2 = wKus.get(ki); if (!s2) wKus.set(ki, s2 = new Set()); s2.add(i);
        wSpici.add(i); wKusyPrestavet.add(ki);
      }
    }
    function aktualizujVodu() {
      if (rezim !== 'uvnitr') return;
      if (ridimSvet() && cas > dalsiKrokVody) { dalsiKrokVody = cas + 0.12; krokVody(); }
      if (cas > dalsiPrestavbaVody && wKusyPrestavet.size) {
        dalsiPrestavbaVody = cas + 0.25;
        let n = 0; for (const ki of wKusyPrestavet) { if (++n > 3) break; wKusyPrestavet.delete(ki); prestavVoduKusu(ki); }
      }
      if (cas > dalsiUlozeniVody && wZmeny.size) { dalsiUlozeniVody = cas + 2; ulozVodu(false); }
    }

    // bláto: v dešti hlína nasákne, pak pomalu schne (v teple rychleji)
    let blato = 0;
    function aktualizujBlato(dt) {
      blato = prsi && silaSnehu < 0.4 ? Math.min(1, blato + dt / 90) : Math.max(0, blato - dt / (teplotaVenku() > 15 ? 120 : 400));
    }
    // laviny: na strmém svahu s hlubokým sněhem se může sníh utrhnout a sjet dolů (víc v oblevě)
    let dalsiLavina = 0;
    function laviny() {
      if (cas < dalsiLavina || !ridimSvet() || rezim !== 'uvnitr') return;
      dalsiLavina = cas + 3;
      const x0 = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 30), z0 = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 30);
      if (!uvnitr(x0, 0, z0)) return;
      const y0 = vrchSloupce(x0, z0) - 1;
      if (get(x0, y0, z0) !== SNIH_VRSTVA3 || y0 < 18) return;
      const strmy = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]].some(([dx, dz]) => vrchSloupce(x0 + dx, z0 + dz) <= y0 - 2);   // sklon nad 30°
      if (!strmy || Math.random() > (teplotaVenku() > 0 ? 0.5 : 0.15)) return;
      let x = x0, z = z0, y = y0, nabrano = 0, zasah = false;
      const cesta = [];
      for (let krok = 0; krok < 16; krok++) {
        for (let r = 0; r < 3; r++) { const id = get(x, y, z); if (jeSnih(id) || id === SNIH_BLOK) { nastavBlok(x, y, z, A); nabrano++; y--; } else break; }
        cesta.push([x, z]);
        if (Math.hypot(x + 0.5 - H.pos.x, z + 0.5 - H.pos.z) < 2.5 && Math.abs(vrchSloupce(x, z) - H.pos.y) < 3) zasah = true;
        let nej = null;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h2 = vrchSloupce(x + dx, z + dz); if (h2 <= vrchSloupce(x, z) && (!nej || h2 < nej[2])) nej = [x + dx, z + dz, h2]; }
        if (!nej || !uvnitr(nej[0], 0, nej[1])) break;
        x = nej[0]; z = nej[1]; y = vrchSloupce(x, z) - 1;
        if (nej[2] >= vrchSloupce(cesta[cesta.length - 1][0], cesta[cesta.length - 1][1]) && krok > 4) break;   // dojela na rovinu
      }
      // sníh se nahrne na konci laviny
      for (let i = 0; i < Math.min(nabrano, 12); i++) { const [cx, cz] = cesta[cesta.length - 1 - (i % Math.min(3, cesta.length))]; const h2 = vrchSloupce(cx, cz); if (h2 < NY - 1) nastavBlok(cx, h2, cz, SNIH_BLOK); }
      if (Math.hypot(x0 - H.pos.x, z0 - H.pos.z) < 40) {
        zvuky.hrom?.();
        if (zasah && hra === 'preziti') zran(3, 'Strhla tě lavina!');
        if (!statek.lavina || zasah) { statek.lavina = 1; ukazZpravu('Lavina! Na strmém svahu se utrhl těžký sníh a sjel dolů. Laviny hrozí hlavně při oblevě a na svazích bez lesa.', false); }
      }
    }
    // eroze půdy: déšť splachuje holou hlínu a písek ze svahu dolů; tráva a stromy půdu drží kořeny
    let dalsiSplach = 0;
    function erozePudy() {
      if (!prsi || cas < dalsiSplach || !ridimSvet() || rezim !== 'uvnitr') return;
      dalsiSplach = cas + 1.5;
      for (let pokus = 0; pokus < 6; pokus++) {
        const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 20), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 20);
        if (!uvnitr(x, 0, z)) continue;
        const y = vrchSloupce(x, z) - 1, id = get(x, y, z);
        if (![HLINA, PISEK, HLINA_PUL, POLE].includes(id)) continue;
        const nizsi = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [x + dx, z + dz, vrchSloupce(x + dx, z + dz)]).filter((n) => n[2] <= y);
        if (!nizsi.length || Math.random() > 0.35) continue;
        const [nx, nz, ny] = nizsi[0];
        nastavBlok(x, y, z, id === HLINA_PUL ? A : HLINA_PUL);
        if (!get(nx, ny, nz)) nastavBlok(nx, ny, nz, get(nx, ny - 1, nz) === VODA ? A : HLINA_PUL);   // spláchnutá hlína se usadí níž (v řece se odnese)
        if (!statek.splach && Math.hypot(x - H.pos.x, z - H.pos.z) < 16) { statek.splach = 1; ukazZpravu('Déšť splachuje holou hlínu ze svahu dolů (eroze půdy). Tráva a stromy drží půdu kořeny – proto se svahy zalesňují.', true); }
      }
    }
    // sníh roztál na slunci → kousek vody steče ze svahu
    function tajiSnih(x, y, z) {
      if (!ridimSvet()) return;
      pridejVodu(x, y, z, 12);                                     // vrstva sněhu dá asi 12 l vody
      if (!statek.tani && Math.hypot(x - H.pos.x, z - H.pos.z) < 25) { statek.tani = 1; ukazZpravu('Sníh taje a voda stéká z kopců do údolí. Na jaře proto řeky stoupají.', true); }
    }
    // ---------- vítr: směr a síla (kouř, sníh, požár, větrná eroze na kopcích) ----------
    let vitrSmer = 0, vitrSila = 0.3, dalsiVitrZmena = 0, dalsiVetrnaEroze = 0;
    const SMERY_NAZVY = ['severní', 'severovýchodní', 'východní', 'jihovýchodní', 'jižní', 'jihozápadní', 'západní', 'severozápadní'];
    const nazevVetru = () => SMERY_NAZVY[Math.round(((vitrSmer % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 4)) % 8];   // odkud fouká
    const vitrX = () => -Math.sin(vitrSmer) * vitrSila, vitrZ = () => Math.cos(vitrSmer) * vitrSila;   // kam fouká (sever = −z)
    function aktualizujVitr() {
      if (cas > dalsiVitrZmena) {
        dalsiVitrZmena = cas + 20;
        const n = Math.floor(Date.now() / 60000);
        vitrSmer = hash(n, 41, seed) * Math.PI * 2;
        vitrSila = (posledniPocasi === 'vanice' || posledniPocasi === 'bourka' ? 1 : posledniPocasi === 'jasno' ? 0.25 : 0.55) * (0.7 + hash(n, 42, seed) * 0.3);
      }
      // větrná eroze: na kopcích (nad 16) vítr obrušuje hrany měkkých bloků (písek, hlína, sníh)
      if (vitrSila < 0.6 || cas < dalsiVetrnaEroze || !ridimSvet() || rezim !== 'uvnitr' || hra !== 'preziti') return;
      dalsiVetrnaEroze = cas + 4;
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 20), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 20), y = vrchSloupce(x, z) - 1;
        if (y < 16 || !uvnitr(x, y, z)) continue;
        const id = get(x, y, z);
        if (!(id === PISEK || id === HLINA || id === SNIH_BLOK || id === ZELEZITA_PUDA)) continue;
        const volne = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !pevne(x + a, y, z + b)).length;
        if (volne >= 2 && Math.random() < 0.25) { nastavBlok(x, y, z, A); if (!statek.vetrnaEroze) { statek.vetrnaEroze = 1; ukazZpravu('Silný vítr na kopci obrousil hranu měkké hlíny – větrná eroze. Tvrdý kámen vydrží déle.', true); } break; }
      }
    }

    // ---------- dech pod vodou ----------
    //  Pod vodou vydržíš asi 15 s, ve hloubce (tlak) méně. Pak se topíš.
    let dech = 15, dalsiTopeni = 0, zpravaHloubky = 0;
    function aktualizujDech(dt) {
      if (rezim !== 'uvnitr' || hra !== 'preziti') { dech = 15; return; }
      const hlava = get(Math.floor(H.pos.x), Math.floor(H.pos.y + OKO), Math.floor(H.pos.z)) === VODA && !naLodi;
      if (!hlava) { dech = Math.min(15, dech + dt * 4); return; }
      let hloubka = 0; for (let y = Math.floor(H.pos.y + OKO) + 1; y < NY && get(Math.floor(H.pos.x), y, Math.floor(H.pos.z)) === VODA; y++) hloubka++;
      dech -= dt * (1 + hloubka * 0.25);
      if (hloubka >= 3 && cas > zpravaHloubky) { zpravaHloubky = cas + 15; ukazZpravu('Hluboko pod vodou je velký tlak (každých 10 m o 1 atmosféru víc) – bolí uši a rychleji ti dochází dech.', false); }
      if (dech <= 0 && cas > dalsiTopeni && maxZivotu()) { dalsiTopeni = cas + 2; zran(1, 'Topíš se! Vyplav na hladinu.'); }
    }

    // ---------- váha nákladu ----------
    const VAHA = { [HRNEC_VODA]: 6, [HRNEC_CISTA]: 6, [LAHEV_CISTA]: 1.2, [KBELIK_VODA]: 11.5, [DZBAN_VODA]: 24, [DZBAN]: 4, [KBELIK]: 1.5, [KMEN]: 20, [KAMEN]: 15, [CIHLY]: 15, [PRKNA]: 5, [POLENO]: 3, [POLENO_SUCHE]: 2, [HLINA]: 12, [PISEK]: 14, [SNIH_BLOK]: 8, [LED]: 9,
      [ZELEZO_RUDA]: 12, [MED_RUDA]: 12, [CIN_RUDA]: 12, [ZELEZO]: 8, [MED]: 9, [CIN]: 7, [BRONZ]: 9, [OCEL]: 8, [MINCE]: 0.2, [UHLI]: 2, [KLACKY]: 0.5,
      [KOZESINA]: 4, [MASO]: 2, [KOST]: 1, [SANE]: 15, [VUZ]: 60, [VOR]: 80, [CLUN]: 60, [AUTO]: 900, [LOKOMOTIVA]: 9000 };
    const NOSNOST = 120;                                // kg, kolik uneseš bez zpomalení
    const vahaBatohu = () => Object.entries(batoh).reduce((a, [id, n]) => a + (typeof n === 'number' ? (VAHA[/^\d+$/.test(id) ? +id : id] ?? 0.5) * n : 0), 0);
    let zpravaVahy = 0;
    function nasobekVahy() {
      const kg = vahaBatohu();
      if (kg <= NOSNOST) return 1;
      if (cas > zpravaVahy) { zpravaVahy = cas + 20; ukazZpravu('Neseš ' + Math.round(kg) + ' kg – moc! Jdeš pomalu. Těžké věci vez na saních nebo voze, nebo je ulož.', false); }
      return Math.max(0.35, NOSNOST / kg);
    }

    // ---------- ozvěna (klávesa Z) ----------
    function zavolej() {
      if (rezim !== 'uvnitr') return;
      const ray = paprsekStred().clone();
      mapa.updateMatrixWorld(true); const o = ray.origin.clone().applyMatrix4(inv.copy(mapa.matrixWorld).invert()), d = ray.direction.clone().transformDirection(inv);
      let vzd = null;
      for (let t = 2; t < 80; t += 0.5) { if (pevne(Math.floor(o.x + d.x * t), Math.floor(o.y + d.y * t), Math.floor(o.z + d.z * t))) { vzd = t; break; } }
      zvuky.klik?.();
      if (vzd === null) { ukazZpravu('Haló! … Žádná ozvěna – před tebou není stěna, od které by se zvuk odrazil.', false); return; }
      const zpozdeni = 2 * vzd / 340;
      setTimeout(() => zvuky.klik?.(), Math.max(60, zpozdeni * 1000 * 8));
      ukazZpravu('Haló! Ozvěna se vrátila za ' + zpozdeni.toFixed(2).replace('.', ',') + ' s → stěna je asi ' + Math.round(vzd) + ' m daleko. (Zvuk letí 340 m/s, tam a zpět: s = v · t / 2.)', true);
    }

    // ---------- kompas, teploměr, sluneční hodiny ----------
    const SMER_POHLEDU = ['sever', 'severovýchod', 'východ', 'jihovýchod', 'jih', 'jihozápad', 'západ', 'severozápad'];
    const smerKompasu = () => SMER_POHLEDU[Math.round(((-pc.yaw % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 4)) % 8];
    function teplotaMista(h) {
      if (!h) return Math.round(teplotaPocit);
      if (h.id === OHEN_HORI || h.id === OHEN) return 700;
      if (h.id === PEC || h.id === VYSOKA_PEC) return blizkoOhne(h.x, h.y, h.z, 1) ? 1100 : Math.round(teplotaVenku());
      if (h.id === VODA) return blizkoOhne(h.x, h.y, h.z, 1) ? Math.round(bodVaru()) : Math.max(0, Math.round(teplotaVenku()));
      if (jeLed(h.id) || jeSnih(h.id) || h.id === SNIH_BLOK) return Math.min(0, Math.round(teplotaVenku()));
      return Math.round(teplotaVenku());
    }
    const prilohyHud = () => {
      const t = [];
      if (NADOBY[drzim()] && pocet(drzim()) && rezim === 'uvnitr') { const n = NADOBY[drzim()]; const l = otevrena(drzim()); t.push('🫙 ' + (n.plna ? 'prázdná (objem ' + n.kap + ' l)' : 'V = ' + l.toString().replace('.', ',') + ' / ' + n.kap + ' l · m = ' + l.toString().replace('.', ',') + ' kg')); }
      if (pocet(KOMPAS) > 0 && rezim === 'uvnitr') {
        let zelezo = false; const px = Math.floor(H.pos.x), py = Math.floor(H.pos.y), pz = Math.floor(H.pos.z);
        for (let dy = -3; dy <= 2 && !zelezo; dy++) for (let dz = -3; dz <= 3 && !zelezo; dz++) for (let dx = -3; dx <= 3; dx++) { const id = get(px + dx, py + dy, pz + dz); if (id === ZELEZO_RUDA || id === ZELEZITA_PUDA || id === KOVADLINA || id === KOLEJ) { zelezo = true; break; } }
        t.push('🧭 ' + (zelezo ? SMER_POHLEDU[Math.floor(cas * 3) % 8] + ' ⚠ ruší železo' : smerKompasu()) + ' · vítr ' + nazevVetru());
        if (zelezo && !statek.kompasZelezo) { statek.kompasZelezo = 1; ukazZpravu('Střelka kompasu se točí! Blízko je železo – ruší magnetické pole. Tak se dřív hledala ložiska železné rudy.', true); }
      }
      if (drzim() === TEPLOMER && rezim === 'uvnitr') t.push('🌡 ' + teplotaMista(h0) + ' °C');
      if (dech < 15 && rezim === 'uvnitr') t.push('🫧 dech ' + Math.max(0, Math.ceil(dech)));
      if (vahaBatohu() > NOSNOST * 0.8) t.push('⚖ ' + Math.round(vahaBatohu()) + ' kg');
      return t.length ? ' · ' + t.join(' · ') : '';
    };
    function slunecniHodiny() {
      if (jeNoc()) { ukazZpravu('V noci sluneční hodiny nefungují – není stín.', false); return; }
      const h = Math.round((6 + denCas * 24) % 24);
      const obd = obdobiTed();
      ukazZpravu('Stín ukazuje asi ' + h + ' h. ' + (obd === 'zima' ? 'V zimě je slunce nízko a stíny jsou dlouhé.' : obd === 'leto' ? 'V létě je slunce vysoko a stíny jsou krátké.' : 'Na jaře a na podzim jsou dny a noci skoro stejně dlouhé.'), true);
    }

    // ---------- větrný mlýn, var podle výšky ----------
    const toceMlyn = (x, y, z) => vitrSila > 0.3 && vrchSloupce(x, z) - 1 <= y;   // lopatky musí být ve větru (nad mlýnem nic)
    const bodVaru = () => 100 - Math.max(0, H.pos.y - MORE) * 60 / 300;           // 1 blok ≈ 60 m výšky, každých 300 m o 1 °C méně

    // ---------- sáně: hybnost (po ledu a ze svahu jedou samy) ----------
    //  Na kluzkém povrchu (led, sníh) se sáně rozjedou ze svahu. Lehké i těžké zrychlují stejně (Galileo),
    //  ale těžké mají větší hybnost (p = m · v) a hůř se zastaví. Po trávě je tření velké a hned zastaví.
    let dalsiHybnost = 0;
    function hybnostSani(dt) {
      if (rezim !== 'uvnitr' || !ridimSvet()) return;
      for (const [k, o] of truhly) {
        if (!k.startsWith('sane,') || !o?._sane || k === tahnu) continue;
        const s2 = o._sane, m = saneModely.get(k); if (!m) continue;
        if (Math.hypot(s2.x - H.pos.x, s2.z - H.pos.z) > 32) continue;
        const pod = get(Math.floor(s2.x), Math.floor(s2.y - 0.05), Math.floor(s2.z)), vrstva = get(Math.floor(s2.x), Math.floor(s2.y + 0.05), Math.floor(s2.z));
        const treni = jeLed(pod) ? 0.02 : jeSnih(vrstva) || pod === SNIH_TRAVA || pod === SNIH_BLOK ? 0.06 : 0.5;
        s2.vx = s2.vx || 0; s2.vz = s2.vz || 0;
        // svah: najdi nižšího souseda
        if (treni < 0.2) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const y2 = vyskaZeme(s2.x + dx * 0.8, s2.z + dz * 0.8, s2.y + 0.5);
          if (s2.y - y2 >= 0.5 && s2.y - y2 < 3) { s2.vx += dx * 9.8 * 0.4 * dt; s2.vz += dz * 9.8 * 0.4 * dt; }
        }
        const v = Math.hypot(s2.vx, s2.vz); if (v < 0.05) { s2.vx = s2.vz = 0; continue; }
        const brzda = Math.max(0, v - treni * 9.8 * dt * 3) / v; s2.vx *= brzda; s2.vz *= brzda;
        const nx = s2.x + s2.vx * dt, nz = s2.z + s2.vz * dt, ny = vyskaZeme(nx, nz, s2.y + 0.6);
        if (ny - s2.y > 0.6 || pevne(Math.floor(nx), Math.floor(ny + 0.3), Math.floor(nz))) { s2.vx = s2.vz = 0; continue; }   // narazily
        s2.x = nx; s2.z = nz; s2.y = ny; s2.r = Math.atan2(s2.vx, s2.vz);
        if (cas > dalsiHybnost) { dalsiHybnost = cas + 0.3; sit?.posliTruhlu?.(k, o); }
        if (!statek.hybnost && v > 2) { statek.hybnost = 1; ukazZpravu('Sáně se rozjely samy ze svahu! Na ledu a sněhu je malé tření. Těžké sáně mají větší hybnost (p = m · v) – hůř se zastaví.', true); }
      }
    }

    // ---------- kladka: výtah s nákladem ----------
    function kladka(h) {
      let y = h.y - 1; while (y > 0 && !pevne(h.x, y, h.z)) y--;
      if (Math.hypot(H.pos.x - h.x - 0.5, H.pos.z - h.z - 0.5) > 1.5) { ukazZpravu('Stoupni si pod kladku a klikni na ni.', false); return; }
      H.pos.set(h.x + 0.5, h.y + 1, h.z + 0.5); H.vel.set(0, 0, 0);
      if (get(h.x, h.y + 1, h.z)) { H.pos.y = h.y - 1; }
      machni(); zvuky.klik?.();
      ukazZpravu('Kladka tě vytáhla nahoru i s nákladem (' + Math.round(vahaBatohu()) + ' kg). Volná kladka zmenší potřebnou sílu na polovinu.', true);
    }

    // ---------- oheň: palivo, zapálení, vyhasnutí a požár ----------
    const klicB = (x, y, z) => x + ',' + y + ',' + z;
    const HORLAVE = (id) => id === KMEN || id === PRKNA || id === CEDULE || id === TRZISTE || id === VODNI_KOLO || id === HRANICE || id === SPALEK || id === KOZLIK || LISTOVE.has(id) || id === PLOT || id === TRUHLARNA || id === TRUHLA || id === SKLAD || id === POSTEL || id === POSTEL_HLAVA
      || id === ZEBRIK || (id >= OBILI0 && id <= OBILI_ZRALE) || dilna.stromy.some((st) => st.kmen === id || st.listi === id);
    function prilozit(h, id) {
      const k = klicB(h.x, h.y, h.z), ted = Date.now();
      const konec = Math.min(ted + 600000, Math.max(ted, ohne.get(k) || 0) + PALIVO[id] * 1000);
      ohne.set(k, konec); pridej(id, -1); aktualizujVyber(); machni();
      sit?.posliOhen?.(k, konec);
      ukazZpravu('Přiloženo: ' + nazevPredmetu(id).toLowerCase() + '. Palivo vydrží ' + Math.round((konec - ted) / 1000) + ' s.', true);
      prekresli(); uloz();
    }
    // poleno (klacek, kmen) z hranice dřeva do 4 bloků od ohniště
    function prilozitZHranice(h) {
      for (const [k, id] of zmeny) {
        if (id !== HRANICE || !truhly.has(k)) continue;
        const [x, y, z] = k.split(',').map(Number);
        if (Math.max(Math.abs(x - h.x), Math.abs(y - h.y), Math.abs(z - h.z)) > 4) continue;
        const obsah = truhly.get(k), co = [POLENO_SUCHE, POLENO, KMEN, KLACKY].find((j) => (obsah[j] || 0) > 0);
        if (!co) continue;
        obsah[co]--; if (!obsah[co]) delete obsah[co];
        sit?.posliTruhlu?.(k, obsah);
        const kl = klicB(h.x, h.y, h.z), ted = Date.now();
        const konec = Math.min(ted + 600000, Math.max(ted, ohne.get(kl) || 0) + PALIVO[co] * 1000);
        ohne.set(kl, konec); sit?.posliOhen?.(kl, konec); machni();
        ukazZpravu('Z hranice přiloženo: ' + nazevPredmetu(co).toLowerCase() + '. Palivo vydrží ' + Math.round((konec - ted) / 1000) + ' s.' + (h.id === OHNISTE ? ' Zapal křesadlem.' : ''), true);
        uloz(); return true;
      }
      return false;
    }
    function zapal(h) {
      const k = klicB(h.x, h.y, h.z);
      machni(); pustUlomky({ x: h.x, y: h.y, z: h.z, id: OHEN, n: [0, 1, 0] }, 4, 0.4);
      if (!((ohne.get(k) || 0) > Date.now())) { ukazZpravu('Ohniště je prázdné. Nejdřív přilož klacky nebo kmen.', false); return; }
      if (Math.random() < 0.45) { nastavBlok(h.x, h.y, h.z, OHEN_HORI); statek.zapalil = 1; zvuky.rozbiti?.('drevo'); ukazZpravu('Hoří! Přikládej, ať nevyhasne. Dřevo dej dál od ohně.', true); }
      else ukazZpravu('Jen jiskry… křísni znovu.', false);
    }
    let dalsiOhen = 0;
    function zapalBlok(x, y, z) {
      const k = klicB(x, y, z);
      if ((get(x, y, z) === TRUHLA || get(x, y, z) === SKLAD) && truhly.has(k)) { truhly.delete(k); sit?.posliTruhlu?.(k, null); ukazZpravu('Truhla shořela i s věcmi!', false); }
      nastavBlok(x, y, z, OHEN); horeni.set(k, Date.now() + 6000 + Math.random() * 5000);
    }
    function aktualizujOhen() {
      if (cas < dalsiOhen) return;
      dalsiOhen = cas + 1;
      const ted = Date.now(), ridim = !sit?.jeOnline() || sit.jsemPestitel();
      const zdroje = [];
      for (const [k, id] of zmeny) {
        if (id !== OHEN_HORI && id !== OHEN) continue;
        const [x, y, z] = k.split(',').map(Number);
        zdroje.push([x, y, z, id, k]);
      }
      const pozar = pravidla().pozar > 0 && !sit?.bezPozaru?.();
      for (const [x, y, z, id, k] of zdroje) {
        if (id === OHEN_HORI) {
          if (!ohne.has(k)) ohne.set(k, ted + 60000);
          if (ohne.get(k) < ted && ridim) { nastavBlok(x, y, z, OHNISTE); continue; }   // došlo palivo
          if (ridim && (silaVanice > 0.6 || (prsi && silaSnehu > 0.6)) && vrchSloupce(x, z) === y + 1 && Math.random() < (prsi ? 0.06 : 0.03)) {   // vánice / déšť zhasne oheň pod širým nebem
            nastavBlok(x, y, z, OHNISTE);
            if (Math.hypot(x - H.pos.x, z - H.pos.z) < 14) ukazZpravu('Vítr sfoukl oheň! Zapal ho znovu – a ohniště příště postav pod střechu.', false);
            continue;
          }
          if (ridim && Math.random() < 0.3) {                // u ohně taje sníh a led
            const dx = Math.floor(Math.random() * 5) - 2, dy = Math.floor(Math.random() * 3) - 1, dz = Math.floor(Math.random() * 5) - 2, n = get(x + dx, y + dy, z + dz);
            if (jeSnih(n)) nastavBlok(x + dx, y + dy, z + dz, n === SNIH_VRSTVA3 ? SNIH_VRSTVA2 : n === SNIH_VRSTVA2 ? SNIH_VRSTVA : A);
            else if (jeLed(n)) nastavBlok(x + dx, y + dy, z + dz, get(x + dx, y + dy - 1, z + dz) === VODA ? VODA : A);
          }
        } else {
          if (!horeni.has(k)) horeni.set(k, ted + 7000);
          if (horeni.get(k) < ted) { horeni.delete(k); if (ridim) nastavBlok(x, y, z, A); continue; }
        }
        if (!pozar || !ridim) continue;
        // oheň přeskočí na dřevo, listí a truhly kolem (kámen ho zastaví)
        const sance = id === OHEN ? 0.2 : 0.06;
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = id === OHEN ? -1 : 0; dy <= (id === OHEN ? 1 : 2); dy++) {
          if (!dx && !dy && !dz) continue;
          if (HORLAVE(get(x + dx, y + dy, z + dz)) && Math.random() < sance * Math.max(0.3, 1 + 2 * (dx * vitrX() + dz * vitrZ()))) zapalBlok(x + dx, y + dy, z + dz);   // po větru se oheň šíří rychleji
        }
      }
      if (rezim === 'uvnitr' && hra === 'preziti') {
        const nohy = get(Math.floor(H.pos.x), Math.floor(H.pos.y + 0.2), Math.floor(H.pos.z));
        if (nohy === OHEN || nohy === OHEN_HORI) zran(1, 'Pálí to! Uteč z ohně.');
      }
    }
    // ---------- truhly ----------
    const KAPACITA_TRUHLY = 27;
    function otevriTruhlu(h) {
      if (karta) return;                                     // nejdřív dočti kartu objevu
      const k = klicB(h.x, h.y, h.z);
      if (!truhly.has(k)) truhly.set(k, {});
      const obsah = truhly.get(k);
      if (h.id === SKLAD && obsah._tym && sit?.jeOnline() && sit.mujTymId?.() !== obsah._tym) { ukazZpravu('Tohle je sklad jiného kmene.', false); return; }
      if (h.id === SKLAD) ukazZpravu('Sklad kmene: každé ráno kmen sní 1 jídlo a spálí 2 dřeva (klacky, polena, prkna, kmeny) na každého člena.', true);
      if (h.id === HRANICE) {
        otevriUloziste(k, { nazev: 'Hranice dřeva', kapacita: 4, filtr: (id) => DO_HRANICE.has(id),
          popis: 'Do hranice se skládají polena, klacky a kmeny (4 hromádky). Když je hranice do 4 bloků od ohniště, klikni na ohniště pravým s prázdnou rukou a přiloží se samo.' });
        return;
      }
      otevriUloziste(k, { nazev: h.id === SKLAD ? 'Sklad kmene' : 'Truhla', kapacita: KAPACITA_TRUHLY });
    }
    // úložiště s klíčem `k` v mapě truhly: filtr = co do něj patří, akce = tlačítka navíc (sáně)
    function otevriUloziste(k, { nazev, kapacita: mist, filtr = null, popis = '', akce = null }) {
      if (karta) return;
      const obsah = truhly.get(k); if (!obsah) return;
      const ulozit = () => { sit?.posliTruhlu?.(k, obsah); aktualizujVyber(); prekresli(); uloz(); };
      const doTruhly = (id, kolik = pocet(id)) => {
        if (filtr && !filtr(id)) { ukazZpravu(nazevPredmetu(id) + ' sem nepatří.', false); return; }
        const n = Math.min(kolik, vejdeSe(id, kolik, obsah, mist));
        if (!n) { ukazZpravu('Už se sem nic nevejde.', false); return; }
        obsah[id] = (obsah[id] || 0) + n; pridej(id, -n); pocitej('ulozeno', n); ulozit();
      };
      const zTruhly = (id, kolik = obsah[id] || 0) => {
        const n = pridej(id, Math.min(kolik, obsah[id] || 0));
        if (!n) { ukazZpravu('Batoh je plný.', false); return; }
        obsah[id] -= n; if (obsah[id] <= 0) delete obsah[id]; ulozit();
      };
      const cislo = (id) => (/^\d+$/.test(id) ? +id : id);
      if (renderer.xr.isPresenting || !uvnitrPC()) {           // VR / stůl: stránka Truhla na panelu
        otevrenaTruhla = { obsah, doTruhly, zTruhly, filtr, akce };
        pohled = 'truhla'; stranka = 0; prekresli(); return;
      }
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      pc.klavesy = {};
      karta = { zavri: ukazTruhlu({
        nazev, popis, akce: akce || (() => []),
        batoh: () => Object.entries(batoh).map(([id, n]) => ({ id, n, nazev: nazevPredmetu(cislo(id)), ikona: ikonaPredmetu(cislo(id)) })),
        truhla: () => Object.entries(obsah).filter(([, n]) => typeof n === 'number').map(([id, n]) => ({ id, n, nazev: nazevPredmetu(cislo(id)), ikona: ikonaPredmetu(cislo(id)) })),
        mista: () => ({ batoh: sloty() + '/' + kapacita(), truhla: sloty(obsah) + '/' + mist }),
        doTruhly: (id) => doTruhly(cislo(id)), zTruhly: (id) => zTruhly(cislo(id)),
        priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); },
      }) };
    }
    let otevrenaTruhla = null;

    // ---------- tábor kmene: každé ráno spotřebuje kmen ze skladu jídlo a dřevo ----------
    let byloNoc = null, posledniRano = 0;
    const DREVO = [KLACKY, PRKNA, KMEN, UHLI];
    function rano() {
      if (hra !== 'preziti' || !znamObjev('pristresek')) return;
      const tym = sit?.jeOnline() ? sit.mujTymId?.() : null;
      if (sit?.jeOnline() && !tym) return;                     // ve společném světě má sklad jen tým
      let sklad = null;
      for (const [k, id] of zmeny) if (id === SKLAD && truhly.has(k) && (!tym || truhly.get(k)._tym === tym)) { sklad = [k, truhly.get(k)]; break; }
      if (!sklad) { ukazZpravu('Ráno: kmen nemá sklad. Postav sklad kmene a nos do něj jídlo a dřevo.', false); return; }
      if (tym && !sit.smimZpracovatRano?.()) return;          // ráno zpracuje jen jeden člen týmu
      const [k, obsah] = sklad, clenu = tym ? Math.max(1, sit.clenuTymu?.() || 1) : 1;
      const vezmi = (seznam, kolik) => {
        let zbyva = kolik;
        for (const id of seznam) { const n = Math.min(zbyva, obsah[id] || 0); if (n) { obsah[id] -= n; zbyva -= n; if (!obsah[id]) delete obsah[id]; } if (!zbyva) break; }
        return kolik - zbyva;
      };
      const jidloId = Object.keys(obsah).filter((id) => JIDLO[id]);
      const snedli = vezmi(jidloId, clenu), spalili = vezmi(DREVO, clenu * 2);
      const ok = snedli >= clenu && spalili >= clenu * 2;
      sit?.posliTruhlu?.(k, obsah);
      if (tym) sit.zapisRano?.(ok, !ok ? (snedli < clenu ? 'jídlo' : 'dřevo') : '');
      else ranoKmene({ ok, chybi: snedli < clenu ? 'jídlo' : 'dřevo', dny: (statek.dny = (statek.dny || 0) + (ok ? 1 : 0)) });
      uloz();
    }
    function ranoKmene({ ok, chybi, dny }) {
      if (ok) { teplo = Math.min(10, teplo + 2); ukazZpravu('Kmen přečkal noc! Přežili jste už ' + dny + ' ' + (dny === 1 ? 'den' : dny < 5 ? 'dny' : 'dní') + '.', true); }
      else { jidlo = Math.max(0, jidlo - 3); teplo = Math.max(0, teplo - 3); posledniJidlo = -1; ukazZpravu('Ráno: kmeni chybělo ' + chybi + '! Všichni začínají den hladoví a prochladlí.', false); }
      kresliHlavicku();
    }

    // létání: učitel ve společném světě nebo kdokoli v Tvoření (F); rychlé přesuny po velké mapě
    let letani = false, stoupani = 0, zebrikVstup = 0;
    const muzeLetat = () => hra === 'tvoreni' || !!sit?.jsemSpravce();
    function prepniLetani() {
      if (!letani && !muzeLetat()) { ukazZpravu('Létat může učitel ve společném světě nebo kdokoli v Tvoření.', false); return; }
      letani = !letani; H.vel.y = 0;
      ukazZpravu(letani ? 'Létáš! Mezerník = nahoru, C = dolů, F = přistát.' : 'Přistáváš.', true);
    }

    let krokuUjito = 0;
    function fyzika(dt) {
      if (letani && !muzeLetat()) letani = false;
      if (naLodi) { plavba(dt); return; }
      const voda = get(Math.floor(H.pos.x), Math.floor(H.pos.y + .4), Math.floor(H.pos.z)) === VODA;
      const k = voda ? 0.55 : 1;
      const podNohama = get(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.05), Math.floor(H.pos.z));
      const naLedu = H.zem && !letani && jeLed(podNohama);            // na ledu se klouže: malé tření
      const zrychleni = Math.min(1, dt * (naLedu ? (nasobe.brusle === BRUSLE ? 2.2 : 1.4) : H.zem || letani ? 12 : 4));
      if (naLedu && nasobe.brusle === BRUSLE && !statek.bruslil) { statek.bruslil = 1; ukazZpravu('Jedeš na bruslích! Na ledu jsi rychlý, ale těžko se zastavuje.', true); }
      const nx = Math.floor(H.pos.x), nz = Math.floor(H.pos.z);
      const naZebriku = !letani && (get(nx, Math.floor(H.pos.y + 0.1), nz) === ZEBRIK || get(nx, Math.floor(H.pos.y + 1), nz) === ZEBRIK);
      H.vel.x += (pohyb.x * k - H.vel.x) * zrychleni;
      H.vel.z += (pohyb.z * k - H.vel.z) * zrychleni;
      if (letani) { H.vel.y += (stoupani - H.vel.y) * zrychleni; if (H.pos.y > NY + 12) H.vel.y = Math.min(0, H.vel.y); }
      else if (naZebriku) H.vel.y = zebrikVstup * 2.6;                   // po žebříku nahoru (W) a dolů (S)
      else if (voda) { H.vel.y -= 6 * dt; H.vel.y = Math.max(H.vel.y, -2.5); }
      else { H.vel.y -= pravidla().gravitace * dt; H.vel.y = Math.max(H.vel.y, -30); }
      const predX = H.pos.x, predZ = H.pos.z, padani = H.vel.y;
      posunVodorovne('x', H.vel.x * dt);
      posunVodorovne('z', H.vel.z * dt);
      H.zem = false;
      if (posunOsa('y', H.vel.y * dt)) {
        if (H.vel.y < 0) {
          H.zem = true;
          if (padani < -9) zvuky.dopad();
          const bloku = padani * padani / (2 * pravidla().gravitace);   // z jaké výšky jsem spadl
          if (bloku > 3.5 && !letani) zran(Math.floor(bloku - 3), 'Au, to byl pád!');
        }
        H.vel.y = 0;
      }
      // kroky podle toho, po čem se jde
      if (H.zem) {
        krokuUjito += Math.hypot(H.pos.x - predX, H.pos.z - predZ);
        pocitej('chuze', Math.hypot(H.pos.x - predX, H.pos.z - predZ));
        if (krokuUjito > 1.6) {
          krokuUjito = 0;
          zvuky.krok(zvuky.materialBloku(get(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.1), Math.floor(H.pos.z)), BL));
        }
      }
      if (H.pos.y < -5) najdiZem(...mistoStartu());
    }

    function prichytPaletuKRuce() {
      for (let i = 0; i < 2; i++) {
        if (ovladac(i).userData.zdroj?.handedness !== 'left') continue;
        const grip = renderer.xr.getControllerGrip(i);
        if (paleta.parent !== grip) {
          paleta.parent?.remove(paleta);
          grip.add(paleta);
          paleta.scale.setScalar(0.42);
          paleta.position.set(0.14, 0.04, 0.05);
          paleta.rotation.set(-Math.PI / 4, 0, 0);
        }
        return;
      }
    }

    nastavRezim('stul');
    if (prezitiZnovu) { uloz(); setTimeout(() => ukazZpravu('Přežití je nové: začínáš znovu v době ledové bez ničeho. Tvoje stavby zůstaly.', true), 1500); }
    if (lista.every((x) => x == null)) naplnListu(); else aktualizujVyber();
    prekresli();
    // na brýlích (prohlížeč umí VR) je výchozí ovládání VR, jinde PC
    if (!ovladaniUlozene) navigator.xr?.isSessionSupported?.('immersive-vr').then((umi) => {
      if (umi && !ovladaniUlozene) { ovladani = 'vr'; prekresli(); }
    }).catch(() => {});
    let bylVR = false, vinetaSila = 0, h0 = null;

    const vysledek = {
      koren,
      cile: () => (karta?.vr ? karta.vr.tlacitka() : zamceno || uvnitrPC() ? [] : tlacitkaPalety),   // na PC ve světě se kliká v HTML rozhraní
      kamera: PC_STUL,

      priPusteni(o) {                                   // Tvoření: spoušť puštěna = vytěžit
        if (!o || hra !== 'tvoreni') return;            // PC obsluhují vlastní posluchače
        const ray = paprsekOvladace(o).clone();
        if (mirisNaPaletu(ray)) return;
        vytez(trefBlok(ray));
      },
      priStisku(o) {                                    // grip = položit
        if (!o) return;
        const ray = paprsekOvladace(o).clone();
        if (mirisNaPaletu(ray)) return;
        pouzij(ray);
      },

      aktualizuj(dt) {
        cas += dt;
        const vVR = renderer.xr.isPresenting;
        if (vVR !== bylVR) {
          bylVR = vVR;
          if (vVR) {                                     // nasazené brýle = vždy ovládání VR
            ovladani = 'vr';
            zvuky.odemkni();
            if (document.pointerLockElement === el) document.exitPointerLock();
            if (app.orbit) app.orbit.enabled = true;
          } else if (rezim === 'uvnitr') nastavRezim('stul');
          prekresli();
        }

        let jdu = 0;
        if (vVR) jdu = ovladaniVR(dt);
        if (rezim === 'uvnitr') {
          if (!vVR) ovladaniPC();
          fyzika(dt);
          svet.rotation.y = otoceni;
          mapa.position.set(-H.pos.x, -H.pos.y, -H.pos.z);
        }
        umistiPaletu(vVR);
        rozhrani.aktualizuj(uvnitrPC() && !zavritDilnu);
        rustSazenic();
        aktualizujAvatar(dt);
        aktualizujDen(dt);
        aktualizujZivoty(dt);
        aktualizujHlad(dt);
        aktualizujTeplo(dt);
        aktualizujOhen();
        aktualizujPocasi(dt);
        aktualizujKour(dt);
        aktualizujBourku(dt);
        aktualizujNemoci(dt);
        kontrolujUkolyHry();
        kontrolujVyzvy();
        aktualizujStatiku();
        aktualizujVodu(); hlidejPlynulost(dt);
        aktualizujVitr();
        aktualizujDech(dt);
        hybnostSani(dt);
        aktualizujPrameny(); erozePudy(); aktualizujBlato(dt); laviny();
        if (duha && cas > duhaDo) { mapa.remove(duha); duha.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); duha = null; }
        aktualizujPrekryv();
        aktualizujSane(dt);
        dokonciRychlouVyrobu();
        aktualizujObdobi();
        aktualizujKazeni();
        aktualizujRybareni(dt);
        aktualizujStopy(dt, h0);
        aktualizujZizen(dt);
        aktualizujLode(dt);
        aktualizujJeskyne(h0);
        aktualizujCedule();
        aktualizujSoutez();
        aktualizujVodniKola(dt);
        { const noc = jeNoc(); if (byloNoc && !noc && cas - posledniRano > 20) { posledniRano = cas; statek.dnu = (statek.dnu || 1) + 1; rano(); } byloNoc = noc; }
        rustPoli();
        aktualizujObvody(dt);
        stavejPostupne();
        aktualizujLezici(dt);
        if (cas > dalsiKontrolaObjevu) { dalsiKontrolaObjevu = cas + 6; for (const id of Object.keys(PODMINKY)) zkusObjev(id); }
        aktualizujOvoce();
        {                                                // nálada hudby: den, noc, nebo jeskyně (pod stropem a ve tmě)
          const hx = Math.floor(H.pos.x), hy = Math.floor(H.pos.y + 1.5), hz = Math.floor(H.pos.z);
          const vJeskyni = rezim === 'uvnitr' && hy >= 0 && hy < NY && svetlo[(hy * NZ + hz) * NX + hx] < 10;
          zvuky.hudbaTik(vJeskyni ? 'jeskyne' : jeNoc() ? 'noc' : 'den');
        }
        if (sit?.jeOnline() && (cas % 15) < dt) uloz();     // ve společném světě i pozici a hlad každých 15 s
        aktualizujMapu();
        aktualizujSpoluhrace(dt);
        if (sit) {
          sit.zobrazTlacitko(!vVR && !zavritDilnu && !rozhrani.jeOtevreno());
          if (sit.jeOnline() && bylUvnitr) {             // pozici posílám, až jsem byl ve světě
            let r = pc.yaw;
            if (vVR) { camera.getWorldDirection(smerHrace); smerHrace.applyAxisAngle(OSA_Y, -otoceni); r = Math.atan2(-smerHrace.x, -smerHrace.z); }
            sit.posliPozici({ x: H.pos.x, y: H.pos.y, z: H.pos.z, r });
            sit.aktualizujHlas({ x: H.pos.x, y: H.pos.y, z: H.pos.z, r });
          }
        }
        // postavičky: uvnitř světa reagují na hráče, na stole na místo, kam se ukazuje
        const kdeHrac = rezim === 'uvnitr' ? { x: H.pos.x, y: H.pos.y, z: H.pos.z, lakadlo: KRMIVO.has(drzim()) && znamObjev('chov'),
          ohrozeny: hra === 'preziti' && !!maxZivotu(), veVode: get(Math.floor(H.pos.x), Math.floor(H.pos.y + 0.5), Math.floor(H.pos.z)) === VODA }
          : posledniMireni ? { x: posledniMireni.x + .5, y: posledniMireni.y + 1, z: posledniMireni.z + .5 } : null;
        postavy.aktualizuj(dt, kdeHrac, pravidla().gravitace);

        // ztmavení okrajů jen při chůzi v brýlích
        const cil = vVR && rezim === 'uvnitr' ? Math.min(0.85, jdu * 0.85) : 0;
        vinetaSila += (cil - vinetaSila) * Math.min(1, dt * 6);
        const cervena = vVR ? zablesk : 0;                 // v brýlích při zranění zčervenají okraje
        vineta.material.color.setRGB(0.85 * cervena, 0, 0);
        vineta.material.opacity = Math.max(vinetaSila, cervena * 0.85);
        vineta.visible = vineta.material.opacity > 0.02;

        // na který blok se míří (obrys + délka paprsku)
        let h = null;
        if (vVR) {
          for (let i = 0; i < 2; i++) {
            const o = ovladac(i);
            const z = trefBlok(paprsekOvladace(o));
            const p = o.userData.paprsek;
            if (z && p && (p.scale.z >= 5 || z.vzdalenost < p.scale.z)) p.scale.z = Math.max(0.01, z.vzdalenost);
            if (z && (o.userData.zdroj?.handedness === 'right' || !h)) h = z;
          }
        } else if (zamceno) {
          h = trefBlok(paprsekStred());
        } else if (mysXY) {
          h = trefBlok(paprsekMysi(mysXY[0], mysXY[1]));
        }
        // Přežití: těží se, dokud se drží spoušť (na PC levé tlačítko)
        let tezim = null;
        if (hra === 'preziti') {
          if (vVR) {
            for (let i = 0; i < 2 && !tezim; i++) {
              const o = ovladac(i), gp = o.userData.zdroj?.gamepad;
              if (!gp?.buttons[0]?.pressed) continue;
              const ray = paprsekOvladace(o).clone();
              if (mirisNaPaletu(ray)) continue;
              tezim = { h: trefBlok(ray), gp };
            }
          } else if (mysDrzi && zamceno) {
            tezim = { h: trefBlok(paprsekStred()), gp: null };
          } else if (mysDrzi && mysXY) {
            const ray = paprsekMysi(mysXY[0], mysXY[1]).clone();
            if (!mirisNaPaletu(ray)) tezim = { h: trefBlok(ray), gp: null };
          }
        }
        // rána do zvířete (medvěda, žraloka…) má přednost před těžbou bloku
        if (tezim && rezim === 'uvnitr') {
          let ray = null;
          if (vVR) { for (let i = 0; i < 2 && !ray; i++) if (ovladac(i).userData.zdroj?.gamepad?.buttons[0]?.pressed) ray = paprsekOvladace(ovladac(i)).clone(); }
          else ray = zamceno ? paprsekStred().clone() : mysXY ? paprsekMysi(mysXY[0], mysXY[1]).clone() : null;
          const blok = tezim.h ? tezim.h.vzdalenost ?? 4 : 4;
          if (ray && postavy.zvireNaPaprsku(ray, Math.min(4, blok + 0.3))) {
            if (cas > dalsiUder) {
              dalsiUder = cas + 0.45;
              const vRuceU = drzim();
              const zv = postavy.uder(ray, 4, (vRuceU === OSTEP ? 3 : NASTROJE[vRuceU] ? 2 : 1) + (remeslo() === 'lovec' ? 1 : 0));
              machni(); zvuky.au?.();
              if (zv && !zv.ulovil && (zv.chovani === 'utoci' || zv.chovani === 'plave')) ukazZpravu(zv.n + ' utíká!', true);
            }
            tezim = null;
          }
        }
        let nasobek = 1;
        if (vVR && !tezim) {                               // ve VR jde těžit i dotykem ruky
          tezim = dotekRukou(dt);
          if (tezim) nasobek = 0.7 + Math.min(2, tezim.rychlost / 1.2);
        } else if (vVR) dotekRukou(dt);
        if (tezim) tez(tezim.h, dt, tezim.gp, nasobek); else zrusTezbu();
        prasklina.visible = tezba.postup > 0;
        if (prasklina.visible) {
          const vysT = vyskaZasahu(get(tezba.x, tezba.y, tezba.z));
          const sirT = sirkaZasahu(get(tezba.x, tezba.y, tezba.z)); prasklina.scale.set(sirT, vysT, sirT); prasklina.position.set(tezba.x + .5, tezba.y + vysT / 2, tezba.z + .5);   // praskliny jen tak vysoké jako blok
          const st = Math.min(STUPNU - 1, Math.floor(tezba.postup * STUPNU));
          if (prasklina.material.map !== texPraskliny[st]) { prasklina.material.map = texPraskliny[st]; prasklina.material.needsUpdate = true; }
        }
        aktualizujUlomky(dt);
        aktualizujRuku(dt, vVR, !!tezim);
        for (let i = letajici.length - 1; i >= 0; i--) {
          const l = letajici[i];
          l.zivot += dt;
          l.s.position.y += dt * l.rychlost;
          l.s.material.opacity = Math.max(0, 1 - l.zivot / 1.3);
          if (l.zivot > 1.3) { koren.remove(l.s); l.s.material.map.dispose(); l.s.material.dispose(); letajici.splice(i, 1); }
        }
        if (zprava && cas > zpravaDo) { zprava = ''; kresliHlavicku(); }

        obrys.visible = !!h;
        h0 = h;
        if (h) { const vys = vyskaZasahu(h.id), sir = sirkaZasahu(h.id); obrys.scale.set(sir, vys, sir); obrys.position.set(h.x + .5, h.y + vys / 2, h.z + .5); }   // rámeček jen tak vysoký jako blok
        if (h && rezim === 'stul') posledniMireni = h;
      },

      zrus() {
        renderer.setPixelRatio(puvodniRozliseni); renderer.setSize(window.innerWidth, window.innerHeight);
        for (const e of skryteNapovedy) e.style.display = '';
        if (napoveda) { delete napoveda.dataset.kostkov; for (const k of ['background', 'boxShadow', 'border', 'padding']) napoveda.style[k] = ''; }
        konec = true;
        zavritDilnu?.();
        el.removeEventListener('pointerdown', priDolu);
        el.removeEventListener('pointerup', priNahoru);
        document.removeEventListener('pointermove', priPohybu);
        document.removeEventListener('mousemove', priPohybuMysi);
        window.removeEventListener('keydown', priKlavese);
        window.removeEventListener('keyup', priPusteniKlavesy);
        window.removeEventListener('blur', priZtrateFokusu);
        el.removeEventListener('wheel', priKolecku);
        document.removeEventListener('pointerlockchange', priZamceni);
        document.removeEventListener('pointerlockerror', priChybeZamku);
        if (document.pointerLockElement === el) document.exitPointerLock();
        if (app.orbit) app.orbit.enabled = true;
        hud.remove(); prekryv.remove();
        { const vrTl = document.getElementById('VRButton'); if (vrTl) vrTl.style.visibility = ''; }
        rozhrani.zrus();
        sit?.zrus();
        scene.fog = null;
        if (tahnu) { const o = truhly.get(tahnu); if (o?._sane) { o._sane.t = null; sit?.posliTruhlu?.(tahnu, o); } tahnu = null; }
        zvuky.vitr?.(0);
        zrusRybareni(); for (const st of stopy) mapa.remove(st.m); stopy.length = 0;
        mapa.remove(vlocky); geoVlocek.dispose(); vlocky.material.dispose(); texVlocky.dispose();
        mapa.remove(oblacek); geoKoure.dispose(); oblacek.material.dispose(); texKoure.dispose();
        for (const sp of plameny.values()) { mapa.remove(sp); sp.material.dispose(); }
        camera.remove(vineta);
        zahodModelRuky(); drzak.parent?.remove(drzak);
        zavritEditor?.(); mikro.vycisti();
        obalMapy.remove(); stylMapy.remove(); zavriKartu();
        texPraskliny.forEach((t) => t.dispose()); geoUlomku.dispose(); matUlomku.forEach((m) => m.dispose());
        vineta.geometry.dispose(); vineta.material.map.dispose(); vineta.material.dispose();
        if (kameraPridana) scene.remove(camera);
        if (paleta.parent && paleta.parent !== koren) {
          paleta.parent.remove(paleta);
          paleta.traverse((x) => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); });
        }
        clearTimeout(ulozCas);
        try { localStorage.setItem(KLIC, stav()); } catch (e) {}
      },
    };
    return vysledek;
  },
};
