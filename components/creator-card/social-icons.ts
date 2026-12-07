import {
  FacebookLogoIcon,
  GlobeSimpleIcon,
  InstagramLogoIcon,
  TiktokLogoIcon,
  XLogoIcon,
  YoutubeLogoIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { CardSocial } from "@/lib/creator-card";

/** Each place a creator publishes, as its icon. The server build of the
    icons, so the share picture (lib/card-share.tsx) can draw them too. */
export const SOCIAL_ICON: Record<CardSocial, Icon> = {
  youtube: YoutubeLogoIcon,
  instagram: InstagramLogoIcon,
  facebook: FacebookLogoIcon,
  // Douyin has no icon of its own here; its mark is the same note as TikTok's.
  douyin: TiktokLogoIcon,
  tiktok: TiktokLogoIcon,
  x: XLogoIcon,
  website: GlobeSimpleIcon,
};
