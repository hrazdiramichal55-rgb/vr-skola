// =====================================================================
//  SEKCE: Matematická střelnice
//  Nahoře je příklad, před hráčem se vznáší pět terčů s čísly.
//  Správný terč sestřelí paprskem a spouští (na PC kliknutím).
//  Kolo trvá 60 sekund, série správných odpovědí přidává body navíc.
//  Úrovně a jejich příklady lze upravit v poli UROVNE.
// =====================================================================
import * as THREE from 'three';
import { vytvorTlacitko, vytvorPanel, pozadiPanelu, canvasTextura } from '../ui.js';
import { hriste } from '../prostredi.js';
import { zvukSpravne, zvukChyba, zvukKonec } from '../zvuk.js';

const DELKA_KOLA = 60;            // sekund
const POCET_TERCU = 5;
const nahodne = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const zamichej = (pole) => { for (let i = pole.length - 1; i > 0; i--) { const j = nahodne(0, i); [pole[i], pole[j]] = [pole[j], pole[i]]; } return pole; };

// priklad() vrací [text příkladu, správný výsledek]
const UROVNE = [
  { nazev: 'Do 20', popis: '+ a − · 1.–2. třída', priklad() {
    if (Math.random() < 0.5) { const a = nahodne(0, 20), b = nahodne(0, 20 - a); return [`${a} + ${b}`, a + b]; }
    const a = nahodne(1, 20), b = nahodne(0, a); return [`${a} − ${b}`, a - b];
  } },
  { nazev: 'Násobilka', popis: '2.–3. třída', priklad() {
    const a = nahodne(2, 10), b = nahodne(2, 10); return [`${a} · ${b}`, a * b];
  } },
  { nazev: 'Dělení', popis: '3.–4. třída', priklad() {
    const b = nahodne(2, 10), q = nahodne(1, 10); return [`${b * q} : ${b}`, q];
  } },
  { nazev: 'Do 1000', popis: '+ a − · 3.–5. třída', priklad() {
    if (Math.random() < 0.5) { const a = nahodne(100, 800), b = nahodne(11, 199); return [`${a} + ${b}`, a + b]; }
    const a = nahodne(200, 999), b = nahodne(11, 199); return [`${a} − ${b}`, a - b];
  } },
];

// pět různých čísel: správné a „podobná“ špatná
function moznosti(spravne) {
  const s = new Set([spravne]);
  const posuny = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5, 9, 11];
  let pokusu = 0;
  while (s.size < POCET_TERCU) {
    const p = pokusu++ < 40 ? posuny[nahodne(0, posuny.length - 1)] : nahodne(-25, 25);
    const v = spravne + p;
    if (v >= 0) s.add(v);
  }
  return zamichej([...s]);
}

const nacti = (k) => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } };
const uloz = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* bez ukládání */ } };
const KLIC = (i) => `vr-skola-strelnice-${i}`;

export default {
  id: 'matematika',
  nazev: 'Matematika',
  popis: 'Střelnice příkladů',
  barva: '#ffb547',
  napovedaPC: 'Vyber úroveň. Nahoře se objeví příklad – klikni na terč se správným výsledkem. Kolo trvá 60 sekund, za sérii správných odpovědí jsou body navíc.',

  spust(app) {
    const koren = new THREE.Group();
    const animujHriste = hriste(koren, app.scene, { nahore: 0x2a4fa8, dole: 0x0b1430, mrizka: 0xffb547 });

    let stav = 'menu', uroven = 0, body = 0, serie = 0, spravne = 0, spatne = 0, zbyva = DELKA_KOLA, vysledek = 0, textPrikladu = '';
    let posledniSekunda = -1, cas = 0;

    // ---------- tabule s příkladem ----------
    const tabule = vytvorPanel(1.5, 0.5);
    tabule.mesh.position.set(0, 2.25, -3.0);
    tabule.mesh.lookAt(0, 1.6, 0);
    koren.add(tabule.mesh);
    function kresliTabuli() {
      const { c, ctx, t } = tabule;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#9fd4ff';
      ctx.font = 'bold 38px system-ui, sans-serif';
      ctx.fillText(`Body ${body}`, 40, 26);
      ctx.textAlign = 'center';
      ctx.fillText(serie >= 2 ? `Série ×${serie}` : UROVNE[uroven].nazev, c.width / 2, 26);
      ctx.textAlign = 'right';
      ctx.fillStyle = zbyva <= 10 ? '#ff8080' : '#9fd4ff';
      ctx.fillText(`Čas ${Math.ceil(zbyva)} s`, c.width - 40, 26);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 150px system-ui, sans-serif';
      ctx.fillText(`${textPrikladu} = ?`, c.width / 2, 110);
      ctx.textAlign = 'left';
      // ukazatel času
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(40, c.height - 40, c.width - 80, 14);
      ctx.fillStyle = zbyva <= 10 ? '#ff8080' : '#ffb547';
      ctx.fillRect(40, c.height - 40, (c.width - 80) * Math.max(0, zbyva / DELKA_KOLA), 14);
      t.needsUpdate = true;
    }

    // ---------- terče ----------
    const SLOTY = [];
    for (const y of [1.0, 1.55]) for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) SLOTY.push(new THREE.Vector3(x + (y > 1.2 ? 0.4 : 0), y, -2.6 - Math.abs(x) * 0.15));
    const BARVY = ['#ff5e5e', '#ffb547', '#4fd1c5', '#7c8cff', '#e07bff'];
    const terce = [];
    for (let i = 0; i < POCET_TERCU; i++) {
      const tex = canvasTextura(256, 256);
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.25, 48), new THREE.MeshBasicMaterial({ map: tex.t, transparent: true, side: THREE.DoubleSide }));
      koren.add(mesh);
      const terc = { mesh, tex, barva: BARVY[i], hodnota: 0, zaklad: new THREE.Vector3(), faze: Math.random() * 6, chyba: 0, praskl: 0 };
      mesh.userData.terc = terc;
      terce.push(terc);
    }
    function kresliTerc(terc, cervena = false) {
      const { c, ctx, t } = terc.tex;
      ctx.clearRect(0, 0, 256, 256);
      const kruhy = cervena ? ['#ff3b3b', '#ffffff', '#ff3b3b'] : [terc.barva, '#ffffff', terc.barva];
      kruhy.forEach((barva, i) => { ctx.beginPath(); ctx.arc(128, 128, 126 - i * 14, 0, Math.PI * 2); ctx.fillStyle = barva; ctx.fill(); });
      ctx.beginPath(); ctx.arc(128, 128, 84, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      const text = String(terc.hodnota);
      ctx.fillStyle = '#10182e';
      ctx.font = `bold ${text.length > 3 ? 62 : text.length > 2 ? 78 : 100}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 136);
      t.needsUpdate = true;
    }

    // ---------- částice při zásahu ----------
    const castice = [];
    const geoCastice = new THREE.SphereGeometry(0.025, 8, 6);
    function vybuch(pozice, barva) {
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(geoCastice, new THREE.MeshBasicMaterial({ color: barva, transparent: true }));
        m.position.copy(pozice);
        m.userData.v = new THREE.Vector3().randomDirection().multiplyScalar(1 + Math.random() * 1.5);
        m.userData.zivot = 0.6;
        koren.add(m);
        castice.push(m);
      }
    }

    function novyPriklad() {
      const [text, vys] = UROVNE[uroven].priklad();
      textPrikladu = text; vysledek = vys;
      const cisla = moznosti(vys);
      const sloty = zamichej([...SLOTY]).slice(0, POCET_TERCU);
      terce.forEach((terc, i) => {
        terc.hodnota = cisla[i];
        terc.zaklad.copy(sloty[i]);
        terc.mesh.position.copy(sloty[i]);
        terc.mesh.lookAt(0, 1.6, 0);
        terc.mesh.scale.setScalar(0.01);
        terc.praskl = 0.25;           // nový terč „vyskočí“
        terc.chyba = 0;
        kresliTerc(terc);
      });
      kresliTabuli();
    }

    // ---------- nabídka a výsledky ----------
    const menu = new THREE.Group();
    menu.position.set(0, 1.45, -1.6);
    menu.lookAt(0, 1.6, 0);
    koren.add(menu);
    const menuPanel = vytvorPanel(1.0, 0.62);
    menuPanel.mesh.position.y = 0.06;
    menu.add(menuPanel.mesh);
    const tlUrovne = UROVNE.map((u, i) => {
      const b = vytvorTlacitko(u.nazev, u.popis, 0.44, 0.1, () => spustKolo(i), { pismo: 60, podpismo: 30, akcent: BARVY[i] });
      b.position.set(i % 2 ? 0.235 : -0.235, -0.01 - Math.floor(i / 2) * 0.115, 0.004);
      menu.add(b);
      return b;
    });
    function kresliMenu() {
      const { c, ctx, t } = menuPanel;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffb547';
      ctx.font = 'bold 70px system-ui, sans-serif';
      ctx.fillText('Matematická střelnice', 50, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = '34px system-ui, sans-serif';
      ctx.fillText('Sestřel terč se správným výsledkem. Kolo trvá 60 sekund.', 50, 130);
      ctx.fillStyle = '#9fd4ff';
      ctx.fillText('Vyber úroveň:', 50, 180);
      t.needsUpdate = true;
      tlUrovne.forEach((b, i) => { b.userData.podtext = `${UROVNE[i].popis} · rekord ${nacti(KLIC(i))}`; b.userData.kresli(); });
    }

    const konec = new THREE.Group();
    konec.position.copy(menu.position);
    konec.quaternion.copy(menu.quaternion);
    koren.add(konec);
    const konecPanel = vytvorPanel(1.0, 0.5);
    konecPanel.mesh.position.y = 0.1;
    konec.add(konecPanel.mesh);
    const tlZnovu = vytvorTlacitko('Hrát znovu', '', 0.36, 0.09, () => spustKolo(uroven), { pismo: 70, naStred: true, akcent: '#7dffb0' });
    tlZnovu.position.set(-0.2, -0.22, 0.004);
    const tlJina = vytvorTlacitko('Jiná úroveň', '', 0.36, 0.09, () => ukazMenu(), { pismo: 64, naStred: true });
    tlJina.position.set(0.2, -0.22, 0.004);
    konec.add(tlZnovu, tlJina);

    function kresliKonec(rekord) {
      const { c, ctx, t } = konecPanel;
      pozadiPanelu(ctx, c.width, c.height);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffb547';
      ctx.font = 'bold 72px system-ui, sans-serif';
      ctx.fillText('Konec kola!', c.width / 2, 34);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 110px system-ui, sans-serif';
      ctx.fillText(`${body} bodů`, c.width / 2, 128);
      ctx.font = '38px system-ui, sans-serif';
      ctx.fillStyle = '#cfe3ff';
      const presnost = spravne + spatne ? Math.round(100 * spravne / (spravne + spatne)) : 0;
      ctx.fillText(`Správně ${spravne} · špatně ${spatne} · přesnost ${presnost} %`, c.width / 2, 270);
      ctx.fillStyle = rekord ? '#7dffb0' : '#9fd4ff';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillText(rekord ? 'Nový rekord!' : `Rekord: ${nacti(KLIC(uroven))}`, c.width / 2, 336);
      ctx.textAlign = 'left';
      t.needsUpdate = true;
    }

    function ukazMenu() {
      stav = 'menu';
      menu.visible = true; konec.visible = false; tabule.mesh.visible = false;
      terce.forEach((t) => { t.mesh.visible = false; });
      kresliMenu();
    }
    function spustKolo(i) {
      uroven = i; stav = 'hra';
      body = 0; serie = 0; spravne = 0; spatne = 0; zbyva = DELKA_KOLA; posledniSekunda = -1;
      menu.visible = false; konec.visible = false; tabule.mesh.visible = true;
      terce.forEach((t) => { t.mesh.visible = true; });
      novyPriklad();
    }
    function ukonci() {
      stav = 'konec';
      terce.forEach((t) => { t.mesh.visible = false; });
      tabule.mesh.visible = false;
      const rekord = body > nacti(KLIC(uroven));
      if (rekord) uloz(KLIC(uroven), body);
      kresliKonec(rekord);
      konec.visible = true;
      zvukKonec();
    }

    function zasah(terc) {
      if (stav !== 'hra' || terc.praskl > 0) return;
      if (terc.hodnota === vysledek) {
        serie++; spravne++;
        body += 10 + 2 * Math.min(serie - 1, 10);
        vybuch(terc.mesh.position, terc.barva);
        zvukSpravne();
        novyPriklad();
      } else {
        serie = 0; spatne++;
        body = Math.max(0, body - 5);
        terc.chyba = 0.45;
        kresliTerc(terc, true);
        zvukChyba();
        kresliTabuli();
      }
    }

    ukazMenu();

    return {
      koren,
      cile: () => stav === 'menu' ? tlUrovne : stav === 'konec' ? [tlZnovu, tlJina] : terce.map((t) => t.mesh),
      kamera: { pozice: [0, 1.6, 0.5], cil: [0, 1.55, -2.0] },

      priVyberu(obj) { if (obj.userData.terc) zasah(obj.userData.terc); },

      aktualizuj(dt) {
        cas += dt;
        animujHriste(dt);
        for (let i = castice.length - 1; i >= 0; i--) {
          const m = castice[i];
          m.userData.zivot -= dt;
          m.position.addScaledVector(m.userData.v, dt);
          m.material.opacity = Math.max(0, m.userData.zivot / 0.6);
          if (m.userData.zivot <= 0) { koren.remove(m); m.material.dispose(); castice.splice(i, 1); }
        }
        if (stav !== 'hra') return;
        zbyva -= dt;
        if (Math.ceil(zbyva) !== posledniSekunda) { posledniSekunda = Math.ceil(zbyva); kresliTabuli(); }
        if (zbyva <= 0) { ukonci(); return; }
        for (const terc of terce) {
          // terče se jemně pohupují
          terc.mesh.position.copy(terc.zaklad);
          terc.mesh.position.y += Math.sin(cas * 1.6 + terc.faze) * 0.05;
          terc.mesh.position.x += Math.sin(cas * 0.9 + terc.faze * 2) * 0.06;
          if (terc.praskl > 0) {
            terc.praskl = Math.max(0, terc.praskl - dt);
            terc.mesh.scale.setScalar(1 - terc.praskl / 0.25);
          }
          if (terc.chyba > 0) {
            terc.chyba -= dt;
            terc.mesh.position.x += Math.sin(cas * 60) * 0.02;   // zatřese se
            if (terc.chyba <= 0) kresliTerc(terc);
          }
        }
      },
    };
  },
};
