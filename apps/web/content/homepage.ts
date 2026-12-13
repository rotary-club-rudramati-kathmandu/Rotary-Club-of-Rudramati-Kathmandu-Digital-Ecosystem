/**
 * Homepage copy and sample content.
 *
 * Everything marked `placeholder: true` is illustrative sample content taken
 * from the approved wireframe. It must be replaced with verified club content
 * before launch. Nothing here is a factual claim about the club.
 */

export type AreaOfFocus = {
  name: string;
  description: string;
  icon: string;
  /** True when the icon is a labelled stand-in for an official Rotary asset. */
  iconIsPlaceholder?: boolean;
};

export type Project = {
  category: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  placeholder: true;
};

export type ClubEvent = {
  day: string;
  month: string;
  title: string;
  description: string;
  placeholder: true;
};

export type NewsStory = {
  category: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  featured?: boolean;
  placeholder: true;
};

export type LeadershipRole = {
  title: string;
  description: string;
};

export const site = {
  name: "Rotary Club of Rudramati Kathmandu",
  shortName: "Rotary Club of Rudramati",
  location: "Kathmandu, Nepal",
  description:
    "The Rotary Club of Rudramati Kathmandu brings neighbours, professionals and community leaders together through friendship and service.",
} as const;

export const navigation = [
  { label: "Home", href: "#top" },
  { label: "About", href: "#about" },
  { label: "Our Work", href: "#our-work" },
  { label: "Projects", href: "#projects" },
  { label: "Events", href: "#events" },
  { label: "News", href: "#news" },
  { label: "Contact", href: "#contact" },
] as const;

export const hero = {
  eyebrow: "People of Action",
  titleLead: "Creating positive change,",
  titleAccent: "together.",
  description:
    "Rooted in Kathmandu, we bring people together through friendship and service to make a lasting difference.",
  primaryCta: { label: "Discover Our Work", href: "#our-work" },
  secondaryCta: { label: "Get Involved", href: "#get-involved" },
  image: {
    src: "/images/hero-book-distribution.webp",
    alt: "Rotary volunteers and neighbours packing boxes of books and school supplies together in Kathmandu.",
    width: 1280,
    height: 960,
  },
} as const;

export const about = {
  eyebrow: "About the Club",
  title: ["Local roots.", "Shared purpose."],
  paragraphs: [
    "Rotary Club of Rudramati Kathmandu brings together neighbours, professionals and community leaders who believe service starts close to home.",
    "Guided by Service Above Self, we build friendships and work alongside local partners to meet community needs.",
  ],
  link: { label: "Get to know the club", href: "#leadership" },
} as const;

export const areasOfFocus: readonly AreaOfFocus[] = [
  {
    name: "Peacebuilding and Conflict Prevention",
    description: "Build understanding and help communities resolve conflict peacefully.",
    icon: "/icons/area-peace.svg",
  },
  {
    name: "Disease Prevention and Treatment",
    description: "Support prevention, screening and access to essential care.",
    icon: "/icons/area-disease.svg",
  },
  {
    name: "Water, Sanitation, and Hygiene",
    description: "Improve access to safe water, sanitation and hygiene.",
    icon: "/icons/area-water.svg",
  },
  {
    name: "Maternal and Child Health",
    description: "Help mothers and children access care that saves and improves lives.",
    icon: "/icons/area-maternal-child-placeholder.svg",
    iconIsPlaceholder: true,
  },
  {
    name: "Basic Education and Literacy",
    description: "Help learners build skills and stay in school.",
    icon: "/icons/area-education.svg",
  },
  {
    name: "Community Economic Development",
    description: "Expand opportunities for local livelihoods.",
    icon: "/icons/area-economy.svg",
  },
  {
    name: "Environment",
    description: "Care for the places and natural resources we share.",
    icon: "/icons/area-environment.svg",
  },
];

export const impact = {
  eyebrow: "Making an Impact",
  title: "Lasting change starts close to home.",
  paragraphs: [
    "A school needs learning materials. A neighborhood wants a cleaner riverbank. Service begins by asking what would help, then working together on what's possible.",
    "We listen first, work with local partners and look for ways to keep the work going.",
  ],
  link: { label: "Explore our projects", href: "#projects" },
  image: {
    src: "/images/impact-classroom-reading.webp",
    alt: "A teacher reading a picture book with four children around a table in a classroom.",
    width: 1200,
    height: 800,
  },
  caption: "Illustrative photography",
} as const;

export const projects = {
  eyebrow: "Featured Projects",
  title: "Service in action",
  note: "Illustrative project profiles for the club to confirm.",
  items: [
    {
      category: "Education",
      title: "Making room to learn",
      description:
        "Books and hands-on learning activities can help children build confidence in the classroom.",
      image: "/images/project-education.webp",
      imageAlt: "Children smiling while reading picture books together at a table.",
      placeholder: true,
    },
    {
      category: "Health",
      title: "Care closer to home",
      description:
        "Community health outreach can connect neighbors with screenings and practical guidance.",
      image: "/images/project-health.webp",
      imageAlt: "A health worker checking an older woman's blood pressure during a community visit.",
      placeholder: true,
    },
    {
      category: "Environment",
      title: "Caring for the Rudramati",
      description:
        "A cleaner river starts with neighbors working together to care for shared spaces.",
      image: "/images/project-environment.webp",
      imageAlt: "Volunteers collecting rubbish in bags along a riverside.",
      placeholder: true,
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  note: string;
  items: readonly Project[];
};

export const events = {
  eyebrow: "Upcoming Events",
  title: "See you there",
  note: "Example listings. Dates and venues are to be confirmed.",
  items: [
    {
      day: "23",
      month: "JAN",
      title: "Community service meetup",
      description: "Meet fellow volunteers and help plan a local service activity.",
      placeholder: true,
    },
    {
      day: "06",
      month: "FEB",
      title: "Club fellowship evening",
      description: "Get to know members and hear how to take part in the club.",
      placeholder: true,
    },
    {
      day: "20",
      month: "FEB",
      title: "Riverside volunteer day",
      description: "Spend a morning caring for shared spaces along the river.",
      placeholder: true,
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  note: string;
  items: readonly ClubEvent[];
};

export const news: {
  eyebrow: string;
  title: string;
  note: string;
  items: readonly NewsStory[];
} = {
  eyebrow: "Latest News",
  title: "From the club",
  note: "Sample stories for the club newsroom.",
  items: [
    {
      category: "Club life",
      title: "Friendship is where service begins",
      description:
        "How meeting neighbors with different skills and perspectives can lead to better local projects.",
      image: "/images/news-fellowship.webp",
      imageAlt: "Club members and guests laughing together around a table during a fellowship meeting.",
      featured: true,
      placeholder: true,
    },
    {
      category: "Volunteering",
      title: "Your first Rotary service day",
      description: "What to expect when you join a hands-on activity for the first time.",
      placeholder: true,
    },
    {
      category: "Partnerships",
      title: "Good projects start with listening",
      description: "Why the people closest to a challenge should help shape the response.",
      placeholder: true,
    },
  ],
};

export const leadership = {
  eyebrow: "Leadership",
  title: "Meet the leadership",
  note: "Meet the roles behind the club. Names and portraits can be added once confirmed.",
  items: [
    {
      title: "Club President",
      description: "Leads the club's service priorities and represents members in the community.",
    },
    {
      title: "Club Secretary",
      description: "Keeps members informed and supports the club's day-to-day work.",
    },
    {
      title: "Service Projects Chair",
      description: "Works with members and partners to plan and deliver service projects.",
    },
  ],
} as const satisfies {
  eyebrow: string;
  title: string;
  note: string;
  items: readonly LeadershipRole[];
};

export const getInvolved = {
  eyebrow: "Get Involved",
  title: "Find your place in Rotary.",
  description: "Volunteer, visit a meeting or partner with us on local service.",
  paths: [
    "Volunteer at a service project",
    "Partner with the club on a community initiative",
    "Support a club initiative",
    "Learn about Rotary membership",
  ],
  cta: { label: "Get Involved", href: "#contact" },
} as const;

export const footer = {
  explore: [
    { label: "About", href: "#about" },
    { label: "Our Work", href: "#our-work" },
    { label: "Projects", href: "#projects" },
    { label: "Events", href: "#events" },
    { label: "News", href: "#news" },
    { label: "Contact", href: "#contact" },
  ],
  contactNote:
    "Contact details, social links and the official club logo lockup will be added once supplied by the club.",
} as const;
