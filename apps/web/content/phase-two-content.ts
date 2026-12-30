import research from "../../../docs/phase-2-research/content.json";

export const clubContent = research;

export const site = {
  name: research.club.name,
  shortName: research.club.shortName,
  location: research.club.location,
  description:
    "Learn about Rotary Club of Rudramati Kathmandu, its service projects, leadership and public meeting information.",
} as const;

export const navigation = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Leadership", href: "/leadership" },
  { label: "Areas of Focus", href: "/areas-of-focus" },
  { label: "Projects", href: "/projects" },
  { label: "Events", href: "/events" },
  { label: "News", href: "/news" },
  { label: "Announcements", href: "/announcements" },
  { label: "Membership", href: "/membership" },
  { label: "Contact", href: "/contact" },
] as const;

const projectBySlug = (slug: string) =>
  research.projects.find((project) => project.slug === slug)!;

export const hero = {
  eyebrow: "Rotary Club of Rudramati Kathmandu",
  titleLead: "Service starts",
  titleAccent: "close to home.",
  description:
    "People from different backgrounds working together to make a positive difference in their community and beyond.",
  primaryCta: { label: "Explore our projects", href: "/projects" },
  secondaryCta: { label: "Get in touch", href: "/contact" },
  image: {
    src: projectBySlug("bhotekoshi-flood-relief").image!,
    alt: projectBySlug("bhotekoshi-flood-relief").imageAlt!,
  },
} as const;

export const about = {
  eyebrow: "About the Club",
  title: ["Local roots.", "Shared purpose."],
  paragraphs: research.club.introduction,
  link: { label: "Learn about the club", href: "/about" },
} as const;

export const areasOfFocus = research.areasOfFocus;

export const impact = {
  eyebrow: "Service in Action",
  title: "Service Above Self",
  paragraphs: [
    "Working together to create meaningful change and stronger communities.",
    projectBySlug("library-training").summary,
    "The club's report names an international Rotary partner and local supporters. See the full source record for the details.",
  ],
  link: { label: "Read the project report", href: "/projects/library-training" },
  image: {
    src: "/images/community/service-above-self.webp",
    alt: "An elderly woman carrying supplies alongside a Rotary-branded bucket.",
  },
} as const;

export const projects = {
  eyebrow: "Club Projects",
  title: "Service in action",
  note: "Published projects and reported activities from the club's public service register.",
  items: research.projects
    .filter((project) => project.image)
    .slice(0, 3)
    .map((project) => ({
      slug: project.slug,
      category: project.category,
      title: project.title,
      description: project.summary,
      image: project.image!,
      imageAlt: project.imageAlt!,
      date: project.date,
    })),
  story: {
    eyebrow: "Community Service",
    title: "Making a Difference Through Service",
    link: { label: "Explore our projects", href: "/projects" },
    image: {
      src: "/images/community/relief-supplies-bridge.webp",
      alt: "A person carrying relief supplies across a suspension bridge.",
    },
  },
} as const;

export const events = {
  eyebrow: "Events & Activities",
  title: "Club activities",
  note: "There are no upcoming events in the club's public calendar. These recent activities have verified dates in official project reports.",
  items: research.projects.slice(0, 3).map((project) => ({
    slug: project.slug,
    title: project.title,
    date: project.date,
    description: project.summary,
    href: `/events/${project.slug}`,
  })),
} as const;

export const news = {
  eyebrow: "News & Updates",
  title: "Project updates",
  note: research.news.note,
  items: research.projects
    .slice()
    .sort((a, b) => b.publishedDateIso.localeCompare(a.publishedDateIso))
    .slice(0, 3)
    .map((project, index) => ({
      slug: project.slug,
      category: "Project update",
      title: project.title,
      description: project.summary,
      image: project.image ?? undefined,
      imageAlt: project.imageAlt ?? undefined,
      publishedDate: project.publishedDate,
      featured: index === 0,
    })),
} as const;

export const leadership = {
  eyebrow: "Leadership",
  title: "Meet the board",
  note: `The official club site lists this board for the ${research.leadership.term} Rotary year.`,
  items: research.leadership.executive.slice(0, 3).map((person) => ({
    title: person.name,
    role: person.role,
    image: person.image,
  })),
} as const;

export const getInvolved = {
  title: "Find out how to take part.",
  description:
    "Ask the club about visiting a meeting, learning about membership or supporting its community service.",
  paths: [
    "Ask about visiting a club meeting",
    "Learn about membership",
    "Explore published service projects",
    "Contact the club directly",
  ],
  cta: { label: "Contact the club", href: "/membership" },
} as const;

export const footer = {
  explore: [
    { label: "About", href: "/about" },
    { label: "Leadership", href: "/leadership" },
    { label: "Areas of Focus", href: "/areas-of-focus" },
    { label: "Projects", href: "/projects" },
    { label: "Events", href: "/events" },
    { label: "News", href: "/news" },
    { label: "Announcements", href: "/announcements" },
    { label: "Membership", href: "/membership" },
    { label: "Contact", href: "/contact" },
  ],
  contactNote: `${research.club.meeting.venue}, ${research.club.meeting.locality}. ${research.club.meeting.day} at ${research.club.meeting.time}.`,
} as const;
