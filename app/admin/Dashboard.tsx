"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  Gear,
  SignOut,
  Users,
  Envelope,
} from "@phosphor-icons/react";

const sections = [
  { id: "reading", title: "Reading", icon: BookOpen },
  { id: "archive", title: "Archive", icon: Archive },
  { id: "community", title: "Community", icon: Users },
  { id: "requests", title: "Requests", icon: Envelope },
  { id: "settings", title: "Settings", icon: Gear },
] as const;
type Section = (typeof sections)[number]["id"];

type DashboardProps = Record<Section, ReactNode> & {
  onLogout: () => void;
  members: number;
  finished: number;
  requestsCount: number;
};

export function Dashboard(props: DashboardProps) {
  const [active, setActive] = useState<Section>("reading");
  function navigate(section: Section) {
    setActive(section);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return (
    <>
      <header className="border-b border-rule bg-[#fffdf7]">
        <div className="mx-auto flex w-[min(92%,1240px)] items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              width={46}
              height={46}
              alt="Is This A Bookclub?"
              className="size-10 rounded-full sm:size-12"
              unoptimized
            />
            <span className="hidden font-serif text-lg sm:block">
              Club dashboard
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold sm:gap-7 sm:text-sm">
            <Link
              className="inline-flex items-center gap-1 hover:text-rust"
              href="/"
            >
              View site <ArrowUpRight size={17} />
            </Link>
            <button
              className="inline-flex items-center gap-2 rounded-full border border-rule px-4 py-2.5 transition-colors hover:bg-panel"
              onClick={props.onLogout}
            >
              <SignOut size={17} />
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid w-[min(92%,1240px)] items-start gap-6 pt-6 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-12 lg:pt-12">
        <nav
          aria-label="Dashboard sections"
          className="sticky top-0 z-20 bg-paper py-2 lg:top-6"
        >
          <label className="flex items-center justify-between gap-3 font-serif text-lg lg:hidden">
            Dashboard
            <select
              aria-label="Dashboard section"
              className="min-w-0 rounded-md border border-rule bg-[#fffdf7] px-3 py-2 font-sans text-sm font-semibold"
              value={active}
              onChange={(e) => navigate(e.target.value as Section)}
            >
              {sections.map(({ id, title }) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <div className="hidden space-y-2 lg:block">
            <p className="mb-5 px-4 text-[11px] font-bold uppercase tracking-[.18em] text-rust">
              Manage
            </p>
            {sections.map(({ id, title, icon: Icon }) => (
              <button
                key={id}
                onClick={() => navigate(id)}
                aria-current={active === id ? "page" : undefined}
                className="flex w-full items-center gap-3 rounded-lg px-4 py-3.5 text-sm font-semibold transition-colors hover:bg-panel aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              >
                <Icon size={20} weight={active === id ? "fill" : "regular"} />
                {title}
                {id === "requests" && (
                  <span className="ml-auto text-xs tabular-nums">
                    {props.requestsCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </nav>
        <main className="min-w-0">
          <h1 className="font-serif text-4xl tracking-[-.045em] sm:text-5xl">
            {sections.find((s) => s.id === active)?.title}
          </h1>
          <dl className="my-7 grid grid-cols-3 divide-x divide-rule border-y border-rule py-5 sm:my-9">
            {[
              [props.members, "Active members"],
              [props.finished, "Books finished"],
              [props.requestsCount, "Join requests"],
            ].map(([value, label]) => (
              <div
                key={label}
                className="flex flex-col-reverse justify-end gap-1 px-2 first:pl-0 sm:px-7"
              >
                <dt className="text-xs font-medium text-ink/80 sm:text-sm">
                  {label}
                </dt>
                <dd className="font-serif text-2xl text-rust tabular-nums sm:text-3xl">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {sections.map(({ id }) => (
            <div
              key={id}
              hidden={active !== id}
              className="space-y-6 motion-safe:animate-[club-rise_360ms_ease-out]"
            >
              {props[id]}
            </div>
          ))}
        </main>
      </div>
    </>
  );
}
