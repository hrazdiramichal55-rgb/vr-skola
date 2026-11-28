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

const NX = VELIKOST_SVETA, NZ = VELIKOST_SVETA, NY = 32, CH = 16, NCX = NX / CH, NCZ = NZ / CH, MORE = 9;
const KLIC = 'vr-skola-kostkov-v1';
const VERZE_PREZITI = 2;   // 2 = Přežití od doby ledové; starší uložené hry začnou Přežití znovu (stavby zůstanou)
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
const LED = 206, HRANICE = 207, SPALEK = 208, KOZLIK = 209;   // led na vodě, hranice dřeva, štípací špalek, pilařský kozlík                    // postel na dva bloky, sníh    // doba ledová: sníh, hořící ohniště, požár, truhla, sklad kmene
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
  [SNIH_BLOK]:     { n: 'Blok sněhu',      t: [162, 162, 162], pevny: 1, barva: '#e8f0f4' },
  [SNIH_TRAVA]:    { n: 'Zasněžená tráva', t: [162, 163, 2],   pevny: 1, barva: '#e8f0f4' },
  [LED]:           { n: 'Led',             t: [171, 171, 171], pevny: 1, pruhl: 1, barva: '#bfe4f4' },
  [HRANICE]:       { n: 'Hranice dřeva',   t: [173, 172, 173], pevny: 1, barva: '#8a5a30' },
  [SPALEK]:        { n: 'Štípací špalek',  t: [174, 175, 6],   pevny: 1, vyska: 0.6, barva: '#7a5530' },
  [KOZLIK]:        { n: 'Pilařský kozlík', t: [176, 177, 8],   pevny: 1, barva: '#a8743a' },
};
Object.assign(BL, blokyObvodu());               // logické obvody a Mikrokostka (kostkov-obvody.js)
// dlaždice 112–116 jsou kresby pece, postele a pochodně (posledního řádku atlasu se Dílna nedotkne)
const PRVNI_REZERVOVANA = 112;
const PALETA = [TRAVA, HLINA, KAMEN, PISEK, KMEN, LISTI, PRKNA, CIHLY, SKLO, UHLI_RUDA, ZELEZO_RUDA, TRUHLARNA, PEC, POCHODEN, POSTEL, POLE, PLOT, OBILI_ZRALE, ZEBRIK, LISTI_JABLKA, MED_RUDA, CIN_RUDA, OHNISTE, OHEN_HORI, TRUHLA, SKLAD, SNIH_TRAVA, SNIH_VRSTVA, SNIH_BLOK, VYSOKA_PEC, LED, HRANICE, SPALEK, KOZLIK, ...PALETA_OBVODU];   // + vlastní bloky, kytky a sazenice z Dílny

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
const JEDINE = new Set([OSTEP, KRESADLO, JEHLA, ODEV, VAK, CEPICE, BOTY, BRUSLE, SANE, PILA, OCEL_PILA]);
// oblečení: kam se obléká a kolik °C přidá (vak na zádech zvětší batoh)
const OBLECENI = { [CEPICE]: 'hlava', [ODEV]: 'telo', [BOTY]: 'nohy', [VAK]: 'zada', [BRUSLE]: 'brusle' };
const HREJE = { [CEPICE]: 4, [ODEV]: 8, [BOTY]: 4 };
const MISTA_NA_SOBE = [['hlava', 'Hlava'], ['telo', 'Tělo'], ['nohy', 'Nohy'], ['zada', 'Záda'], ['brusle', 'Brusle']];
// jak dobře materiál izoluje (1 = výborně, dřevo); kámen a cihly vedou teplo víc, sklo nejvíc
const IZOLACE = { 206: 0.6, 207: 1, 208: 1, 209: 1, 205: 0.85, 203: 1, 7: 1, 5: 0.95, 201: 1, 202: 1, 2: 0.7, 1: 0.7, 198: 0.85, 4: 0.6, 3: 0.4, 8: 0.45, 9: 0.15, 6: 0.5, 196: 0.4 };          // má se jen jeden kus (jako nástroj)
const PALIVO = { klacky: 30, 7: 45, 5: 120, uhli: 240, 6: 10, poleno: 75 };   // kolik sekund hoří: klacky, prkna, kmen, uhlí, listí, poleno
const DO_HRANICE = new Set([POLENO, KLACKY, KMEN]);                        // co se skládá do hranice dřeva
const JIDLO = { [JABLKO]: 2, [CHLEB]: 5, [SMAZENE]: 4, [MLEKO]: 3, [BUCHTA]: 8, [HRUSKA]: 2, [SVESTKA]: 1, [MASO]: 1, [PECENE]: 6 };   // kolik nasytí (z 10)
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
  [SNIH_BLOK]:     { tvrdost: 0.5, nastroj: 'lopata', dava: SNIH_BLOK },
  [SNIH_TRAVA]:    { tvrdost: 1, nastroj: 'lopata', dava: HLINA, navic: [SEMINKA, 0.1] },
  [LED]:           { tvrdost: 1.4, nastroj: 'krumpac', dava: LED },
  [HRANICE]:       { tvrdost: 2, nastroj: 'sekera', dava: HRANICE },
  [SPALEK]:        { tvrdost: 2, nastroj: 'sekera', dava: SPALEK },
  [KOZLIK]:        { tvrdost: 2, nastroj: 'sekera', dava: KOZLIK },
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
  { n: 'Kostěné brusle',   dava: [BRUSLE, 1],       potreba: [[KOST, 2], [KOZESINA, 1]], kde: 'ruka', objev: 'zima' },
  { n: 'Sáně',             dava: [SANE, 1],         potreba: [[PRKNA, 4], [KOST, 2], [KOZESINA, 1]], kde: 'truhlarna', objev: 'zima' },
  { n: 'Truhla',           dava: [TRUHLA, 1],       potreba: [[PRKNA, 8]], kde: 'truhlarna', objev: 'pristresek' },
  { n: 'Sklad kmene',      dava: [SKLAD, 1],        potreba: [[PRKNA, 8], [KOZESINA, 2]], kde: 'truhlarna', objev: 'pristresek' },
  { n: 'Dřevěné uhlí ×2',  dava: [UHLI, 2],         potreba: [[KMEN, 2]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Smažené vejce',    dava: [SMAZENE, 1],      potreba: [[VEJCE, 1]], kde: 'ohniste', objev: 'ohen' },
  { n: 'Chléb',            dava: [CHLEB, 1],        potreba: [[OBILI, 3]], kde: 'ohniste', objev: 'zemedelstvi' },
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
  { n: 'Ocelová pila',     dava: [OCEL_PILA, 1],    potreba: [[OCEL, 2], [KLACKY, 1]], kde: 'truhlarna', objev: 'ocel' },
  { n: 'Řezaná prkna ×6',  dava: [PRKNA, 6],        potreba: [[KMEN, 1]], nutne: [OCEL_PILA], kde: 'kozlik', objev: 'ocel' },
];
// tvary a postupy výroby skládáním (kostkov-vyroba-data.js)
const SESTAVY = sestavy({ KLACKY, PAZOUREK, BRONZ, OCEL, UHLI, KOST, KOZESINA, SNIH, KMEN, POLENO, PRKNA, VLNA, KAMEN, MED_RUDA, CIN_RUDA });
// nástroje, které se při výrobě nespotřebují: jak se jmenuje jejich místo a nápověda
const MISTO_NASTROJE = { [JEHLA]: ['nástroj na šití', 'Kůže se sešívá. Čím se šije?'], [PAZOUREK]: ['klíny na štípání', 'Klín musí být tvrdý a ostrý – z kamene, který se štípe.'],
  [PILA]: ['nástroj na řezání', 'Kmen se podél řeže pilou.'], [OCEL_PILA]: ['tenký nástroj na řezání', 'Tenká prkna nařeže jen ocelová pila.'] };
// kdy se objev nabídne: když hráč poprvé získá danou věc
const SPOUSTECE = { [KOZESINA]: 'odev', [PAZOUREK]: 'pazourek', [SEMINKA]: 'zemedelstvi', [MED_RUDA]: 'med', [MED]: 'bronz', [ZELEZO_RUDA]: 'zelezo', [ZELEZO]: 'ocel', [OCEL]: 'elektrina' };
// doba elektřiny: obvody a Mikrokostka (drát je z mědi)
for (const r of receptyObvodu({ KLACKY, KAMEN, UHLI, POCHODEN, ZELEZO })) {
  if (r.dava[0] === 154) r.potreba = [[MED, 1]];
  RECEPTY.push({ ...r, objev: 'elektrina' });
}
for (const r of RECEPTY) if (!r.kde) r.kde = 'truhlarna';      // nástroje
const PORADI_BATOHU = [KMEN, POLENO, PRKNA, KLACKY, UHLI, PILA, OCEL_PILA, BRUSLE, SANE, ZELEZO, ZELEZO_RUDA, POCHODEN, TRUHLARNA, PEC, POSTEL, PAZOUREK, KRESADLO, OSTEP, JEHLA, ODEV, CEPICE, BOTY, VAK, MASO, PECENE, KOZESINA, KOST, SNIH, SNIH_BLOK, LED, TRUHLA, SKLAD, HRANICE, SPALEK, KOZLIK, MED_RUDA, CIN_RUDA, MED, CIN, BRONZ, OCEL, OHNISTE, VYSOKA_PEC, CHLEB, JABLKO, HRUSKA, SVESTKA, SMAZENE, BUCHTA, MLEKO, VEJCE, OBILI, SEMINKA, VLNA, PLOT, ZEBRIK, ...PALETA_OBVODU, HLINA, PISEK, KAMEN, CIHLY, LISTI, SKLO];
const NAZVY_PREDMETU = { [KLACKY]: 'Klacky', [UHLI]: 'Uhlí', [ZELEZO]: 'Železo', [SEMINKA]: 'Semínka', [OBILI]: 'Obilí', [JABLKO]: 'Jablko',
  [CHLEB]: 'Chléb', [VEJCE]: 'Vejce', [SMAZENE]: 'Smažené vejce', [MLEKO]: 'Mléko', [VLNA]: 'Vlna', [BUCHTA]: 'Buchta',
  [HRUSKA]: 'Hruška', [SVESTKA]: 'Švestka', [PAZOUREK]: 'Pazourek', [MED]: 'Měď', [CIN]: 'Cín', [BRONZ]: 'Bronz', [OCEL]: 'Ocel',
  [MASO]: 'Syrové maso', [PECENE]: 'Pečené maso', [KOZESINA]: 'Kožešina', [KOST]: 'Kost', [OSTEP]: 'Oštěp', [KRESADLO]: 'Křesadlo',
  [JEHLA]: 'Kostěná jehla', [ODEV]: 'Kožešinový oděv', [VAK]: 'Kožený vak', [SNIH]: 'Sněhová koule', [CEPICE]: 'Kožešinová čepice', [BOTY]: 'Kožešinové boty',
  [POLENO]: 'Poleno', [BRUSLE]: 'Kostěné brusle', [SANE]: 'Sáně', [PILA]: 'Bronzová pila', [OCEL_PILA]: 'Ocelová pila' };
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
  napovedaPC: 'Kostičkový svět na stole. V Dílně (tlačítko na panelu vpravo) si nakreslíš vlastní bloky, kytky, stromy a postavičky a nastavíš pravidla hry. Na panelu taky přepneš, jestli hraješ na PC, nebo ve VR. Na PC klikni na „Vstoupit do světa“ a chodíš jako v počítačové hře (WASD, myš, E = batoh). Začínáš s prázdným batohem: podrž levé tlačítko na kmeni stromu a ve Výrobě si udělej prkna, klacky a nástroje.',

  spust(app) {
    const { scene, camera, renderer } = app;
    const koren = new THREE.Group();
    const NEBE = new THREE.Color(0x8ec5e6);
    scene.background = NEBE.clone();

    // ---------- data světa ----------
    const svetData = new Uint8Array(NX * NY * NZ);
    // světlo 0–15 v každém místě: 15 pod širým nebem, svítící bloky 14 a ubývá o 2 na blok.
    // Podzemí bez pochodní je tma. Listí a průhledné bloky světlo pouští.
    const svetlo = new Uint8Array(NX * NY * NZ);
    const LISTOVE = new Set([LISTI, LISTI_JABLKA, LISTI_HRUSKY, LISTI_SVESTKY]);
    const nepropousti = (id) => !!id && !!BL[id]?.pevny && !BL[id].pruhl && !BL[id].kytka && !LISTOVE.has(id);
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
          if (nebe && nepropousti(id)) nebe = false;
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
    let zivotyNactene = null;
    let jidlo = 10, posledniJidlo = -1, dalsiHlad = 0, statek = {};
    let dozravani = [];
    let objevy = new Set(), objevyTymu = new Set(), prezitiZnovu = false;
    let izolacePristresku = 0;
    let nasobe = { hlava: null, telo: null, nohy: null, zada: null, brusle: null };   // co má hráč na sobě
    let umim = {};                     // kolikrát hráč složil recept podle výkresu (3× = umí ho a vyrábí rychle)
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
    let vBatohu = Array(6).fill(null);                      // místa v batohu (id věcí)
    let ovladani = 'pc', ovladaniUlozene = false; // ovladani: 'pc' (myš a klávesnice) nebo 'vr' (brýle)
    try {
      const s = JSON.parse(localStorage.getItem(KLIC) || 'null');
      if (s && s.seed) {
        seed = s.seed; zmeny = new Map(s.zmeny || []);
        if (s.hra) hra = s.hra;
        if (s.batoh) batoh = s.batoh;
        if (Array.isArray(s.lista)) lista = Array.from({ length: RUKA }, (_, i) => s.lista[i] ?? null);
        if (Array.isArray(s.vBatohu)) vBatohu = s.vBatohu.map((x) => (x == null ? null : x)).slice(0, 12);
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
          objevy = new Set(); batoh = {}; lista = Array(RUKA).fill(null); vBatohu = Array(6).fill(null); statek = {}; teplo = 10; jidlo = 10; zivotyNactene = null;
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
    // batoh má omezené místo: 12 míst (s koženým vakem 24), na místo nejvýš 16 kusů (jídlo 8, nástroj 1)
    const stoh = (id) => (NASTROJE[id] || JEDINE.has(id) ? 1 : JIDLO[id] ? 8 : 16);
    const mistBatohu = () => (nasobe.zada === VAK ? 12 : 6);   // kožený vak na zádech = větší batoh
    // obléknout věc (z batohu na sebe) / svléknout (zpět do batohu)
    function oblec(id) {
      const misto = OBLECENI[id];
      if (!misto) { ukazZpravu(nazevPredmetu(id) + ' se obléct nedá.', false); return false; }
      if (pocet(id) < 1) return false;
      if (nasobe[misto]) { if (!svlec(misto)) return false; }
      pridej(id, -1); nasobe[misto] = id; srovnejMista();
      zvuky.sebrani(); ukazZpravu('Máš na sobě: ' + nazevPredmetu(id).toLowerCase() + '.' + (HREJE[id] ? ' Hřeje +' + HREJE[id] + ' °C.' : id === VAK ? ' Batoh má teď 12 míst.' : ''), true);
      aktualizujVyber(); prekresli(); uloz(); return true;
    }
    function svlec(misto) {
      const id = nasobe[misto]; if (!id) return false;
      if (id === VAK && sloty() > RUKA + 6) { ukazZpravu('Vak nejde sundat – věci by se nevešly do batohu. Nejdřív něco vylož.', false); return false; }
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
      pustPredmet(id, n, H.pos.x + smer.x * 1.2, H.pos.y + 1.2, H.pos.z + smer.z * 1.2, 0.3);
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
        const t = def.kytka ? def.t[0] : def.t[1];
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
        if (ted === A || ted === SNIH_VRSTVA || BL[ted]?.kytka || (t === 'k' && ted === listi)) nastav(X, Y, Z, co);
      }
    }
    function generuj() {
      svetData.fill(0);
      const vysky = new Int16Array(NX * NZ);
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const h = Math.max(3, Math.min(NY - 10, Math.floor(fbm(x / 34, z / 34, seed) * 22 + fbm(x / 14, z / 14, seed + 99) * 7 - 1)));
        vysky[z * NX + x] = h;
        for (let y = 0; y <= Math.max(h, MORE); y++) {
          let id;
          if (y === 0) id = PODLOZI;
          else if (y < h - 3) id = KAMEN;
          else if (y < h) id = h <= MORE + 1 ? PISEK : HLINA;
          else if (y === h) id = h <= MORE + 1 ? PISEK : h >= 14 ? SNIH_TRAVA : TRAVA;   // doba ledová: kopce pod sněhem
          else id = VODA;
          svetData[idx(x, y, z)] = id;
        }
        if (h >= 14 && h > MORE + 1 && h + 1 < NY) svetData[idx(x, h + 1, z)] = SNIH_VRSTVA;   // na kopcích leží vrstva sněhu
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
          continue;
        }
        if (get(x, h + 1, z) !== A) continue;
        for (const k of dilna.kytky) if (k.cetnost > 0 && hash(x, z, seed + k.id) < k.cetnost * 0.004) { setRaw(x, h + 1, z, k.id); break; }
      }
      for (const [k, id] of zmeny) { const [x, y, z] = k.split(',').map(Number); setRaw(x, y, z, id); }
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
    function postavKus(cx, cz) {
      const out = [0, 1, 2, 3, 4].map(() => ({ p: [], u: [], c: [], i: [] }));   // 0 pevné, 1 průhledné, 2 kytky, 3 svítící, 4 svítící kytky
      const e = .002;
      const uv = (t, ux, uy) => {
        const sl = t % DLAZDIC, ra = Math.floor(t / DLAZDIC);
        return [(sl + (ux ? 1 - e : e)) / DLAZDIC, 1 - (ra + (uy ? e : 1 - e)) / RADKU];
      };
      for (let y = 0; y < NY; y++) for (let z = cz * CH; z < cz * CH + CH; z++) for (let x = cx * CH; x < cx * CH + CH; x++) {
        const id = svetData[idx(x, y, z)]; if (!id) continue;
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
        for (const f of STENY) {
          const sous = get(x + f.d[0], y + f.d[1], z + f.d[2]);
          const ukaz = pr ? (!sous || (sous !== id && pruhledny(sous))) : pruhledny(sous);
          const vys = def.vyska ?? 1;
          if (!ukaz && !(vys < 1 && f.d[1] === 1)) continue;          // vršek nižšího bloku je vidět vždy
          const t = def.t[f.k], n = o.p.length / 3, st = f.s * f.s * (def.sviti ? 1 : jasV(x + f.d[0], y + f.d[1], z + f.d[2]));   // stín a světlo
          const nizsi = id === VODA && get(x, y + 1, z) !== VODA;
          for (const [px, py, pz, ux, uy] of f.c) {
            o.p.push(x + px, y + (py ? (nizsi ? .88 : vys) : 0), z + pz);
            o.u.push(...uv(t, ux, uy));
            o.c.push(st, st, st);
          }
          o.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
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
      prepocitejSvetlo(0, NX - 1, 0, NZ - 1, 0);
      postavene.clear();
      for (const slot of kusy) if (slot) for (const m of slot) if (m) m.visible = false;
    }
    function stavejPostupne() {
      const vr = renderer.xr.isPresenting;
      let fx = NX / 2, fz = NZ / 2, R = vr ? 96 : Infinity;
      if (rezim === 'uvnitr') { fx = H.pos.x; fz = H.pos.z; R = vr ? 64 : 72; }
      const kandidati = [];
      for (let cz = 0; cz < NCZ; cz++) for (let cx = 0; cx < NCX; cx++) {
        const i = cx + cz * NCX, d = Math.hypot((cx + 0.5) * CH - fx, (cz + 0.5) * CH - fz);
        const blizko = d <= R + CH;
        const slot = kusy[i];
        if (slot) for (const m of slot) if (m) m.visible = blizko && postavene.has(i);
        if (blizko && !postavene.has(i)) kandidati.push([d, cx, cz]);
      }
      kandidati.sort((a, b) => a[0] - b[0]);
      const rozpocet = vr ? 2 : (postavene.size < 16 ? 16 : 6);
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
    function nastavBlok(x, y, z, id) {
      const ulozit = jeObvod(id) ? bezStavu(id) : id;
      setRaw(x, y, z, id); zmeny.set(x + ',' + y + ',' + z, ulozit);
      prestavOkoli(x, z); uloz();
      sit?.posliBlok(x, y, z, ulozit);
    }
    generuj(); vycistiNezname(); postavVse();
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
      return (jeNoc() ? 'Noc ' : 'Den ') + h + ':' + String(m).padStart(2, '0');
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
      slunce.position.set(Math.cos(uhel) * 120, vyska * 120, -30);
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
        pustUlomky({ x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z), id: SNIH_TRAVA, n: [0, 1, 0] }, 14, 0.8);
        statek.ulovil = 1;
        ukazZpravu('Ulovil(a) jsi: ' + def.n.toLowerCase() + '. Seber maso, kožešinu a kosti.', true);
      },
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
    postavy.rozmisti(vsechnyPostavy(), seed);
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
            if (pevne(x, y, z)) return true;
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
        .replace('Otevři Výrobu a udělej', 'Stiskni E a udělej').replace('Ve Výrobě udělej', 'V batohu (E) udělej')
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
      if (!nasobe.telo) return pocet(ODEV) ? 'Oblékni si kožešinový oděv: v batohu (E) ho přetáhni na Tělo, nebo ho vezmi do ruky a klikni pravým.'
        : 'Z kosti udělej kostěnou jehlu a ušij kožešinový oděv ze 4 kožešin. Pak si ho oblékni.';
      if (!maTruhlarnu() && !pocet(TRUHLARNA) && pocet(PRKNA) < 4) {
        if (!maBlok(SPALEK)) return pocet(SPALEK) ? 'Polož štípací špalek na zem.' : pocet(KMEN) ? 'Ve Výrobě udělej z kmene štípací špalek (potřebuješ sekeru).' : `Pokácej strom – ${drz} na kmeni. Celý strom spadne!`;
        return pocet(KMEN) ? 'Klikni pravým na špalek: z kmene naštípej prkna (klíny z pazourku) a polena na oheň.' : `Na prkna potřebuješ kmeny – ${drz} na kmeni stromu.`;
      }
      if (!maTruhlarnu()) return pocet(TRUHLARNA) ? 'Vyber truhlárnu v batohu a polož ji do světa.' : 'Ve Výrobě udělej truhlárnu ze 4 prken.';
      if (!maBlok(TRUHLA)) return pocet(TRUHLA) ? 'Polož truhlu do přístřešku.' : 'Batoh má jen 12 míst. Na truhlárně vyrob truhlu (8 prken) a ukládej do ní zásoby.';
      if (jeNoc() && !pocet(POSTEL) && !maPostel()) return 'Je noc! Na truhlárně vyrob postel, polož ji a lehni si.';
      if (!maBlok(HRANICE)) return pocet(HRANICE) ? 'Polož hranici dřeva blízko ohniště (ale ne těsně – mohla by chytit!).' : 'Naštípej na špalku polena a postav z nich hranici dřeva. Z ní se do ohně přikládá samo.';
      if (znamObjev('zima') && !statek.sane) return pocet(SANE) ? 'Polož sáně na zem, nalož na ně dřevo a klávesou G je připřáhni.' : 'Na truhlárně postav sáně (prkna, kosti, kožešina) a z kostí brusle na zamrzlé jezero.';
      if (!znamObjev('zemedelstvi')) return 'Těž trávu a hledej semínka – objevíš konec doby ledové a zemědělství.';
      if (!znamObjev('chov')) return 'Zasej obilí a sklid ho – pak objevíš chov zvířat a ochočíš ovce, slepice a krávy.';
      // doba bronzová
      if (!znamObjev('med')) return pocet(MED_RUDA) ? 'Objevil jsi měděnou rudu – odpověz na kartu objevu.'
        : 'Krumpáčem kopej do kamene a hledej měděnou rudu (zelené a oranžové skvrny).';
      if (!maPec()) return pocet(PEC) ? 'Polož tavicí pec do světa.' : 'Na truhlárně postav tavicí pec z 8 kamenů.';
      if (!znamObjev('bronz')) return pocet(UHLI) ? 'V tavicí peci utav měď: měděná ruda + uhlí.' : 'Potřebuješ uhlí: na ohništi spal 2 kmeny na dřevěné uhlí, nebo najdi v kameni černé skvrny.';
      if (!ma('kamKrumpac', 'zelKrumpac')) {
        if (pocet(BRONZ) >= 2) return 'Na truhlárně vyrob bronzový krumpáč.';
        if (!pocet(CIN) && !pocet(CIN_RUDA)) return 'Najdi cínovou rudu (šedobílé skvrny v kameni).';
        if (!pocet(CIN)) return 'V tavicí peci utav cín: cínová ruda + uhlí.';
        return 'V tavicí peci smíchej bronz: 3 měď + 1 cín (počítej poměr 3 : 1).';
      }
      if (!pocet(PILA) && !pocet(OCEL_PILA)) return 'Teď máš kov na pilu! Na truhlárně vyrob bronzovou pilu – z kmene nařežeš 4 prkna.';
      if (!maBlok(KOZLIK)) return pocet(KOZLIK) ? 'Polož pilařský kozlík do světa.' : 'Na truhlárně postav pilařský kozlík. Na něm se kmeny řežou pilou.';
      // doba železná
      if (!znamObjev('zelezo')) return pocet(ZELEZO_RUDA) ? 'Objevil jsi železnou rudu – odpověz na kartu objevu.'
        : 'Bronzovým krumpáčem hledej hlouběji železnou rudu (béžové skvrny).';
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
          ctx.fillText((teplo <= 3 ? '❄ ' : '🔥 ') + Math.ceil(teplo) + '/10 · ' + Math.round(teplotaPocit) + ' °C', c.width - 30, 92);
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
    function aktualizujVyber() {
      if (hra === 'preziti') srovnejMista();
      const id = lista[vybranySlot];
      vybranyPredmet = id != null && BL[id] ? id : null;
    }
    function vyberSlot(i) {
      vybranySlot = (i + RUKA) % RUKA;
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
      spalek: [SPALEK, 'na štípacím špalku'], kozlik: [KOZLIK, 'na pilařském kozlíku'] };
    const maStanici = (kde) => !STANICE[kde] || maBlok(STANICE[kde][0]);
    const lzeVyrobit = (r) => maSuroviny(r) && maStanici(r.kde) && znamRecept(r);
    // objevy: v Tvoření umí hráč všechno; v Přežití jen to, co objevil sám nebo jeho tým
    const PREDPOKLADY = { lov: ['ohen'], odev: ['lov'], zima: ['odev'], pristresek: ['ohen'], zemedelstvi: ['odev', 'pristresek'], chov: ['zemedelstvi'],
      med: ['zemedelstvi'], bronz: ['med'], zelezo: ['bronz'], ocel: ['zelezo'], elektrina: ['ocel'] };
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
      lov: () => pocet(KLACKY) > 0 || pocet(PAZOUREK) > 0, odev: () => pocet(KOZESINA) > 0, zima: () => pocet(KOST) > 0 || pocet(KOZESINA) > 0, pristresek: () => !!statek.pristresek,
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
      karta = { zavri: ukazKnihu({ znam: new Set([...objevy, ...objevyTymu]), vek: vek(), priZavreni: () => { karta = null; if (uvnitrPC()) zamkniMys(); } }) };
    }
    // naStanici = vyrábí se přímo u truhlárny / pece (okno na PC), pak se nehledá ve světě
    // Výroba v Přežití: věc se nejdřív složí podle výkresu (nebo se seřadí postup) a poprvé
    // se odpoví na otázku (kostkov-vyroba.js). Kdo ji složil 3×, umí ji a vyrábí rychle.
    let vyrabim = null;                                    // rychlá výroba: { r, hotovo }
    function vyrob(r, naStanici = false) {
      if ((NASTROJE[r.dava[0]] || JEDINE.has(r.dava[0])) && pocet(r.dava[0])) return;
      if (!znamRecept(r)) { ukazZpravu('Tohle ještě neumíš. Nejdřív objev: ' + OBJEVY[r.objev].n + '.', false); return; }
      if (!naStanici && !maStanici(r.kde)) { ukazZpravu('Tohle se dělá ' + STANICE[r.kde][1] + '. Postav ji (ho) a polož do světa.', false); return; }
      if (!maSuroviny(r)) { ukazZpravu('Na ' + r.n.toLowerCase() + ' ti chybí suroviny' + (r.nastroj && !maNastroj(r.nastroj) ? ' (potřebuješ sekeru)' : r.nutne?.some((id) => !maNutne(id)) ? ' nebo nástroj' : '') + '.', false); return; }
      if (hra !== 'preziti') { dokonciVyrobu(r); return; }
      if (vyrabim) { ukazZpravu('Ještě vyrábíš: ' + vyrabim.r.n.toLowerCase() + '…', false); return; }
      if ((umim[r.n] || 0) >= 3) {                          // umím to: chvíli to trvá a je hotovo
        const doba = r.kde === 'pec' || r.kde === 'vysokapec' ? 4 : r.kde === 'ruka' ? 1.5 : 2.5;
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
      return { nazev: r.n, tvar: d.postup ? null : tvar, dily, postup: d.postup || null, nastroje, otazka: !umim[r.n] && d.otazka ? d.otazka : null };
    }
    function otevriSestavu(r) {
      if (karta) return;
      const api = {
        ikona: ikonaPredmetu, platno: (id) => { ikonaPredmetu(id); return platnaIkon.get(id); }, jmeno: nazevPredmetu,
        mam: () => [...new Set([...poradiBatohu(), ...Object.keys(NASTROJE)])].filter((id) => pocet(id) > 0).map((id) => ({ id, n: pocet(id) })),
        zvuk: (ok) => (ok ? zvuky.klik?.() : zvuky.chyba()),
        priHotovo: () => {
          if (!maSuroviny(r)) { ukazZpravu('Výroba se nepovedla – chybí suroviny.', false); return; }
          umim[r.n] = (umim[r.n] || 0) + 1;
          dokonciVyrobu(r);
          if (umim[r.n] === 3) setTimeout(() => ukazZpravu('Umíš to! ' + r.n + ' teď vyrobíš rychle, bez skládání.', true), 1800);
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
      } else if (pohled === 'batoh') {
        const mam = [...poradiBatohu(), ...Object.keys(NASTROJE).filter((k) => NASTROJE[k].druh === 'motyka')].filter((id) => pocet(id) > 0);
        const vRuceV = lista[vybranySlot];
        const vyhodit = vRuceV != null ? [{ text: 'Vyhodit z ruky', podtext: nazevPredmetu(vRuceV), barva: '#c05040', pri: () => vyhodMisto(vybranySlot) }] : [];
        for (const [m, n] of MISTA_NA_SOBE) if (nasobe[m]) vyhodit.push({ text: 'Svléct: ' + nazevPredmetu(nasobe[m]), podtext: n, barva: '#a07448', pri: () => svlec(m) });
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
      if (rezim === 'uvnitr') { najdiZem(NX / 2, NZ / 2); H.vel.set(0, 0, 0); }
      ukazZpravu(hra === 'preziti' ? 'Nový svět: doba ledová, nemáš nic. Hodně štěstí!' : 'Nový svět je připravený.', true);
    }
    tlNovy.position.set(0.185, -0.235, 0);
    paleta.add(tlVyroba, tlZvuk, tlRezim, tlOvladani, tlHra, tlNovy);   // Dílna už na panelu není
    const tlacitkaPalety = [...mrizka, tlVyroba, tlZvuk, tlRezim, tlOvladani, tlHra, tlNovy];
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
      let sila = 1, nastroj = null, nastrojId = null;
      if (t.nastroj) for (const [k, n] of Object.entries(NASTROJE))
        if (n.druh === t.nastroj && pocet(k) && n.sila > sila) { sila = n.sila; nastroj = n.n; nastrojId = k; }
      if (t.nutny && (!nastroj || sila < (t.uroven || 0))) {
        const cim = { krumpac: 'krumpáčem', sekera: 'sekerou', lopata: 'lopatou' }[t.nastroj];
        return { nelze: true, zprava: BL[id].n + ' jde vytěžit jen ' + (t.uroven >= 5 ? 'bronzovým nebo ocelovým ' : '') + cim + '.' };
      }
      return { cas: t.tvrdost / sila, nastroj, nastrojId };
    }
    function zrusTezbu() { tezba.klic = null; tezba.postup = 0; tezba.info = null; }
    function tez(h, dt, gp, nasobek = 1) {
      if (!h || stavbaZamcena) { zrusTezbu(); return; }
      const klic = h.x + ',' + h.y + ',' + h.z;
      if (tezba.klic !== klic) {
        tezba = { klic, x: h.x, y: h.y, z: h.z, postup: 0, info: casTezby(h.id) };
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
    }
    function zrusLezici(i) { const p = lezici[i]; mapa.remove(p.sp); p.sp.material.dispose(); lezici.splice(i, 1); }
    function aktualizujLezici(dt) {
      for (let i = lezici.length - 1; i >= 0; i--) {
        const p = lezici[i], q = p.sp.position;
        p.zivot += dt;
        if (p.zivot > 300 || q.y < -5) { zrusLezici(i); continue; }
        const dx = H.pos.x - q.x, dy = H.pos.y + 0.7 - q.y, dz = H.pos.z - q.z, d = Math.hypot(dx, dy, dz);
        if (rezim === 'uvnitr' && hra === 'preziti' && p.zivot > 0.6 && d < 1.8 && !vejdeSe(p.id, 1) && cas > (zpravaPlno || 0)) {
          zpravaPlno = cas + 5; ukazZpravu('Batoh je plný (' + kapacita() + ' míst). Dej věci do truhly nebo něco vyhoď.', false);
        }
        if (rezim === 'uvnitr' && hra === 'preziti' && p.zivot > 0.6 && d < 1.8 && vejdeSe(p.id, 1) > 0) {   // přitáhne se k hráči
          if (d < 0.55) {
            const dal = pridej(p.id, p.kolik); aktualizujVyber(); zvuky.sebrani();
            rozhrani?.ukazNazev?.('+' + dal + ' ' + nazevPredmetu(p.id));
            if (dal < p.kolik) { p.kolik -= dal; p.lezi = false; p.v.set(0, 2, 0); prekresli(); uloz(); continue; }
            zrusLezici(i); prekresli(); uloz(); continue;
          }
          q.x += dx / d * dt * 7; q.y += dy / d * dt * 7; q.z += dz / d * dt * 7; p.lezi = false; continue;
        }
        if (p.lezi) { p.sp.position.y = p.zem + 0.25 + Math.sin(p.zivot * 3) * 0.05; continue; }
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
      vytez(h);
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
      postavy.rozmisti(vsechnyPostavy(), seed);
      nastavVelikostHrace(); postavAvatar();
      posledniJas = -1;                                // nové postavičky taky ztmavnou
      if (rezim === 'uvnitr') while (narazi() && H.pos.y < NY) H.pos.y += 1;   // větší postava se nezasekne
      rostouci.length = 0;
      lista = lista.map((id) => (id == null || BL[id] || NASTROJE[id] || NAZVY_PREDMETU[id] ? id : null));
      aktualizujVyber();
      stranka = 0;
      if (novySvet && rezim === 'uvnitr') { najdiZem(NX / 2, NZ / 2); H.vel.set(0, 0, 0); }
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
        tlRezim.userData.text = 'Vstoupit do světa';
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
    function trefBlok(ray) {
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
        if (id && id !== VODA) return { x, y, z, n, id, vzdalenost: t * (rezim === 'stul' ? STUL.meritko : 1) };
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
      if (h.id === TRUHLA || h.id === SKLAD || h.id === HRANICE) {   // vytěžená truhla (hranice): věci se vysypou na zem
        const kl = h.x + ',' + h.y + ',' + h.z, obsah = truhly.get(kl) || {};
        for (const [id, n] of Object.entries(obsah)) if (typeof n === 'number') pustPredmet(/^\d+$/.test(id) ? +id : id, n, h.x + 0.5, h.y + 0.5, h.z + 0.5, 0.6);
        truhly.delete(kl); sit?.posliTruhlu?.(kl, null);
      }
      if (hra !== 'preziti') pustUlomky(h, 10, 0.8);
      nastavBlok(h.x, h.y, h.z, (h.id === LED && get(h.x, h.y - 1, h.z) === VODA) || (mokro && h.y <= MORE) ? VODA : A);   // pod ledem je voda
    }
    // pravé tlačítko / grip: nakrmit zvíře, sníst jídlo, nebo položit blok
    function pouzij(ray) {
      const vRuce = lista[vybranySlot];
      const sane = saneNaPaprsku(ray, rezim === 'uvnitr' ? 4 : Infinity);
      if (sane && hra === 'preziti') { otevriSane(sane); machni(); return; }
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
      const stanice = h && (h.id === SPALEK || h.id === KOZLIK || h.id === HRANICE || h.id === TRUHLARNA || h.id === PEC || h.id === OHNISTE || h.id === OHEN_HORI || h.id === TRUHLA || h.id === SKLAD || h.id === VYSOKA_PEC || h.id === POSTEL || h.id === POSTEL_HLAVA || h.id === VYP || h.id === VYP_ZAP || h.id === TLAC || h.id === MIKRO || !!OVOCE_Z_LISTI[h.id]);
      if (!stanice && JIDLO[vRuce] && hra === 'preziti') { jez(vRuce); return; }
      poloz(h);
    }
    function jez(id) {
      if (pocet(id) < 1) return;
      if (!maxJidla()) { ukazZpravu('Hlad je v Pravidlech vypnutý, jíst nemusíš.', false); return; }
      if (jidlo >= maxJidla() - 0.5) { ukazZpravu('Nemáš hlad. Jídlo si schovej na potom.', false); return; }
      jidlo = Math.min(maxJidla(), jidlo + JIDLO[id]);
      pridej(id, -1); aktualizujVyber(); machni(); zvuky.jidlo();
      if (id === CHLEB) statek.chleb = 1;
      ukazZpravu('Mňam! ' + nazevPredmetu(id) + ' tě zasytil' + ({ [JABLKO]: 'o', [VEJCE]: 'o', [SMAZENE]: 'o', [MLEKO]: 'o', [BUCHTA]: 'a' }[id] || '') + '.', true);
      posledniJidlo = -1; prekresli(); uloz();
    }
    function poloz(h) {
      if (!h) return;
      if (stavbaZamcena) { ukazZpravu('Učitel zamkl stavění.', false); return; }
      const vRuceO = lista[vybranySlot];
      if (h.id === OHNISTE || h.id === OHEN_HORI) {               // ohniště: přiložit, zapálit
        if (PALIVO[vRuceO] && pocet(vRuceO) > 0) { prilozit(h, vRuceO); return; }
        // prázdná ruka: přiložit poleno z hranice dřeva v okolí (hořícímu ohni, jen když dohořívá)
        const zbyva = ((ohne.get(klicB(h.x, h.y, h.z)) || 0) - Date.now()) / 1000;
        if (vRuceO !== KRESADLO && (h.id === OHNISTE || zbyva < 25) && prilozitZHranice(h)) return;
        if (h.id === OHNISTE) {
          if (vRuceO === KRESADLO) zapal(h);
          else ukazZpravu('Vezmi do ruky klacky nebo kmen a přilož je. Pak ohniště zapal křesadlem.', false);
          return;
        }
      }
      if (h.id === TRUHLA || h.id === SKLAD || h.id === HRANICE) { otevriTruhlu(h); return; }
      const stanice = { [TRUHLARNA]: 'truhlarna', [PEC]: 'pec', [OHEN_HORI]: 'ohniste', [VYSOKA_PEC]: 'vysokapec', [SPALEK]: 'spalek', [KOZLIK]: 'kozlik' }[h.id];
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
      const vRuce = lista[vybranySlot];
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
        statek.zasel = 1; prekresli(); uloz();
        return;
      }
      const x = h.x + h.n[0], y = h.y + h.n[1], z = h.z + h.n[2];
      if (!uvnitr(x, y, z)) return;
      const ted = get(x, y, z); if (ted && ted !== VODA) return;
      if (vRuce === SANE && hra === 'preziti' && pocet(SANE) > 0) { postavSane(x + 0.5, y, z + 0.5); return; }
      if (rezim === 'uvnitr') {
        const p = H.pos;
        if (x + 1 > p.x - SIRKA && x < p.x + SIRKA && z + 1 > p.z - SIRKA && z < p.z + SIRKA && y + 1 > p.y && y < p.y + VYSKA) return;
      }
      const vybrany = hra === 'tvoreni' ? (vybranyPredmet ?? PALETA[0]) : vybranyPredmet;
      const id = jeHradlo(vybrany) ? hradlo(typHradla(vybrany), smerPohledu(), 0) : vybrany;   // hradlo míří výstupem od hráče
      if (id == null && lista[vybranySlot] != null) { ukazZpravu(nazevPredmetu(lista[vybranySlot]) + ' se nedá položit.', false); return; }
      if (hra === 'preziti' && (!BL[id] || pocet(vybrany) < 1)) { ukazZpravu('Nemáš co položit. Nejdřív něco vytěž.', false); return; }
      let hlava = null;
      if (id === POSTEL) {                                  // postel je dlouhá dva bloky: hlava ve směru pohledu
        const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][smerPohledu()];
        hlava = [x + d[0], y, z + d[1]];
        const tam = get(...hlava);
        if (!uvnitr(...hlava) || (tam && tam !== VODA && tam !== SNIH_VRSTVA && !BL[tam]?.kytka) || !pevne(hlava[0], y - 1, hlava[2])) {
          ukazZpravu('Postel je dlouhá dva bloky. Potřebuješ před sebou dvě volná místa na rovné zemi.', false); return;
        }
      }
      nastavBlok(x, y, z, id);
      if (hlava) nastavBlok(...hlava, POSTEL_HLAVA);
      machni();
      if (id === PLOT) statek.plot = 1;
      if (id === SKLAD) {
        const kl = x + ',' + y + ',' + z, obsah = { _tym: sit?.mujTymId?.() || 'ja' };
        truhly.set(kl, obsah); sit?.posliTruhlu?.(kl, obsah);
      }
      if (id === MIKRO && !renderer.xr.isPresenting) setTimeout(() => otevriProgram({ x, y, z }), 60);   // nová Mikrokostka = rovnou program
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
    function zamkniMys() {
      if (!el.requestPointerLock) { zamekSelhal = true; return; }
      try { const p = el.requestPointerLock(); p?.catch?.(() => { zamekSelhal = true; }); } catch (e) { zamekSelhal = true; }
      setTimeout(() => { if (!zamceno && uvnitrPC()) { zamekSelhal = true; neuspechyZamku++; } }, 700);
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
      if (uvnitrPC() && b === 0 && (kratky || !zamekSelhal || neuspechyZamku < 2)) { zamkniMys(); return; }   // klik do světa = zamknout myš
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
        if (e.code === 'KeyE' || e.code === 'Escape') { e.preventDefault(); rozhrani.zavri(); }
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
      if (e.code === 'KeyG' && rezim === 'uvnitr') {
        const k = tahnu || nejblizsiSane(3);
        if (k) prepniTah(k); else ukazZpravu('Sáně musí stát blízko tebe (do 3 bloků).', false);
        return;
      }
      if (!uvnitrPC()) return;
      if (e.code === 'Space') e.preventDefault();
      if (e.code === 'KeyE') rozhrani.otevri('batoh');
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
      if (zamceno) { zamekSelhal = false; neuspechyZamku = 0; }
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
          ' · pravé = položit · 1–9 / kolečko = blok · E = batoh a výroba · V = vidím se · N = posunout čas'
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
        lista, vybranySlot, pocty: poctyMist(), vBatohu, nasobe: MISTA_NA_SOBE.map(([m, n]) => ({ m, n, id: nasobe[m] })), zivoty: zivoty ?? maxZivotu(), maxZivotu: maxZivotu(), hodiny: hodinyText + (hra === 'preziti' ? ' · ' + VEKY[vek()].n + (maxTepla() && rezim === 'uvnitr' ? ' · ' + Math.round(teplotaPocit) + ' °C' : '') : ''),
        jidlo: Math.ceil(jidlo), maxJidla: maxJidla(), teplo: Math.ceil(teplo), maxTepla: maxTepla(),
        mista: hra === 'preziti' ? sloty() + '/' + kapacita() : '',
        text: zprava || dalsiUkol(), textTrida: zprava ? (zpravaDobra ? 'dobre' : 'spatne') : '',
        tvoreni: hra === 'tvoreni', zvuk: zvuky.jeZapnuto(), zablesk, muzeLetat: muzeLetat(),
        zvukText: !zvuky.jeZapnuto() ? 'Ticho' : zvuky.jeHudba() ? 'Zvuk i hudba' : 'Jen zvuky',
      }),
      polozkyBatohu: () => hra === 'tvoreni'
        ? polozitelne().map((id) => ({ id, pocet: 0 }))
        : [...poradiBatohu(), ...Object.keys(NASTROJE)].filter((id) => pocet(id) > 0).map((id) => ({ id, pocet: pocet(id) })),
      recepty: (kde) => RECEPTY
        .filter((r) => znamRecept(r) && (kde === 'batoh' ? r.kde === 'ruka' : kde === 'truhlarna' ? (r.kde === 'ruka' || r.kde === 'truhlarna') : r.kde === kde))
        .map((r) => ({ r, lze: maSuroviny(r), uzMa: !!(NASTROJE[r.dava[0]] || JEDINE.has(r.dava[0])) && pocet(r.dava[0]) > 0,
          popis: r.potreba.map(([id, k]) => k + ' ' + slovo(id, k)).join(' + ') + popisNastroju(r) + ((umim[r.n] || 0) >= 3 ? ' · umíš ✓' : hra === 'preziti' ? ' · skládání ' + (umim[r.n] || 0) + '/3' : '') })),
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
        novySvet: () => novySvet(),
        mapa: () => prepniMapu(2),
        kniha: () => otevriKnihu(),
        hratSpolu: () => sit?.otevriOkno?.(),
        letat: () => prepniLetani(),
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
      vstupDoSveta: ({ seed: s, zmeny: z, dilna: d, zakladatel, hrac: ulozeny }) => {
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
        postavy.rozmisti(vsechnyPostavy(), seed); nastavVelikostHrace(); postavAvatar();
        posledniJas = -1; rostouci.length = 0; naplnListu();
        if (Array.isArray(mujStav?.lista)) {
          lista = Array.from({ length: RUKA }, (_, i) => mujStav.lista[i] ?? null);
          if (Array.isArray(mujStav.vBatohu)) vBatohu = mujStav.vBatohu.slice(0, 12);
          vybranySlot = Math.min(RUKA - 1, Math.max(0, mujStav.slot | 0)); aktualizujVyber();
        }
        najdiZem(NX / 2, NZ / 2); H.vel.set(0, 0, 0);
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
        vBatohu = Array.isArray(st?.vBatohu) ? st.vBatohu.slice(0, 12) : Array(6).fill(null);
        dilna = vychoziDilna();
        registrujVlastni(); generuj(); vycistiNezname(); postavVse();
        postavy.rozmisti(vsechnyPostavy(), seed); nastavVelikostHrace(); postavAvatar();
        posledniJas = -1; rostouci.length = 0; aktualizujVyber();
        if (rezim === 'uvnitr') { najdiZem(NX / 2, NZ / 2); H.vel.set(0, 0, 0); }
        prekresli();
        ukazZpravu('Jsi zpátky ve svém světě.', true);
      },
      prijmiOhne: (o) => { for (const [k, v] of Object.entries(o || {})) if (typeof v === 'number') ohne.set(k.replace(/_/g, ','), v); },
      prijmiTruhlu: (k, obsah) => { if (obsah && typeof obsah === 'object') truhly.set(k, obsah); else truhly.delete(k); },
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
      if (ovlada && k.Space && H.zem && !letani) { H.vel.y = pravidla().skok; zvuky.skok(); }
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
      const id = lista[vybranySlot];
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
          const doStran = Math.abs(osaX) > 0.7 ? Math.sign(osaX) : 0;
          if (nove('otoc' + doStran, doStran !== 0) && doStran) {
            if (rezim === 'uvnitr') otoc(-doStran * OTOCENI);
            else { otoceniStolu -= doStran * OTOCENI; svet.rotation.y = otoceniStolu; }
          }
          if (doStran === 0) { drzeno.set('otoc1', false); drzeno.set('otoc-1', false); }
          if (letani) stoupani = Math.abs(osaY) > 0.3 ? -osaY * pravidla().rychlost * 2.5 : 0;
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
      zivoty = maxZivotu(); jidlo = 10; posledniJidlo = -1; teplo = 10;
      let postel = null;
      for (const [k, id] of zmeny) if (id === POSTEL) postel = k;
      if (postel) {
        const [x, y, z] = postel.split(',').map(Number);
        H.pos.set(x + .5, y + 1, z + .5);
        while (narazi() && H.pos.y < NY) H.pos.y += 1;
      } else najdiZem(NX / 2, NZ / 2);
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
        if (Math.random() < (uVody ? 0.09 : 0.035)) { nastavBlok(x, y, z, id + 1); zmena = true; }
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
      popisMapy.textContent = rezimMapy === 2 ? (muzeLetat() ? 'Klikni do mapy a přeletíš tam. K = zavřít.' : 'Žlutá šipka jsi ty, modré tečky ostatní hráči. K = zavřít.') : 'K = větší mapa';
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
      const [den, noc] = dobaLedova() ? [-4, -14] : [16, 6];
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
      for (const id of Object.values(nasobe)) if (id) t += HREJE[id] || 0;   // oblečení hřeje, jen když ho máš na sobě
      if (get(x, Math.floor(H.pos.y + 0.4), z) === VODA) t -= 10;
      return t;
    }
    // teplota venku pod širým nebem (na ní závisí, jestli voda zamrzá)
    function teplotaVenku() {
      const frac = posledniJas > 0 ? Math.max(0, Math.min(1, (posledniJas - 0.32) / 0.68)) : 1;
      const [den, noc] = dobaLedova() ? [-4, -14] : [16, 6];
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
    function pocasiUseku(n) {
      const h = hash(n, 17, seed);
      if (dobaLedova()) return h < 0.42 ? 'jasno' : h < 0.8 ? 'snezi' : 'vanice';
      return h < 0.82 ? 'jasno' : 'snezi';
    }
    const pocasiTed = () => (hra !== 'preziti' ? 'jasno' : sit?.pocasiUcitele?.() || pocasiUseku(Math.floor(Date.now() / USEK_POCASI)));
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
      silaSnehu += ((typ === 'jasno' ? 0 : 1) - silaSnehu) * Math.min(1, dt * 0.25);
      silaVanice += ((typ === 'vanice' ? 1 : 0) - silaVanice) * Math.min(1, dt * 0.25);
      // 2) vločky
      const vr = renderer.xr.isPresenting;
      const kolik = uvnitrSveta ? Math.floor(VLOCEK * (vr ? 0.35 : 1) * Math.min(1, silaSnehu * (0.5 + 0.5 * silaVanice) * 1.2)) : 0;
      vlocky.visible = kolik > 10;
      if (vlocky.visible) {
        if (!vlockyPripraveny) { for (let i = 0; i < VLOCEK; i++) novaVlocka(i, true); vlockyPripraveny = true; }
        const R = vr ? 11 : 16, pad = 1.3 + silaVanice * 1.8, vitr = 0.4 + silaVanice * 7;
        for (let i = 0; i < kolik; i++) {
          const o = i * 3;
          polohyVlocek[o] += (vitr + Math.sin(cas * 1.3 + i) * 0.4) * dt;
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
        vlocky.material.color.setScalar(Math.max(0.45, posledniJas));
      }
      // 3) mlha a zatažené nebe
      if (uvnitrSveta && scene.fog) {
        const sn = silaSnehu, v = silaVanice;
        scene.fog.near = 22 - 8 * sn - 11 * v; scene.fog.far = 56 - 16 * sn - 26 * v;
        sedaTed.copy(SEDA).multiplyScalar(Math.max(0.2, posledniJas));
        scene.background.lerp(sedaTed, 0.45 * sn + 0.4 * v);
        scene.fog.color.copy(scene.background);
      }
      // 4) vítr (v přístřešku tišší)
      if (cas > dalsiVitr) { dalsiVitr = cas + 0.25; zvuky.vitr?.(uvnitrSveta ? Math.min(1, silaSnehu * 0.25 + silaVanice * 0.75) * (vPristresku ? 0.35 : 1) : 0); }
      // 5) sníh napadá, voda zamrzá, led taje (ve společném světě to řídí jen jeden hráč)
      if (!hraju || stavbaZamcena || (sit?.jeOnline() && !sit.jsemPestitel())) return;
      if (silaSnehu > 0.4 && cas > dalsiPadani) {
        dalsiPadani = cas + (silaVanice > 0.5 ? 1 : 3);
        for (let pokus = 0; pokus < 4; pokus++) {
          const x = Math.floor(H.pos.x + (Math.random() * 2 - 1) * 14), z = Math.floor(H.pos.z + (Math.random() * 2 - 1) * 14);
          if (!uvnitr(x, 0, z)) continue;
          const y = vrchSloupce(x, z) - 1;
          if (y < 0 || y >= NY - 1 || !NA_SNIH.has(get(x, y, z))) continue;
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
            if (Math.random() < (breh ? 0.9 : 0.12) && !blizkoOhne(x, y, z, 3)) { nastavBlok(x, y, z, LED); break; }
          } else if (venku > 2 && (id === LED || id === SNIH_VRSTVA) && Math.random() < 0.5) {   // teplo: led a sníh tají
            nastavBlok(x, y, z, id === LED && get(x, y - 1, z) === VODA ? VODA : A); break;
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
    function modelSani() {
      const g = new THREE.Group();
      const dil = (m, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(geoKrabice, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); g.add(b); return b; };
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
    function postavSane(x, y, z) {
      const k = 'sane,' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
      truhly.set(k, { _sane: { x, y: vyskaZeme(x, z, y), z, r: pc.yaw + Math.PI, t: null } });
      pridej(SANE, -1); statek.sane = 1; aktualizujVyber(); machni(); zvuky.polozeni?.('drevo');
      posliSane(k); prekresli();
      ukazZpravu('Sáně stojí. Pravým tlačítkem na ně nalož věci, klávesou G (ve VR v Batohu) si je připřáhneš.', true);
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
      if (tahnu === k) { tahnu = null; o._sane.t = null; posliSane(k); ukazZpravu('Sáně jsi odpřáhl(a).', true); return; }
      if (o._sane.t && o._sane.t !== mojeId() && spoluhraci.has(o._sane.t)) { ukazZpravu('Tyhle sáně už táhne někdo jiný.', false); return; }
      if (tahnu) { const p = truhly.get(tahnu); if (p?._sane) { p._sane.t = null; posliSane(tahnu); } }
      tahnu = k; o._sane.t = mojeId(); posliSane(k);
      ukazZpravu('Táhneš sáně! Po sněhu a ledu jedou lehce, po trávě ztěžka. G = odpřáhnout.', true);
    }
    function slozSane(k) {
      const o = truhly.get(k); if (!o) return;
      if (Object.entries(o).some(([, n]) => typeof n === 'number' && n > 0)) { ukazZpravu('Nejdřív ze saní vylož všechny věci.', false); return; }
      if (!vejdeSe(SANE, 1)) { ukazZpravu('Batoh je plný.', false); return; }
      if (tahnu === k) tahnu = null;
      truhly.delete(k); sit?.posliTruhlu?.(k, null);
      pridej(SANE, 1); aktualizujVyber(); prekresli(); uloz();
      ukazZpravu('Sáně jsou složené v batohu.', true);
    }
    function otevriSane(k) {
      otevriUloziste(k, { nazev: 'Sáně', kapacita: KAPACITA_SANI,
        popis: 'Na saních vozíš dřevo a zásoby (9 hromádek). Klávesa G je připřáhne a pojedou za tebou.',
        akce: () => [
          { text: tahnu === k ? 'Odpřáhnout sáně (G)' : 'Připřáhnout sáně (G)', pri: () => prepniTah(k) },
          { text: 'Složit sáně do batohu', pri: () => slozSane(k) },
        ] });
    }
    // jak rychle se jde: brusle na ledu zrychlí, mimo led zpomalí; sáně mimo sníh brzdí; vánice fouká proti
    function nasobekChuze() {
      if (letani || hra !== 'preziti' || rezim !== 'uvnitr') return 1;
      const x = Math.floor(H.pos.x), z = Math.floor(H.pos.z);
      const pod = get(x, Math.floor(H.pos.y - 0.05), z), uNohou = get(x, Math.floor(H.pos.y + 0.05), z);
      const zasnezeno = pod === LED || pod === SNIH_TRAVA || pod === SNIH_BLOK || uNohou === SNIH_VRSTVA;
      let k = 1;
      if (nasobe.brusle === BRUSLE) k *= pod === LED ? 2.2 : 0.55;
      if (tahnuSane() && !zasnezeno) k *= 0.6;
      if (silaVanice > 0.3 && !vPristresku) k *= 1 - 0.25 * silaVanice;
      return k;
    }
    function aktualizujSane(dt) {
      for (const [k, o] of truhly) {
        if (!jeSane(k) || !o?._sane) continue;
        let m = saneModely.get(k);
        if (!m) {
          m = { g: modelSani(), cil: new THREE.Vector3(o._sane.x, o._sane.y, o._sane.z), r: o._sane.r || 0, lano: null };
          m.g.position.copy(m.cil); m.g.rotation.y = m.r; mapa.add(m.g); saneModely.set(k, m);
        }
        if (k !== tahnu) { m.cil.set(o._sane.x, o._sane.y, o._sane.z); m.r = o._sane.r || 0; }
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
              m.cil.y = vyskaZeme(m.cil.x, m.cil.z, Math.max(m.cil.y, H.pos.y));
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

    // ---------- oheň: palivo, zapálení, vyhasnutí a požár ----------
    const klicB = (x, y, z) => x + ',' + y + ',' + z;
    const HORLAVE = (id) => id === KMEN || id === PRKNA || id === HRANICE || id === SPALEK || id === KOZLIK || LISTOVE.has(id) || id === PLOT || id === TRUHLARNA || id === TRUHLA || id === SKLAD || id === POSTEL || id === POSTEL_HLAVA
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
        const obsah = truhly.get(k), co = [POLENO, KMEN, KLACKY].find((j) => (obsah[j] || 0) > 0);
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
      if (Math.random() < 0.45) { nastavBlok(h.x, h.y, h.z, OHEN_HORI); zvuky.rozbiti?.('drevo'); ukazZpravu('Hoří! Přikládej, ať nevyhasne. Dřevo dej dál od ohně.', true); }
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
          if (ridim && silaVanice > 0.6 && vrchSloupce(x, z) === y + 1 && Math.random() < 0.03) {   // vánice sfoukne oheň pod širým nebem
            nastavBlok(x, y, z, OHNISTE);
            if (Math.hypot(x - H.pos.x, z - H.pos.z) < 14) ukazZpravu('Vítr sfoukl oheň! Zapal ho znovu – a ohniště příště postav pod střechu.', false);
            continue;
          }
          if (ridim && Math.random() < 0.3) {                // u ohně taje sníh a led
            const dx = Math.floor(Math.random() * 5) - 2, dy = Math.floor(Math.random() * 3) - 1, dz = Math.floor(Math.random() * 5) - 2, n = get(x + dx, y + dy, z + dz);
            if (n === SNIH_VRSTVA) nastavBlok(x + dx, y + dy, z + dz, A);
            else if (n === LED) nastavBlok(x + dx, y + dy, z + dz, get(x + dx, y + dy - 1, z + dz) === VODA ? VODA : A);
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
          if (HORLAVE(get(x + dx, y + dy, z + dz)) && Math.random() < sance) zapalBlok(x + dx, y + dy, z + dz);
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
        obsah[id] = (obsah[id] || 0) + n; pridej(id, -n); ulozit();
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
      const voda = get(Math.floor(H.pos.x), Math.floor(H.pos.y + .4), Math.floor(H.pos.z)) === VODA;
      const k = voda ? 0.55 : 1;
      const podNohama = get(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.05), Math.floor(H.pos.z));
      const naLedu = H.zem && !letani && podNohama === LED;            // na ledu se klouže: malé tření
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
        if (krokuUjito > 1.6) {
          krokuUjito = 0;
          zvuky.krok(zvuky.materialBloku(get(Math.floor(H.pos.x), Math.floor(H.pos.y - 0.1), Math.floor(H.pos.z)), BL));
        }
      }
      if (H.pos.y < -5) najdiZem(NX / 2, NZ / 2);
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
    let bylVR = false, vinetaSila = 0;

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
        aktualizujSane(dt);
        dokonciRychlouVyrobu();
        { const noc = jeNoc(); if (byloNoc && !noc && cas - posledniRano > 20) { posledniRano = cas; rano(); } byloNoc = noc; }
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
        const kdeHrac = rezim === 'uvnitr' ? { x: H.pos.x, y: H.pos.y, z: H.pos.z, lakadlo: KRMIVO.has(lista[vybranySlot]) && znamObjev('chov'),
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
              const vRuceU = lista[vybranySlot];
              const zv = postavy.uder(ray, 4, vRuceU === OSTEP ? 3 : NASTROJE[vRuceU] ? 2 : 1);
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
          prasklina.position.set(tezba.x + .5, tezba.y + .5, tezba.z + .5);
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
        if (h) obrys.position.set(h.x + .5, h.y + .5, h.z + .5);
        if (h && rezim === 'stul') posledniMireni = h;
      },

      zrus() {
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
        if (document.pointerLockElement === el) document.exitPointerLock();
        if (app.orbit) app.orbit.enabled = true;
        hud.remove();
        rozhrani.zrus();
        sit?.zrus();
        scene.fog = null;
        if (tahnu) { const o = truhly.get(tahnu); if (o?._sane) { o._sane.t = null; sit?.posliTruhlu?.(tahnu, o); } tahnu = null; }
        zvuky.vitr?.(0);
        mapa.remove(vlocky); geoVlocek.dispose(); vlocky.material.dispose(); texVlocky.dispose();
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
