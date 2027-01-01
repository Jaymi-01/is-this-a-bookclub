"use client";
import { SectionHeading } from "@/components/ReadingMotion";

import { useEffect, useState } from "react";
import { nextMeeting } from "@/lib/meeting";
import { useBookStore } from "@/lib/store";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function Countdown() {
  const { meetingDate, loading } = useBookStore();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const target = loading || now === null ? null : nextMeeting(meetingDate, now);
  const seconds = target && now ? Math.ceil((target - now) / 1000) : 0;
  const remaining = {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };

  return (
    <>
      <div className="max-[801px]:text-center">
        <SectionHeading className="font-serif font-normal tracking-[-0.055em] leading-[1.14] text-[clamp(24px,2.5vw,36px)]">
          Next discussion
        </SectionHeading>
        {target && (
          <time
            className="mt-1.5 block text-[14px]"
            dateTime={new Date(target).toISOString()}
          >
            {dateFormat.format(target)} WAT
          </time>
        )}
      </div>
      {target ? (
        <div className="ml-auto flex items-center max-[801px]:m-0 max-[801px]:w-full max-[801px]:justify-center">
          {Object.entries(remaining).map(([label, value]) => (
            <span
              className="w-[clamp(95px,10vw,150px)] border-l border-white/20 text-center text-[10px] font-bold tracking-[0.17em] uppercase max-[921px]:w-[82px] max-[801px]:w-1/4 max-[801px]:text-[8px] max-[801px]:first:border-0"
              key={label}
            >
              <b className="mb-[5px] block overflow-hidden font-serif text-[34px] leading-[normal] font-normal tracking-normal text-highlight tabular-nums max-[801px]:text-[26px]">
                <span
                  key={value}
                  className="block motion-safe:animate-[club-roll_240ms_ease-out]"
                >
                  {String(value).padStart(2, "0")}
                </span>
              </b>
              {label}
            </span>
          ))}
        </div>
      ) : !loading && now !== null ? (
        <p className="ml-auto font-serif text-[20px] leading-[normal] text-highlight italic max-[801px]:m-0 max-[801px]:w-full max-[801px]:text-center">
          Date to be announced
        </p>
      ) : null}
    </>
  );
}
