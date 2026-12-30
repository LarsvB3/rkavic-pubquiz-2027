/* Inhoud en spelstand (localStorage, per variant), foto's en muziek (IndexedDB), back-up en migraties. */
(function () {
  'use strict';
  const S = window.SPEL, V = S.VOOR;

  S.VERSIE = 8;
  S.LIJSTEN = ['categorie', 'voetbal', 'muziek', 'team', 'finale'];
  S.MUZIEK = ['goed', 'pech', 'uitleg', 'gelijk'];

  const TEAMS = () => [
    { id: 'ibra', naam: 'Team Ibrahimovic', pion: 'Ibrahimovic', kleur: '#ffdd33', stijl: 'karate', figuur: null },
    { id: 'stam', naam: 'Team Jaap Stam', pion: 'Jaap Stam', kleur: '#ff4438', stijl: 'beuk', figuur: null },
    { id: 'mate', naam: 'Team Materazzi', pion: 'Materazzi', kleur: '#3b9dff', stijl: 'kopstoot', figuur: null }
  ];

  S.nieuweInhoud = () => ({
    versie: S.VERSIE,
    titel: 'RKAVIC Pubquiz 2027',
    spelers: [],
    teams: TEAMS(),
    instellingen: { familie: false, pin: String(Math.floor(1000 + Math.random() * 9000)) },
    lijsten: Object.fromEntries(S.LIJSTEN.map(l => [l, (S.VOORBEELD[l] || []).join('\n')])),
    gespeeld: {},
    muziek: { goed: [], pech: [], uitleg: [], gelijk: [] },
    muziekvragen: []   // ronde 3: vraag met eigen audio
  });

  S.nieuweStand = () => ({
    scherm: { naam: 'start', args: {} },
    boek: [],          // alle puntenwijzigingen
    klaar: [],         // gespeelde onderdelen
    ronde: null,       // het onderdeel dat nu bezig is
    veld: {},          // waar elke pion nu getekend staat
    verdeling: {},     // teamId -> speler-id's
    drinkers: {},      // speler-id -> true/false
    koppel: {},        // apparaat-id -> speler-id
    leiders: [],       // apparaat-id's van de spelleider
    slokken: {}, adt: {}, muziekBeurt: {}
  });

  /* Vult ontbrekende velden aan, zodat ook oudere back-ups werken. */
  S.normaalInhoud = ruw => {
    const n = S.nieuweInhoud(), i = Object.assign({}, n, ruw && typeof ruw === 'object' ? ruw : {});
    const tekst = (x, d) => typeof x === 'string' ? x : d;
    i.titel = tekst(i.titel, n.titel);
    i.spelers = (Array.isArray(i.spelers) ? i.spelers : []).filter(s => s && s.naam)
      .map(s => ({ id: tekst(s.id, S.uid()), naam: String(s.naam), foto: s.foto || null }));
    i.teams = (Array.isArray(i.teams) && i.teams.length >= 2 ? i.teams : n.teams).map((t, x) => ({
      id: tekst(t.id, S.uid()), naam: tekst(t.naam, 'Team ' + (x + 1)), pion: tekst(t.pion, tekst(t.naam, 'Pion')),
      kleur: S.kleurOk(t.kleur), stijl: tekst(t.stijl, 'beuk'), figuur: t.figuur || null
    }));
    i.instellingen = Object.assign({}, n.instellingen, i.instellingen);
    i.lijsten = Object.assign({}, n.lijsten, i.lijsten);
    i.gespeeld = Object.assign({}, i.gespeeld);
    i.muziek = Object.assign({}, n.muziek, i.muziek);
    i.muziekvragen = (Array.isArray(i.muziekvragen) ? i.muziekvragen : []).filter(m => m && typeof m === 'object').map(m => ({
      id: tekst(m.id, S.uid()), vraag: tekst(m.vraag, ''), goed: tekst(m.goed, ''), fout: [0, 1, 2].map(x => tekst((m.fout || [])[x], '')),
      open: typeof m.open === 'boolean' ? m.open : !!m.goed && !(m.fout || []).some(Boolean),   // teams typen zelf
      audio: m.audio && m.audio.id ? { id: String(m.audio.id), naam: tekst(m.audio.naam, 'Nummer'), begin: Number(m.audio.begin) || 0, duur: Number(m.audio.duur) || 0 } : null
    }));
    return i;
  };
  S.normaalStand = ruw => Object.assign(S.nieuweStand(), ruw && typeof ruw === 'object' ? ruw : {});

  /* ---------- Migraties ----------
     MIGRATIES[n] brengt inhoud van versie n naar n+1. Regels:
     - vervang alleen regels die exact gelijk zijn aan oude voorbeeldinhoud (S.vervangVoorbeeld);
     - nieuwe regels komen achteraan;
     - eigen regels blijven altijd staan. */
  S.MIGRATIES = {
    // 1 > 2: eerste voorbeeldcategorieën
    1: i => { i.lijsten.categorie = S.vervangVoorbeeld(i.lijsten.categorie, [], S.VOORBEELD.categorie); return i; },
    // 2 > 3: oranje is de clubkleur geworden, dus Stam kreeg rood; een zelfgekozen kleur blijft staan
    2: i => { (i.teams || []).forEach(t => { if (t.id === 'stam' && t.kleur === '#ff6a13') t.kleur = '#ff4438'; }); return i; },
    // 3 > 4: eerste voetbalvragen
    3: i => { i.lijsten.voetbal = S.vervangVoorbeeld(i.lijsten.voetbal, [], S.VOORBEELD.voetbal); return i; },
    // 4 > 5: finalevragen; regels uit de oude muzieklijst worden muziekvragen (de oude lijst blijft ook bewaard)
    4: i => {
      i.lijsten.finale = S.vervangVoorbeeld(i.lijsten.finale, [], S.VOORBEELD.finale);
      const oud = String(i.lijsten.muziek || '').split('\n').map(r => r.split('|').map(x => x.trim())).filter(r => r[0]);
      i.muziekvragen = (i.muziekvragen || []).concat(oud.map(r => ({ id: S.uid(), vraag: r[0], goed: r[1] || '', fout: r.slice(2, 5), audio: null })));
      return i;
    },
    // 5 > 6: finale moeilijker; de makkelijkste vragen eruit, nieuwe erachter
    5: i => { i.lijsten.finale = S.vervangVoorbeeld(i.lijsten.finale, S.VOORBEELD_WEG.finaleMakkelijk, S.VOORBEELD.finale); return i; },
    // 6 > 7: vragen die elke voetbalfan weet eruit; meer Nederlands voetbal, broers, vaders en zonen erbij
    6: i => { i.lijsten.finale = S.vervangVoorbeeld(i.lijsten.finale, S.VOORBEELD_WEG.finaleBekend, S.VOORBEELD.finale); return i; },
    // 7 > 8: de tien muziekvragen staan klaar, maar alleen als er zelf nog geen vraag is ingevuld; losse nummers blijven erachter staan
    7: i => { const l = i.muziekvragen || []; if (!l.some(m => m && (String(m.vraag || '').trim() || String(m.goed || '').trim()))) i.muziekvragen = S.muziekKlaargezet().concat(l); return i; }
  };
  S.muziekKlaargezet = () => JSON.parse(JSON.stringify(S.MUZIEKVRAGEN));

  S.vervangVoorbeeld = (tekst, oud, nieuw) => {
    const weg = new Set(oud.map(r => r.trim()));
    const houd = String(tekst || '').split('\n').filter(r => !weg.has(r.trim()));
    const heeft = new Set(houd.map(r => r.trim()));
    return houd.concat(nieuw.filter(r => !heeft.has(r.trim()))).filter((r, i, a) => r.trim() || i < a.length - 1).join('\n').replace(/^\n+/, '');
  };

  S.migreer = (inhoud, bewaarKopie) => {
    let v = Number(inhoud.versie) || 1;
    inhoud.lijsten = inhoud.lijsten || {};
    if (v >= S.VERSIE) return inhoud;
    if (bewaarKopie) bewaarKopie(v, JSON.stringify(inhoud));
    while (v < S.VERSIE) {
      if (S.MIGRATIES[v]) inhoud = S.MIGRATIES[v](inhoud) || inhoud;
      inhoud.versie = ++v;
    }
    return inhoud;
  };

  /* ---------- localStorage ---------- */
  const lees = (k, d) => {
    try { const x = localStorage.getItem(V + k); return x == null ? d : JSON.parse(x); }
    catch (e) { return d; }
  };
  const schrijf = (k, w) => {
    try { localStorage.setItem(V + k, JSON.stringify(w)); return true; }
    catch (e) { if (S.melding) S.melding('Opslaan lukt niet: de opslag van de browser is vol.', 'fout'); return false; }
  };
  S.lees = lees; S.schrijf = schrijf;

  S.test = false;
  S.bewaarInhoud = () => { if (!S.test) schrijf('inhoud.' + S.variant, S.inhoud); if (S.ververs) S.ververs(); };
  S.bewaar = () => { if (!S.test) schrijf('stand.' + S.variant, S.stand); if (S.ververs) S.ververs(); };

  S.varianten = () => lees('varianten', []);
  S.laadVariant = id => {
    S.variant = id;
    schrijf('actief', id);
    let ruw = lees('inhoud.' + id, null);
    if (ruw) ruw = S.migreer(ruw, (v, json) => {
      try { localStorage.setItem(V + 'oud.' + id + '.v' + v, json); } catch (e) { throw new Error('Geen ruimte voor een reservekopie; de inhoud is niet aangepast.'); }
    });
    S.inhoud = S.normaalInhoud(ruw);
    S.stand = S.normaalStand(lees('stand.' + id, null));
    schrijf('inhoud.' + id, S.inhoud);
  };
  S.maakVariant = (naam, inhoud) => {
    const id = S.uid(), l = S.varianten();
    l.push({ id, naam });
    schrijf('varianten', l);
    schrijf('inhoud.' + id, inhoud || S.nieuweInhoud());
    return id;
  };
  S.hernoemVariant = naam => {
    const l = S.varianten(), v = l.find(x => x.id === S.variant);
    if (v) { v.naam = naam; schrijf('varianten', l); }
  };

  /* ---------- IndexedDB: foto's (data-URL) en muziek (Blob) ---------- */
  let db;
  const opent = () => db || (db = new Promise((ok, nee) => {
    const r = indexedDB.open(S.DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('media');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => nee(r.error);
  }));
  const doe = async (modus, fn) => {
    const d = await opent();
    return new Promise((ok, nee) => {
      const tx = d.transaction('media', modus), r = fn(tx.objectStore('media'));
      tx.oncomplete = () => ok(r && r.result);
      tx.onerror = tx.onabort = () => nee(tx.error);
    });
  };
  S.media = {
    zet: async (id, data) => { await doe('readwrite', s => s.put(data, id)); if (typeof data === 'string') S.fotos[id] = data; },
    pak: id => doe('readonly', s => s.get(id)),
    weg: async id => {
      if (!id || S.test) return;
      if (S.mediaGebruikt(id)) return;   // een (andere) variant gebruikt dit bestand nog
      await doe('readwrite', s => s.delete(id));
      delete S.fotos[id];
    },
    laadFotos: async () => {
      for (const id of S.fotoSleutels(S.inhoud)) if (!S.fotos[id]) {
        const d = await S.media.pak(id).catch(() => null);
        if (typeof d === 'string') S.fotos[id] = d;
      }
    }
  };
  S.fotoSleutels = i => i.spelers.map(s => s.foto).concat(i.teams.map(t => t.figuur)).filter(Boolean);
  S.muziekSleutels = i => S.MUZIEK.flatMap(k => (i.muziek[k] || []).map(m => m.id)).concat(i.muziekvragen.map(m => m.audio && m.audio.id).filter(Boolean));
  S.mediaGebruikt = id => S.varianten().some(v => {
    const i = v.id === S.variant ? S.inhoud : S.normaalInhoud(lees('inhoud.' + v.id, null));
    return S.fotoSleutels(i).includes(id) || S.muziekSleutels(i).includes(id);
  });

  const naarUrl = blob => new Promise((ok, nee) => {
    const r = new FileReader();
    r.onload = () => ok(r.result); r.onerror = () => nee(r.error);
    r.readAsDataURL(blob);
  });

  /* Verkleint een afbeelding in de browser; doorzichtigheid blijft. */
  S.verklein = async (bestand, max) => {
    const url = URL.createObjectURL(bestand);
    try {
      const img = new Image();
      await new Promise((ok, nee) => { img.onload = ok; img.onerror = () => nee(new Error('Dit bestand is geen leesbare afbeelding.')); img.src = url; });
      const f = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * f));
      c.height = Math.max(1, Math.round(img.naturalHeight * f));
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/webp', 0.88);
    } finally { URL.revokeObjectURL(url); }
  };

  /* ---------- Back-up: alles van een variant, behalve de punten ---------- */
  S.maakBackup = async () => {
    const media = {};
    for (const id of S.fotoSleutels(S.inhoud).concat(S.muziekSleutels(S.inhoud))) {
      const d = await S.media.pak(id);
      if (d) media[id] = typeof d === 'string' ? d : await naarUrl(d);
    }
    const v = S.varianten().find(x => x.id === S.variant);
    return { soort: 'rkavic-pubquiz', versie: S.VERSIE, gemaakt: new Date().toISOString(), naam: v ? v.naam : 'Spel', inhoud: S.inhoud, media };
  };
  /* Zet altijd terug als nieuwe variant, zodat er nooit iets overschreven wordt. */
  S.zetBackupTerug = async b => {
    if (!b || b.soort !== 'rkavic-pubquiz' || !b.inhoud) throw new Error('Dit is geen back-up van dit spel.');
    if ((Number(b.inhoud.versie) || 1) > S.VERSIE) throw new Error('Deze back-up is van een nieuwere versie. Vernieuw eerst de pagina met Ctrl+Shift+R.');
    const inhoud = S.normaalInhoud(S.migreer(b.inhoud));
    for (const [id, url] of Object.entries(b.media || {})) {
      if (typeof url !== 'string') continue;
      if (/^data:image\//.test(url)) await S.media.zet(id, url);
      else if (/^data:(audio|video|application)\//.test(url)) await S.media.zet(id, await (await fetch(url)).blob());
    }
    const namen = S.varianten().map(v => v.naam);
    let naam = String(b.naam || 'Teruggezet spel');
    while (namen.includes(naam)) naam += ' (terug)';
    return S.maakVariant(naam, inhoud);
  };

  /* ---------- Testmodus: alles in het geheugen, niets bewaard ----------
     Speelt met een kopie van wat nu is ingevuld: spelers met poppetjes, teams, vragen, muziek en instellingen.
     Zonder eigen spelers of muziekvragen vult de test ze aan; met 'aantal' komen er testspelers bij tot dat aantal. */
  S.startTest = aantal => {
    const eigen = JSON.parse(JSON.stringify(S.inhoud)), drinkt = Object.assign({}, S.stand.drinkers);
    S.test = true;
    S.inhoud = eigen;
    const n = Math.max(eigen.spelers.length, aantal || (eigen.spelers.length ? 0 : 15));
    for (let i = 1; eigen.spelers.length < n; i++) eigen.spelers.push({ id: 'test' + i, naam: 'Testspeler ' + i, foto: null });
    // Een nummer of vraag die nog niet af is mag ook mee, zodat je de muziek kunt horen.
    eigen.muziekvragen.forEach((m, i) => { if (m.audio || m.vraag.trim()) { m.vraag = m.vraag.trim() || `Muziekvraag ${i + 1}`; if (!m.goed.trim()) { m.goed = 'testantwoord'; m.open = true; } } });
    if (!S.muziekKlaar().length) eigen.muziekvragen = Array.from({ length: 10 }, (_, i) => ({ id: 'tm' + i, vraag: `Muziekvraag ${i + 1}`, goed: `testantwoord ${i + 1}`, fout: i % 5 === 4 ? ['', '', ''] : ['fout 1', 'fout 2', 'fout 3'], open: i % 5 === 4, audio: null }));
    if (!S.regels('team').some(r => S.goedeRegel('team', r))) eigen.lijsten.team = Array.from({ length: 10 }, (_, i) => `Testvraag ${i + 1} | testantwoord ${i + 1} | fout 1 | fout 2 | fout 3`).join('\n');
    S.stand = S.nieuweStand();
    eigen.spelers.forEach((s, i) => { S.stand.drinkers[s.id] = drinkt[s.id] === undefined ? i % 2 === 0 : drinkt[s.id]; });
  };
  S.stopTest = () => { S.test = false; S.laadVariant(S.variant); };

  S.startOpslag = async () => {
    const l = S.varianten();
    let id = lees('actief', null);
    if (!l.length) id = S.maakVariant('RKAVIC 12 januari 2027');
    else if (!l.some(v => v.id === id)) id = l[0].id;
    S.laadVariant(id);
    await S.media.laadFotos();
  };
})();
