"use client";
import { useBookStore } from "@/lib/store";
import { Books } from "@phosphor-icons/react";
export function CommunityVibe() {
  const { communityImage, signatures } = useBookStore();
  return (
    <div className="relative grid min-h-[330px] place-items-center overflow-hidden rounded-t-[200px] bg-halo max-[801px]:min-h-[270px]">
      {communityImage && !communityImage.includes("placehold.co") ? (
        <img
          className="absolute size-full object-cover"
          src={communityImage}
          alt="Our book club together"
        />
      ) : (
        <Books size={120} weight="thin" />
      )}
      {signatures.length > 0 && (
        <div
          className="absolute bottom-0 bg-ink/88 p-3 text-center font-serif text-[16px] leading-[1.6] text-white italic"
          aria-hidden
        >
          {signatures.slice(0, 20).join("  ✳  ")}
        </div>
      )}
    </div>
  );
}
