// =====================================================================
//  KOSTKOV – DATA CESTY VĚKŮ (věky, objevy, výchozí otázky)
//  Čistá data bez three.js: používá je hra (kostkov-objevy.js) i konzole učitele.
//  Otázka: { o: otázka, a: [3 odpovědi], s: index správné, v: vysvětlení }
// =====================================================================
export const VEKY = [
  { n: 'Doba ledová', barva: '#a8d8f0' },
  { n: 'Mladší doba kamenná', barva: '#b8a890' },
  { n: 'Doba bronzová', barva: '#d8913a' },
  { n: 'Doba železná', barva: '#9aa4b4' },
  { n: 'Doba páry', barva: '#c8b8a8' },
  { n: 'Doba elektřiny', barva: '#ffd36b' },
  { n: 'Doba motorů', barva: '#e8604a' },
];
export const PREDMETY = { fyzika: 'Fyzika', chemie: 'Chemie', matematika: 'Matematika', prirodopis: 'Přírodopis', dejepis: 'Dějepis' };

// otazky: { o: otázka, a: [3 odpovědi], s: index správné, v: vysvětlení }
export const OBJEVY = {
  pazourek: {
    n: 'Pazourek a kamenné nástroje', vek: 0, predmet: 'prirodopis',
    text: 'Pazourek je tvrdý kámen, který se dá štípat na ostré úlomky. Lidé z něj před tisíci lety dělali nože, sekery a hroty. I v jeskyních Moravského krasu se našly pazourkové nástroje pravěkých lovců.',
    odemyka: 'kamenné nástroje (pazourek + 2 klacky), štípací špalek (polena na oheň a štípaná prkna), hranice dřeva, truhlárna',
    otazky: [
      {o: "Pazourek je tvořen hlavně oxidem křemičitým (SiO₂). Proč se štípe na ostré hrany?", a: ["Nemá štěpné plochy – láme se lasturnatým lomem do ostrých hran", "Je měkký jako křída", "Obsahuje železo, které je ostré"], s: 0, v: "Pazourek je jemnozrnný křemen bez štěpnosti. Lasturnatý lom (jako u skla) vytváří velmi ostré hrany."},
      {o: "Ostří kamenné sekery má úhel 30°. Co se stane, když ho vybrousíš na 15°?", a: ["Bude ostřejší, ale snáz se ulomí", "Bude tupější a pevnější", "Nic se nezmění"], s: 0, v: "Menší úhel klínu = větší rozkladná síla (řeže líp), ale ostří je tenčí a křehčí."},
      {o: "Ve kterém období pravěku lidé používali jen kamenné nástroje a lovili mamuty?", a: ["Ve starší době kamenné (paleolit)", "V době bronzové", "V době laténské (Keltové)"], s: 0, v: "Paleolit trval přes 2 miliony let a skončil asi před 12 000 lety s koncem doby ledové."},
    ],
  },
  ohen: {
    n: 'Oheň', vek: 0, predmet: 'fyzika',
    text: 'Když křísneš pazourkem o kámen, odletí jiskry. Jiskra zapálí suché klacky. Oheň potřebuje palivo, vzduch a teplo – když dřevo dohoří, oheň zhasne a musíš přikládat. Pozor: oheň přeskočí na dřevo, listí a truhly kolem. Ohniště proto obklop kamenem a dřevo dávej dál.',
    odemyka: 'ohniště, křesadlo, pochodně, pečení masa, dřevěné uhlí',
    otazky: [
      {o: "Hoření dřeva je chemická reakce. Které látky při něm hlavně vznikají?", a: ["Oxid uhličitý a voda", "Kyslík a dusík", "Železo a síra"], s: 0, v: "Dřevo obsahuje hlavně uhlík a vodík. S kyslíkem vzniká CO₂ a H₂O a uvolní se teplo – reakce je exotermická."},
      {o: "Trojúhelník hoření tvoří palivo, kyslík a teplota. Jak hasí sněhový hasicí přístroj s CO₂?", a: ["Vytlačí kyslík a ochladí hořící látku", "Dodá palivo", "Zvýší teplotu"], s: 0, v: "Oxid uhličitý nehoří, je těžší než vzduch a při výstřiku je velmi studený – odřízne kyslík a ochladí."},
      {o: "Proč se oheň rozdělává nejdřív na suché trávě a tenkých třískách, a ne na polenu?", a: ["Mají velký povrch vůči objemu a rychle se ohřejí na zápalnou teplotu", "Hoří studeným plamenem", "Obsahují víc vody"], s: 0, v: "Tenké kousky se rychle zahřejí a velká část jejich povrchu je ve styku se vzduchem (kyslíkem)."},
    ],
  },
  lov: {
    n: 'Lov', vek: 0, predmet: 'prirodopis',
    text: 'V době ledové žili u nás mamuti, srstnatí nosorožci, sobi, koně, vlci a jeskynní medvědi. Lovci z Předmostí a Dolních Věstonic lovili mamuty a soby. Ze zvířete využili všechno: maso k jídlu, kožešinu na oblečení a stany, kosti a kly na nástroje i šperky.',
    odemyka: 'oštěp (2 klacky + pazourek); ulovené zvíře dá maso, kožešinu a kosti',
    otazky: [
      {o: "Mamut srstnatý vyhynul asi před 10 000 lety. Která příčina se uvádí nejčastěji?", a: ["Oteplení na konci doby ledové a lov člověkem", "Výbuch sopky na Moravě", "Dopad asteroidu"], s: 0, v: "Ubylo chladné stepi, ve které mamuti žili, a tlak lovců jejich počty dál oslabil."},
      {o: "Sob, mamut i zajíc jsou býložravci. Jaké místo mají v potravním řetězci?", a: ["Konzumenti 1. řádu", "Producenti", "Rozkladači"], s: 0, v: "Producenti jsou rostliny, býložravci je jedí (konzumenti 1. řádu), šelmy a lovci jsou konzumenti vyšších řádů."},
      {o: "Proč pravěcí lovci lovili velká zvířata ve skupině?", a: ["Spoluprací je nahnali do pasti nebo bažiny – jednotlivec by neuspěl", "Mamut se bál jen velkých skupin", "Mamut neuměl běhat"], s: 0, v: "Skupinový lov (nahánění, pasti, propasti) vyžadoval domluvu a dělbu úkolů – základ lidské spolupráce."},
    ],
  },
  odev: {
    n: 'Oděv z kožešin', vek: 0, predmet: 'fyzika',
    text: 'Kožešina hřeje, protože mezi chlupy zůstává vzduch. Vzduch špatně vede teplo, a tak teplo z těla neuteče ven – je to izolant. Lovci si z kožešin šili oblečení kostěnou jehlou a šlachami. Bez oblečení by v době ledové nepřežili.',
    odemyka: 'kostěná jehla, kožešinový oděv (venku ti nebude taková zima), kožený vak (víc místa v batohu)',
    otazky: [
      {o: "Která látka vede teplo nejhůř (nejlépe izoluje)?", a: ["Vzduch", "Měď", "Voda"], s: 0, v: "Vzduch má velmi malou tepelnou vodivost. Kožešina, peří i polystyren izolují díky zadrženému vzduchu."},
      {o: "Teplo z těla uniká vedením, prouděním a zářením. Kterou ztrátu hlavně omezí oděv, kterým nefouká?", a: ["Proudění (konvekci)", "Jaderné záření", "Odraz světla"], s: 0, v: "Vítr odnáší ohřátý vzduch od těla. Proto je v mrazu s větrem pocitově mnohem chladněji."},
      {o: "Bez oděvu ztrácí tělo v mrazu 100 W tepla. Kožešinový oděv ztráty sníží o 40 %. Kolik tělo ztrácí v oděvu?", a: ["60 W", "40 W", "140 W"], s: 0, v: "40 % ze 100 W je 40 W. 100 W − 40 W = 60 W."},
    ],
  },
  zima: {
    n: 'Život v zimě: led a sníh', vek: 0, predmet: 'fyzika',
    text: 'Když je mráz pod 0 °C, voda zamrzá na led. Led je lehčí než voda, proto plave nahoře a jezero zamrzá od hladiny. Po hladkém ledu se klouže, protože tření je malé. Pravěcí lidé to využili: z kostí zvířat si vyřezali první brusle a náklady tahali po sněhu na saních se skluznicemi. Pozor na vánici – vítr a sníh tě rychle prochladí a sfouknou oheň pod širým nebem.',
    odemyka: 'kostěné brusle (na ledu jsi rychlejší), sáně na vožení dřeva a zásob, udice na rybaření (i v díře v ledu)',
    otazky: [
      {o: "Proč led plave na vodě?", a: ["Má menší hustotu než voda (asi 0,92 g/cm³)", "Je těžší než voda", "Drží ho povrchové napětí"], s: 0, v: "Voda při zamrznutí zvětší objem asi o 9 %, proto má led menší hustotu a plave."},
      {o: "Kolik tepla je potřeba, aby roztál 1 kg ledu o teplotě 0 °C? (skupenské teplo tání ledu ≈ 334 kJ/kg)", a: ["Asi 334 kJ", "0 kJ – při 0 °C roztaje sám", "Asi 4 kJ"], s: 0, v: "Při tání se teplota nemění, ale led musí přijmout skupenské teplo: 1 kg × 334 kJ/kg = 334 kJ."},
      {o: "Bruslař má hmotnost 50 kg, nože bruslí se ledu dotýkají plochou 5 cm². Jaký tlak působí na led? (g ≈ 10 N/kg)", a: ["1 000 000 Pa", "10 Pa", "250 Pa"], s: 0, v: "p = F / S = 500 N / 0,0005 m² = 1 000 000 Pa = 1 MPa."},
    ],
  },
  pes: {
    n: 'Pes – první domácí zvíře', vek: 0, predmet: 'prirodopis',
    text: 'Pes byl první zvíře, které si lidé ochočili – už v době ledové, dávno před ovcemi a krávami. Vlci chodili k táborům lovců pro zbytky masa. Ti nejkrotší zůstali u lidí, pomáhali jim stopovat zvěř a hlídali tábor. Z nich vznikli psi. Všechna plemena psů, od čivavy po bernardýna, pocházejí z vlka.',
    odemyka: 'ochočení vlka: 3× ho nakrm masem a bude to tvůj pes (štěká na dravce a ti se ho bojí)',
    otazky: [
      {o: "Co je domestikace?", a: ["Ochočení a šlechtění divokého druhu člověkem po mnoho generací", "Jednorázové chycení zvířete", "Křížení dvou různých druhů"], s: 0, v: "Domestikace trvá tisíce let: lidé nechávají rozmnožovat jen krotká a užitečná zvířata."},
      {o: "Pes i vlk patří k jednomu druhu. Proč existuje tolik různých plemen psů?", a: ["Lidé je šlechtili – vybírali k rozmnožování jedince s určitými vlastnostmi (umělý výběr)", "Psi se mění podle potravy", "Každé plemeno je samostatný druh"], s: 0, v: "Umělý výběr za několik set let vytvořil z jednoho druhu čivavu i dogu."},
      {o: "Proč má pes mnohem lepší čich než člověk?", a: ["Má mnohonásobně víc čichových buněk a větší čichovou část mozku", "Má stejně buněk, jen větší nos", "Čich mu pomáhají zachytit uši"], s: 0, v: "Člověk má asi 5–6 milionů čichových buněk, pes až kolem 300 milionů."},
    ],
  },
  plavba: {
    n: 'Plavba: vor a člun', vek: 0, predmet: 'fyzika',
    text: 'Dřevo plave, protože je lehčí než stejně velký kus vody. Voda každou věc nadnáší – tomu se říká vztlak (Archimédův zákon). Lidé svazovali kmeny do vorů a z jednoho silného kmene vydlabali člun. Nejstarší člun z jednoho kmene je starý přes 9 000 let.',
    odemyka: 'vor (4 kmeny + 4 klacky) a vydlabaný člun na špalku – plují po vodě, můžeš z nich i rybařit',
    otazky: [
      {o: "Kmen má objem 0,5 m³ a hustotu 600 kg/m³. Jak velký náklad unese, než se potopí? (voda 1 000 kg/m³)", a: ["200 kg", "500 kg", "300 kg"], s: 0, v: "Ponořený kmen vytlačí nejvýš 0,5 × 1 000 = 500 kg vody. Sám váží 0,5 × 600 = 300 kg, unese tedy 200 kg."},
      {o: "Archimédův zákon: těleso ponořené do kapaliny je nadlehčováno silou, která se rovná…", a: ["tíze kapaliny tělesem vytlačené", "tíze tělesa", "hloubce ponoření"], s: 0, v: "F_vz = V · ρ_kapaliny · g. Záleží na objemu ponořené části a hustotě kapaliny."},
      {o: "Proč se ocelová loď nepotopí, i když má ocel hustotu 7 800 kg/m³?", a: ["Je dutá – průměrná hustota lodi i se vzduchem uvnitř je menší než hustota vody", "Ocel ve vodě ztratí hmotnost", "Loď drží voda za okraje"], s: 0, v: "Rozhoduje průměrná hustota celého tělesa (ocel + vzduch uvnitř trupu)."},
    ],
  },
  malby: {
    n: 'Jeskynní malby', vek: 0, predmet: 'chemie',
    text: 'Lidé doby ledové malovali do jeskyní mamuty, soby, koně i otisky rukou. Černou barvu měli z uhlíku, červenou a žlutou z okru – hlinky obarvené železem. V jeskyni Pekárna v Moravském krasu se našly kosti s vyrytými koňmi. Nejslavnější malby jsou ve Francii a ve Španělsku, staré přes 17 000 let.',
    odemyka: 'jeskynní malby (mamut, sob, kůň, otisk ruky) – ozdob si jeskyni a označ svůj kmen',
    otazky: [
      {o: "Červený okr obsahuje oxid železitý (Fe₂O₃). Při jakém ději vzniká podobná látka na železe?", a: ["Při korozi (rezivění) – oxidaci železa", "Při destilaci", "Při fotosyntéze"], s: 0, v: "Železo reaguje s kyslíkem a vodou a vzniká rez – směs oxidů a hydroxidů železa."},
      {o: "Jak archeologové určují stáří uhlíkových kreseb v jeskyních?", a: ["Radiokarbonovou metodou podle rozpadu izotopu uhlíku ¹⁴C", "Podle odstínu barvy", "Spočítají vrstvy prachu"], s: 0, v: "Izotop ¹⁴C se rozpadá s poločasem asi 5 730 let. Z jeho zbývajícího množství se určí stáří."},
      {o: "Poločas rozpadu ¹⁴C je asi 5 730 let. Kolik ¹⁴C zbude ve vzorku po 11 460 letech?", a: ["Čtvrtina", "Polovina", "Nic"], s: 0, v: "Uplynuly dva poločasy: ½ · ½ = ¼ původního množství."},
    ],
  },
  byliny: {
    n: 'Léčivé byliny', vek: 0, predmet: 'prirodopis',
    text: 'Lidé odedávna léčili rostlinami. Heřmánek tlumí záněty a pomáhá při nachlazení, máta uklidňuje žaludek, jitrocel se přikládal na rány – zastavuje krvácení a hojí. Účinné látky z rostlin dnes najdeš i v lécích z lékárny. Pozor: některé rostliny jsou jedovaté!',
    odemyka: 'léčení: heřmánek (nachlazení), máta (otrava), jitrocel (rány, +2 srdíčka); s hrnkem čaje léčí nejlépe',
    otazky: [
      {o: "Proč se nemoc z nečisté vody (průjem) léčí hlavně pitím čisté vody?", a: ["Tělo při průjmu ztrácí vodu a minerály a hrozí dehydratace", "Voda zabije bakterie v krvi", "Pitím se nemoc přenese jinam"], s: 0, v: "Největší nebezpečí průjmu je ztráta vody a solí – tělo je musí doplňovat."},
      {o: "Kyselina acetylsalicylová (aspirin) se původně odvodila z látky z kůry vrby. Co to dokazuje?", a: ["Mnoho léků má původ v rostlinách", "Vrba je jedovatá", "Kůra stromů hojí zlomeniny"], s: 0, v: "Salicin z vrbové kůry tlumí bolest a horečku – z něj chemici odvodili aspirin."},
      {o: "Proč antibiotika nepomáhají proti nachlazení (rýmě)?", a: ["Nachlazení způsobují viry, antibiotika účinkují jen na bakterie", "Protože jsou z bylin", "Protože jsou moc slabá"], s: 0, v: "Antibiotika ničí bakterie. Na viry nepůsobí – proti nim máme očkování a vlastní imunitu."},
    ],
  },
  pristresek: {
    n: 'Přístřešek', vek: 0, predmet: 'fyzika',
    text: 'Stěny zastaví vítr a střecha drží teplo uvnitř. Teplý vzduch stoupá vzhůru, proto pod střechou s ohněm zůstane teplo. Lidé doby ledové bydleli v jeskyních nebo v chýších z kostí mamutů a kožešin. V jeskyni je celý rok podobná teplota, asi 8 °C. Záleží i na materiálu: dřevo vede teplo špatně, a proto dřevěný dům hřeje víc než kamenný.',
    odemyka: 'truhla na věci, komín (oheň pod střechou bez komínu zakouří místnost a dusíš se); v přístřešku s ohněm se rychle zahřeješ',
    otazky: [
      {o: "Proč dřevěná stěna izoluje lépe než kamenná stejné tloušťky?", a: ["Dřevo má mnohem menší tepelnou vodivost (je v něm vzduch v pórech)", "Dřevo samo vyrábí teplo", "Kámen teplo pohlcuje navždy"], s: 0, v: "Tepelná vodivost dřeva je asi 0,15 W/(m·K), kamene 1–3 W/(m·K) – kámen vede teplo 10× lépe."},
      {o: "Proč se teplý vzduch od ohně drží u stropu?", a: ["Má menší hustotu než studený vzduch, a proto stoupá", "Je těžší", "Přitahuje ho dřevo"], s: 0, v: "Zahřátý vzduch zvětší objem, má menší hustotu a stoupá – proudění (konvekce)."},
      {o: "Proč je v hluboké jeskyni celý rok skoro stejná teplota?", a: ["Mocná vrstva horniny tlumí změny teploty a vyrovná se na průměrnou roční teplotu", "V jeskyni je zdroj tepla", "Do jeskyně nefouká"], s: 0, v: "Hornina má velkou tepelnou kapacitu a teplo vede pomalu – v hloubce je průměr roku (v Moravském krasu asi 7–8 °C)."},
    ],
  },
  zemedelstvi: {
    n: 'Konec doby ledové a zemědělství', vek: 1, predmet: 'prirodopis',
    text: 'Doba ledová skončila a oteplilo se. Lidé zjistili, že ze zasetého semínka vyroste nová rostlina. Začali obdělávat pole, pěstovat obilí a chovat zvířata. Už nemuseli jen lovit a sbírat – mohli zůstat na jednom místě a postavit si vesnici.',
    odemyka: 'motyka, pole, chléb',
    otazky: [
      {o: "Co potřebují rostliny k fotosyntéze?", a: ["Oxid uhličitý, vodu a světlo", "Kyslík a tmu", "Jen hnojivo"], s: 0, v: "6 CO₂ + 6 H₂O → glukóza + 6 O₂ za pomoci světelné energie a chlorofylu."},
      {o: "Proč první zemědělci nechávali pole odpočinout ladem nebo střídali plodiny?", a: ["Aby se půda nevyčerpala o živiny (hlavně dusík)", "Aby pole lépe vypadalo", "Kvůli zákazu krále"], s: 0, v: "Plodiny odčerpávají živiny. Odpočinek nebo luštěniny (vážou dusík) půdu obnoví."},
      {o: "Pole má tvar obdélníku 40 m × 25 m. Jakou má plochu v arech? (1 a = 100 m²)", a: ["10 arů", "65 arů", "100 arů"], s: 0, v: "S = 40 · 25 = 1 000 m² = 10 a."},
    ],
  },
  keramika: {
    n: 'Hrnčířství', vek: 1, predmet: 'chemie',
    text: 'První zemědělci na Moravě před 7 500 lety uměli vypalovat hrnce z hlíny. Zdobili je rytými čarami – proto se jim říká lid s lineární keramikou. Vypálená hlína (keramika) se ve vodě nerozmočí. V hrnci jde vařit polévku a převařit vodu, aby byla čistá. Už lovci doby ledové ale uměli hlínu vypálit: Věstonická venuše je nejstarší keramická soška na světě.',
    odemyka: 'hliněný hrnec (vypálit na ohništi), převařená voda, voda ze sněhu, polévka',
    otazky: [
      {o: "Vypálením hlíny vznikne keramika, která se už nerozmočí. Je to fyzikální, nebo chemická změna?", a: ["Chemická – mění se struktura minerálů a děj je nevratný", "Fyzikální – hlína jen vyschne", "Žádná změna"], s: 0, v: "Nad 500 °C se z jílových minerálů uvolní chemicky vázaná voda a zrna se spečou – vznikne nová látka."},
      {o: "Proč se na horách voda vaří při nižší teplotě než 100 °C?", a: ["Je tam nižší tlak vzduchu", "Je tam víc kyslíku", "Voda je tam slanější"], s: 0, v: "Teplota varu klesá s tlakem. Na Sněžce voda vře asi při 95 °C."},
      {o: "Válcový hrnec má vnitřní průměr 20 cm a výšku 10 cm. Kolik litrů pojme? (π ≈ 3,14)", a: ["Asi 3,1 l", "Asi 6,3 l", "Asi 31 l"], s: 0, v: "V = π · r² · v = 3,14 · 10² · 10 = 3 140 cm³ ≈ 3,1 l."},
    ],
  },
  chov: {
    n: 'Chov zvířat', vek: 1, predmet: 'prirodopis',
    text: 'Když lidé začali pěstovat obilí, mohli krmit i zvířata. Postupně ochočili ovce, kozy, prasata a krávy. Zvířata už nemuseli lovit – měli od nich mléko, vlnu, vejce i maso. Ochočit zvíře trvá dlouho: musí si na lidi zvyknout.',
    odemyka: 'ochočení ovcí, slepic a krav obilím; od nakrmených zvířat vejce, mléko a vlna',
    otazky: [
      {o: "Proč skot dokáže strávit trávu, kterou člověk nestráví?", a: ["Má složený žaludek, v bachoru mikroorganismy rozkládají celulózu", "Má silnější zuby", "Tráva v něm zkysne"], s: 0, v: "Přežvýkavci mají v bachoru bakterie a nálevníky, kteří rozkládají celulózu na živiny."},
      {o: "Z 1 kg krmiva přibude skotu asi 0,15 kg masa. Kolik krmiva je potřeba na 30 kg masa?", a: ["200 kg", "45 kg", "4,5 kg"], s: 0, v: "30 : 0,15 = 200 kg. V každém článku potravního řetězce se většina energie ztratí."},
      {o: "Která hospodářská zvířata byla po psovi domestikována nejdřív?", a: ["Ovce a kozy", "Koně", "Kočky"], s: 0, v: "Ovce a kozy asi před 11 000 lety na Blízkém východě, skot o něco později, kůň až asi před 6 000 lety."},
    ],
  },
  vcely: {
    n: 'Včely a med', vek: 1, predmet: 'prirodopis',
    text: 'Med sbírali lidé už v pravěku z divokých úlů – ukazují to i skalní malby. Včely z nektaru květů vyrábějí med a z vosku stavějí plástve. Kouř je uklidní: myslí si, že hoří, a nasají se medu do zásoby. Včely opylují květy, a proto jsou pro zemědělství nesmírně důležité. Med se díky malému množství vody a vysokému obsahu cukru nekazí.',
    odemyka: 'včelí úl (postav ho ke květům), svíčky z vosku; med z divokých úlů s pochodní v ruce',
    otazky: [
      {o: "Proč se med nekazí ani po letech?", a: ["Má málo vody a hodně cukru – bakterie v něm nepřežijí", "Je jedovatý", "Včely ho zmrazí"], s: 0, v: "Vysoká koncentrace cukru odebírá bakteriím vodu (osmóza). V egyptských hrobkách se našel jedlý med starý tisíce let."},
      {o: "Včely stavějí plástve ze šestiúhelníků. Proč právě z nich?", a: ["Šestiúhelníky pokryjí plochu bez mezer s nejmenší spotřebou vosku", "Protože mají šest nohou", "Je to náhoda"], s: 0, v: "Pravidelné šestiúhelníky vyplní rovinu beze zbytku a mají nejkratší obvod na danou plochu – spotřebují nejméně vosku."},
      {o: "Včela navštíví asi 1 000 květů, aby nasbírala nektar na 0,1 g medu. Kolik květů je potřeba na 50 g medu?", a: ["500 000", "50 000", "5 000"], s: 0, v: "50 g : 0,1 g = 500 dávek; 500 · 1 000 = 500 000 květů."},
    ],
  },
  kolo: {
    n: 'Kolo a vůz', vek: 1, predmet: 'fyzika',
    text: 'Kolo vymysleli lidé asi před 5 500 lety. Kolo se valí, a tak klade mnohem menší odpor než věc, která se smýká po zemi. Na voze s koly uveze člověk (nebo kůň či vůl) mnohem víc než na zádech nebo na saních.',
    odemyka: 'dřevěné kolo, vůz (18 míst, jede po zemi, táhneš ho klávesou G)',
    otazky: [
      {o: "Proč je valivý odpor kola mnohem menší než smykové tření saní?", a: ["Kolo se v místě dotyku odvaluje a povrchy se po sobě neposouvají", "Kolo je lehčí", "Kolo nemá žádné tření"], s: 0, v: "Při valení se stykové místo neposouvá – valivý odpor je řádově menší než smykové tření."},
      {o: "Kolo vozu má průměr 1,2 m. Kolikrát se otočí na cestě dlouhé 1 884 m? (π ≈ 3,14)", a: ["500krát", "1 570krát", "157krát"], s: 0, v: "Obvod = π · d = 3,14 · 1,2 = 3,768 m. 1 884 : 3,768 = 500 otáček."},
      {o: "Kůň táhne vůz silou 600 N po dráze 2 km. Jakou mechanickou práci vykoná?", a: ["1 200 000 J (1,2 MJ)", "1 200 J", "300 J"], s: 0, v: "W = F · s = 600 N · 2 000 m = 1 200 000 J."},
    ],
  },
  remesla: {
    n: 'Řemesla', vek: 1, predmet: 'dejepis',
    text: 'Když lidé začali hospodařit a mít zásoby, nemusel už každý dělat všechno. Jeden byl nejlepší lovec, jiný hrnčíř, další stavitel nebo zemědělec. Lidé se specializovali a vyměňovali si, co umí. Tak vznikla řemesla – a kmen, kde každý umí něco, přežije líp.',
    odemyka: 'vyber si řemeslo (Esc → Nastavení, ve VR v Batohu): lovec, kovář, zemědělec, stavitel, kuchař – každý umí něco líp',
    otazky: [
      {o: "Jak se nazývá období, kdy lidé začali hospodařit, usadili se a vznikla řemesla?", a: ["Neolit (mladší doba kamenná)", "Paleolit", "Doba železná"], s: 0, v: "Neolitická revoluce přinesla zemědělství, chov, stálá sídla, keramiku a dělbu práce."},
      {o: "Lovec uloví za den 2 kožešiny, 1 kožešina má hodnotu 3 hrnců. Hrnčíř vyrobí 4 hrnce denně. Kolik dní pracuje hrnčíř na úlovek lovce za 2 dny?", a: ["3 dny", "4 dny", "6 dnů"], s: 0, v: "Za 2 dny 4 kožešiny = 12 hrnců. Hrnčíř vyrobí 4 hrnce za den, tedy 12 : 4 = 3 dny."},
      {o: "Proč dělba práce (specializace) zvyšuje bohatství společnosti?", a: ["Každý dělá, co umí nejlépe, a celkově se vyrobí víc", "Lidé pak pracují méně", "Nikdo se nemusí nic učit"], s: 0, v: "Specializace zvyšuje produktivitu – popsal to už skotský ekonom Adam Smith (1776)."},
    ],
  },
  med: {
    n: 'Měď a tavení', vek: 2, predmet: 'chemie',
    text: 'Měděná ruda je kámen se zelenými a oranžovými skvrnami. Když ji v peci rozžhavíš s uhlím, uhlí z rudy „vytáhne“ kyslík a zůstane čistý kov – měď. Tomu se říká tavení. Měď je první kov, který lidé uměli vyrobit.',
    odemyka: 'tavicí pec, tavení mědi',
    otazky: [
      {o: "Měď se z rudy získává v peci s dřevěným uhlím. Jak se jmenuje děj, kdy uhlík odebere oxidu kovu kyslík?", a: ["Redukce", "Neutralizace", "Sublimace"], s: 0, v: "Uhlík se oxiduje na CO₂, oxid měďnatý se redukuje na kovovou měď: 2 CuO + C → 2 Cu + CO₂."},
      {o: "Měď má hustotu 8,9 g/cm³. Jakou hmotnost má měděná kostka o hraně 2 cm?", a: ["71,2 g", "17,8 g", "8,9 g"], s: 0, v: "V = 2³ = 8 cm³, m = ρ · V = 8,9 · 8 = 71,2 g."},
      {o: "Proč se měď dodnes používá na elektrické vodiče?", a: ["Má velmi malý elektrický odpor a je tažná", "Je magnetická", "Je to nejlevnější kov"], s: 0, v: "Po stříbře je měď nejlepší vodič elektřiny a dá se táhnout do tenkých drátů."},
    ],
  },
  bronz: {
    n: 'Bronz', vek: 2, predmet: 'matematika',
    text: 'Bronz je slitina – směs dvou kovů. Vznikne, když se roztavená měď smíchá s trochou cínu. Bronz je mnohem tvrdší než samotná měď. Skutečný bronz má asi 9 dílů mědi a 1 díl cínu, ve hře míchej 3 měďi a 1 cín.',
    odemyka: 'tavení cínu, bronz, bronzové nástroje, bronzová pila a pilařský kozlík (z kmene 4 prkna)',
    otazky: [
      {o: "Co je slitina?", a: ["Směs kovu s dalšími kovy (nebo prvky) ztuhlá z taveniny", "Sloučenina kovu s kyslíkem", "Čistý chemický prvek"], s: 0, v: "Slitina je směs – bronz je měď s cínem, mosaz měď se zinkem, ocel železo s uhlíkem."},
      {o: "Bronz obsahuje 12 % cínu. Kolik kilogramů cínu je ve 25 kg bronzu?", a: ["3 kg", "12 kg", "2,1 kg"], s: 0, v: "12 % z 25 kg = 0,12 · 25 = 3 kg."},
      {o: "Proč byl bronz na nástroje lepší než čistá měď?", a: ["Je tvrdší a má nižší teplotu tání, takže se lépe odlévá", "Je měkčí", "Je průhledný"], s: 0, v: "Cín zvyšuje tvrdost a snižuje teplotu tání – bronz se snadno odlévá do kamenných forem."},
    ],
  },
  obchod: {
    n: 'Obchod a peníze', vek: 2, predmet: 'matematika',
    text: 'Lidé si nejdřív vyměňovali věci přímo: kožešinu za hrnec. Bylo to ale nepraktické – co když hrnčíř kožešinu nechce? Proto vznikly peníze: kousky kovu (bronzu, stříbra), za které se dá koupit cokoli. Kolem Moravy vedla stezka, po které se obchodovalo s jantarem.',
    odemyka: 'tržiště (výměnný obchod mezi týmy), mince z bronzu na kovadlině',
    otazky: [
      {o: "Kožešina stojí 4 mince, hrnec 3 mince. Kolik zaplatíš za 3 kožešiny a 5 hrnců?", a: ["27 mincí", "15 mincí", "35 mincí"], s: 0, v: "3 · 4 + 5 · 3 = 12 + 15 = 27 mincí."},
      {o: "Proč jsou peníze lepší než přímá výměna věcí (barter)?", a: ["Jsou všeobecně přijímané – nemusím hledat člověka, který chce právě moji věc", "Peníze se dají jíst", "Peníze nikdy neztrácejí hodnotu"], s: 0, v: "Peníze slouží jako prostředník směny, uchovatel hodnoty a měřítko cen."},
      {o: "Obchodník koupí kožešinu za 4 mince a prodá ji za 5 mincí. Kolik procent z nákupní ceny vydělá?", a: ["25 %", "20 %", "1 %"], s: 0, v: "Zisk 1 mince z nákupní ceny 4 mince = ¼ = 25 %."},
    ],
  },
  pismo: {
    n: 'Písmo', vek: 2, predmet: 'dejepis',
    text: 'Písmo vymysleli lidé v Mezopotámii asi před 5 200 lety – nejdřív obrázky, pak značky do hliněných tabulek. Díky písmu si lidé mohli zapamatovat, kolik mají zásob, a předat zprávu, i když u toho nebyli. Na naše území přišlo písmo až s Kelty a Římany.',
    odemyka: 'cedule s nápisem (označ tábor, sklad, nebezpečí), kronika kmene v Knize vědomostí',
    otazky: [
      {o: "Jak se jmenovalo písmo Sumerů v Mezopotámii?", a: ["Klínové písmo", "Latinka", "Azbuka"], s: 0, v: "Klínové písmo se vtlačovalo rydlem do hliněných tabulek asi od roku 3200 př. n. l."},
      {o: "Které písmo přinesli na Velkou Moravu Konstantin a Metoděj roku 863?", a: ["Hlaholici", "Klínové písmo", "Runy"], s: 0, v: "Konstantin (Cyril) sestavil hlaholici pro staroslověnštinu – první slovanský spisovný jazyk."},
      {o: "Proč byl vynález písma pro společnost tak důležitý?", a: ["Umožnil uchovat a předávat informace – zákony, účty, dějiny – nezávisle na paměti lidí", "Umožnil lidem mluvit", "Zrychlil lov"], s: 0, v: "Písmem začíná doba dějinná: od té doby máme psané prameny."},
    ],
  },
  zelezo: {
    n: 'Železo a vysoká pec', vek: 3, predmet: 'chemie',
    text: 'Železná ruda potřebuje mnohem víc žáru než měď. Lidé proto postavili vysokou pec: vysokou věž z kamene, do které se střídavě sype ruda a uhlí a měchy do ní foukají vzduch. Železo taje až při 1538 °C. Železo je pevné a rudy je ve světě hodně.',
    odemyka: 'vysoká pec, tavení železa',
    otazky: [
      {o: "Ve vysoké peci se oxid železitý redukuje. Která látka je hlavním redukčním činidlem?", a: ["Oxid uhelnatý (CO) vznikající z uhlí", "Kyslík", "Voda"], s: 0, v: "Fe₂O₃ + 3 CO → 2 Fe + 3 CO₂."},
      {o: "Železo taje při 1 538 °C, bronz asi při 950 °C. Proč nastala doba železná až po bronzové?", a: ["Na železo je potřeba vyšší teplota – lidé museli zdokonalit pece a dmychání", "Železné rudy bylo málo", "Železo bylo dražší než zlato"], s: 0, v: "Železné rudy je hojně, ale její zpracování vyžaduje vyšší teploty a nové postupy."},
      {o: "Ruda obsahuje 60 % železa. Kolik železa získáš ze 150 kg rudy?", a: ["90 kg", "60 kg", "150 kg"], s: 0, v: "60 % ze 150 kg = 0,6 · 150 = 90 kg."},
    ],
  },
  ocel: {
    n: 'Ocel', vek: 3, predmet: 'fyzika',
    text: 'Ocel je železo s malým množstvím uhlíku. Je tvrdší a pružnější než železo. Kováři ji rozžhavili, tloukli kladivem a rychle ochladili ve vodě – tak byla ještě tvrdší. Z oceli jsou nástroje, mosty, kolejnice i auta.',
    odemyka: 'ocel, ocelové nástroje, ocelová pila (z kmene 6 prken)',
    otazky: [
      {o: "Ocel s 0,8 % uhlíku má hmotnost 50 kg. Kolik je v ní uhlíku?", a: ["0,4 kg", "4 kg", "40 kg"], s: 0, v: "0,8 % z 50 kg = 0,008 · 50 = 0,4 kg."},
      {o: "Co je kalení oceli?", a: ["Rozžhavenou ocel prudce zchladíš ve vodě nebo oleji a ona ztvrdne", "Ocel natřeš barvou", "Ocel necháš pomalu vychladnout v peci"], s: 0, v: "Prudkým ochlazením vznikne tvrdá struktura (martenzit). Pomalé chladnutí naopak ocel změkčí (žíhání)."},
      {o: "Proč ocel rezaví a jak se tomu brání?", a: ["Železo oxiduje kyslíkem a vodou; chrání se nátěrem, zinkováním nebo přísadou chromu (nerez)", "Ocel nerezaví nikdy", "Rez vzniká jen v mrazu"], s: 0, v: "Koroze je oxidace. Zinek se „obětuje“ místo železa, chrom vytvoří ochrannou vrstvičku."},
    ],
  },
  vodnikolo: {
    n: 'Vodní kolo', vek: 3, predmet: 'fyzika',
    text: 'Tekoucí voda má energii. Vodní kolo ji mění na otáčení, které pohání mlýn nebo pilu. Vodní mlýny stavěli už Římané. Na řece Punkvě a Svitavě u Moravského krasu stály mlýny a hamry, kde se kovalo železo. Vodní kolo s dynamem vyrábí i elektřinu – jako vodní elektrárna.',
    odemyka: 'vodní kolo (postav ho k vodě): vodní pila nařeže z kmene 8 prken, kolo dává proud do drátů',
    otazky: [
      {o: "Voda padá z výšky 3 m. Kolik polohové energie odevzdá 100 kg vody? (g ≈ 10 N/kg)", a: ["3 000 J", "300 J", "30 J"], s: 0, v: "E = m · g · h = 100 · 10 · 3 = 3 000 J."},
      {o: "Jaká přeměna energie probíhá ve vodní elektrárně?", a: ["Polohová energie vody → pohybová → elektrická", "Elektrická → tepelná", "Chemická → světelná"], s: 0, v: "Voda roztočí turbínu, ta generátor – elektromagnetická indukce vyrobí proud."},
      {o: "Proč je energie vody obnovitelný zdroj?", a: ["Koloběh vody poháněný Sluncem ji stále doplňuje", "Vody je na Zemi málo", "Je zadarmo"], s: 0, v: "Slunce odpařuje vodu, ta prší na hory a stéká zpět – zdroj se neustále obnovuje."},
    ],
  },
  para: {
    n: 'Parní stroj', vek: 4, predmet: 'fyzika',
    text: 'Když se voda vaří, mění se v páru, která zabere mnohem víc místa a tlačí. James Watt před 250 lety zdokonalil parní stroj: pára z kotle, pod kterým hoří uhlí, tlačí píst a ten točí kolem. Parní stroje poháněly továrny, lodě a lokomotivy. První vlak u nás dojel v roce 1839 z Vídně do Brna!',
    odemyka: 'koleje a parní lokomotiva (jezdí po kolejích, pálí uhlí)',
    otazky: [
      {o: "Proč pára z 1 litru vody dokáže pohnout těžkým pístem?", a: ["Při varu zvětší objem asi 1 700krát a v uzavřeném kotli vytvoří velký tlak", "Pára je těžší než voda", "Pára je studená"], s: 0, v: "Z 1 l vody vznikne při normálním tlaku asi 1 700 l páry. V kotli to znamená vysoký tlak."},
      {o: "Mezi kterými městy jel roku 1839 první vlak u nás?", a: ["Mezi Vídní a Brnem", "Mezi Prahou a Paříží", "Mezi Ostravou a Krakovem"], s: 0, v: "Severní dráha císaře Ferdinanda – první vlak dojel z Vídně do Brna 7. července 1839."},
      {o: "Lokomotiva ujede 90 km za 2 h 15 min. Jaká je její průměrná rychlost?", a: ["40 km/h", "45 km/h", "30 km/h"], s: 0, v: "2 h 15 min = 2,25 h. v = s / t = 90 : 2,25 = 40 km/h."},
    ],
  },
  elektrina: {
    n: 'Elektřina', vek: 5, predmet: 'fyzika',
    text: 'Elektrický proud teče jen uzavřeným obvodem – po drátu od zdroje k žárovce a zpátky. Vypínač obvod přeruší a lampa zhasne. Z mnoha vypínačů a hradel jde sestavit logiku: A ZÁROVEŇ, NEBO, NE. Na tom fungují počítače i Mikrokostka.',
    odemyka: 'dráty, vypínače, lampy, hradla, Mikrokostka',
    otazky: [
      {o: "Na žárovce je napětí 12 V a teče jí proud 2 A. Jaký má odpor?", a: ["6 Ω", "24 Ω", "14 Ω"], s: 0, v: "Ohmův zákon: R = U / I = 12 V / 2 A = 6 Ω."},
      {o: "Proč proud teče jen uzavřeným obvodem?", a: ["Nosiče náboje musí mít souvislou cestu od zdroje přes spotřebič zpět ke zdroji", "V otevřeném obvodu se proud vypaří", "Vypínač proud zmrazí"], s: 0, v: "Rozpojený vypínač přeruší vodivou dráhu – proud nemá kudy téct."},
      {o: "Dvě stejné žárovky zapojené za sebou (sériově) svítí slaběji než jedna. Proč?", a: ["Celkový odpor se zvětší a obvodem teče menší proud", "Žárovky si světlo navzájem berou", "Napětí zdroje se zvětší"], s: 0, v: "Při sériovém zapojení se odpory sčítají: R = R₁ + R₂, takže proud I = U / R klesne."},
    ],
  },
  motor: {
    n: 'Motor a auto', vek: 6, predmet: 'chemie',
    text: 'Spalovací motor spálí palivo přímo ve válci. Výbuch par paliva tlačí píst a ten točí kola. Karl Benz postavil první auto v roce 1886. První auto ve střední Evropě – Präsident – vyrobili v Kopřivnici na Moravě (1897)! Palivem může být i líh, který se vyrábí kvašením obilí.',
    odemyka: 'motor, karoserie a kola na kovadlině, auto (složí se ze všech dílů), líh jako palivo',
    otazky: [
      {o: "Kde vyrobili první auto ve střední Evropě, Präsident (1897)?", a: ["V Kopřivnici na Moravě", "V Paříži", "Ve Vídni"], s: 0, v: "Präsident vyjel v Kopřivnici – dnes je tam Technické muzeum Tatra."},
      {o: "Při kvašení se glukóza mění na ethanol (líh) a…", a: ["oxid uhličitý", "kyslík", "vodík"], s: 0, v: "C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂. Kvašení provádějí kvasinky bez přístupu vzduchu."},
      {o: "Auto spotřebuje 8 l paliva na 100 km. Kolik litrů spotřebuje na cestu dlouhou 350 km?", a: ["28 l", "35 l", "43 l"], s: 0, v: "8 l na 100 km → 8 · 3,5 = 28 l."},
    ],
  },
};
export const PORADI_OBJEVU = Object.keys(OBJEVY);
export const vekObjevu = (znam) => Math.max(0, ...[...znam].map((id) => OBJEVY[id]?.vek ?? 0));

