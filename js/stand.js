/* Spelers, teams, punten (meters) en adtjes. Alleen rekenwerk, geen scherm. */
(function () {
  'use strict';
  const S = window.SPEL;

  S.EIND = 100;     // meters tot de overkant
  S.GRENS = 83;     // voor de finale mag niemand het strafschopgebied in

  S.speler = id => S.inhoud.spelers.find(s => s.id === id) || null;
  S.team = id => S.inhoud.teams.find(t => t.id === id) || null;
  S.leden = tid => (S.stand.verdeling[tid] || []).map(S.speler).filter(Boolean);
  S.teamVan = sid => S.inhoud.teams.find(t => (S.stand.verdeling[t.id] || []).includes(sid)) || null;
  S.bank = () => S.inhoud.spelers.filter(s => !S.teamVan(s.id));
  S.familie = () => !!S.inhoud.instellingen.familie;
  S.drinkt = sid => S.familie() || S.stand.drinkers[sid] === true;
  S.drinkers = tid => S.leden(tid).filter(s => S.drinkt(s.id));
  S.zetDrinker = (sid, ja) => { S.stand.drinkers[sid] = ja; S.bewaar(); S.tekenZacht(); };
  S.woord = () => S.familie() ? { adt: 'opdracht', adts: 'opdrachten', slok: 'kniebuiging', slokken: 'kniebuigingen', proost: 'Aan de bak!' }
    : { adt: 'adtje', adts: 'adtjes', slok: 'slok', slokken: 'slokken', proost: 'Proost!' };

  S.verplaats = (sid, tid) => {
    for (const t of Object.keys(S.stand.verdeling)) S.stand.verdeling[t] = S.stand.verdeling[t].filter(x => x !== sid);
    if (tid) (S.stand.verdeling[tid] = S.stand.verdeling[tid] || []).push(sid);
  };

  /* Eerlijk loten: eerst alle drinkers, steeds naar het team met de minste drinkers;
     daarna de rest naar het kleinste team. Bij gelijke stand beslist het lot. */
  S.loot = () => {
    const bank = S.bank();
    if (!bank.length) return null;
    const dr = bank.filter(s => S.drinkt(s.id)), sp = S.kies(dr.length ? dr : bank), drinkt = dr.length > 0;
    const max = Math.ceil(S.inhoud.spelers.length / S.inhoud.teams.length);
    const lijst = S.schud(S.inhoud.teams).map(t => ({ t, n: S.leden(t.id).length, d: S.drinkers(t.id).length }));
    lijst.sort((a, b) => (a.n >= max) - (b.n >= max) || (drinkt ? a.d - b.d : 0) || a.n - b.n);
    return { sp, team: lijst[0].t };
  };

  /* ---------- Punten: 1 punt = 1 meter ---------- */
  S.finaleBezig = () => S.stand.klaar.includes('finale') || !!(S.stand.ronde && S.stand.ronde.id === 'finale' && S.stand.ronde.fase !== 'intro');
  S.totaal = (tid, boek) => {
    let t = 0;
    for (const e of boek || S.stand.boek) if (e.team === tid) {
      t = Math.max(0, t + e.punten);
      if (!e.finale) t = Math.min(S.GRENS, t);
    }
    return t;
  };
  /* Boekt punten. Geeft het aantal meters dat de pion echt opschuift. */
  S.boek = o => {
    const voor = S.totaal(o.team);
    S.stand.boek.push({ id: S.uid(), team: o.team, punten: Math.round(o.punten), reden: o.reden || '', spel: o.spel || null, finale: S.finaleBezig(), tijd: Date.now() });
    const na = S.totaal(o.team);
    if (na - voor < o.punten && na === S.GRENS) S.melding(`${S.team(o.team).naam} staat aan de rand van het strafschopgebied. Pas in de finale mag je naar binnen!`);
    S.bewaar(); S.kop();
    return na - voor;
  };
  S.wegBoek = id => { S.stand.boek = S.stand.boek.filter(e => e.id !== id); S.bewaar(); S.kop(); };
  S.rang = () => {
    const l = S.inhoud.teams.map(t => ({ t, m: S.totaal(t.id) })).sort((a, b) => b.m - a.m);
    l.forEach((x, i) => { x.plek = i && l[i - 1].m === x.m ? l[i - 1].plek : i + 1; });
    return l;
  };
  S.rondePunten = spel => S.inhoud.teams.map(t => ({ t, p: S.stand.boek.filter(e => e.spel === spel && e.team === t.id).reduce((a, e) => a + e.punten, 0) })).sort((a, b) => b.p - a.p);

  /* ---------- Adtjes ----------
     - De winnaar deelt er zoveel uit als het team drinkers heeft.
     - De verliezer neemt er sowieso één.
     - Een team krijgt nooit meer adtjes dan het drinkers heeft (het verplichte adtje telt mee). */
  S.adtStart = punten => {
    const hoog = punten[0].p, laag = punten[punten.length - 1].p;
    const a = { uit: {}, moet: {}, gegeven: {}, klaar: false };
    if (hoog === laag) return a;     // alles gelijk: niemand deelt uit
    for (const x of punten) {
      const d = S.drinkers(x.t.id).length;
      if (x.p === hoog && d) { a.uit[x.t.id] = d; a.gegeven[x.t.id] = {}; }
      if (x.p === laag && d) a.moet[x.t.id] = 1;
    }
    return a;
  };
  S.adtOntvangt = (a, tid) => (a.moet[tid] || 0) + Object.values(a.gegeven).reduce((n, g) => n + (g[tid] || 0), 0);
  S.adtRuimte = (a, tid) => Math.max(0, S.drinkers(tid).length - S.adtOntvangt(a, tid));
  S.adtOver = (a, van) => (a.uit[van] || 0) - Object.values(a.gegeven[van] || {}).reduce((n, x) => n + x, 0);
  S.adtKan = (a, van, naar, d) => {
    if (a.klaar || !a.gegeven[van] || van === naar || !S.team(naar)) return false;
    return d > 0 ? S.adtOver(a, van) > 0 && S.adtRuimte(a, naar) > 0 : (a.gegeven[van][naar] || 0) > 0;
  };
  S.adtGeef = (a, van, naar, d) => {
    if (!S.adtKan(a, van, naar, d)) return false;
    a.gegeven[van][naar] = (a.gegeven[van][naar] || 0) + (d > 0 ? 1 : -1);
    return true;
  };

  /* Een fout antwoord kost het team een slok. */
  S.slok = tid => { S.stand.slokken[tid] = (S.stand.slokken[tid] || 0) + 1; S.bewaar(); };

  /* De bediener van een team: het eerste lid met een verbonden telefoon. */
  S.bediener = tid => S.leden(tid).find(s => S.net.spelerVerbonden(s.id)) || null;

  /* ---------- Spelers herkennen in tekst, zodat hun gezicht erbij kan ----------
     Een voornaam telt alleen als er maar één speler zo heet. */
  const plat = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const voornaam = s => plat(s.naam).split(' ')[0];
  const enige = v => { const l = S.inhoud.spelers.filter(s => voornaam(s) === v); return l.length === 1 ? l[0] : null; };
  S.spelerUit = tekst => {
    const x = plat(tekst), heel = S.inhoud.spelers.find(s => plat(s.naam) === x);
    if (heel || !x) return heel || null;
    const s = enige(x.split(' ')[0]);
    return s && (!x.includes(' ') || !plat(s.naam).includes(' ')) ? s : null;   // "Jan" en "Jan Jansen" zijn dezelfde
  };
  S.spelersIn = tekst => {
    let x = ` ${plat(tekst)} `;
    const uit = [];
    for (const s of S.inhoud.spelers) {
      const n = plat(s.naam);
      if (n.includes(' ') && (x.includes(` ${n} `) || x.includes(` ${n}s `))) { uit.push(s); x = x.replace(n, ' '); }
    }
    const woorden = String(tekst).split(/[^\p{L}\d]+/u).filter(w => /^\p{Lu}/u.test(w)).map(plat).filter(w => x.includes(` ${w} `));
    for (const w of woorden) { const s = enige(w) || (w.endsWith('s') ? enige(w.slice(0, -1)) : null); if (s && !uit.includes(s)) uit.push(s); }
    return uit;
  };
  /* Wat een telefoon van een speler moet weten om het gezicht te tonen. */
  S.mens = s => s ? { id: s.id, naam: s.naam, foto: s.foto } : null;

  /* ---------- Lijsten ---------- */
  /* "Vraag | goed | fout | fout | fout" of "Vraag | antwoord; andere schrijfwijze" (open vraag).
     Meer goede antwoorden: "Vraag | goed; goed | fout | fout". Hoogstens acht antwoorden om uit te kiezen.
     Gelijkspel: "Vraag | A = B | gelijk 8 | tekst op het grote scherm". */
  S.leesVraag = r => {
    const [vraag, ...a] = String(r).split('|').map(x => x.trim());
    if (!vraag || !a.length || a.some(x => !x)) return null;
    const gelijk = /^gelijk(?:spel)?\s+(\d{1,2})$/i.exec(a[1] || '');
    if (gelijk) {
      const twee = a[0].split(' = ').map(x => x.trim());
      if (twee.length !== 2 || !twee[0] || !twee[1] || twee[0].toLowerCase() === twee[1].toLowerCase() || !+gelijk[1] || a.length > 3) return null;
      return { vraag, goed: `Gelijkspel: ${twee.join(' en ')}`, fout: [], gelijk: { opties: twee, n: +gelijk[1], tekst: a[2] || '' } };
    }
    const goede = a.length > 1 ? a[0].split(';').map(x => x.trim()).filter(Boolean) : [];
    const alles = (goede.length ? goede : [a[0]]).concat(a.slice(1));
    if (alles.length > 8 || new Set(alles.map(x => x.toLowerCase())).size !== alles.length) return null;
    if (goede.length > 1) return { vraag, goed: `${goede.slice(0, -1).join(', ')} en ${goede[goede.length - 1]}`, goede, fout: a.slice(1) };
    return a.length > 1 ? { vraag, goed: a[0], fout: a.slice(1) } : { vraag, goed: a[0].split(';')[0].trim(), ook: a[0].split(';').map(x => x.trim()).filter(Boolean), fout: [] };
  };
  S.regels = naam => S.inhoud.lijsten[naam].split('\n').map(r => r.trim()).filter(Boolean);
  S.goedeRegel = (naam, r) => naam === 'voetbal' || naam === 'team' ? S.leesVraag(r) !== null : naam === 'finale' ? S.leesFinale(r) !== null : /^[^|]+\|\s*\S/.test(r);
  /* Geeft de volgende bruikbare regel en onthoudt waar we zijn, zodat er niets herhaald wordt. */
  S.volgendeRegel = naam => {
    const r = S.regels(naam), g = S.inhoud.gespeeld;
    for (let k = 0; k < r.length; k++) {
      const i = (g[naam] || 0) % r.length;
      g[naam] = i + 1;
      if (S.goedeRegel(naam, r[i])) { S.bewaarInhoud(); return r[i]; }
    }
    return null;
  };
  /* Finale: "Vraag | antwoord | niveau", met 1 = makkelijk, 2 = gemiddeld, 3 = moeilijk (leeg = 2). */
  S.leesFinale = r => {
    const d = String(r).split('|').map(x => x.trim());
    return d.length < 2 || d.length > 3 || !d[0] || !d[1] || (d[2] && !/^[123]$/.test(d[2])) ? null : { vraag: d[0], goed: d[1], niveau: Number(d[2]) || 2 };
  };
  S.volgendeFinale = niveau => {
    const alles = S.regels('finale').map(S.leesFinale).filter(Boolean), deel = alles.filter(x => x.niveau === niveau);
    const l = deel.length ? deel : alles, k = 'finale' + niveau, g = S.inhoud.gespeeld;
    if (!l.length) return null;
    const i = (g[k] || 0) % l.length;
    g[k] = i + 1; S.bewaarInhoud();
    return l[i];
  };
  /* Muziekvragen: { id, vraag, goed, fout: ['', '', ''], open, audio: { id, naam, begin, duur } | null } */
  S.muziekKlaar = () => S.inhoud.muziekvragen.filter(m => m.vraag.trim() && m.goed.trim());
  S.volgendeMuziek = () => {
    const l = S.muziekKlaar(), g = S.inhoud.gespeeld;
    if (!l.length) return null;
    const i = (g.muziek || 0) % l.length, m = l[i], goed = m.goed.split(';').map(x => x.trim()).filter(Boolean);
    g.muziek = i + 1; S.bewaarInhoud();
    const fout = m.open ? [] : [...new Set(m.fout.map(x => x.trim()).filter(x => x && x.toLowerCase() !== goed[0].toLowerCase()))];
    return { vraag: m.vraag.trim(), goed: goed[0], ook: goed, fout, audio: m.audio };
  };
  S.MINIMUM = { categorie: 10, voetbal: 40, muziek: 10, team: 10, finale: 200 };
})();
