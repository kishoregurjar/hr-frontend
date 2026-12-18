"use client";

export function getPricingGridClasses(count, extraClasses = "") {
  let layoutClasses = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 items-stretch";
  if (count <= 1) {
    layoutClasses = "grid grid-cols-1 max-w-sm mx-auto w-full items-stretch";
  } else if (count === 2) {
    layoutClasses = "grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto w-full items-stretch";
  } else if (count === 3) {
    layoutClasses = "grid grid-cols-1 md:grid-cols-3 max-w-5xl mx-auto w-full items-stretch";
  } else if (count === 4) {
    layoutClasses = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 w-full items-stretch";
  } else if (count === 5) {
    layoutClasses = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 w-full items-stretch";
  } else if (count === 6) {
    layoutClasses = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full items-stretch";
  }
  return extraClasses ? `${layoutClasses} ${extraClasses}` : layoutClasses;
}

export default function PlanPromoDetails({
  applicableOffer,
  discountAmt,
  discountBadgeText,
  className = "mt-1.5",
}) {
  if (!applicableOffer || !(discountAmt > 0)) {
    return null;
  }

  const displayTitle =
    (typeof applicableOffer.name === "string" && applicableOffer.name.trim()) ||
    `${applicableOffer.code} • ${discountBadgeText}`;
  const promoDescription =
    typeof applicableOffer.publicDescription === "string"
      ? applicableOffer.publicDescription.trim()
      : "";

  return (
    <div className={`${className} space-y-1`}>
      <div className="flex items-center">
        <div
          className="bg-rose-50 border border-rose-200/90 text-rose-700 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5 shadow-2xs max-w-full"
          title={displayTitle}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
          <span className="truncate">{displayTitle}</span>
        </div>
      </div>

      {promoDescription && (
        <p
          className="text-[10px] text-rose-700/85 font-medium leading-snug line-clamp-2"
          title={promoDescription}
        >
          {promoDescription}
        </p>
      )}
    </div>
  );
}
