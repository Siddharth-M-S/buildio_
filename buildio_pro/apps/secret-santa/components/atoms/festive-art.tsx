import type { SVGProps } from "react";

export { TreeIllustration } from "./tree-illustration";

type ArtProps = SVGProps<SVGSVGElement>;

export function GiftIllustration(props: ArtProps) {
  return (
    <svg viewBox="0 0 120 112" fill="none" aria-hidden="true" {...props}>
      <ellipse cx="60" cy="103" rx="48" ry="6" fill="#214e3b" opacity=".1" />
      <path d="M19 43h81v55a5 5 0 0 1-5 5H24a5 5 0 0 1-5-5z" fill="#a93632" />
      <path d="M64 43h36v55a5 5 0 0 1-5 5H64z" fill="#872b2b" />
      <rect x="12" y="34" width="95" height="23" rx="4" fill="#c74f43" />
      <path d="M52 35h16v68H52z" fill="#e6c57c" />
      <path
        d="M60 34C23 36 25 5 41 10c10 3 16 15 19 24Zm0 0C98 36 95 5 80 10c-10 3-16 15-20 24Z"
        stroke="#e6c57c"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path d="m58 35-17 25 15-4 3 12 8-32" fill="#f5db9e" />
      <path
        d="M28 70h13m-13 9h8"
        stroke="#edb3a0"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="m103 10 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#cba354" />
    </svg>
  );
}

export function EnvelopeIllustration(props: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" {...props}>
      <ellipse cx="80" cy="110" rx="61" ry="6" fill="#214e3b" opacity=".1" />
      <rect x="14" y="24" width="132" height="81" rx="7" fill="#e7d7b5" />
      <path
        d="m17 101 53-42c6-5 14-5 20 0l53 42"
        fill="#f7f0df"
        stroke="#d9c69e"
        strokeWidth="2"
      />
      <path
        d="m15 27 57 44a13 13 0 0 0 16 0l57-44"
        fill="#fff8e8"
        stroke="#d9c69e"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="80" cy="73" r="15" fill="#a93632" />
      <circle cx="80" cy="73" r="11" stroke="#c95d4b" />
      <path d="m80 64 3 5 6 1-4 4 1 6-6-3-5 3 1-6-4-4 6-1Z" fill="#e6c57c" />
      <path
        d="m24 8 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm111-4 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"
        fill="#cba354"
      />
    </svg>
  );
}

export function Greenery(props: ArtProps) {
  return (
    <svg viewBox="0 0 180 100" fill="none" aria-hidden="true" {...props}>
      <path
        d="M9 85Q80 28 170 20"
        stroke="#3f7050"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4, 5].map((leaf) => (
        <g
          key={leaf}
          transform={`translate(${22 + leaf * 25} ${72 - leaf * 9}) rotate(${leaf * 5 - 14})`}
        >
          <path
            d="M0 0Q-12-17-6-37 16-20 0 0Z"
            fill={leaf % 2 ? "#3f7050" : "#214e3b"}
          />
          <path
            d="M0 0Q15-15 35-10 20 9 0 0Z"
            fill={leaf % 2 ? "#214e3b" : "#3f7050"}
          />
        </g>
      ))}
      <circle cx="72" cy="55" r="7" fill="#a93632" />
      <circle cx="84" cy="62" r="6" fill="#c74f43" />
      <circle cx="80" cy="45" r="6" fill="#c74f43" />
      <circle cx="70" cy="53" r="2" fill="#f7f0df" opacity=".6" />
    </svg>
  );
}
