// =====================================================================
//  KOSTKOV – DATA CESTY VĚKŮ (věky, objevy, výchozí otázky)
//  Čistá data bez three.js: používá je hra (kostkov-objevy.js) i konzole učitele.
//  Otázka: { o: otázka, a: [3 odpovědi], s: index správné, v: vysvětlení }
// =====================================================================
export const VEKY = [
  { n: 'Doba kamenná', barva: '#b8a890' },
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
    odemyka: 'kamenné nástroje (z ruky: pazourek + 2 klacky), truhlárna',
    otazky: [
      { o: 'Proč se pazourek hodí na nástroje?', a: ['Je měkký jako hlína', 'Je tvrdý a štípe se na ostré hrany', 'Plave na vodě'], s: 1, v: 'Pazourek je velmi tvrdý a při štípání vznikají ostré hrany – proto řeže.' },
      { o: 'Kde se v Moravském krasu našly stopy pravěkých lidí?', a: ['V jeskyních', 'Na dně moře', 'Na Měsíci'], s: 0, v: 'Jeskyně jako Kůlna nebo Býčí skála chránily pravěké lovce a jejich nástroje se tam zachovaly.' },
      { o: 'Z čeho udělat násadu ke kamenné sekeře?', a: ['Z dřevěného klacku', 'Ze sněhu', 'Z listí'], s: 0, v: 'Násada byla ze dřeva a kámen se k ní přivazoval lýkem nebo šlachou.' },
    ],
  },
  ohen: {
    n: 'Oheň', vek: 0, predmet: 'fyzika',
    text: 'Když o sebe rychle třeš dvě dřeva, třením vzniká teplo. Suché dřevo se zahřeje tak, že začne doutnat. Oheň dává světlo, teplo a jde na něm péct jídlo. Ze dřeva v ohni vzniká dřevěné uhlí, které hoří ještě žhavěji.',
    odemyka: 'ohniště, pochodně, dřevěné uhlí, pečení chleba a vajec',
    otazky: [
      { o: 'Co vzniká, když o sebe rychle třeš dvě věci?', a: ['Teplo', 'Led', 'Voda'], s: 0, v: 'Tření mění pohyb na teplo. Zkus si rychle mnout dlaně!' },
      { o: 'Co potřebuje oheň, aby hořel?', a: ['Palivo, vzduch a teplo', 'Jen vodu', 'Tmu a zimu'], s: 0, v: 'Hoření potřebuje palivo (dřevo), kyslík ze vzduchu a dost tepla na zapálení.' },
      { o: 'Proč se oheň hasí pískem?', a: ['Písek ohni zabrání dostat vzduch', 'Písek je studený jako led', 'Písek oheň nakrmí'], s: 0, v: 'Písek oheň přikryje a odřízne od kyslíku ze vzduchu.' },
    ],
  },
  zemedelstvi: {
    n: 'Zemědělství', vek: 0, predmet: 'prirodopis',
    text: 'Lidé zjistili, že ze zasetého semínka vyroste nová rostlina. Začali obdělávat pole, pěstovat obilí a chovat zvířata. Už nemuseli jen lovit a sbírat – mohli zůstat na jednom místě a postavit si vesnici.',
    odemyka: 'motyka, pole, chléb',
    otazky: [
      { o: 'Co potřebuje semínko, aby vyklíčilo?', a: ['Vodu, teplo a vzduch', 'Jen tmu', 'Sůl'], s: 0, v: 'Semínko klíčí ve vlhké a teplé půdě. Proto u vody roste obilí rychleji.' },
      { o: 'Z čeho se peče chléb?', a: ['Z mouky z obilí', 'Z listí', 'Z písku'], s: 0, v: 'Zrna obilí se umelou na mouku, ta se smíchá s vodou a upeče.' },
      { o: 'Které zvíře nám dává vlnu?', a: ['Ovce', 'Slepice', 'Žralok'], s: 0, v: 'Ovce se stříhá a z vlny se přede příze na oblečení.' },
    ],
  },
  med: {
    n: 'Měď a tavení', vek: 1, predmet: 'chemie',
    text: 'Měděná ruda je kámen se zelenými a oranžovými skvrnami. Když ji v peci rozžhavíš s uhlím, uhlí z rudy „vytáhne“ kyslík a zůstane čistý kov – měď. Tomu se říká tavení. Měď je první kov, který lidé uměli vyrobit.',
    odemyka: 'tavicí pec, tavení mědi',
    otazky: [
      { o: 'Co se stane s pevným kovem, když ho hodně zahřeješ?', a: ['Roztaví se na tekutý kov', 'Zmrzne', 'Zmizí'], s: 0, v: 'Při teplotě tání se pevná látka mění na kapalinu. Měď taje při 1085 °C.' },
      { o: 'K čemu je uhlí v peci při tavení rudy?', a: ['Hoří a odebírá rudě kyslík', 'Obarví kov na černo', 'Ochladí pec'], s: 0, v: 'Uhlí dává žár a zároveň se spojí s kyslíkem z rudy – zůstane čistý kov.' },
      { o: 'Proč se dráty dělají z mědi?', a: ['Měď dobře vede elektřinu', 'Měď je nejlehčí', 'Měď voní'], s: 0, v: 'Měď je výborný vodič elektrického proudu – proto jsou z ní kabely.' },
    ],
  },
  bronz: {
    n: 'Bronz', vek: 1, predmet: 'matematika',
    text: 'Bronz je slitina – směs dvou kovů. Vznikne, když se roztavená měď smíchá s trochou cínu. Bronz je mnohem tvrdší než samotná měď. Skutečný bronz má asi 9 dílů mědi a 1 díl cínu, ve hře míchej 3 měďi a 1 cín.',
    odemyka: 'tavení cínu, bronz, bronzové nástroje',
    otazky: [
      { o: 'Na 1 cín potřebuješ 3 mědi. Kolik mědi dáš na 4 cíny?', a: ['12', '7', '4'], s: 0, v: '3 × 4 = 12. Poměr 3 : 1 znamená, že mědi je vždy třikrát víc.' },
      { o: 'Co je slitina?', a: ['Směs roztavených kovů', 'Kámen z řeky', 'Druh dřeva'], s: 0, v: 'Slitina vznikne smícháním roztavených kovů – bronz je měď + cín.' },
      { o: 'Bronz je z 9 dílů mědi a 1 dílu cínu. Kolik je to dílů dohromady?', a: ['10', '9', '8'], s: 0, v: '9 + 1 = 10 dílů. Cín je tedy jen desetina bronzu.' },
    ],
  },
  zelezo: {
    n: 'Železo a vysoká pec', vek: 2, predmet: 'chemie',
    text: 'Železná ruda potřebuje mnohem víc žáru než měď. Lidé proto postavili vysokou pec: vysokou věž z kamene, do které se střídavě sype ruda a uhlí a měchy do ní foukají vzduch. Železo taje až při 1538 °C. Železo je pevné a rudy je ve světě hodně.',
    odemyka: 'vysoká pec, tavení železa',
    otazky: [
      { o: 'Proč se do vysoké pece fouká vzduch?', a: ['Aby uhlí hořelo víc a pec byla žhavější', 'Aby se železo ochladilo', 'Aby pec nebyla slyšet'], s: 0, v: 'Víc kyslíku = prudší hoření = vyšší teplota, potřebná na roztavení železa.' },
      { o: 'Železo taje při 1538 °C, měď při 1085 °C. O kolik stupňů víc potřebuje železo?', a: ['O 453 °C', 'O 1000 °C', 'O 53 °C'], s: 0, v: '1538 − 1085 = 453 °C. Proto na železo nestačí obyčejná pec.' },
      { o: 'Co se stane se železem, když dlouho leží ve vlhku?', a: ['Zrezne', 'Zezelená jako tráva', 'Začne svítit'], s: 0, v: 'Železo se spojuje s kyslíkem a vodou a vzniká rez. Proto se natírá barvou.' },
    ],
  },
  ocel: {
    n: 'Ocel', vek: 2, predmet: 'fyzika',
    text: 'Ocel je železo s malým množstvím uhlíku. Je tvrdší a pružnější než železo. Kováři ji rozžhavili, tloukli kladivem a rychle ochladili ve vodě – tak byla ještě tvrdší. Z oceli jsou nástroje, mosty, kolejnice i auta.',
    odemyka: 'ocel, ocelové nástroje',
    otazky: [
      { o: 'Kovář dá rozžhavenou ocel do vody. Co se stane?', a: ['Rychle se ochladí a ztvrdne', 'Rozpustí se', 'Začne hořet'], s: 0, v: 'Rychlé ochlazení (kalení) udělá ocel tvrdší.' },
      { o: 'Proč se kov roztahuje, když ho zahřeješ?', a: ['Jeho částice se víc pohybují', 'Nasaje vodu', 'Vyroste jako rostlina'], s: 0, v: 'Teplem se částice víc rozkmitají a potřebují víc místa – proto mají koleje mezery.' },
      { o: 'Most je z ocelových tyčí po 6 m. Kolik tyčí potřebuješ na 30 m?', a: ['5', '6', '24'], s: 0, v: '30 : 6 = 5 tyčí.' },
    ],
  },
  elektrina: {
    n: 'Elektřina', vek: 3, predmet: 'fyzika',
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

