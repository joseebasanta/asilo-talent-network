#version 300 es
// Adapted from David Haz’s React Bits WarpText. See WarpText.LICENSE.md.
precision highp float;

uniform sampler2D uTextTexture;
uniform vec2 uResolution;
const float idleDrift = 0.55;
uniform float uTime;
const float uWarpStrength = 0.07;
const float uWarpScale = 1.6;
const float uSpeed = 0.55;
const float lensRadius = 0.52;
const float lensStrength = 0.62;
const float uRefraction = 0.012;
const float uChromatic = 0.75;
uniform float uIntro;
uniform vec4 uGlitchWord;
const float glitchDuration = 0.24;

in vec2 vUv;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

vec4 sampleText(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec4(0.0);
  }
  return texture(uTextTexture, uv);
}

bool insideGlitchWord(vec2 uv) {
  return all(greaterThanEqual(uv, uGlitchWord.xy)) && all(lessThan(uv, uGlitchWord.zw));
}

float glitchOffset(float y, float age) {
  vec2 wordSize = uGlitchWord.zw - uGlitchWord.xy;
  if (wordSize.y <= 0.0 || y < uGlitchWord.y || y >= uGlitchWord.w) return 0.0;

  float row = floor((y - uGlitchWord.y) / wordSize.y * 9.0);
  float phase = floor(age / (glitchDuration / 4.0));
  float band = mod(row + phase, 5.0);
  float direction = band == 0.0 ? 1.0 : band == 2.0 ? -0.7 : 0.0;
  return direction * wordSize.x * 0.045 * (1.0 - age / glitchDuration);
}

vec4 sampleGlitchedText(vec2 uv, float offset) {
  vec2 shifted = uv - vec2(offset, 0.0);
  vec4 base = insideGlitchWord(uv) ? vec4(0.0) : sampleText(uv);
  if (!insideGlitchWord(shifted)) return base;
  // Composite only texels from the marked word over any neighboring lettering.
  return base + sampleText(shifted) * (1.0 - base.a);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float time = uTime * uSpeed;
  float scale = max(uWarpScale, 0.001);

  vec2 drift = vec2(time * 0.055, -time * 0.045);
  float n1 = fbm(uv * scale * 3.1 + drift);
  float n2 = fbm((uv + 19.17) * scale * 3.4 - drift.yx);
  vec2 ambient = (vec2(n1, n2) - 0.5) * (uWarpStrength * 0.045 + uIntro * 0.18);

  vec2 lensCenter = vec2(0.5) + vec2(sin(uTime * 0.33) * 0.19, cos(uTime * 0.27) * 0.17);
  vec2 lensDelta = uv - lensCenter;
  vec2 aspectDelta = vec2(lensDelta.x * aspect, lensDelta.y);
  float dist = length(aspectDelta);
  float radius = max(lensRadius, 0.001);
  float t = clamp(dist / radius, 0.0, 1.0);
  float lens = (1.0 - smoothstep(0.0, radius, dist)) * idleDrift;
  float bulge = t * (1.0 - t) * (1.0 - t) * 6.75 * idleDrift;
  vec2 dir = dist > 0.0001 ? vec2(aspectDelta.x / aspect, aspectDelta.y) / dist : vec2(0.0);

  float rippleWave = sin(dist * 28.0 - time * 4.2) * 0.5 + 0.5;
  float rippleRing = (rippleWave - 0.5);
  vec2 bend = dir * rippleRing * bulge * lensStrength * 0.016;

  // Pinch the lettering around the drifting lens.
  bend += dir * bulge * lensStrength * 0.045;

  vec2 rest = uv + ambient;
  vec2 splitDir = ambient + bend;
  float splitLen = length(splitDir);
  splitDir = splitLen > 0.00001 ? splitDir / splitLen : vec2(0.7071, 0.7071);
  vec2 warpedUv = rest + bend;
  // First pulse at four seconds, then every nine seconds of visible animation.
  float glitchAge = mod(uTime + 5.0, 9.0);
  // Move all RGB taps together so the glitch carries the existing chromatic fringe.
  float offset = glitchAge < glitchDuration ? glitchOffset(warpedUv.y, glitchAge) : 0.0;
  // Keep the tinted word's RGB split visible even when the lens drifts away.
  vec2 wordUv = warpedUv - vec2(offset, 0.0);
  vec2 wordInset = min(wordUv - uGlitchWord.xy, uGlitchWord.zw - wordUv) * uResolution;
  float wordRefraction = smoothstep(-4.0, 4.0, min(wordInset.x, wordInset.y)) * 1.5;
  float refraction = max(0.35 + lens * 1.65, wordRefraction) + uIntro * 3.0;
  vec2 split = splitDir * uRefraction * 0.16 * refraction;
  float dispersion = uChromatic * 0.5;

  vec3 ink = vec3(0.0);
  vec3 cover = vec3(0.0);
  vec3 weight = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float k = 1.0 - float(i) / 3.0;
    vec2 sampleUv = rest + bend * (1.0 + dispersion * k) + split * k;
    vec4 tap = offset != 0.0 ? sampleGlitchedText(sampleUv, offset) : sampleText(sampleUv);
    vec3 band = vec3(max(k, 0.0), 1.0 - abs(k), max(-k, 0.0));
    ink += tap.rgb * band;
    cover += tap.a * band;
    weight += band;
  }
  ink /= weight;
  cover /= weight;
  float a = max(max(cover.r, cover.g), cover.b);
  // Keep the text color in the shared ink and use RGB coverage at the fringes.
  float sharedCover = min(min(cover.r, cover.g), cover.b);
  vec3 color = mix(ink, cover, (a - sharedCover) / max(a, 0.00001));
  color = min(color + lens * cover.g * 0.055, vec3(a));
  fragColor = vec4(color, a);
}
