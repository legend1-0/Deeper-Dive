// Deeper: explore a 3D object by turning it, pulling it apart and tapping its parts.
// Tapping a part teaches it in plain words first, then asks one quick question.
// The answers build an understanding map.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { skin } from './worlds/skin.js';
import { kick } from './worlds/maths.js';
import { salt } from './worlds/salt.js';
import { QUIZ } from './quiz.js';

{
  const WORLDS = [skin, kick, salt];
  const world = WORLDS.find(w => '#' + w.id === location.hash) || WORLDS[0];
  addEventListener('hashchange', () => location.reload());

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const answers = {};                       // part id -> option index picked
  const store = 'deeper:' + world.id;
  try { Object.assign(answers, JSON.parse(localStorage.getItem(store)) || {}); } catch {}
  const save = () => { try { localStorage.setItem(store, JSON.stringify(answers)); } catch {} };

  // ---------- header: subject + topic switcher ----------
  document.title = 'Deeper: ' + world.title;
  $('sub').textContent = world.subject + ' · ' + world.topic;
  $('topics').innerHTML = WORLDS.map(w => `<a href="#${w.id}" class="${w === world ? 'on' : ''}"><small>${esc(w.subject)}</small>${esc(w.topic)}</a>`).join('');
  $('topics').querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('ititle').textContent = world.title; $('itext').textContent = world.intro;

  // ---------- scene ----------
  // ?cap: frame-by-frame capture for demo videos (the page waits for window.__tick instead of the screen)
  const CAP = /[?&]cap/.test(location.search), phone = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true, preserveDrawingBuffer: CAP || location.search.includes('pdb') });
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));   // phones: fewer pixels, smoother
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(3, 6, 4); scene.add(key);
  if (world.shadows) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = phone ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    key.castShadow = true; key.shadow.mapSize.setScalar(phone ? 1024 : 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .01;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: .5, far: 30 });
  }
  const camera = new THREE.PerspectiveCamera(32, 1, .05, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: .08, enablePan: false, rotateSpeed: .8, autoRotate: !reduce && world.autoRotate !== false, autoRotateSpeed: .6 });

  // soft contact shadow under the model
  const sh = document.createElement('canvas'); sh.width = sh.height = 128;
  { const g = sh.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

  const size = 2.2;                          // every model is scaled so its longest side is 2 × size
  let fitDist = 12, offY = 0, selected = null;
  // on phones the dock (and the lesson sheet, when open) cover the bottom: shift the picture up
  const wantOffset = () => innerWidth >= 900 ? (selected ? -innerWidth * .12 : 0) : innerHeight * (selected ? (sceneRoot ? .2 : .27) : .09);
  function applyOffset() {
    const w = innerWidth, h = innerHeight;
    if (w >= 900) camera.setViewOffset(w, h, -offY, 0, w, h); else camera.setViewOffset(w, h, 0, offY, w, h);
    camera.updateProjectionMatrix();
  }
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight;
    applyOffset();
    fitDist = size * 1.35 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, Math.max(.62, camera.aspect)) * 1.12 * (world.fit || 1);
    controls.minDistance = fitDist * (world.minZoom ?? .25); controls.maxDistance = fitDist * 2;
  }
  addEventListener('resize', resize);

  // ---------- model ----------
  let model = null, sceneRoot = null;     // sceneRoot: a scene that plays over time (maths)
  const parts = world.parts.map(p => ({ ...p, names: p.meshes, group: new THREE.Group(), meshes: [], mats: [], opacity: 1, visible: true, pos: new THREE.Vector3(), lab: new THREE.Vector3() }));
  const byMesh = new Map();

  // A model file ships as JSON holding a base64 GLB: the page's security rules allow fetching
  // its own .json files but not WebAssembly decoders or data: URLs, so we unpack it ourselves.
  async function loadFile(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const total = +res.headers.get('content-length') || 0, reader = res.body.getReader(), chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      chunks.push(value); got += value.length;
      $('pct').textContent = total ? Math.round(got / total * 100) + '%' : (got / 1e6).toFixed(1) + ' MB';
    }
    const { glb } = JSON.parse(new TextDecoder().decode(await new Blob(chunks).arrayBuffer()));
    const bin = Uint8Array.from(atob(glb), c => c.charCodeAt(0));
    // textures sit next to the file as plain images, which the page may fetch
    return (await new GLTFLoader().parseAsync(bin.buffer, url.slice(0, url.lastIndexOf('/') + 1))).scene;
  }
  const source = world.model ? loadFile(world.model) : Promise.resolve(world.build(THREE, loadFile));

  source.then(root => {
    root.updateMatrixWorld(true);
    const keep = new THREE.Box3();
    if (root.userData.frame) keep.copy(root.userData.frame);   // a scene can say which part of it to frame
    else root.traverse(o => { if (o.isMesh && !(world.drop || []).includes(o.name)) keep.expandByObject(o); });
    const dims = keep.getSize(new THREE.Vector3()), c = keep.getCenter(new THREE.Vector3());
    const s = size * 2 / Math.max(dims.x, dims.y, dims.z);
    const fit = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
    model = new THREE.Group(); scene.add(model);
    const meshes = []; root.traverse(o => o.isMesh && meshes.push(o));
    if (world.timeline) {
      // a scene keeps its own layout and colours; parts just point at its objects
      fit.decompose(root.position, root.quaternion, root.scale); model.add(root); sceneRoot = root;
      for (const p of parts) for (const name of p.names) {
        const o = root.getObjectByName(name); if (!o) { console.warn('missing object', name); continue; }
        o.traverse(m => { if (!m.isMesh) return; m.material.transparent = true; m.material.userData.base ??= m.material.opacity; p.mats.push(m.material); p.meshes.push(m); byMesh.set(m, p); });
      }
      for (const p of parts) if (p.label) p.anchor = root.getObjectByName(p.label);
      shadow.visible = false;
    } else for (const p of parts) {
      model.add(p.group);
      const color = new THREE.Color(p.color);
      for (const name of p.names) {
        const m = meshes.find(x => x.name === name); if (!m) { console.warn('missing mesh', name); continue; }
        if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
        // model-file positions are quantised int16, so move the mesh object, never the vertex data
        fit.clone().multiply(m.matrixWorld).decompose(m.position, m.quaternion, m.scale);
        m.userData.base = m.position.clone();
        m.userData.centre = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).sub(m.position);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: world.model ? .62 : .45, metalness: 0, envMapIntensity: .9, transparent: true, side: THREE.DoubleSide });
        m.material = mat; p.mats.push(mat);
        m.traverse(o => { if (o.userData.edges) p.mats.push(o.material); });
        p.meshes.push(m); p.group.add(m); byMesh.set(m, p);
      }
    }
    shadow.position.y = -dims.y * s / 2 - .05; shadow.scale.setScalar(size * 2.8);
    resize();
    const [vx, vy, vz] = world.view || [.55, .28, .8], len = Math.hypot(vx, vy, vz);
    camera.position.set(vx / len * fitDist, vy / len * fitDist, vz / len * fitDist);
    controls.target.set(0, 0, 0); controls.update();
    $('loading').remove();
    buildUI();
  }).catch(err => { $('loading').textContent = 'Could not load the 3D model. Please refresh.'; console.error(err); });

  // ---------- time (scenes that play, like the kick) ----------
  const T_MIN = world.timeline?.min ?? 0, T_SPAN = world.timeline ? world.timeline.max - T_MIN : 1;
  let time = T_MIN, timeTarget = T_MIN, playing = false, lastNow = 0;
  if (world.timeline) {
    $('dlabel').textContent = world.timeline.label; $('explode').max = 1000; $('explode').value = 0;
    $('play').hidden = false; $('readout').hidden = false;
    $('hint').textContent = 'Press play · Drag to turn · Tap anything';
  }
  const setPlaying = on => { playing = on; $('play').textContent = on ? 'Pause' : 'Play ▶'; if (on && timeTarget >= world.timeline.max - 1e-3) time = timeTarget = T_MIN; };
  $('play').addEventListener('click', () => { setPlaying(!playing); firstTouch(); });

  // ---------- intro card ----------
  const explore = () => { $('intro').hidden = true; $('hint').hidden = false; if (world.timeline) setPlaying(true); };
  $('start').addEventListener('click', () => qs.pre || !quiz ? explore() : startQuiz('pre'));
  $('skipq').addEventListener('click', explore);

  // ---------- explode ----------
  let explode = 0, explodeTarget = 0;
  const spread = world.spread ?? 2.1;
  $('explode').addEventListener('input', e => {
    firstTouch();
    if (world.timeline) { setPlaying(false); timeTarget = T_MIN + e.target.value / 1000 * T_SPAN; return; }
    explodeTarget = e.target.value / 100; $('epct').textContent = e.target.value + '%';
  });

  // ---------- layers ----------
  const layers = [...new Set(world.parts.map(p => p.layer))];
  const layerOn = Object.fromEntries(layers.map(l => [l, true]));
  let isolated = null;

  function buildUI() {
    $('chips').innerHTML = layers.map(l => {
      const col = world.parts.find(p => p.layer === l).color;
      return `<button data-l="${esc(l)}" aria-pressed="true"><i style="background:${col}"></i>${esc(l)}</button>`;
    }).join('');
    $('labels').innerHTML = parts.map(p => `<button data-p="${p.id}"><i style="background:${p.color}"></i>${esc(p.name)}</button>`).join('');
    const credits = [].concat(world.credit || []);
    if (credits.length) {
      $('credit').parentElement.innerHTML = credits.map(c => `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.text)}</a>`).join('<br>');
      $('info').hidden = false;
    }
    updateScore();
  }
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const l = b.dataset.l;
    if (world.timeline) return select(parts.find(p => p.layer === l)); // in a scene the chips are "teach me this" buttons
    layerOn[l] = !layerOn[l]; b.setAttribute('aria-pressed', layerOn[l]);
    isolated = null; if (selected) renderCard();
  });
  $('labels').addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(parts.find(p => p.id === b.dataset.p)); });

  // ---------- picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; firstTouch(); });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const pickable = parts.filter(p => p.visible && (!selected || p === selected || p.opacity > .5)).flatMap(p => p.meshes);
    const hit = ray.intersectObjects(pickable, false)[0];
    select(hit ? byMesh.get(hit.object) : null);
  });
  function firstTouch() { controls.autoRotate = false; $('hint').hidden = true; $('intro').hidden = true; }

  // ---------- lesson sheet: learn first, then check ----------
  let stage = 'learn';                       // learn → check → done
  function select(p) {
    selected = p;
    if (!p) { $('sheet').hidden = true; return; }
    firstTouch();
    if (world.timeline && p.at !== undefined) { setPlaying(false); timeTarget = p.at; }   // show the moment this part is about
    stage = answers[p.id] === undefined ? 'learn' : 'done';
    $('sheet').hidden = false; $('sheet').scrollTop = 0;
    $('sci').textContent = p.sci;
    $('pname').textContent = p.name;
    renderCard();
  }
  function renderCard() {
    const p = selected, pick = answers[p.id];
    $('teach').innerHTML = p.teach.map(t => `<p>${esc(t)}</p>`).join('');
    $('learn').hidden = stage === 'check';
    $('tocheck').hidden = stage !== 'learn';
    $('check').hidden = stage !== 'check';
    $('result').hidden = stage !== 'done';
    if (stage === 'check') {
      $('q').textContent = p.check.q;
      $('opts').innerHTML = p.check.options.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join('');
    }
    if (stage === 'done') {
      const ok = pick === p.check.answer, v = $('verdict');
      v.className = 'verdict ' + (ok ? 'ok' : 'no');
      v.textContent = (ok ? 'Correct! ' : 'Not quite. ') + p.check.why;
      $('again').hidden = ok;
    }
    $('isolate').hidden = isolated === p; $('all').hidden = !isolated;
  }
  $('tocheck').addEventListener('click', () => { stage = 'check'; renderCard(); $('sheet').scrollTop = 0; });
  $('opts').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !selected) return;
    answers[selected.id] = +b.dataset.k; save(); stage = 'done'; renderCard(); updateScore();
    // after a few lessons, invite the learner to measure what changed
    $('nudge').hidden = !(quiz && qs.pre && !qs.post && Object.keys(answers).length >= 3);
  });
  $('nudge').addEventListener('click', () => startQuiz('post'));
  $('again').addEventListener('click', () => { delete answers[selected.id]; save(); stage = 'check'; renderCard(); updateScore(); });
  $('close').addEventListener('click', () => select(null));
  $('isolate').addEventListener('click', () => { isolated = selected; renderCard(); });
  $('all').addEventListener('click', () => {
    isolated = null; layers.forEach(l => layerOn[l] = true);
    document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', 'true'));
    if (selected) renderCard();
  });

  // ---------- understanding map ----------
  function updateScore() {
    const right = parts.filter(p => answers[p.id] === p.check.answer).length;
    $('score').textContent = `${right} / ${parts.length} understood`;
  }
  const openMap = () => {
    const tried = parts.filter(p => answers[p.id] !== undefined).length;
    $('msum').textContent = tried ? `You have checked ${tried} of ${parts.length} parts. Tap a part to learn it again.` : 'Tap any part, learn it, then answer its question to fill in your map.';
    $('mquiz').hidden = !quiz;
    $('mquiz').textContent = !qs.pre ? 'Take the 1-minute quiz' : !qs.post ? 'Finished exploring? Take the after quiz' : 'See your before and after result';
    $('mlist').innerHTML = parts.map(p => {
      const a = answers[p.id], st = a === undefined ? 'skip' : a === p.check.answer ? 'ok' : 'no';
      const note = { ok: 'Understood', no: `You answered: "${esc(p.check.options[a])}"`, skip: 'Not learned yet' }[st];
      return `<li class="${st}"><button data-p="${p.id}"><span class="mk">${{ ok: '✓', no: '✗', skip: '·' }[st]}</span><span><b>${esc(p.name)}</b><small>${note}</small></span></button></li>`;
    }).join('');
    $('map').hidden = false;
  };
  $('score').addEventListener('click', openMap);
  $('info').addEventListener('click', openMap);
  $('mlist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('map').hidden = true; select(parts.find(p => p.id === b.dataset.p)); });
  $('mclose').addEventListener('click', () => $('map').hidden = true);
  $('map').addEventListener('click', e => { if (e.target === $('map')) $('map').hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') { $('map').hidden = true; select(null); } });

  // ---------- before/after quiz: measures what one visit teaches ----------
  // Same questions before and after exploring. Nothing is sent anywhere: the learner shares
  // their own result (WhatsApp, copy) with whoever is running the test.
  const quiz = QUIZ[world.id], qstore = 'deeper:quiz:' + world.id;
  let qs = {}; try { qs = JSON.parse(localStorage.getItem(qstore)) || {}; } catch {}
  const qsave = () => { try { localStorage.setItem(qstore, JSON.stringify(qs)); } catch {} };
  const qscore = r => r.a.filter((x, k) => x === quiz[k].answer).length;
  let qrun = null;                           // { phase: 'pre' | 'post', i, a: [] }
  if (quiz && !qs.pre) { $('start').textContent = 'Take the 1-minute quiz first'; $('skipq').hidden = false; }

  function startQuiz(phase) {
    if (phase === 'post' && qs.post) return showResult();
    qrun = { phase, i: 0, a: [] };
    select(null); $('map').hidden = true; $('intro').hidden = true; $('quiz').hidden = false;
    $('qkick').textContent = phase === 'pre' ? 'Before you explore' : 'After exploring';
    $('qtitle').textContent = world.title;
    renderQuiz();
  }
  function renderQuiz() {
    const { i } = qrun, n = quiz.length;
    if (i < n) {
      const q = quiz[i];
      $('qbody').innerHTML = `<p class="qstep">Question ${i + 1} of ${n}</p><div class="qbar"><i style="width:${i / (n + 1) * 100}%"></i></div>
        <p class="q">${esc(q.q)}</p><div class="qopts">${q.options.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join('')}
        <button data-k="-1" class="idk">I don't know</button></div>`;
    } else {
      $('qbody').innerHTML = `<p class="qstep">Last one</p><div class="qbar"><i style="width:${n / (n + 1) * 100}%"></i></div>
        <p class="q">How well could you explain this topic to a friend right now?</p>
        <div class="conf">${[1, 2, 3, 4, 5].map(k => `<button data-c="${k}">${k}</button>`).join('')}</div>
        <p class="conflab"><span>Not at all</span><span>Very well</span></p>`;
    }
  }
  $('qbody').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !qrun) return;
    if (b.dataset.k !== undefined) { qrun.a.push(+b.dataset.k); qrun.i++; return renderQuiz(); }
    if (b.dataset.c) {
      qs[qrun.phase] = { a: qrun.a, c: +b.dataset.c, t: Date.now() }; qsave();
      if (qrun.phase === 'post') return showResult();
      $('qbody').innerHTML = `<p class="q">Thanks! Now explore.</p>
        <p class="msub">Tap the parts to learn them. When you are done, tap your score (top right) and take the same quiz again to see what changed.</p>
        <button id="qgo" class="primary">Start exploring</button>`;
      $('start').textContent = 'Start exploring'; $('skipq').hidden = true;
    }
    if (b.id === 'qgo') { $('quiz').hidden = true; qrun = null; explore(); }
    if (b.id === 'qshare') shareResult();
    if (b.id === 'qcopy') { navigator.clipboard?.writeText(resultText()); b.textContent = 'Copied ✓'; }
    if (b.id === 'qreset' && confirm('Clear this phone\'s answers for the next person?')) {
      try { localStorage.removeItem(qstore); localStorage.removeItem(store); } catch {}
      location.reload();
    }
  });
  function resultText() {
    const { pre, post } = qs, bits = r => r.a.map((x, k) => +(x === quiz[k].answer)).join('');
    const mins = Math.max(1, Math.round((post.t - pre.t) / 60000));
    const right = parts.filter(p => answers[p.id] === p.check.answer).length;
    return `Deeper test result\n${world.subject}: ${world.topic}\nBefore: ${qscore(pre)}/${quiz.length}\nAfter: ${qscore(post)}/${quiz.length}\n` +
      `Confidence: ${pre.c}/5 → ${post.c}/5\nTime exploring: ${mins} min\nLessons understood: ${right}/${parts.length}\nCode: ${bits(pre)}-${bits(post)}`;
  }
  function shareResult() {
    const text = resultText();
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  function showResult() {
    const { pre, post } = qs, n = quiz.length, b = qscore(pre), a = qscore(post);
    select(null); $('map').hidden = true; $('quiz').hidden = false;
    $('qkick').textContent = 'Your result'; $('qtitle').textContent = world.title;
    const mark = x => x ? '<b class="ok">✓</b>' : '<b class="no">✗</b>';
    $('qbody').innerHTML = `<div class="ba"><div><small>Before</small><strong>${b}/${n}</strong></div><span>→</span><div><small>After</small><strong>${a}/${n}</strong></div></div>
      <p class="msub">How well you could explain it: ${pre.c}/5 before, ${post.c}/5 after.</p>
      <ol class="qlist">${quiz.map((q, k) => `<li><span>${mark(pre.a[k] === q.answer)}${mark(post.a[k] === q.answer)}</span><p>${esc(q.q)}<small>Answer: ${esc(q.options[q.answer])}</small></p></li>`).join('')}</ol>
      <p class="msub">Helping test Deeper? Send this result to the person who asked you.</p>
      <div class="acts"><button id="qshare" class="primary">Send my result</button><button id="qcopy">Copy</button></div>
      <button id="qreset" class="link">Next person: clear this phone's answers</button>`;
  }
  $('mquiz').addEventListener('click', () => startQuiz(qs.pre ? 'post' : 'pre'));
  const qhide = () => { $('quiz').hidden = true; qrun = null; };
  $('qclose').addEventListener('click', qhide);
  $('quiz').addEventListener('click', e => { if (e.target === $('quiz')) qhide(); });

  // ---------- frame loop ----------
  const v = new THREE.Vector3(), focus = new THREE.Vector3(), tmp = new THREE.Vector3();
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  let lastTouch = -1e9; controls.addEventListener('start', () => lastTouch = performance.now());
  const bx = new THREE.Box3();
  let lastRead = '';
  const tick = now => {
    if (sceneRoot) {
      const dt = Math.min(.05, (now - (lastNow || now)) / 1000); lastNow = now;
      if (playing) { timeTarget = Math.min(world.timeline.max, timeTarget + dt); if (timeTarget >= world.timeline.max) setPlaying(false); time = timeTarget; }
      else time += (timeTarget - time) * (reduce ? 1 : .25);
      sceneRoot.userData.update(time);
      $('explode').value = Math.round((timeTarget - T_MIN) / T_SPAN * 1000);
      $('epct').textContent = time.toFixed(2) + ' s';
      const r = world.readout(time).join('\n');
      if (r !== lastRead) { lastRead = r; $('readout').innerHTML = world.readout(time).map((l, i) => `<${i ? 'span' : 'b'}>${esc(l)}</${i ? 'span' : 'b'}>`).join(''); }
    }
    explode += (explodeTarget - explode) * (reduce ? 1 : .12);
    const e = explode * explode * (3 - 2 * explode);
    const portrait = camera.aspect < 1;
    // pulled apart, the model needs more room: shrink it a little; on tall screens spread it more vertically
    if (model) model.scale.setScalar(1 / (1 + e * (portrait ? .75 : .6)));
    const k = model ? model.scale.x : 1;
    for (const p of parts) {
      p.visible = isolated ? p === isolated : layerOn[p.layer];
      const d = p.dir || [0, 0, 0];
      p.group.position.set(d[0] * (portrait ? .62 : 1), d[1] * (portrait ? 1.15 : 1), d[2] * (portrait ? .62 : 1)).multiplyScalar(e * spread);
      p.pos.set(0, 0, 0);
      if (sceneRoot) { bx.makeEmpty(); p.meshes.forEach(m => bx.expandByObject(m)); bx.getCenter(p.pos); p.anchor ? p.anchor.getWorldPosition(p.lab) : p.lab.copy(p.pos); }
      else for (const m of p.meshes) {
        if (m.userData.dir) m.position.copy(m.userData.base).addScaledVector(v.fromArray(m.userData.dir), e * spread * size);
        p.pos.add(v.copy(m.position).add(m.userData.centre));
      }
      if (!sceneRoot) p.pos.divideScalar(p.meshes.length || 1).add(p.group.position).multiplyScalar(k);
      // a part made of pieces that fly apart is labelled on its first piece
      if (p.meshes[0] && !sceneRoot) p.lab.copy(p.meshes[0].position).add(p.meshes[0].userData.centre).add(p.group.position).multiplyScalar(k);
      const want = !p.visible ? 0 : !selected || p === selected ? 1 : sceneRoot ? .35 : .08;
      p.opacity += (want - p.opacity) * (reduce ? 1 : .15);
      p.group.visible = p.opacity > .01;
      for (const m of p.mats) { m.opacity = p.opacity * (m.userData.base ?? 1) * (m.userData.fade ?? 1); m.depthWrite = p.opacity > .9 && (m.userData.base ?? 1) >= 1 && (m.userData.fade ?? 1) > .9; m.emissive?.set(p === selected ? 0x222222 : 0); }
    }
    // glide the orbit centre to the selected part
    // a scene stays whole when a part is open (it zooms out to fit above the sheet); a model glides to the part
    if (selected && !sceneRoot) focus.copy(selected.pos); else focus.set(0, 0, 0);
    // a scene with a camera shot follows the action, until the person turns the view themselves
    let wantDist = 0;
    if (sceneRoot && world.shot && now - lastTouch > 5000) {
      const s = world.shot(selected ? (selected.at ?? world.timeline.max) : time, innerWidth < innerHeight);
      focus.copy(sceneRoot.localToWorld(v.fromArray(s.at))); wantDist = fitDist * s.zoom;
    }
    const wz = sceneRoot && selected && innerWidth < 900 ? .75 : 1;
    if (Math.abs(camera.zoom - wz) > .002) { camera.zoom += (wz - camera.zoom) * (reduce ? 1 : .12); camera.updateProjectionMatrix(); }
    const ow = wantOffset();
    if (Math.abs(ow - offY) > .5) { offY += (ow - offY) * (reduce ? 1 : .12); applyOffset(); }
    tmp.copy(controls.target); controls.target.lerp(focus, reduce ? 1 : .08);
    if (wantDist) {   // move the camera with its target, then ease the distance
      camera.position.add(tmp.sub(controls.target).negate());
      const d = camera.position.distanceTo(controls.target), nd = d + (wantDist - d) * (reduce ? 1 : .06);
      camera.position.sub(controls.target).setLength(nd).add(controls.target);
    }
    controls.update();
    shadow.material.opacity = 1 - e * .6;
    renderer.render(scene, camera);

    // floating name labels once the model is pulled apart
    const lab = $('labels').children; const boxes = [];
    for (let i = 0; i < lab.length; i++) {
      const p = parts[i], el = lab[i];
      v.copy(p.lab).project(camera);
      const on = (sceneRoot || e > .45) && p.tag !== false && p.visible && (!selected || p === selected) && v.z < 1 && (!sceneRoot || (Math.abs(v.x) < .95 && Math.abs(v.y) < .95 && shown(p.anchor || p.meshes[0])));
      el.style.opacity = on ? 1 : 0; el.style.pointerEvents = on ? 'auto' : 'none';
      if (on) boxes.push({ el, w: (el._w ||= el.offsetWidth) + 6, h: (el._h ||= el.offsetHeight) + 6,
        x: Math.min(innerWidth - el._w / 2 - 8, Math.max(el._w / 2 + 8, (v.x * .5 + .5) * innerWidth)),
        y: Math.max(130, (-v.y * .5 + .5) * innerHeight - (sceneRoot ? 26 : 0)) });
    }
    // nudge labels that sit on top of each other apart, up and down
    for (let pass = 0; pass < 6; pass++) for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j], ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 - Math.abs(a.y - b.y);
      if (ox > 0 && oy > 0) { const s = a.y <= b.y ? 1 : -1; a.y = Math.max(130, a.y - s * oy / 2); b.y = Math.max(130, b.y + s * oy / 2); }
    }
    for (const b of boxes) b.el.style.transform = `translate(${b.x}px,${b.y}px) translate(-50%,-50%)`;
    if (!CAP) requestAnimationFrame(tick);
  };
  resize();
  if (CAP) { let capNow = 0; window.__tick = ms => tick(capNow += ms); } else requestAnimationFrame(tick);
}
