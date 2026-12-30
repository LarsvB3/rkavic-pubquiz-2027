/* Navigatie, klikken, toetsen, kopbalk, vensters en wat de telefoons te zien krijgen. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc, $ = id => document.getElementById(id);

  /* ---------- Navigatie ---------- */
  S.ga = (naam, args) => {
    if (S.view && S.view.weg) S.view.weg();
    if (!S.schermen[naam]) naam = 'start';
    S.stand.scherm = { naam, args: args || {} };
    S.view = S.schermen[naam];
    S.bewaar();
    if (S.view.begin) S.view.begin(S.stand.scherm.args);
    S.teken();
    window.scrollTo(0, 0);
  };
  S.args = () => S.stand.scherm.args;
  let vorigScherm = '';
  S.teken = () => {
    document.body.className = S.view.poster && S.view.poster() ? 'rk-isposter' : '';
    // Alleen een echt nieuw scherm komt met beweging binnen, niet elke kleine wijziging.
    const r = S.stand.ronde, sleutel = [S.view.naam, S.args().dia, r && S.view.naam === 'ronde' ? r.fase + (r.data && r.data.stap) : ''].join('|');
    $('rk-scherm').classList.toggle('rk-nieuw', sleutel !== vorigScherm); vorigScherm = sleutel;
    $('rk-scherm').innerHTML = S.view.render();
    S.kop();
    if (S.view.na) S.view.na();
    S.ververs();
  };
  /* Alleen opnieuw tekenen als het scherm daar geen last van heeft. */
  S.tekenZacht = () => { if (S.view && S.view.zacht && S.view.zacht()) S.teken(); else S.ververs(); S.vensterVerversen('telefoons'); };
  S.naKoppeling = () => S.tekenZacht();

  /* ---------- Kopbalk met de stand ---------- */
  S.kop = () => {
    if (!S.stand || !S.view) return;
    const el = $('rk-kop'), oud = {};
    el.querySelectorAll('[data-team]').forEach(x => { oud[x.dataset.team] = x.getBoundingClientRect(); });
    const stil = S.view.naam === 'voorbereiden';
    el.innerHTML = `<button class="rk-merk" data-act="naarStart">${S.embleem()}${S.test ? '<i>Testmodus</i>' : ''}</button>
      <div class="rk-standbalk">${stil ? '' : S.rang().map(r => `<span data-team="${esc(r.t.id)}" style="--kleur:${S.kleurOk(r.t.kleur)}"><i>${r.plek}</i>${S.kopje(r.t)}${esc(r.t.pion)}<b>${r.m} m</b></span>`).join('')}</div>
      <nav><button data-act="vTelefoons" title="Telefoons" aria-label="Telefoons">${S.icoon('telefoon')}<b>${S.net.verbonden()}</b><kbd>T</kbd></button><button data-act="vPunten" title="Punten aanpassen" aria-label="Punten aanpassen">${S.icoon('punten')}<kbd>P</kbd></button>
      <button data-act="geluidWissel" title="Geluid ${S.geluid.aan ? 'uitzetten' : 'aanzetten'}" aria-label="Geluid ${S.geluid.aan ? 'uitzetten' : 'aanzetten'}">${S.icoon(S.geluid.aan ? 'geluid' : 'stil')}<kbd>G</kbd></button><button data-act="volledig" title="Volledig scherm" aria-label="Volledig scherm">${S.icoon('scherm')}<kbd>F</kbd></button></nav>`;
    el.querySelectorAll('[data-team]').forEach(x => {
      const o = oud[x.dataset.team]; if (!o) return;
      const dx = o.left - x.getBoundingClientRect().left;
      if (Math.abs(dx) > 4) x.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.9,.2,1)' });
    });
    const st = $('rk-netstatus'); if (st) st.textContent = S.net.tekst();
  };

  let mk;
  S.melding = (t, soort) => {
    const m = $('rk-melding');
    m.textContent = t; m.className = 'rk-melding rk-aan' + (soort === 'fout' ? ' rk-fout' : '');
    clearTimeout(mk); mk = setTimeout(() => { m.className = 'rk-melding'; }, 5000);
  };

  /* ---------- Vensters ---------- */
  let venster = null, antwoord = null;
  const V = S.vensters;
  S.open = naam => { S.dicht(); venster = naam; $('rk-venster').innerHTML = `<div class="rk-paneel" role="dialog" aria-modal="true">${V[naam].render()}</div>`; $('rk-venster').className = 'rk-venster rk-aan'; };
  S.dicht = () => {
    venster = null; $('rk-venster').className = 'rk-venster'; $('rk-venster').innerHTML = '';
    if (antwoord) { const a = antwoord; antwoord = null; a(false); }
  };
  S.vensterVerversen = naam => {
    if (venster !== naam) return;
    const p = $('rk-venster').firstElementChild, y = p.scrollTop;
    p.innerHTML = V[naam].render(); p.scrollTop = y;
  };
  let vraagHtml = '';
  V.vraag = { render: () => vraagHtml, act: { ja: () => { const a = antwoord; antwoord = null; S.dicht(); if (a) a(true); } }, toets: e => { if (e.key === 'Enter') { V.vraag.act.ja(); return true; } } };
  S.vraag = (kop, tekst, ja) => new Promise(ok => {
    vraagHtml = `<h2>${esc(kop)}</h2><p>${esc(tekst)}</p><div class="rk-rij"><button class="rk-knop rk-hoofd" data-act="ja">${esc(ja || 'Ja')} <kbd>Enter</kbd></button><button class="rk-knop" data-act="dicht">Annuleren <kbd>Esc</kbd></button></div>`;
    S.open('vraag'); antwoord = ok;
  });

  V.telefoons = {
    render: () => {
      const st = s => S.net.spelerVerbonden(s.id) ? [2, 'Verbonden'] : Object.values(S.stand.koppel).includes(s.id) ? [1, 'Gekoppeld, niet verbonden'] : [0, 'Geen telefoon'];
      return `<div class="rk-paneelkop"><h2>Telefoons</h2><button class="rk-knop" data-act="dicht">Sluiten <kbd>Esc</kbd></button></div>
        <div class="rk-tweeluik"><div class="rk-qrvak"><div class="rk-qr">${S.net.qr()}</div><p>Spelcode <b class="rk-code">${esc(S.net.code)}</b></p><p>${esc(S.net.tekst())}</p>
        ${S.stand.leiders.length ? '<button class="rk-knop" data-act="losLeiders">Spelleider-telefoon loskoppelen</button>' : '<p class="rk-hint">Jouw eigen telefoon koppel je met de pincode uit Voorbereiden.</p>'}</div>
        <div class="rk-tellijst">${S.inhoud.spelers.map(s => { const [n, t] = st(s); return `<div class="rk-telrij rk-st${n}">${S.avatar(s)}<b>${esc(s.naam)}</b><span>${t}</span>
          ${S.familie() ? '' : `<button class="rk-klein ${S.stand.drinkers[s.id] ? 'rk-actief' : ''}" data-act="drinkWissel" data-w="${esc(s.id)}">${S.stand.drinkers[s.id] === undefined ? 'Drinkt? Onbekend' : S.stand.drinkers[s.id] ? 'Drinkt mee' : 'Drinkt niet'}</button>`}
          <button class="rk-klein" data-act="los" data-w="${esc(s.id)}" ${n ? '' : 'disabled'}>Loskoppelen</button></div>`; }).join('') || '<p>Voeg eerst spelers toe in Voorbereiden.</p>'}</div></div>`;
    },
    act: {
      los: w => S.net.los(w), losLeiders: () => S.net.losLeiders(),
      drinkWissel: w => S.zetDrinker(w, !S.stand.drinkers[w])
    }
  };

  V.punten = {
    render: () => `<div class="rk-paneelkop"><h2>Punten aanpassen</h2><button class="rk-knop" data-act="dicht">Sluiten <kbd>Esc</kbd></button></div>
      ${S.inhoud.teams.map(t => `<div class="rk-puntrij" style="--kleur:${S.kleurOk(t.kleur)}"><b>${esc(t.naam)}</b><span>${S.totaal(t.id)} m</span>${[-5, -1, 1, 5].map(n => `<button class="rk-knop" data-act="pt" data-w="${esc(t.id)}|${n}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`).join('')}</div>`).join('')}
      <h3>Alle wijzigingen</h3><div class="rk-boek">${S.stand.boek.slice().reverse().map(e => { const t = S.team(e.team); return `<div><b style="color:${S.kleurOk(t && t.kleur)}">${esc(t ? t.naam : '?')}</b><span>${e.punten > 0 ? '+' : ''}${e.punten}</span><span>${esc(e.reden)}</span><button class="rk-klein" data-act="ptWeg" data-w="${esc(e.id)}">Weghalen</button></div>`; }).join('') || '<p>Nog geen punten.</p>'}</div>`,
    act: {
      pt: w => { const [t, n] = w.split('|'); S.boek({ team: t, punten: Number(n), reden: 'Met de hand aangepast' }); naPunten(); },
      ptWeg: w => { S.wegBoek(w); naPunten(); }
    }
  };
  function naPunten() { S.vensterVerversen('punten'); if (S.view.naPunten) S.view.naPunten(); }

  /* ---------- Klikken en toetsen ---------- */
  const algemeen = {
    dicht: () => S.dicht(),
    momentDicht: () => S.moment.sluit(),
    naarStart: () => S.ga('start'),
    ga: w => S.ga(w),
    vTelefoons: () => S.open('telefoons'),
    vPunten: () => S.open('punten'),
    geluidWissel: () => { S.geluid.zet(!S.geluid.aan); S.kop(); if (S.view.naam === 'voorbereiden') S.teken(); },
    volledig: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => S.melding('Volledig scherm lukt niet. Probeer F11.')); }
  };
  const zoek = a => (venster && V[venster].act && V[venster].act[a]) || (S.view.act && S.view.act[a]) || algemeen[a];
  const eersteKlik = () => { const nieuw = !S.wakker; S.wakker = true; S.geluid.ontgrendel(); if (nieuw && S.view.naGeluid) S.view.naGeluid(); };

  document.addEventListener('click', e => {
    eersteKlik();
    if (e.target.id === 'rk-venster') return S.dicht();
    const k = e.target.closest('[data-act]');
    if (!k || k.disabled) return;
    const f = zoek(k.dataset.act);
    if (f) { k.blur(); f(k.dataset.w, k, e); }
  });
  for (const soort of ['input', 'change']) document.addEventListener(soort, e => {
    const k = e.target.closest(`[data-${soort}]`);
    if (k && S.view.act[k.dataset[soort]]) S.view.act[k.dataset[soort]](k.dataset.w, k, e);
  });

  S.toets = (key, echt) => {
    const e = echt || { key, preventDefault() {} };
    if (S.moment.bezig()) { if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); S.moment.sluit(); } return; }
    if (venster) {
      if (e.key === 'Escape') return S.dicht();
      if (V[venster].toets && V[venster].toets(e)) e.preventDefault();
      return;
    }
    if (S.view.toets && S.view.toets(e)) return e.preventDefault();
    const a = { t: 'vTelefoons', p: 'vPunten', g: 'geluidWissel', f: 'volledig' }[e.key.toLowerCase()];
    if (a) algemeen[a]();
  };
  document.addEventListener('keydown', e => {
    eersteKlik();
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; }
    S.toets(e.key, e);
  });

  /* ---------- Telefoons ---------- */
  const inTeam = sp => {
    const t = S.teamVan(sp.id);
    return { kop: t ? t.naam : 'Je doet mee!', tekst: t ? 'Kijk naar de tv.' : 'Kijk naar de tv. Straks word je in een team geloot.', blokken: t ? [{ b: 'mensen', mensen: S.leden(t.id).map(S.mens) }] : [] };
  };
  const fotosIn = b => (b.scherm.blokken || []).flatMap(x => (x.mensen || []).concat((x.knoppen || []).map(k => k.sp))).map(m => m && m.foto).filter(Boolean);
  S.telefoonBeeld = c => {
    const b = { t: 'beeld', test: S.test, familie: S.familie(), fotos: [] };
    if (c.leider) {
      b.leider = true;
      const l = (S.view.leider && S.view.leider()) || { kop: 'Bediening' };
      if (S.moment.bezig()) l.tekst = 'Er staat een groot scherm op de tv.';
      b.scherm = { kop: l.kop, tekst: l.tekst, blokken: (l.blokken || []).concat({ b: 'knoppen', knoppen: [{ act: 'toets', w: ' ', label: S.moment.bezig() ? 'Verder' : l.verder || 'Verder', stijl: 'hoofd' }] },
        { b: 'stand', teams: S.rang().map(r => ({ naam: r.t.naam, kleur: r.t.kleur, m: r.m })) }) };
      b.fotos = fotosIn(b);
      return b;
    }
    if (!c.sp) {
      const los = id => Object.values(S.stand.koppel).includes(id);
      b.spelers = S.inhoud.spelers.map(s => ({ id: s.id, naam: s.naam, foto: s.foto, bezet: S.net.spelerVerbonden(s.id) ? 2 : los(s.id) ? 1 : 0 }));
      b.fotos = b.spelers.map(s => s.foto).filter(Boolean);
      return b;
    }
    const s = S.speler(c.sp), t = S.teamVan(s.id);
    b.ik = { id: s.id, naam: s.naam, foto: s.foto, drinkt: S.drinkt(s.id), team: t ? { naam: t.naam, kleur: t.kleur } : null };
    if (!S.familie() && S.stand.drinkers[s.id] === undefined) b.scherm = { drinkvraag: true, kop: 'Drink je vanavond mee?', tekst: 'Zo verdelen we de drinkers eerlijk. Je kunt dit altijd nog veranderen.' };
    else b.scherm = (!S.moment.bezig() && S.view.tel && S.view.tel(s, t)) || inTeam(s);
    b.fotos = [...new Set([s.foto].concat(fotosIn(b)).filter(Boolean))];
    return b;
  };
  S.opTelefoon = (sp, act, w, m) => {
    if (S.moment.bezig()) return;
    if (act === 'buzz') return S.buzz.druk(sp, w);
    if (S.view.opTel) S.view.opTel(sp, act, w, m);
  };
  S.opLeider = (act, w) => {
    if (act === 'toets' && typeof w === 'string') return S.toets(w);
    if (!S.moment.bezig() && S.view.opLeider) S.view.opLeider(act, w);
  };

  /* ---------- Start ---------- */
  S.herstart = () => { if (S.view && S.view.weg) S.view.weg(); S.view = null; S.net.herken(); const s = S.stand.scherm; S.ga(s.naam, s.args); };
  window.addEventListener('DOMContentLoaded', async () => {
    try {
      $('rk-decor').innerHTML = S.decor();
      await S.startOpslag();
      const s = S.stand.scherm;
      S.ga(s.naam, s.args);
      S.net.start();
    } catch (e) {
      $('rk-scherm').innerHTML = `<div class="rk-mid"><h1>Het spel kan niet starten</h1><p>${esc(e.message)}</p></div>`;
      throw e;
    }
  });
})();
