// =====================================================================
//  KOSTKOV – HLAS VE SPOLEČNÉM SVĚTĚ (mikrofon, WebRTC)
//
//  Hráči se slyší přímo mezi sebou (peer-to-peer), databáze Firebase
//  slouží jen k domluvě spojení (svety/{kod}/signal/{komu}). Zvuk se
//  nikam neukládá ani nenahrává.
//  - mluví se jen při držení tlačítka (PC: Q, VR: stisk páčky)
//  - slyšíš jen hráče do DOSAH bloků, hlas jde ze směru jejich postavy
//  - učitel mikrofony ve světě povoluje (stav/hlas), může hráče ztlumit
//    (stav/ztlumeni/{uid}) a mluvit ke všem jako rozhlas (stav/rozhlas)
// =====================================================================

const DOSAH = 14, ODPOJIT = 18;                       // v blocích
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];

// fb = knihovny Firebase, kod = svět, uid = já
export function vytvorHlas({ fb, kod, uid, hlaseni = () => {} }) {
  let ctx = null, mic = null, stopa = null, ziskavam = null;
  let mluvim = false, povoleno = false, ztlumen = false, rozhlas = null;
  const spojeni = new Map();                          // uid → { pc, cekajiciIce, panner, gain, audio, zdroj }
  const odhlaseni = [];
  const inbox = fb.ref(fb.db, `svety/${kod}/signal/${uid}`);
  const posli = (komu, data) => fb.push(fb.ref(fb.db, `svety/${kod}/signal/${komu}`), { od: uid, ...data }).catch(() => {});

  function zvukovyKontext() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  // Prohlížeč pustí zvuk až po kliknutí nebo klávese. Kdo jen poslouchá (nemačká Q), musel by mít zvuk
  // pozastavený – proto ho probudíme při každém kliknutí / klávese ve hře.
  const probud = () => { zvukovyKontext(); for (const s of spojeni.values()) s.audio?.play?.().catch(() => {}); };
  for (const u of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(u, probud, { capture: true, passive: true });
  let hlasenoSit = false, hlasenoMic = false;
  async function ziskejMikrofon() {
    if (stopa) return stopa;
    if (!ziskavam) ziskavam = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then((s) => {
        mic = s; stopa = s.getAudioTracks()[0]; stopa.enabled = false;
        for (const s2 of spojeni.values()) s2.vysilac?.replaceTrack(stopa).catch(() => {});
        return stopa;
      }).catch((e) => {
        ziskavam = null;
        if (!hlasenoMic) { hlasenoMic = true; hlaseni(e?.name === 'NotAllowedError' ? 'Mikrofon je zakázaný. Klikni na ikonu zámku vedle adresy stránky a povol Mikrofon.' : 'Mikrofon se nepodařilo zapnout (je připojený?).'); }
        throw e;
      });
    return ziskavam;
  }

  function zavri(kdo) {
    const s = spojeni.get(kdo); if (!s) return;
    try { s.pc.close(); } catch (e) {}
    try { s.zdroj?.disconnect(); s.panner?.disconnect(); s.gain?.disconnect(); } catch (e) {}
    if (s.audio) { s.audio.srcObject = null; s.audio.remove(); }
    spojeni.delete(kdo);
  }
  function vytvorSpojeni(kdo) {
    zavri(kdo);
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const s = { pc, cekajiciIce: [], vysilac: null, panner: null, gain: null, audio: null, zdroj: null, cas: performance.now() };
    spojeni.set(kdo, s);
    pc.onicecandidate = (e) => { if (e.candidate) posli(kdo, { t: 'ice', d: JSON.stringify(e.candidate) }); };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') s.spojeno = true;
      if (pc.connectionState === 'failed' && !s.spojeno && !hlasenoSit) {
        hlasenoSit = true;
        hlaseni('Hlasové spojení se spoluhráčem se nepodařilo – školní síť asi nepouští přímé spojení mezi počítači. Řekni to učiteli.');
      }
      if (['failed', 'closed'].includes(pc.connectionState)) zavri(kdo);
    };
    pc.ontrack = (e) => {
      const proud = e.streams[0] || new MediaStream([e.track]);
      const a = new Audio(); a.muted = true; a.srcObject = proud; a.play?.().catch(() => {});   // Chrome pustí zvuk do Web Audio jen s elementem
      s.audio = a;
      const c = zvukovyKontext();
      s.zdroj = c.createMediaStreamSource(proud);
      s.panner = c.createPanner();
      Object.assign(s.panner, { panningModel: 'HRTF', distanceModel: 'linear', refDistance: 2, maxDistance: DOSAH, rolloffFactor: 1 });
      s.gain = c.createGain(); s.gain.gain.value = 1.4;
      s.zdroj.connect(s.panner).connect(s.gain).connect(c.destination);
    };
    return s;
  }
  function nastavVysilac(s) {
    const tr = s.pc.getTransceivers().find((t) => t.receiver.track?.kind === 'audio');
    if (!tr) return;
    tr.direction = 'sendrecv';
    s.vysilac = tr.sender;
    if (stopa) tr.sender.replaceTrack(stopa).catch(() => {});
  }
  async function zavolej(kdo) {
    const s = vytvorSpojeni(kdo);
    s.pc.addTransceiver('audio', { direction: 'sendrecv' });
    nastavVysilac(s);
    const nabidka = await s.pc.createOffer();
    await s.pc.setLocalDescription(nabidka);
    posli(kdo, { t: 'nabidka', d: nabidka.sdp });
  }
  async function priZprave(z) {
    const kdo = z.od; if (!kdo || kdo === uid) return;
    try {
      if (z.t === 'nabidka') {
        const s = vytvorSpojeni(kdo);
        await s.pc.setRemoteDescription({ type: 'offer', sdp: z.d });
        nastavVysilac(s);
        const odpoved = await s.pc.createAnswer();
        await s.pc.setLocalDescription(odpoved);
        posli(kdo, { t: 'odpoved', d: odpoved.sdp });
        for (const c of s.cekajiciIce.splice(0)) await s.pc.addIceCandidate(c).catch(() => {});
      } else if (z.t === 'odpoved') {
        const s = spojeni.get(kdo); if (!s || s.pc.signalingState !== 'have-local-offer') return;
        await s.pc.setRemoteDescription({ type: 'answer', sdp: z.d });
        for (const c of s.cekajiciIce.splice(0)) await s.pc.addIceCandidate(c).catch(() => {});
      } else if (z.t === 'ice') {
        const s = spojeni.get(kdo); if (!s) return;
        const c = JSON.parse(z.d);
        if (s.pc.remoteDescription) await s.pc.addIceCandidate(c).catch(() => {}); else s.cekajiciIce.push(c);
      } else if (z.t === 'konec') zavri(kdo);
    } catch (e) {}
  }
  // staré zprávy z minula vyhodit, pak poslouchat nové
  let zruseno = false;
  fb.remove(inbox).catch(() => {}).finally(() => {
    if (zruseno) return;
    odhlaseni.push(fb.onChildAdded(inbox, (sn) => { const z = sn.val(); fb.remove(sn.ref).catch(() => {}); if (z) priZprave(z); }, () => {}));
  });

  let posledniKontrola = 0;
  return {
    // stav světa od učitele: { hlas, rozhlas, ztlumeni: { uid: true } }
    nastavStav(st) {
      povoleno = !!st?.hlas; rozhlas = st?.rozhlas || null; ztlumen = !!st?.ztlumeni?.[uid];
      if (!povoleno) { for (const k of [...spojeni.keys()]) zavri(k); this.mluv(false); }
      if (ztlumen) this.mluv(false);
    },
    povoleno: () => povoleno,
    ztlumen: () => ztlumen,
    // držení tlačítka; vrací false, když mluvit nejde
    mluv(ano) {
      if (ano && (!povoleno || ztlumen)) return false;
      zvukovyKontext();
      if (ano && !stopa) { ziskejMikrofon().then(() => { if (mluvim && stopa) stopa.enabled = true; }).catch(() => {}); }
      mluvim = !!ano;
      if (stopa) stopa.enabled = mluvim;
      return true;
    },
    mluvim: () => mluvim,
    // každý snímek: já = { x, y, z, r } v blocích, hraci = Map uid → { x, y, z }
    aktualizuj(ja, hraci) {
      if (ctx && ja) {
        const l = ctx.listener, t = ctx.currentTime;
        const fx = -Math.sin(ja.r), fz = -Math.cos(ja.r);
        if (l.positionX) {
          l.positionX.setValueAtTime(ja.x, t); l.positionY.setValueAtTime(ja.y + 1.5, t); l.positionZ.setValueAtTime(ja.z, t);
          l.forwardX.setValueAtTime(fx, t); l.forwardY.setValueAtTime(0, t); l.forwardZ.setValueAtTime(fz, t);
          l.upX.setValueAtTime(0, t); l.upY.setValueAtTime(1, t); l.upZ.setValueAtTime(0, t);
        } else { l.setPosition(ja.x, ja.y + 1.5, ja.z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
        for (const [kdo, s] of spojeni) {
          const h = hraci.get(kdo); if (!h || !s.panner) continue;
          const zRozhlasu = rozhlas && kdo === rozhlas;         // učitel v rozhlasu je slyšet všude stejně
          const x = zRozhlasu ? ja.x : h.x, y = zRozhlasu ? ja.y + 1.5 : h.y + 1.5, z = zRozhlasu ? ja.z : h.z;
          if (s.panner.positionX) { s.panner.positionX.setValueAtTime(x, t); s.panner.positionY.setValueAtTime(y, t); s.panner.positionZ.setValueAtTime(z, t); }
          else s.panner.setPosition(x, y, z);
        }
      }
      // jednou za sekundu: s kým se spojit a s kým se rozloučit
      const ted = performance.now();
      if (ted - posledniKontrola < 1000 || !ja) return;
      posledniKontrola = ted;
      if (!povoleno) return;
      for (const [kdo, h] of hraci) {
        const d = Math.hypot(h.x - ja.x, h.y - ja.y, h.z - ja.z);
        const rozhlasem = rozhlas && (rozhlas === uid || rozhlas === kdo);
        const s = spojeni.get(kdo);
        if (!s && (d < DOSAH || rozhlasem) && uid < kdo) zavolej(kdo).catch(() => {});   // volá ten s menším uid
        if (s && d > ODPOJIT && !rozhlasem && ted - s.cas > 5000) { posli(kdo, { t: 'konec' }); zavri(kdo); }
      }
      for (const kdo of [...spojeni.keys()]) if (!hraci.has(kdo)) zavri(kdo);
    },
    // pro ladění a pro učitele: kolik spojení běží
    stav: () => ({ povoleno, ztlumen, mikrofon: !!stopa, zvuk: ctx?.state || 'zadny', spojeni: [...spojeni.entries()].map(([k, s]) => ({ k, stav: s.pc.connectionState, zvuk: !!s.zdroj })) }),
    zrus() {
      zruseno = true;
      for (const u of ['pointerdown', 'keydown', 'touchstart']) window.removeEventListener(u, probud, { capture: true });
      odhlaseni.forEach((f) => f());
      for (const k of [...spojeni.keys()]) zavri(k);
      mic?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
      fb.remove(inbox).catch(() => {});
    },
  };
}

// ---------- rychlé zprávy (bez mikrofonu, bezpečné pro děti) ----------
export const ZPRAVY = ['Ahoj!', 'Pojď sem!', 'Pomoc!', 'Díky!', 'Postavíme to spolu?', 'Jo!', 'Ne.', 'Počkej na mě!', 'Super!', 'Kde jsi?', 'Mám nápad!', 'Pozor, noc!'];
