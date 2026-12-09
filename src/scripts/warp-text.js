// The fragment shader uses the React Bits WarpText pinch preset. The HTML
// heading supplies its own font, responsive line breaks and static fallback.
import fragment from "./warp-text.frag?raw";

const vertex = `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0);
}`;

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function rasterizeWords(copy, bounds, dpr) {
  const surface = document.createElement("canvas");
  surface.width = Math.max(1, Math.round(bounds.width * dpr));
  surface.height = Math.max(1, Math.round(bounds.height * dpr));
  const ctx = surface.getContext("2d");
  if (!ctx) return null;

  const style = getComputedStyle(copy);
  ctx.scale(surface.width / bounds.width, surface.height / bounds.height);
  const nodes = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let glitchWord = [0, 0, 0, 0];
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    const glitch = node.parentElement?.hasAttribute("data-warp-glitch");
    const nodeStyle = node.parentElement ? getComputedStyle(node.parentElement) : style;
    ctx.font = `${nodeStyle.fontStyle} ${nodeStyle.fontWeight} ${nodeStyle.fontSize} ${nodeStyle.fontFamily}`;
    ctx.letterSpacing = nodeStyle.letterSpacing;
    ctx.fillStyle = nodeStyle.color;
    const metrics = ctx.measureText("M");
    const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
    for (const word of node.textContent.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      // If zoom forces a word to break across lines, keep the native heading.
      if (range.getClientRects().length !== 1) return null;
      const rect = range.getBoundingClientRect();
      const text = nodeStyle.textTransform === "uppercase" ? word[0].toUpperCase() : word[0];
      ctx.fillText(text, rect.left - bounds.left, rect.top - bounds.top + rect.height / 2 + baseline);
      if (glitch) {
        // The uploaded texture is flipped along Y, so shader coordinates start at the bottom.
        glitchWord = [
          (rect.left - bounds.left) / bounds.width,
          (bounds.bottom - rect.bottom) / bounds.height,
          (rect.right - bounds.left) / bounds.width,
          (bounds.bottom - rect.top) / bounds.height,
        ];
      }
    }
  }
  return { surface, glitchWord };
}

export function initWarpText(heading) {
  const motion = matchMedia("(prefers-reduced-motion: no-preference) and (forced-colors: none)");
  const canvas = heading.querySelector("canvas");
  const copy = heading.querySelector(".warp-text-copy");
  let stop = () => {};
  function syncPreference() {
    stop();
    stop = () => {};
    delete heading.dataset.ready;
    if (motion.matches) stop = animateHeading(heading, copy, canvas);
  }
  syncPreference();
  motion.addEventListener("change", syncPreference);
}

function animateHeading(heading, copy, canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, depth: false, antialias: false });
  if (!gl) return () => {};
  const program = createProgram(gl);
  if (!program) return () => {};
  const texture = gl.createTexture();
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  }
  for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
    gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
  }
  const uniform = Object.fromEntries(["uResolution", "uTime", "uIntro", "uGlitchWord"]
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const events = new AbortController();
  const options = { signal: events.signal };
  let visible = false;
  let ready = false;
  let elapsed = 0;
  let previous = 0;
  let frame = 0;
  function render(now) {
    const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
    previous = now;
    elapsed += dt;
    gl.uniform1f(uniform.uTime, elapsed);
    gl.uniform1f(uniform.uIntro, Math.max(0, 1 - elapsed / 1.6) ** 3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    heading.dataset.ready = "";
    frame = requestAnimationFrame(render);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (ready && visible && !document.hidden) frame = requestAnimationFrame(render);
  }
  function resize() {
    if (events.signal.aborted) return;
    const bounds = heading.getBoundingClientRect();
    const maxDpr = matchMedia("(pointer: coarse)").matches ? 1.5 : 2;
    const image = rasterizeWords(copy, bounds, Math.min(devicePixelRatio || 1, maxDpr));
    ready = Boolean(image);
    if (image) {
      const { surface, glitchWord } = image;
      canvas.width = surface.width;
      canvas.height = surface.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform.uResolution, canvas.width, canvas.height);
      gl.uniform4fv(uniform.uGlitchWord, glitchWord);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface);
    } else {
      delete heading.dataset.ready;
    }
    schedule();
  }

  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  visibility.observe(heading);
  document.fonts.ready.then(() => {
    if (!events.signal.aborted) size.observe(heading);
  });
  document.addEventListener("visibilitychange", schedule, options);

  function stop() {
    events.abort();
    cancelAnimationFrame(frame);
    size.disconnect();
    visibility.disconnect();
    gl.deleteProgram(program);
    gl.deleteTexture(texture);
    delete heading.dataset.ready;
  }
  canvas.addEventListener("webglcontextlost", stop, options);
  return stop;
}
