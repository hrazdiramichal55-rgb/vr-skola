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
  { n: 'Doba elektřiny', barva: '#ffd36b' },
];
export const PREDMETY = { fyzika: 'Fyzika', chemie: 'Chemie', matematika: 'Matematika', prirodopis: 'Přírodopis' };

// otazky: { o: otázka, a: [3 odpovědi], s: index správné, v: vysvětlení }
export const OBJEVY = {
  pazourek: {
    n: 'Pazourek a kamenné nástroje', vek: 0, predmet: 'prirodopis',
    text: 'Pazourek je tvrdý kámen, který se dá štípat na ostré úlomky. Lidé z něj před tisíci lety dělali nože, sekery a hroty. I v jeskyních Moravského krasu se našly pazourkové nástroje pravěkých lovců.',
    odemyka: 'kamenné nástroje (pazourek + 2 klacky), štípací špalek (polena na oheň a štípaná prkna), hranice dřeva, truhlárna',
    otazky: [
      { o: 'Proč se pazourek hodí na nástroje?', a: ['Je měkký jako hlína', 'Je tvrdý a štípe se na ostré hrany', 'Plave na vodě'], s: 1, v: 'Pazourek je velmi tvrdý a při štípání vznikají ostré hrany – proto řeže.' },
      { o: 'Kde se v Moravském krasu našly stopy pravěkých lidí?', a: ['V jeskyních', 'Na dně moře', 'Na Měsíci'], s: 0, v: 'Jeskyně jako Kůlna nebo Býčí skála chránily pravěké lovce a jejich nástroje se tam zachovaly.' },
      { o: 'Z čeho udělat násadu ke kamenné sekeře?', a: ['Z dřevěného klacku', 'Ze sněhu', 'Z listí'], s: 0, v: 'Násada byla ze dřeva a kámen se k ní přivazoval lýkem nebo šlachou.' },
    ],
  },
  ohen: {
    n: 'Oheň', vek: 0, predmet: 'fyzika',
    text: 'Když křísneš pazourkem o kámen, odletí jiskry. Jiskra zapálí suché klacky. Oheň potřebuje palivo, vzduch a teplo – když dřevo dohoří, oheň zhasne a musíš přikládat. Pozor: oheň přeskočí na dřevo, listí a truhly kolem. Ohniště proto obklop kamenem a dřevo dávej dál.',
    odemyka: 'ohniště, křesadlo, pochodně, pečení masa, dřevěné uhlí',
    otazky: [
      { o: 'Co vzniká, když o sebe rychle třeš dvě věci?', a: ['Teplo', 'Led', 'Voda'], s: 0, v: 'Tření mění pohyb na teplo. Zkus si rychle mnout dlaně!' },
      { o: 'Co potřebuje oheň, aby hořel?', a: ['Palivo, vzduch a teplo', 'Jen vodu', 'Tmu a zimu'], s: 0, v: 'Hoření potřebuje palivo (dřevo), kyslík ze vzduchu a dost tepla na zapálení.' },
      { o: 'Proč se oheň hasí pískem?', a: ['Písek ohni zabrání dostat vzduch', 'Písek je studený jako led', 'Písek oheň nakrmí'], s: 0, v: 'Písek oheň přikryje a odřízne od kyslíku ze vzduchu.' },
    ],
  },
  lov: {
    n: 'Lov', vek: 0, predmet: 'prirodopis',
    text: 'V době ledové žili u nás mamuti, srstnatí nosorožci, sobi, koně, vlci a jeskynní medvědi. Lovci z Předmostí a Dolních Věstonic lovili mamuty a soby. Ze zvířete využili všechno: maso k jídlu, kožešinu na oblečení a stany, kosti a kly na nástroje i šperky.',
    odemyka: 'oštěp (2 klacky + pazourek); ulovené zvíře dá maso, kožešinu a kosti',
    otazky: [
      { o: 'Které zvíře žilo u nás v době ledové?', a: ['Mamut', 'Klokan', 'Žirafa'], s: 0, v: 'Mamuti měli hustou srst a žili v chladné stepi. Jejich kosti se našly i na Moravě.' },
      { o: 'Proč měl mamut hustou srst?', a: ['Aby mu nebyla zima', 'Aby byl rychlejší', 'Aby uměl plavat'], s: 0, v: 'Hustá srst a tuk zadržují teplo – to je přizpůsobení chladnému podnebí.' },
      { o: 'Co lovci dělali z kostí a klů?', a: ['Nástroje, jehly a šperky', 'Nic, vyhazovali je', 'Okna'], s: 0, v: 'Z kostí se dělaly jehly, šídla a hroty, z klů i sošky – třeba Věstonická venuše je z pálené hlíny, ale vedle ní se našly i výrobky z kostí.' },
    ],
  },
  odev: {
    n: 'Oděv z kožešin', vek: 0, predmet: 'fyzika',
    text: 'Kožešina hřeje, protože mezi chlupy zůstává vzduch. Vzduch špatně vede teplo, a tak teplo z těla neuteče ven – je to izolant. Lovci si z kožešin šili oblečení kostěnou jehlou a šlachami. Bez oblečení by v době ledové nepřežili.',
    odemyka: 'kostěná jehla, kožešinový oděv (venku ti nebude taková zima), kožený vak (víc místa v batohu)',
    otazky: [
      { o: 'Proč kožešina hřeje?', a: ['Mezi chlupy je vzduch, který nepouští teplo ven', 'Kožešina sama vyrábí teplo', 'Kožešina svítí'], s: 0, v: 'Zadržený vzduch je dobrý izolant. Stejně hřeje peřina nebo bunda.' },
      { o: 'Která věc dobře izoluje (nepouští teplo)?', a: ['Vlna', 'Železná tyč', 'Hliníková lžíce'], s: 0, v: 'Kovy teplo dobře vedou, vlna a kožešina ho drží.' },
      { o: 'Z čeho pravěcí lidé dělali jehly?', a: ['Z kostí', 'Z plastu', 'Z papíru'], s: 0, v: 'Kostěná jehla s ouškem byl velký vynález – šlo s ní šít přiléhavé oblečení.' },
    ],
  },
  zima: {
    n: 'Život v zimě: led a sníh', vek: 0, predmet: 'fyzika',
    text: 'Když je mráz pod 0 °C, voda zamrzá na led. Led je lehčí než voda, proto plave nahoře a jezero zamrzá od hladiny. Po hladkém ledu se klouže, protože tření je malé. Pravěcí lidé to využili: z kostí zvířat si vyřezali první brusle a náklady tahali po sněhu na saních se skluznicemi. Pozor na vánici – vítr a sníh tě rychle prochladí a sfouknou oheň pod širým nebem.',
    odemyka: 'kostěné brusle (na ledu jsi rychlejší), sáně na vožení dřeva a zásob (táhneš je za sebou)',
    otazky: [
      { o: 'Při jaké teplotě zamrzá voda?', a: ['Při 0 °C', 'Při 100 °C', 'Při 50 °C'], s: 0, v: 'Voda mrzne při 0 °C a vře při 100 °C.' },
      { o: 'Proč jezero zamrzá shora, a ne ode dna?', a: ['Led je lehčí než voda a plave nahoře', 'Dno je teplejší než slunce', 'Ryby led vynesou nahoru'], s: 0, v: 'Led má menší hustotu než voda, a tak plave. Pod ledem zůstane voda a ryby přežijí.' },
      { o: 'Na čem se nejlépe klouže?', a: ['Na hladkém ledu', 'Na písku', 'Na trávě'], s: 0, v: 'Hladký led klade jen malé tření. Písek brzdí – proto se na náledí sype písek.' },
    ],
  },
  pristresek: {
    n: 'Přístřešek', vek: 0, predmet: 'fyzika',
    text: 'Stěny zastaví vítr a střecha drží teplo uvnitř. Teplý vzduch stoupá vzhůru, proto pod střechou s ohněm zůstane teplo. Lidé doby ledové bydleli v jeskyních nebo v chýších z kostí mamutů a kožešin. V jeskyni je celý rok podobná teplota, asi 8 °C. Záleží i na materiálu: dřevo vede teplo špatně, a proto dřevěný dům hřeje víc než kamenný.',
    odemyka: 'truhla na věci; v přístřešku s ohněm se rychle zahřeješ',
    otazky: [
      { o: 'Kam stoupá teplý vzduch?', a: ['Nahoru', 'Dolů', 'Nikam, stojí'], s: 0, v: 'Teplý vzduch je lehčí a stoupá – proto je u stropu tepleji než u podlahy.' },
      { o: 'Jaká je v jeskyni teplota v zimě i v létě?', a: ['Skoro pořád stejná, asi 8 °C', 'V zimě −30 °C', 'V létě 40 °C'], s: 0, v: 'Skála kolem jeskyně drží stálou teplotu, proto byly jeskyně dobrým úkrytem.' },
      { o: 'Který dům bude v zimě teplejší (se stejným ohněm uvnitř)?', a: ['Dřevěný', 'Kamenný', 'Skleněný'], s: 0, v: 'Dřevo vede teplo hůř než kámen nebo sklo, takže teplo z domu tolik neuniká – dřevo izoluje.' },
      { o: 'Proč je v přístřešku tepleji než venku?', a: ['Stěny zastaví vítr a střecha drží teplo', 'Protože je tam tma', 'Protože je menší'], s: 0, v: 'Vítr odnáší teplo z těla. Stěny a střecha ho zastaví.' },
    ],
  },
  zemedelstvi: {
    n: 'Konec doby ledové a zemědělství', vek: 1, predmet: 'prirodopis',
    text: 'Doba ledová skončila a oteplilo se. Lidé zjistili, že ze zasetého semínka vyroste nová rostlina. Začali obdělávat pole, pěstovat obilí a chovat zvířata. Už nemuseli jen lovit a sbírat – mohli zůstat na jednom místě a postavit si vesnici.',
    odemyka: 'motyka, pole, chléb',
    otazky: [
      { o: 'Co potřebuje semínko, aby vyklíčilo?', a: ['Vodu, teplo a vzduch', 'Jen tmu', 'Sůl'], s: 0, v: 'Semínko klíčí ve vlhké a teplé půdě. Proto u vody roste obilí rychleji.' },
      { o: 'Z čeho se peče chléb?', a: ['Z mouky z obilí', 'Z listí', 'Z písku'], s: 0, v: 'Zrna obilí se umelou na mouku, ta se smíchá s vodou a upeče.' },
      { o: 'Které zvíře nám dává vlnu?', a: ['Ovce', 'Slepice', 'Žralok'], s: 0, v: 'Ovce se stříhá a z vlny se přede příze na oblečení.' },
    ],
  },
  chov: {
    n: 'Chov zvířat', vek: 1, predmet: 'prirodopis',
    text: 'Když lidé začali pěstovat obilí, mohli krmit i zvířata. Postupně ochočili ovce, kozy, prasata a krávy. Zvířata už nemuseli lovit – měli od nich mléko, vlnu, vejce i maso. Ochočit zvíře trvá dlouho: musí si na lidi zvyknout.',
    odemyka: 'ochočení ovcí, slepic a krav obilím; od nakrmených zvířat vejce, mléko a vlna',
    otazky: [
      { o: 'Čím můžeš krmit krávu?', a: ['Obilím a trávou', 'Kamením', 'Pískem'], s: 0, v: 'Kráva je býložravec – jí trávu, seno a obilí.' },
      { o: 'Které zvíře dává vejce?', a: ['Slepice', 'Ovce', 'Kráva'], s: 0, v: 'Slepice snáší vejce, ovce dává vlnu a kráva mléko.' },
      { o: 'Kráva dá denně 20 litrů mléka. Kolik dá za 3 dny?', a: ['60 litrů', '23 litrů', '30 litrů'], s: 0, v: '20 × 3 = 60 litrů.' },
    ],
  },
  med: {
    n: 'Měď a tavení', vek: 2, predmet: 'chemie',
    text: 'Měděná ruda je kámen se zelenými a oranžovými skvrnami. Když ji v peci rozžhavíš s uhlím, uhlí z rudy „vytáhne“ kyslík a zůstane čistý kov – měď. Tomu se říká tavení. Měď je první kov, který lidé uměli vyrobit.',
    odemyka: 'tavicí pec, tavení mědi',
    otazky: [
      { o: 'Co se stane s pevným kovem, když ho hodně zahřeješ?', a: ['Roztaví se na tekutý kov', 'Zmrzne', 'Zmizí'], s: 0, v: 'Při teplotě tání se pevná látka mění na kapalinu. Měď taje při 1085 °C.' },
      { o: 'K čemu je uhlí v peci při tavení rudy?', a: ['Hoří a odebírá rudě kyslík', 'Obarví kov na černo', 'Ochladí pec'], s: 0, v: 'Uhlí dává žár a zároveň se spojí s kyslíkem z rudy – zůstane čistý kov.' },
      { o: 'Proč se dráty dělají z mědi?', a: ['Měď dobře vede elektřinu', 'Měď je nejlehčí', 'Měď voní'], s: 0, v: 'Měď je výborný vodič elektrického proudu – proto jsou z ní kabely.' },
    ],
  },
  bronz: {
    n: 'Bronz', vek: 2, predmet: 'matematika',
    text: 'Bronz je slitina – směs dvou kovů. Vznikne, když se roztavená měď smíchá s trochou cínu. Bronz je mnohem tvrdší než samotná měď. Skutečný bronz má asi 9 dílů mědi a 1 díl cínu, ve hře míchej 3 měďi a 1 cín.',
    odemyka: 'tavení cínu, bronz, bronzové nástroje, bronzová pila a pilařský kozlík (z kmene 4 prkna)',
    otazky: [
      { o: 'Na 1 cín potřebuješ 3 mědi. Kolik mědi dáš na 4 cíny?', a: ['12', '7', '4'], s: 0, v: '3 × 4 = 12. Poměr 3 : 1 znamená, že mědi je vždy třikrát víc.' },
      { o: 'Co je slitina?', a: ['Směs roztavených kovů', 'Kámen z řeky', 'Druh dřeva'], s: 0, v: 'Slitina vznikne smícháním roztavených kovů – bronz je měď + cín.' },
      { o: 'Bronz je z 9 dílů mědi a 1 dílu cínu. Kolik je to dílů dohromady?', a: ['10', '9', '8'], s: 0, v: '9 + 1 = 10 dílů. Cín je tedy jen desetina bronzu.' },
    ],
  },
  zelezo: {
    n: 'Železo a vysoká pec', vek: 3, predmet: 'chemie',
    text: 'Železná ruda potřebuje mnohem víc žáru než měď. Lidé proto postavili vysokou pec: vysokou věž z kamene, do které se střídavě sype ruda a uhlí a měchy do ní foukají vzduch. Železo taje až při 1538 °C. Železo je pevné a rudy je ve světě hodně.',
    odemyka: 'vysoká pec, tavení železa',
    otazky: [
      { o: 'Proč se do vysoké pece fouká vzduch?', a: ['Aby uhlí hořelo víc a pec byla žhavější', 'Aby se železo ochladilo', 'Aby pec nebyla slyšet'], s: 0, v: 'Víc kyslíku = prudší hoření = vyšší teplota, potřebná na roztavení železa.' },
      { o: 'Železo taje při 1538 °C, měď při 1085 °C. O kolik stupňů víc potřebuje železo?', a: ['O 453 °C', 'O 1000 °C', 'O 53 °C'], s: 0, v: '1538 − 1085 = 453 °C. Proto na železo nestačí obyčejná pec.' },
      { o: 'Co se stane se železem, když dlouho leží ve vlhku?', a: ['Zrezne', 'Zezelená jako tráva', 'Začne svítit'], s: 0, v: 'Železo se spojuje s kyslíkem a vodou a vzniká rez. Proto se natírá barvou.' },
    ],
  },
  ocel: {
    n: 'Ocel', vek: 3, predmet: 'fyzika',
    text: 'Ocel je železo s malým množstvím uhlíku. Je tvrdší a pružnější než železo. Kováři ji rozžhavili, tloukli kladivem a rychle ochladili ve vodě – tak byla ještě tvrdší. Z oceli jsou nástroje, mosty, kolejnice i auta.',
    odemyka: 'ocel, ocelové nástroje, ocelová pila (z kmene 6 prken)',
    otazky: [
      { o: 'Kovář dá rozžhavenou ocel do vody. Co se stane?', a: ['Rychle se ochladí a ztvrdne', 'Rozpustí se', 'Začne hořet'], s: 0, v: 'Rychlé ochlazení (kalení) udělá ocel tvrdší.' },
      { o: 'Proč se kov roztahuje, když ho zahřeješ?', a: ['Jeho částice se víc pohybují', 'Nasaje vodu', 'Vyroste jako rostlina'], s: 0, v: 'Teplem se částice víc rozkmitají a potřebují víc místa – proto mají koleje mezery.' },
      { o: 'Most je z ocelových tyčí po 6 m. Kolik tyčí potřebuješ na 30 m?', a: ['5', '6', '24'], s: 0, v: '30 : 6 = 5 tyčí.' },
    ],
  },
  elektrina: {
    n: 'Elektřina', vek: 4, predmet: 'fyzika',
    text: 'Elektrický proud teče jen uzavřeným obvodem – po drátu od zdroje k žárovce a zpátky. Vypínač obvod přeruší a lampa zhasne. Z mnoha vypínačů a hradel jde sestavit logiku: A ZÁROVEŇ, NEBO, NE. Na tom fungují počítače i Mikrokostka.',
    odemyka: 'dráty, vypínače, lampy, hradla, Mikrokostka',
    otazky: [
      { o: 'Kdy svítí žárovka v obvodu?', a: ['Když je obvod uzavřený', 'Když je drát přestřižený', 'Jen ve dne'], s: 0, v: 'Proud teče jen uzavřeným obvodem. Vypínač ho otevírá a zavírá.' },
      { o: 'Lampa za hradlem A ZÁROVEŇ svítí, jen když…', a: ['jsou zapnuté oba vypínače', 'je zapnutý aspoň jeden', 'jsou oba vypnuté'], s: 0, v: 'A ZÁROVEŇ (AND) dá 1 jen tehdy, když jsou oba vstupy 1.' },
      { o: 'Který materiál vede elektřinu?', a: ['Měď', 'Dřevo', 'Guma'], s: 0, v: 'Kovy vedou proud, dřevo a guma jsou izolanty – chrání nás před úrazem.' },
    ],
  },
};
export const PORADI_OBJEVU = Object.keys(OBJEVY);
export const vekObjevu = (znam) => Math.max(0, ...[...znam].map((id) => OBJEVY[id]?.vek ?? 0));

