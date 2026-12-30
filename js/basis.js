/* Gedeeld door het hostscherm en de telefoonpagina. */
(function () {
  'use strict';
  const S = window.SPEL = {};

  S.schermen = {};   // naam -> view-object
  S.vensters = {};
  S.view = null;

  // Unieke namen: dit spel deelt zijn domein met andere spellen.
  S.VOOR = 'rkpq27.';
  S.DB = 'rkavic-pubquiz-2027';
  S.PEER = 'rkavic-pubquiz-2027-';

  S.query = new URLSearchParams(location.search);
  S.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  S.uid = () => Math.random().toString(36).slice(2, 10);
  S.wacht = ms => new Promise(r => setTimeout(r, ms));
  S.klem = (x, a, b) => Math.min(b, Math.max(a, x));
  S.nu = () => performance.timeOrigin + performance.now();
  S.kies = a => a[Math.floor(Math.random() * a.length)];
  S.schud = a => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  S.kleurOk = k => /^#[0-9a-f]{6}$/i.test(k) ? k : '#8899aa';

  // Voor testen: ?peerhost=localhost&peerport=9000&peersecure=0
  S.peerOpties = () => {
    const o = { debug: 0 };
    const h = S.query.get('peerhost');
    if (h) {
      o.host = h;
      o.port = Number(S.query.get('peerport') || 443);
      o.secure = S.query.get('peersecure') !== '0';
      o.path = S.query.get('peerpath') || '/';
      o.config = { iceServers: [] };
    }
    return o;
  };

  // Foto's: sleutel -> data-URL. De host vult dit uit IndexedDB, de telefoon via berichten.
  S.fotos = {};
  /* Een speler als voetbalplaatje */
  S.plaatje = sp => `<span class="rk-poppetje">${S.avatar(sp)}<b>${S.esc(sp.naam)}</b></span>`;
  /* Klein gezicht met tekst erachter, en een rijtje gezichten */
  S.gezicht = (sp, tekst) => `<span class="rk-gezicht">${S.avatar(sp)}<span>${S.esc(sp.naam)}${tekst ? ' ' + S.esc(tekst) : ''}</span></span>`;
  S.gezichten = l => `<div class="rk-minirij">${l.slice(0, 8).map(s => S.avatar(s)).join('')}</div>`;
  S.avatar = (sp, klas) => {
    if (!sp) return '';
    const f = sp.foto && S.fotos[sp.foto];
    const naam = S.esc(sp.naam);
    if (f) return `<span class="rk-ava ${klas || ''}"><img src="${S.esc(f)}" alt="${naam}"></span>`;
    let h = 0;
    for (const c of String(sp.naam)) h = (h * 31 + c.charCodeAt(0)) % 360;
    return `<span class="rk-ava rk-ava-letter ${klas || ''}" style="background:hsl(${h} 55% 38%)">${S.esc(String(sp.naam || '?').trim().charAt(0).toUpperCase())}</span>`;
  };
})();
