const section = document.getElementById("build");
const canvas = section?.querySelector("canvas");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasGL = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const outCubic = (t) => 1 - Math.pow(1 - t, 3);
const outBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

const t0 = performance.now();
const scrollP = () => { const r = section.getBoundingClientRect(), span = r.height - innerHeight; return span > 1 ? clamp(-r.top / span) : 0; };
const auto = matchMedia("(max-width: 860px)").matches ? 0.45 : 0.34;
const progress = () => Math.max(clamp(scrollP() / 0.42), auto * clamp((performance.now() - t0) / 2400));
const setP = () => section.style.setProperty("--p", progress().toFixed(4));
if (section) { addEventListener("scroll", setP, { passive: true }); addEventListener("resize", setP); setP(); }
const fallback = () => { section.classList.add("no3d"); dispatchEvent(new Event("resize")); };

if (section && canvas && !reduced && hasGL) {
  Promise.all([import("./vendor/three.module.min.js"), import("./vendor/SVGLoader.js"), fetch(new URL("../mia-logo-arena.svg", import.meta.url)).then((r) => r.text())])
    .then(([THREE, { SVGLoader }, svg]) => init(THREE, SVGLoader, svg))
    .catch((err) => { console.warn("logo 3D off:", err); fallback(); });
} else if (section) {
  fallback();
}

function init(THREE, SVGLoader, svgText) {
  const mobile = matchMedia("(max-width: 860px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.55;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x0e0b0a);
  const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box(34, 5, 0, 18, 10, 0xffe2c4, 2.4); box(7, 26, -21, 0, 6, 0xd3a17c, 1.6); box(7, 26, 21, 3, 4, 0xfff1e2, 1.3); box(40, 4, 0, -15, 8, 0xc2185b, 0.9);
  scene.environment = pmrem.fromScene(env, 0.03).texture;
  const key = new THREE.DirectionalLight(0xffe7d0, 2.2); key.position.set(-4, 7, 10); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const rim = new THREE.PointLight(0xc2185b, 40, 30); rim.position.set(0, -1, -5); scene.add(rim);

  const data = new SVGLoader().parse(svgText);
  const W = 1882, H = 826, S = 15 / W, CX = W / 2, CY = H / 2;
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xd3a17c, metalness: 0.72, roughness: 0.34, emissive: 0xd3a17c, emissiveIntensity: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  const pulseMat = new THREE.MeshPhysicalMaterial({ color: 0xc2185b, metalness: 0.15, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0xc2185b, emissiveIntensity: 0.08 });

  const letterGeos = [], dotGeos = [];
  for (const path of data.paths) {
    const pink = (path.userData.style.fill || "").toUpperCase().includes("C2185B");
    const shapes = SVGLoader.createShapes(path);
    for (const shape of shapes) {
      const g = new THREE.ExtrudeGeometry(shape, { depth: pink ? 70 : 52, bevelEnabled: true, bevelThickness: 7, bevelSize: 5, bevelSegments: 4, curveSegments: 10 });
      g.computeBoundingBox();
      const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2;
      g.translate(-cx, -cy, pink ? -35 : -26);
      (pink ? dotGeos : letterGeos).push({ g, cx, cy, h: bb.max.y - bb.min.y, w: bb.max.x - bb.min.x });
    }
  }
  const logo = new THREE.Group(); logo.scale.set(S, -S, S); scene.add(logo); // SVG con y hacia abajo → invertir
  letterGeos.sort((a, b) => a.cx - b.cx);
  dotGeos.sort((a, b) => a.cx - b.cx);

  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const shards = [];
  letterGeos.forEach((L, li) => {
    const cuts = [-Infinity, -L.h / 6, L.h / 6, Infinity].map((y, i) => ({ y, a: i % 3 ? (rnd() - 0.5) * 0.6 : 0 }));
    for (let k = 0; k < 3; k++) {
      const lo = cuts[k], hi = cuts[k + 1];
      const planes = [];
      if (isFinite(lo.y)) { const n = new THREE.Vector3(Math.sin(lo.a), Math.cos(lo.a), 0); planes.push(new THREE.Plane(n, -lo.y)); }
      if (isFinite(hi.y)) { const n = new THREE.Vector3(-Math.sin(hi.a), -Math.cos(hi.a), 0); planes.push(new THREE.Plane(n, hi.y)); }
      const mat = metal.clone(); mat.clippingPlanes = planes.map((p) => p.clone());
      const midY = ((isFinite(lo.y) ? lo.y : -L.h / 2) + (isFinite(hi.y) ? hi.y : L.h / 2)) / 2;
      const pivot = new THREE.Group();
      const mesh = new THREE.Mesh(L.g, mat); mesh.position.y = -midY; pivot.add(mesh);
      const home = new THREE.Vector3(L.cx - CX, L.cy - CY + midY, 0);
      const ang = rnd() * Math.PI * 2;
      pivot.userData = {
        home, mesh, local: planes,
        from: new THREE.Vector3(Math.cos(ang) * (900 + rnd() * 700) * (mobile ? 0.4 : 1), Math.sin(ang) * (500 + rnd() * 400) * (mobile ? 0.55 : 1), -(300 + rnd() * 1400)),
        rot: new THREE.Vector3((rnd() - 0.5) * 5, (rnd() - 0.5) * 6, (rnd() - 0.5) * 3),
        t0: 0.03 + (li * 3 + k) * 0.042 + rnd() * 0.02, drift: rnd() * 10,
      };
      logo.add(pivot); shards.push(pivot);
    }
  });
  const dots = dotGeos.map((D, i) => {
    const m = new THREE.Mesh(D.g, pulseMat); const home = new THREE.Vector3(D.cx - CX, D.cy - CY, 0);
    m.userData = { home, t0: 0.5 + i * 0.1 }; logo.add(m); return m;
  });

  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,220,235,1)"); gr.addColorStop(0.22, "rgba(194,24,91,.75)"); gr.addColorStop(1, "rgba(194,24,91,0)"); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const N = mobile ? 50 : 90;
  const bursts = dots.map((d) => {
    const at = new THREE.Vector3(d.userData.home.x * S, -d.userData.home.y * S, 0.6);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    flash.position.copy(at); scene.add(flash);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 96), new THREE.MeshBasicMaterial({ color: 0xe0508a, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.position.copy(at); scene.add(ring);
    const pos = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2; vel.push(new THREE.Vector3(Math.cos(a), Math.sin(a), (Math.random() - 0.5) * 0.6).multiplyScalar(0.8 + Math.random() * 2.6)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    scene.add(sparks);
    return { at, flash, ring, sparks, pos, vel, geo, t: -1 };
  });

  const glint = new THREE.PointLight(0xfff0dc, 0, 9, 1.6); glint.position.set(-10, 1.5, 2.2); scene.add(glint);

  let aspect = 1;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); };
  resize(); addEventListener("resize", resize);

  let visible = true, sp = progress(), last = sp;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(section);
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();

  function tick() {
    requestAnimationFrame(tick);
    if (!visible || document.hidden || scrollP() > 0.6) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    sp += (progress() - sp) * Math.min(1, dt * 6);
    const p = sp;

    shards.forEach((s) => {
      const u = s.userData, k = outCubic(smooth(u.t0, u.t0 + 0.2, p)), rest = 1 - k;
      tmp.lerpVectors(u.from, u.home, k);
      tmp.x += Math.sin(t * 0.4 + u.drift) * 40 * rest; tmp.y += Math.cos(t * 0.33 + u.drift) * 30 * rest;
      s.position.copy(tmp);
      s.rotation.set(u.rot.x * rest + Math.sin(t * 0.3 + u.drift) * 0.2 * rest, u.rot.y * rest, u.rot.z * rest);
    });

    dots.forEach((d, i) => {
      const u = d.userData, k = smooth(u.t0, u.t0 + 0.09, p);
      const e = outBack(k);
      d.position.set(u.home.x, u.home.y - (1 - e) * 1100, u.home.z + (1 - e) * 300);
      d.scale.setScalar(Math.max(0.001, 0.3 + 0.7 * e));
      d.visible = k > 0;
      const hit = u.t0 + 0.085;
      if (last < hit && p >= hit) bursts[i].t = 0;
    });
    last = p;
    let glow = 0;
    bursts.forEach((b) => {
      if (b.t < 0) return;
      b.t += dt;
      const q = clamp(b.t / 1.3);
      b.flash.material.opacity = (1 - q) * 0.9; b.flash.scale.setScalar(1 + q * 4);
      b.ring.material.opacity = (1 - q) * 0.7; b.ring.scale.setScalar(0.3 + q * 4.5);
      b.sparks.material.opacity = 1 - q;
      for (let i = 0; i < N; i++) { const v = b.vel[i], d = 1 - Math.pow(1 - q, 3); b.pos[i * 3] = b.at.x + v.x * d; b.pos[i * 3 + 1] = b.at.y + v.y * d - q * q * 0.5; b.pos[i * 3 + 2] = b.at.z + v.z * d; }
      b.geo.attributes.position.needsUpdate = true;
      glow = Math.max(glow, 1 - clamp(b.t / 0.7));
      if (q >= 1) b.t = -1;
    });
    pulseMat.emissiveIntensity = 0.08 + glow * 1.6 + Math.sin(t * 2.2) * 0.08 * smooth(0.6, 0.75, p);
    rim.intensity = 40 + glow * 160;

    const sw = smooth(0.68, 0.94, p);
    glint.intensity = sw > 0 && sw < 1 ? Math.sin(sw * Math.PI) * 90 : 0;
    glint.position.x = -10 + sw * 20;

    const pull = smooth(0.2, 0.88, p);
    const tan = Math.tan(Math.PI / 12);
    const fit = Math.max(24, 15 / (0.72 * 2 * tan * aspect), 6.6 / (0.42 * 2 * tan));
    const startZ = fit * 0.98;
    const side = 0.15; // la cámara casi no se desvía: el logo no se corta
    camera.position.set(-5.5 * side * (1 - pull) + Math.sin(t * 0.35) * 0.2, -3.2 * (1 - pull) + Math.cos(t * 0.45) * 0.12, startZ + (fit - startZ) * pull);
    camera.lookAt(0, -camera.position.z * (aspect < 0.9 ? 0.07 : 0.075) * pull, 0);
    logo.rotation.y = Math.sin(t * 0.45) * 0.07 * pull; logo.rotation.x = Math.cos(t * 0.38) * 0.035 * pull;

    logo.updateMatrixWorld(true);
    shards.forEach((s) => { const u = s.userData; u.mesh.material.clippingPlanes.forEach((wp, j) => wp.copy(u.local[j]).applyMatrix4(u.mesh.matrixWorld)); });

    renderer.render(scene, camera);
  }
  tick();
  requestAnimationFrame(() => section.classList.add("is-3d"));
}
