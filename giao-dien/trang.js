// Cuộn là ga: cuộn càng nhanh thì phim chạy càng nhanh, hình càng nhòe theo hướng đi. Ngừng cuộn thì tự trôi vào trạm gần nhất.
// Phim, biển quảng cáo và tên lớn được vẽ bằng WebGL2, không dùng thư viện. Máy không vẽ được hoặc người xem tắt chuyển động thì trang hiện bản tĩnh.
'use strict';
(() => {
const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
const goc = document.documentElement, kep = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pha = (a, b, t) => a + (b - a) * t;
const muot = (a, b, v) => { v = kep((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const theo = (nhanh, dt) => 1 - Math.exp(-nhanh * dt);

/* ---------- Tấm chi tiết, xem ảnh ---------- */
document.addEventListener('click', e => {
  const mo = e.target.closest('[data-mo]'); if (mo) return document.getElementById(mo.dataset.mo).showModal();
  const x = e.target.closest('.xem'); if (x) { const d = $('.xem-anh'), i = $('img', d); i.src = x.dataset.lon; i.alt = x.dataset.ten; $('p', d).textContent = x.dataset.ten; return d.showModal(); }
  if (e.target.closest('.dong-lai') || e.target.nodeName === 'DIALOG') e.target.closest('dialog').close();
});
const dangMo = () => !!$('dialog[open]');

const cv = $('#man-phim'), cuon = goc.classList.contains('cuon');
const gl = cuon && cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
if (!gl) { goc.classList.remove('cuon'); return; }

/* ---------- Chương trình vẽ ---------- */
const DAU = '#version 300 es\nprecision highp float;\n';
const V_KIN = `${DAU}out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
// Nền: một hoặc hai đoạn phim, cú máy nối hai cảnh, và tấm giấy cam khoét chữ ở màn đầu
const F_NEN = `${DAU}in vec2 v;out vec4 ra;
uniform sampler2D uA,uA0,uB,uB0,uCat;uniform vec2 uR,uSA,uSB,uFA,uFB,uChuot,uMo,uDi;uniform vec4 uMA,uMB;uniform float uT,uHe,uTam;uniform int uK;uniform vec3 uCam;
const int N=9,M=5;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec2 cho(vec2 uv,vec2 s,vec2 f,float z){float r=uR.x/uR.y,q=s.x/s.y;vec2 k=r>q?vec2(1.,q/r):vec2(r/q,1.);k/=z;vec2 c=vec2(f.x,1.-f.y),o=clamp(c,k*.5,1.-k*.5);uv=(uv-.5)*k+o+uChuot*.012*k;return vec2(uv.x,1.-uv.y);}
// Mỗi đoạn phim giữ hai khung hình gần nhất và hòa dần từ khung trước sang khung sau, nên phim 24 hình vẫn trôi mượt
vec3 tA(vec2 uv){vec2 q=cho(uv,uSA,uFA,uMA.z);return mix(texture(uA0,q).rgb,texture(uA,q).rgb,uMo.x);}
vec3 tB(vec2 uv){vec2 q=cho(uv,uSB,uFB,uMB.z);return mix(texture(uB0,q).rgb,texture(uB,q).rgb,uMo.y);}
vec3 mau(vec3 c,vec4 m){float d=1.-m.w*(.35+.6*smoothstep(.62,0.,v.y));if(m.y<0.)return c;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,m.y);c*=m.x;l*=m.x;c=min(mix(c,1.-exp(-c*1.5),smoothstep(.45,1.1,l)),1.);c=mix(c,c*c*(3.-2.*c),.42);
 c*=mix(vec3(.74,.9,1.22),vec3(1.07,.985,.87),smoothstep(.04,.55,l));return max(c+vec3(.010,.014,.036)*(1.-smoothstep(0.,.3,l)),0.)*d;}
void main(){vec2 uv=v;float r=uR.x/uR.y;vec3 c;vec2 g=vec2((uv.x-.5)*r,uv.y-uTam);
 if(uK<0)c=mau(tA(uv),uMA);
 else if(uK==2){ // chui qua ô cửa máy bay
  float t=uT,s=exp(mix(log(.03),log(2.4*max(r,1.)),pow(t,.85)));vec2 q=abs(g)-vec2(.36,.5)*s,p=max(q+.3*s,0.);float d=length(p)+min(max(q.x+.3*s,q.y+.3*s),0.)-.3*s;
  vec3 a=mau(tA((uv-.5)/(1.+t*t*1.4)+.5),uMA)*(1.-t*.7),o=mau(tB((uv-.5)/(1.+(1.-t)*.6)+.5),uMB);
  float w=.11*s,aa=.003;vec3 vien=mix(vec3(.035,.04,.06),vec3(.62,.6,.62),pow(clamp(1.-d/w,0.,1.),2.)*(.45+.55*smoothstep(-.4*s,.5*s,g.y)));vien=mix(vien,vec3(.02,.022,.03),smoothstep(.02*s,0.,d)*.75);
  c=mix(o,vien,smoothstep(-aa,aa,d));c=mix(a,mix(c,a,smoothstep(w-aa,w+aa,d)),smoothstep(0.,.07,t));}
 else{float t=uT,b=sin(t*3.14159),n=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))),aa=1.5/uR.y;vec2 o=vec2(.5,uTam);vec3 a=vec3(0.),q=vec3(0.);
  if(uK==1){ // Màn kéo: cảnh mới trùm lên với mép cong, hình bên trong trôi chậm hơn mép nên có chiều sâu
   float p=dot(uv-.5,uDi)+.5,w=dot(uv-.5,vec2(uDi.y,uDi.x)),e=1.-t-.17*b*cos(w*3.14159)+.0001,k=smoothstep(-aa,aa,p-e);
   for(int i=0;i<M;i++){vec2 x=uDi*((float(i)+n)/float(M)-.5)*b*.05;if(k<1.)a+=tA((uv-.5)*(1.-.06*t)+.5+uDi*t*.34+x);if(k>0.)q+=tB((uv-.5)*(.86+.14*t)+.5-uDi*(1.-t)*.42+x);}
   a=mau(a/float(M),uMA)*(1.-.5*t)*(1.-.55*b*exp(-max(e-p,0.)*9.));q=mau(q/float(M),uMB);c=mix(a,q,k);}
  else if(uK==3){ // Vòm hầm: một ô sáng ở giữa lớn dần, mình đi xuyên qua nó
   float s=exp(mix(log(.05),log(2.7*max(r,1.)),t)),z=1.+t*1.1;vec2 f=vec2(.62,.46)*s,g2=g+vec2(0.,.05*s*(1.-t)),y=abs(g2)-f;float ro=(g2.y>0.?.44:.10)*s;vec2 m=max(y+ro,0.);float d=length(m)+min(max(y.x+ro,y.y+ro),0.)-ro,k=(1.-smoothstep(-aa,aa,d))*smoothstep(0.,.05,t);
   for(int i=0;i<M;i++){float x=1.+((float(i)+n)/float(M)-.5)*b*.12;if(k<1.)a+=tA(o+(uv-o)/z*x);if(k>0.)q+=tB(o+(uv-o)*(.62+.38*t));}
   a=mau(a/float(M),uMA)*(1.-.62*t);q=mau(q/float(M),uMB);a+=vec3(1.,.78,.52)*.55*b*exp(-max(d,0.)/(.05*s+.01));c=mix(a,q*(1.+.35*(1.-t)),k);}
  else{ // Lao thẳng qua: hai cảnh cùng phóng một nhịp
   float l=length(g*vec2(.62,1.))/.72,x=exp(t*1.15),y=exp((t-1.)*.75),k=smoothstep(-.4,.4,mix(-.45,1.85,t)-l);
   for(int i=0;i<N;i++){float s=1.+((float(i)+n)/float(N)-.5)*b*b*.36;if(k<.999)a+=tA(o+(uv-o)/x*s);if(k>.001)q+=tB(o+(uv-o)/y*s);}
   c=mix(mau(a/float(N),uMA),mau(q/float(N),uMB),k);}}
 if(uHe>0.){vec2 p=vec2(uv.x,1.-uv.y),e=vec2(1./r,1.);float m=texture(uCat,p).r,o=0.;for(int i=1;i<7;i++)o+=texture(uCat,p-e*vec2(.0022,.0034)*float(i)).r;o/=6.;
  vec3 giay=uCam*(1.03-.10*length(uv-vec2(.3,.8)));giay*=1.+.05*(h1(floor(uv.x*uR.x)+floor(uv.y*uR.y)*1.7)-.5);
  c=mix(c,giay,(1.-m)*uHe);c*=mix(1.,mix(.18,1.,o),m*uHe);}
 ra=vec4(c,1.);}`;
// Vật trong không gian: 0 biển LED, 1 chữ đứng, 2 chữ sơn dưới đất, 3 cột đỡ
const V_VAT = `${DAU}layout(location=0) in vec2 a;out vec2 v;out float cao;uniform mat4 uP,uM;uniform vec2 uK;uniform float uCong,uSong,uGio;
void main(){v=a+.5;vec3 p=vec3(a*uK,0.);p.z+=uCong*a.x*a.x*4.*uK.x;p.z+=uSong*sin(a.x*7.-uGio*3.2)*(a.x+.6)*uK.x*.05;p.y+=uSong*sin(a.x*5.-uGio*2.6)*(a.x+.6)*uK.y*.05;vec4 w=uM*vec4(p,1.);cao=w.y;gl_Position=uP*w;}`;
const F_VAT = `${DAU}in vec2 v;in float cao;out vec4 ra;uniform sampler2D uH;uniform vec4 uC;uniform vec3 uMau;uniform vec2 uK;uniform float uLoai,uAn,uPhan,uSang,uGio;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float nh(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 c;float a=1.,mo=uPhan>0.?2.2+2.*abs(cao):0.;
 if(uLoai<.5){float vi=.028*uK.x,bo=.035*uK.x;vec2 p=(v-.5)*uK,q=abs(p)-uK*.5+bo;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-bo,aa=fwidth(d)+1e-4;a=1.-smoothstep(-aa,aa,d);
  vec2 m=(v-.5)*uK/(uK-2.*vi)+.5;vec2 w=smoothstep(vec2(0.),vec2(.004),m)*smoothstep(vec2(0.),vec2(.004),1.-m);float tr=w.x*w.y;
  vec3 h=texture(uH,uC.xy+vec2(m.x,1.-m.y)*uC.zw,mo).rgb;vec2 g=m*vec2(400.,250.),f=fwidth(g);float gan=1.-smoothstep(.22,.6,max(f.x,f.y));
  h=mix(h,h*1.6*smoothstep(.62,.2,length(fract(g)-.5)),gan*.75);h*=.965+.035*sin(m.y*34.-uGio*5.);c=mix(vec3(.016,.018,.028)+vec3(.10,.11,.15)*smoothstep(-.35*vi,-.05*vi,d)*(.4+v.y),h*uSang,tr);}
 else if(uLoai<2.5){a=texture(uH,vec2(v.x,1.-v.y),mo-.6).a;c=uMau*uSang;if(uLoai>1.5){float n=nh(v*vec2(90.,60.))*.6+nh(v*vec2(310.,120.))*.4;a*=smoothstep(.13,.36,n+.12);c*=.82+.3*nh(v*vec2(30.,20.));}else if(uLoai>1.1){float x=fract(v.x*.55+v.y*.22-uGio*.13)-.5;c=uMau*(.7+.42*smoothstep(.2,.85,v.y))+uMau*.55*exp(-x*x*70.);}}
 else c=mix(vec3(.012,.014,.022),vec3(.13,.14,.19),pow(sin(v.x*3.14159),6.)*.8);
 if(uPhan>0.){float me=uLoai<.5?smoothstep(0.,.22,v.x)*smoothstep(1.,.78,v.x)*smoothstep(0.,.12,v.y):1.;a*=uPhan*me*exp(-abs(cao)*(uLoai<.5?.8:.55))*(.5+.5*nh(vec2(gl_FragCoord.x*.02,gl_FragCoord.y*.22)));}
 a*=uAn;ra=vec4(c*a,uPhan>0.?a*.35:a);}`;
// Sau cùng: nhòe theo tốc độ, viền màu, quầng sáng, hạt phim
const F_SAU = `${DAU}in vec2 v;out vec4 ra;uniform sampler2D uS;uniform vec2 uR,uHuong;uniform float uNhoe,uTam,uGio,uGiay,uRung;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 px=gl_FragCoord.xy,uv=v,t=uv-vec2(.5,uTam);float n=h(px+mod(uGio,7.)*61.);uv+=uRung*vec2(sin(uGio*31.),cos(uGio*37.))*.0016;
 vec2 d=mix(t*(.35+length(t)),vec2(.5,0.),uHuong.x)*uNhoe+t*dot(t,t)*.012*(1.-uGiay);vec3 c=vec3(0.),k=vec3(0.);const int N=13;
 for(int i=0;i<N;i++){float s=(float(i)+n)/float(N);vec3 w=clamp(vec3(1.7-2.4*s,1.35-abs(s-.5)*2.2,2.4*s-.7),.12,1.);c+=texture(uS,uv-d*(s-.28)).rgb*w;k+=w;}c/=k;
 vec2 j=(vec2(n,h(px.yx+9.))-.5);vec3 q=vec3(0.);q+=textureLod(uS,uv+j*.010,3.).rgb*.34;q+=textureLod(uS,uv+j.yx*.022,4.).rgb*.30;q+=textureLod(uS,uv-j*.05,5.5).rgb*.36;
 q=max(q-.2,0.);q/=1.+q*1.5;c+=q*vec3(1.06,.82,.62)*(.6+uNhoe*.7)*(1.-uGiay*.92)*(1.-.75*smoothstep(.55,1.,dot(c,vec3(.33))));
 c*=1.-(1.-uGiay)*.62*smoothstep(.28,1.05,length(t*vec2(1.,.92)));c=mix(c,1.-exp(-c*1.55),.38*(1.-uGiay));float l=dot(c,vec3(.33));c+=(n-.5)*(.055*(1.-l)+.016);ra=vec4(c,1.);}`;
function may(vs, fs) {
  const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const t = gl.getActiveUniform(p, i).name; u[t] = gl.getUniformLocation(p, t); } return { p, u };
}
let mNen, mVat, mSau; try { mNen = may(V_KIN, F_NEN); mVat = may(V_VAT, F_VAT); mSau = may(V_KIN, F_SAU); } catch (e) { console.error(e); goc.classList.remove('cuon'); return; }
const LX = 40, LY = 10, luoi = [], noi = []; for (let y = 0; y <= LY; y++) for (let x = 0; x <= LX; x++) luoi.push(x / LX - .5, y / LY - .5);
for (let y = 0; y < LY; y++) for (let x = 0; x < LX; x++) { const i = y * (LX + 1) + x; noi.push(i, i + 1, i + LX + 1, i + 1, i + LX + 2, i + LX + 1); }
const trongKhong = gl.createVertexArray(), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(luoi), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(noi), gl.STATIC_DRAW); gl.bindVertexArray(null);
const net = gl.getExtension('EXT_texture_filter_anisotropic');
function hinh(nguon, mip, duc) { // duc: hình không có chỗ trong suốt
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!mip && !duc);
  if (nguon) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nguon); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([5, 6, 14, 255]));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const mep = mip ? gl.CLAMP_TO_EDGE : gl.MIRRORED_REPEAT; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, mep); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mep); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (net) gl.texParameterf(gl.TEXTURE_2D, net.TEXTURE_MAX_ANISOTROPY_EXT, 8); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return t;
}
const gan = (o, t, u) => { gl.activeTexture(gl.TEXTURE0 + o); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, o); };

/* ---------- Khổ màn hình ---------- */
let W = 1, H = 1, doc = false, net0 = Math.min(devicePixelRatio || 1, 1.5), khoNet = 1, RW = 1, RH = 1; const khung = { t: gl.createTexture(), f: gl.createFramebuffer() }, anhCu = { t: hinh(null), w: 16, h: 9, c: { sang: 1, dam: -1 }, zoom: 1 }, matNa = { c: document.createElement('canvas'), t: hinh(null) };
function datKho() {
  RW = Math.max(2, Math.round(W * net0 * khoNet)); RH = Math.max(2, Math.round(H * net0 * khoNet)); cv.width = RW; cv.height = RH;
  gl.bindTexture(gl.TEXTURE_2D, khung.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, RW, RH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, g] of [[gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, g);
  gl.bindFramebuffer(gl.FRAMEBUFFER, khung.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, khung.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

/* ---------- Kho phim: chỉ mở đoạn đang xem và đoạn kế ---------- */
const DS = JSON.parse($('#ds-phim').textContent), kho = new Map(); let chanPhim = false;
const bia = new Map(); // ảnh bìa thu nhỏ của mọi cảnh, để bấm tới đâu cũng có hình ngay, không bị tối đen
async function napBia() { const duoi = doc ? '-doc' : ''; for (const ten of Object.keys(DS)) if (!bia.has(ten + duoi)) try { const i = new Image(); i.src = `phim/${ten}${duoi}.webp`; await i.decode(); bia.set(ten + duoi, await createImageBitmap(i, { resizeWidth: doc ? 480 : 1100, resizeQuality: 'medium' })); } catch {} }
// Safari (và mọi trình duyệt trên iPhone) đòi máy chủ gửi phim theo từng đoạn, Cloudflare thì gửi nguyên tệp: tải trọn về rồi mới phát
const taiTron = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent);
function moPhim(p, url) {
  if (!taiTron) { p.v.src = url; return; }
  fetch(url).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (kho.get(p.ten) !== p) return; p.v.src = p.blob = URL.createObjectURL(b); }).catch(() => { if (kho.get(p.ten) === p) p.v.src = url; });
}
function phim(ten) {
  let p = kho.get(ten); if (p) return p; const c = DS[ten], duoi = doc ? '-doc' : '';
  p = { ten, c, t: hinh(null), t0: hinh(null), w: 16, h: 9, moi: false, chay: false, luc: -1e4, nhip: 1 / 48, rate: 0, zoom: c.phong || 1 }; kho.set(ten, p);
  const bia0 = bia.get(ten + duoi); if (bia0) { gl.deleteTexture(p.t); p.t = hinh(bia0); p.w = bia0.width; p.h = bia0.height; }
  const a = new Image(); const xongAnh = () => { if (p.chay || kho.get(ten) !== p) return; gl.deleteTexture(p.t); p.t = hinh(a.bit); p.w = a.naturalWidth; p.h = a.naturalHeight; }; a.src = `phim/${ten}${duoi}.webp`; a.decode().then(() => createImageBitmap(a)).then(b => { a.bit = b; xongAnh(); }).catch(() => {});
  if (c.tinh) return p;
  const v = p.v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; moPhim(p, `phim/${ten}${duoi}.mp4`);
  const co = () => { p.moi = true; if (kho.get(ten) === p) v.requestVideoFrameCallback(co); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(co); else p.luon = true;
  return p;
}
const chay = p => { if (p.v?.paused && !chanPhim) p.v.play().catch(e => { if (e.name === 'NotAllowedError') { chanPhim = true; addEventListener('pointerdown', () => { chanPhim = false; }, { once: true }); } }); };
function nap(p, t) {
  const v = p.v; if (!v || v.readyState < 2 || !(p.moi || p.luon)) return; p.moi = false;
  const cach = (t - p.luc) / 1000; if (cach < .12) p.nhip = pha(p.nhip, cach, .15); p.luc = t; [p.t0, p.t] = [p.t, p.t0]; if (!p.chay) { p.chay = true; p.w = v.videoWidth; p.h = v.videoHeight; }
  gl.bindTexture(gl.TEXTURE_2D, p.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
}
const tron = (p, t) => p.chay && !p.luon ? kep((t - p.luc) / 1000 / p.nhip) : 1;
// Điểm giữ lại khi cắt hình. Phim quay dọc có thêm y2: khung nhìn ngẩng lên hoặc cúi xuống theo tay cuộn.
const tieu = (c, p) => doc ? [.5, .5] : [p.c.x ?? .5, p.c.y2 == null ? p.c.y ?? .5 : pha(p.c.y, p.c.y2, muot(c.tu - .4, c.den + .4, cam))];
function dongPhim(p) { kho.delete(p.ten); gl.deleteTexture(p.t); gl.deleteTexture(p.t0); if (p.v) { p.v.pause(); p.v.removeAttribute('src'); p.v.load(); if (p.blob) URL.revokeObjectURL(p.blob); } }

/* ---------- Chữ lớn thành hình ---------- */
function veChu(cacDong, deu) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = s => `800 ${s}px To,Doc,sans-serif`, R = 1800; x.font = F(200);
  const rong = cacDong.map(s => x.measureText(s).width / 200), max = Math.max(...rong); // mỗi dòng kéo cho đầy bề ngang, dòng ngắn thì to hơn
  const ds = cacDong.map((s, i) => { const co = Math.min(R / rong[i], R / max * (deu ? 1.75 : 1.15)); x.font = F(co); const m = x.measureText(s); return { s, co, l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; });
  const he = R * .035, cao = ds.reduce((t, d) => t + d.a + d.d + he, 12), k = Math.min(1, 2000 / cao); c.width = Math.round((R + 24) * k); c.height = Math.round(cao * k); x.scale(k, k); x.fillStyle = '#fff'; let y = 6;
  for (const d of ds) { x.font = F(d.co); y += d.a; x.fillText(d.s, 12 + d.l + (R - d.w) / 2 * (deu ? 1 : 0), y); y += d.d + he; }
  return { t: hinh(c, true), ti: c.width / c.height, dong: ds.length };
}
function bienChu(ten, link) { // dự án chưa có ảnh: biển chỉ có chữ
  const c = document.createElement('canvas'); c.width = 1280; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#ff5b35'; x.fillRect(0, 0, 1280, 800); x.fillStyle = '#1b0a06'; const d = ten.split('|'); let co = 300;
  const F = s => `800 ${s}px To,Doc,sans-serif`; do { co -= 6; x.font = F(co); } while (co > 40 && (Math.max(...d.map(s => x.measureText(s).width)) > 1120 || co * d.length > 620)); d.forEach((s, i) => x.fillText(s, 80, 80 + co * .82 + i * co)); x.font = '600 34px Doc,sans-serif'; if (link) x.fillText(new URL(link).host, 82, 730); return c;
}

/* ---------- Các chặng và vật trên đường ---------- */
const CAO = 1.5, GIU = .15; // máy quay cao bao nhiêu; quãng đứng yên trước mỗi trạm (theo chiều cao màn hình)
const TRUOC = .6, SAU = .5; // chuyển cảnh bắt đầu trước ranh giới bao nhiêu, xong sau bao nhiêu
const NHAN = { lao: [0, 0, 0], cua: [2, 0, 0], vom: [3, 0, 0], ngang: [1, 1, 0], roi: [1, 0, -1], nguoc: [1, 0, 1] }; // kiểu nối, hướng máy quay trôi đi
const chang = $$('.chang').map((el, i) => ({ el, i, san: $('.san', el), loai: el.classList[1], phim: el.dataset.phim, vao: NHAN[el.dataset.vao] || NHAN.lao, di: el.dataset.di || (el.classList.contains('giai') ? 'toi' : ''), ben: el.dataset.ben === 'trai' ? -1 : 1, tram: [], vat: [] }));
const dau = chang[0], cuoi = chang.at(-1), dich = new Map(); let yMax = 1, coChu = false;
const lop = { ghi: 0 };
function doChang() {
  const w = cv.clientWidth, h = cv.clientHeight; if (w !== W || h !== H) { const cu = doc; W = w; H = h; doc = W <= H; datKho(); if (cu !== doc) { for (const p of [...kho.values()]) dongPhim(p); for (const c of chang) xoaVat(c); } }
  for (const c of chang) { c.top = c.el.offsetTop / H; c.dai = c.el.offsetHeight / H; c.tu = c.i ? c.top - .5 : 0; }
  yMax = goc.scrollHeight / H - 1;
  for (const c of chang) {
    c.den = chang[c.i + 1]?.tu ?? yMax;
    if (c === dau) c.tram = [0]; else if (c === cuoi) c.tram = [yMax]; else if (c.loai === 'du-an') c.tram = [pha(c.tu, c.den, .5)]; else if (c.loai === 'giai') { const n = $$('li', c.el).length; c.tram = Array.from({ length: n }, (_, i) => c.tu + .85 + i * .95); } else if (c.loai === 'ky-nang') c.tram = [c.tu + 1]; else if (c.loai === 'khac') c.tram = [c.tu + SAU + .02]; else c.tram = [pha(c.tu + SAU, c.den - TRUOC, .5)];
    dich.set(c.el.id, c.tram[0] ?? c.top - .06); if (c.loai === 'giai') $$('li', c.el).forEach((l, i) => dich.set(l.id, c.tram[i])); else for (const n of $$('[id]', c.el)) if (!n.closest('svg')) dich.set(n.id, c.loai === 'khac' ? (n.getBoundingClientRect().top + scrollY) / H - .08 : c.tram[0]);
    c.vat.forEach(v => { v.tam = c.tram[v.k]; xepVat(c, v); });
  }
  datBang();
}
const goc0 = () => ({ t: Math.tan((doc ? 62 : 50) * Math.PI / 360), A: W / H, troi: doc ? .13 : .06 });
// Đặt vật cho vừa một ô trên màn hình (toạ độ -1 tới 1), cách máy quay "xa"
function vuaO(xa, x0, x1, y0, y1, ti) { const { t, A, troi } = goc0(), nw = t * A * xa, nh = t * xa; let w = (x1 - x0) * nw, h = w / ti; const hm = (y1 - y0) * nh; if (h > hm) { h = hm; w = h * ti; } return { w, h, x: (x0 + x1) / 2 * nw, y: CAO + ((y0 + y1) / 2 - troi) * nh, xa }; }
function xepVat(c, v) {
  const s = c.ben, ngang = c.di === 'ngang';
  if (v.loai === 0) { const o = doc ? (c.loai === 'giai' ? [-.9, .9, .14, .62] : [-.9, .9, .3, .84]) : ngang ? (s > 0 ? [-.06, .93, -.12, .83] : [-.93, .06, -.12, .83]) : c.di === 'bay' ? [-.88, -.14, -.2, .8] : s > 0 ? [-.04, .86, -.22, .82] : [-.86, .04, -.22, .82]; Object.assign(v, vuaO(ngang ? 6 : 7, ...o, v.ti0 || 1.6)); v.xoay = doc || ngang ? 0 : -.24 * s; v.cong = ngang ? 0 : .1; }
  else if (v.hang || v.duoi) { const b = v.kem, o = doc ? (b ? (v.hang ? [-.9, .9, -.2, .1] : [-.9, .9, -.62, -.25]) : v.hang ? [-.9, .9, .08, .5] : [-.9, .9, -.44, .02]) : b ? (v.hang ? [-.92, -.12, .06, .52] : [-.92, -.12, -.56, -.02]) : v.hang ? [-.8, .8, -.06, .62] : [-.8, .8, -.62, -.16]; Object.assign(v, vuaO(6, ...o, v.ti)); v.cong = doc ? 0 : -.05; }
  else if (c.loai === 'giai') { const co = !!v.kem; Object.assign(v, doc ? vuaO(6, -.9, .9, co ? -.58 : -.36, co ? .06 : .56, v.ti) : co ? vuaO(6, -.92, .0, -.5, .5, v.ti) : vuaO(6, -.86, .86, -.52, .56, v.ti)); v.cong = doc ? 0 : -.06; }
  else if (ngang) Object.assign(v, doc ? vuaO(5.4, -.9, .9, -.5, .16, v.ti) : vuaO(5.4, -.93, .93, -.74, -.12, v.ti));
  else { const { t, A, troi } = goc0(), yn = doc ? -.5 : -.93, g = CAO / (t * (troi - yn)), w = (doc ? 1.78 : 1.86) * t * A * g, d = w / v.ti, xaNhat = doc ? 15 : 8.6; const dai = Math.min(d * (doc ? 5 : 4.6), xaNhat - g); v.w = w; v.h = Math.max(dai, d); v.x = 0; v.y = .01; v.xa = g + v.h / 2; }
}
function dungVat(c) {
  if (!coChu || !(c.loai === 'du-an' || c.loai === 'giai')) return false;
  const muc = c.loai === 'giai' ? $$('li', c.el) : [c.san], k = c.xong || 0, m = muc[k]; if (!m) return false; c.xong = k + 1;
    const h = $('.tieu', m), img = $('img', m), dong = (doc ? h.dataset.d : h.dataset.n).split('|'), ch = veChu(dong, c.di !== 'toi' || c.loai === 'giai' ? c.loai === 'giai' : true);
    const chu = { loai: c.di === 'ngang' || c.loai === 'giai' ? 1 : 2, k, tam: c.tram[k], ...ch, kem: c.loai === 'giai' && !!img };
    const them = [chu], bac = c.loai === 'giai' && $('.bac', m);
    if (bac) { chu.duoi = true; them.push({ loai: 1.2, hang: bac.dataset.kim, k, tam: c.tram[k], ...veChu([bac.textContent], true), kem: !!img }); }
    if (c.loai === 'du-an' || img) {
      const b = { loai: 0, k, tam: c.tram[k], a: c.loai === 'du-an' ? $('.bien', m) : $('.xem', m), t: null, sang: 0, ti0: c.loai === 'giai' ? kep(img.width / img.height, .7, 1.6) : 1.6 };
      if (img) { img.loading = 'eager'; img.decode().then(() => { if (c.vat.includes(b)) { b.t = hinh(img, true, true); b.iw = img.naturalWidth; b.ih = img.naturalHeight; } }).catch(() => {}); }
      else { b.t = hinh(bienChu(h.dataset.n, b.a.href), true, true); b.iw = 1280; b.ih = 800; }
      them.push(b);
    }
    for (const v of them) { xepVat(c, v); c.vat.push(v); }
  return true;
}
// Vẽ thử một vật nhỏ xíu, trong suốt, để card màn hình nạp sẵn hình của nó
function thuVat(o) {
  const u = mVat.u, I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; o.am = true; gl.useProgram(mVat.p); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(u.uP, false, I); gl.uniformMatrix4fv(u.uM, false, I);
  gl.uniform1f(u.uAn, 0); gl.uniform1f(u.uPhan, 0); gl.uniform1f(u.uLoai, o.loai); gl.uniform1f(u.uCong, 0); gl.uniform1f(u.uSong, 0); gl.uniform2f(u.uK, .1, .1); gl.uniform4f(u.uC, 0, 0, 1, 1); gan(0, o.t, u.uH); gl.drawElements(gl.TRIANGLES, LX * LY * 6, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
function xoaVat(c) { dungXong = false; for (const v of c.vat) if (v.t) gl.deleteTexture(v.t); c.vat = []; c.xong = 0; }

/* ---------- Ma trận ---------- */
const nhan = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const quay = (x, y, z) => { const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z); return nhan(nhan([c, 0, -d, 0, 0, 1, 0, 0, d, 0, c, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, a, b, 0, 0, -b, a, 0, 0, 0, 0, 1]), [e, f, 0, 0, -f, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
const oDau = (x, y, z, m) => { m[12] = x; m[13] = y; m[14] = z; return m; };

/* ---------- Cuộn: quán tính nặng, hút về trạm, giữ để tăng ga ---------- */
let y = scrollY / innerHeight, v = 0, cam = y, camCu = y, toc = 0, huong = 1, lucCham = 0, giuGa = false, chamTay = false, tuGhi = -1, daTram = false, hut = null, dem = y, om = 3.5, cat = null, heAn = 1, moHash = null, mucGa = 0, chuot = [0, 0], nhin = [0, 0];
const tram = () => chang.flatMap(c => c.tram), trongDs = p => { const c = chang.find(c => c.loai === 'khac'); return !!c && p > c.tu + SAU && p < c.den - .1; };
const dungTay = t => { lucCham = t; daTram = false; hut = null; };
const oDs = () => trongDs(hut ?? y) && Math.abs((hut ?? y) - y) < .4; // đang ở, hoặc sắp tới, phần danh sách cuộn tự do
const cuaAi = p => chang.findLast(c => c.tu <= p + .01) || dau;
// Nhắm tới một trạm: lò xo kéo êm tới đó, đang chạy mà đổi trạm thì tốc độ vẫn liền mạch
function nham(den, h) { if (hut == null) dem = y; hut = den; huong = h; daTram = false; om = Math.abs(den - y) > 2 ? 3 : 3.5; lucCham = performance.now(); }
function buocToi(h) { const tiep = hut != null && (hut - y) * h > 0, g = tiep ? hut : y, ds = tram(), den = h > 0 ? ds.find(r => r > g + .06) ?? yMax : ds.findLast(r => r < g - .06) ?? 0; if (den === hut || tiep && Math.abs(den - y) > 3.4) return; if (Math.abs(den - y) > .002) nham(den, h); }
let lucBuoc = 0, lucLan = 0, tong = 0, khoaVuot = false, nhoNhat = 0;
addEventListener('wheel', e => {
  if (dangMo() || e.ctrlKey) return; const t = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : 1), banh = e.deltaMode === 1 || (Math.abs(e.wheelDeltaY || 0) % 120 === 0 && Math.abs(d) >= 50);
  if (oDs()) { dungTay(t); if (!banh) { v = 0; return; } e.preventDefault(); const k = kep(d / 100, -3, 3); if (k * v < 0) v *= .25; v = kep(v + k * .66, -6.5, 6.5); huong = Math.sign(k) || huong; return; }
  e.preventDefault(); if (!d) return; const yen = t - lucLan > 140; lucLan = t;
  if (banh) { if (t - lucBuoc > 130) { lucBuoc = t; buocToi(Math.sign(d)); } return; } // một nấc là một cảnh
  if (yen) { tong = 0; khoaVuot = false; } // bàn di chuột: một cú vuốt là một cảnh, phần trớn còn lại bỏ qua
  if (khoaVuot) { if (t - lucBuoc > 650 && Math.abs(d) > nhoNhat * 2.2 + 6) { khoaVuot = false; tong = 0; } else { nhoNhat = Math.min(nhoNhat, Math.abs(d)); return; } }
  tong += d; if (Math.abs(tong) > 34) { buocToi(Math.sign(tong)); khoaVuot = true; nhoNhat = Math.abs(d); lucBuoc = t; tong = 0; }
}, { passive: false });
/* Mở thẳng link có #...: trình duyệt tự cuộn tới mép trên của chặng, nên giữ trang ở đúng trạm cho tới khi người xem tự chạm vào */
for (const k of ['wheel', 'pointerdown', 'touchstart', 'keydown']) addEventListener(k, () => { moHash = null; }, { passive: true, capture: true });
addEventListener('hashchange', () => { const d = dich.get(decodeURIComponent(location.hash.slice(1))); if (d != null) setTimeout(() => di(d), 60); });
addEventListener('scroll', () => { const s = scrollY / H; if (Math.abs(scrollY - tuGhi) < 2) return; if (moHash != null) { y = cam = camCu = moHash; v = 0; hut = null; daTram = true; ghiCuon(); return; } huong = Math.sign(s - y) || huong; y = s; v = 0; hut = null; lucCham = performance.now(); daTram = false; }, { passive: true });
addEventListener('touchstart', () => { chamTay = true; dungTay(performance.now()); v = 0; }, { passive: true }); for (const k of ['touchend', 'touchcancel']) addEventListener(k, () => { chamTay = false; lucCham = performance.now(); }, { passive: true });
function di(den) { // bấm menu: gần thì trôi tới, xa thì cắt thẳng, không chạy qua các cảnh ở giữa
  den = kep(den, 0, yMax); const xa = den - y, h = Math.sign(xa); if (Math.abs(xa) < .002) return; nhaGa(); if (Math.abs(xa) < 1.9 || !daHien) return nham(den, h);
  const c = cuaAi(den); while (dungVat(c)); gl.bindFramebuffer(gl.FRAMEBUFFER, khung.f); gl.bindTexture(gl.TEXTURE_2D, anhCu.t); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 0, 0, RW, RH, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); anhCu.w = RW; anhCu.h = RH;
  cat = { luc: performance.now(), k: c === dau ? NHAN.lao : h > 0 ? NHAN.roi : NHAN.nguoc }; y = cam = camCu = den - .3 * h; v = 0; hut = null; ghiCuon(); nham(den, h);
}
addEventListener('keydown', e => {
  if (dangMo() || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select')) return; const nut = e.target.closest('a,button'), k = e.key;
  if (k === ' ' && nut) return; const h = { PageDown: 1, PageUp: -1, ArrowDown: 1, ArrowUp: -1, ' ': e.shiftKey ? -1 : 1 }[k];
  if (k === 'Home') di(0); else if (k === 'End') di(yMax); else if (!h) return; else if (oDs()) { dungTay(performance.now()); v = kep(v + h * (k[0] === 'A' ? .8 : 2), -5, 5); } else if (!e.repeat || performance.now() - lucBuoc > 420) { lucBuoc = performance.now(); buocToi(h); } e.preventDefault();
});
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = decodeURIComponent(a.hash.slice(1)); if (!dich.has(id)) return; e.preventDefault(); di(dich.get(id)); history.replaceState(null, '', a.hash); });
document.addEventListener('focusin', e => { const c = chang.find(c => c.el.contains(e.target)); if (!c || !e.target.matches(':focus-visible')) return; const li = e.target.closest('li[id]'), r = dich.get(li?.id) ?? c.tram[0]; if (r != null && Math.abs(r - y) > .2) di(r); });

/* ---------- Bàn đạp ga và tiếng ---------- */
const chanGa = $('.chan-ga'), nhanGa = $('span', chanGa), vong = $('.di', chanGa), nutTieng = $('.tieng'); let hen = 0;
const nhaGa = () => { clearTimeout(hen); if (giuGa) { giuGa = false; lucCham = performance.now(); } goc.classList.remove('dang-ga'); };
const damGa = () => { if (y >= yMax - .02) return; hut = null; giuGa = true; daTram = false; huong = 1; goc.classList.add('dang-ga'); };
chanGa.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (y >= yMax - .02) return di(0); chanGa.setPointerCapture?.(e.pointerId); damGa(); });
chanGa.addEventListener('keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; y >= yMax - .02 ? di(0) : damGa(); }); chanGa.addEventListener('keyup', nhaGa); chanGa.addEventListener('blur', nhaGa); chanGa.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || dangMo() || e.target.closest('a,button,dialog,.phan')) return; hen = setTimeout(damGa, 170); });
for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, nhaGa);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') chuot = [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2]; }, { passive: true });
/* Mỗi cảnh một tiếng thu thật, hòa vào nhau theo cú chuyển cảnh. Chỉ tải khi người xem bật tiếng. */
let am = null;
const taiTieng = ten => am.kho[ten] ||= fetch(`tieng/${ten}.mp3`).then(r => r.arrayBuffer()).then(b => am.x.decodeAudioData(b)).catch(() => null);
function dungAm() {
  const x = new (window.AudioContext || window.webkitAudioContext)(), tong = x.createGain(), nen = x.createDynamicsCompressor(), n = x.sampleRate, on = x.createBuffer(1, n * 2, n), d = on.getChannelData(0); let q = 0; for (let i = 0; i < d.length; i++) { q = (q + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = q * 3.2; }
  tong.gain.value = 0; tong.connect(nen).connect(x.destination); am = { x, tong, kho: {}, canh: new Map(), bat: false, lucTach: 0, cu: '' };
  const ln = am.locNhac = x.createBiquadFilter(), ls = am.tram = x.createBiquadFilter(), tn = am.toNhac = x.createGain(), ld = x.createBiquadFilter(), dn = am.do = x.createAnalyser(); ln.type = 'lowpass'; ln.frequency.value = 18000; ln.Q.value = .8; ls.type = 'lowshelf'; ls.frequency.value = 95; ls.gain.value = 0; tn.gain.value = .85; ld.type = 'lowpass'; ld.frequency.value = 95; dn.fftSize = 1024; am.mau = new Float32Array(1024); am.day = .1; ln.connect(ls).connect(tn).connect(tong); ls.connect(ld).connect(dn); am.nhieu = on;
  const g = x.createBufferSource(), loc = am.loc = x.createBiquadFilter(); g.buffer = on; g.loop = true; loc.type = 'bandpass'; loc.Q.value = .6; am.gio = x.createGain(); am.gio.gain.value = 0; g.connect(loc).connect(am.gio).connect(tong); g.start();
  // Tiếng một lá chữ lật: nhựa đập "tách", nảy nhẹ một lần, kèm tiếng vỏ gỗ
  am.tach = Array.from({ length: 5 }, () => { const b = x.createBuffer(1, n * .05 | 0, n), o = b.getChannelData(0), f = 820 + Math.random() * 520, nay = .0055 + Math.random() * .004; let c = 0; for (let i = 0; i < o.length; i++) { const t = i / n, r = Math.random() * 2 - 1, cao = r - c; c = r; const p = u => u < 0 ? 0 : Math.exp(-u / .0011) * cao * .75 + Math.exp(-u / .006) * Math.sin(6.283 * f * u) * .34 + Math.exp(-u / .016) * Math.sin(6.283 * 205 * u) * .22; o[i] = p(t) + p(t - nay) * .4; } return b; });
  const vang = am.vang = x.createConvolver(), ir = x.createBuffer(2, n * .9 | 0, n); for (let k = 0; k < 2; k++) { const o = ir.getChannelData(k); for (let i = 0; i < o.length; i++) o[i] = (Math.random() * 2 - 1) * Math.exp(-i / n / .2) * .5; } vang.buffer = ir; const gv = x.createGain(); gv.gain.value = .16; vang.connect(gv).connect(tong);
}
function phat(b, to, nhanh, lech) { const x = am.x, g = x.createBufferSource(), k = x.createGain(), p = x.createStereoPanner(); g.buffer = b; g.playbackRate.value = nhanh; k.gain.value = to; p.pan.value = lech; g.connect(k).connect(p); p.connect(am.tong); p.connect(am.vang); g.start(); }
// Ba bài như ba đài trên radio trong xe. Mỗi bài có đoạn vào, tới "dau" thì bass rơi, rồi lặp từ "dau" tới "cuoi" cho khớp nhịp.
const NHAC = JSON.parse($('#ds-nhac')?.textContent || '[]'), nutDoi = $('.doi'); let bai = 0, henTen = 0;
function moNhac(i) {
  bai = i; const n = NHAC[i]; if (!n) return; taiTieng(n.file).then(b => { if (!b || bai !== i) return; const x = am.x, g = x.createBufferSource(), k = x.createGain(), cu = am.dangMo; g.buffer = b; g.loop = true; g.loopStart = n.dau; g.loopEnd = n.cuoi; g.connect(k).connect(am.locNhac);
    if (cu) { cu.k.gain.setTargetAtTime(0, x.currentTime, .05); cu.g.stop(x.currentTime + .4); const r = x.createBufferSource(), kr = x.createGain(), lr = x.createBiquadFilter(); r.buffer = am.nhieu; lr.type = 'bandpass'; lr.frequency.setValueAtTime(700, x.currentTime); lr.frequency.exponentialRampToValueAtTime(3800, x.currentTime + .3); lr.Q.value = 1.4; kr.gain.setValueAtTime(1.1, x.currentTime); kr.gain.setTargetAtTime(0, x.currentTime + .2, .05); r.connect(lr).connect(kr).connect(am.tong); r.start(0, Math.random()); r.stop(x.currentTime + .6); }
    g.start(x.currentTime + (cu ? .28 : 0)); am.dangMo = { g, k }; clearTimeout(henTen); nutDoi.textContent = n.ten; henTen = setTimeout(() => { nutDoi.textContent = 'Đổi bài'; }, 3200); });
}
nutDoi?.addEventListener('click', () => moNhac((bai + 1) % NHAC.length));
let dap = 0; // độ mạnh của cú bass vừa rơi, 0 tới 1, dùng để đèn trong cảnh nháy theo
function doBass(dt) { let to = 0; if (am?.bat && am.dangMo) { am.do.getFloatTimeDomainData(am.mau); for (const s of am.mau) to += s * s; to = Math.sqrt(to / 1024); am.day = pha(am.day, to, theo(2.2, dt)); } const moi = to > .02 ? kep((to / (am.day + .015) - 1.05) * 1.5) : 0; dap = moi > dap ? pha(dap, moi, theo(38, dt)) : dap * Math.exp(-dt / .17); }
function keuTach(o) { if (!am?.bat) return; const t = performance.now(); if (t - am.lucTach < 7) return; am.lucTach = t; phat(am.tach[Math.random() * 5 | 0], .16 + Math.random() * .2, .82 + Math.random() * .4, kep((o.lechTai ??= o.getBoundingClientRect().left / W * 2 - 1), -.8, .8)); }
/* Tiếng tự bật. Trình duyệt chặn âm thanh cho tới khi người xem bấm, chạm hay gõ phím lần đầu, nên thử bật ngay lúc mở trang, bị chặn thì bật ở cú bấm đầu tiên. Ai đã tắt thì lần sau vào vẫn tắt. */
const nho = v => { try { return v == null ? localStorage.getItem('tieng') : localStorage.setItem('tieng', v); } catch { return null; } }; let muonTieng = nho() !== 'tat';
function veNutTieng() { const b = !!am?.bat, t = b ? 'Tắt tiếng' : 'Bật tiếng'; nutTieng.setAttribute('aria-label', t); nutTieng.title = t; nutTieng.classList.toggle('mo', b); nutTieng.classList.toggle('cho', muonTieng && !b); if (nutDoi) nutDoi.hidden = !b || NHAC.length < 2; }
function datTieng(bat) { if (!am) dungAm(); am.bat = bat; if (bat) am.x.resume(); am.tong.gain.setTargetAtTime(bat ? .84 : 0, am.x.currentTime, .25); if (bat && daLat) { daLat = false; latBang(); } if (bat && !am.dangMo) moNhac(bai); veNutTieng(); }
nutTieng.addEventListener('click', () => { muonTieng = !am?.bat; nho(muonTieng ? 'bat' : 'tat'); datTieng(muonTieng); });
function thuMo(e) { if (!muonTieng || am?.bat || document.hidden || e?.target?.closest?.('.tieng')) return; if (!am) dungAm(); const xong = () => { if (am.x.state === 'running' && muonTieng && !am.bat && !document.hidden) datTieng(true); }; am.x.resume().then(xong, () => {}); xong(); }
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, thuMo, { passive: true, capture: true });
// Hình hiện xong mới chuẩn bị tiếng, để không giành mạng với phim
function sanTieng() { veNutTieng(); if (!muonTieng) return; thuMo(); if (am && !navigator.connection?.saveData) { if (NHAC[bai]) taiTieng(NHAC[bai].file); taiTieng(DS[dau.phim]?.tieng || 'pho-dem'); } }
// a, b: cảnh đang rời và cảnh đang tới; T: đã sang được bao nhiêu
function keuTheo(t, a, b, T) {
  if (!am?.bat) return; const n = am.x.currentTime, dat = (p, g, k = .15) => p.setTargetAtTime(g, n, k), can = new Map(); const cong = (c, w) => { const f = c && DS[c.phim]?.tieng; if (f) can.set(f, (can.get(f) || 0) + w); }; cong(a, b ? 1 - T : 1); cong(b, T);
  for (const [f] of can) if (!am.canh.has(f)) { const k = { g: am.x.createGain(), nguon: null }; k.g.gain.value = 0; k.g.connect(am.tong); am.canh.set(f, k); taiTieng(f).then(buf => { if (!buf || am.canh.get(f) !== k) return; const g = k.nguon = am.x.createBufferSource(); g.buffer = buf; g.loop = true; g.loopStart = .1; g.loopEnd = buf.duration - .3; g.connect(k.g); g.start(0, .1); }); }
  for (const [f, k] of am.canh) { const w = can.get(f) || 0; dat(k.g.gain, w * (.75 + t * .5) * (am.dangMo ? .5 : 1), .12); if (k.nguon) dat(k.nguon.playbackRate, 1 + t * .16); k.im = w ? 0 : k.im || n; if (k.im && n - k.im > 1.5) { k.nguon?.stop(); k.g.disconnect(); am.canh.delete(f); } }
  dat(am.loc.frequency, 260 + t * 1500, .1); dat(am.gio.gain, Math.max(0, t - .12) * (.55 + mucGa * .5), .1);
  const mo = c => Math.log(DS[c?.phim]?.loa || 18000), bop = b ? Math.sin(Math.PI * T) ** 2 * .72 * (1 - mucGa) : 0; dat(am.locNhac.frequency, Math.exp(pha(pha(mo(a || b), mo(b || a), T), Math.log(420), bop)), .045); dat(am.tram.gain, mucGa * 5.5, .2); dat(am.toNhac.gain, .82 + mucGa * .16, .2);
  const moi = (T > .5 && b ? b : a)?.phim; if (moi && moi !== am.cu) { am.cu = moi; const f = DS[moi]?.bao; if (f) taiTieng(f).then(u => u && setTimeout(() => am.bat && am.cu === moi && phat(u, .5, 1, 0), 650)); }
}
document.addEventListener('visibilitychange', () => { if (am?.bat) document.hidden ? am.x.suspend() : am.x.resume(); else if (daHien) thuMo(); });

/* ---------- Bảng lật ở nhà ga ---------- */
const bang = $('.ga'), oLat = bang ? $$('.la i', bang) : [], CHU = 'ABCDEGHIKLMNOPQRSTUVXY0123456789'; let daLat = false;
oLat.forEach(o => { o.dataset.c = o.textContent; });
function datBang() { if (!bang) return; bang.style.removeProperty('--c'); let o = parseFloat(getComputedStyle(oLat[0] || bang).width) || 20; const cho = H - (doc ? 190 : 170); for (let i = 0; i < 24 && bang.offsetHeight > cho && o > 9; i++) { o *= .94; bang.style.setProperty('--c', o + 'px'); } }
function latO(o, n) { if (o.dang) return; o.dang = true; o.classList.add('lat'); const b = () => { keuTach(o); if (--n > 0) { o.textContent = CHU[Math.random() * CHU.length | 0]; setTimeout(b, 62); } else { o.textContent = o.dataset.c; o.classList.remove('lat'); o.dang = false; } }; setTimeout(b, 62); }
function latBang() { if (daLat) return; daLat = true; oLat.forEach((o, i) => latO(o, 5 + (i * 7 % 11) + (i / 6 | 0) % 14)); }
if (bang) $$('.la', bang).forEach(l => l.parentNode.addEventListener('pointerenter', () => $$('i', l).forEach((o, i) => latO(o, 3 + i % 5 + (Math.random() * 3 | 0))))); // rê chuột vào chữ nào thì chữ đó lật lại

/* ---------- Màn đầu: tấm cam khoét chữ, lao qua chữ I ---------- */
const mieng = $$('svg.khoet', dau.el).map(s => ({ el: s, p: new Path2D($('path', s).getAttribute('d')), hop: s.getAttribute('viewBox').split(' ').map(Number), i: s.dataset.i.split(',').map(Number) })), thuong = $('.chu-thuong'); let khoaCat = '';
function veMatNa(p) {
  const c = matNa.c, x = c.getContext('2d', { alpha: false }), k = Math.min(1, 1500 / Math.max(W, H)), cw = Math.round(W * k), ch = Math.round(H * k), khoa = `${p.toFixed(4)},${cw},${ch}`; if (khoa === khoaCat) return; khoaCat = khoa; if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#fff'; const e = p * p * (1.6 - .6 * p), m = mieng.find(m => m.el.clientWidth || m.el.getBoundingClientRect().width);
  if (m) {
    const b = m.el.getBoundingClientRect(), top = b.top, s0 = Math.min(b.width / m.hop[2], b.height / m.hop[3]), x0 = b.left + (b.width - m.hop[2] * s0) / 2 - m.hop[0] * s0, y0 = top + (b.height - m.hop[3] * s0) / 2 - m.hop[1] * s0;
    const [a0, a1, a2, a3] = m.i, s1 = Math.max(W / (a2 - a0), H / (a3 - a1)) * 1.12, s = s0 * Math.pow(s1 / s0, e), cx = (a0 + a2) / 2, cy = (a1 + a3) / 2, f = (s - s0) / (s1 - s0), q = pha(e, f, .5), X = pha(x0 + cx * s0, W / 2, q), Y = pha(y0 + cy * s0, H / 2, q);
    x.setTransform(s * k, 0, 0, s * k, (X - cx * s) * k, (Y - cy * s) * k); x.fill(m.p);
  } else if (thuong) { const b = thuong.getBoundingClientRect(), co = parseFloat(getComputedStyle(thuong).fontSize), s = Math.pow(60, e); x.setTransform(k, 0, 0, k, 0, 0); x.translate(pha(b.left + b.width / 2, W / 2, e), pha(b.top + b.height / 2, H / 2, e)); x.scale(s, s); x.font = `800 ${co}px To,Doc,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(thuong.dataset.chu, 0, 0); if (e > .86) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = muot(.86, 1, e); x.fillRect(0, 0, cw, ch); x.globalAlpha = 1; } }
  gl.bindTexture(gl.TEXTURE_2D, matNa.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
}

/* ---------- Một vật đi tới, đứng lại, rồi vụt qua ---------- */
function quang(s, truoc = .55, sau = .3) { const nhe = -s * 1.1; if (s < -GIU) { const k = (-s - GIU) / truoc; return { k, off: 46 * Math.pow(k, 2.1) + nhe, hien: k < 1 }; } if (s > GIU) { const k = (s - GIU) / sau; return { k: -k, off: -15 * Math.pow(k, 1.9) + nhe, hien: k < 1 }; } return { k: 0, off: nhe, hien: true }; }
const MAU = { kem: [1, .945, .86], cam: [1, .36, .21], vang: [1, .76, .2], bac: [.84, .9, 1], dong: [1, .6, .34], sang: [1, .9, .7] };
function veVat(c, gio, cx, cy, nghieng) {
  const { t, A, troi } = goc0(), tt = t * (1 + toc * (.05 + .17 * mucGa)), P0 = [1 / (tt * A), 0, 0, 0, 0, 1 / tt, 0, 0, 0, -troi, -1.0015, -1, 0, 0, -.3, 0], P = nhan(nhan(P0, quay(0, 0, nghieng)), oDau(-cx, -cy, 0, quay(0, 0, 0))), u = mVat.u;
  gl.useProgram(mVat.p); gl.bindVertexArray(vao); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(u.uP, false, P); gl.uniform1f(u.uGio, gio);
  const ve = (o, M, loai, an, phan) => { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1f(u.uLoai, loai); gl.uniform1f(u.uAn, an); gl.uniform1f(u.uPhan, phan); gl.drawElements(gl.TRIANGLES, LX * LY * 6, gl.UNSIGNED_SHORT, 0); };
  const ds = c.vat.map(o => ({ o, s: cam - o.tam, ...quang(cam - o.tam, ...(c.loai === 'giai' ? [.6, .5] : [])) })).filter(q => q.hien && q.o.t).sort((a, b) => (b.off + b.o.xa) - (a.off + a.o.xa) || b.o.loai - a.o.loai);
  for (const q of ds) {
    const { o, s, k, off } = q, ngang = c.di === 'ngang'; let x = o.x, yy = o.y, z = -(o.xa + (ngang ? 0 : off)), an = kep((1 - k) * 3.2) * heAn, rx = 0, ry = o.xoay || 0, rz = 0;
    if (ngang) { x += off * (off > 0 ? .42 : 1.25) * (o.loai ? 1.12 : 1) * c.ben; an = heAn; }
    if (c.di === 'bay') { yy += off > 0 ? -off * .1 : -off * .16; rz = kep(off * .012, -.3, .3) + Math.sin(gio * .7) * .012; x += Math.sin(gio * .5) * .05; }
    if (o.loai === 2) { rx = -Math.PI / 2; z = -(o.xa + off); }
    if (z > -.35 && o.loai !== 2) continue; if (!ngang && o.loai !== 2) an *= muot(-.4, -2.2, z);
    const M = nhan(oDau(x, yy, z, quay(0, 0, 0)), quay(rx, ry, rz)); gl.uniform2f(u.uK, o.w, o.h); gl.uniform1f(u.uCong, o.cong || 0); gl.uniform1f(u.uSong, c.di === 'bay' && o.loai === 0 ? .55 + toc * 1.4 : 0); gan(0, o.t, u.uH);
    if (o.loai === 0) {
      const ti = (o.w / o.h) * (1 - .056) / (1 - .056 * o.w / o.h), hi = o.iw / o.ih; let C; if (hi < ti) { const h = hi / ti, dau0 = c.loai === 'giai' ? (1 - h) / 2 : Math.min(1 - h, h * 2.6) * (.5 - .5 * Math.cos(Math.max(0, o.dem - 1.4) * .2)); C = [0, dau0, 1, h]; } else { const w = ti / hi; C = [(1 - w) / 2, 0, w, 1]; }
      o.dem = Math.abs(s) < .5 ? (o.dem || 0) + dtNay : 0; o.sang = pha(o.sang, o.a?.matches(':hover') ? 1 : 0, .12); gl.uniform4f(u.uC, ...C); gl.uniform1f(u.uSang, .8 + o.sang * .18 - toc * .2);
      if (c.di === 'toi') { const Ml = nhan([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], M); ve(o, Ml, 0, an, .75); if (c.loai === 'du-an' && o.y - o.h / 2 > .1) for (const b of [-.32, .32]) { const cao = o.y - o.h / 2 + .05, xb = x + Math.cos(ry) * b * o.w, zb = z - Math.sin(ry) * b * o.w - .05; gl.uniform2f(u.uK, .1, cao); gl.uniform1f(u.uCong, 0); ve(o, oDau(xb, cao / 2, zb, quay(0, 0, 0)), 3, an, 0); } gl.uniform2f(u.uK, o.w, o.h); gl.uniform1f(u.uCong, o.cong || 0); }
      ve(o, M, 0, an, 0); datBien(o, nhan(P, M), Math.abs(s) < GIU + .16);
    } else {
      const m = o.hang ? MAU[o.hang] || MAU.sang : ngang ? MAU.cam : MAU.kem; gl.uniform3f(u.uMau, ...m); gl.uniform1f(u.uSang, 1); gl.uniform4f(u.uC, 0, 0, 1, 1);
      if (c.loai === 'giai' && !o.kem && !o.hang) ve(o, nhan([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * Math.min(0, o.y - o.h / 2 - .03), 0, 1], M), 1, an, .5); /* bóng soi từ mép dưới của chữ */ ve(o, M, o.loai, an, 0);
    }
  }
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
}
// Đặt đường link trong suốt trùng lên biển để bấm được
function datBien(o, M, hien) { const a = o.a; if (!a) return; a.classList.toggle('hien', hien); if (!hien) return; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [i, j] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) { const X = i * o.w, Y = j * o.h, Z = (o.cong || 0) * o.w, w = M[3] * X + M[7] * Y + M[11] * Z + M[15], x = (M[0] * X + M[4] * Y + M[8] * Z + M[12]) / w, yy = (M[1] * X + M[5] * Y + M[9] * Z + M[13]) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); } a.style.cssText = `left:${(x0 + 1) * 50}%;top:${(1 - y1) * 50}%;width:${(x1 - x0) * 50}%;height:${(y1 - y0) * 50}%`; }

/* ---------- Chữ thường và nút trên màn hình ---------- */
const menu = $('.menu'), mucMenu = $$('.menu a').map(a => ({ a, id: a.hash.slice(1) }));
function datChu() {
  for (const c of chang) {
    if (c.loai === 'khac') continue; const co = cam > c.tu - .3 && cam < c.den + .3; if (co !== c.co) { c.co = co; c.san.classList.toggle('hien', co); } if (!co) continue;
    if (c === dau) { const p = kep(cam / (c.den - .3)); c.san.style.setProperty('--o', 1 - muot(.02, .2, p)); c.san.classList.toggle('mo', p > .16); }
    else if (c.loai === 'du-an') { const s = cam - c.tram[0], o = 1 - muot(GIU + .02, GIU + .24, Math.abs(s)); c.san.style.setProperty('--o', o); c.san.style.setProperty('--y', (-s * 34).toFixed(2) + 'vh'); c.san.classList.toggle('mo', o < .3); }
    else if (c.loai === 'giai') { const a = c.tram[0], b = c.tram.at(-1); c.san.style.setProperty('--o', muot(a - .42, a - .12, cam) * (1 - muot(b + .15, b + .4, cam))); $$('li', c.el).forEach((l, i) => l.style.setProperty('--p', 1 - muot(.15, .32, Math.abs(cam - c.tram[i])))); $$('.cham-giai i', c.el).forEach((l, i) => l.style.setProperty('--p', 1 - muot(.2, .6, Math.abs(cam - c.tram[i])))); }
    else if (c.loai === 'ky-nang') { const s = cam - c.tram[0], o = muot(-.62, -.12, s); c.san.style.setProperty('--o', o * (1 - muot(.2, .5, s))); c.san.style.setProperty('--q', o); c.san.style.setProperty('--z', muot(.12, .6, s)); if (s > -.45 && s < .5) latBang(); else daLat = false; }
    else if (c === cuoi) { const o = muot(c.tu + .4, yMax - .12, cam); c.san.style.setProperty('--o', o); c.san.classList.toggle('mo', o < .3); }
  }
  const nay = chang.findLast(c => c.tu <= cam + .02 && c.loai !== 'qua') || dau, nhom = nay.loai === 'du-an' ? 'du-an' : nay.el.id; for (const m of mucMenu) m.id === nhom && nhom !== 'dau' ? m.a.setAttribute('aria-current', 'true') : m.a.removeAttribute('aria-current');
  goc.classList.toggle('tren-cam', cam < (dau.den - TRUOC) * .55); goc.classList.toggle('o-cuoi', y >= yMax - .02); const n = y >= yMax - .02 ? 'Về đầu' : 'Giữ ga'; if (nhanGa.textContent !== n) { nhanGa.textContent = n; chanGa.setAttribute('aria-label', n === 'Giữ ga' ? 'Giữ để chạy tới' : 'Về đầu trang'); }
  vong.style.strokeDashoffset = 1 - kep(cam / yMax); chanGa.style.setProperty('--t', kep(toc).toFixed(3)); menu.classList.toggle('co-nen', trongDs(cam));
}

/* ---------- Vòng lặp ---------- */
const itDong = matchMedia('(prefers-reduced-motion:reduce)').matches; let dtNay = 0, truoc = performance.now(), nhip = 0, lucDung = 0, lucMo = 0, dungXong = false, vMuot = 0, cham = 0, lanCham = 0, daHien = false; const luc0 = truoc, hamNong = chang.filter(c => c.i && !['qua', 'khac'].includes(c.loai)).map(c => c.san); let lucHam = 0;
function buoc(t) {
  requestAnimationFrame(buoc); const that = (t - truoc) / 1000, dt = dtNay = kep(that, .001, .05); truoc = t; const gio = (t - luc0) / 1000;
  // Máy yếu thì giảm độ nét dần, không để giật
  if (that < .2) { cham = pha(cham, that, .05); if (cham > .022 && khoNet > .55 && t - lanCham > 1500 && gio > 3) { khoNet *= .86; lanCham = t; datKho(); } }
  // Đi
  mucGa = pha(mucGa, giuGa ? 1 : 0, theo(3, dt));
  if (!chamTay && !dangMo()) {
    if (giuGa) { const g = Math.min(...tram().map(m => Math.abs(m - y - .1))); v = pha(v, pha(.9, 2.7, muot(.1, .8, g)), theo(v < 1 ? 1.6 : 3, dt)); if (y >= yMax - .001) nhaGa(); }
    else {
      if (hut == null && !daTram && t - lucCham > 150 && !trongDs(y) && Math.abs(v) < 1.6) { let g = 99, r = null; for (const m of tram()) { const d = m - y, s = Math.abs(d) + (d * huong < Math.abs(v) * .2 - .07 ? 9 : 0); if (s < g) { g = s; r = m; } } if (r != null) nham(r, huong); }
      if (hut != null) { dem += (hut - dem) * theo(9, dt); v += ((dem - y) * om * om - 2 * om * v) * dt; if (Math.abs(hut - y) < .0008 && Math.abs(v) < .005) { y = hut; v = 0; daTram = true; hut = null; ghiCuon(); } } else v *= Math.exp(-dt / .44);
    }
    if (Math.abs(v) > .0005) { y += v * dt; if (y < 0 || y > yMax) { y = kep(y, 0, yMax); v = 0; } ghiCuon(); }
  }
  cam = pha(cam, y, theo(14, dt)); const vt = Math.abs(cam - camCu) / dt; vMuot = pha(vMuot, (cam - camCu) / dt, theo(5, dt)); camCu = cam; const tn = kep(vt / 3.1, 0, 1.25); toc = pha(toc, tn, theo(tn > toc ? 9 : 2.6, dt)); nhin = [pha(nhin[0], chuot[0], theo(3, dt)), pha(nhin[1], chuot[1], theo(3, dt))];
  if (document.hidden) return; datChu();
  // Chọn phim: đang trong lúc chuyển thì cần cả hai đoạn
  let nay = chang.findLast(c => c.tu <= cam) || dau, a = nay, b = null, T = 0; const sauKe = chang.find(c => c.i && cam > c.tu - TRUOC && cam < c.tu + SAU); if (sauKe) { a = chang[sauKe.i - 1]; b = sauKe; T = kep((cam - b.tu + TRUOC) / (TRUOC + SAU)); T = T * T * (3 - 2 * T); }
  let k = b?.vao; if (cat) { const p = kep((t - cat.luc) / 1250), e = 1 - (1 - p ** 1.7) ** 3; if (p < 1) { b = nay; T = e; k = cat.k; } else cat = null; }
  heAn = cat ? muot(.5, .92, T) : 1; // nhảy bằng menu: chữ và biển hiện sau khi cảnh mới đã phủ
  keuTheo(toc, cat ? null : a, b, T); if (!itDong) doBass(dt);
  // Mở hay đóng một đoạn phim làm khựng hình chừng 0,1 giây, nên chỉ làm lúc đứng yên ở trạm, mỗi lần một đoạn. Đang chạy thì chỉ mở đoạn cần ngay.
  const quanh = (doc ? [0, 1, 2] : [0, 1, 2, 3, -1]).map(k => chang[nay.i + k]?.phim).filter(Boolean); phim(a.phim); if (b) phim(b.phim);
  if (toc < .02 && t - lucMo > 220) { const moi = quanh.find(k => !kho.has(k)), cu = [...kho.keys()].find(k => k !== a.phim && k !== b?.phim && !quanh.includes(k)); if (moi) { phim(moi); lucMo = t; } else if (cu) { dongPhim(kho.get(cu)); lucMo = t; } }
  else if (kho.size > (doc ? 5 : 8)) for (const [k, p] of kho) if (k !== a.phim && k !== b?.phim && !quanh.includes(k)) { dongPhim(p); break; }
  // Cảnh sắp tới được chạy trước một nhịp để lúc hiện ra đã trôi sẵn
  const rate = kep(.85 + toc * mucGa * 1.3, .85, 2), dungPhim = new Set([a.phim, b?.phim]), sapToi = new Set(chang.filter(c => cam > c.tu - TRUOC - .35 && cam < c.den + SAU + .35).map(c => c.phim)); for (const [k, p] of kho) if (p.v) { if (dungPhim.has(k) || sapToi.has(k)) { chay(p); if (Math.abs(p.rate - rate) > .14) p.v.playbackRate = p.rate = rate; if (dungPhim.has(k)) nap(p, t); } else if (!p.v.paused) p.v.pause(); }
  // Chữ lớn và biển được dựng sẵn từng cái lúc đang đứng yên, để lúc chạy không khựng
  if (coChu && !dungXong && (toc < .03 ? t - lucDung > 70 : true)) { lucDung = t; const ds = toc < .03 ? [...chang].sort((p, q) => Math.abs(p.i - nay.i) - Math.abs(q.i - nay.i)) : [nay, chang[nay.i + 1], chang[nay.i + 2]].filter(Boolean); if (!ds.some(dungVat) && ds.length === chang.length) dungXong = true; }
  // Lần đầu hiện chữ của mỗi trạm cũng làm khựng, nên cho hiện thử gần như trong suốt ngay từ màn đầu
  if (daHien && coChu && toc < .02 && hamNong.length && t - lucHam > 140) { lucHam = t; hamNong[0].classList.contains('nong') ? hamNong.shift().classList.remove('nong') : hamNong[0].classList.add('nong'); }
  // Vẽ
  const pd = kep(cam / Math.max(.2, dau.den - TRUOC)), he = pd < 1 ? cat ? muot(0, .5, T) : 1 : 0; if (he) veMatNa(pd); const { troi } = goc0(), tam = .5 + troi / 2, pa = cat ? anhCu : phim(a.phim), pb = b ? phim(b.phim) : pa;
  const phong = (c, p) => p === anhCu ? 1 : p.zoom * (1.05 + .13 * kep((cam - c.tu) / Math.max(.5, c.den - c.tu))), u = mNen.u, trongTay = c => c.loai === 'du-an' ? 1 - muot(.2, .7, Math.abs(cam - c.tram[0])) : c.loai === 'giai' ? .55 : c.loai === 'khac' ? 1 : c === cuoi ? .55 * muot(c.tu, yMax, cam) : c.loai === 'ky-nang' ? .3 : 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, khung.f); gl.viewport(0, 0, RW, RH); gl.useProgram(mNen.p); gl.bindVertexArray(trongKhong);
  gan(0, pa.t, u.uA); gan(1, pb.t, u.uB); gan(2, matNa.t, u.uCat); gan(3, pa.t0 || pa.t, u.uA0); gan(4, pb.t0, u.uB0); gl.uniform2f(u.uMo, tron(pa, t), tron(pb, t)); gl.uniform2f(u.uDi, k ? k[1] : 0, k ? k[2] : 0); gl.uniform2f(u.uR, RW, RH); gl.uniform2f(u.uSA, pa.w, pa.h); gl.uniform2f(u.uSB, pb.w, pb.h); gl.uniform2f(u.uFA, ...(cat ? [.5, .5] : tieu(a, pa))); gl.uniform2f(u.uFB, ...tieu(b || a, pb)); gl.uniform2f(u.uChuot, nhin[0], nhin[1]);
  const den = 1 + dap * .2, nay2 = 1 + dap * .014; gl.uniform4f(u.uMA, pa.c.sang * den, pa.c.dam, phong(a, pa) * nay2, cat ? 0 : trongTay(a)); gl.uniform4f(u.uMB, pb.c.sang * den, pb.c.dam, (b ? phong(b, pb) : 1) * nay2, b ? trongTay(b) : 0); gl.uniform1f(u.uT, T); gl.uniform1f(u.uHe, he); gl.uniform1f(u.uTam, tam); gl.uniform1i(u.uK, k ? k[0] : -1); gl.uniform3f(u.uCam, 1, .357, .208); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const nghieng = a.di === 'bay' || b?.di === 'bay' ? Math.sin(cam * 3) * .04 + vMuot * .012 : 0; for (const c of chang) if (c.vat.length && cam > c.tu - .4 && cam < c.den + .4) veVat(c, gio, nhin[0] * .22, CAO + nhin[1] * .1, nghieng);
  if (toc < .03) { const o = chang.flatMap(c => c.vat).find(o => o.t && !o.am); if (o) thuVat(o); }
  gl.bindTexture(gl.TEXTURE_2D, khung.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(mSau.p); gl.bindVertexArray(trongKhong); const w = mSau.u, ng = c => c?.di === 'ngang' ? 1 : 0; gan(0, khung.t, w.uS);
  gl.uniform2f(w.uR, RW, RH); gl.uniform2f(w.uHuong, b ? pha(ng(a), ng(b), T) : ng(a), 0); gl.uniform1f(w.uNhoe, Math.pow(kep((toc - .2) / .8, 0, 1.2), 1.4) * (he ? .1 * muot(.2, .8, pd) : .05 + .25 * mucGa)); gl.uniform1f(w.uTam, tam); gl.uniform1f(w.uGio, gio); gl.uniform1f(w.uGiay, he ? 1 - muot(.35, .95, pd) : 0); gl.uniform1f(w.uRung, kep(toc - .75) * 1.4 * mucGa); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (!daHien && (pa.chay || pa.w > 16)) { daHien = true; napBia(); goc.classList.add('da-ve'); setTimeout(sanTieng, 900); }
}
function ghiCuon() { tuGhi = y * H; scrollTo(0, tuGhi); tuGhi = scrollY; }

/* ---------- Bắt đầu ---------- */
history.scrollRestoration = 'manual'; datKho(); doChang(); if (location.hash && dich.has(decodeURIComponent(location.hash.slice(1)))) { y = cam = camCu = moHash = dich.get(decodeURIComponent(location.hash.slice(1))); daTram = true; ghiCuon(); setTimeout(() => { moHash = null; }, 4000); } else { y = cam = camCu = kep(scrollY / H, 0, yMax); }
const mauChu = $$('.tieu,.chu-thuong').map(e => e.textContent).join('') + 'AĐạ-';
Promise.race([Promise.all([document.fonts.load('800 100px To', mauChu), document.fonts.load('800 100px Doc', mauChu)]), new Promise(r => setTimeout(r, 4000))]).catch(() => {}).then(() => { coChu = true; khoaCat = ''; doChang(); });
new ResizeObserver(() => { const r = y / Math.max(yMax, .001); doChang(); if (!daTram) return; y = cam = camCu = kep(tram().reduce((g, m) => Math.abs(m - r * yMax) < Math.abs(g - r * yMax) ? m : g, 0), 0, yMax); ghiCuon(); }).observe(document.body);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
window.__trang = { di, nhac: () => ({ bai, dap, loc: am?.locNhac.frequency.value, tram: am?.tram.gain.value }), nhay: p => { y = cam = camCu = p; v = 0; daTram = true; hut = cat = null; ghiCuon(); }, xem: () => ({ y, v, toc, yMax, chang: chang.map(c => [c.el.id, c.tu, c.tram]) }) };
requestAnimationFrame(buoc);
})();
