// Společné „herní hřiště“ pro hry: obloha s přechodem barev, podlaha s mřížkou a světla.
import * as THREE from 'three';

export function hriste(koren, scene, { nahore = 0x1b2a6b, dole = 0x0a0f24, podlaha = 0x111a33, mrizka = 0x2d4a8a } = {}) {
  scene.background = new THREE.Color(dole);

  const geo = new THREE.SphereGeometry(60, 32, 16);
  const poz = geo.attributes.position, barvy = [];
  const a = new THREE.Color(nahore), b = new THREE.Color(dole), c = new THREE.Color();
  for (let i = 0; i < poz.count; i++) {
    const t = THREE.MathUtils.clamp(poz.getY(i) / 60 * 1.4 + 0.25, 0, 1);
    c.copy(b).lerp(a, t);
    barvy.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(barvy, 3));
  koren.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));

  const zem = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: podlaha, roughness: 0.9 }));
  zem.rotation.x = -Math.PI / 2;
  koren.add(zem);
  const sit = new THREE.GridHelper(60, 60, mrizka, mrizka);
  sit.material.transparent = true; sit.material.opacity = 0.35;
  sit.position.y = 0.003;
  koren.add(sit);

  koren.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.4));
  const slunce = new THREE.DirectionalLight(0xffffff, 1.5);
  slunce.position.set(2, 5, 3);
  koren.add(slunce);

  // pár vznášejících se ozdobných kostek v dálce
  const kostky = [];
  const mat = new THREE.MeshStandardMaterial({ color: mrizka, emissive: mrizka, emissiveIntensity: 0.6, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 14; i++) {
    const u = (i / 14) * Math.PI * 2, r = 9 + (i % 3) * 3;
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat);
    k.position.set(Math.sin(u) * r, 2 + (i % 4) * 1.2, -Math.cos(u) * r);
    k.userData.rychlost = 0.2 + (i % 5) * 0.08;
    koren.add(k);
    kostky.push(k);
  }
  return (dt) => kostky.forEach((k) => { k.rotation.x += dt * k.userData.rychlost; k.rotation.y += dt * k.userData.rychlost * 0.7; });
}
