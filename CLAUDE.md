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
- `kostkov.js` – svět 64×64×32, generování, vykreslování po kouscích, fyzika hráče, těžba/stavění, Přežití/Tvoření, den a noc, životy, rudy, pec, truhlárna, postel. Na PC chůze s myší (pointer lock, záložní ovládání táhnutím), ve VR páčky; stavebnice na stole i chůze uvnitř.
- `kostkov-dilna.js` – Dílna (HTML editor na PC): bloky (výskyt, nástroj, zvuk, svítí), kytky, stromy, postavičky, zvířata, moje postava, pravidla. Ukládá se do localStorage a do souboru .json.
- `kostkov-postavy.js` – postavičky a zvířata (chůze, skákání, útěk, létání, řeč).
- `kostkov-zvuky.js` – zvuky z Web Audio + české hlasy (speechSynthesis).
- `kostkov-rozhrani.js` – PC rozhraní: lišta 9 políček, srdíčka, batoh (E), okna truhlárny a pece (pravé tlačítko).
- `kostkov-sit.js` – hra spolu přes Firebase.

### Hra spolu (Firebase)
- Projekt `kostkov-skola` (tarif Spark) pod osobním Gmailem uživatele (konzole `console.firebase.google.com/u/1/`).
- Přihlášení Google, jen účty `@zsostrovum.cz` s ověřeným e-mailem (kontroluje klient i pravidla DB).
- Realtime Database (europe-west1): `svety/{kod}/info` (zapisuje zakladatel), `dilna` (zakladatel), `zmeny/{x_y_z}` (všichni), `hraci/{uid}` (jen vlastní). Bez přihlášení vrací Permission denied.
- Povolené domény Auth: localhost, hrazdiramichal55-rgb.github.io. Nová doména pro web = přidat ji ve Firebase → Authentication → Settings → Authorized domains.
- Workspace školy: žáci (OU zaci) smějí do aplikací s jen základními přihlašovacími údaji – Kostkov to splňuje.
- Název na přihlašovací obrazovce se ukáže až po ověření značky v Google Cloud (Branding) – zatím neověřeno.

## Pro děti a školu
Texty česky, pro 10leté děti. Témata z okolí školy (Moravský kras, Macocha, Punkva, Balcarka) jsou vítaná.
Nepřebírat konkrétní existující hry (názvy, postavy, grafika) – vlastní názvy a kresby.
