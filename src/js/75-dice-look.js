// ═══════════════════════════════════════════════════════════════════════
// DICE 3D, THE LOOK (27 Dec 2026)
// Draws the dice from block 23 on the graphics chip: rounded edges, engraved numbers, reflections, soft shadows and
// real materials. Block 23 still decides where every die is; if this can't run, its older drawing is used instead.
// window.DiceGL = { ok(), draw(scene), thumb(key), sets, setOf(key) }
// ═══════════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lin = c => c.map(x => Math.pow(Math.max(0, x) / 255, 2.2));
  // t: 0 resin, 1 metal, 2 gem, 3 stone, 4 starfield, 5 bone · a/b/c: main, second and vein colour · r: roughness
  const SETS = {
    red:      { name: 'Red',       t: 0, a: '#c4161c', b: '#b31218', c: '#c4161c', ink: '#ffffff', r: .14 },
    sheet:    { name: 'Match sheet', t: 0, r: .16 },
    crimson:  { name: 'Crimson',   t: 0, a: '#a3141f', b: '#3d0209', c: '#e8a33c', ink: '#ffe9c4', r: .14 },
    arcane:   { name: 'Arcane',    t: 0, a: '#6a35c9', b: '#160a4a', c: '#54d5ff', ink: '#f3ecff', r: .14 },
    ivory:    { name: 'Ivory',     t: 5, a: '#efe4c8', b: '#b79b6c', c: '#6b4d28', ink: '#2a1a0d', r: .38 },
    obsidian: { name: 'Obsidian',  t: 3, a: '#1b1924', b: '#07060c', c: '#a67c3a', ink: '#f0c878', r: .1 },
    gold:     { name: 'Gold',      t: 1, a: '#f2b544', b: '#a8641a', c: '#fff0c0', ink: '#2b1503', r: .24 },
    steel:    { name: 'Steel',     t: 1, a: '#c3cad4', b: '#6d7683', c: '#ffffff', ink: '#0e1116', r: .28 },
    ruby:     { name: 'Ruby',      t: 2, a: '#ff1f44', b: '#6b0014', c: '#ffffff', ink: '#ffeccc', r: .05 },
    sapphire: { name: 'Sapphire',  t: 2, a: '#2f74ff', b: '#051a6b', c: '#ffffff', ink: '#ffffff', r: .05 },
    emerald:  { name: 'Emerald',   t: 2, a: '#19d47c', b: '#00452a', c: '#ffffff', ink: '#fff3c9', r: .05 },
    jade:     { name: 'Jade',      t: 3, a: '#2a7a58', b: '#0c3d2e', c: '#8fd0ad', ink: '#fff2c4', r: .2 },
    marble:   { name: 'Marble',    t: 3, a: '#f1efec', b: '#c9c7ca', c: '#5a5964', ink: '#1a1a22', r: .16 },
    galaxy:   { name: 'Starfield', t: 4, a: '#12103a', b: '#7a2bd0', c: '#28b4e8', ink: '#ffffff', r: .08 }
  };
  function setOf(key) {
    const s = SETS[key] && key !== 'sheet' ? SETS[key] : null;
    if (s) return { key, t: s.t, r: s.r, a: lin(hex(s.a)), b: lin(hex(s.b)), c: lin(hex(s.c)), ink: lin(hex(s.ink)) };
    // match the sheet: its accent, with a deeper swirl of itself and dark or light numbers to suit
    const k = document.createElement('canvas').getContext('2d'); k.fillStyle = '#c2914c'; k.fillStyle = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '').trim() || '#c2914c';
    let v = k.fillStyle, acc = v[0] === '#' ? hex(v) : (v.match(/\d+(\.\d+)?/g) || [194, 145, 76]).slice(0, 3).map(Number);
    const lum = (0.299 * acc[0] + 0.587 * acc[1] + 0.114 * acc[2]) / 255, dark = lum > 0.52;
    return { key: 'sheet' + acc.join(), t: 0, r: .16, a: lin(acc), b: lin(acc.map(c => c * (dark ? .62 : .38))), c: lin(acc.map(c => c + (255 - c) * .6)), ink: dark ? [.008, .006, .004] : lin([255, 246, 226]) };
  }

  const TILT = 15 * Math.PI / 180, CT = Math.cos(TILT), ST = Math.sin(TILT);
  const L = (() => { const l = [-.42, -.5, 1], n = Math.hypot(...l); return l.map(x => x / n); })();
  const F = x => { const s = String(x); return s.includes('.') || s.includes('e') ? s : s + '.0'; };
  const VS_HEAD = `precision highp float;attribute vec3 aP,aN,aT;attribute vec3 aU;uniform vec4 uQ;uniform vec3 uO;uniform float uS,uM;uniform vec2 uR,uF;
vec3 rot(vec4 q,vec3 p){vec3 t=2.0*cross(q.yzw,p);return p+q.x*t+cross(q.yzw,t);}
vec3 fl(vec3 p){return vec3(p.x,p.y*${F(CT)}-p.z*${F(ST)},p.y*${F(ST)}+p.z*${F(CT)});}`;
  const VS = VS_HEAD + `varying vec3 vN,vP,vT,vW;varying vec3 vU;
void main(){vec3 w=rot(uQ,aP)*uS;vec3 a=fl(w)*uM,c=fl(uO);float f=1100.0/(1100.0-a.z);vec2 s=c.xy+uF+a.xy*f;
vN=rot(uQ,aN);vT=rot(uQ,aT);vP=aP;vW=w;vU=aU;float k=1.0/f;gl_Position=vec4((s.x/uR.x*2.0-1.0)*k,(1.0-s.y/uR.y*2.0)*k,-(c.z+a.z)/3000.0*k,k);}`;
  // shadows: the die flattened onto the table along the light
  const VS_SH = VS_HEAD + `varying float vA;void main(){vec3 w=rot(uQ,aP)*uS+uO;float h=max(0.0,w.z);vec2 g=w.xy-vec2(${F(L[0] / L[2])},${F(L[1] / L[2])})*h;vec2 s=vec2(g.x,g.y*${F(CT)})+uF;
vA=1.0/(1.0+max(0.0,uO.z-uS)/uS*0.55);gl_Position=vec4(s.x/uR.x*2.0-1.0,1.0-s.y/uR.y*2.0,0.0,1.0);}`;
  const FS_SH = `precision mediump float;varying float vA;uniform float uAl;void main(){gl_FragColor=vec4(0.0,0.0,0.0,vA*uAl);}`;
  const FS = `precision highp float;varying vec3 vN,vP,vT,vW;varying vec3 vU;uniform sampler2D uTx,uNo;uniform vec4 uQ;uniform int uNF;uniform vec3 uA,uB,uC,uI;uniform vec3 uFN[20];
uniform float uRo,uD,uTop,uGl,uAl,uSeed,uPx,uDim;uniform vec3 uCr;
vec3 rot(vec4 q,vec3 p){vec3 t=2.0*cross(q.yzw,p);return p+q.x*t+cross(q.yzw,t);}
vec3 inv(vec3 p){return rot(vec4(uQ.x,-uQ.yzw),p);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);vec2 g=texture2D(uNo,(i.xy+vec2(37.0,17.0)*i.z+f.xy+.5)/256.0).yx;return mix(g.x,g.y,f.z);}
float fb(vec3 p){float s=0.0,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.1;a*=.5;}return s;}
float bx(vec3 d,vec3 n,vec3 u,vec2 sz,float e){float k=dot(d,n);if(k<=0.0)return 0.0;vec3 r=cross(n,u);vec2 q=abs(vec2(dot(d,r),dot(d,u))/k)-sz;return (1.0-smoothstep(-e,e,q.x))*(1.0-smoothstep(-e,e,q.y));}
// a small photo studio: a big soft light above, a cool strip to one side, a warm one opposite, a dark floor
vec3 env(vec3 d,float r){float e=.05+r*.9;float up=d.z*.5+.5;vec3 c=mix(vec3(.05,.045,.045),vec3(.24,.25,.29),smoothstep(.1,1.0,up));c+=vec3(.42,.43,.47)*exp(-pow((d.z-.28)*3.2,2.0))*(.65+.35*dot(normalize(d.xy+1e-4),vec2(-.6,-.8)));
c+=vec3(3.6,3.45,3.2)*bx(d,normalize(vec3(-.42,-.5,1.0)),normalize(vec3(.9,-.3,.2)),vec2(.5,.34),e)/(1.0+r*2.2);
c+=vec3(.7,1.0,1.6)*bx(d,normalize(vec3(1.0,.15,.35)),vec3(0,0,1),vec2(.16,.8),e)/(1.0+r*1.6);
c+=vec3(1.5,.95,.5)*bx(d,normalize(vec3(-.5,1.0,.3)),vec3(0,0,1),vec2(.7,.13),e)/(1.0+r*1.6);return c;}
void main(){vec3 N=normalize(vN),V=normalize(vec3(0.0,${F(ST)},${F(CT)})*1100.0-vW);vec3 P=vP+uSeed*vec3(3.1,7.7,1.3);
float ink=0.0,cav=0.0;float edge=vU.z<0.0?1.0:0.0;
if(vU.z>=0.0){vec4 t=texture2D(uTx,vU.xy);ink=t.r;cav=t.g;vec3 T=normalize(vT),B=cross(T,N);float e=1.6/1024.0;
float dx=texture2D(uTx,vU.xy+vec2(e,0)).g-texture2D(uTx,vU.xy-vec2(e,0)).g,dy=texture2D(uTx,vU.xy+vec2(0,e)).g-texture2D(uTx,vU.xy-vec2(0,e)).g;
N=normalize(N+(T*dx-B*dy)*2.6*uPx);}
vec3 alb=uA;float ro=uRo,me=0.0;vec3 extra=vec3(0.0);float tr=0.0;
#if TY==0
{vec3 q=P*1.5;float w=fb(q+2.2*vec3(fb(q+3.1),fb(q+9.7),fb(q+5.3)));float m=smoothstep(.40,.74,w);alb=mix(uA,uB,m*.92);float vn=1.0-smoothstep(0.0,.014,abs(w-.56));alb=mix(alb,uC,vn*.42);float gl=h3(floor(P*46.0));extra=uA*.05+uC*step(.985,gl)*.10*pow(max(0.0,dot(N,V)),2.0);}
#endif
#if TY==1
{me=1.0;extra=uA*.045;float s=fb(P*vec3(3.0,3.0,26.0));alb=mix(uB,uA,.45+.75*s);ro=uRo+.2*(s-.5)+.12*fb(P*5.0);if(edge>0.5){alb=mix(alb,uC,.35);ro*=.75;}}
#endif
#if TY==3
{vec3 q=P*1.25;float w=fb(q+1.7*vec3(fb(q*1.4+1.0),fb(q*1.4+7.0),fb(q*1.4+4.0)));float v1=1.0-smoothstep(0.0,.03,abs(w-.5)),v2=1.0-smoothstep(0.0,.012,abs(fb(q*2.6+11.0)-.52));alb=mix(uA,uB,smoothstep(.3,.75,fb(q*2.0+4.0)));alb=mix(alb,uC,clamp(v1*.62*smoothstep(.35,.6,fb(q+20.0))+v2*.22,0.0,1.0));}
#endif
#if TY==4
{vec3 I=inv(normalize(-V+N*.35));vec3 c=uA*.22;for(int i=0;i<3;i++){float z=.12+float(i)*.26;vec3 q=P+I*z;float n=fb(q*2.1+float(i)*4.0);c+=mix(uB,uC,smoothstep(.35,.7,fb(q*1.3+8.0)))*pow(n,4.6)*2.3;vec3 g=q*(15.0+float(i)*7.0),id=floor(g);float s=h3(id+float(i)*31.0);if(s>.955){float d=length(fract(g)-.5);c+=vec3(1.0,.95,.88)*smoothstep(.34,.0,d)*(s-.955)*52.0;}}alb=vec3(.004);extra=c;}
#endif
#if TY==5
{float g=fb(P*vec3(2.0,2.0,11.0)),s=fb(P*3.2+5.0);alb=mix(uA,uB,smoothstep(.45,.85,g)*.55+smoothstep(.55,.85,s)*.3);alb=mix(alb,uC,smoothstep(.75,.95,fb(P*9.0))*.3);ro+=.15*g;}
#endif
#if TY==2
{vec3 o=vP,d=inv(refract(-V,normalize(vN),1.0/1.62)),ab=(vec3(1.02)-clamp(uA,0.0,1.0))*1.5;vec3 T=vec3(1.0),c=vec3(0.0);
for(int b=0;b<3;b++){float tm=9.0;vec3 hn=vec3(0,0,1);for(int i=0;i<20;i++){if(i>=uNF)break;float k=dot(uFN[i],d);if(k>1e-4){float t=(uD-dot(uFN[i],o))/k;if(t<tm){tm=t;hn=uFN[i];}}}
tm=max(tm,0.0);o+=d*tm;T*=exp(-ab*tm);float k=dot(hn,d);vec3 ou=refract(d,-hn,1.62);float R=.08+.92*pow(1.0-abs(k),4.0);if(dot(ou,ou)<.01)R=1.0;else c+=T*(1.0-R)*env(rot(uQ,ou),.12)*1.15;T*=R;d=reflect(d,hn);}
c+=T*uA*.35;extra=c+uB*.22+uA*.05;alb=uA*.02;tr=1.0;}
#endif
// the engraving: filled with paint, or with metal leaf on the dark and starry sets
vec3 inkC=uI;alb=mix(alb,inkC,ink);extra*=1.0-ink;me*=1.0-ink;ro=mix(ro,.42,ink);
float ao=1.0-.55*cav*(1.0-ink)-.22*ink;
float nv=max(dot(N,V),.02);vec3 Ld=vec3(${L.map(F).join(',')});float nl=max(dot(N,Ld),0.0);vec3 F0=mix(vec3(.045),alb,me);vec3 fr=F0+(max(vec3(1.0-ro),F0)-F0)*pow(1.0-nv,5.0);
vec3 H=normalize(Ld+V);float a2=ro*ro*ro*ro+1e-4,nh=max(dot(N,H),0.0),dn=nh*nh*(a2-1.0)+1.0;float sp=min(a2/(3.14159*dn*dn)*.25/(nv*.8+.2),14.0);
vec3 R=reflect(-V,N);vec3 dif=alb*(1.0-me)*(nl*1.55*vec3(1.0,.97,.92)+vec3(.30,.31,.36)*(.6+.4*N.z)+vec3(.16,.11,.07)*max(0.0,N.y));
vec3 col=dif*ao+extra+(env(R,ro)*fr*mix(.62,1.0,me)+vec3(1.0,.97,.92)*sp*fr*nl)*ao*(1.0-.6*ink);
if(uTop>=0.0&&abs(vU.z-uTop)<.5)col+=(inkC*.55+uCr*1.8)*ink*uGl+uCr*cav*uGl*.5;
col+=uCr*pow(1.0-nv,2.5)*uGl*1.6;
col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*.5,uDim*.75);
col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);col=pow(clamp(col,0.0,1.0),vec3(1.0/2.2));float A=uAl*(1.0-uDim*.5);gl_FragColor=vec4(col*A,A);}`;
  const VS_Q = `attribute vec2 aQ;varying vec2 vQ;void main(){vQ=aQ*.5+.5;gl_Position=vec4(aQ,0.0,1.0);}`;
  const FS_BL = `precision mediump float;varying vec2 vQ;uniform sampler2D uTx;uniform vec2 uDr;uniform float uAl;void main(){float a=texture2D(uTx,vQ).a*.19;a+=(texture2D(uTx,vQ+uDr).a+texture2D(uTx,vQ-uDr).a)*.165;a+=(texture2D(uTx,vQ+uDr*2.0).a+texture2D(uTx,vQ-uDr*2.0).a)*.12;a+=(texture2D(uTx,vQ+uDr*3.0).a+texture2D(uTx,vQ-uDr*3.0).a)*.075;a+=(texture2D(uTx,vQ+uDr*4.0).a+texture2D(uTx,vQ-uDr*4.0).a)*.045;gl_FragColor=vec4(0.0,0.0,0.0,a*uAl);}`;
  const FS_CP = `precision mediump float;varying vec2 vQ;uniform sampler2D uTx;uniform float uAl;void main(){gl_FragColor=vec4(0.0,0.0,0.0,texture2D(uTx,vQ).a*uAl);}`;
  // sparks and rings of light
  const VS_PT = `attribute vec4 aS;attribute vec4 aK;uniform vec2 uR;varying vec4 vK;varying float vT;void main(){vK=aK;vT=aS.w;gl_Position=vec4(aS.x/uR.x*2.0-1.0,1.0-aS.y/uR.y*2.0,0.0,1.0);gl_PointSize=aS.z;}`;
  const FS_PT = `precision mediump float;varying vec4 vK;varying float vT;void main(){vec2 p=gl_PointCoord*2.0-1.0;float d=length(p);float a=vT<.5?exp(-d*d*5.0)-.0067:(vT<1.5?smoothstep(.78,.93,d)*(1.0-smoothstep(.93,1.0,d)):pow(max(0.0,1.0-d),1.6));a=max(a,0.0)*vK.a;gl_FragColor=vec4(vK.rgb*a,a*.55);}`;

  let cv = null, gl = null, state = 0, P = {}, quad = null, ptB = null, fbo = null, meshes = {}, atlases = {}, thumbs = {}, maxPt = 64;
  let noise = null, par = null;
  function start(vs, fs) {
    const mk = (t, x) => { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); return h; }, p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b, ready: false };
  }
  function finish(o) {
    if (o.ready) return o; const p = o.p;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + (gl.getShaderInfoLog(o.a) || '') + (gl.getShaderInfoLog(o.b) || '') + (gl.getProgramInfoLog(p) || ''));
    o.u = {}; o.at = {}; const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; o.u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; o.at[n] = gl.getAttribLocation(p, n); }
    gl.deleteShader(o.a); gl.deleteShader(o.b); o.ready = true; return o;
  }
  const die = t => P['die' + t] || (P['die' + t] = start(VS, '#define TY ' + t + '\n' + FS));
  function init(canvas) {
    if (state) return state > 0;
    state = -1;
    try {
      cv = canvas; gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'high-performance' });
      if (!gl) return false;
      if ((gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT) || {}).precision < 20) return false;
      par = gl.getExtension('KHR_parallel_shader_compile');
      P.sh = start(VS_SH, FS_SH); P.bl = start(VS_Q, FS_BL); P.cp = start(VS_Q, FS_CP); P.pt = start(VS_PT, FS_PT);
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      ptB = gl.createBuffer(); maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
      // the grain of the materials: random dots, the red ones a copy of the green a step further on (gives a third dimension)
      { const n = 256, g = new Uint8Array(n * n), d = new Uint8Array(n * n * 4); let x = 1234567; for (let i = 0; i < g.length; i++) { x = Math.imul(x ^ x >>> 15, 2246822519) + 0x9e3779b9 | 0; g[i] = (x ^ x >>> 13) >>> 8 & 255; }
        for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) { const i = (y * n + k) * 4; d[i + 1] = g[y * n + k]; d[i] = g[((y + 17) % n) * n + (k + 37) % n]; d[i + 3] = 255; }
        noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, noise); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); state = -1; window.DiceGL.onLost?.(); });
      state = 1; return true;
    } catch (e) { console.warn('[dice 3d] the graphics chip version is not available here', e); gl = null; return false; }
  }
  // get everything a throw needs ready ahead of time, a little at a time: programs, then shapes and numbers, one die per step
  function warm(set, bs, idle, d20) {
    if (state < 1) return; spare = d20; const need = [P.sh, P.bl, P.cp, P.pt, die(set.t)], t0 = performance.now(), jobs = bs.map(b => () => { mesh(b.shape); atlas(b); });
    jobs.push(() => thumb(set.key.startsWith('sheet') ? 'sheet' : set.key, null));
    const step = () => { if (state < 1 || !jobs.length) return; if (window.Dice3D && Dice3D.busy()) return void setTimeout(step, 1500); try { jobs.shift()(); } catch (e) { return; } idle(step); };
    const wait = () => { if (state < 1) return; const ok = par ? need.every(o => o.ready || gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) : performance.now() - t0 > 1500; if (!ok && performance.now() - t0 < 8000) return void setTimeout(wait, 100); idle(step); };
    wait();
  }

  // ── shapes: a rounded solid is a smaller one with a ball rolled round it ──
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return mul(a, 1 / l); };
  const ROUND = { 4: .16, 6: .17, 8: .1, 10: .09, 12: .075, 20: .06 };
  const COLS = 5;
  function mesh(sh) {
    if (meshes[sh.kind]) return meshes[sh.kind];
    const D = dot(sh.faces[0].n, sh.faces[0].c), r = D * ROUND[sh.kind], k = (D - r) / D, out = [], N = 5;
    const put = (p, n, t, u) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1], t[2], u[0], u[1], u[2]), at = (vi, n) => add(mul(sh.v[vi], k), mul(n, r)), none = [0, 0, -1], z = [0, 0, 1];
    const mixN = (a, b, t) => norm(add(mul(a, 1 - t), mul(b, t)));
    sh.faces.forEach((f, i) => {
      const R = cross(f.n, f.up), hr = halfOf(sh, f), uv = p => { const d = sub(p, f.c); return [((i % COLS) + .5 + .5 * dot(d, R) / hr) / COLS, (Math.floor(i / COLS) + .5 - .5 * dot(d, f.up) / hr) / COLS, i]; };
      const pts = f.ix.map(vi => at(vi, f.n)); for (let j = 1; j < pts.length - 1; j++) [pts[0], pts[j], pts[j + 1]].forEach(p => put(p, f.n, R, uv(p)));
    });
    for (let i = 0; i < sh.faces.length; i++) for (let j = i + 1; j < sh.faces.length; j++) {
      const A = sh.faces[i], B = sh.faces[j], s = A.ix.filter(v => B.ix.includes(v)); if (s.length !== 2) continue;
      for (let t = 0; t < N; t++) { const n0 = mixN(A.n, B.n, t / N), n1 = mixN(A.n, B.n, (t + 1) / N); [[s[0], n0], [s[1], n0], [s[1], n1], [s[0], n0], [s[1], n1], [s[0], n1]].forEach(([v, n]) => put(at(v, n), n, z, none)); }
    }
    sh.v.forEach((v, vi) => {
      const ax = norm(v), ref = norm(sub([.31, .77, .55], mul(ax, dot([.31, .77, .55], ax)))), r2 = cross(ax, ref);
      const ns = sh.faces.filter(f => f.ix.includes(vi)).map(f => f.n).sort((a, b) => Math.atan2(dot(a, r2), dot(a, ref)) - Math.atan2(dot(b, r2), dot(b, ref)));
      ns.forEach((a, q) => { const b = ns[(q + 1) % ns.length], g = (i, j) => norm(add(add(mul(ax, (N - i - j) / N), mul(a, i / N)), mul(b, j / N)));
        for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { const T = [[i, j], [i + 1, j], [i, j + 1]]; if (i + j < N - 1) T.push([i + 1, j], [i + 1, j + 1], [i, j + 1]); T.forEach(([x, y]) => { const n = g(x, y); put(at(vi, n), n, z, none); }); } });
    });
    for (let i = 0; i < out.length; i += 36) { const v = k => [out[i + k], out[i + k + 1], out[i + k + 2]], a = v(0), c = cross(sub(v(12), a), sub(v(24), a)), n = add(add(v(3), v(15)), v(27)); if (dot(c, n) < 0) for (let k = 12; k < 24; k++) { const t = out[i + k]; out[i + k] = out[i + k + 12]; out[i + k + 12] = t; } }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    const fn = new Float32Array(60); sh.faces.forEach((f, i) => fn.set(f.n, i * 3));
    return (meshes[sh.kind] = { buf, n: out.length / 12, D, fn, nf: sh.faces.length });
  }
  const halfOf = (sh, f) => Math.max(...f.ix.map(vi => Math.hypot(...sub(sh.v[vi], f.c)))) * 1.02;
  // the numbers: red is the painted groove, green the same thing softened, which gives the groove its slope
  const TXT = { 4: .66, 6: 1.12, 8: 1.12, 10: 1.0, 12: 1.2, 20: 1.22 };
  function atlas(b) {
    const key = b.kind + '|' + b.show(10) + b.show(2); if (atlases[key]) return atlases[key];
    const sh = b.shape, C = 1024, cell = C / COLS, mk = () => { const c = document.createElement('canvas'); c.width = c.height = C; return c; };
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-ui') || 'system-ui, sans-serif';
    const paint = (g, col) => {
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      sh.faces.forEach((f, i) => {
        const R = cross(f.n, f.up), px = cell / 2 / halfOf(sh, f), cx = ((i % COLS) + .5) * cell, cy = (Math.floor(i / COLS) + .5) * cell;
        const word = (txt, pos, up, fs) => { const ri = cross(f.n, up), d = sub(pos, f.c);
          g.save(); g.setTransform(dot(ri, R), -dot(ri, f.up), -dot(up, R), dot(up, f.up), cx + dot(d, R) * px, cy - dot(d, f.up) * px);
          g.font = `700 ${fs}px Jost, ${font}`; const m = g.measureText(txt), h = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.fillText(txt, 0, h);
          if ((txt === '6' || txt === '9') && b.kind >= 8) g.fillRect(-fs * .2, h + fs * .1, fs * .4, fs * .075);
          g.restore(); };
        if (b.kind === 4) f.ix.forEach(vi => { const c = sh.v[vi], up = norm(sub(c, f.c)); word(String(sh.vval[vi]), add(f.c, mul(sub(c, f.c), .5)), up, f.inr * px * TXT[4]); });
        else { const txt = b.show(f.val); word(txt, f.c, f.up, f.inr * px * TXT[b.kind] * (txt.length > 1 ? .8 : 1)); }
      });
    };
    const a = mk(), im = mk(), s = document.createElement('canvas'), g = a.getContext('2d'), h = s.getContext('2d'), o = im.getContext('2d'); s.width = s.height = C / 2;
    paint(g, '#fff'); // softened copy without relying on canvas blur (Safari has none): many small shifted copies, at half size
    h.globalAlpha = .06; for (let i = 0; i < 28; i++) { const t = i * 2.39996, q = 2.3 * Math.sqrt((i + .5) / 28); h.drawImage(a, Math.cos(t) * q, Math.sin(t) * q, C / 2, C / 2); } h.globalAlpha = 1;
    const tint = (k, col, w) => { k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = col; k.fillRect(0, 0, w, w); }; tint(g, '#f00', C); tint(h, '#0f0', C / 2);
    o.fillStyle = '#000'; o.fillRect(0, 0, C, C); o.globalCompositeOperation = 'lighter'; o.drawImage(a, 0, 0); o.drawImage(s, 0, 0, C, C); o.globalAlpha = .25; o.drawImage(s, 0, 0, C, C);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return (atlases[key] = tx);
  }
  // the numbers are drawn in the sheet's font: once it has arrived, draw them again in it
  try { document.fonts && document.fonts.load('700 40px Jost', '0123456789').then(f => { if (f.length && gl) { Object.values(atlases).forEach(t => gl.deleteTexture(t)); atlases = {}; thumbs = {}; } }).catch(() => {}); } catch (e) {}

  function target(w, h, depth) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let rb = null; if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
    return { t, f, rb, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(f); if (rb) gl.deleteRenderbuffer(rb); } };
  }
  const off = () => { for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); };
  function bindMesh(p, m) { gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); [['aP', 0], ['aN', 12], ['aT', 24], ['aU', 36]].forEach(([n, o]) => { const a = p.at[n]; if (a === undefined || a < 0) return; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 48, o); }); }
  const place = (p, d, s) => { gl.uniform4f(p.u.uQ, d.q[0], d.q[1], d.q[2], d.q[3]); gl.uniform3f(p.u.uO, d.o[0], d.o[1], d.o[2]); gl.uniform1f(p.u.uS, d.sc); if (p.u.uM) gl.uniform1f(p.u.uM, 1 + Math.max(0, d.o[2] - d.sc) / 1700); gl.uniform2f(p.u.uR, s.w, s.h); gl.uniform2f(p.u.uF, s.off[0], s.off[1]); };
  function full(p, tx, dx, dy, al) { gl.useProgram(p.p); off(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(p.at.aQ); gl.vertexAttribPointer(p.at.aQ, 2, gl.FLOAT, false, 0, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(p.u.uTx, 0); if (p.u.uDr) gl.uniform2f(p.u.uDr, dx, dy); gl.uniform1f(p.u.uAl, al); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // scene: { w, h, dpr, off, set, dice: [{ b, q, o, sc, seed, dim, top, glow, crit }], fx: [x, y, size, type, r, g, b, a], shadow }
  function paintDice(s) {
    const m = s.set, p = finish(die(m.t)); gl.useProgram(p.p); off(); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CW); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(p.u.uTx, 0); if (p.u.uNo) { gl.uniform1i(p.u.uNo, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noise); } gl.uniform3fv(p.u.uA, m.a); gl.uniform3fv(p.u.uB, m.b); gl.uniform3fv(p.u.uC, m.c); gl.uniform3fv(p.u.uI, m.ink); gl.uniform1f(p.u.uRo, m.r); gl.uniform1f(p.u.uAl, 1); gl.uniform1f(p.u.uPx, 1);
    s.dice.forEach(d => {
      const me = mesh(d.b.shape); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas(d.b)); bindMesh(p, me); place(p, d, s);
      gl.uniform3fv(p.u.uFN, me.fn); gl.uniform1i(p.u.uNF, me.nf); gl.uniform1f(p.u.uD, me.D); gl.uniform1f(p.u.uSeed, d.seed || 0); gl.uniform1f(p.u.uTop, d.top ?? -1); gl.uniform1f(p.u.uGl, d.glow || 0); gl.uniform1f(p.u.uDim, d.dim || 0); gl.uniform3fv(p.u.uCr, d.crit || [0, 0, 0]);
      gl.drawArrays(gl.TRIANGLES, 0, me.n);
    });
    gl.disable(gl.CULL_FACE);
  }
  function draw(s) {
    const pw = Math.round(s.w * s.dpr), ph = Math.round(s.h * s.dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    [P.sh, P.bl, P.cp, P.pt].forEach(finish);
    // shadows, at a third of the size and only where there are dice: a close one under each die and a wide soft one round it
    const K = 3, sw = Math.max(1, Math.ceil(s.w / K)), hh = Math.max(1, Math.ceil(s.h / K)); if (!fbo || fbo[0].w !== sw || fbo[0].h !== hh) { if (fbo) fbo.forEach(f => f.free()); fbo = [target(sw, hh), target(sw, hh)]; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; s.dice.forEach(d => { const z = Math.max(0, d.o[2] - d.sc), R = d.sc * 1.75 + 4, x = d.o[0] + s.off[0], y = d.o[1] * CT + s.off[1]; x0 = Math.min(x0, x - R); x1 = Math.max(x1, x + R + d.o[2] * .45); y0 = Math.min(y0, y - R); y1 = Math.max(y1, y + R + d.o[2] * .55); });
    const cut = k => { const l = Math.max(0, Math.floor(x0 * k)), b = Math.max(0, Math.floor((s.h - y1) * k)); gl.scissor(l, b, Math.max(0, Math.ceil(x1 * k) - l), Math.max(0, Math.ceil((s.h - y0) * k) - b)); };
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST); cut(sw / s.w); gl.viewport(0, 0, sw, hh); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[0].f); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
    const p = P.sh; gl.useProgram(p.p); off(); s.dice.forEach(d => { const me = mesh(d.b.shape); bindMesh(p, me); place(p, d, s); gl.uniform1f(p.u.uAl, 1 - (d.dim || 0) * .5); gl.drawArrays(gl.TRIANGLES, 0, me.n); });
    const blur = r => { cut(sw / s.w); gl.disable(gl.BLEND); gl.viewport(0, 0, sw, hh); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[1].f); full(P.bl, fbo[0].t, r / sw, 0, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo[0].f); full(P.bl, fbo[1].t, 0, r / hh, 1); };
    const lay = a => { cut(pw / s.w); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); full(P.cp, fbo[0].t, 0, 0, a); };
    const u = Math.max(.5, (s.dice[0]?.sc || 40) / 46); blur(.75 * u); lay(.5); blur(2.85 * u); lay(.55); gl.disable(gl.SCISSOR_TEST);
    if (s.fx && s.fx.under.length) paintFx(s, s.fx.under); paintDice(s); if (s.fx && s.fx.over.length) paintFx(s, s.fx.over);
  }
  function paintFx(s, list) {
    const p = P.pt; gl.useProgram(p.p); off(); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, ptB);
    const a = new Float32Array(list.length * 8); list.forEach((f, i) => a.set([f[0] + s.off[0], f[1] + s.off[1], Math.min(maxPt, f[2] * s.dpr), f[3], f[4], f[5], f[6], f[7]], i * 8)); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(p.at.aS); gl.vertexAttribPointer(p.at.aS, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(p.at.aK); gl.vertexAttribPointer(p.at.aK, 4, gl.FLOAT, false, 32, 16); gl.uniform2f(p.u.uR, s.w, s.h); gl.drawArrays(gl.POINTS, 0, list.length);
  }
  // a small picture of a d20 in a set, for the picker
  let spare = null;
  function thumb(key, die) {
    if (state < 1) return ''; const set = setOf(key), id = set.key; if (thumbs[id]) return thumbs[id]; if (!die) die = spare; if (!die) return ''; spare = die;
    try {
      const Z = 80, K = 3, px = Z * K, T = target(px, px, true); gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      paintDice({ w: Z, h: Z, off: [Z / 2, Z / 2], set, dpr: 1, dice: [Object.assign({ o: [0, 0, 0], sc: Z * .47, seed: .37 }, die)] });
      const d = new Uint8Array(px * px * 4); gl.readPixels(0, 0, px, px, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); T.free();
      const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), im = g.createImageData(px, px);
      for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) { const i = (y * px + x) * 4, j = ((px - 1 - y) * px + x) * 4, a = d[i + 3] || 1; im.data[j] = d[i] * 255 / a; im.data[j + 1] = d[i + 1] * 255 / a; im.data[j + 2] = d[i + 2] * 255 / a; im.data[j + 3] = d[i + 3]; }
      g.putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = o.height = Z; const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, Z, Z); return (thumbs[id] = o.toDataURL());
    } catch (e) { return ''; }
  }
  // free the big picture buffers while no dice are out
  function rest() { if (state < 1) return; if (fbo) { fbo.forEach(f => f.free()); fbo = null; } cv.width = cv.height = 1; }
  window.DiceGL = { init, warm, ok: () => state > 0, draw, thumb, rest, sets: SETS, setOf, round: ROUND };
})();
