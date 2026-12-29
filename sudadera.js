// Sudadera 3D del hero. La foto se queda si no hay WebGL o si algo no carga.
// Luz de estudio horneada (domo) + luz principal con sombra en vivo; punto, felpa y canalé se calculan en el sombreador.
(() => {
const marco = document.querySelector('.giro'), foto = document.querySelector('#hero-img'), voltear = document.querySelector('#h-voltear'), pista = document.querySelector('.pista-giro');
const script = (src) => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; document.head.append(s); });
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DETALLE = `
  uniform sampler2D uZonas; uniform vec3 uTela, uTinta; uniform float uRib, uForro; uniform vec2 uLuces; uniform vec3 uCuello;
  float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
  float punto(vec2 s){ float a=abs(fract(s.x)-.5)*2.; float y=fract(s.y+a*.55); return sqrt(max(0.,1.-pow(abs(a-.5)*2.,2.)))*sin(3.14159*y); }
  float alto(vec2 u, float fino){ vec2 mm=u*2000.; float h=.55*vn(mm/5.5)+.38*vn(mm/2.3)+.25*vn(mm/1.1); h+=fino*1.1*punto(mm/vec2(2.,1.7)); if(uRib>.5) h=.35*h+3.4*pow(abs(sin(3.14159*mm.x/6.2)),.65); return h; }`;

// Cuerpo de tela: mangas con hombro y codo, torso que se junta, se tuerce y se abre al pasar la cabeza. Con todo en cero no cambia nada.
const CUERPO = `
  uniform vec2 uOnda; uniform vec4 uHombro, uTela2, uCabeza; uniform vec2 uCodo; uniform float uCara;
  void plano(inout vec3 v, vec2 d, float a){ float c=cos(a), s=sin(a), k=dot(v.xy,d), m=k*c-v.z*s; v.z=k*s+v.z*c; v.xy+=d*(m-k); }
  vec2 gira(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(v.x*c-v.y*s, v.x*s+v.y*c); }
  void mueve(inout vec3 q, inout vec3 n){
    float s=q.x<0.?-1.:1., ax=abs(q.x), w=smoothstep(.16,.36,ax)*mix(smoothstep(-.06,.10,q.y),1.,smoothstep(.235,.33,ax))*smoothstep(-.24,-.15,(ax-.2)*.734+(q.y-.15)*.678), y0=q.y;
    if(w>0.){ // manga: codo, caída y levantada desde el hombro
      vec2 d=vec2(.678,-.734); vec3 h=vec3(.2,.15,-.03), v=vec3(ax,q.y,q.z)-h, m=vec3(n.x*s,n.yz), co=vec3(d*.27,0.); bool der=s>0.;
      float l=dot(v.xy,d), e=(der?uCodo.x:uCodo.y)*smoothstep(.14,.40,l), f=(der?uHombro.z:uHombro.w)*w, u=(der?uHombro.x:uHombro.y)*w;
      v-=co; plano(v,d,e); v+=co; plano(m,d,e); plano(v,d,f); plano(m,d,f); v.xy=gira(v.xy,u); m.xy=gira(m.xy,u); v+=h; q=vec3(v.x*s,v.yz); n=vec3(m.x*s,m.yz); }
    float t=1.-w, y=mix(y0,.15,w), baja=max(0.,.2-y); // torso
    float ju=uTela2.x; vec2 c=vec2(0.,-.01), p=q.xz-c; float ra=length(p)+1e-4; vec2 rr=p/ra;
    float env=smoothstep(-.35,-.2,y)*(1.-smoothstep(.02,.17,y))*t, fa=y*40.+1.2*sin(q.x*8.+1.)+.8*sin(q.z*11.), A=.015*ju*env;
    p+=rr*A*sin(fa); n.y-=dot(n.xz,rr)*A*40.*cos(fa);
    q.y+=t*baja*.36*ju;
    float ag=uCabeza.z*smoothstep(.05,-.34,y)*t; p*=vec2(1.+.2*ag,1.-.2*ag);
    float yc=q.y-uCabeza.x, cab=uCabeza.y*exp(-yc*yc/.0121)-uCabeza.w*smoothstep(.13,.24,y0)*t-uCara*smoothstep(.02,.16,yc)*t*(1.+.35*sin(atan(p.y,p.x)*3.+y*9.)); p*=1.+cab*exp(-ra*ra/.04);
    float tw=uTela2.y*(y-.12); p=gira(p,tw); n.xz=gira(n.xz,tw); q.xz=p+c; q.xz+=uTela2.zw*baja*baja*4.;
    n=normalize(n);
  }`;

async function iniciar() {
  const c = document.createElement('canvas'); if (!c.getContext('webgl2')) return;
  await Promise.all([script('https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js'), script('sudadera-datos.js')]);
  const T = window.THREE, D = window.SUDADERA, r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping;
  const aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  const textura = async (u, srgb) => { const i = new Image(); i.src = u; await i.decode(); const t = new T.Texture(i); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  const [luz, r1, z1, r2, z2] = await Promise.all([textura(D.luz, true), textura(D.m1.relieve), textura(D.m1.zonas), textura(D.m2.relieve), textura(D.m2.zonas)]); const MAPAS = { m1: [r1, z1], m2: [r2, z2] };

  const U = { uZonas: { value: z2 }, uOnda: { value: new T.Vector2() }, uHombro: { value: new T.Vector4() }, uTela2: { value: new T.Vector4() }, uCabeza: { value: new T.Vector4() }, uCodo: { value: new T.Vector2() }, uCara: { value: 0 }, uForro: { value: 0 }, uLuces: { value: new T.Vector2() }, uCuello: { value: new T.Vector3() }, uTela: { value: new T.Color() }, uTinta: { value: new T.Color() } };
  const material = (rib) => { const m = new T.MeshPhysicalMaterial({ normalMap: r2, lightMap: luz, lightMapIntensity: Math.PI * 2.1 * .6, roughness: .95, side: T.FrontSide, shadowSide: T.DoubleSide, sheen: .55, sheenRoughness: .7 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uRib: { value: rib } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CUERPO).replace('#include <beginnormal_vertex>', 'vec3 mq=position*.7, objectNormal=normal; mueve(mq,objectNormal);').replace('#include <begin_vertex>', `vec3 transformed=mq/.7;
        { vec3 q=position*5.; float o=uOnda.x; transformed+=uOnda.y*smoothstep(-.36,-.08,position.y)*(1.-smoothstep(.5,.68,abs(position.x)))*vec3(sin(q.y*1.3+o)+.5*sin(q.z*2.1-o*1.4), .4*sin(q.x*1.7+o*.8), sin(q.y*1.1+q.x*.8-o*1.1)); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DETALLE)
      .replace('#include <color_fragment>', `vec3 zo=texture2D(uZonas,vNormalMapUv).rgb, re=texture2D(normalMap,vNormalMapUv).rgb;
        // La cara de adentro comparte el dibujo de la de afuera, pero volteado: ahí la tela va lisa y afelpada
        vec2 ux=dFdx(vNormalMapUv), uy=dFdy(vNormalMapUv); float forro=uForro*step((ux.x*uy.y-ux.y*uy.x)*(gl_FrontFacing?1.:-1.),0.); vec2 hz=texture2D(uZonas,vNormalMapUv,4.).rg; float huella=max(hz.r,hz.g); re=mix(re,vec3(.5,.5,0.),forro*smoothstep(.01,.06,huella)); zo*=1.-forro; float est=max(zo.r,zo.g); vec2 mm=vNormalMapUv*2000.;
        float ancho=max(length(dFdx(vNormalMapUv)),length(dFdy(vNormalMapUv)))*2000., fino=1.-smoothstep(.45,1.1,ancho), cerca=1.-smoothstep(1.2,3.,ancho);
        vec3 co=uTela*(1.-.38*re.b); co=mix(co,uTinta,zo.r); co=mix(co,uTinta*pow(zo.b/.85,2.2),zo.g);
        co*=1.+(1.-est)*(.16*(vn(mm/3.1)-.5)+.10*(vn(mm/14.)-.5)); if(uRib>.5) co*=.70+.34*pow(abs(sin(3.14159*mm.x/6.2)),.8); co*=1.-forro*(.12+.22*vn(mm/1.6)*vn(mm/.7+9.)); diffuseColor.rgb=co;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.95-.36*zo.r;')
      .replace('#include <normal_fragment_maps>', `{ vec2 n2=re.xy*2.-1.; float e=.00022, h0=alto(vNormalMapUv,fino); vec2 g=vec2(alto(vNormalMapUv+vec2(e,0.),fino)-h0, alto(vNormalMapUv+vec2(0.,e),fino)-h0);
        n2-=g*(.62*mix(.55,1.,cerca)*(1.-.93*zo.r)*(1.-.88*zo.g)); normal=normalize(tbn*vec3(n2,sqrt(max(.05,1.-dot(n2,n2))))); }`)
      .replace('#include <opaque_fragment>', `// Adentro: uLuces.x acompaña a la cámara, uLuces.y entra por el cuello
        if(uLuces.x>0.) outgoingLight+=diffuseColor.rgb*(uLuces.x*max(0.,dot(normal,normalize(vViewPosition+vec3(.07,.06,.1))))+uLuces.y*max(0.,dot(normal,normalize(uCuello+vViewPosition))));
        ` + 'outgoingLight*=.56; outgoingLight=mix(outgoingLight, .8+.2*(1.-exp(-(outgoingLight-.8)/.2)), step(.8,outgoingLight));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 's' + rib; return m; };
  const tela = material(0), rib = material(1);
  const sombra = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); sombra.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CUERPO).replace('#include <begin_vertex>', 'vec3 mq=position*.7, mn=normal; mueve(mq,mn); vec3 transformed=mq/.7;'); };

  // Malla: Int16 / Uint16 → geometría
  const bin = Uint8Array.from(atob(D.malla), (x) => x.charCodeAt(0)).buffer, L = new DataView(bin).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, L))), O = 4 + L;
  const prenda = new T.Group(), giro = new T.Group(), escena = new T.Scene(); prenda.scale.setScalar(H.E); prenda.position.z = .0416; giro.add(prenda); escena.add(giro);
  H.partes.forEach((p, i) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(new Int16Array(bin, O + p.p[0], p.p[1]), (v) => v / 32767), 3)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(bin, O + p.u[0], p.u[1]), 2, true));
    g.setIndex(new T.BufferAttribute(new (p.b === 2 ? Uint16Array : Uint32Array)(bin, O + p.i[0], p.i[1]), 1)); g.computeVertexNormals(); const m = new T.Mesh(g, i >= 8 && i <= 11 ? rib : tela); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = sombra; m.frustumCulled = false; prenda.add(m); });

  const dir = (x, y, z, f, s) => { const l = new T.DirectionalLight(0xffffff, Math.PI * f); l.position.set(x, y, z).normalize().multiplyScalar(2.5); if (s) { l.castShadow = true; l.shadow.mapSize.set(1536, 1536); l.shadow.radius = 5; Object.assign(l.shadow.camera, { left: -.72, right: .72, top: .72, bottom: -.72, near: .5, far: 5 }); l.shadow.bias = -.0008; l.shadow.normalBias = .003; } escena.add(l); };
  dir(-.92, .95, .78, 2.35, true); dir(.95, .55, -.75, .4);
  const camara = new T.PerspectiveCamera(16, 1, .5, 12), dist = .625 / Math.tan(8 * Math.PI / 180); camara.position.z = dist;

  // Giro con inercia. y = grados de la toma (190 = espalda), x = inclinación.
  const v = { y: quieto ? 190 : 140, x: 4, vy: 0, meta: 190, toma: null }; let sucio = true, visible = true, antes = 0, tocada = false;
  const medir = () => { if (J.fuera) return; const w = marco.clientWidth, h = marco.clientHeight; if (!w) return; r.setSize(w, h, false); camara.aspect = w / h; camara.fov = 2 * Math.atan(Math.tan(8 * Math.PI / 180) * h / w) * 180 / Math.PI; camara.updateProjectionMatrix(); sucio = true; if (marco.classList.contains('viva')) r.render(escena, camara); };
  const vestir = ({ m, a, b }) => { const [re, zo] = MAPAS[m]; tela.normalMap = rib.normalMap = re; U.uZonas.value = zo; U.uTela.value.set(a); U.uTinta.value.set(b); const s = new T.Color(a).lerp(new T.Color('#fff'), .1).multiplyScalar(.28); tela.sheenColor.copy(s); rib.sheenColor.copy(s); sucio = true; };
  // ---- Ponerse la sudadera: con el scroll la prenda llena la pantalla, se levanta, la cámara entra por el resorte y sale por el cuello ----
  const raiz = document.documentElement, viaje = document.querySelector('.viaje'), hero = viaje.querySelector('.hero'), lienzo = document.querySelector('.lienzo-viaje'), suave = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // Paradas: avance, distancia de la cámara, apertura (tangente del medio lado mayor), inclinación en grados
  const PASOS = [[0, dist, 0, 4], [.2, 1, .28, 4], [.35, .68, .42, -56], [.45, .38, .62, -90], [.56, .1, .78, -90], [.7, -.06, .8, -90], [.85, -.19, .8, -90], [1, -.44, .8, -90]];
  // Curva monótona (Fritsch-Carlson): pasa por las paradas sin tirones ni rebotes
  const curva = (c, x) => { const n = PASOS.length, X = PASOS.map((p) => p[0]), Y = PASOS.map((p) => p[c]), D = [], M = []; for (let i = 0; i < n - 1; i++) D[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]);
    M[0] = 0; M[n - 1] = D[n - 2]; for (let i = 1; i < n - 1; i++) M[i] = D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i]); let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * M[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * M[i + 1]; };
  // Resortes: cada parte persigue su meta con peso e inercia, por eso la tela llega tarde y se pasa un poco
  const R = {}, resorte = (k, meta, dt, dur, fre) => { const a = R[k] ??= { x: meta, v: 0 }; for (let n = Math.ceil(dt / .012), h = dt / n; n--;) { a.v += ((meta - a.x) * dur - a.v * fre * (J.p < .03 ? 2.2 : 1)) * h; a.x += a.v * h; } return a.x; };
  const campana = (a, b, x) => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2; };
  // Coreografía: agarra la orilla, la junta y la levanta; mete la cabeza, brazo derecho, brazo izquierdo; empuja por el cuello y la jala hacia abajo
  const actuar = (dt) => { const p = J.p, vel = (p - (J.antes ?? p)) / Math.max(dt, .004); J.antes = p; const der = suave(.42, .55, p), izq = suave(.51, .65, p), alza = suave(.16, .4, p), forc = campana(.38, .92, p), suelta = suave(.03, .18, p);
    U.uHombro.value.set(resorte('hd', -.46 * suelta * (1 - alza) + .3 * alza * (1 - der) + 1.7 * der, dt, 60, 5.5), resorte('hi', -.46 * suelta * (1 - alza) + .2 * alza * (1 - izq) + 1.7 * izq, dt, 52, 5), resorte('cd', 1.25 * alza * (1 - der) + .3 * suelta, dt, 38, 4), resorte('ci', 1.1 * alza * (1 - izq) + .2 * suelta, dt, 32, 3.8));
    U.uCodo.value.set(resorte('od', .5 * suelta + .85 * alza * (1 - der), dt, 45, 4.5), resorte('oi', .4 * suelta + .95 * alza * (1 - izq), dt, 40, 4.5));
    U.uTela2.value.set(resorte('ju', .18 * suelta + 1.12 * suave(.2, .42, p) * (1 - suave(.72, .92, p)), dt, 70, 12), resorte('tu', 2.0 * Math.sin((p - .38) * 15) * forc + .6 * campana(.05, .4, p), dt, 60, 6), resorte('lx', .30 * Math.sin((p - .1) * 15) * campana(.05, .46, p), dt, 40, 5), resorte('lz', Math.max(-.5, Math.min(.5, -vel * .4)) * (1 - suave(.4, .5, p)), dt, 34, 5));
    U.uCabeza.value.set(-curva(1, Math.max(.2, p)) + .07, resorte('ca', .16 * suave(.44, .56, p) + 1.05 * suave(.68, .82, p), dt, 90, 8), resorte('ag', suave(.12, .3, p) * (1 - suave(.44, .56, p)), dt, 60, 10), .42 * suave(.24, .42, p) * (1 - suave(.68, .84, p)));
    U.uCara.value = resorte('ro', .33 * campana(.34, .78, p) * (1 + .5 * Math.sin(p * 34)), dt, 70, 8);
    J.gx = resorte('gx', .13 * Math.sin((p - .4) * 19) * forc - .17 * campana(.7, .92, p), dt, 65, 7); J.gy = resorte('gy', .18 * Math.sin((p - .38) * 16) * forc, dt, 65, 7); J.gz = resorte('gz', .26 * Math.sin((p - .42) * 15) * forc + .10 * campana(.1, .4, p), dt, 45, 7); J.incl = resorte('in', p < .2 ? 0 : curva(3, p) - 4, dt, 90, 13); J.giro = resorte('gi', 18 * Math.sin((p - .05) * 13) * campana(.05, .5, p), dt, 45, 7);
    let e = 0; for (const k in R) e = Math.max(e, Math.abs(R[k].v)); return e > (J.p < .001 ? .025 : .004); };
  const J = { on: false, p: 0, meta: 0, fuera: false, dpr: Math.min(devicePixelRatio, 1), lento: 0, alto: 0, nitido: false };
  const cabe = () => !quieto && innerHeight < innerWidth * 2.7 && innerHeight < 2200;
  const preparar = () => { const si = cabe(); raiz.style.setProperty('--alto-hero', hero.offsetHeight + 'px'); if (si === J.on) return; const guia = viaje.nextElementSibling, antesY = guia.getBoundingClientRect().top; J.on = si; raiz.classList.toggle('con-viaje', si);
    if (scrollY > hero.offsetHeight) scrollBy({ top: guia.getBoundingClientRect().top - antesY, behavior: 'instant' }); };
  const leer = () => { if (!J.on) { J.meta = 0; return; } const fijo = Math.max(0, hero.offsetHeight + viaje.offsetTop - innerHeight), largo = viaje.offsetHeight - hero.offsetHeight; J.meta = Math.max(0, Math.min(1, (scrollY - fijo) / (largo * .97))); };
  const acomodar = () => { const f = J.p > .0005 || (J.fuera && !J.fin); J.fin = false; if (f === J.fuera) return; J.fuera = f; (f ? lienzo : marco).append(c); marco.classList.toggle('de-viaje', f); tamano(); };
  const tamano = () => { if (J.fuera) { r.setPixelRatio(J.nitido ? Math.min(devicePixelRatio, 1.5) : J.dpr); r.setSize(innerWidth, innerHeight, false); } else { r.setPixelRatio(Math.min(devicePixelRatio, 2)); medir(); } };
  const pintarViaje = () => { const p = J.p, W = innerWidth, A = innerHeight, b = marco.getBoundingClientRect(), k = suave(0, .2, p), s0 = Math.tan(8 * Math.PI / 180) / (b.width / 2), may = Math.max(W, A) / 2, ab = curva(2, p);
    const s = p < .2 ? Math.exp(Math.log(s0) * (1 - k) + Math.log(PASOS[1][2] / may) * k) : ab / may, d = p < .2 ? Math.exp(Math.log(dist) * (1 - k) + Math.log(PASOS[1][1]) * k) : curva(1, p);
    const dx = (b.left + b.width / 2 - W / 2) * (1 - k), dy = (b.top + b.height / 2 - A / 2) * (1 - k); camara.aspect = W / A; camara.fov = 2 * Math.atan(s * A / 2) * 180 / Math.PI; camara.near = .012; camara.setViewOffset(W, A, -dx, -dy, W, A); camara.updateProjectionMatrix();
    const incl = v.x + (4 - v.x) * k + J.incl, fin = 180 + 360 * Math.round((v.y - 180) / 360); giro.rotation.set(incl * Math.PI / 180, -(v.y + (fin - v.y) * suave(.02, .26, p) + J.giro) * Math.PI / 180, 0, 'XYZ');
    const eje = suave(.26, .46, p), sale = suave(.55, .9, p); camara.position.set(0, -(.048 * (1 - sale) + .03 * sale) * eje, d); camara.rotation.set(J.gx, J.gy, J.gz); U.uLuces.value.set(.75 * suave(.34, .5, p), .5 * suave(.34, .52, p)); U.uForro.value = p > .22 ? 1 : 0; U.uCuello.value.set(0, -.07 - camara.position.y, -.4 - d); U.uOnda.value.set(p * 26, .009 * suave(.03, .3, p) * (1 - suave(.9, 1, p)));
    const u = 1 - suave(0, .1, p); hero.style.setProperty('--ui', u.toFixed(3)); hero.style.setProperty('--letras', (1 - suave(.05, .22, p)).toFixed(3)); hero.classList.toggle('ida', p > .22);
    r.shadowMap.autoUpdate = p < .5; lienzo.style.opacity = (1 - suave(.9, .995, p)).toFixed(3); lienzo.style.visibility = p >= .9995 ? 'hidden' : 'visible'; if (p < .9995) r.render(escena, camara); };
  const volver = () => { r.shadowMap.autoUpdate = true; camara.clearViewOffset(); camara.near = .5; camara.position.set(0, 0, dist); camara.rotation.set(0, 0, 0); for (const k in R) delete R[k]; U.uHombro.value.set(0, 0, 0, 0); U.uCodo.value.set(0, 0); U.uTela2.value.set(0, 0, 0, 0); U.uCabeza.value.set(0, 0, 0, 0); U.uCara.value = 0; U.uLuces.value.set(0, 0); U.uForro.value = 0; U.uOnda.value.set(0, 0); hero.style.removeProperty('--ui'); hero.style.removeProperty('--letras'); hero.classList.remove('ida'); lienzo.style.visibility = 'hidden'; };
  const viajar = (dt) => { if (!J.on && !J.fuera) return false; const dif = J.meta - J.p; if (!dif && !J.fuera) return false; const quietos = Math.abs(dif) < .0002; J.p = quietos ? J.meta : J.p + dif * (1 - Math.exp(-dt * 8)); const vivo = actuar(dt); if (J.fuera && J.p <= .0005 && !vivo) { J.p = 0; J.fin = true; volver(); }
    acomodar(); if (!J.fuera) { sucio = true; return false; } J.alto = dif || vivo ? 0 : J.alto + dt; const nitido = J.alto > .18 && J.p < .9995; if (nitido !== J.nitido) { J.nitido = nitido; tamano(); sucio = true; } // en movimiento, ligera; al detenerte, a toda resolución
    if (dif || vivo || sucio) { sucio = false; pintarViaje(); if (nitido) return true; if (dt > .024 && ++J.lento > 6 && J.dpr > .7) { J.dpr = Math.max(.7, J.dpr * .82); J.lento = 0; tamano(); pintarViaje(); } } return true; };
  const cara = () => { const d = ((v.meta ?? v.y) % 360 + 360) % 360, esp = d > 90 && d < 270; if (esp !== v.esp) { v.esp = esp; voltear.querySelector('span').textContent = esp ? 'Ver el frente' : 'Ver la espalda'; } return esp; };
  const cuadro = (t) => { requestAnimationFrame(cuadro); const dt = Math.min(.05, (t - antes) / 1000 || .016); antes = t; if (viajar(dt)) return; if (!visible) return;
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
  vestir(window.heroEstado); window.hero3d = { vestir, v, J, U, pintarViaje }; preparar(); leer(); J.p = J.meta; actuar(.016); addEventListener('scroll', leer, { passive: true }); addEventListener('resize', () => { preparar(); leer(); if (J.fuera) { tamano(); pintarViaje(); } }); r.compile(escena, camara); requestAnimationFrame((t) => { antes = t; cuadro(t); marco.classList.add('viva'); marco.tabIndex = 0; voltear.hidden = false; pista.hidden = false; cara(); });
}
const arranca = () => iniciar().catch((e) => console.warn('Sudadera 3D no disponible, queda la foto.', e));
document.readyState === 'complete' ? arranca() : addEventListener('load', arranca);
})();
