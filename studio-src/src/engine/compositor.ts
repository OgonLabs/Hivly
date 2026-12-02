import type { Clip } from '../types';
import { BLEND_FS, LAYER_FS, OUT_FS, TRANS_FS, VS } from './shaders';
import type { LutData } from './luts';
import { buildCurveTexData, curvesAreIdentity } from './luts';
import { BLEND_MODES, TRANSITIONS } from '../lib/params';

export type TexSource = HTMLVideoElement | HTMLImageElement | HTMLCanvasElement;

export interface LayerItem {
  kind: 'layer';
  src?: TexSource;
  sw: number;
  sh: number;
  children?: RenderItem[];
  adjust?: boolean;
  p: Record<string, number>;
  clip: Clip;
  opacity: number;
  time: number;
  lut?: LutData | null;
}
export interface TransItem {
  kind: 'trans';
  a: LayerItem | null;
  b: LayerItem | null;
  type: string;
  progress: number;
  blend: string;
}
export type RenderItem = LayerItem | TransItem;
export interface OutOpts {
  tm: number;
  zebra: boolean;
}

interface Fbo {
  tex: WebGLTexture;
  fb: WebGLFramebuffer;
}

class Prog {
  prog: WebGLProgram;
  u = new Map<string, WebGLUniformLocation>();
  constructor(
    public gl: WebGL2RenderingContext,
    vs: string,
    fs: string,
  ) {
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader error');
      return s;
    };
    this.prog = gl.createProgram()!;
    gl.attachShader(this.prog, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(this.prog, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(this.prog, 0, 'a_pos');
    gl.linkProgram(this.prog);
    if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.prog) || 'link error');
    const n = gl.getProgramParameter(this.prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(this.prog, i)!;
      this.u.set(info.name, gl.getUniformLocation(this.prog, info.name)!);
    }
  }
  use() {
    this.gl.useProgram(this.prog);
  }
  f(name: string, ...v: number[]) {
    const l = this.u.get(name);
    if (!l) return;
    const gl = this.gl;
    if (v.length === 1) gl.uniform1f(l, v[0]);
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
    else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
  }
  i(name: string, v: number) {
    const l = this.u.get(name);
    if (l) this.gl.uniform1i(l, v);
  }
  m2(name: string, v: number[]) {
    const l = this.u.get(name);
    if (l) this.gl.uniformMatrix2fv(l, false, v);
  }
}

export class Compositor {
  gl: WebGL2RenderingContext;
  W = 0;
  H = 0;
  layerP: Prog;
  blendP: Prog;
  transP: Prog;
  outP: Prog;
  pool: Fbo[] = [];
  texCache = new Map<object, WebGLTexture>();
  lutTex = new Map<string, WebGLTexture>();
  curveTex = new Map<string, WebGLTexture>();
  dummy2D: WebGLTexture;
  dummy3D: WebGLTexture;
  hdr: boolean;
  time = 0;

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', desynchronized: true });
    if (!gl) throw new Error('WebGL2 is not available in this browser');
    this.gl = gl;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.layerP = new Prog(gl, VS, LAYER_FS);
    this.blendP = new Prog(gl, VS, BLEND_FS);
    this.transP = new Prog(gl, VS, TRANS_FS);
    this.outP = new Prog(gl, VS, OUT_FS);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.dummy2D = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.dummy2D);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    this.dummy3D = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_3D, this.dummy3D);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  }

  resize(w: number, h: number) {
    w = Math.max(16, Math.round(w));
    h = Math.max(16, Math.round(h));
    if (w === this.W && h === this.H) return;
    this.W = w;
    this.H = h;
    this.canvas.width = w;
    this.canvas.height = h;
    for (const f of this.pool) {
      this.gl.deleteTexture(f.tex);
      this.gl.deleteFramebuffer(f.fb);
    }
    this.pool = [];
  }

  forget(src: object) {
    const t = this.texCache.get(src);
    if (t) {
      this.gl.deleteTexture(t);
      this.texCache.delete(src);
    }
  }

  private acquire(): Fbo {
    const hit = this.pool.pop();
    if (hit) return hit;
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.W, this.H, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.W, this.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb };
  }
  private release(f: Fbo | null) {
    if (f) this.pool.push(f);
  }
  private target(f: Fbo | null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.fb : null);
    gl.viewport(0, 0, this.W, this.H);
  }
  private clear() {
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }
  private bind(unit: number, tex: WebGLTexture, target: number = this.gl.TEXTURE_2D) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(target, tex);
  }
  private draw() {
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
  }
  private ident(p: Prog) {
    p.m2('u_m', [1, 0, 0, 1]);
    p.f('u_t', 0, 0);
  }

  private upload(src: TexSource): WebGLTexture {
    const gl = this.gl;
    let tex = this.texCache.get(src);
    if (!tex) {
      tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.texCache.set(src, tex);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    } catch {
      /* frame not ready */
    }
    return tex;
  }

  private getLut(id: string, l: LutData) {
    let t = this.lutTex.get(id);
    if (!t) {
      const gl = this.gl;
      t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_3D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, l.size, l.size, l.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, l.data);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
      this.lutTex.set(id, t);
    }
    return t;
  }
  private getCurves(clip: Clip) {
    const c = clip.curves!;
    const key = JSON.stringify(c);
    let t = this.curveTex.get(key);
    if (!t) {
      const gl = this.gl;
      if (this.curveTex.size > 40) {
        for (const x of this.curveTex.values()) gl.deleteTexture(x);
        this.curveTex.clear();
      }
      t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildCurveTexData(c));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.curveTex.set(key, t);
    }
    return t;
  }

  private renderLayer(item: LayerItem, acc: Fbo): Fbo | null {
    const gl = this.gl;
    const { W, H } = this;
    let srcTex: WebGLTexture;
    let sw = W;
    let sh = H;
    let sub: Fbo | null = null;
    if (item.adjust) srcTex = acc.tex;
    else if (item.children) {
      sub = this.renderList(item.children);
      srcTex = sub.tex;
    } else if (item.src) {
      srcTex = this.upload(item.src);
      sw = item.sw;
      sh = item.sh;
    } else return null;
    const out = this.acquire();
    this.target(out);
    this.clear();
    const P = this.layerP;
    P.use();
    const p = item.p;
    const clip = item.clip;
    // geometry
    const r = W / (this.projW || W);
    let w0 = W;
    let h0 = H;
    if (!item.adjust && !item.children) {
      const fit = clip.fit;
      if (fit === 'stretch') {
        w0 = W;
        h0 = H;
      } else {
        const s = fit === 'cover' ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh);
        w0 = sw * s;
        h0 = sh * s;
      }
    }
    if (item.adjust) {
      this.ident(P);
    } else {
      const sc = (p.scale / 100) * 1;
      const w = w0 * sc;
      const h = h0 * sc;
      const th = (-p.rotation * Math.PI) / 180;
      const c = Math.cos(th);
      const s = Math.sin(th);
      P.m2('u_m', [(c * w) / W, (s * w) / H, (-s * h) / W, (c * h) / H]);
      P.f('u_t', (p.x * r) / (W / 2), (-p.y * r) / (H / 2));
    }
    P.i('u_src', 0);
    P.i('u_curves', 1);
    P.i('u_lut', 2);
    this.bind(0, srcTex);
    const hasCurves = !curvesAreIdentity(clip.curves);
    this.bind(1, hasCurves ? this.getCurves(clip) : this.dummy2D);
    const lut = item.lut;
    this.bind(2, lut && clip.lutId ? this.getLut(clip.lutId, lut) : this.dummy3D, gl.TEXTURE_3D);
    gl.activeTexture(gl.TEXTURE0);
    P.f('u_texel', 1 / sw, 1 / sh);
    P.f('u_time', item.time);
    P.f('u_opacity', Math.max(0, item.opacity));
    P.f('u_crop', p.cropL / 100, p.cropR / 100, p.cropT / 100, p.cropB / 100);
    P.f('u_exposure', p['c.exposure']);
    P.f('u_contrast', p['c.contrast'] / 100);
    P.f('u_highlights', p['c.highlights'] / 100);
    P.f('u_shadows', p['c.shadows'] / 100);
    P.f('u_whites', p['c.whites'] / 100);
    P.f('u_blacks', p['c.blacks'] / 100);
    P.f('u_temp', p['c.temp'] / 100);
    P.f('u_tint', p['c.tint'] / 100);
    P.f('u_sat', p['c.saturation'] / 100);
    P.f('u_vib', p['c.vibrance'] / 100);
    P.f('u_hue', p['c.hue']);
    P.f('u_lift', p['c.liftR'], p['c.liftG'], p['c.liftB'], p['c.liftM']);
    P.f('u_gamma', p['c.gammaR'], p['c.gammaG'], p['c.gammaB'], p['c.gammaM']);
    P.f('u_gain', p['c.gainR'], p['c.gainG'], p['c.gainB'], p['c.gainM']);
    P.f('u_hasCurves', hasCurves ? 1 : 0);
    P.f('u_lutSize', lut ? lut.size : 0);
    P.f('u_lutMix', p['c.lutMix'] / 100);
    const on = clip.fxOn;
    P.f('u_qOn', on.q ? 1 : 0);
    P.f('u_q1', p['q.hue'], p['q.range'], p['q.soft'], p['q.satMin']);
    P.f('u_q2', p['q.hueShift'], p['q.sat'], p['q.lum']);
    const key = clip.key;
    P.f('u_keyOn', key?.on ? 1 : 0);
    P.f('u_keyColor', ...(key?.color || [0, 1, 0]));
    P.f('u_keyP', p['k.tol'], p['k.soft'], p['k.spill']);
    P.f('u_maskShape', clip.mask ? (clip.mask.shape === 'rect' ? 1 : 2) : 0);
    P.f('u_mask', p['m.x'], 1 - p['m.y'], p['m.w'], p['m.h']);
    P.f('u_maskP', p['m.feather'], p['m.rot'], clip.mask?.invert ? 1 : 0);
    P.f('u_blur', on.blur ? p['fx.blur.amount'] : 0);
    P.f('u_sharpen', on.sharpen ? p['fx.sharpen.amount'] : 0);
    P.f('u_vig', on.vignette ? p['fx.vignette.amount'] / 100 : 0);
    P.f('u_grain', on.grain ? p['fx.grain.amount'] / 100 : 0);
    P.f('u_glow', on.glow ? p['fx.glow.amount'] : 0);
    P.f('u_glowR', p['fx.glow.radius']);
    P.f('u_aber', on.aberration ? p['fx.aberration.amount'] / 100 : 0);
    P.f('u_glitch', on.glitch ? p['fx.glitch.amount'] / 100 : 0);
    P.f('u_pix', on.pixelate ? p['fx.pixelate.size'] : 0);
    P.f('u_post', on.posterize ? p['fx.posterize.levels'] : 0);
    P.f('u_inv', on.invert ? p['fx.invert.amount'] / 100 : 0);
    this.draw();
    this.release(sub);
    return out;
  }

  projW = 1920;

  private blendOnto(acc: Fbo, layerTex: WebGLTexture, mode: string): Fbo {
    const out = this.acquire();
    this.target(out);
    const P = this.blendP;
    P.use();
    this.ident(P);
    P.i('u_dst', 0);
    P.i('u_src', 1);
    P.i('u_mode', Math.max(0, BLEND_MODES.indexOf(mode)));
    this.bind(0, acc.tex);
    this.bind(1, layerTex);
    this.draw();
    this.release(acc);
    return out;
  }

  private renderList(items: RenderItem[]): Fbo {
    let acc = this.acquire();
    this.target(acc);
    this.clear();
    for (const it of items) {
      if (it.kind === 'layer') {
        const l = this.renderLayer(it, acc);
        if (!l) continue;
        if (it.adjust) {
          // adjustment: blend result (which contains the graded backdrop) with opacity-driven alpha
          acc = this.blendOnto(acc, l.tex, 'normal');
        } else acc = this.blendOnto(acc, l.tex, it.clip.blend);
        this.release(l);
      } else {
        const la = it.a ? this.renderLayer(it.a, acc) : null;
        const lb = it.b ? this.renderLayer(it.b, acc) : null;
        if (!la && !lb) continue;
        const t = this.acquire();
        this.target(t);
        const P = this.transP;
        P.use();
        this.ident(P);
        P.i('u_a', 0);
        P.i('u_b', 1);
        P.f('u_p', it.progress);
        P.i('u_type', Math.max(0, TRANSITIONS.findIndex((x) => x.id === it.type)));
        P.f('u_aspect', this.W / this.H);
        P.f('u_texel', 1 / this.W, 1 / this.H);
        this.clear();
        this.bind(0, la ? la.tex : this.dummy2D);
        this.bind(1, lb ? lb.tex : this.dummy2D);
        this.draw();
        this.release(la);
        this.release(lb);
        acc = this.blendOnto(acc, t.tex, it.blend);
        this.release(t);
      }
    }
    return acc;
  }

  render(items: RenderItem[], opts: OutOpts) {
    const gl = this.gl;
    gl.disable(gl.BLEND);
    const acc = this.renderList(items);
    this.target(null);
    const P = this.outP;
    P.use();
    this.ident(P);
    P.i('u_src', 0);
    P.i('u_tm', opts.tm);
    P.f('u_zebra', opts.zebra ? 1 : 0);
    this.bind(0, acc.tex);
    this.draw();
    this.release(acc);
  }
}
