import React from "react";
import type { CuisineName, MenuItem } from "../../shared/types";

export interface CartSelection {
  item: MenuItem;
  variantLabel?: string;
  unitPrice: number;
  qty: number;
}

export const CUISINES_ORDER: CuisineName[] = [
  "Olive & Rosemary (European)",
  "Mehfil-E-Angaar (Tandoor)",
  "Noor-E-Zaiqa (Indian Heritage)",
  "Mandarin Court (Oriental)",
  "Artisanal Cafe & Tripura Heritage",
];

export function makeCartKey(itemId: string, variantLabel?: string): string {
  return variantLabel ? `${itemId}__${variantLabel}` : itemId;
}

export const DietaryPill: React.FC<{ dietary: MenuItem["dietary"] }> = ({ dietary }) => {
  const color =
    dietary === "Non-Veg"
      ? "border-[#8F5E00] text-[#8F5E00]"
      : "border-[#13808E] text-[#13808E]";
  const dot = dietary === "Non-Veg" ? "bg-[#8F5E00]" : "bg-[#13808E]";
  return (
    <span
      className={`font-clean inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${color}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {dietary}
    </span>
  );
};
