import { UserRegistration } from "@workspace/game-ui/components/user-registration";

import {
  EnvelopeIllustration,
  GiftIllustration,
  Greenery,
  TreeIllustration,
} from "@/components/atoms/festive-art";

const steps = [
  {
    title: "Gather your group",
    description:
      "Make a room, send the invitation, and bring your favourite people together.",
    Art: EnvelopeIllustration,
  },
  {
    title: "Share your wishes",
    description:
      "A little inspiration goes a long way. Add gift ideas and explore everyone’s wishlists.",
    Art: GiftIllustration,
  },
  {
    title: "Draw a little magic",
    description:
      "Draw names, discover your private match, and make someone’s Christmas.",
    Art: TreeIllustration,
  },
];

export default function Home() {
  return (
    <div className="px-2 pb-8 md:px-8">
      <section className="relative isolate -mx-4 overflow-hidden bg-[var(--santa-cranberry)] text-[var(--santa-ivory)] md:-mx-12">
        <Greenery className="pointer-events-none absolute -right-10 -top-14 w-44 rotate-180 opacity-70 sm:w-64" />
        <div className="relative grid items-center gap-0 px-6 pt-9 pb-4 sm:px-10 sm:pt-12 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:px-16 lg:py-16">
          <div className="relative z-10 max-w-xl">
            <h1 className="font-[family-name:var(--santa-display)] text-[clamp(3rem,6vw,5.8rem)] leading-[0.98] tracking-[-0.045em] text-balance">
              Secret Santa
            </h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-balance sm:mt-6 sm:text-lg">
              Bring your favourite people together for a gift exchange with a
              little more wonder and a little less organising.
            </p>
            <UserRegistration
              animated
              delayMs={200}
              className="mt-6 w-full max-w-lg rounded-2xl border border-border bg-card p-4 text-left text-card-foreground shadow-lg sm:p-6"
            />
          </div>
          <div className="pointer-events-none relative mx-auto mt-2 w-full max-w-[19rem] lg:mt-0 lg:max-w-none">
            <TreeIllustration className="mx-auto h-56 w-full sm:h-72 lg:h-[29rem]" />

          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-3 bg-[radial-gradient(circle_at_50%_100%,var(--background)_7px,transparent_8px)] bg-[length:22px_14px]"
        />
      </section>

      <section
        aria-labelledby="how-it-works"
        className="px-2 py-12 sm:px-6 sm:py-16"
      >
        <div className="text-center">
          <h2
            id="how-it-works"
            className="mt-3 font-[family-name:var(--santa-display)] text-3xl tracking-tight sm:text-4xl"
          >
            How it works
          </h2>
        </div>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-6">
          {steps.map(({ title, description, Art }) => (
            <li key={title} className="relative text-center">
              <Art className="mx-auto h-32 w-40" />
              <h3 className="mt-2 font-[family-name:var(--santa-display)] text-2xl">
                {title}
              </h3>
              <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
