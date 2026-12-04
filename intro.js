/* «Дыбысты көремін» — cinematic 3D intro, camera driven by page scroll.
   Sound waves (hero) → broken grey wave (problem) → 3D spectrogram with trill striations (solution)
   → particles gather into the letter Р and fill bottom-up (game) → push into the letter, app rises as a card. */
import * as THREE from "three";

const root = document.documentElement, $ = id => document.getElementById(id);
if (root.classList.contains("has3d")) {
  try { init(); window.__i3ok = 1; } catch (e) { console.warn("3D off:", e); root.classList.remove("has3d"); }
}

function init() {
  const cv = $("gl"), mob = innerWidth < 820 || matchMedia("(pointer: coarse)").matches;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !mob, powerPreference: "high-performance" });
  if (!R.getContext()) throw new Error("no gl");
  R.setPixelRatio(Math.min(devicePixelRatio, mob ? 1.25 : 1.75));
  R.outputColorSpace = THREE.SRGBColorSpace;
  const BG = 0x0e0d26, S = new THREE.Scene();
  S.background = new THREE.Color(BG); S.fog = new THREE.Fog(BG, 16, 62);
  const C = new THREE.PerspectiveCamera(mob ? 62 : 44, 1, .1, 300);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const SUN = new THREE.Color(0xF6C453), LAV = new THREE.Color(0x8f88ff), GREY = new THREE.Color(0x56537a),
    CORAL = new THREE.Color(0xF26B63), GREEN = new THREE.Color(0x3BA675), DIM = new THREE.Color(0x4a4690), IND = new THREE.Color(0x25234F);
  const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  /* ---------- 1. sound waves ---------- */
  const NL = mob ? 24 : 44, NP = mob ? 150 : 260, waves = [];
  for (let l = 0; l < NL; l++) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(NP * 3);
    for (let i = 0; i < NP; i++) pos[i * 3] = -32 + 64 * i / (NP - 1);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color: SUN.clone().lerp(LAV, l / NL), transparent: true, opacity: .8 - .5 * l / NL, blending: THREE.AdditiveBlending, depthWrite: false });
    const ln = new THREE.Line(g, m); ln.position.set(0, -.6, -l * .42); ln.userData.base = m.color.clone(); S.add(ln); waves.push(ln);
  }
  function updWaves(t, err) {
    for (let l = 0; l < NL; l++) {
      const a = waves[l].geometry.attributes.position, p = a.array, ph = l * .28;
      for (let i = 0; i < NP; i++) {
        const x = p[i * 3], env = Math.exp(-((x / 13) ** 2)) * 1.6;
        const clean = Math.sin(x * .8 - t * 1.8 + ph) * .9 + Math.sin(x * 1.9 - t * 2.6 + ph) * .25;
        const broken = Math.sin(x * 2.9 + t * 4.3 + l) * .6 * Math.sin(x * .37 + t) + (Math.sin(x * 7.1 + t * 9 + l * 3) * .25);
        p[i * 3 + 1] = env * ((1 - err) * clean + err * broken * (.6 + .4 * Math.sin(t * 3 + l)));
      }
      a.needsUpdate = true;
      waves[l].material.color.copy(waves[l].userData.base).lerp(GREY, err * .85);
    }
  }

  /* ---------- 2. 3D spectrogram ---------- */
  const GX = mob ? 34 : 52, GZ = mob ? 22 : 32, SP = .62, TZ = -62;
  const box = new THREE.BoxGeometry(SP * .82, 1, SP * .82); box.translate(0, .5, 0);
  const spec = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ color: 0xffffff }), GX * GZ);
  spec.position.set(-GX * SP / 2, -4, TZ - GZ * SP / 2); S.add(spec);
  const H = Array.from({ length: GZ }, () => new Float32Array(GX)), M4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < GX * GZ; i++) spec.setColorAt(i, IND);
  let rowN = 0;
  function newRow(amt) {
    H.pop(); const r = new Float32Array(GX), tr = rowN++ % 3 === 0;   // every 3rd row = tongue tap → tall striation
    for (let x = 0; x < GX; x++) {
      const f = x / GX, base = Math.exp(-(((f - .1) / .05) ** 2)) + .75 * Math.exp(-(((f - .3) / .06) ** 2)) + .5 * Math.exp(-(((f - .56) / .08) ** 2));
      r[x] = (.05 + (tr ? 1 : .22) * base + Math.random() * .08) * 6 * amt;
    }
    H.unshift(r);
    for (let z = 0; z < GZ; z++) for (let x = 0; x < GX; x++) {
      const h = Math.max(.04, H[z][x]), i = z * GX + x;
      M4.makeScale(1, h, 1); M4.setPosition(x * SP, 0, z * SP); spec.setMatrixAt(i, M4);
      const k = Math.min(1, h / 5);
      col.copy(IND).lerp(LAV, sm(k * 2)).lerp(SUN, sm(k * 2 - 1)); spec.setColorAt(i, col);
    }
    spec.instanceMatrix.needsUpdate = true; spec.instanceColor.needsUpdate = true;
  }

  /* ---------- 3. letter Р from particles ---------- */
  const LS = mob ? .62 : .58, LZ = -122, lc = document.createElement("canvas"); lc.width = 220; lc.height = 260;
  const lx = lc.getContext("2d"); lx.fillStyle = "#fff"; lx.font = "900 250px Rubik, 'Noto Sans', Arial, sans-serif"; lx.textAlign = "center"; lx.textBaseline = "alphabetic"; lx.fillText("Р", 110, 238);
  const img = lx.getImageData(0, 0, 220, 260).data, tgt = [], step = mob ? 4 : 3;
  for (let y = 0; y < 260; y += step) for (let x = 0; x < 220; x += step) if (img[(y * 220 + x) * 4 + 3] > 128) tgt.push([(x - 110) / 22, (238 - y) / 22 - 4.6, (Math.random() - .5) * 1.2]);
  const NPt = tgt.length, pg = new THREE.BufferGeometry(), pp = new Float32Array(NPt * 3), pc = new Float32Array(NPt * 3), src = new Float32Array(NPt * 3), ny = new Float32Array(NPt);
  let ymin = 1e9, ymax = -1e9; tgt.forEach(q => { ymin = Math.min(ymin, q[1]); ymax = Math.max(ymax, q[1]); });
  tgt.forEach((q, i) => { const r = 14 + Math.random() * 16, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1);
    src[i * 3] = r * Math.sin(b) * Math.cos(a); src[i * 3 + 1] = r * Math.cos(b); src[i * 3 + 2] = r * Math.sin(b) * Math.sin(a); ny[i] = (q[1] - ymin) / (ymax - ymin); });
  pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: mob ? .55 : .5, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.position.set(mob ? 0 : 1.2, mob ? 1 : .3, LZ); S.add(pts);
  const ring = new THREE.Mesh(new THREE.RingGeometry(7.2, 7.32, 96), new THREE.MeshBasicMaterial({ color: SUN, transparent: true, opacity: 0, fog: false }));
  ring.position.set(pts.position.x, pts.position.y - .2, LZ - .5); S.add(ring);
  const tc = document.createElement("canvas"); tc.width = 440; tc.height = 520; const tx = tc.getContext("2d"), ttex = new THREE.CanvasTexture(tc); ttex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(10, 520 / 44), new THREE.MeshBasicMaterial({ map: ttex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  plane.position.set(pts.position.x, pts.position.y + ((238 - 130) / 22 - 4.6) * LS, LZ + .4); S.add(plane);
  const FONT = "900 440px Rubik, 'Noto Sans', Arial, sans-serif"; let lastFill = -1, lastHex = "";
  function drawTex(fill, t) {
    const hex = "#" + fillCol(fill).getHexString();
    tx.clearRect(0, 0, 440, 520); tx.font = FONT; tx.textAlign = "center"; tx.textBaseline = "alphabetic";
    tx.fillStyle = "#3b3880"; tx.fillText("Р", 220, 476);
    tx.save(); tx.globalCompositeOperation = "source-atop"; tx.fillStyle = hex; const y = 480 - fill * 330;
    tx.beginPath(); tx.moveTo(0, 520); for (let x = 0; x <= 440; x += 10) tx.lineTo(x, y + Math.sin(x / 34 + t * 4) * (fill > 0 && fill < 1 ? 9 : 0)); tx.lineTo(440, 520); tx.closePath(); tx.fill(); tx.restore();
    tx.lineWidth = 7; tx.strokeStyle = "#ffffff"; tx.strokeText("Р", 220, 476); ttex.needsUpdate = true;
  }
  const fillCol = f => f < .45 ? CORAL : f < .8 ? SUN : GREEN;
  function updLetter(t, gather, fill, push) {
    const e = sm(gather), fc = fillCol(fill);
    for (let i = 0; i < NPt; i++) {
      const q = tgt[i], j = i * 3, w = 1 - e, vib = fill > 0 && fill < 1 ? Math.sin(t * 55 + i) * .025 : 0;
      pp[j] = q[0] * e + src[j] * w + Math.sin(t * .7 + i) * w * .6 + vib;
      pp[j + 1] = q[1] * e + src[j + 1] * w + Math.cos(t * .5 + i) * w * .6;
      pp[j + 2] = q[2] * e + src[j + 2] * w;
      const c = ny[i] <= fill ? fc : DIM; pc[j] = c.r; pc[j + 1] = c.g; pc[j + 2] = c.b;
    }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    const po = sm((gather - .7) / .3) * (1 - sm((push - .45) / .35)); plane.material.opacity = po; pts.material.opacity = 1 - .8 * po;
    if (po > 0) drawTex(fill, t);
    const sc = LS * (1 + push * 1.6); pts.scale.setScalar(sc); plane.scale.setScalar(sc);
    ring.material.opacity = sm((fill - .95) * 20) * (1 - push) * .9; ring.scale.setScalar(1 + Math.sin(t * 3) * .02 + push);
  }

  /* ---------- camera path: one key per section ---------- */
  const K = [
    { p: V(0, 1.4, 13), l: V(0, -.2, -3) },       // hero
    { p: V(-3.5, .4, 4.5), l: V(3, -.4, -7) },     // problem: close to the broken wave
    { p: V(-3, 8, TZ + 19), l: V(-6.5, -4, TZ - 1) },      // spectrogram from above
    { p: V(0, .2, LZ + 17), l: V(0, -.3, LZ) },    // letter
    { p: V(0, .2, LZ + 11), l: V(0, -.3, LZ) },    // push in
    { p: V(0, .1, LZ + 4.5), l: V(0, -.3, LZ) }
  ];
  const secs = [...document.querySelectorAll("#i3 .i3s")], caps = secs.map(s => s.querySelector(".i3c"));
  secs.forEach(s => s.style.height = s.dataset.h + "vh");
  const app = $("appwrap"), bar = document.querySelector(".i3bar"), pct = $("i3pct");
  const FT = +(new URLSearchParams(location.search).get("t") ?? -1);   // ?t=3.6 — fixed scene time (slide screenshots)
  let T = 0, LP = 0, cur = 0, raf = 0, last = 0, rowT = 0, visible = true, lastPct = -1;
  const cp = V(0, 0, 0), cl = V(0, 0, 0);

  function resize() {
    const w = root.clientWidth || innerWidth, h = innerHeight; R.setSize(w, h, false); C.aspect = w / h;
    if (mob) C.setViewOffset(w, h, 0, h * .2, w, h); else C.setViewOffset(w, h, -w * .17, 0, w, h);
    C.updateProjectionMatrix();
  }
  function onScroll() {
    const vh = innerHeight; cur = 0; LP = 0;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= 1) { cur = i; LP = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh))); } });
    if (FT >= 0) { cur = Math.floor(FT); LP = FT - cur; } T = cur + LP;
    caps.forEach((c, i) => { let o = 0; if (i === cur) o = i === 0 ? 1 : Math.min(LP / .1, (1 - LP) / .14, 1); c.style.opacity = Math.max(0, o).toFixed(3); });
    const hp = cur === 0 ? LP : 1, hs = caps[0].style;   // hero: photo and text drift away gradually
    hs.setProperty("--hp", sm(hp).toFixed(4)); hs.setProperty("--hpo", sm((hp - .08) / .85).toFixed(4)); hs.setProperty("--hto", sm((hp - .15) / .7).toFixed(4));
    // app card rises out of the scene
    const at = $("i3").getBoundingClientRect().bottom, k = Math.min(1, Math.max(0, 1 - at / vh));
    if (k < 1) { const e = 1 - sm(k); app.style.transform = `perspective(1400px) translateY(${(e * 6).toFixed(2)}vh) rotateX(${(e * 32).toFixed(2)}deg) scale(${(.78 + .22 * sm(k)).toFixed(4)})`; app.style.opacity = (.55 + .45 * sm(k * 2.2)).toFixed(3); }
    else { app.style.transform = "none"; app.style.opacity = 1; }
    const show = at > 0 || FT >= 0; if (show !== visible) { visible = show; cv.style.visibility = show ? "visible" : "hidden"; if (show && !raf) raf = requestAnimationFrame(frame); }
    bar.classList.toggle("off", at < vh * .5);
  }
  function frame(ms) {
    raf = 0; if (!visible) return;
    const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t;
    const i = Math.min(K.length - 2, Math.floor(T)), f = T - Math.floor(T), mv = sm((f - .55) / .45);
    cp.lerpVectors(K[i].p, K[i + 1].p, Math.floor(T) > K.length - 2 ? 1 : mv);
    cl.lerpVectors(K[i].l, K[i + 1].l, Math.floor(T) > K.length - 2 ? 1 : mv);
    cp.x += Math.sin(t * .3) * .25; cp.y += Math.cos(t * .25) * .15;
    if (C.position.distanceTo(cp) > 12) C.position.copy(cp); else C.position.lerp(cp, Math.min(1, dt * 6)); C.lookAt(cl);
    const err = sm((T - .45) / .4) * (1 - sm((T - 1.6) / .3));
    if (T < 2.4) updWaves(t, err);
    if (T > 1.2 && T < 3.6) { rowT += dt; if (rowT > .07) { rowT = 0; newRow(sm((T - 1.5) / .5)); } }
    const g3 = T >= 2.5 ? sm((T - 2.6) / .55) : 0, fill = T >= 3 ? sm((T - 3.15) / .6) : 0, push = T >= 4 ? sm((T - 4) / 1) : 0;
    if (T > 2.3) updLetter(t, g3, fill, push);
    const pv = Math.round(fill * 100); if (pv !== lastPct) { lastPct = pv; pct.textContent = pv + "%"; }
    R.render(S, C);
    raf = requestAnimationFrame(frame); window.__i3cam = C;
  }
  addEventListener("resize", () => { resize(); onScroll(); });
  addEventListener("scroll", onScroll, { passive: true }); setInterval(() => { if (!document.hidden) onScroll(); }, 300);
  resize(); cv.style.display = "none"; void cv.offsetWidth; cv.style.display = ""; resize(); onScroll(); updWaves(0, 0); newRow(0); updLetter(0, 0, 0, 0);
  C.position.copy(K[0].p); C.lookAt(K[0].l);
  raf = requestAnimationFrame(frame); window.__i3cam = C;

  const toApp = smooth => { const s = document.getElementById("t-see"); if (s) s.click(); app.scrollIntoView({ behavior: smooth ? "smooth" : "auto" }); };
  $("i3go").onclick = () => toApp(true);
  $("i3skip").onclick = e => { e.preventDefault(); toApp(true); };
  if (location.hash && location.hash.length > 1) requestAnimationFrame(() => { app.scrollIntoView(); onScroll(); });
  const AT = new URLSearchParams(location.search).get("at");   // ?at=3,0.5 — jump to section 3 at 50% (for slide screenshots)
  if (AT) { const [ai, al] = AT.split(",").map(Number), sx = secs[ai]; if (sx) { scrollTo(0, sx.offsetTop + (sx.offsetHeight - innerHeight) * (al || 0)); onScroll(); } }
}
