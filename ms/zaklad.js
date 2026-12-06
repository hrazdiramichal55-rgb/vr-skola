// Společný základ her pro MŠ: obal stránky, hlas robota, zvuky, konfety, sníh, přetahování.
window.MS = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let soundOn = true, ac, lastLine = '';

  /* ---------- zvuk ---------- */
  function audio(){
    if (!ac){ try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(f, d=.15, type='triangle', v=.15, when=0, slide){
    if (!soundOn) return; const a = audio(); if (!a) return;
    const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .05);
  }
  const sfx = {
    tap: () => tone(880, .07, 'triangle', .12),
    pop: () => tone(660, .12, 'sine', .16, 0, 990),
    ok: () => [784, 988, 1175].forEach((f, i) => tone(f, .2, 'triangle', .15, i*.08)),
    no: () => { tone(330, .2, 'square', .06); tone(247, .35, 'square', .06, .18); },
    bonk: () => tone(190, .4, 'square', .12, 0, 60),
    step: i => tone(523 + i*35, .12, 'square', .05),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .28, 'triangle', .16, i*.11)),
    fan: () => [[523,0],[659,.15],[784,.3],[1047,.45],[784,.7],[1047,.85],[1319,1.05]].forEach(([f,w]) => tone(f, .35, 'triangle', .16, w)),
    bell: n => { for (let i=0;i<n;i++){ const w=i*.2, f=i%2?1760:1568; tone(f,1,'sine',.1,w); tone(f*2,.35,'sine',.03,w); } },
    motor: d => { tone(70, d, 'sawtooth', .05); tone(105, d, 'square', .02); },
  };

  /* ---------- hlas: nejlidštější dostupný český hlas ---------- */
  function vq(v){
    const n = v.name.toLowerCase(); let s = 0;
    if (/natural|neural/.test(n)) s += 6;
    if (/premium|prémiov/.test(n)) s += 5;
    if (/enhanced|vylepšen/.test(n)) s += 4;
    if (/google/.test(n)) s += 2;
    if (/online/.test(n)) s += 1;
    if (/jakub/.test(n)) s -= 2;
    return s;
  }
  try { speechSynthesis.getVoices(); } catch(e){}
  function say(t){
    if (!soundOn || !('speechSynthesis' in window)) return Promise.resolve();
    try {
      const vs = speechSynthesis.getVoices(), v = vs.filter(v => /^cs/i.test(v.lang)).sort((a,b) => vq(b)-vq(a))[0];
      if (vs.length && !v) return Promise.resolve();
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t); u.lang = 'cs-CZ'; if (v) u.voice = v; u.rate = .95; u.pitch = 1;
      const p = new Promise(r => { u.onend = r; u.onerror = r; setTimeout(r, 400 + t.length*85); });
      speechSynthesis.speak(u); return p;
    } catch(e){ return Promise.resolve(); }
  }
  function coach(text, kind = '', speak = true){
    const c = $('#coach'); $('#coachText').textContent = text; lastLine = text;
    c.classList.toggle('err', kind === 'err'); c.classList.toggle('ok', kind === 'ok');
    c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
    return speak ? say(text) : Promise.resolve();
  }

  /* ---------- sníh a konfety ---------- */
  let fc, scx, fx, sc, parts = [], raf = 0, flakes = [];
  const CONF = ['#ffc94a','#e2403a','#3d8bff','#2fae74','#b25cff','#ffffff'];
  function sizeCanvases(){
    const d = devicePixelRatio || 1;
    for (const [cv, cx] of [[fx, fc], [sc, scx]]){ cv.width = innerWidth*d; cv.height = innerHeight*d; cx.setTransform(d,0,0,d,0,0); }
    flakes = Array.from({ length: Math.round(innerWidth*innerHeight/9000) }, () => ({ x:Math.random()*innerWidth, y:Math.random()*innerHeight, r:Math.random()*2.4+.6, s:Math.random()*.6+.3, w:Math.random()*6.28 }));
    if (reduce) drawSnow();
  }
  function drawSnow(){
    scx.clearRect(0,0,innerWidth,innerHeight); scx.fillStyle = 'rgba(255,255,255,.8)';
    for (const f of flakes){
      if (!reduce){ f.y += f.s; f.w += .01; f.x += Math.sin(f.w)*.3; if (f.y > innerHeight+3){ f.y = -3; f.x = Math.random()*innerWidth; } }
      scx.beginPath(); scx.arc(f.x, f.y, f.r, 0, 7); scx.fill();
    }
    if (!reduce) requestAnimationFrame(drawSnow);
  }
  function burst(x, y, n = 60){
    for (let i=0;i<n;i++) parts.push({ x, y, vx:(Math.random()-.5)*11, vy:-Math.random()*11-3, g:.28, life:80+Math.random()*50, c:CONF[i%CONF.length], s:4+Math.random()*5, r:Math.random()*6, vr:(Math.random()-.5)*.35 });
    if (raf) return;
    const step = () => {
      fc.clearRect(0,0,innerWidth,innerHeight);
      parts = parts.filter(p => --p.life > 0);
      for (const p of parts){ p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; fc.globalAlpha = Math.min(1, p.life/30); fc.fillStyle = p.c; fc.save(); fc.translate(p.x,p.y); fc.rotate(p.r); fc.fillRect(-p.s/2,-p.s,p.s,p.s*2); fc.restore(); }
      fc.globalAlpha = 1;
      if (parts.length) raf = requestAnimationFrame(step); else { raf = 0; fc.clearRect(0,0,innerWidth,innerHeight); }
    };
    raf = requestAnimationFrame(step);
  }
  function burstEl(el, n = 50){ const r = el.getBoundingClientRect(); burst(r.left + r.width/2, r.top + r.height/2, n); }

  /* ---------- obal stránky ---------- */
  function shell({ title, sub, hero, intro, onStart }){
    document.body.insertAdjacentHTML('afterbegin', `
      <canvas id="snow" aria-hidden="true"></canvas>
      <div class="app">
        <header class="top">
          <h1>${title} <small>${sub}</small></h1>
          <div class="right">
            <div class="dots" id="dots" aria-label="Úrovně"></div>
            <a class="sound" href="./" aria-label="Zpět na výběr her">🏠</a>
            <button class="sound" id="soundBtn" aria-label="Vypnout zvuk">🔊</button>
          </div>
        </header>
        <button class="coach" id="coach" aria-label="Zopakovat"><span class="face">🤖</span><span id="coachText"></span><span class="rep" aria-hidden="true">🔁</span></button>
        <main id="stage"></main>
      </div>
      <div class="overlay" id="intro">
        <div class="hero">${hero}</div><h1>${title}</h1><p>${intro}</p>
        <button class="big" id="startBtn">Hrát ▶</button>
      </div>
      <div class="overlay" id="done" hidden>
        <div class="hero" id="doneHero"></div><h2 id="doneText"></h2>
        <button class="big" id="againBtn">Hrát znovu ↻</button>
      </div>
      <canvas id="fx" aria-hidden="true"></canvas>`);
    fx = $('#fx'); fc = fx.getContext('2d'); sc = $('#snow'); scx = sc.getContext('2d');
    sizeCanvases(); addEventListener('resize', sizeCanvases); if (!reduce) drawSnow();
    $('#startBtn').addEventListener('click', () => { audio(); sfx.bell(2); $('#intro').hidden = true; onStart(); });
    $('#coach').addEventListener('click', () => { audio(); say(lastLine); });
    $('#soundBtn').addEventListener('click', e => {
      soundOn = !soundOn; e.currentTarget.textContent = soundOn ? '🔊' : '🔇';
      e.currentTarget.setAttribute('aria-label', soundOn ? 'Vypnout zvuk' : 'Zapnout zvuk');
      if (!soundOn) try { speechSynthesis.cancel(); } catch(_){}
    });
    return $('#stage');
  }
  const started = () => $('#intro').hidden;
  function dots(n, cur, done, onPick){
    const d = $('#dots'); d.innerHTML = '';
    for (let i=0;i<n;i++){
      const b = document.createElement('button');
      b.className = (done.has(i) ? 'done' : '') + (i === cur ? ' now' : '');
      b.setAttribute('aria-label', `Úroveň ${i+1}`);
      b.onclick = () => { audio(); onPick(i); };
      d.appendChild(b);
    }
  }
  async function finale(hero, text, onAgain){
    $('#doneHero').textContent = hero; $('#doneText').textContent = text; $('#done').hidden = false;
    sfx.fan(); burst(innerWidth*.5, innerHeight*.35, 140);
    setTimeout(() => burst(innerWidth*.25, innerHeight*.4, 70), 400);
    setTimeout(() => burst(innerWidth*.75, innerHeight*.4, 70), 800);
    $('#againBtn').onclick = () => { $('#done').hidden = true; onAgain(); };
    say(text);
  }

  /* ---------- přetahování ---------- */
  // onDrop(x, y) vrací true, když se díl přijal; jinak se vrátí zpátky. onTap = obyčejné ťuknutí.
  function drag(el, { onDrop, onTap, can = () => true }){
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => {
      if (!can()) return;
      e.preventDefault(); audio();
      const x0 = e.clientX, y0 = e.clientY, id = e.pointerId; let g = null;
      const mv = ev => {
        if (ev.pointerId !== id) return;
        if (!g){
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 10) return;
          const r = el.getBoundingClientRect();
          g = el.cloneNode(true); g.removeAttribute('id'); g.classList.add('ms-ghost'); g.classList.remove('hint');
          g.style.width = r.width + 'px'; g.style.height = r.height + 'px'; g.style.transform = '';
          document.body.appendChild(g); el.classList.add('ms-lifted');
        }
        g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px';
      };
      const up = ev => {
        if (ev.pointerId !== id) return;
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!g){ if (ev.type === 'pointerup') onTap?.(); return; }
        const ok = ev.type === 'pointerup' && onDrop(ev.clientX, ev.clientY);
        if (ok){ g.remove(); el.classList.remove('ms-lifted'); return; }
        const r = el.getBoundingClientRect();
        g.animate([{ left: g.style.left, top: g.style.top }, { left: (r.left + r.width/2) + 'px', top: (r.top + r.height/2) + 'px' }], { duration: 260, easing: 'ease-out' })
          .finished.then(() => { g.remove(); el.classList.remove('ms-lifted'); });
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  // který z prvků je pod prstem (s tolerancí pro malé ruce)
  function hit(x, y, els, pad = 24){
    let best = null, bd = Infinity;
    for (const el of els){
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy);
      if (d <= pad && d < bd){ bd = d; best = el; }
    }
    return best;
  }
  const shuffle = a => { a = [...a]; for (let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random()*a.length)];

  return { $, sleep, reduce, audio, tone, sfx, say, coach, burst, burstEl, shell, started, dots, finale, drag, hit, shuffle, pick };
})();
