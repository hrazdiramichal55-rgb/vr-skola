// =====================================================================
//  SEKCE: Zeměpis – slepá mapa
//  Mapa leží na otočném stole (Česko jako 3D reliéf). Dva způsoby hry:
//   „Najdi na mapě“ – hráč ukáže paprskem (na PC klikne), kde místo leží.
//   „Poznej“        – na mapě je něco vyznačené, hráč vybere správný název.
//  Témata: Česko (města, povrch, vodstvo, vše) a státy (Evropa, Asie,
//  Afrika, Amerika, svět). Hranice států se načítají z balíčku world-atlas.
//  Místa v Česku jsou v poli MISTA – lze snadno přidávat další.
// =====================================================================
import * as THREE from 'three';
import { vytvorTlacitko, vytvorPanel, pozadiPanelu, canvasTextura, zalom } from '../ui.js';
import { hriste } from '../prostredi.js';
import { zvukSpravne, zvukChyba, zvukKonec } from '../zvuk.js';

const ATLAS = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json';
const POCET_OTAZEK = 10;
const KM = 111.2;                    // 1 stupeň zeměpisné šířky v km
const nahodne = (n) => Math.floor(Math.random() * n);
const zamichej = (pole) => { for (let i = pole.length - 1; i > 0; i--) { const j = nahodne(i + 1); [pole[i], pole[j]] = [pole[j], pole[i]]; } return pole; };
const nacti = (k) => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } };
const uloz = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* bez ukládání */ } };

// ---------------------------------------------------------------------
//  MÍSTA V ČESKU
//  bod:    B(název, typ, popis, šířka, délka)
//  oblast: O(název, typ, popis, šířka, délka, poloosa x km, poloosa y km, natočení °)
//  řeka:   R(název, popis, tloušťka, [šířka, délka, šířka, délka, …])
// ---------------------------------------------------------------------
const B = (nazev, typ, popis, lat, lon) => ({ nazev, typ, popis, tvar: 'bod', lat, lon });
const O = (nazev, typ, popis, lat, lon, rx, ry, uhel = 0) => ({ nazev, typ, popis, tvar: 'oblast', lat, lon, rx, ry, uhel });
const R = (nazev, popis, sila, body) => {
  const cesta = [];
  for (let i = 0; i < body.length; i += 2) cesta.push([body[i], body[i + 1]]);
  return { nazev, typ: 'reka', popis, tvar: 'reka', sila, cesta };
};

// pohoří → jeho nejvyšší vrchol (v české části)
const NEJVYSSI = {
  'Krkonoše': 'Sněžka', 'Jizerské hory': 'Smrk', 'Krušné hory': 'Klínovec', 'Šumava': 'Plechý', 'Český les': 'Čerchov',
  'Orlické hory': 'Velká Deštná', 'Hrubý Jeseník': 'Praděd', 'Beskydy': 'Lysá hora', 'Bílé Karpaty': 'Velká Javořina',
  'Českomoravská vrchovina': 'Javořice', 'Brdy': 'Tok', 'České středohoří': 'Milešovka', 'Chřiby': 'Brdo',
  'Novohradské hory': 'Kamenec', 'Drahanská vrchovina': 'Skalky', 'Lužické hory': 'Luž', 'Doupovské hory': 'Hradiště',
  'Slavkovský les': 'Lesný',
};
// řeka → kam se vlévá; moře: S = Severní, B = Baltské, C = Černé
const USTI = {
  'Labe': 'Severní moře', 'Vltava': 'Labe', 'Ohře': 'Labe', 'Jizera': 'Labe', 'Berounka': 'Vltava', 'Sázava': 'Vltava',
  'Otava': 'Vltava', 'Lužnice': 'Vltava', 'Morava': 'Dunaj', 'Dyje': 'Morava', 'Bečva': 'Morava', 'Svratka': 'Dyje',
  'Svitava': 'Svratka', 'Punkva': 'Svitava', 'Odra': 'Baltské moře', 'Opava': 'Odra', 'Ostravice': 'Odra', 'Lužická Nisa': 'Odra',
};
const MORE_REKY = {
  'Labe': 'S', 'Vltava': 'S', 'Ohře': 'S', 'Jizera': 'S', 'Berounka': 'S', 'Sázava': 'S', 'Otava': 'S', 'Lužnice': 'S',
  'Morava': 'C', 'Dyje': 'C', 'Bečva': 'C', 'Svratka': 'C', 'Svitava': 'C', 'Punkva': 'C',
  'Odra': 'B', 'Opava': 'B', 'Ostravice': 'B', 'Lužická Nisa': 'B',
};
const MORE = { S: 'Severní moře', B: 'Baltské moře', C: 'Černé moře' };
const POVODI = [
  { nazev: 'povodí Severního moře', more: 'S', tvar: 'povodi', typ: 'povodi', barva: [70, 140, 255], popis: 'Labe s Vltavou, Ohří a Jizerou odvádí vodu do Severního moře' },
  { nazev: 'povodí Baltského moře', more: 'B', tvar: 'povodi', typ: 'povodi', barva: [40, 200, 170], popis: 'Odra s Opavou, Ostravicí a Lužickou Nisou odvádí vodu do Baltského moře' },
  { nazev: 'povodí Černého moře', more: 'C', tvar: 'povodi', typ: 'povodi', barva: [190, 90, 230], popis: 'Morava s Dyjí, Svratkou a Bečvou teče do Dunaje a ten do Černého moře' },
];

const TYPY = {
  mesto: 'město', vrchol: 'vrchol (hora)', pohori: 'pohoří', nizina: 'nížina, úval nebo pánev',
  oblast: 'oblast', misto: 'zajímavé místo', reka: 'řeka', voda: 'přehrada nebo rybník', povodi: 'povodí',
};
const TOLERANCE = { mesto: 6, vrchol: 7, misto: 6, pohori: 5, nizina: 5, oblast: 4, voda: 4, reka: 6 };   // km

const MISTA = [
  // --- města ---
  B('Praha', 'mesto', 'hlavní město České republiky, leží na Vltavě', 50.088, 14.421),
  B('Brno', 'mesto', 'druhé největší město, sídlo Jihomoravského kraje', 49.195, 16.608),
  B('Ostrava', 'mesto', 'sídlo Moravskoslezského kraje, leží na Odře', 49.835, 18.292),
  B('Plzeň', 'mesto', 'sídlo Plzeňského kraje, stékají se tu čtyři řeky', 49.747, 13.378),
  B('Liberec', 'mesto', 'sídlo Libereckého kraje, pod horou Ještěd', 50.767, 15.056),
  B('Olomouc', 'mesto', 'sídlo Olomouckého kraje, leží na Moravě', 49.594, 17.251),
  B('České Budějovice', 'mesto', 'sídlo Jihočeského kraje, leží na Vltavě', 48.975, 14.474),
  B('Hradec Králové', 'mesto', 'sídlo Královéhradeckého kraje, leží na Labi', 50.209, 15.833),
  B('Ústí nad Labem', 'mesto', 'sídlo Ústeckého kraje, leží na Labi', 50.661, 14.032),
  B('Pardubice', 'mesto', 'sídlo Pardubického kraje, leží na Labi', 50.034, 15.781),
  B('Zlín', 'mesto', 'sídlo Zlínského kraje, město Tomáše Bati', 49.226, 17.667),
  B('Jihlava', 'mesto', 'sídlo kraje Vysočina', 49.396, 15.591),
  B('Karlovy Vary', 'mesto', 'sídlo Karlovarského kraje, slavné lázně', 50.231, 12.872),
  B('Opava', 'mesto', 'historické hlavní město Slezska', 49.938, 17.902),
  B('Znojmo', 'mesto', 'jihomoravské město na řece Dyji, vinice', 48.856, 16.049),
  B('Cheb', 'mesto', 'nejzápadnější velké město Česka', 50.080, 12.374),
  B('Tábor', 'mesto', 'husitské město na řece Lužnici', 49.414, 14.658),
  B('Kutná Hora', 'mesto', 'město stříbrných dolů, památka UNESCO', 49.948, 15.268),
  B('Český Krumlov', 'mesto', 'zámek na Vltavě, památka UNESCO', 48.811, 14.315),
  B('Telč', 'mesto', 'náměstí s podloubím, památka UNESCO', 49.184, 15.453),
  B('Třebíč', 'mesto', 'židovská čtvrť a bazilika, památka UNESCO', 49.215, 15.882),
  B('Kroměříž', 'mesto', 'zámek a zahrady, památka UNESCO', 49.298, 17.393),
  B('Mikulov', 'mesto', 'zámek a Svatý kopeček na jižní Moravě', 48.806, 16.638),
  B('Děčín', 'mesto', 'město na Labi u hranic s Německem', 50.773, 14.196),
  B('Mladá Boleslav', 'mesto', 'tady se vyrábějí auta Škoda', 50.411, 14.906),
  B('Blansko', 'mesto', 'okresní město, brána do Moravského krasu', 49.363, 16.644),
  B('Ostrov u Macochy', 'mesto', 'tady je naše škola!', 49.383, 16.763),
  B('Boskovice', 'mesto', 'město se zámkem a hradem severně od Blanska', 49.488, 16.660),
  B('Kladno', 'mesto', 'největší město Středočeského kraje', 50.147, 14.103),
  B('Most', 'mesto', 'město uhelných dolů v podkrušnohoří', 50.503, 13.636),
  B('Jablonec nad Nisou', 'mesto', 'město skla a bižuterie', 50.724, 15.171),
  B('Trutnov', 'mesto', 'brána do Krkonoš', 50.561, 15.913),
  B('Náchod', 'mesto', 'město se zámkem u hranic s Polskem', 50.417, 16.163),
  B('Litomyšl', 'mesto', 'zámek UNESCO, rodiště Bedřicha Smetany', 49.868, 16.313),
  B('Hodonín', 'mesto', 'rodiště T. G. Masaryka, na řece Moravě', 48.849, 17.132),
  B('Břeclav', 'mesto', 'město na Dyji u Lednicko-valtického areálu', 48.759, 16.882),
  B('Vyškov', 'mesto', 'okresní město mezi Brnem a Prostějovem', 49.277, 16.999),
  B('Prostějov', 'mesto', 'hanácké město', 49.472, 17.111),
  B('Přerov', 'mesto', 'město na řece Bečvě', 49.455, 17.451),
  B('Šumperk', 'mesto', 'brána do Jeseníků', 49.965, 16.971),
  B('Písek', 'mesto', 'nejstarší kamenný most v Česku, na Otavě', 49.309, 14.148),
  B('Klatovy', 'mesto', 'město pod Šumavou, katakomby', 49.396, 13.295),
  B('Havířov', 'mesto', 'velké město u Ostravy', 49.780, 18.430),

  // --- povrch: pohoří ---
  O('Krkonoše', 'pohori', 'nejvyšší pohoří Česka, je tu Sněžka', 50.72, 15.65, 24, 9, -8),
  O('Jizerské hory', 'pohori', 'pohoří na severu Čech', 50.83, 15.25, 14, 8, 0),
  O('Krušné hory', 'pohori', 'dlouhé pohoří na hranici s Německem', 50.50, 13.20, 62, 10, 28),
  O('Šumava', 'pohori', 'největší národní park Česka, prameny Vltavy', 48.95, 13.55, 62, 14, -35),
  O('Český les', 'pohori', 'zalesněné pohoří na hranici s Německem', 49.60, 12.55, 28, 8, 80),
  O('Orlické hory', 'pohori', 'pohoří na hranici s Polskem', 50.23, 16.42, 18, 6, -53),
  O('Hrubý Jeseník', 'pohori', 'nejvyšší pohoří Moravy, je tu Praděd', 50.05, 17.20, 22, 8, 57),
  O('Beskydy', 'pohori', 'pohoří na východě Moravy, Radhošť a Lysá hora', 49.50, 18.30, 28, 10, 0),
  O('Bílé Karpaty', 'pohori', 'pohoří na hranici se Slovenskem', 49.00, 17.75, 35, 8, 41),
  O('Českomoravská vrchovina', 'pohori', 'rozlehlá vrchovina mezi Čechami a Moravou (Vysočina)', 49.45, 15.60, 55, 30, 30),
  O('Brdy', 'pohori', 'zalesněná vrchovina jihozápadně od Prahy', 49.75, 13.95, 25, 8, 53),
  O('České středohoří', 'pohori', 'sopečné kopce u Labe, je tu Milešovka', 50.55, 14.00, 22, 10, 20),
  O('Chřiby', 'pohori', 'nízké pohoří na jižní Moravě', 49.13, 17.25, 15, 6, 40),
  O('Novohradské hory', 'pohori', 'pohoří na jihu Čech u Rakouska', 48.70, 14.75, 12, 6, 0),
  O('Drahanská vrchovina', 'pohori', 'vrchovina severně od Brna, je v ní Moravský kras', 49.42, 16.80, 20, 14, 70),
  O('Lužické hory', 'pohori', 'pískovcové hory na severu Čech u Německa', 50.82, 14.62, 14, 5, 10),
  O('Doupovské hory', 'pohori', 'pohoří vzniklé ze sopky, západní Čechy', 50.24, 13.10, 11, 9, 0),
  O('Slavkovský les', 'pohori', 'lesnaté pohoří u Karlových Varů a Mariánských Lázní', 50.05, 12.72, 13, 8, 35),
  // --- povrch: vrcholy ---
  B('Sněžka', 'vrchol', 'nejvyšší hora Česka (1 603 m), Krkonoše', 50.736, 15.740),
  B('Praděd', 'vrchol', 'nejvyšší hora Moravy (1 491 m), Hrubý Jeseník', 50.083, 17.231),
  B('Lysá hora', 'vrchol', 'nejvyšší hora Beskyd (1 323 m)', 49.546, 18.447),
  B('Radhošť', 'vrchol', 'hora v Beskydech (1 129 m), socha Radegasta', 49.492, 18.218),
  B('Plechý', 'vrchol', 'nejvyšší hora české Šumavy (1 378 m)', 48.775, 13.857),
  B('Klínovec', 'vrchol', 'nejvyšší hora Krušných hor (1 244 m)', 50.396, 12.968),
  B('Králický Sněžník', 'vrchol', 'hora (1 424 m), pramení tu řeka Morava', 50.207, 16.847),
  B('Ještěd', 'vrchol', 'hora (1 012 m) s vysílačem nad Libercem', 50.733, 14.985),
  B('Milešovka', 'vrchol', 'nejvyšší hora Českého středohoří (837 m)', 50.555, 13.931),
  B('Říp', 'vrchol', 'památná hora (459 m), podle pověsti sem přišel praotec Čech', 50.386, 14.288),
  B('Velká Javořina', 'vrchol', 'nejvyšší hora Bílých Karpat (970 m)', 48.858, 17.676),
  B('Javořice', 'vrchol', 'nejvyšší hora Českomoravské vrchoviny (837 m)', 49.218, 15.338),
  B('Smrk', 'vrchol', 'nejvyšší hora Jizerských hor (1 124 m)', 50.887, 15.277),
  B('Čerchov', 'vrchol', 'nejvyšší hora Českého lesa (1 042 m)', 49.385, 12.785),
  B('Velká Deštná', 'vrchol', 'nejvyšší hora Orlických hor (1 115 m)', 50.303, 16.393),
  B('Tok', 'vrchol', 'nejvyšší hora Brd (865 m)', 49.707, 13.877),
  B('Brdo', 'vrchol', 'nejvyšší hora Chřibů (587 m)', 49.164, 17.313),
  B('Kamenec', 'vrchol', 'nejvyšší hora české části Novohradských hor (1 072 m)', 48.625, 14.645),
  B('Skalky', 'vrchol', 'nejvyšší místo Drahanské vrchoviny (735 m)', 49.490, 16.830),
  B('Luž', 'vrchol', 'nejvyšší hora Lužických hor (793 m)', 50.848, 14.641),
  B('Hradiště', 'vrchol', 'nejvyšší hora Doupovských hor (934 m)', 50.244, 13.079),
  B('Lesný', 'vrchol', 'nejvyšší hora Slavkovského lesa (983 m)', 50.052, 12.637),
  B('Boubín', 'vrchol', 'šumavská hora s pralesem (1 362 m)', 48.994, 13.817),
  // --- povrch: nížiny a oblasti ---
  O('Polabská nížina', 'nizina', 'úrodná nížina kolem Labe', 50.15, 15.05, 50, 16, 8),
  O('Hornomoravský úval', 'nizina', 'úrodná rovina kolem Olomouce (Haná)', 49.52, 17.22, 25, 9, -63),
  O('Dolnomoravský úval', 'nizina', 'rovina kolem dolní Moravy, Hodonínsko', 48.82, 17.10, 22, 9, -50),
  O('Dyjsko-svratecký úval', 'nizina', 'teplá rovina na jižní Moravě, vinice', 48.95, 16.50, 28, 12, 40),
  O('Třeboňská pánev', 'nizina', 'kraj rybníků na jihu Čech', 49.00, 14.80, 22, 15, 70),
  O('Českobudějovická pánev', 'nizina', 'rovina kolem Českých Budějovic', 49.02, 14.40, 16, 11, 60),
  O('Ostravská pánev', 'nizina', 'kraj uhelných dolů kolem Ostravy', 49.85, 18.40, 16, 10, 0),
  O('Moravský kras', 'oblast', 'krasová oblast u naší školy: jeskyně, propast Macocha', 49.38, 16.73, 12, 4, 80),
  O('Český ráj', 'oblast', 'skalní města, Prachovské skály, hrad Trosky', 50.53, 15.20, 11, 6, 30),
  B('Macocha', 'misto', 'nejhlubší propast Česka (138 m), kousek od naší školy', 49.373, 16.729),

  // --- vodstvo: řeky ---
  R('Labe', 'nejdelší řeka Česka, teče do Severního moře', 7, [50.775, 15.54, 50.725, 15.61, 50.62, 15.61, 50.43, 15.81, 50.35, 15.92, 50.21, 15.83, 50.04, 15.78, 50.04, 15.56, 50.03, 15.20, 50.14, 15.12, 50.19, 15.04, 50.19, 14.66, 50.35, 14.47, 50.42, 14.26, 50.53, 14.13, 50.66, 14.04, 50.78, 14.21, 50.875, 14.24]),
  R('Vltava', 'nejdelší řeka tekoucí jen po českém území, protéká Prahou', 7, [48.97, 13.57, 48.92, 13.80, 48.85, 13.95, 48.75, 14.02, 48.63, 14.23, 48.62, 14.31, 48.65, 14.37, 48.81, 14.32, 48.975, 14.47, 49.05, 14.44, 49.22, 14.42, 49.35, 14.30, 49.51, 14.17, 49.64, 14.25, 49.82, 14.43, 50.06, 14.41, 50.16, 14.40, 50.24, 14.31, 50.35, 14.47]),
  R('Morava', 'hlavní řeka Moravy, pramení pod Králickým Sněžníkem', 7, [50.20, 16.85, 50.07, 16.94, 49.88, 16.87, 49.78, 16.92, 49.70, 17.08, 49.59, 17.25, 49.43, 17.35, 49.30, 17.39, 49.21, 17.53, 49.07, 17.46, 48.95, 17.38, 48.90, 17.31, 48.85, 17.13, 48.68, 16.98, 48.62, 16.94]),
  R('Odra', 'řeka ve Slezsku, protéká Ostravou a teče do Baltského moře', 6, [49.62, 17.52, 49.66, 17.78, 49.70, 17.95, 49.78, 18.15, 49.84, 18.29, 49.92, 18.35, 49.97, 18.33]),
  R('Dyje', 'řeka na jižní Moravě, protéká Znojmem', 6, [49.15, 15.45, 49.08, 15.43, 48.99, 15.42, 48.87, 15.55, 48.90, 15.75, 48.90, 15.81, 48.86, 16.05, 48.79, 16.25, 48.84, 16.45, 48.88, 16.60, 48.76, 16.88, 48.62, 16.94]),
  R('Ohře', 'řeka v západních Čechách, protéká Karlovými Vary', 5, [50.10, 12.10, 50.08, 12.37, 50.18, 12.64, 50.19, 12.75, 50.23, 12.87, 50.38, 13.17, 50.38, 13.27, 50.33, 13.55, 50.36, 13.80, 50.41, 14.04, 50.51, 14.15, 50.53, 14.17]),
  R('Berounka', 'řeka z Plzně do Vltavy u Prahy', 5, [49.76, 13.38, 49.85, 13.50, 49.93, 13.65, 50.03, 13.87, 49.97, 14.00, 49.96, 14.07, 49.92, 14.24, 49.96, 14.32, 49.99, 14.40]),
  R('Sázava', 'řeka z Vysočiny do Vltavy', 5, [49.60, 15.94, 49.61, 15.58, 49.69, 15.28, 49.76, 15.07, 49.87, 14.90, 49.88, 14.67, 49.86, 14.55, 49.89, 14.40]),
  R('Jizera', 'řeka z Jizerských hor do Labe', 5, [50.85, 15.30, 50.70, 15.38, 50.60, 15.33, 50.59, 15.16, 50.53, 14.98, 50.41, 14.90, 50.29, 14.82, 50.17, 14.73]),
  R('Otava', 'šumavská řeka, kdysi se v ní rýžovalo zlato', 5, [49.10, 13.45, 49.23, 13.52, 49.32, 13.70, 49.26, 13.90, 49.31, 14.15, 49.40, 14.22]),
  R('Lužnice', 'řeka Třeboňska a Tábora', 5, [48.75, 14.97, 48.90, 14.88, 49.00, 14.77, 49.18, 14.70, 49.41, 14.66, 49.30, 14.47, 49.22, 14.42]),
  R('Svratka', 'řeka protékající Brnem', 5, [49.72, 16.03, 49.62, 16.15, 49.48, 16.30, 49.35, 16.42, 49.25, 16.48, 49.19, 16.57, 49.05, 16.62, 48.92, 16.62]),
  R('Svitava', 'řeka z Blanska do Brna', 4, [49.755, 16.47, 49.55, 16.57, 49.36, 16.64, 49.30, 16.66, 49.20, 16.62, 49.17, 16.60]),
  R('Punkva', 'podzemní řeka Moravského krasu, teče i Macochou', 4, [49.41, 16.74, 49.373, 16.729, 49.36, 16.71, 49.36, 16.645]),
  R('Bečva', 'řeka z Beskyd, vlévá se do Moravy', 5, [49.34, 17.99, 49.47, 17.97, 49.55, 17.73, 49.52, 17.58, 49.45, 17.45, 49.43, 17.35]),
  R('Opava', 'řeka ve Slezsku, protéká městem Opava', 4, [50.09, 17.70, 49.94, 17.90, 49.87, 18.25]),
  R('Ostravice', 'beskydská řeka, vlévá se do Odry v Ostravě', 4, [49.48, 18.45, 49.53, 18.40, 49.59, 18.36, 49.68, 18.35, 49.76, 18.31, 49.84, 18.29]),
  R('Lužická Nisa', 'řeka Liberce a Jablonce, teče do Odry', 4, [50.73, 15.17, 50.77, 15.06, 50.82, 14.97, 50.86, 14.85, 50.87, 14.82]),
  // --- vodstvo: přehrady a rybníky ---
  O('Lipno', 'voda', 'největší přehradní nádrž Česka, na Vltavě', 48.69, 14.10, 15, 3, -32),
  O('Orlík', 'voda', 'přehrada s nejvíce vody v Česku, na Vltavě', 49.42, 14.24, 15, 2, 55),
  O('Slapy', 'voda', 'přehrada na Vltavě nedaleko Prahy', 49.76, 14.36, 10, 2, 60),
  O('Nové Mlýny', 'voda', 'tři nádrže na Dyji pod Pálavou', 48.89, 16.60, 8, 3, 0),
  O('Rožmberk', 'voda', 'největší rybník Česka, u Třeboně', 49.05, 14.77, 4, 2.5, 30),
  O('Želivka', 'voda', 'přehrada, ze které pije Praha', 49.68, 15.13, 9, 2, 20),
  O('Vranov', 'voda', 'přehrada na Dyji s hradem a zámkem', 48.90, 15.79, 7, 2, 0),
];

// ---------------------------------------------------------------------
//  STÁTY: anglický název v mapových datech | český název | světadíl | hlavní město | * = známý
//  Světadíly: E Evropa, A Asie, F Afrika, S Severní a Střední Amerika, J Jižní Amerika, O Oceánie
//  Stejný český název = jedno území (např. Kypr, Somálsko).
// ---------------------------------------------------------------------
const STATY_TXT = `
Albania|Albánie|E|Tirana
Austria|Rakousko|E|Vídeň|*
Belarus|Bělorusko|E|Minsk
Belgium|Belgie|E|Brusel
Bosnia and Herz.|Bosna a Hercegovina|E|Sarajevo
Bulgaria|Bulharsko|E|Sofie
Croatia|Chorvatsko|E|Záhřeb
Czechia|Česko|E|Praha|*
Denmark|Dánsko|E|Kodaň
Estonia|Estonsko|E|Tallinn
Finland|Finsko|E|Helsinky|*
Åland|Finsko
France|Francie|E|Paříž|*
Germany|Německo|E|Berlín|*
Greece|Řecko|E|Atény|*
Hungary|Maďarsko|E|Budapešť
Iceland|Island|E|Reykjavík|*
Ireland|Irsko|E|Dublin
Italy|Itálie|E|Řím|*
Kosovo|Kosovo|E|Priština
Latvia|Lotyšsko|E|Riga
Lithuania|Litva|E|Vilnius
Luxembourg|Lucembursko|E|Lucemburk
Macedonia|Severní Makedonie|E|Skopje
Moldova|Moldavsko|E|Kišiněv
Montenegro|Černá Hora|E|Podgorica
Netherlands|Nizozemsko|E|Amsterdam
Norway|Norsko|E|Oslo|*
Poland|Polsko|E|Varšava|*
Portugal|Portugalsko|E|Lisabon|*
Romania|Rumunsko|E|Bukurešť
Russia|Rusko|EA|Moskva|*
Serbia|Srbsko|E|Bělehrad
Slovakia|Slovensko|E|Bratislava|*
Slovenia|Slovinsko|E|Lublaň
Spain|Španělsko|E|Madrid|*
Sweden|Švédsko|E|Stockholm|*
Switzerland|Švýcarsko|E|Bern
Ukraine|Ukrajina|E|Kyjev|*
United Kingdom|Spojené království|E|Londýn|*
Cyprus|Kypr|E|Nikósie
N. Cyprus|Kypr
Malta|Malta|E|Valletta
Andorra|Andorra|E|Andorra la Vella
Liechtenstein|Lichtenštejnsko|E|Vaduz
Monaco|Monako|E|Monako
San Marino|San Marino|E|San Marino
Vatican|Vatikán|E|Vatikán
Turkey|Turecko|EA|Ankara|*
Faeroe Is.|Faerské ostrovy
Isle of Man|Ostrov Man
Jersey|Jersey
Guernsey|Guernsey
Afghanistan|Afghánistán|A|Kábul
Armenia|Arménie|A|Jerevan
Azerbaijan|Ázerbájdžán|A|Baku
Bahrain|Bahrajn|A|Manáma
Bangladesh|Bangladéš|A|Dháka
Bhutan|Bhútán|A|Thimphu
Brunei|Brunej|A|Bandar Seri Begawan
Cambodia|Kambodža|A|Phnompenh
China|Čína|A|Peking|*
Hong Kong|Čína
Macao|Čína
Georgia|Gruzie|A|Tbilisi
India|Indie|A|Nové Dillí|*
Indonesia|Indonésie|A|Jakarta|*
Iran|Írán|A|Teherán|*
Iraq|Irák|A|Bagdád|*
Israel|Izrael|A|Jeruzalém
Japan|Japonsko|A|Tokio|*
Jordan|Jordánsko|A|Ammán
Kazakhstan|Kazachstán|A|Astana|*
Kuwait|Kuvajt|A|Kuvajt
Kyrgyzstan|Kyrgyzstán|A|Biškek
Laos|Laos|A|Vientiane
Lebanon|Libanon|A|Bejrút
Malaysia|Malajsie|A|Kuala Lumpur
Mongolia|Mongolsko|A|Ulánbátar|*
Myanmar|Myanmar|A|Neipyijto
Nepal|Nepál|A|Káthmándú
North Korea|Severní Korea|A|Pchjongjang
Oman|Omán|A|Maskat
Pakistan|Pákistán|A|Islámábád|*
Palestine|Palestina|A|
Philippines|Filipíny|A|Manila|*
Qatar|Katar|A|Dauhá
Saudi Arabia|Saúdská Arábie|A|Rijád|*
Singapore|Singapur|A|Singapur
South Korea|Jižní Korea|A|Soul|*
Sri Lanka|Srí Lanka|A|Kolombo
Syria|Sýrie|A|Damašek
Taiwan|Tchaj-wan|A|Tchaj-pej
Tajikistan|Tádžikistán|A|Dušanbe
Thailand|Thajsko|A|Bangkok|*
Timor-Leste|Východní Timor|A|Dili
Turkmenistan|Turkmenistán|A|Ašchabad
United Arab Emirates|Spojené arabské emiráty|A|Abú Zabí
Uzbekistan|Uzbekistán|A|Taškent
Vietnam|Vietnam|A|Hanoj|*
Yemen|Jemen|A|Sana
Algeria|Alžírsko|F|Alžír|*
Angola|Angola|F|Luanda
Benin|Benin|F|Porto-Novo
Botswana|Botswana|F|Gaborone
Burkina Faso|Burkina Faso|F|Ouagadougou
Burundi|Burundi|F|Gitega
Cameroon|Kamerun|F|Yaoundé
Central African Rep.|Středoafrická republika|F|Bangui
Chad|Čad|F|Ndžamena
Congo|Kongo|F|Brazzaville
Dem. Rep. Congo|Demokratická republika Kongo|F|Kinshasa|*
Côte d'Ivoire|Pobřeží slonoviny|F|Yamoussoukro
Djibouti|Džibutsko|F|Džibuti
Egypt|Egypt|F|Káhira|*
Eq. Guinea|Rovníková Guinea|F|Malabo
Eritrea|Eritrea|F|Asmara
eSwatini|Eswatini|F|Mbabane
Ethiopia|Etiopie|F|Addis Abeba|*
Gabon|Gabon|F|Libreville
Gambia|Gambie|F|Banjul
Ghana|Ghana|F|Akkra
Guinea|Guinea|F|Konakry
Guinea-Bissau|Guinea-Bissau|F|Bissau
Kenya|Keňa|F|Nairobi|*
Lesotho|Lesotho|F|Maseru
Liberia|Libérie|F|Monrovia
Libya|Libye|F|Tripolis|*
Madagascar|Madagaskar|F|Antananarivo|*
Malawi|Malawi|F|Lilongwe
Mali|Mali|F|Bamako
Mauritania|Mauritánie|F|Nuakšott
Morocco|Maroko|F|Rabat|*
Mozambique|Mosambik|F|Maputo
Namibia|Namibie|F|Windhoek
Niger|Niger|F|Niamey
Nigeria|Nigérie|F|Abuja|*
Rwanda|Rwanda|F|Kigali
Senegal|Senegal|F|Dakar
Sierra Leone|Sierra Leone|F|Freetown
Somalia|Somálsko|F|Mogadišo
Somaliland|Somálsko
South Africa|Jihoafrická republika|F|Pretorie|*
S. Sudan|Jižní Súdán|F|Džuba
Sudan|Súdán|F|Chartúm
Tanzania|Tanzanie|F|Dodoma|*
Togo|Togo|F|Lomé
Tunisia|Tunisko|F|Tunis
Uganda|Uganda|F|Kampala
W. Sahara|Západní Sahara
Zambia|Zambie|F|Lusaka
Zimbabwe|Zimbabwe|F|Harare
Canada|Kanada|S|Ottawa|*
United States of America|Spojené státy americké|S|Washington|*
Mexico|Mexiko|S|Ciudad de México|*
Guatemala|Guatemala|S|Guatemala
Belize|Belize|S|Belmopan
Honduras|Honduras|S|Tegucigalpa
El Salvador|Salvador|S|San Salvador
Nicaragua|Nikaragua|S|Managua
Costa Rica|Kostarika|S|San José
Panama|Panama|S|Panama
Cuba|Kuba|S|Havana|*
Haiti|Haiti|S|Port-au-Prince
Dominican Rep.|Dominikánská republika|S|Santo Domingo
Jamaica|Jamajka|S|Kingston
Bahamas|Bahamy|S|Nassau
Greenland|Grónsko|S|Nuuk (patří k Dánsku)|*
Puerto Rico|Portoriko
Trinidad and Tobago|Trinidad a Tobago
Argentina|Argentina|J|Buenos Aires|*
Bolivia|Bolívie|J|Sucre
Brazil|Brazílie|J|Brasília|*
Chile|Chile|J|Santiago de Chile|*
Colombia|Kolumbie|J|Bogotá|*
Ecuador|Ekvádor|J|Quito
Guyana|Guyana|J|Georgetown
Paraguay|Paraguay|J|Asunción
Peru|Peru|J|Lima|*
Suriname|Surinam|J|Paramaribo
Uruguay|Uruguay|J|Montevideo
Venezuela|Venezuela|J|Caracas|*
Falkland Is.|Falklandy
Australia|Austrálie|O|Canberra|*
New Zealand|Nový Zéland|O|Wellington|*
Papua New Guinea|Papua Nová Guinea|O|Port Moresby|*
Fiji|Fidži|O|Suva
Solomon Is.|Šalamounovy ostrovy|O|Honiara
Vanuatu|Vanuatu|O|Port Vila
New Caledonia|Nová Kaledonie
`;
const STATY = {};
for (const radek of STATY_TXT.trim().split('\n')) {
  const [en, nazev, kont = '', mesto = '', zn = ''] = radek.split('|');
  STATY[en] = { nazev, kont, mesto, znamy: zn === '*' };
}

// ---------------------------------------------------------------------
//  Pohledy na mapu (výřezy) a témata
// ---------------------------------------------------------------------
const POHLEDY = {
  cesko:   { lon: [11.9, 19.1], lat: [48.4, 51.2] },
  evropa:  { lon: [-25, 45], lat: [34, 71.5] },
  asie:    { lon: [25, 150], lat: [-11, 78] },
  afrika:  { lon: [-20, 55], lat: [-36, 38] },
  amerika: { lon: [-170, -28], lat: [-56, 80] },
  svet:    { lon: [-180, 180], lat: [-57, 84], k: 1 },
};

const TEMATA = [
  { id: 'hory',    nazev: 'Hory a vrcholy', popis: 'pohoří a nejvyšší vrcholy', pohled: 'cesko', cesko: 'hory', barva: '#d6a15c' },
  { id: 'povodi',  nazev: 'Řeky a povodí',  popis: 'kam teče voda', pohled: 'cesko', cesko: 'povodi', barva: '#5fb0ff' },
  { id: 'mesta',   nazev: 'Česko: města',   popis: 'krajská a známá města', pohled: 'cesko', cesko: 'mesta', barva: '#ff7b7b' },
  { id: 'cesko',   nazev: 'Česko: vše',     popis: 'i nížiny a přehrady', pohled: 'cesko', cesko: 'vse', barva: '#7dffb0' },
  { id: 'evropa',  nazev: 'Evropa',  popis: 'státy Evropy', pohled: 'evropa', staty: (s) => s.kont.includes('E'), barva: '#8f9bff' },
  { id: 'asie',    nazev: 'Asie',    popis: 'státy Asie', pohled: 'asie', staty: (s) => s.kont.includes('A'), barva: '#ffd36b' },
  { id: 'afrika',  nazev: 'Afrika',  popis: 'státy Afriky', pohled: 'afrika', staty: (s) => s.kont.includes('F'), barva: '#ff9f5a' },
  { id: 'amerika', nazev: 'Amerika', popis: 'Severní i Jižní', pohled: 'amerika', staty: (s) => /[SJ]/.test(s.kont), barva: '#6be3c8' },
  { id: 'svet',    nazev: 'Celý svět', popis: 'známé státy', pohled: 'svet', staty: (s) => s.znamy, barva: '#e07bff' },
];
const REZIMY = [
  { id: 'najdi', nazev: 'Najdi na mapě', popis: 'ukaž, kde to leží' },
  { id: 'poznej', nazev: 'Poznej', popis: 'co je vyznačeno?' },
];
const KLIC = (tema, rezim) => `vr-skola-zemepis-${tema}-${rezim}`;

// ---------------------------------------------------------------------
//  Načtení hranic států (TopoJSON → seznam území s obrysy)
// ---------------------------------------------------------------------
let nacitani = null;
function nactiStaty() {
  if (!nacitani) {
    nacitani = fetch(ATLAS)
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(dekoduj)
      .catch((e) => { nacitani = null; throw e; });
  }
  return nacitani;
}

function dekoduj(topo) {
  const tr = topo.transform;
  const oblouky = topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([a, b]) => {
      if (!tr) return [a, b];
      x += a; y += b;
      return [x * tr.scale[0] + tr.translate[0], y * tr.scale[1] + tr.translate[1]];
    });
  });
  const kruh = (indexy) => {
    const out = [];
    for (const i of indexy) {
      const a = i >= 0 ? oblouky[i] : oblouky[~i].slice().reverse();
      for (let k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]);
    }
    // obrys přes 180. poledník (Čukotka, Fidži) → udělat souvislý
    if (out.some((b, i) => i && Math.abs(b[0] - out[i - 1][0]) > 180)) {
      return out.map(([x, y]) => [x < 0 ? x + 360 : x, y]);
    }
    return out;
  };
  const uzemi = new Map();
  for (const g of topo.objects.countries.geometries) {
    if (g.properties.name === 'Antarctica') continue;
    const info = STATY[g.properties.name] || { nazev: g.properties.name, kont: '', mesto: '', znamy: false };
    let u = uzemi.get(info.nazev);
    if (!u) { u = { ...info, kruhy: [] }; uzemi.set(info.nazev, u); }
    else if (info.kont && !u.kont) Object.assign(u, info, { kruhy: u.kruhy });
    const polygony = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
    for (const p of polygony) for (const r of p) u.kruhy.push(kruh(r));
  }
  return [...uzemi.values()].filter((u) => u.kruhy.length);
}

// ---------------------------------------------------------------------
//  Geometrie
// ---------------------------------------------------------------------
function uvnitr(x, y, kruhy) {          // sudý-lichý test přes všechny kruhy (díry fungují samy)
  let in_ = false;
  for (const r of kruhy) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) in_ = !in_;
    }
  }
  return in_;
}
function nejblizsiNaUsecce(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return [ax + t * dx, ay + t * dy];
}

// ---------------------------------------------------------------------
//  3D reliéf Česka – výšky (m n. m.) pro pohoří, nížiny a vrcholy.
//  Reliéf se z nich dopočítá (není to přesný model terénu, ale tvar sedí).
// ---------------------------------------------------------------------
const VYSKY = {
  'Krkonoše': 1400, 'Jizerské hory': 950, 'Krušné hory': 1050, 'Šumava': 1250, 'Český les': 850,
  'Orlické hory': 1000, 'Hrubý Jeseník': 1300, 'Beskydy': 1150, 'Bílé Karpaty': 850,
  'Českomoravská vrchovina': 680, 'Brdy': 760, 'České středohoří': 720, 'Chřiby': 520,
  'Novohradské hory': 950, 'Drahanská vrchovina': 620,
  'Polabská nížina': 185, 'Hornomoravský úval': 205, 'Dolnomoravský úval': 170, 'Dyjsko-svratecký úval': 185,
  'Třeboňská pánev': 430, 'Českobudějovická pánev': 390, 'Ostravská pánev': 240,
  'Moravský kras': 520, 'Český ráj': 380,
  'Sněžka': 1603, 'Praděd': 1491, 'Lysá hora': 1323, 'Radhošť': 1129, 'Plechý': 1378, 'Klínovec': 1244,
  'Králický Sněžník': 1424, 'Ještěd': 1012, 'Milešovka': 837, 'Říp': 459, 'Velká Javořina': 970, 'Javořice': 837,
};
const HYPSO = [[140, [64, 122, 56]], [200, [92, 150, 70]], [280, [140, 184, 92]], [400, [196, 212, 126]], [540, [229, 207, 140]],
  [700, [214, 170, 104]], [900, [186, 133, 82]], [1150, [156, 104, 68]], [1400, [138, 98, 78]], [1650, [238, 232, 224]]];
function barvaVysky(h) {
  for (let i = 1; i < HYPSO.length; i++) {
    if (h <= HYPSO[i][0] || i === HYPSO.length - 1) {
      const [h0, c0] = HYPSO[i - 1], [h1, c1] = HYPSO[i];
      const t = Math.max(0, Math.min(1, (h - h0) / (h1 - h0)));
      return [c0[0] + (c1[0] - c0[0]) * t, c0[1] + (c1[1] - c0[1]) * t, c0[2] + (c1[2] - c0[2]) * t];
    }
  }
  return HYPSO[0][1];
}
// jednoduchý „šum“ pro členitost terénu
function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function sum(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { return (sum(x, y) * 0.5 + sum(x * 2.03, y * 2.03) * 0.25 + sum(x * 4.1, y * 4.1) * 0.125 + sum(x * 8.3, y * 8.3) * 0.0625) / 0.9375; }

// ---------------------------------------------------------------------
//  Skutečné výšky terénu: otevřená data AWS Terrain Tiles (formát Terrarium,
//  dlaždice 256 px, výška = R·256 + G + B/256 − 32768 m). Zoom 8 ≈ 400 m na pixel.
// ---------------------------------------------------------------------
const DEM_ZOOM = 8;
const DEM_URL = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
let demNacitani = null;
function nactiDEM() {
  if (demNacitani) return demNacitani;
  const n = 2 ** DEM_ZOOM;
  const px = (lon) => (lon + 180) / 360 * n * 256;
  const py = (lat) => { const f = lat * Math.PI / 180; return (1 - Math.log(Math.tan(f) + 1 / Math.cos(f)) / Math.PI) / 2 * n * 256; };
  const [lon0, lon1] = POHLEDY.cesko.lon, [lat0, lat1] = POHLEDY.cesko.lat;
  const tx0 = Math.floor(px(lon0) / 256), tx1 = Math.floor(px(lon1) / 256);
  const ty0 = Math.floor(py(lat1) / 256), ty1 = Math.floor(py(lat0) / 256);
  const W = (tx1 - tx0 + 1) * 256, H = (ty1 - ty0 + 1) * 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const ukoly = [];
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    ukoly.push(new Promise((ok, chyba) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { ctx.drawImage(img, (tx - tx0) * 256, (ty - ty0) * 256); ok(); };
      img.onerror = chyba;
      img.src = DEM_URL(DEM_ZOOM, tx, ty);
    }));
  }
  demNacitani = Promise.all(ukoly).then(() => {
    const d = ctx.getImageData(0, 0, W, H).data;
    const v = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) v[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
    return {
      vyska(lon, lat) {                       // bilineárně
        const x = Math.max(0, Math.min(W - 1.001, px(lon) - tx0 * 256 - 0.5));
        const y = Math.max(0, Math.min(H - 1.001, py(lat) - ty0 * 256 - 0.5));
        const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
        const a = v[j * W + i], b = v[j * W + i + 1], cc = v[(j + 1) * W + i], dd = v[(j + 1) * W + i + 1];
        return a + (b - a) * fx + (cc - a) * fy + (a - b - cc + dd) * fx * fy;
      },
    };
  }).catch((e) => { demNacitani = null; throw e; });
  return demNacitani;
}

// Povodí: „zatopením“ terénu od okrajů mapy zjistíme, kudy z každého místa odteče voda.
// Podle toho, kde voda opustí výřez, určíme moře (S, B, C).
function spocitejPovodi(relief, pohled) {
  const { NX, NY, vyskyVse } = relief;
  const N = NX * NY;
  const hotovo = new Uint8Array(N), vystup = new Int32Array(N).fill(-1);
  const hladina = Float32Array.from(vyskyVse);
  // binární halda podle výšky hladiny
  const halda = [];
  const push = (k) => {
    halda.push(k); let i = halda.length - 1;
    while (i > 0) { const r = (i - 1) >> 1; if (hladina[halda[r]] <= hladina[k]) break; halda[i] = halda[r]; i = r; }
    halda[i] = k;
  };
  const pop = () => {
    const top = halda[0], last = halda.pop();
    if (halda.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        const hm = () => (m === i ? hladina[last] : hladina[halda[m]]);
        if (l < halda.length && hladina[halda[l]] < hm()) m = l;
        if (r < halda.length && hladina[halda[r]] < hm()) m = r;
        if (m === i) break;
        halda[i] = halda[m]; i = m;
      }
      halda[i] = last;
    }
    return top;
  };
  const moreOkraje = (i, j) => {
    const [lon, lat] = pohled.zpet(i * relief.sx, j * relief.sy);
    if (j === 0) return lon < 14.75 ? 'S' : 'B';            // sever: Labe/Spréva × Nisa/Odra
    if (j === NY - 1) return 'C';                           // jih: Dunaj
    if (i === 0) return lat > 49.9 ? 'S' : 'C';             // západ: Sála/Mohan × Dunaj
    return lat > 49.45 ? 'B' : 'C';                         // východ: Visla × Váh
  };
  const more = new Uint8Array(N);                           // 1 = S, 2 = B, 3 = C
  const rodic = new Int32Array(N).fill(-1), poradi = new Int32Array(N); let n = 0;
  const KOD = { S: 1, B: 2, C: 3 };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    if (i && j && i < NX - 1 && j < NY - 1) continue;
    const k = j * NX + i;
    hotovo[k] = 1; vystup[k] = k; more[k] = KOD[moreOkraje(i, j)];
    push(k);
  }
  while (halda.length) {
    const k = pop(), i = k % NX, j = (k / NX) | 0;
    poradi[n++] = k;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= NX || jj >= NY) continue;
      const kk = jj * NX + ii;
      if (hotovo[kk]) continue;
      hotovo[kk] = 1;
      hladina[kk] = Math.max(hladina[kk], hladina[k] + 1e-3);
      more[kk] = more[k];
      rodic[kk] = k;                                        // voda z kk teče do k
      push(kk);
    }
  }
  // kolik buněk do každého místa přitéká (velikost povodí)
  const prutok = new Float32Array(N).fill(1);
  for (let x = n - 1; x >= 0; x--) { const k = poradi[x]; if (rodic[k] >= 0) prutok[rodic[k]] += prutok[k]; }
  return { more, rodic, prutok };
}

// Pojmenovanou řeku vede po skutečném údolí: od pramene po proudu (podle terénu)
// až k ústí. Když se výpočet od ručně zadané trasy příliš vzdálí, trasa zůstane původní.
function vedReku(reka, relief, pohled, odtok) {
  const { NX, NY } = relief;
  const { rodic, prutok } = odtok;
  const naBunku = (lat, lon) => [Math.round(pohled.x(lon) / relief.sx), Math.round(pohled.y(lat) / relief.sy)];
  const km = relief.sx / pohled.kmNaPx;                              // velikost buňky v km
  const puvodni = reka.cesta.map(([lat, lon]) => naBunku(lat, lon));
  const odPuvodni = (i, j) => {
    let d = Infinity;
    for (let s = 1; s < puvodni.length; s++) {
      const q = nejblizsiNaUsecce(i, j, puvodni[s - 1][0], puvodni[s - 1][1], puvodni[s][0], puvodni[s][1]);
      d = Math.min(d, Math.hypot(i - q[0], j - q[1]));
    }
    return d * km;
  };
  // bod trasy → buňka s největším přítokem v okolí (tam teče hlavní tok)
  const chyt = ([si, sj], kmR) => {
    let best = -1, nej = -1;
    const r = Math.ceil(kmR / km);
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const i = si + di, j = sj + dj;
      if (i < 0 || j < 0 || i >= NX || j >= NY || di * di + dj * dj > r * r) continue;
      const k = j * NX + i;
      if (prutok[k] > nej) { nej = prutok[k]; best = k; }
    }
    return best;
  };
  const [ei, ej] = puvodni[puvodni.length - 1];
  const cesta = [];
  let w = 0, k = chyt(puvodni[0], 2), nejbliz = Infinity, skoky = 0;
  for (let krok = 0; krok < 6000 && k >= 0; krok++) {
    const i = k % NX, j = (k / NX) | 0;
    cesta.push([i, j]);
    const d = Math.hypot(i - ei, j - ej) * km;
    if (d < 1.5 || (nejbliz < 5 && d > nejbliz + 1)) break;           // jsme u ústí
    nejbliz = Math.min(nejbliz, d);
    while (w + 1 < puvodni.length - 1 && Math.hypot(i - puvodni[w + 1][0], j - puvodni[w + 1][1]) * km < 4) w++;
    const dalsi = rodic[k];
    if (dalsi < 0) break;
    if (odPuvodni(dalsi % NX, (dalsi / NX) | 0) > 7) {                // stočilo se jinam → chytit se dalšího bodu trasy
      if (++skoky > 8 || w + 1 >= puvodni.length) return null;
      w++;
      k = chyt(puvodni[w], 3);
      continue;
    }
    k = dalsi;
  }
  if (cesta.length < 4) return null;
  // vyhladit (klouzavý průměr) a převést na zeměpisné souřadnice
  return cesta.map((_, x) => {
    let a = 0, b = 0, n = 0;
    for (let y = Math.max(0, x - 2); y <= Math.min(cesta.length - 1, x + 2); y++) { a += cesta[y][0]; b += cesta[y][1]; n++; }
    const [lon, lat] = pohled.zpet(a / n * relief.sx, b / n * relief.sy);
    return [lat, lon];
  });
}


// Spočítá mřížku výšek pro výřez Česka. Vrací { NX, NY, vysky (m), maska (0–1 uvnitř ČR) }
function spocitejRelief(pohled, cr, dem) {
  const NX = 640, NY = Math.round(NX * pohled.H / pohled.W);
  const sx = pohled.W / (NX - 1), sy = pohled.H / (NY - 1), kmPx = pohled.kmNaPx;
  // maska území ČR – vykreslí se do malého plátna
  const mc = document.createElement('canvas'); mc.width = NX; mc.height = NY;
  const mctx = mc.getContext('2d');
  mctx.scale(1 / sx, 1 / sy);
  mctx.beginPath();
  for (const r of cr.kruhy) r.forEach(([lon, lat], i) => { const x = pohled.x(lon), y = pohled.y(lat); if (i) mctx.lineTo(x, y); else mctx.moveTo(x, y); });
  mctx.fillStyle = '#fff'; mctx.fill('evenodd');
  const md = mctx.getImageData(0, 0, NX, NY).data;

  const naKm = (lat, lon) => [pohled.x(lon) / kmPx, pohled.y(lat) / kmPx];
  const elipsy = MISTA.filter((m) => m.tvar === 'oblast' && VYSKY[m.nazev]).map((m) => {
    const [cx, cy] = naKm(m.lat, m.lon), u = m.uhel * Math.PI / 180;
    return { cx, cy, rx: m.rx, ry: m.ry, cos: Math.cos(u), sin: Math.sin(u), h: VYSKY[m.nazev], hory: m.typ === 'pohori' };
  });
  const niziny = elipsy.filter((e) => !e.hory), hory = elipsy.filter((e) => e.hory);
  const vrcholy = MISTA.filter((m) => m.typ === 'vrchol').map((m) => { const [cx, cy] = naKm(m.lat, m.lon); return { cx, cy, h: VYSKY[m.nazev] || 900 }; });
  const reky = MISTA.filter((m) => m.tvar === 'reka').map((m) => {
    const b = m.cesta.map(([lat, lon]) => naKm(lat, lon));
    return { b, x0: Math.min(...b.map((p) => p[0])) - 14, x1: Math.max(...b.map((p) => p[0])) + 14, y0: Math.min(...b.map((p) => p[1])) - 14, y1: Math.max(...b.map((p) => p[1])) + 14 };
  });
  const polohaR = (e, xk, yk) => {
    const gx = xk - e.cx, gy = -(yk - e.cy);
    return Math.hypot((gx * e.cos + gy * e.sin) / e.rx, (-gx * e.sin + gy * e.cos) / e.ry);
  };

  const vysky = new Float32Array(NX * NY), maska = new Float32Array(NX * NY);
  if (dem) {          // skutečné výšky
    const vyskyVse = new Float32Array(NX * NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      maska[k] = md[k * 4 + 3] / 255;
      const [lon, lat] = pohled.zpet(i * sx, j * sy);
      vyskyVse[k] = Math.max(0, dem.vyska(lon, lat));
      vysky[k] = Math.max(90, vyskyVse[k]);
    }
    return { NX, NY, sx, sy, vysky, maska, vyskyVse, presne: true };
  }
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i;
      maska[k] = md[k * 4 + 3] / 255;
      if (maska[k] === 0) continue;
      const xk = i * sx / kmPx, yk = j * sy / kmPx;
      const n1 = fbm(xk / 12 + 3.1, yk / 12 + 1.7), n2 = fbm(xk / 5, yk / 5 + 9);
      let h = 330 + 200 * fbm(xk / 70, yk / 70);
      for (const e of niziny) {
        const r = polohaR(e, xk, yk);
        if (r < 1.6) { let w = Math.min(1, (1.6 - r) / 1.0); w = w * w * (3 - 2 * w); h += (e.h - h) * w; }
      }
      for (const e of hory) {
        const r = polohaR(e, xk, yk) * (0.8 + 0.4 * n1);
        if (r < 2.5 && e.h > h) h += (e.h - h) * Math.exp(-1.7 * r * r) * (0.72 + 0.38 * n2);
      }
      for (const p of vrcholy) {
        const d = Math.hypot(xk - p.cx, yk - p.cy);
        if (d < 20 && p.h > h) h += (p.h - h) * Math.exp(-((d / 6) ** 2));
      }
      h += (fbm(xk / 4 + 5, yk / 4) - 0.5) * (40 + 0.15 * (h - 150));
      let dmin = 99;
      for (const r of reky) {
        if (xk < r.x0 || xk > r.x1 || yk < r.y0 || yk > r.y1) continue;
        for (let s = 1; s < r.b.length; s++) {
          const q = nejblizsiNaUsecce(xk, yk, r.b[s - 1][0], r.b[s - 1][1], r.b[s][0], r.b[s][1]);
          dmin = Math.min(dmin, Math.hypot(xk - q[0], yk - q[1]));
        }
      }
      if (dmin < 20) h -= (h - 160) * 0.32 * Math.exp(-((dmin / 7) ** 2)) + 12 * Math.exp(-((dmin / 1.5) ** 2));
      vysky[k] = Math.max(140, h);
    }
  }
  return { NX, NY, sx, sy, vysky, maska, vyskyVse: vysky, presne: false };
}

// Vykreslí stínovaný barevný reliéf do plátna mapy
function kresliRelief(ctx, relief, pohled) {
  const { NX, NY, vysky, maska } = relief;
  const tmp = document.createElement('canvas'); tmp.width = NX; tmp.height = NY;
  const tctx = tmp.getContext('2d');
  const img = tctx.createImageData(NX, NY), d = img.data;
  const krokM = relief.sx / pohled.kmNaPx * 1000, EX = relief.presne ? 4 : 7, L = Math.sqrt(1 + 1 + 1.96);
  const SOUSED = [214, 218, 223];
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i, m = maska[k];
      let c = SOUSED;
      if (relief.presne) {           // skutečný terén všude, sousední státy tlumeně
        const h = vysky[k];
        const v = (ii, jj) => vysky[Math.min(NY - 1, Math.max(0, jj)) * NX + Math.min(NX - 1, Math.max(0, ii))];
        const dzdx = (v(i + 1, j) - v(i - 1, j)) / (2 * krokM) * EX, dzdy = (v(i, j + 1) - v(i, j - 1)) / (2 * krokM) * EX;
        const svit = (dzdx + dzdy + 1.4) / (Math.sqrt(dzdx * dzdx + dzdy * dzdy + 1) * L);
        const f = 0.35 + 0.85 * svit, b = barvaVysky(h);
        const sed = (b[0] + b[1] + b[2]) / 3;
        const t = [0.45 * b[0] + 0.55 * (sed * 0.55 + 105), 0.45 * b[1] + 0.55 * (sed * 0.55 + 108), 0.45 * b[2] + 0.55 * (sed * 0.55 + 115)];
        c = [(b[0] * m + t[0] * (1 - m)) * f, (b[1] * m + t[1] * (1 - m)) * f, (b[2] * m + t[2] * (1 - m)) * f];
      } else if (m > 0) {
        const h = vysky[k];
        const v = (ii, jj) => { const kk = Math.min(NY - 1, Math.max(0, jj)) * NX + Math.min(NX - 1, Math.max(0, ii)); return maska[kk] > 0.5 ? vysky[kk] : h; };
        const dzdx = (v(i + 1, j) - v(i - 1, j)) / (2 * krokM) * EX, dzdy = (v(i, j + 1) - v(i, j - 1)) / (2 * krokM) * EX;
        const svit = (dzdx + dzdy + 1.4) / (Math.sqrt(dzdx * dzdx + dzdy * dzdy + 1) * L);
        const f = 0.35 + 0.85 * svit, b = barvaVysky(h);
        c = [b[0] * f * m + SOUSED[0] * (1 - m), b[1] * f * m + SOUSED[1] * (1 - m), b[2] * f * m + SOUSED[2] * (1 - m)];
      }
      d[k * 4] = c[0]; d[k * 4 + 1] = c[1]; d[k * 4 + 2] = c[2]; d[k * 4 + 3] = 255;
    }
  }
  tctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tmp, 0, 0, ctx.canvas.width, ctx.canvas.height);
}

// barevná cedulka, která se vznáší nad mapou
function cedulka(text, barva = '#ffd400', vyska = 0.05) {
  const font = 'bold 46px system-ui, sans-serif';
  const m = document.createElement('canvas').getContext('2d'); m.font = font;
  const W = Math.ceil(m.measureText(text).width) + 44, H = 68;
  const { ctx, t } = canvasTextura(W, H);
  ctx.beginPath(); ctx.roundRect(3, 3, W - 6, H - 6, 18);
  ctx.fillStyle = barva; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
  ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111'; ctx.fillText(text, W / 2, H / 2 + 2);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.renderOrder = 20;
  s.scale.set(vyska * W / H, vyska, 1);
  return s;
}

let reliefCache = null, povodiCache = null;     // počítá se jen jednou
let dem = null;

export default {
  id: 'zemepis',
  nazev: 'Zeměpis',
  popis: 'Česko a státy světa',
  barva: '#6be38f',
  napovedaPC: 'Mapa leží na stole – myší ji můžeš obcházet a přibližovat kolečkem. „Najdi na mapě“: klikni tam, kde místo leží. „Poznej“: vyber název toho, co je vyznačeno. V brýlích páčkou otáčíš stolem (do stran) a měníš jeho výšku (nahoru/dolů).',

  spust(app) {
    const koren = new THREE.Group();
    const animujHriste = hriste(koren, app.scene, { nahore: 0x3f8f7a, dole: 0x0b1f24, podlaha: 0x14302a, mrizka: 0x6be38f });
    koren.add(new THREE.AmbientLight(0xffffff, 0.35));
    const svetloSZ = new THREE.DirectionalLight(0xfff2dd, 0.8);   // světlo od severozápadu – hory vrhají stín na svahy
    svetloSZ.position.set(-3, 4, -3);
    koren.add(svetloSZ);

    let stav = 'nacitani', rezim = 'najdi', tema = TEMATA[0];
    let uzemi = [];
    let pohled = null, relief = null;
    let otazky = [], cislo = 0, body = 0, chyby = [];
    let otazka = null, vysledek = null;
    let vyskaStolu = 0.78, otoceni = 0, cas = 0;

    // ---------- stůl s mapou ----------
    const MAX_S = 2.3, MAX_H = 1.3, PRED_HRACEM = 0.42;
    let S = 2, H = 1, lokVysky = null;           // rozměry mapy v metrech, výšky reliéfu v metrech
    const deska = new THREE.Group();             // otočná deska stolu (mapa + značky)
    koren.add(deska);
    const drevo = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.8 });
    const plato = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), drevo);
    deska.add(plato);
    const lista = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xc9a66b, roughness: 0.6 }));
    deska.add(lista);
    const noha = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1, 24), drevo);
    koren.add(noha);
    const podstava = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.04, 32), drevo);
    koren.add(podstava);

    const materialMapy = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const teren = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), materialMapy);
    deska.add(teren);
    // neviditelná plocha pro paprsek (přesný bod na reliéfu se dopočítá)
    const zasahDeska = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }));
    zasahDeska.userData.mapa = true;
    deska.add(zasahDeska);
    const znacky = new THREE.Group();            // špendlíky, cedulky, maják
    deska.add(znacky);

    // kurzor – kroužek tam, kam míří paprsek
    const kurzor = new THREE.Group();
    const krouzek = new THREE.Mesh(new THREE.RingGeometry(0.011, 0.019, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff2a2a, depthTest: false, transparent: true }));
    krouzek.renderOrder = 15;
    const tycka = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.06, 6), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
    tycka.position.y = 0.03;
    kurzor.add(krouzek, tycka);
    kurzor.visible = false;
    deska.add(kurzor);

    function umistiStul() {
      deska.position.set(0, vyskaStolu, -(PRED_HRACEM + H / 2));
      deska.rotation.y = otoceni;
      noha.scale.y = vyskaStolu - 0.08;
      noha.position.set(0, (vyskaStolu - 0.08) / 2 + 0.02, deska.position.z);
      podstava.position.set(0, 0.02, deska.position.z);
    }

    function vytvorPohled(def, maxPx) {
      const [lon0, lon1] = def.lon, [lat0, lat1] = def.lat;
      const k = def.k ?? Math.cos(((lat0 + lat1) / 2) * Math.PI / 180);
      const wDeg = (lon1 - lon0) * k, hDeg = lat1 - lat0;
      const s = maxPx / Math.max(wDeg, hDeg);
      return {
        k, wDeg, hDeg, s,
        W: Math.round(wDeg * s), H: Math.round(hDeg * s),
        x: (lon) => (lon - lon0) * k * s,
        y: (lat) => (lat1 - lat) * s,
        zpet: (x, y) => [x / s / k + lon0, lat1 - y / s],
        kmNaPx: s / KM,
      };
    }

    // ---- výška reliéfu v metrech (souřadnice desky) ----
    function vyskaXZ(x, z) {
      if (!lokVysky) return 0.002;
      const { NX, NY } = relief;
      const gx = (x / S + 0.5) * (NX - 1), gy = (z / H + 0.5) * (NY - 1);
      if (gx < 0 || gy < 0 || gx > NX - 1 || gy > NY - 1) return 0;
      const i = Math.min(NX - 2, Math.floor(gx)), j = Math.min(NY - 2, Math.floor(gy)), fx = gx - i, fy = gy - j;
      const a = lokVysky[j * NX + i], b = lokVysky[j * NX + i + 1], c = lokVysky[(j + 1) * NX + i], d = lokVysky[(j + 1) * NX + i + 1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    const pxNaX = (px) => (px / pohled.W - 0.5) * S;
    const pyNaZ = (py) => (py / pohled.H - 0.5) * H;
    function bodNaDesce(px, py, nad = 0) {
      const x = pxNaX(px), z = pyNaZ(py);
      return new THREE.Vector3(x, vyskaXZ(x, z) + nad, z);
    }

    // ---- průsečík paprsku s reliéfem ----
    const invM = new THREE.Matrix4(), lokRay = new THREE.Ray();
    function prusecik(ray) {
      deska.updateMatrixWorld();
      invM.copy(deska.matrixWorld).invert();
      lokRay.copy(ray).applyMatrix4(invM);
      const o = lokRay.origin, d = lokRay.direction;
      if (d.y > -1e-4) return null;
      const maxY = lokVysky ? 0.15 : 0.004;
      const t0 = Math.max(0, (maxY - o.y) / d.y), t1 = -o.y / d.y;
      if (t1 < 0) return null;
      const N = lokVysky ? 96 : 2;
      let pred = t0;
      for (let k = 0; k <= N; k++) {
        const t = t0 + (t1 - t0) * k / N;
        if (o.y + d.y * t <= vyskaXZ(o.x + d.x * t, o.z + d.z * t)) {
          let a = pred, b = t;
          for (let r = 0; r < 10; r++) { const m = (a + b) / 2; if (o.y + d.y * m <= vyskaXZ(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
          const X = o.x + d.x * b, Z = o.z + d.z * b;
          if (Math.abs(X) > S / 2 || Math.abs(Z) > H / 2) return null;
          return { x: X, z: Z, y: vyskaXZ(X, Z), px: (X / S + 0.5) * pohled.W, py: (Z / H + 0.5) * pohled.H };
        }
        pred = t;
      }
      return null;
    }

    // ---- kreslení podkladu ----
    const PASTELY = ['#efe2b0', '#d6e9a8', '#f4c7a1', '#e8c3d9', '#c9e3d4', '#f0d48a', '#d9d2f0'];
    function cestaUzemi(ctx, u) {
      ctx.beginPath();
      for (const r of u.kruhy) {
        r.forEach(([lon, lat], i) => { const x = pohled.x(lon), y = pohled.y(lat); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
        ctx.closePath();
      }
    }
    function bboxUzemi(u) {
      if (u.bbox) return u.bbox;
      let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity, nej = null, nejPlocha = -1;
      for (const r of u.kruhy) {
        let ra = Infinity, rb = Infinity, rc = -Infinity, rd = -Infinity;
        for (const [x, y] of r) { ra = Math.min(ra, x); rb = Math.min(rb, y); rc = Math.max(rc, x); rd = Math.max(rd, y); }
        a = Math.min(a, ra); b = Math.min(b, rb); c = Math.max(c, rc); d = Math.max(d, rd);
        const pl = (rc - ra) * (rd - rb);
        if (pl > nejPlocha) { nejPlocha = pl; nej = r; }
      }
      let A = 0, cx = 0, cy = 0;
      for (let i = 0, j = nej.length - 1; i < nej.length; j = i++) {
        const f = nej[j][0] * nej[i][1] - nej[i][0] * nej[j][1];
        A += f; cx += (nej[j][0] + nej[i][0]) * f; cy += (nej[j][1] + nej[i][1]) * f;
      }
      const stred = Math.abs(A) > 1e-9 ? [cx / (3 * A), cy / (3 * A)] : [(a + c) / 2, (b + d) / 2];
      u.bbox = { lon0: a, lat0: b, lon1: c, lat1: d, stred };
      return u.bbox;
    }
    function velikostNaMape(u) {
      const b = bboxUzemi(u);
      return Math.hypot((b.lon1 - b.lon0) * pohled.k, b.lat1 - b.lat0);
    }
    function cestaOblasti(ctx, m) {
      const r = pohled.kmNaPx;
      ctx.beginPath();
      ctx.ellipse(pohled.x(m.lon), pohled.y(m.lat), Math.max(5, m.rx * r), Math.max(3, m.ry * r), -m.uhel * Math.PI / 180, 0, Math.PI * 2);
    }
    function cestaReky(ctx, m) {          // plynulá křivka přes body řeky
      const b = m.cesta.map(([lat, lon]) => [pohled.x(lon), pohled.y(lat)]);
      ctx.beginPath();
      ctx.moveTo(b[0][0], b[0][1]);
      for (let i = 1; i < b.length - 1; i++) ctx.quadraticCurveTo(b[i][0], b[i][1], (b[i][0] + b[i + 1][0]) / 2, (b[i][1] + b[i + 1][1]) / 2);
      ctx.lineTo(b[b.length - 1][0], b[b.length - 1][1]);
    }

    function kresliSvet(ctx, c) {
      ctx.fillStyle = '#4f8fc7';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.save();
      ctx.setLineDash([20, 14]); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, pohled.y(0)); ctx.lineTo(c.width, pohled.y(0)); ctx.stroke();
      ctx.restore();
      ctx.lineJoin = 'round';
      uzemi.forEach((u, i) => {
        cestaUzemi(ctx, u);
        ctx.fillStyle = PASTELY[i % PASTELY.length]; ctx.fill('evenodd');
        ctx.strokeStyle = '#5a5040'; ctx.lineWidth = Math.max(1.2, c.width / 2400); ctx.stroke();
      });
    }

    function kresliCesko(ctx, c) {
      const cr = uzemi.find((u) => u.nazev === 'Česko');
      kresliRelief(ctx, relief, pohled);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // hranice sousedů
      for (const u of uzemi) {
        if (u === cr) continue;
        cestaUzemi(ctx, u); ctx.strokeStyle = 'rgba(120,120,130,0.7)'; ctx.lineWidth = 2; ctx.stroke();
      }
      // jména sousedů
      ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(95,100,112,0.85)';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
      for (const [n, lat, lon] of [['NĚMECKO', 50.95, 12.65], ['POLSKO', 50.95, 17.4], ['RAKOUSKO', 48.55, 15.6], ['SLOVENSKO', 48.62, 18.6]]) ctx.fillText(n, pohled.x(lon), pohled.y(lat));
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      // vodní plochy
      for (const m of MISTA) if (m.typ === 'voda') {
        cestaOblasti(ctx, m); ctx.fillStyle = '#3f8fe0'; ctx.fill();
        ctx.strokeStyle = '#1c5aa6'; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // síť vodních toků spočítaná z terénu (čím větší povodí, tím širší čára)
      const odtok = povodiData?.odtok;
      if (odtok) {
        const { NX, NY, sx, sy, maska } = relief;
        const PRAH = 110;
        const tridy = [[PRAH, 1.4], [400, 2.2], [1500, 3.0], [6000, 3.8]];
        for (let t = 0; t < tridy.length; t++) {
          const [od, sirka] = tridy[t], doo = tridy[t + 1]?.[0] ?? Infinity;
          for (const uvnitrCR of [false, true]) {
            ctx.beginPath();
            for (let k = 0; k < NX * NY; k++) {
              const f = odtok.prutok[k];
              if (f < od || f >= doo || (maska[k] >= 0.5) !== uvnitrCR) continue;
              const r = odtok.rodic[k];
              if (r < 0) continue;
              ctx.moveTo((k % NX) * sx, ((k / NX) | 0) * sy);
              ctx.lineTo((r % NX) * sx, ((r / NX) | 0) * sy);
            }
            ctx.strokeStyle = uvnitrCR ? '#3a86dc' : 'rgba(70,110,170,0.55)';
            ctx.lineWidth = sirka;
            ctx.stroke();
          }
        }
      }
      // pojmenované řeky – světlý lem a modrá čára
      for (const m of MISTA) if (m.tvar === 'reka') {
        cestaReky(ctx, m);
        ctx.strokeStyle = 'rgba(230,244,255,0.8)'; ctx.lineWidth = m.sila * 0.7 + 3; ctx.stroke();
        ctx.strokeStyle = '#1f6fd1'; ctx.lineWidth = m.sila * 0.7; ctx.stroke();
      }
      // státní hranice
      if (cr) {
        cestaUzemi(ctx, cr);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 9; ctx.stroke();
        ctx.strokeStyle = '#a3311f'; ctx.lineWidth = 4.5; ctx.stroke();
      }
      // vrcholy, města, místa
      for (const m of MISTA) if (m.tvar === 'bod') {
        const x = pohled.x(m.lon), y = pohled.y(m.lat);
        if (m.typ === 'vrchol') {
          ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x + 9, y + 7); ctx.lineTo(x - 9, y + 7); ctx.closePath();
          ctx.fillStyle = '#4a2a10'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        } else if (m.typ === 'mesto') {
          const r = m.nazev === 'Praha' ? 11 : 7;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3.5; ctx.stroke();
          if (m.nazev === 'Praha') { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fillStyle = '#1b1b1b'; ctx.fill(); }
        } else {
          ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#5b2a86'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      // legenda (vlevo nahoře)
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = '#555'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(18, 18, 330, 214, 16); ctx.fill(); ctx.stroke();
      ctx.font = 'bold 28px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#222';
      ctx.fillText('Legenda', 36, 46);
      ctx.font = '25px system-ui, sans-serif';
      ctx.beginPath(); ctx.arc(50, 88, 8, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillText('město', 78, 88);
      ctx.beginPath(); ctx.moveTo(50, 116); ctx.lineTo(59, 133); ctx.lineTo(41, 133); ctx.closePath(); ctx.fillStyle = '#4a2a10'; ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillText('vrchol (hora)', 78, 126);
      ctx.strokeStyle = '#1f6fd1'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(36, 164); ctx.lineTo(64, 164); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillText('řeka', 78, 164);
      ctx.strokeStyle = '#a3311f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(36, 202); ctx.lineTo(64, 202); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.fillText('hranice Česka', 78, 202);
      ctx.restore();
      // růžice a měřítko (vlevo dole, nad Rakouskem)
      const rx = pohled.x(12.45), ry = pohled.y(48.85);
      ctx.save(); ctx.translate(rx, ry);
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(14, 0); ctx.lineTo(0, -10); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa1ad';
      ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(14, 0); ctx.lineTo(0, 10); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
      ctx.font = 'bold 34px system-ui, sans-serif'; ctx.fillStyle = '#3a3f4a'; ctx.fillText('S', 0, -82);
      ctx.restore();
      const km50 = 50 * pohled.kmNaPx, mx = pohled.x(12.25), my = pohled.y(48.55);
      ctx.fillStyle = '#3a3f4a'; ctx.fillRect(mx, my, km50, 10);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(mx + km50 / 2, my + 2, km50 / 2 - 2, 6);
      ctx.fillStyle = '#3a3f4a'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('0', mx - 6, my + 34); ctx.fillText('50 km', mx + km50 - 30, my + 34);
      void c;
    }

    // ---- příprava stolu pro téma ----
    let zakladCanvas = null;
    function pripravMapu() {
      const def = POHLEDY[tema.pohled];
      const cesko = tema.pohled === 'cesko';
      pohled = vytvorPohled(def, cesko ? 2048 : tema.pohled === 'svet' ? 3072 : 2048);
      const m = Math.min(MAX_S / pohled.wDeg, MAX_H / pohled.hDeg);
      S = pohled.wDeg * m; H = pohled.hDeg * m;

      if (cesko) {
        if (!reliefCache) reliefCache = spocitejRelief(pohled, uzemi.find((u) => u.nazev === 'Česko'), dem);
        relief = reliefCache;
        pripravPovodi();
        const { NX, NY, vysky, maska } = relief;
        lokVysky = new Float32Array(NX * NY);
        for (let k = 0; k < NX * NY; k++) {
          lokVysky[k] = relief.presne
            ? 0.004 + Math.max(0, vysky[k] - 90) / 1500 * 0.115          // celý terén, i sousedé
            : maska[k] * (0.012 + Math.max(0, vysky[k] - 140) / 1500 * 0.115);
        }
      } else { relief = null; lokVysky = null; }

      // geometrie mapy
      teren.geometry.dispose();
      const g = cesko ? new THREE.PlaneGeometry(S, H, 420, Math.round(420 * H / S)) : new THREE.PlaneGeometry(S, H);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        const okraj = Math.abs(Math.abs(x) - S / 2) < 1e-6 || Math.abs(Math.abs(z) - H / 2) < 1e-6;
        p.setY(i, okraj && cesko ? 0 : vyskaXZ(x, z));
      }
      g.computeVertexNormals();
      teren.geometry = g;
      zasahDeska.scale.set(S, 1, H);
      zasahDeska.position.y = cesko ? 0.05 : 0.003;
      plato.scale.set(S + 0.1, 0.05, H + 0.1); plato.position.y = -0.026;
      lista.scale.set(S + 0.14, 0.02, H + 0.14); lista.position.y = -0.045;
      umistiStul();

      // textura
      if (!zakladCanvas || zakladCanvas.width !== pohled.W || zakladCanvas.height !== pohled.H) {
        zakladCanvas = document.createElement('canvas'); zakladCanvas.width = pohled.W; zakladCanvas.height = pohled.H;
      }
      const zctx = zakladCanvas.getContext('2d');
      if (cesko) kresliCesko(zctx, zakladCanvas); else kresliSvet(zctx, zakladCanvas);
      if (materialMapy.map) materialMapy.map.dispose();
      mapaTex = canvasTextura(pohled.W, pohled.H);
      mapaTex.t.anisotropy = app.renderer.capabilities.getMaxAnisotropy();
      materialMapy.map = mapaTex.t;
      materialMapy.needsUpdate = true;

      // tabule a tlačítka za vzdáleným okrajem stolu
      const zaStolem = -(PRED_HRACEM + H) - 0.3;
      tabule.mesh.position.set(0, 1.62, zaStolem);
      tabule.mesh.lookAt(0, 1.5, 0.3);
      odpovediSkupina.position.set(0, 1.22, zaStolem + 0.05);
      odpovediSkupina.lookAt(0, 1.5, 0.3);
      vycistiZnacky();
      obnovMapu();
    }
    let mapaTex = null;

    // ---- překreslení mapy (podklad + zvýraznění) ----
    function obnovMapu() {
      const { ctx, t } = mapaTex;
      ctx.drawImage(zakladCanvas, 0, 0);
      const o = otazka;
      if (o && stav === 'otazka') {
        if (rezim === 'poznej') zvyrazni(ctx, o.pCil, '#ff3030');
        else if (o.pomoc) zvyrazni(ctx, o.pomoc, '#33c3ff', true);
      }
      if (o && stav === 'vysledek') {
        const v = vysledek;
        if (o.pomoc) zvyrazni(ctx, o.pomoc, '#33c3ff', true);
        if (rezim === 'poznej' && o.pCil !== o.cil) zvyrazni(ctx, o.pCil, '#33c3ff', true);
        if (v.klikUzemi && v.klikUzemi !== o.cil) zvyrazni(ctx, v.klikUzemi, '#ff8a80', true);
        zvyrazni(ctx, o.cil, v.spravne ? '#2ecc71' : '#ffd400');
        if (v.klik && v.nejblizsi && !v.spravne) {
          ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(v.klik[0], v.klik[1]); ctx.lineTo(v.nejblizsi[0], v.nejblizsi[1]); ctx.stroke(); ctx.restore();
        }
      }
      t.needsUpdate = true;
    }

    function zvyrazni(ctx, cil, barva, slabe = false) {
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (cil.tvar === 'povodi') {
        ctx.globalAlpha = slabe ? 0.45 : 0.8;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(povodiData.tinty[cil.more], 0, 0, ctx.canvas.width, ctx.canvas.height);
      } else if (cil.kruhy) {
        cestaUzemi(ctx, cil);
        ctx.fillStyle = barva; ctx.globalAlpha = slabe ? 0.75 : 0.9; ctx.fill('evenodd');
        ctx.globalAlpha = 1; ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 3; ctx.stroke();
        if (velikostNaMape(cil) < pohled.wDeg * 0.035) {
          const b = bboxUzemi(cil);
          ctx.beginPath(); ctx.arc(pohled.x(b.stred[0]), pohled.y(b.stred[1]), pohled.W * 0.018, 0, Math.PI * 2);
          ctx.strokeStyle = barva; ctx.lineWidth = 8; ctx.stroke();
        }
      } else if (cil.tvar === 'bod') {
        ctx.beginPath(); ctx.arc(pohled.x(cil.lon), pohled.y(cil.lat), 20, 0, Math.PI * 2);
        ctx.strokeStyle = barva; ctx.lineWidth = slabe ? 5 : 8; ctx.stroke();
      } else if (cil.tvar === 'reka') {
        cestaReky(ctx, cil);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = cil.sila + (slabe ? 8 : 14); ctx.stroke();
        ctx.strokeStyle = barva; ctx.lineWidth = cil.sila + (slabe ? 3 : 7); ctx.stroke();
      } else {
        cestaOblasti(ctx, cil);
        ctx.fillStyle = barva; ctx.globalAlpha = slabe ? 0.25 : 0.4; ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = barva; ctx.lineWidth = slabe ? 4 : 7; ctx.stroke();
      }
      ctx.restore();
    }

    // hlavní bod cíle v pixelech mapy (pro cedulku a maják)
    function bodCile(cil) {
      if (cil.tvar === 'povodi') return povodiData.stredy[cil.more];
      if (cil.kruhy) { const b = bboxUzemi(cil); return [pohled.x(b.stred[0]), pohled.y(b.stred[1])]; }
      if (cil.tvar === 'reka') { const [lat, lon] = cil.cesta[Math.floor(cil.cesta.length / 2)]; return [pohled.x(lon), pohled.y(lat)]; }
      return [pohled.x(cil.lon), pohled.y(cil.lat)];
    }

    // ---- povodí: mřížka moří + barevné vrstvy ----
    let povodiData = null;
    const KODY = ['', 'S', 'B', 'C'];
    function pripravPovodi() {
      if (povodiCache) { povodiData = povodiCache; return; }
      const { NX, NY, maska } = relief;
      let more;
      let odtok = null;
      if (relief.presne) {
        odtok = spocitejPovodi(relief, pohled);
        more = odtok.more;
        // pojmenované řeky po skutečných údolích (Punkva teče pod zemí – ta zůstane)
        for (const m of MISTA) if (m.tvar === 'reka' && m.nazev !== 'Punkva') {
          const c = vedReku(m, relief, pohled, odtok);
          if (c) m.cesta = c;
        }
      }
      else {                       // bez výškových dat: podle nejbližší řeky
        more = new Uint8Array(NX * NY);
        const reky = MISTA.filter((m) => m.tvar === 'reka');
        for (let j = 0; j < NY; j += 1) for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          if (maska[k] === 0) continue;
          let nej = Infinity, kod = 1;
          for (const r of reky) { const d = vzdalenostMista(i * relief.sx, j * relief.sy, r).km; if (d < nej) { nej = d; kod = ' SBC'.indexOf(MORE_REKY[r.nazev]); } }
          more[k] = kod;
        }
      }
      const tinty = {}, stredy = {};
      for (const b of POVODI) {
        const kod = KODY.indexOf(b.more);
        const c = document.createElement('canvas'); c.width = NX; c.height = NY;
        const cx = c.getContext('2d'), img = cx.createImageData(NX, NY), d = img.data;
        let sx = 0, sy = 0, n = 0;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const k = j * NX + i;
          if (maska[k] < 0.5) continue;
          if (more[k] === kod) {
            d[k * 4] = b.barva[0]; d[k * 4 + 1] = b.barva[1]; d[k * 4 + 2] = b.barva[2]; d[k * 4 + 3] = 170;
            sx += i; sy += j; n++;
          }
          // rozvodí: soused patří k jinému moři
          const r = k + 1, dl = k + NX;
          if ((i < NX - 1 && maska[r] >= 0.5 && more[r] !== more[k]) || (j < NY - 1 && maska[dl] >= 0.5 && more[dl] !== more[k])) {
            d[k * 4] = 20; d[k * 4 + 1] = 20; d[k * 4 + 2] = 40; d[k * 4 + 3] = 255;
          }
        }
        cx.putImageData(img, 0, 0);
        tinty[b.more] = c;
        stredy[b.more] = n ? [sx / n * relief.sx, sy / n * relief.sy] : [pohled.W / 2, pohled.H / 2];
      }
      povodiCache = povodiData = { more, tinty, stredy, odtok };
    }
    function moreNaPx(px, py) {
      const { NX, NY, maska } = relief;
      const i = Math.round(px / relief.sx), j = Math.round(py / relief.sy);
      if (i < 0 || j < 0 || i >= NX || j >= NY) return null;
      const k = j * NX + i;
      return maska[k] >= 0.5 ? KODY[povodiData.more[k]] : null;
    }

    // ---------- špendlíky, cedulky, maják ----------
    const geoJehla = new THREE.CylinderGeometry(0.0022, 0.0022, 0.075, 6);
    const geoHlavicka = new THREE.SphereGeometry(0.013, 14, 10);
    const padajici = [];
    function spendlik(px, py, barva) {
      const g = new THREE.Group();
      const jehla = new THREE.Mesh(geoJehla, new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.6, roughness: 0.3 }));
      jehla.position.y = 0.0375;
      const hlava = new THREE.Mesh(geoHlavicka, new THREE.MeshStandardMaterial({ color: barva, emissive: barva, emissiveIntensity: 0.35 }));
      hlava.position.y = 0.078;
      g.add(jehla, hlava);
      const cil = bodNaDesce(px, py);
      g.position.copy(cil);
      g.position.y += 0.3;
      padajici.push({ obj: g, y: cil.y, t: 0 });
      znacky.add(g);
      return g;
    }
    function pridejCedulku(text, px, py, barva, nad = 0.12) {
      const s = cedulka(text, barva);
      s.position.copy(bodNaDesce(px, py, nad));
      znacky.add(s);
    }
    let majak = null;
    function postavMajak(px, py) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.45, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.copy(bodNaDesce(px, py, 0.225));
      znacky.add(m);
      majak = m;
    }
    function vycistiZnacky() {
      for (const o of [...znacky.children]) {
        znacky.remove(o);
        o.traverse((x) => { if (x.material) { x.material.map?.dispose(); x.material.dispose(); } });
      }
      majak = null; padajici.length = 0;
    }

    // ---------- vyhodnocení ----------
    function uzemiNaBode(lon, lat) {
      for (const u of uzemi) {
        const b = bboxUzemi(u);
        if (lon < b.lon0 || lon > b.lon1 || lat < b.lat0 || lat > b.lat1) continue;
        if (uvnitr(lon, lat, u.kruhy)) return u;
      }
      return null;
    }
    function vzdalenostMista(px, py, m) {
      if (m.tvar === 'bod') {
        const x = pohled.x(m.lon), y = pohled.y(m.lat);
        return { km: Math.hypot(px - x, py - y) / pohled.kmNaPx, bod: [x, y] };
      }
      if (m.tvar === 'reka') {
        let nej = { km: Infinity, bod: null };
        for (let i = 1; i < m.cesta.length; i++) {
          const [a1, o1] = m.cesta[i - 1], [a2, o2] = m.cesta[i];
          const b = nejblizsiNaUsecce(px, py, pohled.x(o1), pohled.y(a1), pohled.x(o2), pohled.y(a2));
          const km = Math.hypot(px - b[0], py - b[1]) / pohled.kmNaPx;
          if (km < nej.km) nej = { km, bod: b };
        }
        return nej;
      }
      const cx = pohled.x(m.lon), cy = pohled.y(m.lat);
      const gx = (px - cx) / pohled.kmNaPx, gy = -(py - cy) / pohled.kmNaPx;
      const u = m.uhel * Math.PI / 180;
      const lu = gx * Math.cos(u) + gy * Math.sin(u), lw = -gx * Math.sin(u) + gy * Math.cos(u);
      const r = Math.hypot(lu / m.rx, lw / m.ry);
      if (r <= 1) return { km: 0, bod: [px, py] };
      const d = Math.hypot(gx, gy);
      return { km: d * (1 - 1 / r), bod: [cx + (gx / r) * pohled.kmNaPx, cy - (gy / r) * pohled.kmNaPx] };
    }
    function vzdalenostOdUzemi(lon, lat, u) {
      const px = pohled.x(lon), py = pohled.y(lat);
      let nej = Infinity, bod = null;
      for (const r of u.kruhy) {
        for (let i = 1; i < r.length; i++) {
          const b = nejblizsiNaUsecce(px, py, pohled.x(r[i - 1][0]), pohled.y(r[i - 1][1]), pohled.x(r[i][0]), pohled.y(r[i][1]));
          const d = Math.hypot(px - b[0], py - b[1]);
          if (d < nej) { nej = d; bod = b; }
        }
      }
      return { stupne: nej / pohled.s, bod };
    }

    function odpovedNaMape(px, py) {
      if (stav === 'vysledek') { dalsi(); return; }
      if (stav !== 'otazka' || rezim !== 'najdi') return;
      const cil = otazka.cil;
      let v;
      if (cil.tvar === 'povodi') {
        const m = moreNaPx(px, py);
        v = { spravne: m === cil.more, body: m === cil.more ? 100 : 0, klik: [px, py], klikMore: m || 'mimo' };
      } else if (cil.kruhy) {
        const [lon, lat] = pohled.zpet(px, py);
        const na = uzemiNaBode(lon, lat);
        let spravne = na === cil, nejblizsi = null;
        if (!spravne) {
          const { stupne, bod } = vzdalenostOdUzemi(lon, lat, cil);
          nejblizsi = bod;
          const maly = velikostNaMape(cil) < pohled.wDeg * 0.035;
          if (stupne < pohled.wDeg * 0.008 && (!na || maly)) spravne = true;
        }
        v = { spravne, body: spravne ? 100 : 0, klik: [px, py], nejblizsi, klikUzemi: spravne ? null : na };
      } else {
        const { km, bod } = vzdalenostMista(px, py, cil);
        const tol = TOLERANCE[cil.typ] || 5;
        const za = km <= tol ? 100 : Math.max(0, Math.round(100 - (km - tol) * 2.5));
        v = { spravne: km <= tol, body: za, km: Math.round(km), klik: [px, py], nejblizsi: bod };
      }
      vyhodnot(v);
    }
    function odpovedTlacitkem(nazev) {
      if (stav !== 'otazka') return;
      const spravne = nazev === otazka.spravne;
      vyhodnot({ spravne, body: spravne ? 100 : 0, zvoleno: nazev });
    }

    function vyhodnot(v) {
      vysledek = v;
      body += v.body;
      const o = otazka, cil = o.cil;
      if (!v.spravne) chyby.push(o.spravne);
      stav = 'vysledek';
      (v.spravne ? zvukSpravne : zvukChyba)();
      kurzor.visible = false;
      vycistiZnacky();
      const barvaCile = v.spravne ? '#5dff9a' : '#ffd400';
      let [cx, cy] = bodCile(cil);
      if (v.nejblizsi && !v.spravne && !cil.kruhy && cil.tvar !== 'bod') [cx, cy] = v.nejblizsi;
      if (v.klik) spendlik(v.klik[0], v.klik[1], v.spravne ? 0x2ecc71 : 0xe53935);
      if (cil.tvar === 'bod' && (!v.spravne || rezim === 'poznej')) spendlik(cx, cy, v.spravne ? 0x2ecc71 : 0xffd400);
      pridejCedulku(cil.nazev, cx, cy, barvaCile, 0.15);
      const vedlejsi = o.pomoc || (rezim === 'poznej' && o.pCil !== cil ? o.pCil : null);
      if (vedlejsi) { const [x, y] = bodCile(vedlejsi); pridejCedulku(vedlejsi.nazev, x, y, '#9fe3ff', 0.11); }
      if (v.klikUzemi) { const [kx, ky] = bodCile(v.klikUzemi); pridejCedulku(v.klikUzemi.nazev, kx, ky, '#ff9e94', 0.1); }
      odpovedi.forEach((b) => {
        b.userData.aktivni = b.userData.text === o.spravne;
        b.userData.podtext = b.userData.aktivni ? 'správně' : b.userData.text === v.zvoleno ? 'tvoje odpověď' : '';
        b.userData.kresli();
      });
      tlDalsi.visible = true;
      obnovMapu();
      kresliTabuli();
    }

    // ---------- tabule s otázkou (za stolem) ----------
    const tabule = vytvorPanel(1.7, 0.4, 1536);
    tabule.mesh.visible = false;
    koren.add(tabule.mesh);
    function popisCile(cil) {
      if (cil.kruhy) return cil.mesto ? `${cil.nazev} – hlavní město ${cil.mesto}` : cil.nazev;
      if (cil.tvar === 'reka' && podle(USTI[cil.nazev])) return `${cil.nazev} – ${cil.popis}; vlévá se do: ${USTI[cil.nazev]}`;
      return `${cil.nazev} – ${cil.popis}`;
    }
    function kresliTabuli() {
      const { c, ctx, t } = tabule;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillStyle = '#9fd4ff';
      ctx.textAlign = 'left'; ctx.fillText(`Otázka ${Math.min(cislo + 1, otazky.length)} / ${otazky.length}`, 50, 28);
      ctx.textAlign = 'center'; ctx.fillText(tema.nazev, c.width / 2, 28);
      ctx.textAlign = 'right'; ctx.fillText(`Body ${body}`, c.width - 50, 28);
      ctx.textAlign = 'center';
      const o = otazka;
      if (!o) { t.needsUpdate = true; return; }
      let hlavni, barva = '#ffffff', pod;
      if (stav === 'otazka') {
        hlavni = rezim === 'najdi' ? o.text : o.pText;
        pod = rezim === 'najdi' ? o.pod : 'Vyber správnou odpověď pod touto tabulí';
      } else {
        const v = vysledek;
        if (v.spravne) { hlavni = 'Správně!'; barva = '#7dffb0'; }
        else if (v.km !== undefined) { hlavni = v.body > 0 ? `Skoro! Vedle o ${v.km} km` : `Vedle o ${v.km} km`; barva = v.body > 0 ? '#ffd36b' : '#ff8a80'; }
        else if (v.klikUzemi) { hlavni = `To je ${v.klikUzemi.nazev}`; barva = '#ff8a80'; }
        else if (v.klikMore) { hlavni = v.klikMore === 'mimo' ? 'Tohle už není Česko' : `Odtud teče voda do: ${MORE[v.klikMore]}`; barva = '#ff8a80'; }
        else if (v.zvoleno) { hlavni = `Ne, správně je: ${o.spravne}`; barva = '#ff8a80'; }
        else { hlavni = 'Vedle'; barva = '#ff8a80'; }
        if (v.body > 0 && v.body < 100) hlavni += ` (+${v.body})`;
        pod = o.info || popisCile(o.cil);
      }
      let velikost = 92;
      ctx.font = `bold ${velikost}px system-ui, sans-serif`;
      while (ctx.measureText(hlavni).width > c.width - 90 && velikost > 46) { velikost -= 4; ctx.font = `bold ${velikost}px system-ui, sans-serif`; }
      ctx.fillStyle = barva;
      ctx.fillText(hlavni, c.width / 2, 96);
      ctx.font = '42px system-ui, sans-serif';
      ctx.fillStyle = '#cfe3ff';
      zalom(ctx, pod, c.width - 120).slice(0, 2).forEach((r, i) => ctx.fillText(r, c.width / 2, 210 + i * 50));
      t.needsUpdate = true;
    }

    // ---------- odpovědi a tlačítka (pod tabulí) ----------
    const odpovediSkupina = new THREE.Group();
    koren.add(odpovediSkupina);
    let odpovedi = [];
    function nastavOdpovedi(nazvy) {
      for (const b of odpovedi) { odpovediSkupina.remove(b); b.geometry.dispose(); b.material.map.dispose(); b.material.dispose(); }
      odpovedi = nazvy.map((n, i) => {
        const pismo = n.length > 24 ? 30 : n.length > 18 ? 36 : n.length > 13 ? 44 : 52;
        const b = vytvorTlacitko(n, '', 0.5, 0.1, () => odpovedTlacitkem(n), { pismo, podpismo: 26, naStred: true });
        b.position.set(i % 2 ? 0.27 : -0.27, 0.06 - Math.floor(i / 2) * 0.115, 0);
        odpovediSkupina.add(b);
        return b;
      });
    }
    const tlDalsi = vytvorTlacitko('Další', '', 0.3, 0.1, () => dalsi(), { pismo: 72, naStred: true, akcent: '#7dffb0' });
    tlDalsi.position.set(1.04, 0.4, 0);
    odpovediSkupina.add(tlDalsi);
    const tlTemata = vytvorTlacitko('Témata', '', 0.24, 0.08, () => ukazMenu(), { pismo: 64, naStred: true });
    tlTemata.position.set(-1.02, 0.4, 0);
    odpovediSkupina.add(tlTemata);

    // ---------- nabídka (nad stolem) ----------
    const menu = new THREE.Group();
    menu.position.set(0, 1.55, -1.75);
    menu.lookAt(0, 1.6, 0.3);
    koren.add(menu);
    const menuPanel = vytvorPanel(1.5, 0.9);
    menuPanel.mesh.position.y = 0.03;
    menu.add(menuPanel.mesh);
    const tlRezimy = REZIMY.map((r, i) => {
      const b = vytvorTlacitko(r.nazev, r.popis, 0.62, 0.1, () => { rezim = r.id; kresliMenu(); }, { pismo: 38, podpismo: 24 });
      b.position.set(i ? 0.33 : -0.33, 0.16, 0.004);
      menu.add(b);
      return b;
    });
    const tlTemat = TEMATA.map((t, i) => {
      const b = vytvorTlacitko(t.nazev, t.popis, 0.44, 0.1, () => spustKolo(t), { pismo: 48, podpismo: 28, akcent: t.barva });
      b.position.set((i % 3 - 1) * 0.47, 0.02 - Math.floor(i / 3) * 0.115, 0.004);
      menu.add(b);
      return b;
    });
    const tlZnovuNacist = vytvorTlacitko('Zkusit znovu', '', 0.4, 0.1, () => nacist(), { pismo: 60, naStred: true });
    tlZnovuNacist.position.set(0, -0.1, 0.004);
    menu.add(tlZnovuNacist);
    let zpravaMenu = '';
    function kresliMenu() {
      const { c, ctx, t } = menuPanel;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#6be38f';
      ctx.font = 'bold 62px system-ui, sans-serif';
      ctx.fillText('Zeměpis – mapa na stole', 46, 24);
      ctx.fillStyle = '#ffffff';
      ctx.font = '30px system-ui, sans-serif';
      ctx.fillText(zpravaMenu || 'Vyber, jak chceš hrát, a pak téma. Každé kolo má 10 otázek.', 46, 98);
      ctx.fillStyle = '#9fd4ff';
      ctx.font = '26px system-ui, sans-serif';
      ctx.fillText('Páčkou ovladače otáčíš stolem a měníš jeho výšku.', 46, 562);
      t.needsUpdate = true;
      const pripraveno = stav === 'menu';
      tlRezimy.forEach((b, i) => { b.visible = pripraveno; b.userData.aktivni = REZIMY[i].id === rezim; b.userData.kresli(); });
      tlTemat.forEach((b, i) => {
        b.visible = pripraveno;
        b.userData.podtext = `${TEMATA[i].popis} · rekord ${nacti(KLIC(TEMATA[i].id, rezim))}`;
        b.userData.kresli();
      });
      tlZnovuNacist.visible = stav === 'chyba';
    }

    // ---------- konec kola ----------
    const konec = new THREE.Group();
    konec.position.copy(menu.position);
    konec.quaternion.copy(menu.quaternion);
    koren.add(konec);
    const konecPanel = vytvorPanel(1.1, 0.62);
    konecPanel.mesh.position.y = 0.08;
    konec.add(konecPanel.mesh);
    const tlZnovu = vytvorTlacitko('Hrát znovu', '', 0.4, 0.09, () => spustKolo(tema), { pismo: 70, naStred: true, akcent: '#7dffb0' });
    tlZnovu.position.set(-0.22, -0.28, 0.004);
    const tlJine = vytvorTlacitko('Jiné téma', '', 0.4, 0.09, () => ukazMenu(), { pismo: 70, naStred: true });
    tlJine.position.set(0.22, -0.28, 0.004);
    konec.add(tlZnovu, tlJine);
    function kresliKonec(rekord) {
      const { c, ctx, t } = konecPanel;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#6be38f';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillText(`${tema.nazev} – hotovo!`, c.width / 2, 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 100px system-ui, sans-serif';
      ctx.fillText(`${body} bodů`, c.width / 2, 112);
      ctx.font = '36px system-ui, sans-serif';
      ctx.fillStyle = '#cfe3ff';
      ctx.fillText(`z ${otazky.length * 100} možných · správně ${otazky.length - chyby.length} z ${otazky.length}`, c.width / 2, 232);
      ctx.fillStyle = rekord ? '#7dffb0' : '#9fd4ff';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(rekord ? 'Nový rekord!' : `Rekord: ${nacti(KLIC(tema.id, rezim))}`, c.width / 2, 286);
      if (chyby.length) {
        ctx.fillStyle = '#ffd36b';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText('Zopakuj si:', c.width / 2, 350);
        ctx.fillStyle = '#ffffff';
        ctx.font = '32px system-ui, sans-serif';
        zalom(ctx, chyby.join(', '), c.width - 100).slice(0, 3).forEach((r, i) => ctx.fillText(r, c.width / 2, 394 + i * 40));
      } else {
        ctx.fillStyle = '#7dffb0';
        ctx.font = 'bold 40px system-ui, sans-serif';
        ctx.fillText('Bez jediné chyby, výborně!', c.width / 2, 360);
      }
      ctx.textAlign = 'left';
      t.needsUpdate = true;
    }

    // ---------- průběh hry ----------
    // ---- otázky ----
    const podle = (nazev) => MISTA.find((m) => m.nazev === nazev);
    const jmena = (typ) => MISTA.filter((m) => m.typ === typ).map((m) => m.nazev);
    const MORA = Object.values(MORE);
    function q(cil, o = {}) {
      const spravne = o.spravne || cil.nazev;
      const nabidka = o.moznosti || [spravne, ...zamichej((o.druh || []).filter((n) => n !== spravne)).slice(0, 3)];
      return {
        cil, pCil: o.pCil || cil, pomoc: o.pomoc || null, info: o.info || null, spravne,
        text: o.text || `Najdi: ${cil.nazev}`,
        pod: o.pod || (cil.kruhy ? 'stát – ukaž na něj na stole' : `${TYPY[cil.typ]} – ukaž na stole, kde leží`),
        pText: o.pText || 'Co ukazuje červený maják?',
        moznosti: zamichej([...nabidka]),
      };
    }
    const vyber = (pole, n) => zamichej([...pole]).slice(0, n);
    function sestavOtazky() {
      if (tema.staty) {
        const min = pohled.wDeg * 0.012;
        const vse = uzemi.filter((u) => u.kont && tema.staty(u) && velikostNaMape(u) >= min);
        const druh = vse.map((u) => u.nazev);
        return vyber(vse, POCET_OTAZEK).map((u) => q(u, { druh }));
      }
      const druhy = (m) => jmena(m.typ).length >= 4 ? jmena(m.typ) : MISTA.filter((x) => x.tvar === m.tvar).map((x) => x.nazev);
      const prosta = (m) => q(m, { druh: druhy(m) });
      if (tema.cesko === 'mesta') return vyber(MISTA.filter((m) => m.typ === 'mesto'), POCET_OTAZEK).map(prosta);
      if (tema.cesko === 'vse') return vyber(MISTA, POCET_OTAZEK).map(prosta);
      if (tema.cesko === 'hory') {
        const pohori = MISTA.filter((m) => NEJVYSSI[m.nazev]);
        const vrcholy = MISTA.filter((m) => m.typ === 'vrchol');
        const nejvyssi = pohori.map((p) => {
          const v = podle(NEJVYSSI[p.nazev]);
          return q(v, {
            text: `Najdi nejvyšší vrchol: ${p.nazev}`, pod: 'pohoří je vyznačené modře – ukaž na jeho nejvyšší horu',
            pomoc: p, pCil: p, pText: 'Jak se jmenuje nejvyšší vrchol vyznačeného pohoří?', druh: jmena('vrchol'),
            info: `${v.nazev} – ${v.popis}`,
          });
        });
        return zamichej([...vyber(pohori, 4).map(prosta), ...vyber(nejvyssi, 3), ...vyber(vrcholy, 3).map(prosta)]);
      }
      // řeky a povodí
      const reky = MISTA.filter((m) => m.tvar === 'reka');
      const druhReky = reky.map((r) => r.nazev);
      const pritoky = reky.filter((r) => podle(USTI[r.nazev])).map((r) => {
        const hlavni = podle(USTI[r.nazev]);
        return q(hlavni, {
          text: `Najdi řeku, do které se vlévá ${r.nazev}`, pod: `${r.nazev} je vyznačená modře – ukaž, kam teče`,
          pomoc: r, pCil: r, pText: 'Do které řeky se vlévá vyznačená řeka?', druh: druhReky,
          info: `${r.nazev} se vlévá do řeky ${hlavni.nazev}`,
        });
      });
      const morske = reky.map((r) => {
        const b = POVODI.find((x) => x.more === MORE_REKY[r.nazev]);
        return q(b, {
          text: `Do kterého povodí patří řeka ${r.nazev}?`, pod: 'řeka je vyznačená modře – ukaž kamkoli do jejího povodí',
          pomoc: r, pCil: r, pText: 'Do kterého moře nakonec teče vyznačená řeka?', spravne: MORE[b.more], moznosti: MORA,
          info: `${r.nazev} – voda z ní teče do moře: ${MORE[b.more]}`,
        });
      });
      const povodi = POVODI.map((b) => q(b, {
        text: `Najdi: ${b.nazev}`, pod: 'ukaž kamkoli do území, odkud voda teče do tohoto moře',
        pText: 'Kam odtéká voda z vyznačeného území?', spravne: MORE[b.more], moznosti: MORA, info: b.popis,
      }));
      return zamichej([...vyber(reky, 3).map((r) => q(r, { druh: druhReky })), ...vyber(pritoky, 3), ...vyber(morske, 2), ...vyber(povodi, 2)]);
    }

    function ukazMenu() {
      stav = 'menu'; otazka = null;
      menu.visible = true; konec.visible = false; tabule.mesh.visible = false; odpovediSkupina.visible = false; kurzor.visible = false;
      if (tema.pohled !== 'cesko' || !pohled) { tema = TEMATA[0]; pripravMapu(); } else { vycistiZnacky(); obnovMapu(); }
      kresliMenu();
    }
    function spustKolo(t) {
      const zmenaMapy = t.pohled !== tema.pohled || !pohled;
      tema = t;
      if (zmenaMapy) pripravMapu(); else vycistiZnacky();
      otazky = sestavOtazky();
      cislo = 0; body = 0; chyby = [];
      menu.visible = false; konec.visible = false; tabule.mesh.visible = true; odpovediSkupina.visible = true;
      novaOtazka();
    }
    function novaOtazka() {
      otazka = otazky[cislo];
      vysledek = null;
      stav = 'otazka';
      vycistiZnacky();
      nastavOdpovedi(rezim === 'poznej' ? otazka.moznosti : []);
      if (rezim === 'poznej') { const [x, y] = bodCile(otazka.pCil); postavMajak(x, y); }
      tlDalsi.visible = false;
      tlDalsi.userData.text = cislo + 1 >= otazky.length ? 'Výsledky' : 'Další';
      tlDalsi.userData.kresli();
      obnovMapu();
      kresliTabuli();
    }
    function dalsi() {
      if (stav !== 'vysledek') return;
      cislo++;
      if (cislo < otazky.length) { novaOtazka(); return; }
      stav = 'konec';
      tabule.mesh.visible = false; odpovediSkupina.visible = false; otazka = null;
      vycistiZnacky();
      obnovMapu();
      const rekord = body > nacti(KLIC(tema.id, rezim));
      if (rekord) uloz(KLIC(tema.id, rezim), body);
      kresliKonec(rekord);
      konec.visible = true;
      zvukKonec();
    }

    // ---------- načtení dat ----------
    let zruseno = false;
    function nacist() {
      stav = 'nacitani'; zpravaMenu = 'Načítám mapu a skutečné výšky terénu…';
      kresliMenu();
      Promise.all([nactiStaty(), nactiDEM().catch(() => null)]).then(([data, d]) => {
        if (zruseno) return;
        uzemi = data; dem = d;
        setTimeout(() => {           // ať se nápis „Načítám“ stihne ukázat
          if (zruseno) return;
          stav = 'menu'; zpravaMenu = '';
          ukazMenu();
        }, 50);
      }).catch(() => {
        if (zruseno) return;
        stav = 'chyba'; zpravaMenu = 'Mapu se nepodařilo načíst. Jsou brýle připojené k internetu?';
        kresliMenu();
      });
    }
    konec.visible = false; odpovediSkupina.visible = false;
    umistiStul();
    nacist();

    // ---------- paprsek: ovladač nebo myš ----------
    const raycaster = new THREE.Raycaster();
    const tmp = new THREE.Matrix4();
    const mys = new THREE.Vector2(); let mysPlatna = false;
    const priMysi = (e) => {
      mys.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      mysPlatna = true;
    };
    app.renderer.domElement.addEventListener('pointermove', priMysi);
    app.renderer.domElement.addEventListener('pointerdown', priMysi);
    function paprsek(ovladac) {
      if (ovladac) {
        tmp.identity().extractRotation(ovladac.matrixWorld);
        raycaster.ray.origin.setFromMatrixPosition(ovladac.matrixWorld);
        raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmp);
      } else raycaster.setFromCamera(mys, app.camera);
      return raycaster.ray;
    }
    function aktualizujKurzor() {
      kurzor.visible = false;
      if (stav !== 'otazka' || rezim !== 'najdi' || !pohled) return;
      let p = null;
      if (app.renderer.xr.isPresenting) {
        for (let i = 0; i < 2 && !p; i++) p = prusecik(paprsek(app.renderer.xr.getController(i)));
      } else if (mysPlatna) p = prusecik(paprsek(null));
      if (!p) return;
      kurzor.position.set(p.x, p.y + 0.001, p.z);
      kurzor.visible = true;
    }
    function ovladaniPackou(dt) {
      if (!app.renderer.xr.isPresenting) return;
      for (let i = 0; i < 2; i++) {
        const gp = app.renderer.xr.getController(i).userData.zdroj?.gamepad;
        if (!gp || gp.axes.length < 4) continue;
        const ax = gp.axes[2], ay = gp.axes[3];
        if (Math.abs(ax) > 0.25) otoceni -= ax * dt * 1.3;
        if (Math.abs(ay) > 0.4) vyskaStolu = Math.max(0.45, Math.min(1.2, vyskaStolu - ay * dt * 0.35));
      }
      umistiStul();
    }

    return {
      koren,
      cile: () => {
        if (stav === 'menu') return [...tlRezimy, ...tlTemat];
        if (stav === 'chyba') return [tlZnovuNacist];
        if (stav === 'konec') return [tlZnovu, tlJine];
        if (stav === 'otazka') return rezim === 'najdi' ? [zasahDeska, tlTemata] : [...odpovedi, tlTemata];
        if (stav === 'vysledek') return [tlDalsi, tlTemata, zasahDeska];
        return [];
      },
      kamera: { pozice: [0, 1.9, 0.55], cil: [0, 1.12, -1.3] },

      priVyberu(obj, ovladac, zasah) {
        if (!obj.userData.mapa) return;
        const p = prusecik(paprsek(ovladac));
        if (p) odpovedNaMape(p.px, p.py);
        else if (stav === 'vysledek') dalsi();
        void zasah;
      },

      aktualizuj(dt) {
        cas += dt;
        animujHriste(dt);
        ovladaniPackou(dt);
        aktualizujKurzor();
        for (let i = padajici.length - 1; i >= 0; i--) {
          const p = padajici[i];
          p.t = Math.min(1, p.t + dt / 0.35);
          p.obj.position.y = p.y + 0.3 * (1 - p.t) * (1 - p.t);
          if (p.t >= 1) padajici.splice(i, 1);
        }
        if (majak) {
          majak.material.opacity = 0.3 + 0.25 * Math.sin(cas * 5);
          majak.rotation.y += dt;
        }
      },

      zrus() {
        zruseno = true;
        app.renderer.domElement.removeEventListener('pointermove', priMysi);
        app.renderer.domElement.removeEventListener('pointerdown', priMysi);
        materialMapy.map?.dispose();
      },
    };
  },
};
