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
  const schaal = d => 0.8 + 0.36 * d;

  function grond() {
    const Z = '#17120e', X0 = -700, X1 = 1900, B = X1 - X0;
    let s = `<defs><linearGradient id="rk-avond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f26a0f"/><stop offset="1" stop-color="#ffc874"/></linearGradient></defs><path d="M${X0}-400h${B}V130H${X0}z" fill="url(#rk-avond)"/>`;
    // bomen en lichtmasten achter de tribune
    let b = `M${X0} 90`; for (let i = 0; i < 26; i++) b += `q50-${50 + (i * 37) % 45} 100 0`;
    s += `<path d="${b}V140H${X0}z" fill="#c44d06"/>`;
    for (const x of [-60, 330, 870, 1260]) s += `<path d="M${x - 3} 130l2-150h2l2 150z" fill="${Z}"/><rect x="${x - 34}" y="-52" width="68" height="34" fill="${Z}"/>${[0, 1, 2, 3].map(i => `<circle cx="${x - 24 + i * 16}" cy="-43" r="5.500" fill="#fff6df"/><circle cx="${x - 24 + i * 16}" cy="-27" r="5.500" fill="#fff6df"/>`).join('')}`;
    // publiek in clubkleuren
    s += `<path d="M${X0} 58h${B}v90H${X0}z" fill="${Z}"/>`;
    const jas = ['#f57519', '#fff', '#f57519', '#3a2f26', '#ff9c45', '#f57519', '#d9560b'], huid = ['#efb68b', '#c98a5e', '#8a5a3c', '#f3c7a3'];
    for (let r = 0; r < 3; r++) {
      s += '<g class="rk-juich">';
      for (let i = 0; i < 88; i++) { const x = X0 + i * 30 + (r % 2) * 15, y = 74 + r * 21, k = (i * 5 + r * 3) % 7; s += `<path d="M${x - 11} ${y + 22}q0-15 11-15t11 15z" fill="${jas[k]}"/><circle cx="${x}" cy="${y}" r="7" fill="${huid[(i * 3 + r) % 4]}"/>${(i * 7 + r) % 5 === 0 ? `<path d="M${x - 10} ${y + 9}l-3-16M${x + 10} ${y + 9}l3-16" stroke="${jas[k]}" stroke-width="4" stroke-linecap="round"/>` : ''}`; }
      s += '</g>';
    }
    for (const x of [90, 560, 1050]) s += `<path d="M${x} 112V24" stroke="#fff" stroke-width="3"/><path d="M${x} 24q20-9 38 0t38 0v34q-19 8-38 0t-38 0z" fill="#f57519"/><path d="M${x} 35q20-9 38 0t38 0v11q-19 8-38 0t-38 0z" fill="#fff"/>`;
    // reclameborden
    const borden = ['RKAVIC', 'DE WOLVENPOT', 'SPORTPARK ESCAPADE', 'PUBQUIZ 2027'];
    for (let i = 0; i < 9; i++) { const x = X0 + i * 290, w = i % 2; s += `<rect x="${x}" y="134" width="288" height="36" fill="${w ? '#fff' : '#f57519'}"/><text x="${x + 144}" y="161" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="24" fill="${Z}">${borden[(i + 1) % 4]}</text>`; }
    // gras
    s += `<path d="M${X0} 170h${B}v600H${X0}z" fill="#2c7d3c"/>`;
    for (let i = 0; i < 10; i++) s += `<path d="${pad([[i * 10, 0], [i * 10 + 10, 0], [i * 10 + 10, 1], [i * 10, 1]])}Z" fill="${i % 2 ? '#43a653' : '#379447'}"/>`;
    s += `<path d="${pad([[83, 0.2], [100, 0.2], [100, 0.8], [83, 0.8]])}Z" fill="#f57519"/>`;
    const l = q => `<path d="${q}" fill="none" stroke="#fff" stroke-width="4"/>`;
    s += l(pad([[0, 0], [100, 0], [100, 1], [0, 1]]) + 'Z') + l(pad([[50, 0], [50, 1]]))
      + l(pad([[0, 0.2], [17, 0.2], [17, 0.8], [0, 0.8]])) + l(pad([[100, 0.2], [83, 0.2], [83, 0.8], [100, 0.8]]))
      + l(pad([[0, 0.35], [6, 0.35], [6, 0.65], [0, 0.65]])) + l(pad([[100, 0.35], [94, 0.35], [94, 0.65], [100, 0.65]]));
    const c = []; for (let a = 0; a <= 40; a++) c.push([50 + 9 * Math.cos(a * Math.PI / 20), 0.5 + 0.2 * Math.sin(a * Math.PI / 20)]);
    s += l(pad(c));
    for (let m = 10; m < 100; m += 10) { const p = punt(m, 1); s += `<text x="${p.x}" y="${p.y + 32}" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="24" fill="#fff">${m}</text>`; }
    for (const [m, r] of [[0, -1], [100, 1]]) {
      const a = punt(m, 0.3), e = punt(m, 0.7), h = 110, z = 46 * r;
      s += `<path d="M${a.x} ${a.y - h}L${e.x} ${e.y - h}l${z} 26V${e.y}L${a.x + z} ${a.y}V${a.y - h + 26}z" fill="#fff" opacity=".16"/><g stroke="#fff" stroke-width="1.400" opacity=".8">`;
      for (let i = 0; i <= 8; i++) { const t = i / 8; s += `<path d="M${lerp(a.x, e.x, t)} ${lerp(a.y, e.y, t) - h}l${z} 26V${lerp(a.y, e.y, t)}" fill="none"/>`; }
      for (let i = 0; i <= 6; i++) { const y = i * 14; s += `<path d="M${a.x + z} ${a.y - 84 + y}L${e.x + z} ${e.y - 84 + y}"/>`; }
      s += `</g><path d="M${a.x} ${a.y}v${-h}L${e.x} ${e.y - h}v${h}" fill="none" stroke="${Z}" stroke-width="13" stroke-linejoin="round"/><path d="M${a.x} ${a.y}v${-h}L${e.x} ${e.y - h}v${h}" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>`;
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
      const naam = t.pion.length > 14 ? t.pion.slice(0, 13) + '…' : t.pion, b = Math.max(70, naam.length * 10.5 + 66);
      g.innerHTML = `<ellipse rx="34" ry="9" fill="#000" opacity=".3"/><g class="lijf">${S.figuur(t)}</g><g class="label" transform="translate(0 -186)"><rect x="${-b / 2}" y="-18" width="${b}" height="32" rx="7" fill="#17120e"/><path d="M${-b / 2 + 7}-18h5v32h-5a7 7 0 0 1-7-7v-18a7 7 0 0 1 7-7z" fill="${S.kleurOk(t.kleur)}"/><text class="t" x="5" y="6" text-anchor="middle" font-size="22" font-weight="700" fill="#fff"></text></g>`;
      laag.appendChild(g);
      const d = diepte(i, teams.length);
      P[t.id] = { t, naam, g, b, label: g.querySelector('.label'), lijf: g.querySelector('.lijf'), tx: g.querySelector('.t'), thuis: d, d, m: 0, op: 0, rot: 0, plat: 1, dx: 0 };
    });
    const zet = p => {
      const q = punt(p.m, p.d), s = schaal(p.d);
      p.g.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${s.toFixed(3)})`);
      p.lijf.setAttribute('transform', `translate(${p.dx.toFixed(1)} ${(-p.op).toFixed(1)}) rotate(${p.rot.toFixed(1)}) scale(1 ${p.plat.toFixed(3)})`);
      p.tx.textContent = `${p.naam} ${p.echt == null ? Math.round(Math.min(p.m, 100)) : p.echt} m`;
      naambordjes();
    };
    /* Naambordjes mogen elkaar niet bedekken: het achterste bordje schuift omhoog. */
    function naambordjes() {
      const staat = [];
      for (const p of Object.values(P).sort((a, b) => b.d - a.d)) {
        const q = punt(p.m, p.d), s = schaal(p.d), h = 32 * s, w = p.b * s;
        let y = q.y - 186 * s;
        for (const v of staat) if (Math.abs(v.x - q.x) < (v.w + w) / 2 + 4 && Math.abs(v.y - y) < (v.h + h) / 2 + 3) y = v.y - (v.h + h) / 2 - 4;
        staat.push({ x: q.x, y, w, h });
        p.label.setAttribute('transform', `translate(0 ${((y - q.y) / s).toFixed(1)})`);
      }
    }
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
      knal.innerHTML = `<g transform="translate(${q.x} ${Math.max(75, q.y - 215)}) scale(.8)"><path d="${s}Z" fill="#fff" stroke="#17120e" stroke-width="7"/><text y="13" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="42" fill="#c23a00">${woord}</text></g>`;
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
