// The ring of books at the end of the journal: real hardcovers, modelled and lit, hanging in the air.
// One small geometry is shared by every book. Boards, bevels and page overhang keep their true size while
// each book has its own width, height and thickness, so nothing is ever stretched. app.js decides where the
// ring is and how far it has opened; this file decides how the books look and float.
import * as T from './three/three.module.min.js';

const RAD = Math.PI / 180, CW = 416, CH = 592;   // CW by CH: one cover picture
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const part = (p, a, b) => clamp((p - a) / (b - a)), turnOf = (a) => a - 360 * Math.round(a / 360);
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // the same book looks the same on every visit

// ---- The book, in parts. A corner sits at (share of the half size) + (fixed distance) + (share of the thickness).
const BOARD = .017, OVER = .021, BEVEL = .0055, CORNER = .017, ROUND = .2;
const shape = () => {
  const pos = [], half = [], out = [], nor = [], part_ = [], idx = [];
  const add = (m, o, n, k, p) => { half.push(m[0], m[1], m[2]); out.push(o[0], o[1], o[2], k); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); part_.push(p); pos.push(0, 0, 0); return pos.length / 3 - 1; };
  const at = (i) => { const t = .2, h = [.35, .5, t / 2]; return [0, 1, 2].map((c) => half[i * 3 + c] * h[c] + out[i * 4 + c] + (c ? 0 : out[i * 4 + 3] * t)); };
  const tri = (a, b, c) => {   // always wound to face the way its normals point
    const [p, q, r] = [at(a), at(b), at(c)], u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const d = [0, 1, 2].reduce((s, i) => s + n[i] * (nor[a * 3 + i] + nor[b * 3 + i] + nor[c * 3 + i]), 0); if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  const strip = (a, b, loop) => { const n = a.length, e = loop ? n : n - 1; for (let i = 0; i < e; i++) { const j = (i + 1) % n; tri(a[i], a[j], b[i]); tri(a[j], b[j], b[i]); } };
  // Two boards with rounded corners and a soft edge.
  const rim = []; [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]].forEach(([x, y, a]) => { for (let i = 0; i < 5; i++) { const t = (a + i * 22.5) * RAD; rim.push([x, y, Math.cos(t), Math.sin(t)]); } });
  for (const s of [1, -1]) {
    const ring = (inset, deep, n, p) => rim.map(([x, y, c, d]) => x < 0 ? add([x, y, s], [inset > .02 ? inset : 0, -y * inset, -s * deep], n === 'z' ? [0, 0, s] : n === 'in' ? [0, 0, -s] : [0, y * n, s * (1 - n)], 0, p) : add([x, y, s], [-x * CORNER + c * (CORNER - inset), -y * CORNER + d * (CORNER - inset), -s * deep], n === 'z' ? [0, 0, s] : n === 'in' ? [0, 0, -s] : [c * n, d * n, s * (1 - n)], 0, p));
    const face = ring(BEVEL, 0, 'z', 0), b1 = ring(BEVEL * .3, BEVEL * .3, .5, 0), b2 = ring(0, BEVEL, .92, 2), low = ring(0, BOARD, .92, 2), under = ring(0, BOARD, 'in', 2), deep = ring(.03, BOARD, 'in', 2);
    const mid = add([0, 0, s], [0, 0, 0], [0, 0, s], 0, 0); face.forEach((v, i) => tri(mid, v, face[(i + 1) % face.length]));
    strip(face, b1, true); strip(b1, b2, true); strip(b2, low, true); strip(under, deep, true);
  }
  // The rounded spine, with its turned-in head and tail.
  const arc = [...Array(13).keys()].map((i) => (-90 + i * 15) * RAD);
  const spine = (y, dy, inn, ny) => arc.map((a) => { const c = Math.cos(a), s = Math.sin(a); return add([-1, y, s], [inn * c, dy, -s * inn], ny ? [0, ny, 0] : [-c / ROUND, 0, s / .5], -ROUND * c, 1); });
  strip(spine(-1, BEVEL, 0), spine(1, -BEVEL, 0));
  for (const y of [1, -1]) { strip(spine(y, -y * BEVEL, 0), spine(y, 0, BEVEL)); strip(spine(y, 0, BEVEL, y), spine(y, 0, BOARD, y)); strip(spine(y, 0, BOARD, y), spine(y, -y * .03, BOARD, y)); }
  const cloth = new T.BufferGeometry();
  const pack = (g) => { g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('aHalf', new T.Float32BufferAttribute(half, 3)); g.setAttribute('aOut', new T.Float32BufferAttribute(out, 4)); g.setAttribute('aPart', new T.Float32BufferAttribute(part_, 1)); g.setIndex(idx.slice()); [pos, half, out, nor, part_, idx].forEach((a) => { a.length = 0; }); return g; };
  pack(cloth);
  // The block of pages: round at the back, hollow at the front, a little smaller than its boards.
  const qs = [...Array(11).keys()].map((i) => i / 5 - 1), z = (q) => -q * BOARD * .96;
  const fore = (y, n) => qs.map((q) => add([1, y, q], [-OVER * 1.1, -y * OVER, z(q)], n || [1, 0, .35 * q], -.075 * (1 - q * q), 3)), rear = (y) => qs.map((q) => add([-1, y, q], [BOARD * .7, -y * OVER, z(q)], [0, y, 0], -ROUND * .95 * Math.sqrt(Math.max(0, 1 - q * q)), 4));
  strip(fore(-1), fore(1)); for (const y of [1, -1]) strip(rear(y), qs.map((q) => add([1, y, q], [-OVER * 1.1, -y * OVER, z(q)], [0, y, 0], -.075 * (1 - q * q), 4)));
  return { cloth, paper: pack(new T.BufferGeometry()) };
};

// ---- Shader pieces shared by the books and their shadows.
const PLACE = 'vec3 halfway = vec3( aDim.x * .5, .5, aDim.z * .5 ), step3 = aOut.xyz; step3.z *= min( 1., aDim.z / .07 );\nvec3 transformed = aHalf * halfway + step3 + vec3( aOut.w * aDim.z, 0., 0. );\n';
const HEAD_V = 'attribute vec3 aHalf; attribute vec4 aOut; attribute float aPart; attribute vec3 aDim; attribute vec4 aPics; attribute vec4 aCloth; attribute vec3 aMood;\n';
const LOOK_V = HEAD_V + 'varying vec3 vP; varying vec3 vO; varying float vPart; varying vec3 vDim; flat varying vec4 vPics; varying vec4 vCloth; varying vec3 vMood;\n';
const LOOK_F = `
precision highp sampler2DArray;
uniform sampler2DArray covers; uniform sampler2D spines; uniform sampler2D grain; uniform vec3 air; uniform vec3 far; uniform float fine;
varying vec3 vP; varying vec3 vO; varying float vPart; varying vec3 vDim; flat varying vec4 vPics; varying vec4 vCloth; varying vec3 vMood;
const vec3 LUM = vec3( .2126, .7152, .0722 );
float gilt = 0., rough = .85, shade = 1.; vec2 rise = vec2( 0. );
// Gilding is whatever is warm like brass and brighter than the cloth it is stamped on.
float gold( vec3 c, vec3 cloth ) {
  float warm = smoothstep( .16, .42, ( c.r - c.b ) / ( c.r + .02 ) ) * smoothstep( .4, .58, c.g / ( c.r + .01 ) );
  return warm * smoothstep( .05, .17, dot( c, LUM ) - dot( cloth, LUM ) );
}
vec3 picture( vec2 uv ) { vec3 c = texture( covers, vec3( uv, vPics.x ) ).rgb; if ( vPics.z > 0. ) c = mix( c, texture( covers, vec3( uv, vPics.y ) ).rgb, vPics.z ); return c; }
float line( float at, float where, float half_ ) { float w = fwidth( at ) + .0004; return ( 1. - smoothstep( half_, half_ + w, abs( at - where ) ) ) * min( 1., half_ * 2. / w + .15 ); }
vec3 ruffle( vec3 n, float hx, float hy ) {   // hx, hy: how much the surface rises over one screen pixel
  vec3 sx = dFdx( vViewPosition ), sy = dFdy( vViewPosition ), a = cross( sy, n ), b = cross( n, sx ); float d = dot( sx, a );
  return normalize( abs( d ) * n + sign( d ) * ( hx * a + hy * b ) );
}
float relief( vec2 uv, vec2 at, float seed ) {
  float d = ( vO.z < 0. ? 1. - uv.x : uv.x ) * vDim.x, groove = exp( -pow( ( d - .05 ) / .011, 2. ) );
  vec3 art = texture( covers, vec3( uv, vPics.x ) ).rgb; return dot( art, LUM ) * .4 - groove * .5 + texture2D( grain, at * 7. + seed * 3. ).a * .05;
}
`;
const CLOTH_F = `
vec3 cloth = vCloth.rgb; float seed = vCloth.a, X = vP.x / vDim.x + .5, tz = vP.z / vDim.z, away = vO.z < 0. ? 1. - X : X; vec2 uv = vec2( away, .5 - vP.y );
vec2 where = vPart > .5 && vPart < 1.5 ? vec2( vP.z, vP.y ) : vP.xy;
vec4 g1 = texture2D( grain, where * 1.3 + seed * 7. ), g2 = texture2D( grain, where * 7. + seed * 3. );
vec2 ux = dFdx( uv ), uy = dFdy( uv ), wx = dFdx( where ), wy = dFdy( where ); float weave = 1. - smoothstep( .28, .46, max( length( wx ), length( wy ) ) * 224. ); weave *= mix( .3, 1., smoothstep( .2, .34, max( length( wx ), length( wy ) ) * 224. ) );   // threads show only where the screen can hold them
float leather = step( .62, fract( seed * 5.3 ) );
vec3 col = cloth * ( .86 + .28 * g1.r ) * ( 1. + ( g2.a - .5 ) * .34 * weave ); rough = mix( .88, .66, leather ) + ( g1.g - .5 ) * .22;
if ( vPart < .5 ) {   // the boards wear the original artwork
  vec3 art = picture( uv ); gilt = gold( art, cloth ); col = art * ( .95 + .1 * g1.r );
  if ( fine > .5 ) { float h = relief( uv, where, seed ); rise = vec2( relief( uv + ux, where + wx, seed ) - h, relief( uv + uy, where + wy, seed ) - h ); }
  float d = vP.x + vDim.x * .5, groove = exp( -pow( ( d - .05 ) / .011, 2. ) );   // the joint where the board opens
  shade *= 1. - .34 * groove;
} else if ( vPart < 1.5 ) {   // the spine: a month carries its own label, the others the gilding of their cover in small
  if ( vPics.w > -.5 ) { vec3 s = texture2D( spines, vec2( ( clamp( tz + .5, .01, .99 ) + vPics.w ) / 12., .5 - vP.y ) ).rgb; col = s * ( .92 + .16 * g1.r ); gilt = gold( s, cloth ) * .8; }
  else {
    float wide = .66, asp = 1. / vDim.x; vec2 m = vec2( tz / wide + .5, .5 - ( vP.y - .2 ) / ( vDim.z * wide * asp ) );
    vec3 s = picture( clamp( m, 0., 1. ) ); float in_ = step( 0., m.x ) * step( m.x, 1. ) * step( 0., m.y ) * step( m.y, 1. );
    float y = abs( vP.y ), k = step( .5, fract( seed * 9.1 ) );
    float rules = max( max( line( y, .455, .0035 ), line( y, .44, .0012 ) ), max( line( vP.y, -.12, .0022 ) , k * line( vP.y, -.15, .0012 ) ) );
    gilt = max( gold( s, cloth ) * in_, rules ) * ( .72 + .28 * smoothstep( .3, .5, g2.g ) ); col = mix( col, vec3( .5, .34, .12 ), gilt );
  }
  float worn = smoothstep( .47, .5, abs( vP.y ) ) * smoothstep( .35, .7, g2.r ); col = mix( col, col * 1.5 + .02, worn * .5 );
  if ( fine > .5 ) { vec2 at = where * 7. + seed * 3.; rise = vec2( texture2D( grain, at + wx * 7. ).a - g2.a, texture2D( grain, at + wy * 7. ).a - g2.a ) * .14 * weave; }
  shade *= .78 + .22 * smoothstep( .5, .38, abs( tz ) );
} else { col *= .92; shade *= vO.z * vP.z < 0. ? .45 : 1.; }
float corner = smoothstep( .025, .0, min( vDim.x * .5 - abs( vP.x ), .5 - abs( vP.y ) ) ) * smoothstep( .42, .75, g2.r );   // handled edges go pale
if ( vPart != 1. ) col = mix( col, col * 1.3 + .03, corner * .4 * ( 1. - gilt ) );
col = mix( col, col * 1.55 + vec3( .03, .018, .0 ), gilt ); rough = mix( rough, .33 + g2.g * .2, gilt );
shade *= mix( .7, 1., smoothstep( -.55, .3, X - .5 > 0. == ( vMood.y > 0. ) ? abs( X - .5 ) : -abs( X - .5 ) ) );   // books stand closer together towards the middle of the ring
diffuseColor.rgb = col;
`;
const PAPER_F = `
float seed = vCloth.a, thick = vDim.z - .034, q = clamp( vP.z / thick + .5, 0., 1. ), end_ = vPart > 3.5 ? 1. : 0., along = end_ > .5 ? vP.x : vP.y;
vec2 sheet = vec2( q * vDim.z * 7. + seed * 11., along * .05 + seed * 5. );
float leaf = texture2D( grain, sheet ).b * .62 + texture2D( grain, sheet * vec2( 2.7, 1.6 ) ).b * .38, blot = texture2D( grain, vec2( along, q * vDim.z ) * 1.7 + seed ).r;
vec3 col = mix( vec3( .56, .44, .28 ), vec3( .74, .63, .45 ), smoothstep( .2, .62, leaf ) ); col = mix( col, col * vec3( .84, .74, .58 ), smoothstep( .45, .85, blot ) * .55 );
float edge = min( q, 1. - q ) * thick; shade = mix( .42, 1., smoothstep( .0, .03, edge ) );   // the boards throw their own small shade
if ( end_ > .5 ) { float back = vP.x + vDim.x * .5; shade *= mix( .4, 1., smoothstep( -.02, .05, back ) ); float band = 1. - smoothstep( .0, .004, back + .2 * vDim.z * sqrt( max( 0., 1. - pow( q * 2. - 1., 2. ) ) ) - .026 ); col = mix( col, mix( vCloth.rgb * 1.3 + .03, vec3( .74, .63, .45 ), step( .5, fract( q * 15. ) ) ), band );   // the sewn headband
  shade *= mix( .8, 1., smoothstep( 0., .03, vDim.x * .5 - .023 - vP.x ) );
  if ( vP.y > 0. && fract( seed * 13.7 ) > .74 ) { gilt = .85; col = vec3( .56, .4, .16 ) * ( .8 + .4 * leaf ); } }   // a few have a gilt top, as they did
else shade *= mix( .72, 1., smoothstep( 0., .02, .5 - .021 - abs( vP.y ) ) );
rough = mix( .95, .42, gilt ); if ( fine > .5 ) { vec2 dx = dFdx( sheet ), dy = dFdy( sheet ); float l = texture2D( grain, sheet ).b; rise = vec2( texture2D( grain, sheet + dx ).b - l, texture2D( grain, sheet + dy ).b - l ) * .12; }
diffuseColor.rgb = col;
`;
const dress = (material, body, uniforms) => {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LOOK_V).replace('#include <begin_vertex>', PLACE + 'vP = transformed; vO = normal; vPart = aPart; vDim = aDim; vPics = aPics; vCloth = aCloth; vMood = aMood;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LOOK_F).replace('#include <map_fragment>', body)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( rough, .2, 1. );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gilt * .82;')
      .replace('#include <normal_fragment_maps>', 'if ( fine > .5 ) normal = ruffle( normal, rise.x * far.z, rise.y * far.z );')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= shade; reflectedLight.indirectSpecular *= shade; reflectedLight.directDiffuse *= mix( 1., shade, .6 ); float shine = 1. + vMood.x * .7 * gilt; reflectedLight.directSpecular *= shine * mix( .55, 1., gilt ); reflectedLight.indirectSpecular *= shine * mix( .42, 1., gilt );')
      .replace('#include <tonemapping_fragment>', 'vec3 lit = gl_FragColor.rgb * 1.08; gl_FragColor.rgb = mix( lit, 1. - .35 * exp( -( lit - .65 ) / .35 ), step( .65, lit ) );')   // highlights roll off, the cloth keeps its own colour
      .replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\ngl_FragColor.rgb = mix( gl_FragColor.rgb, air, smoothstep( far.x, far.y, vViewPosition.z ) * .3 );');   // the far side sinks a little into the page
  };
  return material;
};

// A page-coloured room with soft lamps, used only for what the gold and cloth reflect.
const studio = (gl) => {
  const s = new T.Scene(), box = new T.BoxGeometry(), glow = (c, k, p, z) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); m.scale.set(...z); s.add(m); };
  glow('#cdbfa6', .55, [0, 0, 0], [20, 20, 20]); glow('#fff0d8', 7, [-6, 6, 5], [5, .3, 5]); glow('#fff6e6', 3.2, [-9, 1, 3], [.3, 7, 4]); glow('#ffe2b8', 4, [7, 4, -7], [4, 4, .3]); glow('#fff4e0', 2.2, [2, 1, 9.5], [7, 2.2, .2]); glow('#5a4632', .5, [0, -9.5, 0], [18, .3, 18]);
  const p = new T.PMREMGenerator(gl), t = p.fromScene(s, .035).texture; p.dispose(); return t;
};
// Fibres, blotches and the edges of leaves, made once and tiled. r and g are cloudy, b is a fine streak, a is woven cloth.
const grainMap = () => {
  const N = 256, d = new Uint8Array(N * N * 4), cloud = (seed) => { const o = new Float32Array(N * N); for (let f = 4, a = .5; f <= 64; f *= 2, a *= .6) { const v = [...Array(f * f).keys()].map((i) => chance(i + seed * 997 + f * 31)); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * f, Y = y / N * f, i = X | 0, j = Y | 0, u = ease(X - i), w = ease(Y - j), g = (a_, b_) => v[(b_ % f) * f + a_ % f]; o[y * N + x] += a * mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), w); } } return o; };
  const a = cloud(1), b = cloud(2), c = cloud(3), row = [...Array(N).keys()].map((i) => chance(i + 71));
  for (let i = 0; i < N * N; i++) { const x = i % N; d[i * 4] = clamp(a[i] / 1.15) * 255; d[i * 4 + 1] = clamp(b[i] / 1.15) * 255; d[i * 4 + 2] = clamp(row[x] * .72 + c[i] / 1.15 * .28) * 255; 
    const y = i / N | 0, u = x / 8, v = y / 8, over_ = (Math.floor(u) + Math.floor(v)) % 2, tx = Math.sin((u % 1) * Math.PI), ty = Math.sin((v % 1) * Math.PI); d[i * 4 + 3] = clamp((over_ ? tx * (.55 + .45 * ty) : ty * (.55 + .45 * tx)) * (.8 + .4 * b[i])) * 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
};

export let ring = null;   // the one ring on the page

// months: [{ src, ratio, thick, cloth, tone, name, roman, numeral }], others: cover numbers, data: [width/height, r, g, b] per cover
export const makeRing = async ({ canvas, months, others, data, small, font, background }) => {
  const count = small ? 36 : 48, every = count / 12;
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  gl.setClearColor(0, 0); gl.toneMapping = T.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), group = new T.Group(); scene.add(group); scene.environment = studio(gl); scene.environmentIntensity = 1.02;
  const key = new T.DirectionalLight('#fff3e2', 2.35), rim = new T.DirectionalLight('#ffe3bd', 1.15); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.radius = small ? 2 : 3.2; key.shadow.bias = -.0006;
  scene.add(key, key.target, rim, rim.target);

  // Cover pictures live in one stack of layers. Every book on the ring owns one, the spare ones receive the next covers.
  const layers = count + 6, covers = new T.DataArrayTexture(null, CW, CH, layers); covers.source.dataReady = false; covers.colorSpace = T.SRGBColorSpace; covers.minFilter = T.LinearMipmapLinearFilter; covers.magFilter = T.LinearFilter; covers.generateMipmaps = true; covers.anisotropy = small ? 4 : 8; covers.unpackAlignment = 4; covers.needsUpdate = true;
  const tall = 384, wideS = 96, label = document.createElement('canvas'); label.width = wideS * 12; label.height = tall; const spines = new T.CanvasTexture(label); spines.flipY = false; spines.colorSpace = T.SRGBColorSpace; spines.anisotropy = 8;
  const uniforms = { covers: { value: covers }, spines: { value: spines }, grain: { value: grainMap() }, air: { value: new T.Color(background).convertLinearToSRGB() }, far: { value: new T.Vector3() }, fine: { value: 1 } };

  const geo = shape(), of = (n, size) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * size), size); a.setUsage(T.DynamicDrawUsage); return a; };
  const dim = of(count, 3), pics = of(count, 4), cloth = of(count, 4), mood = of(count, 3), where = of(count, 16);
  const plain = new T.MeshDepthMaterial(); plain.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD_V).replace('#include <begin_vertex>', PLACE); };
  [[geo.cloth, CLOTH_F], [geo.paper, PAPER_F]].forEach(([g, body]) => {
    g.setAttribute('aDim', dim); g.setAttribute('aPics', pics); g.setAttribute('aCloth', cloth); g.setAttribute('aMood', mood);
    const m = new T.InstancedMesh(g, dress(new T.MeshStandardMaterial(), body, uniforms), count); m.material.customProgramCacheKey = () => body; m.instanceMatrix = where; m.customDepthMaterial = plain; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  });
  // Beneath each book, a soft pool of shade: the blurred outline of the book itself, wider and fainter the higher it hangs.
  const sizeA = of(count, 4), pool = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); pool.setAttribute('aSize', sizeA);
  const shadeM = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ink: { value: new T.Color('#3a2814') } },
    vertexShader: 'attribute vec4 aSize; varying vec2 vAt; flat varying vec4 vS; void main(){ vS = aSize; vec2 r = aSize.xy + aSize.z * 2.6; vAt = position.xz * r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( vAt.x, 0., vAt.y, 1. ); }',
    fragmentShader: 'uniform vec3 ink; varying vec2 vAt; flat varying vec4 vS; vec2 erf_( vec2 x ){ vec2 s = sign( x ), a = abs( x ); x = 1. + ( .278393 + ( .230389 + .078108 * a * a ) * a ) * a; x *= x; return s - s / ( x * x ); } void main(){ vec2 k = vec2( .7071 / vS.z ), a = erf_( ( vAt + vS.xy ) * k ), b = erf_( ( vAt - vS.xy ) * k ), d = ( a - b ) * .5; gl_FragColor = vec4( ink, d.x * d.y * vS.w ); }' });
  const pools = new T.InstancedMesh(pool, shadeM, count); pools.frustumCulled = false; pools.instanceMatrix.setUsage(T.DynamicDrawUsage); pools.renderOrder = -1; group.add(pools);

  // ---- Pictures: fetched ahead of need, decoded off the main thread, a couple handed to the graphics chip per frame.
  const linear = (r, g, b) => new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace);
  const spare = [...Array(layers).keys()], made = new Map(), queue = [];
  const facts = (id) => { if (id < 0) { const m = months[-1 - id]; return { ratio: m.ratio, cloth: new T.Color(m.cloth) }; } const [a, r, g, b] = data[id]; return { ratio: a, cloth: linear(r, g, b) }; };
  const fetchPic = async (src) => { const r = await fetch(src); if (!r.ok) throw new Error(src); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
  const monthPic = async (m, i) => {
    const im = await fetchPic(m.src), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = CW; c.height = CH; x.drawImage(im, 0, 0, CW, CH);
    x.save(); x.translate(CW * m.numeral[0] / 100, CH * m.numeral[1] / 100); x.scale(1, CH / CW * m.ratio); x.font = m.numeral[2] * .0086 * CW + 'px ' + font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#0009'; x.fillText(m.roman, 0, 1.6); x.fillStyle = m.tone; x.fillText(m.roman, 0, 0); x.restore();
    const s = label.getContext('2d'), X = i * wideS, share = m.thick / (m.tall * m.ratio); s.save(); s.beginPath(); s.rect(X, 0, wideS, tall); s.clip(); s.drawImage(im, im.width * (.5 - share / 2), 0, im.width * share, im.height, X, 0, wideS, tall);
    const u = wideS / m.thick; s.fillStyle = m.cloth; s.fillRect(X + 8, tall * .24, wideS - 16, tall * .52); s.strokeStyle = m.tone; s.lineWidth = 1.5; s.strokeRect(X + 9, tall * .24 + 1, wideS - 18, tall * .52 - 2); s.strokeRect(X + 12, tall * .24 + 4, wideS - 24, tall * .52 - 8);
    s.translate(X + wideS / 2, tall / 2); s.scale(1, tall / m.tall / u); s.rotate(Math.PI / 2); s.fillStyle = m.tone; s.font = Math.min(m.thick * .34, .5 * m.tall / m.name.length * 1.45) * u + 'px ' + font; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(m.name, 0, 0); s.restore(); spines.needsUpdate = true;
    return c;
  };
  const get = (id) => {
    if (made.has(id)) return made.get(id); if (!spare.length) return null;
    const e = { id, layer: spare.pop(), ready: false, ...facts(id) }; made.set(id, e);
    (id < 0 ? monthPic(months[-1 - id], -1 - id) : fetchPic('books/' + id + '.jpg')).then((im) => queue.push([e, im])).catch(() => { e.lost = true; }); return e;
  };
  const free = (e) => { made.delete(e.id); spare.push(e.layer); };
  const at = new T.Vector3(), hand = (n) => {
    while (n-- && queue.length) { const [e, im] = queue.shift(); const t = new T.Texture(im); at.set(0, 0, e.layer); covers.generateMipmaps = true; gl.copyTextureToTexture(t, covers, null, at); if (im.close) im.close(); e.ready = true; }
  };

  // ---- The books on the ring.
  let line = months.map((m, i) => i), L = null, clock = 0, was = 0, whirl = 0, air = 0;
  const slots = [...Array(count).keys()].map((i) => {
    const r = (n) => chance(i * 13 + n), month = i % every ? -1 : i / every;
    return { i, month, free: i - Math.ceil(i / every), size: month < 0 ? mix(.93, 1.07, r(1)) : 1, thick: mix(.13, .25, Math.pow(r(2), 1.2)), flip: month < 0 && r(3) > .52, twist: mix(9, 21, r(4)), rise: (r(5) - .5) * .1, reach: (r(6) - .5) * .05, seed: r(7),
      now: null, next: null, fade: 0, lift: 0, liftV: 0, to: 0, tilt: 0, p: [0, 0, 0, 0], v: [0, 0, 0, 0], beat: [0, 1, 2, 3].map((k) => [mix(.55, .95, r(10 + k)), r(20 + k) * 6.28, mix(1.05, 1.6, r(30 + k)), r(40 + k) * 6.28]), m: new T.Matrix4(), rest: new T.Matrix4() };
  });
  const coverOf = (q, own, spin) => { if (q.month >= 0) return -1 - line[11 - q.month]; const n = others.length; return others[(((q.free + (count - 12) * Math.floor((own + spin - 90) / 360)) % n) + n) % n]; };
  const angle = (i, open) => -38 + (i - count / 2) * 360 / count * open;
  const pos = new T.Vector3(), quat = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), sc = new T.Vector3(), eye = new T.Vector3(), un = new T.Matrix4(), ray = new T.Ray(), hit = new T.Vector3(), box = new T.Box3(), look = new T.Vector2(), aim = new T.Raycaster();

  // One book on its way from the shelf to the pile. m is its place in the pile and becomes its place in the air.
  // On the shelf it is seen square on, as the page draws it; the leaning of the picture (skew) lets go as it leaves.
  const home = new T.Matrix4(), skew = new T.Matrix4(), p1 = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), qz = new T.Quaternion(), s1 = new T.Vector3(), s2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), OUT = new T.Vector3(0, 0, 1);
  const carry = (m, b, u, { x, y, h }) => {
    home.multiplyMatrices(group.matrixWorld, m).decompose(p1, q1, s1); p1.x += x; p1.y += y;
    const e = ease(u), hop = Math.sin(Math.PI * u), a = -(b.lean * (1 - e) + hop * 7) * RAD, fx = (b.lean < 0 ? -b.t : b.t) / 2, fy = -b.tall / 2, c = Math.cos(a), s = Math.sin(a), k = 1 - e;
    const x0 = b.x + (fx - fx * c + fy * s), y0 = -b.y + (fy - fx * s - fy * c);
    s2.set(0, 0, 1).applyQuaternion(q1); const out = Math.sin(Math.PI * Math.pow(u, .85)) * h;   // it swings out in front of the pile, and comes to rest against its face
    p1.set(mix(x0, p1.x, e) + s2.x * out * .45, mix(y0, p1.y, e) + hop * h * .2, mix(-b.w / 2, p1.z, e) + s2.z * out * .62);
    q0.setFromAxisAngle(UP, Math.PI / 2).slerp(q1, e).premultiply(qz.setFromAxisAngle(OUT, a)); s1.setScalar(mix(b.tall, s1.x, e));
    skew.set(1, 0, -x0 / L.P * k, 0, 0, 1, -y0 / L.P * k, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    // Scaled towards the eye it looks no different, but it is nearer than the pile and the shelf, so it passes in front of both.
    const near = 1 - .42 * ease(part(u, 0, .16)) * (1 - ease(part(u, .5, .92)));
    m.compose(p1, q0, s1).premultiply(skew).premultiply(skew.set(near, 0, 0, 0, 0, near, 0, 0, 0, 0, near, L.P * (1 - near), 0, 0, 0, 1)).premultiply(home.copy(group.matrixWorld).invert());
  };

  const self = ring = {
    gl, scene, camera, group, slots, count, uniforms, layout: null, quality: 1,
    // L: pile is the size and tilt of the closed ring, R, h and tilt those of the open one. W and V are the stage, y the height of the ring's centre, P the distance of the eye. One unit is one CSS pixel, as in the page.
    resize(l) {
      self.layout = L = l; line = l.line; const most = small ? 2.4e6 : 5.2e6, px = Math.min(devicePixelRatio || 1, 2, Math.sqrt(most / (l.W * l.V))) * self.quality;
      gl.setPixelRatio(px); gl.setSize(l.W, l.V, false);
      camera.fov = 2 * Math.atan(l.V / 2 / l.P) / RAD; camera.aspect = l.W / l.V; camera.near = l.P * .12; camera.far = l.P * 3; camera.position.set(0, 0, l.P); camera.setViewOffset(l.W, l.V, 0, l.V / 2 - l.y, l.W, l.V);
      const R = l.pile.R; key.position.set(-R * 1.5, R * 2.3, R * 1.7); rim.position.set(R * 1.6, R * 1.3, -R * 2.2); const c = key.shadow.camera, e = R * 1.45; Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: R * .6, far: R * 6 }); c.updateProjectionMatrix(); key.shadow.normalBias = l.h * .012;
      uniforms.far.value.set(l.P * 1.02, l.P + R * 1.25, l.h * .022);
    },
    // True once every book that will be seen first has its picture.
    ready() { return !!L && slots.every((q) => q.now && (q.now.ready || q.now.lost)); },
    // True once the twelve month books can be drawn: all that collecting them needs.
    dressed() { return !!L && slots.every((q) => q.now && (q.month < 0 || q.now.ready || q.now.lost)); },
    prepare(spin, n = 2) { if (!L) return; [...slots].sort((a, b) => (a.month < 0) - (b.month < 0)).forEach((q) => { if (!q.now) q.now = get(coverOf(q, angle(q.i, 1), spin)); }); hand(n); },
    // f: how far the ring has opened, spin: degrees turned, over: the book being looked at.
    // gather: while the shelf is being collected, where each book stood (from), how far it has come (u), and where the pile is (x, y).
    frame({ f, spin, dt, over, calm, gather }) {
      const e = ease(f), open = mix(.035, 1, e), wide = mix(L.pile.R * .16, L.R, e), tall0 = mix(L.pile.h, L.h, e), big = mix(1.5, 1, e), turn = turnOf(spin) * e, s = Math.min(.033, dt), H = tall0 * big;
      if (!calm) clock += s; const speed = s > 0 ? clamp((spin - was) / Math.max(dt, .001), -400, 400) : 0; was = spin; whirl += (speed - whirl) * (1 - Math.exp(-s * 5)); const drag = whirl - air; air += (whirl - air) * (1 - Math.exp(-s * 2.2));
      group.position.y = -(1 - e) * (L.V * .54 - L.y); group.rotation.x = mix(L.pile.tilt, L.tilt, e) * RAD; group.updateMatrixWorld(); eye.set(0, 0, L.P); group.worldToLocal(eye); hand(2);
      // A held book rises on a damped spring; its neighbours read the same spring, so they part and close with it.
      slots.forEach((q) => { const want = q.i === over && f >= 1 ? 1 : 0; if (calm) { q.lift = want; q.liftV = 0; } else { q.liftV += (52 * (want - q.lift) - 13.5 * q.liftV) * s; q.lift += q.liftV * s; if (!want && Math.abs(q.lift) < .0004 && Math.abs(q.liftV) < .002) q.lift = q.liftV = 0; } });
      // Closed, the books are packed face to face, each taking the room its own thickness needs. Opening the ring
      // makes that room by itself, so the packing lets go exactly as fast as the angle between two books grows.
      const come = ease(part(e, .22, .85)), loose = part(e, 0, .2), step = 360 / count * open, inner = wide - .38 * H; let px = 0, pz = 0;
      slots.forEach((q) => { const m = q.month >= 0 ? months[line[11 - q.month]] : null; q.girth = m ? m.thick / m.tall * H * mix(.95, 1.04, part(m.tall, .87, 1)) : q.thick * H * q.size * come; });
      if (f < 1) {
        slots.forEach((q, i) => { q.px = px; q.pz = pz; const o = slots[i + 1]; if (!o) return; const need = Math.max(0, (q.girth + o.girth) * .535 - step * RAD * inner), n = (angle(i + .5, open) + turn) * RAD; px -= Math.sin(n) * need; pz -= Math.cos(n) * need; });
        const mid = slots[Math.round((count - every) / 2)]; px = mid.px; pz = mid.pz; slots.forEach((q) => { q.px -= px; q.pz -= pz; });
      } else slots.forEach((q) => { q.px = q.pz = 0; });
      const up = slots.filter((q) => q.lift > .001);
      slots.forEach((q) => {
        const own = angle(q.i, open), full = angle(q.i, 1); let part_ = 0;
        for (const o of up) if (o !== q) { let d = q.i - o.i; d -= count * Math.round(d / count); const n = count * .36; if (Math.abs(d) < n) part_ += Math.sign(d) * o.lift * (o.front || 0) * (1 - (Math.abs(d) - 1) / n); }   // room is taken evenly from many books, so none is squeezed
        // At the far side, spine or page edge towards us and small, a book hands its place to the next one.
        if (f >= 1 && q.month < 0) {
          const ahead = Math.abs(turnOf(own + spin - 90)) < 26, c = coverOf(q, full, spin), soon = ahead ? coverOf(q, full, spin + 27 * (speed < 0 ? -1 : 1)) : c, wish = c !== q.now.id ? c : soon;
          if (q.next && q.next.id !== wish && q.fade === 0) { free(q.next); q.next = null; }
          if (!q.next && wish !== q.now.id && !made.has(wish)) q.next = get(wish);
          if (q.next && q.next.ready && (q.next.id === c || q.fade > 0)) { q.fade = Math.min(1, q.fade + s / (Math.abs(speed) > 30 ? .22 : .9)); if (q.fade === 1) { const old = q.now; q.now = q.next; q.next = null; q.fade = 0; free(old); } }
        }
        const a = q.now, b = q.next, k = q.next ? ease(q.fade) : 0, ratio = mix(a.ratio, b ? b.ratio : a.ratio, k), shapeW = Math.min(ratio, .8), hk = shapeW / ratio, month = q.month >= 0, mon = month ? months[line[11 - q.month]] : null;
        const grown = month ? 1 : Math.max(.001, come), tall_ = q.size * hk * (mon ? mix(.95, 1.04, part(mon.tall, .87, 1)) : 1) * grown, w = shapeW, t = mon ? mon.thick / mon.tall : q.thick;   // the others grow whole between the twelve, never flat
        // Floating: slow wandering targets, never two alike, followed by a spring that is lazier for heavier books.
        const heavy = .75 + (mon ? .5 : (q.thick - .13) / .12) * .6, stiff = 9 / heavy, damp = 3.4 / Math.sqrt(heavy), lean = clamp(drag * .035, -7, 7), aims = [.02, 1.3, 1.5, 1.2];
        for (let j = 0; j < 4; j++) { const [w1, p1, w2, p2] = q.beat[j], goal = calm ? 0 : e * (1 - .7 * q.lift) * aims[j] * (Math.sin(clock * w1 / heavy + p1) * .68 + Math.sin(clock * w2 / heavy * .53 + p2) * .42) + (j === 3 ? -lean : j === 2 ? lean * .3 : 0); if (calm) { q.p[j] = 0; q.v[j] = 0; } else { q.v[j] += (stiff * (goal - q.p[j]) - damp * q.v[j]) * s; q.p[j] += q.v[j] * s; } }
        const phi = own + turn + part_, at_ = phi * RAD, r = wide + e * q.reach * L.R, size = H * tall_, y = e * q.rise * L.h + q.p[0] * size * loose + (1 - e) * (size - H) / 2; let yaw = phi + ease(part(e, .35, 1)) * q.twist + (q.flip ? 180 : 0) + q.p[1] * loose;
        pos.set(Math.cos(at_) * r + q.px, y, -Math.sin(at_) * r + q.pz); sc.setScalar(size); eu.set(q.p[2] * loose * RAD, yaw * RAD, q.p[3] * loose * RAD); q.rest.compose(pos, quat.setFromEuler(eu), sc);
        if (q.lift > 0) {
          const dx = eye.x - pos.x, dy = eye.y - pos.y, dz = eye.z - pos.z, len = Math.hypot(dx, dy, dz), face = Math.atan2(dx, dz) / RAD;
          if (q.lift < .04 || !q.held) { let d = turnOf(face - yaw); if (!month) d -= 180 * Math.round(d / 180); q.held = 1; q.to = Math.sign(d || 1) * Math.max(0, Math.abs(d) - 17); }
          // Most books slide out from between their neighbours into the empty middle, and turn once they are clear.
          // The few in front have the words behind them, so they come towards the viewer and their neighbours give way.
          const near = pos.z / L.R, front = ease(part(near, .7, .86)), side = 1 - front, slide = side * L.R * .33 * q.lift; q.front = mix(5, 9, front);
          pos.x += -Math.cos(at_) * slide + dx / len * L.R * .1 * front * q.lift; pos.z += Math.sin(at_) * slide + dz / len * L.R * .1 * front * q.lift; pos.y += L.h * mix(.24, .14 + .3 * clamp(near), side) * q.lift;
          const swing = ease(clamp((q.lift - mix(.1, .5, side)) / mix(.9, .5, side))) * q.to; eu.set((q.p[2] - 7 * q.lift) * RAD, (yaw + swing) * RAD, q.p[3] * RAD);
        } else q.held = 0;
        q.m.compose(pos, quat.setFromEuler(eu), sc); let landed = 1;
        if (gather && month) { const u = gather.u[11 - q.month]; landed = part(u, .55, 1); carry(q.m, gather.from[11 - q.month], u, gather); pos.x += gather.x; }
        q.m.toArray(where.array, q.i * 16); q.w = w; q.t = t;
        dim.setXYZ(q.i, w, 1, t); pics.setXYZW(q.i, a.layer, b ? b.layer : a.layer, k, month ? line[11 - q.month] : -1); const c1 = a.cloth, c2 = b ? b.cloth : c1; cloth.setXYZW(q.i, mix(c1.r, c2.r, k), mix(c1.g, c2.g, k), mix(c1.b, c2.b, k), q.seed); mood.setXYZ(q.i, q.lift, q.flip ? -1 : 1, 0);
        // Its shade on the air below, thrown a little to the right by the lamp on the left.
        const floor = -tall0 * mix(1, .82, e), high = pos.y - size / 2 - floor, blur = tall0 * .05 + Math.max(0, high) * .34; sizeA.setXYZW(q.i, w * size / 2, t * size / 2 + tall0 * .012, blur, .62 * landed * grown * mix(.5, 1, e * e) * (1 + .35 * q.lift) / (1 + Math.max(0, high) / tall0 * 1.3));
        pos.x += high * .16; pos.z -= high * .1; pos.y = floor; eu.set(0, eu.y, 0); un.compose(pos, quat.setFromEuler(eu), sc.set(1, 1, 1)); pools.setMatrixAt(q.i, un);
      });
      [dim, pics, cloth, mood, where, sizeA, pools.instanceMatrix].forEach((x) => { x.needsUpdate = true; }); gl.render(scene, camera);
    },
    // Which book is under a point of the stage. The one being held keeps its old place too, so it does not slip away from the pointer.
    pick(x, y, held) {
      if (!L) return -1; look.set(x / L.W * 2 - 1, 1 - y / L.V * 2); aim.setFromCamera(look, camera); let best = -1, dist = Infinity;
      const test = (q, m) => { un.multiplyMatrices(group.matrixWorld, m).invert(); ray.copy(aim.ray).applyMatrix4(un); box.min.set(-q.w / 2 - q.t * .2, -.5, -q.t / 2); box.max.set(q.w / 2, .5, q.t / 2); if (!ray.intersectBox(box, hit)) return Infinity; hit.applyMatrix4(un.invert()); return hit.distanceTo(aim.ray.origin); };
      if (held >= 0 && Math.min(test(slots[held], slots[held].m), test(slots[held], slots[held].rest)) < Infinity) return held;
      slots.forEach((q) => { const d = test(q, q.m); if (d < dist) { dist = d; best = q.i; } }); return best;
    },
    async warm() { await gl.compileAsync(scene, camera); },
    detail(on) { uniforms.fine.value = +on; },
  };
  return self;
};
