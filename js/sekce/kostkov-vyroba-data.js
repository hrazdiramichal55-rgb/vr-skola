// =====================================================================
//  KOSTKOV – DATA VÝROBY SKLÁDÁNÍM (tvary, postupy, otázky)
//
//  Výroba v Přežití není jen kliknutí. Hráč musí věc logicky složit:
//   • tvar – výkres věci v mřížce; stejné písmeno = jeden díl (ostří,
//     topůrko…). Hráč na každý díl přetáhne správnou surovinu. Když dá
//     špatnou, dostane nápovědu (rada), proč to nejde.
//   • postup – u ohně, pece, špalku a pily seřadí kroky ve správném pořadí.
//   • otazka – při úplně první výrobě otázka ze školy (fyzika, matematika,
//     chemie, přírodopis). Špatně = vysvětlení a zkusí znovu.
//  Kdo věc jednou složí (a odpoví na otázku), umí ji a dál ji vyrábí rychle (chvíli to trvá).
//  Recepty bez záznamu se skládají automaticky po jednom dílu na surovinu.
//
//  Funkce dostane id bloků a věcí z kostkov.js (I.KLACKY, I.PAZOUREK…).
//  Otázka: { o: otázka, a: [3 odpovědi], s: index správné, v: vysvětlení, p: předmět }
// =====================================================================

const RADA_DREVO = 'Násada (topůrko) musí být dlouhá, pevná a lehká – ze dřeva.';
const RADA_OSTRI = 'Ostří musí být tvrdé a ostré. Co jde naštípat nebo vykovat do ostré hrany?';

export function sestavy(I) {
  const nastroj = (kov, slovo) => ({
    krumpac: { tvar: ['KKK', '.T.', '.T.'], dily: { K: ['hrot krumpáče', kov, 'Hrot musí být tvrdý, aby rozbil kámen – ' + slovo + '.'], T: ['násada', I.KLACKY, RADA_DREVO] } },
    sekera: { tvar: ['.KK', '.TK', 'T..'], dily: { K: ['ostří sekery', kov, RADA_OSTRI], T: ['topůrko', I.KLACKY, RADA_DREVO] } },
    lopata: { tvar: ['.K.', '.T.', '.T.'], dily: { K: ['list lopaty', kov, 'List lopaty musí být tvrdý, aby se zabořil do hlíny.'], T: ['násada', I.KLACKY, RADA_DREVO] } },
    motyka: { tvar: ['KK.', '.T.', '.T.'], dily: { K: ['čepel motyky', kov, 'Čepel musí být tvrdá a ostrá, aby rozkopala půdu.'], T: ['násada', I.KLACKY, RADA_DREVO] } },
  });
  const kam = nastroj(I.PAZOUREK, 'pazourek'), brz = nastroj(I.BRONZ, 'kov'), ocl = nastroj(I.OCEL, 'kov');
  const tavit = (ruda, kov) => ({ postup: ['Rudu rozdrť kamenem na malé kousky', 'Nasyp rudu s uhlím do pece', 'Rozdmýchej oheň měchem, ať je velké horko', 'Roztavený ' + kov + ' vylij do formy'] });
  return {
    // ---------- doba ledová ----------
    'Kamenný krumpáč': { ...kam.krumpac, otazka: {p: "fyzika", o: "Úder krumpáčem silou 200 N dopadne na hrot o ploše 1 cm². Jaký tlak působí na kámen?", a: ["2 000 000 Pa", "200 Pa", "20 000 Pa"], s: 0, v: "p = F / S = 200 N / 0,0001 m² = 2 000 000 Pa. Malá plocha = velký tlak."} },
    'Kamenná sekera': { ...kam.sekera, otazka: {p: "fyzika", o: "Klín je jednoduchý stroj. Čím je klín delší a užší, tím…", a: ["menší silou rozštípneš dřevo (ale musíš ho zarazit hlouběji)", "větší sílu potřebuješ", "na tvaru nezáleží"], s: 0, v: "Poměr délky a šířky klínu udává, kolikrát se síla zvětší – „co ušetříš na síle, ztratíš na dráze“."} },
    'Kamenná lopata': kam.lopata,
    'Kamenná motyka': { ...kam.motyka, otazka: {p: "prirodopis", o: "Kypřením se do půdy dostane vzduch. Proč ho potřebují kořeny?", a: ["Buňky kořenů dýchají – spotřebovávají kyslík", "Kořeny vzduchem fotosyntetizují", "Vzduch kořeny ochlazuje"], s: 0, v: "Všechny živé buňky dýchají. V přemokřené ulehlé půdě kořeny bez kyslíku hnijí."} },
    'Oštěp': { tvar: ['..H', '.T.', 'T..'], dily: { H: ['hrot', I.PAZOUREK, 'Hrot musí být ostrý a tvrdý.'], T: ['dlouhá násada', I.KLACKY, 'Násada oštěpu musí být dlouhá a rovná – ze dřeva.'] },
      otazka: {p: "fyzika", o: "Pod jakým úhlem musíš oštěp hodit, aby (bez odporu vzduchu) doletěl nejdál?", a: ["45°", "90°", "10°"], s: 0, v: "Při 45° je nejvýhodnější poměr mezi rychlostí dopředu a dobou letu."} },
    'Ohniště': { tvar: ['.T.', 'TKT', '.T.'], dily: { T: ['dřevo na rozpálení', I.KLACKY, 'Do ohniště patří suché tenké dřevo, které rychle chytne.'], K: ['kámen na křesání', I.PAZOUREK, 'Na rozdělání ohně potřebuješ kámen, který dává jiskry.'] },
      otazka: {p: "fyzika", o: "Proč se kolem ohniště nemají dávat mokré kameny z potoka?", a: ["Voda v pórech se změní v páru, zvětší objem a kámen může prasknout", "Jsou moc studené", "Říční kameny hoří"], s: 0, v: "Pára má mnohem větší objem než voda – v pórech vznikne tlak a kámen pukne."} },
    'Křesadlo': { tvar: ['KK'], dily: { K: ['křesací kameny', I.PAZOUREK, 'Jiskry dává úder tvrdého kamene o kámen.'] },
      otazka: {p: "chemie", o: "Křesadlo z pazourku a pyritu (FeS₂) dává jiskry. Co je jiskra?", a: ["Rozžhavený úlomek, který na vzduchu prudce oxiduje", "Malý blesk", "Kapka hořící vody"], s: 0, v: "Úderem se odštípnou drobné úlomky, třením se rozžhaví a na vzduchu hoří – proto svítí."} },
    'Pochodně': { tvar: ['U', 'T'], dily: { U: ['hořící hlavička', I.UHLI, 'Hlavička musí dlouho hořet – co hoří dlouho a skoro bez plamene?'], T: ['rukojeť', I.KLACKY, 'Rukojeť je ze dřeva, aby se dala držet.'] } },
    'Kostěná jehla': { tvar: ['K'], dily: { K: ['jehla s ouškem', I.KOST, 'Jehlu vybrousíš z tvrdé a hladké kosti.'] },
      otazka: {p: "prirodopis", o: "Z čeho je kost, že je tvrdá a přitom pružná?", a: ["Z minerálních látek (fosforečnan vápenatý) a pružné bílkoviny kolagenu", "Jen z vápníku", "Z chrupavky"], s: 0, v: "Minerály dávají kosti tvrdost, kolagen pružnost – proto se kost hned nezlomí."} },
    'Kožešinový oděv': { tvar: ['K.K', 'KKK', '.K.'], dily: { K: ['kožešina', I.KOZESINA, 'Oděv hřeje, když je z kožešiny – mezi chlupy je vzduch.'] },
      otazka: {p: "matematika", o: "Na oděv je potřeba 1,8 m² kůže, jedna kožešina soba má asi 1,2 m². Kolik kožešin potřebuješ na 4 oděvy?", a: ["6", "5", "8"], s: 0, v: "4 · 1,8 = 7,2 m²; 7,2 : 1,2 = 6 kožešin."} },
    'Kožený vak': { tvar: ['.K.', 'KKK', 'KKK'], dily: { K: ['kůže na vak', I.KOZESINA, 'Vak se šije z pevné kůže.'] } },
    'Kožešinová čepice': { tvar: ['KKK', 'K.K'], dily: { K: ['kožešina', I.KOZESINA, 'Čepice z kožešiny drží teplo u hlavy.'] } },
    'Kožešinové boty': { tvar: ['K.K', 'K.K'], dily: { K: ['kožešina', I.KOZESINA, 'Boty z kožešiny chrání nohy před sněhem.'] } },
    'Blok sněhu': { tvar: ['SS', 'SS'], dily: { S: ['upěchovaný sníh', I.SNIH, 'Blok sněhu se upěchuje ze sněhových koulí.'] } },
    'Štípací špalek': { tvar: ['K'], dily: { K: ['silný kus kmene', I.KMEN, 'Špalek je nízký široký kus kmene.'] },
      otazka: { p: 'prirodopis', o: 'Proč se dřevo štípe podél (po délce) a ne napříč?', a: ['Vlákna dřeva vedou po délce a podél se snadno rozestoupí', 'Napříč je dřevo měkčí', 'Podél je dřevo mokré'], s: 0, v: 'Dřevo má vlákna jako svazek brček. Podél se oddělí snadno, napříč je musíš přetnout.' } },
    'Polena ×4': { postup: ['Postav kmen nastojato na špalek', 'Rozštípni ho sekerou napůl', 'Obě půlky rozštípni znovu napůl', 'Polena vyskládej, ať schnou'],
      otazka: {p: "matematika", o: "Kmen dlouhý 2,4 m rozřežeš na špalky po 40 cm a každý rozštípneš na 4 polena. Kolik polen bude?", a: ["24", "6", "16"], s: 0, v: "2,4 m : 0,4 m = 6 špalků; 6 · 4 = 24 polen."} },
    'Štípaná prkna ×2': { postup: ['Polož kmen na zem vedle špalku', 'Zatluč do kmene pazourkové klíny', 'Kmen praskne podél vláken na desky', 'Desky ohlaď sekerou'],
      otazka: { p: 'fyzika', o: 'Proč pravěcí lidé dělali desky klíny, a ne pilou?', a: ['Ještě neuměli vyrobit kovovou pilu', 'Pila by dřevo spálila', 'Klíny jsou rychlejší než pila'], s: 0, v: 'Pila potřebuje tvrdý kov se zuby. Kov lidé objevili až v době bronzové.' } },
    'Třísky a klacky ×3': { postup: ['Postav poleno na špalek', 'Odštípni sekerou tenké kousky', 'Posbírej klacky a třísky na podpal'] },
    'Hranice dřeva': { tvar: ['PPP', 'PPP', 'T.T'], dily: { P: ['polena', I.POLENO, 'Do hranice se skládají polena.'], T: ['podložky', I.KLACKY, 'Dole jsou klacky, aby polena neležela na mokré zemi.'] },
      otazka: {p: "chemie", o: "Čerstvé dřevo obsahuje až 50 % vody, suché asi 15 %. Proč suché dřevo víc hřeje?", a: ["Teplo se nespotřebuje na odpaření vody", "Suché dřevo je těžší", "Voda v dřevě hoří"], s: 0, v: "Odpaření vody spotřebuje hodně energie (skupenské teplo varu) – ta pak chybí na ohřev."} },
    'Kostěné brusle': { tvar: ['RR', 'KK'], dily: { R: ['řemínky', I.KOZESINA, 'Brusle se přivazují k botám koženými řemínky.'], K: ['skluznice z kosti', I.KOST, 'Skluznice musí být hladká a tvrdá – ohlazená kost.'] },
      otazka: { p: 'fyzika', o: 'Proč se po ledu tak dobře klouže?', a: ['Led je hladký a tření je malé', 'Led je lepivý', 'Led je teplý'], s: 0, v: 'Na hladkém ledu je malé tření. Pod bruslí se navíc led trošku rozpustí na tenoučkou vrstvu vody.' } },
    'Sáně': { tvar: ['R...', 'PPPP', 'K..K'], dily: { R: ['tažný řemen', I.KOZESINA, 'Za co sáně potáhneš? Za pevný kožený řemen.'], P: ['ložná plocha', I.PRKNA, 'Na sáně se nakládá na desky z prken.'], K: ['skluznice', I.KOST, 'Skluznice musí po sněhu dobře klouzat – hladká kost.'] },
      otazka: {p: "fyzika", o: "Sáně s nákladem mají 80 kg. Součinitel tření na sněhu je 0,05, na trávě 0,4. Jak velkou silou je táhneš po sněhu? (g ≈ 10 N/kg)", a: ["40 N", "320 N", "800 N"], s: 0, v: "F = f · m · g = 0,05 · 80 · 10 = 40 N. Po trávě by to bylo 320 N."} },
    'Truhlárna': { tvar: ['PPP', 'P.P'], dily: { P: ['deska a nohy stolu', I.PRKNA, 'Pracovní stůl se staví z prken.'] },
      otazka: {p: "matematika", o: "Truhla má vnitřní rozměry 80 cm × 50 cm × 40 cm. Kolik litrů pojme?", a: ["160 l", "170 l", "16 l"], s: 0, v: "V = 80 · 50 · 40 = 160 000 cm³ = 160 dm³ = 160 l."} },
    'Komín ×2': { tvar: ['K.K', 'K.K', 'KHK'], dily: { K: ['kamenné stěny průduchu', I.KAMEN, 'Komín musí vydržet žár – z kamene.'], H: ['mazanice (spojení)', I.HLINA, 'Kameny se spojí hlínou.'] },
      otazka: { p: 'chemie', o: 'Proč je kouř v uzavřené místnosti nebezpečný, i když ho skoro nevidíš?', a: ['Obsahuje oxid uhelnatý (CO), který brání krvi přenášet kyslík', 'Je v něm moc kyslíku', 'Kouř je jen vodní pára'], s: 0, v: 'Při hoření s málo vzduchem vzniká jedovatý oxid uhelnatý. Váže se na hemoglobin v krvi místo kyslíku. Proto musí kouř odcházet komínem.' } },
    'Heřmánkový čaj': { postup: ['Do hrnce s čistou vodou dej květy heřmánku', 'Postav hrnec k ohni a nech vodu projít varem', 'Nech čaj chvíli louhovat a vychladnout'],
      otazka: { p: 'prirodopis', o: 'Proč se léčivé byliny sbírají v době květu a suší ve stínu?', a: ['V květu mají nejvíc účinných látek a slunce by je rozložilo', 'Ve stínu rychleji rostou', 'Aby voněly po kouři'], s: 0, v: 'Účinné látky (silice, flavonoidy) jsou nejvíc v květech; teplo a UV záření je rozkládá.' } },
    'Mátový čaj': { postup: ['Do hrnce s čistou vodou dej lístky máty', 'Vodu přiveď k varu', 'Nech čaj louhovat a vychladnout'] },
    'Včelí úl': { tvar: ['PPP', 'PVP', 'PPP'], dily: { P: ['stěny úlu', I.PRKNA, 'Úl se staví z prken.'], V: ['voskové plástve', I.VOSK, 'Včely se usadí tam, kde ucítí vosk – plástve z vosku.'] },
      otazka: { p: 'prirodopis', o: 'Proč jsou včely důležité pro zemědělce, i když med nepotřebují?', a: ['Opylují květy – bez opylení by mnoho plodin neneslo plody', 'Hubí škůdce', 'Kypří půdu'], s: 0, v: 'Včely přenášejí pyl z květu na květ. Asi třetina naší potravy závisí na opylování hmyzem.' } },
    'Truhla': { tvar: ['PPP', 'P.P', 'PPP'], dily: { P: ['stěny truhly', I.PRKNA, 'Truhla se sbije z prken.'] } },
    'Sklad kmene': { tvar: ['KKK', 'P.P', 'PPP'], dily: { K: ['stříška', I.KOZESINA, 'Zásoby nesmí zmoknout – přikryj je kůží.'], P: ['stěny', I.PRKNA, 'Stěny skladu jsou z prken.'] } },
    'Postel': { tvar: ['PPPP', 'T..T'], dily: { P: ['lůžko', I.PRKNA, 'Lůžko je z prken.'], T: ['nohy', I.KLACKY, 'Nohy postele jsou z klacků.'] } },
    'Vlněná postel': { tvar: ['VVV', 'PPP'], dily: { V: ['měkká přikrývka', I.VLNA, 'Na přikrývku je potřeba měkká teplá vlna.'], P: ['lůžko', I.PRKNA, 'Lůžko je z prken.'] } },
    'Ploty': { tvar: ['TPT', 'TPT'], dily: { T: ['kůly', I.KLACKY, 'Kůly se zatlučou do země – jsou z klacků.'], P: ['latě', I.PRKNA, 'Mezi kůly se přibijí ploché latě – prkna.'] } },
    'Žebříky ×3': { tvar: ['T.T', 'TTT', 'T.T'], dily: { T: ['štěřiny a příčky', I.KLACKY, 'Žebřík se sváže z klacků.'] } },
    'Pečené maso': { postup: ['Napíchni maso na klacek', 'Drž ho nad ohněm a otáčej', 'Až zhnědne, sundej ho'],
      otazka: {p: "prirodopis", o: "Při pečení se bílkoviny v mase sráží (denaturují). Proč je to užitečné?", a: ["Maso je lépe stravitelné a teplo zahubí choroboplodné mikroorganismy", "Maso má víc bílkovin", "Maso pak vydrží rok"], s: 0, v: "Denaturované bílkoviny trávicí enzymy rozloží snáz a teplo nad 70 °C ničí většinu bakterií."} },
    'Dřevěné uhlí ×2': { postup: ['Kmeny polož do ohně', 'Přikryj je hlínou, ať mají málo vzduchu', 'Nech je dlouho doutnat', 'Odkryj černé uhlí'],
      otazka: {p: "chemie", o: "Jak se jmenuje tepelný rozklad dřeva bez přístupu vzduchu (v milíři)?", a: ["Pyrolýza (suchá destilace)", "Fotosyntéza", "Elektrolýza"], s: 0, v: "Bez kyslíku dřevo neshoří, uniknou plyny a dehty a zůstane skoro čistý uhlík."} },
    'Udice': { tvar: ['..H', '.T.', 'T..'], dily: { T: ['prut', I.KLACKY, 'Prut musí být dlouhý a pružný – ze dřeva.'], H: ['háček', I.KOST, 'Háček se vyřeže z tvrdé kosti.'] },
      otazka: { p: 'prirodopis', o: 'Jak ryby pod zamrzlým jezerem dýchají?', a: ['Žábrami berou kyslík rozpuštěný ve vodě', 'Vynořují se nad led', 'Nedýchají, celou zimu spí bez vzduchu'], s: 0, v: 'Ryby dýchají žábrami kyslík rozpuštěný ve vodě. Ten ve vodě zůstane i pod ledem.' } },
    'Pečená ryba': { postup: ['Rybu vykuchej a vyčisti', 'Napíchni ji na klacek', 'Opékej ji nad ohněm, až zezlátne'] },
    'Uzené maso ×2': { postup: ['Maso nakrájej na tenké plátky', 'Pověs je vysoko nad ohniště', 'Přilož poleno, ať se hodně kouří', 'Nech maso v kouři dlouho viset'],
      otazka: { p: 'chemie', o: 'Proč se uzené maso nezkazí?', a: ['Kouř a vysušení zastaví bakterie', 'Kouř maso zmrazí', 'Uzené maso je z plastu'], s: 0, v: 'Bakterie potřebují vodu a teplo. Uzením se maso vysuší a látky z kouře bakterie hubí – maso vydrží celou zimu.' } },
    'Uzená ryba ×2': { postup: ['Rybu vykuchej a rozevři', 'Pověs ji vysoko nad ohniště', 'Přilož poleno, ať se hodně kouří', 'Nech rybu v kouři dlouho viset'] },
    // ---------- jeskyně, voda, loďky, hrnčířství ----------
    'Vor': { tvar: ['KKKK', 'P..P'], dily: { K: ['plovoucí kmeny', I.KMEN, 'Vor plave, protože dřevo je lehčí než voda – použij kmeny.'], P: ['příčky na svázání', I.KLACKY, 'Kmeny se svážou příčnými klacky.'] },
      otazka: { p: 'fyzika', o: 'Proč dřevěný vor plave, ale kámen se potopí?', a: ['Dřevo je lehčí než stejně velký kus vody (má menší hustotu)', 'Dřevo je kouzelné', 'Voda nemá ráda kámen'], s: 0, v: 'Voda nadnáší každé těleso. Když je těleso lehčí než voda, kterou vytlačí (má menší hustotu), plave – to je Archimédův zákon.' } },
    'Vydlabaný člun': { postup: ['Vyber rovný silný kmen', 'Vrch kmene opatrně vypal ohněm', 'Spálené dřevo vydlabej sekerou', 'Opakuj, až je kmen uvnitř dutý'],
      otazka: { p: 'fyzika', o: 'Proč dutý člun unese víc než plný kmen?', a: ['Vytlačí víc vody, a voda ho víc nadnáší', 'Je těžší', 'Má v sobě oheň'], s: 0, v: 'Dutý člun vytlačí hodně vody, ale sám váží málo. Proto unese i lidi – stejně jako železná loď.' } },
    'Malba mamuta': { postup: ['Rozdrť uhlík a červenou hlinku (okr) na prášek', 'Prášek smíchej s vodou nebo tukem', 'Na kámen namaluj zvíře prstem nebo štětcem z chlupů'],
      otazka: { p: 'chemie', o: 'Z čeho měli pravěcí malíři červenou barvu?', a: ['Z okru – hlinky, ve které je železo', 'Z jahod', 'Z červeného plastu'], s: 0, v: 'Okr je hlinka obarvená sloučeninami železa (rez je taky červená). Černá barva byla z uhlíku.' } },
    'Malba soba': { postup: ['Rozdrť uhlík a červenou hlinku (okr) na prášek', 'Prášek smíchej s vodou nebo tukem', 'Na kámen namaluj zvíře prstem nebo štětcem z chlupů'] },
    'Malba koně': { postup: ['Rozdrť uhlík a červenou hlinku (okr) na prášek', 'Prášek smíchej s vodou nebo tukem', 'Na kámen namaluj zvíře prstem nebo štětcem z chlupů'] },
    'Otisk ruky': { postup: ['Rozdrť červenou hlinku (okr) na prášek', 'Přilož dlaň na kámen', 'Barvu kolem ruky vyfoukni pusou nebo dutou kostí'] },
    'Syrový hrnec': { tvar: ['H.H', 'H.H', 'HHH'], dily: { H: ['stěny a dno hrnce', I.HLINA, 'Hrnec se modeluje z vlhké hlíny.'] } },
    'Vypálený hrnec': { postup: ['Syrový hrnec nech uschnout', 'Postav ho k ohni a pomalu ohřívej', 'Přilož polena, ať je velké horko', 'Nech hrnec pomalu vychladnout'],
      otazka: { p: 'chemie', o: 'Proč se vypálený hrnec ve vodě nerozmočí?', a: ['V ohni se hlína změní v tvrdou keramiku', 'Oheň ho natře barvou', 'Hlína v ohni zmrzne'], s: 0, v: 'Při vypalování se z hlíny odpaří voda a zrnka se spečou. Vznikne keramika, která už se nerozmočí.' } },
    'Převařená voda': { postup: ['Hrnec s vodou postav na oheň', 'Počkej, až voda začne vřít', 'Nech ji chvíli vřít a pak vychladnout'],
      otazka: {p: "chemie", o: "Proč var vodu dezinfikuje, ale neodstraní z ní sůl ani jedovaté kovy?", a: ["Teplo zničí mikroorganismy, ale rozpuštěné látky ve vodě zůstanou", "Var odstraní všechno", "Sůl se varem změní v páru dřív než voda"], s: 0, v: "Rozpuštěné soli při varu zůstanou (po odpaření vody se dokonce zkoncentrují)."} },
    'Voda ze sněhu': { postup: ['Nasyp sníh do hrnce', 'Postav hrnec k ohni', 'Počkej, až sníh roztaje'],
      otazka: { p: 'fyzika', o: 'Hrnec plný sněhu roztaje. Kolik bude vody?', a: ['Mnohem méně – ve sněhu je hlavně vzduch', 'Víc než sněhu', 'Úplně stejně'], s: 0, v: 'Mezi vločkami je hodně vzduchu. Z 10 hrnců sněhu je jen asi 1 hrnec vody.' } },
    'Polévka': { postup: ['Do hrnce s vodou dej maso a obilí', 'Postav hrnec na oheň', 'Nech polévku dlouho vařit', 'Zamíchej a ochutnej'] },
    'Smažené vejce': { postup: ['Polož plochý kámen do ohně', 'Rozbij vejce na rozpálený kámen', 'Počkej, až bílek zbělá'] },
    'Chléb': { postup: ['Obilí rozemel mezi kameny na mouku', 'Mouku smíchej s vodou na těsto', 'Těsto upeč u ohně'],
      otazka: {p: "prirodopis", o: "Proč těsto s kváskem nebo droždím nakyne?", a: ["Kvasinky rozkládají cukry a vzniká oxid uhličitý, který tvoří bublinky", "Droždí obsahuje vzduch", "Mouka se teplem nafoukne"], s: 0, v: "Kvasinky jsou houby – při kvašení vzniká CO₂ (a trochu lihu, který se pečením odpaří)."} },
    // ---------- doba bronzová ----------
    'Tavicí pec': { tvar: ['KKK', 'K.K', 'KKK'], dily: { K: ['kamenné stěny', I.KAMEN, 'Pec musí vydržet obrovské horko – ze dřeva by shořela.'] },
      otazka: {p: "fyzika", o: "Měď taje při 1 085 °C, otevřený oheň má asi 800 °C. Jak dosáhnout v peci vyšší teploty?", a: ["Použít dřevěné uhlí a měchem dmýchat vzduch", "Přilít vodu", "Pec nechat otevřenou"], s: 0, v: "Dřevěné uhlí hoří žhavěji než dřevo a víc kyslíku z měchu urychlí hoření."} },
    'Měď': { ...tavit(I.MED_RUDA, 'kov'), otazka: {p: "chemie", o: "Malachit je zásaditý uhličitan měďnatý. Co vznikne, když ho v peci zahřeješ s uhlím?", a: ["Měď a oxid uhličitý", "Železo", "Cín a voda"], s: 0, v: "Uhličitan se rozloží na oxid mědi, ten uhlík zredukuje na kovovou měď a sám se oxiduje na CO₂."} },
    'Cín': { ...tavit(I.CIN_RUDA, 'cín'), otazka: {p: "fyzika", o: "Cín taje při 232 °C. Kolik je to kelvinů?", a: ["505 K", "232 K", "273 K"], s: 0, v: "T[K] = t[°C] + 273 = 232 + 273 = 505 K."} },
    'Bronz ×4': { postup: ['Roztav v peci 3 díly mědi', 'Přidej 1 díl cínu', 'Roztavené kovy promíchej', 'Bronz vylij do formy'],
      otazka: {p: "matematika", o: "Na odlitek potřebuješ 6 kg bronzu v poměru měď : cín = 9 : 1. Kolik kg mědi použiješ?", a: ["5,4 kg", "6 kg", "0,6 kg"], s: 0, v: "6 kg rozdělíš na 10 dílů po 0,6 kg; měď má 9 dílů: 9 · 0,6 = 5,4 kg."} },
    'Buchta': { postup: ['Smíchej mouku, vejce a mléko', 'Těsto dej do formy', 'Upeč v peci'] },
    'Bronzový krumpáč': brz.krumpac, 'Bronzová sekera': brz.sekera, 'Bronzová lopata': brz.lopata, 'Bronzová motyka': brz.motyka,
    'Bronzová pila': { tvar: ['TBBB'], dily: { T: ['rukojeť', I.KLACKY, 'Rukojeť je ze dřeva.'], B: ['zubatý list', I.BRONZ, 'List pily musí být z tvrdého kovu, do kterého jdou vypilovat zuby.'] },
      otazka: {p: "fyzika", o: "Zuby pily jsou střídavě vyhnuté do stran (rozvod). Proč?", a: ["Řez je širší než list, takže pila v dřevě nevázne", "Aby pila zvonila", "Aby byla lehčí"], s: 0, v: "Bez rozvodu by tření listu o stěny řezu pilu zasekávalo."} },
    'Pilařský kozlík': { tvar: ['PPP', 'T.T', 'T.T'], dily: { P: ['opěra na kmen', I.PRKNA, 'Kmen leží na pevné opěře z prken.'], T: ['nohy', I.KLACKY, 'Nohy kozlíku jsou z klacků.'] },
      otazka: { p: 'fyzika', o: 'Proč se řeže na kozlíku a ne na zemi?', a: ['Dřevo drží pevně a pila se nezaryje do hlíny', 'Na zemi je dřevo tvrdší', 'Kozlík řeže sám'], s: 0, v: 'Kozlík drží kmen ve výšce a v klidu. Pila jde rovně a nezatupí se o kameny.' } },
    'Řezaná prkna ×4': { postup: ['Polož kmen na kozlík', 'Uhlíkem narýsuj rovné čáry', 'Řež pilou podél čar', 'Prkna slož na sebe, ať vyschnou'],
      otazka: { p: 'matematika', o: 'Tyč dlouhá 2 m se má rozřezat na kusy po 50 cm. Kolikrát musíš řezat?', a: ['3krát', '4krát', '2krát'], s: 0, v: '2 m = 200 cm, 200 : 50 = 4 kusy. Na 4 kusy stačí 3 řezy.' } },
    'Klacky ×4': { postup: ['Polož prkno na kozlík', 'Rozřež ho podél na tenké lišty'] },
    // ---------- doba železná ----------
    'Vysoká pec': { tvar: ['.K.', 'KKK', 'KBK', 'KKK'], dily: { K: ['stěny z kamene', I.KAMEN, 'Stěny vysoké pece musí vydržet velké horko.'], B: ['hubice měchu', I.BRONZ, 'Do pece se fouká vzduch kovovou hubicí, která neshoří.'] },
      otazka: { p: 'chemie', o: 'Proč se do vysoké pece fouká vzduch měchem?', a: ['Víc kyslíku = uhlí hoří víc a je větší horko', 'Aby pec vychladla', 'Aby nekouřila'], s: 0, v: 'Hoření potřebuje kyslík. Čím víc vzduchu, tím víc uhlí shoří a tím vyšší je teplota.' } },
    'Železo': { postup: ['Pec naplň střídavě uhlím a rudou', 'Měchem foukej vzduch dovnitř', 'Uhlí odebere rudě kyslík', 'Vytáhni železnou houbu a vykovej ji'],
      otazka: { p: 'chemie', o: 'Co se děje s železnou rudou ve vysoké peci?', a: ['Uhlí z ní odebere kyslík a zbude železo', 'Ruda se změní ve zlato', 'Ruda zmrzne'], s: 0, v: 'Železná ruda je železo spojené s kyslíkem. Uhlík z uhlí si kyslík vezme a zůstane kovové železo.' } },
    'Ocel': { postup: ['Železo rozžhav v uhlí', 'Kovej ho, ať do něj vnikne uhlík', 'Rozžhavené rychle zchlaď ve vodě (kalení)'],
      otazka: { p: 'chemie', o: 'Čím se liší ocel od obyčejného železa?', a: ['Má v sobě trochu uhlíku, je tvrdší a pružnější', 'Je ze dřeva', 'Je měkká jako vosk'], s: 0, v: 'Ocel je železo s trochou uhlíku. Je tvrdší a pevnější – proto je z ní nářadí.' } },
    'Ocelový krumpáč': ocl.krumpac, 'Ocelová sekera': ocl.sekera, 'Ocelová lopata': ocl.lopata, 'Ocelová motyka': ocl.motyka,
    'Ocelová pila': { tvar: ['TOOO'], dily: { T: ['rukojeť', I.KLACKY, 'Rukojeť je ze dřeva.'], O: ['tenký ocelový list', I.OCEL, 'Nejlepší list pily je z pružné tvrdé oceli.'] },
      otazka: {p: "matematika", o: "Pila udělá 50 tahů za minutu, každý prořízne 2 mm. Za jak dlouho přeřízne kmen o průměru 30 cm?", a: ["3 minuty", "6 minut", "15 minut"], s: 0, v: "300 mm : 2 mm = 150 tahů; 150 : 50 = 3 minuty."} },
    // ---------- kovárna, kolo, obchod, písmo, stroje ----------
    'Kovadlina': { tvar: ['BBB', '.K.', 'KKK'], dily: { B: ['kovaná plocha', I.BRONZ, 'Na kovadlině se tluče kladivem – musí být z tvrdého kovu.'], K: ['těžký kamenný podstavec', I.KAMEN, 'Podstavec musí být těžký, aby se nehýbal.'] },
      otazka: { p: 'fyzika', o: 'Proč se kov kove rozžhavený?', a: ['Žhavý kov je měkčí a dá se tvarovat', 'Aby svítil', 'Studený kov je měkčí'], s: 0, v: 'Při vysoké teplotě je kov tvárný – kováním se dá natáhnout, ohnout i zploštit.' } },
    'Dřevěné kolo': { tvar: ['.P.', 'PTP', '.P.'], dily: { P: ['věnec kola', I.PRKNA, 'Věnec kola se skládá z prken.'], T: ['náboj a osa', I.KLACKY, 'Uprostřed je osa, kolem které se kolo točí.'] },
      otazka: {p: "matematika", o: "Kolo má průměr 0,8 m. Jakou dráhu ujede za 25 otáček? (π ≈ 3,14)", a: ["62,8 m", "20 m", "25,1 m"], s: 0, v: "Obvod = π · d = 3,14 · 0,8 = 2,512 m; 25 · 2,512 = 62,8 m."} },
    'Vůz': { tvar: ['PPP', 'KPK', 'PPP', 'KPK'], dily: { P: ['korba', I.PRKNA, 'Korba vozu je z prken.'], K: ['kola', I.KOLO, 'Vůz stojí na čtyřech kolech.'] } },
    'Cedule': { postup: ['Ohoblij prkno, ať je hladké', 'Přibij ho na kůl', 'Uhlíkem napiš nápis'] },
    'Tržiště': { tvar: ['KKKK', 'P..P', 'PPPP'], dily: { K: ['stříška', I.KOZESINA, 'Zboží musí mít stříšku proti dešti.'], P: ['pult a sloupky', I.PRKNA, 'Pult se staví z prken.'] } },
    'Mince ×5': { postup: ['Roztav bronz', 'Vylij ho do formičky na kolečka', 'Do vychladlých koleček vyraz znak'] },
    'Vodní kolo': { tvar: ['.P.', 'PZP', '.P.'], dily: { P: ['lopatky', I.PRKNA, 'Do lopatek tlačí voda – jsou z prken.'], Z: ['železná osa', I.ZELEZO, 'Osa musí vydržet velkou sílu – je ze železa.'] } },
    'Prkna z vodní pily ×8': { postup: ['Polož kmen na vozík pily', 'Pusť vodu na kolo, ať se roztočí', 'Pila sama řeže kmen na prkna'] },
    'Koleje ×8': { postup: ['Ukovej železné kolejnice', 'Polož dřevěné pražce', 'Kolejnice přibij k pražcům', 'Zkontroluj, že jsou obě kolejnice rovnoběžné'] },
    'Parní lokomotiva': { tvar: ['.KK.', 'OOOM', 'ZZZZ'], dily: { K: ['kotel na páru', I.OCEL, 'Kotel musí vydržet tlak páry – z oceli.'], O: ['ocelový rám', I.OCEL, 'Rám nese celou lokomotivu.'], M: ['měděné trubky', I.MED, 'Teplo z ohně do vody vedou měděné trubky – měď dobře vede teplo.'], Z: ['kola a ojnice', I.ZELEZO, 'Kola lokomotivy jsou ze železa.'] },
      otazka: { p: 'fyzika', o: 'Proč jsou trubky v kotli z mědi?', a: ['Měď dobře vede teplo', 'Měď je lehká jako papír', 'Měď je studená'], s: 0, v: 'Měď je výborný vodič tepla – teplo z ohně rychle ohřeje vodu na páru.' } },
    'Motor': { tvar: ['MOM', 'OOO', 'OOO'], dily: { O: ['válce a píst', I.OCEL, 'Ve válci vybuchuje palivo – musí být z pevné oceli.'], M: ['měděné kabely zapalování', I.MED, 'Jiskru k zapálení paliva vede měděný drát.'] } },
    'Karoserie': { tvar: ['.SS.', 'OOOO', 'OOOO'], dily: { S: ['okna', I.SKLO, 'Okna musí být průhledná.'], O: ['plechy', I.OCEL, 'Karoserie je z ocelového plechu.'] } },
    'Kola auta': { tvar: ['KOK'], dily: { O: ['ocelové ráfky', I.OCEL, 'Ráfky jsou z oceli.'], K: ['potah kol', I.KOZESINA, 'Kola měla potah, který tlumil nárazy.'] } },
    'Auto': { tvar: ['.MM.', 'KCCK', '.SS.', 'KCCK'], dily: { M: ['motor vpředu', I.MOTOR, 'Vpředu je motor.'], C: ['karoserie', I.KAROSERIE, 'Celé auto drží karoserie.'], K: ['kola', I.KOLA_AUTA, 'Auto jede na kolech.'], S: ['sedadla', I.PRKNA, 'Sedadla jsou z prken.'] },
      otazka: {p: "fyzika", o: "Auto zrychlí z 0 na 72 km/h za 10 s. Jaké je průměrné zrychlení?", a: ["2 m/s²", "7,2 m/s²", "20 m/s²"], s: 0, v: "72 km/h = 20 m/s; a = Δv / t = 20 / 10 = 2 m/s²."} },
    'Líh ×2': { postup: ['Obilí namoč a nech naklíčit', 'Rozemel ho a smíchej s vodou', 'Nech směs několik dní kvasit', 'Líh odpař na ohni a páru zchlaď (destilace)'],
      otazka: {p: "chemie", o: "Líh (ethanol) vře při 78 °C, voda při 100 °C. Jak se líh oddělí od vody?", a: ["Destilací – líh se odpaří dřív a jeho páry se ochladí", "Filtrací přes plátno", "Usazením"], s: 0, v: "Destilace odděluje kapaliny s různou teplotou varu."} },
    'Řezaná prkna ×6': { postup: ['Polož kmen na kozlík', 'Uhlíkem narýsuj tenké rovné čáry', 'Řež tenkou ocelovou pilou', 'Prkna slož na sebe, ať vyschnou'] },
  };
}
