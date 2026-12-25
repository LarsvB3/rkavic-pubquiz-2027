/* Het voetbalveld: 100 meter, elk team een eigen voetballer. */
(function () {
  'use strict';
  const S = window.SPEL;
  const W = 1200, H = 560;
  const lerp = (a, b, t) => a + (b - a) * t;
  // d = diepte: 0 is de verre zijlijn, 1 de zijlijn vlak voor je
  const punt = (m, d) => ({ x: lerp(lerp(150, 60, d), lerp(1050, 1140, d), m / 100), y: lerp(170, 510, d) });
  const pad = l => l.map(([m, d], i) => { const p = punt(m, d); return (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('');
  const diepte = (i, n) => (i + 0.75) / (n + 0.35);
  const schaal = d => 0.72 + 0.4 * d;

  /* Eenvoudige getekende voetballers; de voeten staan op (0,0). */
  const KOP = {
    karate: '<path d="M-17-112q-3-24 17-25t17 25l-4-9h-26z" fill="#2b1a12"/><circle cx="0" cy="-140" r="8" fill="#2b1a12"/><path d="M-9-93q9 8 18 0v5q-9 7-18 0z" fill="#2b1a12"/>',
    beuk: '<path d="M-15-116q15-17 30 0-15-9-30 0z" fill="#fff" opacity=".35"/>',
    kopstoot: '<path d="M-17-108q-5-28 17-28t17 28l-5-13q-12-5-24 0z" fill="#1b1512"/>'
  };
  const NR = { karate: 10, beuk: 3, kopstoot: 23 };
  function pop(t) {
    const f = t.figuur && S.fotos[t.figuur];
    if (f) return `<image href="${S.esc(f)}" x="-70" y="-150" width="140" height="150" preserveAspectRatio="xMidYMax meet"/>`;
    const k = S.kleurOk(t.kleur), huid = '#e9b48c';
    return `<g stroke="#0b1712" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-14-36V-6h-10v6h20v-36zM14-36V-6h10v6H4v-36z" fill="${huid}"/><path d="M-15-20h12v14h-12zM15-20H3v14h12z" fill="${k}"/>
      <path d="M-20-50h40l3 22H3l-3-8-3 8h-20z" fill="#fff"/>
      <path d="M-22-84l-16 24 9 6 11-14zM22-84l16 24-9 6-11-14z" fill="${huid}"/>
      <path d="M-24-86q24-8 48 0l9 16-11 6v18h-44v-18l-11-6z" fill="${k}"/>
      <circle cx="0" cy="-106" r="19" fill="${huid}"/></g>${KOP[t.stijl] || ''}
      <circle cx="-7" cy="-106" r="2.4"/><circle cx="7" cy="-106" r="2.4"/><path d="M-6-97q6 4 12 0" fill="none" stroke="#0b1712" stroke-width="2"/>
      <text y="-56" text-anchor="middle" font-size="22" font-weight="800" fill="#0b1712">${NR[t.stijl] || 7}</text>`;
  }
  S.pop = t => `<svg class="rk-pop" viewBox="-75 -155 150 160" role="img" aria-label="${S.esc(t.pion)}">${pop(t)}</svg>`;

  function grond() {
    let s = `<rect width="${W}" height="${H}" fill="#0c2a1c"/><path d="M0 0H${W}V150H0z" fill="#081a2b"/>`;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 60; i++) s += `<circle cx="${i * 20 + (r % 2) * 10}" cy="${52 + r * 22}" r="8" fill="${['#1b3550', '#24415f', '#173049', '#2b4a69'][(i * 7 + r * 3) % 4]}"/>`;
    s += `<path d="M0 138H${W}V166H0z" fill="#10253a"/><text x="600" y="158" text-anchor="middle" font-size="18" letter-spacing="9" font-weight="700" fill="#cfe3f5">RKAVIC · PUBQUIZ 2027 · RKAVIC</text>`;
    for (let i = 0; i < 10; i++) s += `<path d="${pad([[i * 10, 0], [i * 10 + 10, 0], [i * 10 + 10, 1], [i * 10, 1]])}Z" fill="${i % 2 ? '#2f8f4e' : '#28814a'}"/>`;
    const l = d => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="3"/>`;
    s += l(pad([[0, 0], [100, 0], [100, 1], [0, 1]]) + 'Z') + l(pad([[50, 0], [50, 1]]))
      + l(pad([[0, 0.2], [17, 0.2], [17, 0.8], [0, 0.8]])) + l(pad([[100, 0.2], [83, 0.2], [83, 0.8], [100, 0.8]]))
      + l(pad([[0, 0.35], [6, 0.35], [6, 0.65], [0, 0.65]])) + l(pad([[100, 0.35], [94, 0.35], [94, 0.65], [100, 0.65]]));
    const c = []; for (let a = 0; a <= 40; a++) c.push([50 + 9 * Math.cos(a * Math.PI / 20), 0.5 + 0.2 * Math.sin(a * Math.PI / 20)]);
    s += l(pad(c));
    for (let m = 10; m < 100; m += 10) { const p = punt(m, 1); s += `<text x="${p.x}" y="${p.y + 28}" text-anchor="middle" font-size="19" font-weight="700" fill="#e9f5ec">${m}</text>`; }
    for (const [m, r] of [[0, -1], [100, 1]]) {
      const a = punt(m, 0.32), b = punt(m, 0.68), h = 92, z = 42 * r;
      s += `<g stroke="#dfe9ef" stroke-width="1.2" opacity=".7">`;
      for (let i = 0; i <= 8; i++) { const t = i / 8; s += `<path d="M${lerp(a.x, b.x, t)} ${lerp(a.y, b.y, t) - h}l${z} 22V${lerp(a.y, b.y, t)}" fill="none"/>`; }
      for (let i = 0; i <= 5; i++) { const y = i * 14; s += `<path d="M${a.x + z} ${a.y - 70 + y}L${b.x + z} ${b.y - 70 + y}"/>`; }
      s += `</g><path d="M${a.x} ${a.y}v${-h}L${b.x} ${b.y - h}v${h}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>`;
    }
    return s;
  }
  let grondHtml;

  S.Veld = function (el) {
    const teams = S.inhoud.teams, V = { bezig: false, dood: false };
    el.innerHTML = `<svg class="rk-veld" viewBox="0 0 ${W} ${H}" role="img" aria-label="Voetbalveld met de stand">${grondHtml || (grondHtml = grond())}<g class="rk-pionnen"></g><g class="rk-knal"></g></svg><div class="rk-commentaar" aria-live="polite"></div>`;
    const laag = el.querySelector('.rk-pionnen'), knal = el.querySelector('.rk-knal'), tekst = el.querySelector('.rk-commentaar');
    const P = {};
    teams.forEach((t, i) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const naam = t.pion.length > 14 ? t.pion.slice(0, 13) + '…' : t.pion, b = Math.max(70, naam.length * 11 + 58);
      g.innerHTML = `<ellipse rx="34" ry="9" fill="#000" opacity=".3"/><g class="lijf">${pop(t)}</g><g class="label" transform="translate(0 -172)"><rect x="${-b / 2}" y="-17" width="${b}" height="30" rx="5" fill="#07130f"/><rect x="${-b / 2}" y="-17" width="8" height="30" fill="${S.kleurOk(t.kleur)}"/><text class="t" y="5" text-anchor="middle" font-size="18" font-weight="700" fill="#fff"></text></g>`;
      laag.appendChild(g);
      const d = diepte(i, teams.length);
      P[t.id] = { t, naam, g, lijf: g.querySelector('.lijf'), tx: g.querySelector('.t'), thuis: d, d, m: 0, op: 0, rot: 0, plat: 1, dx: 0 };
    });
    const zet = p => {
      const q = punt(p.m, p.d), s = schaal(p.d);
      p.g.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${s.toFixed(3)})`);
      p.lijf.setAttribute('transform', `translate(${p.dx.toFixed(1)} ${(-p.op).toFixed(1)}) rotate(${p.rot.toFixed(1)}) scale(1 ${p.plat.toFixed(3)})`);
      p.tx.textContent = `${p.naam} ${p.echt == null ? Math.round(Math.min(p.m, 100)) : p.echt} m`;
    };
    const tween = (ms, fn) => new Promise(ok => {
      const t0 = performance.now();
      (function stap() {
        const t = V.dood || V.snel ? 1 : Math.min(1, (performance.now() - t0) / ms);
        fn(t);
        if (t < 1) setTimeout(stap, 16); else ok();
      })();
    });
    const naar = (p, doel, ms) => {
      const van = {}; for (const k in doel) van[k] = p[k];
      return tween(ms, t => { const e = t * t * (3 - 2 * t); for (const k in doel) p[k] = lerp(van[k], doel[k], e); zet(p); });
    };
    const geluid = (n, x) => { if (!V.dood && !V.snel) S.geluid.speel(n, x); };
    const zeg = t => { tekst.textContent = t; };

    async function loop(p, m) {
      const van = p.m, af = Math.abs(m - van);
      if (af < 0.05) return;
      let vorig = 0;
      await tween(S.klem(af * 150, 250, 3600), t => {
        p.m = lerp(van, m, t);
        const st = Math.floor(af * t);
        p.op = Math.abs(Math.sin(af * t * Math.PI)) * 13;
        if (st !== vorig) { vorig = st; geluid('stap'); }
        zet(p);
      });
      p.op = 0; zet(p);
    }

    function boem(p, woord) {
      const q = punt(p.m, p.d);
      let s = '';
      for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, r = i % 2 ? 48 : 92; s += (i ? 'L' : 'M') + (Math.cos(a) * r * 1.4).toFixed(0) + ' ' + (Math.sin(a) * r).toFixed(0); }
      knal.innerHTML = `<g transform="translate(${q.x} ${q.y - 165}) scale(.72)"><path d="${s}Z" fill="#fff200" stroke="#0b1712" stroke-width="5"/><text y="13" text-anchor="middle" font-size="38" font-weight="900" fill="#c21807">${woord}</text></g>`;
      geluid('beng');
      setTimeout(() => { knal.innerHTML = ''; }, V.snel || V.dood ? 0 : 750);
    }

    /* A haalt B in: elke voetballer heeft een eigen stijl, met wat variatie. */
    async function inhalen(a, b) {
      V.aantal = (V.aantal || 0) + 1;
      const stijl = Math.random() < 0.6 ? a.t.stijl : S.kies(['bok', 'sliding']);
      laag.appendChild(a.g);
      await naar(a, { d: b.d + 0.001, m: b.m - 5 }, 350);
      if (stijl === 'bok') {
        zeg(`${a.naam} springt bovenop ${b.naam}!`);
        await naar(a, { m: b.m, op: 170 }, 350);
        await naar(a, { op: 105 }, 150); boem(b, 'HOP!');
        for (let i = 0; i < 3; i++) { await Promise.all([naar(a, { op: 140 }, 170), naar(b, { plat: 1 }, 170)]); geluid('landing'); await Promise.all([naar(a, { op: 72 }, 140), naar(b, { plat: 0.55 }, 140)]); }
      } else if (stijl === 'karate') {
        zeg(`${a.naam} haalt ${b.naam} neer met een karatetrap!`);
        await naar(a, { op: 70, rot: -70 }, 380);
        await naar(a, { m: b.m - 1 }, 130); boem(b, 'TRAP!');
        await Promise.all([naar(b, { rot: 95, op: 25, dx: 35 }, 260), naar(a, { rot: 0, op: 0 }, 420)]);
      } else if (stijl === 'kopstoot') {
        zeg(`${a.naam} deelt een kopstoot uit aan ${b.naam}!`);
        await naar(a, { rot: -22 }, 300);
        await naar(a, { rot: 38, m: b.m - 2 }, 120); boem(b, 'BONK!');
        await Promise.all([naar(b, { rot: 88, dx: 20 }, 420), naar(a, { rot: 0 }, 420)]);
      } else if (stijl === 'sliding') {
        zeg(`${a.naam} komt met een sliding door op ${b.naam}!`);
        await naar(a, { rot: -78 }, 180);
        await naar(a, { m: b.m + 1 }, 240); boem(b, 'KRAK!');
        await naar(b, { op: 90, rot: 180 }, 240); await naar(b, { op: 0, rot: 270 }, 240);
      } else {
        zeg(`${a.naam} beukt ${b.naam} opzij!`);
        await naar(a, { m: b.m - 9, rot: 14 }, 250);
        await naar(a, { m: b.m - 1 }, 150); boem(b, 'BENG!');
        await Promise.all([naar(b, { rot: 360 + 90, dx: 55, op: 0 }, 520), naar(a, { rot: 0 }, 300)]);
      }
      geluid('landing');
      const vooruit = Math.min(b.m + 3, Math.max(a.doel, b.m + 0.5));
      await naar(a, { m: vooruit, d: a.thuis, op: 0, rot: 0 }, 380);
      await naar(b, { rot: b.rot > 200 ? 360 : 0, dx: 0, op: 0, plat: 1 }, 420);
      b.rot = 0; zet(b);
    }

    V.plaats = pos => { for (const id in P) { P[id].m = pos[id] || 0; zet(P[id]); } volgorde(); };
    function volgorde() { Object.values(P).sort((a, b) => a.thuis - b.thuis).forEach(p => laag.appendChild(p.g)); }

    /* Loopt van de huidige plekken naar de nieuwe. De laagste stand gaat eerst, de koploper het laatst. */
    V.speel = async doel => {
      V.bezig = true;
      for (const p of Object.values(P).sort((a, b) => (doel[a.t.id] || 0) - (doel[b.t.id] || 0))) {
        const m = p.doel = doel[p.t.id] || 0;
        if (V.dood) return;
        if (m === p.m) continue;
        if (m < p.m) { zeg(`${p.naam} moet terug!`); geluid('woe'); await loop(p, m); continue; }
        zeg(`${p.naam} gaat ${Math.round(m - p.m)} meter vooruit`);
        const voor = Object.values(P).filter(b => b !== p && b.m >= p.m && b.m < m && !(b.m === 0 && p.m === 0)).sort((a, b) => a.m - b.m);
        for (const b of voor) {
          if (V.dood) return;
          if (b.m - 6 > p.m) await loop(p, b.m - 6);
          await inhalen(p, b);
          volgorde();
        }
        await loop(p, m);
        geluid('landing');
        await S.wacht(V.snel ? 0 : 250);
      }
      if (!V.dood) { volgorde(); zeg(''); }
      V.bezig = false; V.snel = false;
    };
    V.goal = async id => {
      const p = P[id];
      laag.appendChild(p.g);
      p.echt = Math.round(p.m);   // op weg naar de goal blijft de echte stand staan
      zeg(`${p.naam} gaat op de goal af…`);
      await naar(p, { d: 0.5 }, 500);
      await loop(p, 104);
      if (V.dood) return;
      zeg('GOOOOOAL!'); geluid('juich');
      for (let i = 0; i < 4 && !V.dood; i++) { await naar(p, { op: 60 }, 200); await naar(p, { op: 0 }, 200); }
    };
    V.weg = () => { V.dood = true; };
    V.plaats({});
    return V;
  };
})();
