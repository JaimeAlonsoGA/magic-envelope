/**
 * The lining: one sheet glued inside the envelope, the flap above the fold and the pocket under it, seen as the flap
 * lifts. A marbled, combed, art-deco or aurora pattern painted by the graphics card in the style's colours, polka
 * dots or the occasion's own drawings as wrapping paper, or a picture. craft.tsx places it.
 */
import type { Pattern } from "@/lib/extras/model";
import { paint } from "./gl";
import { art, cv, once, picture, x2 } from "./kit";
import { rnd } from "./mesh";

/** The sheet, in envelope units: 300 wide, the flap's TOP above the pocket's 200. */
export const LINING = { w: 300, top: 124, h: 324 } as const;
const W = LINING.w, H = LINING.h, S = 3;

const INK: Record<string, string> = {
  // stone marbling: drops of colour pushed about, with a fine gold vein
  marble: `vec3 ink(vec2 x){ vec2 p=x*.011; vec2 w=vec2(fb(p*1.2+13.),fb(p*1.2+5.2)); w=vec2(fb(p+2.6*w+1.7),fb(p+2.6*w+8.3)); float v=fb(p*1.1+2.8*w)*7.; float i=floor(v),f=fract(v);
    int a=int(mod(i,3.)), b=int(mod(i+1.,3.)); float e=smoothstep(.80,.98,f); vec3 c=mix(k[a],k[b],e); c=mix(c,k[4],.5*smoothstep(.34,.0,abs(f-.45))*step(1.5,mod(i,3.))); c=mix(c,k[3],smoothstep(.055,.02,abs(f-.86))*.95); return c; }`,
  // combed marbling, what old books are lined with
  comb: `vec3 ink(vec2 x){ float c1=floor(x.x/27.); float u=fract(x.x/27.)-.5; float y=x.y+ (abs(u)*2.)*(abs(u)*2.)*27. + (vn(vec2(x.x*.05,x.y*.03))-.5)*13.; float v=y/8.2+ (vn(vec2(c1*3.1,y*.04))-.5)*1.6; float i=floor(v),f=fract(v); int ia=int(mod(i,4.)),ib=int(mod(i+1.,4.)); return mix(k[ia],k[ib],smoothstep(.78,.96,f)); }`,
  waves: `vec3 ink(vec2 x){ vec2 d=(x-vec2(150.,206.)); float r=length(d); float a=atan(d.y,d.x); float v=(r+9.*sin(a*9.+r*.035))/15.5; float i=floor(v),f=fract(v); int ia=int(mod(i,5.)),ib=int(mod(i+1.,5.)); return mix(k[ia],k[ib],smoothstep(.95,1.,f)); }`,
  deco: `vec3 ink(vec2 x){ float s=46.; vec3 c=k[0]; for(int j=2;j>=-1;j--){ float row=floor(x.y/(s*.5))-float(j)+1.; float off=mod(row,2.)*s*.5; float cx=(floor((x.x-off)/s)+.5)*s+off; vec2 d=x-vec2(cx,row*s*.5+s*.5); float r=length(d); if(r<s*.5){ float q=r/(s*.5); float ring=smoothstep(.07,.03,abs(q-.95))+smoothstep(.05,.02,abs(q-.72))+smoothstep(.05,.02,abs(q-.49)); float ray=smoothstep(.10,.03,abs(fract(atan(d.x,-d.y)*4.2+.5)-.5))*step(.49,q)*step(q,.72)+step(q,.2); vec3 g=mix(k[1],vec3(1.,.95,.78),.35+.35*sin(x.x*.03+x.y*.05)); c=mix(mix(k[0],k[2],.35+.4*(1.-q)),g,clamp(ring+ray,0.,1.)); } } return c; }`,
  aurora: `vec3 ink(vec2 x){ vec2 p=x*.0075; float a=fb(p*vec2(1.6,.8)+vec2(0.,2.)); float y=x.y/324.; vec3 c=mix(k[0],k[4],y); float r1=exp(-pow((y-.30-.35*(a-.45))*6.5,2.)), r2=exp(-pow((y-.46-.45*(fb(p*vec2(2.1,.8)+7.)-.45))*8.,2.)), r3=exp(-pow((y-.17-.3*(fb(p*vec2(1.8,.7)+13.)-.45))*9.,2.)); float st=.55+.45*vn(vec2(x.x*.22,y*1.5)); c+=k[1]*r1*1.15*st+k[2]*r2*.85*st+k[3]*r3*.75*st; vec2 g=floor(x/5.),f=fract(x/5.)-.5; float s=step(.93,h2(g)); c+=s*smoothstep(.22*h2(g+3.)+.05,0.,length(f-(hh(g)-.5)*.6))*vec3(1.); return min(c,vec3(1.)); }`,
};

/** The occasion's own drawings as wrapping paper, or polka dots when there are none. */
async function wrapping(bg: string, dots: string[], files: string[]) {
  const t = cv(W * S, H * S), x = x2(t), [a, b] = await Promise.all(files.map((f) => art(f).catch(() => null)));
  x.fillStyle = bg; x.fillRect(0, 0, t.width, t.height); x.scale(S, S);
  const step = 37;
  let i = 0;
  for (let y = -10, r = 0; y < H + 30; y += step * 0.62, r++) for (let q = r % 2 ? -step / 2 : 0; q < W + step; q += step) {
    const im = (r + Math.round(q / step)) % 2 ? a : b, s = im === a ? 29 : 22;
    i++;
    if (im) { x.save(); x.translate(q, y); x.rotate((rnd(i) - 0.5) * 0.7); x.shadowColor = "rgb(0 0 0 / .18)"; x.shadowBlur = 5; x.shadowOffsetY = 4; x.drawImage(im, -s / 2, -s / 2, s, s); x.restore(); }
    for (let d = 0; d < 3; d++) {
      x.save(); x.translate(q + step / 2 + (rnd(i * 9 + d) - 0.5) * 17, y + (rnd(i * 5 + d) - 0.5) * 12); x.rotate(rnd(i + d) * 6); x.fillStyle = dots[(i + d) % dots.length];
      if (d % 2) { x.beginPath(); x.arc(0, 0, 1.5, 0, 7); x.fill(); } else x.fillRect(-2.6, -0.9, 5.2, 1.8);
      x.restore();
    }
  }
  return t;
}

export type LiningLook = { pattern: Pattern; colors: string[]; art: string[] } | { image: string };

/** The sheet as a picture's address. Without WebGL a painted pattern comes out plain, in its first colour. */
export function liningPicture(l: LiningLook): Promise<string> {
  return once(`lining:${JSON.stringify(l)}`, async () => {
    if ("image" in l) {
      const t = cv(W * S, H * S), x = x2(t), im = await picture(l.image), k = Math.max(t.width / im.naturalWidth, t.height / im.naturalHeight);
      x.drawImage(im, (t.width - im.naturalWidth * k) / 2, (t.height - im.naturalHeight * k) * 0.3, im.naturalWidth * k, im.naturalHeight * k);
      return t;
    }
    const c = l.colors;
    if (l.pattern === "art") return wrapping(c[0], c.slice(1), l.art);
    if (l.pattern === "dots") return wrapping(c[0], c.slice(1), []);
    const plain = () => { const t = cv(W * S, H * S), x = x2(t); x.fillStyle = c[0]; x.fillRect(0, 0, t.width, t.height); return t; };
    try { return paint(W, H, S, INK[l.pattern] ?? INK.marble, l.pattern === "comb" ? c.slice(0, 4) : c.length >= 5 ? c.slice(0, 5) : [...c, ...c, ...c].slice(0, 5)); }
    catch { return plain(); }
  }).then((t) => t.toDataURL("image/webp", 0.86));
}
