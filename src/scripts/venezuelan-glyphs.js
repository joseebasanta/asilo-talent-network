/**
 * Stylized monochrome Venezuelan glyph set + minimal builder marks.
 * Each glyph draws into a normalized 64x64 coordinate space (scaled to any
 * atlas cell size) using solid white silhouettes + destination-out cutouts
 * so it reads clearly at small sizes with WebGL bloom.
 */

function cutStroke(ctx, drawPath, width = 4.5) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  drawPath();
  ctx.stroke();
  ctx.restore();
}

function cutFill(ctx, drawPath) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  drawPath();
  ctx.fill();
  ctx.restore();
}

/** 1. Grano de café — tilted plump bean with iconic S-curve center cleft. */
function drawCafe(ctx) {
  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(-0.46);

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 16.5, 22.5, 0, 0, Math.PI * 2);
  ctx.fill();

  cutStroke(
    ctx,
    () => {
      ctx.moveTo(0.5, -21.5);
      ctx.bezierCurveTo(-6.5, -9, 6.5, 9, -0.5, 21.5);
    },
    4.8
  );
  ctx.restore();
}

/** 2. Cuatro venezolano — tilted diagonal body-8, soundhole, neck & 4 pegs. */
function drawCuatro(ctx) {
  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(-0.72);

  ctx.fillStyle = "#fff";

  // Lower bout (wider)
  ctx.beginPath();
  ctx.ellipse(0, 14.5, 13.8, 11.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Upper bout (smaller)
  ctx.beginPath();
  ctx.ellipse(0, 2.2, 10.2, 8.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Smooth waist bridge between bouts
  ctx.beginPath();
  ctx.moveTo(-10.5, 4);
  ctx.quadraticCurveTo(-7.2, 8.5, -12.2, 12.5);
  ctx.lineTo(12.2, 12.5);
  ctx.quadraticCurveTo(7.2, 8.5, 10.5, 4);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.beginPath();
  ctx.roundRect(-2.6, -20.5, 5.2, 18, 1.5);
  ctx.fill();

  // Headstock
  ctx.beginPath();
  ctx.roundRect(-4.6, -27.5, 9.2, 8.2, 2.4);
  ctx.fill();

  // 4 iconic tuning pegs (2 each side)
  for (const sy of [-25.5, -21.8]) {
    ctx.beginPath();
    ctx.arc(-6.4, sy, 1.5, 0, Math.PI * 2);
    ctx.arc(6.4, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soundhole cutout
  cutFill(ctx, () => {
    ctx.arc(0, 5.5, 3.6, 0, Math.PI * 2);
  });

  // Bridge cutout bar
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(-5.2, 15.6);
      ctx.lineTo(5.2, 15.6);
    },
    2.6
  );

  ctx.restore();
}

/** 3. Guacamaya — unmistakable perched macaw profile: large hooked beak, facial patch & long split tail. */
function drawGuacamaya(ctx) {
  ctx.save();
  ctx.fillStyle = "#fff";

  ctx.beginPath();
  // Crown of head
  ctx.moveTo(30, 8.5);
  // Bold curved macaw forehead sweeping into large hooked upper beak
  ctx.bezierCurveTo(42.5, 8, 53.5, 13.5, 55, 24);
  // Sharp downward beak tip curving back
  ctx.bezierCurveTo(51.8, 22.4, 48.2, 22.2, 45.2, 23.8);
  // Compact lower mandible tucked under upper beak
  ctx.quadraticCurveTo(47.2, 27.6, 42.5, 28.5);
  // Rounded chest curving back to belly
  ctx.bezierCurveTo(44, 35.5, 40.5, 42.5, 33, 46.5);
  // Long sleek macaw tail extending down-left
  ctx.lineTo(18.5, 59);
  ctx.lineTo(14.5, 57.2);
  ctx.lineTo(22, 44.5);
  // Second shorter tail feather notch for unmistakable parrot silhouette
  ctx.lineTo(11, 52.5);
  ctx.lineTo(9.2, 50.2);
  ctx.lineTo(21, 37.5);
  // Wing & back arching up to head
  ctx.bezierCurveTo(17.8, 30.5, 19.5, 19.5, 24.5, 13);
  ctx.bezierCurveTo(26.5, 10.2, 28.2, 8.7, 30, 8.5);
  ctx.closePath();
  ctx.fill();

  // Signature macaw white facial patch cutout
  cutFill(ctx, () => {
    ctx.ellipse(36, 17.5, 5.2, 3.8, -0.18, 0, Math.PI * 2);
  });
  // Crisp eye dot inside patch
  ctx.beginPath();
  ctx.arc(37.2, 17.0, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Beak separation line
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(42.2, 23.6);
      ctx.quadraticCurveTo(47, 21.8, 51, 22.4);
    },
    2.0
  );

  // Wing fold cutout
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(25.5, 26.5);
      ctx.quadraticCurveTo(33.5, 31.5, 25.5, 42.5);
    },
    2.8
  );

  ctx.restore();
}

/** 4. Arepa — unmistakable 3/4 Venezuelan open arepa pocket (single round disc sliced on top edge,
 *  with budare grill marks on the front face & filling peeking out of the pocket — never a burger). */
function drawArepa(ctx) {
  ctx.save();
  ctx.translate(32, 34);
  ctx.rotate(-0.18);
  ctx.fillStyle = "#fff";

  // Back lip of the sliced arepa peeking behind the filling at top
  ctx.beginPath();
  ctx.ellipse(0, -8.5, 19.5, 8.5, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();

  // Chunky filling mounds tucked inside the pocket opening (cut separation below)
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(-19, -7.5);
      ctx.quadraticCurveTo(0, -13.5, 19, -7.5);
    },
    3.6
  );

  // Organic filling crest peeking out between the two lips
  ctx.beginPath();
  ctx.arc(-9.5, -6.5, 5.4, 0, Math.PI * 2);
  ctx.arc(0, -8.2, 6.0, 0, Math.PI * 2);
  ctx.arc(9.5, -6.5, 5.4, 0, Math.PI * 2);
  ctx.fill();

  // Crisp dark gap separating filling from the main round front masa face
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(-21, -2.5);
      ctx.quadraticCurveTo(0, -7.5, 21, -2.5);
    },
    4.2
  );

  // Main continuous thick semicircular/round front face of the arepa
  ctx.beginPath();
  ctx.moveTo(-22, -2);
  ctx.quadraticCurveTo(0, -6.5, 22, -2);
  ctx.bezierCurveTo(23.5, 13, 13.5, 22, 0, 22);
  ctx.bezierCurveTo(-13.5, 22, -23.5, 13, -22, -2);
  ctx.closePath();
  ctx.fill();

  // 4 signature budare toasted spots on the smooth round front face of the arepa
  cutFill(ctx, () => {
    ctx.ellipse(-9.5, 5.5, 3.2, 2.2, -0.3, 0, Math.PI * 2);
  });
  cutFill(ctx, () => {
    ctx.ellipse(2.5, 4.0, 3.6, 2.3, 0.2, 0, Math.PI * 2);
  });
  cutFill(ctx, () => {
    ctx.ellipse(11.5, 8.5, 2.8, 2.0, 0.4, 0, Math.PI * 2);
  });
  cutFill(ctx, () => {
    ctx.ellipse(-2.5, 13.5, 3.4, 2.1, -0.15, 0, Math.PI * 2);
  });

  ctx.restore();
}

/** 5. Estrella — crisp 5-point star (las 8 estrellas). */
function drawEstrella(ctx) {
  ctx.save();
  ctx.translate(32, 33);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  const outer = 22;
  const inner = 8.8;
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 6. Rayo del Catatumbo — sharp iconic lightning bolt. */
function drawCatatumbo(ctx) {
  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(37, 8);
  ctx.lineTo(16, 35);
  ctx.lineTo(30.5, 35);
  ctx.lineTo(25.5, 56);
  ctx.lineTo(48, 28.5);
  ctx.lineTo(33.5, 28.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 7. Cacao — ribbed Venezuelan cacao pod with tiny stem. */
function drawCacao(ctx) {
  ctx.save();
  ctx.translate(32, 33);
  ctx.rotate(-0.42);
  ctx.fillStyle = "#fff";

  // Stem
  ctx.beginPath();
  ctx.roundRect(-2.2, -26.5, 4.4, 6.5, 2);
  ctx.fill();

  // Pointed almond pod
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.bezierCurveTo(15.5, -14, 17, 10, 0, 22);
  ctx.bezierCurveTo(-17, 10, -15.5, -14, 0, -21);
  ctx.closePath();
  ctx.fill();

  // Longitudinal carved ribs
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(0, -16.5);
      ctx.lineTo(0, 17);
    },
    3.0
  );
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(-2.5, -14.5);
      ctx.bezierCurveTo(-10, -5, -10, 7, -2.5, 15.5);
    },
    2.6
  );
  cutStroke(
    ctx,
    () => {
      ctx.moveTo(2.5, -14.5);
      ctx.bezierCurveTo(10, -5, 10, 7, 2.5, 15.5);
    },
    2.6
  );
  ctx.restore();
}

/** 8. Chaguaramo / Palmera — sleek trunk & arching crown fronds. */
function drawPalma(ctx) {
  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Curved trunk (tapered)
  ctx.beginPath();
  ctx.moveTo(27.5, 55);
  ctx.quadraticCurveTo(28.5, 38, 32.5, 24);
  ctx.lineTo(35.8, 24.8);
  ctx.quadraticCurveTo(33.5, 39, 34.5, 55);
  ctx.closePath();
  ctx.fill();

  // 5 bold arching palm fronds
  const fronds = [
    [33.5, 24, 20, 12, 10, 21],
    [33.5, 24, 22, 8, 17, 11],
    [34, 24, 34, 9, 43, 10],
    [34.5, 24, 48, 12, 54, 23],
    [34.5, 25, 47, 22, 50, 32],
  ];
  for (const [x0, y0, cx, cy, x1, y1] of fronds) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy - 3.2, x1, y1);
    ctx.quadraticCurveTo(cx - 1, cy + 2.8, x0, y0 + 2.2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/** Developer glyphs — crisp code & builder symbols (also spawned exclusively by cursor). */
function strokeDev(ctx, drawPath, width = 4.6) {
  ctx.save();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  drawPath();
  ctx.stroke();
  ctx.restore();
}

/** </> — code tag */
function drawDevTag(ctx) {
  strokeDev(
    ctx,
    () => {
      // <
      ctx.moveTo(21, 20);
      ctx.lineTo(10, 32);
      ctx.lineTo(21, 44);
      // /
      ctx.moveTo(36, 16);
      ctx.lineTo(28, 48);
      // >
      ctx.moveTo(43, 20);
      ctx.lineTo(54, 32);
      ctx.lineTo(43, 44);
    },
    4.6
  );
}

/** {} — curly braces */
function drawDevBraces(ctx) {
  strokeDev(
    ctx,
    () => {
      // {
      ctx.moveTo(25, 13);
      ctx.quadraticCurveTo(17, 13, 17, 21);
      ctx.lineTo(17, 26);
      ctx.quadraticCurveTo(17, 32, 11, 32);
      ctx.quadraticCurveTo(17, 32, 17, 38);
      ctx.lineTo(17, 43);
      ctx.quadraticCurveTo(17, 51, 25, 51);
      // }
      ctx.moveTo(39, 13);
      ctx.quadraticCurveTo(47, 13, 47, 21);
      ctx.lineTo(47, 26);
      ctx.quadraticCurveTo(47, 32, 53, 32);
      ctx.quadraticCurveTo(47, 32, 47, 38);
      ctx.lineTo(47, 43);
      ctx.quadraticCurveTo(47, 51, 39, 51);
    },
    4.6
  );
}

/** >_ — terminal prompt */
function drawDevPrompt(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(13, 20);
      ctx.lineTo(28, 32);
      ctx.lineTo(13, 44);
      ctx.moveTo(33, 44);
      ctx.lineTo(52, 44);
    },
    5.0
  );
}

/** Git branch — iconic 3-node fork */
function drawDevBranch(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(21, 19);
      ctx.lineTo(21, 45);
      ctx.moveTo(43, 25);
      ctx.bezierCurveTo(43, 36, 21, 34, 21, 45);
    },
    4.4
  );
  ctx.save();
  ctx.fillStyle = "#fff";
  for (const [cx, cy] of [
    [21, 15],
    [21, 49],
    [43, 21],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** => — fat arrow function */
function drawDevArrow(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(11, 26);
      ctx.lineTo(42, 26);
      ctx.moveTo(11, 38);
      ctx.lineTo(42, 38);
      ctx.moveTo(37, 18);
      ctx.lineTo(52, 32);
      ctx.lineTo(37, 46);
    },
    4.6
  );
}

/** [] — square brackets */
function drawDevBrackets(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(25, 14);
      ctx.lineTo(15, 14);
      ctx.lineTo(15, 50);
      ctx.lineTo(25, 50);
      ctx.moveTo(39, 14);
      ctx.lineTo(49, 14);
      ctx.lineTo(49, 50);
      ctx.lineTo(39, 50);
    },
    4.8
  );
}

/** != — not-equal operator */
function drawDevNotEqual(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(14, 25);
      ctx.lineTo(50, 25);
      ctx.moveTo(14, 39);
      ctx.lineTo(50, 39);
      ctx.moveTo(41, 13);
      ctx.lineTo(23, 51);
    },
    4.8
  );
}

/** # — code hash */
function drawDevHash(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(26, 13);
      ctx.lineTo(20, 51);
      ctx.moveTo(44, 13);
      ctx.lineTo(38, 51);
      ctx.moveTo(13, 25);
      ctx.lineTo(51, 25);
      ctx.moveTo(11, 39);
      ctx.lineTo(49, 39);
    },
    4.6
  );
}

/** () — parentheses */
function drawDevParens(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(25, 13);
      ctx.quadraticCurveTo(11, 32, 25, 51);
      ctx.moveTo(39, 13);
      ctx.quadraticCurveTo(53, 32, 39, 51);
    },
    4.8
  );
}

/** // — comment slashes */
function drawDevSlashes(ctx) {
  strokeDev(
    ctx,
    () => {
      ctx.moveTo(29, 14);
      ctx.lineTo(15, 50);
      ctx.moveTo(49, 14);
      ctx.lineTo(35, 50);
    },
    4.8
  );
}

export const VENEZUELAN_GLYPHS = [
  { id: "arepa", draw: drawArepa },
  { id: "guacamaya", draw: drawGuacamaya },
  { id: "cuatro", draw: drawCuatro },
  { id: "cafe", draw: drawCafe },
  { id: "estrella", draw: drawEstrella },
  { id: "catatumbo", draw: drawCatatumbo },
  { id: "cacao", draw: drawCacao },
  { id: "palma", draw: drawPalma },
];

export const DEVELOPER_GLYPHS = [
  { id: "dev-tag", draw: drawDevTag },
  { id: "dev-braces", draw: drawDevBraces },
  { id: "dev-prompt", draw: drawDevPrompt },
  { id: "dev-branch", draw: drawDevBranch },
  { id: "dev-arrow", draw: drawDevArrow },
  { id: "dev-brackets", draw: drawDevBrackets },
  { id: "dev-not-equal", draw: drawDevNotEqual },
  { id: "dev-hash", draw: drawDevHash },
  { id: "dev-parens", draw: drawDevParens },
  { id: "dev-slashes", draw: drawDevSlashes },
];

export const HERO_GLYPHS = [...VENEZUELAN_GLYPHS, ...DEVELOPER_GLYPHS];
export const DEV_GLYPH_START = VENEZUELAN_GLYPHS.length;
