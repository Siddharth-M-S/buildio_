import type { SVGProps } from "react";

const ornaments = [
  [203, 107, "#e6c57c"],
  [180, 145, "#c74f43"],
  [237, 155, "#f7f0df"],
  [150, 205, "#e6c57c"],
  [215, 218, "#c74f43"],
  [258, 206, "#e6c57c"],
  [130, 266, "#c74f43"],
  [183, 283, "#f7f0df"],
  [248, 269, "#c74f43"],
  [287, 286, "#e6c57c"],
  [209, 323, "#e6c57c"],
] as const;

export function TreeIllustration(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 420 430" fill="none" aria-hidden="true" {...props}>
      <circle cx="212" cy="213" r="164" fill="#e6c57c" opacity=".08" />
      <circle
        cx="212"
        cy="213"
        r="144"
        stroke="#e6c57c"
        strokeDasharray="2 12"
        opacity=".3"
      />
      <ellipse cx="211" cy="394" rx="157" ry="14" fill="#411f24" opacity=".2" />
      <path d="M193 320h36v66h-36z" fill="#805438" />
      <path
        d="M210 157c-23 63-62 134-117 180 40 18 74 11 117 20 43-9 77-2 117-20-55-46-94-117-117-180Z"
        fill="#214e3b"
      />
      <path
        d="M210 157c3 77 23 132 57 189 22-1 40-2 60-9-55-46-94-117-117-180Z"
        fill="#193d32"
      />
      <path
        d="M210 107c-20 50-49 105-93 151 30 13 60 13 93 20 33-7 63-7 93-20-44-46-73-101-93-151Z"
        fill="#326a48"
      />
      <path
        d="M210 107c0 73 20 113 45 161 17-2 33-5 48-10-44-46-73-101-93-151Z"
        fill="#28593f"
      />
      <path
        d="M210 65c-13 33-33 74-64 113 23 10 43 8 64 16 21-8 41-6 64-16-31-39-51-80-64-113Z"
        fill="#457c52"
      />
      <path
        d="M210 65c0 53 14 83 29 121 12-2 23-4 35-8-31-39-51-80-64-113Z"
        fill="#326a48"
      />
      <path
        d="M165 160q47 35 97 1m-125 78q72 44 144 1m-168 82q93 42 187-4"
        stroke="#e6c57c"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 7"
      />
      <path
        d="m210 28 10 22 24 3-18 17 5 24-21-12-21 12 5-24-18-17 24-3Z"
        fill="#e6c57c"
      />
      <path d="m210 28 1 34 20 32-5-24 18-17-24-3Z" fill="#cba354" />
      {ornaments.map(([cx, cy, color]) => (
        <g key={`${cx}-${cy}`}>
          <path d={`M${cx} ${cy - 13}v7`} stroke="#d8bd83" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="8" fill={color} />
          <circle cx={cx - 2} cy={cy - 3} r="2" fill="#fff8e8" opacity=".7" />
        </g>
      ))}
      <path
        d="m60 115 3 9 9 3-9 3-3 9-3-9-9-3 9-3Zm285 68 3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM321 73l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"
        fill="#e6c57c"
      />
      <circle cx="93" cy="227" r="3" fill="#fff8e8" opacity=".6" />
      <circle cx="302" cy="134" r="3" fill="#fff8e8" opacity=".6" />
      <circle cx="337" cy="279" r="3" fill="#fff8e8" opacity=".6" />
      <g transform="rotate(-6 104 359)">
        <rect x="58" y="335" width="91" height="58" rx="4" fill="#c74f43" />
        <rect x="53" y="328" width="101" height="20" rx="3" fill="#dd7760" />
        <path d="M94 328h15v65H94z" fill="#e6c57c" />
        <path
          d="M102 327c-35 0-27-33-12-20 7 6 12 20 12 20Zm0 0c36 0 28-33 13-20-8 6-13 20-13 20Z"
          stroke="#e6c57c"
          strokeWidth="5"
        />
      </g>
      <g transform="rotate(5 295 362)">
        <rect x="257" y="328" width="75" height="67" rx="4" fill="#f7f0df" />
        <path
          d="m263 330 6 65m16-65 6 65m16-65 6 65m15-65 4 46"
          stroke="#e4d6b8"
          strokeWidth="5"
        />
        <rect x="252" y="321" width="85" height="18" rx="3" fill="#fff8e8" />
        <path d="M287 321h14v74h-14z" fill="#c74f43" />
        <path
          d="M294 321c-30 0-28-28-13-19 7 4 13 19 13 19Zm0 0c30 0 28-28 13-19-7 4-13 19-13 19Z"
          stroke="#c74f43"
          strokeWidth="5"
        />
      </g>
      <rect x="159" y="362" width="87" height="36" rx="4" fill="#e6c57c" />
      <rect x="155" y="356" width="95" height="12" rx="3" fill="#f5db9e" />
      <path d="M196 356h13v42h-13z" fill="#a93632" />
      <path
        d="M202 356c-24 0-22-24-11-15 6 4 11 15 11 15Zm0 0c25 0 22-24 11-15-6 4-11 15-11 15Z"
        stroke="#a93632"
        strokeWidth="4"
      />
    </svg>
  );
}
