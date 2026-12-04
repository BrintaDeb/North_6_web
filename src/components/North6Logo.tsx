import React from "react";

interface North6LogoProps {
  variant?: "brand" | "cream" | "gold" | "light" | "forest";
  size?: "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
}

const sizeMap = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

export const North6Logo: React.FC<North6LogoProps> = ({
  variant = "brand",
  size = "md",
  showWordmark = true,
  subtitle = "AGARTALA",
  className = "",
}) => {
  const primaryFill =
    variant === "cream" || variant === "light"
      ? "#F8F4EA"
      : variant === "gold"
      ? "#C5A059"
      : variant === "forest"
      ? "#1B3022"
      : "#13808E";

  const accentFill = "#C5A059";

  const wordmarkColor =
    variant === "cream" || variant === "light" || variant === "gold"
      ? "text-[#F8F4EA]"
      : "text-[#1B3022]";

  const subtitleColor =
    variant === "cream" || variant === "light" || variant === "gold"
      ? "text-[#C5A059]"
      : "text-[#13808E]";

  return (
    <div className={`inline-flex shrink-0 items-center gap-2 select-none sm:gap-3 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 320 300"
        fill="none"
        role="img"
        aria-label="NORTH 6 Monogram"
        className={`${sizeMap[size]} shrink-0 transition-transform duration-300 group-hover:scale-105`}
      >
        <path d="M146 38H198L146 118V38Z" fill={accentFill} />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M40 48H76L144 148L214 38H270L184 174C174 190 176 212 193 221C211 230 234 221 241 201C248 181 236 160 216 156L206 154L232 114C274 123 298 164 287 208C275 256 223 278 175 258C152 248 134 230 119 208L82 152V252H40V48Z"
          fill={primaryFill}
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col whitespace-nowrap leading-none">
          <span
            className={`font-royal text-xl font-bold tracking-[0.04em] sm:text-2xl sm:tracking-[0.06em] ${wordmarkColor}`}
          >
            NORTH 6
          </span>
          {subtitle && (
            <span
              className={`font-clean mt-0.5 text-[8px] font-semibold uppercase tracking-[0.14em] sm:text-[9.5px] sm:tracking-[0.22em] ${subtitleColor}`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
