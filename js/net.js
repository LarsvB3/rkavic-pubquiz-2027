/* Host-kant van de telefoonverbinding (PeerJS). */
(function () {
  'use strict';
  const S = window.SPEL;
  const N = S.net = { status: 'start', code: null, lijst: new Map() };  // apparaat-id -> verbinding
  let peer, opnieuw;

  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const nieuweCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');

  N.adres = () => {
    const u = new URL('telefoon.html', location.href);
    u.search = '';
    u.searchParams.set('c', N.code);
    for (const k of ['peerhost', 'peerport', 'peersecure', 'peerpath']) if (S.query.get(k)) u.searchParams.set(k, S.query.get(k));
    return u.href;
  };
  N.qr = () => {
    const q = qrcode(0, 'M');
    q.addData(N.adres());
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 12, scalable: true });
  };
  N.verbonden = () => [...N.lijst.values()].filter(c => c.sp || c.leider).length;
  N.spelerVerbonden = id => [...N.lijst.values()].some(c => c.sp === id);
  N.tekst = () => {
    if (N.status === 'open') { const n = N.verbonden(); return n ? `Klaar voor telefoons · ${n} verbonden` : 'Klaar voor telefoons'; }
    if (N.status === 'bezet') return 'De spelcode is nog bezet. Staat het spel ook in een ander tabblad open?';
    return 'Verbinding maken…';
  };
  const statusNaar = s => { if (N.status !== s) { N.status = s; S.kop && S.kop(); } };

  N.start = () => {
    N.code = S.lees('code', null) || nieuweCode();
    S.schrijf('code', N.code);
    maak();
    setInterval(() => {
      const t = Date.now();
      for (const [d, c] of N.lijst) if (t - c.laatst > 9000) weg(d, c);
      N.stuur(true);
    }, 3000);
  };

  function maak() {
    clearTimeout(opnieuw);
    if (peer) { try { peer.destroy(); } catch (e) { /* al weg */ } }
    const p = peer = new Peer(S.PEER + N.code, S.peerOpties());
    p.on('open', () => statusNaar('open'));
    p.on('connection', bindt);
    p.on('disconnected', () => {      // bestaande telefoons blijven werken; alleen het koppelpunt is weg
      if (p !== peer || p.destroyed) return;
      statusNaar('weg');
      setTimeout(() => { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); }, 2000);
    });
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'unavailable-id') statusNaar('bezet');
      else if (e.type === 'peer-unavailable' || e.type === 'webrtc') return;
      else statusNaar('weg');
      if (p.destroyed || !p.open) { clearTimeout(opnieuw); opnieuw = setTimeout(maak, 2500); }
    });
  }

  function weg(dev, c) {
    if (N.lijst.get(dev) === c) N.lijst.delete(dev);
    try { c.conn.close(); } catch (e) { /* al dicht */ }
    S.kop(); S.vensterVerversen('telefoons');
    S.ververs();
  }

  function bindt(conn) {
    let c = null;
    conn.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'ping') { zend(conn, { t: 'pong', c: m.c, h: S.nu() }); if (c) c.laatst = Date.now(); return; }
      if (m.t === 'hallo' && typeof m.dev === 'string' && m.dev.length > 5) {
        const oud = N.lijst.get(m.dev);
        c = { conn, dev: m.dev, laatst: Date.now(), sp: null, leider: false, vorige: '', fout: 0, slot: 0 };
        N.lijst.set(m.dev, c);
        if (oud && oud.conn !== conn) { try { oud.conn.close(); } catch (e) { /* al dicht */ } }
        N.herken();
        S.kop(); S.vensterVerversen('telefoons'); S.ververs();
        return;
      }
      if (!c || N.lijst.get(c.dev) !== c) return;
      c.laatst = Date.now();
      bericht(c, m);
    });
    conn.on('close', () => { if (c) weg(c.dev, c); });
    conn.on('error', () => { if (c) weg(c.dev, c); });
  }

  /* Leest de koppelingen uit de spelstand; nodig na testmodus, andere variant of loskoppelen. */
  N.herken = () => {
    for (const c of N.lijst.values()) {
      const id = S.stand.koppel[c.dev];
      c.sp = S.speler(id) ? id : null;
      c.leider = S.stand.leiders.includes(c.dev);
      c.vorige = '';
    }
  };

  function bericht(c, m) {
    if (m.t === 'foto') {
      if (typeof m.id === 'string' && Object.hasOwn(S.fotos, m.id)) zend(c.conn, { t: 'foto', id: m.id, data: S.fotos[m.id] });
    } else if (m.t === 'kies') {
      const s = S.speler(m.sp);
      if (!s) return;
      if (N.lijst.size && [...N.lijst.values()].some(x => x !== c && x.sp === s.id))
        return zend(c.conn, { t: 'toast', tekst: `${s.naam} is al verbonden met een andere telefoon. Vraag de spelleider om die los te koppelen.` });
      for (const d of Object.keys(S.stand.koppel)) if (S.stand.koppel[d] === s.id) delete S.stand.koppel[d];
      S.stand.koppel[c.dev] = s.id;
      S.stand.leiders = S.stand.leiders.filter(d => d !== c.dev);
      klaar();
    } else if (m.t === 'leider') {
      if (Date.now() < c.slot) return zend(c.conn, { t: 'toast', tekst: 'Te vaak fout. Wacht een halve minuut.' });
      if (String(m.pin) !== String(S.inhoud.instellingen.pin)) {
        if (++c.fout % 5 === 0) c.slot = Date.now() + 30000;
        return zend(c.conn, { t: 'toast', tekst: 'Die pincode klopt niet.' });
      }
      delete S.stand.koppel[c.dev];
      if (!S.stand.leiders.includes(c.dev)) S.stand.leiders.push(c.dev);
      klaar();
    } else if (m.t === 'uit') {
      delete S.stand.koppel[c.dev];
      S.stand.leiders = S.stand.leiders.filter(d => d !== c.dev);
      klaar();
    } else if (m.t === 'drink' && c.sp) {
      S.zetDrinker(c.sp, !!m.ja);
    } else if (m.t === 'act' && typeof m.act === 'string') {
      if (c.leider) S.opLeider(m.act, m.w);
      else if (c.sp) S.opTelefoon(S.speler(c.sp), m.act, m.w, m);
    }
  }
  function klaar() { N.herken(); S.bewaar(); S.kop(); S.vensterVerversen('telefoons'); S.naKoppeling(); }

  N.los = spId => {
    for (const d of Object.keys(S.stand.koppel)) if (S.stand.koppel[d] === spId) delete S.stand.koppel[d];
    klaar();
  };
  N.losLeiders = () => { S.stand.leiders = []; klaar(); };

  const zend = (conn, m) => { try { if (conn.open) conn.send(m); } catch (e) { /* de volgende ronde komt het goed */ } };

  /* Stuurt iedereen zijn eigen beeld. Zonder 'alles' alleen als er iets veranderd is. */
  N.stuur = alles => {
    for (const c of N.lijst.values()) {
      const b = S.telefoonBeeld(c), json = JSON.stringify(b);
      if (alles || json !== c.vorige) { c.vorige = json; zend(c.conn, b); }
    }
  };
  let gepland;
  S.ververs = () => { if (!gepland) gepland = setTimeout(() => { gepland = 0; N.stuur(false); }, 30); };

  /* ---------- Buzzers ----------
     De telefoon stuurt het tijdstip op de klok van de host. We wachten heel even,
     zodat een snellere druk via een tragere verbinding toch wint. */
  const B = S.buzz = { open: false };
  B.start = (mag, opWinnaar) => { Object.assign(B, { open: true, sinds: S.nu(), mag, opWinnaar, drukken: [], klok: 0 }); S.ververs(); };
  B.stop = () => { clearTimeout(B.klok); B.open = false; B.drukken = []; S.ververs(); };
  B.druk = (sp, tijd) => {
    if (!B.open || !B.mag(sp) || B.drukken.some(d => d.sp.id === sp.id)) return;
    const t = Number(tijd);
    if (t < B.sinds - 300) return;   // hoorde nog bij de vorige vraag
    B.drukken.push({ sp, t: S.klem(Number.isFinite(t) ? t : S.nu(), B.sinds, S.nu()) });
    if (!B.klok) B.klok = setTimeout(() => {
      const d = B.drukken.sort((a, b) => a.t - b.t), f = B.opWinnaar;
      B.open = false; B.klok = 0;
      f(d[0].sp, d);
      S.ververs();
    }, 250);
  };
  B.blok = sp => B.open && B.mag(sp) ? { b: 'buzzer', aan: !B.drukken.some(d => d.sp.id === sp.id) } : null;
})();
