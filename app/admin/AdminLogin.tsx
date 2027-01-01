"use client";

import { useState, type FormEventHandler } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkSimple,
  CircleNotch,
  Eye,
  EyeSlash,
} from "@phosphor-icons/react";

type LoginProps = {
  onSubmit: FormEventHandler<HTMLFormElement>;
  busy: boolean;
  honeypot: string;
  onHoneypotChange: (value: string) => void;
};

const field =
  "mt-2 block min-h-12 w-full rounded-md border border-ink/35 bg-white/60 px-4 py-3 text-base font-normal text-ink transition-[border-color,box-shadow] focus:border-ink focus:ring-4 focus:ring-ink/10 focus:outline-none";

export function AdminLogin({
  onSubmit,
  busy,
  honeypot,
  onHoneypotChange,
}: LoginProps) {
  const [visible, setVisible] = useState(false);
  return (
    <main className="club grid min-h-dvh place-items-center bg-paper px-5 py-10 font-sans text-ink">
      <div className="w-full max-w-[460px]">
        <section
          aria-labelledby="login-title"
          className="relative rounded-sm border border-rule bg-[#fffdf7] px-6 pt-9 pb-10 shadow-[0_3px_0_-1px_#fffdf7,0_4px_0_-1px_var(--rule),0_16px_48px_#173c320a] motion-safe:animate-[club-rise_360ms_ease-out] sm:px-12 sm:py-12"
        >
          <BookmarkSimple
            aria-hidden
            weight="fill"
            size={48}
            className="absolute -top-2 right-5 text-rust sm:right-8"
          />
          <Image
            src="/logo.png"
            alt="Is This A Bookclub?"
            width={64}
            height={64}
            className="mx-auto rounded-full"
            unoptimized
          />
          <p className="mt-6 flex items-center justify-center gap-3 text-[11px] font-bold tracking-[0.17em] text-rust uppercase before:h-px before:w-9 before:bg-current after:h-px after:w-9 after:bg-current">
            Admin access
          </p>
          <h1
            id="login-title"
            className="mt-4 text-center font-serif text-[clamp(30px,6vw,42px)] leading-tight tracking-[-0.055em]"
          >
            Welcome <i className="text-rust">back.</i>
          </h1>
          <p className="mt-2 text-center text-sm leading-relaxed text-ink/80">
            Sign in to manage the book club.
          </p>
          <form className="mt-8 space-y-5" aria-busy={busy} onSubmit={onSubmit}>
            <input
              type="text"
              hidden
              value={honeypot}
              onChange={(e) => onHoneypotChange(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
            <div>
              <label htmlFor="admin-email" className="text-sm font-semibold">
                Email address
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="text-sm font-semibold">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={visible ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  className={field + " pr-14"}
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  aria-controls="admin-password"
                  onClick={() => setVisible((v) => !v)}
                  className="absolute inset-y-0 right-1 my-auto grid size-11 place-items-center rounded-md text-ink/75 hover:text-rust focus-visible:outline-2 focus-visible:outline-ink"
                >
                  {visible ? <EyeSlash size={21} /> : <Eye size={21} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="group mt-7 flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-paper transition-colors hover:bg-rust focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-70"
            >
              {busy ? (
                <>
                  <CircleNotch
                    aria-hidden
                    size={20}
                    className="motion-safe:animate-spin"
                  />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in{" "}
                  <ArrowRight
                    aria-hidden
                    size={18}
                    weight="bold"
                    className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>
        </section>
        <Link
          href="/"
          className="mx-auto mt-6 flex w-fit items-center gap-2 py-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-offset-4"
        >
          <ArrowLeft aria-hidden size={17} />
          Back to the club
        </Link>
      </div>
    </main>
  );
}
