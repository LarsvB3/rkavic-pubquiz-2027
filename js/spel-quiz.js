/* Ronde 2, 3 en 4: vragen die alle teams tegelijk beantwoorden.
   Per vraag: lees (voorlezen) > open (30 s antwoorden) > dicht > antwoord.
   Ronde 2: elke vraag antwoordt een ander teamlid. Ronde 3 en 4: één vaste telefoon per team.
   Ronde 3: bij de vraag speelt eigen muziek, die opnieuw kan worden afgespeeld. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc;
  const SECONDEN = 30, GOED = 3, LETTERS = 'ABCDEFGH', TEL = 420;
  const D = () => S.stand.ronde.data;
  const knop = (act, w, label, toets, hoofd) => `<button class="rk-knop ${hoofd ? 'rk-hoofd' : ''}" data-act="${act}" data-w="${esc(w)}">${label}${toets ? ` <kbd>${toets}</kbd>` : ''}</button>`;
  const bewaarTeken = () => { S.bewaar(); S.teken(); };
  const kleur = t => `--kleur:${S.kleurOk(t.kleur)}`;

  S.maakQuiz = o => {
  function nieuweVraag(nr) {
    const v = o.volgende(), max = nr ? D().max : Math.min(o.vragen, o.aantal());
    const d = S.stand.ronde.data = { nr, max, stap: v ? 'lees' : 'leeg', antw: {}, uit: {}, rest: SECONDEN, pauze: false };
    if (v) Object.assign(d, { vraag: v.vraag, goed: v.goed, ook: v.ook || [], audio: v.audio || null, goede: v.goede || null, gelijk: v.gelijk || null, tel: 0,
      opties: v.gelijk ? v.gelijk.opties.slice() : v.fout.length ? S.schud((v.goede || [v.goed]).concat(v.fout)) : null });
    bewaarTeken();
    if (o.muziek) speel();
  }

  /* ---------- Muziek bij de vraag ---------- */
  const klinkt = () => S.muziek.bezig === 'vraag';
  function toonMuziek() {
    const el = document.getElementById('rk-vmuziek');
    if (el) { el.classList.toggle('rk-speelt', klinkt()); el.querySelector('b').textContent = klinkt() ? 'Luister goed' : 'De muziek staat stil'; }
    S.ververs();
  }
  async function speel() {
    const d = D();
    if (!o.muziek || !d.vraag) return;
    if (!S.geluid.aan) return S.melding('Het geluid staat uit. Zet het aan met de knop bovenin.');
    if (!d.audio && !S.test) return S.melding('Bij deze vraag staat geen muziek.');
    const bezig = S.muziek.speel('vraag', d.audio, toonMuziek);
    const duur = await bezig;
    if (D() === d && duur === 0 && !klinkt() && S.geluid.aan) S.melding('Dit nummer kan niet worden afgespeeld.', 'fout');
    toonMuziek();
  }
  const stil = () => { S.muziek.stop(400); toonMuziek(); };

  /* De aanvoerder schuift elke vraag een plek op. Zonder telefoon neemt de volgende het over. */
  function aanvoerder(tid) {
    if (!o.wissel) return S.bediener(tid);
    const l = S.leden(tid);
    for (let i = 0; i < l.length; i++) { const s = l[(D().nr + i) % l.length]; if (S.net.spelerVerbonden(s.id)) return s; }
    return null;
  }

  const kaal = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const goedeVan = d => d.goede || [d.goed];
  /* Bij meer goede antwoorden is een antwoord een lijst; het telt pas als die compleet is. */
  const klaarMet = (d, a) => a !== undefined && (!d.goede || a.length === d.goede.length);
  const zeg = a => Array.isArray(a) ? a.join(', ') : a;
  const klopt = (d, a) => klaarMet(d, a) && (d.goede ? a.every(x => d.goede.includes(x)) : d.opties ? a === d.goed : d.ook.some(x => kaal(x) === kaal(a)));

  function antwoord(tid, a) {
    const d = D();
    if (!S.team(tid) || d.stap !== 'open' || d.antw[tid] === a) return;
    if (d.antw[tid] === undefined) S.geluid.speel('proost');
    d.antw[tid] = a;
    bewaarTeken();
  }
  /* Meer antwoorden kiezen: nog een keer tikken haalt een keuze weg. */
  function kies(tid, x) {
    const d = D();
    if (!d.goede) return antwoord(tid, x);
    if (!S.team(tid) || d.stap !== 'open') return;
    const oud = d.antw[tid] || [], nieuw = oud.includes(x) ? oud.filter(y => y !== x) : oud.concat(x);
    if (nieuw.length > d.goede.length) return;
    if (nieuw.length) d.antw[tid] = nieuw; else delete d.antw[tid];
    if (klaarMet(d, d.antw[tid])) S.geluid.speel('proost');
    bewaarTeken();
  }

  function klok() {
    S.timer.start({
      duur: SECONDEN, rest: D().rest, muziekDoor: o.muziek,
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
      S.boek({ team: t.id, punten: GOED, reden: `${o.kort}: ${d.vraag}`, spel: o.id });
      d.uit[t.id].boek = S.stand.boek[S.stand.boek.length - 1].id;
    } else S.slok(t.id);
  }
  function toon() {
    const d = D();
    S.timer.stop();
    if (d.gelijk) { d.stap = 'telling'; d.tel = 0; return bewaarTeken(); }   // na() telt de stemmen
    d.stap = 'antwoord';
    for (const t of S.inhoud.teams) zetUit(t, klopt(d, d.antw[t.id]));
    S.geluid.speel(Object.values(d.uit).some(u => u.goed) ? 'tada' : 'woe');
    bewaarTeken();
  }
  /* ---------- Gelijkspel: de stemmen lopen om en om op, daarna het adtje ---------- */
  let teller = null;
  const stemmen = (d, i) => Math.floor((d.tel + (i ? 0 : 1)) / 2);
  const stopTellen = () => { clearInterval(teller); teller = null; };
  function telVerder() {
    const d = D();
    if (d.stap !== 'telling') return stopTellen();
    if (d.tel >= d.gelijk.n * 2) return gelijkspel();
    d.tel++;
    S.geluid.speel('tik', d.tel / (d.gelijk.n * 2));
    [0, 1].forEach(i => {
      const el = document.getElementById('rk-vtel' + i), n = stemmen(d, i);
      if (!el || el.querySelector('output').textContent === String(n)) return;
      el.querySelector('output').textContent = n;
      el.querySelector('u').style.width = n / d.gelijk.n * 100 + '%';
      el.classList.remove('rk-plof'); void el.offsetWidth; el.classList.add('rk-plof');
    });
    S.bewaar();
  }
  function gelijkspel() {
    const d = D(), w = S.woord();
    stopTellen();
    d.tel = d.gelijk.n * 2; d.stap = 'antwoord';
    bewaarTeken();
    const tekst = (d.gelijk.tekst || `Iedereen een ${w.adt}!`).replace(/adtje/i, m => m[0] === 'A' ? w.adt[0].toUpperCase() + w.adt.slice(1) : w.adt);
    const wie = S.spelersIn(d.gelijk.tekst)[0] || S.spelersIn(d.vraag)[0];
    S.moment({ soort: 'gelijk', titel: 'Gelijkspel!', tekst, namen: wie ? [wie] : [] });
  }
  function wissel(tid) {
    const d = D(), t = S.team(tid);
    if (d.stap !== 'antwoord' || d.gelijk || !t) return;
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
    else if (d.stap === 'telling') gelijkspel();
    else if (d.stap === 'antwoord' && d.nr + 1 < d.max) nieuweVraag(d.nr + 1);
    else return false;
    return true;
  }

  /* ---------- Tv ----------
     In ronde 4 krijgt elke speler in de vraag of de antwoorden zijn eigen gezicht, zodra er een poppetje is. */
  const metPop = s => s && s.foto && S.fotos[s.foto] ? s : null;
  const wie = x => o.gezichten ? metPop(S.spelerUit(x)) : null;
  const inVraag = d => o.gezichten ? S.spelersIn(d.vraag).filter(metPop).slice(0, 3) : [];
  const telling = d => `<div class="rk-vtelling">${d.opties.map((x, i) => `<div id="rk-vtel${i}"><h2>${esc(x)}</h2><output>${stemmen(d, i)}</output><span><u style="width:${stemmen(d, i) / d.gelijk.n * 100}%"></u></span></div>`).join('')}</div>`;
  const opties = d => d.gelijk && (d.stap === 'telling' || d.stap === 'antwoord') ? telling(d) : `<ol class="rk-vopties ${d.opties.length > 6 ? 'rk-vveel' : d.opties.length > 4 ? 'rk-vmeer' : ''}">${d.opties.map((x, i) => `<li class="${d.stap === 'antwoord' ? (goedeVan(d).includes(x) ? 'rk-raak' : 'rk-mis') : ''}"><i>${LETTERS[i]}</i>${S.avatar(wie(x))}<span>${esc(x)}</span></li>`).join('')}</ol>`;
  const open = d => d.stap === 'antwoord' ? `<p class="rk-vopen rk-raak">${esc(d.goed)}</p>` : '<p class="rk-vopen">Open vraag: typ het antwoord</p>';
  const gaf = (d, t) => {
    const a = d.antw[t.id];
    if (a === undefined) return 'Geen antwoord';
    return d.goede ? zeg(a) : d.opties ? `${LETTERS[d.opties.indexOf(a)]}: ${a}` : a;
  };
  const teamvak = (d, t) => {
    const a = aanvoerder(t.id), u = d.uit[t.id], er = klaarMet(d, d.antw[t.id]), telt = d.gelijk && (d.stap === 'telling' || d.stap === 'antwoord');
    const s = telt
      ? `<b class="rk-vuit">${d.stap === 'telling' ? 'Spannend…' : 'Gelijkspel'}</b><small>${esc(gaf(d, t))}</small>`
      : d.stap === 'antwoord'
      ? `<b class="rk-vuit">${(u.goed ? S.icoon('klaar') : '')}${u.goed ? `+${GOED} meter` : `Fout: ${S.woord().slok}`}</b><small>${esc(gaf(d, t))}</small><button class="rk-klein" data-act="vWissel" data-w="${esc(t.id)}">${d.opties ? (u.goed ? 'Toch fout' : 'Toch goed') : u.goed ? 'Afkeuren' : 'Goedkeuren'}</button>`
      : `<b class="rk-vuit">${d.stap === 'lees' ? 'Klaar?' : er ? 'Antwoord is binnen' : d.antw[t.id] ? `${d.antw[t.id].length} van ${d.goede.length} gekozen` : d.stap === 'dicht' ? 'Geen antwoord' : 'Overlegt…'}</b><small>${a ? S.gezicht(a, 'antwoordt') : 'Geen telefoon verbonden'}</small>${!a && d.stap === 'open' && d.opties ? `<div class="rk-rij rk-midden">${d.opties.map((x, i) => `<button class="rk-klein ${d.antw[t.id] === x || (d.goede && (d.antw[t.id] || []).includes(x)) ? 'rk-actief' : ''}" data-act="vKies" data-w="${esc(t.id)}|${i}">${LETTERS[i]}</button>`).join('')}</div>` : ''}`;
    return `<div class="${er && d.stap !== 'antwoord' ? 'rk-vbinnen' : ''} ${u ? (u.goed ? 'rk-vgoed' : 'rk-vfout') : ''}" style="${kleur(t)}">${S.pop(t)}<div><h2>${esc(t.naam)}</h2>${s}</div></div>`;
  };
  const scherm = d => d.stap === 'leeg' ? '<h1>Er staan geen vragen in Voorbereiden</h1><p>Vul ze aan, of ga door naar de uitslag.</p>'
    : `<div class="rk-vkop"><span class="rk-rondenr">Vraag ${d.nr + 1} van ${d.max}</span>${d.goede ? `<span class="rk-vkies">Kies er ${d.goede.length}: alleen goed als ze allemaal kloppen</span>` : ''}${o.muziek ? `<span id="rk-vmuziek" class="rk-vmuziek ${klinkt() ? 'rk-speelt' : ''}"><i></i><i></i><i></i><i></i><i></i><b>${klinkt() ? 'Luister goed' : 'De muziek staat stil'}</b></span>` : ''}${d.stap === 'open' || d.stap === 'dicht' ? `<output id="rk-vklok" class="${d.rest <= 5 && d.stap === 'open' ? 'rk-krap' : ''}">${d.rest}</output>` : ''}</div>
      <div class="rk-vtitel">${inVraag(d).map(s => S.avatar(s)).join('')}<h1 class="rk-vvraag ${d.vraag.length > 75 ? 'rk-vlang' : ''}">${esc(d.vraag)}</h1></div>${o.onder ? `<p class="rk-vonder">${o.onder}</p>` : ''}
      <div class="rk-vtijd"><i id="rk-vbalk" style="width:${d.stap === 'lees' ? 100 : d.stap === 'open' ? d.rest / SECONDEN * 100 : 0}%"></i></div>
      ${d.stap === 'lees' ? `<p class="rk-vopen">${d.opties ? 'Straks zie je de antwoorden' : 'Dit is een open vraag'}</p>` : d.opties ? opties(d) : open(d)}
      <div class="rk-vteams">${S.inhoud.teams.map(t => teamvak(d, t)).join('')}</div>`;
  const laatste = d => d.nr + 1 >= d.max;
  const label = d => ({ lees: 'Start de klok', open: d.pauze ? 'Klok verder' : 'Antwoorden sluiten', dicht: d.gelijk ? 'Tel de stemmen' : 'Toon het antwoord', telling: 'Meteen naar de uitslag', antwoord: laatste(d) ? 'Naar de uitslag' : 'Volgende vraag', leeg: 'Naar de uitslag' })[d.stap];

  S.spelen[o.id] = {
    eigenKnoppen: true,
    zacht: () => ['lees', 'open', 'dicht'].includes(D().stap),
    begin: () => nieuweVraag(0),
    render: () => { const d = D(); return d.stap ? `<div class="rk-vraag rk-v-${d.stap}">${scherm(d)}</div><div class="rk-rij rk-onder rk-midden">${o.muziek && d.vraag ? knop('vSpeel', '', 'Opnieuw afspelen', 'R') + knop('vStil', '', 'Muziek stoppen', 'S') : ''}${d.stap === 'open' && !d.pauze ? knop('vPauze', '', 'Pauze', 'Enter') : ''}${d.stap === 'leeg' || (d.stap === 'antwoord' && laatste(d)) ? knop('rVerder', '', label(d), 'spatie', true) : knop('vVerder', '', label(d), 'spatie', true)}</div>` : ''; },
    na: () => { const d = D(); if (d.stap === 'open' && !d.pauze && !S.timer.loopt) klok(); if (d.stap === 'telling' && !teller) teller = setInterval(telVerder, TEL); },
    weg: () => { const d = D(); stopTellen(); if (o.muziek) S.muziek.stop(300); if (d.stap === 'open' && !d.pauze) { d.pauze = true; S.bewaar(); } },
    act: {
      vVerder: verder, vPauze: pauze, vWissel: wissel, vSpeel: speel, vStil: stil,
      vKies: w => { const [t, i] = w.split('|'), l = D().opties; if (l && l[i]) kies(t, l[i]); }
    },
    toets: e => {
      if (e.key === ' ') return verder();
      if (o.muziek && e.key.toLowerCase() === 'r') { speel(); return true; }
      if (o.muziek && e.key.toLowerCase() === 's') { stil(); return true; }
      if (e.key === 'Enter' && D().stap === 'open') { pauze(); return true; }
    },
    tel: (sp, t) => {
      const d = D(); if (!t || !d.stap || d.stap === 'leeg') return null;
      const a = aanvoerder(t.id), ik = a && a.id === sp.id, mijn = d.antw[t.id];
      if (d.stap === 'lees') return { kop: `Vraag ${d.nr + 1}`, tekst: `${o.muziek ? 'Luister naar de muziek.' : 'Luister goed.'} ${ik ? 'Jij geeft zo het antwoord voor je team!' : a ? `${a.naam} geeft het antwoord.` : ''}`, blokken: a && !ik ? [{ b: 'mensen', groot: true, mensen: [S.mens(a)] }] : [] };
      if (d.stap === 'open') {
        const vol = klaarMet(d, mijn), n = d.goede ? d.goede.length : 1;
        const v = { kop: ik ? 'Jij geeft het antwoord' : 'Overleg met je team', tekst: `${d.vraag}${o.onder ? ' ' + o.onder : ''}${d.goede ? ` Kies er ${n}.` : ''}${mijn !== undefined ? (vol ? ` Jullie antwoord: ${zeg(mijn)}.` : ` Nog ${n - mijn.length} kiezen.`) : ''}`, blokken: [] };
        if (ik) {
          v.tekst += vol ? (d.goede ? ' Tik er een weg om te veranderen.' : ' Je kunt het nog veranderen.') : '';
          v.blokken.push(d.opties ? { b: 'knoppen', knoppen: d.opties.map((x, i) => ({ act: 'kies', w: d.nr + '|' + i, sp: S.mens(wie(x)), label: `${LETTERS[i]}. ${x}`, stijl: (d.goede ? (mijn || []).includes(x) : mijn === x) ? 'hoofd' : '', uit: !!d.goede && vol && !mijn.includes(x) })) }
            : { b: 'invoer', act: 'typ', sleutel: 'v' + d.nr, plek: 'Jullie antwoord', label: mijn !== undefined ? 'Antwoord veranderen' : 'Antwoord versturen' });
        } else if (a) { v.tekst += ` ${a.naam} vult het in.`; v.blokken.push({ b: 'mensen', groot: true, mensen: [S.mens(a)] }); }
        return v;
      }
      if (d.stap === 'dicht') return { kop: 'De tijd is om', tekst: mijn !== undefined ? `Jullie antwoord: ${zeg(mijn)}.${klaarMet(d, mijn) ? '' : ' Dat zijn er te weinig.'}` : 'Jullie hebben geen antwoord gegeven.' };
      if (d.stap === 'telling') return { kop: 'Kijk naar de tv!', tekst: 'De stemmen worden geteld.' };
      if (d.gelijk) return { kop: 'Gelijkspel!', tekst: 'Niemand krijgt meters en niemand neemt een slok.'.replace('slok', S.woord().slok) };
      const u = d.uit[t.id], w = S.woord();
      return u && u.goed ? { kop: 'Goed!', tekst: `${d.goed}. Jullie gaan ${GOED} meter vooruit.` } : { kop: `Fout: neem een ${w.slok}`, tekst: `Het goede antwoord was: ${d.goed}.` };
    },
    opTel: (sp, act, w) => {
      const d = D(), t = S.teamVan(sp.id), a = t && aanvoerder(t.id);
      if (d.stap !== 'open' || !a || a.id !== sp.id) return;
      if (act === 'kies' && d.opties) { const [nr, i] = String(w).split('|').map(Number); if (nr === d.nr && d.opties[i] !== undefined) kies(t.id, d.opties[i]); }
      else if (act === 'typ' && !d.opties) { const x = String(w).trim().slice(0, 60); if (x) antwoord(t.id, x); }
    },
    leider: () => {
      const d = D(), h = { kop: d.stap === 'leeg' ? 'Geen vragen' : `Vraag ${d.nr + 1} van ${d.max}`, tekst: d.vraag, verder: label(d), blokken: [] };
      if (!d.vraag) return h;
      h.blokken.push({ b: 'geheim', tekst: d.gelijk ? d.goed : `Goed: ${d.goed}` });
      if (d.stap === 'open' || d.stap === 'dicht') h.blokken.push({ b: 'geheim', tekst: S.inhoud.teams.map(t => `${t.pion}: ${d.antw[t.id] === undefined ? 'nog niets' : zeg(d.antw[t.id])}`).join(' · ') });
      if (o.muziek) h.blokken.push({ b: 'knoppen', raster: true, knoppen: [{ act: 'speel', w: '', label: 'Opnieuw afspelen' }, { act: 'stil', w: '', label: 'Muziek stoppen', uit: !klinkt() }] });
      if (d.stap === 'open' && !d.pauze) h.blokken.push({ b: 'knoppen', knoppen: [{ act: 'pauze', w: '', label: 'Pauze' }] });
      if (d.stap === 'antwoord' && !d.gelijk) h.blokken.push({ b: 'knoppen', knoppen: S.inhoud.teams.map(t => ({ act: 'wissel', w: t.id, label: `${t.pion}: ${d.uit[t.id].goed ? 'goed.' : 'fout.'} ${d.opties ? (d.uit[t.id].goed ? 'Toch fout?' : 'Toch goed?') : d.uit[t.id].goed ? 'Afkeuren' : 'Goedkeuren'}` })) });
      return h;
    },
    opLeider: (act, w) => { if (act === 'pauze') pauze(); else if (act === 'speel') speel(); else if (act === 'stil') stil(); else if (act === 'wissel') wissel(w); }
  };
  };

  const uitLijst = (id, bewerk) => ({ aantal: () => S.regels(id).filter(r => S.goedeRegel(id, r)).length, volgende: () => { const r = S.volgendeRegel(id), v = r && S.leesVraag(r); return v && bewerk ? bewerk(v) : v; } });
  /* Is het antwoord een speler, dan zijn drie andere spelers de foute antwoorden. */
  const metNamen = v => {
    const naam = s => s.naam.trim().toLowerCase(), goed = v.goed.toLowerCase();
    if (v.fout.length || v.gelijk || !S.inhoud.spelers.some(s => naam(s) === goed)) return v;
    return Object.assign(v, { fout: S.schud(S.inhoud.spelers.filter(s => naam(s) !== goed)).slice(0, 3).map(s => s.naam) });
  };
  S.maakQuiz(Object.assign({ id: 'voetbal', kort: 'Voetbal', vragen: 12, wissel: true }, uitLijst('voetbal')));
  S.maakQuiz({ id: 'muziek', kort: 'Muziek', vragen: 10, muziek: true, aantal: () => S.muziekKlaar().length, volgende: S.volgendeMuziek });
  S.maakQuiz(Object.assign({ id: 'team', kort: 'Ken je team', vragen: 10, gezichten: true, onder: 'Welk antwoord heeft het team gegeven, denken jullie?' }, uitLijst('team', metNamen)));
})();
