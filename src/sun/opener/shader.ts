// sun · the opener's night sea (D306), one fragment shader. No texture of water and no video: the waves are a sum of
// sharp-crested sines, each pushed a little by the ones before it, and each pixel of sea is found by walking a ray into
// them. The slope comes out of the same loop as the height (the draft asked for three heights of thirty waves a pixel;
// this asks once), and waves finer than a pixel at that distance are left out, so the far water is both calm and free.
//
// The sentence is never drawn on the screen. It exists only in the mirror: each pixel of sea reflects a direction, and
// where that direction looks back at the text, the pixel is lit. Rough water breaks it, settling water mends it.
import { EYE, FOCAL, PITCH } from './score'

export const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`

const f = (n: number) => n.toFixed(5)

export const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes;
uniform float uT, uRise, uCalm, uSay, uForm, uDay, uGone, uRad, uJit;
uniform vec4 uBox;      // the sentence on the screen: left, top, width, height (half screen heights, y up)
uniform vec3 uMint;     // the page's own colour, where day ends
uniform vec3 uDrop[3];  // a touch: where on the sea, and how long ago
uniform sampler2D uText, uMark;
const float PIT=${f(PITCH)}, FOC=${f(FOCAL)}, EYE=${f(EYE)}, A=.62, K=1.59;
const float CP=${f(Math.cos(PITCH))}, SP=${f(Math.sin(PITCH))};
const mat2 TURN=mat2(-.7374,.6755,-.6755,-.7374);

// the sea's height (0..1) and, in g, its slope. n waves; those finer than e metres are left out
float sea(vec2 p,int n,float e,out vec2 g){
  float a=1.,f=.42,w=0.,s=0.; vec2 d=vec2(0.,1.); g=vec2(0.);
  for(int i=0;i<n;i++){
    float x=dot(d,p)*f+uT*1.626*sqrt(f)+float(i)*7.437, fe=f*e;
    if(fe>2.6) break;
    float v=exp(sin(x)-1.), c=v*cos(x)*a, lp=exp(-fe*fe*.5);
    p-=d*c*.2; g+=d*c*f*lp; w+=v*a; s+=a; a*=.723; f*=1.30; d=TURN*d; }
  // the waves that were not asked for stand at their mean
  float rest=max(3.61-s,0.); g/=3.61; return (w+.466*rest)/3.61; }

float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// a direction back to the screen it would be seen on (half screen heights, y up)
vec2 proj(vec3 v){ return FOC*vec2(v.x,v.y*CP+v.z*SP)/max(v.y*SP-v.z*CP,.05); }

vec3 sky(vec3 d,bool mirror){
  float h=max(asin(clamp(d.y,-1.,1.)),0.), ax=atan(d.x,-d.z), dawn=smoothstep(-.16,.17,uRise);
  vec3 z=mix(vec3(.0015,.006,.011),vec3(.004,.040,.062),dawn), hz=mix(vec3(.012,.050,.058),vec3(.16,.20,.185),dawn);
  vec3 c=mix(hz,z,1.-exp(-h*5.5));
  c+=mix(vec3(.10,.045,.02),vec3(.62,.22,.07),dawn)*exp(-h*15.)*exp(-ax*ax*2.6);
  vec2 q=(proj(d)-vec2(0.,tan(uRise-PIT)*FOC))/K; float r=length(q), far=max(r-uRad,0.);
  c+=mix(vec3(1.,.42,.16),vec3(1.,.72,.45),dawn)*(.62*exp(-far*22.)+.20*exp(-far*6.5)+.035*exp(-far*2.2))*smoothstep(-.17,-.02,uRise);
  if(!mirror){ vec2 g=floor(vec2(ax,h)*260.); float s=step(.9972,hash(g))*pow(hash(g+7.),3.); c+=vec3(.7,.85,.9)*s*(1.-dawn)*smoothstep(.03,.25,h); }
  // the disc: a sun, which becomes the two halves of the logo
  float soft=mirror?.018:max(.0011,1.1/uRes.y), m=1.-smoothstep(uRad-soft,uRad+soft,r);
  if(m>0.){
    vec4 k=textureLod(uMark,q/uRad*.5+.5,mirror?2.5:0.);
    vec3 warm=mix(vec3(1.,.52,.22),vec3(1.,.90,.70),smoothstep(-.12,.16,uRise));
    float rim=smoothstep(uRad*1.02,uRad*.55,r);
    vec3 halves=warm*2.5*k.r*(.9+.5*rim)+mix(warm,vec3(.10,.95,.92),.88)*1.55*k.g*(.75+.5*rim);
    vec3 dc=mix(warm*(2.2+2.2*rim),halves,uForm);
    m*=mix(1.,max(k.r,k.g),uForm)*(mirror?1.:1.-uGone);
    c=mix(c,dc,m); }
  return c; }

void main(){
  vec2 p=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 d=normalize(vec3(p.x,p.y*CP+FOC*SP,-(FOC*CP-p.y*SP))), c;
  if(d.y>=-.0008) c=sky(d,false);
  else {
    float eye=EYE+.05*sin(uT*.9), t0=(eye-A*.5)/-d.y, t1=(eye+A*.5)/-d.y, s=t0; vec2 g;
    // the walk into the waves: far out they are finer than a pixel and the flat sea will do
    if(t0<70.){
      float a=t0, b=t1, stp=(t1-t0)/9.; s=t1;
      for(int i=0;i<9;i++){ float n=a+stp; if(eye+d.y*n<(sea(d.xz*n,6,.02,g)-.5)*A*uCalm){ s=n; break; } a=n; }
      if(s<t1||a>=t1-stp*.5){ b=s; for(int i=0;i<4;i++){ float n=(a+b)*.5; if(eye+d.y*n<(sea(d.xz*n,6,.02,g)-.5)*A*uCalm) b=n; else a=n; } s=(a+b)*.5; }
    } else s=eye/-d.y;
    vec2 q=d.xz*s;
    float h=sea(q,22,max(.004,s*.0016),g), k=A*uCalm;
    // a touch: rings that run out over the water
    vec2 ring=vec2(0.);
    for(int i=0;i<3;i++){ float age=uDrop[i].z; if(age>4.) continue; vec2 v=q-uDrop[i].xy; float r=length(v)+.001, w=r-age*1.5-.1;
      ring+=v/r*cos(w*13.)*exp(-w*w*5.)*exp(-age*1.1)*smoothstep(0.,.12,age); }
    vec2 slope=g*k+ring*.28;
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    N=normalize(mix(N,vec3(0.,1.,0.),clamp(.30+.55*sqrt(s*.012),0.,.93)));
    vec3 r=reflect(d,N); r.y=abs(r.y)+.002;
    float F=.02+.98*pow(1.-max(dot(N,-d),0.),5.);
    vec3 deep=mix(vec3(.0006,.006,.008),vec3(.004,.050,.054),smoothstep(-.1,.17,uRise));
    c=sky(r,true)*F*1.25+deep*(1.+1.6*(h-.45));
    // the sentence, in a gentler mirror, so it can be read
    vec2 m=(g*k*(.050+.34*(1.-uSay)*(1.-uSay))+ring*.055)*uJit;
    vec3 v=reflect(d,normalize(vec3(-m.x,1.,-m.y)));
    vec2 uv=(proj(vec3(v.x,-abs(v.y),v.z))-uBox.xy)/vec2(uBox.z,-uBox.w);
    float T=0.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) T=texture(uText,uv).r;
    float lit=.82+.36*smoothstep(-.05,.05,-g.y*k);
    c=mix(c,c*.25,T*uSay*.9)+vec3(.94,.944,.846)*T*uSay*lit*1.25;
    c=mix(c,sky(vec3(d.x,.003,d.z),false),(1.-exp(-pow(s/330.,1.6)))*.85); }
  c*=1.05; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  vec2 vg=gl_FragCoord.xy/uRes-.5; c*=1.-.55*dot(vg,vg)*(1.-uDay);
  // day: the light leaves the disc and runs out over sky and sea, a warm edge first, until all of it is the page's colour
  if(uDay>0.){ float y=tan(uRise-PIT)*FOC, r=length((p-vec2(0.,y))*vec2(1.,.85)), far=length(vec2(uRes.x/uRes.y,.85+.85*y)), w=smoothstep(-.9,.55,uDay*(far+1.45)-.9-r);
    c+=vec3(1.,.86,.62)*.55*w*(1.-w)*(1.-uDay*.6); c=mix(c,uMint,w*w*(3.-2.*w)); if(uDay>=1.) c=uMint; }
  else c+=(hash(gl_FragCoord.xy+fract(uT)*61.)-.5)/160.;
  o=vec4(c,1.); }`
