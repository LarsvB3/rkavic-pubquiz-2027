/* De schermen van de avond: start, uitleg, teams loten, ronde, eindstand, buzzertest. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc, K = S.schermen;
  const knop = (act, w, label, toets, hoofd, uit) => `<button class="rk-knop ${hoofd ? 'rk-hoofd' : ''}" data-act="${act}" data-w="${esc(w)}" ${uit ? 'disabled' : ''}>${label}${toets ? ` <kbd>${toets}</kbd>` : ''}</button>`;
  const kleur = t => `--kleur:${S.kleurOk(t.kleur)}`;
  const spatie = e => e.key === ' ';

  /* De onderdelen. Een spel krijgt later een eigen module in S.spelen[id]
     met render, act, toets, begin, weg, tel, opTel, leider en opLeider. */
  S.onderdelen = [
    { id: 'categorie', naam: 'Categorieronde', regels: ['Op de tv komt een voetbalcategorie.', 'Elk team biedt via de telefoon hoeveel antwoorden het kan geven.', 'Het hoogste bod speelt: 100 seconden op de klok.', 'Gehaald? Dan ga je vooruit. Niet gehaald? Dan ga je achteruit.'] },
    { id: 'voetbal', naam: 'Profvoetbalkennis', regels: ['Twaalf vragen over spelers, clubs en alles rond het profvoetbal.', 'Overleg met je team. Elke vraag geeft iemand anders het antwoord door via de telefoon.', 'Je hebt 30 seconden per vraag.', 'Goed is 3 meter vooruit. Fout is een slok.'] },
    { id: 'muziek', naam: 'Voetbalmuziek', regels: ['Tien vragen over muziek die bij voetbal hoort.', 'Overleg met je team. Eén telefoon per team geeft het antwoord.', 'Goed is 3 meter vooruit. Fout is een slok.', 'Meezingen mag, maar geeft geen punten.'] },
    { id: 'team', naam: 'Ken je team', regels: ['Het team heeft een enquête ingevuld. Raad welk antwoord het vaakst is gegeven.', 'Overleg met je team. Eén telefoon per team geeft het antwoord.', 'Soms moet je er meer kiezen. Dan tellen ze alleen als ze allemaal goed zijn.', 'Goed is 3 meter vooruit. Fout is een slok.'] },
    { id: 'finale', naam: 'Snelheidsfinale', regels: ['Elk team stuurt twee spelers naar voren.', 'Elke ronde duurt 100 seconden. Wie het eerst drukt, mag antwoorden.', 'Goed is een punt erbij. Fout is een punt eraf en een slok.', 'Na ronde 1 vallen er twee af, daarna steeds één.', 'Wie overblijft, pakt alle 25 meter voor het team.'] }
  ];
  S.spelen = {};
  S.onderdeel = id => S.onderdelen.find(o => o.id === id);

  const kaartjes = (binnen) => `<ol class="rk-ronden">${S.onderdelen.map((o, i) => `<li>${binnen(o, i)}</li>`).join('')}</ol>`;
  const glazen = (vol, max) => `<div class="rk-glazen">${Array.from({ length: Math.min(max, 10) }, (_, i) => S.glas(i < vol)).join('')}</div>`;

  /* ---------- Start / speelavond ---------- */
  K.start = {
    naam: 'start', zacht: () => true, poster: () => !begon(),
    render: () => {
      const alles = S.stand.klaar.length === S.onderdelen.length, vol = S.onderdelen.find(o => !S.stand.klaar.includes(o.id)), r = S.stand.ronde, begonnen = begon();
      const hoofd = alles ? knop('ga', 'eind', 'Naar de eindstand', 'spatie', true) : begonnen ? knop('speel', (r || vol).id, `${r ? 'Verder met' : 'Start'} ${esc(S.onderdeel((r || vol).id).naam).toLowerCase()}`, 'spatie', true) : knop('ga', 'uitleg', 'Aftrap: uitleg en teams loten', 'U', true);
      const rest = `${begonnen ? knop('ga', 'uitleg', 'Uitleg', 'U') : ''}${knop('ga', 'loten', 'Teams', 'L')}${knop('ga', 'buzzer', 'Buzzers testen', 'B')}${knop('ga', 'voorbereiden', 'Voorbereiden', 'V')}${S.test ? knop('testUit', '', 'Testmodus stoppen', '') : knop('testAan', '15', 'Testmodus', '') + knop('testAan', '30', 'Test met 30', '')}`;
      const w = S.inhoud.titel.split(/\s+/), titel = w.length === 3 ? w : [S.inhoud.titel];
      const kaarten = kaartjes((o, i) => { const k = S.stand.klaar.includes(o.id), n = r ? r.id === o.id : vol && vol.id === o.id; return `<button data-act="speel" data-w="${o.id}" class="${k ? 'rk-gedaan' : ''} ${n ? 'rk-nu' : ''}">${S.icoon(k ? 'klaar' : o.id)}<b>${esc(o.naam)}</b><span>${r && r.id === o.id ? 'Bezig, ga verder' : k ? 'Gespeeld' : `Ronde ${i + 1}`}</span></button>`; });
      const net = `<span id="rk-netstatus">${esc(S.net.tekst())}</span>`;
      if (!begonnen) return `<section class="rk-start rk-poster"><div class="rk-affiche"><h1>${titel.map(x => `<span>${esc(x)}</span>`).join('')}</h1><div class="rk-rij">${hoofd}</div><div class="rk-rij rk-stil">${rest}</div></div>${kaarten}<div class="rk-rij rk-onder">${net}</div></section>`;
      return `<section class="rk-start"><div class="rk-start-kop"><h1>${esc(S.inhoud.titel)}</h1><div class="rk-rij">${rest}</div></div><div class="rk-start-veld" id="rk-veldvak"></div>${kaarten}<div class="rk-rij rk-onder">${hoofd}${net}</div></section>`;
    },
    na: () => { const el = document.getElementById('rk-veldvak'); if (V) V.weg(); V = null; if (el) { V = S.Veld(el); V.plaats(standen()); } },
    naPunten: () => { S.stand.veld = standen(); S.bewaar(); S.teken(); },
    weg: () => { if (V) V.weg(); },
    act: {
      speel: w => speel(w),
      testAan: w => { K.start.weg(); S.startTest(Number(w)); S.view = null; S.net.herken(); S.ga('start'); },
      testUit: () => { S.stopTest(); S.herstart(); }
    },
    toets: e => {
      const k = e.key.toLowerCase(), g = { u: 'uitleg', l: 'loten', b: 'buzzer', v: 'voorbereiden' }[k];
      if (g) { S.ga(g); return true; }
      if (/^[1-9]$/.test(k) && S.onderdelen[k - 1]) { speel(S.onderdelen[k - 1].id); return true; }
      if (spatie(e)) {
        const o = S.stand.ronde ? S.onderdeel(S.stand.ronde.id) : S.onderdelen.find(x => !S.stand.klaar.includes(x.id));
        if (o) speel(o.id); else S.ga('eind');
        return true;
      }
    },
    leider: () => ({ kop: 'Beginscherm', tekst: 'Verder start het volgende onderdeel.', blokken: [{ b: 'knoppen', knoppen: [{ act: 'toets', w: 'u', label: 'Uitleg en teams loten' }] }] })
  };
  let V = null;
  const begon = () => !!(S.stand.klaar.length || S.stand.ronde || S.stand.boek.length);
  const standen = () => Object.fromEntries(S.inhoud.teams.map(t => [t.id, S.totaal(t.id)]));

  async function speel(id) {
    if (S.stand.ronde && S.stand.ronde.id === id) return S.ga('ronde');
    if (S.bank().length || S.inhoud.teams.some(t => !S.leden(t.id).length)) {
      if (!S.inhoud.spelers.length) return S.melding('Voeg eerst spelers toe in Voorbereiden, of start de testmodus.');
      if (!await S.vraag('Nog niet iedereen zit in een team', 'Wil je eerst de teams loten?', 'Teams loten')) return;
      return S.ga('loten');
    }
    if (S.stand.ronde && !await S.vraag('Er is nog een onderdeel bezig', `${S.onderdeel(S.stand.ronde.id).naam} is nog niet af. De punten blijven staan. Toch een ander onderdeel starten?`, 'Ander onderdeel')) return;
    if (S.stand.klaar.includes(id)) {
      if (!await S.vraag('Opnieuw spelen?', `De punten van ${S.onderdeel(id).naam} vervallen en het onderdeel begint opnieuw.`, 'Opnieuw spelen')) return;
      S.stand.klaar = S.stand.klaar.filter(x => x !== id);
      S.stand.boek = S.stand.boek.filter(e => e.spel !== id);
      S.stand.veld = standen();
    }
    S.stand.ronde = { id, fase: 'intro', data: {} };
    S.ga('ronde');
  }

  /* ---------- Teams loten ---------- */
  const L = { bezig: false, sel: null, ronde: 0 };
  L.html = () => {
    const bank = S.bank(), n = S.inhoud.spelers.length, onb = S.familie() ? 0 : S.inhoud.spelers.filter(s => S.stand.drinkers[s.id] === undefined).length;
    const pop = s => `<button class="rk-poppetje ${L.sel === s.id ? 'rk-gekozen' : ''}" data-act="lotKies" data-w="${esc(s.id)}" data-sp="${esc(s.id)}">${S.avatar(s)}<b>${esc(s.naam)}</b>${!S.familie() && S.drinkt(s.id) ? `<i title="Drinkt mee">${S.glas(true)}</i>` : ''}</button>`;
    return `<div class="rk-loten ${n > 18 ? 'rk-veel' : ''} ${bank.length ? '' : 'rk-verdeeld'}"><div class="rk-lot-teams">${S.inhoud.teams.map(t => `<div class="rk-lot-team" data-act="lotNaar" data-w="${esc(t.id)}" style="${kleur(t)}"><header>${S.pop(t)}<div><h2>${esc(t.naam)}</h2><small>${S.leden(t.id).length} spelers${S.familie() ? '' : ` · ${S.drinkers(t.id).length} drinkers`}</small></div></header><div class="rk-lot-leden">${S.leden(t.id).map(pop).join('')}</div></div>`).join('')}</div>
      ${bank.length || L.sel ? `<div class="rk-bank" data-act="lotNaar" data-w="">${bank.length ? bank.map(pop).join('') : '<p>Terug naar de bank</p>'}</div>` : ''}
      <div class="rk-rij rk-onder">${bank.length ? knop('lotVolgende', '', 'Loot de volgende', 'spatie', true) + knop('lotAlles', '', 'Alles tonen', 'A') : ''}${knop('lotOpnieuw', '', 'Opnieuw loten', '')}
      <span>${L.sel ? 'Klik nu op een team, of op de bank.' : onb && bank.length ? `Van ${onb} spelers weet ik nog niet of ze drinken. Zij tellen als niet-drinker.` : 'Klik op een speler om die zelf te verplaatsen.'}</span></div></div>`;
  };
  L.volgende = async () => {
    if (L.bezig) return;
    const l = S.loot(); if (!l) return;
    L.bezig = true; L.sel = null;
    const mij = ++L.ronde, el = id => document.querySelector(`[data-sp="${CSS.escape(id)}"]`);
    S.geluid.speel('tromgeroffel', 1.5);
    const bank = S.bank();
    for (let i = 0; i < 13; i++) {
      const s = i === 12 ? l.sp : S.kies(bank), x = el(s.id);
      document.querySelectorAll('.rk-licht').forEach(y => y.classList.remove('rk-licht'));
      if (x) x.classList.add('rk-licht');
      await S.wacht(60 + i * 10);
      if (mij !== L.ronde) return;
    }
    const van = el(l.sp.id) && el(l.sp.id).getBoundingClientRect();
    const o = document.createElement('div');
    o.className = 'rk-onthul'; o.style.cssText = kleur(l.team);
    o.innerHTML = `${S.plaatje(l.sp)}<h1>${esc(l.team.naam)}</h1>`;
    document.body.appendChild(o); S.geluid.speel('beng');
    await S.wacht(1500); o.remove();
    if (mij !== L.ronde) return;
    if (S.speler(l.sp.id) && !S.teamVan(l.sp.id)) S.verplaats(l.sp.id, l.team.id);
    L.bezig = false; S.bewaar(); S.teken(); S.geluid.speel('landing');
    const x = el(l.sp.id);
    if (x && van) {
      const n = x.getBoundingClientRect();
      x.animate([{ transform: `translate(${van.left - n.left}px,${van.top - n.top}px) scale(1.2)`, zIndex: 9 }, { transform: `translate(${(van.left - n.left) / 2}px,${(van.top - n.top) / 2}px) scale(2.4)`, zIndex: 9, offset: 0.5 }, { transform: 'none', zIndex: 9 }], { duration: 900, easing: 'ease-in-out' });
    }
    if (!S.bank().length) S.geluid.speel('tada');
  };
  L.act = {
    lotVolgende: () => L.volgende(),
    lotAlles: () => { L.stop(); let l; while ((l = S.loot())) S.verplaats(l.sp.id, l.team.id); S.bewaar(); S.teken(); S.geluid.speel('tada'); },
    lotOpnieuw: async () => { if (await S.vraag('Opnieuw loten?', 'Iedereen gaat terug naar de bank. De punten blijven staan.', 'Opnieuw loten')) { L.stop(); S.stand.verdeling = {}; S.bewaar(); S.teken(); } },
    lotKies: (w, k, e) => { if (L.bezig) return; if (L.sel && L.sel !== w) { const t = S.teamVan(w); return L.act.lotNaar(t ? t.id : ''); } L.sel = L.sel === w ? null : w; S.teken(); },
    lotNaar: w => { if (!L.sel || L.bezig) return; S.verplaats(L.sel, w || null); L.sel = null; S.bewaar(); S.teken(); }
  };
  L.stop = () => { document.querySelectorAll('.rk-onthul').forEach(x => x.remove()); L.ronde++; L.bezig = false; L.sel = null; };
  L.toets = e => {
    if (spatie(e) && S.bank().length) { L.volgende(); return true; }
    if (e.key.toLowerCase() === 'a' && S.bank().length) { L.act.lotAlles(); return true; }
  };

  K.loten = {
    naam: 'loten', zacht: () => !L.bezig, render: () => `<section class="rk-lotscherm"><h1>De teams</h1>${L.html()}</section>`,
    act: L.act, weg: L.stop, toets: e => L.toets(e) || (spatie(e) && !L.bezig ? (S.ga('start'), true) : false),
    leider: () => ({ kop: 'Teams loten', tekst: S.bank().length ? `Nog ${S.bank().length} spelers op de bank.` : 'Iedereen zit in een team.' })
  };

  /* ---------- Uitleg ---------- */
  const dias = () => {
    const w = S.woord();
    return [
      { kop: `Welkom bij de ${S.inhoud.titel}!`, html: `<div class="rk-dia-poppen">${S.inhoud.teams.map(t => `<span style="${kleur(t)}">${S.pop(t)}<b>${esc(t.pion)}</b></span>`).join('')}</div><p>${S.inhoud.teams.length} teams, ${S.onderdelen.length} rondes en één veld van 100 meter.</p>` },
      { kop: 'Op naar de overkant', html: `<div id="rk-diaveld"></div><p>Elk punt is een meter vooruit. Haal je iemand in, dan gaat dat niet zachtzinnig. Het strafschopgebied gaat pas open in de finale.</p>`, veld: true },
      { kop: 'De rondes', html: `<div class="rk-dia-ronden">${kaartjes(o => `<div class="rk-kaartje">${S.icoon(o.id)}<b>${esc(o.naam)}</b></div>`)}</div>` },
      { kop: 'Doe mee met je telefoon', html: `<div class="rk-dia-qr"><div class="rk-toestel"><div class="rk-qr">${S.net.qr()}</div></div><div><p>Scan de code, kies je naam en houd de pagina open.</p><p>Spelcode <b class="rk-code">${esc(S.net.code)}</b></p><p id="rk-netstatus">${esc(S.net.tekst())}</p></div></div><div class="rk-dia-mensen">${S.inhoud.spelers.map(s => `<span class="${S.net.spelerVerbonden(s.id) ? '' : 'rk-dof'}">${S.net.spelerVerbonden(s.id) ? S.icoon('klaar') : ''}${S.avatar(s)}<small>${esc(s.naam)}</small></span>`).join('')}</div>` },
      { kop: S.familie() ? 'Winnen en verliezen' : 'Winnen, verliezen en drinken', html: `<ul class="rk-tegels"><li>${glazen(1, 1)}Vraag fout? Eén ${w.slok}.</li><li>${glazen(3, 3)}Ronde gewonnen? Je deelt ${w.adts} uit: één per ${S.familie() ? 'speler' : 'drinker'} in je team.</li><li>${glazen(1, 1)}Ronde verloren? Je neemt sowieso één ${w.adt}.</li><li>${glazen(2, 3)}Een team krijgt nooit meer ${w.adts} dan het ${S.familie() ? 'spelers' : 'drinkers'} heeft.</li></ul>${S.familie() ? '' : '<p>Niet drinken is altijd goed. Stoppen kan ook tussendoor, op je telefoon.</p>'}` },
      { kop: 'De teams', html: '', loten: true },
      { kop: 'Klaar?', html: `<div class="rk-aftrap">${S.icoon('voetbal')}<b>Aftrap!</b></div>` }
    ];
  };
  let UV = null;
  K.uitleg = {
    naam: 'uitleg', zacht: () => !L.bezig && dia().i !== 1,
    begin: () => { if (S.wakker) S.muziek.speel('uitleg'); },
    naGeluid: () => { if (S.geluid.aan && S.muziek.bezig !== 'uitleg') S.muziek.speel('uitleg'); },
    render: () => { const { d, i, n } = dia(); return `<section class="rk-dia ${d.loten ? 'rk-dia-loten' : ''}"><h1>${esc(d.kop)}</h1>${d.loten ? L.html() : d.html}<div class="rk-rij rk-onder rk-dianav">${knop('diaTerug', '', 'Terug', '←', false, !i)}<span>${i + 1} van ${n}</span>${knop('diaVerder', '', i === n - 1 ? 'Beginnen' : 'Volgende', d.loten && S.bank().length ? '→' : 'spatie', !(d.loten && S.bank().length))}</div></section>`; },
    na: () => {
      if (UV) UV.weg(); UV = null;
      const el = document.getElementById('rk-diaveld');
      if (el) {
        const u = UV = S.Veld(el), ts = S.inhoud.teams, z = l => Object.fromEntries(ts.map((t, i) => [t.id, l[i % l.length]]));
        u.plaats(z([22, 38, 12]));
        S.wacht(900).then(() => { if (!u.dood && UV === u) u.speel(z([52, 38, 12])); });
      }
    },
    act: Object.assign({ diaTerug: () => stap(-1), diaVerder: () => stap(1) }, L.act),
    toets: e => {
      if (e.key === 'ArrowLeft') { stap(-1); return true; }
      if (e.key === 'ArrowRight') { stap(1); return true; }
      if (dia().d.loten && L.toets(e)) return true;
      if (spatie(e)) { if (!L.bezig) stap(1); return true; }
      if (e.key === 'Escape') { S.ga('start'); return true; }
    },
    weg: () => { L.stop(); if (UV) UV.weg(); UV = null; S.muziek.stop(1800); },
    leider: () => ({ kop: dia().d.kop, tekst: 'Verder gaat naar het volgende scherm.', blokken: [{ b: 'knoppen', knoppen: [{ act: 'toets', w: 'ArrowLeft', label: 'Terug' }] }] })
  };
  function dia() { const l = dias(), i = S.klem(S.args().dia || 0, 0, l.length - 1); return { d: l[i], i, n: l.length }; }
  function stap(r) {
    const { i, n } = dia();
    L.stop();
    if (i + r >= n) return S.ga('start');
    S.args().dia = Math.max(0, i + r); S.bewaar(); S.teken();
  }

  /* ---------- Een ronde: intro > spel > uitslag > veld > adtjes ---------- */
  const R = () => S.stand.ronde;
  /* Zolang een spel nog niet gebouwd is: punten met de hand, zodat de hele avond al te doorlopen is. */
  const HAND = {
    render: () => `<div class="rk-hand"><p>Dit spel bouwen we nog. Geef de punten van deze ronde nu met de hand.</p>${S.rondePunten(R().id).sort((a, b) => S.inhoud.teams.indexOf(a.t) - S.inhoud.teams.indexOf(b.t)).map(x => `<div class="rk-puntrij" style="${kleur(x.t)}"><b>${esc(x.t.naam)}</b><span>${x.p > 0 ? '+' : ''}${x.p}</span>${[-5, -1, 1, 5].map(n => knop('hp', x.t.id + '|' + n, (n > 0 ? '+' : '−') + Math.abs(n))).join('')}</div>`).join('')}</div>`,
    act: { hp: w => { const [t, n] = w.split('|'); if (!S.team(t) || ![-5, -1, 1, 5].includes(Number(n))) return; S.boek({ team: t, punten: Number(n), reden: S.onderdeel(R().id).naam, spel: R().id }); S.teken(); } },
    leider: () => ({ kop: S.onderdeel(R().id).naam, blokken: S.inhoud.teams.map(t => ({ b: 'knoppen', raster: true, knoppen: [-1, 1, 5].map(n => ({ act: 'hp', w: t.id + '|' + n, label: `${t.pion} ${n > 0 ? '+' : '−'}${Math.abs(n)}` })) })) }),
    opLeider: (a, w) => { if (a === 'hp' && typeof w === 'string') HAND.act.hp(w); }
  };
  const spel = () => S.spelen[R().id] || HAND;
  let RV = null;

  const fasen = {
    intro: {
      html: () => { const o = S.onderdeel(R().id); return `<div class="rk-intro"><div class="rk-introbeeld">${S.icoon(o.id)}<b>${S.onderdelen.indexOf(o) + 1}</b></div><div><h1>${esc(o.naam)}</h1><ul>${o.regels.map(r => `<li>${esc(r.replace('een slok', 'een ' + S.woord().slok))}</li>`).join('')}</ul></div></div>`; },
      knop: 'Start de ronde'
    },
    spel: { html: () => spel().render(), knop: 'Naar de uitslag' },
    uitslag: {
      html: () => {
        const p = S.rondePunten(R().id), gelijk = p[0].p === p[p.length - 1].p, plek = x => 1 + p.filter(y => y.p > x.p).length;
        const rij = p.length === 3 ? [p[1], p[0], p[2]] : p;   // de winnaar in het midden
        return `<h1>Uitslag van deze ronde</h1><div class="rk-podiumtrap">${rij.map(x => `<div class="rk-trede ${!gelijk && x.p === p[0].p ? 'rk-winnaar' : ''}" style="${kleur(x.t)};--hoog:${gelijk ? 0 : Math.max(0, 3 - plek(x)) * 4}">${S.pop(x.t)}<div class="rk-blok"><h2>${esc(x.t.naam)}</h2><b>${x.p > 0 ? '+' : ''}${x.p} m</b><div class="rk-minirij">${S.leden(x.t.id).slice(0, 8).map(s => S.avatar(s)).join('')}</div></div></div>`).join('')}</div>`;
      },
      knop: 'Naar het veld'
    },
    veld: { html: () => '<div id="rk-veldvak" class="rk-veldgroot"></div>', knop: 'Verder' },
    adt: {
      html: () => {
        const a = R().adt, w = S.woord(), geven = Object.keys(a.uit);
        const kop = a.klaar ? w.proost : geven.length ? `${geven.map(id => S.team(id).naam).join(' en ')} ${geven.length > 1 ? 'delen' : 'deelt'} uit` : `Deze ronde deelt niemand ${w.adts} uit`;
        return `<h1>${esc(kop)}</h1><div class="rk-adt">${S.inhoud.teams.map(t => {
          const n = S.adtOntvangt(a, t.id), max = S.drinkers(t.id).length;
          return `<div style="${kleur(t)}"><h2>${esc(t.naam)}</h2>${S.familie() ? '' : glazen(n, Math.max(max, n))}<output>${n}</output><small>${n === 1 ? w.adt : w.adts}, maximaal ${Math.max(max, n)}</small>${a.moet[t.id] ? `<p>Laatste deze ronde: één ${w.adt} is verplicht.</p>` : ''}
            ${a.uit[t.id] ? `<p>Nog ${S.adtOver(a, t.id)} van ${a.uit[t.id]} uit te delen.</p>${S.bediener(t.id) ? S.gezicht(S.bediener(t.id), 'deelt uit via de telefoon') : ''}` : ''}
            ${a.klaar ? '' : geven.filter(g => g !== t.id).map(g => `<div class="rk-rij">${knop('adt', g + '|' + t.id + '|-1', '−1', '', false, !S.adtKan(a, g, t.id, -1))}${knop('adt', g + '|' + t.id + '|1', '+1' + (geven.length > 1 ? ' van ' + esc(S.team(g).pion) : ''), '', false, !S.adtKan(a, g, t.id, 1))}</div>`).join('')}
            <div class="rk-minirij">${S.drinkers(t.id).slice(0, 8).map(s => S.avatar(s)).join('')}</div></div>`;
        }).join('')}</div>`;
      },
      knop: () => R().adt.klaar ? 'Klaar' : S.woord().proost
    }
  };
  const VOLG = ['intro', 'spel', 'uitslag', 'veld', 'adt'];

  function naarFase(f) {
    if (R().fase === 'spel' && f !== 'spel') { S.buzz.stop(); S.timer.stop(); if (spel().weg) spel().weg(); }
    R().fase = f;
    if (f === 'adt') R().adt = S.adtStart(S.rondePunten(R().id));
    S.bewaar(); S.teken();
    if (f === 'spel' && spel().begin) spel().begin(R());
    if (f === 'uitslag') {
      const p = S.rondePunten(R().id), top = p.filter(x => x.p === p[0].p);
      if (top.length < p.length) S.moment({ soort: 'goed', titel: `${top.map(x => x.t.naam).join(' en ')} ${top.length > 1 ? 'winnen' : 'wint'}!`, tekst: S.onderdeel(R().id).naam, kleur: top[0].t.kleur, namen: top.flatMap(x => S.leden(x.t.id)) });
    }
    if (f === 'adt') {
      const m = Object.keys(R().adt.moet).map(S.team);
      if (m.length) S.moment({ soort: 'pech', titel: `${m.map(t => t.naam).join(' en ')} ${m.length > 1 ? 'zijn' : 'is'} laatste`, tekst: `Dat kost sowieso één ${S.woord().adt}.`, kleur: m[0].kleur, namen: m.flatMap(t => S.drinkers(t.id)) });
    }
  }
  function verder() {
    if (!R()) return S.ga('start');
    const f = R().fase;
    if (f === 'veld' && RV && RV.bezig) { RV.snel = true; return; }
    if (f === 'adt') {
      const a = R().adt;
      if (!a.klaar) {
        a.klaar = true;
        for (const t of S.inhoud.teams) S.stand.adt[t.id] = (S.stand.adt[t.id] || 0) + S.adtOntvangt(a, t.id);
        S.bewaar(); S.teken(); S.geluid.speel('proost');
        return;
      }
      if (!S.stand.klaar.includes(R().id)) S.stand.klaar.push(R().id);
      const laatste = S.stand.klaar.length === S.onderdelen.length;
      S.stand.ronde = null; S.bewaar();
      return S.ga(laatste ? 'eind' : 'start');
    }
    naarFase(VOLG[VOLG.indexOf(f) + 1]);
  }
  K.ronde = {
    naam: 'ronde',
    zacht: () => R() && (R().fase === 'adt' || R().fase === 'uitslag' || R().fase === 'intro' || (R().fase === 'spel' && spel().zacht && spel().zacht())),
    begin: () => { if (!R()) { S.stand.scherm = { naam: 'start', args: {} }; S.view = K.start; } },
    render: () => { const f = fasen[R().fase], k = typeof f.knop === 'function' ? f.knop() : f.knop, eigen = R().fase === 'spel' && spel().eigenKnoppen; return `<section class="rk-ronde rk-fase-${R().fase}">${f.html()}${eigen ? '' : `<div class="rk-rij rk-onder">${knop('rVerder', '', k, 'spatie', true)}</div>`}</section>`; },
    na: () => {
      if (RV) RV.weg(); RV = null;
      if (R().fase === 'veld') {
        const v = RV = S.Veld(document.getElementById('rk-veldvak')), doel = standen();
        v.plaats(S.stand.veld);
        v.bezig = true;
        S.wacht(500).then(() => v.speel(doel)).then(() => { if (!v.dood) { S.stand.veld = doel; S.bewaar(); } });
      }
      if (R().fase === 'spel' && spel().na) spel().na();
    },
    act: new Proxy({ rVerder: verder, adt: w => geef(w) }, { get: (o, k) => o[k] || (R() && R().fase === 'spel' && spel().act ? spel().act[k] : undefined) }),
    naPunten: () => { if (R().fase !== 'veld') S.teken(); },
    toets: e => {
      if (R().fase === 'spel' && spel().toets && spel().toets(e)) return true;
      if (spatie(e)) { verder(); return true; }
    },
    weg: () => { if (RV) { RV.weg(); if (R() && R().fase === 'veld') S.stand.veld = standen(); } RV = null; S.buzz.stop(); S.timer.stop(); S.muziek.stop(300); if (R() && R().fase === 'spel' && spel().weg) spel().weg(); },
    tel: (s, t) => {
      const f = R().fase;
      if (f === 'spel') return spel().tel ? spel().tel(s, t) : null;
      if (f === 'adt' && t) {
        const a = R().adt, w = S.woord(), n = S.adtOntvangt(a, t.id);
        if (a.klaar) return { kop: n ? `Jullie nemen ${n} ${n === 1 ? w.adt : w.adts}` : 'Jullie komen goed weg', tekst: S.drinkt(s.id) ? 'Verdeel ze eerlijk onder elkaar.' : 'Jij hoeft niet te drinken.' };
        const b = S.bediener(t.id);
        if (a.uit[t.id] && b && b.id === s.id) return { kop: `Deel ${a.uit[t.id]} ${a.uit[t.id] === 1 ? w.adt : w.adts} uit`, tekst: `Nog ${S.adtOver(a, t.id)} over. Overleg met je team!`, blokken: [{ b: 'teller', act: 'adt', rijen: S.inhoud.teams.filter(x => x.id !== t.id).map(x => ({ id: x.id, label: x.naam, kleur: x.kleur, n: a.gegeven[t.id][x.id] || 0, uitleg: `Kan er nog ${S.adtRuimte(a, x.id)} hebben`, plus: S.adtKan(a, t.id, x.id, 1), min: S.adtKan(a, t.id, x.id, -1) })) }] };
        if (a.uit[t.id]) return { kop: 'Jullie delen uit!', tekst: `${b ? b.naam : 'Je team'} bedient. Overleg wie het krijgt.` };
      }
      return null;
    },
    opTel: (s, act, w, m) => {
      const t = S.teamVan(s.id);
      if (R().fase === 'spel') { if (spel().opTel) spel().opTel(s, act, w, m); return; }
      if (R().fase !== 'adt' || act !== 'adt' || !t || typeof w !== 'string') return;
      const b = S.bediener(t.id);
      if (b && b.id === s.id) geef(t.id + '|' + w);
    },
    leider: () => R().fase === 'spel' && spel().leider ? spel().leider() : { kop: S.onderdeel(R().id).naam, tekst: { intro: 'Uitleg van de ronde', uitslag: 'Uitslag', veld: 'Het veld', adt: 'Adtjes uitdelen' }[R().fase] },
    opLeider: (a, w) => { if (R().fase === 'spel' && spel().opLeider) spel().opLeider(a, w); }
  };
  function geef(w) {
    const [van, naar, d] = w.split('|');
    if (R().adt && S.adtGeef(R().adt, van, naar, Number(d) > 0 ? 1 : -1)) { S.bewaar(); S.teken(); }
  }

  /* ---------- Eindstand ---------- */
  K.eind = {
    naam: 'eind',
    render: () => { const r = S.rang(), w = S.woord(); return `<section class="rk-eind">${S.args().klaar ? S.confetti(40, r[0].t.kleur) : ''}<h1>${r[0].plek === (r[1] && r[1].plek) ? 'Gelijkspel aan kop!' : esc(r[0].t.naam) + ' wint!'}</h1><div id="rk-veldvak" class="rk-veldgroot"></div>
      <div class="rk-podium">${r.map(x => `<div style="${kleur(x.t)}"><i>${x.plek}</i><h2>${esc(x.t.naam)}</h2><b>${x.m} m</b><div class="rk-minirij">${S.leden(x.t.id).slice(0, 10).map(s => S.avatar(s)).join('')}</div><small>${S.stand.adt[x.t.id] || 0} ${S.stand.adt[x.t.id] === 1 ? w.adt : w.adts}</small></div>`).join('')}</div>
      <div class="rk-rij rk-onder">${knop('ga', 'start', 'Terug naar het beginscherm', 'spatie')}</div></section>`; },
    begin: () => {},
    na: () => {
      if (V) V.weg();
      const v = V = S.Veld(document.getElementById('rk-veldvak')), r = S.rang(), top = r.filter(x => x.plek === 1);
      v.plaats(standen());
      if (S.args().klaar) return;
      S.args().klaar = true; S.bewaar();
      S.wacht(800).then(async () => {
        for (const x of top) if (!v.dood) await v.goal(x.t.id);
        if (!v.dood && r[0].m > 0) S.moment({ soort: 'goed', titel: top.length > 1 ? 'Gedeelde winst!' : `${top[0].t.naam} wint de pubquiz!`, tekst: `${r[0].m} meter gemaakt. Wat een wedstrijd!`, kleur: top[0].t.kleur, namen: top.flatMap(x => S.leden(x.t.id)) });
      });
    },
    naPunten: () => S.teken(),
    weg: () => { if (V) V.weg(); S.muziek.stop(500); },
    toets: e => { if (spatie(e)) { S.ga('start'); return true; } },
    act: {}, leider: () => ({ kop: 'Eindstand' })
  };

  /* ---------- Buzzers testen ---------- */
  let uit = null;
  const opnieuw = () => { uit = null; S.buzz.start(() => true, (sp, d) => { uit = d; S.geluid.speel('buzzer'); S.teken(); }); };
  K.buzzer = {
    naam: 'buzzer', zacht: () => true, begin: opnieuw, weg: () => { S.buzz.stop(); uit = null; },
    render: () => `<section class="rk-mid"><h1>${uit ? esc(uit[0].sp.naam) + ' was het snelst!' : 'Druk zo snel als je kunt'}</h1>${uit ? `<div class="rk-buzzwie">${S.avatar(uit[0].sp, 'rk-groot')}</div><ol class="rk-dia-lijst">${uit.slice(0, 5).map((d, i) => `<li>${S.gezicht(d.sp, i ? `+${Math.round(d.t - uit[0].t)} ms` : '')}</li>`).join('')}</ol>` : `<p>${S.net.verbonden()} telefoons verbonden. Iedereen heeft nu een grote knop op het scherm.</p>`}
      <div class="rk-rij rk-onder">${knop('buzzOpnieuw', '', 'Nog een keer', 'spatie', true)}${knop('ga', 'start', 'Terug', 'Esc')}</div></section>`,
    act: { buzzOpnieuw: () => { opnieuw(); S.teken(); } },
    toets: e => { if (spatie(e)) { opnieuw(); S.teken(); return true; } if (e.key === 'Escape') { S.ga('start'); return true; } },
    tel: s => { const b = S.buzz.blok(s); return b ? { kop: 'Buzzertest', blokken: [b] } : { kop: uit ? (uit[0].sp.id === s.id ? 'Jij was het snelst!' : `${uit[0].sp.naam} was sneller`) : 'Buzzertest', blokken: uit ? [{ b: 'mensen', groot: true, mensen: [S.mens(uit[0].sp)] }] : [] }; },
    leider: () => ({ kop: 'Buzzertest', tekst: 'Verder begint een nieuwe poging.' })
  };
})();
