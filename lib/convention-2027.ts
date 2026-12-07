/* Content for the Buddhist Creators Convention 2027 page. The flyer at the
   top of the page is the one on the homepage; what follows it is the
   announcement copy below, in the order the page shows it. */

/* The theme is two sentences, and the page sets each on its own line. */
const THEME_LINES = ["Walk the path.", "Share your journey."] as const;

export const CONVENTION_2027 = {
  year: 2027,
  title: "Buddhist Creators Convention 2027",
  shortTitle: "BCC 2027",
  theme: THEME_LINES.join(" "),
  location: "Nagaloka, Nagpur, India",
  dates: { label: "18 – 21 February 2027", start: "2027-02-18", end: "2027-02-21" },
  /** The line in the flyer's status pill. */
  status: "Registration open",
} as const;

/* Who runs the convention and who supports it. The registration panel
   lists each under its own label. */
export const ORGANISER = { name: "WeBuddhist", href: "https://webuddhist.com/" } as const;
export const SUPPORTER = {
  name: "Nagarjuna Training Institute, Nagaloka",
  href: "https://www.nagarjunatraininginstitute.org/",
} as const;

export const WELCOME = {
  eyebrow: "The 2027 theme",
  /** One line per sentence, so the break falls at the full stop. */
  title: THEME_LINES,
  /** Set larger than the paragraphs after it. */
  lede: "The Buddha walked from village to village, sharing the Dharma in words people could understand. Today that path runs through screens and stories, and we’d love for you to walk it with us!",
  paragraphs: [
    "For our second convention, Buddhist creators from around the world are gathering at Nagaloka, under the gentle gaze of its great Walking Buddha. Monastics and lay followers, Theravada, Mahayana and Vajrayana, big voices and brand-new ones: everyone is welcome.",
    "Come share your practice journey: the joys, the struggles, and what keeps you going. That’s how we become kalyanamitras, good friends on the path for one another.",
  ],
} as const;

export type ProgrammeItem = {
  /** Keys the icon the page draws beside the title. */
  id: "journeys" | "dharma" | "tools" | "create" | "network";
  title: string;
  body: string;
};

export const IN_STORE = {
  title: "What we’ll do together",
  items: [
    {
      id: "journeys",
      title: "Creator Journeys",
      body: "Inspiring creators share the real stories behind their practice and their work.",
    },
    {
      id: "dharma",
      title: "Dharma Made Simple",
      body: "Fun, hands-on workshops on sharing your journey clearly in any language.",
    },
    {
      id: "create",
      title: "Create Together",
      body: "Team up across countries and traditions to make content for people new to the Dharma.",
    },
    {
      id: "tools",
      title: "Creating with AI",
      body: "Practical sessions on using AI tools to brainstorm, edit, translate and share your content, while keeping your own voice at the heart of it.",
    },
    {
      id: "network",
      title: "Network Without Borders",
      body: "Good food, great conversations, friends for life.",
    },
  ] satisfies ProgrammeItem[],
} as const;

export const BRING_HOME = {
  eyebrow: "For organizations and communities",
  title: "Bring the convention home!",
  description:
    "The convention is meant to travel. Buddhist organizations and communities everywhere are invited to join us as partners, and maybe host the next one!",
  /** Goes to the partner section of the Get Involved page; the page builds
      the address from that section's id. */
  actionLabel: "Become a partner",
} as const;

export const CLOSING = {
  /** The second sentence takes the golden highlight. */
  title: ["Come as a creator.", "Leave as a kalyanamitra."],
  body: "Registration is open. It takes just 10 minutes.",
} as const;

/** The convention's page, and the id of its registration card, where the
    flyer's status leads. */
export const CONVENTION_PATH = "/convention/2027";
export const REGISTRATION_ID = "registration";

/* The programme timetable, typed from its Canva design. It opens from a
   button above the registration card. Each time is when the item starts.
   `highlight` marks the main sessions, which get a gold bar; `quiet` marks
   meals and free time, which are set lighter. */
export type TimetableItem = {
  time: string;
  title: string;
  highlight?: boolean;
  quiet?: boolean;
};

export type TimetableDay = {
  label: string;
  title: string;
  /** As printed, and as a date for the page's `<time>`. */
  date: { label: string; value: string };
  items: TimetableItem[];
};

export const TIMETABLE: {
  eyebrow: string;
  title: string;
  description: string;
  showLabel: string;
  hideLabel: string;
  days: TimetableDay[];
} = {
  eyebrow: "Four days in Nagpur",
  title: "Programme timetable",
  /** The line under the title in the Canva design. */
  description: "Learn. Create. Connect. Share the Dharma with the world.",
  showLabel: "View the timetable",
  hideLabel: "Hide the timetable",
  days: [
    {
      label: "Day 1",
      title: "Welcome",
      date: { label: "Thursday, 18 February", value: "2027-02-18" },
      items: [
        { time: "9:00 am", title: "Art Exhibition opens", highlight: true },
        { time: "2:30 pm", title: "Registration and check-in" },
        { time: "5:00 pm", title: "Free time and settling in", quiet: true },
        { time: "6:30 pm", title: "Welcome and ice-breaking" },
        { time: "7:30 pm", title: "Welcome dinner" },
      ],
    },
    {
      label: "Day 2",
      title: "Inaugural Day",
      date: { label: "Friday, 19 February", value: "2027-02-19" },
      items: [
        { time: "7:30 am", title: "Breakfast", quiet: true },
        { time: "9:30 am", title: "Opening session" },
        { time: "10:30 am", title: "Panel Discussion: Buddhism in the Digital Age", highlight: true },
        { time: "11:30 am", title: "Lunch", quiet: true },
        { time: "1:00 pm", title: "Networking time" },
        { time: "2:30 pm", title: "Buddhist Story AI Lab: Part 1", highlight: true },
        { time: "4:30 pm", title: "Lightning Talks 1", highlight: true },
        { time: "5:45 pm", title: "Meet-and-greet" },
        { time: "7:00 pm", title: "Dinner", quiet: true },
        { time: "7:30 pm", title: "Networking evening with games" },
      ],
    },
    {
      label: "Day 3",
      title: "Create & Share",
      date: { label: "Saturday, 20 February", value: "2027-02-20" },
      items: [
        { time: "7:30 am", title: "Breakfast", quiet: true },
        { time: "9:00 am", title: "Setting the tone" },
        { time: "9:30 am", title: "Buddhist Story AI Lab: Part 2", highlight: true },
        { time: "11:30 am", title: "Lunch", quiet: true },
        { time: "1:00 pm", title: "Networking time" },
        { time: "2:30 pm", title: "Buddhist Story AI Lab: Part 3", highlight: true },
        { time: "4:30 pm", title: "Lightning Talks 2", highlight: true },
        { time: "5:45 pm", title: "Meet-and-greet" },
        { time: "7:00 pm", title: "Dinner and free evening", quiet: true },
      ],
    },
    {
      label: "Day 4",
      title: "Awards & Closing",
      date: { label: "Sunday, 21 February", value: "2027-02-21" },
      items: [
        { time: "7:30 am", title: "Breakfast", quiet: true },
        { time: "9:00 am", title: "Setting the tone" },
        { time: "9:30 am", title: "Influencer Club", highlight: true },
        { time: "11:30 am", title: "Lunch", quiet: true },
        { time: "1:00 pm", title: "Planning the next convention" },
        { time: "2:30 pm", title: "Move to the closing venue", quiet: true },
        { time: "3:00 pm", title: "Awards ceremony and closing", highlight: true },
        { time: "5:00 pm", title: "Gala dinner and performances", highlight: true },
      ],
    },
  ],
};

export const REGISTRATION = {
  title: "Registration is open",
  /** Flip to false to take the form offline: the register button is then
      shown disabled. Keep `status` above in step with this. */
  open: true,
  /** The registration form. Signing in is required, see proxy.ts. */
  href: "/convention/2027/register",
  label: "Apply now",
  note: "Applying takes about 10 minutes and needs a short intro video. You can save a draft and come back. Sign in with Google or Apple first so we can reach you.",
  previous: { label: "Read the 2026 report", href: "/convention/2026" },
} as const;
