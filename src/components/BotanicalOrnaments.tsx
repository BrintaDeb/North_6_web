import React from "react";
import type { CuisineName } from "../../shared/types";

export const BotanicalSprigSVG: React.FC<{ className?: string }> = ({
  className = "h-32 w-32",
}) => (
  <svg
    viewBox="0 0 180 180"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M24 156C56 120 96 76 154 24"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M52 126C36 112 36 90 54 84C66 96 64 114 52 126Z"
      stroke="currentColor"
      strokeWidth="1.35"
    />
    <path
      d="M78 100C92 114 114 112 120 94C106 82 88 86 78 100Z"
      stroke="currentColor"
      strokeWidth="1.35"
    />
    <path
      d="M96 80C82 66 84 44 102 38C112 52 110 68 96 80Z"
      stroke="currentColor"
      strokeWidth="1.35"
    />
    <path
      d="M122 54C136 66 154 64 158 46C144 36 130 40 122 54Z"
      stroke="currentColor"
      strokeWidth="1.35"
    />
    <circle cx="158" cy="20" r="3" fill="currentColor" opacity="0.65" />
    <circle cx="138" cy="24" r="2" fill="currentColor" opacity="0.45" />
  </svg>
);

export const CornerFiligreeSVG: React.FC<{
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
}> = ({ className = "h-12 w-12", flipX = false, flipY = false }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    style={{
      transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
    }}
    className={className}
  >
    <path
      d="M4 58V14C4 8.477 8.477 4 14 4H58"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M11 46V16C11 13.239 13.239 11 16 11H46"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.65"
      strokeLinecap="round"
    />
    <path
      d="M16 16C22 16 25 19 25 25C19 25 16 22 16 16Z"
      fill="currentColor"
      fillOpacity="0.35"
    />
    <circle cx="52" cy="11" r="1.75" fill="currentColor" opacity="0.7" />
    <circle cx="11" cy="52" r="1.75" fill="currentColor" opacity="0.7" />
  </svg>
);

export const RotatingEstateSeal: React.FC<{
  className?: string;
  size?: number;
}> = ({ className = "", size = 112 }) => (
  <div
    className={`relative inline-flex items-center justify-center select-none ${className}`}
    style={{ width: size, height: size }}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 140 140"
      className="h-full w-full animate-[spin_28s_linear_infinite]"
    >
      <defs>
        <path
          id="n6-seal-ring"
          d="M 70, 70 m -48, 0 a 48,48 0 1,1 96,0 a 48,48 0 1,1 -96,0"
        />
      </defs>
      <circle
        cx="70"
        cy="70"
        r="64"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 4"
        strokeOpacity="0.55"
      />
      <circle
        cx="70"
        cy="70"
        r="34"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.45"
      />
      <text
        fill="currentColor"
        fontSize="8.8"
        fontWeight="700"
        letterSpacing="2.4"
        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
      >
        <textPath href="#n6-seal-ring" startOffset="0%">
          NORTH 6 · AKHAURA BORDER · AGARTALA · EST. ·
        </textPath>
      </text>
    </svg>

    <svg
      viewBox="0 0 40 40"
      className="pointer-events-none absolute h-7 w-7 text-current"
      fill="none"
    >
      <path
        d="M20 4L23.2 16.8L36 20L23.2 23.2L20 36L16.8 23.2L4 20L16.8 16.8L20 4Z"
        fill="currentColor"
        fillOpacity="0.88"
      />
      <circle cx="20" cy="20" r="2.6" fill="#1B3022" />
    </svg>
  </div>
);

export const CuisineEmblemSVG: React.FC<{
  cuisine: CuisineName;
  className?: string;
}> = ({ cuisine, className = "h-10 w-10" }) => {
  switch (cuisine) {
    case "Olive & Rosemary (European)":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path d="M10 38C18 30 28 20 38 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="18" cy="22" rx="4" ry="7" transform="rotate(-35 18 22)" stroke="currentColor" strokeWidth="1.4" />
          <ellipse cx="29" cy="28" rx="4" ry="7" transform="rotate(55 29 28)" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="25" cy="17" r="3" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "Mehfil-E-Angaar (Tandoor)":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M24 8C24 8 34 17 34 26C34 32.5 29.5 38 24 38C18.5 38 14 32.5 14 26C14 20 19 14 21 11C21 14 23 16 24 8Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M24 22C24 22 28.5 26 28.5 30C28.5 32.8 26.5 35 24 35C21.5 35 19.5 32.8 19.5 30C19.5 27 22 24.5 24 22Z"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <path d="M12 41H36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "Noor-E-Zaiqa (Indian Heritage)":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M11 39V25C11 19 16 14 24 9C32 14 37 19 37 25V39"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M17 39V27C17 22.5 20.5 19 24 16.5C27.5 19 31 22.5 31 27V39"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeOpacity="0.7"
          />
          <circle cx="24" cy="27" r="2.2" fill="currentColor" />
          <path d="M7 39H41" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "Mandarin Court (Oriental)":
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path d="M8 22C13 24 19 22 24 18C29 22 35 24 40 22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M11 31C15 33 20 31 24 28C28 31 33 33 37 31" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="24" cy="14" r="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M15 39H33" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case "Artisanal Cafe & Tripura Heritage":
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M12 20H32V29C32 34.5 27.5 39 22 39C16.5 39 12 34.5 12 29V20Z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M32 22H35.5C37.4 22 39 23.6 39 25.5C39 27.4 37.4 29 35.5 29H32"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M18 11C18 13.5 20 14 20 16.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M25 10C25 12.5 27 13 27 15.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
  }
};
