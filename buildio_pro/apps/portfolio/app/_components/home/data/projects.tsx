import legacyProjects from "./projects-legacy";

export const COMPLETED = "Completed";
export const INPROGRESS = "In Progress";

const projectData = [
  // Completed Projects
  {
    id: "project-buildio",
    project_title: `Buildio Pro`,
    project_subtitle: `A fully type-safe stack for building full stack applications`,
    project_badges: [
      "Next.js",
      "tRPC",
      "Drizzle ORM",
      "PostgreSQL",
      "Tailwind CSS",
      "TypeScript",
    ],
    project_description: [
      `Buildio Pro is a type-safe full stack application built with the T3 Stack. TypeScript-first architecture ensures frontend and backend stay in sync, making it an ideal stack for AI-driven development.`,
      `Leverages tRPC for end-to-end type safety, Drizzle ORM for type-safe database queries, and PostgreSQL for reliable data storage.`,
    ],
    project_github: "https://github.com/varunteja007006/buildio/tree/main/buildio_pro",
    project_link: "",
    toShow: true,
    projectStatus: COMPLETED,
  },
  {
    id: "project-vehicle",
    project_title: `Vehicle Management System`,
    project_subtitle: `Monorepo architecture with shared codebase across applications`,
    project_badges: [
      "Turborepo",
      "Next.js",
      "Node.js",
      "Shared Packages",
      "TypeScript",
    ],
    project_description: [
      `A full stack application built with a monorepo architecture using Turborepo, enabling code sharing between multiple applications.`,
      `Fully type-safe codebase that enables seamless sharing of types, utilities, and components across different apps — optimized for AI-assisted development workflows.`,
    ],
    project_github: "https://github.com/varunteja007006/vehicle-management",
    project_link: "",
    toShow: true,
    projectStatus: COMPLETED,
  },
  {
    id: "project-poker",
    project_title: `Poker Planner`,
    project_subtitle: `A simple, no-friction collaborative planning app`,
    project_badges: [
      "Next.js",
      "shadcn/ui",
      "Axios",
      "WebSocket",
      "PostgreSQL",
      "Tailwind CSS",
    ],
    project_description: [
      `Poker Planner is a hassle-free planning tool where users can create or join rooms without any signup or login process. Just hop in and start collaborating instantly.`,
      `A room host initiates the session, and participants can vote on tasks or estimates. Results are visualized with sleek bar graphs for clear insights.`,
      `Built with Next.js and shadcn/ui on the frontend for a fast and beautiful user experience. The backend combines HTTP and WebSocket protocols with PostgreSQL for real-time updates and reliable data storage.`,
    ],
    project_github: "https://github.com/varunteja007006/poker-planner",
    project_link: "https://poker-planner.buildio.pro/",
    // project_images: [pokerplanner, pokerplanner1],
    toShow: true,
    projectStatus: COMPLETED,
  },
  ...legacyProjects,

  // In Progress Projects
  {
    id: "project-open-templates",
    project_title: `Project Templates`,
    project_subtitle: `My experimental project 🔬 to dive deep into the next js and django frameworks. 
    To understand some core concepts like middleware, server actions, web sockets, etc...`,
    project_badges: [
      "Next JS",
      "Django",
      "Django Social Auth",
      "Django Rest Framework",
      "React Hook Form",
      "ShadCN - Tailwind CSS",
    ],
    project_description: [
      `Experimenting and learning django authorization and authentication`,
      `Implemented Social Authentication - Via Google, Also Refresh and Access Token implementation.`,
      `On the Frontend part next js and using middleware, server actions, etc....`,
      `Docker to spin up both frontend and backend.`,
    ],
    project_github: "https://github.com/varunteja007006/project-templates",
    project_link: "",
    toShow: false,
    projectStatus: INPROGRESS,
  },
].sort((a, b) => b.projectStatus.localeCompare(a.projectStatus));

export default projectData;
