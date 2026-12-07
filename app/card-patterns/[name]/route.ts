import { CARD_PATTERNS } from "@/lib/card-patterns";

/* The patterns a creator card's face is drawn with (lib/card-patterns.ts),
   as SVG files: /card-patterns/crown-gold.svg and the rest. They depend on
   nothing but the code, so each is made once, at build, and every card
   that wears one shares the browser's copy. A name that is not one of
   them is not found. */

export function generateStaticParams() {
  return Object.keys(CARD_PATTERNS).map((name) => ({ name: `${name}.svg` }));
}

export async function GET(_request: Request, ctx: RouteContext<"/card-patterns/[name]">) {
  const { name } = await ctx.params;
  const draw = CARD_PATTERNS[name.replace(/\.svg$/, "")];
  if (!draw) return new Response("Not found", { status: 404 });
  return new Response(draw(), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
  });
}
