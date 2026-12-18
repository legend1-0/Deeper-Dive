// Maths: "The volley". A player volleys a dropping ball up the pitch. Every part of its flight is maths:
// the curve is a quadratic, the landing spot comes from the almighty formula, the arrows are calculus.
// Height h(t) = -5t² + 10t + 0.5 (metres, t in seconds after the kick), forward distance x = 8t.
// Real models (player, ball, pitch) are loaded by build(); the time slider calls update(t).

const A = -5, B = 10, C = .5;
const H = t => A * t * t + B * t + C;            // height
const V = t => 2 * A * t + B;                    // rate of change of height (the derivative)
const VX = 8;                                    // forward speed, m/s
const T_LAND = (-B - Math.sqrt(B * B - 4 * A * C)) / (2 * A);   // almighty formula: ≈ 2.05 s
const T0 = -.9;                                  // the clip starts a little before the kick
const XC = -8;                                   // where the foot meets the ball (pitch metres)
const fx = n => n.toFixed(1).replace('-0.0', '0.0');
const smooth = x => x * x * (3 - 2 * x);

// key poses for the kicking leg: [time, thigh swing, knee bend] (radians; + swings the thigh back)
const LEG = [[-.9, .1, .3], [-.45, .15, .35], [-.13, .8, 1.55], [0, -.85, .15], [.3, -1.25, .1], [.9, .1, .3]];
const pose = (keys, t) => {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], f = smooth((t - a[0]) / (b[0] - a[0]));
    return a.slice(1).map((v, k) => v + (b[k + 1] - v) * f);
  }
  return keys.at(-1).slice(1);
};

export const kick = {
  id: 'kick', subject: 'Maths', topic: 'Calculus & the almighty formula',
  title: 'The maths of one volley',
  intro: 'A player volleys a dropping ball up the pitch. You have seen it a thousand times. But that one kick hides a quadratic equation, the almighty formula and calculus. Press play, then tap anything in the scene to learn the maths behind it.',
  timeline: { min: T0, max: T_LAND, label: 'Time' },
  autoRotate: false, view: [.18, .2, 1], fit: .9, shadows: true,
  // the camera: close on the player for the kick, then wide to follow the flight ({at: point in pitch metres, zoom: × the wide distance})
  shot(t, portrait) {
    const w = smooth(Math.min(1, Math.max(0, (t + .1) / .8))), near = portrait ? .2 : .3;
    return { at: [XC - .4 + (XC + VX * T_LAND / 2 - (XC - .4)) * w, .95 + 1.85 * w, 0], zoom: near + (1 - near) * w };
  },
  credit: [
    { text: 'Player model by amirata_3201 (CC BY 4.0), sponsor logos removed', url: 'https://sketchfab.com/3d-models/cristiano-ronaldo-3d-rigged-d357bd48390442178d62ab5ff217de89' },
    { text: '"Soccer Ball" by al0sral0 (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/soccer-ball-80b94ea2406c4ff28b4120995764c6ed' },
    { text: '"Soccer Field" by Tiko (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/soccer-field-4648dead5e1f4c97bcef826e40e6cfbe' }
  ],
  readout(t) {
    if (t < 0) return ['h(t) = −5t² + 10t + 0.5', `Kick in ${(-t).toFixed(2)} s · the ball is dropping onto the foot`];
    const v = V(t);
    return [
      'h(t) = −5t² + 10t + 0.5',
      `t = ${t.toFixed(2)} s · height ${fx(H(t))} m · ${Math.abs(v) < .2 ? 'at the top' : v > 0 ? 'going up ' + fx(v) + ' m/s' : 'coming down ' + fx(-v) + ' m/s'}`
    ];
  },

  async build(THREE, load) {
    const root = new THREE.Group();
    const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, ...o });
    const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); if (name) m.name = name; return m; };
    const [field, player, ballModel] = await Promise.all(['models/kick/field.json', 'models/kick/p1.json', 'models/kick/ball.json'].map(load));

    // ---- the pitch: turned so its long side runs along the kick, grass gets mowing stripes ----
    field.rotation.y = Math.PI / 2; root.add(field); field.updateMatrixWorld(true);
    // stands on the camera side would block the view
    field.traverse(o => { if (/^Bleachers\d*$/.test(o.name) && new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).z > 0) o.visible = false; });
    field.traverse(o => {
      if (!o.isMesh) return;
      o.receiveShadow = true; o.castShadow = /Bleachers|Goal/.test(o.name);
      const m = o.material;
      if (m.name === 'Green') {
        m.color.set('#4d8a3a'); m.roughness = .95;
        m.onBeforeCompile = sh => {
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>',
            `#include <color_fragment>
             float band = mod(floor((vP.z + 100.0) / 4.0), 2.0);
             float n = fract(sin(dot(floor(vP.xz * 9.0), vec2(12.9898, 78.233))) * 43758.5453);
             diffuseColor.rgb *= mix(.9, 1.08, band) * (.94 + n * .1);`);
        };
      }
    });

    // ---- the player: real model, posed by turning its bones ----
    const bones = {};
    player.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '').replace(/_\d+(_\d+)?$/, '')] = o; if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const rest = {}; for (const k in bones) rest[k] = bones[k].rotation.clone();
    const turn = (k, x = 0, y = 0, z = 0) => { const b = bones[k], r = rest[k]; if (b) b.rotation.set(r.x + x, r.y + y, r.z + z); };
    const holder = new THREE.Group(); holder.name = 'player';
    player.updateMatrixWorld(true);
    const pb = new THREE.Box3().setFromObject(player), ps = 1.85 / (pb.max.y - pb.min.y);
    player.scale.multiplyScalar(ps); player.position.y -= pb.min.y * ps;
    holder.add(player); holder.rotation.y = Math.PI / 2; root.add(holder);   // the model faces +z; turn it to face up the pitch
    const setPose = t => {
      const [thigh, knee] = pose(LEG, t);
      turn('RightUpLeg', thigh); turn('RightLeg', knee);
      const strike = Math.max(0, 1 - Math.abs(t + .05) / .5);               // 1 at the moment of the kick
      turn('LeftUpLeg', -.12 - strike * .15); turn('LeftLeg', .3 + strike * .15);
      turn('LeftArm', .45 - strike * .2, 0, strike * .5); turn('RightArm', .55, 0, -strike * .3);
      turn('Spine', -strike * .12); turn('LeftForeArm', 0, 0, .2); turn('RightForeArm', 0, 0, -.2);
    };
    // line the toe up with the ball at the moment of the kick
    setPose(0); holder.updateMatrixWorld(true);
    const toe = (bones.RightToeBase || bones.RightFoot).getWorldPosition(new THREE.Vector3());
    holder.position.set(XC - .1 - toe.x, 0, -toe.z);

    // ---- the ball: real model scaled to a size-5 football (22 cm) ----
    const ball = new THREE.Group(); ball.name = 'ball';
    { const bb = new THREE.Box3().setFromObject(ballModel), s = .22 / (bb.max.x - bb.min.x); ballModel.scale.setScalar(s); ballModel.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
    ball.add(ballModel); root.add(ball);

    // ---- the path (a parabola) drawn as a tube; the travelled part is solid ----
    const pts = []; for (let i = 0; i <= 200; i++) { const t = T_LAND * i / 200; pts.push(new THREE.Vector3(XC + VX * t, H(t), 0)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const ghost = mesh(new THREE.TubeGeometry(curve, 200, .035, 6), std('#3b6fd8', { transparent: true, opacity: .35 }), 'pathGhost');
    const done = mesh(new THREE.TubeGeometry(curve, 200, .06, 8), std('#3b6fd8', { emissive: '#1c3a80', emissiveIntensity: .4 }), 'path');
    root.add(ghost, done);
    const mid = new THREE.Object3D(); mid.name = 'pathMid'; mid.position.copy(curve.getPoint(.22)); root.add(mid);

    // ---- arrows on the ball ----
    const arrow = (color, name) => {
      const g = new THREE.Group(); g.name = name;
      const m = std(color, { emissive: color, emissiveIntensity: .25 });
      const shaft = mesh(new THREE.CylinderGeometry(.045, .045, 1, 10), m, name + 'Shaft');
      const tip = mesh(new THREE.ConeGeometry(.13, .3, 14), m, name + 'Tip');
      g.add(shaft, tip); g.userData.set = len => { shaft.scale.y = Math.max(.01, len); shaft.position.y = len / 2; tip.position.y = len + .15; tip.visible = len > .05; };
      root.add(g); return g;
    };
    const slope = arrow('#e0442f', 'slope');          // direction of travel (the derivative)
    const gravity = arrow('#7b4fd1', 'gravity');      // always the same: down

    // ---- the highest point: a pin with a dashed drop line ----
    const top = new THREE.Group(); top.name = 'top';
    const tTop = -B / (2 * A), tx = XC + VX * tTop, th = H(tTop);
    const pin = mesh(new THREE.SphereGeometry(.14, 16, 12), std('#2f9e6b'), 'topPin'); pin.position.set(tx, th, 0); top.add(pin);
    for (let y = .15; y < th - .25; y += .4) { const d = mesh(new THREE.CylinderGeometry(.025, .025, .2, 6), std('#2f9e6b')); d.position.set(tx, y, 0); top.add(d); }
    root.add(top);

    // ---- the landing spot ----
    const land = mesh(new THREE.TorusGeometry(.5, .06, 10, 48), std('#e0442f', { emissive: '#e0442f', emissiveIntensity: .3 }), 'landing');
    land.rotation.x = Math.PI / 2; land.position.set(XC + VX * T_LAND, .04, 0); root.add(land);

    // ---- height line from the ground up to the ball ----
    const hbar = mesh(new THREE.CylinderGeometry(.02, .02, 1, 6), std('#ffffff', { transparent: true, opacity: .7 }));
    root.add(hbar);

    // frame the action, not the whole pitch
    root.userData.frame = new THREE.Box3(new THREE.Vector3(XC - 1.5, 0, -2), new THREE.Vector3(XC + VX * T_LAND + 1, th + .5, 2));

    const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    root.userData.update = t => {
      setPose(t);
      let x, h, v, vx = VX;
      if (t < 0) { x = XC - t * 2.2; h = C + 5 * t * t; v = 10 * t; vx = -2.2; }    // falling onto the foot
      else if (t <= T_LAND) { x = XC + VX * t; h = H(t); v = V(t); }
      else { x = XC + VX * T_LAND; h = 0; v = 0; }
      const r = .11;
      ball.position.set(x, Math.max(r, h), 0); ball.rotation.z = -(t + 1) * 9;
      done.geometry.setDrawRange(0, Math.max(0, Math.round(200 * Math.min(t, T_LAND) / T_LAND)) * 8 * 6);
      const flying = t >= 0;
      // the slope arrow points where the ball is heading; its length is its speed
      dir.set(vx, v, 0); const speed = dir.length(); dir.normalize();
      slope.visible = gravity.visible = flying;
      slope.position.copy(ball.position); slope.quaternion.setFromUnitVectors(up, dir); slope.userData.set(.25 + speed * .1);
      gravity.position.copy(ball.position); gravity.quaternion.setFromUnitVectors(up, dir.set(0, -1, 0)); gravity.userData.set(1);
      hbar.visible = flying; hbar.position.set(x, h / 2, 0); hbar.scale.y = Math.max(.01, h);
    };
    root.userData.update(T0);
    return root;
  },

  parts: [
    {
      id: 'curve', name: 'The curve', sci: 'A quadratic equation', layer: 'Curve', meshes: ['path', 'pathGhost'], label: 'pathMid', color: '#3b6fd8',
      teach: [
        'Every kicked or thrown ball travels in the same shape: a smooth arch called a parabola.',
        'The height of this ball, t seconds after the kick, is h = −5t² + 10t + 0.5. The biggest power of t is 2 (the t²), so this is called a quadratic equation.',
        'Each number has a job. The +0.5 is where the ball starts: half a metre up, at the player\'s foot. The +10t is the kick pushing it up at 10 metres every second. The −5t² is gravity pulling it back down, harder and harder as time goes on.',
        'Drag the time slider and watch the numbers in the box change.'
      ],
      check: { q: 'In h = −5t² + 10t + 0.5, which part pulls the ball back down?', options: ['The +0.5', 'The +10t', 'The −5t²'], answer: 2, why: 'The −5t² grows faster and faster as time passes, so it eventually beats the +10t and drags the ball back to the ground. That is gravity.' }
    },
    {
      id: 'landing', name: 'Where it lands', sci: 'The almighty formula', layer: 'Landing', meshes: ['landing'], color: '#e0442f',
      teach: [
        'When does the ball hit the ground? When its height is zero. So we need to solve −5t² + 10t + 0.5 = 0.',
        'That is exactly what the almighty formula (the quadratic formula) is for: t = (−b ± √(b² − 4ac)) ÷ 2a.',
        'Here a = −5, b = 10, c = 0.5. So b² − 4ac = 100 + 10 = 110, and √110 ≈ 10.49.',
        'That gives two answers: t ≈ 2.05 s and t ≈ −0.05 s. Time cannot be negative after the kick, so we keep 2.05 seconds. Moving forward at 8 m/s, that is 8 × 2.05 ≈ 16.4 metres away: the red ring.'
      ],
      check: { q: 'The almighty formula gives two answers, 2.05 s and −0.05 s. Why do we only keep 2.05?', options: ['The negative one is before the kick happened', 'We always pick the bigger number', 'The formula made a mistake'], answer: 0, why: 'A negative time means "before the kick". The maths is right, but that answer does not fit the real situation, so we drop it. Always check your answer makes sense.' }
    },
    {
      id: 'slope', name: 'The red arrow', sci: 'The derivative (calculus)', layer: 'Speed', meshes: ['slope'], label: 'slopeTip', color: '#e0442f',
      teach: [
        'The red arrow shows which way the ball is heading right now, and how fast. Its length is the speed.',
        'Calculus answers one question: how fast is something changing at this exact moment? That "speed of change" is called the derivative.',
        'For our height h = −5t² + 10t + 0.5, the derivative is h′ = −10t + 10. You get it with one simple rule: bring the power down and reduce it by one (t² becomes 2t, so −5t² becomes −10t; 10t becomes 10; the 0.5 never changes, so it disappears).',
        'At the kick (t = 0) the ball rises at 10 m/s. Drag the slider: the arrow flattens as the ball slows on the way up, then tips down as it falls.'
      ],
      check: { q: 'h′ = −10t + 10. How fast is the ball rising at t = 0.5 seconds?', options: ['5 m/s', '10 m/s', '15 m/s'], answer: 0, why: 'h′ = −10 × 0.5 + 10 = 5. Half a second in, the ball is still going up, but only half as fast as at the kick.' }
    },
    {
      id: 'top', name: 'The highest point', sci: 'Where the derivative is zero', layer: 'Top', meshes: ['top'], label: 'topPin', color: '#2f9e6b',
      teach: [
        'At the very top of its flight, the ball stops going up and has not started coming down yet. For one instant, its upward speed is zero.',
        'So to find the top, we set the derivative to zero: −10t + 10 = 0, which gives t = 1 second.',
        'Put t = 1 back into the height: h = −5 + 10 + 0.5 = 5.5 metres. That is the green pin.',
        'This trick, "set the derivative to zero to find the highest or lowest point", is one of the most useful ideas in all of maths. Engineers and businesses use it to find the best design, the lowest cost or the biggest profit.'
      ],
      check: { q: 'How do you find the highest point of the ball\'s flight?', options: ['Set the height to zero', 'Set the derivative (upward speed) to zero', 'Use the biggest time'], answer: 1, why: 'At the top, the ball is neither going up nor down, so its upward speed, the derivative, is zero. Setting the height to zero finds the landing instead.' }
    },
    {
      id: 'gravity', name: 'The purple arrow', sci: 'Gravity: the second derivative', layer: 'Gravity', meshes: ['gravity'], label: 'gravityTip', color: '#7b4fd1',
      teach: [
        'The purple arrow is gravity. Notice it never changes: same size, always straight down, whether the ball is going up, at the top or falling.',
        'In calculus, you can take the derivative of the derivative. That is called the second derivative, and it tells you how the speed itself is changing.',
        'h′ = −10t + 10, so the second derivative is h″ = −10. A constant! Every second, the ball\'s upward speed drops by 10 m/s. That −10 is gravity (about 9.8 m/s² on Earth, rounded to 10).',
        'That is also why the curve has −5t²: half of 10 is 5.'
      ],
      check: { q: 'What does the second derivative, h″ = −10, tell us?', options: ['The ball\'s height', 'The ball\'s speed changes by the same amount every second', 'The ball lands at 10 seconds'], answer: 1, why: 'The second derivative is the change in speed. A constant −10 means the ball loses 10 m/s of upward speed every single second. That steady pull is gravity.' }
    },
    {
      id: 'ball', name: 'The ball', sci: 'Position at time t', layer: 'Ball', meshes: ['ball'], tag: false, color: '#16181b',
      teach: [
        'The ball does two things at once. It moves forward at a steady 8 metres every second, and it moves up and down following the quadratic.',
        'Forward: x = 8t (a straight line, no gravity sideways). Up and down: h = −5t² + 10t + 0.5.',
        'Put them together and you get the arch. The thin white line under the ball shows its height at this moment.'
      ],
      check: { q: 'Which motion does gravity change?', options: ['Only the up-and-down motion', 'Only the forward motion', 'Both'], answer: 0, why: 'Gravity pulls down, so it only changes the up-and-down speed. The forward speed stays 8 m/s the whole time (if we ignore air).' }
    }
  ]
};
