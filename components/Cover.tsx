"use client";
import { useState } from "react";
import type { Book } from "@/lib/data";

export function Cover({
  book,
  featured = false,
}: {
  book: Book;
  featured?: boolean;
}) {
  const [failed, setFailed] = useState("");
  return (
    <span
      className={`relative block aspect-[2/3] overflow-hidden rounded-[2px_5px_5px_2px] bg-[#813320] text-[#fff4db] after:absolute after:inset-0 after:bg-[linear-gradient(90deg,#0004,transparent_2%,#0003_4%,#fff2_6%,transparent_10%)] ${featured ? "h-[86%]" : "w-full shadow-book motion-safe:transition-transform duration-200 motion-safe:hover:-translate-y-1.5"}`}
    >
      {book.cover &&
      failed !== book.cover &&
      !book.cover.includes("placehold.co") ? (
        <img
          className="size-full object-cover"
          src={book.cover}
          alt={book.title}
          onError={() => setFailed(book.cover)}
        />
      ) : (
        <span className="m-[4%] grid h-[94%] content-around border border-[#dab979] p-[4%] text-center font-serif text-[1.3em] leading-[normal] italic wrap-anywhere">
          {book.title}
          <small className="block text-[0.7em]">{book.author}</small>
        </span>
      )}
    </span>
  );
}
