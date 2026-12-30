/* Ronde 1: categorieronde.
   Per beurt: bieden > biedingen tonen > spelen (100 s) > eventueel oordeel > uitkomst. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc;
  const BEURTEN = 6, SECONDEN = 100, GOED = 8, FOUT = -4;
  const D = () => S.stand.ronde.data;
  const knop = (act, w, label, toets, hoofd, uit) => `<button class="rk-knop ${hoofd ? 'rk-hoofd' : ''}" data-act="${act}" data-w="${esc(w)}" ${uit ? 'disabled' : ''}>${label}${toets ? ` <kbd>${toets}</kbd>` : ''}</button>`;
  const bewaarTeken = () => { S.bewaar(); S.teken(); };

  function nieuweBeurt(nr) {
    const r = S.volgendeRegel('categorie');
    const d = S.stand.ronde.data = { nr, stap: r ? 'bieden' : 'leeg', bod: {}, goed: [], extra: 0, rest: SECONDEN, pauze: false, team: null, uit: null };
    if (r) {
      const i = r.indexOf('|');
      d.naam = r.slice(0, i).trim();
      d.lijst = [...new Set(r.slice(i + 1).split(';').map(x => x.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'nl'));
    }
    bewaarTeken();
  }
  const aantal = d => d.goed.length + d.extra;
  /* Hoogste bod wint; bij een gelijk bod het team dat het eerst bood. */
  const hoogste = d => S.inhoud.teams.map(t => ({ t, b: d.bod[t.id] })).filter(x => x.b && x.b.n > 0).sort((a, b) => b.b.n - a.b.n || a.b.t - b.b.t)[0] || null;
  const doel = d => d.bod[d.team].n;

  function bied(tid, n) {
    const d = D(), x = Math.round(Number(n));
    if (!Number.isFinite(x) || !['bieden', 'bod'].includes(d.stap) || !S.team(tid)) return;
    const w = S.klem(x, 0, d.lijst.length);
    if (d.bod[tid] && d.bod[tid].n === w) return;
    d.bod[tid] = { n: w, t: Date.now() };
    bewaarTeken();
  }

  function klok() {
    S.timer.start({
      duur: SECONDEN, rest: D().rest,
      tik: r => {
        const d = D(), s = Math.ceil(r), el = document.getElementById('rk-klok');
        if (el && el.textContent !== String(s)) { el.textContent = s; el.classList.toggle('rk-krap', s <= 10); }
        const ring = document.getElementById('rk-ring'); if (ring) ring.setAttribute('stroke-dashoffset', 100 - r / SECONDEN * 100);
        if (d.rest !== s) { d.rest = s; S.bewaar(); }
      },
      klaar: () => { const d = D(); if (d.stap === 'spelen') { d.stap = 'oordeel'; d.rest = 0; bewaarTeken(); } }
    });
  }

  /* Boekt de punten; na een correctie wordt de oude boeking vervangen. */
  function verwerk() {
    const d = D(), haal = aantal(d) >= doel(d), t = d.team;
    if (d.uit && d.uit.haal === haal) return false;
    if (d.uit) { S.wegBoek(d.uit.boek); if (!d.uit.haal) S.stand.slokken[t]--; }
    S.boek({ team: t, punten: haal ? GOED : FOUT, reden: `Categorie: ${d.naam}`, spel: 'categorie' });
    d.uit = { haal, boek: S.stand.boek[S.stand.boek.length - 1].id };
    if (!haal) S.slok(t);
    return true;
  }
  function rondAf() {
    const d = D();
    S.timer.stop();
    d.stap = 'uitkomst';
    verwerk(); bewaarTeken();
    const t = S.team(d.team), w = S.woord();
    S.moment(d.uit.haal ? { soort: 'goed', titel: 'Gehaald!', tekst: `${t.naam} gaat ${GOED} meter vooruit.`, kleur: t.kleur, namen: S.leden(t.id) }
      : { soort: 'pech', titel: 'Niet gehaald!', tekst: `${t.naam} gaat ${-FOUT} meter achteruit en neemt een ${w.slok}.`, kleur: t.kleur, namen: S.leden(t.id) });
  }
  function wijzig(fn) {
    const d = D();
    if (!['spelen', 'oordeel', 'uitkomst'].includes(d.stap)) return;
    const voor = aantal(d);
    fn(d);
    if (aantal(d) > voor) S.geluid.speel('proost');
    if (d.stap === 'uitkomst') verwerk();
    else if (aantal(d) >= doel(d)) return rondAf();
    bewaarTeken();
  }
  const vink = i => { const d = D(); if (Number.isInteger(i) && d.lijst[i] !== undefined) wijzig(x => { x.goed = x.goed.includes(i) ? x.goed.filter(y => y !== i) : x.goed.concat(i); }); };
  const extra = n => wijzig(d => { d.extra = Math.max(0, d.extra + n); });
  function pauze() {
    const d = D();
    if (d.stap !== 'spelen') return;
    d.pauze = !d.pauze;
    if (d.pauze) S.timer.stop();
    bewaarTeken();      // na() start de klok weer
  }
  function verder() {
    const d = D();
    if (d.stap === 'bieden') { d.stap = 'bod'; S.geluid.speel('tada'); bewaarTeken(); }
    else if (d.stap === 'bod') {
      const h = hoogste(d);
      if (!h) return S.melding('Nog geen enkel team heeft geboden. Vul met + een bod in.');
      d.team = h.t.id; d.stap = 'spelen'; bewaarTeken();
    } else if (d.stap === 'spelen') pauze();
    else if (d.stap === 'oordeel') rondAf();
    else if (d.stap === 'uitkomst' && d.nr + 1 < BEURTEN) nieuweBeurt(d.nr + 1);
    else return false;
    return true;
  }

  const vakken = d => {
    const n = Math.max(doel(d), aantal(d)), g = d.goed.map(i => d.lijst[i]).concat(Array(d.extra).fill('Goed!'));
    return `<ol class="rk-vakken ${n > 12 ? 'rk-vol' : ''}">${Array.from({ length: n }, (_, i) => `<li class="${g[i] ? 'rk-raak' : ''} ${i < g.length - 1 ? 'rk-oud' : ''}"><i>${i + 1}</i>${esc(g[i] || '')}</li>`).join('')}</ol>`;
  };
  const kop = d => `<div class="rk-catkop"><span class="rk-rondenr">Beurt ${d.nr + 1} van ${BEURTEN}</span><h1>${esc(d.naam)}</h1></div>`;
  const lijf = {
    leeg: () => '<h1>Er staan geen categorieën in Voorbereiden</h1><p>Vul ze aan, of ga door naar de uitslag.</p>',
    bieden: d => `${kop(d)}<p class="rk-catregel">Hoeveel kunnen jullie er noemen in ${SECONDEN} seconden? Er zijn ${d.lijst.length} goede antwoorden.</p>
      <div class="rk-uitslag">${S.inhoud.teams.map(t => { const b = S.bediener(t.id); return `<div style="--kleur:${S.kleurOk(t.kleur)}">${S.pop(t)}<h2>${esc(t.naam)}</h2><span class="rk-bodstatus ${d.bod[t.id] ? 'rk-binnen' : ''}">${d.bod[t.id] ? 'Bod is binnen' : 'Overlegt…'}</span><small>${b ? S.gezicht(b, 'biedt via de telefoon') : 'Geen telefoon: roep je bod na het sluiten'}</small></div>`; }).join('')}</div>`,
    bod: d => { const h = hoogste(d); return `${kop(d)}<div class="rk-uitslag">${S.inhoud.teams.map(t => { const n = d.bod[t.id] ? d.bod[t.id].n : 0; return `<div class="${h && h.t.id === t.id ? 'rk-winnaar' : ''}" style="--kleur:${S.kleurOk(t.kleur)}">${S.pop(t)}<h2>${esc(t.naam)}</h2><div><b class="rk-bod">${n || '–'}</b></div><div class="rk-rij rk-midden">${knop('cBod', t.id + '|-1', '−', '', false, !n)}${knop('cBod', t.id + '|1', '+', '', false, n >= d.lijst.length)}</div></div>`; }).join('')}</div>`; },
    spelen: d => { const t = S.team(d.team); return `${kop(d)}<div class="rk-catspel" style="--kleur:${S.kleurOk(t.kleur)}"><div class="rk-catklok"><h2>${esc(t.naam)}</h2><div class="rk-wijzer"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#17120e"/><circle id="rk-ring" cx="100" cy="100" r="82" fill="none" stroke="${S.kleurOk(t.kleur)}" stroke-width="14" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - d.rest / SECONDEN * 100}" transform="rotate(-90 100 100)"/></svg><output id="rk-klok" class="${d.rest <= 10 ? 'rk-krap' : ''}">${d.rest}</output></div><b>${d.stap === 'oordeel' ? 'De tijd is om' : d.pauze ? 'Pauze' : 'seconden'}</b><p><strong>${aantal(d)}</strong> van ${doel(d)}</p>${S.gezichten(S.leden(t.id))}</div>${vakken(d)}</div>`; },
    uitkomst: d => { const t = S.team(d.team); return `${kop(d)}<p class="rk-catregel rk-uitkomst" style="--kleur:${S.kleurOk(t.kleur)}">${esc(t.naam)}: ${aantal(d)} van ${doel(d)}. ${d.uit.haal ? `Gehaald, ${GOED} meter vooruit!` : `Niet gehaald, ${-FOUT} meter terug.`}</p>
      <ul class="rk-alles ${d.lijst.length > 15 ? 'rk-vol' : ''}">${d.lijst.map((a, i) => `<li class="${d.goed.includes(i) ? 'rk-raak' : ''}">${esc(a)}</li>`).join('')}</ul>`; }
  };
  lijf.oordeel = lijf.spelen;

  const knoppen = d => {
    const plus = knop('cExtra', '-1', '−1', '−', false, !d.extra) + knop('cExtra', '1', 'Goed antwoord', '+');
    return {
      leeg: () => knop('rVerder', '', 'Naar de uitslag', 'spatie', true),
      bieden: () => knop('cVerder', '', 'Bieden sluiten', 'spatie', true),
      bod: () => { const h = hoogste(d); return knop('cVerder', '', h ? `${esc(h.t.naam)} speelt: start de klok` : 'Start de klok', 'spatie', true); },
      spelen: () => plus + knop('cVerder', '', d.pauze ? 'Klok verder' : 'Pauze', 'spatie', d.pauze) + knop('cAf', '', 'Beurt afronden', 'Enter'),
      oordeel: () => plus + knop('cVerder', '', 'Beurt afronden', 'spatie', true),
      uitkomst: () => d.nr + 1 < BEURTEN ? knop('cVerder', '', 'Volgende categorie', 'spatie', true) : knop('rVerder', '', 'Naar de uitslag', 'spatie', true)
    }[d.stap]();
  };

  S.spelen.categorie = {
    eigenKnoppen: true,
    zacht: () => ['bieden', 'bod'].includes(D().stap),
    begin: () => nieuweBeurt(0),
    render: () => { const d = D(); return d.stap ? `<div class="rk-cat">${lijf[d.stap](d)}</div><div class="rk-rij rk-onder rk-midden">${knoppen(d)}</div>` : ''; },
    na: () => { const d = D(); if (d.stap === 'spelen' && !d.pauze && !S.timer.loopt) klok(); },
    weg: () => { const d = D(); if (d.stap === 'spelen' && !d.pauze) { d.pauze = true; S.bewaar(); } },
    act: {
      cVerder: verder,
      cAf: () => { if (D().stap === 'spelen') rondAf(); },
      cExtra: w => extra(Number(w) > 0 ? 1 : -1),
      cBod: w => { const [t, n] = w.split('|'), b = D().bod[t]; bied(t, (b ? b.n : 0) + Number(n)); }
    },
    toets: e => {
      const s = D().stap;
      if (e.key === ' ') return verder();
      if (e.key === 'Enter' && s === 'spelen') { rondAf(); return true; }
      if (['+', '='].includes(e.key)) { extra(1); return true; }
      if (e.key === '-') { extra(-1); return true; }
    },
    tel: (sp, t) => {
      const d = D(); if (!t || !d.stap || d.stap === 'leeg') return null;
      const b = S.bediener(t.id), mijn = d.bod[t.id];
      if (d.stap === 'bieden') {
        const v = { kop: d.naam, tekst: mijn ? `Jullie bod: ${mijn.n}. Je kunt het nog veranderen.` : `Er zijn ${d.lijst.length} goede antwoorden. Hoeveel noemen jullie er in ${SECONDEN} seconden?` };
        if (b && b.id === sp.id) v.blokken = [{ b: 'invoer', act: 'bod', sleutel: 'bod' + d.nr, getal: true, plek: `Jullie bod, 1 t/m ${d.lijst.length}`, label: mijn ? 'Bod veranderen' : 'Bod versturen' }];
        else if (b) { v.tekst += ` ${b.naam} vult het bod in.`; v.blokken = [{ b: 'mensen', groot: true, mensen: [S.mens(b)] }]; }
        return v;
      }
      if (d.stap === 'bod') return { kop: 'Het bieden is gesloten', tekst: mijn ? `Jullie boden ${mijn.n}.` : 'Jullie hebben niet geboden.' };
      if (d.stap === 'uitkomst') return { kop: d.uit.haal ? 'Gehaald!' : 'Niet gehaald', tekst: `${S.team(d.team).naam}: ${aantal(d)} van ${doel(d)}.` };
      return d.team === t.id ? { kop: `Noem er ${doel(d)}!`, tekst: `${d.naam}. Al ${aantal(d)} goed.` } : { kop: `${S.team(d.team).naam} speelt`, tekst: `Luister mee en houd je mond! ${aantal(d)} van ${doel(d)} goed.`, blokken: [{ b: 'mensen', mensen: S.leden(d.team).map(S.mens) }] };
    },
    opTel: (sp, act, w) => {
      const t = S.teamVan(sp.id), b = t && S.bediener(t.id);
      if (act === 'bod' && D().stap === 'bieden' && b && b.id === sp.id && /^\d{1,3}$/.test(String(w).trim()) && Number(w) > 0) bied(t.id, w);
    },
    leider: () => {
      const d = D(), h = { kop: d.naam || 'Categorieronde', blokken: [] };
      if (d.stap === 'bieden') {
        h.verder = 'Bieden sluiten';
        h.tekst = `Beurt ${d.nr + 1} van ${BEURTEN}`;
        h.blokken.push({ b: 'geheim', tekst: S.inhoud.teams.map(t => `${t.pion}: ${d.bod[t.id] ? d.bod[t.id].n : 'nog niet'}`).join(' · ') });
      } else if (d.stap === 'bod') {
        const x = hoogste(d);
        h.verder = 'Start de klok'; h.tekst = x ? `${x.t.naam} biedt het hoogst: ${x.b.n}.` : 'Er is nog niet geboden.';
      } else if (['spelen', 'oordeel', 'uitkomst'].includes(d.stap)) {
        h.tekst = `${S.team(d.team).naam}: ${aantal(d)} van ${doel(d)}. ${d.stap === 'spelen' ? 'Tik de goede antwoorden aan.' : d.stap === 'oordeel' ? 'De tijd is om. Klopt de lijst?' : 'Verkeerd getikt? Herstel het hier.'}`;
        h.blokken.push({ b: 'knoppen', raster: true, knoppen: d.lijst.map((a, i) => ({ act: 'aw', w: i, label: a, stijl: d.goed.includes(i) ? 'hoofd' : '' })) },
          { b: 'knoppen', raster: true, knoppen: [{ act: 'extra', w: -1, label: 'Extra −1', uit: !d.extra }, { act: 'extra', w: 1, label: `Extra goed (${d.extra})` }] });
        if (d.stap === 'spelen') { h.verder = d.pauze ? 'Klok verder' : 'Pauze'; h.blokken.push({ b: 'knoppen', knoppen: [{ act: 'af', w: '', label: 'Beurt afronden' }] }); }
        else h.verder = d.stap === 'oordeel' ? 'Beurt afronden' : d.nr + 1 < BEURTEN ? 'Volgende categorie' : 'Naar de uitslag';
      }
      return h;
    },
    opLeider: (act, w) => {
      if (act === 'aw') vink(Number(w));
      else if (act === 'extra') extra(Number(w) > 0 ? 1 : -1);
      else if (act === 'af' && D().stap === 'spelen') rondAf();
    }
  };
})();
