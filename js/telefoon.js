/* De telefoonpagina: koppelen, tekenen wat de host stuurt, en knoppen terugsturen. */
(function () {
  'use strict';
  const S = window.SPEL, esc = S.esc;
  const el = document.getElementById('rk-tel');
  let dev;
  try {
    dev = localStorage.getItem(S.VOOR + 'apparaat');
    if (!dev) { dev = S.uid() + S.uid(); localStorage.setItem(S.VOOR + 'apparaat', dev); }
  } catch (e) { dev = S.uid() + S.uid(); }

  let code = (S.query.get('c') || '').toUpperCase().replace(/[^A-Z]/g, '');
  let peer, conn, laatst = 0, open = false, beeld = null, html = '', toast = '', toastKlok, pinOpen = false, poging = 0;
  let klok = { rtt: Infinity, verschil: 0, sinds: 0 };
  const gevraagd = new Map();

  /* ---------- Verbinding ---------- */
  function verbind() {
    if (!code) return teken();
    const nr = ++poging;
    open = false; laatst = Date.now();
    if (peer) { try { peer.destroy(); } catch (e) { /* al weg */ } }
    const p = peer = new Peer(S.peerOpties());
    p.on('open', () => {
      if (nr !== poging) return;
      const c = conn = p.connect(S.PEER + code, { reliable: true });
      c.on('open', () => {
        if (nr !== poging) return;
        open = true; laatst = Date.now(); klok = { rtt: Infinity, verschil: 0, sinds: 0 }; gevraagd.clear();
        zend({ t: 'hallo', dev });
        for (let i = 0; i < 4; i++) setTimeout(ping, i * 150);
        teken();
      });
      c.on('data', m => { if (nr === poging) { laatst = Date.now(); ontvang(m); } });
      c.on('close', () => { if (nr === poging) { open = false; laatst = 0; teken(); } });
    });
    p.on('error', () => { if (nr === poging && !open) laatst = Math.min(laatst, Date.now() - 6000); });
    teken();
  }
  const zend = m => { try { if (conn && conn.open) conn.send(m); } catch (e) { /* de bewaker verbindt opnieuw */ } };
  const ping = () => zend({ t: 'ping', c: S.nu() });
  setInterval(() => {
    if (!code) return;
    if (Date.now() - laatst > (open ? 9000 : 8000)) verbind(); else if (open) ping();
  }, 2000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    wakker();
    if (code && Date.now() - laatst > 5000) verbind();
  });

  function ontvang(m) {
    if (m.t === 'pong') {
      const nu = S.nu(), rtt = nu - m.c;
      // De kortste rondreis geeft de beste klok; na een minuut mag een nieuwe meting winnen.
      if (rtt <= klok.rtt || nu - klok.sinds > 60000) klok = { rtt, verschil: m.h + rtt / 2 - nu, sinds: nu };
    } else if (m.t === 'beeld') {
      beeld = m; vraagFotos(); teken();
    } else if (m.t === 'foto') {
      if (typeof m.data === 'string' && m.data.startsWith('data:image/')) { S.fotos[m.id] = m.data; vraagFotos(); teken(); }
    } else if (m.t === 'toast') toon(m.tekst);
  }

  /* Poppetjes één voor één, zodat de berichten klein blijven. */
  function vraagFotos() {
    const id = (beeld.fotos || []).find(f => !S.fotos[f]);
    if (id && Date.now() - (gevraagd.get(id) || 0) > 4000) { gevraagd.set(id, Date.now()); zend({ t: 'foto', id }); }
  }
  function toon(t) { toast = t; clearTimeout(toastKlok); toastKlok = setTimeout(() => { toast = ''; teken(); }, 4500); teken(); }

  /* ---------- Scherm wakker houden ---------- */
  let slot;
  async function wakker() {
    try {
      if ('wakeLock' in navigator && (!slot || slot.released)) slot = await navigator.wakeLock.request('screen');
    } catch (e) { /* mag niet altijd; niet erg */ }
  }

  /* ---------- Tekenen ---------- */
  function blok(b) {
    if (b.b === 'knoppen') return `<div class="rk-t-knoppen ${b.raster ? 'rk-t-raster' : ''}">` + b.knoppen.map(k =>
      `<button class="rk-t-knop ${k.stijl ? 'rk-t-' + esc(k.stijl) : ''}" data-act="stuur" data-a="${esc(k.act)}" data-w="${esc(k.w)}" ${k.uit ? 'disabled' : ''}>${k.sp ? `<span class="rk-t-metgezicht">${S.avatar(k.sp)}<span>${esc(k.label)}</span></span>` : esc(k.label)}</button>`).join('') + '</div>';
    if (b.b === 'teller') return b.rijen.map(r =>
      `<div class="rk-t-teller" style="--kleur:${S.kleurOk(r.kleur)}"><b>${esc(r.label)}</b><small>${esc(r.uitleg)}</small>
        <div><button data-act="stuur" data-a="${esc(b.act)}" data-w="${esc(r.id)}|-1" ${r.min ? '' : 'disabled'} aria-label="Eén minder">−</button><output>${esc(r.n)}</output>
        <button data-act="stuur" data-a="${esc(b.act)}" data-w="${esc(r.id)}|1" ${r.plus ? '' : 'disabled'} aria-label="Eén meer">+</button></div></div>`).join('');
    if (b.b === 'invoer') return `<form class="rk-t-form" data-a="${esc(b.act)}"><input data-k="${esc(b.sleutel)}" name="w" ${b.getal ? 'inputmode="numeric" pattern="[0-9]*"' : ''} maxlength="120" autocomplete="off" placeholder="${esc(b.plek)}" aria-label="${esc(b.plek)}"><button class="rk-t-knop rk-t-hoofd">${esc(b.label || 'Versturen')}</button></form>`;
    if (b.b === 'buzzer') return `<button class="rk-t-buzzer" data-act="buzz" ${b.aan ? '' : 'disabled'}>${b.aan ? 'DRUK!' : 'Gedrukt!'}</button>`;
    if (b.b === 'mensen') return `<div class="rk-t-mensen ${b.groot ? 'rk-t-eengroot' : ''}">${b.mensen.map(s => `<span>${S.avatar(s)}<small>${esc(s.naam)}</small></span>`).join('')}</div>`;
    if (b.b === 'stand') return `<ol class="rk-t-stand">${b.teams.map(t => `<li style="--kleur:${S.kleurOk(t.kleur)}"><b>${esc(t.naam)}</b><span>${esc(t.m)} m</span></li>`).join('')}</ol>`;
    if (b.b === 'geheim') return `<div class="rk-t-geheim"><small>Alleen jij ziet dit</small>${esc(b.tekst)}</div>`;
    return '';
  }

  function maakHtml() {
    const t = toast ? `<div class="rk-t-toast" role="status">${esc(toast)}</div>` : '';
    if (!code) return `<main class="rk-t-mid">${S.embleem()}<h1>Doe mee</h1><p>Scan de QR-code op de tv of vul de spelcode in.</p>
      <form class="rk-t-form" data-code="1"><input name="w" data-k="code" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Spelcode" aria-label="Spelcode"><button class="rk-t-knop rk-t-hoofd">Meedoen</button></form></main>${t}`;
    if (!beeld) return `<main class="rk-t-mid">${S.embleem()}<div class="rk-t-bal">${S.icoon('voetbal')}</div><h1>Verbinden met de tv…</h1><p>Lukt het niet? Kijk of je op dezelfde wifi zit als de laptop.</p></main>${t}`;
    const lijn = open ? '' : '<div class="rk-t-weg">Verbinding kwijt. Ik probeer het opnieuw…</div>';
    const test = beeld.test ? '<div class="rk-t-test">Testmodus</div>' : '';
    if (!beeld.ik && !beeld.leider) return `${lijn}${test}<main><h1>Wie ben jij?</h1>
      <div class="rk-t-namen">${beeld.spelers.map(s => `<button data-act="kies" data-w="${esc(s.id)}" class="${s.bezet ? 'rk-t-bezet' : ''}" ${s.bezet === 2 ? 'disabled' : ''}>${S.avatar(s)}${s.bezet ? '<em>Gekozen</em>' : ''}<span>${esc(s.naam)}</span></button>`).join('') || '<p>Er staan nog geen spelers in het spel.</p>'}</div>
      ${pinOpen ? `<form class="rk-t-form" data-pin="1"><input name="w" data-k="pin" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="Pincode spelleider" aria-label="Pincode spelleider"><button class="rk-t-knop rk-t-hoofd">Inloggen</button></form>`
        : '<button class="rk-t-link" data-act="pin">Ik ben de spelleider</button>'}</main>${t}`;
    const ik = beeld.ik, s = beeld.scherm || {};
    const kop = beeld.leider ? '<header class="rk-t-kop"><b>Spelleider</b><button class="rk-t-link" data-act="uit">Stoppen</button></header>'
      : `<header class="rk-t-kop" style="--kleur:${ik.team ? S.kleurOk(ik.team.kleur) : '#8899aa'}">${S.avatar(ik)}<div><b>${esc(ik.naam)}</b><small>${ik.team ? esc(ik.team.naam) : 'Nog geen team'}</small></div>${S.embleem()}</header>`;
    const drink = ik && !beeld.familie && !s.drinkvraag ? `<button class="rk-t-link" data-act="drink" data-w="${ik.drinkt ? 0 : 1}">${ik.drinkt ? 'Je drinkt mee. Stoppen met drinken?' : 'Je drinkt niet mee. Toch meedoen?'}</button>` : '';
    const vraag = s.drinkvraag ? `<div class="rk-t-knoppen"><button class="rk-t-knop rk-t-hoofd" data-act="drink" data-w="1">Ja, ik drink mee</button><button class="rk-t-knop" data-act="drink" data-w="0">Nee, ik drink niet</button></div>` : '';
    // Niets te doen? Dan je eigen voetbalplaatje, in de kleur van je team.
    const wacht = ik && !s.drinkvraag && (s.blokken || []).every(b => b.b === 'mensen' && !b.groot);
    const kaart = wacht ? `<div class="rk-t-kaart" style="--kleur:${ik.team ? S.kleurOk(ik.team.kleur) : '#ffffff'}">${S.avatar(ik)}<b>${esc(ik.naam)}</b><span>${ik.team ? esc(ik.team.naam) : 'Wacht op de loting'}</span></div>` : '';
    return `${S.wolven('rk-t-achter')}${kop}${lijn}${test}<main>${s.kop ? `<h1>${esc(s.kop)}</h1>` : ''}${s.tekst ? `<p class="rk-t-tekst">${esc(s.tekst)}</p>` : ''}${kaart}${vraag}${(s.blokken || []).map(blok).join('')}</main>${drink}${t}`;
  }

  /* Alleen opnieuw tekenen als er echt iets verandert; wat je typt blijft staan. */
  function teken() {
    const nieuw = maakHtml();
    if (nieuw === html) return;
    const oud = {}, f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    el.querySelectorAll('input[data-k]').forEach(i => { oud[i.dataset.k] = i.value; });
    html = nieuw; el.innerHTML = nieuw;
    el.querySelectorAll('input[data-k]').forEach(i => { if (oud[i.dataset.k]) i.value = oud[i.dataset.k]; if (i.dataset.k === f) i.focus(); });
  }

  /* ---------- Bediening ---------- */
  const buzz = () => { zend({ t: 'act', act: 'buzz', w: S.nu() + klok.verschil }); if (navigator.vibrate) navigator.vibrate(60); };
  el.addEventListener('pointerdown', e => {
    const k = e.target.closest('[data-act="buzz"]');
    if (k && !k.disabled) { buzz(); k.disabled = true; }
  });
  el.addEventListener('click', e => {
    wakker();
    const k = e.target.closest('[data-act]');
    if (!k || k.disabled) return;
    const a = k.dataset.act, w = k.dataset.w;
    if (a === 'stuur' && navigator.vibrate) navigator.vibrate(15);
    if (a === 'stuur') zend({ t: 'act', act: k.dataset.a, w });
    else if (a === 'kies') {
      if (!k.classList.contains('rk-t-bezet') || confirm('Deze naam is al gekozen op een andere telefoon. Ben jij dit echt?')) zend({ t: 'kies', sp: w });
    } else if (a === 'drink') zend({ t: 'drink', ja: w === '1' });
    else if (a === 'pin') { pinOpen = true; teken(); }
    else if (a === 'uit') zend({ t: 'uit' });
  });
  el.addEventListener('submit', e => {
    e.preventDefault();
    wakker();
    const f = e.target, w = f.elements.w.value.trim();
    if (!w) return;
    if (f.dataset.code) { code = w.toUpperCase().replace(/[^A-Z]/g, ''); verbind(); }
    else if (f.dataset.pin) { zend({ t: 'leider', pin: w }); f.elements.w.value = ''; }
    else { zend({ t: 'act', act: f.dataset.a, w }); f.elements.w.value = ''; }
  });

  teken();
  verbind();
})();
