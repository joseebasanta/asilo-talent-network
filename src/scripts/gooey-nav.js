// Split a raster of the rounded background into tiles. Each tile briefly
// becomes a glyph in flight, then becomes its piece of the destination pill.
import { VENEZUELAN_GLYPHS } from "./venezuelan-glyphs.js";

const COLS = 12;
const ROWS = 4;
const FLIGHT_MS = 1100;
const TAU = Math.PI * 2;
const HANDOFF_KEY = "asilo:gooey-nav-from";

function smooth(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// Sixteen glyphs orbit the equator. The rest sample the globe at even latitudes.
export function glyphOrbit(i, rotation) {
  let x, y, depth;
  if (i % 3 === 0) {
    const angle = TAU * i / (COLS * ROWS) + rotation;
    depth = Math.sin(angle);
    x = 73 * Math.cos(angle);
    y = 14 * depth;
  } else {
    const n = i - Math.floor(i / 3) - 1;
    const latitude = 1 - 2 * (n + 0.5) / 32;
    const radius = Math.sqrt(1 - latitude * latitude);
    const angle = n * 2.399963 + rotation;
    const swell = 1 + 0.09 * Math.sin(3 * angle + rotation);
    depth = radius * Math.sin(angle);
    x = 37 * radius * Math.cos(angle) * swell;
    y = 29 * latitude * swell;
  }
  return { x, y: y - 0.18 * x, depth };
}

function raster(width, height, draw) {
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  const ctx = image.getContext("2d");
  draw(ctx);
  return image;
}

function pillImage(box, color, dpr) {
  // Whole-pixel tile boundaries keep neighboring samples aligned.
  const width = COLS * Math.ceil(box.width * dpr / COLS);
  const height = ROWS * Math.ceil(box.height * dpr / ROWS);
  return raster(width, height, ctx => {
    ctx.scale(width / box.width, height / box.height);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(0, 0, box.width, box.height, box.height / 2);
    ctx.fill();
  });
}

function readOrigin(count) {
  try {
    const value = sessionStorage.getItem(HANDOFF_KEY);
    sessionStorage.removeItem(HANDOFF_KEY);
    if (!value) return -1;
    const { from, to, ts } = JSON.parse(value);
    if (to === location.pathname + location.search + location.hash &&
        Date.now() - ts < 4000 && Number.isInteger(from) && from >= 0 && from < count) return from;
  } catch { /* Storage is optional. */ }
  return -1;
}

export function initGooeyNav(root) {
  if (!root) return null;
  const stage = root.querySelector(".gooey-nav__stage");
  const canvas = root.querySelector("canvas");
  const items = [...root.querySelectorAll("[data-gooey-index]")];
  if (!stage || !canvas || !items.length) return null;
  const ctx = canvas.getContext("2d");
  const glyphs = ctx ? VENEZUELAN_GLYPHS.map(({ draw }) => raster(64, 64, draw)) : [];
  const links = items.map(item => item.querySelector("a[href]"));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  const initial = Number(root.dataset.initialIndex) || 0;
  function routeIndex() {
    const index = links.findIndex(link => link.hash && link.href === location.href);
    return index < 0 ? initial : index;
  }

  let current = routeIndex();
  let target = current;
  let boxes = [];
  let pills = [];
  let points = [];
  let tileIndex = current;
  let tileOpacity = 1;
  let frame = 0;
  let rotation = 0;
  let halo = 0;
  let center = { x: 0, y: 0 };
  const glow = ctx && raster(96, 96, brush => {
    const light = brush.createRadialGradient(43, 46, 0, 48, 48, 48);
    light.addColorStop(0, "rgba(206, 226, 255, .29)");
    light.addColorStop(0.7, "rgba(146, 193, 247, .13)");
    light.addColorStop(1, "rgba(146, 193, 247, 0)");
    brush.fillStyle = light;
    brush.fillRect(0, 0, 96, 96);
  });

  function clear() {
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
  const syncActive = () => items.forEach((item, i) => item.toggleAttribute("data-active", i === current));
  syncActive();

  function layout(index) {
    const box = boxes[index];
    return Array.from({ length: COLS * ROWS }, (_, i) => ({
      x: box.x + (i % COLS + 0.5) * box.width / COLS,
      y: box.y + (Math.floor(i / COLS) + 0.5) * box.height / ROWS,
      depth: 0,
    }));
  }

  function settle() {
    tileIndex = target;
    tileOpacity = 1;
    points = layout(target);
    const box = boxes[target];
    center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    halo = 0;
    clear();
    delete root.dataset.flying;
  }

  function measure() {
    cancelAnimationFrame(frame);
    const bounds = stage.getBoundingClientRect();
    boxes = [];
    if (!ctx || !bounds.width) return;
    boxes = items.map(item => {
      const rect = item.getBoundingClientRect();
      return { x: rect.x - bounds.x, y: rect.y - bounds.y, width: rect.width, height: rect.height };
    });
    const dpr = Math.min(devicePixelRatio, 2);
    const surface = canvas.getBoundingClientRect();
    canvas.width = Math.round(surface.width * dpr);
    canvas.height = Math.round(surface.height * dpr);
    ctx.setTransform(canvas.width / surface.width, 0, 0, canvas.height / surface.height, 0, 0);
    ctx.translate(bounds.left - surface.left, bounds.top - surface.top);
    const color = getComputedStyle(canvas).color;
    pills = boxes.map(box => pillImage(box, color, dpr));
    settle();
  }

  function paintFlight() {
    const image = pills[tileIndex];
    const sw = image.width / COLS, sh = image.height / ROWS;
    const w = boxes[tileIndex].width / COLS, h = boxes[tileIndex].height / ROWS;
    clear();
    // A translucent, breathing core and a thin tilted ring unify the loose glyphs.
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(-0.18);
    ctx.globalAlpha = halo;
    const swell = Math.sin(rotation * 2);
    ctx.scale(1 + 0.065 * swell, 1 - 0.065 * swell);
    ctx.drawImage(glow, -46, -35, 92, 70);
    ctx.strokeStyle = "rgba(195, 224, 255, .34)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 73, 14, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    for (const [i, { x, y, depth }] of points.entries()) {
      if (tileOpacity > 0) {
        ctx.globalAlpha = tileOpacity;
        ctx.drawImage(image, i % COLS * sw, Math.floor(i / COLS) * sh, sw, sh,
          x - w / 2, y - h / 2, w, h);
      }
      if (tileOpacity < 1) {
        const size = (9 + i % 3 * 2) * (1 + depth * 0.28);
        ctx.globalAlpha = (1 - tileOpacity) * (0.73 + depth * 0.27);
        ctx.drawImage(glyphs[i % glyphs.length], x - size / 2, y - size / 2, size, size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function move(index, animate = false) {
    cancelAnimationFrame(frame);
    target = index;
    if (!boxes.length) return;
    if (!animate || reduced.matches) {
      settle();
      return;
    }
    root.dataset.flying = "";
    const start = points;
    const end = layout(index);
    const initialOpacity = tileOpacity;
    const initialCenter = center;
    const initialHalo = halo;
    const initialRotation = rotation;
    const box = boxes[index];
    const destX = box.x + box.width / 2, destY = box.y + box.height / 2;
    const direction = destX >= center.x ? 1 : -1;
    const began = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - began) / FLIGHT_MS);
      if (t >= 1) {
        settle();
        return;
      }
      // Open, spend the middle third in orbit, then condense into the new pill.
      const open = smooth(t / 0.32);
      const gather = smooth((t - 0.66) / 0.34);
      const orbit = open * (1 - gather);
      const travel = smooth(t);
      rotation = initialRotation + direction * t * Math.PI * 1.35;
      center = {
        x: initialCenter.x + (destX - initialCenter.x) * travel,
        y: initialCenter.y + (destY - initialCenter.y) * travel,
      };
      halo = (initialHalo + (1 - initialHalo) * open) * (1 - gather);
      if (t >= 0.5) tileIndex = index;
      tileOpacity = initialOpacity * (1 - open) + gather;
      points = end.map((to, i) => {
        const offset = glyphOrbit(i, rotation);
        const baseX = start[i].x + (to.x - start[i].x) * travel;
        const baseY = start[i].y + (to.y - start[i].y) * travel;
        return {
          x: baseX + (center.x + offset.x - baseX) * orbit,
          y: baseY + (center.y + offset.y - baseY) * orbit,
          depth: start[i].depth * (1 - open) + offset.depth * orbit,
        };
      });
      paintFlight();
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  function select(index, animate = false) {
    if (!Number.isInteger(index) || !items[index]) return;
    current = index;
    syncActive();
    move(index, animate);
  }

  links.forEach((link, index) => {
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.pathname === location.pathname && link.search === location.search && link.hash) {
        // Keep native hash navigation and focus, with an instant section jump.
        root.dataset.jump = "";
        requestAnimationFrame(() => delete root.dataset.jump);
        select(index, event.detail !== 0);
      } else {
        window.addEventListener("pageswap", swap => {
          if (swap.activation?.entry?.url === link.href) swap.viewTransition?.skipTransition();
        }, { ...options, once: true });
        if (!event.detail || reduced.matches) return;
        try {
          sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({
            from: current, to: link.pathname + link.search + link.hash, ts: Date.now(),
          }));
        } catch { /* Native navigation also works without storage. */ }
      }
    }, options);
  });
  window.addEventListener("hashchange", () => {
    const index = routeIndex();
    // The native hashchange following a click must not interrupt its flight.
    if (index !== current) select(index);
  }, options);
  reduced.addEventListener("change", () => move(target, false), options);
  const observer = new ResizeObserver(measure);
  observer.observe(stage);

  // Wait for the first measured layout and for the destination page to be visible.
  const from = readOrigin(items.length);
  if (from >= 0 && !reduced.matches) {
    target = from;
    const arrive = () => {
      if (!events.signal.aborted && target === from) move(current, true);
    };
    if (document.readyState === "complete") requestAnimationFrame(arrive);
    else window.addEventListener("pageshow", () => requestAnimationFrame(arrive), { ...options, once: true });
  }
  measure();
  return {
    select,
    destroy() {
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      if (ctx) clear();
      delete root.dataset.flying;
      delete root.dataset.jump;
    },
  };
}
