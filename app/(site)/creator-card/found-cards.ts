import "server-only";
import type { CardSocial } from "@/lib/creator-card";
import type { ClaimableMatch } from "@/lib/creator-cards";
import { forLog } from "@/lib/log-error";
import { presignedGetUrl } from "@/lib/s3";

/** A card nobody owns, as the browser shows it in a list to claim from. */
export type FoundCard = {
  id: string;
  displayName: string;
  country: string | null;
  photoUrl: string | null;
  places: CardSocial[];
};

/** Matches with their photos' addresses, for the browser. A photo that
    cannot be signed leaves its card with initials, never the list empty. */
export async function foundCards(matches: ClaimableMatch[]): Promise<FoundCard[]> {
  return Promise.all(
    matches.map(async ({ photoKey, ...card }) => {
      let photoUrl: string | null = null;
      try {
        photoUrl = await presignedGetUrl(photoKey);
      } catch (error) {
        console.error("[creator-card] could not sign a card's photo", forLog(error));
      }
      return { ...card, photoUrl };
    }),
  );
}
