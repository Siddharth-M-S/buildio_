import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";

const FLOATING_CARDS = [
  {
    value: "🎁",
    className: "left-[5%] top-[16%] hidden md:flex",
    size: "h-20 w-14 text-xl",
    style: {
      "--float-rotate": "-7deg",
      animationDuration: "8s",
    } as CSSProperties,
  },
  {
    value: "🎄",
    className: "right-[7%] top-[12%] hidden md:flex",
    size: "h-16 w-12 text-lg",
    style: {
      "--float-rotate": "9deg",
      animationDelay: "1.2s",
      animationDuration: "6.5s",
    } as CSSProperties,
  },
  {
    value: "❄️",
    className: "bottom-[22%] left-[10%] hidden lg:flex",
    size: "h-16 w-12 text-lg",
    style: {
      "--float-rotate": "5deg",
      animationDelay: "2.1s",
      animationDuration: "7.5s",
    } as CSSProperties,
  },
  {
    value: "🕯️",
    className: "bottom-[18%] right-[9%] hidden lg:flex",
    size: "h-20 w-14 text-xl",
    style: {
      "--float-rotate": "-11deg",
      animationDelay: "0.6s",
      animationDuration: "8.5s",
    } as CSSProperties,
  },
  {
    value: "🔔",
    className: "right-[16%] top-[42%] hidden xl:flex",
    size: "h-14 w-10 text-base",
    style: {
      "--float-rotate": "13deg",
      animationDelay: "1.7s",
      animationDuration: "6s",
    } as CSSProperties,
  },
  {
    value: "✨",
    className: "left-[15%] top-[48%] hidden xl:flex",
    size: "h-14 w-10 text-base",
    style: {
      "--float-rotate": "-5deg",
      animationDelay: "2.6s",
      animationDuration: "9s",
    } as CSSProperties,
  },
];

function FloatingCard({
  value,
  className,
  size,
  style,
}: Readonly<{
  value: string;
  className?: string;
  size: string;
  style?: CSSProperties;
}>) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn(
        "animate-float absolute z-0 items-center justify-center rounded-xl border border-primary/25 bg-card/90 font-bold text-primary/90 shadow-md shadow-primary/10 backdrop-blur-sm select-none",
        size,
        className,
      )}
    >
      {value}
    </div>
  );
}

export const metadata: Metadata = {
  alternates: { canonical: "https://secret-santa.buildio.pro" },
};

export default function Home() {
  return (
    <div className="sm:min-h-[calc(100svh-18rem)] relative isolate flex min-h-[calc(100svh-3rem)] flex-col items-center justify-center overflow-hidden">
      {/* Decorative background */}
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute inset-0 -z-10"
      >
        {FLOATING_CARDS.map((card) => (
          <FloatingCard key={card.value} {...card} />
        ))}
      </div>

      <div className="flex w-full flex-col items-center gap-7 px-4 text-center">
        <div className="flex flex-col items-center gap-5">
          <h1
            style={{ animationDelay: "100ms" }}
            className="animate-rise bg-linear-to-r from-primary from-35% via-primary/80 via-70% to-primary/50 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl lg:text-6xl"
          >
            Secret Santa, made simple.
          </h1>
          <p
            style={{ animationDelay: "200ms" }}
            className="animate-rise max-w-xl text-balance text-base text-muted-foreground sm:text-lg"
          >
            Organize a gift exchange in one shared room. Invite your group,
            collect wishlists, then draw names at a time that works for you.
          </p>
        </div>

        <div className="max-w-2xl space-y-4 text-sm text-muted-foreground">
          <p>
            Create a room and invite participants with its room link. Everyone
            can add wishlist ideas, see the group&apos;s wishlists, and get a
            private match after the host runs the random draw. Private Santa
            chats let participants exchange messages without revealing who they
            are. Hosts can also schedule the draw to run automatically.
          </p>
          <p>
            This information page is available without an account. Guest access
            or Google sign-in is only needed to create or join a room.
          </p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href="/rooms" />}
          >
            Create or join a room
          </Button>
          <nav
            aria-label="Legal and support"
            className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm"
          >
            <Link
              className="font-medium text-foreground underline underline-offset-4"
              href="/privacy-policy"
            >
              Privacy policy
            </Link>
            <Link
              className="font-medium text-foreground underline underline-offset-4"
              href="/terms-and-conditions"
            >
              Terms and conditions
            </Link>
            <a
              className="underline underline-offset-4"
              href="mailto:varunteja007006@gmail.com"
            >
              Contact support
            </a>
          </nav>
        </div>
      </div>
    </div>
  );
}
