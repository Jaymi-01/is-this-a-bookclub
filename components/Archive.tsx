"use client";
import { SectionHeading } from "@/components/ReadingMotion";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { useBookStore } from "@/lib/store";
import { Cover } from "./Cover";

const visibleBooks = 4;

export function Archive() {
  const { pastBooks } = useBookStore();
  const [{ start, direction }, setPage] = useState({ start: 0, direction: 1 });
  const reduced = useReducedMotion();
  const lastPage = Math.ceil(pastBooks.length / visibleBooks) - 1;
  const lastStart = lastPage * visibleBooks;
  const offset = Math.min(start, lastStart);
  return (
    <section
      className="mx-auto w-[min(88%,1160px)] py-[86px] max-[801px]:py-12"
      id="shelf"
    >
      <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-rust before:h-px before:w-9 before:bg-current">
        Past reads
      </p>
      <div className="mt-[18px] flex items-center justify-between">
        <SectionHeading className="font-serif font-normal tracking-[-0.055em] leading-[1.14] text-[clamp(36px,4vw,56px)] max-[801px]:text-[clamp(24px,6vw,36px)]">
          Our <i>bookshelf.</i>
        </SectionHeading>
        {lastStart > 0 && (
          <div>
            {[-1, 1].map((d) => (
              <button
                className="ml-1.5 transition-colors duration-200 rounded-full border border-rule p-3 enabled:hover:bg-panel disabled:cursor-not-allowed disabled:opacity-35 max-[801px]:p-2"
                key={d}
                aria-label={d === 1 ? "Next books" : "Previous books"}
                disabled={d === 1 ? offset === lastStart : offset === 0}
                onClick={() =>
                  setPage({
                    start: Math.max(
                      0,
                      Math.min(lastStart, offset + d * visibleBooks),
                    ),
                    direction: d,
                  })
                }
              >
                {d === 1 ? <ArrowRight /> : <ArrowLeft />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-11 grid overflow-clip [overflow-clip-margin:24px]">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={offset}
            custom={direction}
            variants={{ enter: { opacity: 0 }, exit: { opacity: 0 } }}
            initial={reduced ? false : "enter"}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : "exit"}
            transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
            className="col-start-1 row-start-1 grid grid-cols-4 gap-x-[5%] gap-y-9 max-[801px]:grid-cols-2 max-[801px]:gap-x-[8%]"
          >
            {pastBooks.slice(offset, offset + visibleBooks).map((b) => (
              <div
                className="min-w-0 self-start text-left text-[14px]"
                key={b.id}
              >
                <Cover book={b} />
                <span className="mt-5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-[3px] text-[12px] font-semibold text-rust">
                  <span>{b.dateRead?.trim() || "Date unknown"}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    {Number.isFinite(b.rating) ? (
                      <>
                        <span aria-hidden="true">★ </span>
                        {b.rating}/5
                      </>
                    ) : (
                      "Unrated"
                    )}
                  </span>
                </span>
                <strong className="mt-2 mb-[5px] block font-serif text-[18px] leading-[1.4] max-[801px]:text-[16px]">
                  {b.title}
                </strong>
                {b.author}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
      {!pastBooks.length && (
        <p>Our first read will appear here after we meet.</p>
      )}
    </section>
  );
}
