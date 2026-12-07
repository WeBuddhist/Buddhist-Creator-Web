import type { CSSProperties } from "react";
import { TIER_LOOK, type Tier } from "@/lib/creator-tiers";

/* The patterns on a creator card's face, as SVG: what the leaderboard's
   first three cards wore, drawn here so every card can wear them, in the
   browser and in its share picture alike.

   - The crown carries one for each metal: a lotus opened behind the photo
     (gold), Tibetan clouds drifting past it (silver), the endless knot's
     weave (bronze); with a dark lip along the crown's edge.
   - The satin under it is engraved with fine waves.
   - The white card's sky is full of the same clouds.

   Each is laid out in the card's own em (a twentieth of its width, as in
   components/creator-card/tier-card.tsx), from the photo's middle, so it
   sits on the card the same at every size. The page loads them as files
   (app/card-patterns), once for every card that wears them; the share
   picture (lib/card-share.tsx) puts the same text in itself. */

/** The card's measures the patterns are laid out from, in its em. */
export const FACE = {
  width: 20,
  /** The photo's middle and radius. */
  photoX: 10,
  photoY: 5.5,
  photoRadius: 3.25,
  /** The crown's circle: 2.6 card-widths' radius, its lowest point 6.3125em down. */
  crownRadius: 52,
  crownLowest: 6.3125,
  /** How far down the crown's patterns are drawn: past its lowest point. */
  crownDepth: 7,
} as const;

/** The size of the white card's sky of clouds, and how far down its first
    row starts, so that a cloud sits centred on the photo. */
export const SKY_CLOUDS = { width: 5.6, height: 4.9, top: 4.275 } as const;

/** One period of the satin's engraved waves: as wide as a wave, as tall as
    the space from one line to the next. */
export const SATIN_LINES = { width: (Math.PI * 2 * 22) / 16, height: 6 / 16 } as const;

const round = (value: number) => Math.round(value * 1000) / 1000;

/** `a` mixed into `b`, `share` of the way: color-mix(in srgb, a share, b). */
export function mix(a: string, share: number, b: string) {
  const channel = (hex: string, at: number) => parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);
  return `#${[0, 1, 2]
    .map((at) => Math.round(channel(a, at) * share + channel(b, at) * (1 - share)).toString(16).padStart(2, "0"))
    .join("")}`;
}

const svg = (width: number, height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round(width)} ${round(height)}" width="${round(width * 10)}" height="${round(height * 10)}">${body}</svg>`;

/* A Tibetan cloud as the thangka painters draw one, in a tile of two
   staggered rows, the second half a cloud along and facing the other way:
   three rounded heads and a tail that thins, each head with its curl. In
   the tile's own units, 3.2 by 2.8, y down. Outlined, then filled over,
   so only the outer edge of the outline shows. */
const CLOUD_SHAPES = `<circle cx="1.24" cy="0.62" r="0.42"/><circle cx="0.68" cy="0.79" r="0.29"/><circle cx="1.74" cy="0.77" r="0.3"/><polygon points="1.808,0.781 2.792,1.035 2.788,1.065 1.772,1.079"/><circle cx="0.36" cy="2.02" r="0.42"/><circle cx="0.92" cy="2.19" r="0.29"/><circle cx="-0.14" cy="2.17" r="0.3"/><polygon points="-0.208,2.181 -1.192,2.435 -1.188,2.465 -0.172,2.479"/><circle cx="3.56" cy="2.02" r="0.42"/><circle cx="4.12" cy="2.19" r="0.29"/><circle cx="3.06" cy="2.17" r="0.3"/><polygon points="2.992,2.181 2.008,2.435 2.012,2.465 3.028,2.479"/>`;
const CLOUD_CURLS = "M1.233 0.579L1.221 0.576L1.208 0.577L1.195 0.582L1.182 0.591L1.172 0.604L1.164 0.62L1.161 0.639L1.162 0.659L1.169 0.679L1.181 0.699L1.199 0.715L1.221 0.728L1.247 0.735L1.275 0.735L1.303 0.729L1.33 0.716L1.355 0.695L1.374 0.669L1.387 0.637L1.393 0.602L1.39 0.565L1.378 0.529L1.357 0.496L1.328 0.467L1.292 0.446L1.251 0.433L1.206 0.43L1.161 0.437L1.118 0.456L1.079 0.485L1.047 0.523L1.025 0.569L1.013 0.62L1.014 0.674L1.027 0.727L1.053 0.777L1.091 0.82L1.139 0.854L1.195 0.876L1.255 0.886L1.318 0.88L1.379 0.86L1.434 0.826L1.481 0.778L1.516 0.721L1.538 0.655L1.543 0.585L1.532 0.514M0.675 0.819L0.667 0.82L0.658 0.819L0.649 0.816L0.64 0.81L0.633 0.801L0.628 0.79L0.625 0.777L0.626 0.763L0.631 0.749L0.64 0.736L0.652 0.724L0.667 0.716L0.685 0.711L0.704 0.71L0.724 0.715L0.742 0.724L0.759 0.738L0.773 0.756L0.782 0.778L0.786 0.802L0.784 0.828L0.775 0.853L0.761 0.876L0.741 0.895L0.716 0.91L0.688 0.919L0.657 0.921L0.626 0.916L0.596 0.903L0.569 0.883L0.547 0.857L0.531 0.825L0.523 0.79L0.524 0.753L0.533 0.716L0.551 0.682L0.577 0.652L0.61 0.628L0.649 0.613L0.691 0.607L0.734 0.61L0.776 0.624L0.814 0.648L0.846 0.681L0.871 0.721L0.885 0.766L0.889 0.814L0.882 0.863M1.735 0.74L1.727 0.739L1.717 0.74L1.708 0.743L1.699 0.749L1.691 0.758L1.686 0.77L1.684 0.783L1.685 0.798L1.689 0.812L1.698 0.826L1.711 0.838L1.726 0.847L1.745 0.852L1.765 0.852L1.785 0.848L1.805 0.838L1.822 0.824L1.836 0.805L1.845 0.782L1.849 0.757L1.847 0.731L1.839 0.705L1.824 0.681L1.803 0.661L1.777 0.645L1.748 0.636L1.716 0.634L1.684 0.64L1.653 0.653L1.625 0.674L1.602 0.701L1.586 0.734L1.578 0.77L1.578 0.808L1.588 0.846L1.607 0.882L1.634 0.913L1.668 0.937L1.708 0.953L1.751 0.96L1.796 0.956L1.839 0.941L1.879 0.917L1.912 0.883L1.937 0.842L1.953 0.795L1.957 0.745L1.949 0.694M0.367 1.979L0.379 1.976L0.392 1.977L0.405 1.982L0.418 1.991L0.428 2.004L0.436 2.02L0.439 2.039L0.438 2.059L0.431 2.079L0.419 2.099L0.401 2.115L0.379 2.128L0.353 2.135L0.325 2.135L0.297 2.129L0.27 2.116L0.245 2.095L0.226 2.069L0.213 2.037L0.207 2.002L0.21 1.965L0.222 1.929L0.243 1.896L0.272 1.867L0.308 1.846L0.349 1.833L0.394 1.83L0.439 1.837L0.482 1.856L0.521 1.885L0.553 1.923L0.575 1.969L0.587 2.02L0.586 2.074L0.573 2.127L0.547 2.177L0.509 2.22L0.461 2.254L0.405 2.276L0.345 2.286L0.282 2.28L0.221 2.26L0.166 2.226L0.119 2.178L0.084 2.121L0.062 2.055L0.057 1.985L0.068 1.914M0.925 2.219L0.933 2.22L0.942 2.219L0.951 2.216L0.96 2.21L0.967 2.201L0.972 2.19L0.975 2.177L0.974 2.163L0.969 2.149L0.96 2.136L0.948 2.124L0.933 2.116L0.915 2.111L0.896 2.11L0.876 2.115L0.858 2.124L0.841 2.138L0.827 2.156L0.818 2.178L0.814 2.202L0.816 2.228L0.825 2.253L0.839 2.276L0.859 2.295L0.884 2.31L0.912 2.319L0.943 2.321L0.974 2.316L1.004 2.303L1.031 2.283L1.053 2.257L1.069 2.225L1.077 2.19L1.076 2.153L1.067 2.116L1.049 2.082L1.023 2.052L0.99 2.028L0.951 2.013L0.909 2.007L0.866 2.01L0.824 2.024L0.786 2.048L0.754 2.081L0.729 2.121L0.715 2.166L0.711 2.214L0.718 2.263M-0.135 2.14L-0.127 2.139L-0.117 2.14L-0.108 2.143L-0.099 2.149L-0.091 2.158L-0.086 2.17L-0.084 2.183L-0.085 2.198L-0.089 2.212L-0.098 2.226L-0.111 2.238L-0.126 2.247L-0.145 2.252L-0.165 2.252L-0.185 2.248L-0.205 2.238L-0.222 2.224L-0.236 2.205L-0.245 2.182L-0.249 2.157L-0.247 2.131L-0.239 2.105L-0.224 2.081L-0.203 2.061L-0.177 2.045L-0.148 2.036L-0.116 2.034L-0.084 2.04L-0.053 2.053L-0.025 2.074L-0.002 2.101L0.014 2.134L0.022 2.17L0.022 2.208L0.012 2.246L-0.007 2.282L-0.034 2.313L-0.068 2.337L-0.108 2.353L-0.151 2.36L-0.196 2.356L-0.239 2.341L-0.279 2.317L-0.312 2.283L-0.337 2.242L-0.353 2.195L-0.357 2.145L-0.349 2.094M3.567 1.979L3.579 1.976L3.592 1.977L3.605 1.982L3.618 1.991L3.628 2.004L3.636 2.02L3.639 2.039L3.638 2.059L3.631 2.079L3.619 2.099L3.601 2.115L3.579 2.128L3.553 2.135L3.525 2.135L3.497 2.129L3.47 2.116L3.445 2.095L3.426 2.069L3.413 2.037L3.407 2.002L3.41 1.965L3.422 1.929L3.443 1.896L3.472 1.867L3.508 1.846L3.549 1.833L3.594 1.83L3.639 1.837L3.682 1.856L3.721 1.885L3.753 1.923L3.775 1.969L3.787 2.02L3.786 2.074L3.773 2.127L3.747 2.177L3.709 2.22L3.661 2.254L3.605 2.276L3.545 2.286L3.482 2.28L3.421 2.26L3.366 2.226L3.319 2.178L3.284 2.121L3.262 2.055L3.257 1.985L3.268 1.914M4.125 2.219L4.133 2.22L4.142 2.219L4.151 2.216L4.16 2.21L4.167 2.201L4.172 2.19L4.175 2.177L4.174 2.163L4.169 2.149L4.16 2.136L4.148 2.124L4.133 2.116L4.115 2.111L4.096 2.11L4.077 2.115L4.058 2.124L4.041 2.138L4.027 2.156L4.018 2.178L4.014 2.202L4.016 2.228L4.025 2.253L4.039 2.276L4.059 2.295L4.084 2.31L4.112 2.319L4.143 2.321L4.174 2.316L4.204 2.303L4.231 2.283L4.253 2.257L4.269 2.225L4.277 2.19L4.276 2.153L4.267 2.116L4.249 2.082L4.223 2.052L4.19 2.028L4.151 2.013L4.109 2.007L4.066 2.01L4.024 2.024L3.986 2.048L3.954 2.081L3.929 2.121L3.915 2.166L3.911 2.214L3.918 2.263M3.065 2.14L3.073 2.139L3.083 2.14L3.092 2.143L3.101 2.149L3.109 2.158L3.114 2.17L3.116 2.183L3.115 2.198L3.111 2.212L3.102 2.226L3.089 2.238L3.074 2.247L3.055 2.252L3.035 2.252L3.015 2.248L2.995 2.238L2.978 2.224L2.964 2.205L2.955 2.182L2.951 2.157L2.953 2.131L2.961 2.105L2.976 2.081L2.997 2.061L3.023 2.045L3.052 2.036L3.084 2.034L3.116 2.04L3.147 2.053L3.175 2.074L3.198 2.101L3.214 2.134L3.222 2.17L3.222 2.208L3.212 2.246L3.193 2.282L3.166 2.313L3.132 2.337L3.092 2.353L3.049 2.36L3.004 2.356L2.961 2.341L2.921 2.317L2.888 2.283L2.863 2.242L2.847 2.195L2.843 2.145L2.851 2.094";
const CLOUD_TILE = { width: 3.2, height: 2.8 } as const;

function clouds(fill: string, stroke: string, strength: { fill: number; outline: number; curls: number }) {
  return `<g fill="none" stroke="${stroke}" stroke-width=".072" opacity="${strength.outline}">${CLOUD_SHAPES}</g><g fill="${fill}" opacity="${strength.fill}">${CLOUD_SHAPES}</g><path d="${CLOUD_CURLS}" fill="none" stroke="${stroke}" stroke-opacity="${strength.curls}" stroke-width=".036" stroke-linecap="round"/>`;
}

/** The crown's lip: a dark line along its edge. */
function lip(deep: string) {
  const stroke = 1.5 / 16;
  return `<circle cx="${FACE.photoX}" cy="${FACE.crownLowest - FACE.crownRadius}" r="${round(FACE.crownRadius - stroke / 2)}" fill="none" stroke="${deep}" stroke-opacity=".45" stroke-width="${round(stroke)}"/>`;
}

/* One petal of a lotus seen from above, pointing up from the photo's
   middle: from \`inner\` to \`outer\` em out, widest a third of the way,
   drawn to a point at its tip, as wide as fourteen to a ring allows. */
function petal(inner: number, outer: number) {
  const steps = 16;
  const side = (sign: number) =>
    Array.from({ length: steps + 1 }, (_, step) => {
      const along = step / steps;
      const reach = inner + along * (outer - inner);
      const half = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(along, 0.6)), 0), 0.7) * 0.94 * (Math.PI / 14);
      return `${round(FACE.photoX + reach * Math.sin(sign * half))} ${round(FACE.photoY - reach * Math.cos(sign * half))}`;
    });
  return `M${[...side(1), ...side(-1).reverse()].join("L")}Z`;
}

/* Gold: three rings of fourteen petals, each ring turned half a petal from
   the one in front of it, each petal lighter to its tip, outlined in the
   metal's shade. */
function lotus(look: (typeof TIER_LOOK)[Tier]) {
  const r = FACE.photoRadius;
  const rings = [
    { inner: 1.5 * r, outer: 3.45 * r, turn: 0.5, dark: mix(look.deep, 0.22, look.mid), bright: mix(look.light, 0.4, look.mid) },
    { inner: 1.15 * r, outer: 2.5 * r, turn: 0, dark: look.mid, bright: mix(look.light, 0.7, look.mid) },
    { inner: 0.8 * r, outer: 1.72 * r, turn: 0.5, dark: mix(look.light, 0.35, look.mid), bright: mix(look.pale, 0.35, look.light) },
  ];
  const defs = rings
    .map(
      ({ inner, outer, dark, bright }, ring) =>
        `<radialGradient id="g${ring}" gradientUnits="userSpaceOnUse" cx="${FACE.photoX}" cy="${FACE.photoY}" r="${round(outer)}"><stop offset="${round(inner / outer)}" stop-color="${mix(bright, 0.2, dark)}"/><stop offset="1" stop-color="${bright}"/></radialGradient><path id="p${ring}" d="${petal(inner, outer)}"/>`,
    )
    .join("");
  const drawn = rings
    .map(({ turn }, ring) => {
      const uses = Array.from(
        { length: 14 },
        (_, k) => `<use href="#p${ring}" transform="rotate(${round(((k + 0.5 - turn) * 360) / 14)} ${FACE.photoX} ${FACE.photoY})"/>`,
      ).join("");
      return `<g fill="url(#g${ring})" stroke="${look.deep}" stroke-opacity=".42" stroke-width="${round(1.1 / 16)}">${uses}</g>`;
    })
    .join("");
  return `<defs>${defs}</defs>${drawn}`;
}

/* Silver: the clouds in rows drifting past the photo, a cloud's head
   behind the photo's middle, lighter toward their tops. */
function cloudCrown(look: (typeof TIER_LOOK)[Tier]) {
  const unit = 35 / 16;
  const x = FACE.photoX - 1.24 * unit;
  const y = FACE.photoY - 0.62 * unit;
  return `<defs><linearGradient id="puff" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${mix(look.light, 0.5, look.mid)}"/><stop offset="1" stop-color="${mix(look.pale, 0.6, look.light)}"/></linearGradient><pattern id="sky" patternUnits="userSpaceOnUse" x="${round(x)}" y="${round(y)}" width="${round(CLOUD_TILE.width * unit)}" height="${round(CLOUD_TILE.height * unit)}"><g transform="scale(${unit})">${clouds("url(#puff)", look.deep, { fill: 1, outline: 0.42, curls: 0.34 })}</g></pattern></defs><rect width="${FACE.width}" height="${FACE.crownDepth}" fill="url(#sky)"/>`;
}

/* Bronze: the endless knot's weave, ribbons crossing on the slant and
   passing over and under each other in turn, laid out from the photo's
   middle so it is the same on both sides. A ribbon is 0.4 of the pitch
   wide, so the crown's metal shows in the diamonds between. */
function weave(look: (typeof TIER_LOOK)[Tier]) {
  const pitch = 30 / 16;
  const width = 0.4 * pitch;
  const band = mix(mix(look.light, 0.3, look.mid), 0.5, mix(look.pale, 0.3, look.light));
  const inset = 2.4 / 16;
  const stroke = 1.1 / 16;
  // A stretch of ribbon, along x (`flat`) or along y, with its edges and the line just inside them.
  const ribbon = (at: number, from: number, to: number, flat: boolean) => {
    const box = (offset: number, size: number) =>
      flat
        ? `x="${round(from)}" y="${round(at - size / 2 + offset)}" width="${round(to - from)}" height="${round(size)}"`
        : `x="${round(at - size / 2 + offset)}" y="${round(from)}" width="${round(size)}" height="${round(to - from)}"`;
    const edge = (offset: number, opacity: number) => {
      const [x1, y1, x2, y2] = flat ? [from, at + offset, to, at + offset] : [at + offset, from, at + offset, to];
      return `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" stroke-opacity="${opacity}"/>`;
    };
    return `<rect ${box(0, width)} fill="${band}"/>${edge(-width / 2, 0.4)}${edge(width / 2, 0.4)}${edge(-width / 2 + inset, 0.2)}${edge(width / 2 - inset, 0.2)}`;
  };
  // One tile of two pitches each way: the ribbons across, then those down
  // over them, then the ribbons across again where they are on top.
  const tile = 2 * pitch;
  const centres = [pitch / 2, (3 * pitch) / 2];
  const across = centres.map((at) => ribbon(at, 0, tile, true)).join("");
  const down = centres.map((at) => ribbon(at, 0, tile, false)).join("");
  const over = [0, 1]
    .flatMap((i) => [0, 1].filter((j) => (i + j) % 2 === 0).map((j) => ribbon(centres[j], centres[i] - width / 2, centres[i] + width / 2, true)))
    .join("");
  return `<defs><pattern id="weave" patternUnits="userSpaceOnUse" x="${round(FACE.photoX - pitch / 2)}" y="${round(FACE.photoY - pitch / 2)}" width="${round(tile)}" height="${round(tile)}" patternTransform="rotate(45 ${FACE.photoX} ${FACE.photoY})"><g stroke="${look.deep}" stroke-width="${round(stroke)}">${across}${down}${over}</g></pattern></defs><rect x="-10" y="-10" width="40" height="${FACE.crownDepth + 10}" fill="url(#weave)"/>`;
}

const CROWNS: Record<Exclude<Tier, "white">, (look: (typeof TIER_LOOK)[Tier]) => string> = {
  gold: lotus,
  silver: cloudCrown,
  bronze: weave,
};

/* The satin's engraved waves: fine lines in the metal, one every 6/16em,
   each a long gentle wave. A line runs over the tile's top and foot, so it
   is drawn three times, a period apart. */
function satin(look: (typeof TIER_LOOK)[Tier]) {
  const { width, height } = SATIN_LINES;
  const lines = [-height, 0, height]
    .map((shift) => {
      const points = Array.from({ length: 49 }, (_, step) => {
        const x = (step / 48) * width;
        return `${round(x)} ${round(height / 2 + shift + 0.25 * Math.sin((x / width) * Math.PI * 2))}`;
      });
      return `<path d="M${points.join("L")}"/>`;
    })
    .join("");
  return svg(width, height, `<g fill="none" stroke="${look.mid}" stroke-opacity=".15" stroke-width="${round(1.2 / 16)}">${lines}</g>`);
}

/** Every pattern there is, by the name it is served under. */
export const CARD_PATTERNS: Record<string, () => string> = {
  // The white card's sky, and the cloth on every card's back.
  clouds: () =>
    svg(CLOUD_TILE.width, CLOUD_TILE.height, clouds("#fff", TIER_LOOK.white.deep, { fill: 0.94, outline: 0.3, curls: 0.22 })),
  ...Object.fromEntries(
    (Object.keys(CROWNS) as (keyof typeof CROWNS)[]).map((tier) => [
      `crown-${tier}`,
      () => svg(FACE.width, FACE.crownDepth, CROWNS[tier](TIER_LOOK[tier]) + lip(TIER_LOOK[tier].deep)),
    ]),
  ),
  ...Object.fromEntries((Object.keys(TIER_LOOK) as Tier[]).map((tier) => [`satin-${tier}`, () => satin(TIER_LOOK[tier])])),
};

/** Where the page loads a pattern from. */
export const patternUrl = (name: string) => `/card-patterns/${name}.svg`;

/** A tier's colours and patterns, as the custom properties the card's
    surface reads (`card-surface` and `card-engraving` in app/globals.css). */
export function cardStyle(tier: Tier) {
  const look = TIER_LOOK[tier];
  return {
    "--metal-deep": look.deep,
    "--metal-mid": look.mid,
    "--metal-light": look.light,
    "--metal-pale": look.pale,
    "--metal-rim": look.rim,
    "--crown-pattern": tier === "white" ? "none" : `url(${patternUrl(`crown-${tier}`)})`,
    "--satin-lines": `url(${patternUrl(`satin-${tier}`)})`,
  } as CSSProperties;
}
