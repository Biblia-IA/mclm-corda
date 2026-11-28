// Corda em tempo real: cada fibra é uma fita calculada na GPU (WebGL2, sem biblioteca).
// Hierarquia: cabo → 3 cordas → 3 pernas → fios → fibras. Nada é malha pronta, por isso
// a corda desfia, trança e abre de verdade, e cada celular conectado vira uma fibra acesa.
window.Corda = (function () {
  const FIBRA_VS = `#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec3 uCam; uniform vec2 uRes; uniform float uT, uProj;
uniform vec2 uWin; uniform int uSegs; uniform float uCord, uKind, uWidth, uMinPx;
uniform float uFront, uZip, uSpread, uTaut, uYEnd, uOpen, uOpenY, uHollow;
uniform vec3 uFray, uBright, uGlow, uTintAmt; uniform float uCore;
uniform vec3 uTint0, uTint1, uTint2;
uniform highp sampler2D uCrowd;
out vec3 vT, vN, vCol, vEm; out float vOcc, vSide, vZ;
const float R1=.245, RS=.205, RY=.034, W1=3.0, W2=8.5, W0=1.05, RB=.50;
float h(float x){return fract(sin(x*127.1+311.7)*43758.5453);}
vec2 eixo(float y,float c){
  float b=smoothstep(uFront-uZip,uFront+uZip,y);
  float a=W0*y+c*2.0944;
  float o=uOpen*exp(-pow((y-uOpenY)/1.25,2.));
  vec2 casa=vec2((c-1.)*uSpread,0.);
  vec2 hel=RB*(1.+o*1.55)*vec2(cos(a),sin(a));
  vec2 p=mix(casa,hel,b);
  float solta=(1.-uTaut)*clamp((14.-y)/16.,0.,1.);
  p.x+=sin(uT*.55+c*2.1+y*.22)*.05*solta; p.y+=cos(uT*.41+c*1.3+y*.18)*.05*solta;
  return p;
}
vec3 pos(float y,float id,out float occ){
  float c=uCord; occ=1.;
  if(uKind>2.5){ // celular: fibra acesa correndo por fora da corda
    c=mod(id,3.);
    vec2 e=eixo(y,c);
    float a=W1*y+h(id*.77)*6.283;
    float r=(R1+RS*1.04)+.012*sin(y*9.+id);
    return vec3(e.x+r*cos(a),y,e.y+r*sin(a));
  }
  if(uKind>1.5){ // núcleo: só aparece quando o cabo abre
    float u=h(id*.31),v=h(id*.53);
    float r=.2*sqrt(u)*(1.+.22*sin(y*3.+v*6.283)); float a=v*6.283+y*(1.4+u);
    return vec3(r*cos(a),y,r*sin(a));
  }
  vec2 e=eixo(y,c);
  float k=mod(id,3.);
  float th1=W1*y+k*2.0944+c*1.1;
  vec2 perna=R1*vec2(cos(th1),sin(th1));
  if(uKind>.5){ return vec3(e.x+perna.x,y,e.y+perna.y); } // miolo escuro da perna
  float a=floor(id/3.);
  float fio=mod(a,18.);
  float u1=h(a*.731+c*3.),u2=h(a*1.37+c),u3=h(a*2.11+7.);
  float ry=RS*(fio<4.?.48:.86+.06*h(fio));
  float th2=-W2*y+fio*(fio<4.?1.57:.4488);
  vec2 cf=ry*vec2(cos(th2),sin(th2));
  float rf=RY*sqrt(u1), th3=u2*6.283+y*(u3-.5)*10.;
  vec2 fb=rf*vec2(cos(th3),sin(th3));
  vec2 off=perna+cf+fb;
  vec2 dir=normalize(off+1e-4);
  float fz=step(.90,u3)*pow(max(0.,sin(y*(5.+u1*11.)+u2*40.)),9.)*(.025+.085*u1);
  off+=dir*fz;
  float cdx=c<.5?uFray.x:(c<1.5?uFray.y:uFray.z);
  float pontaT=smoothstep(uYEnd+.75,uYEnd,y);
  float rasgo=cdx*(.55+.45*sin(y*.7+a*.01))*(.35+.65*u3);
  float F=max(pontaT*pontaT,rasgo);
  off*=1.+F*(.12+.55*u3);
  off+=F*F*.14*vec2(sin(y*5.+u2*40.),cos(y*4.+u1*40.));
  occ=smoothstep(.42,.97,length(perna+cf)/(R1+RS))*mix(.55,1.,sqrt(u1));
  occ=mix(occ,1.,F*.6);
  return vec3(e.x+off.x,y,e.y+off.y);
}
void main(){
  int v=gl_VertexID, seg=v/2; float side=float(v&1)*2.-1.;
  float t=float(seg)/float(uSegs-1);
  float id=float(gl_InstanceID);
  float y=mix(uWin.x,uWin.y,t), dy=(uWin.x-uWin.y)/float(uSegs-1);
  vec4 cr=vec4(0.);
  if(uKind>2.5){ cr=texelFetch(uCrowd,ivec2(gl_InstanceID,0),0); y=max(y,mix(14.,uYEnd,cr.g)); }
  if(uKind<.5){ y=max(y,uYEnd-h(id*.7)*.3); }
  float o0,o1; vec3 p=pos(y,id,o0); vec3 q=pos(y-dy*.5,id,o1);
  vec4 c0=uVP*vec4(p,1.), c1=uVP*vec4(q,1.);
  vec2 d=(c1.xy/c1.w-c0.xy/c0.w)*uRes; float l=length(d); d=l>1e-5?d/l:vec2(0.,1.);
  vec2 n=vec2(-d.y,d.x);
  float wW=uWidth;
  float px=max(wW*uProj*uRes.y/c0.w,uMinPx);
  c0.xy+=n*side*px/uRes*c0.w;
  gl_Position=c0;
  vT=normalize(p-q+1e-5); vSide=side; vOcc=o0;
  vec2 ax=uKind>1.5?vec2(0.):eixo(y,uKind>2.5?mod(id,3.):uCord);
  vN=normalize(vec3(p.x-ax.x,.001,p.z-ax.y));
  vZ=c0.w;
  float cc=uKind>2.5?mod(id,3.):uCord;
  vec3 tint=cc<.5?uTint0:(cc<1.5?uTint1:uTint2);
  float ta=cc<.5?uTintAmt.x:(cc<1.5?uTintAmt.y:uTintAmt.z);
  float br=cc<.5?uBright.x:(cc<1.5?uBright.y:uBright.z);
  float gl=cc<.5?uGlow.x:(cc<1.5?uGlow.y:uGlow.z);
  float var=h(id*.91);
  vec3 base=mix(vec3(.30,.155,.045),vec3(.66,.40,.15),var*var);
  vCol=mix(base,base*tint*1.5,ta)*br;
  vEm=tint*gl*.05*smoothstep(.5,1.,var);
  if(uKind>.5&&uKind<1.5){ vCol=vec3(.035,.022,.012)*br; vEm=vec3(0.); }
  if(uKind>1.5&&uKind<2.5){ vCol=vec3(0.); float q=1.-h(id*.31); q*=q; vEm=mix(vec3(.95,.34,.08),vec3(1.,.84,.58),q)*uCore*(.5+3.8*q)*(.78+.22*sin(y*2.-uT*2.+id)); }
  if(uKind>2.5){ vCol=vec3(.05); vEm=mix(vec3(1.,.62,.24),vec3(.42,.75,1.),cr.b)*cr.r*2.1; if(cr.g<=.001) gl_Position=vec4(9.); }
}`;

  const FIBRA_FS = `#version 300 es
precision highp float;
in vec3 vT,vN,vCol,vEm; in float vOcc,vSide,vZ;
uniform vec3 uCam, uPosL; uniform float uFocus, uAper, uKind, uExpo;
out vec4 o;
void main(){
  vec3 T=normalize(vT), L1=normalize(vec3(-.55,.62,.7)), L2=normalize(vec3(.8,.1,-.55));
  vec3 V=normalize(vec3(0.,0.,1.));
  float d1=sqrt(max(0.,1.-pow(dot(T,L1),2.)));
  vec3 H=normalize(L1+V);
  float sp=pow(sqrt(max(0.,1.-pow(dot(T,H),2.))),70.);
  float nl=clamp(dot(vN,L1)*.62+.42,0.,1.);
  float rim=pow(clamp(dot(vN,L2),0.,1.),2.);
  vec3 c=vCol*(.015+1.35*nl*nl*(.45+.55*d1)*vOcc*vOcc)+vCol*vec3(.45,.6,1.)*rim*.28*vOcc+vec3(1.,.8,.52)*sp*.09*vOcc*nl*length(vCol);
  if(uKind>.5&&uKind<1.5){ c=vCol*(1.-vSide*vSide*.7); }
  c+=vEm;
  o=vec4(c*uExpo,clamp(abs(vZ-uFocus)/uFocus*uAper,0.,1.));
}`;

  const FULL_VS = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

  const FUNDO_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float uT,uShaft,uAsp; uniform vec3 uShaftC;
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1,0)),f.x),mix(n(i+vec2(0,1)),n(i+1.),f.x),f.y);}
void main(){
  vec2 p=vec2((uv.x-.5)*uAsp,uv.y);
  float cone=smoothstep(.95+.55*(1.-uv.y),.0,abs(p.x))*pow(uv.y,1.15);
  float fum=vn(p*2.2+vec2(uT*.03,-uT*.05))*.6+vn(p*5.+vec2(-uT*.04,-uT*.02))*.4;
  vec3 c=uShaftC*cone*(.55+.75*fum)*uShaft*.032+vec3(.0016,.0012,.001);
  o=vec4(c,1.);
}`;

  const PO_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uT,uPxK; out float a;
float h(float x){return fract(sin(x*127.1+311.7)*43758.5453);}
void main(){ float i=float(gl_VertexID);
  vec3 p=vec3(h(i)*14.-7.,h(i+.3)*18.-4.,h(i+.6)*12.-5.);
  p.x+=sin(uT*.09+i)*.5; p.y+=mod(uT*.05*(.4+h(i+.9)),3.)-1.5; p.z+=cos(uT*.07+i*.5)*.5;
  vec4 c=uVP*vec4(p,1.); gl_Position=c;
  gl_PointSize=clamp((1.2+h(i+.2)*3.2)*uPxK/c.w,1.,16.);
  a=(.2+.8*h(i+.4))*(.6+.4*sin(uT*.8+i*3.));
}`;
  const PO_FS = `#version 300 es
precision highp float; in float a; out vec4 o; uniform vec3 uDust;
void main(){ float d=length(gl_PointCoord-.5); o=vec4(uDust*a*smoothstep(.5,.0,d)*.55,1.); }`;

  const BLOOM_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 d; uniform float thr;
void main(){ vec3 c=vec3(0.); float w[5]=float[5](.227,.194,.121,.054,.016);
  c=texture(t,uv).rgb*w[0];
  for(int i=1;i<5;i++){ c+=texture(t,uv+d*float(i)).rgb*w[i]; c+=texture(t,uv-d*float(i)).rgb*w[i]; }
  if(thr>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(thr,thr*2.2,l); }
  o=vec4(c,1.); }`;

  const FINAL_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D tA,tB,tD; uniform float uT,uBloom,uVin,uFade; uniform vec2 uRes;
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec4 a=texture(tA,uv);
  vec3 dof=texture(tD,uv).rgb;
  float coc=smoothstep(.02,.55,a.a);
  vec3 c=mix(a.rgb,dof,coc);
  c+=texture(tB,uv).rgb*uBloom;
  c=aces(c*1.15);
  c=pow(c,vec3(1./2.2));
  vec2 q=uv-.5; c*=1.-dot(q,q)*uVin;
  c+=(n(uv*uRes+fract(uT)*91.)-.5)*.022;
  o=vec4(c*uFade,1.);
}`;

  function comp(gl, tipo, src) {
    const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function prog(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, comp(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, comp(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  function persp(fov, asp, n, f) {
    const t = 1 / Math.tan(fov / 2), m = new Float32Array(16);
    m[0] = t / asp; m[5] = t; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m;
  }
  function look(e, c, roll) {
    roll = roll || 0;
    const z = norm(sub(e, c)), x = norm(cross([-Math.sin(roll), Math.cos(roll), 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function mul(a, b) {
    const m = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; m[c * 4 + r] = s; }
    return m;
  }

  function criar(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) throw new Error('Este navegador não tem WebGL2');
    const fl = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    const IF = fl ? gl.RGBA16F : gl.RGBA8, TIPO = fl ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const P = { fib: prog(gl, FIBRA_VS, FIBRA_FS), fundo: prog(gl, FULL_VS, FUNDO_FS), po: prog(gl, PO_VS, PO_FS), blur: prog(gl, FULL_VS, BLOOM_FS), fin: prog(gl, FULL_VS, FINAL_FS) };
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);

    const crowdTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, crowdTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const crowd = new Uint8Array(256 * 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, crowd);

    let RT = null, W = 0, H = 0;
    function tex(w, h) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, IF, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w, h };
    }
    function liberar() {
      if (!RT) return;
      gl.deleteRenderbuffer(RT.msC); gl.deleteRenderbuffer(RT.msZ); gl.deleteFramebuffer(RT.ms);
      [RT.a, RT.b1, RT.b2, RT.d1, RT.d2].forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); });
    }
    function ajustar(w, h) {
      if (w === W && h === H) return; W = w; H = h; liberar();
      canvas.width = w; canvas.height = h;
      const ms = gl.createFramebuffer(), msC = gl.createRenderbuffer(), msZ = gl.createRenderbuffer();
      const am = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      gl.bindRenderbuffer(gl.RENDERBUFFER, msC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, am, IF, w, h);
      gl.bindRenderbuffer(gl.RENDERBUFFER, msZ); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, am, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msC);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msZ);
      const q = 2, bw = Math.max(2, w >> q), bh = Math.max(2, h >> q);
      RT = { ms, msC, msZ, a: tex(w, h), b1: tex(bw, bh), b2: tex(bw, bh), d1: tex(bw, bh), d2: tex(bw, bh) };
    }
    function blur(src, dst, dx, dy, thr) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h);
      gl.useProgram(P.blur.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform1i(P.blur.u.t, 0); gl.uniform2f(P.blur.u.d, dx, dy); gl.uniform1f(P.blur.u.thr, thr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    let lod = 1;
    function desenhar(S, T) {
      gl.bindVertexArray(vao);
      const asp = W / H, fov = S.fov * Math.PI / 180;
      const eye = S.cam, alvo = S.alvo;
      const V = look(eye, alvo, S.roll || 0), Pm = persp(fov, asp, .1, 80), VP = mul(Pm, V);
      const dist = Math.hypot(eye[0] - alvo[0], eye[1] - alvo[1], eye[2] - alvo[2]);
      const meia = dist * Math.tan(fov / 2) * 1.5 * Math.max(1, Math.abs(Math.sin(S.roll || 0)) * asp + Math.abs(Math.cos(S.roll || 0)));
      const top = Math.min(16, alvo[1] + meia), bot = Math.max(S.yEnd - .45, alvo[1] - meia);
      gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms); gl.viewport(0, 0, W, H);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(P.fundo.p);
      gl.uniform1f(P.fundo.u.uT, T); gl.uniform1f(P.fundo.u.uShaft, S.shaft); gl.uniform1f(P.fundo.u.uAsp, asp); gl.uniform3fv(P.fundo.u.uShaftC, S.shaftC);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);

      gl.useProgram(P.fib.p); const u = P.fib.u;
      gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uCam, eye); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uT, T);
      gl.uniform1f(u.uProj, .5 / Math.tan(fov / 2) * 1.0); gl.uniform2f(u.uWin, top, bot);
      gl.uniform1f(u.uFront, S.front); gl.uniform1f(u.uZip, S.zip); gl.uniform1f(u.uSpread, S.spread); gl.uniform1f(u.uTaut, S.taut);
      gl.uniform1f(u.uYEnd, S.yEnd); gl.uniform1f(u.uOpen, S.open); gl.uniform1f(u.uOpenY, S.openY); gl.uniform1f(u.uCore, S.core);
      gl.uniform3fv(u.uFray, S.fray); gl.uniform3fv(u.uBright, S.bright); gl.uniform3fv(u.uGlow, S.glow); gl.uniform3fv(u.uTintAmt, S.tintAmt);
      gl.uniform3f(u.uTint0, .5, .68, 1.); gl.uniform3f(u.uTint1, 1., .68, .32); gl.uniform3f(u.uTint2, 1., .93, .72);
      gl.uniform1f(u.uFocus, S.focus); gl.uniform1f(u.uAper, S.aper); gl.uniform1f(u.uExpo, S.expo);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, crowdTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, crowd);
      gl.uniform1i(u.uCrowd, 1);

      const perto = dist < 5.5, segs = Math.round((perto ? 120 : 80) * (.6 + .4 * lod));
      const nf = Math.round((perto ? 4400 : 1500) * lod);
      gl.uniform1i(u.uSegs, segs);
      const passo = (kind, cord, w, min, n, sg) => {
        gl.uniform1f(u.uKind, kind); gl.uniform1f(u.uCord, cord); gl.uniform1f(u.uWidth, w); gl.uniform1f(u.uMinPx, min);
        gl.uniform1i(u.uSegs, sg); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, sg * 2, n);
      };
      const cx = c => (c - 1) * S.spread * (1 - S.braidAmt);
      for (let c = 0; c < 3; c++) {
        if (S.bright[c] < .004) continue;
        const dx = Math.abs(cx(c) - alvo[0]); if (S.braidAmt < .02 && dist < 7 && dx > meia * 1.2 * asp / 1.0) continue;
        passo(1, c, .375, 1.2, 3, 110);
        passo(0, c, perto ? .0052 : .012, H / 1080 * (perto ? 1.1 : 1.5), nf, segs);
      }
      if (S.core > .01) passo(2, 0, .009, H / 1080 * 1.4, 900, 90);
      if (S.fones > .001) passo(3, 0, .0042, H / 1080 * 1.5, 256, 120);

      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(true, true, true, false);
      gl.useProgram(P.po.p);
      gl.uniformMatrix4fv(P.po.u.uVP, false, VP); gl.uniform1f(P.po.u.uT, T); gl.uniform1f(P.po.u.uPxK, H / 180); gl.uniform3fv(P.po.u.uDust, S.dust);
      gl.drawArrays(gl.POINTS, 0, 340);
      gl.disable(gl.BLEND); gl.colorMask(true, true, true, true);

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.a.f);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);

      const bw = RT.b1.w, bh = RT.b1.h;
      blur(RT.a, RT.d1, 1.2 / bw, 0, 0); blur(RT.d1, RT.d2, 0, 1.2 / bh, 0);
      blur(RT.a, RT.b1, 2 / bw, 0, .9); blur(RT.b1, RT.b2, 0, 2 / bh, 0);
      blur(RT.b2, RT.b1, 3.5 / bw, 0, 0); blur(RT.b1, RT.b2, 0, 3.5 / bh, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.useProgram(P.fin.p); const f = P.fin.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, RT.a.t); gl.uniform1i(f.tA, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, RT.b2.t); gl.uniform1i(f.tB, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, RT.d2.t); gl.uniform1i(f.tD, 2);
      gl.uniform1f(f.uT, T); gl.uniform1f(f.uBloom, S.bloom); gl.uniform1f(f.uVin, 1.5); gl.uniform1f(f.uFade, S.fade); gl.uniform2f(f.uRes, W, H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { gl, desenhar, ajustar, crowd, setLod: v => { lod = v; }, info: () => { const d = gl.getExtension('WEBGL_debug_renderer_info'); return { gpu: d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?', hdr: !!fl }; } };
  }
  return { criar };
})();
