// createRobotIsland — plain three.js scene: a floating island with 3 agent robots.
// Works in Next.js (pass ES-module three) and in plain browsers (pass the THREE global).
//
//   const scene = createRobotIsland({ THREE, RoomEnvironment, container, agents })
//   island.setActive("scout")   // that robot talks, the others turn to look at it
//   island.setRunning(false)    // everyone goes calm / idle
//   island.dispose()

import { buildToyRobot } from "./buildToyRobot";
import { buildIsland } from "./buildIsland";

export function createRobotIsland({ THREE, RoomEnvironment, container, agents, onReady }) {
  const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- renderer / camera ---------- */
  // treat hex colours as sRGB on older three builds too (r152+ does this by default)
  if (THREE.ColorManagement && "legacyMode" in THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  else renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = "block";

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const camBase = new THREE.Vector3(0, 3.4, 11.6);
  const lookAt = new THREE.Vector3(0, 0.55, 0);
  camera.position.copy(camBase);

  if (RoomEnvironment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0xc9b9a6, 0.45));
  const sun = new THREE.DirectionalLight(0xfff3e2, 1.9);
  sun.position.set(4, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -5; sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5;
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xbfd8ff, 0.7);
  rim.position.set(-6, 4, -6);
  scene.add(rim);

  /* ---------- island ---------- */
  const world = new THREE.Group();
  scene.add(world);
  const islandApi = buildIsland(THREE);
  const island = islandApi.group;
  world.add(island);

  /* ---------- soft clouds drifting around ---------- */
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
  const clouds = [];
  const makeCloud = (scale) => {
    const g = new THREE.Group();
    [[0, 0, 0, 0.55], [0.55, -0.08, 0.05, 0.42], [-0.55, -0.1, 0, 0.4], [0.2, 0.25, -0.05, 0.38]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), cloudMat);
      m.position.set(x, y, z);
      g.add(m);
    });
    g.scale.setScalar(scale);
    return g;
  };
  [[5.2, 2.6, -2.5, 0.9, 0], [-5.4, 1.2, -1.5, 1.1, 2.1], [4.4, -0.6, 1.5, 0.7, 4.2], [-4.6, 3.4, -3, 0.6, 1.2]].forEach(([x, y, z, s, phase]) => {
    const c = makeCloud(s);
    c.position.set(x, y, z);
    c.userData = { x, y, phase };
    scene.add(c);
    clouds.push(c);
  });

  /* ---------- sparkles ---------- */
  const sparkGeo = new THREE.BufferGeometry();
  const N = 70, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() * 3.5;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 4 - 0.5; pos[i * 3 + 2] = Math.sin(a) * r - 1;
  }
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.8 }));
  scene.add(sparks);

  /* ---------- robots ---------- */
  // main robot at the back, two helpers in front, turned toward it
  const SLOTS = [
    { pos: [0, 0.19, -0.55], height: 1.95 },
    { pos: [-1.6, 0.19, 0.95], height: 1.3 },
    { pos: [1.6, 0.19, 0.95], height: 1.3 },
  ];
  // charcoal main robot, cream and light-purple helpers
  const STYLES = [
    { body: 0x67696d, trim: 0x55575b, screen: 0x232529 },
    { body: 0xefe6d2, trim: 0xdccfb5, screen: 0x1f2024 },
    { body: 0xcdbff2, trim: 0xb3a2e6, screen: 0x1f1d26 },
  ];
  const robots = [];
  let activeId = null;
  let running = true;

  const ringGeo = new THREE.RingGeometry(0.5, 0.62, 48);
  const dotGeo = new THREE.SphereGeometry(0.055, 12, 10);

  agents.slice(0, 3).forEach((agent, i) => {
    const slot = SLOTS[i];
    const bot = buildToyRobot(THREE, { ...STYLES[i], ...(agent.robot || {}) });
    bot.root.scale.setScalar(slot.height / bot.height);
    const holder = new THREE.Group();
    holder.position.set(...slot.pos);
    holder.add(bot.root);
    island.add(holder);

    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: agent.color, transparent: true, opacity: 0, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    ring.scale.setScalar(slot.height / 1.5);
    holder.add(ring);
    const dots = new THREE.Group();
    for (let d = 0; d < 3; d++) {
      const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: agent.color, transparent: true, opacity: 0 }));
      m.position.x = (d - 1) * 0.16;
      dots.add(m);
    }
    dots.position.y = slot.height + 0.3;
    holder.add(dots);

    robots.push({
      id: agent.id, holder, bot, ring, dots, phase: i * 1.7,
      accent: new THREE.Color(agent.color), warm: new THREE.Color(0xffe9a0),
      yaw: 0, headYaw: 0, blinkIn: 1 + Math.random() * 3, blinkT: -1, gesture: null, gestureT: 0, nextGesture: 2 + Math.random() * 3,
    });
  });
  // soften studio reflections on everything except the glossy visors
  scene.traverse((o) => { if (o.material && "envMapIntensity" in o.material) o.material.envMapIntensity = o.material.metalness > 0.3 ? 1.3 : 0.45; });
  robots.forEach((r, i) => { r.baseYaw = i === 0 ? 0 : faceYaw(r, robots[0]) * 0.32; r.yaw = r.baseYaw; r.holder.rotation.y = r.yaw; });
  if (onReady) setTimeout(onReady, 0);

  function faceYaw(from, to) {
    const a = from.holder.position, b = to.holder.position;
    return Math.atan2(b.x - a.x, b.z - a.z);
  }

  /* ---------- resize + pointer parallax ---------- */
  const pointer = { x: 0, y: 0 };
  const onPointer = (e) => {
    const rect = container.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer);

  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    camera.aspect = w / h;
    // pull back on tall/narrow screens so the whole island fits
    camera.position.z = camBase.z * Math.max(1, 0.85 / camera.aspect);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const m = reduceMotion ? 0 : 1;

    world.position.y = Math.sin(t * 0.8) * 0.08 * m;
    world.rotation.y = Math.sin(t * 0.15) * 0.12 * m;
    clouds.forEach((c) => {
      c.position.x = c.userData.x + Math.sin(t * 0.12 + c.userData.phase) * 0.6 * m;
      c.position.y = c.userData.y + Math.sin(t * 0.4 + c.userData.phase) * 0.12 * m;
    });
    sparks.rotation.y = t * 0.03 * m;
    islandApi.update(t, m);
    camera.position.x += ((camBase.x + pointer.x * 0.5 * m) - camera.position.x) * 0.04;
    camera.position.y += ((camBase.y - pointer.y * 0.3 * m) - camera.position.y) * 0.04;
    camera.lookAt(lookAt);

    const speaker = running ? robots.find((r) => r.id === activeId) : null;
    robots.forEach((r) => {
      const { body, head, arms, eyes, mChest } = r.bot;
      const isSpeaker = r === speaker;
      const tt = t + r.phase;

      // body: helpers face the main robot; the main robot turns a little toward the speaker
      let targetYaw = r.baseYaw;
      let lookTarget = null;
      if (speaker && !isSpeaker) lookTarget = speaker;
      if (!speaker && r !== robots[0]) lookTarget = robots[0];
      if (speaker && isSpeaker && r !== robots[0]) lookTarget = robots[0];
      if (r === robots[0] && lookTarget) targetYaw = faceYaw(r, lookTarget) * 0.45;
      r.yaw += (targetYaw - r.yaw) * 0.05;
      r.holder.rotation.y = r.yaw;

      // head turns the rest of the way toward whoever is talking
      let hy = 0;
      if (lookTarget) {
        const want = faceYaw(r, lookTarget) - r.yaw;
        hy = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(want), Math.cos(want)) * 0.55));
      }
      r.headYaw += (hy - r.headYaw) * 0.07;

      // idle life: breathing, gentle sway, head tilt, arm swing
      body.position.y = Math.sin(tt * 2.1) * 0.008 * m;
      body.rotation.z = Math.sin(tt * 0.9) * 0.025 * m;
      head.rotation.set(Math.sin(tt * 1.3) * 0.03 * m, r.headYaw, Math.sin(tt * 0.7) * 0.06 * m);
      arms[0].rotation.set(Math.sin(tt * 1.6) * 0.12 * m, 0, -0.38 - Math.sin(tt * 1.1) * 0.05 * m);
      arms[1].rotation.set(-Math.sin(tt * 1.6) * 0.12 * m, 0, 0.38 + Math.sin(tt * 1.1) * 0.05 * m);

      // speaker gestures: nod, wave, or both-arms "ta-da"
      if (isSpeaker && m) {
        r.nextGesture -= dt;
        if (!r.gesture && r.nextGesture <= 0) {
          r.gesture = ["nod", "wave", "nod", "tada"][Math.floor(Math.random() * 4)];
          r.gestureT = 0;
          r.nextGesture = 3.2 + Math.random() * 2.5;
        }
      }
      if (r.gesture) {
        r.gestureT += dt;
        const g = r.gestureT, ease = Math.sin(Math.min(1, g / 1.6) * Math.PI); // 0 → 1 → 0
        if (r.gesture === "nod") head.rotation.x += Math.sin(g * 9) * 0.12 * ease;
        if (r.gesture === "wave") {
          arms[1].rotation.z = 0.38 + 2.3 * ease;
          arms[1].rotation.x = Math.sin(g * 10) * 0.35 * ease;
          head.rotation.z += 0.12 * ease;
        }
        if (r.gesture === "tada") {
          arms[0].rotation.z = -0.38 - 1.5 * ease;
          arms[1].rotation.z = 0.38 + 1.5 * ease;
          body.position.y += 0.04 * ease;
        }
        if (g > 1.6) r.gesture = null;
      }

      // eyes: glance toward whoever they look at, blink now and then, squint happily while talking
      eyes.position.x += ((lookTarget ? Math.sign(r.headYaw || 0.001) * 0.07 : 0) - eyes.position.x) * 0.1;
      r.blinkIn -= dt;
      if (r.blinkIn <= 0 && r.blinkT < 0 && m) { r.blinkT = 0; r.blinkIn = 2.5 + Math.random() * 3.5; }
      let eyeY = 1;
      if (r.blinkT >= 0) {
        r.blinkT += dt;
        eyeY = Math.max(0.08, Math.abs(Math.cos(Math.min(1, r.blinkT / 0.18) * Math.PI)));
        if (r.blinkT > 0.18) r.blinkT = -1;
      }
      if (isSpeaker && m) eyeY *= 0.82 + Math.sin(t * 7) * 0.12;
      eyes.scale.y += (eyeY - eyes.scale.y) * 0.5;

      // lights: chest glows in the agent colour while talking
      mChest.emissive.lerpColors(r.warm, r.accent, isSpeaker ? 1 : 0);
      mChest.emissiveIntensity = isSpeaker ? 1.6 + Math.sin(t * 6) * 0.5 : 1.2;
      const glow = isSpeaker ? 0.55 + Math.sin(t * 4) * 0.25 : 0;
      r.ring.material.opacity += (glow - r.ring.material.opacity) * 0.1;
      r.dots.children.forEach((d, i) => {
        d.material.opacity += ((isSpeaker ? 1 : 0) - d.material.opacity) * 0.12;
        d.position.y = isSpeaker ? Math.max(0, Math.sin(t * 6 - i * 0.7)) * 0.08 : 0;
      });
    });
    renderer.render(scene, camera);
  };
  tick();

  return {
    setActive(id) { activeId = id; const r = robots.find((x) => x.id === id); if (r) r.nextGesture = 0.4; },
    setRunning(v) { running = v; },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((mm) => mm.dispose()); });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
