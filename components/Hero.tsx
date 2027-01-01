"use client";
import { useState } from "react";
import { CalendarBlank } from "@phosphor-icons/react";
import { useBookStore } from "@/lib/store";
import { Countdown } from "./Countdown";
import { Cover } from "./Cover";

export function Hero() {
  const { currentBook, currentBook2, activeBooksCount, badgeText } =
    useBookStore();
  const [index, select] = useState(0);
  const books =
    activeBooksCount === 2 ? [currentBook, currentBook2] : [currentBook];
  const book = books[index] || currentBook;
  return (
    <>
      <section
        id="reading"
        className="mx-auto w-[min(88%,1160px)] grid grid-cols-[1.18fr_1fr] items-center gap-[4%] py-16 max-[921px]:grid-cols-[1.1fr_1fr] max-[801px]:grid-cols-1 max-[801px]:gap-[30px] max-[801px]:py-[34px] max-[801px]:text-center"
      >
        <div>
          <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-rust before:h-px before:w-9 before:bg-current max-[801px]:justify-center">
            A Nigerian book club
          </p>
          <h1 className="font-serif font-normal tracking-[-0.055em] leading-[1.14] my-[26px] text-[clamp(44px,5.35vw,74px)] max-[801px]:my-5 max-[801px]:text-[clamp(34px,8.7vw,56px)]">
            Good books.
            <br />
            <i>Better company.</i>
          </h1>
          <p className="mt-[22px] max-w-[470px] text-[17px] leading-[1.8] text-[#44554d] max-[801px]:mx-auto max-[801px]:mt-5 max-[801px]:text-[15px] max-[801px]:leading-[1.65]">
            Join a community of readers in Nigeria exploring African writers and
            modern classics. Each month, we meet to discuss the passages and
            ideas that stay with us.
          </p>
        </div>
        <figure className="min-w-0 text-center">
          <div className="relative isolate grid h-[clamp(330px,30vw,410px)] place-items-center max-[801px]:h-[275px]">
            {books.length === 1 ? (
              <Cover featured book={book} />
            ) : (
              <div className="absolute inset-0 overflow-clip">
                <div
                  className="flex h-full transition-transform duration-450 ease-[cubic-bezier(0.22,0.7,0.25,1)]"
                  style={{ transform: `translateX(-${index * 100}%)` }}
                >
                  {books.map((pick, i) => (
                    <div
                      className="grid min-w-0 shrink-0 basis-full grid-rows-[100%] place-items-center"
                      key={pick.id}
                      aria-hidden={index !== i}
                    >
                      <Cover featured book={pick} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <figcaption
            className="mt-[18px] text-[14px] wrap-anywhere"
            aria-live="polite"
          >
            <span className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-rust before:h-px before:w-9 before:bg-current justify-center after:h-px after:w-9 after:bg-current">
              {badgeText.trim() || "Currently reading"}
            </span>
            <h2 className="mt-2.5 mb-1.5 font-serif text-[22px] leading-[1.35] tracking-[-0.03em]">
              {book.title}
            </h2>
            <p>{book.author}</p>
          </figcaption>
          {books.length > 1 && (
            <div className="mt-3.5 flex items-center justify-center gap-4 text-[13px]">
              {books.map((item, i) => (
                <button
                  className="aria-pressed:text-rust aria-pressed:underline"
                  key={i}
                  aria-pressed={index === i}
                  onClick={() => select(i)}
                >
                  {i === 0 ? "First" : "Second"} pick
                </button>
              ))}
            </div>
          )}
        </figure>
      </section>
      <div className="bg-ink text-paper">
        <div className="mx-auto w-[min(88%,1160px)] flex items-center gap-5 py-8 max-[801px]:flex-wrap max-[801px]:justify-center max-[801px]:gap-4">
          <CalendarBlank className="text-highlight" size={38} weight="light" />
          <Countdown />
        </div>
      </div>
    </>
  );
}
