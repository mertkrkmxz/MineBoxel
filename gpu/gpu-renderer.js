/* MineBoxel GPU Renderer
 * Standalone WebGL2 texture renderer.
 * This module is separate from the upstream Sandboxels simulation code.
 */
(function (root) {
  "use strict";

  const VERTEX_SHADER = `#version 300 es
  precision highp float;
  const vec2 POSITIONS[3] = vec2[3](
    vec2(-1.0, -1.0),
    vec2( 3.0, -1.0),
    vec2(-1.0,  3.0)
  );
  out vec2 uv;
  void main() {
    vec2 p = POSITIONS[gl_VertexID];
    uv = (p + 1.0) * 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const FRAGMENT_SHADER = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uPixels;
  in vec2 uv;
  out vec4 outColor;
  void main() {
    outColor = texture(uPixels, vec2(uv.x, 1.0 - uv.y));
  }`;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "Shader compilation failed";
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function createProgram(gl) {
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program) || "Program linking failed";
      gl.deleteProgram(program);
      throw new Error(message);
    }
    return program;
  }

  class MineBoxelGPURenderer {
    constructor(canvas, options = {}) {
      if (!(canvas instanceof HTMLCanvasElement)) {
        throw new TypeError("A canvas element is required.");
      }
      this.canvas = canvas;
      this.gl = canvas.getContext("webgl2", {
        alpha: options.alpha !== false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false
      });
      if (!this.gl) throw new Error("WebGL2 is not available in this browser.");

      const gl = this.gl;
      this.program = createProgram(gl);
      this.texture = gl.createTexture();
      this.vao = gl.createVertexArray();
      this.uniformPixels = gl.getUniformLocation(this.program, "uPixels");
      this.width = 0;
      this.height = 0;
      this.disposed = false;

      gl.bindVertexArray(this.vao);
      gl.useProgram(this.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(this.uniformPixels, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.bindVertexArray(null);
    }

    uploadRGBA(pixels, width, height) {
      if (this.disposed) throw new Error("Renderer has been disposed.");
      if (!(pixels instanceof Uint8Array) && !(pixels instanceof Uint8ClampedArray)) {
        throw new TypeError("pixels must be a Uint8Array or Uint8ClampedArray.");
      }
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
        throw new RangeError("width and height must be positive integers.");
      }
      if (pixels.length !== width * height * 4) {
        throw new RangeError("RGBA buffer length must equal width * height * 4.");
      }

      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      if (this.width !== width || this.height !== height) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        this.width = width;
        this.height = height;
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      }
      return true;
    }

    draw() {
      if (this.disposed) return false;
      const gl = this.gl;
      if (!this.width || !this.height) return false;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.bindVertexArray(this.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      return true;
    }

    resize(width, height) {
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
        throw new RangeError("Canvas dimensions must be positive integers.");
      }
      this.canvas.width = width;
      this.canvas.height = height;
      this.draw();
    }

    dispose() {
      if (this.disposed) return;
      const gl = this.gl;
      gl.deleteTexture(this.texture);
      gl.deleteVertexArray(this.vao);
      gl.deleteProgram(this.program);
      this.disposed = true;
    }
  }

  root.MineBoxelGPU = Object.freeze({
    Renderer: MineBoxelGPURenderer,
    version: "0.1.0"
  });
})(typeof window !== "undefined" ? window : globalThis);
