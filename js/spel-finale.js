/* Ronde 5: snelheidsfinale met afvallers.
   kies (2 spelers per team) > klaar > speel (100 s vragenvuur) > tijd > [beslis bij gelijke stand] > uit
   en zo verder tot er één speler over is: winnaar. Die pakt alle meters voor het team. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc;
  const SECONDEN = 100, PER_TEAM = 2, METERS = 25;
  /* Niveau van de vragen per ronde, om de beurt. */
  const NIVEAUS = [[2, 1, 2], [2, 2, 3], [2, 3], [3]];
  const D = () => S.stand.ronde.data;
  const knop = (act, w, label, toets, hoofd) => `<button class="rk-knop ${hoofd ? 'rk-hoofd' : ''}" data-act="${act}" data-w="${esc(w)}">${label}${toets ? ` <kbd>${toets}</kbd>` : ''}</button>`;
  const bewaarTeken = () => { S.bewaar(); S.teken(); };
  const stijl = t => `--kleur:${S.kleurOk(t && t.kleur)}`;
  const naam = id => (S.speler(id) || { naam: '?' }).naam;
  const namen = l => l.map(naam).join(l.length === 2 ? ' en ' : ', ');
  const nodig = t => Math.min(PER_TEAM, S.leden(t.id).length);
  const compleet = d => S.inhoud.teams.every(t => (d.keus[t.id] || []).length === nodig(t));
  const afvallers = d => d.ronde === 1 && d.spelers.length > 4 ? 2 : 1;
  const punten = n => `${n} ${Math.abs(n) === 1 ? 'punt' : 'punten'}`;
  const zin = l => `${namen(l)} ${l.length > 1 ? 'vallen' : 'valt'} af`;

  function begin() {
    S.stand.ronde.data = { stap: 'kies', keus: {}, ronde: 1, spelers: [], score: {}, eruit: [], rest: SECONDEN, pauze: false, nr: 0, vraag: null, drukker: null, vorig: null };
    bewaarTeken();
  }
  function kies(tid, sid) {
    const d = D(), t = S.team(tid);
    if (d.stap !== 'kies' || !t || !S.leden(tid).some(s => s.id === sid)) return;
    const k = d.keus[tid] || [];
    d.keus[tid] = k.includes(sid) ? k.filter(x => x !== sid) : k.concat(sid).slice(-nodig(t));   // een derde keuze vervangt de eerste
    bewaarTeken();
  }

  /* ---------- Vragen en buzzers ---------- */
  function volgendeVraag() {
    const d = D(), rij = NIVEAUS[Math.min(d.ronde, NIVEAUS.length) - 1];
    d.vraag = S.volgendeFinale(d.stap === 'beslis' ? 2 : rij[d.nr % rij.length]);
    d.nr++; d.drukker = null;
    S.buzz.stop();
    bewaarTeken();       // na() zet de buzzers open
  }
  const magDrukken = sp => { const d = D(); return !!d && (d.stap === 'speel' ? d.spelers : d.stap === 'beslis' ? d.strijd : []).includes(sp.id); };
  function gedrukt(sp) {
    const d = D();
    if (d.drukker || !magDrukken(sp) || d.pauze) return;
    d.drukker = sp.id;
    S.buzz.stop();
    S.geluid.speel('buzzer');
    bewaarTeken();
  }
  function oordeel(goed) {
    const d = D(), id = d.drukker;
    if (!id || !['speel', 'tijd', 'beslis'].includes(d.stap)) return;
    d.vorig = { id, goed, antwoord: d.vraag ? d.vraag.goed : '', stap: d.stap };
    d.drukker = null;
    const t = S.teamVan(id);
    if (!goed && t) S.slok(t.id);
    S.geluid.speel(goed ? 'proost' : 'woe');
    if (d.stap === 'beslis') {
      d.strijd = d.strijd.filter(x => x !== id);
      if (!goed) { d.eruit.push(id); d.weg--; }
      if (d.weg <= 0) return valAf();
      if (d.strijd.length <= d.weg) { d.eruit.push(...d.strijd); return valAf(); }
      return volgendeVraag();
    }
    d.score[id] = (d.score[id] || 0) + (goed ? 1 : -1);
    if (d.stap === 'speel') volgendeVraag(); else bewaarTeken();
  }
  /* Vorige oordeel omdraaien, bijvoorbeeld na een verkeerde tik. */
  function herstel() {
    const d = D(), v = d.vorig;
    if (!v || v.stap === 'beslis' || !['speel', 'tijd'].includes(d.stap)) return;
    v.goed = !v.goed;
    d.score[v.id] += v.goed ? 2 : -2;
    const t = S.teamVan(v.id);
    if (t) S.stand.slokken[t.id] = Math.max(0, (S.stand.slokken[t.id] || 0) + (v.goed ? -1 : 1));
    bewaarTeken();
  }
  function sla() {
    const d = D();
    if (d.drukker || !['speel', 'beslis'].includes(d.stap) || d.pauze) return;
    d.vorig = { id: null, goed: false, antwoord: d.vraag ? d.vraag.goed : '' };
    volgendeVraag();
  }

  /* ---------- Afvallen ---------- */
  function beslis() {
    const d = D(), l = d.spelers.slice().sort((a, b) => (d.score[a] || 0) - (d.score[b] || 0)), n = afvallers(d);
    const grens = d.score[l[n - 1]] || 0, zeker = l.filter(x => (d.score[x] || 0) < grens), gelijk = l.filter(x => (d.score[x] || 0) === grens);
    d.eruit = zeker; d.weg = n - zeker.length; d.vorig = null;
    if (gelijk.length === d.weg) { d.eruit = zeker.concat(gelijk); return valAf(); }
    Object.assign(d, { stap: 'beslis', strijd: gelijk, nr: 0, pauze: false });
    S.geluid.speel('alarm');
    volgendeVraag();
  }
  function valAf() {
    const d = D();
    S.buzz.stop();
    d.spelers = d.spelers.filter(x => !d.eruit.includes(x));
    d.stap = 'uit'; d.vraag = null; d.drukker = null;
    S.geluid.speel('woe');
    bewaarTeken();
  }
  function wint() {
    const d = D(), t = S.teamVan(d.spelers[0]);
    d.stap = 'winnaar';
    if (t) S.boek({ team: t.id, punten: METERS, reden: `Finale gewonnen door ${naam(d.spelers[0])}`, spel: 'finale' });
    S.geluid.speel('tada'); S.geluid.speel('juich');
    bewaarTeken();
  }

  function klok() {
    S.timer.start({
      duur: SECONDEN, rest: D().rest,
      tik: r => {
        const d = D(), s = Math.ceil(r), el = document.getElementById('rk-fklok');
        if (el && el.textContent !== String(s)) { el.textContent = s; el.classList.toggle('rk-krap', s <= 10); }
        const ring = document.getElementById('rk-fring'); if (ring) ring.setAttribute('stroke-dashoffset', 100 - r / SECONDEN * 100);
        if (d.rest !== s) { d.rest = s; S.bewaar(); }
      },
      klaar: () => { const d = D(); if (d.stap === 'speel') { d.stap = 'tijd'; d.rest = 0; S.buzz.stop(); bewaarTeken(); } }
    });
  }
  function pauze() {
    const d = D();
    if (d.stap !== 'speel') return;
    d.pauze = !d.pauze;
    if (d.pauze) { S.timer.stop(); S.buzz.stop(); }
    bewaarTeken();
  }
  function verder() {
    const d = D();
    if (d.stap === 'kies') {
      if (!compleet(d)) { S.melding('Kies eerst twee spelers per team.'); return true; }
      d.spelers = S.inhoud.teams.flatMap(t => d.keus[t.id] || []); d.stap = 'klaar'; bewaarTeken();
    } else if (d.stap === 'klaar') {
      Object.assign(d, { stap: 'speel', rest: SECONDEN, pauze: false, nr: 0, vorig: null, eruit: [], score: Object.fromEntries(d.spelers.map(x => [x, 0])) });
      volgendeVraag();
    } else if (d.stap === 'speel' && d.pauze) pauze();
    else if (d.stap === 'speel' || d.stap === 'beslis') sla();
    else if (d.stap === 'tijd') { if (!d.drukker) beslis(); }
    else if (d.stap === 'uit') { if (d.spelers.length > 1) { d.ronde++; d.stap = 'klaar'; bewaarTeken(); } else wint(); }
    else return false;
    return true;
  }

  /* ---------- Tv ---------- */
  const tegel = (d, id, i) => {
    const sp = S.speler(id), t = S.teamVan(id), eruit = d.eruit.includes(id), inStrijd = d.stap !== 'beslis' || d.strijd.includes(id);
    return `<button class="rk-ftegel ${d.drukker === id ? 'rk-fdruk' : ''} ${eruit ? 'rk-feruit' : ''} ${inStrijd ? '' : 'rk-fveilig'}" style="${stijl(t)}" data-act="fDruk" data-w="${esc(id)}">${sp ? S.avatar(sp, 'rk-middel') : ''}<span><b>${esc(naam(id))}</b><small>${esc(t ? t.pion : '')}</small></span>${d.stap === 'klaar' ? '' : `<output>${d.score[id] || 0}</output>`}${['speel', 'beslis'].includes(d.stap) && i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`;
  };
  const tegels = (d, l) => `<div class="rk-ftegels" style="--n:${l.length === 4 ? 2 : Math.min(l.length, l.length > 6 ? 5 : 3)}">${l.map((id, i) => tegel(d, id, i)).join('')}</div>`;
  const beurt = (d, tekst) => `<p class="rk-fbeurt" style="${stijl(S.teamVan(d.drukker))}">${S.avatar(S.speler(d.drukker))}<span>${esc(naam(d.drukker))} ${esc(tekst)}</span></p>`;
  const vorig = d => d.vorig ? `<p class="rk-fvorig">Vorige: <b>${esc(d.vorig.antwoord)}</b>${d.vorig.id ? ` ${S.speler(d.vorig.id) ? S.gezicht(S.speler(d.vorig.id), `had het ${d.vorig.goed ? 'goed' : 'fout'}`) : ''}` : ''}</p>` : '';
  const wijzer = d => `<div class="rk-fwijzer"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" fill="#17120e"/><circle id="rk-fring" cx="100" cy="100" r="87" fill="none" stroke="#fff" stroke-width="13" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - d.rest / SECONDEN * 100}" transform="rotate(-90 100 100)"/></svg><output id="rk-fklok" class="${d.rest <= 10 && d.rest ? 'rk-krap' : ''}">${d.rest}</output></div>`;
  const vraagvak = d => {
    return `<div class="rk-fvraag"><h1 class="${d.vraag && d.vraag.vraag.length > 80 ? 'rk-flang' : ''}">${d.pauze ? 'Pauze' : d.vraag ? esc(d.vraag.vraag) : 'De vragen zijn op'}</h1>${d.drukker ? beurt(d, 'mag antwoorden!') : vorig(d)}</div>`;
  };
  const kop = d => `<span class="rk-rondenr">Finale, ronde ${d.ronde}</span>`;
  const regel = d => { const n = afvallers(d); return d.spelers.length === 2 ? 'De laatste twee. Wie wint, pakt alles!' : `${d.spelers.length} spelers, ${n === 1 ? 'één valt' : 'twee vallen'} af`; };
  const lijf = {
    kies: d => `<div class="rk-fkop"><h1>Wie gaan er naar voren?</h1><p>Elk team kiest twee spelers.</p></div><div class="rk-fkies">${S.inhoud.teams.map(t => { const b = S.bediener(t.id), k = d.keus[t.id] || []; return `<div style="${stijl(t)}"><header>${S.pop(t)}<div><h2>${esc(t.naam)}</h2><small>${k.length === nodig(t) ? 'Klaar!' : b ? S.gezicht(b, 'kiest via de telefoon') : 'Klik de spelers aan'}</small></div></header><div>${S.leden(t.id).map(s => `<button class="rk-poppetje ${k.includes(s.id) ? 'rk-gekozen' : ''}" data-act="fKies" data-w="${esc(t.id)}|${esc(s.id)}">${S.avatar(s)}<b>${esc(s.naam)}</b></button>`).join('')}</div></div>`; }).join('')}</div>`,
    klaar: d => `<div class="rk-fkop"><h1>Ronde ${d.ronde}</h1><p>${regel(d)}. Je hebt ${SECONDEN} seconden, iedereen begint op nul.</p></div>${tegels(d, d.spelers)}`,
    speel: d => `<div class="rk-fspel">${wijzer(d)}<div>${kop(d)}${vraagvak(d)}</div></div>${tegels(d, d.spelers)}`,
    tijd: d => `<div class="rk-fspel">${wijzer(d)}<div>${kop(d)}<div class="rk-fvraag"><h1>De tijd is om!</h1>${d.drukker ? beurt(d, `mag nog antwoorden: ${d.vraag ? d.vraag.vraag : ''}`) : vorig(d)}</div></div></div>${tegels(d, d.spelers)}`,
    beslis: d => `<div class="rk-fkop"><span class="rk-rondenr">Beslissing tussen ${esc(namen(d.strijd))}</span>${vraagvak(d)}<p>Goed is door. Fout is eruit.</p></div>${tegels(d, d.spelers)}`,
    uit: d => `<div class="rk-fkop"><h1>${esc(zin(d.eruit))}</h1><p>${d.spelers.length > 1 ? `Nog ${d.spelers.length} spelers over.` : `${esc(naam(d.spelers[0]))} is als enige over!`}</p></div>${tegels(d, d.spelers.concat(d.eruit).sort((a, b) => (d.score[b] || 0) - (d.score[a] || 0)))}`,
    winnaar: d => { const id = d.spelers[0], sp = S.speler(id), t = S.teamVan(id); return `<div class="rk-fwinnaar" style="${stijl(t)}">${S.confetti(40, t && t.kleur)}${sp ? S.avatar(sp, 'rk-groot') : ''}<h1>${esc(naam(id))} wint de finale!</h1><p>${esc(t ? t.naam : '')} pakt alle ${METERS} meter.</p></div>`; }
  };
  const label = d => ({ kies: 'Naar de start', klaar: 'Start de klok', speel: d.pauze ? 'Klok verder' : 'Niemand? Volgende vraag', beslis: 'Niemand? Volgende vraag', tijd: 'Wie valt er af?', uit: d.spelers.length > 1 ? 'Volgende ronde' : 'De winnaar!', winnaar: 'Naar de uitslag' })[d.stap];
  const knoppen = d => {
    if (d.drukker) return knop('fGoed', '', 'Goed', 'G', true) + knop('fFout', '', 'Fout', 'F');
    if (d.stap === 'winnaar') return knop('rVerder', '', label(d), 'spatie', true);
    return knop('fVerder', '', label(d), 'spatie', true) + (d.stap === 'speel' && !d.pauze ? knop('fPauze', '', 'Pauze', 'Enter') : '')
      + (d.vorig && d.vorig.id && ['speel', 'tijd'].includes(d.stap) ? knop('fHerstel', '', `Toch ${d.vorig.goed ? 'fout' : 'goed'}: ${esc(naam(d.vorig.id))}`, 'H') : '');
  };

  const toonMens = id => S.speler(id) ? [{ b: 'mensen', groot: true, mensen: [S.mens(S.speler(id))] }] : [];

  S.spelen.finale = {
    eigenKnoppen: true,
    zacht: () => true,
    begin,
    render: () => { const d = D(); return d.stap ? `<div class="rk-finale rk-f-${d.stap}">${lijf[d.stap](d)}</div><div class="rk-rij rk-onder rk-midden">${knoppen(d)}</div>` : ''; },
    na: () => {
      const d = D();
      if (d.stap === 'speel' && !d.pauze && !S.timer.loopt) klok();
      if ((d.stap === 'speel' || d.stap === 'beslis') && !d.pauze && !d.drukker && d.vraag && !S.buzz.open) S.buzz.start(magDrukken, gedrukt);
    },
    weg: () => { const d = D(); if (d.stap === 'speel' && !d.pauze) { d.pauze = true; S.bewaar(); } },
    act: {
      fVerder: verder, fPauze: pauze, fHerstel: herstel, fGoed: () => oordeel(true), fFout: () => oordeel(false),
      fKies: w => { const [t, s] = w.split('|'); kies(t, s); },
      fDruk: w => { const s = S.speler(w); if (s && D().vraag) gedrukt(s); }
    },
    toets: e => {
      const d = D(), k = e.key.toLowerCase();
      if (d.drukker && (k === 'g' || k === 'f')) { oordeel(k === 'g'); return true; }
      if (k === ' ') return verder();
      if (k === 'enter' && d.stap === 'speel') { pauze(); return true; }
      if (k === 'h' && !d.drukker) { herstel(); return true; }
      if (/^[1-9]$/.test(k) && ['speel', 'beslis'].includes(d.stap)) { const s = S.speler(d.spelers[k - 1]); if (s) gedrukt(s); return true; }
    },
    tel: (sp, t) => {
      const d = D(); if (!d.stap) return null;
      const ik = d.spelers.includes(sp.id), mee = Object.values(d.keus).some(l => l.includes(sp.id));
      if (d.stap === 'kies') {
        const b = t && S.bediener(t.id), k = t ? d.keus[t.id] || [] : [];
        if (b && b.id === sp.id) return { kop: 'Wie gaan er naar voren?', tekst: `Kies ${nodig(t)} spelers. Zij hebben hun eigen telefoon nodig om te drukken.`, blokken: [{ b: 'knoppen', knoppen: S.leden(t.id).map(s => ({ act: 'finalist', w: s.id, sp: S.mens(s), label: s.naam, stijl: k.includes(s.id) ? 'hoofd' : '' })) }] };
        return { kop: 'De finale!', tekst: b ? `${b.naam} kiest wie er naar voren gaan. Overleg mee!` : 'Overleg wie er naar voren gaan.', blokken: b ? [{ b: 'mensen', groot: true, mensen: [S.mens(b)] }] : [] };
      }
      if (d.stap === 'winnaar') return { kop: ik ? 'Jij wint de finale!' : `${naam(d.spelers[0])} wint de finale!`, tekst: `${(S.teamVan(d.spelers[0]) || { naam: '' }).naam} pakt ${METERS} meter.`, blokken: toonMens(d.spelers[0]) };
      if (d.drukker) return d.drukker === sp.id ? { kop: 'Jij mag antwoorden!', tekst: 'Zeg het hardop.' } : { kop: `${naam(d.drukker)} was het snelst`, tekst: 'Even wachten.', blokken: toonMens(d.drukker) };
      const b = S.buzz.blok(sp);
      if (b) return { kop: d.stap === 'beslis' ? 'Beslissing!' : `Jouw stand: ${punten(d.score[sp.id] || 0)}`, tekst: `Vraag ${d.nr}. Druk zodra je het weet.`, blokken: [b] };
      if (ik) return { kop: d.stap === 'klaar' ? `Klaar voor ronde ${d.ronde}?` : d.stap === 'uit' ? 'Jij bent door!' : d.pauze ? 'Pauze' : 'Even wachten', tekst: d.stap === 'klaar' ? 'Houd je telefoon in je hand. Straks verschijnt de knop.' : 'Kijk naar de tv.' };
      return { kop: mee ? 'Jij ligt eruit' : 'Moedig ze aan!', tekst: 'Nog in de strijd:', blokken: [{ b: 'mensen', mensen: d.spelers.map(S.speler).filter(Boolean).map(S.mens) }] };
    },
    opTel: (sp, act, w) => {
      const t = S.teamVan(sp.id), b = t && S.bediener(t.id);
      if (act === 'finalist' && b && b.id === sp.id) kies(t.id, w);
    },
    leider: () => {
      const d = D(), h = { kop: d.stap === 'kies' ? 'Finalisten kiezen' : `Finale, ronde ${d.ronde}`, verder: label(d), blokken: [] };
      if (d.stap === 'kies') h.tekst = compleet(d) ? 'Iedereen is gekozen.' : 'De teams kiezen elk twee spelers.';
      else if (d.stap === 'klaar') h.tekst = `${regel(d)}.`;
      else if (d.stap === 'uit') h.tekst = `${zin(d.eruit)}.`;
      else if (d.stap === 'winnaar') h.tekst = `${naam(d.spelers[0])} wint.`;
      else {
        h.tekst = d.pauze ? 'Pauze' : d.stap === 'tijd' && !d.drukker ? 'De tijd is om.' : d.vraag ? d.vraag.vraag : 'De vragen zijn op.';
        if (d.vraag && !(d.stap === 'tijd' && !d.drukker)) h.blokken.push({ b: 'geheim', tekst: d.vraag.goed });
        if (d.drukker) {
          h.tekst = `${naam(d.drukker)} antwoordt. ${h.tekst}`; h.verder = 'Kies eerst goed of fout';
          h.blokken.unshift(...toonMens(d.drukker));
          h.blokken.push({ b: 'knoppen', knoppen: [{ act: 'goed', w: d.nr, label: 'GOED', stijl: 'hoofd' }, { act: 'fout', w: d.nr, label: 'FOUT' }] });
        } else {
          const extra = [];
          if (d.stap === 'speel' && !d.pauze) extra.push({ act: 'pauze', w: '', label: 'Pauze' });
          if (d.vorig && d.vorig.id && d.stap !== 'beslis') extra.push({ act: 'herstel', w: '', label: `Toch ${d.vorig.goed ? 'fout' : 'goed'}: ${naam(d.vorig.id)}` });
          if (extra.length) h.blokken.push({ b: 'knoppen', raster: true, knoppen: extra });
        }
      }
      return h;
    },
    /* Het vraagnummer gaat mee, zodat een dubbele tik niet voor de volgende vraag telt. */
    opLeider: (act, w) => {
      if ((act === 'goed' || act === 'fout') && Number(w) === D().nr) oordeel(act === 'goed');
      else if (act === 'pauze') pauze();
      else if (act === 'herstel') herstel();
    }
  };
})();
