// Articulated storybook puppet for the v3 video pages (needs characters.js and storybook.js first).
// Same look as person() in the 'story' style, but hands, feet, hips, head, and mouth can be posed
// every frame, so characters can sit, crouch, reach, carry, march, and change expression.
//   puppet(id, cast, H, { legsFront })  -> SVG markup (legsFront draws legs over the torso, for sitting)
//   pose(id, { drop, lean, tilt, mood, hL, hR, fL, fR, kL, kR })
//     drop: lower the hips (px)       lean: tip the upper body (deg)     tilt: tip the head (deg)
//     mood: -1 sad … 1 smiling        hL/hR, fL/fR: hand / foot targets  kL/kR: knee control points
//   All points are relative to the puppet's feet (0, 0), y up is negative.
const PUP = {};
function puppet(id, c, H, { legsFront = false } = {}) {
  const kid = c.kind === 'child', teen = c.kind === 'teen';
  const r = H * (kid ? 0.115 : teen ? 0.092 : 0.085) * 1.45;
  const legLen = H * (kid ? 0.34 : 0.43) * 0.8;
  const cy = -H + r, tTop = cy + r * 1.12, tBot = -legLen, tw = r * (kid ? 1.8 : 2.1) / 1.3;
  const lw = tw * 0.36, aw = r * 0.46, sh = tTop + r * 0.32, hipX = tw * 0.035 + lw / 2, shX = tw / 2 - r * 0.18;
  const ex = r * 0.38, ey = cy + r * 0.18, my = cy + r * 0.5, q = r * 0.42;
  PUP[id] = { r, legLen, cy, tTop, tBot, tw, lw, sh, hipX, shX, my,
    hand: (k) => [k * (tw / 2 + r * 0.28), tBot + r * 0.1], foot: (k) => [k * (hipX + lw * 0.05), -r * 0.12] };

  let legs = '';
  for (const L of ['L', 'R']) legs += `<path id="${id}-leg${L}" fill="none" stroke="${c.pants}" stroke-width="${n(lw)}" stroke-linecap="round"/>`;
  for (const L of ['L', 'R']) legs += `<ellipse id="${id}-foot${L}" rx="${n(lw * 0.66)}" ry="${n(r * 0.17)}" fill="#3b3330"/>`;

  let up = `<g id="${id}-up"><g id="${id}-hb">${hairBack(c, r, cy)}</g>` + R(-r * 0.22, cy + r * 0.6, r * 0.44, r * 0.7, r * 0.1, c.skin);
  const tb = c.dress ? tBot + legLen * 0.5 : tBot + r * 0.05, fl = c.dress ? tw * 0.16 : 0;
  up += Pa(`M${n(-tw / 2 - fl)} ${n(tb)} L${n(-tw / 2)} ${n(tTop + q)} Q${n(-tw / 2)} ${n(tTop)} ${n(-tw / 2 + q)} ${n(tTop)} L${n(tw / 2 - q)} ${n(tTop)} Q${n(tw / 2)} ${n(tTop)} ${n(tw / 2)} ${n(tTop + q)} L${n(tw / 2 + fl)} ${n(tb)}Z`, c.shirt);
  for (const L of ['L', 'R']) up += `<path id="${id}-arm${L}" fill="none" stroke="${c.shirt}" stroke-width="${n(aw)}" stroke-linecap="round"/><circle id="${id}-hand${L}" r="${n(r * 0.25)}" fill="${c.skin}"/>`;
  up += `<g id="${id}-head">` + C(-r * 0.97, cy + r * 0.1, r * 0.2, c.skin) + C(r * 0.97, cy + r * 0.1, r * 0.2, c.skin) + C(0, cy, r, c.skin) + hairFront(c, r, cy);
  up += [-1, 1].map((d) => `<ellipse cx="${n(d * r * 0.6)}" cy="${n(my - r * 0.02)}" rx="${n(r * 0.16)}" ry="${n(r * 0.1)}" fill="${P.alpen}" opacity=".5"/>`).join('');
  up += '<g class="eyes">' + [-1, 1].map((d) => `<ellipse cx="${n(d * ex)}" cy="${n(ey)}" rx="${n(r * 0.11)}" ry="${n(r * 0.14)}" fill="${INK}"/><circle cx="${n(d * ex + r * 0.035)}" cy="${n(ey - r * 0.05)}" r="${n(r * 0.04)}" fill="#fff"/>`).join('') + '</g>';
  // worried brows (shown only when mood < 0)
  const by = ey - r * 0.3;
  up += `<g id="${id}-brows" opacity="0" fill="none" stroke="${INK}" stroke-width="${n(r * 0.06)}" stroke-linecap="round">${[-1, 1].map((d) => `<path d="M${n(d * (ex + r * 0.15))} ${n(by + r * 0.05)} L${n(d * (ex - r * 0.13))} ${n(by - r * 0.08)}"/>`).join('')}</g>`;
  up += `<path id="${id}-mouth" fill="none" stroke="${INK}" stroke-width="${n(r * 0.07)}" stroke-linecap="round"/>`;
  if (c.glasses) up += glasses(r, ex, ey);
  up += '</g></g>';

  const shadow = `<ellipse cx="0" cy="2" rx="${n(H * 0.2)}" ry="${n(H * 0.03)}" fill="rgba(34,48,43,.12)"/>`;
  return shadow + (legsFront ? up + legs : legs + up);
}

// control point for a limb drawn as one curve: bends outward when the limb is shorter than its rest length
function _bend(a, b, len, k, minBend, down = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const bend = Math.max(minBend, Math.sqrt(Math.max(0, len * len - d * d)) * 0.6);
  let px = -dy / d, py = dx / d;
  if (k * px + down * py < -k * px - down * py) { px = -px; py = -py; }
  return [(a[0] + b[0]) / 2 + px * bend, (a[1] + b[1]) / 2 + py * bend];
}
function pose(id, o = {}) {
  const g = PUP[id], { r, tBot, lw, sh, hipX, shX, cy, my } = g;
  const drop = o.drop || 0, lean = o.lean || 0, a = -lean * Math.PI / 180;
  $(`${id}-up`).setAttribute('transform', `translate(0 ${n(drop)}) rotate(${n(lean)} 0 ${n(tBot)})`);
  const legRest = g.legLen - r * 0.12 - lw * 0.42, armRest = Math.hypot(r * 0.46, tBot + r * 0.1 - sh) * 1.06;
  for (const [L, k] of [['L', -1], ['R', 1]]) {
    // leg: hip -> ankle, shoe at the foot target
    const f = o['f' + L] || g.foot(k), hip = [k * hipX, tBot + drop], an = [f[0], f[1] - lw * 0.42];
    const kn = o['k' + L] || _bend(hip, an, legRest, k, 0);
    $(`${id}-leg${L}`).setAttribute('d', `M${n(hip[0])} ${n(hip[1])} Q${n(kn[0])} ${n(kn[1])} ${n(an[0])} ${n(an[1])}`);
    const ft = $(`${id}-foot${L}`); ft.setAttribute('cx', n(f[0] + k * lw * 0.12)); ft.setAttribute('cy', n(f[1]));
    // arm: targets are given in feet-relative coords, converted into the (dropped, leaned) upper body
    let h = o['h' + L];
    if (h) { const x = h[0], y = h[1] - drop - tBot; h = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) + tBot]; }
    else h = g.hand(k);
    const s = [k * shX, sh], el = _bend(s, h, armRest, k, r * 0.28, 0.4);
    $(`${id}-arm${L}`).setAttribute('d', `M${n(s[0])} ${n(s[1])} Q${n(el[0])} ${n(el[1])} ${n(h[0])} ${n(h[1])}`);
    const hd = $(`${id}-hand${L}`); hd.setAttribute('cx', n(h[0])); hd.setAttribute('cy', n(h[1]));
  }
  const tilt = o.tilt || 0, neck = `rotate(${n(tilt)} 0 ${n(cy + r * 0.95)})`;
  $(`${id}-head`).setAttribute('transform', neck); $(`${id}-hb`).setAttribute('transform', neck);
  const m = o.mood == null ? 1 : o.mood, y0 = my + r * 0.08 * Math.max(0, -m), w = r * (0.22 - 0.04 * Math.max(0, -m));
  $(`${id}-mouth`).setAttribute('d', `M${n(-w)} ${n(y0)} Q0 ${n(y0 + r * 0.22 * m)} ${n(w)} ${n(y0)}`);
  $(`${id}-brows`).setAttribute('opacity', clamp(-m * 1.6).toFixed(2));
}
// a posed puppet placed in a scene; move it by setting the transform on `${id}-pos`
const pp = (id, c, x, y, H, opt) => `<g id="${id}-pos" transform="translate(${x} ${y})"${SH}><g id="${id}" class="pop">${puppet(id, c, H, opt)}</g></g>`;
const at = (id, x, y) => $(`${id}-pos`).setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
const mix = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];
// cross-legged sitting pose (use with legsFront)
function sit(id, extra = {}) {
  const g = PUP[id], { tw, lw, legLen } = g;
  return { drop: legLen - lw * 0.9, kL: [-1.5 * tw, -lw * 1.25], fL: [0.45 * tw, -lw * 0.5], kR: [1.5 * tw, -lw * 1.25], fR: [-0.45 * tw, -lw * 0.5], ...extra };
}
