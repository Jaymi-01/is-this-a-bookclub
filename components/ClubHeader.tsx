"use client";

import Image from "next/image";
import { ArrowUpRight, List, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

const links = [
  { id: "reading", label: "Current read" },
  { id: "shelf", label: "Bookshelf" },
  { id: "community", label: "Community" },
];

export function ClubHeader() {
  const headerRef = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 801px)");
    const outside = (event: Event) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    desktop.addEventListener("change", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", close);
    };
  }, [open]);

  const [section, setSection] = useState("reading");
  useEffect(() => {
    const header = headerRef.current;
    const sections = document.querySelectorAll<HTMLElement>(
      ".club > section[id]",
    );
    const update = () => {
      const marker = (header?.offsetHeight ?? 0) + 32;
      let current = "reading";
      sections.forEach((item) => {
        if (item.getBoundingClientRect().top <= marker) current = item.id;
      });
      if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 1
      ) {
        current = "join";
      }
      setSection(current);
    };
    const observer = new ResizeObserver(update);
    sections.forEach((item) => observer.observe(item));
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const currentLink = (id: string) => (section === id ? "location" : undefined);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-[1000] border-b border-rule bg-paper"
    >
      <nav
        aria-label="Main"
        className="mx-auto flex min-h-[92px] w-[min(88%,1160px)] items-center justify-between min-[801px]:grid min-[801px]:grid-cols-[1fr_auto_1fr] max-[801px]:min-h-[68px]"
      >
        <a className="justify-self-start" href="#top" onClick={close}>
          <Image
            className="size-12 shrink-0 rounded-full border border-rule bg-panel object-contain p-0.5 max-[801px]:size-9"
            src="/logo.png"
            alt="Is This A Bookclub? Home"
            width={48}
            height={48}
            unoptimized
          />
        </a>
        <button
          ref={toggle}
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-controls="club-navigation"
          aria-expanded={open}
          onClick={open ? close : () => setOpen(true)}
          className="relative z-10 grid size-11 touch-manipulation [&_svg]:pointer-events-none place-items-center hover:text-rust aria-expanded:text-rust min-[801px]:hidden"
        >
          {open ? <X size={22} /> : <List size={24} />}
        </button>
        <div
          id="club-navigation"
          className={`${open ? "max-[801px]:motion-safe:animate-[club-menu_200ms_ease-out_both]" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-69px)] overflow-y-auto border-y border-rule bg-paper px-[6%] pt-2 pb-6 shadow-lg min-[801px]:contents`}
        >
          <div className="flex flex-col text-center text-[15px] font-semibold min-[801px]:flex-row min-[801px]:items-center min-[801px]:gap-3.5 min-[801px]:text-[12px] min-[921px]:gap-[clamp(18px,3vw,44px)] min-[921px]:text-[14px]">
            {links.map(({ id, label }, index) => (
              <a
                key={id}
                href={"#" + id}
                aria-current={currentLink(id)}
                onClick={close}
                style={{ animationDelay: index * 40 + "ms" }}
                className="group max-[801px]:motion-safe:animate-[club-menu_200ms_ease-out_both] text-center transition-colors hover:text-rust aria-[current=location]:text-rust max-[801px]:py-3"
              >
                <span className="relative after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:scale-x-0 after:bg-current motion-safe:after:transition-transform after:duration-200 group-hover:after:scale-x-100 group-aria-[current=location]:after:scale-x-100">
                  {label}
                </span>
              </a>
            ))}
          </div>
          <a
            href="#join"
            aria-current={currentLink("join")}
            onClick={close}
            style={{ animationDelay: "120ms" }}
            className="group max-[801px]:motion-safe:animate-[club-menu_200ms_ease-out_both] flex items-center justify-center gap-4 rounded-full bg-ink px-[21px] py-3 text-[14px] leading-[normal] font-semibold text-paper transition-colors duration-200 hover:bg-rust aria-[current=location]:bg-rust max-[921px]:px-3.5 max-[921px]:py-2.5 min-[801px]:justify-self-end max-[801px]:mt-3"
          >
            Join the club{" "}
            <ArrowUpRight
              className="motion-safe:transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5"
              size={18}
              weight="bold"
              aria-hidden
            />
          </a>
        </div>
      </nav>
    </header>
  );
}
