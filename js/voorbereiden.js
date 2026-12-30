/* Voorbereiden: spelers, teams, vragenlijsten, geluid, instellingen en back-up. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc;
  const TABS = [['spelers', 'Spelers'], ['teams', 'Teams'], ['categorie', '1 Categorie'], ['voetbal', '2 Voetbal'], ['muziek', '3 Muziek'], ['team', '4 Ken je team'], ['finale', '5 Finale'], ['geluid', 'Geluid'], ['spel', 'Instellingen'], ['backup', 'Back-up']];
  const STIJL = { karate: 'Karatetrap', beuk: 'Schouderduw', kopstoot: 'Kopstoot' };
  const SOORT = { goed: ['Overwinning', 'Speelt als een team een ronde of de quiz wint.'], pech: ['Pech', 'Speelt als een team laatste is geworden.'], uitleg: ['Uitleg aan het begin', 'Speelt door zolang de uitleg op het scherm staat.'], gelijk: ['Gelijkspel', 'Speelt in ronde 4 bij een vraag die gelijk eindigt, samen met het adtje.'] };
  const HULP = { categorie: 'Categorie | antwoord; antwoord; antwoord', voetbal: 'Vraag | goed antwoord | fout | fout | fout', team: 'Vraag | goed antwoord | fout | fout | fout', finale: 'Vraag | antwoord | niveau' };
  let openLijst = null;

  const tab = () => S.args().tab || 'spelers';
  const klok = s => { s = Math.round(Number(s) || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const seconden = t => { const p = String(t).trim().split(':').map(Number); return p.some(x => !Number.isFinite(x) || x < 0) ? 0 : p.length > 1 ? p[0] * 60 + p[1] : p[0]; };
  const bestand = (act, w, label, soort, meer) => `<label class="rk-klein rk-upload">${label}<input type="file" accept="${soort}" data-change="${act}" data-w="${esc(w)}" ${meer ? 'multiple' : ''}></label>`;

  const TIP = {
    voetbal: 'Het goede antwoord staat vooraan; het spel husselt ze zelf. Vul je alleen het goede antwoord in, dan typen de teams zelf een antwoord. Zet andere goede schrijfwijzen erachter met een puntkomma.',
    team: 'Is het goede antwoord de naam van een speler, precies zoals bij Spelers? Dan kiest het spel er drie andere spelers bij. Je kunt ook zelf foute antwoorden invullen, tot acht antwoorden samen. Moeten de teams er meer kiezen? Zet dan een puntkomma tussen de goede antwoorden: Vraag | goed; goed | fout | fout. Een gelijkspel schrijf je zo: Vraag | antwoord A = antwoord B | gelijk 8 | tekst op het grote scherm. Met alleen een goed antwoord typen de teams het zelf. Het spel stelt tien vragen.',
    finale: 'Niveau 1 is makkelijk, 2 gemiddeld en 3 moeilijk. De finale begint makkelijk en wordt steeds moeilijker.'
  };
  const controle = l => {
    const r = S.regels(l), fout = r.map((x, i) => S.goedeRegel(l, x) ? 0 : i + 1).filter(Boolean);
    const sleutel = r.map(x => x.split('|')[0].trim().toLowerCase()), dub = sleutel.length - new Set(sleutel).size, min = S.MINIMUM[l];
    return `<p class="${r.length < min ? 'rk-let' : 'rk-ok'}"><b>${r.length}</b> regels. ${r.length < min ? `Dat is te weinig: reken op minstens ${min}.` : 'Dat is genoeg.'}</p>${fout.length ? `<p class="rk-let">Deze regels kloppen niet: ${fout.slice(0, 20).join(', ')}.</p>` : ''}${dub ? `<p class="rk-let">${dub} dubbele regels.</p>` : ''}`;
  };

  const P = {
    spelers: () => `<h2>Spelers</h2><p>Zet één naam per regel. Bestaande spelers houden hun poppetje zolang de naam gelijk blijft.</p>
      <div class="rk-tweeluik"><div><textarea id="rk-namen" rows="16" spellcheck="false">${esc(S.inhoud.spelers.map(s => s.naam).join('\n'))}</textarea><button class="rk-knop rk-hoofd" data-act="namenOp">Namen opslaan</button></div>
      <div class="rk-spelerlijst">${S.inhoud.spelers.map(s => `<div>${S.avatar(s, 'rk-middel')}<b>${esc(s.naam)}</b>${bestand('fotoOp', s.id, s.foto ? 'Andere foto' : 'Foto kiezen', 'image/*')}${s.foto ? `<button class="rk-klein" data-act="fotoWeg" data-w="${esc(s.id)}">Weghalen</button>` : ''}</div>`).join('') || '<p>Nog geen spelers.</p>'}</div></div>`,
    teams: () => `<h2>Teams</h2><p>Wie in welk team zit, loot je op de avond zelf. Hier stel je de teams en hun voetballer in.</p><div class="rk-teamlijst">${S.inhoud.teams.map(t => `<div style="--kleur:${S.kleurOk(t.kleur)}">${S.pop(t)}
      <label>Teamnaam<input data-change="teamVeld" data-w="${esc(t.id)}|naam" value="${esc(t.naam)}" maxlength="30"></label><label>Voetballer<input data-change="teamVeld" data-w="${esc(t.id)}|pion" value="${esc(t.pion)}" maxlength="20"></label>
      <label>Kleur<input type="color" data-change="teamVeld" data-w="${esc(t.id)}|kleur" value="${S.kleurOk(t.kleur)}"></label><label>Inhaalactie<select data-change="teamVeld" data-w="${esc(t.id)}|stijl">${Object.entries(STIJL).map(([k, v]) => `<option value="${k}" ${t.stijl === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <div class="rk-rij">${bestand('figuurOp', t.id, 'Eigen figuur', 'image/*')}${t.figuur ? `<button class="rk-klein" data-act="figuurWeg" data-w="${esc(t.id)}">Figuur weghalen</button>` : ''}${S.inhoud.teams.length > 2 ? `<button class="rk-klein" data-act="teamWeg" data-w="${esc(t.id)}">Team weghalen</button>` : ''}</div></div>`).join('')}</div>
      ${S.inhoud.teams.length < 6 ? '<button class="rk-knop" data-act="teamBij">Team toevoegen</button>' : ''}`,
    geluid: () => `<h2>Geluid en muziek</h2>${S.MUZIEK.map(k => `<div class="rk-muziek"><h3>${SOORT[k][0]}</h3><p>${SOORT[k][1]} Meerdere nummers spelen om de beurt.</p>
      ${S.inhoud.muziek[k].map(m => `<div class="rk-nummer"><b>${esc(m.naam)}</b><label>Begin<input data-change="mVeld" data-w="${k}|${esc(m.id)}|begin" value="${klok(m.begin)}" size="5"></label><label>Speelduur<input data-change="mVeld" data-w="${k}|${esc(m.id)}|duur" value="${m.duur ? klok(m.duur) : ''}" placeholder="heel" size="5"></label><button class="rk-klein" data-act="mSpeel" data-w="${k}|${esc(m.id)}">Afspelen</button><button class="rk-klein" data-act="mWeg" data-w="${k}|${esc(m.id)}">Weghalen</button></div>`).join('') || '<p class="rk-hint">Nog geen eigen muziek. Je hoort nu het ingebouwde deuntje.</p>'}
      <div class="rk-rij">${bestand('mOp', k, 'Nummers toevoegen', 'audio/*', true)}<button class="rk-klein" data-act="mSpeel" data-w="${k}|">Volgende laten horen</button></div></div>`).join('')}
      <button class="rk-knop" data-act="mStop">Muziek stoppen</button><h3>Geluidseffecten</h3><div class="rk-rij">${Object.keys(S.geluid.effect).map(e => `<button class="rk-klein" data-act="effect" data-w="${e}">${e}</button>`).join('')}</div>`,
    spel: () => `<h2>Instellingen</h2><label>Titel<input data-change="titel" value="${esc(S.inhoud.titel)}" maxlength="40"></label>
      <label class="rk-vink"><input type="checkbox" data-change="familie" ${S.familie() ? 'checked' : ''}> Family friendly: geen drank, maar opdrachten en kniebuigingen. Dit kan ook tijdens het spel.</label>
      <label>Pincode voor jouw telefoon als spelleider<input data-change="pin" value="${esc(S.inhoud.instellingen.pin)}" inputmode="numeric" maxlength="8"></label><p class="rk-hint">Vul deze in op je telefoon bij "Ik ben de spelleider". Doe dat voordat de tv aangaat.</p>
      <h3>Voortgang</h3><p>Wist de punten, adtjes en gespeelde rondes. Teams, telefoons en alles wat je hebt voorbereid blijven staan.</p><button class="rk-knop" data-act="wisVoortgang">Voortgang wissen</button>
      <h3>Spelvarianten</h3><p>Elke variant heeft eigen spelers, vragen, muziek en stand.</p>${S.test ? '<p class="rk-let">Stop eerst de testmodus om van variant te wisselen.</p>' : `${S.varianten().map(v => `<div class="rk-variant">${v.id === S.variant ? `<label>Naam van deze variant<input data-change="variantNaam" value="${esc(v.naam)}" maxlength="50"></label><b>Nu open</b>` : `<b>${esc(v.naam)}</b><button class="rk-klein" data-act="variant" data-w="${esc(v.id)}">Openen</button>`}</div>`).join('')}<button class="rk-knop" data-act="variantBij">Nieuwe variant</button>`}`,
    backup: () => S.test ? '<h2>Back-up</h2><p class="rk-let">Stop eerst de testmodus.</p>' : `<h2>Back-up</h2><p>In één bestand: spelers, poppetjes, teams, vragen, instellingen en muziek. De punten gaan niet mee.</p><button class="rk-knop rk-hoofd" data-act="backupMaak">Back-up downloaden</button>
      <h3>Terugzetten</h3><p>Een back-up komt terug als nieuwe variant. Er wordt dus nooit iets overschreven.</p>${bestand('backupTerug', '', 'Back-up kiezen', '.json,application/json')}
      <h3>Voorbereiden voor een nieuwe groep</h3><p>Haalt alle poppetjes, figuren en muziek uit deze variant. Vragen, namen en teams blijven staan, ook de muziek bij de vragen van ronde 3.</p><button class="rk-knop" data-act="nieuweGroep">Poppetjes en muziek weghalen</button>`
  };
  for (const l of S.LIJSTEN) P[l] = () => `<h2>${esc(S.onderdeel(l).naam)}</h2><p>Eén regel per item: <code>${HULP[l]}</code></p>${TIP[l] ? `<p>${TIP[l]}</p>` : ''}<div id="rk-controle">${controle(l)}</div>
    ${openLijst === l ? `<textarea class="rk-lijst" rows="18" spellcheck="false" data-input="lijst" data-w="${l}">${esc(S.inhoud.lijsten[l])}</textarea><button class="rk-knop" data-act="lijstDicht">Lijst dichtdoen</button>` : `<div class="rk-gesloten"><p>De lijst is dicht, zodat niemand meekijkt.</p><button class="rk-knop" data-act="lijstOpen" data-w="${l}">Lijst openen</button></div>`}
    <h3>Niet herhalen</h3><p>${l === 'finale' ? `Al gebruikt: ${[1, 2, 3].map(n => S.inhoud.gespeeld['finale' + n] || 0).reduce((a, b) => a + b)} vragen.` : `Een nieuw spel gaat verder bij regel ${(S.inhoud.gespeeld[l] || 0) + 1}.`}</p><button class="rk-knop" data-act="vanVoren" data-w="${l}">Weer bij regel 1 beginnen</button>`;

  /* Ronde 3: per vraag een eigen nummer. */
  const mqStand = () => { const n = S.muziekKlaar().length, z = S.muziekKlaar().filter(m => !m.audio).length, half = S.inhoud.muziekvragen.length - n; return `<p class="${n < 10 ? 'rk-let' : 'rk-ok'}"><b>${n}</b> ${n === 1 ? 'vraag is' : 'vragen zijn'} klaar. ${n < 10 ? 'De ronde heeft er 10 nodig.' : 'Dat is genoeg.'}</p>${z ? `<p class="rk-let">Bij ${z} van deze vragen staat nog geen muziek.</p>` : ''}${half ? `<p class="rk-let">${half} ${half === 1 ? 'vraag mist' : 'vragen missen'} nog tekst of een goed antwoord en ${half === 1 ? 'doet' : 'doen'} niet mee.</p>` : ''}`; };
  const mqVeld = (m, veld, label, plek) => `<label>${label}<input data-input="mqTekst" data-w="${esc(m.id)}|${veld}" value="${esc(veld.startsWith('fout') ? m.fout[veld.slice(4)] : m[veld])}" placeholder="${plek || ''}" maxlength="300"></label>`;
  const mqMist = () => S.muziekKlaargezet().filter(m => !mq(m.id));
  P.muziek = () => `<h2>Voetbalmuziek</h2><p>Kies je nummers: per bestand komt er een vraag bij. Vul daarna de vraag en de antwoorden in. Alles wordt meteen bewaard.</p><div id="rk-mqstand">${mqStand()}</div>
    ${openLijst !== 'muziek' ? '<div class="rk-gesloten"><p>De vragen zijn dicht, zodat niemand meekijkt.</p><button class="rk-knop" data-act="lijstOpen" data-w="muziek">Vragen openen</button></div>' : `<div class="rk-mqlijst">${S.inhoud.muziekvragen.map((m, i, a) => `<div class="rk-mq"><header><b>${i + 1}</b><span>${m.audio ? esc(m.audio.naam) : 'Nog geen muziek'}</span>
      ${m.audio ? `<label>Begin<input data-change="mqTijd" data-w="${esc(m.id)}|begin" value="${klok(m.audio.begin)}" size="5"></label><label>Speelduur<input data-change="mqTijd" data-w="${esc(m.id)}|duur" value="${m.audio.duur ? klok(m.audio.duur) : ''}" placeholder="heel" size="5"></label><button class="rk-klein" data-act="mqSpeel" data-w="${esc(m.id)}">Afspelen</button>` : ''}${bestand('mqAudio', m.id, m.audio ? 'Ander bestand' : 'Muziek kiezen', 'audio/*')}
      <button class="rk-klein" data-act="mqSchuif" data-w="${esc(m.id)}|-1" ${i ? '' : 'disabled'} aria-label="Vraag ${i + 1} omhoog">↑</button><button class="rk-klein" data-act="mqSchuif" data-w="${esc(m.id)}|1" ${i < a.length - 1 ? '' : 'disabled'} aria-label="Vraag ${i + 1} omlaag">↓</button><button class="rk-klein" data-act="mqWeg" data-w="${esc(m.id)}">Weghalen</button></header>
      <div class="rk-mqsoort" role="group" aria-label="Soort vraag ${i + 1}">${[[0, 'Meerkeuze'], [1, 'Open vraag (typen)']].map(([o, t]) => `<button class="rk-klein" data-act="mqSoort" data-w="${esc(m.id)}|${o}" aria-pressed="${!!o === !!m.open}">${t}</button>`).join('')}</div>
      ${mqVeld(m, 'vraag', 'Vraag', 'Bijvoorbeeld: Van welk WK is dit nummer?')}<div class="rk-mqantw">${mqVeld(m, 'goed', 'Goed antwoord')}${m.open ? '<p class="rk-mqopen">De teams typen zelf een antwoord. Daarna kun jij elk antwoord nog goedkeuren of afkeuren.</p>' : [0, 1, 2].map(x => mqVeld(m, 'fout' + x, 'Fout antwoord ' + (x + 1))).join('')}</div></div>`).join('') || '<p>Nog geen vragen.</p>'}</div>
    <div class="rk-rij">${bestand('mqBij', '', 'Nummers toevoegen', 'audio/*', true)}<button class="rk-klein" data-act="mqLeeg">Vraag zonder muziek toevoegen</button>${mqMist().length ? `<button class="rk-klein" data-act="mqKlaar">Klaargezette vragen toevoegen (${mqMist().length})</button>` : ''}<button class="rk-klein" data-act="mStop">Muziek stoppen</button><button class="rk-klein" data-act="lijstDicht">Vragen dichtdoen</button></div>
    <p class="rk-hint">Bij een open vraag maken hoofdletters en accenten niet uit. Zet andere goede schrijfwijzen achter het goede antwoord met een puntkomma. Vul je bij meerkeuze geen foute antwoorden in, dan wordt het ook een open vraag.</p>`}
    <h3>Niet herhalen</h3><p>Een nieuw spel gaat verder bij vraag ${S.muziekKlaar().length ? (S.inhoud.gespeeld.muziek || 0) % S.muziekKlaar().length + 1 : 1}.</p><button class="rk-knop" data-act="vanVoren" data-w="muziek">Weer bij vraag 1 beginnen</button>`;
  const mq = id => S.inhoud.muziekvragen.find(m => m.id === id);
  const bewaarAudio = async f => { const id = S.uid() + S.uid(); await S.media.zet(id, new Blob([f], { type: f.type })); return { id, naam: f.name.replace(/\.[^.]+$/, ''), begin: 0, duur: 0 }; };

  const nummer = w => { const [k, id, veld] = w.split('|'); return { k, veld, m: S.inhoud.muziek[k].find(x => x.id === id) }; };
  const beeld = async (el, max, zet) => {
    const f = el.files[0]; if (!f) return;
    if (S.test) return S.melding('In de testmodus kun je geen foto\'s toevoegen.');
    try { const id = S.uid() + S.uid(); await S.media.zet(id, await S.verklein(f, max)); const oud = zet(id); S.bewaarInhoud(); await S.media.weg(oud); S.teken(); }
    catch (e) { S.melding(e.message || 'Deze foto kan ik niet openen.', 'fout'); }
  };

  S.schermen.voorbereiden = {
    naam: 'voorbereiden',
    render: () => `<section class="rk-voor"><nav class="rk-tabs">${TABS.map(([k, n]) => `<button data-act="tab" data-w="${k}" class="${tab() === k ? 'rk-actief' : ''}">${n}</button>`).join('')}<button data-act="ga" data-w="start">Klaar <kbd>Esc</kbd></button></nav><div class="rk-tabinhoud">${S.test ? '<p class="rk-let"><b>Je zit in de testmodus.</b> Wat je hier verandert, wordt niet bewaard. Stop eerst de testmodus.</p>' : ''}${P[tab()]()}</div></section>`,
    weg: () => { openLijst = null; S.muziek.stop(300); },
    toets: e => { if (e.key === 'Escape') { S.ga('start'); return true; } },
    leider: () => ({ kop: 'Voorbereiden' }),
    act: {
      tab: w => { openLijst = null; S.args().tab = w; S.bewaar(); S.teken(); },
      namenOp: async () => {
        const namen = [...new Set(document.getElementById('rk-namen').value.split('\n').map(n => n.trim()).filter(Boolean))];
        const oud = S.inhoud.spelers, weg = oud.filter(s => !namen.includes(s.naam)), nieuw = namen.filter(n => !oud.some(s => s.naam === n));
        // Evenveel weg als erbij op dezelfde plek: dat is hernoemen, dus poppetje en team blijven.
        const hernoem = weg.length === nieuw.length && namen.length === oud.length && namen.every((n, i) => oud[i].naam === n || nieuw.includes(n));
        if (weg.length && !hernoem && !await S.vraag('Spelers weghalen?', `${weg.map(s => s.naam).join(', ')} en hun poppetje verdwijnen uit het spel.`, 'Weghalen')) return;
        S.inhoud.spelers = namen.map((n, i) => oud.find(s => s.naam === n) || (hernoem ? Object.assign(oud[i], { naam: n }) : { id: S.uid(), naam: n, foto: null }));
        if (!hernoem) for (const s of weg) S.verplaats(s.id, null);
        S.bewaarInhoud(); S.bewaar();
        if (!hernoem) for (const s of weg) await S.media.weg(s.foto);
        S.net.herken(); S.teken(); S.melding(`${namen.length} spelers opgeslagen.`);
      },
      fotoOp: (w, el) => beeld(el, 200, id => { const s = S.speler(w), o = s.foto; s.foto = id; return o; }),
      fotoWeg: async w => { const s = S.speler(w), o = s.foto; s.foto = null; S.bewaarInhoud(); await S.media.weg(o); S.teken(); },
      figuurOp: (w, el) => beeld(el, 260, id => { const t = S.team(w), o = t.figuur; t.figuur = id; return o; }),
      figuurWeg: async w => { const t = S.team(w), o = t.figuur; t.figuur = null; S.bewaarInhoud(); await S.media.weg(o); S.teken(); },
      teamVeld: (w, el) => { const [id, v] = w.split('|'), t = S.team(id); t[v] = v === 'kleur' ? S.kleurOk(el.value) : el.value.trim() || t[v]; S.bewaarInhoud(); S.teken(); },
      teamBij: () => { const n = S.inhoud.teams.length + 1; S.inhoud.teams.push({ id: S.uid(), naam: 'Team ' + n, pion: 'Speler ' + n, kleur: ['#e0457b', '#b07cff', '#35d0a5'][n % 3], stijl: 'beuk', figuur: null }); S.bewaarInhoud(); S.teken(); },
      teamWeg: async w => {
        const t = S.team(w); if (!await S.vraag('Team weghalen?', `${t.naam} verdwijnt, met de punten. De spelers gaan terug naar de bank.`, 'Weghalen')) return;
        S.inhoud.teams = S.inhoud.teams.filter(x => x !== t); delete S.stand.verdeling[w]; S.stand.boek = S.stand.boek.filter(e => e.team !== w);
        if (S.stand.ronde) delete S.stand.ronde.adt;
        if (S.stand.ronde && S.stand.ronde.fase === 'adt') S.stand.ronde.fase = 'uitslag';
        S.bewaarInhoud(); S.bewaar(); await S.media.weg(t.figuur); S.teken();
      },
      lijst: (w, el) => { S.inhoud.lijsten[w] = el.value; S.bewaarInhoud(); document.getElementById('rk-controle').innerHTML = controle(w); },
      lijstOpen: w => { openLijst = w; S.teken(); },
      lijstDicht: () => { openLijst = null; S.teken(); },
      vanVoren: w => { S.inhoud.gespeeld[w] = 0; if (w === 'finale') for (const n of [1, 2, 3]) S.inhoud.gespeeld['finale' + n] = 0; S.bewaarInhoud(); S.teken(); },
      mqBij: async (w, el) => {
        if (S.test) return S.melding('In de testmodus kun je geen muziek toevoegen.');
        for (const f of el.files) try { const audio = await bewaarAudio(f); S.inhoud.muziekvragen.push({ id: S.uid(), vraag: '', goed: '', fout: ['', '', ''], audio }); }
        catch (e) { S.melding(`${f.name} kan niet worden opgeslagen.`, 'fout'); }
        S.bewaarInhoud(); S.teken();
      },
      mqAudio: async (w, el) => {
        const f = el.files[0], m = mq(w); if (!f || !m) return;
        if (S.test) return S.melding('In de testmodus kun je geen muziek toevoegen.');
        try { const oud = m.audio; m.audio = await bewaarAudio(f); S.bewaarInhoud(); if (oud) await S.media.weg(oud.id); S.teken(); }
        catch (e) { S.melding(`${f.name} kan niet worden opgeslagen.`, 'fout'); }
      },
      mqLeeg: () => { S.inhoud.muziekvragen.push({ id: S.uid(), vraag: '', goed: '', fout: ['', '', ''], audio: null }); S.bewaarInhoud(); S.teken(); },
      mqKlaar: () => { S.inhoud.muziekvragen.push(...mqMist()); S.bewaarInhoud(); S.teken(); },
      mqSoort: w => { const [id, o] = w.split('|'); mq(id).open = o === '1'; S.bewaarInhoud(); S.teken(); },
      mqTekst: (w, el) => { const [id, veld] = w.split('|'), m = mq(id); if (veld.startsWith('fout')) m.fout[veld.slice(4)] = el.value; else m[veld] = el.value; S.bewaarInhoud(); document.getElementById('rk-mqstand').innerHTML = mqStand(); },
      mqTijd: (w, el) => { const [id, veld] = w.split('|'); mq(id).audio[veld] = seconden(el.value); S.bewaarInhoud(); S.teken(); },
      mqSpeel: async w => { if (!S.geluid.aan) return S.melding('Het geluid staat uit.'); if (await S.muziek.speel('vraag', mq(w).audio) === 0) S.melding('Dit nummer kan niet worden afgespeeld.', 'fout'); },
      mqSchuif: w => { const [id, n] = w.split('|'), l = S.inhoud.muziekvragen, i = l.findIndex(m => m.id === id), j = i + Number(n); if (!l[j]) return; [l[i], l[j]] = [l[j], l[i]]; S.bewaarInhoud(); S.teken(); },
      mqWeg: async w => {
        const m = mq(w); if ((m.vraag || m.audio) && !await S.vraag('Vraag weghalen?', `${m.vraag || m.audio.naam} verdwijnt, met de muziek erbij.`, 'Weghalen')) return;
        S.muziek.stop(0); S.inhoud.muziekvragen = S.inhoud.muziekvragen.filter(x => x !== m); S.bewaarInhoud(); if (m.audio) await S.media.weg(m.audio.id); S.teken();
      },
      mOp: async (k, el) => {
        if (S.test) return S.melding('In de testmodus kun je geen muziek toevoegen.');
        for (const f of el.files) try { const id = S.uid() + S.uid(); await S.media.zet(id, new Blob([f], { type: f.type })); S.inhoud.muziek[k].push({ id, naam: f.name.replace(/\.[^.]+$/, ''), begin: 0, duur: 0 }); }
        catch (e) { S.melding(`${f.name} kan niet worden opgeslagen.`, 'fout'); }
        S.bewaarInhoud(); S.teken();
      },
      mVeld: (w, el) => { const { m, veld } = nummer(w); m[veld] = seconden(el.value); S.bewaarInhoud(); S.teken(); },
      mSpeel: async w => { const { k, m } = nummer(w); if (!S.geluid.aan) return S.melding('Het geluid staat uit.'); if (!await S.muziek.speel(k, m) && m) S.melding('Dit nummer kan niet worden afgespeeld.', 'fout'); },
      mStop: () => S.muziek.stop(300),
      mWeg: async w => { const { k, m } = nummer(w); S.muziek.stop(0); S.inhoud.muziek[k] = S.inhoud.muziek[k].filter(x => x !== m); S.bewaarInhoud(); await S.media.weg(m.id); S.teken(); },
      effect: w => S.geluid.speel(w, w === 'tik' ? 1 : undefined),
      titel: (w, el) => { S.inhoud.titel = el.value.trim() || S.inhoud.titel; S.bewaarInhoud(); },
      familie: (w, el) => { S.inhoud.instellingen.familie = el.checked; S.bewaarInhoud(); S.kop(); },
      pin: (w, el) => { if (/^\d{4,8}$/.test(el.value)) { S.inhoud.instellingen.pin = el.value; S.bewaarInhoud(); } else { el.value = S.inhoud.instellingen.pin; S.melding('Kies een pincode van 4 tot 8 cijfers.'); } },
      wisVoortgang: async () => {
        if (!await S.vraag('Voortgang wissen?', 'Alle punten, adtjes en gespeelde rondes gaan op nul. Dit kan niet ongedaan worden gemaakt.', 'Wissen')) return;
        Object.assign(S.stand, { boek: [], klaar: [], ronde: null, veld: {}, slokken: {}, adt: {} }); S.bewaar(); S.kop(); S.melding('De voortgang is gewist.');
      },
      variantNaam: (w, el) => { S.hernoemVariant(el.value.trim() || 'Spel'); S.teken(); },
      variant: async w => { S.laadVariant(w); await S.media.laadFotos(); S.herstart(); S.melding('Variant geopend.'); },
      variantBij: () => { const n = S.varianten().length + 1; S.maakVariant('Variant ' + n); S.teken(); },
      backupMaak: async () => {
        const b = await S.maakBackup(), a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' }));
        a.href = url; a.download = `${b.naam.replace(/[^\w-]+/g, '-').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      },
      backupTerug: async (w, el) => {
        const f = el.files[0]; if (!f) return;
        try { const id = await S.zetBackupTerug(JSON.parse(await f.text())); S.laadVariant(id); await S.media.laadFotos(); S.herstart(); S.melding('De back-up is teruggezet als nieuwe variant.'); }
        catch (e) { S.melding(e instanceof SyntaxError ? 'Dit bestand is geen back-up.' : e.message, 'fout'); el.value = ''; }
      },
      nieuweGroep: async () => {
        if (!await S.vraag('Poppetjes en muziek weghalen?', 'Alle poppetjes, figuren en muziek van deze variant verdwijnen. De muziek bij de vragen van ronde 3 blijft staan. Maak eerst een back-up als je ze wilt bewaren.', 'Weghalen')) return;
        const weg = S.fotoSleutels(S.inhoud).concat(S.muziekSleutels(S.inhoud));
        S.inhoud.spelers.forEach(s => { s.foto = null; }); S.inhoud.teams.forEach(t => { t.figuur = null; }); S.inhoud.muziek = { goed: [], pech: [], uitleg: [], gelijk: [] };
        S.bewaarInhoud(); for (const id of weg) await S.media.weg(id); S.teken(); S.melding('Klaar voor een nieuwe groep.');
      }
    }
  };
})();
