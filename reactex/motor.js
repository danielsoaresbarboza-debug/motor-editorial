/* Motor de vídeo do Reactex: imagem (WebGL), cortes de silêncio, rosto e som. Mesmo código do Reactex do Vertex (1.39). */
(() => {
const { Entrada, FonteArquivo, FORMATOS, LeitorSom, LeitorQuadros, gravaImagem, ROSTOS } = window.RXLib;
let i;
function recorte(t, x, e, r, A = { x: 0.5, y: 0.5, z: 1 }) {
  let n = e / r,
    s = Math.max(1, A.z || 1),
    a = t,
    o = t / n;
  (o > x && ((o = x), (a = x * n)), (a /= s), (o /= s));
  let F = (c, f, l) => Math.max(0, Math.min(l - f, c * l - f / 2));
  return { x: F(A.x, a, t), y: F(A.y, o, x), w: a, h: o };
}
function enquadra(t, x, e, r, A) {
  if (!t) return { x: 0.5, y: r / A > 0.8 ? 0.42 : 0.5, z: 1 };
  let n = recorte(x, e, r, A),
    s = r / A > 0.8 ? 0.4 : 0.26,
    a = Math.max(1, Math.min(1.9, (s * n.h) / t.t)),
    o = n.h / a;
  return { x: t.x / x, y: (t.y + o * (r / A > 0.8 ? 0.1 : 0.13)) / e, z: a };
}
function luzDoRosto(t, x, e) {
  let r = recorte(t.w, t.h, x, e, t.foco),
    A = t.rosto;
  if (!A) return { x: 0.5, y: 0.42, r: 0.24 };
  let n = t.w / A.w0;
  return { x: (A.x * n - r.x) / r.w, y: (A.y * n - r.y) / r.h, r: Math.max(0.13, Math.min(0.34, ((A.t * n) / r.w) * 0.62)) };
}
var FORCAS = { natural: [0, 0, 0], nitido: [0.5, 0.16, 0.05], forte: [0.85, 0.3, 0.09] },
  VERTICE = `#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`,
  PINTA_IMAGEM = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec4 r;uniform vec2 tam;uniform float escuro,lod;
vec3 g(vec2 q){return textureLod(t,clamp(q,r.xy+.5/tam,r.xy+r.zw-.5/tam),lod).rgb;}
void main(){vec2 q=r.xy+vec2(uv.x,1.-uv.y)*r.zw;if(escuro>0.){o=vec4(textureLod(t,q,5.5).rgb*escuro,1.);return;}
vec2 s=q*tam,c=floor(s-.5)+.5,f=s-c;vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d,k=c+d/m;
vec2 x0=(c-1.)/tam,x1=k/tam,x3=(c+2.)/tam;vec3 z=g(vec2(x1.x,x0.y))*m.x*a.y+g(vec2(x0.x,x1.y))*a.x*m.y+g(x1)*m.x*m.y+g(vec2(x3.x,x1.y))*e.x*m.y+g(vec2(x1.x,x3.y))*m.x*e.y;
float w=m.x*a.y+a.x*m.y+m.x*m.y+e.x*m.y+m.x*e.y;o=vec4(clamp(z/w,0.,1.),1.);}`,
  PINTA_FINAL = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform vec3 cima,baixo;uniform float corte,passo,cor;uniform vec3 luz;
float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// luz no rosto e fundo mais escuro, sombra fria e luz quente, sem mexer no vídeo comentado
vec3 cinema(vec3 c,vec2 q){vec2 d=(q-luz.xy)*vec2(1.,px.x/px.y);float r=length(d*vec2(1.,.82))/luz.z;float f=mix(1.,.5,smoothstep(.8,2.9,r));vec3 x=c*mix(1.,f,cor);float l=L(x);
x=mix(x,x*x*(3.-2.*x),.34*cor*(1.-.8*smoothstep(.45,.8,l)));x+=cor*(vec3(-.026,.006,.022)*(1.-smoothstep(0.,.5,l))*smoothstep(0.,.08,l)+vec3(.009,.001,-.007)*smoothstep(.4,.85,l)*(1.-smoothstep(.9,1.,l)));l=L(x);
return clamp(mix(vec3(l),x,1.+.13*cor),0.,1.);}
void main(){vec2 q=uv;bool c=q.y>1.-corte;vec3 k=c?cima:baixo;float y0=c?1.-corte:0.,y1=c?1.:1.-corte;vec2 lo=vec2(0.,y0)+px*.5,hi=vec2(1.,y1)-px*.5,d=px*passo;
#define G(x,y) texture(t,clamp(q+vec2(x,y)*d,lo,hi)).rgb
vec3 e=G(0.,0.);if(k.x<=0.){o=vec4(cor>0.&&!c?cinema(e,q):e,1.);return;}
vec3 a=G(0.,1.),b=G(0.,-1.),l=G(-1.,0.),r=G(1.,0.);float ma=max(L(e),max(max(L(a),L(b)),max(L(l),L(r)))),mi=min(L(e),min(min(L(a),L(b)),min(L(l),L(r))));
float w=sqrt(clamp(min(mi,1.-ma)/max(ma,.001),0.,1.))*mix(-.125,-.2,k.x)*k.x;
// chapado (pele lisa, parede, chiado) quase não recebe
w*=smoothstep(.006,.035,ma-mi);
vec3 n=(e+(a+b+l+r)*w)/(1.+4.*w);
vec3 m=vec3(0.);for(int i=0;i<8;i++){float g=float(i)*.785398;m+=texture(t,clamp(q+vec2(cos(g),sin(g))*px*passo*14.,lo,hi)).rgb;}
float lu=L(n),di=clamp(lu-L(m)*.125,-.12,.12);float cl=lu+di*k.y*(1.-abs(2.*lu-1.));cl=mix(cl,cl*cl*(3.-2.*cl),k.z*2.);
vec3 s=n*(cl/max(lu,.001));s=mix(vec3(L(s)),s,1.+k.z*1.4);o=vec4(clamp(s,0.,1.),1.);if(cor>0.&&!c)o.rgb=cinema(o.rgb,q);}`;
var PINTA_LEGENDA = `#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D t;void main(){o=texture(t,vec2(uv.x,1.-uv.y));}`;
function criaTela(t) {
  let x = t.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!x) throw Error('Este aparelho não tem o recurso de vídeo necessário (WebGL 2).');
  let e = (d) => {
      let v = x.createProgram();
      for (let [u, h] of [
        [x.VERTEX_SHADER, VERTICE],
        [x.FRAGMENT_SHADER, d],
      ]) {
        let m = x.createShader(u);
        if ((x.shaderSource(m, h), x.compileShader(m), !x.getShaderParameter(m, x.COMPILE_STATUS))) throw Error(x.getShaderInfoLog(m));
        x.attachShader(v, m);
      }
      return (x.bindAttribLocation(v, 0, 'p'), x.linkProgram(v), { p: v, u: (u) => x.getUniformLocation(v, u) });
    },
    r = e(PINTA_IMAGEM),
    A = e(PINTA_FINAL),
    pLeg = e(PINTA_LEGENDA),
    n = x.createBuffer();
  (x.bindBuffer(x.ARRAY_BUFFER, n),
    x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW),
    x.enableVertexAttribArray(0),
    x.vertexAttribPointer(0, 2, x.FLOAT, false, 0, 0));
  let s = () => {
      let d = x.createTexture();
      x.bindTexture(x.TEXTURE_2D, d);
      for (let [v, u] of [
        [x.TEXTURE_MIN_FILTER, x.LINEAR_MIPMAP_LINEAR],
        [x.TEXTURE_MAG_FILTER, x.LINEAR],
        [x.TEXTURE_WRAP_S, x.CLAMP_TO_EDGE],
        [x.TEXTURE_WRAP_T, x.CLAMP_TO_EDGE],
      ])
        x.texParameteri(x.TEXTURE_2D, v, u);
      return d;
    },
    a = [s(), s()],
    o = s(),
    tLeg = s(),
    legFeita = '',
    F = x.createFramebuffer(),
    c = 0,
    f = 0,
    l = (d, v, u, h, m, E, b, p) => {
      (x.bindTexture(x.TEXTURE_2D, a[d]),
        x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, v),
        x.generateMipmap(x.TEXTURE_2D),
        x.uniform2f(r.u('tam'), u, h));
      let C = (j, D, g, k, w, T) => {
        (x.viewport(D, t.height - g - w, k, w),
          x.uniform4f(r.u('r'), j.x / u, j.y / h, j.w / u, j.h / h),
          x.uniform1f(r.u('escuro'), T),
          x.uniform1f(r.u('lod'), Math.max(0, Math.log2(j.w / k) - 0.35)),
          x.drawArrays(x.TRIANGLES, 0, 3));
      };
      if ((C(recorte(u, h, t.width, b, p ? void 0 : m), 0, E, t.width, b, p ? 0.45 : 0), p)) {
        let j = Math.min(t.width / u, b / h),
          D = Math.round(u * j),
          g = Math.round(h * j);
        C({ x: 0, y: 0, w: u, h }, Math.round((t.width - D) / 2), E + Math.round((b - g) / 2), D, g, 0);
      }
    };
  return {
    gl: x,
    cv: t,
    desenha({ eu: d, mat: v, corte: u, forca: h = FORCAS.natural, cor: m = 0, sem: E, leg = null }) {
      (c !== t.width || f !== t.height) &&
        ((c = t.width),
        (f = t.height),
        x.bindTexture(x.TEXTURE_2D, o),
        x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR),
        x.texImage2D(x.TEXTURE_2D, 0, x.RGBA8, c, f, 0, x.RGBA, x.UNSIGNED_BYTE, null),
        x.bindFramebuffer(x.FRAMEBUFFER, F),
        x.framebufferTexture2D(x.FRAMEBUFFER, x.COLOR_ATTACHMENT0, x.TEXTURE_2D, o, 0));
      let b = u >= 1 ? f : Math.round((f * u) / 2) * 2;
      (x.bindFramebuffer(x.FRAMEBUFFER, F),
        x.viewport(0, 0, c, f),
        x.clearColor(0, 0, 0, 1),
        x.clear(x.COLOR_BUFFER_BIT),
        x.useProgram(r.p),
        v && b && l(1, v.im, v.w, v.h, v.foco, 0, b, v.inteiro),
        d && b < f && l(0, d.im, d.w, d.h, d.foco, b, f - b),
        x.bindFramebuffer(x.FRAMEBUFFER, null),
        x.viewport(0, 0, c, f),
        x.useProgram(A.p),
        x.bindTexture(x.TEXTURE_2D, o));
      let p = E ? [0, 0, 0] : h;
      (x.uniform2f(A.u('px'), 1 / c, 1 / f), x.uniform1f(A.u('passo'), Math.max(1, c / 1440)), x.uniform1f(A.u('corte'), b / f));
      {
        let C = d && b < f ? luzDoRosto(d, t.width, f - b) : { x: 0.5, y: 0.4, r: 0.2 };
        (x.uniform3f(A.u('luz'), C.x, ((1 - C.y) * (f - b)) / f, C.r), x.uniform1f(A.u('cor'), E ? 0 : m));
      }
      (x.uniform3f(A.u('baixo'), ...p), x.uniform3f(A.u('cima'), p[0] * 0.7, p[1] * 0.5, p[2] * 0.5), x.drawArrays(x.TRIANGLES, 0, 3));
      if (leg) {
        x.useProgram(pLeg.p);
        x.bindTexture(x.TEXTURE_2D, tLeg);
        if (legFeita !== leg.chave) {
          x.pixelStorei(x.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          x.texParameteri(x.TEXTURE_2D, x.TEXTURE_MIN_FILTER, x.LINEAR);
          x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, leg.im);
          x.pixelStorei(x.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          legFeita = leg.chave;
        }
        x.enable(x.BLEND);
        x.blendFunc(x.ONE, x.ONE_MINUS_SRC_ALPHA);
        x.viewport(0, f - leg.y - leg.h, leg.w, leg.h);
        x.drawArrays(x.TRIANGLES, 0, 3);
        x.disable(x.BLEND);
      }
    },
  };
}
var NIVEIS = {
    nao: null,
    leve: { pausa: 0.75, antes: 0.16, depois: 0.24 },
    normal: { pausa: 0.42, antes: 0.1, depois: 0.16 },
    forte: { pausa: 0.26, antes: 0.06, depois: 0.1 },
  },
  PASSO_SOM = 0.01;
function volumes(t, x) {
  let e = Math.round(x * PASSO_SOM),
    r = Math.floor(t.length / e),
    A = new Float32Array(r);
  for (let n = 0; n < r; n++) {
    let s = 0;
    for (let a = n * e, o = a + e; a < o; a++) s += t[a] * t[a];
    A[n] = 10 * Math.log10(s / e + 1e-10);
  }
  return A;
}
var percentil = (t, x) => {
  let e = Float32Array.from(t).sort();
  return e.length ? e[Math.min(e.length - 1, Math.floor(x * e.length))] : -100;
};
function limiar(t) {
  let x = percentil(t, 0.06),
    e = percentil(t, 0.9);
  return e - x < 9 ? null : Math.max(x + 5, Math.min(e - 12, x + (e - x) * 0.42));
}
function achaFala(t, x, e) {
  let r = NIVEIS[e];
  if (!r) return [{ a: 0, b: x }];
  let A = limiar(t);
  if (A == null) return [{ a: 0, b: x }];
  let n = t.length,
    s = new Uint8Array(n),
    a = 0,
    o = false;
  for (let f = 0; f < n; f++) {
    let l = 0,
      d = 0;
    for (let v = Math.max(0, f - 2); v <= Math.min(n - 1, f + 2); v++) ((l += t[v]), d++);
    ((a = l / d), (o = o ? a > A - 4 : a > A), (s[f] = o));
  }
  let F = [];
  for (let f = 0; f < n;) {
    if (!s[f]) {
      f++;
      continue;
    }
    let l = f;
    for (; l < n && s[l];) l++;
    (F.push({ a: f * PASSO_SOM, b: l * PASSO_SOM }), (f = l));
  }
  let c = (f, l) =>
    f.reduce((d, v) => {
      let u = d.at(-1);
      return (u && v.a - u.b < l ? (u.b = Math.max(u.b, v.b)) : d.push({ ...v }), d);
    }, []);
  return (
    (F = c(F, 0.12).filter((f) => f.b - f.a >= 0.09)),
    (F = c(F, r.pausa)),
    F.length
      ? c(
          F.map((f) => ({ a: Math.max(0, f.a - r.antes), b: Math.min(x, f.b + r.depois) })),
          0.04,
        )
      : [{ a: 0, b: x }]
  );
}
function achaCortes(t, x) {
  let e = [],
    r = 0;
  for (let A of t) (A.a - r > 0.02 && e.push({ a: r, b: A.a }), (r = A.b));
  return (x - r > 0.02 && e.push({ a: r, b: x }), e);
}
function trechosQueFicam(t, x) {
  let e = [],
    r = 0;
  for (let A of t) A.fica || (A.a > r && e.push({ a: r, b: A.a }), (r = A.b));
  return (x > r && e.push({ a: r, b: x }), e.length ? e : [{ a: 0, b: x }]);
}
function ganhoIdeal(t) {
  let x = limiar(t) ?? -60,
    e = 0,
    r = 0;
  for (let n of t) n > x && ((e += 10 ** (n / 10)), r++);
  if (!r) return 1;
  let A = -17 - 10 * Math.log10(e / r);
  return 10 ** (Math.max(-6, Math.min(14, A)) / 20);
}
var limita = (t) => {
  let x = Math.abs(t);
  return x < 0.8 ? t : Math.sign(t) * (0.8 + 0.19 * Math.tanh((x - 0.8) / 0.19));
};

var pico = {};
pico.unpack_cascade = function (t) {
  let x = new DataView(new ArrayBuffer(4)),
    e = 8;
  (x.setUint8(0, t[e + 0]), x.setUint8(1, t[e + 1]), x.setUint8(2, t[e + 2]), x.setUint8(3, t[e + 3]));
  let r = x.getInt32(0, true);
  ((e = e + 4), x.setUint8(0, t[e + 0]), x.setUint8(1, t[e + 1]), x.setUint8(2, t[e + 2]), x.setUint8(3, t[e + 3]));
  let A = x.getInt32(0, true);
  e = e + 4;
  let n = [],
    s = [],
    a = [];
  for (let l = 0; l < A; ++l) {
    (Array.prototype.push.apply(n, [0, 0, 0, 0]), Array.prototype.push.apply(n, t.slice(e, e + 4 * Math.pow(2, r) - 4)), (e = e + 4 * Math.pow(2, r) - 4));
    for (let d = 0; d < Math.pow(2, r); ++d)
      (x.setUint8(0, t[e + 0]), x.setUint8(1, t[e + 1]), x.setUint8(2, t[e + 2]), x.setUint8(3, t[e + 3]), s.push(x.getFloat32(0, true)), (e = e + 4));
    (x.setUint8(0, t[e + 0]), x.setUint8(1, t[e + 1]), x.setUint8(2, t[e + 2]), x.setUint8(3, t[e + 3]), a.push(x.getFloat32(0, true)), (e = e + 4));
  }
  let o = new Int8Array(n),
    F = new Float32Array(s),
    c = new Float32Array(a);
  function f(l, d, v, u, h) {
    ((l = 256 * l), (d = 256 * d));
    let m = 0,
      E = 0,
      b = Math.pow(2, r) >> 0;
    for (let p = 0; p < A; ++p) {
      let C = 1;
      for (let j = 0; j < r; ++j)
        C =
          2 * C +
          (u[((l + o[m + 4 * C + 0] * v) >> 8) * h + ((d + o[m + 4 * C + 1] * v) >> 8)] <=
            u[((l + o[m + 4 * C + 2] * v) >> 8) * h + ((d + o[m + 4 * C + 3] * v) >> 8)]);
      if (((E = E + F[b * p + C - b]), E <= c[p])) return -1;
      m += 4 * b;
    }
    return E - c[A - 1];
  }
  return f;
};
pico.run_cascade = function (t, x, e) {
  let r = t.pixels,
    A = t.nrows,
    n = t.ncols,
    s = t.ldim,
    a = e.shiftfactor,
    o = e.minsize,
    F = e.maxsize,
    c = e.scalefactor,
    f = o,
    l = [];
  for (; f <= F;) {
    let d = Math.max(a * f, 1) >> 0,
      v = (f / 2 + 1) >> 0;
    for (let u = v; u <= A - v; u += d)
      for (let h = v; h <= n - v; h += d) {
        let m = x(u, h, f, r, s);
        m > 0 && l.push([u, h, f, m]);
      }
    f = f * c;
  }
  return l;
};
pico.cluster_detections = function (t, x) {
  t = t.sort(function (n, s) {
    return s[3] - n[3];
  });
  function e(n, s) {
    let a = n[0],
      o = n[1],
      F = n[2],
      c = s[0],
      f = s[1],
      l = s[2],
      d = Math.max(0, Math.min(a + F / 2, c + l / 2) - Math.max(a - F / 2, c - l / 2)),
      v = Math.max(0, Math.min(o + F / 2, f + l / 2) - Math.max(o - F / 2, f - l / 2));
    return (d * v) / (F * F + l * l - d * v);
  }
  let r = new Array(t.length).fill(0),
    A = [];
  for (let n = 0; n < t.length; ++n)
    if (r[n] == 0) {
      let s = 0,
        a = 0,
        o = 0,
        F = 0,
        c = 0;
      for (let f = n; f < t.length; ++f)
        e(t[n], t[f]) > x && ((r[f] = 1), (s = s + t[f][0]), (a = a + t[f][1]), (o = o + t[f][2]), (F = F + t[f][3]), (c = c + 1));
      A.push([s / c, a / c, o / c, F]);
    }
  return A;
};
pico.instantiate_detection_memory = function (t) {
  let x = 0,
    e = [];
  for (let A = 0; A < t; ++A) e.push([]);
  function r(A) {
    for (e[x] = A, x = (x + 1) % e.length, A = [], i = 0; i < e.length; ++i) A = A.concat(e[i]);
    return A;
  }
  return r;
};
var cascata = null;
function achaRosto(t, x, e) {
  cascata ||= pico.unpack_cascade(new Int8Array(ROSTOS.buffer, ROSTOS.byteOffset, ROSTOS.byteLength));
  let r = 480 / Math.max(x, e),
    A = Math.round(x * r),
    n = Math.round(e * r),
    s = new OffscreenCanvas(A, n),
    a = s.getContext('2d', { willReadFrequently: true });
  a.drawImage(t, 0, 0, A, n);
  let o = a.getImageData(0, 0, A, n).data,
    F = new Uint8Array(A * n);
  for (let f = 0; f < F.length; f++) F[f] = (2 * o[4 * f] + 7 * o[4 * f + 1] + o[4 * f + 2]) / 10;
  let c = pico
    .cluster_detections(
      pico.run_cascade({ pixels: F, nrows: n, ncols: A, ldim: A }, cascata, {
        shiftfactor: 0.1,
        minsize: Math.round(Math.min(A, n) * 0.1),
        maxsize: Math.max(A, n),
        scalefactor: 1.1,
      }),
      0.2,
    )
    .filter((f) => f[3] > 22)
    .sort((f, l) => l[3] * l[2] - f[3] * f[2])[0];
  return c ? { x: c[1] / r, y: c[0] / r, t: c[2] / r, q: c[3] } : null;
}
var mediana = (t) => t.sort((x, e) => x - e)[t.length >> 1],
  rostoMedio = (t) => {
    let x = t.filter(Boolean);
    return x.length >= Math.max(1, t.length * 0.3) ? { x: mediana(x.map((e) => e.x)), y: mediana(x.map((e) => e.y)), t: mediana(x.map((e) => e.t)) } : null;
  };
var TAXA = 48e3,
  LADO_MAX = 3840,
  TAMANHOS = { 1080: [1080, 1920], '2k': [1440, 2560], '4k': [2160, 3840] },
  respira = () => new Promise((t) => setTimeout(t));
async function abreVideo(t) {
  let x = new Entrada({ source: new FonteArquivo(t), formats: FORMATOS }),
    e = await x.getPrimaryVideoTrack(),
    r = await x.getPrimaryAudioTrack();
  if (!e) throw Error('Não achei imagem neste arquivo.');
  if (!(await e.canDecode())) throw Error('Este aparelho não consegue ler o formato deste vídeo' + (e.codec ? ` (${e.codec.toUpperCase()})` : '') + '.');
  let A = await x.computeDuration(),
    n = await e.computePacketStats(120),
    s = e.displayWidth,
    a = e.displayHeight,
    o = Math.min(1, LADO_MAX / Math.max(s, a)),
    F = false;
  try {
    F = await e.hasHighDynamicRange();
  } catch {}
  return { inp: x, v: e, a: r, dur: A, fps: n.averagePacketRate || 30, w: Math.round(s * o), h: Math.round(a * o), w0: s, h0: a, hdr: F, codec: e.codec };
}
async function leSom(t, x, e = 1 / 0) {
  let r = Math.min(t.dur, e),
    A = Math.ceil(r * TAXA) + 1,
    n = new Float32Array(A),
    s = new Float32Array(A);
  if (!t.a || !(await t.a.canDecode())) return null;
  let a = 0;
  for await (let { buffer: o, timestamp: F } of new LeitorSom(t.a).buffers(0, r)) {
    let c = o.getChannelData(0),
      f = o.numberOfChannels > 1 ? o.getChannelData(1) : c,
      l = o.sampleRate / TAXA,
      d = Math.round(F * TAXA),
      v = Math.floor(o.length / l);
    for (let u = 0; u < v; u++) {
      let h = d + u;
      if (h < 0 || h >= A) continue;
      let m = u * l,
        E = m | 0,
        b = m - E,
        p = Math.min(o.length - 1, E + 1);
      ((n[h] = c[E] + (c[p] - c[E]) * b), (s[h] = f[E] + (f[p] - f[E]) * b));
    }
    F - a > 2 && ((a = F), x?.(F / r), await respira());
  }
  return { E: n, D: s, taxa: TAXA };
}
var mono = (t) => {
  let x = new Float32Array(t.E.length);
  for (let e = 0; e < x.length; e++) x[e] = (t.E[e] + t.D[e]) / 2;
  return x;
};
async function procuraRosto(t, x = 7, e) {
  let r = new OffscreenCanvas(t.w, t.h),
    A = r.getContext('2d'),
    n = [],
    s = e || Array.from({ length: x }, (a, o) => (t.dur * (o + 0.5)) / x);
  for await (let a of new LeitorQuadros(t.v).samplesAtTimestamps(s))
    a && (a.draw(A, 0, 0, t.w, t.h), a.close(), n.push(achaRosto(r, t.w, t.h)), await respira());
  return rostoMedio(n);
}
function misturaSom(t, x, e, r, { sons: A = [], fundo: n = 0 }) {
  let s = Math.ceil(t.dur * TAXA),
    a = new Float32Array(s),
    o = new Float32Array(s),
    F = Math.round(0.006 * TAXA),
    c = (f, l, d, v, u) => {
      let h = Math.round(l * TAXA),
        m = Math.min(Math.round((d - l) * TAXA), f.E.length - h),
        E = Math.round(v * TAXA);
      for (let b = 0; b < m && E + b < s; b++) {
        let p = u * Math.min(1, (b + 1) / F, (m - b) / F);
        ((a[E + b] += f.E[h + b] * p), (o[E + b] += f.D[h + b] * p));
      }
    };
  if ((t.ini && A[0] && c(A[0], t.em(0).mat.s, t.em(0).mat.s + t.ini, 0, A[0].g || 1), x)) for (let f of t.fala) c(x, f.a, f.b, t.ini + f.t, e);
  if (n) {
    let f = null,
      l = (v) => {
        f && A[f.i] && c(A[f.i], f.s, f.s + (v - f.t), f.t, n * (A[f.i].g || 1));
      },
      d = 0.05;
    for (let v = t.ini; v < t.dur; v += d) {
      let u = t.em(v).mat;
      (f && (!u || u.i !== f.i || Math.abs(u.s - (f.s + v - f.t)) > 0.08) && (l(v), (f = null)), u && !f && (f = { i: u.i, s: u.s, t: v }));
    }
    l(t.dur);
  }
  for (let f = 0; f < s; f++) ((a[f] = limita(a[f])), (o[f] = limita(o[f])));
  return { E: a, D: o };
}
var taxaBits = (t, x, e, r) => Math.round(Math.max(16e6, t * x * Math.min(60, e) ** 0.75 * (r === 'hevc' ? 0.52 : 0.74)) / 1e6) * 1e6;
async function escolheCodec(t, x, e, r) {
  let A = r === 'hevc' ? ['hevc', 'avc'] : ['avc', 'hevc'];
  for (let n of A) if (await gravaImagem(n, { width: t, height: x, bitrate: taxaBits(t, x, e, n) })) return n;
  return null;
}

window.RXMotor = { recorte, enquadra, criaTela, FORCAS, volumes, limiar, achaFala, ganhoIdeal, limita, achaRosto, rostoMedio, abreVideo, leSom, mono, escolheCodec, TAXA, respira, LADO_MAX };
})();
