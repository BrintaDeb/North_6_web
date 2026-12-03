import React, { useEffect, useRef, useState } from "react";

interface WaterGlassTiltPanelProps {
  children: React.ReactNode;
  variant?: "light" | "dark" | "emerald";
  maxTilt?: number;
  className?: string;
  innerClassName?: string;
  rippleIntensity?: "subtle" | "medium" | "strong";
  onClick?: () => void;
}

export const WaterGlassFilterDefs: React.FC = () => (
  <svg className="pointer-events-none fixed h-0 w-0 opacity-0" aria-hidden="true">
    <defs>
      <filter id="n6-water-refraction" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.016 0.024"
          numOctaves="2"
          seed="6"
          result="noise"
        >
          <animate
            attributeName="baseFrequency"
            dur="14s"
            values="0.014 0.022;0.021 0.029;0.014 0.022"
            repeatCount="indefinite"
          />
        </feTurbulence>
        <feDisplacementMap
          in="SourceGraphic"
          in2="noise"
          scale="8"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
    </defs>
  </svg>
);

export const WaterGlassTiltPanel: React.FC<WaterGlassTiltPanelProps> = ({
  children,
  variant = "light",
  maxTilt = 8,
  className = "",
  innerClassName = "",
  rippleIntensity = "medium",
  onClick,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const targetRef = useRef({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  const currentRef = useRef({ rx: 0, ry: 0, mx: 50, my: 50 });
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let running = true;
    const tick = () => {
      if (!running) return;
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.rx += (tgt.rx - cur.rx) * 0.12;
      cur.ry += (tgt.ry - cur.ry) * 0.12;
      cur.mx += (tgt.mx - cur.mx) * 0.16;
      cur.my += (tgt.my - cur.my) * 0.16;

      if (panelRef.current) {
        const scale = tgt.active ? 1.016 : 1;
        panelRef.current.style.transform = `perspective(1200px) rotateX(${cur.rx.toFixed(
          2
        )}deg) rotateY(${cur.ry.toFixed(2)}deg) scale3d(${scale}, ${scale}, 1)`;
        panelRef.current.style.setProperty("--mx", `${cur.mx.toFixed(1)}%`);
        panelRef.current.style.setProperty("--my", `${cur.my.toFixed(1)}%`);
      }

      if (
        tgt.active ||
        Math.abs(tgt.rx - cur.rx) > 0.02 ||
        Math.abs(tgt.ry - cur.ry) > 0.02
      ) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    const startLoop = () => {
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const el = panelRef.current;
    if (!el) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      targetRef.current = {
        rx: (0.5 - py) * (maxTilt * 2),
        ry: (px - 0.5) * (maxTilt * 2),
        mx: Math.min(100, Math.max(0, px * 100)),
        my: Math.min(100, Math.max(0, py * 100)),
        active: true,
      };
      setHovered(true);
      startLoop();
    };

    const handleLeave = () => {
      targetRef.current = { rx: 0, ry: 0, mx: 50, my: 50, active: false };
      setHovered(false);
      startLoop();
    };

    el.addEventListener("pointermove", handleMove);
    el.addEventListener("pointerleave", handleLeave);

    return () => {
      running = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      el.removeEventListener("pointermove", handleMove);
      el.removeEventListener("pointerleave", handleLeave);
    };
  }, [maxTilt]);

  const surfaceClass =
    variant === "dark"
      ? "water-glass-dark"
      : variant === "emerald"
      ? "water-glass-emerald"
      : "water-glass-light";

  const causticOpacity =
    rippleIntensity === "strong"
      ? hovered
        ? "opacity-85"
        : "opacity-40"
      : rippleIntensity === "subtle"
      ? hovered
        ? "opacity-50"
        : "opacity-15"
      : hovered
      ? "opacity-70"
      : "opacity-25";

  return (
    <div
      ref={panelRef}
      onClick={onClick}
      style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      className={`group relative overflow-hidden rounded-3xl transition-shadow duration-300 ${surfaceClass} ${className}`}
    >
      <div
        aria-hidden="true"
        style={{ filter: "url(#n6-water-refraction)" }}
        className={`pointer-events-none absolute -inset-3 rounded-[2rem] transition-opacity duration-500 ${causticOpacity}`}
      >
        <div
          className="water-caustic-layer h-full w-full rounded-[2rem]"
          style={{
            background:
              variant === "light"
                ? "radial-gradient(circle at 25% 20%, rgba(19,128,142,0.16), transparent 45%), radial-gradient(circle at 80% 80%, rgba(197,160,89,0.22), transparent 48%)"
                : "radial-gradient(circle at 22% 18%, rgba(248,244,234,0.2), transparent 45%), radial-gradient(circle at 82% 84%, rgba(19,128,142,0.25), transparent 48%)",
          }}
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: hovered ? 1 : 0.35,
          background:
            variant === "light"
              ? "radial-gradient(500px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.82), rgba(197,160,89,0.16) 36%, rgba(19,128,142,0.08) 54%, transparent 70%)"
              : "radial-gradient(520px circle at var(--mx, 50%) var(--my, 50%), rgba(248,244,234,0.26), rgba(197,160,89,0.14) 32%, rgba(19,128,142,0.18) 48%, transparent 70%)",
        }}
      />

      {/* Beveled Top & Bottom Rim Specular Lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/85 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-[#C5A059]/60 to-transparent"
      />

      <div
        className={`relative z-10 ${innerClassName}`}
        style={{ transform: "translateZ(18px)" }}
      >
        {children}
      </div>
    </div>
  );
};
