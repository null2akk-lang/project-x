/* =====================================================================
   Project X — слой атмосферы и хоррора.
   Подключается ПОСЛЕ основного скрипта index.html и пользуется его
   глобальными переменными (G, ren, scene, cam, ps, A, OUT, SET, ...).
   Игровую логику и сетевой кооп не трогает: только картинка, звук,
   декорации и «видения», которые каждый игрок видит у себя локально.
   ===================================================================== */
(function () {
'use strict';
if (typeof ren === 'undefined' || typeof scene === 'undefined' || typeof ps === 'undefined') return;

const HX = {
  last: performance.now(), rt: 0,          // реальное время
  fear: 0, glitch: 0, hurt: 0, pulse: 0, dark: 0,
  g: null, php: 0, pst: '', lastSting: -99, lastPass: -99, lastUp: -99,
  hbT: 0, brT: 0, evT: 25, mfT: 0, flT: 14, flSeq: 0, mlx: 0, mlz: 0,
  over: 0, decals: 0, bolt: null, menuEv: 20, err: 0, pOut: 0
};
const fxOn = () => SET.hfx !== false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => Math.random() * (b - a) + a;

/* ---------------------------------------------------------------------
   1. Пост-обработка: зерно плёнки, виньетка, хроматическая аберрация,
      цветокоррекция, искажения от страха, глитч, красная пульсация.
   --------------------------------------------------------------------- */
const PM = ps.children[0] && ps.children[0].material;
const U = PM && PM.uniforms;
if (PM && U) {
  Object.assign(U, {
    hT: { value: 0 }, hF: { value: 0 }, hH: { value: 0 }, hG: { value: 0 },
    hD: { value: 0 }, hB: { value: 0 }, hOn: { value: 1 }
  });
  PM.fragmentShader = `uniform sampler2D t;uniform vec2 res;uniform float tm;
uniform float hT,hF,hH,hG,hD,hB,hOn;
varying vec2 vU;
float hs(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
void main(){
  vec2 uv=vU;
  if(hOn<.5){gl_FragColor=vec4(texture2D(t,uv).rgb,1.);return;}
  vec2 c=uv-.5;float asp=res.x/res.y;float r2=dot(c,c);
  uv+=c*r2*(.05*hF+.05*hH);
  uv.x+=sin(uv.y*22.+hT*2.7)*.0018*hF;
  uv.y+=sin(uv.x*17.+hT*2.1)*.0012*hF;
  if(hG>.001){
    float row=floor(uv.y*32.);
    float k=step(.7,hs(vec2(row,floor(hT*20.))));
    uv.x+=(hs(vec2(row*1.7,floor(hT*30.)))-.5)*.09*hG*k;
  }
  uv=clamp(uv,.001,.999);
  vec2 ca=c*(.003+.01*hF+.02*hG+.012*hH);
  vec3 col=vec3(texture2D(t,uv+ca).r,texture2D(t,uv).g,texture2D(t,uv-ca).b);
  float l=dot(col,vec3(.299,.587,.114));
  col=mix(col,vec3(l),.2+.3*hF+.35*hH);
  col*=vec3(.94,1.,.95);
  col=mix(col,col*vec3(1.45,.5,.45),clamp(.55*hH+.25*hF*hB,0.,1.));
  col=clamp((col-.015)*1.1,0.,1.);
  float d=length(c*vec2(asp,1.));
  float vg=1.-smoothstep(.45-.2*hF-.08*hB*hF-.1*hD,1.25-.3*hF,d);
  col*=mix(.12,1.,vg);
  float gr=hs(gl_FragCoord.xy+fract(hT*7.13)*vec2(97.,131.))-.5;
  col+=gr*(.05+.05*hF+.045*hD+.06*hG);
  col*=.965+.035*sin(gl_FragCoord.y*3.14159);
  if(hG>.001){
    float fl=step(.6,hs(vec2(floor(hT*18.),3.)));
    col=mix(col,vec3(col.r*1.6,col.g*.35,col.b*.35),hG*.45*fl);
    col+=hG*.08*step(.985,hs(vec2(floor(uv.y*120.),floor(hT*40.))));
  }
  gl_FragColor=vec4(col,1.);
}`;
  PM.needsUpdate = true;
}

/* ---------------------------------------------------------------------
   2. Звук: эмбиент (гул, ветер, гудение ламп, струнное напряжение),
      сердцебиение, дыхание, шёпот, скрипы, шаги сверху, стингеры.
   --------------------------------------------------------------------- */
let AC = null, BUS = null, NZB = null, AMB = null;
function aInit() {
  if (AC || typeof A === 'undefined' || !A || !OUT) return;
  try {
    AC = A;
    BUS = AC.createGain(); BUS.gain.value = 1; BUS.connect(OUT);
    NZB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = NZB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AMB = buildAmbient();
  } catch (e) { AC = null; }
}
function osc(type, f) { const o = AC.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }
function gain(v) { const g = AC.createGain(); g.gain.value = v; return g; }
function filt(type, f, q) { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 1; return b; }
function noiseSrc() { const s = AC.createBufferSource(); s.buffer = NZB; s.loop = true; return s; }
function lfo(f, depth, target) { const o = osc('sine', f), g = gain(depth); o.connect(g); g.connect(target); return o; }
function buildAmbient() {
  const out = gain(0); out.connect(AC.destination);
  // низкий гул здания
  const lp = filt('lowpass', 150, 3), dg = gain(.05); lp.connect(dg); dg.connect(out);
  [[41.2, 'sawtooth', .35], [41.2 * 1.013, 'sawtooth', .35], [61.7, 'triangle', .5]].forEach(([f, ty, v]) => { const g = gain(v); osc(ty, f).connect(g); g.connect(lp); });
  lfo(.045, 70, lp.frequency);
  // ветер за окнами
  const ws = noiseSrc(), bp = filt('bandpass', 420, .8), wg = gain(.03); ws.connect(bp); bp.connect(wg); wg.connect(out); ws.start();
  lfo(.07, 260, bp.frequency); lfo(.11, .015, wg.gain);
  // гудение люминесцентных ламп (мерцает вместе со светом этажа)
  const hb = filt('bandpass', 300, 1.5), hg = gain(0); hb.connect(hg); hg.connect(out);
  { const g = gain(.6); osc('sawtooth', 100).connect(g); g.connect(hb); const g2 = gain(.25); osc('square', 200.6).connect(g2); g2.connect(hb); }
  // струнное напряжение — растёт со страхом
  const tg = gain(0), tv = gain(.6), tl = filt('lowpass', 2600, .7); tv.connect(tl); tl.connect(tg); tg.connect(out);
  lfo(6.5, .4, tv.gain);
  [[554.4, .5], [587.3, .45], [830.6, .3], [277.2, .4]].forEach(([f, v]) => { const g = gain(v); osc('triangle', f).connect(g); g.connect(tv); });
  // инфразвуковой рокот
  const sg = gain(0); osc('sine', 32).connect(sg); sg.connect(out);
  return { out, dg, wg, hg, tg, sg };
}
function aSet(param, v, tc) { try { param.setTargetAtTime(v, AC.currentTime, tc || .3); } catch (e) {} }
function dest(pan, dry) {
  const d = dry ? AC.destination : BUS;
  if (pan == null || !AC.createStereoPanner) return d;
  const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(d); return p;
}
function tone(f, d, v, type, f2, when, out) {
  const t0 = AC.currentTime + (when || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + d);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t0 + Math.min(.02, d * .2)); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.connect(g); g.connect(out || BUS); o.start(t0); o.stop(t0 + d + .05);
}
function burst(d, v, f, type, q, when, out, att) {
  const t0 = AC.currentTime + (when || 0), s = noiseSrc(), b = filt(type || 'lowpass', f, q), g = AC.createGain();
  g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(Math.max(.0002, v), t0 + (att || .01)); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  s.connect(b); b.connect(g); g.connect(out || BUS); s.start(t0, Math.random() * 1.5); s.stop(t0 + d + .05);
}
const S = {
  heart(v) {
    const o = dest(null, true);
    tone(58, .16, v, 'sine', 38, 0, o); burst(.1, v * .5, 110, 'lowpass', 1, 0, o);
    tone(50, .18, v * .75, 'sine', 34, .2, o); burst(.1, v * .35, 100, 'lowpass', 1, .2, o);
    HX.pulse = 1;
  },
  breath(v, len) {
    const o = dest(null, true);
    burst(len * .45, v * .7, 1100, 'bandpass', .9, 0, o, len * .18);
    burst(len * .5, v, 700, 'bandpass', .9, len * .5, o, len * .15);
  },
  whisper(v, pan) {
    const o = dest(pan); let t = 0; const n = 7 + (Math.random() * 8 | 0), t0 = AC.currentTime;
    for (let i = 0; i < n; i++) {
      const du = rnd(.05, .16), s = noiseSrc(), b = filt('bandpass', rnd(1400, 3200), rnd(4, 10)), g = AC.createGain(), vv = v * rnd(.4, 1);
      b.frequency.linearRampToValueAtTime(rnd(1200, 3600), t0 + t + du);
      g.gain.setValueAtTime(.0001, t0 + t); g.gain.linearRampToValueAtTime(vv, t0 + t + du * .3); g.gain.linearRampToValueAtTime(.0001, t0 + t + du);
      s.connect(b); b.connect(g); g.connect(o); s.start(t0 + t, Math.random()); s.stop(t0 + t + du + .02);
      t += du + rnd(.02, .12); if (Math.random() < .2) t += rnd(.15, .35);
    }
  },
  creak(v, pan) {
    const t0 = AC.currentTime, d = rnd(.9, 1.8), o = AC.createOscillator(), b = filt('bandpass', rnd(600, 1100), 6), g = AC.createGain();
    o.type = 'sawtooth'; const f = rnd(90, 160); o.frequency.setValueAtTime(f, t0);
    for (let k = 1; k <= 8; k++) o.frequency.linearRampToValueAtTime(f * rnd(.8, 1.5), t0 + d * k / 8);
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + d * .15); g.gain.linearRampToValueAtTime(v * .6, t0 + d * .7); g.gain.linearRampToValueAtTime(.0001, t0 + d);
    const am = AC.createOscillator(), ag = gain(v * .6); am.type = 'square'; am.frequency.value = rnd(18, 35); am.connect(ag); ag.connect(g.gain);
    o.connect(b); b.connect(g); g.connect(dest(pan)); o.start(t0); am.start(t0); o.stop(t0 + d + .05); am.stop(t0 + d + .05);
  },
  steps(n, iv, v, pan, lpF) {
    const o = dest(pan);
    for (let i = 0; i < n; i++) { const w = i * iv * rnd(.92, 1.08), vv = v * rnd(.7, 1); burst(.14, vv, lpF || 180, 'lowpass', 1, w, o); tone(55, .12, vv * .8, 'sine', 40, w, o); }
  },
  knock(v, pan) {
    const o = dest(pan);
    [0, .26, .52, 1.3].forEach(w => { tone(140, .09, v, 'triangle', 90, w, o); burst(.06, v * .8, 700, 'bandpass', 1, w, o); });
  },
  roar(v, pan) {
    const t0 = AC.currentTime, d = 2.4, o = AC.createOscillator(), lp = filt('lowpass', 350, 2), g = AC.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(52, t0 + d);
    const vb = AC.createOscillator(), vg = gain(6); vb.frequency.value = 5; vb.connect(vg); vg.connect(o.frequency);
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + .6); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(lp); lp.connect(g); g.connect(dest(pan)); o.start(t0); vb.start(t0); o.stop(t0 + d + .05); vb.stop(t0 + d + .05);
    burst(d * .8, v * .6, 250, 'lowpass', 1, 0, dest(pan), .5);
  },
  scrape(v, pan) {
    const t0 = AC.currentTime, d = rnd(1, 2), s = noiseSrc(), b = filt('bandpass', rnd(1800, 2600), 14), g = AC.createGain();
    b.frequency.linearRampToValueAtTime(rnd(3200, 4500), t0 + d);
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + .2); g.gain.linearRampToValueAtTime(v * .7, t0 + d * .8); g.gain.linearRampToValueAtTime(.0001, t0 + d);
    s.connect(b); b.connect(g); g.connect(dest(pan)); s.start(t0); s.stop(t0 + d + .05);
  },
  slam(v, pan) { const o = dest(pan); burst(.35, v, 600, 'lowpass', 1, 0, o); tone(70, .4, v, 'sine', 40, 0, o); },
  sting() {
    const t0 = AC.currentTime, lp = filt('lowpass', 3200, 1), g = gain(1); lp.connect(g); g.connect(BUS);
    lp.frequency.setValueAtTime(3200, t0); lp.frequency.exponentialRampToValueAtTime(400, t0 + 1.4);
    [233.1, 246.9, 349.2, 370].forEach(f => tone(f, 1.6, .07, 'sawtooth', f * .97, 0, lp));
    burst(.9, .25, 1800, 'highpass', 1, 0, BUS, .05);
    tone(50, 1.2, .45, 'sine', 28, 0, dest(null, true));
    try { if (typeof SFX !== 'undefined') SFX.play('seen', .85); } catch (e) {}
  },
  tinnitus() { tone(4200, 2.8, .025, 'sine', 4150, 0, dest(null, true)); tone(60, .6, .4, 'sine', 30, 0, dest(null, true)); },
  scream() {
    const t0 = AC.currentTime, b = filt('bandpass', 1200, 2), g = AC.createGain(); b.connect(g); g.connect(BUS);
    g.gain.setValueAtTime(.0001, t0); g.gain.linearRampToValueAtTime(.3, t0 + .05); g.gain.exponentialRampToValueAtTime(.0001, t0 + 1.5);
    [[420, 160], [433, 150]].forEach(([a, z]) => {
      const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t0); o.frequency.exponentialRampToValueAtTime(z, t0 + 1.3);
      const vb = AC.createOscillator(), vg = gain(25); vb.frequency.value = 7; vb.connect(vg); vg.connect(o.frequency);
      o.connect(b); o.start(t0); vb.start(t0); o.stop(t0 + 1.6); vb.stop(t0 + 1.6);
    });
    burst(.9, .3, 1800, 'bandpass', 1, 0, BUS, .02);
    tone(55, 1.5, .5, 'sine', 30, 0, dest(null, true));
  }
};
// Звук запускается по первому касанию/клавише ещё в меню, чтобы слышать грозу и гул
const wake = () => { try { initAudio(); aInit(); } catch (e) {} };
document.addEventListener('pointerdown', wake, { once: true, capture: true });
document.addEventListener('keydown', wake, { once: true, capture: true });

/* ---------------------------------------------------------------------
   3. Декорации: кровавые надписи, отпечатки рук и лужи крови
   --------------------------------------------------------------------- */
function cvs(w, h) { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; }
function roughen(g, w, h, n) {
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd(.2, .9) + ')'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rnd(.5, 2.2), 0, 7); g.fill(); }
  g.globalCompositeOperation = 'source-over';
}
function drip(g, x, y, len, w) {
  g.fillRect(x - w / 2, y, w, len); g.beginPath(); g.arc(x, y + len, w * .9, 0, 7); g.fill();
}
function texFrom(q) { const t = new T.CanvasTexture(q); t.magFilter = t.minFilter = T.LinearFilter; return t; }
function writingTex(txt) {
  const W = 512, Hh = 192, q = cvs(W, Hh), g = q.getContext('2d');
  g.fillStyle = 'rgba(104,6,4,.94)'; g.textBaseline = 'middle';
  let size = 92; g.font = '900 ' + size + 'px ' + FF;
  while (g.measureText(txt).width > W - 40 && size > 30) { size -= 6; g.font = '900 ' + size + 'px ' + FF; }
  const tw = g.measureText(txt).width; let x = (W - tw) / 2;
  for (const ch of txt) {
    const cw = g.measureText(ch).width;
    g.save(); g.translate(x + cw / 2, 70 + rnd(-6, 6)); g.rotate(rnd(-.12, .12)); g.fillText(ch, -cw / 2, 0); g.restore();
    if (ch !== ' ' && Math.random() < .75) drip(g, x + rnd(4, cw - 4), 70 + size * .3, rnd(10, 75), rnd(2, 5));
    x += cw;
  }
  // затемнение к низу — только по уже нарисованной «крови»
  const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, 'rgba(140,10,8,.5)'); gr.addColorStop(1, 'rgba(30,0,0,.6)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, W, Hh); g.globalCompositeOperation = 'source-over';
  roughen(g, W, Hh, 900);
  return texFrom(q);
}
function handTex() {
  const q = cvs(256, 256), g = q.getContext('2d');
  for (let k = 0; k < 2; k++) {
    g.save(); g.translate(70 + k * 110 + rnd(-10, 10), 150 + rnd(-20, 20)); g.rotate(rnd(-.5, .5));
    g.fillStyle = 'rgba(96,6,4,.9)';
    g.beginPath(); g.ellipse(0, 0, 26, 30, 0, 0, 7); g.fill();
    [[-22, -44, -.35], [-9, -58, -.1], [5, -60, .05], [19, -52, .25], [33, -14, .9]].forEach(([fx, fy, a]) => {
      g.save(); g.translate(fx, fy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 6.5, 19, 0, 0, 7); g.fill(); g.restore();
    });
    g.fillRect(-4, 26, 6, rnd(20, 60)); g.restore();
  }
  roughen(g, 256, 256, 600);
  return texFrom(q);
}
function poolTex() {
  const q = cvs(256, 256), g = q.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = 128 + rnd(-60, 60), y = 128 + rnd(-40, 40), r = rnd(10, 46), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(70,2,2,.95)'); gr.addColorStop(.75, 'rgba(60,2,2,.8)'); gr.addColorStop(1, 'rgba(50,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(64,2,2,.7)'; g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { g.lineWidth = rnd(3, 9); g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + rnd(-120, 120), 128 + rnd(-110, 110)); g.stroke(); }
  roughen(g, 256, 256, 500);
  return texFrom(q);
}
function decalMat(t) {
  return new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}
const RC2 = new T.Raycaster(); RC2.layers.mask = 0xffffffff;
function wallHit(F, x, y, z, dz) {
  RC2.set(new T.Vector3(x, y, z), new T.Vector3(0, 0, dz)); RC2.far = 3.4;
  const h = RC2.intersectObjects(F.gr.children, true).find(q => q.face);
  if (!h) return null;
  const mats = Array.isArray(h.object.material) ? h.object.material : [h.object.material];
  if (!mats.includes(M.wall)) return null;
  const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
  if (Math.abs(n.z) < .9) return null;
  return { p: h.point, n };
}
function floorHit(F, x, y, z) {
  RC2.set(new T.Vector3(x, y + 1.2, z), new T.Vector3(0, -1, 0)); RC2.far = 2;
  const h = RC2.intersectObjects(F.gr.children, true).find(q => q.face);
  if (!h) return null;
  const mats = Array.isArray(h.object.material) ? h.object.material : [h.object.material];
  return mats.includes(M.floor) ? h.point : null;
}
const WORDS = [0, 1, 2, 3, 4, 5, 6, 7]; // номера фраз: тексты лежат в i18n.js (ключи word.N)
function placeDecals() {
  const words = WORDS.slice().sort(() => Math.random() - .5);
  const hand = handTex(), pool = poolTex();
  for (let f = 1; f <= 4; f++) {
    const F = G.fl[f]; if (!F || !F.gr) continue;
    F.gr.updateMatrixWorld(true);
    const y0 = f * H;
    const xs = [5.5, 11.5, 21, 31.5, 45, 58.5, 69].sort(() => Math.random() - .5);
    let placed = 0;
    for (const x of xs) {
      if (placed >= 3) break;
      const back = Math.random() < .7, hy = y0 + (placed === 0 ? 2.4 : 1.35 + Math.random() * .3);
      const h = wallHit(F, x, hy, 2.5, back ? -1 : 1);
      if (!h) continue;
      const isWord = placed === 0 || (placed === 1 && Math.random() < .5);
      const geo = isWord ? new T.PlaneGeometry(2.3, .86) : new T.PlaneGeometry(.9, .9);
      const mesh = new T.Mesh(geo, decalMat(isWord ? writingTex(TX('word.' + (words.length ? words.pop() : 0))) : hand));
      // группа этажа сама смещена по высоте — переводим мировую точку в её локальные координаты
      const wp = h.p.clone().addScaledVector(h.n, .02);
      F.gr.add(mesh); mesh.position.copy(F.gr.worldToLocal(wp.clone()));
      mesh.lookAt(wp.add(h.n));
      if (!isWord) mesh.rotation.z += rnd(-.4, .4);
      placed++;
    }
    for (let i = 0; i < 2; i++) {
      const x = rnd(3, LEN - 3), z = rnd(1.2, CW - 1.2), pt = floorHit(F, x, y0, z);
      if (!pt) continue;
      const s = rnd(.9, 1.7), mesh = new T.Mesh(new T.PlaneGeometry(s * 1.4, s), decalMat(pool));
      mesh.rotation.set(-Math.PI / 2, 0, rnd(0, 6.28));
      F.gr.add(mesh); mesh.position.copy(F.gr.worldToLocal(new T.Vector3(pt.x, pt.y + .012, pt.z)));
    }
  }
}

/* ---------------------------------------------------------------------
   4. «Видение»: тёмная фигура с красными глазами в конце коридора
   --------------------------------------------------------------------- */
const SH = { spr: null, on: 0, t: 0, look: 0, next: 50, op: 0, out: 0, f: 0 };
(function () {
  const q = cvs(128, 256), g = q.getContext('2d');
  g.fillStyle = '#000'; g.shadowColor = '#000'; g.shadowBlur = 14;
  g.beginPath(); g.ellipse(64, 40, 14, 19, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(34, 76); g.quadraticCurveTo(64, 58, 94, 76); g.lineTo(86, 170); g.lineTo(82, 250); g.lineTo(68, 250); g.lineTo(64, 180);
  g.lineTo(60, 250); g.lineTo(46, 250); g.lineTo(42, 170); g.closePath(); g.fill();
  g.lineCap = 'round'; g.strokeStyle = '#000'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(36, 80); g.quadraticCurveTo(24, 140, 20, 205); g.stroke();
  g.beginPath(); g.moveTo(92, 80); g.quadraticCurveTo(104, 140, 108, 205); g.stroke();
  g.shadowColor = '#ff2a10'; g.shadowBlur = 8; g.fillStyle = '#ff3a1a';
  g.beginPath(); g.arc(57, 40, 2.3, 0, 7); g.fill(); g.beginPath(); g.arc(71, 40, 2.3, 0, 7); g.fill();
  const mat = new T.SpriteMaterial({ map: texFrom(q), transparent: true, depthWrite: false, opacity: 0 });
  SH.spr = new T.Sprite(mat); SH.spr.scale.set(1.05, 2.1, 1); SH.spr.visible = false; scene.add(SH.spr);
})();
function shadowTry(p, m) {
  if (HX.fear > .12 || p.hid || p.vt || p.down || p.f < 1 || p.f > 4) return 0;
  if (p.z < .5 || p.z > CW - .5 || p.x < 1 || p.x > LEN - 1) return 0;
  const sy = Math.sin(p.yaw); if (Math.abs(sy) < .75) return 0;
  const x = p.x - Math.sign(sy) * rnd(12, 18); if (x < 1.5 || x > LEN - 1.5) return 0;
  const pt = { x, z: rnd(1.3, CW - 1.3), f: p.f, y: p.f * H };
  if (m.f === p.f && dd(m, pt) < 14) return 0;
  if (!los(p, pt)) return 0;
  SH.on = 1; SH.t = 0; SH.look = 0; SH.op = 0; SH.out = 0; SH.f = p.f; SH.x = pt.x; SH.z = pt.z;
  SH.spr.position.set(pt.x, p.f * H + 1.05, pt.z); SH.spr.visible = true;
  return 1;
}
function shadowUpd(p, gdt, rdt) {
  if (!SH.on) return;
  SH.t += gdt;
  const dx = SH.x - p.x, dz = SH.z - p.z, d = Math.hypot(dx, dz) || 1;
  const dot = (dx * -Math.sin(p.yaw) + dz * -Math.cos(p.yaw)) / d;
  if (dot > .93) SH.look += gdt;
  if (!SH.out && (SH.look > .45 || d < 8 || SH.t > 7 || HX.fear > .3 || p.f !== SH.f || G.over)) {
    SH.out = 1;
    if (SH.look > .45 || d < 8) {
      HX.glitch = Math.max(HX.glitch, .55); HX.flSeq = .35;
      if (AC) S.whisper(.12, clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d, -1, 1));
    }
  }
  SH.op = SH.out ? Math.max(0, SH.op - rdt * 7) : Math.min(.95, SH.op + rdt * 3);
  SH.spr.material.opacity = SH.op;
  if (SH.out && SH.op <= 0) { SH.on = 0; SH.spr.visible = false; }
}

/* ---------------------------------------------------------------------
   5. Вступление, экран смерти, меню и настройки (DOM + CSS)
   --------------------------------------------------------------------- */
const css = document.createElement('style');
css.textContent = `
#hIntro{position:fixed;inset:0;z-index:15;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center;font-family:var(--font);color:#c9d1b0;animation:hIn 5.2s ease forwards}
#hIntro div{opacity:0;letter-spacing:4px;text-shadow:0 0 14px #b8442f88,2px 2px #000}
#hIntro .l1{font-size:clamp(28px,6vw,54px);animation:hLn .9s .3s forwards}
#hIntro .l2{font-size:clamp(12px,2.4vw,17px);color:#8a9078;margin-top:10px;animation:hLn .9s 1s forwards}
#hIntro .l3{font-size:clamp(13px,2.6vw,19px);color:#c03a28;margin-top:26px;animation:hLn .9s 1.8s forwards}
@keyframes hIn{0%,62%{opacity:1}100%{opacity:0}}
@keyframes hLn{to{opacity:1}}
#menu h1{animation:hFl 7s infinite}
@keyframes hFl{0%,100%{opacity:1;text-shadow:0 0 18px #b8442f99,2px 2px #000}
 41%{opacity:1}42%{opacity:.35}43%{opacity:1;text-shadow:-3px 0 #b8442f,3px 0 #2a6a7a,2px 2px #000}44%{text-shadow:0 0 18px #b8442f99,2px 2px #000}
 77%{opacity:1}78%{opacity:.6}79%{opacity:1}}
#hHead{color:#8a9078;font-size:12px;letter-spacing:2px;margin:4px 0 20px;text-shadow:1px 1px #000;opacity:.85}
body.hDead #end{background:radial-gradient(ellipse at center,#2a0303ee 0,#090000f7 70%,#000 100%)}
body.hDead #end h1{color:#c41010;letter-spacing:4px;text-shadow:0 0 22px #ff000088,3px 3px #000;animation:hShake .18s infinite,hFl2 2.4s infinite}
body.hDead #end h1::after{content:var(--hDeadSub);display:block;margin-top:14px;font-size:14px;letter-spacing:2px;color:#8a6a60;text-shadow:none}
body.hWin #end{background:radial-gradient(ellipse at center,#0c1410ee 0,#020402f7 75%)}
body.hWin #end h1::after{content:var(--hWinSub);display:block;margin-top:14px;font-size:14px;letter-spacing:2px;color:#8a9078;text-shadow:none}
@keyframes hShake{0%{transform:translate(0,0)}25%{transform:translate(-1px,1px)}50%{transform:translate(1px,-1px)}75%{transform:translate(-1px,-1px)}}
@keyframes hFl2{0%,100%{opacity:1}48%{opacity:1}50%{opacity:.4}52%{opacity:1}}
`;
document.head.appendChild(css);
// подписи экранов смерти/побега лежат в CSS-переменных (content: var(--…)), обновляются при смене языка
const hSubs = () => {
  const st = document.documentElement.style;
  st.setProperty('--hDeadSub', JSON.stringify(TX('end.subLose')));
  st.setProperty('--hWinSub', JSON.stringify(TX('end.subWin')));
};
hSubs(); window.addEventListener('langchange', hSubs);
{
  const sub = document.querySelector('#menu h1');
  if (sub) { const d = document.createElement('div'); d.id = 'hHead'; d.setAttribute('data-i18n', 'menu.tagline'); d.textContent = TX('menu.tagline'); sub.after(d); }
  const back = $('b-back2');
  if (back) {
    const b = document.createElement('button'); b.className = 'big'; b.id = 'hfxb';
    const up = () => { b.textContent = TX('set.hfx', fxOn() ? TX('set.on') : TX('set.off')); };
    window.addEventListener('langchange', up);
    b.onclick = () => { SET.hfx = !fxOn(); saveSet(); up(); }; up();
    back.before(b, document.createElement('br'));
  }
}
function intro() {
  const old = $('hIntro'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'hIntro';
  d.innerHTML = '<div class="l1">23:47</div><div class="l2">' + TX('intro.l2') + '</div><div class="l3">' + TX('intro.l3') + '</div>';
  document.body.appendChild(d); setTimeout(() => d.remove(), 5400);
}

/* ---------------------------------------------------------------------
   6. Покадровый хук: оборачиваем ren.render и подстраиваем мир/звук
      прямо перед отрисовкой сцены (значения игра выставляет заново
      каждый кадр, поэтому умножения не накапливаются).
   --------------------------------------------------------------------- */
function tick() { const now = performance.now(), rdt = Math.min(.1, (now - HX.last) / 1000 || 0); HX.last = now; HX.rt += rdt; return rdt; }
function decay(rdt) {
  HX.glitch = Math.max(0, HX.glitch - rdt * 1.6); HX.hurt = Math.max(0, HX.hurt - rdt * 1.1); HX.pulse = Math.max(0, HX.pulse - rdt * 4);
}
function panOf(p, x, z) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; return clamp((dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / d, -1, 1); }

function newGame() {
  HX.php = G.me.hp; HX.pst = G.m.st; HX.over = 0; HX.decals = 0; HX.evT = rnd(20, 35); HX.lastSting = -99; HX.lastUp = -99;
  SH.on = 0; SH.next = rnd(45, 80); if (SH.spr) SH.spr.visible = false;
  document.body.classList.remove('hDead', 'hWin');
  intro();
}

function ambientEvent(p) {
  const pan = rnd(-1, 1), r = Math.random();
  if (r < .2) S.whisper(rnd(.05, .09), pan);
  else if (r < .38) S.creak(rnd(.05, .09), pan);
  else if (r < .56) S.steps(4 + (Math.random() * 5 | 0), rnd(.45, .7), rnd(.08, .16), pan, 140);
  else if (r < .68) S.knock(rnd(.05, .1), pan);
  else if (r < .8) S.scrape(rnd(.02, .04), pan);
  else if (r < .9) S.slam(rnd(.12, .22), pan);
  else S.roar(rnd(.05, .09), pan);
}

function preScene() {
  const rdt = tick(); aInit(); decay(rdt);
  const p = G && G.me, m = G && G.m; if (!p || !m) return;
  if (HX.g !== G) { HX.g = G; newGame(); }
  if (!HX.decals) { HX.decals = 1; try { placeDecals(); } catch (e) { console.warn('horror decals', e); } }
  const paused = !!G.over || !LKD(), gdt = paused ? 0 : rdt, F = G.fl[p.f] || {};

  // --- страх: насколько близко Xasan prime и видит ли он игрока
  let f = 0;
  const dy = m.y - p.y, d = dd(m, p);
  if (!p.down && !G.over) {
    if (Math.abs(dy) < 2.2 && d < 28) {
      f = clamp(1 - (d - 3) / 22, 0, 1); f = f * f * (3 - 2 * f);
      if (m.st === 'chase') f = Math.max(f, .55 + .45 * clamp(1 - d / 16, 0, 1));
      else f *= m.st === 'inv' ? .8 : .6;
      if (m.st !== 'chase' && !los(m, p)) f *= .7;
    } else if (Math.abs(dy) < 4.6 && d < 10) f = .15;
    if (m.stun > 0) f *= .5;
  }
  HX.fear += (f - HX.fear) * Math.min(1, rdt * (f > HX.fear ? 2.5 : .6));
  const fear = HX.fear;
  HX.dark += ((F.out > 0 ? 1 : 1 - (F.fv == null ? 1 : F.fv)) - HX.dark) * Math.min(1, rdt * 3);

  // --- события
  if (m.st === 'chase' && HX.pst !== 'chase' && Math.abs(dy) < 2.2 && G.t - HX.lastSting > 18 && !G.over) {
    HX.lastSting = G.t; HX.glitch = Math.max(HX.glitch, .8); G.shake = Math.max(G.shake || 0, .35);
    if (AC) S.sting();
  }
  HX.pst = m.st;
  if (p.hp < HX.php && !G.over) { HX.hurt = 1; HX.glitch = Math.max(HX.glitch, .6); if (AC) S.tinnitus(); }
  HX.php = p.hp;
  if (G.over && !HX.over) {
    HX.over = 1;
    if (G.over === 'lose') { document.body.classList.add('hDead'); HX.glitch = 1; HX.hurt = 1; if (AC) S.scream(); }
    else document.body.classList.add('hWin');
  }

  if (AC && !paused) {
    // сердцебиение
    if (fear > .18) { HX.hbT -= rdt; if (HX.hbT <= 0) { HX.hbT = 60 / (62 + 95 * fear); S.heart(.1 + .35 * fear); } } else HX.hbT = 0;
    // дыхание: в укрытии рядом с маньяком или после бега до изнеможения
    if ((p.hid && fear > .25) || p.ex) { HX.brT -= rdt; if (HX.brT <= 0) { HX.brT = p.hid ? 2.6 - 1.1 * fear : 1.5; S.breath(p.hid ? .04 + .07 * fear : .08, p.hid ? 1.6 : 1.2); } } else HX.brT = 0;
    // случайные звуки здания
    if (fear < .35) { HX.evT -= gdt; if (HX.evT <= 0) { HX.evT = rnd(18, 42); ambientEvent(p); } }
    // тяжёлые шаги маньяка этажом выше/ниже
    const moved = Math.hypot(m.x - HX.mlx, m.z - HX.mlz) > .004; HX.mlx = m.x; HX.mlz = m.z;
    if (Math.abs(dy) >= 2.2 && Math.abs(dy) < 4.6 && d < 13 && moved && !m.stun) {
      HX.mfT -= gdt;
      if (HX.mfT <= 0) {
        HX.mfT = m.st === 'chase' ? .32 : .55; S.steps(1, 0, .3 * (1 - d / 13) + .05, panOf(p, m.x, m.z), 150);
        if (G.t - HX.lastUp > 90 && !(G.mt > 0)) { HX.lastUp = G.t; say(dy > 0 ? TX('msg.stepsAbove') : TX('msg.stepsBelow')); }
      }
    }
    // маньяк проходит мимо укрытия
    if (p.hid && Math.abs(dy) < 2.2 && d < 4.5 && m.st !== 'chase' && G.t - HX.lastPass > 25) {
      HX.lastPass = G.t; try { SFX.play('pass', .75); } catch (e) {}
    }
    // свет погас — иногда шёпот в темноте
    if (F.out > 0 && !HX.pOut && Math.random() < .5) setTimeout(() => { if (AC && G && !G.over) S.whisper(.09, rnd(-1, 1)); }, 900);
  }
  HX.pOut = F.out > 0 ? 1 : 0;

  // --- видение
  if (!paused && !SH.on) { SH.next -= gdt; if (SH.next <= 0) { SH.next = 5; if (shadowTry(p, m)) SH.next = rnd(55, 120); } }
  shadowUpd(p, gdt, rdt);

  // --- мир: темнее и гуще туман
  amb.intensity *= .8;
  scene.fog.density *= 1.2;
  // фонарик: редкие сбои, чаще при страхе
  if (!paused) { HX.flT -= rdt; if (HX.flT <= 0) { HX.flT = rnd(12, 35) * (1 - .6 * fear); HX.flSeq = rnd(.25, .7); } }
  if (HX.flSeq > 0) { HX.flSeq -= rdt; if (spot.intensity > 0 && Math.random() < .5) spot.intensity *= rnd(.05, .4); }
  // красное свечение маньяка пульсирует во время погони
  if (mrl.intensity > 0 && m.st === 'chase') mrl.intensity *= 1.4 + .6 * Math.sin(HX.rt * 10);
  // камера: лёгкое «живое» покачивание, дрожь при сильном страхе
  if (!G.over) {
    cam.rotation.x += Math.sin(HX.rt * .9) * .0035 * (1 + 2 * fear);
    cam.rotation.z += Math.sin(HX.rt * .63) * .004 * (1 + fear);
    if (fear > .6) { cam.rotation.x += (Math.random() - .5) * .005 * fear; cam.rotation.y += (Math.random() - .5) * .004 * fear; }
  }

  // --- эмбиент-микс
  if (AMB) {
    const outside = p.f === 1 && p.z > CW + .3;
    aSet(AMB.out.gain, document.hidden || G.over === 'win' ? 0 : G.over ? .35 : 1, .6);
    aSet(AMB.dg.gain, .05 + .03 * HX.dark, .5);
    aSet(AMB.wg.gain, outside ? .07 : .028, .8);
    aSet(AMB.hg.gain, outside || p.f < 1 ? 0 : .02 * (F.out > 0 ? 0 : (F.fv == null ? 1 : F.fv)), .02);
    aSet(AMB.tg.gain, G.over ? 0 : Math.pow(fear, 1.6) * .05, .25);
    aSet(AMB.sg.gain, G.over ? 0 : fear * .18, .3);
  }
}

function preMenu() {
  const rdt = tick(); aInit(); decay(rdt);
  HX.fear *= Math.max(0, 1 - rdt * 2); HX.dark *= Math.max(0, 1 - rdt * 2);
  // вспышка молнии — короткий глитч
  try { if (mR.bolt && mR.bolt !== HX.bolt) HX.glitch = Math.max(HX.glitch, .3); HX.bolt = mR.bolt; } catch (e) {}
  if (AMB) {
    aSet(AMB.out.gain, document.hidden ? 0 : .75, .8);
    aSet(AMB.dg.gain, .05, .5); aSet(AMB.wg.gain, .06, .8); aSet(AMB.hg.gain, 0, .2); aSet(AMB.tg.gain, 0, .3); aSet(AMB.sg.gain, 0, .3);
    HX.menuEv -= rdt; if (HX.menuEv <= 0) { HX.menuEv = rnd(25, 50); if (Math.random() < .5) S.whisper(.04, rnd(-1, 1)); else S.creak(.04, rnd(-1, 1)); }
  }
}

function prePost() {
  if (!U || !U.hT) return;
  const on = fxOn();
  U.hOn.value = on ? 1 : 0;
  U.hT.value = HX.rt % 1000;
  U.hF.value = HX.fear;
  U.hH.value = HX.hurt;
  U.hG.value = on ? HX.glitch : 0;
  U.hD.value = HX.dark;
  U.hB.value = HX.pulse;
}

const _render = ren.render.bind(ren);
ren.render = function (s, c) {
  try {
    if (s === scene && G) preScene();
    else if (s === ps) prePost();
    else if (typeof MS !== 'undefined' && s === MS) preMenu();
  } catch (e) { if (!HX.err) { HX.err = 1; console.warn('horror fx', e); } }
  return _render(s, c);
};
})();
