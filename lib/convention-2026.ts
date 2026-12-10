/* Content for the Buddhist Creators Convention 2026 page. Sourced from the
   BCC 2026 report and the previous buddhistcreators.com convention page. */

import collaboratorShechen from "@/public/collaborator/collaborator-shechen.png";
import collaboratorKhyentseFoundation from "@/public/collaborator/collaborator-khyentse-foundation.png";
import collaboratorIndrajala from "@/public/collaborator/collaborator-indrajala.png";
import collaboratorWebuddhist from "@/public/collaborator/collaborator-webuddhist-mark.webp";
import awardQuinthupPemaBhutia from "@/public/convention/2026/award-quinthup-pema-bhutia.webp";
import awardChhewangDorjee from "@/public/convention/2026/award-chhewang-dorjee.webp";
import awardTashiChosgon from "@/public/convention/2026/award-tashi-chosgon.webp";
import awardTenzinChime from "@/public/convention/2026/award-tenzin-chime.webp";
import awardSonamDolma from "@/public/convention/2026/award-sonam-dolma.webp";
import avatarSiddharthNegi from "@/public/convention/2026/avatar-siddharth-negi.webp";
import avatarJamyangChozang from "@/public/convention/2026/avatar-jamyang-chozang.webp";
import avatarSangit from "@/public/convention/2026/avatar-sangit.webp";
import avatarSagarGautam from "@/public/convention/2026/avatar-sagar-gautam.webp";
import avatarTsewangDorje from "@/public/convention/2026/avatar-tsewang-dorje.webp";
import avatarPallaviDeshmukh from "@/public/convention/2026/avatar-pallavi-deshmukh.webp";
import avatarSonamDolma from "@/public/convention/2026/avatar-sonam-dolma.webp";
import talkQuinthupPemaBhutia from "@/public/convention/2026/talk-quinthup-pema-bhutia.webp";
import talkAachenTenzinThupten from "@/public/convention/2026/talk-aachen-tenzin-thupten.webp";
import talkTashiChosgon from "@/public/convention/2026/talk-tashi-chosgon.webp";

export const CONVENTION = {
  year: 2026,
  title: "Buddhist Creators Convention 2026",
  shortTitle: "BCC 2026",
  location: "Bodh Gaya, India",
  dates: "29 January – 6 February 2026",
  reportHref: "/convention/2026/bcc-2026-report.pdf",
  documentary: {
    youtubeId: "vOStd3Dolg0",
    href: "https://www.youtube.com/watch?v=vOStd3Dolg0",
    title: "The Buddhist Creators Convention 2026 · The Documentary",
    runtime: "20 min",
  },
} as const;

export const DOCUMENTARY = {
  eyebrow: "The documentary",
  title: "Relive the gathering in Bodh Gaya",
  description:
    "A twenty minute documentary following the 2026 cohort from the opening ceremony to the awards night, told by the creators who were there.",
} as const;

export const HERO_STATS = [
  { value: "110", label: "Creators" },
  { value: "10", label: "Countries" },
] as const;

/* What there is to watch, shown straight under the hero so nobody has to
   scroll through the program to find it. The three lightning talks that
   were recorded, each with its title as published on YouTube and the
   video's own thumbnail as the poster. The same three videos are linked
   from their rows in the lightning-talk schedule below. */
export const HIGHLIGHTS = {
  eyebrow: "Watch",
  title: "Highlights",
  description:
    "Three lightning talks recorded during the community days, and the video messages that opened the convention.",
  talks: [
    {
      youtubeId: "e9c4DaBL1BE",
      title: "The art of vlogging",
      creator: "Quinthup Pema Bhutia",
      poster: talkQuinthupPemaBhutia,
    },
    {
      youtubeId: "OOW9SI__Flg",
      title: "My journey into the world of digital creation",
      creator: "Aachen Tenzin Thupten",
      poster: talkAachenTenzinThupten,
    },
    {
      youtubeId: "jLjGsA2kOCE",
      title: "If the Buddha were online today, what would he teach?",
      creator: "Tashi Chosgon",
      poster: talkTashiChosgon,
    },
  ],
} as const;

export const PROGRAM = {
  eyebrow: "The Program",
  title: "Nine days, three phases",
  description:
    "In January 2026, over a hundred Buddhist creators from more than a dozen countries gathered in Bodh Gaya — the first global network of its kind.",
} as const;

export const COMMUNITY_DAYS = {
  opening: {
    title: "The opening ceremony",
    body: "The stage came alive with a traditional scarf presentation offering, followed by the lighting of butter lamps in front of the Buddha statue. Mrs. Deepa Thakur led the assembly in chanting the Heart Sutra in Pali, grounding the gathering in the spiritual essence of the retreat.",
  },
  keynotes: [
    {
      name: "Shri Abhijit Halder",
      role: "Director General, International Buddhist Confederation",
      videoHref: null,
      body: "Spoke on the intersection of social media and social responsibility, urging creators to adopt mindfulness as their core operating principle and to use their borderless platforms for the benefit of global society.",
    },
    {
      name: "Dzongsar Jamyang Khyentse Rinpoche",
      role: "Video message",
      videoHref: "https://www.instagram.com/reel/DULZBoBjMRM/",
      body: "Reflected on the paradox of influence — we resist being influenced while wanting to influence others — and expressed hope that creators use their influence with good intentions and meaningful content.",
    },
    {
      name: "Shechen Rabjam Rinpoche",
      role: "Video message",
      videoHref: "https://www.instagram.com/reel/DUHvhy5Av0c/",
      body: "Underscored the importance of Buddhist content creation in an era of rapid change, and encouraged attendees to make teachings accessible while preserving their authentic message.",
    },
    {
      name: "Kyabje Trulshik Yangsi Rinpoche",
      role: "Video message",
      videoHref: "https://www.instagram.com/reel/DUWZiepjsx5/",
      body: "In his first-ever address of this kind, Rinpoche shared that if even one viewer is inspired to cause a little less harm and do a little more good, the work is worthwhile — and asked participants to hold a pure motivation.",
    },
  ],
  panel: {
    title: "Future of Buddhism in the Digital Age",
    moderator: "Rahul Dongre",
    videoHref: "https://www.instagram.com/reel/DULJFfGARPx/",
    panelists: ["Aachen Tenzin Thupten", "Ayye Shakya Dhammadinna", "Quinthup Pema Bhutia"],
    body: "The panel examined authenticity, accessibility, and the digital divide — how creators maintain the integrity of Buddhist teachings while adapting them for digital formats and diverse, less-connected audiences.",
  },
  lightningTalks: {
    title: "Lightning talks",
    subtitle: "27 creators, four rooms",
    body: "27 presenters rotated across four concurrent rooms named for sites in the Buddha’s life — each allotted 15 minutes (7 for their talk, 5 for Q&A, 2 to transition) so attendees could move freely between spaces based on their interests.",
    /* The two session slots every room ran. Each room's talks are listed in
       the same order, morning then afternoon. */
    sessions: [
      { label: "Morning", time: "10:30 – 11:30" },
      { label: "Afternoon", time: "13:15 – 14:15" },
    ],
    rooms: [
      {
        name: "Lumbini",
        talks: [
          [
            {
              creator: "Gabriel Kobler",
              topic: "Digital tools for Tibetan Dharma texts: research and translation",
              language: "English",
            },
            {
              creator: "Munpa Rabsel – Deckyi",
              topic: "The modern vessel: carrying an ancient flame",
              language: "English",
            },
            {
              creator: "Nawang Dechen",
              topic: "Building confidence on screen",
              language: "Tibetan",
            },
          ],
          [
            {
              creator: "Quinthup Pema Bhutia",
              topic: "The story of my content creation journey",
              language: "Hindi & English",
              videoHref: "https://youtu.be/e9c4DaBL1BE",
            },
            {
              creator: "Munpa Rabsel – Chhering Wangmo",
              topic: "Voices from Spiti Valley",
              language: "English",
            },
            {
              creator: "Kunsang Tenzing",
              topic: "Turning lived experience into digital stories",
              language: "English",
            },
            {
              creator: "Suresh Kumar",
              topic: "From ground reporting to digital Dhamma: a Buddhist creator’s responsibility",
              language: "English",
            },
          ],
        ],
      },
      {
        name: "Bodh Gaya",
        talks: [
          [
            {
              creator: "Karma Chimmi Wangmo",
              topic: "How I shoot videos using the essential shots that matter",
              language: "English",
            },
            {
              creator: "Tenzin Phuljung",
              topic: "How monastic education changed my life",
              language: "English",
            },
            {
              creator: "Gangkar Metok",
              topic: "Social media as a bridge between ancient wisdom and the modern world",
              language: "English",
            },
          ],
          [
            {
              creator: "Ayye Shakya Dhammadinna",
              topic: "Bridging stories, perspectives and backgrounds across the world",
              language: "English",
            },
            {
              creator: "Yeshi Dorjee",
              topic: "Preparation before a content shoot",
              language: "English",
            },
            {
              creator: "Bhuchung Kata",
              topic: "Bridging stories, perspectives and backgrounds across the world",
              language: "English",
            },
          ],
        ],
      },
      {
        name: "Sarnath",
        talks: [
          [
            {
              creator: "Jay Liao",
              topic: "Collaborating with Buddhist experts to build practice plans on WeBuddhist",
              language: "English",
            },
            {
              creator: "Munpa Rabsel – Rigzen Angmo",
              topic: "The heart behind the lens",
              language: "English",
            },
            {
              creator: "Norbu Tsering",
              topic: "Seed of intention behind content creation",
              language: "Tibetan",
            },
          ],
          [
            {
              creator: "Aachen Tenzin Thupten",
              topic: "My journey into the world of digital creation",
              language: "English & Tibetan",
              videoHref: "https://youtu.be/OOW9SI__Flg",
            },
            {
              creator: "Tashi Chosgon",
              topic: "If the Buddhas were online today, what would they teach?",
              language: "English",
              videoHref: "https://youtu.be/jLjGsA2kOCE",
            },
            {
              creator: "Karmavajra Dhammachari",
              topic: "Reaching the unreached: how to support emerging new Buddhists",
              language: "English",
            },
            {
              creator: "Tenzin Chemi",
              topic: "On-camera confidence for content creators",
              language: "English",
            },
          ],
        ],
      },
      {
        name: "Kushinagar",
        talks: [
          [
            {
              creator: "Chhewang Dorjee",
              topic: "Why I started content creation and my future goals",
              language: "Hindi",
            },
            {
              creator: "Bharat Nakwal",
              topic: "Bringing history to life through content creation",
              language: "Hinglish",
            },
            {
              creator: "Nishchal Pakhrin",
              topic: "How to handle negative comments with equanimity",
              language: "English",
            },
          ],
          [
            {
              creator: "Yash Dixit",
              topic: "My journey to Buddha Dharma, and why and how our pristine Dharma must be preserved",
              language: "English",
            },
            {
              creator: "Chow Tze Jen",
              topic: "Analyzing the elements of a viral video",
              language: "English",
            },
            {
              creator: "Dorjeepa",
              topic: "From edit to engagement: sharing Buddhist content on social media",
              language: "Hinglish",
            },
            {
              creator: "Deepa Thakur",
              topic: "You, Buddhism and everyday life!",
              language: "English",
            },
          ],
        ],
      },
    ],
  },
  why: {
    title: "The why behind the what",
    speaker: "Ngawang Trinley",
    role: "Founder, OpenPecha Trust",
    body: "A session on why the convention exists, opening with a video message from Yongey Mingyur Rinpoche on conveying timeless Buddhist wisdom to the modern world, followed by a presentation on the path to reaching 100 million people by 2030.",
  },
  circles: {
    title: "Community circles",
    subtitle: "Seven themes",
    themes: [
      {
        title: "Digital Bodhisattva",
        question: "How can we use platforms designed for ‘ego-promotion’ and ‘distraction’ to cultivate genuine selflessness and presence for our followers?",
      },
      {
        title: "World’s Needs",
        question: "How do we bridge the gap between the truth people need to hear and the content they want to click on, without compromising the Dharma?",
      },
      {
        title: "Storytelling",
        question: "The Dharma is timeless, but attention spans are shrinking — how do we turn a profound teaching into a story a distracted teenager would find unforgettable?",
      },
      {
        title: "AI as Assistant",
        question: "If AI can generate a perfect Dharma talk, what is the unique human or spiritual element only a practitioner can provide?",
      },
      {
        title: "Virality & Consistency",
        question: "How do we maintain a consistent daily posting rhythm without burning out or losing our meditative peace?",
      },
      {
        title: "Sustainability",
        question: "How can we redefine financial support as a form of Dana that sustains the wheel of Dharma, rather than contradicting non-attachment?",
      },
      {
        title: "On-Camera Presence",
        question: "How can we transform the camera into a window of compassion rather than a mirror of the ego?",
      },
    ],
  },
} as const;

export const MASTERCLASS = {
  eyebrow: "Phase 2 · 31 January – 5 February",
  title: "Masterclass: Marketing the Dharma",
  description:
    "Six intensive days with two senior marketers who are also long-time practitioners, taking creators from platform fundamentals to a sustainable practice.",
  coaches: [
    {
      name: "Mr. Milan Amin",
      title: "Senior Brand Strategist",
      bio: "With over 15 years in marketing and a decade in C-level leadership, Milan has led global brand and strategy for multi-billion-dollar companies, spearheading landmark Web3 partnerships with Cristiano Ronaldo, Lionel Messi, Formula 1, The GRAMMYs, and the Cannes Film Festival. A Buddhist practitioner for eight years, he has trained under Theravāda masters in Thailand and studied with Vajrayāna and Dzogchen teachers from Tibet and Nepal.",
    },
    {
      name: "Dr. Jaimin Shukla",
      title: "Global Chief Marketing Officer",
      bio: "Dr. Jaimin Shukla is a Global Chief Marketing Officer with 14 years of experience driving business growth through multi-channel marketing and technology. A Shell-sponsored PhD from University College London, he is the founder of The School of Insights and author of Transform Every Moment. A Buddhist practitioner for eight years, he has studied with teachers across Thailand, Japan, and Tibet.",
    },
  ],
  modules: [
    {
      title: "Digital Marketing Foundations",
      body: "How digital platforms and algorithms function, content strategy aligned with Dharma principles, audience personas, and analytics that matter for spiritual teachers.",
    },
    {
      title: "Content Creation Excellence",
      body: "Storytelling for the digital age, video production basics, podcast and audio quality, engaging captions, and visual design for social media.",
    },
    {
      title: "Platform-Specific Strategies",
      body: "YouTube SEO and playlists, Instagram engagement, Facebook community building, podcast distribution, blog SEO, and evaluating emerging platforms like TikTok and Threads.",
    },
    {
      title: "Ethical Marketing of Dharma",
      body: "Growing an audience without compromising authenticity, avoiding commercialisation pitfalls, respecting lineage and tradition, and cultural sensitivity across global audiences.",
    },
    {
      title: "Community Engagement",
      body: "Building online networks that support genuine practice, handling questions and criticism with grace, interactive experiences, and converting followers into committed practitioners.",
    },
    {
      title: "Sustainable Creator Practice",
      body: "Time management and content planning, avoiding burnout, ethical approaches to monetisation and Dana, partnerships, and long-term strategy as a Dharma teacher.",
    },
  ],
  format: [
    "A balanced mix of theory and hands-on practice",
    "Daily one-hour doubt-clearing sessions at the end of each day",
    "Interactive engagement through Mentimeter and open-mic Q&A",
    "Daily workbooks shared via Sherab.org in English, Hindi, Nepali, and Tibetan",
    "Community sharing and networking each evening",
  ],
  specialSession: {
    title: "Special Session with Chokyong Palga Rinpoche",
    body: "On the final day of the masterclass, Rinpoche shared his life story and delivered accessible, relevant teachings, followed by an interactive question-and-answer segment.",
  },
  effectiveness: [
    { value: 82, label: "Rated it very effective" },
    { value: 12, label: "Rated it somewhat effective" },
  ],
} as const;

export const AWARDS = {
  eyebrow: "Phase 3 · 6 February",
  title: "Award ceremony and closing",
  description:
    "The final day gathered the week into one evening: a recap, five awards, certificates, a prayer meet at the Mahabodhi Temple, and a gala dinner.",
  presentedBy: "Mr. Milan Amin & Dr. Jaimin Shukla",
  date: "6 February 2026",
  venue: "Shechen Monastery, Bodh Gaya",
  witness: "Chokyong Palga Rinpoche",
  featured: {
    category: "Buddhist Influencer of the Year 2026",
    honorific: "Venerable",
    name: "Quinthup Pema Bhutia",
    affiliation: "Namdroling Monastery",
    photo: awardQuinthupPemaBhutia,
    citation:
      "A creator whose content is dedicated entirely to the teachings of the Buddha, reaching over a million people across social media.",
    story:
      "After an extensive and challenging deliberation, the committee and coaches presented the ceremony’s most prestigious award to a creator who has built a following of over 1.2 million across social media. His posts have collectively garnered over 100 million engagements.",
    stats: [
      { value: "1.2M+", label: "Followers" },
      { value: "100M+", label: "Engagements" },
      { value: "8", label: "Nominees shortlisted" },
    ],
  },
  winners: [
    {
      category: "Rising Star",
      name: "Chhewang Dorjee",
      affiliation: "Dehradun",
      photo: awardChhewangDorjee,
      citation: "For his video Why Everybody Should Create Content.",
    },
    {
      category: "Audience Choice",
      name: "Tashi Chosgon",
      affiliation: "Ladakh",
      photo: awardTashiChosgon,
      citation: "Voted the community’s favourite, with 33% of all participant votes.",
    },
    {
      category: "Most Creative Video",
      name: "Tenzin Chime",
      affiliation: "Arunachal Pradesh",
      photo: awardTenzinChime,
      citation: "For a collaborative reel built on the message ‘Smile wherever possible, it is always possible.’",
    },
    {
      category: "Most Followers Gained",
      name: "Sonam Dolma",
      affiliation: "Spiti",
      photo: awardSonamDolma,
      citation: "For growing her following by over 16% in just eight days.",
    },
  ],
  closing: [
    {
      title: "Masterclass Recap",
      body: "A holistic review of the six-day masterclass, giving participants a chance to see how each session linked together and to raise any lingering questions before the closing ceremony.",
    },
    {
      title: "Certificate Distribution",
      body: "All participants received Masterclass Certificates from the coaches, and members of the organising team were honoured with Certificates of Acknowledgement.",
    },
    {
      title: "Closing Ceremony & Prayer Meet",
      body: "Dignitaries from Shechen Monastery, the Mahabodhi Society, and a Tibetan Member of Parliament joined the closing ceremony, followed by a prayer ceremony at the Mahabodhi Temple led by Palga Rinpoche and a group photo for the record.",
    },
    {
      title: "The Gala Dinner",
      body: "An evening of singing, dance, and poetry from participants, with performances from Ladakh Phuntsok and a Tara performance by Deepa Ji — a bittersweet, joyous close to the convention.",
    },
  ],
} as const;

export const VOICES = {
  eyebrow: "Community voices",
  title: "What creators took home",
  description:
    "Seven participants on the Bodh Gaya masterclass, in their own words.",
} as const;

/* Participant feedback collected after the 2026 masterclass. Each avatar
   is a square cut from the participant's convention photo, centred on
   their face, on a transparent ground. */
export const TESTIMONIALS = [
  {
    quote:
      "Last February, I attended the WeBuddhist Masterclass in Bodh Gaya organized by WeBuddhist. It was an inspiring experience where I learned about being a Digital Bodhisattva, the Art of Validation, and the positive use of social media. The passionate coaches made learning meaningful. I sincerely thank the entire team for this transformative journey.",
    name: "Siddharth Negi",
    role: "PhD Scholar",
    affiliation: "BHU, Varanasi",
    avatar: avatarSiddharthNegi,
  },
  {
    quote:
      "Attending the Bodh Gaya WeBuddhist Masterclass was deeply inspiring. I learned new approaches to Buddhist content creation and how digital media can be used skillfully to share the Dharma with wider audiences. Meeting fellow practitioners and creators was especially meaningful, and the experience strengthened my aspiration to serve the Dharma through creative work.",
    name: "Jamyang Chozang",
    role: "Buddhist Scholar",
    affiliation: "Dzongsar Institute, H.P.",
    avatar: avatarJamyangChozang,
  },
  {
    quote:
      "Attending the WeBuddhist Masterclass gave me a clear direction for sharing the Buddha Dharma through digital media. The program helped me improve my scriptwriting, learn how to use AI effectively, and develop essential content creation skills. Beyond the valuable learning experience, I made wonderful friends and created unforgettable memories that I will cherish for a lifetime.",
    name: "Sangit",
    role: "Director",
    affiliation: "Tour Marketing, Maharashtra",
    avatar: avatarSangit,
  },
  {
    quote:
      "The Masterclass was a truly enriching and inspiring experience. It provided valuable insights into Buddhist studies, digital content creation, and the effective communication of Buddhist teachings. I learned from experienced mentors and connect with participants from diverse backgrounds. The knowledge and friendships I gained through this Masterclass will continue to support me",
    name: "Sagar Gautam",
    role: "PhD Scholar",
    affiliation: "BHU, Varanasi",
    avatar: avatarSagarGautam,
  },
  {
    /* TODO: this quote arrived identical to Sangit’s above; replace once
       Tsewang Dorje’s own words are confirmed. */
    quote:
      "Attending the WeBuddhist Masterclass gave me a clear direction for sharing the Buddha Dharma through digital media. The program helped me improve my scriptwriting, learn how to use AI effectively, and develop essential content creation skills. Beyond the valuable learning experience, I made wonderful friends and created unforgettable memories that I will cherish for a lifetime.",
    name: "Tsewang Dorje",
    role: "Buddhist Scholar & Creator",
    affiliation: "Mindrolling Monastery, Dehradun",
    avatar: avatarTsewangDorje,
  },
  {
    quote:
      "I learned a great deal at the WeBuddhist Masterclass from the two talented coaches. The step-by-step approach and attention to detail in building a strong foundation for creating impactful content were very thoughtful and brilliant.The practical Q&As and quizzes shifted our focus from theory to execution. Hands-on learning was both necessary and fun",
    name: "Pallavi Deshmukh",
    role: "Dharma Practitioner, Creative Arts Therapy Practitioner, Buddhist Counselor",
    affiliation: null,
    avatar: avatarPallaviDeshmukh,
  },
  {
    quote:
      "The Masterclass was held at a place of deep significance for Buddhists, it was filled with learning, and inspiration. We explored approaches to content creation, storytelling, audience engagement, and the responsible use of AI to create meaningful content. The experience offered fresh perspectives, practical knowledge, and renewed motivation to share great vlaue through digital platforms.",
    name: "Sonam Dolma",
    role: "M.Sc Chemistry, Delhi University",
    affiliation: "Spiti",
    avatar: avatarSonamDolma,
  },
] as const;

export const COLLABORATORS = [
  { name: "Shechen Monastery", logo: collaboratorShechen, href: null },
  { name: "Khyentse Foundation", logo: collaboratorKhyentseFoundation, href: null },
  { name: "Indrajala", logo: collaboratorIndrajala, href: null },
  { name: "WeBuddhist", logo: collaboratorWebuddhist, href: "https://webuddhist.com" },
  { name: "Dharmaduta Services", logo: null, href: "https://dharmaduta.in/" },
] as const;
