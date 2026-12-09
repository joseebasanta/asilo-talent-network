import { readFileSync } from "node:fs";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import IndexPage from "../src/pages/index.astro";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const pixelArrowPath = "M4.8 13.1H13.2V14.5H4.8V13.1ZM4.8 0.5H13.2V1.9H4.8V0.5ZM13.2 1.9H14.6V3.3H13.2V1.9ZM3.4 1.9H4.8V3.3H3.4V1.9ZM3.4 11.7H4.8V13.1H3.4V11.7ZM13.2 11.7H14.6V13.1H13.2V11.7ZM2 3.3H3.4V11.7H2V3.3ZM14.6 3.3H16V11.7H14.6V3.3ZM5.5 8.2H6.9V9.6H5.5V8.2ZM6.9 9.6H11.1V11H6.9V9.6ZM11.1 8.2H12.5V9.6H11.1V8.2ZM6.2 4.7H7.6V6.1H6.2V4.7ZM10.4 4.7H11.8V6.1H10.4V4.7Z";

async function renderShell() {
  const container = await AstroContainer.create();
  return container.renderToString(IndexPage);
}

describe("public shell", () => {
  it("renders Spanish landmarks without runtime configuration", async () => {
    const html = await renderShell();

    expect(html).toContain('<html lang="es">');
    expect(html).toContain("La comunidad de<br> builders de Venezuela");
    for (const [value, label] of [["+200", "miembros"], ["+80", "proyectos"], ["22", "sectores"]]) {
      expect(html).toContain(`<dt>${label}</dt><dd>${value}</dd>`);
    }
    expect(html).toMatch(/<main\b/);
    expect(html).toContain("Navegación principal");
  });

  it("preserves the live navigation and institutional sections", async () => {
    const html = await renderShell();

    for (const label of ["Inicio", "Directorio", "Recursos", "Ingresar"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain('id="site-gooey-nav"');
    expect(html).toContain("gooey-nav--md gooey-nav--framed");
    expect(html).not.toContain("Registra tu proyecto");
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? "";
    expect(header.match(/href="\/entrar">Ingresar<\/a>/g)).toHaveLength(2);
    expect(header).not.toContain('href="/crear-cuenta"');
    // The "¿Qué hacemos?" and "¿Qué es Asilo Builders?" sections were removed from the design.
    expect(html).not.toContain("¿Qué hacemos?");
    expect(html).not.toContain("Reunir el talento");
    expect(html).not.toContain("Sobre nosotros");
  });

  it("declares dark theme metadata and a static favicon", async () => {
    const html = await renderShell();

    expect(html).toMatch(/<meta\b[^>]*name=["']theme-color["'][^>]*content=["']#0f1011["']/);
    expect(html).toMatch(/<link\b[^>]*rel=["']icon["'][^>]*href=["']\/favicon\.svg\?v=20260911["']/);
  });

  it("does not render an analytics consent banner", async () => {
    const html = await renderShell();

    expect(html).not.toContain('id="analytics-consent"');
  });

  it("renders the logo mark with the Builders wordmark and pixel-art action arrows", async () => {
    const html = await renderShell();

    expect(html).toMatch(/<img\b[^>]*class=["']brand-mark["'][^>]*src=["']\/logo-mark\.png["']/);
    expect(html).toMatch(/<span class=["']brand-name["']>Builders<\/span>/);
    // The signed-in announcements buttons retain their icons.
    expect((html.match(new RegExp(pixelArrowPath, "g")) ?? []).length).toBe(2);
    expect(html).not.toContain("↗");
  });

  it("declares the canonical pnpm toolchain and pinned Node types", () => {
    expect(packageJson.packageManager).toBe("pnpm@11.15.1");
    expect(packageJson.devDependencies["@types/node"]).toBe("26.4.0");
  });

  it("keeps every fragment link pointed at a rendered target", async () => {
    const html = await renderShell();
    const fragments = [...html.matchAll(/href=["']#([^"']+)["']/g)].map((match) => match[1]);

    for (const fragment of fragments) {
      expect(html).toContain(`id="${fragment}"`);
    }
  });

  it("renders a decorative hero canvas and stays clear of Appwrite runtime", async () => {
    const html = await renderShell();

    // SSR must ship the hero background canvas, hidden from assistive tech.
    expect(html).toMatch(/<canvas\b[^>]*\bid="hero-neon"/);
    expect(html).toMatch(/<canvas\b[^>]*\baria-hidden="true"/);

    // The static shell carries no dropped Appwrite/Supabase runtime and performs
    // no inline fetch. A bare SDK reference would surface as a quoted `"appwrite"`
    // / `node-appwrite` import, not as the worktree dirname inside dev module `src`.
    expect(html).not.toMatch(/node-appwrite/i);
    expect(html).not.toMatch(/["']appwrite["']/i);
    expect(html).not.toMatch(/supabase/i);
    expect(html).not.toMatch(/\bfetch\s*\(/);
  });
});

describe("landing project showcase", () => {
  it("shows the curated community logos in order", async () => {
    const html = await renderShell();
    expect(html).toContain("¿Quiénes están en");
    const grid = html.match(/<ul class="landing-logo-grid"[^>]*>([\s\S]*?)<\/ul>/)?.[1] ?? "";
    expect([...grid.matchAll(/alt="([^"]+)"/g)].map((match) => match[1])).toEqual([
      "30X", "Cashea", "Cognition", "Binance", "Outlayr", "Propiedash", "Suelo", "Orzatty",
    ]);
    expect(html).toContain('href="https://30x.com/" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('href="/proyectos">Ver directorio</a>');
  });
});

describe("CTA heading", () => {
  it("shows the agreed closing heading", async () => {
    expect(await renderShell()).toContain('id="cta-title">Construyamos juntos</h2>');
  });

  it("invites visitors to join the community", async () => {
    const html = await renderShell();
    const cta = html.slice(html.indexOf('id="unete-cta"'));
    const button = cta.slice(cta.indexOf("button-primary"), cta.indexOf("</a>"));

    expect(button).toContain("Únete a la comunidad");
    expect(button).not.toContain("<svg");
    expect(html).not.toContain("Llenar formulario");
  });

  it("spells every visible join label with an accent", async () => {
    const text = (await renderShell()).replace(/<[^>]+>/g, " ");

    expect(text).not.toMatch(/\bUnete\b/i);
    expect(text).toMatch(/Únete a la comunidad/);
  });
});

describe("landing calls to action", () => {
  it("sends visitors into the account flow and members to their area", async () => {
    const html = await renderShell();
    expect(html).toContain('class="button button-primary account-out" href="/crear-cuenta"');
    expect(html).toContain('class="button button-secondary" href="/proyectos"');
    expect(html).toContain('class="button button-primary account-in" href="/anuncios"');
    // The old community dialog and sheet modal are no longer opened from the landing.
    expect(html).not.toContain('href="#unete"');
    expect(html).not.toContain("data-open-modal");
  });

  it("pairs the Venezuela vision with its original geographic illustration", async () => {
    const html = await renderShell();
    expect(html).toContain("Venezuela puede ser una <em>referencia en tecnología</em>");
    expect(html).toContain('src="/landing/venezuela.svg"');
    expect(html).toContain("Explora el directorio");
  });
});
