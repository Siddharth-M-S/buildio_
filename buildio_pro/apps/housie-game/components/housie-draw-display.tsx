import { cn } from "@workspace/ui/lib/utils";

const drawAnimation =
  "motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:duration-200";

export function HousieCurrentNumber({
  number,
  animateDraw,
}: {
  number: number | undefined;
  animateDraw: boolean;
}) {
  return (
    <div className="flex h-36 w-36 items-center justify-center rounded-2xl bg-slate-900 font-mono text-7xl text-white">
      <span key={number} className={animateDraw ? drawAnimation : undefined}>
        {number ?? "--"}
      </span>
    </div>
  );
}

export function HousieNumberBoard({
  numbers,
  animateDraw,
}: {
  numbers: number[];
  animateDraw: boolean;
}) {
  const currentNumber = numbers.at(-1);

  return (
    <div className="mt-6 grid grid-cols-5 gap-2 text-center sm:grid-cols-10">
      {Array.from({ length: 100 }, (_, index) => {
        const number = index + 1;
        const isCurrent = number === currentNumber;

        return (
          <span
            key={number}
            aria-current={isCurrent || undefined}
            className={cn(
              "flex size-8 items-center justify-center rounded-md text-sm",
              numbers.includes(number)
                ? "bg-green-600 text-white"
                : "bg-slate-200 text-slate-700",
              isCurrent &&
                "ring-2 ring-foreground ring-offset-1 ring-offset-background",
              isCurrent && animateDraw && drawAnimation,
            )}
          >
            {number}
          </span>
        );
      })}
    </div>
  );
}
