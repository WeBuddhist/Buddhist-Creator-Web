import { cardShareImage, isShareFormat } from "@/lib/card-share";
import { deckCard } from "@/lib/creator-deck";
import { homeNetwork } from "@/lib/creator-home";
import { forLog } from "@/lib/log-error";

/* The picture of one approved creator card (lib/card-share.tsx): a story
   (/creators/<id>/share/story, 9:16), a post (…/post, 4:5), or the preview
   beside a shared link (…/link, 1200 by 630). It shows only what the
   card's own page shows, so it is public, and it is kept for an hour, as
   the cards are (lib/creator-deck.ts). */
export async function GET(_request: Request, ctx: RouteContext<"/creators/[id]/share/[format]">) {
  const { id, format } = await ctx.params;
  if (!isShareFormat(format)) return new Response("Not found", { status: 404 });
  const [found, network] = await Promise.all([deckCard(id), homeNetwork()]);
  if (!found) return new Response("Not found", { status: 404 });

  try {
    const image = await cardShareImage(found.card, format, network);
    return new Response(await image.arrayBuffer(), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
        "Content-Disposition": `inline; filename="buddhist-creators-card-${format}.png"`,
      },
    });
  } catch (error) {
    console.error("[card-share] could not draw the picture", forLog(error));
    return new Response("Could not draw the card", { status: 500 });
  }
}
