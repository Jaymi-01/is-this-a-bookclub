"use client";
import { SectionHeading, CountUp } from "@/components/ReadingMotion";

import { Hero } from "@/components/Hero";
import { Archive } from "@/components/Archive";
import { JoinForm } from "@/components/JoinForm";
import { CommunityVibe } from "@/components/CommunityVibe";
import { ClubHeader } from "@/components/ClubHeader";
import { Gear, InstagramLogo, TiktokLogo } from "@phosphor-icons/react";
import "./club.css";
import Link from "next/link";
import { useBookStore } from "@/lib/store";
import { greetings, seasonAt } from "@/lib/seasons";
import { useEffect, useState } from "react";
import { SnowEffect } from "@/components/SnowEffect";

const lagosYear = new Intl.DateTimeFormat("en", {
  year: "numeric",
  timeZone: "Africa/Lagos",
});

export default function Home() {
  const {
    booksFinished,
    pastBooks,
    activeMembers,
    activeTheme: preference,
    festiveGreeting: customGreeting,
    init,
  } = useBookStore();

  useEffect(() => {
    init();
  }, [init]);

  const [season, setSeason] = useState("default");
  const [year, setYear] = useState("");
  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      setYear(lagosYear.format(now));
      if (preference === "auto") setSeason(seasonAt(now));
    };
    const initial = window.setTimeout(refresh, 0);
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [preference]);

  const activeTheme = preference === "auto" ? season : preference;
  const festiveGreeting =
    preference === "auto" ? greetings[season] : customGreeting;
  const ratings = pastBooks
    .map((book) => book.rating)
    .filter((rating): rating is number => Number.isFinite(rating));
  const averageRating = ratings.length
    ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
    : null;

  const showBanner = activeTheme !== "default" && festiveGreeting;

  return (
    <main
      className={
        "club bg-paper font-sans text-ink [&_i]:text-rust [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-offset-5 [&_:focus-visible]:outline-[#c78037] theme-" +
        activeTheme
      }
      id="top"
    >
      <SnowEffect activeTheme={activeTheme} />
      {showBanner && (
        <p className="bg-ink p-3 text-center text-[11px] font-bold uppercase tracking-[0.17em] text-[color:var(--highlight,var(--paper))]">
          {festiveGreeting}
        </p>
      )}
      <ClubHeader />
      <Hero />
      <Archive />
      <section
        id="community"
        className="mx-auto w-[min(88%,1160px)] py-[86px] max-[801px]:py-12 grid grid-cols-[1.18fr_1fr] items-center gap-[8%] border-t border-rule max-[801px]:grid-cols-1 max-[801px]:gap-[42px] max-[801px]:text-center"
      >
        <CommunityVibe />
        <div>
          <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-rust before:h-px before:w-9 before:bg-current max-[801px]:justify-center">
            Our community
          </p>
          <SectionHeading className="font-serif font-normal tracking-[-0.055em] leading-[1.14] text-[clamp(36px,4vw,56px)] mt-[18px]">
            Between the <i>pages.</i>
          </SectionHeading>
          <p className="mt-[22px] mb-8 max-w-[470px] text-[17px] leading-[1.8] text-[#44554d] max-[801px]:mx-auto max-[801px]:mt-5 max-[801px]:mb-[26px] max-[801px]:text-[16px]">
            We meet every month to compare notes, argue about endings and choose
            what to read next. Bring your favourite passage or just come to
            listen.
          </p>
          <div className="grid grid-cols-3 items-start gap-2 text-[13px] [&_b]:mb-[5px] [&_b]:block [&_b]:font-serif [&_b]:text-[clamp(24px,3.5vw,34px)] [&_b]:leading-[normal] [&_b]:font-normal [&_b]:text-rust [&_b]:tabular-nums">
            <span>
              <CountUp value={activeMembers} /> Active members
            </span>
            <span>
              <CountUp value={booksFinished} /> Books finished
            </span>
            <span>
              {averageRating === null ? (
                <b>—</b>
              ) : (
                <CountUp value={averageRating} rating />
              )}{" "}
              Average rating
            </span>
          </div>
        </div>
      </section>
      <JoinForm />
      <footer className="bg-ink text-[14px] font-semibold text-paper">
        <div className="mx-auto w-[min(88%,1160px)] flex items-center gap-6 py-9 max-[801px]:gap-3.5">
          <p className="mr-auto text-[12px] opacity-80">
            &copy; {year} Is This A Bookclub? All rights reserved.
          </p>
          <div className="flex items-center gap-6 whitespace-nowrap max-[1025px]:flex-col max-[1025px]:items-end max-[1025px]:gap-3.5 max-[1025px]:text-[12px] [&_a]:flex [&_a]:items-center [&_a]:gap-2 [&_a:hover]:underline [&_a:hover]:underline-offset-6">
            <a href="https://www.instagram.com/isthisabookclubhq">
              <InstagramLogo size={20} /> Instagram
            </a>
            <span className="flex items-center gap-2">
              <TiktokLogo size={20} /> TikTok (soon)
            </span>
            <Link href="/admin" aria-label="Admin login">
              <Gear size={22} />
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
