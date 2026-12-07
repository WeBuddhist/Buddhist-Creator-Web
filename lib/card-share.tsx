/* eslint-disable @next/next/no-img-element -- Satori renders these, not a browser. */
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { ImageResponse } from "next/og";
import { SOCIAL_ICON } from "@/components/creator-card/social-icons";
import { CARD_PATTERNS, FACE, SATIN_LINES, SKY_CLOUDS, mix } from "@/lib/card-patterns";
import { SEAL, SEAL_INK, SEAL_LION, sealSvg } from "@/lib/card-seal";
import { cardInitials, cardPhotoSrc } from "@/lib/creator-card";
import { CREATOR_CARD, type DeckCard } from "@/lib/creators";
import { TIER_LOOK, badgeLabel, nameSize, rankSize, tierLabel } from "@/lib/creator-tiers";
import type { HomeNetwork } from "@/lib/creator-home";
import { formatCompact, formatCount, formatFigure } from "@/lib/format";
import { forLog } from "@/lib/log-error";
import { SITE_NAME, SITE_URL } from "@/lib/navigation";

/* The picture of a creator card, to post or to show beside its link: the
   card's front (components/creator-card/tier-card.tsx) laid on the brand
   cyan, our name with it and the network it belongs to. Three shapes: a
   story (9:16), a post in the feed (4:5, the tallest a feed shows whole),
   and the preview beside a shared link (1200 by 630).

   The card is measured as the page measures it, in its own em, a
   twentieth of its width (`e` below), so the two are drawn alike; its
   colours are the tier's own (TIER_LOOK), and the shades the page mixes
   with color-mix are mixed here by hand (mix). Satori has flexbox,
   absolute positioning and TTF fonts, but no CSS variables, color-mix,
   clip-path, grid or em letter-spacing, so the crown is a large circle
   whose lower edge is the arc, and the rest is worked out by hand. It has
   no serif either: the name is set in Inter's display cut.

   A story's top and foot sit under the app's own controls, so in that
   shape what matters stays within the middle 1,420 pixels. */

export const SHARE_FORMATS = {
  story: { width: 1080, height: 1920, card: 700 },
  post: { width: 1080, height: 1350, card: 620 },
  link: { width: 1200, height: 630, card: 380 },
} as const;
export type ShareFormat = keyof typeof SHARE_FORMATS;

export const isShareFormat = (value: string): value is ShareFormat => value in SHARE_FORMATS;

const GOLDEN = "#e3b94a";
const CREAM = "#fff6e0";
const INK = "#12222a";
const CYAN = "#136986";
// The status colours of the week's change (--color-status-*-text), as literals.
const UP = "#2c7041";
const DOWN = "#b03a30";

const ink = (alpha: number) => `rgba(18, 34, 42, ${alpha})`;
const white = (alpha: number) => `rgba(255, 255, 255, ${alpha})`; // "transparent" would fade through black

/** A colour at `alpha`, for a fade that should not pass through black. */
function faded(hex: string, alpha: number) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}


/* The icon library's components, written out as SVG markup. Next keeps
   react-dom/server out of a route, and an icon is a few plain elements
   inside one or two forwardRef wrappers, so it is unwrapped and written
   out here. */
type Wrapper = { render: (props: object, ref: null) => ReactNode };
const KEPT_CASE = new Set(["viewBox"]);

function markup(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node).replace(/[<&>]/g, "");
  if (Array.isArray(node)) return node.map(markup).join("");
  if (!isValidElement(node)) return "";
  const { type, props } = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  if (typeof type === "function") return markup((type as (props: object) => ReactNode)(props));
  if (typeof type === "object" && type && "render" in type) return markup((type as Wrapper).render(props, null));
  if (typeof type !== "string") return markup(props.children);
  const attributes = Object.entries(props)
    .filter(([key, value]) => key !== "children" && value !== undefined && value !== null && value !== false)
    .map(([key, value]) => {
      const name = KEPT_CASE.has(key) ? key : key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      return ` ${name}="${String(value).replace(/"/g, "&quot;")}"`;
    })
    .join("");
  return `<${type}${attributes}>${Children.toArray(props.children).map(markup).join("")}</${type}>`;
}

/** An icon as a picture Satori can place. */
function iconSrc(Glyph: Icon, color: string, weight: "regular" | "bold" | "fill" = "regular") {
  const svg = markup(<Glyph size={256} color={color} weight={weight} />);
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

const svgData = (svg: Buffer) => `data:image/svg+xml;base64,${svg.toString("base64")}`;
const pngData = (png: Buffer) => `data:image/png;base64,${png.toString("base64")}`;

/* What every picture uses, read once: the fonts; the white lion; the
   lion in brand cyan for the seal on the photo and in each metal for the
   one pressed into its satin (Satori cannot tint a picture); the seal's
   foil; and the card's patterns (lib/card-patterns.ts). */
const root = process.cwd();
const assets = (async () => {
  const [interMedium, interDisplaySemiBold, lion] = await Promise.all([
    readFile(join(root, "assets/fonts/Inter-Medium.ttf")),
    readFile(join(root, "assets/fonts/InterDisplay-SemiBold.ttf")),
    readFile(join(root, "assets/logo-mark-white.png")),
  ]);
  const sharp = await loadSharp();
  const { width = 530, height = 490 } = await sharp(lion).metadata();
  const tinted = async (colour: string) =>
    pngData(
      await sharp({ create: { width, height, channels: 4, background: colour } })
        .composite([{ input: lion, blend: "dest-in" }])
        .png()
        .toBuffer(),
    );
  const metals = ["gold", "silver", "bronze"] as const;
  const [lionInked, ...pressed] = await Promise.all([tinted(SEAL_INK), ...metals.map((tier) => tinted(TIER_LOOK[tier].mid))]);
  return {
    interMedium,
    interDisplaySemiBold,
    lion: pngData(lion),
    lionInked,
    lionPressed: Object.fromEntries(metals.map((tier, index) => [tier, pressed[index]])) as Record<(typeof metals)[number], string>,
    lionRatio: height / width,
    seal: svgData(Buffer.from(sealSvg())),
    patterns: Object.fromEntries(
      Object.entries(CARD_PATTERNS).map(([name, draw]) => [name, svgData(Buffer.from(draw()))]),
    ) as Record<string, string>,
  };
})();

/* sharp turns a WebP photo (what the card form uploads) into a PNG, which
   Satori can draw. It runs inside the server process on a small instance
   (see next.config.ts), so it keeps no cache and one thread, and is only
   ever handed one photo of a few hundred pixels. */
async function loadSharp() {
  const sharp = (await import("sharp")).default;
  sharp.cache(false);
  sharp.concurrency(1);
  return sharp;
}

const PHOTO_BYTES = 4 * 1024 * 1024;

/** The card's photo as a data URL Satori can draw, or null to show the initials. */
async function photoData(url: string | null | undefined): Promise<string | null> {
  const src = cardPhotoSrc(url);
  if (!src) return null;
  try {
    const response = await fetch(src, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > PHOTO_BYTES) return null;
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return `data:image/jpeg;base64,${bytes.toString("base64")}`;
    if (bytes[0] === 0x89 && bytes[1] === 0x50) return pngData(bytes);
    const sharp = await loadSharp();
    const png = await sharp(bytes, { limitInputPixels: 4096 * 4096 })
      .resize(512, 512, { fit: "cover" })
      .png()
      .toBuffer();
    return pngData(png);
  } catch (error) {
    console.error("[card-share] could not draw the card's photo", forLog(error));
    return null;
  }
}

async function flagData(code: string | null) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  try {
    return svgData(await readFile(join(root, "public/flags", `${code}.svg`)));
  } catch {
    return null;
  }
}

/** A small uppercase line, tracked 0.14em as the site's labels are. */
const label = (size: number, color: string) =>
  ({ fontFamily: "Inter Display", fontSize: size, lineHeight: 1.3, letterSpacing: size * 0.14, textTransform: "uppercase", color }) as const;

/** How each tier's seal was stuck on, as the card's own (tier-card.tsx). */
const SEAL_TURN = { gold: -14, silver: 0, bronze: 12, white: -6 } as const;

type Drawn = { photo: string | null; flag: string | null } & Omit<Awaited<typeof assets>, "interMedium" | "interDisplaySemiBold" | "lion">;

/* The surface under the card's words, as the page draws it (`card-surface`,
   `card-engraving` and `card-keyline` in app/globals.css): the metal's
   engraved satin with our lion pressed into it and the crown at the head
   carrying its pattern, or, on the white card, a sky that clears to pearl
   with clouds across it; then the keyline and the rim. A list of elements
   for the card's children, not a component: Satori draws a fragment as a
   box of its own, and cannot render a component that returns a list. */
function surface(tier: DeckCard["tier"], width: number, e: number, drawn: Drawn) {
  const look = TIER_LOOK[tier];
  const fill = { position: "absolute", left: 0, top: 0, width, height: width * 1.4 } as const;
  const engraving = (from: number, to: number) => (
    <div
      key="engraving"
      style={{
        ...fill,
        backgroundImage: `url('${drawn.patterns[`satin-${tier}`]}')`,
        backgroundSize: `${SATIN_LINES.width * e}px ${SATIN_LINES.height * e}px`,
        backgroundRepeat: "repeat",
        maskImage: `linear-gradient(to bottom, transparent ${from * e}px, black ${to * e}px)`,
      }}
    />
  );
  const keyline = (
    <div
      key="keyline"
      style={{
        position: "absolute",
        left: 0.75 * e,
        top: 0.75 * e,
        width: width - 1.5 * e,
        height: width * 1.4 - 1.5 * e,
        borderRadius: 0.5 * e,
        border: `1px solid ${faded(mix(look.deep, 0.55, look.mid), 0.5)}`,
      }}
    />
  );
  const rim = (
    <div
      key="rim"
      style={{
        ...fill,
        borderRadius: 1.25 * e,
        boxShadow: `inset 0 0 0 ${0.4375 * e}px ${look.rim}, inset 0 0 0 ${0.4375 * e + 1}px ${mix(look.deep, 0.5, look.rim)}${
          tier === "white" ? `, inset 0 0 ${0.875 * e}px ${0.4375 * e}px rgba(158, 217, 237, 0.4)` : ""
        }`,
      }}
    />
  );
  if (tier === "white") {
    // The sky clearing to pearl, eased at both ends as the page eases it.
    const sky = [
      [mix(look.deep, 0.12, look.mid), 0],
      [look.mid, 5.85],
      [mix(look.pale, 0.16, look.mid), 8.04],
      [mix(look.pale, 0.5, look.mid), 10.225],
      [mix(look.pale, 0.84, look.mid), 12.41],
      [look.pale, 14.6],
      [mix(look.light, 0.5, look.pale), 28],
    ] as const;
    return [
      <div
        key="sky"
        style={{
          ...fill,
          backgroundImage: `radial-gradient(circle ${13 * e}px at 50% ${5.5 * e}px, ${white(0.8)}, ${white(0.62)} 25%, ${white(0.29)} 50%, ${white(0.08)} 75%, ${white(0)}), linear-gradient(to bottom, ${sky.map(([colour, at]) => `${colour} ${at * e}px`).join(", ")})`,
        }}
      />,
      <div
        key="clouds"
        style={{
          ...fill,
          height: 13.5 * e,
          backgroundImage: `url('${drawn.patterns.clouds}')`,
          backgroundSize: `${SKY_CLOUDS.width * e}px ${SKY_CLOUDS.height * e}px`,
          backgroundPosition: `${width / 2 - (SKY_CLOUDS.width * e) / 2}px ${SKY_CLOUDS.top * e}px`,
          backgroundRepeat: "repeat",
          maskImage: `linear-gradient(to bottom, black ${6 * e}px, transparent)`,
        }}
      />,
      engraving(9, 14.6),
      keyline,
      rim,
    ];
  }
  // The crown: a circle of 2.6 card-widths' radius whose lower edge passes
  // 6.3125em down the card's middle, its pattern laid on the card's width.
  const radius = (FACE.crownRadius / FACE.width) * width;
  const top = FACE.crownLowest * e - 2 * radius;
  const left = width / 2 - radius;
  const lionWidth = 13.2 * e;
  return [
    <div
      key="satin"
      style={{
        ...fill,
        backgroundImage: `linear-gradient(to bottom, ${look.pale} 40%, ${mix(look.light, 0.42, look.pale)})`,
      }}
    />,
    engraving(6.25, 8.5),
    <img
      key="lion"
      alt=""
      src={drawn.lionPressed[tier]}
      width={lionWidth}
      height={lionWidth * drawn.lionRatio}
      style={{ position: "absolute", left: 3.4 * e, top: 12.06 * e, opacity: 0.13 }}
    />,
    <div
      key="crown"
      style={{
        position: "absolute",
        left,
        top,
        width: 2 * radius,
        height: 2 * radius,
        display: "flex",
        overflow: "hidden",
        borderRadius: radius,
        backgroundImage: `radial-gradient(circle ${11 * e}px at 50% ${5.5 * e - top}px, ${look.light}, ${faded(look.light, 0)}), linear-gradient(to bottom, ${mix(look.deep, 0.2, look.mid)} ${-top}px, ${look.mid} ${5.5 * e - top}px)`,
      }}
    >
      <img
        alt=""
        src={drawn.patterns[`crown-${tier}`]}
        width={width}
        height={(FACE.crownDepth / FACE.width) * width}
        style={{ position: "absolute", left: -left, top: -top }}
      />
    </div>,
    keyline,
    rim,
  ];
}

/** The card's front, `width` pixels wide. */
function CardFace({ card, width, drawn }: { card: DeckCard; width: number; drawn: Drawn }) {
  const look = TIER_LOOK[card.tier];
  const plain = card.tier === "white";
  const e = width / 20;
  const place = card.rank === null ? null : formatCount(card.rank);
  const counted = card.channels.filter((channel) => channel.followers);
  const news = [card.promotedFrom && CREATOR_CARD.promoted(tierLabel(card.tier)), card.badges[0] && badgeLabel(card.badges[0])].filter(Boolean);
  const photoSize = 6.5 * e;
  const sealSize = SEAL.size * e;
  const sealLion = (SEAL_LION.width / 100) * sealSize;
  const moved = card.climbed && card.climbed !== 0 ? card.climbed : null;
  const gain = card.gain ?? 0;
  return (
    <div
      style={{
        width,
        height: width * 1.4,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: `${1.25 * e}px ${1.25 * e}px ${1.5 * e}px`,
        borderRadius: 1.25 * e,
        overflow: "hidden",
        color: INK,
        textAlign: "center",
        boxShadow: "0 40px 80px -20px rgba(4, 30, 40, 0.55)",
      }}
    >
      {surface(card.tier, width, e, drawn)}

      {/* The head: the tier, the place and its move; the flag; the photo. */}
      <div style={{ display: "flex", justifyContent: "center", width: "100%", position: "relative", paddingTop: e }}>
        <div style={{ position: "absolute", top: 0, left: 0.375 * e, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div style={label(0.6875 * e, ink(0.75))}>{tierLabel(card.tier)}</div>
          {place && (
            <div
              style={{
                marginTop: 0.25 * e,
                fontFamily: "Inter Display",
                fontSize: rankSize(place) * e,
                lineHeight: 0.85,
                letterSpacing: -0.025 * rankSize(place) * e,
                color: plain ? CYAN : mix(look.deep, 0.65, "#000000"),
              }}
            >
              {place}
            </div>
          )}
          {card.fresh ? (
            <div style={{ ...label(0.6875 * e, CYAN), marginTop: 0.375 * e }}>New</div>
          ) : (
            moved && (
              <div style={{ display: "flex", alignItems: "center", gap: 0.125 * e, marginTop: 0.375 * e, fontSize: 0.75 * e, color: moved > 0 ? UP : DOWN }}>
                <img alt="" src={iconSrc(moved > 0 ? CaretUpIcon : CaretDownIcon, moved > 0 ? UP : DOWN, "fill")} width={0.75 * e} height={0.75 * e} />
                {Math.abs(moved)}
              </div>
            )
          )}
        </div>
        {drawn.flag && (
          <img
            alt=""
            src={drawn.flag}
            width={1.875 * e}
            height={1.25 * e}
            style={{ position: "absolute", top: 0.375 * e, right: 0.375 * e, borderRadius: 0.1875 * e, objectFit: "cover", boxShadow: `0 0 0 1px ${ink(0.2)}` }}
          />
        )}
        <div style={{ display: "flex", position: "relative" }}>
          {drawn.photo ? (
            <img
              alt=""
              src={drawn.photo}
              width={photoSize}
              height={photoSize}
              style={{ borderRadius: photoSize, objectFit: "cover", ...(plain ? { border: `${0.25 * e}px solid ${CYAN}` } : {}) }}
            />
          ) : (
            <div
              style={{
                width: photoSize,
                height: photoSize,
                borderRadius: photoSize,
                backgroundColor: "#f1ece2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "Inter Display",
                fontSize: 2.25 * e,
                color: CYAN,
                ...(plain ? { border: `${0.25 * e}px solid ${CYAN}` } : {}),
              }}
            >
              {cardInitials(card.displayName)}
            </div>
          )}
          {/* The seal on the photo's edge: our lion on holographic foil. */}
          <div
            style={{
              position: "absolute",
              right: SEAL.right * e,
              bottom: SEAL.bottom * e,
              width: sealSize,
              height: sealSize,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `rotate(${SEAL_TURN[card.tier]}deg)`,
            }}
          >
            <img alt="" src={drawn.seal} width={sealSize} height={sealSize} style={{ position: "absolute", left: 0, top: 0 }} />
            <img alt="" src={drawn.lionInked} width={sealLion} height={sealLion * drawn.lionRatio} />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: e, position: "relative" }}>
        {news.length > 0 && <div style={{ ...label(0.6875 * e, plain ? CYAN : ink(0.8)), marginBottom: 0.375 * e }}>{news.join(" · ")}</div>}
        <div style={{ fontFamily: "Inter Display", fontSize: nameSize(card.displayName) * e, lineHeight: 1.2, maxWidth: 17.5 * e }}>
          {card.displayName}
        </div>
        {card.country && <div style={{ marginTop: 0.25 * e, fontSize: 0.875 * e, lineHeight: 1.4, color: ink(0.75) }}>{card.country}</div>}
      </div>

      {card.followers > 0 && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: e, position: "relative" }}>
          <div style={{ fontFamily: "Inter Display", fontSize: 2.375 * e, lineHeight: 1, letterSpacing: -0.025 * 2.375 * e }}>
            {formatFigure(card.followers)}
          </div>
          <div style={{ ...label(0.6875 * e, ink(0.75)), marginTop: 0.5 * e }}>
            {`${formatCount(card.followers)} ${CREATOR_CARD.followers}`}
          </div>
          {gain !== 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 0.375 * e, marginTop: 0.375 * e, fontSize: 0.8125 * e }}>
              <img alt="" src={iconSrc(gain > 0 ? ArrowUpIcon : ArrowDownIcon, gain > 0 ? UP : DOWN, "bold")} width={0.8125 * e} height={0.8125 * e} />
              <span style={{ color: gain > 0 ? UP : DOWN }}>{formatCount(Math.abs(gain))}</span>
              <span style={{ color: ink(0.75) }}>since last week</span>
            </div>
          )}
        </div>
      )}

      {counted.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 0.375 * e, marginTop: "auto", position: "relative", maxWidth: 16 * e }}>
          {counted.map(({ place: where, followers }) => (
            <div
              key={where}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 0.375 * e,
                height: 2 * e,
                padding: `0 ${0.625 * e}px`,
                borderRadius: e,
                border: `1px solid ${ink(0.15)}`,
                backgroundColor: white(0.6),
                fontSize: 0.8125 * e,
              }}
            >
              <img alt="" src={iconSrc(SOCIAL_ICON[where], INK)} width={1.25 * e} height={1.25 * e} />
              {formatCompact(followers ?? 0)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export async function cardShareImage(card: DeckCard, format: ShareFormat, network: HomeNetwork | null) {
  const { width, height, card: cardWidth } = SHARE_FORMATS[format];
  const [{ interMedium, interDisplaySemiBold, lion, ...kept }, photo, flag] = await Promise.all([
    assets,
    photoData(card.photoUrl),
    flagData(card.countryCode),
  ]);
  const link = format === "link";
  const story = format === "story";
  const brandSize = story ? 44 : 36;
  const lineSize = story ? 36 : 30;
  const host = new URL(SITE_URL).host;

  const brand = (
    <div key="brand" style={{ display: "flex", alignItems: "center", gap: brandSize * 0.4 }}>
      <img alt="" src={lion} width={brandSize * 1.5} height={brandSize * 1.5 * kept.lionRatio} />
      <div style={{ fontFamily: "Inter Display", fontSize: brandSize, letterSpacing: -0.01 * brandSize }}>{SITE_NAME}</div>
    </div>
  );
  /* The network the card belongs to, in two lines broken where the sense breaks. */
  const reach = network && (
    <div style={{ display: "flex", flexDirection: "column", alignItems: link ? "flex-start" : "center", fontSize: lineSize, lineHeight: 1.35, color: CREAM }}>
      <div>{`One of ${formatCount(network.creators)} Buddhist creators`}</div>
      <div style={{ display: "flex" }}>
        reaching&nbsp;
        <span style={{ color: GOLDEN, fontFamily: "Inter Display" }}>{formatCompact(network.followers)}</span>
        &nbsp;people together
      </div>
    </div>
  );
  const address = (
    <div style={{ fontSize: lineSize * 0.75, letterSpacing: lineSize * 0.75 * 0.06, color: "rgba(255, 255, 255, 0.75)" }}>{host}</div>
  );
  const face = (
    <CardFace key="card" card={card} width={cardWidth} drawn={{ ...kept, photo, flag }} />
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: link ? "row" : "column",
          alignItems: "center",
          justifyContent: "center",
          gap: link ? 64 : story ? 72 : 44,
          backgroundColor: "#0d5973",
          backgroundImage: "radial-gradient(ellipse 75% 60% at 50% 48%, #1b7b9a, #0d5973)",
          color: "white",
          fontFamily: "Inter",
          fontWeight: 500,
        }}
      >
        {/* Children as a list, not a fragment: Satori draws a fragment as
            a box of its own, which would take the flex direction away. */}
        {link
          ? [
              face,
              <div key="words" style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 560 }}>
                {brand}
                <div style={{ fontFamily: "Inter Display", fontSize: 64, lineHeight: 1.08, letterSpacing: -0.64 }}>
                  {card.displayName}
                </div>
                <div style={{ fontSize: 30, color: CREAM }}>
                  {`${tierLabel(card.tier)} card · ${formatFigure(card.followers)} ${CREATOR_CARD.followers.toLowerCase()}`}
                </div>
                {address}
              </div>,
            ]
          : [
              brand,
              face,
              <div
                key="reach"
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: lineSize * 0.6, maxWidth: story ? 820 : 900 }}
              >
                {reach}
                {address}
              </div>,
            ]}
      </div>
    ),
    {
      width,
      height,
      fonts: [
        { name: "Inter", data: interMedium, weight: 500, style: "normal" },
        { name: "Inter Display", data: interDisplaySemiBold, weight: 600, style: "normal" },
      ],
    },
  );
}
