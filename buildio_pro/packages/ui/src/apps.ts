export type BuildioApp = {
  slug: string;
  name: string;
  url: string;
  emoji?: string;
  note?: string; // e.g. "Android", "source"
  description?: string;
};

export const BUILDIO_APPS: BuildioApp[] = [
  {
    slug: "web",
    name: "Buildio.pro",
    url: "https://buildio.pro",
    emoji: "🏗️",
    description: "Small tools, big fun — everything I ship lives here.",
  },
  {
    slug: "poker-planner",
    name: "Poker Planner",
    url: "https://poker-planner.buildio.pro",
    emoji: "🃏",
    description: "Realtime planning poker for agile teams",
  },
  {
    // Temporary URL, custom domain pending.
    slug: "housie-game",
    name: "Housie",
    url: "https://housie-picker.netlify.app",
    emoji: "🎱",
    description: "Tambola number caller for game night",
  },
  {
    slug: "secret-santa",
    name: "Secret Santa",
    url: "https://secret-santa.buildio.pro",
    emoji: "🎅",
    description: "Gift exchange rooms with wishlists",
  },
  {
    slug: "billezy",
    name: "Billezy",
    url: "https://billezy.buildio.pro",
    emoji: "💸",
    description: "Split bills with friends, fairly",
  },
  {
    slug: "meal-card-finder",
    name: "Meal Card Finder",
    url: "https://buildio-meal-card-finder.netlify.app",
    emoji: "🍽️",
    description: "Pluxee Meal Card directory",
  },
  {
    slug: "e2e-pms",
    name: "E2E PMS",
    url: "https://buildio-e2e-pms.netlify.app",
    emoji: "📋",
    description: "Sourcing demo for RFQs, suppliers and contracts",
  },
  {
    slug: "portfolio",
    name: "Portfolio",
    url: "https://varunteja007006.netlify.app",
    emoji: "🧑‍💻",
    description: "Varun Teja's portfolio",
  },
  {
    slug: "scribble",
    name: "Scribble",
    url: "https://scribble.buildio.pro",
    emoji: "🎨",
    description: "Draw and guess together in realtime",
  },
  {
    slug: "book",
    name: "Book",
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/book",
    emoji: "📖",
    note: "source",
    description: "Track your reading and capture notes",
  },
  {
    slug: "cortex-ai",
    name: "Cortex",
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/cortex-ai",
    emoji: "🧠",
    note: "source",
    description: "AI chat with your documents",
  },
  {
    slug: "expense-tracker",
    name: "Expense Tracker",
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/expense-tracker",
    emoji: "🧾",
    note: "source",
    description: "Expenses, budgets and insights",
  },
  {
    slug: "eggsy",
    name: "Eggsy",
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/eggsy",
    emoji: "🥚",
    note: "source",
    description: "Android kitchen companion app",
  },
];
