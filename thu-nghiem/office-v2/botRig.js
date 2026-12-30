// upgraded-bot-rig.js
// Reusable articulated, expressive chibi bot rig for tiraai-office-app (plain Three.js, no React dependency).
// Keeps the current identity: dark hair cap, blue outfit, dark legs, golden crown (CEO / Master bot),
// blue Sims-style plumbob overhead. Adds: canvas-texture animated face (blink, focus, happy ^ ^,
// talking mouth, sleepy - -), pivots at neck, spine, shoulders, elbows, hips, knees, breathing squash.
//
// Usage (works with three r150+):
//   import * as THREE from 'three';
//   import { createUpgradedBot, BOT_STATES } from './upgraded-bot-rig.js';
//   const bot = createUpgradedBot(THREE, { accent: '#2563EB', crown: true });
//   scene.add(bot.root);
//   // every frame (time in seconds, deterministic):
//   bot.update(time, 'typing');   // state: greet | typing | walk | meeting | celebrate | sleep | idle
//
// The rig faces +Z. Feet rest at y = 0. Total height ~ 2.1 units (plumbob ~ 2.75).
// bot.update() is pure in time: same (t, state) always gives the same pose, so frame capture is deterministic.

export const BOT_STATES = ['greet', 'typing', 'walk', 'meeting', 'listen', 'celebrate', 'sleep', 'idle', 'stretch'];
export const BOT_STYLES = ['robot_mini', 'chibi', 'bear', 'vinyl', 'cat_3d'];

// Animated face for the non-chibi styles. Drawn in a 512x384 space.
function drawStyleFace(ctx, W, H, style, expr, blink, mouthOpen, lookX, lookY) {
  ctx.setTransform(W / 512, 0, 0, H / 384, 0, 0);
  ctx.clearRect(0, 0, 512, 384);
  const cx = 256;
  const led = style === 'robot_mini';
  const ink = led ? '#99F6E4' : style === 'vinyl' ? '#1E1B4B' : style === 'bear' ? '#2A1A10' : '#0F172A';
  const ey = (style === 'bear' ? 150 : 175) + lookY * 10;
  const dx = led ? 105 : style === 'vinyl' ? 100 : 92;
  const big = style === 'vinyl' ? 1.45 : 1;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (led) { ctx.shadowColor = '#2DD4BF'; ctx.shadowBlur = 18; }
  ctx.strokeStyle = ink; ctx.fillStyle = ink;
  for (const s of [-1, 1]) {
    const ex = cx + s * dx + lookX * 10;
    ctx.strokeStyle = ink; ctx.fillStyle = ink;
    if (expr === 'happy' || expr === 'celebrate') {
      ctx.lineWidth = led ? 22 : 16;
      ctx.beginPath(); ctx.moveTo(ex - 36, ey + 14); ctx.quadraticCurveTo(ex, ey - 40, ex + 36, ey + 14); ctx.stroke();
    } else if (expr === 'sleep' || blink > 0.5) {
      ctx.lineWidth = led ? 18 : 12;
      ctx.beginPath(); ctx.moveTo(ex - 32, ey + 6); ctx.quadraticCurveTo(ex, ey + 22, ex + 32, ey + 6); ctx.stroke();
    } else {
      const h = (expr === 'focus' ? 0.62 : 1) * (1 - blink * 0.6);
      if (led) {
        ctx.beginPath(); ctx.ellipse(ex, ey, 30, 44 * h, 0, 0, TAU); ctx.fill();
      } else if (style === 'cat_3d') {
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(ex, ey, 42, 48 * h, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#34D399'; ctx.beginPath(); ctx.ellipse(ex, ey, 31, 42 * h, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(ex, ey, 12, 36 * h, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex - 11, ey - 16 * h, 10, 0, TAU); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(ex, ey, 30 * big, 38 * big * h, 0, 0, TAU); ctx.fill();
        if (style === 'vinyl') { ctx.fillStyle = '#6366F1'; ctx.beginPath(); ctx.ellipse(ex, ey + 18 * h, 26, 18 * h, 0, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(ex - 11 * big, ey - 13 * big * h, 11 * big, 0, TAU); ctx.fill();
      }
      if (expr === 'focus') {
        ctx.strokeStyle = ink; ctx.lineWidth = 12;
        ctx.beginPath(); ctx.moveTo(ex + s * 34, ey - 58 * big); ctx.lineTo(ex - s * 30, ey - 40 * big); ctx.stroke();
      }
    }
  }
  ctx.shadowBlur = 0;
  for (const s of [-1, 1]) {
    ctx.fillStyle = led ? 'rgba(94,234,212,0.35)' : 'rgba(244,114,182,0.45)';
    ctx.beginPath(); ctx.ellipse(cx + s * (dx + 62), ey + 70, 30, 16, 0, 0, TAU); ctx.fill();
  }
  const my = style === 'bear' || style === 'cat_3d' ? 300 : 290;
  ctx.strokeStyle = led ? '#5EEAD4' : '#7C2D12'; ctx.fillStyle = led ? '#5EEAD4' : '#9F1239'; ctx.lineWidth = led ? 14 : 10;
  if (style === 'cat_3d') {
    ctx.fillStyle = '#F472B6'; ctx.beginPath(); ctx.moveTo(cx - 18, 250); ctx.lineTo(cx + 18, 250); ctx.lineTo(cx, 272); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,50,0.85)'; ctx.lineWidth = 6;
    for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(cx + s * 80, 285 + k * 14); ctx.lineTo(cx + s * 200, 275 + k * 28); ctx.stroke(); }
    ctx.strokeStyle = '#7C4A2D'; ctx.fillStyle = '#9F1239'; ctx.lineWidth = 9;
  }
  if (expr === 'talk' || expr === 'celebrate') {
    ctx.beginPath(); ctx.ellipse(cx, my, 26, 8 + (expr === 'celebrate' ? 18 : mouthOpen * 18), 0, 0, TAU); ctx.fill();
  } else if (expr === 'sleep' || expr === 'focus') {
    ctx.beginPath(); ctx.moveTo(cx - 16, my); ctx.lineTo(cx + 16, my); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 30, my - 8); ctx.quadraticCurveTo(cx, my + 26, cx + 30, my - 8); ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// Deterministic blink schedule: returns 0 (open) .. 1 (closed)
function blinkAmount(t, times) {
  let m = 0;
  for (const bt of times) {
    const d = t - bt;
    if (d >= 0 && d < 0.16) m = Math.max(m, Math.sin((d / 0.16) * Math.PI));
  }
  return m;
}

function drawFace(ctx, W, H, expr, blink, mouthOpen, lookX, lookY, t) {
  ctx.clearRect(0, 0, W, H);
  const eyeY = H * 0.44;
  const eyeDX = W * 0.19;
  const cx = W / 2;
  const ink = '#1B1B2F';

  // blush
  const blushA = expr === 'sleep' ? 0.55 : expr === 'happy' || expr === 'celebrate' ? 0.5 : 0.32;
  for (const s of [-1, 1]) {
    const g = ctx.createRadialGradient(cx + s * W * 0.31, H * 0.6, 2, cx + s * W * 0.31, H * 0.6, W * 0.085);
    g.addColorStop(0, 'rgba(255,120,140,' + blushA + ')');
    g.addColorStop(1, 'rgba(255,120,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx + s * W * 0.31, H * 0.6, W * 0.085, 0, TAU);
    ctx.fill();
  }

  // brows
  ctx.strokeStyle = '#2A2233';
  ctx.lineWidth = W * 0.018;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const bx = cx + s * eyeDX;
    const by = H * 0.27;
    ctx.beginPath();
    if (expr === 'focus') {
      // inner ends lower = slight furrow
      ctx.moveTo(bx - s * W * 0.07, by - H * 0.025);
      ctx.quadraticCurveTo(bx, by - H * 0.005, bx + s * W * 0.06, by + H * 0.03);
    } else if (expr === 'happy' || expr === 'celebrate') {
      ctx.moveTo(bx - W * 0.065, by + H * 0.005);
      ctx.quadraticCurveTo(bx, by - H * 0.045, bx + W * 0.065, by + H * 0.005);
    } else if (expr === 'sleep') {
      ctx.moveTo(bx - W * 0.06, by + H * 0.02);
      ctx.quadraticCurveTo(bx, by + H * 0.005, bx + W * 0.06, by + H * 0.02);
    } else if (expr === 'talk') {
      const lift = Math.sin(t * 5.0) * H * 0.012;
      ctx.moveTo(bx - W * 0.065, by + lift);
      ctx.quadraticCurveTo(bx, by - H * 0.04 + lift, bx + W * 0.065, by - H * 0.005 + lift);
    } else {
      ctx.moveTo(bx - W * 0.06, by);
      ctx.quadraticCurveTo(bx, by - H * 0.03, bx + W * 0.06, by);
    }
    ctx.stroke();
  }

  // eyes
  for (const s of [-1, 1]) {
    const ex = cx + s * eyeDX;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = W * 0.026;
    if (expr === 'happy' || expr === 'celebrate') {
      // ^ ^ closed happy arcs
      ctx.beginPath();
      ctx.moveTo(ex - W * 0.065, eyeY + H * 0.03);
      ctx.quadraticCurveTo(ex, eyeY - H * 0.075, ex + W * 0.065, eyeY + H * 0.03);
      ctx.stroke();
    } else if (expr === 'sleep') {
      // - - peaceful closed
      ctx.beginPath();
      ctx.moveTo(ex - W * 0.06, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + H * 0.035, ex + W * 0.06, eyeY);
      ctx.stroke();
    } else if (blink > 0.55) {
      ctx.beginPath();
      ctx.moveTo(ex - W * 0.06, eyeY + H * 0.005);
      ctx.quadraticCurveTo(ex, eyeY + H * 0.03, ex + W * 0.06, eyeY + H * 0.005);
      ctx.stroke();
    } else {
      const open = 1 - blink * 1.6;
      const rx = W * (expr === 'focus' ? 0.052 : 0.06);
      const ry = H * (expr === 'focus' ? 0.07 : 0.088) * Math.max(0.12, open);
      // big glossy eye
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, rx, ry, 0, 0, TAU);
      ctx.fillStyle = '#14142B';
      ctx.fill();
      // iris tint
      ctx.save();
      ctx.clip();
      const ig = ctx.createRadialGradient(ex, eyeY + ry * 0.4, 1, ex, eyeY + ry * 0.4, ry);
      ig.addColorStop(0, '#3B5BDB');
      ig.addColorStop(1, 'rgba(59,91,219,0)');
      ctx.fillStyle = ig;
      ctx.fillRect(ex - rx, eyeY - ry, rx * 2, ry * 2);
      ctx.restore();
      // highlights follow gaze a little
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - rx * 0.32 + lookX * rx * 0.5, eyeY - ry * 0.38 + lookY * ry * 0.4, rx * 0.36, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + rx * 0.38 + lookX * rx * 0.5, eyeY + ry * 0.3 + lookY * ry * 0.4, rx * 0.17, 0, TAU);
      ctx.fill();
      if (expr === 'focus') {
        // upper lid line for concentration
        ctx.strokeStyle = ink;
        ctx.lineWidth = W * 0.014;
        ctx.beginPath();
        ctx.moveTo(ex - rx * 1.15, eyeY - ry * 0.75);
        ctx.lineTo(ex + rx * 1.15, eyeY - ry * 0.95);
        ctx.stroke();
      }
    }
  }

  // mouth
  const my = H * 0.7;
  ctx.strokeStyle = '#7A2E3A';
  ctx.fillStyle = '#8E2F3C';
  ctx.lineWidth = W * 0.02;
  if (expr === 'talk') {
    const o = clamp(mouthOpen, 0, 1);
    const mw = W * 0.075;
    const mh = H * (0.018 + 0.075 * o);
    ctx.beginPath();
    ctx.ellipse(cx, my + mh * 0.3, mw, mh, 0, 0, TAU);
    ctx.fill();
    if (o > 0.45) {
      ctx.fillStyle = '#F28B9A';
      ctx.beginPath();
      ctx.ellipse(cx, my + mh * 0.75, mw * 0.55, mh * 0.32, 0, 0, TAU);
      ctx.fill();
    }
  } else if (expr === 'celebrate') {
    // big open joyful mouth
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.09, my - H * 0.01);
    ctx.quadraticCurveTo(cx, my + H * 0.14, cx + W * 0.09, my - H * 0.01);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F28B9A';
    ctx.beginPath();
    ctx.ellipse(cx, my + H * 0.055, W * 0.045, H * 0.022, 0, 0, TAU);
    ctx.fill();
  } else if (expr === 'happy') {
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.075, my - H * 0.01);
    ctx.quadraticCurveTo(cx, my + H * 0.1, cx + W * 0.075, my - H * 0.01);
    ctx.stroke();
  } else if (expr === 'focus') {
    // small concentrated mouth
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.035, my + H * 0.01);
    ctx.quadraticCurveTo(cx, my + H * 0.0, cx + W * 0.035, my + H * 0.01);
    ctx.stroke();
  } else if (expr === 'sleep') {
    ctx.beginPath();
    ctx.ellipse(cx, my + H * 0.01, W * 0.022, H * 0.026, 0, 0, TAU);
    ctx.fillStyle = '#9B4A55';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.05, my);
    ctx.quadraticCurveTo(cx, my + H * 0.055, cx + W * 0.05, my);
    ctx.stroke();
  }
}

export function createUpgradedBot(THREE, opts = {}) {
  const style = BOT_STYLES.includes(opts.style) ? opts.style : 'robot_mini';
  const robot = style === 'robot_mini';
  const accent = opts.accent ?? '#2563EB';
  const hair = opts.hair ?? '#1B2233';
  const skin = opts.skin ?? '#FBD5B5';
  const showCrown = opts.crown ?? true;
  const showPlumbob = opts.plumbob ?? true;

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
  const gloss = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.05, ...o });
  const add = (parent, geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; parent.add(mesh); return mesh;
  };
  const ball = (r, a = 16, b = 12) => new THREE.SphereGeometry(r, a, b);
  const M = {
    skin: mat(skin, { roughness: 0.7 }),
    hair: mat(hair, { roughness: 0.85 }),
    shirt: mat(accent, { roughness: 0.6 }),
    shirtDark: mat(new THREE.Color(accent).multiplyScalar(0.8), { roughness: 0.6 }),
    pants: mat('#1E293B', { roughness: 0.75 }),
    shoe: mat('#F8FAFC', { roughness: 0.5 }),
    collar: mat('#F8FAFC'),
    gold: mat('#F5C542', { metalness: 0.55, roughness: 0.3, emissive: '#7A5A00', emissiveIntensity: 0.25 }),
    gem: mat('#EF4444', { emissive: '#B91C1C', emissiveIntensity: 0.4, roughness: 0.2 }),
  };

  if (robot) {
    M.skin = gloss('#F8FAFC'); M.shirt = gloss('#F8FAFC'); M.shirtDark = gloss('#14B8A6'); M.pants = gloss('#14B8A6'); M.shoe = gloss('#0F766E');
  } else if (style === 'bear') {
    M.skin = mat('#C68A4E', { roughness: 0.85 }); M.shirt = mat('#0F766E'); M.shirtDark = mat('#115E59'); M.pants = mat('#C68A4E'); M.shoe = mat('#F1D3A8');
  } else if (style === 'vinyl') {
    M.skin = gloss('#FFE4D6'); M.hair = gloss('#C4B5FD'); M.shirt = gloss('#4F46E5'); M.shirtDark = gloss('#4338CA'); M.pants = gloss('#FBCFE8'); M.shoe = gloss('#FFFFFF');
  } else if (style === 'cat_3d') {
    M.skin = mat('#FBBF77', { roughness: 0.8 }); M.shirt = mat('#334155'); M.shirtDark = mat('#1E293B'); M.pants = mat('#334155'); M.shoe = mat('#FFF7E6');
  }
  const root = new THREE.Group();
  root.name = 'upgradedBot';
  // whole-body mover (jump, lie down)
  const mover = new THREE.Group();
  root.add(mover);
  // squash & stretch pivot at the feet
  const squash = new THREE.Group();
  mover.add(squash);

  const HIP_Y = 0.56;
  const hips = new THREE.Group();
  hips.position.y = HIP_Y;
  squash.add(hips);

  // legs: hip pivot -> thigh -> knee pivot -> shin + shoe
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, 0, 0);
    hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.16, 6, 12), M.pants);
    thigh.position.y = -0.13;
    thigh.castShadow = true;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.25;
    hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.12, 6, 12), M.pants);
    shin.position.y = -0.1;
    shin.castShadow = true;
    knee.add(shin);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), M.shoe);
    shoe.scale.set(1, 0.62, 1.45);
    shoe.position.set(0, -0.2, 0.04);
    shoe.castShadow = true;
    knee.add(shoe);
    return { hip, knee };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // pelvis
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 14), M.pants);
  pelvis.scale.set(1, 0.62, 0.85);
  pelvis.position.y = -0.02;
  pelvis.castShadow = true;
  hips.add(pelvis);

  // spine pivot
  const spine = new THREE.Group();
  hips.add(spine);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.24, 8, 18), M.shirt);
  torso.position.y = 0.27;
  torso.castShadow = true;
  spine.add(torso);
  // collar + tie
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.03), M.collar);
  collar.position.set(0, 0.47, 0.2);
  collar.rotation.x = -0.4;
  spine.add(collar);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.2, 0.025), M.collar);
  tie.position.set(0, 0.35, 0.245);
  spine.add(tie);
  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), mat('#DBEAFE'));
  tieKnot.position.set(0, 0.455, 0.25);
  spine.add(tieKnot);
  // little chest badge
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), M.gold);
  badge.position.set(-0.12, 0.36, 0.245);
  spine.add(badge);

  if (style !== 'chibi') {
    collar.visible = false; tie.visible = false; tieKnot.visible = false;
  }
  if (robot) {
    torso.scale.set(1.35, 1.05, 1.25);
    pelvis.visible = false;
    add(spine, new THREE.SphereGeometry(0.262, 24, 8, 0, TAU, Math.PI * 0.55, Math.PI * 0.2), M.shirtDark, 0, 0.2, 0, 1.36, 1.2, 1.26);
    badge.material = new THREE.MeshBasicMaterial({ color: accent });
    badge.position.set(0, 0.33, 0.318); badge.scale.setScalar(1.8);
  } else if (style === 'vinyl') {
    const ring = add(spine, new THREE.TorusGeometry(0.2, 0.045, 8, 20), M.pants, 0, 0.5, 0); ring.rotation.x = Math.PI / 2;
    add(spine, new THREE.CircleGeometry(0.07, 5), gloss('#FDE68A'), 0, 0.3, 0.256);
  } else if (style === 'bear' || style === 'cat_3d') {
    add(spine, new THREE.BoxGeometry(0.16, 0.3, 0.03), M.collar, 0, 0.3, 0.245);
    add(spine, new THREE.BoxGeometry(0.06, 0.22, 0.03), mat(style === 'bear' ? '#DC2626' : '#F59E0B'), 0, 0.3, 0.262);
  } else {
    tie.material = mat('#DC2626');
  }
  let tail = null;
  if (style === 'cat_3d') {
    tail = new THREE.Group(); tail.position.set(0, 0.05, -0.2); hips.add(tail);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25, 0.05, -0.25), new THREE.Vector3(0.4, 0.35, -0.3), new THREE.Vector3(0.32, 0.65, -0.25)]);
    add(tail, new THREE.TubeGeometry(curve, 16, 0.06, 8), M.skin, 0, 0, 0);
    add(tail, ball(0.07), M.shoe, 0.32, 0.65, -0.25);
  }

  // arms: shoulder pivot -> upper arm -> elbow pivot -> forearm + hand
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.29, 0.42, 0);
    spine.add(shoulder);
    const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), M.shirtDark);
    shoulder.add(sleeve);
    if (robot) shoulder.position.x = side * 0.38;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(robot ? 0.095 : 0.075, 0.12, 4, 10), robot || style === 'bear' ? M.shirtDark : M.shirt);
    upper.position.y = -0.1;
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.2;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(robot ? 0.09 : 0.068, 0.1, 4, 10), robot ? M.shirtDark : style === 'bear' ? M.skin : M.shirt);
    fore.position.y = -0.08;
    fore.castShadow = true;
    elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(robot ? 0.1 : 0.085, 12, 10), robot ? M.shirtDark : style === 'cat_3d' ? M.shoe : M.skin);
    hand.position.y = -0.19;
    hand.castShadow = true;
    elbow.add(hand);
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // neck pivot + head
  const neck = new THREE.Group();
  neck.position.y = 0.54;
  spine.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.4;
  neck.add(head);
  const HEAD_R = 0.42;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R, 24, 18), M.skin);
  const HS = robot ? [1.22, 1.0, 1.08] : style === 'vinyl' ? [1.18, 1.1, 1.1] : style === 'cat_3d' ? [1.16, 0.98, 1.0] : style === 'bear' ? [1.12, 1.0, 1.0] : [1.04, 0.98, 1];
  skull.scale.set(HS[0], HS[1], HS[2]);
  const hx = HEAD_R * HS[0], hy = HEAD_R * HS[1], hz = HEAD_R * HS[2];
  let antenna = null;
  if (robot) {
    for (const s of [-1, 1]) { const e = add(head, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), M.shirtDark, s * hx, 0, 0); e.rotation.z = Math.PI / 2; }
    antenna = new THREE.Group(); antenna.position.set(0, hy - 0.02, 0); head.add(antenna);
    add(antenna, new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), mat('#94A3B8', { metalness: 0.5 }), 0, 0.09, 0);
    const orb = new THREE.Group(); orb.position.y = 0.3; antenna.add(orb); antenna.userData.orb = orb;
    add(orb, ball(0.085), mat('#5EEAD4', { emissive: '#14B8A6', emissiveIntensity: 1.2 }), 0, 0, 0);
    const halo = add(orb, new THREE.TorusGeometry(0.14, 0.012, 6, 24), new THREE.MeshBasicMaterial({ color: '#99F6E4', transparent: true, opacity: 0.85 }), 0, 0, 0);
    halo.rotation.x = 1.2;
  } else if (style === 'bear') {
    for (const s of [-1, 1]) { add(head, ball(0.15), M.skin, s * 0.32, 0.34, -0.02); add(head, ball(0.09), M.shoe, s * 0.32, 0.34, 0.09, 1, 1, 0.5); }
    add(head, ball(0.17), M.shoe, 0, -0.14, hz - 0.06, 1.2, 0.8, 0.6);
    add(head, ball(0.055), mat('#3B2416', { roughness: 0.3 }), 0, -0.08, hz + 0.04, 1.3, 0.9, 0.8);
  } else if (style === 'cat_3d') {
    for (const s of [-1, 1]) {
      const e = add(head, new THREE.ConeGeometry(0.17, 0.36, 4), M.skin, s * 0.28, 0.42, 0); e.rotation.set(0, Math.PI / 4, -s * 0.3);
      const i = add(head, new THREE.ConeGeometry(0.1, 0.24, 4), mat('#F9A8D4'), s * 0.28, 0.41, 0.07); i.rotation.set(0, Math.PI / 4, -s * 0.3);
    }
  }
  skull.castShadow = true;
  head.add(skull);
  if (style === 'chibi' || style === 'vinyl') {
  // ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), M.skin);
    ear.position.set(s * 0.43, -0.02, 0);
    ear.scale.set(0.6, 1, 0.8);
    head.add(ear);
  }
  // hair cap
  const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R + 0.018, 36, 20, 0, TAU, 0, Math.PI * 0.46), M.hair);
  cap.scale.set(1.04, 1.0, 1.0);
  cap.position.set(0, 0.03, -0.015);
  cap.castShadow = true;
  head.add(cap);
  // back hair down
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R + 0.012, 28, 18, Math.PI, Math.PI, Math.PI * 0.3, Math.PI * 0.5), M.hair);
  backHair.scale.set(1.04, 1.0, 1.0);
  head.add(backHair);
  // fringe / bangs: a few rounded tufts on the forehead
  const bangs = [
    [-0.26, 0.2, 0.31, 0.13, 0.35],
    [-0.1, 0.25, 0.34, 0.14, 0.1],
    [0.08, 0.25, 0.34, 0.14, -0.15],
    [0.25, 0.2, 0.31, 0.13, -0.4],
  ];
  for (const [x, y, z, r, rz] of bangs) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M.hair);
    b.scale.set(1.1, 0.75, 0.55);
    b.position.set(x, y, z);
    b.rotation.z = rz;
    head.add(b);
  }
  // side locks
  for (const s of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 4, 10), M.hair);
    lock.position.set(s * 0.4, 0.02, 0.12);
    lock.rotation.x = 0.2;
    head.add(lock);
  }

  if (style === 'vinyl') {
    for (const c of head.children.slice(1)) { c.position.multiplyScalar(1.12); c.scale.multiplyScalar(1.12); }
    const clip = add(head, new THREE.BoxGeometry(0.18, 0.06, 0.05), gloss('#F472B6'), 0.24, 0.3, 0.4); clip.rotation.z = -0.3;
  }
  }
  // crown
  let crown = null;
  if (showCrown) {
    crown = new THREE.Group();
    // Sit the crown band on top of the hair (hair top ~0.47) so it never sinks into the head.
    crown.position.set(0, hy + 0.08, 0.0);
    if (antenna) antenna.position.z = -0.26;
    crown.rotation.set(0, 0, 0);
    head.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 28, 1, true), M.gold);
    band.material = M.gold.clone();
    band.material.side = THREE.DoubleSide;
    crown.add(band);
    const bandBase = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 8, 28), M.gold);
    bandBase.rotation.x = Math.PI / 2;
    bandBase.position.y = -0.05;
    crown.add(bandBase);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.PI / 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 10), M.gold);
      spike.position.set(Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2);
      crown.add(spike);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), i % 2 ? M.gem : mat('#38BDF8', { emissive: '#0EA5E9', emissiveIntensity: 0.5 }));
      tip.position.set(Math.cos(a) * 0.2, 0.205, Math.sin(a) * 0.2);
      crown.add(tip);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.PI / 2 + Math.PI / 5;
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), i % 2 ? mat('#38BDF8', { emissive: '#0EA5E9', emissiveIntensity: 0.5 }) : M.gem);
      gem.position.set(Math.cos(a) * 0.212, 0.0, Math.sin(a) * 0.212);
      crown.add(gem);
    }
  }

  // face: canvas texture on a sphere patch hugging the front of the head
  const FW = 256, FH = 192;
  const faceCanvas = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(FW, FH) : document.createElement('canvas');
  faceCanvas.width = FW; faceCanvas.height = FH;
  const fctx = faceCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 2;
  const thetaLen = 1.5, phiLen = 1.15;
  const faceGeo = new THREE.SphereGeometry(HEAD_R + 0.012, 24, 16, Math.PI / 2 - thetaLen / 2, thetaLen, Math.PI / 2 - phiLen / 2 + 0.06, phiLen);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, toneMapped: false }));
  face.scale.set(HS[0], HS[1], HS[2]);
  if (robot) {
    const visor = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R + 0.006, 24, 16, Math.PI / 2 - 0.85, 1.7, Math.PI / 2 - 0.6, 1.25), gloss('#0B2530', { roughness: 0.12 }));
    visor.scale.set(HS[0], HS[1], HS[2]); head.add(visor);
    face.scale.multiplyScalar(1.01);
  }
  if (style === 'bear') face.position.y = 0.04;
  if (opts.glasses) {
    const gm = mat(robot ? '#F59E0B' : '#1F2937', { metalness: 0.3 });
    for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.11, 0.014, 6, 20), gm, s * 0.15 * HS[0], 0.02, hz + 0.01);
    add(head, new THREE.BoxGeometry(0.1, 0.018, 0.018), gm, 0, 0.03, hz + 0.03);
  }
  if (opts.headphones) {
    const hm = mat('#1E293B', { roughness: 0.4 });
    add(head, new THREE.TorusGeometry(hx + 0.03, 0.025, 6, 24, Math.PI), hm, 0, 0.02, 0, 1, (hy + 0.04) / (hx + 0.03), 1);
    for (const s of [-1, 1]) { const c = add(head, new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16), mat(accent), s * (hx + 0.05), 0, 0); c.rotation.z = Math.PI / 2; }
  }
  face.renderOrder = 2;
  head.add(face);

  // plumbob
  let plumbob = null;
  if (showPlumbob) {
    plumbob = new THREE.Group();
    // Parented to root (not the head) and placed in world space every update, so it stays
    // upright and gently floats above the bot instead of tipping over with the head.
    plumbob.position.set(0, 2.6, 0);
    root.add(plumbob);
    const pm = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0EA5E9', emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92, flatShading: true });
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 4), pm);
    top.position.y = 0.1;
    top.rotation.y = Math.PI / 4;
    const bot = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), pm);
    bot.position.y = -0.15;
    bot.rotation.x = Math.PI;
    bot.rotation.y = Math.PI / 4;
    plumbob.add(top, bot);
  }

  // hand prop anchor (ticket etc.)
  const handAnchorR = new THREE.Group();
  handAnchorR.position.set(0, -0.2, 0.06);
  armR.elbow.add(handAnchorR);
  const handAnchorL = new THREE.Group();
  handAnchorL.position.set(0, -0.2, 0.06);
  armL.elbow.add(handAnchorL);

  let lastExprKey = '';
  const _headW = new THREE.Vector3();
  const _plumbW = new THREE.Vector3();
  const _rootQ = new THREE.Quaternion();

  function setPose(p) {
    hips.position.y = HIP_Y + (p.hipsY || 0);
    hips.rotation.set(0, p.hipsYaw || 0, p.hipsRoll || 0);
    spine.rotation.set(p.spineX || 0, p.spineY || 0, p.spineZ || 0);
    neck.rotation.set(p.neckX || 0, p.neckY || 0, p.neckZ || 0);
    armL.shoulder.rotation.set(p.lShX || 0, p.lShY || 0, p.lShZ ?? 0.12);
    armR.shoulder.rotation.set(p.rShX || 0, p.rShY || 0, p.rShZ ?? -0.12);
    armL.elbow.rotation.set(p.lElX || 0, 0, p.lElZ || 0);
    armR.elbow.rotation.set(p.rElX || 0, 0, p.rElZ || 0);
    legL.hip.rotation.set(p.lHipX || 0, 0, p.lHipZ || 0);
    legR.hip.rotation.set(p.rHipX || 0, 0, p.rHipZ || 0);
    legL.knee.rotation.x = p.lKneeX || 0;
    legR.knee.rotation.x = p.rKneeX || 0;
    squash.scale.set(p.sqX ?? 1, p.sqY ?? 1, p.sqX ?? 1);
    mover.position.set(p.mvX || 0, p.mvY || 0, p.mvZ || 0);
    mover.rotation.set(p.mvRX || 0, p.mvRY || 0, p.mvRZ || 0);
  }

  // Compute pose for a state at local time lt (seconds since state start) and global time t.
  function poseFor(state, lt, t) {
    const breath = Math.sin(t * 2.2);
    const p = { sqY: 1 + breath * 0.012, sqX: 1 - breath * 0.008 };
    let expr = 'neutral', blink = 0, mouthOpen = 0, lookX = 0, lookY = 0;

    const loopBlink = blinkAmount(t % 3.7, [1.1]);
    if (state === 'idle') {
      blink = loopBlink;
      expr = (t % 9) < 4 ? 'happy' : 'neutral';
      p.neckZ = Math.sin(t * 1.4) * 0.08;
      p.neckY = Math.sin(t * 0.7) * 0.35;
      p.spineZ = Math.sin(t * 1.4 + 0.5) * 0.04;
      p.lShX = Math.sin(t * 2.2) * 0.12; p.rShX = -Math.sin(t * 2.2) * 0.12;
      p.lShZ = -0.12; p.rShZ = 0.12;
      p.hipsY = Math.abs(Math.sin(t * 2.0)) * 0.02;
    } else if (state === 'stretch') {
      expr = 'happy';
      const s = 0.5 + 0.5 * Math.sin(lt * 2.4);
      p.lShZ = -2.5 - s * 0.3; p.rShZ = 2.5 + s * 0.3;
      p.spineX = -0.12 * s; p.neckX = -0.15 * s;
      p.sqY = 1 + s * 0.06; p.sqX = 1 - s * 0.04;
    } else if (state === 'listen') {
      blink = loopBlink; expr = 'neutral';
      p.neckX = Math.max(0, Math.sin(t * 2.2)) * 0.18;
      p.neckY = Math.sin(t * 0.8) * 0.2;
      p.lShX = -0.4; p.rShX = -0.4; p.lElX = -0.8; p.rElX = -0.8;
    } else if (state === 'greet') {
      lt = lt % 2.2;
      blink = blinkAmount(lt, [0.45, 1.25, 1.42]);
      expr = lt > 0.25 ? 'happy' : 'neutral';
      p.neckZ = Math.sin(lt * 2.0) * 0.06 - 0.12 * smooth(0.2, 0.6, lt) * (1 - smooth(1.8, 2.0, lt)); // playful tilt
      p.neckY = Math.sin(lt * 1.3) * 0.08;
      p.spineZ = Math.sin(lt * 2.0 + 0.5) * 0.03;
      // right hand wave
      const w = smooth(0.15, 0.5, lt) * (1 - smooth(1.75, 2.0, lt));
      p.rShZ = lerp(-0.12, 2.45, w);
      p.rShX = -0.2 * w;
      p.rElZ = 0.3 * w + Math.sin(lt * 11) * 0.45 * w;
      // left arm relaxed sway
      p.lShX = Math.sin(lt * 2.2) * 0.06;
      p.lShZ = 0.14;
      p.hipsY = Math.abs(Math.sin(lt * 2.0)) * 0.015;
    } else if (state === 'typing') {
      expr = 'focus';
      blink = loopBlink;
      lookY = 0.8; // glance down at screen
      lookX = Math.sin(lt * 3.1) * 0.6;
      // seated
      p.hipsY = -0.2;
      p.lHipX = -1.45; p.rHipX = -1.45;
      p.lKneeX = 1.45; p.rKneeX = 1.45;
      p.spineX = 0.2 + Math.sin(lt * 4) * 0.015;
      p.neckX = 0.22 + Math.sin(lt * 6.0) * 0.03;
      p.neckY = Math.sin(lt * 1.7) * 0.06;
      // arms forward, alternating typing taps
      const tapL = Math.max(0, Math.sin(lt * 16));
      const tapR = Math.max(0, Math.sin(lt * 16 + Math.PI));
      p.lShX = -0.95; p.rShX = -0.95;
      p.lShZ = 0.28; p.rShZ = -0.28;
      p.lElX = -0.55 - tapL * 0.22;
      p.rElX = -0.55 - tapR * 0.22;
    } else if (state === 'walk') {
      expr = 'happy';
      blink = loopBlink;
      const ph = lt * 7.5;
      const sw = Math.sin(ph);
      p.lHipX = sw * 0.6;
      p.rHipX = -sw * 0.6;
      p.lKneeX = Math.max(0, -Math.sin(ph - 0.6)) * 0.7;
      p.rKneeX = Math.max(0, Math.sin(ph - 0.6)) * 0.7;
      p.hipsY = Math.abs(Math.cos(ph)) * 0.06 - 0.02;
      p.hipsRoll = sw * 0.05;
      p.hipsYaw = sw * 0.08;
      p.spineY = -sw * 0.1;
      p.spineZ = -sw * 0.04;
      p.neckZ = sw * 0.05;
      // left arm swings opposite to left leg
      p.lShX = -sw * 0.55;
      p.lElX = -0.25;
      if (opts.holding || root.userData.holding) {
        p.rShX = -0.85 + sw * 0.08; p.rShZ = -0.1; p.rElX = -0.55;
      } else {
        p.rShX = sw * 0.55; p.rElX = -0.25;
      }
      p.sqY = 1 + Math.abs(Math.cos(ph)) * 0.02;
    } else if (state === 'meeting') {
      expr = 'talk';
      blink = loopBlink;
      mouthOpen = 0.5 + 0.5 * Math.sin(lt * 17) * Math.sin(lt * 6.3 + 1);
      lookX = Math.sin(lt * 0.9) * 0.5;
      // nods
      p.neckX = Math.max(0, Math.sin(lt * 3.2)) * 0.16;
      p.neckY = Math.sin(lt * 1.1) * 0.18;
      p.spineY = Math.sin(lt * 1.1) * 0.06;
      // expressive gestures alternating hands
      const g1 = Math.sin(lt * 3.0);
      p.lShX = -0.55 + g1 * 0.25;
      p.lShZ = -0.75 - g1 * 0.15;
      p.lElX = -0.9 + Math.sin(lt * 3.0 + 1) * 0.3;
      p.rShX = -0.5 - g1 * 0.25;
      p.rShZ = 0.7 - g1 * 0.15;
      p.rElX = -1.0 - Math.sin(lt * 3.0 + 1) * 0.3;
      p.hipsY = Math.sin(lt * 2.2) * 0.008;
    } else if (state === 'celebrate') {
      expr = 'celebrate';
      // two hops in 2 seconds
      const cyc = (lt % 1.0) / 1.0;
      const air = Math.sin(cyc * Math.PI); // 0..1..0
      const crouch = cyc < 0.12 ? Math.sin((cyc / 0.12) * Math.PI) : cyc > 0.9 ? Math.sin(((cyc - 0.9) / 0.1) * Math.PI) : 0;
      p.mvY = air * 0.4 - crouch * 0.06;
      p.sqY = 1 + air * 0.08 - crouch * 0.12;
      p.sqX = 1 - air * 0.05 + crouch * 0.1;
      const bend = crouch * 0.5 + (1 - air) * 0.1;
      p.lHipX = -bend; p.rHipX = -bend;
      p.lKneeX = bend * 1.6; p.rKneeX = bend * 1.6;
      p.hipsY = -bend * 0.12;
      // arms up cheering, pumping
      const pump = Math.sin(lt * 12) * 0.12;
      p.lShZ = -2.6 - pump;
      p.rShZ = 2.6 + pump;
      p.lElZ = -0.25; p.rElZ = 0.25;
      p.neckX = -0.12;
      p.spineZ = Math.sin(lt * 6) * 0.05;
    } else if (state === 'sleep') {
      expr = 'sleep';
      const slow = Math.sin(t * 1.3);
      p.sqY = 1 + slow * 0.025;
      p.sqX = 1 - slow * 0.015;
      // lie on the side, face toward camera (+Z)
      const lie = smooth(0.0, 0.6, lt);
      p.mvRX = -Math.PI / 2 * lie;
      p.mvY = 0.95 * lie;
      p.mvZ = 0.95 * lie;
      p.neckZ = -0.18 * lie;
      p.neckX = 0.1 * lie;
      // arms tucked in front like hugging a pillow
      p.lShX = -0.9 * lie; p.rShX = -1.0 * lie;
      p.lElX = -1.1 * lie; p.rElX = -1.2 * lie;
      p.lShZ = 0.1; p.rShZ = -0.1;
      // knees slightly bent
      p.lHipX = -0.45 * lie; p.rHipX = -0.35 * lie;
      p.lKneeX = 0.7 * lie; p.rKneeX = 0.55 * lie;
    }
    return { p, expr, blink, mouthOpen, lookX, lookY };
  }

  function update(t, state = 'idle', lt = t) {
    const { p, expr, blink, mouthOpen, lookX, lookY } = poseFor(state, lt, t);
    setPose(p);
    if (antenna) { antenna.userData.orb.position.y = 0.3 + Math.sin(t * 3) * 0.04; antenna.userData.orb.rotation.y = t * 2; }
    if (tail) tail.rotation.y = Math.sin(t * (state === 'sleep' ? 1.2 : 5)) * 0.45;
    const qb = blink > 0.5 ? 1 : 0, qm = Math.round(mouthOpen * 3) / 3, qx = Math.round(lookX * 2) / 2, qy = Math.round(lookY * 2) / 2;
    const key = [expr, qb, qm, qx, qy].join('|');
    if (key !== lastExprKey) {
      if (style === 'chibi') drawFace(fctx, FW, FH, expr, qb, qm, qx, qy, t);
      else drawStyleFace(fctx, FW, FH, style, expr, qb, qm, qx, qy);
      faceTex.needsUpdate = true;
      lastExprKey = key;
    }
    if (crown) {
      // keep the crown locked to the head in every state (no world-rotation override)
      if (crown.parent !== head) head.add(crown);
      crown.rotation.set(0, 0, 0);
    }
    if (plumbob) {
      if (plumbob.parent !== root) root.add(plumbob);
      root.updateMatrixWorld(true);
      head.getWorldPosition(_headW);
      // world-upright anchor above the head, following head bob / hops / walking
      _plumbW.copy(_headW);
      _plumbW.y += (showCrown ? 0.88 : 0.72) + Math.sin(t * 2.4) * 0.05;
      root.worldToLocal(_plumbW);
      plumbob.position.copy(_plumbW);
      plumbob.quaternion.copy(root.getWorldQuaternion(_rootQ)).invert();
      plumbob.rotateY(t * 1.6);
      plumbob.scale.setScalar(0.62);
      // visible in greet / typing / walk / meeting / celebrate / idle, tucked away while sleeping
      plumbob.visible = state !== 'sleep';
    }
    return { expr };
  }

  update(0, 'idle', 0);

  return {
    root, mover, squash, hips, spine, neck, head, plumbob, crown,
    armL, armR, legL, legR, handAnchorR, handAnchorL,
    update,
    dispose() {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      faceTex.dispose();
    },
    headTopY: 2.1,
  };
}
