// Jednoduché zvuky her (Web Audio). Když zvuk nejde přehrát, hra běží dál potichu.
let audio = null;

function kontext() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    return audio;
  } catch { return null; }
}

export function ton(frekvence, delka = 0.15, typ = 'sine', hlasitost = 0.2, zpozdeni = 0) {
  const c = kontext();
  if (!c) return;
  const t = c.currentTime + zpozdeni;
  const osc = c.createOscillator(), zesil = c.createGain();
  osc.type = typ;
  osc.frequency.setValueAtTime(frekvence, t);
  zesil.gain.setValueAtTime(hlasitost, t);
  zesil.gain.exponentialRampToValueAtTime(0.0001, t + delka);
  osc.connect(zesil).connect(c.destination);
  osc.start(t);
  osc.stop(t + delka + 0.02);
}

export const zvukSpravne = () => { ton(660, 0.12, 'triangle', 0.2); ton(990, 0.2, 'triangle', 0.18, 0.08); };
export const zvukChyba = () => { ton(170, 0.28, 'sawtooth', 0.1); };
export const zvukKonec = () => [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.3, 'triangle', 0.18, i * 0.13));
