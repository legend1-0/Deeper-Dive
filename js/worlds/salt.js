// Chemistry: "Where does the salt go?". A spoon of salt goes into a glass of water and seems to vanish.
// The camera dives into one grain: a lattice of Na⁺ and Cl⁻ ions that water molecules pull apart.
// Units are centimetres. Everything is a pure function of time, so the slider can scrub back and forth.

const T_END = 12;
const A_LAT = .12;                 // spacing between neighbouring ions in the (enlarged) lattice
const R_NA = .042, R_CL = .075;    // ion sizes keep the real ratio (102 pm : 181 pm)
const R_O = .036, R_H = .022, D_OH = .056, HALF = 104.5 / 2 * Math.PI / 180;
const N_GRAINS = 36, N_BULK = 55;
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, f) => a + (b - a) * f;
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const HERO = [.5, 6, .3];         // where the grain we dive into comes to rest

export const salt = {
  id: 'salt', subject: 'Chemistry', topic: 'Salt in water',
  title: 'Where does the salt go?',
  intro: 'Stir a spoon of salt into water and it seems to vanish. Most people say it melted or disappeared. Press play and dive ten million times closer to see what really happens.',
  timeline: { min: 0, max: T_END, label: 'Time' },
  autoRotate: false, view: [.15, .32, 1], fit: 1, shadows: true, minZoom: .03,
  credit: [
    { text: '"Glass of water with 2 ice" by Kenniuuu (CC BY 4.0), ice and straw removed', url: 'https://sketchfab.com/3d-models/glass-of-water-with-2-ice-2f459806d04b4c4f8b331211b452956c' },
    { text: '"CC0 - Salt Package" by plaggy (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/cc0-salt-package-05aeb36e5c1544569ed3cbffac9f03c7' },
    { text: '"Spoon" by Sid Weston (CC BY 4.0)', url: 'https://sketchfab.com/3d-models/spoon-e1745c4aa7c046a2b5193d2d23be0192' }
  ],
  // camera: the table, then the glass, then a dive into one grain ({at: point in cm, zoom: × the wide distance})
  shot(t, portrait) {
    const a = smooth((t - 2.6) / .9), b = smooth((t - 3.4) / 1.5), wide = portrait ? .78 : 1;
    const at = [lerp(lerp(-3, 0, a), HERO[0], b), lerp(lerp(8.5, 7, a), HERO[1], b), lerp(0, HERO[2], b)];
    const zoom = Math.exp(lerp(Math.log(lerp(wide, .5, a)), Math.log(portrait ? .045 : .04), b)) * (1 + .35 * smooth((t - 7) / 4));
    return { at, zoom };
  },
  readout(t) {
    const s = this._state || {};
    if (t < 3.2) return ['Salt (NaCl) + water (H₂O)', `t = ${t.toFixed(1)} s · ${t < 1 ? 'pouring the salt' : `grains you can see: ${s.grains ?? 0}`}${t > 2 ? ' · it seems to vanish…' : ''}`];
    if (t < 5) return ['Zooming in ×10,000,000', 'Inside one grain: a grid of sodium and chloride'];
    return ['NaCl → Na⁺ + Cl⁻ (in water)', `t = ${t.toFixed(1)} s · ions pulled free: ${s.freed ?? 0} / 64 · nothing disappears`];
  },

  async build(THREE, load) {
    const world = this;
    const root = new THREE.Group();
    const R = rng(7);
    const [glassModel, boxModel, spoonModel] = await Promise.all(['models/salt/glass.json', 'models/salt/saltbox.json', 'models/salt/spoon.json'].map(load));
    const fit = (obj, size, axis = 'y') => { obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj), d = b.getSize(new THREE.Vector3()); obj.scale.multiplyScalar(size / d[axis]); return b; };
    const fades = [];   // materials that fade out on the dive: [material, its normal opacity]
    const fadeMat = (m, base = m.opacity) => { m.transparent = true; fades.push([m, base]); };

    // ---- the table ----
    const table = new THREE.Mesh(new THREE.BoxGeometry(80, 2, 50), new THREE.MeshStandardMaterial({ color: '#b58b62', roughness: .55 }));
    table.position.y = -1; table.receiveShadow = true; root.add(table); fadeMat(table.material, 1);

    // ---- the glass: clear water, clear glass ----
    glassModel.updateMatrixWorld(true);
    { const b = fit(glassModel, 12), s = glassModel.scale.x; glassModel.position.set(-(b.min.x + b.max.x) / 2 * s, -b.min.y * s, -(b.min.z + b.max.z) / 2 * s); }
    root.add(glassModel);
    let waterTop = 10.7;
    glassModel.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      if (m.name === 'liquid') {
        o.name = 'water';
        o.material = new THREE.MeshPhysicalMaterial({ color: '#8fcbe8', roughness: .05, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide });
        o.renderOrder = 2; o.updateMatrixWorld(true); waterTop = new THREE.Box3().setFromObject(o).max.y - .05;
      } else if (o.geometry.attributes.position.count > 1000) {
        o.name = 'glassBody';
        o.material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .03, metalness: 0, transparent: true, opacity: .24, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2.2, clearcoat: 1 });
        o.renderOrder = 3; o.castShadow = true;
      } else { o.material = o.material.clone(); fadeMat(o.material); }   // small bubbles
    });

    // ---- the salt box beside it ----
    fit(boxModel, 14); boxModel.updateMatrixWorld(true);
    { const b = new THREE.Box3().setFromObject(boxModel); boxModel.position.set(-12 - (b.min.x + b.max.x) / 2, -b.min.y, -5 - (b.min.z + b.max.z) / 2); }
    boxModel.rotation.y = .45; root.add(boxModel);
    boxModel.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = o.material.clone(); fadeMat(o.material, 1); } });

    // ---- the spoon: the rig's origin is the middle of its bowl; tilting the rig pours ----
    const spoonRig = new THREE.Group(), spoonTurn = new THREE.Group();
    { spoonModel.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(spoonModel), d = b.getSize(new THREE.Vector3()), s = 15 / d.z;
      spoonModel.scale.multiplyScalar(s);
      // the bowl is the wide end at -z, a little above the lowest point
      spoonModel.position.set(-(b.min.x + b.max.x) / 2 * s, -(b.min.y + .25 * d.y) * s, -(b.min.z + .13 * d.z) * s); }
    const spoonMats = [];
    spoonModel.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = new THREE.MeshStandardMaterial({ color: '#dfe3e8', metalness: 1, roughness: .16, transparent: true }); spoonMats.push(o.material); } });
    spoonTurn.rotation.y = Math.PI / 2; spoonTurn.add(spoonModel); spoonRig.add(spoonTurn); root.add(spoonRig);
    const spoonAt = t => {
      const p = new THREE.Vector3(), a = smooth(t / .6), c = smooth((t - 1.5) / .8);
      p.set(lerp(9, .4, a), lerp(19, 15.5, a), lerp(2, 0, a)).lerp(new THREE.Vector3(10, 22, 3), c);
      return { p, tilt: smooth((t - .6) / .8) * .95 * (1 - c * .8) };
    };

    // ---- salt grains ----
    const grainMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .3, clearcoat: .6, transmission: 0, sheen: .2 });
    const grains = new THREE.InstancedMesh(new THREE.BoxGeometry(.38, .38, .38), grainMat, N_GRAINS); grains.name = 'grains'; grains.castShadow = true; grains.frustumCulled = false;
    grains.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(grains);
    const hero = new THREE.Mesh(new THREE.BoxGeometry(.44, .44, .44), grainMat.clone()); hero.name = 'heroGrain'; root.add(hero);
    const G = 300;   // gravity, slowed down so you can see the fall
    const gdat = Array.from({ length: N_GRAINS }, (_, g) => ({
      heap: new THREE.Vector3((R() - .5) * 1.6, .25 + R() * .5, (R() - .5) * 1.2),
      rel: .85 + .5 * g / N_GRAINS + R() * .05, rot: new THREE.Euler(R() * 6, R() * 6, R() * 6), spin: R() * 4 - 2,
      drift: [(R() - .5) * .8, (R() - .5) * .8], life: 1.6 + R() * 1.2
    }));
    gdat[0].rel = .85;
    const grainAt = (g, t, out) => {   // returns scale (0 = gone)
      const d = gdat[g], sp = spoonAt(Math.min(t, d.rel));
      spoonRig.position.copy(sp.p); spoonRig.rotation.set(0, 0, sp.tilt); spoonRig.updateMatrix();
      out.copy(d.heap).applyMatrix4(spoonRig.matrix);
      if (t <= d.rel) return 1;
      const drop = out.y - waterTop, tIn = d.rel + Math.sqrt(2 * Math.max(0, drop) / G), dt = t - d.rel;
      if (t < tIn) { out.y -= .5 * G * dt * dt; out.x -= dt * 2; return 1; }
      const s = t - tIn; out.x -= (tIn - d.rel) * 2;
      const floor = g === 0 ? HERO[1] : .7;
      if (g === 0) { const k = smooth(s / 1.6); out.x = lerp(out.x, HERO[0], k); out.z = lerp(out.z, HERO[2], k); }
      else { out.x += d.drift[0] * s * .5; out.z += d.drift[1] * s * .5; }
      out.y = Math.max(floor, waterTop - s * 3.2 + .3 * (1 - Math.exp(-s * 3)) );
      return g === 0 ? 1 : 1 - smooth((s - .3) / d.life);
    };

    // ---- the molecule world (inside the hero grain) ----
    const micro = new THREE.Group(); micro.name = 'micro'; root.add(micro);
    const H0 = new THREE.Vector3(...HERO);
    const gloss = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .28, clearcoat: .7, clearcoatRoughness: .2 });
    const ions = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
      const site = new THREE.Vector3(i - 1.5, j - 1.5, k - 1.5).multiplyScalar(A_LAT).add(H0);
      const edge = [i, j, k].filter(n => n === 0 || n === 3).length;
      const out = site.clone().sub(H0); out.length() < 1e-6 ? out.set(R() - .5, R() - .5, R() - .5) : 0;
      out.normalize().add(new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(.5)).normalize();
      ions.push({ site, na: (i + j + k) % 2 === 0, edge, out, order: -edge * 10 + R() * 9 + (j === 3 ? -3 : 0), phase: R() * 6, dist: .45 + R() * .35 });
    }
    [...ions].sort((a, b) => a.order - b.order).forEach((ion, n) => ion.rel = 5.6 + 5.6 * n / ions.length);
    const nas = ions.filter(i => i.na), cls = ions.filter(i => !i.na);
    const sphere = r => new THREE.SphereGeometry(r, 20, 14);
    const naMesh = new THREE.InstancedMesh(sphere(R_NA), gloss('#8b5cf6'), nas.length); naMesh.name = 'naIons';
    const clMesh = new THREE.InstancedMesh(sphere(R_CL), gloss('#22c55e'), cls.length); clMesh.name = 'clIons';
    const shellMat = new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#38bdf8', emissiveIntensity: .4, transparent: true, opacity: .13, depthWrite: false });
    const shells = new THREE.InstancedMesh(sphere(1), shellMat, ions.length); shells.name = 'shells';
    micro.add(naMesh, clMesh, shells);
    for (const m of [naMesh, clMesh, shells]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    const ionPos = (ion, t, out) => {
      out.copy(ion.site);
      const w = .006 * Math.sin(t * 9 + ion.phase);
      out.x += w; out.y += .006 * Math.cos(t * 7 + ion.phase * 2);
      if (t > ion.rel) {
        const s = t - ion.rel;
        out.addScaledVector(ion.out, ion.dist * (1 - Math.exp(-s / 1.3)));
        out.x += .05 * Math.sin(s * 1.3 + ion.phase); out.y += .05 * Math.sin(s * 1.1 + ion.phase * 3); out.z += .05 * Math.cos(s * .9 + ion.phase);
      }
      return out;
    };

    // water molecules: 4 for each ion (they come to grab it) plus free ones
    const NW = ions.length * 4 + N_BULK;
    const oMesh = new THREE.InstancedMesh(sphere(R_O), gloss('#ef4444'), NW); oMesh.name = 'waterO';
    const hMesh = new THREE.InstancedMesh(sphere(R_H), gloss('#f1f5f9'), NW * 2); hMesh.name = 'waterH';
    micro.add(oMesh, hMesh);
    for (const m of [oMesh, hMesh]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    const H_LOCAL = [new THREE.Vector3(Math.sin(HALF) * D_OH, Math.cos(HALF) * D_OH, 0), new THREE.Vector3(-Math.sin(HALF) * D_OH, Math.cos(HALF) * D_OH, 0)];
    const H1DIR = H_LOCAL[0].clone().normalize(), UP = new THREE.Vector3(0, 1, 0);
    const TETRA = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => new THREE.Vector3(...v).normalize());
    const waters = [];
    for (let w = 0; w < NW; w++) {
      let base;
      do { base = new THREE.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(2.6); } while (base.length() > 1.3 || Math.max(Math.abs(base.x), Math.abs(base.y), Math.abs(base.z)) < .36);
      const wd = { base: base.add(H0), axis: new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), spin: R() * 2 - 1, phase: R() * 6, f: [.5 + R(), .5 + R(), .5 + R()] };
      if (w < ions.length * 4) { const ion = ions[w >> 2]; wd.ion = ion; wd.off = TETRA[w & 3].clone().addScaledVector(ion.out, .9).normalize(); }
      waters.push(wd);
    }

    // the "inside the water" backdrop for the molecule view
    const bgGeo = new THREE.SphereGeometry(9, 32, 16), bgCol = [];
    for (let i = 0; i < bgGeo.attributes.position.count; i++) { const y = bgGeo.attributes.position.getY(i) / 9; const c = new THREE.Color('#dff1fb').lerp(new THREE.Color('#8ecae6'), (1 - y) / 2); bgCol.push(c.r, c.g, c.b); }
    bgGeo.setAttribute('color', new THREE.Float32BufferAttribute(bgCol, 3));
    const backdrop = new THREE.Mesh(bgGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false }));
    backdrop.position.copy(H0); backdrop.renderOrder = -1; micro.add(backdrop);

    // ---- label anchors ----
    const tag = name => { const o = new THREE.Object3D(); o.name = name; root.add(o); return o; };
    const crystalTag = tag('crystalTag'), naTag = tag('naTag'), clTag = tag('clTag'), waterTag = tag('waterTag'), shellTag = tag('shellTag'), glassTag = tag('glassTag');
    glassTag.position.set(3.6, 12.6, 0);
    const pickNa = nas.find(i => i.edge === 1 && i.site.y > H0.y), pickCl = cls.find(i => i.edge === 2 && i.site.y > H0.y);
    const firstOut = [...ions].sort((a, b) => a.rel - b.rel)[3];

    root.userData.frame = new THREE.Box3(new THREE.Vector3(-16, 0, -6), new THREE.Vector3(8, 17, 5));

    const nOff = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), p2 = new THREE.Vector3(), e = new THREE.Euler();
    root.userData.update = t => {
      const state = {};
      // the kitchen fades away as we dive in; the molecule world fades in
      const fade = 1 - smooth((t - 3.7) / .9), inside = smooth((t - 4.2) / .7);
      for (const [m, base] of fades) m.opacity = base * fade;
      for (const o of [glassModel, table, boxModel]) o.visible = fade > .01;
      spoonRig.visible = t < 2.4;
      glassModel.traverse(o => { if (o.isMesh && (o.name === 'water' || o.name === 'glassBody')) o.material.userData.fade = fade; });
      glassTag.visible = fade > .3;

      // spoon
      const sp = spoonAt(t); spoonRig.position.copy(sp.p); spoonRig.rotation.set(0, 0, sp.tilt);
      for (const m of spoonMats) m.opacity = 1 - smooth((t - 1.9) / .4);

      // grains
      let seen = 0;
      for (let g = 1; g < N_GRAINS; g++) {
        const s = grainAt(g, t, p) * (t > 3.6 ? 0 : 1);
        if (s > .05 && t > gdat[g].rel) seen++;
        e.copy(gdat[g].rot); e.x += t * gdat[g].spin; q.setFromEuler(e);
        grains.setMatrixAt(g, m4.compose(p, q, sc.setScalar(Math.max(1e-4, s))));
      }
      grains.setMatrixAt(0, m4.makeScale(1e-4, 1e-4, 1e-4)); grains.instanceMatrix.needsUpdate = true;
      grainAt(0, t, p); hero.position.copy(p); hero.rotation.set(.4 + t * .3, .7 + t * .2, .2);
      spoonRig.position.copy(sp.p); spoonRig.rotation.set(0, 0, sp.tilt);   // grainAt borrowed the rig
      hero.material.userData.fade = 1 - smooth((t - 4.3) / .5); hero.visible = hero.material.userData.fade > .01;
      grains.visible = t < 3.6;
      state.grains = seen + 1;
      crystalTag.position.copy(t < 4.5 ? hero.position : H0).y += .32; crystalTag.visible = t < 8.5;

      // the molecule world
      micro.visible = inside > .01;
      backdrop.material.opacity = inside * .97;
      for (const mat of [naMesh.material, clMesh.material, oMesh.material, hMesh.material, shellMat]) mat.userData.fade = inside;
      let freed = 0, ni = 0, ci = 0;
      for (let i = 0; i < ions.length; i++) {
        const ion = ions[i]; ionPos(ion, t, p); ion.now = ion.now || new THREE.Vector3(); ion.now.copy(p);
        if (t > ion.rel) freed++;
        m4.makeTranslation(p.x, p.y, p.z);
        if (ion.na) naMesh.setMatrixAt(ni++, m4); else clMesh.setMatrixAt(ci++, m4);
        const g = smooth((t - ion.rel) / .6) * (ion.na ? .17 : .2);
        shells.setMatrixAt(i, m4.compose(p, q.identity(), sc.setScalar(Math.max(1e-4, g))));
      }
      naMesh.instanceMatrix.needsUpdate = clMesh.instanceMatrix.needsUpdate = shells.instanceMatrix.needsUpdate = true;
      state.freed = freed;
      naTag.position.copy(pickNa.now).y += .07; naTag.visible = inside > .5;
      clTag.position.copy(pickCl.now).y += .09; clTag.visible = inside > .5;
      shellTag.position.copy(firstOut.now).y += .2; shellTag.visible = t > firstOut.rel + .4;

      for (let w = 0; w < NW; w++) {
        const wd = waters[w];
        p.set(Math.sin(t * wd.f[0] + wd.phase), Math.sin(t * wd.f[1] + wd.phase * 2), Math.cos(t * wd.f[2] + wd.phase)).multiplyScalar(.06).add(wd.base);
        q.setFromAxisAngle(wd.axis, wd.phase + t * wd.spin);
        if (wd.ion) {
          const u = smooth((t - (wd.ion.rel - 1)) / .85);
          if (u > 0) {
            const io = wd.ion.now;
            if (wd.ion.na) { p2.copy(io).addScaledVector(wd.off, R_NA + R_O + .006); qa.setFromUnitVectors(UP, wd.off); }
            else { p2.copy(io).addScaledVector(wd.off, R_CL + R_H + D_OH + .004); qa.setFromUnitVectors(H1DIR, nOff.copy(wd.off).negate()); }
            p.lerp(p2, u); q.slerp(qa, u);
          }
        }
        const show = wd.ion ? Math.max(1e-4, smooth((t - (wd.ion.rel - 1.7)) / .5)) : 1;
        oMesh.setMatrixAt(w, m4.compose(p, q, sc.setScalar(show)));
        for (let h = 0; h < 2; h++) { p2.copy(H_LOCAL[h]).multiplyScalar(show).applyQuaternion(q).add(p); hMesh.setMatrixAt(w * 2 + h, m4.compose(p2, q, sc.setScalar(show))); }
        if (w === NW - 1) { waterTag.position.copy(p).y += .08; waterTag.visible = inside > .5; }
      }
      oMesh.instanceMatrix.needsUpdate = hMesh.instanceMatrix.needsUpdate = true;
      world._state = state;
    };
    root.userData.update(0);
    return root;
  },

  parts: [
    {
      id: 'crystal', name: 'The salt crystal', sci: 'An ionic lattice', layer: 'Crystal', meshes: ['heroGrain', 'grains'], label: 'crystalTag', color: '#94a3b8', at: 5.2,
      teach: [
        'Look closely at table salt and every grain is a tiny cube. That is not an accident.',
        'Salt is sodium chloride (NaCl). Inside a grain, sodium and chloride sit in a perfect 3D grid, taking turns like the squares of a chessboard in every direction. This grid is called a crystal lattice.',
        'The grid is built from cubes, so the grain grows as a cube too. One grain holds about a billion billion of these particles. Here we show just 64.'
      ],
      check: { q: 'Why are salt grains shaped like little cubes?', options: ['Factories cut them that way', 'The particles inside are stacked in a cube-shaped grid', 'Water shapes them'], answer: 1, why: 'The sodium and chloride particles stack in a cube-shaped grid, so the whole grain grows as a cube. The shape you see comes from the pattern you cannot see.' }
    },
    {
      id: 'sodium', name: 'Sodium ion (Na⁺)', sci: 'A positive ion', layer: 'Sodium', meshes: ['naIons'], label: 'naTag', color: '#8b5cf6', at: 5.6,
      teach: [
        'The purple balls are sodium. On its own, sodium is a soft, shiny metal that bursts into flames in water!',
        'In salt, every sodium atom has given away one tiny particle called an electron. Electrons are negative, so losing one leaves sodium with a positive charge. We write it Na⁺ and call it a sodium ion.',
        'Giving that electron away makes sodium calm and stable. That is why salt is safe to eat even though sodium metal is dangerous.'
      ],
      check: { q: 'Why does a sodium ion have a + sign?', options: ['It gained an electron', 'It lost an electron', 'It is hot'], answer: 1, why: 'Electrons are negative. Take one negative away and what is left is positive: Na⁺.' }
    },
    {
      id: 'chloride', name: 'Chloride ion (Cl⁻)', sci: 'A negative ion', layer: 'Chloride', meshes: ['clIons'], label: 'clTag', color: '#22c55e', at: 5.6,
      teach: [
        'The green balls are chloride. On its own, chlorine is a poisonous yellow-green gas.',
        'In salt, every chlorine atom has taken the electron that sodium gave away. One extra negative electron gives it a negative charge: Cl⁻, a chloride ion. Notice it is bigger than sodium.',
        'Opposite charges pull on each other, so every Na⁺ grips the Cl⁻ around it. That pull is called an ionic bond, and it is what holds the grain together.'
      ],
      check: { q: 'What holds a salt crystal together?', options: ['Glue between the grains', 'The pull between + sodium and − chloride', 'The water around it'], answer: 1, why: 'Positive sodium and negative chloride attract each other in every direction. That ionic bond keeps the grid locked together.' }
    },
    {
      id: 'water', name: 'Water molecule (H₂O)', sci: 'A polar molecule', layer: 'Water', meshes: ['waterO', 'waterH'], label: 'waterTag', color: '#ef4444', at: 6.2,
      teach: [
        'The red-and-white shapes are water molecules: one oxygen (red) and two hydrogens (white). H₂O. Notice they are bent, like a Mickey Mouse head.',
        'The oxygen pulls the shared electrons closer to itself. So the oxygen end is slightly negative and the hydrogen ends are slightly positive. Water is "polar": it has a negative end and a positive end, like a tiny magnet.',
        'Those charged ends are water\'s secret weapon against salt.'
      ],
      check: { q: 'Which part of a water molecule is slightly negative?', options: ['The oxygen', 'The hydrogens', 'Neither'], answer: 0, why: 'Oxygen pulls the electrons towards itself, so the oxygen end is slightly negative and the two hydrogen ends are slightly positive.' }
    },
    {
      id: 'shell', name: 'Water pulling ions away', sci: 'Dissolving', layer: 'Dissolving', meshes: ['shells'], label: 'shellTag', color: '#38bdf8', at: 8.5,
      teach: [
        'Watch the edges of the crystal. Water molecules crowd around the ions on the outside.',
        'Water\'s negative oxygen end points at positive sodium. Its positive hydrogen ends point at negative chloride. Opposites attract.',
        'Many water molecules pulling together beat the pull of the crystal, and the ion is carried away wrapped in a jacket of water (the glowing bubble). One by one, from the outside in, the crystal comes apart. That is dissolving.'
      ],
      check: { q: 'Which end of a water molecule grabs a sodium ion (Na⁺)?', options: ['The oxygen end (slightly negative)', 'The hydrogen end (slightly positive)', 'Any end'], answer: 0, why: 'Sodium is positive, so the slightly negative oxygen end is pulled towards it. Chloride is negative, so the hydrogen ends grab chloride instead.' }
    },
    {
      id: 'glass', name: 'Where did the salt go?', sci: 'Nothing disappears', layer: 'The glass', meshes: ['glassBody', 'water'], label: 'glassTag', color: '#0ea5e9', at: 2.8,
      teach: [
        'From the outside, the salt seems to vanish. Many people say it melted or disappeared. Neither is true.',
        'Melting needs heat: salt only melts at 801 °C! Here the water pulls the crystal apart into ions far too small to see, spread evenly through the glass.',
        'Nothing is lost. The water now tastes salty, and it weighs exactly the same as the water plus the salt you added. Leave it in the sun until the water evaporates and salt crystals come back.'
      ],
      check: { q: 'You dissolve 10 g of salt in 100 g of water. What does the salty water weigh?', options: ['100 g: the salt disappeared', '110 g', 'Less than 100 g'], answer: 1, why: 'Dissolving does not destroy anything. All the ions are still there, so the mass is 100 g + 10 g = 110 g.' }
    }
  ]
};
