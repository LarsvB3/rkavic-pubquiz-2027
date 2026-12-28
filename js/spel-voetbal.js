/* Ronde 2: voetbalkennis.
   Per vraag: lees (voorlezen) > open (30 s antwoorden) > dicht > antwoord.
   Per team geeft steeds een ander lid het antwoord: de aanvoerder van die vraag. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc;
  const VRAGEN = 12, SECONDEN = 30, GOED = 3, LETTERS = 'ABCD';
  const D = () => S.stand.ronde.data;
  const knop = (act, w, label, toets, hoofd) => `<button class="rk-knop ${hoofd ? 'rk-hoofd' : ''}" data-act="${act}" data-w="${esc(w)}">${label}${toets ? ` <kbd>${toets}</kbd>` : ''}</button>`;
  const bewaarTeken = () => { S.bewaar(); S.teken(); };
  const kleur = t => `--kleur:${S.kleurOk(t.kleur)}`;

  function nieuweVraag(nr) {
    const r = S.volgendeRegel('voetbal'), v = r && S.leesVraag(r);
    const d = S.stand.ronde.data = { nr, stap: v ? 'lees' : 'leeg', antw: {}, uit: {}, rest: SECONDEN, pauze: false };
    if (v) Object.assign(d, { vraag: v.vraag, goed: v.goed, ook: v.ook || [], opties: v.fout.length ? S.schud([v.goed].concat(v.fout)) : null });
    bewaarTeken();
  }

  /* De aanvoerder schuift elke vraag een plek op. Zonder telefoon neemt de volgende het over. */
  function aanvoerder(tid) {
    const l = S.leden(tid);
    for (let i = 0; i < l.length; i++) { const s = l[(D().nr + i) % l.length]; if (S.net.spelerVerbonden(s.id)) return s; }
    return null;
  }

  const kaal = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const klopt = (d, a) => a !== undefined && (d.opties ? a === d.goed : d.ook.some(x => kaal(x) === kaal(a)));

  function antwoord(tid, a) {
    const d = D();
    if (!S.team(tid) || d.stap !== 'open' || d.antw[tid] === a) return;
    if (d.antw[tid] === undefined) S.geluid.speel('proost');
    d.antw[tid] = a;
    bewaarTeken();
  }

  function klok() {
    S.timer.start({
      duur: SECONDEN, rest: D().rest,
      tik: r => {
        const d = D(), s = Math.ceil(r), el = document.getElementById('rk-vklok');
        if (el && el.textContent !== String(s)) { el.textContent = s; el.classList.toggle('rk-krap', s <= 5); }
        const b = document.getElementById('rk-vbalk'); if (b) b.style.width = r / SECONDEN * 100 + '%';
        if (d.rest !== s) { d.rest = s; S.bewaar(); }
      },
      klaar: () => { const d = D(); if (d.stap === 'open') { d.stap = 'dicht'; d.rest = 0; bewaarTeken(); } }
    });
  }

  /* Boekt de uitslag van één team; een correctie vervangt de oude boeking. */
  function zetUit(t, goed) {
    const d = D(), u = d.uit[t.id];
    if (u && u.goed === goed) return;
    if (u) { if (u.boek) S.wegBoek(u.boek); else S.stand.slokken[t.id]--; }
    d.uit[t.id] = { goed, boek: null };
    if (goed) {
      S.boek({ team: t.id, punten: GOED, reden: `Voetbal: ${d.vraag}`, spel: 'voetbal' });
      d.uit[t.id].boek = S.stand.boek[S.stand.boek.length - 1].id;
    } else S.slok(t.id);
  }
  function toon() {
    const d = D();
    S.timer.stop();
    d.stap = 'antwoord';
    for (const t of S.inhoud.teams) zetUit(t, klopt(d, d.antw[t.id]));
    S.geluid.speel(Object.values(d.uit).some(u => u.goed) ? 'tada' : 'woe');
    bewaarTeken();
  }
  function wissel(tid) {
    const d = D(), t = S.team(tid);
    if (d.stap !== 'antwoord' || !t) return;
    zetUit(t, !(d.uit[tid] && d.uit[tid].goed));
    bewaarTeken();
  }
  function pauze() {
    const d = D();
    if (d.stap !== 'open') return;
    d.pauze = !d.pauze;
    if (d.pauze) S.timer.stop();
    bewaarTeken();      // na() start de klok weer
  }
  function verder() {
    const d = D();
    if (d.stap === 'lees') { d.stap = 'open'; bewaarTeken(); }
    else if (d.stap === 'open' && d.pauze) pauze();
    else if (d.stap === 'open') { S.timer.stop(); d.stap = 'dicht'; bewaarTeken(); }
    else if (d.stap === 'dicht') toon();
    else if (d.stap === 'antwoord' && d.nr + 1 < VRAGEN) nieuweVraag(d.nr + 1);
    else return false;
    return true;
  }

  /* ---------- Tv ---------- */
  const opties = d => `<ol class="rk-vopties">${d.opties.map((o, i) => `<li class="${d.stap === 'antwoord' ? (o === d.goed ? 'rk-raak' : 'rk-mis') : ''}"><i>${LETTERS[i]}</i><span>${esc(o)}</span></li>`).join('')}</ol>`;
  const open = d => d.stap === 'antwoord' ? `<p class="rk-vopen rk-raak">${esc(d.goed)}</p>` : '<p class="rk-vopen">Open vraag: typ het antwoord</p>';
  const gaf = (d, t) => {
    const a = d.antw[t.id];
    if (a === undefined) return 'Geen antwoord';
    return d.opties ? `${LETTERS[d.opties.indexOf(a)]}: ${a}` : a;
  };
  const teamvak = (d, t) => {
    const a = aanvoerder(t.id), u = d.uit[t.id], er = d.antw[t.id] !== undefined;
    const s = d.stap === 'antwoord'
      ? `<b class="rk-vuit">${(u.goed ? S.icoon('klaar') : '')}${u.goed ? `+${GOED} meter` : `Fout: ${S.woord().slok}`}</b><small>${esc(gaf(d, t))}</small><button class="rk-klein" data-act="vWissel" data-w="${esc(t.id)}">${u.goed ? 'Toch fout' : 'Toch goed'}</button>`
      : `<b class="rk-vuit">${d.stap === 'lees' ? 'Klaar?' : er ? 'Antwoord is binnen' : d.stap === 'dicht' ? 'Geen antwoord' : 'Overlegt…'}</b><small>${a ? `${esc(a.naam)} antwoordt` : 'Geen telefoon verbonden'}</small>${!a && d.stap === 'open' && d.opties ? `<div class="rk-rij rk-midden">${d.opties.map((o, i) => `<button class="rk-klein ${d.antw[t.id] === o ? 'rk-actief' : ''}" data-act="vKies" data-w="${esc(t.id)}|${i}">${LETTERS[i]}</button>`).join('')}</div>` : ''}`;
    return `<div class="${er && d.stap !== 'antwoord' ? 'rk-vbinnen' : ''} ${u ? (u.goed ? 'rk-vgoed' : 'rk-vfout') : ''}" style="${kleur(t)}">${S.pop(t)}<div><h2>${esc(t.naam)}</h2>${s}</div></div>`;
  };
  const scherm = d => d.stap === 'leeg' ? '<h1>Er staan geen vragen in Voorbereiden</h1><p>Vul ze aan, of ga door naar de uitslag.</p>'
    : `<div class="rk-vkop"><span class="rk-rondenr">Vraag ${d.nr + 1} van ${VRAGEN}</span>${d.stap === 'open' || d.stap === 'dicht' ? `<output id="rk-vklok" class="${d.rest <= 5 && d.stap === 'open' ? 'rk-krap' : ''}">${d.rest}</output>` : ''}</div>
      <h1 class="rk-vvraag">${esc(d.vraag)}</h1>
      <div class="rk-vtijd"><i id="rk-vbalk" style="width:${d.stap === 'lees' ? 100 : d.stap === 'open' ? d.rest / SECONDEN * 100 : 0}%"></i></div>
      ${d.stap === 'lees' ? `<p class="rk-vopen">${d.opties ? 'Straks zie je de antwoorden' : 'Dit is een open vraag'}</p>` : d.opties ? opties(d) : open(d)}
      <div class="rk-vteams">${S.inhoud.teams.map(t => teamvak(d, t)).join('')}</div>`;
  const laatste = d => d.nr + 1 >= VRAGEN;
  const label = d => ({ lees: 'Start de klok', open: d.pauze ? 'Klok verder' : 'Antwoorden sluiten', dicht: 'Toon het antwoord', antwoord: laatste(d) ? 'Naar de uitslag' : 'Volgende vraag', leeg: 'Naar de uitslag' })[d.stap];

  S.spelen.voetbal = {
    eigenKnoppen: true,
    zacht: () => ['lees', 'open', 'dicht'].includes(D().stap),
    begin: () => nieuweVraag(0),
    render: () => { const d = D(); return d.stap ? `<div class="rk-vraag rk-v-${d.stap}">${scherm(d)}</div><div class="rk-rij rk-onder rk-midden">${d.stap === 'open' && !d.pauze ? knop('vPauze', '', 'Pauze', 'Enter') : ''}${d.stap === 'leeg' || (d.stap === 'antwoord' && laatste(d)) ? knop('rVerder', '', label(d), 'spatie', true) : knop('vVerder', '', label(d), 'spatie', true)}</div>` : ''; },
    na: () => { const d = D(); if (d.stap === 'open' && !d.pauze && !S.timer.loopt) klok(); },
    weg: () => { const d = D(); if (d.stap === 'open' && !d.pauze) { d.pauze = true; S.bewaar(); } },
    act: {
      vVerder: verder, vPauze: pauze, vWissel: wissel,
      vKies: w => { const [t, i] = w.split('|'), o = D().opties; if (o && o[i]) antwoord(t, o[i]); }
    },
    toets: e => {
      if (e.key === ' ') return verder();
      if (e.key === 'Enter' && D().stap === 'open') { pauze(); return true; }
    },
    tel: (sp, t) => {
      const d = D(); if (!t || !d.stap || d.stap === 'leeg') return null;
      const a = aanvoerder(t.id), ik = a && a.id === sp.id, mijn = d.antw[t.id];
      if (d.stap === 'lees') return { kop: `Vraag ${d.nr + 1}`, tekst: `Luister goed. ${ik ? 'Jij geeft zo het antwoord voor je team!' : a ? `${a.naam} geeft het antwoord.` : ''}` };
      if (d.stap === 'open') {
        const v = { kop: ik ? 'Jij geeft het antwoord' : 'Overleg met je team', tekst: `${d.vraag}${mijn !== undefined ? ` Jullie antwoord: ${mijn}.` : ''}`, blokken: [] };
        if (ik) {
          v.tekst += mijn !== undefined ? ' Je kunt het nog veranderen.' : '';
          v.blokken.push(d.opties ? { b: 'knoppen', knoppen: d.opties.map((o, i) => ({ act: 'kies', w: d.nr + '|' + i, label: `${LETTERS[i]}. ${o}`, stijl: mijn === o ? 'hoofd' : '' })) }
            : { b: 'invoer', act: 'typ', sleutel: 'v' + d.nr, plek: 'Jullie antwoord', label: mijn !== undefined ? 'Antwoord veranderen' : 'Antwoord versturen' });
        } else if (a) v.tekst += ` ${a.naam} vult het in.`;
        return v;
      }
      if (d.stap === 'dicht') return { kop: 'De tijd is om', tekst: mijn !== undefined ? `Jullie antwoord: ${mijn}.` : 'Jullie hebben geen antwoord gegeven.' };
      const u = d.uit[t.id], w = S.woord();
      return u && u.goed ? { kop: 'Goed!', tekst: `${d.goed}. Jullie gaan ${GOED} meter vooruit.` } : { kop: `Fout: neem een ${w.slok}`, tekst: `Het goede antwoord was: ${d.goed}.` };
    },
    opTel: (sp, act, w) => {
      const d = D(), t = S.teamVan(sp.id), a = t && aanvoerder(t.id);
      if (d.stap !== 'open' || !a || a.id !== sp.id) return;
      if (act === 'kies' && d.opties) { const [nr, i] = String(w).split('|').map(Number); if (nr === d.nr && d.opties[i] !== undefined) antwoord(t.id, d.opties[i]); }
      else if (act === 'typ' && !d.opties) { const x = String(w).trim().slice(0, 60); if (x) antwoord(t.id, x); }
    },
    leider: () => {
      const d = D(), h = { kop: d.stap === 'leeg' ? 'Geen vragen' : `Vraag ${d.nr + 1} van ${VRAGEN}`, tekst: d.vraag, verder: label(d), blokken: [] };
      if (!d.vraag) return h;
      h.blokken.push({ b: 'geheim', tekst: `Goed: ${d.goed}` });
      if (d.stap === 'open' || d.stap === 'dicht') h.blokken.push({ b: 'geheim', tekst: S.inhoud.teams.map(t => `${t.pion}: ${d.antw[t.id] === undefined ? 'nog niets' : d.antw[t.id]}`).join(' · ') });
      if (d.stap === 'open' && !d.pauze) h.blokken.push({ b: 'knoppen', knoppen: [{ act: 'pauze', w: '', label: 'Pauze' }] });
      if (d.stap === 'antwoord') h.blokken.push({ b: 'knoppen', knoppen: S.inhoud.teams.map(t => ({ act: 'wissel', w: t.id, label: `${t.pion}: ${d.uit[t.id].goed ? 'goed. Toch fout?' : 'fout. Toch goed?'}` })) });
      return h;
    },
    opLeider: (act, w) => { if (act === 'pauze') pauze(); else if (act === 'wissel') wissel(w); }
  };
})();
