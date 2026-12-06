// =====================================================================
//  HRY PRO MŠ – odkaz na hry pro školku (iPad), které jsou ve složce ms/
//  Otevře se z nabídky nebo přímo odkazem …/vr-skola/#ms
//  Samotné hry jsou obyčejné HTML stránky mimo VR (ms/index.html).
// =====================================================================
import * as THREE from 'three';

export default {
  id: 'ms',
  nazev: 'Hry pro MŠ',
  popis: 'Hry na iPad pro školku',
  barva: '#ffc94a',
  napovedaPC: 'Otevírám hry pro mateřskou školu…',

  spust(app) {
    setTimeout(() => {
      // aby tlačítko Zpět vedlo do nabídky, ne znovu sem
      history.replaceState(null, '', location.pathname);
      try { app.renderer.xr.getSession()?.end(); } catch (e) {}
      location.href = 'ms/';
    }, 0);
    return {
      koren: new THREE.Group(),
      cile: () => [],
      kamera: { pozice: [0, 1.6, 0], cil: [0, 1.6, -1] },
    };
  },
};
