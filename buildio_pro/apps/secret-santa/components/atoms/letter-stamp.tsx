export function LetterStamp() {
  return (
    <svg
      aria-hidden="true"
      className="letter-stamp"
      fill="none"
      viewBox="0 0 20 20"
      focusable="false"
    >
      <rect
        x="1.5"
        y="1.5"
        width="17"
        height="17"
        rx="3"
        stroke="currentColor"
        strokeDasharray="2 1.5"
      />
      <path
        d="m10 4.5 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5 1.5-4Z"
        fill="currentColor"
      />
    </svg>
  );
}
