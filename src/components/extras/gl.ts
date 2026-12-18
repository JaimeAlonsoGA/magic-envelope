/**
 * A very small renderer for things made of cloth, paper and metal: one hidden WebGL canvas for the whole page
 * lights a mesh, and the result is copied onto the 2D canvas lying on the envelope. Units are the envelope's
 * own (300×200, y down, z towards the eye).
 */
export type Tex = HTMLCanvasElement | HTMLImageElement;
/** 16 floats a vertex: position, normal, tangent, uv, shade, colour, spare. */
export const STRIDE = 16;
export const KIND = { paper: 0, satin: 1, foil: 2, holo: 3, ribbed: 4, twine: 5, velvet: 6 } as const;
export type Kind = keyof typeof KIND;
export type Mat = {
  kind: Kind; front: Tex; back?: Tex;
  /** Where the front is hot-stamped with metal (its red). */
  foil?: Tex; foilTint?: string;
  alpha?: number; glint?: number; repeat?: boolean;
  /** Live textures (a scratched foil) are sent again on every draw. */
  live?: boolean;
};
export type Item = { mesh: number[]; mat: Mat; shadow?: number };
export type Box = { x: number; y: number; w: number; h: number };

const VS = `#version 300 es
in vec3 p; in vec3 n; in vec3 t; in vec2 uv; in float ao; in vec3 col;
uniform vec4 box; uniform vec3 sh; out vec3 N; out vec3 T; out vec2 U; out float A; out vec3 C; out vec3 P;
void main(){ vec3 q=p; if(sh.z>0.){ q.xy+=vec2(sh.x,sh.y)*(min(p.z,20.)*.5+.9); }
 float k=sh.z>0.?1.:1./(1.-clamp(p.z,-200.,600.)/1100.); vec2 c=vec2(150.,100.); q.xy=c+(q.xy-c)*k;
 gl_Position=vec4((q.x-box.x)/box.z*2.-1., 1.-(q.y-box.y)/box.w*2., clamp(-p.z/700.,-1.,1.),1.); N=n;T=t;U=uv;A=ao;C=col;P=p; }`;
const FS = `#version 300 es
precision highp float; in vec3 N; in vec3 T; in vec2 U; in float A; in vec3 C; in vec3 P; out vec4 o;
uniform sampler2D fr,bk,fo; uniform int kind; uniform float alpha,glint,hasFoil; uniform vec3 sh,foilTint;
float h1(float x){return fract(sin(x*127.1)*43758.5453);} float h2(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 metal(vec3 c,vec3 n,vec2 q){ float e=.5+.5*sin((n.x*1.5+n.y*2.3)*2.6+(q.x*.9+q.y*1.3)*.012+glint*5.+2.2);
 float v=clamp(e*.75+.12+n.z*.1,0.,1.); vec3 lo=c*(.30+v*1.25); vec3 hi=mix(c,vec3(1.,.985,.93),clamp((v-.55)*1.7,0.,1.)); return mix(lo,hi,smoothstep(.5,.72,v)); }
void main(){
 bool back=N.z<0.; vec4 tx=back?texture(bk,U):texture(fr,U); float a=tx.a*alpha; if(a<.012) discard; vec3 base=a>0.?tx.rgb/max(tx.a,.001):tx.rgb; base*=C;
 if(sh.z>0.){ o=vec4(0.,0.,0.,a*sh.z); return; }
 vec3 n=normalize(N), t=normalize(T); if(back) n=-n; vec3 b=normalize(cross(n,t));
 vec3 L=normalize(vec3(-.42,-.62,.78)), H=normalize(L+vec3(0.,0.,1.));
 vec3 c; float fm=hasFoil>0.&&!back?texture(fo,U).r:0.;
 if(kind==1){ // satin: threads run along it, so light gathers across every bend
  n=normalize(n+b*(vn(vec2(U.x*9.,U.y*70.))-.5)*.10+t*(vn(vec2(U.x*60.,U.y*5.))-.5)*.07);
  float d=max(0.,dot(n,L)); float th=dot(t,H)+(vn(vec2(U.x*30.,U.y*26.))-.5)*.05; float s=pow(max(0.,1.-th*th),34.)*smoothstep(.1,1.,d+.25);
  float s2=pow(max(0.,dot(n,H)),22.); float hl=pow(dot(n,L)*.5+.5,1.5); float f=.22+.50*hl+.62*pow(d,1.2); c=base*f; c+=mix(base,vec3(1.),.45)*(s*.20+s2*.34)*(.55+.45*d); c*=back?.92:1.; }
 else if(kind==4){ float r=sin(U.x*1500.); n=normalize(n+t*r*.28); float d=pow(dot(n,L)*.5+.5,1.5); c=base*(.26+.98*d)+pow(max(0.,dot(n,H)),14.)*.16; c*=.94+.06*r; c*=back?.84:1.; }
 else if(kind==5){ float ph=fract(U.x*4.+U.y); float s=sin(ph*3.14159*1.); float d=max(0.,dot(n,L)); c=base*(.36+.82*d)*(.55+.5*s)+pow(max(0.,dot(n,H)),10.)*.12*s; c*=.9+.2*h2(floor(vec2(U.x*14.,U.y*26.))); }
 else if(kind==6){ float d=max(0.,dot(n,L)); float rim=pow(1.-abs(n.z),1.6); c=base*(.42+.50*d+rim*.95)+base*vn(U*vec2(500.,60.))*.10; c*=back?.8:1.; }
 else if(kind==2){ // turned like a coin: the light stands across it in two fans and moves with the eye
  vec2 r=P.xy-vec2(150.,100.); float an=atan(r.y,r.x), q=length(r); float br=(vn(vec2(q*7.,an*2.))-.5)*.5+(vn(vec2(q*2.2,an*1.2+4.))-.5)*.35;
  float e=.5+.5*cos(2.*(an+.95)+glint*3.4+br+n.x*2.+n.y*2.), g=.5+.5*cos(6.*(an+.2)+glint*5.+br); e=clamp(e*.82+g*.18,0.,1.);
  c=base*(.50+.74*e); c=mix(c,vec3(1.,.985,.94),smoothstep(.66,1.,e)*.72)+pow(max(0.,dot(n,H)),40.)*.08; if(back)c=vec3(.9,.89,.86); }
 else if(kind==3){ vec2 g=floor(P.xy*.16+vn(P.xy*.05)*2.); float q=n.x*1.2+n.y*1.7+U.x*2.2+U.y*.35+glint*1.4+h2(g)*.12; vec3 r=.5+.5*cos(6.2832*(q*.9-vec3(0.,.33,.67))); float d=pow(dot(n,L)*.5+.5,1.2);
  c=mix(base*(.45+.55*d),r*.62+.40,.62)*(.50+.66*d)+pow(max(0.,dot(n,H)),30.)*.5; c*=back?.95:1.; }
 else { float d=pow(dot(n,L)*.5+.5,1.35); c=base*(.27+.92*d)+pow(max(0.,dot(n,H)),26.)*.10; if(back)c=base*(.80+.24*d)*mix(1.,.86,smoothstep(.9,.2,n.z)); }
 if(fm>.02) c=mix(c,.62*foilTint*1.15+.38*metal(foilTint,normalize(n+vec3(vn(P.xy*.9)-.5,vn(P.yx*.9)-.5,0.)*.12),P.xy*4.),fm*.96);
 c*=A; o=vec4(clamp(c,0.,1.)*a,a); }`;

type GL = WebGL2RenderingContext;
let gl: GL | null | undefined, prog: WebGLProgram, buf: WebGLBuffer, canvas: HTMLCanvasElement;
const at: Record<string, number> = {}, un: Record<string, WebGLUniformLocation | null> = {};
let textures = new WeakMap<Tex, WebGLTexture>();

function compile(g: GL, vs: string, fs: string) {
  const p = g.createProgram()!;
  for (const [type, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]] as const) {
    const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? "shader");
    g.attachShader(p, s);
  }
  g.linkProgram(p);
  return p;
}
function start(): GL | null {
  if (gl !== undefined && !(gl && gl.isContextLost())) return gl;
  canvas = document.createElement("canvas"); textures = new WeakMap();
  gl = canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
  if (!gl) return null;
  prog = compile(gl, VS, FS); buf = gl.createBuffer()!;
  for (const a of ["p", "n", "t", "uv", "ao", "col"]) at[a] = gl.getAttribLocation(prog, a);
  for (const u of ["box", "sh", "fr", "bk", "fo", "kind", "alpha", "glint", "hasFoil", "foilTint"]) un[u] = gl.getUniformLocation(prog, u);
  return gl;
}
function bind(g: GL, unit: number, t: Tex, repeat: boolean, live: boolean) {
  let tex = textures.get(t);
  g.activeTexture(g.TEXTURE0 + unit);
  const fresh = !tex;
  if (!tex) { tex = g.createTexture()!; textures.set(t, tex); }
  g.bindTexture(g.TEXTURE_2D, tex);
  if (fresh || live) {
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, t);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    const an = g.getExtension("EXT_texture_filter_anisotropic");
    if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  const w = repeat ? g.REPEAT : g.CLAMP_TO_EDGE;
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
}
export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

let soft: HTMLCanvasElement | undefined;
/** Draws the items, with their shadows, over what the 2D canvas already has. `x` has no transform of its own. */
export function draw(x: CanvasRenderingContext2D, box: Box, items: Item[]) {
  const g = start(), W = x.canvas.width, H = x.canvas.height;
  if (!g || !W || !H) return;
  if (canvas.width < W || canvas.height < H) { canvas.width = Math.max(canvas.width, W); canvas.height = Math.max(canvas.height, H); }
  g.viewport(0, canvas.height - H, W, H);
  g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, buf);
  for (const [k, n, o] of [["p", 3, 0], ["n", 3, 3], ["t", 3, 6], ["uv", 2, 9], ["ao", 1, 11], ["col", 3, 12]] as const) {
    if (at[k] < 0) continue;
    g.enableVertexAttribArray(at[k]); g.vertexAttribPointer(at[k], n, g.FLOAT, false, STRIDE * 4, o * 4);
  }
  g.uniform4f(un.box, box.x, box.y, box.w, box.h);
  g.uniform1i(un.fr, 0); g.uniform1i(un.bk, 1); g.uniform1i(un.fo, 2);
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  const pass = (list: Item[], shade: number) => {
    g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    if (shade) g.disable(g.DEPTH_TEST); else { g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); }
    for (const { mesh, mat } of list) {
      bind(g, 0, mat.front, !!mat.repeat, !!mat.live); bind(g, 1, mat.back ?? mat.front, !!mat.repeat, !!mat.live);
      if (mat.foil) bind(g, 2, mat.foil, !!mat.repeat, !!mat.live);
      g.uniform1f(un.hasFoil, mat.foil ? 1 : 0); g.uniform3f(un.foilTint, ...hex(mat.foilTint ?? "#d9b45a"));
      g.uniform1i(un.kind, KIND[mat.kind]); g.uniform1f(un.alpha, mat.alpha ?? 1); g.uniform1f(un.glint, mat.glint ?? 0);
      g.uniform3f(un.sh, 0.45, 0.95, shade);
      g.bufferData(g.ARRAY_BUFFER, new Float32Array(mesh), g.DYNAMIC_DRAW);
      g.drawArrays(g.TRIANGLES, 0, mesh.length / STRIDE);
    }
  };
  const dark = items.filter((i) => i.shadow);
  if (dark.length) {
    pass(dark, 1);
    soft ??= document.createElement("canvas");
    const s = soft, y = s.getContext("2d")!, u = W / box.w;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    // shrunk and stretched back: a soft shadow without a filter, in any browser. Two of them, near and far
    for (const [r, a] of [[0.9, 0.26], [2.6, 0.24]] as const) {
      const k = 1 / Math.max(1, r * u), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
      s.width = w + 2; s.height = h + 2; y.imageSmoothingQuality = "high";
      y.drawImage(canvas, 0, 0, W, H, 1, 1, w, h);
      x.globalAlpha = a * Math.max(...dark.map((i) => i.shadow!));
      x.drawImage(s, 1, 1, w, h, 0, 0, W, H);
    }
    x.restore();
  }
  pass(items, 0);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(canvas, 0, 0, W, H, 0, 0, W, H);
  x.restore();
}

/* ───────────── A pattern painted by the card ───────────── */

const PVS = `#version 300 es
in vec2 p; out vec2 q; void main(){ q=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
/** A full picture from one fragment function `vec3 ink(vec2 q)` (q in envelope units). */
export function paint(w: number, h: number, scale: number, body: string, colours: string[]) {
  const c = document.createElement("canvas"); c.width = w * scale; c.height = h * scale;
  const g = c.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
  const out = document.createElement("canvas"); out.width = c.width; out.height = c.height;
  if (!g) return out;
  const p = compile(g, PVS, `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform vec3 k[${colours.length}];
float h2(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);} vec2 hh(vec2 x){return vec2(h2(x),h2(x+19.7));}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 x){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(x);x=mat2(1.6,1.2,-1.2,1.6)*x;a*=.5;}return s;}
${body}
void main(){ vec3 c=vec3(0.); for(int i=0;i<2;i++)for(int j=0;j<2;j++) c+=ink((q+(vec2(i,j)-.5)*.5/vec2(${(w * scale).toFixed(1)},${(h * scale).toFixed(1)}))*vec2(${w.toFixed(1)},${h.toFixed(1)})); o=vec4(c*.25,1.); }`);
  g.useProgram(p); g.viewport(0, 0, c.width, c.height);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const l = g.getAttribLocation(p, "p"); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  g.uniform3fv(g.getUniformLocation(p, "k"), colours.flatMap(hex));
  g.drawArrays(g.TRIANGLES, 0, 3);
  out.getContext("2d")!.drawImage(c, 0, 0);
  g.getExtension("WEBGL_lose_context")?.loseContext();
  return out;
}
