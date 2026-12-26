import type { Geometry, GroundKind } from "./geometry.ts";
import { PIECE_BYTES } from "./geometry.ts";
import type { Look } from "./look.ts";
import type { Radii } from "./transition.ts";
import {
  BLUR_FRAG,
  COMPOSITE_FRAG,
  COMPOSITE_VERT,
  GROUND_FRAG,
  GROUND_VERT,
  JOINT_ROW,
  LOW_FRAG,
  STREET_FRAG,
  STREET_VERT,
} from "./shaders.ts";

export interface Frame {
  mvp: Float32Array;
  /** Drawing buffer size in device pixels. */
  width: number;
  height: number;
  /** Device pixels per ground metre. */
  ppm: number;
  look: Look;
  radii: Radii;
}

function program(gl: WebGL2RenderingContext, vert: string, frag: string): WebGLProgram {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    return shader;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p) ?? "program");
  return p;
}

const GLOW_SCALE = 4;

const rows = (joints: number) => Math.max(1, Math.ceil(joints / JOINT_ROW));

/**
 * The picture of a city on one WebGL 2 context: ground, then streets, which are drawn
 * into a field first and turned into colour in a second step. It keeps nothing the caller
 * cannot give again, so a new context only needs a new Renderer.
 */
export class Renderer {
  /** Bytes sent to the card since the last `takeUploaded`. */
  private uploaded = 0;
  private gpuBytes = 0;
  private readonly programs: Record<
    "ground" | "street" | "composite" | "low" | "blur",
    WebGLProgram
  >;
  private readonly pieces: WebGLBuffer;
  private readonly corners: WebGLBuffer;
  private readonly streetVao: WebGLVertexArrayObject;
  private readonly groundVaos: Record<GroundKind, WebGLVertexArrayObject>;
  private readonly groundCounts: Record<GroundKind, number>;
  private readonly textures: WebGLTexture[];
  private readonly field: WebGLTexture;
  private readonly framebuffer: WebGLFramebuffer;
  private fieldSize = [0, 0];
  private readonly glows: { texture: WebGLTexture; framebuffer: WebGLFramebuffer }[];
  private glowSize = [0, 0];
  /** Which texture holds the earlier and the later reach; 0 and 1 are open, 2 and 3 unsure. */
  private older = 0;
  private newer = 1;
  private loose: WebGLBuffer[] = [];
  private places = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  private readonly gl: WebGL2RenderingContext;
  private readonly geometry: Geometry;

  constructor(gl: WebGL2RenderingContext, geometry: Geometry) {
    this.gl = gl;
    this.geometry = geometry;
    this.programs = {
      ground: program(gl, GROUND_VERT, GROUND_FRAG),
      street: program(gl, STREET_VERT, STREET_FRAG),
      composite: program(gl, COMPOSITE_VERT, COMPOSITE_FRAG),
      low: program(gl, COMPOSITE_VERT, LOW_FRAG),
      blur: program(gl, COMPOSITE_VERT, BLUR_FRAG),
    };
    this.corners = this.buffer(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]));
    this.pieces = this.buffer(new Uint8Array(geometry.pieces));
    this.streetVao = this.streetArrays();
    this.groundCounts = {
      land: geometry.ground.land.length / 2,
      water: geometry.ground.water.length / 2,
      green: geometry.ground.green.length / 2,
    };
    this.groundVaos = {
      land: this.groundArray(geometry.ground.land),
      water: this.groundArray(geometry.ground.water),
      green: this.groundArray(geometry.ground.green),
    };
    this.textures = [0, 1, 2, 3].map(() => this.jointTexture());
    this.field = gl.createTexture()!;
    this.framebuffer = gl.createFramebuffer()!;
    this.glows = [0, 1].map(() => ({
      texture: gl.createTexture()!,
      framebuffer: gl.createFramebuffer()!,
    }));
  }

  private place(p: WebGLProgram, name: string): WebGLUniformLocation | null {
    let found = this.places.get(p);
    if (!found) this.places.set(p, (found = new Map()));
    if (!found.has(name)) found.set(name, this.gl.getUniformLocation(p, name));
    return found.get(name)!;
  }

  private buffer(data: ArrayBufferView): WebGLBuffer {
    const gl = this.gl;
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    this.loose.push(b);
    this.gpuBytes += data.byteLength;
    this.uploaded += data.byteLength;
    return b;
  }

  private streetArrays(): WebGLVertexArrayObject {
    const gl = this.gl;
    const p = this.programs.street;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const attribute = (
      name: string,
      buffer: WebGLBuffer,
      size: number,
      stride: number,
      offset: number,
      divisor: number,
      integer = false,
    ) => {
      const at = gl.getAttribLocation(p, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(at);
      if (integer) gl.vertexAttribIPointer(at, size, gl.UNSIGNED_INT, stride, offset);
      else gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(at, divisor);
    };
    attribute("a_corner", this.corners, 2, 8, 0, 0);
    attribute("a_p0", this.pieces, 2, PIECE_BYTES, 0, 1);
    attribute("a_p1", this.pieces, 2, PIECE_BYTES, 8, 1);
    attribute("a_s", this.pieces, 2, PIECE_BYTES, 16, 1);
    attribute("a_joint", this.pieces, 2, PIECE_BYTES, 24, 1, true);
    attribute("a_line", this.pieces, 2, PIECE_BYTES, 32, 1);
    gl.bindVertexArray(null);
    return vao;
  }

  private groundArray(triangles: Float32Array): WebGLVertexArrayObject {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const at = gl.getAttribLocation(this.programs.ground, "a_pos");
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer(triangles));
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return vao;
  }

  private jointTexture(): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    const height = rows(this.geometry.joints);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R16UI,
      JOINT_ROW,
      height,
      0,
      gl.RED_INTEGER,
      gl.UNSIGNED_SHORT,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.gpuBytes += JOINT_ROW * height * 2;
    return t;
  }

  private send(texture: WebGLTexture, data: Uint16Array) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
    const full = Math.floor(data.length / JOINT_ROW);
    if (full > 0)
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        JOINT_ROW,
        full,
        gl.RED_INTEGER,
        gl.UNSIGNED_SHORT,
        data.subarray(0, full * JOINT_ROW),
      );
    const rest = data.length - full * JOINT_ROW;
    if (rest > 0)
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        full,
        rest,
        1,
        gl.RED_INTEGER,
        gl.UNSIGNED_SHORT,
        data.subarray(full * JOINT_ROW),
      );
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    this.uploaded += data.byteLength;
  }

  /**
   * Hands the card a reach. The one shown last is kept to cross over from, so a
   * new one costs two arrays of 2 bytes a joint. With `same`, nothing is sent.
   */
  setReach(open: Uint16Array, unsure: Uint16Array, same: boolean) {
    this.older = this.newer;
    if (same) return;
    this.newer = 1 - this.newer;
    this.send(this.textures[this.newer], open);
    this.send(this.textures[this.newer + 2], unsure);
  }

  takeUploaded(): number {
    const n = this.uploaded;
    this.uploaded = 0;
    return n;
  }

  get memory(): number {
    return (
      this.gpuBytes +
      this.fieldSize[0] * this.fieldSize[1] * 4 +
      this.glowSize[0] * this.glowSize[1] * 2
    );
  }

  private sizeField(width: number, height: number) {
    if (this.fieldSize[0] === width && this.fieldSize[1] === height) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.field,
      0,
    );
    this.fieldSize = [width, height];
    const w = Math.ceil(width / GLOW_SCALE);
    const h = Math.ceil(height / GLOW_SCALE);
    for (const g of this.glows) {
      gl.bindTexture(gl.TEXTURE_2D, g.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, g.framebuffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        g.texture,
        0,
      );
    }
    this.glowSize = [w, h];
  }

  /** The lit streets, shrunk to a quarter and blurred: what the glow around them is made of. */
  private drawGlow(look: Look) {
    const gl = this.gl;
    const [w, h] = this.glowSize;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    gl.viewport(0, 0, w, h);
    const low = this.programs.low;
    gl.useProgram(low);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.glows[0].framebuffer);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    gl.uniform1i(this.place(low, "u_field"), 0);
    gl.uniform1f(this.place(low, "u_range"), look.range);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const blur = this.programs.blur;
    gl.useProgram(blur);
    gl.uniform1i(this.place(blur, "u_source"), 0);
    gl.uniform2f(this.place(blur, "u_size"), w, h);
    // Nine taps spread over about two standard deviations each way.
    const step = Math.max(0.5, look.glowRadius / GLOW_SCALE / 2);
    for (const [from, to, dx, dy] of [
      [0, 1, step / w, 0],
      [1, 0, 0, step / h],
    ]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.glows[to].framebuffer);
      gl.bindTexture(gl.TEXTURE_2D, this.glows[from].texture);
      gl.uniform2f(this.place(blur, "u_step"), dx, dy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  draw(frame: Frame) {
    const gl = this.gl;
    const { look } = frame;
    const target = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    this.sizeField(frame.width, frame.height);

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);

    this.drawField(frame);
    if (look.composite[0] > 0) this.drawGlow(look);

    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, frame.width, frame.height);
    gl.disable(gl.BLEND);
    gl.clearColor(...look.colours.sea, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.drawGround(frame);

    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const p = this.programs.composite;
    gl.useProgram(p);
    const u = (name: string) => this.place(p, name);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    gl.uniform1i(u("u_field"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.glows[0].texture);
    gl.uniform1i(u("u_glowMap"), 1);
    gl.uniform2f(u("u_size"), frame.width, frame.height);
    gl.uniform3fv(u("u_quiet"), look.quiet);
    gl.uniform3fv(u("u_unsure"), look.unsure);
    gl.uniform3fv(u("u_lit"), look.lit);
    gl.uniform3fv(u("u_casing"), look.casing);
    gl.uniform3fv(u("u_glow"), look.glow);
    gl.uniform2fv(u("u_look"), look.composite);
    gl.uniform1f(u("u_range"), look.range);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private drawField(frame: Frame) {
    const gl = this.gl;
    const { look, radii } = frame;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
    gl.viewport(0, 0, frame.width, frame.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    const p = this.programs.street;
    gl.useProgram(p);
    const u = (name: string) => this.place(p, name);
    gl.uniformMatrix4fv(u("u_mvp"), false, frame.mvp);
    gl.uniform2f(u("u_viewport"), frame.width, frame.height);
    [this.older, this.newer, this.older + 2, this.newer + 2].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[t]);
    });
    gl.uniform1i(u("u_open0"), 0);
    gl.uniform1i(u("u_open1"), 1);
    gl.uniform1i(u("u_unsure0"), 2);
    gl.uniform1i(u("u_unsure1"), 3);
    gl.uniform2f(u("u_reach"), radii.before, radii.after);
    gl.uniform4f(u("u_radii"), radii.before, radii.after, radii.out, radii.in);
    gl.uniform1fv(u("u_widths"), look.widths);
    gl.uniform3fv(u("u_scale"), look.scale);
    gl.uniform3fv(u("u_floor"), look.floor);
    gl.uniform3fv(u("u_fade"), look.fade);
    gl.uniform3fv(u("u_boost"), look.boost);
    gl.uniform1f(u("u_range"), look.range);
    gl.uniform1f(u("u_ppm"), frame.ppm);
    gl.uniform4fv(u("u_dash"), look.dash);
    gl.uniform3fv(u("u_outline"), look.outline);
    gl.bindVertexArray(this.streetVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.geometry.count);
    gl.bindVertexArray(null);
  }

  private drawGround(frame: Frame) {
    const gl = this.gl;
    const p = this.programs.ground;
    gl.useProgram(p);
    gl.uniformMatrix4fv(this.place(p, "u_mvp"), false, frame.mvp);
    const colour = this.place(p, "u_color");
    for (const kind of ["land", "water", "green"] as const) {
      if (this.groundCounts[kind] === 0) continue;
      gl.uniform3fv(colour, frame.look.colours[kind]);
      gl.bindVertexArray(this.groundVaos[kind]);
      gl.drawArrays(gl.TRIANGLES, 0, this.groundCounts[kind]);
    }
    gl.bindVertexArray(null);
  }

  dispose() {
    const gl = this.gl;
    if (gl.isContextLost()) return;
    for (const b of this.loose) gl.deleteBuffer(b);
    for (const t of [...this.textures, this.field]) gl.deleteTexture(t);
    gl.deleteFramebuffer(this.framebuffer);
    for (const g of this.glows) {
      gl.deleteTexture(g.texture);
      gl.deleteFramebuffer(g.framebuffer);
    }
    gl.deleteVertexArray(this.streetVao);
    for (const v of Object.values(this.groundVaos)) gl.deleteVertexArray(v);
    for (const p of Object.values(this.programs)) gl.deleteProgram(p);
  }
}
