import type { NextRequest } from "next/server";
import { skylineSvg } from "@/shared/skyline";

/** City skyline illustration. Output depends only on the query, so browsers and the CDN cache it for good. */
export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const seed = (sp.get("seed") || "city").slice(0, 40);
  const hue = Math.min(359, Math.max(0, Number(sp.get("hue")) || 220));
  const svg = skylineSvg(seed, hue, sp.get("water") !== "0");
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
