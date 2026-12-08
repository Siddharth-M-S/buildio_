import billezyIcon from "./app-icons/billezy.png";
import bookIcon from "./app-icons/book.png";
import cortexIcon from "./app-icons/cortex-ai.png";
import e2ePmsIcon from "./app-icons/e2e-pms.png";
import eggsyIcon from "./app-icons/eggsy.png";
import expenseTrackerIcon from "./app-icons/expense-tracker.png";
import housieIcon from "./app-icons/housie-game.png";
import mealCardFinderIcon from "./app-icons/meal-card-finder.png";
import pokerPlannerIcon from "./app-icons/poker-planner.png";
import portfolioIcon from "./app-icons/portfolio.png";
import scribbleIcon from "./app-icons/scribble.png";
import secretSantaIcon from "./app-icons/secret-santa.png";
import webIcon from "./app-icons/web.png";

export type BuildioApp = {
  slug: string;
  name: string;
  url: `https://${string}`;
  icon?: typeof webIcon;
  note?: string; // e.g. "Android", "source"
  description?: string;
};

export const BUILDIO_APPS: BuildioApp[] = [
  {
    slug: "web",
    name: "Buildio.pro",
    url: "https://buildio.pro",
    icon: webIcon,
    description: "Small tools, big fun — everything I ship lives here.",
  },
  {
    slug: "poker-planner",
    name: "Poker Planner",
    url: "https://poker-planner.buildio.pro",
    icon: pokerPlannerIcon,
    description: "Realtime planning poker for agile teams",
  },
  {
    // Temporary URL, custom domain pending.
    slug: "housie-game",
    icon: housieIcon,
    name: "Housie",
    url: "https://housie-picker.netlify.app",
    description: "Tambola number caller for game night",
  },
  {
    slug: "secret-santa",
    icon: secretSantaIcon,
    name: "Secret Santa",
    url: "https://secret-santa.buildio.pro",
    description: "Gift exchange rooms with wishlists",
  },
  {
    slug: "billezy",
    name: "Billezy",
    url: "https://billezy.buildio.pro",
    icon: billezyIcon,
    description: "Split bills with friends, fairly",
  },
  {
    slug: "meal-card-finder",
    name: "Meal Card Finder",
    url: "https://buildio-meal-card-finder.netlify.app",
    icon: mealCardFinderIcon,
    description: "Pluxee Meal Card directory",
  },
  {
    slug: "e2e-pms",
    name: "E2E PMS",
    url: "https://buildio-e2e-pms.netlify.app",
    icon: e2ePmsIcon,
    description: "Sourcing demo for RFQs, suppliers and contracts",
  },
  {
    slug: "portfolio",
    name: "Portfolio",
    url: "https://varunteja007006.netlify.app",
    icon: portfolioIcon,
    description: "Varun Teja's portfolio",
  },
  {
    slug: "scribble",
    icon: scribbleIcon,
    name: "Scribble",
    url: "https://scribble.buildio.pro",
    description: "Draw and guess together in realtime",
  },
  {
    slug: "book",
    name: "Book",
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/book",
    icon: bookIcon,
    note: "source",
    description: "Track your reading and capture notes",
  },
  {
    slug: "cortex-ai",
    name: "Cortex",
    icon: cortexIcon,
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/cortex-ai",
    note: "source",
    description: "AI chat with your documents",
  },
  {
    slug: "expense-tracker",
    name: "Expense Tracker",
    icon: expenseTrackerIcon,
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/expense-tracker",
    note: "source",
    description: "Expenses, budgets and insights",
  },
  {
    slug: "eggsy",
    name: "Eggsy",
    icon: eggsyIcon,
    url: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro/apps/eggsy",
    note: "source",
    description: "Android kitchen companion app",
  },
];
