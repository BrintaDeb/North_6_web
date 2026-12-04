import React, { useEffect, useRef, useState } from "react";
import { CalendarCheck2, Flame, MessageCircle, Plus, X } from "lucide-react";
import type { MenuItem } from "../../shared/types";
import { formatINR } from "../lib/api";
import { DietaryPill } from "../lib/menuHelpers";

interface DishDetailModalProps {
  dish: MenuItem | null;
  onClose: () => void;
  onAddToTableOrder: (dish: MenuItem, variantLabel?: string, unitPrice?: number) => void;
  onAddToBanquet: (dish: MenuItem) => void;
}

export const DishDetailModal: React.FC<DishDetailModalProps> = ({
  dish,
  onClose,
  onAddToTableOrder,
  onAddToBanquet,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedSauce, setSelectedSauce] = useState("");
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedVariantIdx(0);
    setSelectedSauce(dish?.sauceChoices?.[0] || "");
    setAddedFeedback(false);
    const d = dialogRef.current;
    if (!d) return;
    if (dish && !d.open) d.showModal();
    else if (!dish && d.open) d.close();
  }, [dish]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d || "closedBy" in HTMLDialogElement.prototype) return;
    const onClick = (e: MouseEvent) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        onClose();
      }
    };
    d.addEventListener("click", onClick);
    return () => d.removeEventListener("click", onClick);
  }, [onClose]);

  if (!dish) {
    return <dialog ref={dialogRef} aria-hidden="true" className="hidden" />;
  }

  const hasVariants = dish.variants && dish.variants.length > 0;
  const activeVariant = hasVariants ? dish.variants![selectedVariantIdx] || dish.variants![0] : undefined;
  const activeSauce = dish.sauceChoices?.length ? selectedSauce || dish.sauceChoices[0] : undefined;

  const variantLabel = activeVariant
    ? activeSauce
      ? `${activeVariant.label} · ${activeSauce}`
      : activeVariant.label
    : activeSauce;

  const activePrice = activeVariant ? activeVariant.price : dish.price;
  const activeDietary = activeVariant?.dietary || dish.dietary;

  const handleOrder = () => {
    onAddToTableOrder(dish, variantLabel, activePrice);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="dish-detail-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-1.25rem)] max-w-xl overflow-hidden rounded-3xl border border-[#C5A059]/60 bg-[#F8F4EA] p-0 text-[#1B3022] shadow-2xl sm:w-full"
    >
      <div className="relative h-56 w-full overflow-hidden bg-[#1B3022]">
        <img src={dish.image} alt={dish.name} className="h-full w-full object-cover" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dish details"
          className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#C5A059]/50 bg-[#1B3022]/85 text-[#F8F4EA] backdrop-blur-md transition-colors hover:bg-[#13808E]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1B3022] via-[#1B3022]/90 to-transparent px-6 pt-10 pb-4 text-[#F8F4EA]">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C5A059]">
            {dish.cuisine} · {dish.category}
          </div>
          <h1 id="dish-detail-title" className="mt-1 font-royal text-3xl text-[#F8F4EA] sm:text-4xl">
            {dish.name}
          </h1>
        </div>
      </div>

      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1B3022]/15 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <DietaryPill dietary={activeDietary} />
            {dish.spicyLevel && dish.spicyLevel > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#8F5E00] bg-[#8F5E00]/10 px-2.5 py-0.5 text-xs font-bold text-[#8F5E00]">
                <Flame className="h-3.5 w-3.5" />
                {dish.spicyLevel === 2 ? "Fiery" : "Medium Spice"}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[#13808E]/30 bg-[#EFE8D8] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B3022]">
                Mild Spice
              </span>
            )}
            {dish.dealLabel && (
              <span className="inline-flex items-center rounded-full bg-[#C5A059] px-2.5 py-0.5 text-[11px] font-bold text-[#1B3022]">
                {dish.dealLabel}
              </span>
            )}
          </div>

          <div className="text-right">
            <div className="font-royal text-3xl font-bold text-[#13808E]">
              {formatINR(activePrice)}
            </div>
            {dish.availableBanquet && (
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B3022]/75">
                Banquet: {formatINR(dish.banquetPricePerPlate)}/plate
              </div>
            )}
          </div>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[#1B3022]/90">
          {dish.description}
        </p>

        <div className="mt-4 rounded-2xl border border-[#C5A059]/40 bg-[#EFE8D8] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8F5E00]">
            Ingredients &amp; Allergen Information
          </div>
          <div className="mt-1 text-sm font-medium text-[#1B3022]">{dish.ingredients}</div>
          {dish.allergens && dish.allergens.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {dish.allergens.map((al) => (
                <span
                  key={al}
                  className="font-clean rounded-full border border-[#1B3022]/20 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#1B3022]"
                >
                  Allergen: {al}
                </span>
              ))}
            </div>
          )}
        </div>

        {(hasVariants || dish.sauceChoices?.length) && (
          <div className="mt-5 space-y-3">
            {hasVariants && (
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#13808E]">
                  Select Portion / Style
                </div>
                <div className="flex flex-wrap gap-2">
                  {dish.variants!.map((v, idx) => (
                    <button
                      key={v.label}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                        selectedVariantIdx === idx
                          ? "border-[#13808E] bg-[#13808E] text-[#F8F4EA]"
                          : "border-[#1B3022]/20 bg-white text-[#1B3022]"
                      }`}
                    >
                      {v.label} · {formatINR(v.price)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {dish.sauceChoices && dish.sauceChoices.length > 0 && (
              <div>
                <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#13808E]">
                  Select Signature Wok Sauce
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {dish.sauceChoices.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSauce(s)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider ${
                        activeSauce === s
                          ? "border-[#1B3022] bg-[#1B3022] text-[#C5A059]"
                          : "border-[#1B3022]/20 bg-white text-[#1B3022]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3 border-t border-[#1B3022]/15 pt-5">
          {dish.availableRestaurant && (
            <button type="button" onClick={handleOrder} className="c-btn flex-1">
              {addedFeedback ? (
                <>
                  <MessageCircle className="h-4 w-4" />
                  Added to Table Tray
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add to Order · {formatINR(activePrice)}
                </>
              )}
            </button>
          )}

          {dish.availableBanquet && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddToBanquet(dish);
              }}
              className="c-btn c-btn-outlined"
            >
              <CalendarCheck2 className="h-4 w-4" />
              Add to Banquet
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
};
