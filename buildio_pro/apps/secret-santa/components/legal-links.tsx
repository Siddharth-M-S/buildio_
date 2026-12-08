import Link from "next/link";

export function LegalLinks() {
  return (
    <nav
      aria-label="Legal"
      className="mb-5 flex flex-wrap justify-center gap-x-6 gap-y-2 px-4 text-sm text-muted-foreground"
    >
      <Link
        className="underline underline-offset-4 hover:text-foreground"
        href="/privacy-policy"
      >
        Privacy policy
      </Link>
      <Link
        className="underline underline-offset-4 hover:text-foreground"
        href="/terms-and-conditions"
      >
        Terms and conditions
      </Link>
    </nav>
  );
}
