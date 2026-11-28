# VR škola – ZŠ a MŠ Ostrov u Macochy

WebXR aplikace pro školní brýle Meta Quest (běží v prohlížeči, bez instalace) a zároveň na PC.
three.js 0.160 z jsdelivr přes importmap, bez build kroku. Publikováno přes GitHub Pages.

- Web: https://hrazdiramichal55-rgb.github.io/vr-skola/ (sekce přes `#id`, např. `#kostkov`)
- Krátká adresa: https://zsostrovum.github.io/kostkov (repo `zsostrovum/zsostrovum.github.io`, jen přesměrování; `/<sekce>` → `#<sekce>`)
- Lokální test: `python -m http.server 8772` ve složce repozitáře, pak http://localhost:8772/#kostkov
- Na GitHub (main = veřejný web) pushovat jen po souhlasu uživatele. Commity s noreply e-mailem uživatele.

## Struktura
- `js/app.js` – jádro: lobby, VR ovladače, přepínání sekcí, tlačítko Menu (levý ovladač) a Y/B. Sekcím předává `{ scene, camera, renderer, orbit }`.
- `js/ui.js` – 3D tlačítka a panely z canvasu.
- `js/sekce/*.js` – jedna sekce = jeden soubor, registrace v `js/sekce/seznam.js`.

## Kostkov (kostičkový svět pro děti, hlavní projekt)
Soubory `js/sekce/kostkov*.js`:
- `kostkov.js` – svět 256×256×32 (VELIKOST_SVETA v kostkov-sit.js; PLOCHA škáluje rudy a zvířata; kousky se stavějí postupně kolem hráče – `stavejPostupne`, VR 64 bloků, PC 72, stůl celý / VR 96), generování, vykreslování po kouscích, fyzika hráče, těžba/stavění, Přežití/Tvoření, den a noc, životy, hlad (🍞 0–10), rudy, pec, truhlárna, postel, statek (motyka → pole, semínka z trávy, obilí roste ve 4 fázích – u vody rychleji, chléb, jablka z listí, ploty, krmení zvířat obilím → vejce/mléko/vlna). Praskliny a úlomky při těžbě, předmět v ruce (PC vpravo dole, VR v pravém ovladači), ve VR se těží i dotykem ruky. Na PC chůze s myší (pointer lock, záložní ovládání táhnutím), ve VR páčky; stavebnice na stole i chůze uvnitř.
- `kostkov-dilna.js` – výchozí obsah hry (`vychoziDilna`: bloky, stromy, zvířata, pravidla). Editor Dílny už hráči neotevřou (uživatel ho nechtěl). Původně Dílna (HTML editor na PC): bloky (výskyt, nástroj, zvuk, svítí), kytky, stromy, postavičky, zvířata, moje postava, pravidla. Ukládá se do localStorage a do souboru .json.
- `kostkov-postavy.js` – postavičky a zvířata (chůze, skákání, útěk, létání, řeč).
- `kostkov-zvuky.js` – zvuky z Web Audio + české hlasy (speechSynthesis).
- `kostkov-rozhrani.js` – PC rozhraní: lišta 9 políček, srdíčka, batoh (E), okna truhlárny a pece (pravé tlačítko).
- `kostkov-sit.js` – hra spolu přes Firebase, role učitel/superadmin, správa světa (`spravaSveta`), záznam návštěv.
- `kostkov-obvody.js` – logické obvody (informatika): vypínač, tlačítko, drát, lampa, čidlo noci, hradla & ≥1 =1 NE (id 150–195, dlaždice 128–155, atlas má 16 řádků). Hradlo má směr podle pohledu při položení (výstup vpředu, vstupy po stranách, NE vzadu). Ukládá se jen stav vypínačů a směr hradel, zapnutí drátů/lamp/hradel si počítá každý klient 8× za s.
- `kostkov-mikro.js` – Mikrokostka (displej 5×5, události, vstup/výstup do obvodů); vlastní interpret JSON z Blockly (generátory, žádný eval). Programy v localStorage (`programy`) a ve společném světě `svety/{kod}/programy/{x_y_z}`.
- `kostkov-programy.js` – blokový editor (Blockly 12.3.1 z jsdelivr, čeština, renderer zelos) + ukázkové programy. Jen na PC (klávesa P na Mikrokostce, nebo hned po položení).
- `kostkov-hlas.js` – hlas přes WebRTC (peer-to-peer, signalizace `svety/{kod}/signal/{komu}`), zvuk podle vzdálenosti (do 14 bloků), mluví se držením Q / páčky ve VR; učitel: `stav/hlas`, `stav/rozhlas`, `stav/ztlumeni/{uid}`. Rychlé zprávy `ZPRAVY` (klávesa T) – jen hotové věty, žádný volný text.
- Létání (F, `letani`) pro správce světa nebo v Tvoření; mapa světa (K, `prepniMapu`: malá/velká, klik = přelet pro toho, kdo smí létat).
- Světlo (`svetlo`, `prepocitejSvetlo`): 15 pod nebem, svítící bloky 14, −2 na blok; podzemí bez pochodní je tma. Změna bloku přepočítá okolí ±7 (`prestavOblast`).
- Vytěžené věci padají na zem (`pustPredmet`, `lezici`) a hráč je sebere, když k nim dojde (na stole jdou rovnou do batohu). Podetnutý kmen = celý strom padne (`kaceni`, jen když má listí).
- Ovocné stromy (Dílna: pole `ovoce`, Jabloň/Hrušeň/Švestka): listí s ovocem 144–146, natrhání pravým tlačítkem, ovoce padá a za 2 min dozraje znovu (`dozravani`). Žebřík 147 (W/S, VR páčka).
- Hudba v pozadí: generovaná v kostkov-zvuky.js (`hudbaTik`, nálada den/noc/jeskyně), klávesa H, tlačítko Zvuk přepíná zvuk i hudbu → jen zvuky → ticho.
- Doba ledová (začátek Přežití): teplo 0–10 (`teplo`, `spocitejTeplotu`: venku −4/−14 °C, přístřešek +10, jeskyně 8 °C, oheň do 5 bloků, oděv +12), mráz ubírá srdce. Ohniště 197 (nehoří) → přiložit palivo (`PALIVO`, `ohne` = kdy dohoří) → zapálit křesadlem → 199 hoří; požár (`OHEN` 200, `HORLAVE`, kámen ho zastaví, `pravidla().pozar`, učitel `stav/bezPozaru`). Místa: 6 v ruce (`lista`) + 6 v batohu (`vBatohu`, s vakem 12), hromádka 16/jídlo 8/nástroj 1 (`stoh`, `vejdeSe`, `srovnejMista`, `poctyMist`); v okně batohu přetahování (`prohodMista`) a vyhození do koše / ven z okna (`vyhodMisto`). Esc = okno Nastavení (rozhrani 'nastaveni'). Izolace přístřešku podle materiálu (`IZOLACE`: dřevo 1, hlína 0.7, kámen 0.4, sklo 0.15). truhla 201 a sklad kmene 202 (`truhly`, okno kostkov-truhla.js, VR stránka 'truhla'). Lov: zvířata s `lovne` mají zdraví, po zabití maso/kožešina/kosti (`priUlovu`) a jinde se znovu objeví; zvířata se statku jsou divoká do objevu `chov`. Ráno kmene (`rano`): sklad sní 1 jídlo + 2 dřeva na člena, tým má `dny`. Předávání věcí: pravé tlačítko na spoluhráče (`svety/{kod}/dary`).
- Cesta věků (Přežití): `kostkov-objevy-data.js` (VEKY, OBJEVY s otázkami – čistá data, používá i konzole), `kostkov-objevy.js` (karta objevu PC/VR, Kniha vědomostí – klávesa B). Recepty mají `objev`; objev se nabídne, když hráč poprvé získá surovinu (`SPOUSTECE`, `PODMINKY`). Věky: kamenná (pazourek z písku, kamenné nástroje, ohniště), bronzová (měď, cín, tavicí pec, bronz 3:1), železná (vysoká pec, železo, ocel), elektřina (obvody). Nástroje drev*/kam*/zel* = kamenné/bronzové/ocelové. Stanice: truhlarna, ohniste, pec, vysokapec.
- Týmy (společný svět): `svety/{kod}/tymy/{t}` {n, barva, clenove/{uid}, objevy/{id}}, zapíná učitel (`stav/tymy`), max 5 žáků, žebříček (`zebricek`). Otázky upravené učiteli: `otazky/{objev}` (JSON), editor v konzoli.
- Tvary: blok může mít `vyska` < 1 (postel 0.56, sněhová vrstva 0.15) – mesher kreslí nižší krychli, `pruhledny` ji bere jako průhlednou. Postel = POSTEL (nohy) + POSTEL_HLAVA 203 ve směru pohledu, těží se celá. Sníh: SNIH_VRSTVA 204 na kopcích (h ≥ 14), dává sněhové koule, 4 koule = SNIH_BLOK 205. Oblečení `nasobe` {hlava, telo, nohy, zada}: čepice +4, oděv +8, boty +4 °C, vak na zádech = batoh 12 míst; obléká se přetažením v batohu nebo pravým tlačítkem s věcí v ruce.
- Výroba skládáním (Přežití): `kostkov-vyroba.js` (okno PC + panel VR) a `kostkov-vyroba-data.js` (SESTAVY podle názvu receptu: `tvar` + `dily` = výkres s díly, `postup` = seřadit kroky, `otazka` při první výrobě). Nástroje, které se nespotřebují (`r.nastroj` = druh, `r.nutne`), mají své místo (MISTO_NASTROJE). `umim[n. receptu]` ≥ 3 = rychlá výroba (`vyrabim`, 1,5–4 s). Recept bez záznamu se skládá automaticky (díl na surovinu); když `dily` neodpovídají `potreba`, použije se taky automatika.
- Dřevo podle doby: kmen → štípací špalek SPALEK 208 (`kde: 'spalek'`: polena ×4, štípaná prkna ×2 s klíny z pazourku, klacky z polena), POLENO je palivo (75 s); hranice dřeva HRANICE 207 (úložiště 4 hromádky, jen DO_HRANICE; ohniště s prázdnou rukou přiloží z hranice do 4 bloků – `prilozitZHranice`). Bronzová / ocelová pila (PILA, OCEL_PILA) + pilařský kozlík KOZLIK 209 (`kde: 'kozlik'`) → 4 / 6 prken. Z ruky prkna nejdou, klacky jsou z listí (35 %).
- Počasí (`aktualizujPocasi`): jasno / snezi / vanice po 2,5 min podle `hash(Date.now()/USEK, seed)` – ve společném světě všem stejně; učitel `stav/pocasi`. Vločky (Points v `mapa`, dopadnou na vrch sloupce), mlha a šedé nebe, vítr (`zvuky.vitr`), teplota −2 / −8 °C (v přístřešku 20 %). Pěstitel (nebo sólo hráč) přidává sněhovou vrstvu, v mrazu pod −5 °C (`teplotaVenku`) zamrzá voda na LED 206 (nejdřív u břehu), nad 2 °C taje; u ohně taje vždy; vánice sfoukne oheň bez střechy.
- Objev `zima` (po `odev`): kostěné brusle (`nasobe.brusle`, na ledu ×2,2, mimo ×0,55, led klouže – menší `zrychleni` ve `fyzika`) a sáně: v mapě truhly pod klíčem `sane,<id>` { _sane: {x,y,z,r,t}, …věci } (sdílí se jako truhly, bez nových pravidel DB), model `modelSani`, táhne se G / VR Batoh (`prepniTah`, lano 2 bloky, nad 8 se vysmekne), mimo sníh zpomalí (`nasobekChuze`). Úložiště obecně: `otevriUloziste(k, { nazev, kapacita, filtr, popis, akce })`.
- Divoká zvířata: chování `utoci` (medvěd) a `plave` (žralok) v kostkov-postavy.js; zraňují jen v Přežití uvnitř světa (1 srdce), ranou (levé tlačítko / spoušť) utečou.
- `kostkov-konzole.html` (kořen repa) – konzole: superadmin přidává učitele, učitel zakládá a spravuje světy a vidí návštěvy (kdo, kdy, jak dlouho).
- `firebase-pravidla.json` – pravidla Realtime Database; po změně je vložit ve Firebase → Realtime Database → Rules a Publish.

### Hra spolu (Firebase)
- Projekt `kostkov-skola` (tarif Spark) pod osobním Gmailem uživatele (konzole `console.firebase.google.com/u/1/`).
- Přihlášení Google, jen účty `@zsostrovum.cz` s ověřeným e-mailem (kontroluje klient i pravidla DB).
- Superadmin: hrazdira@zsostrovum.cz (natvrdo v pravidlech i v `SUPERADMIN`). Učitelé v `ucitele/{email s , místo .}`.
- Společné světy zakládá jen učitel/superadmin; správce světa = zakladatel nebo superadmin (zámek stavění, svolání, den/noc, vyhodit, zablokovat, zavřít, smazat).
- Realtime Database (europe-west1): `svety/{kod}/info|dilna|stav|zakazani|vyhozeni` (správce), `zmeny/{x_y_z}` (hráči, ne zablokovaní, ne při zámku), `hraci/{uid}` (jen vlastní), `ucitelskeSvety/{uid}/{kod}`, `navstevy/{kod}/{push}` {uid, j, od, do}. Bez přihlášení vrací Permission denied.
- Žáci mohou dál hrát sami ve svém světě (localStorage), bez přihlášení.
- Povolené domény Auth: localhost, hrazdiramichal55-rgb.github.io. Nová doména pro web = přidat ji ve Firebase → Authentication → Settings → Authorized domains.
- Workspace školy: žáci (OU zaci) smějí do aplikací s jen základními přihlašovacími údaji – Kostkov to splňuje.
- Název na přihlašovací obrazovce se ukáže až po ověření značky v Google Cloud (Branding) – zatím neověřeno.

## Pro děti a školu
Texty česky, pro 10leté děti. Témata z okolí školy (Moravský kras, Macocha, Punkva, Balcarka) jsou vítaná.
Nepřebírat konkrétní existující hry (názvy, postavy, grafika) – vlastní názvy a kresby.
