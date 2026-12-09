/* ==========================================================================
   Neon Glyphs Hero — WebGL2 volumetric monochrome glyph field
   - Monochrome white & silver-grey glyphs at rest
   - Smooth gradient from pure black (#000000) at the bottom up to --bg (#000a11)
   - Touching / hovering / clicking illuminates touched glyphs in sun-yellow
     (#ffd23f) and crimson red (#ff2e43) with genuine bloom & fading trails.
   ========================================================================== */

const MAX_COLORS = 8;
const MAX_CLICKS = 4;
const MAX_STEPS = 56;
const MAX_RENDER_DIM = 2400;
const BLOOM_LEVELS = 6;
const INTRO_SECONDS = 2.4;
const CLICK_SECONDS = 1.6;
const ATLAS_CELL = 128;
const ATLAS_COLUMNS = 16;

const DEFAULT_CONFIG = {
  colors: ["#fafcff", "#dde4ee", "#b6c0cf", "#8b95a5", "#606978"],
  touchColors: ["#ffd426", "#2979ff", "#ff293b"], // arriba amarillo, derecha azul, izquierda rojo
  characters: "#$%&*+=<>?!@/|~^",
  customGlyphs: null,
  hoverGlyphStart: 0,
  hoverGlyphScale: 0.74,
  hoverGlyphOpacity: 1.18,
  pixelate: 14,
  fontFamily: '"Doto", "Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  cellSize: 26,
  depth: 12,
  tilt: 25,
  turn: -18,
  rotation: 0,
  perspective: 60,
  sway: 0.45,
  density: 0.036,
  speed: 0.15,
  trails: 0.38,
  glow: 0.78,
  flicker: 0.22,
  scramble: 0.18,
  brightness: 1.0,
  fade: 0.75,
  aberration: 0.14,
  variation: 0,
  opacity: 1,
  intro: true,
  mouseInteraction: true,
  burstOnClick: true,
};

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SCENE = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform vec2 uAtlasGrid;
uniform float uCount;
uniform float uCell;
uniform mat3 uBasis;
uniform float uFocal;
uniform float uDepth;
uniform float uTime;
uniform float uGlyphTime;
uniform float uDensity;
uniform float uFlicker;
uniform float uBrightness;
uniform float uSeed;
uniform vec3 uColors[${MAX_COLORS}];
uniform float uColorCount;
uniform vec3 uTouchYellow;
uniform vec3 uTouchBlue;
uniform vec3 uTouchRed;
uniform vec4 uHover;
uniform vec4 uClicks[${MAX_CLICKS}];
uniform float uIntro;
uniform float uPixelate;
uniform float uHoverStart;
uniform float uHoverScale;
uniform float uHoverOpacity;
uniform float uMaxSteps;
out vec4 outColor;

float h21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec3 pick(float h) {
  return uColors[int(min(floor(h * uColorCount), uColorCount - 1.0))];
}

float glyphInRange(float id, vec2 local, float lod, float startIdx, float endIdx) {
  vec2 clamped = clamp(local, 0.006, 0.994);
  vec2 q = uPixelate > 0.5 ? (floor(clamped * uPixelate) + 0.5) / uPixelate : clamped;
  float span = max(1.0, endIdx - startIdx);
  float index = startIdx + min(floor(id * span), span - 1.0);
  float column = mod(index, uAtlasGrid.x);
  float row = floor(index / uAtlasGrid.x);
  vec2 uv = vec2((column + q.x) / uAtlasGrid.x, (row + 1.0 - q.y) / uAtlasGrid.y);
  return textureLod(uAtlas, uv, lod).a;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(vec3(p, -uFocal));
  vec3 U = uBasis[0];
  vec3 V = uBasis[1];
  vec3 N = uBasis[2];
  vec3 C = vec3(0.0, 0.0, -uFocal);
  float half_ = 0.5 * uDepth * uCell;
  float dn = dot(rd, N);
  float cn = dot(C, N);
  float tNear = 0.0;
  float tFar = 40.0 * uFocal;
  if (abs(dn) > 1e-5) {
    float ta = (cn - half_) / dn;
    float tb = (cn + half_) / dn;
    tNear = max(min(ta, tb), 0.0);
    tFar = max(ta, tb);
  } else if (abs(cn) > half_) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  if (tFar <= tNear) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  float stepLen = 0.5 * uCell;
  float count = min(ceil((tFar - tNear) / stepLen), min(uMaxSteps, ${MAX_STEPS.toFixed(1)}));
  vec3 right = normalize(cross(rd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, rd);
  float jitter = fract(52.9829189 * fract(dot(frag, vec2(0.06711056, 0.00583715))));
  float t = tNear + stepLen * jitter;
  vec3 P0 = rd * t - C;
  vec3 L = vec3(dot(P0, U), dot(P0, V), dot(P0, N)) / uCell;
  vec3 dL = vec3(dot(rd, U), dot(rd, V), dot(rd, N)) * 0.5;
  float depthScale = uFocal * uRes.y * uCell / max(-rd.z, 0.05);
  vec3 flow = vec3(0.9 * sin(uTime * 0.05), uTime * 0.22, 0.6 * sin(uTime * 0.037));
  vec3 accum = vec3(0.0);

  for (int i = 0; i < ${MAX_STEPS}; i++) {
    if (float(i) >= count) break;
    float tt = t + float(i) * stepLen;
    float layer = floor(L.z);
    vec3 Lp = L + vec3(h21(vec2(layer, 5.3) + uSeed), h21(vec2(layer, 8.1) + uSeed), 0.0) - flow;
    vec3 cell = floor(Lp);
    float appear = clamp((uIntro - abs(cell.x) * 0.012 - abs(cell.y) * 0.016 - h31(cell + uSeed + 19.0) * 0.7) / 0.35, 0.0, 1.0);
    if (appear > 0.0) {
      float cycle = uTime * (0.06 + 0.07 * h31(cell + uSeed + 2.7)) + h31(cell + uSeed + 4.9);
      float slot = floor(cycle);
      float phase = cycle - slot;
      vec3 id = cell + slot * 31.0;
      bool present = h31(id + uSeed + 13.7) < uDensity;
      float power = present ? (1.0 + 1.6 * h31(id + uSeed + 9.0)) * smoothstep(0.0, 0.2, phase) * (1.0 - smoothstep(0.7, 1.0, phase)) : 0.0;
      vec3 color = pick(h31(id + uSeed + 3.0));
      float rate = 4.0;
      float clickColorWeight = 0.0;
      vec3 clickColor = color;

      // Hover stays strictly monochrome and mirrors the default NeonGlyphs feel:
      // brightens touched glyphs and spawns smaller developer-only glyphs that
      // scramble briskly around the cursor.
      bool hoverSpawned = false;
      float hoverWeight = 0.0;
      if (uHover.w > 0.001) {
        vec2 hv = (cell.xy + 0.5 - uHover.xy) / uHover.z;
        float w = exp(-dot(hv, hv)) * uHover.w;
        hoverWeight = w;
        if (present) {
          power *= 1.0 + 1.2 * w;
          rate += 4.5 * w;
        } else if (w > 0.025 && h31(cell + uSeed + 63.0) < w * 0.22) {
          present = true;
          hoverSpawned = true;
          power = uHoverOpacity * w;
          rate = 6.0;
        }
      }

      // Click burst colors ONLY clicked glyphs in 3 pure unmixed sectors:
      // arriba = amarillo, derecha = azul, izquierda = rojo
      for (int c = 0; c < ${MAX_CLICKS}; c++) {
        vec4 click = uClicks[c];
        if (click.w <= 0.0) continue;
        vec2 rel = cell.xy + 0.5 - click.xy;
        float reach = length(rel) - click.z * 16.0;
        float fade = 1.0 - click.z / ${CLICK_SECONDS.toFixed(1)};
        float ring = exp(-reach * reach / 5.5) * fade * fade;
        if (ring < 0.03) continue;
        if (present) {
          power *= 1.0 + 2.4 * ring;
          rate = max(rate, 9.0);
        } else if (h31(cell + uSeed + float(c) * 5.1 + 71.0) < ring * 0.45) {
          present = true;
          power = 1.9 * ring;
          rate = 9.0;
        }
        float wColor = smoothstep(0.03, 0.22, ring);
        if (wColor > clickColorWeight) {
          clickColorWeight = wColor;
          float ang = atan(rel.y, rel.x); // +pi/2 = arriba, 0 = derecha, +-pi = izquierda
          if (ang >= 0.5235988 && ang <= 2.6179939) {
            clickColor = uTouchYellow; // arriba (30°..150°)
          } else if (ang > -1.5707963 && ang < 0.5235988) {
            clickColor = uTouchBlue;   // derecha (-90°..30°)
          } else {
            clickColor = uTouchRed;    // izquierda (150°..180° & -180°..-90°)
          }
        }
      }

      if (present && power > 0.001) {
        vec3 bob = 0.1 * sin(uTime * (0.4 + 0.5 * vec3(h31(id + 1.1), h31(id + 2.2), h31(id + 3.3))) + 6.2831 * vec3(h31(id + 4.4), h31(id + 5.5), h31(id + 6.6)));
        vec3 offset = (Lp - cell - 0.5 - bob) / 0.8;
        vec3 world = U * offset.x + V * offset.y + N * offset.z;
        vec2 rawLocal = vec2(dot(world, right), dot(world, up)) + 0.5;
        vec2 local = hoverSpawned ? (rawLocal - 0.5) / max(uHoverScale, 0.2) + 0.5 : rawLocal;
        if (local.x > 0.0 && local.x < 1.0 && local.y > 0.0 && local.y < 1.0) {
          float pixels = (depthScale / tt * 0.8) * (hoverSpawned ? uHoverScale : 1.0);
          float lod = uPixelate > 0.5
            ? clamp(log2(${ATLAS_CELL.toFixed(1)} / max(pixels, 1.0)), 2.0, 6.0)
            : clamp(log2(${ATLAS_CELL.toFixed(1)} / max(pixels, 1.0)) - 0.35, 0.0, 4.5);
          float seedHash = h31(id + uSeed + 11.0);
          float scrambleClock = uGlyphTime * rate + (hoverSpawned ? uTime * 2.2 : hoverWeight * uTime * 1.4);
          float charId = h31(id * 1.31 + floor(scrambleClock + seedHash * 9.0) * 17.17 + uSeed);
          float startIdx = hoverSpawned ? min(uHoverStart, max(0.0, uCount - 1.0)) : 0.0;
          float ink = glyphInRange(charId, local, lod, startIdx, uCount);
          float cover = uPixelate > 0.5
            ? smoothstep(0.25, 0.45, ink) * ink
            : smoothstep(0.32, 0.62, ink);
          if (cover > 0.0) {
            float beat = floor(uTime * 3.5 + seedHash * 3.0);
            if (h31(id * 0.73 + beat * 9.13 + uSeed) > 1.0 - uFlicker) {
              power *= hoverSpawned ? 2.6 : 5.5;
              if (clickColorWeight < 0.01) color = mix(color, vec3(1.0), 0.35);
            }
            color = mix(color, pick(fract(seedHash + 0.37 + uTime * 0.05 + Lp.y * 0.012)), 0.25);
            if (clickColorWeight > 0.001) {
              color = mix(color, clickColor, clickColorWeight);
            }
            float fog = exp(-tt / uCell * 0.0086);
            accum += color * cover * power * appear * fog * smoothstep(1.5, 4.0, pixels);
          }
        }
      }
    }
    L += dL;
  }

  outColor = vec4(accum * 0.3 * uBrightness, 1.0);
}`;

const DOWN = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 c = texture(uSource, uv + vec2(-0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(-0.5, 0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, 0.5) * uTexel).rgb;
  outColor = vec4(min(c * 0.25, vec3(2.0)), 1.0);
}`;

const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 c = texture(uSource, uv).rgb * 0.2270270;
  c += texture(uSource, uv + uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv - uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv + uStep * 3.2307692).rgb * 0.0702703;
  c += texture(uSource, uv - uStep * 3.2307692).rgb * 0.0702703;
  outColor = vec4(c, 1.0);
}`;

const UP = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform sampler2D uBase;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  outColor = vec4(texture(uBase, uv).rgb + texture(uSource, uv).rgb * 0.8, 1.0);
}`;

const ACCUM = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uPrev;
uniform vec2 uRes;
uniform float uGlow;
uniform float uBlend;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 bloom = texture(uBloom, uv).rgb;
  vec3 current = texture(uScene, uv).rgb + bloom * uGlow;
  vec3 previous = texture(uPrev, uv).rgb;
  outColor = vec4(mix(previous, current, uBlend), 1.0);
}`;

/* Composite pass:
   Pure black (#000000) gradient at the bottom rising smoothly into --bg (#000a11)
   above, letting monochrome glyphs and sun-yellow/red touched glyphs glow cleanly. */
const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uFade;
uniform float uAberration;
uniform float uOpacity;
out vec4 outColor;

float feather(float x, float w) {
  if (w <= 0.0) return 1.0;
  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float edgeMask(vec2 uv) {
  float fx = feather(uv.x, uFade * 0.24);
  float topFeather = smoothstep(1.0, 1.0 - uFade * 0.28, uv.y);
  // Smooth fade into pure black at the bottom edge
  float bottomFeather = smoothstep(0.0, 0.42, uv.y);
  return fx * topFeather * bottomFeather;
}

vec3 lightAt(vec2 uv) {
  return texture(uScene, clamp(uv, 0.0, 1.0)).rgb;
}

vec3 toneMap(vec3 c) {
  float peak = max(max(c.r, c.g), c.b);
  if (peak <= 0.0005) return vec3(0.0);
  float mapped = peak < 0.75 ? peak : 0.75 + 0.25 * (1.0 - exp(-(peak - 0.75) / 0.25));
  vec3 col = c * (mapped / peak);
  return mix(col, vec3(mapped), smoothstep(1.1, 2.8, peak) * 0.22);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
  float m = edgeMask(uv);
  vec2 dir = (uv - 0.5) * aspect;
  float edge = 1.0 - m;
  vec2 shift = dir * uAberration * (0.003 + 0.032 * edge * edge) / aspect;
  vec2 ur = uv + shift;
  vec2 ub = uv - shift;

  vec3 raw = vec3(
    lightAt(ur).r * edgeMask(ur),
    lightAt(uv).g * m,
    lightAt(ub).b * edgeMask(ub)
  );

  // Smooth gradient from pure black (#000000) at the bottom up to Origin --obsidian (#0f1011) above
  vec3 bottomBlack = vec3(0.0, 0.0, 0.0);
  vec3 topBg = vec3(0.0588, 0.0627, 0.0667);
  float verticalGrad = smoothstep(0.0, 0.58, uv.y);
  vec3 ground = mix(bottomBlack, topBg, verticalGrad);

  vec3 finalCol = ground + toneMap(raw);
  outColor = vec4(finalCol, 1.0) * uOpacity;
}`;

const SCENE_UNIFORMS = [
  "uAtlas",
  "uRes",
  "uAtlasGrid",
  "uCount",
  "uCell",
  "uBasis",
  "uFocal",
  "uDepth",
  "uTime",
  "uGlyphTime",
  "uDensity",
  "uFlicker",
  "uBrightness",
  "uSeed",
  "uColors",
  "uColorCount",
  "uTouchYellow",
  "uTouchBlue",
  "uTouchRed",
  "uHover",
  "uClicks",
  "uIntro",
  "uPixelate",
  "uHoverStart",
  "uHoverScale",
  "uHoverOpacity",
  "uMaxSteps",
];

const PROGRAMS = {
  scene: { source: SCENE, uniforms: SCENE_UNIFORMS },
  down: { source: DOWN, uniforms: ["uSource", "uTexel"] },
  blur: { source: BLUR, uniforms: ["uSource", "uStep", "uSize"] },
  up: { source: UP, uniforms: ["uSource", "uBase", "uSize"] },
  accum: { source: ACCUM, uniforms: ["uScene", "uBloom", "uPrev", "uRes", "uGlow", "uBlend"] },
  composite: {
    source: COMPOSITE,
    uniforms: ["uScene", "uRes", "uFade", "uAberration", "uOpacity"],
  },
};

const NAMES = Object.keys(PROGRAMS);

const compileShader = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const startProgram = (gl, source) => {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, source);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  return { program, vertex, fragment };
};

const finishProgram = (gl, job, names) => {
  const { program, vertex, fragment } = job;
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!linked && !gl.isContextLost()) {
    const broken = [vertex, fragment].filter((s) => !gl.getShaderParameter(s, gl.COMPILE_STATUS));
    if (broken.length) broken.forEach((s) => console.error(gl.getShaderInfoLog(s)));
    else console.error(gl.getProgramInfoLog(program));
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!linked) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
};

const buildAtlas = (gl, characters, fontFamily, customGlyphs) => {
  const hasCustom = Array.isArray(customGlyphs) && customGlyphs.length > 0;
  const list = hasCustom
    ? customGlyphs
    : [...new Set([...characters].filter((ch) => ch.trim()))];
  if (!list.length) list.push("#");
  const columns = Math.min(ATLAS_COLUMNS, list.length);
  const rows = Math.ceil(list.length / columns);
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_CELL * columns;
  canvas.height = ATLAS_CELL * rows;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (hasCustom) {
      // Draw each vector glyph into an isolated tile so destination-out cutouts
      // never affect neighboring cells in the atlas.
      const tile = document.createElement("canvas");
      tile.width = ATLAS_CELL;
      tile.height = ATLAS_CELL;
      const tctx = tile.getContext("2d");
      const scale = ATLAS_CELL / 64;
      if (tctx) {
        list.forEach((entry, idx) => {
          const col = idx % columns;
          const row = Math.floor(idx / columns);
          tctx.clearRect(0, 0, ATLAS_CELL, ATLAS_CELL);
          tctx.save();
          tctx.scale(scale, scale);
          entry.draw(tctx);
          tctx.restore();
          ctx.drawImage(tile, col * ATLAS_CELL, row * ATLAS_CELL);
        });
      }
    } else {
      ctx.font = `700 ${Math.round(ATLAS_CELL * 0.74)}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      list.forEach((ch, idx) => {
        const col = idx % columns;
        const row = Math.floor(idx / columns);
        ctx.fillText(ch, col * ATLAS_CELL + ATLAS_CELL / 2, row * ATLAS_CELL + ATLAS_CELL / 2 + 2);
      });
    }
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { texture, count: list.length, grid: [columns, rows] };
};

function render2DFallback(canvas, container) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = Math.max(1, container.clientWidth);
  const h = Math.max(1, container.clientHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, "#000000");
  grad.addColorStop(0.58, "#0f1011");
  grad.addColorStop(1, "#0f1011");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

const planeBasis = (tilt, turn, rotation) => {
  const a = (tilt * Math.PI) / 180;
  const b = (turn * Math.PI) / 180;
  const c = (rotation * Math.PI) / 180;
  const roll = (v) => [v[0] * Math.cos(c) - v[1] * Math.sin(c), v[0] * Math.sin(c) + v[1] * Math.cos(c), v[2]];
  const pitch = (v) => [v[0], v[1] * Math.cos(a) + v[2] * Math.sin(a), -v[1] * Math.sin(a) + v[2] * Math.cos(a)];
  const yaw = (v) => [v[0] * Math.cos(b) + v[2] * Math.sin(b), v[1], -v[0] * Math.sin(b) + v[2] * Math.cos(b)];
  const apply = (v) => yaw(pitch(roll(v)));
  return [apply([1, 0, 0]), apply([0, 1, 0]), apply([0, 0, 1])];
};

function queueBurst(state, point) {
  if (!point) return;
  state.clicks.push({ ...point, start: state.clock });
  if (state.clicks.length > MAX_CLICKS) state.clicks.shift();
}

export function advanceIntroBurst(state, project) {
  // Give the lower glyphs time to appear before starting the ring.
  if (!state.introBurstPending || state.clock < 0.8) return;
  state.introBurstPending = false;
  queueBurst(state, project(state.width / 2, state.height * 0.82));
}

export function initNeonGlyphsHero(container, userConfig = {}) {
  if (!container) return () => {};
  const canvas = container.querySelector("canvas");
  if (!canvas) return () => {};

  const s = { ...DEFAULT_CONFIG, ...userConfig };
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    premultipliedAlpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });

  if (!gl) {
    render2DFallback(canvas, container);
    const onFallbackResize = () => render2DFallback(canvas, container);
    window.addEventListener("resize", onFallbackResize);
    return () => window.removeEventListener("resize", onFallbackResize);
  }

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const floatTargets = Boolean(gl.getExtension("EXT_color_buffer_float"));
  const jobs = {};
  const programs = {};
  let broken = false;

  for (const name of NAMES) {
    const job = startProgram(gl, PROGRAMS[name].source);
    if (!job) broken = true;
    else jobs[name] = job;
  }

  const finishAll = () => {
    for (const name of NAMES) {
      const job = jobs[name];
      if (!job) continue;
      delete jobs[name];
      const done = finishProgram(gl, job, PROGRAMS[name].uniforms);
      if (done) programs[name] = done;
      else broken = true;
    }
    return !broken;
  };
  if (!parallel) finishAll();

  const vao = gl.createVertexArray();
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const probeCtx = probe.getContext("2d", { willReadFrequently: true });
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const colorData = new Float32Array(MAX_COLORS * 3);
  const clickData = new Float32Array(MAX_CLICKS * 4);

  const toRgb = (value) => {
    if (!probeCtx || !value) return [1, 1, 1];
    probeCtx.clearRect(0, 0, 1, 1);
    probeCtx.fillStyle = "#000000";
    probeCtx.fillStyle = value;
    probeCtx.fillRect(0, 0, 1, 1);
    const [r, g, b] = probeCtx.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };

  const palette = s.colors.slice(0, MAX_COLORS);
  palette.forEach((color, idx) => colorData.set(toRgb(color), idx * 3));
  const touchYellow = toRgb(s.touchColors?.[0] ?? "#ffd426");
  const touchBlue = toRgb(s.touchColors?.[1] ?? "#2979ff");
  const touchRed = toRgb(s.touchColors?.[2] ?? "#ff293b");

  const state = {
    time: 0,
    glyphTime: 0,
    clock: 0,
    intro: s.intro && !reduce ? 0 : INTRO_SECONDS,
    width: 1,
    height: 1,
    ratio: 1,
    colorCount: palette.length,
    atlas: buildAtlas(gl, s.characters, s.fontFamily, s.customGlyphs),
    targets: null,
    flip: 0,
    fresh: true,
    pointer: { x: 0, y: 0, inside: false },
    hover: { x: 0, y: 0, vx: 0, vy: 0, presence: 0, placed: false },
    lean: { x: 0, y: 0, vx: 0, vy: 0 },
    angles: { tilt: s.tilt, turn: s.turn },
    clicks: [],
    introBurstPending: s.intro && !reduce,
  };

  let raf = 0;
  let last = 0;
  let visible = true;
  let alive = true;
  let lost = false;

  if (!Array.isArray(s.customGlyphs) || s.customGlyphs.length === 0) {
    document.fonts?.load?.(`700 64px ${s.fontFamily}`, s.characters).then(
      () => {
        if (!alive || gl.isContextLost()) return;
        if (state.atlas) gl.deleteTexture(state.atlas.texture);
        state.atlas = buildAtlas(gl, s.characters, s.fontFamily, null);
        wake();
      },
      () => {}
    );
  }

  const makeTarget = (width, height) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      floatTargets ? gl.RGBA16F : gl.RGBA8,
      width,
      height,
      0,
      gl.RGBA,
      floatTargets ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      null
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, framebuffer, width, height };
  };

  const freeTarget = (target) => {
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.framebuffer);
  };

  const freeTargets = () => {
    if (!state.targets) return;
    freeTarget(state.targets.scene);
    state.targets.trail.forEach(freeTarget);
    state.targets.levels.forEach((level) => {
      freeTarget(level.a);
      freeTarget(level.b);
    });
    state.targets = null;
  };

  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const lowCores = typeof navigator !== "undefined" && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
  const isConstrainedDevice = () => coarsePointer || lowCores || state.width <= 768;

  const syncTargets = () => {
    const w = canvas.width;
    const h = canvas.height;
    const constrained = isConstrainedDevice();
    const bloomLevels = constrained ? 4 : BLOOM_LEVELS;
    if (
      state.targets &&
      state.targets.width === w &&
      state.targets.height === h &&
      state.targets.levels.length === bloomLevels
    ) {
      return;
    }
    freeTargets();
    const pixelBudget = constrained ? 550000 : 1400000;
    const budgetScale = Math.min(1, Math.sqrt(pixelBudget / Math.max(1, w * h)));
    const quality = Math.min(constrained ? 0.75 : 1, 1.5 / Math.max(state.ratio, 1), budgetScale);
    const sw = Math.max(1, Math.round(w * quality));
    const sh = Math.max(1, Math.round(h * quality));
    const levels = [];
    let lw = sw;
    let lh = sh;
    for (let i = 0; i < bloomLevels; i++) {
      lw = Math.max(1, Math.round(lw / 2));
      lh = Math.max(1, Math.round(lh / 2));
      levels.push({ a: makeTarget(lw, lh), b: makeTarget(lw, lh) });
    }
    state.targets = {
      width: w,
      height: h,
      scene: makeTarget(sw, sh),
      trail: [makeTarget(w, h), makeTarget(w, h)],
      levels,
    };
    state.flip = 0;
    state.fresh = true;
  };

  const syncAngles = () => {
    const t = state.clock;
    state.angles.tilt = s.tilt + s.sway * 4 * Math.sin(t * 0.17 + 1.1) + state.lean.y;
    state.angles.turn = s.turn + s.sway * 9 * Math.sin(t * 0.11) + state.lean.x;
  };

  const project = (px, py) => {
    const focal = 1 / Math.tan((s.perspective * Math.PI) / 180 / 2);
    const [U, V, N] = planeBasis(state.angles.tilt, state.angles.turn, s.rotation);
    const d = [(px - state.width / 2) / state.height, (state.height / 2 - py) / state.height, -focal];
    const dn = d[0] * N[0] + d[1] * N[1] + d[2] * N[2];
    if (dn > -1e-5) return null;
    const t = (-focal * N[2]) / dn;
    const P = [d[0] * t, d[1] * t, d[2] * t + focal];
    const cell = s.cellSize / state.height;
    return {
      x: (P[0] * U[0] + P[1] * U[1] + P[2] * U[2]) / cell,
      y: (P[0] * V[0] + P[1] * V[1] + P[2] * V[2]) / cell,
    };
  };

  const draw = (program, target, width, height) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(program.program);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const bind = (unit, texture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };

  const render = (dt) => {
    const { scene, down, blur, up, accum, composite } = programs;
    if (!scene || !down || !blur || !up || !accum || !composite || broken || lost) return;
    syncTargets();
    if (!state.atlas || !state.targets) return;
    const targets = state.targets;
    const w = canvas.width;
    const h = canvas.height;
    gl.disable(gl.BLEND);
    gl.bindVertexArray(vao);

    syncAngles();
    const u = scene.uniforms;
    gl.useProgram(scene.program);
    bind(0, state.atlas.texture);
    gl.uniform1i(u.uAtlas, 0);
    gl.uniform2f(u.uRes, targets.scene.width, targets.scene.height);
    gl.uniform2f(u.uAtlasGrid, state.atlas.grid[0], state.atlas.grid[1]);
    gl.uniform1f(u.uCount, state.atlas.count);
    gl.uniform1f(u.uCell, s.cellSize / state.height);
    const [U, V, N] = planeBasis(state.angles.tilt, state.angles.turn, s.rotation);
    gl.uniformMatrix3fv(u.uBasis, false, [...U, ...V, ...N]);
    gl.uniform1f(u.uFocal, 1 / Math.tan((s.perspective * Math.PI) / 180 / 2));
    gl.uniform1f(u.uDepth, s.depth);
    gl.uniform1f(u.uTime, state.time);
    gl.uniform1f(u.uGlyphTime, state.glyphTime);
    gl.uniform1f(u.uDensity, s.density);
    gl.uniform1f(u.uFlicker, s.flicker * 0.07);
    gl.uniform1f(u.uPixelate, s.pixelate ?? 0);
    gl.uniform1f(u.uHoverStart, s.hoverGlyphStart ?? 0);
    gl.uniform1f(u.uHoverScale, s.hoverGlyphScale ?? 0.74);
    gl.uniform1f(u.uHoverOpacity, s.hoverGlyphOpacity ?? 1.18);
    gl.uniform1f(u.uMaxSteps, isConstrainedDevice() ? 32 : MAX_STEPS);
    gl.uniform1f(u.uBrightness, s.brightness);
    gl.uniform1f(u.uSeed, (s.variation % 1000) * 13.37);
    gl.uniform3fv(u.uColors, colorData);
    gl.uniform1f(u.uColorCount, state.colorCount);
    gl.uniform3f(u.uTouchYellow, touchYellow[0], touchYellow[1], touchYellow[2]);
    gl.uniform3f(u.uTouchBlue, touchBlue[0], touchBlue[1], touchBlue[2]);
    gl.uniform3f(u.uTouchRed, touchRed[0], touchRed[1], touchRed[2]);
    gl.uniform4f(u.uHover, state.hover.x, state.hover.y, 5.5, state.hover.presence);
    clickData.fill(0);
    state.clicks.forEach((click, idx) => {
      clickData[idx * 4] = click.x;
      clickData[idx * 4 + 1] = click.y;
      clickData[idx * 4 + 2] = state.clock - click.start;
      clickData[idx * 4 + 3] = 1;
    });
    gl.uniform4fv(u.uClicks, clickData);
    gl.uniform1f(u.uIntro, state.intro);
    draw(scene, targets.scene, targets.scene.width, targets.scene.height);

    // Multi-level bloom pyramid
    let source = targets.scene;
    targets.levels.forEach((level) => {
      gl.useProgram(down.program);
      bind(0, source.texture);
      gl.uniform1i(down.uniforms.uSource, 0);
      gl.uniform2f(down.uniforms.uTexel, 1 / source.width, 1 / source.height);
      draw(down, level.a, level.a.width, level.a.height);

      gl.useProgram(blur.program);
      gl.uniform1i(blur.uniforms.uSource, 0);
      gl.uniform2f(blur.uniforms.uSize, level.a.width, level.a.height);
      bind(0, level.a.texture);
      gl.uniform2f(blur.uniforms.uStep, 1 / level.a.width, 0);
      draw(blur, level.b, level.a.width, level.a.height);
      bind(0, level.b.texture);
      gl.uniform2f(blur.uniforms.uStep, 0, 1 / level.a.height);
      draw(blur, level.a, level.a.width, level.a.height);
      source = level.a;
    });

    for (let i = targets.levels.length - 2; i >= 0; i--) {
      const level = targets.levels[i];
      gl.useProgram(up.program);
      bind(0, targets.levels[i + 1].a.texture);
      bind(1, level.a.texture);
      gl.uniform1i(up.uniforms.uSource, 0);
      gl.uniform1i(up.uniforms.uBase, 1);
      gl.uniform2f(up.uniforms.uSize, level.b.width, level.b.height);
      draw(up, level.b, level.b.width, level.b.height);
      const swap = level.a;
      level.a = level.b;
      level.b = swap;
    }

    // Temporal trails + bloom accumulation
    const read = targets.trail[state.flip];
    const write = targets.trail[1 - state.flip];
    const au = accum.uniforms;
    gl.useProgram(accum.program);
    bind(0, targets.scene.texture);
    bind(1, targets.levels[0].a.texture);
    bind(2, read.texture);
    gl.uniform1i(au.uScene, 0);
    gl.uniform1i(au.uBloom, 1);
    gl.uniform1i(au.uPrev, 2);
    gl.uniform2f(au.uRes, w, h);
    gl.uniform1f(au.uGlow, s.glow * 1.8);
    const tau = s.trails * 0.15;
    gl.uniform1f(au.uBlend, state.fresh || tau <= 0.001 ? 1 : 1 - Math.exp(-Math.max(dt, 1 / 240) / tau));
    draw(accum, write, w, h);
    state.flip = 1 - state.flip;
    state.fresh = false;

    const cu = composite.uniforms;
    gl.useProgram(composite.program);
    bind(0, write.texture);
    gl.uniform1i(cu.uScene, 0);
    gl.uniform2f(cu.uRes, w, h);
    gl.uniform1f(cu.uFade, s.fade);
    gl.uniform1f(cu.uAberration, s.aberration);
    gl.uniform1f(cu.uOpacity, s.opacity);
    draw(composite, null, w, h);
    gl.bindVertexArray(null);
  };

  const pending = () => NAMES.filter((name) => jobs[name]);
  const compiling = () =>
    NAMES.some((name) => {
      const job = jobs[name];
      return Boolean(job && parallel && !gl.getProgramParameter(job.program, parallel.COMPLETION_STATUS_KHR));
    });
  const ready = () => {
    if (broken) return false;
    if (!pending().length) return true;
    if (!parallel || compiling()) return false;
    return finishAll();
  };

  let cachedRect = null;
  const refreshRect = () => {
    cachedRect = container.getBoundingClientRect();
  };

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    state.width = width;
    state.height = height;
    const maxDpr = isConstrainedDevice() ? 1.25 : 2;
    const base = Math.min(window.devicePixelRatio || 1, maxDpr);
    const longest = Math.max(width, height) * base;
    const ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
    const pixelWidth = Math.max(1, Math.round(width * ratio));
    const pixelHeight = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    state.ratio = pixelHeight / height;
    state.fresh = true;
    refreshRect();
    if (ready()) render(0);
  };

  const frame = (now) => {
    raf = 0;
    if (!alive || !visible || document.hidden || lost) return;
    if (!ready()) {
      if (!broken && pending().length) raf = requestAnimationFrame(frame);
      return;
    }
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const moving = !reduce;
    if (moving) {
      state.clock += dt;
      state.intro += dt;
      state.time += dt * s.speed;
      state.glyphTime += dt * s.scramble;
      state.clicks = state.clicks.filter((c) => state.clock - c.start < CLICK_SECONDS);
    } else if (state.intro < INTRO_SECONDS) {
      state.intro = INTRO_SECONDS;
    }

    const { pointer, hover, lean } = state;
    const leaning = s.mouseInteraction && pointer.inside && !reduce;
    const leanX = leaning ? ((pointer.x / state.width) * 2 - 1) * 5 : 0;
    const leanY = leaning ? ((pointer.y / state.height) * 2 - 1) * 3 : 0;
    if (dt > 0) {
      lean.vx += (40 * (leanX - lean.x) - 12 * lean.vx) * dt;
      lean.vy += (40 * (leanY - lean.y) - 12 * lean.vy) * dt;
      lean.x += lean.vx * dt;
      lean.y += lean.vy * dt;
    }
    syncAngles();

    advanceIntroBurst(state, project);

    const target = leaning ? project(pointer.x, pointer.y) : null;
    if (target) {
      if (!hover.placed) {
        hover.x = target.x;
        hover.y = target.y;
        hover.vx = 0;
        hover.vy = 0;
        hover.placed = true;
      }
      if (dt > 0) {
        hover.vx += (90 * (target.x - hover.x) - 18 * hover.vx) * dt;
        hover.vy += (90 * (target.y - hover.y) - 18 * hover.vy) * dt;
        hover.x += hover.vx * dt;
        hover.y += hover.vy * dt;
      }
    }
    const goal = target ? 1 : 0;
    hover.presence += (goal - hover.presence) * (1 - Math.exp(-dt / (goal > hover.presence ? 0.25 : 0.6)));
    if (!target && hover.presence < 0.001) hover.placed = false;

    render(dt);

    const animating = moving && (s.speed > 0 || s.scramble > 0 || s.sway > 0 || state.clicks.length > 0);
    const settling =
      Math.abs(goal - hover.presence) > 0.002 ||
      state.intro < INTRO_SECONDS ||
      Math.hypot(lean.vx, lean.vy) > 0.01 ||
      Math.hypot(leanX - lean.x, leanY - lean.y) > 0.01;
    if (animating || settling) raf = requestAnimationFrame(frame);
    else last = 0;
  };

  const wake = () => {
    if (!raf && alive && visible && !document.hidden && !lost) raf = requestAnimationFrame(frame);
  };

  const locate = (event) => {
    const rect = cachedRect ?? container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
  };

  const onPointerMove = (event) => {
    if (!visible || document.hidden || !s.mouseInteraction) return;
    const spot = locate(event);
    state.pointer.x = spot.x;
    state.pointer.y = spot.y;
    state.pointer.inside = spot.inside;
    wake();
  };

  const onPointerDown = (event) => {
    if (!visible || !s.mouseInteraction || !s.burstOnClick || event.button !== 0 || reduce) return;
    if (
      event.target instanceof Element &&
      event.target.closest('a, button, input, textarea, select, label, [role="button"]')
    ) {
      return;
    }
    refreshRect();
    const spot = locate(event);
    if (!spot.inside) return;
    state.pointer.x = spot.x;
    state.pointer.y = spot.y;
    state.pointer.inside = true;
    queueBurst(state, project(spot.x, spot.y));
    wake();
  };

  const onScroll = () => {
    if (visible) cachedRect = null;
  };

  const onPointerLeave = () => {
    state.pointer.inside = false;
    wake();
  };

  const onVisibility = () => {
    last = 0;
    wake();
  };

  const onLost = (event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) {
      last = 0;
      wake();
    }
  });
  io.observe(container);

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("scroll", onScroll, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);

  resize();
  wake();

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("scroll", onScroll);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.removeEventListener("webglcontextlost", onLost);
    if (!gl.isContextLost()) {
      gl.deleteVertexArray(vao);
      freeTargets();
      if (state.atlas) gl.deleteTexture(state.atlas.texture);
      NAMES.forEach((name) => {
        if (programs[name]) gl.deleteProgram(programs[name].program);
      });
    }
  };
}
