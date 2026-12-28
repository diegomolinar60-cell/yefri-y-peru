// Sudadera 3D del hero. La foto se queda si no hay WebGL o si algo no carga.
// Luz de estudio horneada (domo) + luz principal con sombra en vivo; punto, felpa y canalé se calculan en el sombreador.
(() => {
const marco = document.querySelector('.giro'), foto = document.querySelector('#hero-img'), voltear = document.querySelector('#h-voltear'), pista = document.querySelector('.pista-giro');
const script = (src) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.append(s); });
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DETALLE = `
  uniform sampler2D uZonas; uniform vec3 uTela, uTinta; uniform float uRib;
  float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
  float punto(vec2 s){ float a=abs(fract(s.x)-.5)*2.; float y=fract(s.y+a*.55); return sqrt(max(0.,1.-pow(abs(a-.5)*2.,2.)))*sin(3.14159*y); }
  float alto(vec2 u, float fino){ vec2 mm=u*2000.; float h=.55*vn(mm/5.5)+.38*vn(mm/2.3)+.25*vn(mm/1.1); h+=fino*1.1*punto(mm/vec2(2.,1.7)); if(uRib>.5) h=.35*h+3.4*pow(abs(sin(3.14159*mm.x/6.2)),.65); return h; }`;

async function iniciar() {
  const c = document.createElement('canvas'); if (!c.getContext('webgl2')) return;
  await Promise.all([script('https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js'), script('sudadera-datos.js')]);
  const T = window.THREE, D = window.SUDADERA, r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping;
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  const textura = async (u, srgb) => { const i = new Image(); i.src = u; await i.decode(); const t = new T.Texture(i); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  const [luz, r1, z1, r2, z2] = await Promise.all([textura(D.luz, true), textura(D.m1.relieve), textura(D.m1.zonas), textura(D.m2.relieve), textura(D.m2.zonas)]); const MAPAS = { m1: [r1, z1], m2: [r2, z2] };

  const U = { uZonas: { value: z2 }, uTela: { value: new T.Color() }, uTinta: { value: new T.Color() } };
  const material = (rib) => { const m = new T.MeshPhysicalMaterial({ normalMap: r2, lightMap: luz, lightMapIntensity: Math.PI * 2.1 * .6, roughness: .95, side: T.DoubleSide, sheen: .55, sheenRoughness: .7 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uRib: { value: rib } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DETALLE)
      .replace('#include <color_fragment>', `vec3 zo=texture2D(uZonas,vNormalMapUv).rgb, re=texture2D(normalMap,vNormalMapUv).rgb; float est=max(zo.r,zo.g); vec2 mm=vNormalMapUv*2000.;
        float ancho=max(length(dFdx(vNormalMapUv)),length(dFdy(vNormalMapUv)))*2000., fino=1.-smoothstep(.45,1.1,ancho), cerca=1.-smoothstep(1.2,3.,ancho);
        vec3 co=uTela*(1.-.38*re.b); co=mix(co,uTinta,zo.r); co=mix(co,uTinta*pow(zo.b/.85,2.2),zo.g);
        co*=1.+(1.-est)*(.16*(vn(mm/3.1)-.5)+.10*(vn(mm/14.)-.5)); if(uRib>.5) co*=.70+.34*pow(abs(sin(3.14159*mm.x/6.2)),.8); diffuseColor.rgb=co;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.95-.36*zo.r;')
      .replace('#include <normal_fragment_maps>', `{ vec2 n2=re.xy*2.-1.; float e=.00022, h0=alto(vNormalMapUv,fino); vec2 g=vec2(alto(vNormalMapUv+vec2(e,0.),fino)-h0, alto(vNormalMapUv+vec2(0.,e),fino)-h0);
        n2-=g*(.62*mix(.55,1.,cerca)*(1.-.93*zo.r)*(1.-.88*zo.g)); normal=normalize(tbn*vec3(n2,sqrt(max(.05,1.-dot(n2,n2))))); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight*=.56; outgoingLight=mix(outgoingLight, .8+.2*(1.-exp(-(outgoingLight-.8)/.2)), step(.8,outgoingLight));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 's' + rib; return m; };
  const tela = material(0), rib = material(1);

  // Malla: Int16 / Uint16 → geometría
  const bin = Uint8Array.from(atob(D.malla), (x) => x.charCodeAt(0)).buffer, L = new DataView(bin).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, L))), O = 4 + L;
  const prenda = new T.Group(), giro = new T.Group(), escena = new T.Scene(); prenda.scale.setScalar(H.E); prenda.position.z = .0416; giro.add(prenda); escena.add(giro);
  H.partes.forEach((p, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bin, O + p.p[0], p.p[1]), (v) => v / 32767), 3)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bin, O + p.u[0], p.u[1]), 2, true));
    g.setIndex(new T.BufferAttribute(new (p.b === 2 ? Uint16Array : Uint32Array)(bin, O + p.i[0], p.i[1]), 1)); g.computeVertexNormals(); const m = new T.Mesh(g, i >= 8 && i <= 11 ? rib : tela); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; prenda.add(m); });

  const dir = (x, y, z, f, s) => { const l = new T.DirectionalLight(0xffffff, Math.PI * f); l.position.set(x, y, z).normalize().multiplyScalar(2.5); if (s) { l.castShadow = true; l.shadow.mapSize.set(1536, 1536); l.shadow.radius = 5; Object.assign(l.shadow.camera, { left: -.72, right: .72, top: .72, bottom: -.72, near: .5, far: 5 }); l.shadow.bias = -.0008; l.shadow.normalBias = .003; } escena.add(l); };
  dir(-.92, .95, .78, 2.35, true); dir(.95, .55, -.75, .4);
  const camara = new T.PerspectiveCamera(16, 1, .5, 12), dist = .625 / Math.tan(8 * Math.PI / 180); camara.position.z = dist;

  // Giro con inercia. y = grados de la toma (190 = espalda), x = inclinación.
  const v = { y: quieto ? 190 : 140, x: 4, vy: 0, meta: 190, toma: null }; let sucio = true, visible = true, antes = 0, tocada = false;
  const medir = () => { const w = marco.clientWidth, h = marco.clientHeight; if (!w) return; r.setSize(w, h, false); camara.aspect = w / h; camara.fov = 2 * Math.atan(Math.tan(8 * Math.PI / 180) * h / w) * 180 / Math.PI; camara.updateProjectionMatrix(); sucio = true; };
  const vestir = ({ m, a, b }) => { const [re, zo] = MAPAS[m]; tela.normalMap = rib.normalMap = re; U.uZonas.value = zo; U.uTela.value.set(a); U.uTinta.value.set(b); const s = new T.Color(a).lerp(new T.Color('#fff'), .1).multiplyScalar(.28); tela.sheenColor.copy(s); rib.sheenColor.copy(s); sucio = true; };
  const cara = () => { const d = ((v.meta ?? v.y) % 360 + 360) % 360, esp = d > 90 && d < 270; if (esp !== v.esp) { v.esp = esp; voltear.querySelector('span').textContent = esp ? 'Ver el frente' : 'Ver la espalda'; } return esp; };
  const cuadro = (t) => { requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = t; if (!visible) return;
    if (!v.toma) { if (v.meta != null) { const d = v.meta - v.y; v.y += d * (1 - Math.exp(-dt * 5)); if (Math.abs(d) < .05) { v.y = v.meta; v.meta = null; } sucio = true; }
      else if (Math.abs(v.vy) > 1) { v.y += v.vy * dt; v.vy *= Math.exp(-dt * 3.2); sucio = true; if (Math.abs(v.vy) <= 1) cara(); }
      if (Math.abs(v.x - 4) > .05) { v.x += (4 - v.x) * (1 - Math.exp(-dt * 4)); sucio = true; } }
    if (!sucio) return; sucio = false; cara(); giro.rotation.set(v.x * Math.PI / 180, -v.y * Math.PI / 180, 0, 'XYZ'); r.render(escena, camara); };
  const usada = () => { if (!tocada) { tocada = true; pista.classList.add('usada'); } };
  marco.addEventListener('pointerdown', (e) => { if (e.button) return; v.toma = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; v.meta = null; v.vy = 0; marco.setPointerCapture(e.pointerId); marco.classList.add('agarrada'); });
  marco.addEventListener('pointermove', (e) => { const p = v.toma; if (!p || p.id !== e.pointerId) return; const t = performance.now(), g = 200 / marco.clientWidth, dx = (e.clientX - p.x) * g; v.y -= dx; v.vy = .7 * v.vy + .3 * (-dx / Math.max(.004, (t - p.t) / 1000));
    if (e.pointerType === 'mouse') v.x = Math.max(-18, Math.min(30, v.x + (e.clientY - p.y) * .12)); Object.assign(p, { x: e.clientX, y: e.clientY, t }); if (Math.abs(dx) > .2) usada(); sucio = true; });
  const soltar = (e) => { if (!v.toma || v.toma.id !== e.pointerId) return; if (performance.now() - v.toma.t > 90 || quieto) v.vy = 0; v.vy = Math.max(-500, Math.min(500, v.vy)); v.toma = null; marco.classList.remove('agarrada'); cara(); };
  marco.addEventListener('pointerup', soltar); marco.addEventListener('pointercancel', soltar);
  const girarA = (g) => { v.vy = 0; v.meta = g; if (quieto) { v.y = g; v.meta = null; } sucio = true; usada(); cara(); };
  marco.addEventListener('keydown', (e) => { const k = { ArrowLeft: 30, ArrowRight: -30 }[e.key]; if (k) { e.preventDefault(); girarA((v.meta ?? v.y) + k); } });
  voltear.onclick = () => { const b = v.meta ?? v.y; const fin = cara() ? 380 : 190; girarA(fin + 360 * Math.round((b + 90 - fin) / 360)); };

  c.setAttribute('aria-hidden', 'true'); marco.append(c); new ResizeObserver(medir).observe(marco); medir(); new IntersectionObserver(([e]) => { visible = e.isIntersecting; sucio = true; }).observe(marco);
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); marco.classList.remove('viva'); window.hero3d = null; }); c.addEventListener('webglcontextrestored', () => location.reload());
  vestir(window.heroEstado); window.hero3d = { vestir, v }; r.compile(escena, camara); requestAnimationFrame((t) => { antes = t; cuadro(t); marco.classList.add('viva'); marco.tabIndex = 0; voltear.hidden = false; pista.hidden = false; cara(); });
}
const arranca = () => iniciar().catch((e) => console.warn('Sudadera 3D no disponible, queda la foto.', e));
document.readyState === 'complete' ? arranca() : addEventListener('load', arranca);
})();
