import React from "react";

export const RoyalCrestDivider: React.FC<{
  color?: string;
  className?: string;
}> = ({ color = "#C5A059", className = "" }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <div className="h-px w-14 bg-gradient-to-r from-transparent to-current opacity-60" style={{ color }} />
    <svg width="42" height="18" viewBox="0 0 42 18" fill="none">
      <path
        d="M21 1L25 7L32 9L25 11L21 17L17 11L10 9L17 7L21 1Z"
        stroke={color}
        strokeWidth="1.2"
        fill={color}
        fillOpacity="0.22"
      />
      <circle cx="5" cy="9" r="2" fill={color} />
      <circle cx="37" cy="9" r="2" fill={color} />
    </svg>
    <div className="h-px w-14 bg-gradient-to-l from-transparent to-current opacity-60" style={{ color }} />
  </div>
);

export const RoyalCornerFiligree: React.FC<{
  position: "tl" | "tr" | "bl" | "br";
  color?: string;
}> = ({ position, color = "#C5A059" }) => {
  const rot =
    position === "tl"
      ? ""
      : position === "tr"
      ? "rotate-90"
      : position === "br"
      ? "rotate-180"
      : "-rotate-90";
  const posClass =
    position === "tl"
      ? "top-2.5 left-2.5"
      : position === "tr"
      ? "top-2.5 right-2.5"
      : position === "br"
      ? "bottom-2.5 right-2.5"
      : "bottom-2.5 left-2.5";

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute h-7 w-7 opacity-75 ${posClass} ${rot}`}
      viewBox="0 0 32 32"
      fill="none"
    >
      <path d="M2 22V6C2 3.8 3.8 2 6 2H22" stroke={color} strokeWidth="1.5" />
      <path d="M7 16V9C7 7.9 7.9 7 9 7H16" stroke={color} strokeWidth="1" strokeOpacity="0.7" />
      <circle cx="4.5" cy="4.5" r="1.8" fill={color} />
    </svg>
  );
};
