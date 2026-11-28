// =====================================================================
//  KOSTKOV – POSTAVIČKY
//  Kostičkové postavičky navržené v Dílně. Chodí po světě podle
//  zvoleného chování: chodí, skáče, chodí za hráčem, létá, stojí.
//  Všechno je v souřadnicích světa (1 = jeden blok).
// =====================================================================
import * as THREE from 'three';
import { stitek } from '../ui.js';

function texturaObliceje(px, pozadi) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const ctx = c.getContext('2d');
  ctx.fillStyle = pozadi; ctx.fillRect(0, 0, 16, 16);
  px.forEach((b, i) => { if (b) { ctx.fillStyle = b; ctx.fillRect(i % 16, i >> 4, 1, 1); } });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}
// barva ztmavená podle strany kostky (scéna nemá světla)
const odstin = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
function kvadr(w, h, d, barva, materialy) {
  const m = materialy || [0.8, 0.8, 1, 0.55, 0.9, 0.7].map((k) => new THREE.MeshBasicMaterial({ color: odstin(barva, k) }));
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  return mesh;
}

// Sestaví zvíře na čtyřech nohách (nebo s křídly, když létá). Dívá se ve směru +z.
export function sestavZvire(def) {
  const g = new THREE.Group();
  const telo = new THREE.Group(); g.add(telo);
  const s = def.velikost;
  telo.scale.setScalar(s);
  const noha = (x, z) => {
    const p = new THREE.Group(); p.position.set(x, 0.45, z);
    const k = kvadr(0.15, 0.45, 0.15, def.nohy); k.position.y = -0.225; p.add(k);
    telo.add(p); return p;
  };
  // pořadí: levá přední, pravá přední, levá zadní, pravá zadní
  const nohy = [noha(-0.17, 0.3), noha(0.17, 0.3), noha(-0.17, -0.3), noha(0.17, -0.3)];
  const trup = kvadr(0.5, 0.45, 0.9, def.telo); trup.position.y = 0.65; telo.add(trup);
  const ocas = kvadr(0.1, 0.1, 0.15, def.telo); ocas.position.set(0, 0.78, -0.52); telo.add(ocas);
  const tex = texturaObliceje(def.oblicej, def.hlava);
  const mHlava = [0.8, 0.8, 1, 0.55].map((k) => new THREE.MeshBasicMaterial({ color: odstin(def.hlava, k) }));
  const hlava = kvadr(0.4, 0.4, 0.4, def.hlava, [...mHlava, new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ color: odstin(def.hlava, 0.7) })]);
  hlava.position.set(0, 0.85, 0.58); telo.add(hlava);
  const kridla = [];
  if (def.chovani === 'leta') {
    for (const strana of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(0.25 * strana, 0.82, 0);
      const k = kvadr(0.6, 0.05, 0.5, def.nohy); k.position.x = 0.3 * strana; p.add(k);
      telo.add(p); kridla.push(p);
    }
  }
  g.userData = { nohy, ruce: [], kridla, hlava, vyska: 1.05 * s, zvire: true };
  return g;
}

// Sestaví postavičku. Dívá se ve směru +z.
export function sestavPostavu(def) {
  const g = new THREE.Group();
  const telo = new THREE.Group(); g.add(telo);
  const s = def.velikost;
  telo.scale.setScalar(s);
  const kloub = (x, y, w, h, barva) => {     // ruka nebo noha otáčená v rameni / kyčli
    const p = new THREE.Group(); p.position.set(x, y, 0);
    const k = kvadr(w, h, w, barva); k.position.y = -h / 2; p.add(k);
    telo.add(p); return p;
  };
  const nohy = [kloub(-0.13, 0.6, 0.23, 0.6, def.nohy), kloub(0.13, 0.6, 0.23, 0.6, def.nohy)];
  const trup = kvadr(0.5, 0.65, 0.28, def.telo); trup.position.y = 0.925; telo.add(trup);
  const ruce = [kloub(-0.34, 1.25, 0.18, 0.6, def.ruce), kloub(0.34, 1.25, 0.18, 0.6, def.ruce)];
  const tex = texturaObliceje(def.oblicej, def.hlava);
  const mHlava = [0.8, 0.8, 1, 0.55].map((k) => new THREE.MeshBasicMaterial({ color: odstin(def.hlava, k) }));
  const hlava = kvadr(0.5, 0.5, 0.5, def.hlava, [...mHlava, new THREE.MeshBasicMaterial({ map: tex }), new THREE.MeshBasicMaterial({ color: odstin(def.hlava, 0.7) })]);
  hlava.position.y = 1.5; telo.add(hlava);
  g.userData = { nohy, ruce, kridla: [], hlava, vyska: 1.75 * s };
  return g;
}

// Vytvoří správce postaviček.
//  mapa      – skupina, do které se postavičky přidají (souřadnice v blocích)
//  svetInfo  – { NX, NZ, NY, get(x,y,z), pevne(x,y,z), VODA, TRAVA, hash }
const HLADOVE = 300;   // po kolika sekundách bez krmení má zvíře hlad

export function vytvorPostavy(mapa, svetInfo) {
  const { NX, NZ, NY, get, pevne, VODA } = svetInfo;
  let seznam = [];

  // výška, na které se stojí v daném sloupci (první volné místo nad nejvyšším pevným blokem pod "y")
  function zem(x, z, odY) {
    const xi = Math.floor(x), zi = Math.floor(z);
    if (xi < 0 || zi < 0 || xi >= NX || zi >= NZ) return null;
    for (let y = Math.min(NY - 1, Math.floor(odY)); y >= 0; y--) if (pevne(xi, y, zi)) return y + 1;
    return 0;
  }
  const voda = (x, y, z) => get(Math.floor(x), Math.floor(y), Math.floor(z)) === VODA;
  const jeTrava = (id) => id === svetInfo.TRAVA || (svetInfo.TRAVY && svetInfo.TRAVY.has(id));
  const maxZdravi = (def) => Math.round(2 + (def.velikost || 1) * 4);
  // ulovené zvíře se za chvíli objeví jinde
  function noveMisto(def) {
    for (let pokus = 0; pokus < 60; pokus++) {
      const tx = 4 + Math.random() * (NX - 8), tz = 4 + Math.random() * (NZ - 8);
      if (def.chovani === 'plave') { const h = hladinaVody(tx, tz); if (h !== null && get(Math.floor(tx), h - 1, Math.floor(tz)) === VODA) return [tx, h - 0.6, tz]; continue; }
      const y = zem(tx, tz, NY - 1);
      if (y !== null && jeTrava(get(Math.floor(tx), y - 1, Math.floor(tz)))) return [tx, y, tz];
    }
    return null;
  }
  // nejvyšší blok vody ve sloupci (nebo null)
  function hladinaVody(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    for (let y = NY - 1; y >= 0; y--) { const id = get(xi, y, zi); if (id === VODA) return y; if (id && id !== VODA && pevne(xi, y, zi)) return null; }
    return null;
  }

  function zrus() {
    for (const p of seznam) {
      mapa.remove(p.g);
      p.g.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose(); x.dispose(); }); });
      if (p.bublina) { p.bublina.material.map.dispose(); p.bublina.material.dispose(); }
    }
    seznam = [];
  }

  // rozmístí postavičky na trávu (deterministicky podle seed)
  function rozmisti(defs, seed) {
    zrus();
    let n = 0;
    defs.forEach((def, di) => {
      const kolik = Math.round(def.pocet * (svetInfo.nasobekPoctu || 1));   // ve větším světě víc zvířat
      for (let k = 0; k < kolik; k++) {
        let x = NX / 2, z = NZ / 2;
        const voda = def.chovani === 'plave';
        let hladina = null;
        for (let pokus = 0; pokus < 80; pokus++) {
          const a = svetInfo.hash(di * 31 + k, pokus, seed + 555), b = svetInfo.hash(k * 17 + di, pokus, seed + 777);
          const tx = 4 + a * (NX - 8), tz = 4 + b * (NZ - 8);
          if (voda) {                                         // žralok: sloupec, kde je aspoň 2 bloky vody
            const h = hladinaVody(tx, tz);
            if (h !== null && get(Math.floor(tx), h - 1, Math.floor(tz)) === VODA) { x = tx; z = tz; hladina = h; break; }
            continue;
          }
          const y = zem(tx, tz, NY - 1);
          if (y !== null && jeTrava(get(Math.floor(tx), y - 1, Math.floor(tz)))) { x = tx; z = tz; break; }   // jen na trávu (i zasněženou)
        }
        if (voda && hladina === null) continue;              // ve světě není voda
        const g = def.zvire ? sestavZvire(def) : sestavPostavu(def);
        if (voda) g.userData.nohy.forEach((n) => { n.visible = false; });
        mapa.add(g);
        const y = voda ? hladina - 0.6 : zem(x, z, NY - 1) ?? NY - 2;
        g.position.set(x, y, z);
        seznam.push({ def, g, x, y, z, smer: svetInfo.hash(n, 3, seed) * Math.PI * 2, vy: 0, naZemi: true,
          cas: 0, dalsiOtocka: 1 + k, faze: 0, jde: true, bublina: null, bublinaCas: 0, dalsiRec: 2 + k * 3,
          hlad: svetInfo.hash(n, 9, seed) * 120, produktZa: null, textBubliny: '', zdravi: maxZdravi(def), mrtvy: false, znovu: 0 });
        n++;
      }
    });
  }

  function rekni(p, text = p.def.rec) {
    if (!text) return;
    if (text === p.def.rec) svetInfo.priReci?.(p.def);
    if (p.bublina && p.textBubliny !== text) {             // jiný text = nová bublina
      p.g.remove(p.bublina); p.bublina.material.map.dispose(); p.bublina.material.dispose(); p.bublina = null;
    }
    if (!p.bublina) {
      p.textBubliny = text;
      p.bublina = stitek(text, { sirka: 0.9, pismo: 36 });
      p.bublina.material.depthTest = false;
      p.bublina.renderOrder = 5;
      p.g.add(p.bublina);
    }
    p.bublina.position.y = p.g.userData.vyska + 0.6;
    p.bublina.visible = true;
    p.bublinaCas = 3.5;
  }

  // dt = čas snímku, hrac = { x, y, z } v blocích (nebo null), gravitace z pravidel
  function aktualizuj(dt, hrac, gravitace) {
    const ochoceno = svetInfo.ochoceno ? svetInfo.ochoceno() : true;
    for (const p of seznam) {
      const d = p.def;
      p.cas += dt;
      if (p.mrtvy) {                                          // ulovené: po čase se objeví jinde
        if (p.cas > p.znovu) {
          const m = noveMisto(d);
          if (m) { [p.x, p.y, p.z] = m; p.mrtvy = false; p.zdravi = maxZdravi(d); p.g.visible = true; p.strach = 0; }
          else p.znovu = p.cas + 30;
        }
        continue;
      }
      // zvířata ze statku jsou divoká a plachá, dokud lidé neobjeví chov zvířat
      const plache = !!d.produkt && !ochoceno;
      let rychlost = d.rychlost;
      const kHraci = hrac ? Math.hypot(hrac.x - p.x, hrac.z - p.z) : Infinity;
      const dravec = d.chovani === 'utoci' || d.chovani === 'plave';
      // dravec honí hráče (jen v Přežití uvnitř světa); žralok jen ve vodě
      // pes (ochočený vlk) dravce zažene; vlk, kterého hráč krmí, chvíli neútočí
      if (dravec && !p.pes && seznam.some((q) => q.pes && !q.mrtvy && Math.hypot(q.x - p.x, q.z - p.z) < 6)) { if (!(p.strach > 0)) rekni(p, 'Grr…'); p.strach = 3; }
      const honi = dravec && !p.pes && !(p.mirny > p.cas) && hrac?.ohrozeny && !(p.strach > 0) && kHraci < (d.chovani === 'plave' ? 10 : 8)
        && (d.chovani !== 'plave' || hrac.veVode) && Math.abs(hrac.y - p.y) < 4;
      if (honi && !p.honi) rekni(p, d.zvuk || 'Grrr!');
      p.honi = honi;
      // --- kam jít ---
      if (p.strach > 0 && hrac) {                             // dostal ránu → utíká
        p.strach -= dt;
        p.smer = Math.atan2(p.x - hrac.x, p.z - hrac.z);
        rychlost = d.rychlost * 1.8; p.jde = true;
      } else if (honi) {
        p.smer = Math.atan2(hrac.x - p.x, hrac.z - p.z); p.jde = true;
        rychlost = kHraci < 1.2 ? 0 : d.rychlost * 1.3;
        if (kHraci < 1.6 && p.cas > (p.dalsiUtok || 0)) { p.dalsiUtok = p.cas + 1.6; svetInfo.priUtoku?.(d, p); }
      } else if (d.chovani === 'stoji') {
        rychlost = 0;
        if (p.cas > p.dalsiOtocka) { p.smer += (Math.random() - 0.5) * 2; p.dalsiOtocka = p.cas + 2 + Math.random() * 3; }
      } else if ((d.chovani === 'utika' || plache) && hrac && Math.hypot(hrac.x - p.x, hrac.z - p.z) < 5) {
        p.smer = Math.atan2(p.x - hrac.x, p.z - hrac.z) + Math.sin(p.cas * 3) * 0.3;   // pryč od hráče
        rychlost = d.rychlost * 1.6; p.jde = true;
      } else if (d.zvire && hrac?.lakadlo && !plache && d.chovani !== 'leta' && Math.hypot(hrac.x - p.x, hrac.z - p.z) < 7) {
        const dx = hrac.x - p.x, dz = hrac.z - p.z;       // hráč drží obilí → zvíře jde za ním
        p.smer = Math.atan2(dx, dz); p.jde = true;
        if (Math.hypot(dx, dz) < 1.6) rychlost = 0;
      } else if (d.chovani === 'nasleduje' && hrac) {
        const dx = hrac.x - p.x, dz = hrac.z - p.z, dist = Math.hypot(dx, dz);
        p.smer = Math.atan2(dx, dz);
        if (dist < 2.2) rychlost = 0;
        else if (p.pes) rychlost = d.rychlost * (dist > 6 ? 2 : 1.2);
        if (p.pes && dist > 24) { p.x = hrac.x - Math.sin(p.smer) * 2; p.z = hrac.z - Math.cos(p.smer) * 2; p.y = zem(p.x, p.z, hrac.y + 2) ?? hrac.y; }   // pes doběhne
        if (p.pes && p.cas > (p.dalsiStek || 0)) {                 // pes štěká, když se blíží dravec
          const q = seznam.find((o) => !o.mrtvy && !o.pes && (o.def.chovani === 'utoci') && Math.hypot(o.x - hrac.x, o.z - hrac.z) < 12);
          if (q) { rekni(p, 'Haf! Haf!'); p.dalsiStek = p.cas + 15; svetInfo.priSteku?.(q.def); }
        }
      } else if (p.cas > p.dalsiOtocka) {
        p.jde = Math.random() > 0.25;
        p.smer += (Math.random() - 0.5) * 2.5;
        p.dalsiOtocka = p.cas + 1.5 + Math.random() * 3;
      }
      if (!p.jde && d.chovani !== 'nasleduje' && !(d.zvire && hrac?.lakadlo)) rychlost = 0;

      // --- pohyb po zemi ---
      const krok = rychlost * dt;
      if (krok > 0 && d.zvire && d.chovani !== 'leta' && d.chovani !== 'plave') {   // stopy (ve sněhu je kreslí hra)
        p.ujito = (p.ujito || 0) + krok;
        if (p.ujito > 0.6 * (d.velikost || 1)) { p.ujito = 0; p.leva = !p.leva; svetInfo.priKroku?.(p); }
      }
      if (krok > 0) {
        const nx = p.x + Math.sin(p.smer) * krok, nz = p.z + Math.cos(p.smer) * krok;
        const okraj = nx < 1 || nz < 1 || nx > NX - 1 || nz > NZ - 1;
        if (d.chovani === 'leta') {
          if (!okraj) { p.x = nx; p.z = nz; } else p.smer += Math.PI;
        } else if (d.chovani === 'plave') {                   // žralok: jen tam, kde je voda
          if (!okraj && voda(nx, p.y + 0.3, nz)) { p.x = nx; p.z = nz; } else p.smer += Math.PI / 2 + Math.random() * Math.PI;
        } else {
          const cil = okraj ? null : zem(nx, nz, p.y + 1.01);
          if (cil === null || cil - p.y > 1.01 || voda(nx, cil, nz) || voda(nx, cil - 1, nz) || svetInfo.ohrada?.(nx, p.y + 0.5, nz)) {
            p.smer += Math.PI / 2 + Math.random() * Math.PI;      // zeď, voda nebo okraj → otočit se
          } else {
            p.x = nx; p.z = nz;
            if (cil > p.y + 0.01 && p.naZemi) p.y = cil;         // vyleze na schod
          }
        }
      }

      // --- výška ---
      const podnozi = zem(p.x, p.z, p.y + 0.5) ?? 0;
      if (d.chovani === 'plave') {                            // drží se pod hladinou, za hráčem se potopí
        const h = hladinaVody(p.x, p.z);
        const cilY = honi ? Math.max(podnozi, Math.min((h ?? p.y) - 0.6, hrac.y)) : (h ?? p.y) - 0.6;
        p.y += (cilY - p.y) * Math.min(1, dt * 2);
      } else if (d.chovani === 'leta') {
        const cilY = podnozi + 3 + Math.sin(p.cas * 1.3) * 0.6;
        p.y += (cilY - p.y) * Math.min(1, dt * 2);
      } else {
        if (d.chovani === 'skace' && p.naZemi && p.cas % 1.1 < dt * 1.5) { p.vy = 5.5; p.naZemi = false; }
        p.vy -= gravitace * dt;
        p.y += p.vy * dt;
        if (p.y <= podnozi) { p.y = podnozi; p.vy = 0; p.naZemi = true; } else if (p.y > podnozi + 0.05) p.naZemi = false;
      }

      // --- vykreslení a animace ---
      p.g.position.set(p.x, p.y, p.z);
      p.g.rotation.y = p.smer;
      const pohyb = krok > 0 || d.chovani === 'leta' || d.chovani === 'plave';
      p.faze += pohyb ? dt * (4 + rychlost * 2) : 0;
      const kyv = pohyb ? Math.sin(p.faze) * 0.6 : 0;
      const { nohy, ruce, kridla } = p.g.userData;
      nohy.forEach((n, i) => { n.rotation.x = (i === 0 || i === 3 ? 1 : -1) * kyv; });   // u zvířat se střídají úhlopříčky
      ruce.forEach((r, i) => { r.rotation.x = (i ? 1 : -1) * kyv; });
      if (d.chovani === 'leta') {
        const mav = Math.sin(p.cas * 10) * 0.7;
        if (ruce.length) { ruce[0].rotation.z = -1.2 - mav * 0.5; ruce[1].rotation.z = 1.2 + mav * 0.5; }
        kridla.forEach((k, i) => { k.rotation.z = (i ? 1 : -1) * mav; });
      }

      // --- řeč, když je hráč blízko ---
      if (hrac && d.rec) {
        const dist = Math.hypot(hrac.x - p.x, hrac.z - p.z, (hrac.y - p.y) * 0.5);
        if (dist < 3.5 && p.cas > p.dalsiRec) { rekni(p); p.dalsiRec = p.cas + 9; }
      }
      // --- statek: hlad a co zvíře dá po nakrmení ---
      if (d.zvire) {
        p.hlad += dt;
        if (p.produktZa !== null && p.cas > p.produktZa) {
          p.produktZa = null;
          svetInfo.priProduktu?.(d, p);
        }
        if (hrac && !dravec && d.produkt && ochoceno && p.hlad > HLADOVE && p.cas > p.dalsiRec && Math.hypot(hrac.x - p.x, hrac.z - p.z) < 6) {
          rekni(p, d.n + ': Mám hlad! Dej mi obilí.'); p.dalsiRec = p.cas + 25;
        }
      }
      if (p.bublina && p.bublinaCas > 0) {
        p.bublinaCas -= dt;
        if (p.bublinaCas <= 0) p.bublina.visible = false;
      }
    }
  }

  // na které zvíře míří paprsek (paprsek ve světových souřadnicích)
  const krabice = new THREE.Box3(), bod = new THREE.Vector3();
  function zvireNaPaprsku(ray, maxVzdalenost = Infinity) {
    let nej = null, nejD = maxVzdalenost;
    for (const p of seznam) {
      if (!p.def.zvire || p.mrtvy) continue;
      krabice.setFromObject(p.g);
      if (!ray.intersectBox(krabice, bod)) continue;
      const vzd = bod.distanceTo(ray.origin);
      if (vzd < nejD) { nejD = vzd; nej = p; }
    }
    return nej;
  }
  // nakrmení: vrací 'nakrmeno', 'syte' nebo null (nemíří na zvíře)
  function nakrm(ray, maxVzdalenost) {
    const p = zvireNaPaprsku(ray, maxVzdalenost);
    if (!p) return null;
    if (!p.def.produkt || (svetInfo.ochoceno && !svetInfo.ochoceno())) { rekni(p, p.def.produkt ? 'Je divoké a nevěří ti.' : 'Tohle zvíře se ochočit nedá.'); p.strach = 3; return 'divoke'; }
    if (p.hlad < 60) { rekni(p, 'Už jsem najedená, díky!'); p.dalsiRec = p.cas + 4; return 'syte'; }
    p.hlad = 0;
    if (p.def.produkt) p.produktZa = p.cas + 12 + Math.random() * 10;
    rekni(p, 'Mňam! ♥'); p.dalsiRec = p.cas + 6;
    return 'nakrmeno';
  }
  // hráč udeřil do zvířete: uteče a chvíli dá pokoj
  // rána: lovné zvíře ztrácí zdraví a po posledním zásahu padne (zmizí v obláčku, zbude maso a kožešina)
  function uder(ray, maxVzdalenost, sila = 1) {
    const p = zvireNaPaprsku(ray, maxVzdalenost);
    if (!p) return null;
    if (p.pes) { rekni(p, 'Kňuč!'); return null; }               // psa neuhodíš
    if (p.def.lovne) {
      p.zdravi -= sila;
      if (p.zdravi <= 0) {
        p.mrtvy = true; p.g.visible = false; p.znovu = p.cas + 90 + Math.random() * 60;
        if (p.bublina) p.bublina.visible = false;
        svetInfo.priUlovu?.(p.def, { x: p.x, y: p.y, z: p.z });
        return { ...p.def, ulovil: true };
      }
    }
    p.strach = p.def.chovani === 'utoci' || p.def.chovani === 'plave' ? 8 : 3;
    p.honi = false;
    p.x += ray.direction.x * 0.6; p.z += ray.direction.z * 0.6;
    if (p.def.chovani !== 'plave' && p.def.chovani !== 'leta') { p.vy = 3; p.naZemi = false; }
    return p.def;
  }
  // krmení masem: vlka jde krmením ochočit (3×), pak se z něj stane pes
  function nakrmMasem(ray, maxVzdalenost) {
    const p = zvireNaPaprsku(ray, maxVzdalenost);
    if (!p || p.pes) return null;
    if (p.def.n !== 'Vlk') return { jine: true, def: p.def };
    p.krmen = (p.krmen || 0) + 1; p.mirny = p.cas + 120; p.honi = false; p.strach = 0;
    rekni(p, p.krmen >= 3 ? '♥ ♥ ♥' : p.krmen === 2 ? 'Vrtí ocasem…' : 'Čmuchá… a sní to.');
    return { vlk: true, krat: p.krmen, p };
  }
  // z vlka se stane pes: jiná barva, chodí za hráčem, štěká na dravce
  function udelejPsa(p, vzor) {
    mapa.remove(p.g);
    p.g.traverse((o) => { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.map?.dispose(); x.dispose(); }); });
    if (p.bublina) { p.bublina.material.map.dispose(); p.bublina.material.dispose(); p.bublina = null; }
    p.def = vzor; p.pes = true; p.zdravi = 99; p.strach = 0;
    p.g = sestavZvire(vzor); mapa.add(p.g); p.g.position.set(p.x, p.y, p.z);
    rekni(p, 'Haf! ♥');
  }
  // pes uložený ve hře: objeví se vedle hráče
  function pridejPsa(vzor, x, y, z) {
    if (seznam.some((q) => q.pes)) return;
    const g = sestavZvire(vzor); mapa.add(g); g.position.set(x, y, z);
    seznam.push({ def: vzor, g, x, y, z, smer: 0, vy: 0, naZemi: true, cas: 0, dalsiOtocka: 1, faze: 0, jde: true, bublina: null, bublinaCas: 0,
      dalsiRec: 5, hlad: 0, produktZa: null, textBubliny: '', zdravi: 99, mrtvy: false, znovu: 0, pes: true });
  }
  const hladovych = () => (svetInfo.ochoceno && !svetInfo.ochoceno() ? 0 : seznam.filter((p) => p.def.zvire && p.def.produkt && !p.mrtvy && p.hlad > HLADOVE).length);

  return { rozmisti, aktualizuj, zrus, nakrm, nakrmMasem, udelejPsa, pridejPsa, zvireNaPaprsku, hladovych, uder, get pocet() { return seznam.length; }, get seznam() { return seznam; } };
}
