/* Alle tekeningen: de Wolvenpot (naar het clubembleem van RKAVIC), voetballers, iconen, decor en confetti. */
(function () {
  'use strict';
  const S = window.SPEL;
  const Z = '#17120e', O = '#f57519';
  // Breedte 76, hoogte 111; ketting begint bovenaan in het midden (x = 38).
  const WOLVEN = 'M23.6 110.1C22.6 109.6 21.7 108.1 20.8 105.4C20.1 103.1 20.1 102.9 20.1 100.7C20.1 97.0 20.5 95.6 23.1 91.8C24.7 89.5 24.4 88.6 21.5 85.5C18.7 82.4 17.6 80.5 17.1 78.1C16.8 76.3 16.7 76.0 16.1 76.0C15.1 76.0 15.2 78.4 16.2 81.9C16.4 82.5 16.7 83.5 16.9 84.2C17.0 85.0 17.3 86.1 17.5 86.8C18.8 91.2 19.1 93.5 18.9 96.5C18.4 104.3 15.0 108.5 9.8 107.7C6.8 107.2 4.3 103.9 4.3 100.5C4.3 98.4 5.1 97.9 6.5 99.4C7.9 100.8 8.9 101.3 10.1 101.0C11.2 100.7 12.6 99.1 13.0 97.5C13.5 95.6 13.3 89.3 12.5 84.3C12.3 83.3 12.2 82.2 12.1 81.9C12.1 81.6 11.9 80.7 11.8 79.9C11.0 76.0 11.7 72.7 13.7 70.5C14.8 69.4 14.9 69.0 14.5 67.9C14.0 66.5 13.1 60.3 12.7 55.2C12.3 49.6 12.3 49.7 12.3 41.0C12.4 36.3 12.4 31.7 12.5 30.8C12.5 28.9 12.5 28.6 11.7 27.5C10.9 26.2 10.3 24.1 10.5 22.7C10.6 21.3 10.5 20.9 10.2 19.7C9.5 17.7 9.4 16.5 9.6 15.0C9.8 13.6 10.5 13.4 11.2 14.5C12.1 16.1 12.8 16.1 13.0 14.7C13.4 12.8 14.4 12.9 15.0 14.9C15.3 16.1 15.9 17.5 16.5 18.3C16.7 18.7 17.2 19.3 17.4 19.7C20.8 24.5 21.6 25.3 23.6 26.1C25.8 26.9 26.1 27.5 25.1 28.5C24.5 29.2 24.5 29.3 24.8 30.1C25.5 31.9 23.9 32.6 20.9 31.7C19.8 31.4 19.5 32.2 20.3 33.8C20.5 34.2 20.7 34.8 20.9 35.2C21.0 35.6 21.2 36.1 21.4 36.4C21.5 36.6 21.7 37.0 21.8 37.2C22.0 37.6 23.0 39.8 23.4 40.5C23.5 40.8 23.8 41.4 23.9 41.9C24.1 42.4 24.4 43.1 24.5 43.3C24.6 43.5 24.8 44.2 24.9 44.8C25.5 46.8 26.3 47.4 27.4 46.7C28.3 46.1 30.6 43.6 32.0 41.5C32.1 41.3 32.4 40.9 32.6 40.6C32.9 40.3 33.3 39.8 33.6 39.3C33.9 38.9 34.3 38.4 34.5 38.2C34.6 37.9 35.0 37.5 35.2 37.1C35.5 36.7 35.8 36.4 36.2 36.1C37.1 35.6 37.1 35.5 37.1 33.8C37.1 32.1 37.1 32.0 36.2 31.4C33.7 29.6 33.8 27.2 36.2 25.3C37.0 24.8 37.1 24.6 37.1 23.7C37.1 22.8 36.9 22.4 36.2 22.0C33.8 20.5 33.8 17.6 36.1 16.0C37.5 15.1 37.5 14.2 36.3 13.5C34.2 12.5 33.3 10.7 33.9 8.8C34.2 8.0 34.7 7.4 35.9 6.5C37.1 5.7 37.1 5.7 37.1 2.6L37.1 0.0L38.0 0.0L38.9 0.0L38.9 2.8C38.8 5.0 38.8 5.7 38.7 6.1C38.5 6.6 37.8 7.5 37.4 7.8C35.6 8.9 35.2 9.7 35.7 10.9C36.0 11.5 36.3 11.6 37.0 11.6C37.3 11.5 37.9 11.5 38.3 11.4C39.2 11.4 39.6 11.3 40.0 10.6C40.6 9.7 41.6 9.6 41.8 10.5C42.0 11.0 41.0 12.3 39.9 13.2C38.6 14.2 38.4 15.0 39.3 15.7C42.0 17.9 42.1 20.3 39.6 22.0C39.0 22.4 38.8 22.7 38.8 23.6C38.8 24.5 38.9 24.7 39.8 25.5C41.1 26.6 41.4 27.1 41.3 28.4C41.3 29.6 41.1 30.1 40.1 31.0C38.8 32.2 38.8 32.1 38.8 34.1C38.9 35.5 38.9 35.7 39.6 36.1C40.1 36.4 40.5 36.9 41.0 37.6C41.2 37.9 41.6 38.4 41.9 38.9C42.2 39.4 42.7 40.0 42.9 40.4C45.5 44.0 47.8 46.8 48.7 47.0C49.7 47.3 50.4 46.5 51.1 44.3C51.2 43.8 51.5 42.9 51.7 42.4C51.9 41.9 52.1 41.5 52.1 41.4C52.1 41.4 52.4 40.7 54.1 37.4C54.5 36.4 55.0 35.3 55.1 35.0C55.3 34.6 55.5 33.9 55.7 33.5C56.5 32.0 56.1 31.4 54.7 31.8C52.1 32.6 50.6 31.9 51.0 30.1C51.3 29.3 51.2 28.9 50.6 28.5C49.6 27.7 50.1 26.9 52.2 26.1C53.7 25.6 55.0 24.5 56.2 22.9C57.4 21.2 58.2 20.2 59.3 18.7C60.0 17.6 60.8 15.9 61.0 14.7C61.4 13.1 62.4 12.9 62.8 14.3C62.9 14.6 63.0 14.9 63.0 15.1C63.3 15.9 63.9 15.8 64.5 15.0C65.2 13.8 65.5 13.6 66.0 14.0C66.7 14.7 66.5 17.9 65.7 20.0C65.4 20.7 65.4 20.8 65.4 21.4C65.6 23.6 65.6 23.5 65.4 24.7C65.0 26.1 64.8 26.6 64.2 27.5C63.4 28.8 63.5 28.6 63.5 32.7C63.8 45.4 63.7 50.4 63.3 54.9C63.3 55.5 63.1 56.8 63.1 57.8C62.8 60.5 62.7 61.3 62.4 63.0C62.2 63.9 62.0 65.1 61.9 65.8C61.8 66.6 61.6 67.4 61.5 67.7C61.0 68.9 61.0 69.2 62.0 70.3C64.2 72.7 64.9 75.8 64.2 79.7C62.8 87.6 62.2 94.7 62.9 97.4C63.3 99.1 64.6 100.7 65.9 101.0C67.0 101.2 68.1 100.7 69.5 99.3C70.5 98.3 70.9 98.3 71.4 99.0C72.1 100.1 71.5 103.1 70.2 104.9C67.1 109.2 61.3 108.7 58.7 104.0C56.7 100.4 56.3 94.6 57.7 88.8C58.0 87.6 58.3 86.3 58.5 85.8C58.6 85.3 58.9 84.4 59.0 83.7C59.2 83.0 59.5 82.0 59.7 81.4C60.5 78.5 60.6 76.2 59.9 76.0C59.3 75.9 59.1 76.1 58.8 77.6C58.3 80.3 57.0 82.5 54.0 85.8C51.5 88.4 51.3 89.8 52.7 91.9C53.1 92.4 53.4 93.0 53.5 93.1C55.9 95.9 56.4 101.2 54.9 105.7C53.5 109.6 52.1 111.0 50.5 110.1C49.4 109.5 49.4 107.1 50.5 104.3C51.0 103.3 51.4 101.1 51.4 100.1C51.4 98.3 50.1 95.6 49.1 95.6C48.5 95.6 48.5 95.8 48.6 97.6C48.7 102.3 47.1 107.5 44.8 109.3C42.8 111.0 39.9 110.4 39.9 108.3C39.9 107.6 40.1 107.3 41.0 106.0C42.1 104.6 42.8 103.2 43.3 101.4C43.9 99.0 43.9 99.0 44.0 95.3C44.1 89.9 44.6 88.0 46.9 83.5C47.2 82.8 47.8 81.7 48.2 81.0C49.8 77.7 50.2 74.8 49.4 70.8C48.5 66.4 48.6 61.9 49.6 57.9C49.8 57.3 50.0 56.3 50.1 55.8C50.2 55.2 50.5 54.4 50.7 53.9C51.5 51.8 50.9 51.5 49.2 53.1C48.0 54.3 47.5 54.6 47.0 54.6C46.2 54.6 45.0 53.5 43.7 51.5C42.8 50.1 42.7 50.0 42.3 50.0C41.9 50.0 41.7 50.3 41.5 51.4C41.5 51.9 41.4 52.5 41.3 52.7C41.3 52.8 41.2 53.3 41.1 53.7C41.0 55.3 41.0 55.3 38.0 55.3C34.9 55.3 35.1 55.4 34.7 53.2C34.6 52.8 34.4 52.0 34.4 51.5C34.2 49.5 33.6 49.4 32.4 51.2C31.0 53.3 29.7 54.6 28.9 54.6C28.4 54.6 27.8 54.2 26.7 53.1C25.1 51.6 24.5 52.0 25.4 54.1C25.5 54.5 25.8 55.3 25.9 56.0C26.0 56.6 26.2 57.5 26.4 58.1C27.4 61.9 27.5 67.1 26.6 70.7C25.6 74.5 26.0 77.8 27.9 81.3C28.3 82.1 28.8 83.0 28.9 83.3C29.1 83.7 29.3 84.1 29.4 84.3C29.6 84.5 29.8 84.9 29.9 85.2C30.0 85.5 30.2 86.1 30.4 86.5C31.3 88.6 31.9 91.8 31.9 95.2C31.9 100.1 32.8 103.4 34.8 106.1C36.3 108.0 36.4 109.1 35.2 109.8C33.1 111.2 30.4 109.7 28.9 106.4C27.8 103.9 27.1 99.5 27.3 97.3C27.5 95.1 26.7 94.9 25.5 96.7C24.2 98.9 24.2 101.3 25.4 104.6C26.2 106.7 26.4 108.4 26.1 109.2C25.7 110.1 24.6 110.5 23.6 110.1ZM30.2 50.3C31.2 49.3 33.2 46.8 33.5 46.3C34.3 44.5 32.9 43.9 31.8 45.6C31.2 46.5 29.9 47.9 29.1 48.4C28.0 49.2 27.8 49.5 28.2 50.0C28.8 50.8 29.6 50.9 30.2 50.3ZM47.3 50.3C47.9 49.6 47.9 49.3 46.8 48.5C45.8 47.7 44.7 46.6 44.1 45.7C43.3 44.6 42.3 44.4 42.1 45.4C42.0 46.1 42.2 46.3 44.8 49.5C45.9 50.8 46.5 51.0 47.3 50.3ZM41.0 42.6C41.4 42.3 41.2 41.5 40.7 40.9C40.3 40.5 39.6 39.5 39.1 38.7C38.4 37.4 37.5 37.3 36.9 38.4C36.6 39.0 35.7 40.3 35.3 40.8C34.6 41.4 34.4 42.3 34.8 42.6C35.1 42.8 40.8 42.8 41.0 42.6ZM39.3 29.8C40.2 29.4 40.2 27.7 39.4 27.1C39.1 26.9 36.9 26.8 36.5 27.1C35.7 27.5 35.6 29.0 36.3 29.6C36.7 30.0 38.7 30.2 39.3 29.8ZM39.5 20.2C40.2 19.7 40.1 18.2 39.4 17.7C39.0 17.4 36.8 17.4 36.4 17.7C35.7 18.2 35.6 19.6 36.3 20.2C36.6 20.4 39.2 20.4 39.5 20.2Z';

  S.wolven = klas => `<svg class="${klas || ''}" viewBox="0 0 76 112" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${WOLVEN}"/></svg>`;
  S.embleem = klas => `<svg class="rk-embleem ${klas || ''}" viewBox="-5 -5 160 184" role="img" aria-label="Embleem van RKAVIC"><path d="M4 4h142v114q0 17-16 18-34 2-55 30-21-28-55-30-16-1-16-18z" fill="#fff" stroke="#fff" stroke-width="17" stroke-linejoin="round"/>
    <path d="M4 4h142v114q0 17-16 18-34 2-55 30-21-28-55-30-16-1-16-18z" fill="#fff"/><path d="M37 30h76v107q-24 6-38 25-14-19-38-25z" fill="${O}"/>
    <path fill="${Z}" fill-rule="evenodd" transform="translate(37 28)" d="${WOLVEN}"/><path d="M4 4h142v26H4z" fill="${Z}"/><path d="M37 30v108M113 30v108" stroke="${Z}" stroke-width="4"/>
    <path d="M4 4h142v114q0 17-16 18-34 2-55 30-21-28-55-30-16-1-16-18z" fill="none" stroke="${Z}" stroke-width="6" stroke-linejoin="round"/>
    <text x="75" y="25" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="25" letter-spacing="1" fill="#fff">RKAVIC</text></svg>`;

  /* ---------- Voetballers met een groot hoofd; de voeten staan op (0,0), hoogte ongeveer 160 ---------- */
  const NR = { karate: 10, beuk: 3, kopstoot: 23 };
  const HOOFD = {
    karate: `<circle cx="4" cy="-160" r="11" fill="#3a2416"/><path d="M-36-104c-6-34 6-54 36-54s42 20 36 54l-5 10c2-20-2-36-10-42-12 5-32 5-43 0-8 8-11 24-9 42z" fill="#3a2416"/><path d="M-24-146q22-9 46 0" stroke="#6b4426" stroke-width="3" fill="none"/>
      <path d="M-18-126l12 2M18-126l-12 2" stroke="#2b1a10" stroke-width="4.5"/><path d="M-3-117q-7 12-5 15 6 4 12 0" fill="none" stroke="#b06a3e" stroke-width="3"/><path d="M-12-96q12-7 24 0-1 15-12 16-11-1-12-16z" fill="#3a2416"/><path d="M-6-92q6 4 13-1" stroke="#fff" stroke-width="3" fill="none"/>`,
    beuk: `<path d="M-32-108q2 27 32 28 30-1 32-28-4 14-13 13-19-4-38 0-9 1-13-13z" fill="#6d4a35" opacity=".45"/><path d="M-22-145q8-9 20-9" stroke="#fff" stroke-width="5" opacity=".65" fill="none"/>
      <path d="M-21-128l16 6M21-128l-16 6" stroke="#4a2f1f" stroke-width="5.5"/><path d="M-4-115q-4 9-2 12h11" fill="none" stroke="#b06a3e" stroke-width="3"/><path d="M-12-91h24" stroke="#6b2a1c" stroke-width="4"/><path d="M-4-133q4 3 8 0" stroke="#b06a3e" stroke-width="2.5" fill="none"/>`,
    kopstoot: `<path d="M-35-112c-7-30 8-46 35-46s42 16 35 46l-5-6q1-14-7-21l-23 7-23-7q-8 7-7 21z" fill="#171210"/><path d="M-32-108q2 27 32 28 30-1 32-28-5 9-12 9-20-7-40 0-7 0-12-9z" fill="#171210" opacity=".55"/>
      <path d="M-20-124h14M6-128q8-4 15 2" stroke="#171210" stroke-width="5"/><path d="M-2-116q-5 10-3 13h9" fill="none" stroke="#b06a3e" stroke-width="3"/><path d="M-11-94q12 11 23-2z" fill="#fff" stroke="#5b2015" stroke-width="2.5"/>`
  };
  const figuur = S.figuur = t => {
    const f = t.figuur && S.fotos[t.figuur];
    if (f) return `<image href="${S.esc(f)}" x="-75" y="-165" width="150" height="165" preserveAspectRatio="xMidYMax meet"/>`;
    const k = S.kleurOk(t.kleur), h = '#efb68b', tat = t.stijl === 'kopstoot' ? '<path d="M-33-60l5 3M-35-55l6 3M33-60l-5 3M35-55l-6 3" stroke="#27455e" stroke-width="2.5"/>' : '';
    return `<g stroke-linecap="round" stroke-linejoin="round">
      <path d="M-15-34h11v20h-11zM4-34h11v20H4z" fill="${h}"/><path d="M-16-23h13v18h-13zM3-23h13v18H3z" fill="${k}"/><path d="M-16-23h13v4h-13zM3-23h13v4H3z" fill="#fff"/>
      <path d="M-3-8v8h-22q-1-7 9-8zM3-8v8h22q1-7-9-8z" fill="${Z}"/>
      <path d="M-20-54h40l3 24H4l-4-8-4 8h-19z" fill="${Z}"/>
      <path d="M-20-86l-17 22 3 14 9 1 2-10 8-9zM20-86l17 22-3 14-9 1-2-10-8-9z" fill="${h}"/>${tat}
      <path d="M-18-90l-22 21 13 10 13-14zM18-90l22 21-13 10-13-14z" fill="#fff" stroke="${Z}" stroke-width="2"/>
      <path d="M-20-90h40l3 40q-23 6-46 0z" fill="${k}" stroke="${Z}" stroke-width="2.5"/><path d="M8-90h12l3 40q-6 2-12 3z" opacity=".16"/>
      <text y="-56" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="21" fill="${Z}">${NR[t.stijl] || 7}</text>
      <circle cx="-34" cy="-114" r="8" fill="${h}"/><circle cx="34" cy="-114" r="8" fill="#dc9d70"/>
      <path d="M0-155c26 0 35 16 35 39 0 22-13 38-35 38s-35-16-35-38c0-23 9-39 35-39z" fill="${h}" stroke="${Z}" stroke-width="2.5"/><path d="M12-153c18 4 23 18 23 37 0 22-13 38-35 38 22-10 30-40 12-75z" fill="#c9824f" opacity=".35"/>
      <ellipse cx="-13" cy="-115" rx="6.5" ry="7" fill="#fff"/><ellipse cx="13" cy="-115" rx="6.5" ry="7" fill="#fff"/><circle cx="-11.500" cy="-114" r="3.400" fill="${Z}"/><circle cx="14" cy="-114" r="3.400" fill="${Z}"/>
      ${HOOFD[t.stijl] || HOOFD.beuk}</g>`;
  };
  S.pop = (t, klas) => `<svg class="rk-pop ${klas || ''}" viewBox="-60 -176 120 180" role="img" aria-label="${S.esc(t.pion)}"><ellipse rx="36" ry="5" cy="-1" opacity=".28"/>${figuur(t)}</svg>`;
  /* Alleen het hoofd, voor de kopbalk */
  S.kopje = t => `<svg class="rk-kopje" viewBox="-44 -172 88 100" aria-hidden="true">${figuur(t)}</svg>`;

  /* ---------- Iconen ---------- */
  const I = {
    telefoon: '<rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M10.500 18.500h3"/>',
    punten: '<path d="M3 8h8M7 4v8M13 17h8"/><path d="M19 4L5 20"/>',
    geluid: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 8.500q3 3.500 0 7M19 6q5 6 0 12"/>',
    stil: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.500l5 5M22 9.500l-5 5"/>',
    scherm: '<path d="M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5"/>',
    categorie: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 2.500h6v3H9zM8 11l1.500 1.500L12 10M14 11.500h3M8 16l1.500 1.500L12 15M14 16.500h3"/>',
    voetbal: '<circle cx="12" cy="12" r="9.500"/><path d="M12 7.500l4.300 3.100-1.600 5H9.300l-1.600-5zM12 7.500V2.700M16.300 10.600l4.800-1.500M14.700 15.600l2.900 4M9.300 15.600l-2.900 4M7.700 10.600L2.900 9.100"/>',
    muziek: '<path d="M9 18V5l11-2.500V15"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="15" r="3"/>',
    team: '<circle cx="12" cy="7.500" r="3.500"/><path d="M5.500 21q0-7.500 6.500-7.500t6.500 7.500"/><circle cx="4.500" cy="10" r="2"/><circle cx="19.500" cy="10" r="2"/>',
    finale: '<circle cx="12" cy="13.500" r="8"/><path d="M12 13.500l3-4M9.500 2.500h5M12 2.500v3M18.500 6l1.500 1.500"/>',
    klaar: '<path d="M4 12.500l5 5L20 6.500"/>'
  };
  S.icoon = (n, klas) => `<svg class="rk-ico ${klas || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || I.voetbal}</svg>`;
  S.glas = vol => `<svg class="rk-glas ${vol ? 'rk-glasvol' : ''}" viewBox="0 0 40 56" aria-hidden="true">${vol ? '<path d="M7 14h26l-3 38H10z" fill="#ffb21c"/><path d="M24 14h9l-3 38h-8z" fill="#e58a00" opacity=".6"/><path d="M4 14q-2-9 7-8 3-6 10-4 8-2 9 5 8 0 6 8-8 3-10 0-3 7-7 0-8 3-15-1z" fill="#fff"/>' : ''}<path d="M6 12l4 41h20l4-41" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round"/></svg>`;

  /* ---------- Decor: avond op Sportpark Escapade ---------- */
  const bomen = (y, h, n, zaad) => {
    let d = `M-50 ${y + 300}V${y}`, x = -50, r = zaad;
    const b = 1750 / n;
    for (let i = 0; i < n; i++) { r = (r * 73 + 41) % 101; const t = h * (0.55 + r / 220); d += `C${x} ${y - t} ${x + b} ${y - t} ${x + b} ${y}`; x += b; }
    return d + `V${y + 300}Z`;
  };
  const mast = (x, y, h) => `<path d="M${x - 5} ${y}l3-${h}h4l3 ${h}z"/><path d="M${x - 46} ${y - h - 48}h92v52h-92z"/><g fill="#fff3d6">${[0, 1, 2, 3].map(i => [0, 1].map(j => `<circle cx="${x - 33 + i * 22}" cy="${y - h - 34 + j * 23}" r="8"/>`).join('')).join('')}</g>`;
  S.decor = () => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="rk-lucht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f26a0f"/><stop offset=".55" stop-color="#fb8b2c"/><stop offset="1" stop-color="#ffbb60"/></linearGradient><radialGradient id="rk-gloed"><stop offset="0" stop-color="#fff3d6" stop-opacity=".75"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient></defs>
    <path d="M0 0h1600v900H0z" fill="url(#rk-lucht)"/><circle class="rk-alleenposter" cx="1235" cy="430" r="340" fill="#ffd48a"/><circle class="rk-alleenposter" cx="1235" cy="430" r="270" fill="#ffe6b8"/>
    <path d="${bomen(690, 190, 15, 7)}" fill="#e8620c"/><g class="rk-alleenposter"><g fill="#a83c04">${mast(800, 780, 400)}</g><circle cx="800" cy="355" r="170" fill="url(#rk-gloed)"/></g>
    <path class="rk-alleenposter" d="${bomen(770, 150, 21, 23)}" fill="#a83c04"/><path class="rk-alleenposter" d="${bomen(815, 70, 34, 51)}" fill="#5a2006"/>
    <path d="M0 832q800-46 1600 0v68H0z" fill="${Z}"/>
    <g class="rk-alleenposter" fill="${Z}"><path d="M1229.500-20h9.500v130h-9.500z"/><path fill-rule="evenodd" transform="translate(966 100) scale(7.080)" d="${WOLVEN}"/><path d="M930 838q300-40 610 2z"/></g></svg>`;

  /* ---------- Confetti ---------- */
  /* Een glas dat kantelt en leegloopt: het adtje na een gelijkspel. */
  S.adtglas = () => `<svg class="rk-bierglas" viewBox="0 0 200 200" aria-hidden="true"><defs><clipPath id="rk-bierglasvorm"><path d="M58 30h84l-11 140H69z"/></clipPath></defs>
    <g class="rk-bierglaskantel"><g clip-path="url(#rk-bierglasvorm)"><rect x="50" y="22" width="100" height="156" fill="#fff" opacity=".55"/><g class="rk-bierglasbier"><rect x="20" y="52" width="160" height="150" fill="#ffc21a"/><rect x="20" y="36" width="160" height="22" rx="10" fill="#fff"/><circle cx="84" cy="120" r="5" fill="#fff" opacity=".8"/><circle cx="112" cy="96" r="4" fill="#fff" opacity=".8"/><circle cx="100" cy="146" r="6" fill="#fff" opacity=".8"/></g></g>
    <path d="M58 30h84l-11 140H69z" fill="none" stroke="#17120e" stroke-width="8" stroke-linejoin="round"/></g></svg>`;

  S.confetti = (n, kleur) => {
    const k = [kleur || O, '#fff', O, '#ffd21f', Z];
    return `<div class="rk-confetti" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${k[i % k.length]};--d:${(Math.random() * -5).toFixed(2)}s;--t:${(3.200 + Math.random() * 2.800).toFixed(2)}s;--w:${(Math.random() * 16 - 8).toFixed(1)}vw;--r:${Math.round(Math.random() * 900 + 300)}deg"></i>`).join('')}</div>`;
  };
})();
