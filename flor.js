// La flor del logo de Mantra en 3D: ocho pétalos traslúcidos que se multiplican entre sí,
// igual que en el logo. WebGL2 directo, sin librerías. Un solo dibujo por cuadro.
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 a;            // u: base a punta (0..1) · v: borde a borde (-1..1)
uniform vec2 uVista, uCentro;            // px del lienzo
uniform float uRadio, uGiro, uAbre, uCurva, uT, uSepara, uFoco, uSolo;
uniform vec2 uInclina;
uniform vec3 uColor[4];
out vec2 vA; out vec3 vN, vP; flat out vec3 vC, vC2; flat out float vF, vI;
float ancho(float u){ float s=pow(u,1.12)-.5; const float h=.226, R=(.25+h*h)/(2.*h); return max(sqrt(max(R*R-s*s,0.))-(R-h),0.); }
vec3 hoja(float u,float v,float abre,float curva,float fase){
  float r,z;
  if(abs(curva)<.001){ r=u*cos(abre); z=u*sin(abre); }
  else { r=(sin(abre+curva*u)-sin(abre))/curva; z=(cos(abre)-cos(abre+curva*u))/curva; }
  float w=ancho(u);
  z+=w*v*v*mix(.2,.55,uSolo)+sin(u*5.+fase+uT*.9)*.012*u+v*w*sin(uT*.6+fase)*.1;
  return vec3(r,w*v,z);
}
void main(){
  int i=gl_InstanceID; float fi=float(i), ang=fi*.78539816;
  float fase=fi*1.7, foco=0.;
  // cuánto apunta este pétalo hacia uFoco (0 derecha, 1.57 abajo)
  float d=mod(ang+uGiro-uFoco+3.14159265,6.2831853)-3.14159265; foco=exp(-d*d*9.)*uSolo;
  float abre=uAbre+sin(uT*.8+fase*.9)*.045, curva=uCurva+sin(uT*.55+fase)*.05;
  abre=mix(abre,.0,foco*.7);
  float e=.004; vec3 p=hoja(a.x,a.y,abre,curva,fase);
  vec3 tu=hoja(a.x+e,a.y,abre,curva,fase)-p, tv=hoja(a.x,a.y+.02,abre,curva,fase)-p;
  if(ancho(a.x)<.004) tv=vec3(0.,1.,0.);
  vec3 n=normalize(cross(tu,tv));
  p.x+=uSepara*(1.+.35*sin(fase*2.3)); p.z+=uSepara*.5*sin(fase*3.1);
  float g=ang+uGiro+uSepara*.25*sin(fase); mat2 G=mat2(cos(g),sin(g),-sin(g),cos(g));
  p.xy=G*p.xy; n.xy=G*n.xy;
  float cx=cos(uInclina.x),sx=sin(uInclina.x),cy=cos(uInclina.y),sy=sin(uInclina.y);
  mat3 M=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx);
  p=M*p; n=M*n;
  float w=1.-p.z*.32;
  vec2 c=(uCentro/uVista*2.-1.)*vec2(1.,-1.);
  vec2 q=p.xy*uRadio/uVista*2.*vec2(1.,-1.);
  gl_Position=vec4(c*w+q,0.,w);
  vA=a; vN=n; vP=p; vC=uColor[i%4]; vC2=uColor[(i+1)%4]; vF=mix(1.,foco,uSolo); vI=fase;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vA; in vec3 vN, vP; flat in vec3 vC, vC2; flat in float vF, vI;
uniform float uFuerza, uFondo, uT, uSolo; out vec4 o;
void main(){
  float borde=1.-abs(vA.y), fw=fwidth(vA.y);
  float al=clamp(borde/max(fw,1e-4),0.,1.);
  vec3 n=normalize(vN); n*=sign(n.z+1e-5);
  float canto=1.-n.z;
  // luz que atraviesa: se aclara hacia la fuente, se carga de color de costado
  float luz=dot(n,normalize(vec3(-.45,-.6,.66)));
  float nervio=exp(-vA.y*vA.y*900.)*(1.-vA.x)*.5;
  float venas=sin((abs(vA.y)*9.-vA.x*15.)*3.)*.5+.5; venas=pow(venas,6.)*.1*(1.-abs(vA.y))*smoothstep(0.,.3,vA.x);
  float filo=exp(-borde*borde*260.);
  vec3 c=mix(vC,vC2,clamp(canto*mix(.9,.25,uSolo)+.12*sin(vA.x*4.+uT*.35+vI),0.,.55));
  float carga=1.+canto*mix(1.5,1.1,uSolo)+nervio*.5+venas+filo*.4+(1.-vA.x)*.12;
  c=pow(c,vec3(carga));
  float brillo=pow(max(luz,0.),18.)*.62+smoothstep(.6,1.,luz)*.1;
  c=mix(c,vec3(1.),clamp(brillo,0.,.75));
  // de cerca: luz que recorre el pétalo y deja el centro claro para leer
  float pasa=exp(-pow((vA.x-.62-.1*sin(uT*.4))*2.1-vA.y*.35,2.)*1.6)*(1.-vA.y*vA.y*.75);
  c=mix(c,vec3(1.),uSolo*vF*(.16+.36*pasa));
  c=mix(vec3(1.),c,al*uFuerza*mix(uFondo,1.,vF));
  o=vec4(c,1.);
}`;
export function crearFlor(lienzo, colores) {
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(prog, h);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  const NU = 72, NV = 14, v = [], ix = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) v.push(i / NU, j / NV * 2 - 1);
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const k = i * (NV + 1) + j; ix.push(k, k + 1, k + NV + 1, k + 1, k + NV + 2, k + NV + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
  const U = {}; for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(prog, i).name; U[x.replace('[0]', '')] = gl.getUniformLocation(prog, x); }
  gl.uniform3fv(U.uColor, colores.flatMap(h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255)));

  // 4K como mínimo en computadora; en celular, la resolución nativa.
  // Si el equipo no sostiene 60 cuadros por segundo, baja de a un paso.
  let W = 1, H = 1, baja = 1, previo = 0, suma = 0, cuadros = 0, t0 = performance.now();
  const nitidez = () => { const n = devicePixelRatio || 1, meta = W < 820 ? Math.min(n, 3) : Math.min(Math.max(n, 3840 / W, 2160 / H), 4); return Math.max(Math.min(1, meta), meta * baja); };
  const talla = () => { const k = nitidez(), w = Math.round(W * k), h = Math.round(H * k); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; gl.viewport(0, 0, w, h); } };
  return {
    medir(w, h) { W = w; H = h; talla(); },
    vigilar(t) {
      const d = t - previo; previo = t; if (t - t0 < 2600 || d > 120) { suma = cuadros = 0; return; }
      suma += d; if (++cuadros < 50) return;
      if (suma / cuadros > 19 && baja > .3) { baja *= .8; talla(); } suma = cuadros = 0;
    },
    pintar(e, t) {
      gl.clearColor(e.papel[0], e.papel[1], e.papel[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      if (e.fuerza < .004) return;
      gl.uniform2f(U.uVista, W, H); gl.uniform2f(U.uCentro, e.x, e.y); gl.uniform1f(U.uRadio, e.r);
      for (const [k, x] of [['uGiro', e.giro], ['uAbre', e.abre], ['uCurva', e.curva], ['uSepara', e.separa], ['uFoco', e.foco], ['uSolo', e.solo], ['uFuerza', e.fuerza], ['uFondo', e.fondo], ['uT', t / 1000]]) gl.uniform1f(U[k], x);
      gl.uniform2f(U.uInclina, e.ix, e.iy);
      gl.drawElementsInstanced(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0, 8);
    },
    info: () => ({ ancho: lienzo.width, alto: lienzo.height, baja })
  };
}
