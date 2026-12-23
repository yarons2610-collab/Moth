/* The picture at the top: a hawthorn hedge at night, drawn from the character.
   Wyrd grows more canes and longer thorns, the court sets the season, and the moon is as full as Clarity. */
{
const H = 420;
const SEASON = {
  none: { leaves: ['#3c7458', '#548d68', '#2f6049'], leaf: 0.5, haws: 0.55, bloom: 0 },
  spring: { leaves: ['#6fa564', '#8cbb78', '#4f8a56'], leaf: 0.6, haws: 0, bloom: 0.75 },
  summer: { leaves: ['#4c9150', '#6aa857', '#37764a'], leaf: 0.95, haws: 0.25, bloom: 0 },
  autumn: { leaves: ['#c4702f', '#9f4a2b', '#d79c45'], leaf: 0.5, haws: 0.95, bloom: 0, fall: true },
  winter: { leaves: [], leaf: 0, haws: 0.3, bloom: 0, frost: true },
};
const LEAF = 'M0 0C.1-.08.17-.12.2-.29.29-.35.36-.29.4-.2.45-.38.56-.43.64-.36.65-.26.68-.19.73-.15.84-.2.93-.1 1 0 .93.1.84.2.73.15.68.19.65.26.64.36.56.43.45.38.4.2.36.29.29.35.2.29.17.12.1.08 0 0Z';
const f = n => Math.round(n * 10) / 10;

function dice(seed) {
  let a = 7; for (const ch of String(seed)) a = Math.imul(a ^ ch.codePointAt(0), 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* One tapering cane with thorns, leaves, haws and blossom along it. */
function cane(rnd, [x0, y0, x1, y1, x2, y2, x3, y3], width, thorn, look, near) {
  const N = 44, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, y = u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3;
    const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2), dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2), l = Math.hypot(dx, dy) || 1;
    pts.push({ x, y, tx: dx / l, ty: dy / l, w: (width * (1 - t) ** 0.75 + 1.6) / 2 });
  }
  const side = s => pts.map(p => `${f(p.x - p.ty * p.w * s)} ${f(p.y + p.tx * p.w * s)}`);
  const body = `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`;
  let back = '', thorns = '', front = '', s = 1;
  for (let i = 3; i < N; i += 3) {
    const p = pts[i], size = thorn * (0.65 + rnd() * 0.7) * (1 - (i / N) * 0.45); s = -s;
    const nx = -p.ty * s, ny = p.tx * s, bx = p.x + nx * p.w * 0.7, by = p.y + ny * p.w * 0.7, b = size * 0.2;
    thorns += `M${f(bx - p.tx * b)} ${f(by - p.ty * b)}Q${f(bx + nx * size * 0.45 + p.tx * b * 0.4)} ${f(by + ny * size * 0.45 + p.ty * b * 0.4)} ${f(bx + nx * size + p.tx * size * 0.34)} ${f(by + ny * size + p.ty * size * 0.34)}Q${f(bx + nx * size * 0.4 + p.tx * b * 1.5)} ${f(by + ny * size * 0.4 + p.ty * b * 1.5)} ${f(bx + p.tx * b)} ${f(by + p.ty * b)}Z`;
    if (rnd() < look.leaf) {
      const angle = Math.atan2(ny, nx) * 180 / Math.PI + (rnd() - 0.5) * 70, size2 = (near ? 34 : 24) * (0.7 + rnd() * 0.6), c = look.leaves[Math.floor(rnd() * look.leaves.length)];
      back += `<path d="${LEAF}" fill="${c}" transform="translate(${f(bx)} ${f(by)})rotate(${f(angle)})scale(${f(size2)})"/>`;
    }
    if (i > 8 && rnd() < look.haws * 0.5) {
      const n = 2 + Math.floor(rnd() * 3);
      for (let j = 0; j < n; j++) {
        const hx = p.x + (j - (n - 1) / 2) * 13 + (rnd() - 0.5) * 6, hy = p.y + p.w + 15 + rnd() * 12, r = near ? 7.4 : 5.4;
        front += `<path d="M${f(p.x)} ${f(p.y)}Q${f((p.x + hx) / 2)} ${f(hy - 14)} ${f(hx)} ${f(hy - r)}" fill="none" stroke="#16302a" stroke-width="1.6"/><circle cx="${f(hx)}" cy="${f(hy)}" r="${r}" fill="#a5222c"/><circle cx="${f(hx + r * 0.2)}" cy="${f(hy - r * 0.22)}" r="${f(r * 0.72)}" fill="#d9404a"/><circle cx="${f(hx + r * 0.36)}" cy="${f(hy - r * 0.42)}" r="${f(r * 0.2)}" fill="#ffd9d4"/>`;
      }
    }
    if (i > 6 && rnd() < look.bloom * 0.6) {
      const cx = p.x + nx * 10, cy = p.y + ny * 10, r = near ? 7.5 : 5.5, turn = rnd() * 72;
      let petals = '';
      for (let j = 0; j < 5; j++) petals += `<circle cx="${f(cx + Math.cos((turn + j * 72) * Math.PI / 180) * r)}" cy="${f(cy + Math.sin((turn + j * 72) * Math.PI / 180) * r)}" r="${f(r * 0.72)}" fill="${j % 2 ? '#fdf1ee' : '#f6dcdc'}"/>`;
      front += `${petals}<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.42)}" fill="#c86a76"/>`;
    }
  }
  const lit = look.frost ? '#cfe5e4' : '#47786a';
  return `${back}<path d="${thorns}${body}" fill="${near ? '#0a1713' : '#112a24'}"/><path d="M${side(y3 < y0 ? -0.55 : 0.55).slice(1, -3).join('L')}" fill="none" stroke="${lit}" stroke-width="${look.frost ? 3 : 1.6}" stroke-linecap="round" opacity="${look.frost ? 0.9 : 0.75}"/>${front}`;
}

/* A bank of hedge: overlapping rounded clumps along a wandering line. */
function bank(rnd, w, base, wave, clump, color) {
  let d = `M-20 ${H + 10}L-20 ${base}`, x = -20;
  while (x < w + 20) {
    const step = clump * (0.7 + rnd() * 0.7), y = base + Math.sin(x / 130 + base) * wave + (rnd() - 0.5) * wave * 0.6;
    d += `Q${f(x + step * 0.1)} ${f(y - clump * 0.75)} ${f(x + step * 0.55)} ${f(y - clump * 0.55)}T${f(x + step)} ${f(y)}`;
    x += step;
  }
  return `<path d="${d}L${w + 30} ${H + 10}Z" fill="${color}"/>`;
}

function moon(cx, cy, r, clarity) {
  // Lit from the right. The edge of the shadow is half an ellipse whose width follows the lit part.
  const lit = Math.max(0, Math.min(10, clarity)) / 10, k = Math.abs(1 - 2 * lit) * r, sweep = lit > 0.5 ? 1 : 0;
  const shape = lit >= 1 ? `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx - 0.1} ${cy - r}Z` : `M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}A${f(k)} ${r} 0 0 ${sweep} ${cx} ${cy - r}Z`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#2a514b"/>${lit > 0 ? `<path d="${shape}" fill="url(#hedge-moon)"/>` : ''}`;
}

const CAR = `<g class="car"><g class="car-lift"><path d="M194 38L470-34L470 128Z" fill="url(#hedge-beam)"/>
<path d="M4 46C4 35 10 31 24 29L60 24C72 10 86 3 106 3C128 3 140 11 152 25C174 27 190 31 196 39C199 45 198 52 195 55L176 55A18 18 0 0 0 141 55L63 55A18 18 0 0 0 27 55L9 55C5 55 4 51 4 46Z" fill="#d9404a"/>
<path d="M4 46C30 40 120 46 197 43C199 48 198 53 195 55L176 55A18 18 0 0 0 141 55L63 55A18 18 0 0 0 27 55L9 55C5 55 4 51 4 46Z" fill="#96202b"/>
<path d="M69 25C79 13 89 8 103 8L103 25Z" fill="#12302c"/><path d="M108 8C123 8 133 14 142 25L108 25Z" fill="#12302c"/><path d="M118 8.600C126 10 133 14.500 138 20L128 24Z" fill="#4d8577"/>
<path d="M24 30L60 25L152 26C168 27 184 30 192 35" fill="none" stroke="#ffb3ac" stroke-width="1.600" stroke-linecap="round"/><path d="M105 27L103 52M88 33h8" stroke="#6d141d" stroke-width="1.500" fill="none"/>
<path d="M188 34c5 1 8 4 8 7l-9-1z" fill="#fff6dc"/><path d="M5 40l9-2v6l-9 1z" fill="#ff8d82"/>
<circle cx="45" cy="56" r="14.500" fill="#07110e"/><circle cx="45" cy="56" r="7" fill="#b9cbbf"/><circle cx="45" cy="56" r="2.500" fill="#07110e"/>
<circle cx="158.500" cy="56" r="14.500" fill="#07110e"/><circle cx="158.500" cy="56" r="7" fill="#b9cbbf"/><circle cx="158.500" cy="56" r="2.500" fill="#07110e"/></g></g>`;

/* aspect: width over height of the place it is drawn in. */
CTL.hedge = ({ seed, court = '', wyrd = 1, clarity = 7, aspect = 2 }) => {
  const w = Math.round(H * Math.max(1.2, Math.min(8, aspect))), rnd = dice(seed), look = SEASON[court] || SEASON.none;
  const mx = Math.round(w * (aspect > 3 ? 0.8 : 0.6)), my = aspect > 3 ? 122 : 156, thorn = 15 + wyrd * 2.2;
  let stars = '';
  for (let i = 0; i < 26 + w / 40; i++) stars += `<circle cx="${f(rnd() * w)}" cy="${f(rnd() * 210)}" r="${f(0.8 + rnd() * 1.3)}" opacity="${f(0.35 + rnd() * 0.5)}"/>`;
  const canes = [
    [[w + 26, 330, w - 36, 190, w * 0.8 + 40, 24, mx - 190, 52], 17, 1],
    [[-24, 250, 40, 130, 110, 40, Math.min(w * 0.42, 340), 66], 14, 1],
    [[w + 20, 60, w - 70, 96, w - 110, 190, w - 190, 236], 11, 0],
  ];
  for (let i = 0; i < Math.round(wyrd * 0.7); i++) {
    const left = i % 2, x = left ? -20 : w + 20, dir = left ? 1 : -1, reach = 170 + rnd() * 190, y = 120 + rnd() * 160;
    canes.push([[x, y, x + dir * reach * 0.35, y - 90 - rnd() * 60, x + dir * reach * 0.8, y - 70 + rnd() * 50, x + dir * reach, y - 20 + rnd() * 70], 8 + rnd() * 5, 0]);
  }
  let fall = '';
  if (look.fall) for (let i = 0; i < 9; i++) fall += `<path d="${LEAF}" fill="${look.leaves[i % 3]}" transform="translate(${f(w * 0.25 + rnd() * w * 0.65)} ${f(110 + rnd() * 160)})rotate(${f(rnd() * 360)})scale(${f(13 + rnd() * 10)})"/>`;
  if (look.frost) for (let i = 0; i < 34; i++) fall += `<circle cx="${f(rnd() * w)}" cy="${f(rnd() * 300)}" r="${f(1.4 + rnd() * 2)}" fill="#eef6f3" opacity=".8"/>`;
  return `<svg viewBox="0 0 ${w} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
<defs><linearGradient id="hedge-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2b2f"/><stop offset=".72" stop-color="#3f7468"/></linearGradient>
<linearGradient id="hedge-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaea"/><stop offset="1" stop-color="#e3dfc3"/></linearGradient>
<linearGradient id="hedge-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6dc" stop-opacity=".75"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient></defs>
<rect width="${w}" height="${H}" fill="url(#hedge-sky)"/><g fill="#e9f2e4">${stars}</g>
<circle cx="${mx}" cy="${my}" r="108" fill="#e9f2e4" opacity=".07"/>${moon(mx, my, 72, clarity)}
${bank(rnd, w, 286, 16, 60, '#2b5a50')}${bank(rnd, w, 318, 12, 44, '#1d443b')}
${canes.filter(c => !c[2]).map(c => cane(rnd, c[0], c[1], thorn * 0.8, look, false)).join('')}
<g transform="translate(${Math.round(w * (aspect > 3 ? 0.46 : 0.3))} 196)">${CAR}</g>
${canes.filter(c => c[2]).map(c => cane(rnd, c[0], c[1], thorn, look, true)).join('')}${fall}
${bank(rnd, w, 356, 9, 34, '#0f211c')}</svg>`;
};

/* The same moon, small, for the Clarity row. */
CTL.moonIcon = clarity => `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="hedge-moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaea"/><stop offset="1" stop-color="#e3dfc3"/></linearGradient></defs>${moon(24, 24, 22, clarity)}</svg>`;
}
