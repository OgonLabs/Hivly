export const VS = `#version 300 es
in vec2 a_pos;
uniform mat2 u_m;
uniform vec2 u_t;
out vec2 v_uv;
void main(){ v_uv = a_pos*0.5+0.5; gl_Position = vec4(u_m*a_pos+u_t, 0.0, 1.0); }`;

export const LAYER_FS = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform sampler2D u_curves;
uniform sampler3D u_lut;
uniform vec2 u_texel;
uniform float u_time;
uniform float u_opacity;
uniform vec4 u_crop;
uniform float u_exposure,u_contrast,u_highlights,u_shadows,u_whites,u_blacks,u_temp,u_tint,u_sat,u_vib,u_hue;
uniform vec4 u_lift,u_gamma,u_gain;
uniform float u_hasCurves,u_lutSize,u_lutMix;
uniform float u_qOn;
uniform vec4 u_q1;
uniform vec3 u_q2;
uniform float u_keyOn;
uniform vec3 u_keyColor;
uniform vec3 u_keyP;
uniform float u_maskShape;
uniform vec4 u_mask;
uniform vec3 u_maskP;
uniform float u_blur,u_sharpen,u_vig,u_grain,u_glow,u_glowR,u_aber,u_glitch,u_pix,u_post,u_inv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.2126,0.7152,0.0722)); }
vec3 rgb2hsv(vec3 c){
  vec4 K=vec4(0.,-1./3.,2./3.,-1.);
  vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));
  vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));
  float d=q.x-min(q.w,q.y); float e=1e-10;
  return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)), d/(q.x+e), q.x);
}
vec3 hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y); }
vec4 tx(vec2 uv){ return texture(u_src, uv); }
vec4 fetch(vec2 uv){
  if(u_pix>1.5){ vec2 g=u_pix*u_texel; uv=(floor(uv/g)+0.5)*g; }
  if(u_glitch>0.0){
    float tt=floor(u_time*10.);
    float band=floor(uv.y*14.+hash(vec2(tt,1.))*14.);
    float r=hash(vec2(band,tt));
    if(r>1.-u_glitch*0.45) uv.x+=(hash(vec2(band,tt+3.))-0.5)*0.25*u_glitch;
  }
  if(u_aber>0.0||u_glitch>0.0){
    vec2 d=(uv-0.5)*u_aber*0.03+vec2(u_glitch*0.012,0.);
    vec4 g=tx(uv);
    return vec4(tx(uv+d).r,g.g,tx(uv-d).b,g.a);
  }
  return tx(uv);
}
vec4 blurred(vec2 uv,float radius){
  vec4 acc=vec4(0.);
  for(int i=0;i<32;i++){
    float fi=float(i);
    float r=sqrt((fi+0.5)/32.);
    float a=fi*2.39996323;
    vec4 c=tx(uv+vec2(cos(a),sin(a))*r*radius*u_texel);
    acc+=vec4(c.rgb*c.a,c.a);
  }
  acc/=32.;
  return vec4(acc.a>0.0001?acc.rgb/acc.a:vec3(0.),acc.a);
}
vec3 grade(vec3 c){
  c*=vec3(1.+u_temp*0.3, 1.-u_tint*0.2, 1.-u_temp*0.3);
  c=max(c,vec3(0.));
  if(u_exposure!=0.0) c=pow(pow(c,vec3(2.2))*exp2(u_exposure),vec3(1./2.2));
  c=(c-u_blacks*0.1)/(1.+u_whites*0.2-u_blacks*0.1);
  float l=luma(c);
  float sm=1.-smoothstep(0.,0.55,l);
  float hm=smoothstep(0.45,1.,l);
  c*=1.+u_shadows*0.6*sm+u_highlights*0.6*hm;
  c=(c-0.5)*(1.+u_contrast)+0.5;
  vec3 lift=u_lift.rgb+u_lift.w;
  vec3 gain=1.+u_gain.rgb+u_gain.w;
  vec3 gam=max(vec3(0.1),1.+u_gamma.rgb+u_gamma.w);
  c=c*gain;
  c=c+lift*(1.-clamp(c,0.,1.));
  c=pow(max(c,vec3(0.)),1./gam);
  l=luma(c);
  c=mix(vec3(l),c,1.+u_sat);
  float mx=max(c.r,max(c.g,c.b)); float mn=min(c.r,min(c.g,c.b));
  c=mix(vec3(luma(c)),c,1.+u_vib*(1.-clamp(mx-mn,0.,1.)));
  if(u_hue!=0.0){
    float h=radians(u_hue); float cs=cos(h), sn=sin(h);
    mat3 yiq=mat3(0.299,0.596,0.211,0.587,-0.274,-0.523,0.114,-0.322,0.312);
    mat3 rgb=mat3(1.,1.,1.,0.956,-0.272,-1.106,0.621,-0.647,1.703);
    vec3 q=yiq*c; q.yz=mat2(cs,sn,-sn,cs)*q.yz; c=rgb*q;
  }
  if(u_hasCurves>0.5){
    vec3 cc=clamp(c,0.,1.);
    float s=255./256.; float b=0.5/256.;
    vec3 r=vec3(texture(u_curves,vec2(cc.r*s+b,0.5)).r,texture(u_curves,vec2(cc.g*s+b,0.5)).g,texture(u_curves,vec2(cc.b*s+b,0.5)).b);
    r=vec3(texture(u_curves,vec2(r.r*s+b,0.5)).a,texture(u_curves,vec2(r.g*s+b,0.5)).a,texture(u_curves,vec2(r.b*s+b,0.5)).a);
    c=r+max(c-1.,0.);
  }
  if(u_lutSize>0.5){
    vec3 cc=clamp(c,0.,1.);
    vec3 lc=texture(u_lut,cc*(u_lutSize-1.)/u_lutSize+0.5/u_lutSize).rgb;
    c=mix(c,lc+max(c-1.,0.),u_lutMix);
  }
  if(u_qOn>0.5){
    vec3 hsv=rgb2hsv(clamp(c,0.,1.));
    float hd=abs(hsv.x*360.-u_q1.x); hd=min(hd,360.-hd);
    float soft=max(u_q1.z*0.01*u_q1.y,0.5);
    float m=(1.-smoothstep(u_q1.y,u_q1.y+soft,hd))*smoothstep(u_q1.w*0.01-0.02,u_q1.w*0.01+0.05,hsv.y);
    vec3 h2=hsv; h2.x=fract(hsv.x+u_q2.x/360.); h2.y=clamp(hsv.y*(1.+u_q2.y*0.01),0.,1.); h2.z=hsv.z*(1.+u_q2.z*0.01);
    c=mix(c,hsv2rgb(h2),m);
  }
  return c;
}
void main(){
  vec2 uv=v_uv;
  vec4 c=(u_blur>0.5)?blurred(uv,u_blur):fetch(uv);
  vec3 col=c.rgb; float a=c.a;
  if(u_keyOn>0.5){
    vec2 cc=vec2(dot(col,vec3(-0.169,-0.331,0.5)),dot(col,vec3(0.5,-0.419,-0.081)));
    vec2 kc=vec2(dot(u_keyColor,vec3(-0.169,-0.331,0.5)),dot(u_keyColor,vec3(0.5,-0.419,-0.081)));
    float d=distance(cc,kc);
    float tol=u_keyP.x*0.012; float soft=u_keyP.y*0.01+0.0001;
    a*=smoothstep(tol,tol+soft,d);
    col=mix(col,vec3(luma(col)),(1.-smoothstep(tol,tol+soft+0.25,d))*u_keyP.z*0.01);
  }
  if(u_sharpen>0.0){
    vec3 n=(tx(uv+vec2(u_texel.x,0.)).rgb+tx(uv-vec2(u_texel.x,0.)).rgb+tx(uv+vec2(0.,u_texel.y)).rgb+tx(uv-vec2(0.,u_texel.y)).rgb)*0.25;
    col+=(col-n)*u_sharpen*1.5;
  }
  if(u_glow>0.0){
    vec4 g=blurred(uv,u_glowR);
    col+=pow(g.rgb,vec3(2.))*u_glow*0.02*1.5;
  }
  col=grade(col);
  if(u_post>1.5){ col=floor(col*u_post+0.5)/u_post; }
  if(u_inv>0.0) col=mix(col,1.-col,u_inv);
  if(u_vig>0.0){ float d=distance(uv,vec2(0.5))*1.41; col*=1.-u_vig*smoothstep(0.35,1.,d); }
  if(u_grain>0.0){ float n=hash(uv*vec2(1731.,911.)+fract(u_time)*13.)-0.5; col+=n*u_grain*0.35; }
  // crop
  if(uv.x<u_crop.x||uv.x>1.-u_crop.y||uv.y>1.-u_crop.z||uv.y<u_crop.w) a=0.;
  // mask
  if(u_maskShape>0.5){
    vec2 p=uv-u_mask.xy; p.y=-p.y;
    float r=radians(u_maskP.y); float cs=cos(r),sn=sin(r);
    p=vec2(cs*p.x+sn*p.y,-sn*p.x+cs*p.y);
    vec2 half_=max(u_mask.zw,vec2(0.001));
    float f=max(u_maskP.x,0.0005);
    float sd;
    if(u_maskShape<1.5){ vec2 q=abs(p)-half_; sd=max(q.x,q.y); }
    else { sd=(length(p/half_)-1.)*min(half_.x,half_.y); }
    float m=1.-smoothstep(-f,f,sd);
    if(u_maskP.z>0.5) m=1.-m;
    a*=m;
  }
  a*=u_opacity;
  o=vec4(max(col,vec3(0.))*a,a);
}`;

export const BLEND_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_dst;
uniform sampler2D u_src;
uniform int u_mode;
vec3 bl(vec3 b,vec3 s,int m){
  if(m==1) return b*s;
  if(m==2) return b+s-b*s;
  if(m==3) return mix(2.*b*s,1.-2.*(1.-b)*(1.-s),step(0.5,b));
  if(m==4) return b+s;
  if(m==5) return abs(b-s);
  if(m==6) return max(b,s);
  if(m==7) return min(b,s);
  if(m==8){ vec3 d=mix(((16.*b-12.)*b+4.)*b,sqrt(b),step(0.25,b)); return mix(b-(1.-2.*s)*b*(1.-b),b+(2.*s-1.)*(d-b),step(0.5,s)); }
  if(m==9) return mix(2.*b*s,1.-2.*(1.-b)*(1.-s),step(0.5,s));
  if(m==10) return min(b/max(1.-s,0.001),vec3(8.));
  if(m==11) return 1.-min((1.-b)/max(s,0.001),vec3(8.));
  if(m==12) return b+s-2.*b*s;
  if(m==13) return max(b-s,0.);
  return s;
}
void main(){
  vec4 d=texture(u_dst,v_uv); vec4 s=texture(u_src,v_uv);
  float as=s.a; float ab=d.a;
  vec3 Cs=as>0.0001?s.rgb/as:vec3(0.);
  vec3 Cb=ab>0.0001?d.rgb/ab:vec3(0.);
  vec3 B=u_mode==0?Cs:clamp(bl(clamp(Cb,0.,8.),Cs,u_mode),0.,8.);
  vec3 co=as*(1.-ab)*Cs+as*ab*B+(1.-as)*ab*Cb;
  float ao=as+ab*(1.-as);
  o=vec4(co,ao);
}`;

export const TRANS_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_a;
uniform sampler2D u_b;
uniform float u_p;
uniform int u_type;
uniform float u_aspect;
uniform vec2 u_texel;
vec4 A(vec2 uv){ return texture(u_a,uv); }
vec4 B(vec2 uv){ return texture(u_b,uv); }
vec4 blurA(vec2 uv,float r){ vec4 s=vec4(0.); for(int i=0;i<16;i++){ float fi=float(i); float rr=sqrt((fi+0.5)/16.); float a=fi*2.39996; s+=A(uv+vec2(cos(a),sin(a))*rr*r*u_texel);} return s/16.; }
vec4 blurB(vec2 uv,float r){ vec4 s=vec4(0.); for(int i=0;i<16;i++){ float fi=float(i); float rr=sqrt((fi+0.5)/16.); float a=fi*2.39996; s+=B(uv+vec2(cos(a),sin(a))*rr*r*u_texel);} return s/16.; }
void main(){
  vec2 uv=v_uv; float p=u_p; vec4 r;
  float PI=3.14159265;
  if(u_type==0){ r=mix(A(uv),B(uv),p); }
  else if(u_type==1){ vec4 a=A(uv),b=B(uv); r=p<0.5?vec4(a.rgb*(1.-2.*p),a.a):vec4(b.rgb*(2.*p-1.),b.a); }
  else if(u_type==2){ vec4 a=A(uv),b=B(uv); r=p<0.5?vec4(mix(a.rgb,vec3(a.a),2.*p),a.a):vec4(mix(vec3(b.a),b.rgb,2.*p-1.),b.a); }
  else if(u_type>=3&&u_type<=6){
    float e=u_type==3?uv.x:u_type==4?1.-uv.x:u_type==5?uv.y:1.-uv.y;
    float edge=p*1.06-0.03;
    float m=1.-smoothstep(edge-0.015,edge+0.015,e);
    r=mix(A(uv),B(uv),m);
  }
  else if(u_type==7){ vec2 bu=uv+vec2(1.-p,0.); vec4 b=bu.x<=1.?B(bu):vec4(0.); vec4 a=A(uv); r=b+a*(1.-b.a); }
  else if(u_type==8){ r=uv.x<1.-p?A(uv+vec2(p,0.)):B(uv-vec2(1.-p,0.)); }
  else if(u_type==9){ vec2 c=vec2(0.5); vec4 a=A((uv-c)/(1.+p*0.6)+c); vec4 b=B((uv-c)/(1.6-p*0.6)+c); r=mix(a,b,smoothstep(0.,1.,p)); }
  else if(u_type==10){ vec2 d=uv-0.5; float ang=(atan(d.x,-d.y)+PI)/(2.*PI); r=mix(A(uv),B(uv),smoothstep(p-0.004,p+0.004,ang)>0.5?0.:1.); }
  else if(u_type==11){ vec2 q=(uv-0.5)*vec2(u_aspect,1.); float d=length(q)/(length(vec2(u_aspect,1.))*0.5); float m=1.-smoothstep(p*1.05-0.02,p*1.05+0.01,d); r=mix(A(uv),B(uv),m); }
  else if(u_type==12){ float k=sin(p*PI)*40.; r=mix(blurA(uv,k),blurB(uv,k),smoothstep(0.2,0.8,p)); }
  else if(u_type==13){ float k=mix(2.,60.,sin(p*PI)); vec2 g=k*u_texel; vec2 q=(floor(uv/g)+0.5)*g; r=mix(A(q),B(q),p); }
  else { float k=sin(p*PI); vec2 d=vec2(k*0.04,0.); float bandr=step(0.5,fract(sin(floor(uv.y*20.+p*30.)*91.7)*43758.5)); vec2 u2=uv+vec2((bandr-0.5)*0.1*k,0.);
    vec4 a=vec4(A(u2+d).r,A(u2).g,A(u2-d).b,A(u2).a); vec4 b=vec4(B(u2+d).r,B(u2).g,B(u2-d).b,B(u2).a); r=mix(a,b,smoothstep(0.35,0.65,p)); }
  o=r;
}`;

export const OUT_FS = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_src;
uniform int u_tm;
uniform float u_zebra;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
void main(){
  vec4 c=texture(u_src,v_uv);
  vec2 g=floor(gl_FragCoord.xy/10.);
  float chk=mod(g.x+g.y,2.);
  vec3 bg=mix(vec3(0.0),vec3(0.0),chk);
  vec3 rgb=c.rgb+(1.-c.a)*bg;
  if(u_tm==1) rgb=aces(rgb*0.85);
  else if(u_tm==2) rgb=rgb*(1.+rgb/9.)/(1.+rgb);
  else if(u_tm==3) rgb=aces(rgb*1.1);
  if(u_zebra>0.5&&max(rgb.r,max(rgb.g,rgb.b))>0.97){
    float s=step(0.5,fract((gl_FragCoord.x+gl_FragCoord.y)/14.));
    rgb=mix(rgb,vec3(1.,0.1,0.1),0.6*s);
  }
  o=vec4(clamp(rgb,0.,1.),1.);
}`;
