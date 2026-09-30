/**
 * 程序生成的城市夜景剪影（按名称稳定生成，替代城市实景图）。
 * Rendered to an SVG string and served as a cached image by /img/skyline, so pages only carry an <img> tag.
 */

function hashOf(str: string) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f1 = (n: number) => Math.round(n * 10) / 10;

export function skylineSvg(seed: string, hue = 220, water = true): string {
  const r = rng(hashOf(seed));
  const W = 400;
  const H = 220;
  const ground = water ? 176 : H;
  const back: { x: number; w: number; h: number }[] = [];
  const front: { x: number; w: number; h: number; spire?: boolean }[] = [];
  for (let x = -10; x < W; ) {
    const w = 16 + r() * 26;
    back.push({ x, w, h: 40 + r() * 70 });
    x += w + r() * 4;
  }
  for (let x = -6; x < W; ) {
    const w = 14 + r() * 30;
    const tall = r() > 0.82;
    front.push({ x, w, h: tall ? 110 + r() * 50 : 30 + r() * 70, spire: tall && r() > 0.4 });
    x += w + 2 + r() * 6;
  }
  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">`,
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 18%)"/><stop offset=".55" stop-color="hsl(${hue + 15} 65% 38%)"/><stop offset=".85" stop-color="hsl(${(hue + 150) % 360} 70% 70%)"/><stop offset="1" stop-color="hsl(32 95% 72%)"/></linearGradient>`,
    `<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 30%)"/><stop offset="1" stop-color="hsl(${hue} 70% 12%)"/></linearGradient></defs>`,
    `<rect width="${W}" height="${H}" fill="url(#s)"/>`,
    `<circle cx="${f1(60 + r() * 280)}" cy="${f1(30 + r() * 30)}" r="1.2" fill="#fff" opacity=".7"/>`,
    `<circle cx="${f1(40 + r() * 320)}" cy="${f1(20 + r() * 40)}" r=".9" fill="#fff" opacity=".6"/>`,
    `<g fill="hsl(${hue} 45% 32%)" opacity=".75">`,
    ...back.map((b) => `<rect x="${f1(b.x)}" y="${f1(ground - b.h)}" width="${f1(b.w)}" height="${f1(b.h)}"/>`),
    `</g><g fill="hsl(${hue} 55% 14%)">`,
  );
  for (const b of front) {
    out.push(`<rect x="${f1(b.x)}" y="${f1(ground - b.h)}" width="${f1(b.w)}" height="${f1(b.h)}"/>`);
    if (b.spire) out.push(`<polygon points="${f1(b.x + b.w / 2 - 2)},${f1(ground - b.h)} ${f1(b.x + b.w / 2)},${f1(ground - b.h - 26)} ${f1(b.x + b.w / 2 + 2)},${f1(ground - b.h)}"/>`);
  }
  out.push(`</g><g fill="hsl(45 100% 75%)">`);
  for (const b of front) {
    for (let wy = ground - b.h + 8; wy < ground - 6; wy += 7) {
      for (let wx = b.x + 3; wx < b.x + b.w - 4; wx += 5) {
        if (r() > 0.62) out.push(`<rect x="${f1(wx)}" y="${f1(wy)}" width="2.2" height="3" opacity="${f1(0.35 + r() * 0.6)}"/>`);
      }
    }
  }
  out.push("</g>");
  if (water) {
    out.push(`<rect y="${ground}" width="${W}" height="${H - ground}" fill="url(#w)"/><g fill="hsl(45 100% 80%)">`);
    for (let i = 0; i < 14; i++) {
      out.push(`<rect x="${f1(r() * W)}" y="${f1(ground + 4 + r() * (H - ground - 8))}" width="${f1(10 + r() * 40)}" height="1.2" opacity="${f1(0.25 + r() * 0.35)}"/>`);
    }
    out.push("</g>");
  }
  out.push("</svg>");
  return out.join("");
}

export function skylineUrl(seed: string, hue = 220, water = true): string {
  const q = new URLSearchParams({ seed, hue: String(Math.round(hue) % 360) });
  if (!water) q.set("water", "0");
  return `/img/skyline?${q}`;
}
