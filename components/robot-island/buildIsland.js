// buildIsland — a lush floating island: swaying grass, flowers, a flowering tree,
// a pond that spills over the front edge as a waterfall, a bench with a glowing laptop,
// layered rock underneath with hanging roots, and two butterflies.
// Returns { group, update(t, motion) }. Robots are added to `group` by the caller.

export function buildIsland(THREE) {
  // small seeded random so the island looks the same on every load
  let seed = 20261025;
  const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = 3.3, TOP = 0.19;
  const group = new THREE.Group();
  const timeU = { value: 0 };
  const updaters = [];

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const edgeWobble = (a) => 1 + Math.sin(a * 3) * 0.025 + Math.sin(a * 7 + 1) * 0.015;

  /* ---------- grass top, rounded grass lip, soil band ---------- */
  const topGeo = new THREE.CylinderGeometry(R, R * 0.97, 0.38, 96, 1);
  const tp = topGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), a = Math.atan2(z, x), k = edgeWobble(a);
    tp.setXYZ(i, x * k, tp.getY(i), z * k);
  }
  topGeo.computeVertexNormals();
  const grassTop = new THREE.Mesh(topGeo, mat(0x55aa3a));
  grassTop.receiveShadow = true;
  group.add(grassTop);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 0.995, 0.13, 14, 120), mat(0x4c9f35));
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.12;
  lip.scale.set(1, 1, 0.9);
  lip.receiveShadow = true;
  group.add(lip);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.985, R * 0.93, 0.34, 96), mat(0x9a6a45));
  soil.position.y = -0.3;
  group.add(soil);

  /* ---------- rocky underside with strata colours ---------- */
  const rockGeo = new THREE.ConeGeometry(R * 0.94, 2.9, 22, 7).toNonIndexed();
  const rp = rockGeo.attributes.position;
  const colors = [];
  const cTop = new THREE.Color(0xa87b52), cMid = new THREE.Color(0x8a5f40), cDeep = new THREE.Color(0x6a4a36);
  const jitter = new Map();
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
    const key = `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
    if (!jitter.has(key)) jitter.set(key, y > 1.4 ? 1 : 0.86 + rand() * 0.28);
    const j = jitter.get(key);
    rp.setXYZ(i, x * j, y, z * j);
  }
  for (let i = 0; i < rp.count; i += 3) {
    const y = (rp.getY(i) + rp.getY(i + 1) + rp.getY(i + 2)) / 3; // 1.45 (top) … -1.45 (tip)
    const k = (1.45 - y) / 2.9;
    const c = (k < 0.33 ? cTop.clone().lerp(cMid, k / 0.33) : cMid.clone().lerp(cDeep, (k - 0.33) / 0.67));
    c.offsetHSL(0, 0, (rand() - 0.5) * 0.05);
    for (let v = 0; v < 3; v++) colors.push(c.r, c.g, c.b);
  }
  rockGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  rockGeo.computeVertexNormals();
  const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  rock.rotation.x = Math.PI;
  rock.position.y = -1.9;
  group.add(rock);

  // hanging roots
  const rootMat = mat(0x5b3f2c);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + rand() * 0.3, r0 = R * (0.82 + rand() * 0.1), len = 0.35 + rand() * 0.6;
    const p0 = new THREE.Vector3(Math.cos(a) * r0, -0.42, Math.sin(a) * r0);
    const curve = new THREE.CatmullRomCurve3([p0, p0.clone().add(new THREE.Vector3(0.05, -len * 0.5, 0.04)), p0.clone().add(new THREE.Vector3(-0.03, -len, 0.08))]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.022, 6), rootMat));
  }

  /* ---------- pond + waterfall over the front edge ---------- */
  const POND = { x: -1.0, z: 2.05, rx: 0.62, rz: 0.42 };
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhysicalMaterial({ color: 0x4fb0e6, roughness: 0.08, metalness: 0.1, clearcoat: 1 }));
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(POND.rx, POND.rz, 1);
  pond.position.set(POND.x, TOP + 0.005, POND.z);
  group.add(pond);
  const pondEdge = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.12, 48), mat(0xd8cdb8));
  pondEdge.rotation.x = -Math.PI / 2;
  pondEdge.scale.set(POND.rx, POND.rz, 1);
  pondEdge.position.set(POND.x, TOP + 0.004, POND.z);
  group.add(pondEdge);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(POND.x - 0.1, TOP + 0.008, POND.z - 0.05);
  group.add(ripple);
  updaters.push((t) => {
    const k = (t * 0.6) % 1;
    ripple.scale.set(1 + k * 1.6, 0.7 + k * 1.1, 1);
    ripple.material.opacity = 0.5 * (1 - k);
  });

  const fallA = Math.atan2(POND.x, POND.z) + 0.03;
  const fallX = Math.sin(fallA) * (R + 0.06), fallZ = Math.cos(fallA) * (R + 0.06);
  const fallMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: timeU },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec2 vUv; uniform float uTime;
      float h(float n){ return fract(sin(n)*43758.5453); }
      void main(){
        float col = floor(vUv.x * 14.0);
        float s = fract(vUv.y * (2.0 + h(col) * 2.0) + uTime * (0.9 + h(col + 3.0) * 0.6));
        float streak = smoothstep(0.0, 0.25, s) * (1.0 - smoothstep(0.55, 1.0, s));
        vec3 c = mix(vec3(0.50, 0.80, 0.97), vec3(1.0), streak * 0.85);
        float side = smoothstep(0.0, 0.18, vUv.x) * smoothstep(0.0, 0.18, 1.0 - vUv.x);
        float a = side * smoothstep(0.0, 0.55, vUv.y) * (0.75 + streak * 0.25);
        gl_FragColor = vec4(c, a);
      }`,
  });
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 2.6, 1, 1), fallMat);
  fall.position.set(fallX, TOP - 1.3, fallZ);
  fall.rotation.y = fallA;
  group.add(fall);
  // channel from pond to the lip + foam
  const channel = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.75), pond.material);
  channel.rotation.x = -Math.PI / 2;
  channel.rotation.z = -fallA;
  channel.position.set((POND.x + fallX) / 2 + 0.05, TOP + 0.006, (POND.z + fallZ) / 2 + 0.05);
  group.add(channel);
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.9 });
  const foams = [];
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.06 + rand() * 0.04, 12, 10), foamMat);
    f.position.set(fallX + Math.cos(fallA) * (i - 2.5) * 0.07, TOP + 0.02, fallZ - Math.sin(fallA) * (i - 2.5) * 0.07);
    f.userData.p = rand() * 6;
    group.add(f);
    foams.push(f);
  }
  updaters.push((t) => foams.forEach((f) => f.scale.setScalar(0.85 + Math.sin(t * 5 + f.userData.p) * 0.15)));

  /* ---------- swaying grass blades ---------- */
  const robotSpots = [[0, -0.55, 0.55], [-1.6, 0.95, 0.4], [1.6, 0.95, 0.4]];
  const blocked = (x, z) =>
    ((x - POND.x) / (POND.rx + 0.15)) ** 2 + ((z - POND.z) / (POND.rz + 0.15)) ** 2 < 1 ||
    robotSpots.some(([rx, rz, rr]) => (x - rx) ** 2 + (z - rz) ** 2 < rr * rr);
  const bladeGeo = new THREE.ConeGeometry(0.026, 0.15, 3, 1);
  bladeGeo.translate(0, 0.075, 0);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  bladeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeU;
    shader.vertexShader = "uniform float uTime;\n" + shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 ip = instanceMatrix[3];
        float hgt = max(position.y, 0.0);
        transformed.x += sin(uTime * 1.8 + ip.x * 1.7 + ip.z * 1.3) * 0.32 * hgt;
        transformed.z += cos(uTime * 1.3 + ip.z * 1.9) * 0.18 * hgt;
      #endif`);
  };
  const BLADES = 3200;
  const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, BLADES);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  const greens = [0x3f9a2e, 0x4fab36, 0x62bb40, 0x76c84a, 0x47a232];
  const col = new THREE.Color();
  let placed = 0;
  while (placed < BLADES) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * (R - 0.12);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    e.set((rand() - 0.5) * 0.4, rand() * Math.PI, (rand() - 0.5) * 0.4);
    q.setFromEuler(e);
    const s = 0.5 + rand() * 0.6;
    sc.set(1, s, 1);
    pv.set(x, TOP, z);
    m4.compose(pv, q, sc);
    blades.setMatrixAt(placed, m4);
    blades.setColorAt(placed, col.set(greens[Math.floor(rand() * greens.length)]));
    placed++;
  }
  blades.instanceMatrix.needsUpdate = true;
  group.add(blades);

  /* ---------- flowers ---------- */
  const FLOWERS = 150;
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), FLOWERS);
  const petal = [0xf7a8c0, 0xffe066, 0xffffff, 0xf9c58a, 0xc8b6ff];
  for (let i = 0, n = 0; n < FLOWERS && i < 5000; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * (R - 0.2);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (blocked(x, z)) continue;
    m4.makeTranslation(x, TOP + 0.08 + rand() * 0.08, z);
    flowers.setMatrixAt(n, m4);
    flowers.setColorAt(n, col.set(petal[Math.floor(rand() * petal.length)]));
    n++;
  }
  group.add(flowers);

  /* ---------- flowering tree (back right) ---------- */
  const tree = new THREE.Group();
  tree.position.set(2.15, TOP, -1.55);
  group.add(tree);
  const trunkCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.08, 0.6, 0.02), new THREE.Vector3(-0.12, 1.25, 0.05), new THREE.Vector3(0.02, 1.75, 0)]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 20, 0.14, 10), mat(0x7a5236, { roughness: 1 }));
  trunk.castShadow = true;
  tree.add(trunk);
  const branch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 1.0, 0), new THREE.Vector3(-0.45, 1.35, 0.15), new THREE.Vector3(-0.7, 1.55, 0.2)]), 12, 0.06, 8), trunk.material);
  branch.castShadow = true;
  tree.add(branch);
  const canopy = new THREE.Group();
  canopy.position.y = 1.85;
  tree.add(canopy);
  const leafMats = [mat(0x3f8f34), mat(0x52a83f), mat(0x6abb4b)];
  const blobs = [[0, 0.1, 0, 0.78], [-0.55, -0.15, 0.2, 0.55], [0.55, -0.1, 0.1, 0.6], [0.1, 0.5, -0.1, 0.55], [-0.25, 0.3, 0.4, 0.45], [0.35, 0.25, 0.45, 0.42], [-0.75, -0.25, 0.25, 0.4]];
  const blobMeshes = blobs.map(([x, y, z, r], i) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), leafMats[i % 3]);
    b.position.set(x, y, z);
    b.castShadow = true;
    canopy.add(b);
    return b;
  });
  const TF = 70;
  const treeFlowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), TF);
  for (let i = 0; i < TF; i++) {
    const b = blobMeshes[Math.floor(rand() * blobMeshes.length)];
    const r = b.geometry.parameters.radius;
    const d = new THREE.Vector3(rand() - 0.5, rand() * 0.8 - 0.1, rand() * 0.9 - 0.2).normalize();
    m4.makeTranslation(b.position.x + d.x * r, b.position.y + d.y * r, b.position.z + d.z * r);
    treeFlowers.setMatrixAt(i, m4);
    treeFlowers.setColorAt(i, col.set(i % 3 ? 0xffe066 : 0xf7a8c0));
  }
  canopy.add(treeFlowers);
  updaters.push((t, mo) => { canopy.rotation.z = Math.sin(t * 0.9) * 0.025 * mo; canopy.rotation.x = Math.sin(t * 0.7 + 1) * 0.015 * mo; });

  /* ---------- bench + glowing laptop under the tree ---------- */
  const bench = new THREE.Group();
  bench.position.set(1.45, TOP, -1.45);
  bench.rotation.y = -0.5;
  group.add(bench);
  const wood = mat(0x8a5a3a, { roughness: 0.9 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.24), wood);
  seat.position.y = 0.24;
  seat.castShadow = true;
  bench.add(seat);
  [[-0.26, -0.08], [0.26, -0.08], [-0.26, 0.08], [0.26, 0.08]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), wood);
    leg.position.set(x, 0.12, z);
    bench.add(leg);
  });
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.035), wood);
  back.position.set(0, 0.4, -0.11);
  bench.add(back);
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.14), mat(0xcfd4da, { roughness: 0.4, metalness: 0.3 }));
  laptopBase.position.set(0.08, 0.273, 0.01);
  bench.add(laptopBase);
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x223044, emissive: new THREE.Color(0x7fd0ff), emissiveIntensity: 0.9 });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.01), [mat(0xcfd4da), mat(0xcfd4da), mat(0xcfd4da), mat(0xcfd4da), screenMat, mat(0xcfd4da)]);
  lid.position.set(0.08, 0.34, -0.06);
  lid.rotation.x = -0.25;
  bench.add(lid);
  const glow = new THREE.PointLight(0x9fdcff, 0.6, 1.2);
  glow.position.set(0.08, 0.38, 0.1);
  bench.add(glow);
  updaters.push((t) => { screenMat.emissiveIntensity = 0.8 + Math.sin(t * 3) * 0.15; });

  /* ---------- bushes + stones ---------- */
  const bushMats = [mat(0x3f8f34), mat(0x57ab40)];
  [[-2.55, -1.15, 0.42], [-2.05, -1.85, 0.32], [-2.85, 0.35, 0.3], [2.85, 0.55, 0.3], [2.55, 1.4, 0.26], [-0.9, -2.5, 0.28]].forEach(([x, z, r], i) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), bushMats[i % 2]);
    b.position.set(x, TOP + r * 0.65, z);
    b.scale.y = 0.85;
    b.castShadow = true;
    group.add(b);
  });
  const stoneMat = mat(0xe7e1d6, { roughness: 1, flatShading: true });
  [[0.7, 1.9], [1.2, 2.3], [0.3, 2.5], [1.65, 1.95], [-2.3, -0.45], [0.6, -2.4]].forEach(([x, z], i) => {
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13 + (i % 2) * 0.05, 0), stoneMat);
    s.scale.y = 0.4;
    s.position.set(x, TOP + 0.02, z);
    s.receiveShadow = true;
    group.add(s);
  });

  /* ---------- butterflies ---------- */
  const flies = [0xf7a8c0, 0xffd66b].map((c, i) => {
    const b = new THREE.Group();
    const wingGeo = new THREE.CircleGeometry(0.075, 12);
    wingGeo.translate(0.07, 0, 0);
    const wm = new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 });
    const wl = new THREE.Mesh(wingGeo, wm), wr = new THREE.Mesh(wingGeo, wm);
    wl.rotation.x = wr.rotation.x = -Math.PI / 2;
    wr.scale.x = -1;
    const pivotL = new THREE.Group(), pivotR = new THREE.Group();
    pivotL.add(wl); pivotR.add(wr);
    b.add(pivotL, pivotR);
    group.add(b);
    return { b, pivotL, pivotR, phase: i * 2.6, radius: 1.9 + i * 0.7, height: 1.0 + i * 0.5 };
  });
  updaters.push((t, mo) => flies.forEach((f) => {
    const a = t * 0.35 * (f.phase ? -1 : 1) + f.phase;
    f.b.position.set(Math.cos(a) * f.radius, TOP + f.height + Math.sin(t * 2 + f.phase) * 0.18, Math.sin(a) * f.radius * 0.7);
    f.b.rotation.y = -a + (f.phase ? 0 : Math.PI);
    const flap = Math.sin(t * 18 + f.phase) * 0.9 * mo;
    f.pivotL.rotation.z = flap;
    f.pivotR.rotation.z = -flap;
  }));

  return {
    group,
    update(t, motion = 1) {
      timeU.value = t * motion;
      updaters.forEach((u) => u(t, motion));
    },
  };
}
