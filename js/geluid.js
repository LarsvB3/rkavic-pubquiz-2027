/* Geluidseffecten (WebAudio), eigen muziek, momentschermen en de timer. */
(function () {
  'use strict';
  const S = window.SPEL;
  const G = S.geluid = { aan: S.lees('geluid', true) !== false };
  let ac;

  G.ontgrendel = () => {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  };
  G.zet = aan => {
    G.aan = aan; S.schrijf('geluid', aan);
    if (!aan) S.muziek.stop(0);
    else if (S.view && S.view.naGeluid) S.view.naGeluid();
  };

  /* Eén toon: frequentie, start (s), duur (s), volume, golfvorm, eindfrequentie. */
  function toon(f, t, d, v, vorm, naar) {
    if (!ac || !G.aan) return;
    const o = ac.createOscillator(), g = ac.createGain(), b = ac.currentTime + t;
    o.type = vorm || 'sine';
    o.frequency.setValueAtTime(f, b);
    if (naar) o.frequency.exponentialRampToValueAtTime(naar, b + d);
    g.gain.setValueAtTime(0.0001, b);
    g.gain.exponentialRampToValueAtTime(v, b + Math.min(0.02, d / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, b + d);
    o.connect(g).connect(ac.destination);
    o.start(b); o.stop(b + d + 0.05);
  }
  function ruis(t, d, v, freq) {
    if (!ac || !G.aan) return;
    const n = Math.max(1, Math.floor(ac.sampleRate * d)), buf = ac.createBuffer(1, n, ac.sampleRate), x = buf.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 900; f.Q.value = 0.7; g.gain.value = v;
    s.connect(f).connect(g).connect(ac.destination);
    s.start(ac.currentTime + t);
  }

  const E = G.effect = {
    tik: v => toon(1050, 0, 0.05, 0.05 + 0.25 * (v || 0), 'square'),
    stap: () => { toon(170, 0, 0.07, 0.16, 'triangle', 90); ruis(0, 0.05, 0.12, 500); },
    landing: () => { toon(130, 0, 0.25, 0.4, 'sine', 45); ruis(0, 0.12, 0.35, 300); },
    beng: () => { ruis(0, 0.3, 0.9, 700); toon(190, 0, 0.3, 0.5, 'square', 40); },
    alarm: () => { for (let i = 0; i < 4; i++) { toon(620, i * 0.4, 0.2, 0.16, 'sawtooth', 900); toon(900, i * 0.4 + 0.2, 0.2, 0.16, 'sawtooth', 620); } },
    tromgeroffel: s => { const d = s || 1.6; for (let t = 0; t < d; t += 0.045) ruis(t, 0.05, 0.12 + 0.3 * t / d, 260); },
    tada: () => { [523, 659, 784].forEach(f => toon(f, 0, 0.18, 0.13, 'sawtooth')); [659, 784, 1047].forEach(f => toon(f, 0.2, 0.8, 0.13, 'sawtooth')); ruis(0.2, 0.7, 0.18, 6000); },
    proost: () => { [2100, 2680, 3350].forEach((f, i) => toon(f, i * 0.012, 0.9, 0.12)); toon(2400, 0.22, 0.7, 0.08); },
    woe: () => { toon(880, 0, 0.9, 0.2, 'triangle', 180); toon(892, 0.02, 0.9, 0.12, 'sine', 176); },
    fluit: () => { for (let i = 0; i < 3; i++) { const d = i === 2 ? 0.8 : 0.22; toon(2350, i * 0.32, d, 0.12, 'square'); toon(2420, i * 0.32, d, 0.12, 'square'); } },
    buzzer: () => toon(300, 0, 0.4, 0.28, 'sawtooth', 220),
    juich: () => { for (let i = 0; i < 9; i++) ruis(i * 0.16, 0.9, 0.22, 700 + i * 130); }
  };
  G.speel = (naam, x) => { G.ontgrendel(); if (E[naam]) E[naam](x); };

  /* ---------- Muziek ---------- */
  const DEUN = {
    goed: [523, 523, 523, 698, 880, 784, 698, 784, 880, 698, 1047],
    pech: [392, 370, 349, 330, 311, 294, 277, 262],
    uitleg: [392, 494, 587, 494, 440, 523, 659, 523],
    gelijk: [392, 392, 523, 523, 659, 659, 784, 659, 784, 880, 784, 1047],
    vraag: [523, 659, 784, 659, 523, 659, 784, 1047, 784, 659, 523]   // alleen in de testmodus
  };
  const M = S.muziek = { bezig: null };
  let speler = null, nummer = 0;

  M.stop = ms => {
    nummer++;
    const p = speler;
    speler = null; M.bezig = null;
    if (!p) return;
    clearTimeout(p.klok); clearInterval(p.lus);
    if (!p.audio) return;
    const uit = () => { p.audio.pause(); setTimeout(() => URL.revokeObjectURL(p.url), 5000); };   // later, want hij kan nog aan het laden zijn
    if (!ms) return uit();
    const v = p.audio.volume, t0 = Date.now();
    const f = setInterval(() => {
      const r = 1 - (Date.now() - t0) / ms;
      if (r <= 0) { clearInterval(f); uit(); } else p.audio.volume = v * r;
    }, 40);
  };

  function deuntje(soort) {
    const n = DEUN[soort], st = soort === 'pech' ? 0.32 : 0.2;
    n.forEach((f, i) => { toon(f, i * st, st * 1.5, 0.13, soort === 'pech' ? 'sawtooth' : 'triangle'); toon(f / 2, i * st, st * 1.5, 0.08, 'sine'); });
    return n.length * st;
  }

  /* Speelt het volgende nummer van deze soort. Geeft de duur in seconden (0 = onbekend/doorlopend, null = intussen gestopt).
     Met 'item' speelt precies dat nummer, bijvoorbeeld om te proberen. */
  M.speel = async (soort, item, opEinde) => {
    M.stop(0);
    if (!G.aan) return 0;
    G.ontgrendel();
    const nr = nummer, lijst = S.inhoud.muziek[soort] || [];
    let m = item, blob = null;
    if (!m && lijst.length) {
      const b = (S.stand.muziekBeurt[soort] || 0) % lijst.length;
      m = lijst[b];
      S.stand.muziekBeurt[soort] = b + 1;
      S.bewaar();
    }
    if (m) blob = await S.media.pak(m.id).catch(() => null);
    if (nr !== nummer) return null;
    const lus = soort === 'uitleg' && !item;
    if (!blob && soort === 'vraag' && item) return 0;
    if (!blob) {
      speler = {}; M.bezig = soort;
      const d = deuntje(soort);
      if (lus) speler.lus = setInterval(() => deuntje(soort), d * 1000 + 1200);
      else speler.klok = setTimeout(() => { M.stop(0); if (opEinde) opEinde(); }, d * 1000 + 300);
      return lus ? 0 : d;
    }
    const url = URL.createObjectURL(blob), a = new Audio(url), begin = Number(m.begin) || 0;
    const p = speler = { audio: a, url }; M.bezig = soort;
    const klaar = () => {
      if (speler !== p) return;
      if (lus) return void M.speel(soort);   // volgende nummer, of hetzelfde opnieuw
      M.stop(600); if (opEinde) opEinde();
    };
    a.addEventListener('ended', klaar);
    try {
      await new Promise((ok, nee) => { a.onloadedmetadata = ok; a.onerror = () => nee(new Error('onleesbaar')); });
      if (nr !== nummer) return null;   // gestopt tijdens het laden
      if (begin < a.duration) a.currentTime = begin;
      await a.play();
    } catch (e) { if (speler !== p) return null; M.stop(0); return 0; }
    if (nr !== nummer) return null;
    const over = a.duration - begin, duur = Number(m.duur) > 0 ? Math.min(Number(m.duur), over) : over;
    if (Number(m.duur) > 0 && m.duur < over) p.klok = setTimeout(klaar, duur * 1000);
    return duur;
  };

  /* ---------- Momentschermen ----------
     await S.moment({soort:'goed'|'pech'|'gelijk', titel, tekst, namen, kleur}) */
  const rij = [];
  let nu = null;
  S.moment = o => new Promise(ok => { rij.push({ o, ok }); if (!nu) volgende(); });
  S.moment.bezig = () => !!nu;
  function volgende() {
    nu = rij.shift() || null;
    if (!nu) return;
    const dit = nu, o = dit.o, d = document.getElementById('rk-moment');
    d.className = 'rk-moment rk-aan rk-' + (o.soort === 'pech' ? 'pech' : o.soort === 'gelijk' ? 'goed rk-gelijk' : 'goed');
    d.style.setProperty('--kleur', S.kleurOk(o.kleur || '#ffffff'));
    d.innerHTML = `${o.soort === 'pech' ? S.wolven('rk-pechwolf') : S.confetti(50, o.kleur)}<div>${o.soort === 'gelijk' ? S.adtglas() : ''}<h1>${S.esc(o.titel)}</h1><p>${S.esc(o.tekst)}</p><div class="rk-moment-namen">${(o.namen || []).slice(0, 12).map(s => S.plaatje(s)).join('')}</div><button class="rk-knop" data-act="momentDicht">Verder <kbd>spatie</kbd></button></div>`;
    const t0 = Date.now();
    M.speel(['pech', 'gelijk'].includes(o.soort) ? o.soort : 'goed').then(duur => {
      if (nu !== dit) return;
      dit.klok = setTimeout(S.moment.sluit, Math.max(6000 - (Date.now() - t0), Math.min(duur || 0, 90) * 1000));
    });
    S.ververs();
  }
  S.moment.sluit = () => {
    if (!nu) return;
    const d = nu;
    clearTimeout(d.klok);
    M.stop(500);
    document.getElementById('rk-moment').className = 'rk-moment';
    nu = null;
    d.ok();
    volgende();
    S.ververs();
  };

  /* ---------- Timer: tikt sneller en harder als de tijd opraakt ---------- */
  const T = S.timer = { loopt: false, rest: 0 };
  let tk;
  T.start = o => {
    T.stop();
    while (nu) S.moment.sluit();
    if (!o.muziekDoor) M.stop(0);
    Object.assign(T, { loopt: true, rest: o.rest || o.duur, duur: o.duur, o, eind: S.nu() + (o.rest || o.duur) * 1000, tik: 0 });
    tk = setInterval(loop, 50);
  };
  const o_stil = () => T.o.muziekDoor && !!M.bezig;
  function loop() {
    T.rest = Math.max(0, (T.eind - S.nu()) / 1000);
    if (S.nu() >= T.tik) {
      if (!o_stil() || T.rest <= 5) E.tik(1 - T.rest / T.duur);   // muziek niet storen met getik
      T.tik = S.nu() + (T.rest > 30 ? 1000 : T.rest > 10 ? 500 : 250);
    }
    if (T.o.tik) T.o.tik(T.rest);
    if (T.rest <= 0) { T.stop(); E.fluit(); if (T.o.klaar) T.o.klaar(); }
  }
  T.pauze = () => { if (T.loopt) { T.stop(); } };
  T.verder = () => { if (!T.loopt && T.rest > 0) { T.eind = S.nu() + T.rest * 1000; T.loopt = true; tk = setInterval(loop, 50); } };
  T.stop = () => { clearInterval(tk); T.loopt = false; };
})();
