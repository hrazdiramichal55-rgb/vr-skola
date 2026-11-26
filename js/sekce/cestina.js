// =====================================================================
//  SEKCE: Vyjmenovaná slova
//  K hráči letí slovo s chybějícím písmenem. Musí ho poslat do brány
//  „i / í“, nebo „y / ý“ dřív, než doletí. Hra postupně zrychluje,
//  hráč má tři životy. Na konci vidí přehled chyb se správným tvarem.
//
//  Slova lze doplnit do seznamu SLOVA: písmeno, které se doplňuje,
//  se píše do závorky, např. 'b(y)dlo' nebo 'l(í)pa'.
// =====================================================================
import * as THREE from 'three';
import { vytvorTlacitko, vytvorPanel, pozadiPanelu, canvasTextura } from '../ui.js';
import { hriste } from '../prostredi.js';
import { zvukSpravne, zvukChyba, zvukKonec } from '../zvuk.js';

const SLOVA = [
  // y / ý – vyjmenovaná a příbuzná slova
  'b(y)dlo', 'ob(y)vatel', 'náb(y)tek', 'dob(y)tek', 'ob(y)čej', 'b(y)strý', 'b(y)lina', 'kob(y)la', 'b(ý)k',
  'm(y)š', 'hlem(ý)žď', 'zam(y)kat', 'sm(ý)kat', 'chm(ý)ří', 'm(ý)lit se',
  'p(ý)cha', 'p(y)tel', 'p(y)sk', 'netop(ý)r', 'slep(ý)š', 'kop(y)to', 'klop(ý)tat', 'třp(y)tit se',
  's(y)n', 's(y)tý', 's(y)rový', 's(y)chravý', 's(ý)kora', 's(ý)ček', 's(y)sel', 's(y)čet', 's(y)pat',
  'v(y)soký', 'v(ý)skat', 'zv(y)kat', 'žv(ý)kat', 'v(y)dra',
  'brz(y)', 'jaz(y)k', 'naz(ý)vat',
  'sl(y)šet', 'ml(ý)n', 'pol(y)kat', 'pl(y)nout', 'pl(ý)tvat', 'vzl(y)kat', 'l(ý)tko', 'l(y)že', 'pel(y)něk', 'pl(y)š',
  // i / í – slova, která vyjmenovaná nejsou
  'b(i)tva', 'bab(i)čka', 'm(i)lý', 'm(i)ska', 'm(i)nce', 'p(i)lot', 'p(í)snička', 'p(i)rát', 'p(i)la',
  's(i)rup', 's(í)la', 's(i)lnice', 's(i)réna', 'v(i)dlička', 'v(í)la', 'v(i)dět', 'l(í)pa', 'l(i)monáda', 'l(i)st',
  'z(i)ma', 'z(í)dka', 'z(i)p', 'l(i)šák', 'f(i)alka', 'ob(i)lí',
];

const ZIVOTU = 3;
const nahodne = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const rozloz = (slovo) => {
  const m = slovo.match(/^(.*)\((.)\)(.*)$/);
  return { mezera: `${m[1]}_${m[3]}`, cele: `${m[1]}${m[2]}${m[3]}`, pismeno: m[2], typ: /[yý]/.test(m[2]) ? 'y' : 'i' };
};
const nacti = () => { try { return +localStorage.getItem('vr-skola-vyjmenovana') || 0; } catch { return 0; } };
const uloz = (v) => { try { localStorage.setItem('vr-skola-vyjmenovana', String(v)); } catch { /* bez ukládání */ } };

export default {
  id: 'cestina',
  nazev: 'Čeština',
  popis: 'Vyjmenovaná slova',
  barva: '#4fd1c5',
  napovedaPC: 'Slovo letí k tobě – klikni na bránu „i / í“ nebo „y / ý“, nebo použij šipky ← a →. Máš tři životy, hra postupně zrychluje.',

  spust(app) {
    const koren = new THREE.Group();
    const animujHriste = hriste(koren, app.scene, { nahore: 0x1f6b6a, dole: 0x08201f, podlaha: 0x0d2624, mrizka: 0x4fd1c5 });

    let stav = 'menu', body = 0, serie = 0, zivoty = ZIVOTU, doba = 6, chyby = [], balicek = [];
    let slovo = null, letiCas = 0, odlet = null;

    // ---------- letící karta se slovem ----------
    const kartaTex = canvasTextura(1024, 300);
    const karta = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.234), new THREE.MeshBasicMaterial({ map: kartaTex.t, transparent: true }));
    koren.add(karta);
    const START = new THREE.Vector3(0, 1.75, -8), CIL = new THREE.Vector3(0, 1.62, -1.5);
    function kresliKartu(text, barva = '#ffffff', okraj = '#4fd1c5') {
      const { c, ctx, t } = kartaTex;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.beginPath(); ctx.roundRect(6, 6, c.width - 12, c.height - 12, 40);
      ctx.fillStyle = 'rgba(8,32,31,0.92)'; ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = okraj; ctx.stroke();
      ctx.fillStyle = barva;
      ctx.font = `bold ${text.length > 11 ? 120 : 160}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, c.width / 2, c.height / 2 + 8);
      t.needsUpdate = true;
    }

    // ---------- brány ----------
    const branaI = vytvorTlacitko('i / í', '', 0.5, 0.34, () => odpovez('i'), { pismo: 190, naStred: true, akcent: '#4fd1c5' });
    branaI.position.set(-0.55, 1.15, -1.55);
    branaI.lookAt(-0.2, 1.6, 0);
    const branaY = vytvorTlacitko('y / ý', '', 0.5, 0.34, () => odpovez('y'), { pismo: 190, naStred: true, akcent: '#ffb547' });
    branaY.position.set(0.55, 1.15, -1.55);
    branaY.lookAt(0.2, 1.6, 0);
    koren.add(branaI, branaY);

    // ---------- ukazatel bodů a životů ----------
    const hud = vytvorPanel(0.9, 0.12);
    hud.mesh.position.set(0, 2.25, -2.2);
    hud.mesh.lookAt(0, 1.6, 0);
    koren.add(hud.mesh);
    function kresliHud(posledni = '') {
      const { c, ctx, t } = hud;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`Body ${body}`, 36, c.height / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9fd4ff';
      ctx.fillText(posledni || (serie >= 3 ? `Série ×${serie}` : ''), c.width / 2, c.height / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ff7a8a';
      ctx.fillText(`Životy ${zivoty}`, c.width - 36, c.height / 2);
      ctx.textAlign = 'left';
      t.needsUpdate = true;
    }

    // ---------- nabídka a výsledky ----------
    const panel = new THREE.Group();
    panel.position.set(0, 1.5, -1.7);
    panel.lookAt(0, 1.6, 0);
    koren.add(panel);
    const info = vytvorPanel(1.0, 0.66);
    info.mesh.position.y = 0.08;
    panel.add(info.mesh);
    const tlStart = vytvorTlacitko('Start', '', 0.36, 0.1, () => start(), { pismo: 72, naStred: true, akcent: '#7dffb0' });
    tlStart.position.set(0, -0.32, 0.004);
    panel.add(tlStart);

    function kresliMenu() {
      const { c, ctx, t } = info;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#4fd1c5';
      ctx.font = 'bold 76px system-ui, sans-serif';
      ctx.fillText('Vyjmenovaná slova', 50, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = '38px system-ui, sans-serif';
      const radky = [
        'Ke tobě letí slovo s chybějícím písmenem.',
        'Než doletí, pošli ho do správné brány:',
        'vlevo  i / í   ·   vpravo  y / ý',
        'Máš tři životy. Každé správné slovo hru zrychlí.',
        'V brýlích míř paprskem na bránu a zmáčkni spoušť.',
      ];
      radky.forEach((r, i) => { ctx.fillStyle = i === 2 ? '#ffd36b' : '#ffffff'; ctx.fillText(r, 50, 140 + i * 58); });
      ctx.fillStyle = '#9fd4ff';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillText(`Rekord: ${nacti()} bodů`, 50, 450);
      t.needsUpdate = true;
    }
    function kresliKonec(rekord) {
      const { c, ctx, t } = info;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4fd1c5';
      ctx.font = 'bold 70px system-ui, sans-serif';
      ctx.fillText('Konec hry', c.width / 2, 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 90px system-ui, sans-serif';
      ctx.fillText(`${body} bodů`, c.width / 2, 112);
      ctx.fillStyle = rekord ? '#7dffb0' : '#9fd4ff';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(rekord ? 'Nový rekord!' : `Rekord: ${nacti()}`, c.width / 2, 216);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd36b';
      ctx.font = 'bold 36px system-ui, sans-serif';
      ctx.fillText('Zapamatuj si správně:', 50, 280);
      ctx.font = '36px system-ui, sans-serif';
      const seznam = chyby.slice(-8);
      seznam.forEach((s, i) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(s, 70 + (i % 2) * 460, 330 + Math.floor(i / 2) * 50);
      });
      if (!seznam.length) { ctx.fillStyle = '#7dffb0'; ctx.fillText('Žádná chyba – výborně!', 70, 330); }
      t.needsUpdate = true;
      tlStart.userData.text = 'Hrát znovu';
      tlStart.userData.kresli();
    }

    // ---------- průběh hry ----------
    function dalsiSlovo() {
      if (!balicek.length) balicek = [...SLOVA].sort(() => Math.random() - 0.5);
      slovo = rozloz(balicek.pop());
      letiCas = 0; odlet = null;
      karta.position.copy(START);
      karta.scale.setScalar(1);
      karta.visible = true;
      kresliKartu(slovo.mezera);
    }
    function start() {
      stav = 'hra'; body = 0; serie = 0; zivoty = ZIVOTU; doba = 6; chyby = [];
      panel.visible = false;
      branaI.visible = branaY.visible = hud.mesh.visible = true;
      kresliHud();
      dalsiSlovo();
    }
    function konec() {
      stav = 'konec';
      karta.visible = false;
      branaI.visible = branaY.visible = hud.mesh.visible = false;
      const rekord = body > nacti();
      if (rekord) uloz(body);
      kresliKonec(rekord);
      panel.visible = true;
      zvukKonec();
    }
    function odpovez(typ) {
      if (stav !== 'hra' || !slovo || odlet) return;
      const dobre = typ === slovo.typ;
      if (dobre) {
        serie++;
        body += 10 + Math.min(serie - 1, 10);
        doba = Math.max(2.2, doba * 0.95);
        zvukSpravne();
        kresliKartu(slovo.cele, '#7dffb0', '#7dffb0');
      } else {
        serie = 0; zivoty--;
        chyby.push(slovo.cele);
        zvukChyba();
        kresliKartu(slovo.cele, '#ff8080', '#ff8080');
      }
      // karta odletí k bráně, kterou hráč zvolil (při vypršení času dolů)
      odlet = { cil: typ === 'i' ? branaI.position.clone() : typ === 'y' ? branaY.position.clone() : new THREE.Vector3(0, 0.3, -1.6), cas: 0, odkud: karta.position.clone() };
      kresliHud(dobre ? '' : `Správně: ${slovo.cele}`);
    }

    // šipky na klávesnici
    const klavesa = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'i' || e.key === 'I') odpovez('i');
      else if (e.key === 'ArrowRight' || e.key === 'y' || e.key === 'Y') odpovez('y');
      else if ((e.key === 'Enter' || e.key === ' ') && stav !== 'hra') start();
    };
    window.addEventListener('keydown', klavesa);

    // výchozí stav
    karta.visible = false;
    branaI.visible = branaY.visible = hud.mesh.visible = false;
    kresliMenu();

    return {
      koren,
      cile: () => (stav === 'hra' ? [branaI, branaY] : [tlStart]),
      kamera: { pozice: [0, 1.6, 0.7], cil: [0, 1.5, -1.6] },

      aktualizuj(dt) {
        animujHriste(dt);
        if (stav !== 'hra' || !slovo) return;
        if (odlet) {
          odlet.cas += dt;
          const k = Math.min(1, odlet.cas / 0.45);
          karta.position.lerpVectors(odlet.odkud, odlet.cil, k);
          karta.scale.setScalar(1 - k * 0.6);
          if (k >= 1) { if (zivoty <= 0) konec(); else { kresliHud(); dalsiSlovo(); } }
          return;
        }
        letiCas += dt;
        const k = Math.min(1, letiCas / doba);
        karta.position.lerpVectors(START, CIL, k);
        karta.lookAt(0, 1.6, 0.5);
        if (k >= 1) odpovez('cas');                        // nestihl – počítá se jako chyba
      },
      zrus() { window.removeEventListener('keydown', klavesa); },
    };
  },
};
