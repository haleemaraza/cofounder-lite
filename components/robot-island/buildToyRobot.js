// buildToyRobot — soft "screen-face" toy robot made from three.js primitives.
// Big rounded-box head with a dark screen and two white pill eyes, small stubby body,
// nub arms and feet. Returns the root group plus named parts so the scene can animate them.
//
// style = { body, trim, screen, eyes }  (hex numbers or CSS colours)

export function buildToyRobot(THREE, style) {
  const soft = (color, rough = 0.5) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.35, clearcoatRoughness: 0.5 });
  const mBody = soft(style.body);
  const mTrim = soft(style.trim ?? style.body);
  const mScreen = new THREE.MeshPhysicalMaterial({ color: style.screen ?? 0x1c1e22, roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const mEyes = new THREE.MeshStandardMaterial({ color: style.eyes ?? 0xf3f3f1, emissive: new THREE.Color(style.eyes ?? 0xf3f3f1), emissiveIntensity: 0.55, roughness: 0.4 });
  const mChest = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: new THREE.Color(0xffe9a0), emissiveIntensity: 1.2 });

  // rounded rectangle outline (centered)
  const rrShape = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  // soft box: a subdivided box whose corners are pushed out onto spheres (smooth normals)
  const roundedBox = (w, h, d, r, seg = 10) => {
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
    const p = g.attributes.position, n = g.attributes.normal;
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    const v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
      v.sub(c).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      v.multiplyScalar(r).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return g;
  };

  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // feet
  [-1, 1].forEach((s) => {
    const foot = add(root, new THREE.SphereGeometry(0.075, 24, 16), mTrim, s * 0.085, 0.045, 0.02);
    foot.scale.set(1, 0.6, 1.25);
  });

  // stubby body + a small chest light
  add(body, roundedBox(0.3, 0.34, 0.27, 0.11), mBody, 0, 0.23, 0);
  const chestLight = add(body, new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), mChest, 0, 0.29, 0.137);
  chestLight.rotation.x = Math.PI / 2;

  // nub arms (pivot at the shoulder)
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.15, 0.32, 0);
    arm.rotation.z = s * 0.38;
    body.add(arm);
    const nub = add(arm, new THREE.CapsuleGeometry(0.045, 0.06, 8, 16), mBody, 0, -0.07, 0);
    nub.scale.set(1, 1, 0.9);
    return arm;
  });

  // head (pivot at the bottom of the head)
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0);
  body.add(head);
  const HW = 1.0, HH = 0.8, HD = 0.78;
  add(head, roundedBox(HW, HH, HD, 0.2, 16), mBody, 0, HH / 2, 0);
  // screen sits in the face
  const screen = add(head, roundedBox(0.74, 0.54, 0.08, 0.035, 8), mScreen, 0, HH / 2 - 0.02, HD / 2 - 0.02);
  screen.castShadow = false;
  // ear pads
  [-1, 1].forEach((s) => add(head, roundedBox(0.07, 0.26, 0.22, 0.03), mTrim, s * (HW / 2 + 0.015), HH / 2 + 0.02, 0.02));

  // eyes: two white pills on the screen
  const eyes = new THREE.Group();
  eyes.position.set(0, HH / 2 - 0.07, HD / 2 + 0.024);
  head.add(eyes);
  const eyeGeo = new THREE.ShapeGeometry(rrShape(0.13, 0.15, 0.035), 8);
  [-1, 1].forEach((s) => {
    const e = new THREE.Mesh(eyeGeo, mEyes);
    e.position.x = s * 0.085;
    eyes.add(e);
  });

  return { root, body, head, arms, eyes, chestLight, mChest, mEyes, height: 0.42 + HH };
}
