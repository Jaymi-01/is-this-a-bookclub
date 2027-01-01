"use client";
import { SectionHeading } from "@/components/ReadingMotion";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Envelope,
  BookOpen,
  PaperPlaneRight,
  CheckCircle,
  WhatsappLogo,
  CircleNotch,
  CalendarBlank,
  CaretDown,
} from "@phosphor-icons/react";

import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const GENRES = [
  { value: "fiction", label: "Literary Fiction" },
  { value: "mystery", label: "Mystery/Thriller" },
  { value: "sci-fi", label: "Sci-Fi/Fantasy" },
  { value: "non-fiction", label: "Non-Fiction" },
];

const GENRE_LABELS: Record<string, string> = {
  fiction: "Literary Fiction",
  mystery: "Mystery/Thriller",
  "sci-fi": "Sci-Fi/Fantasy",
  "non-fiction": "Non-Fiction",
};

const fieldClass =
  "w-full rounded-md border border-[#908d78] bg-white p-4 font-medium transition-[border-color,box-shadow] duration-200 focus:border-ink focus:ring-4 focus:ring-ink/15 aria-invalid:border-rust data-[invalid=true]:border-rust";
const labelClass =
  "flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-rich-charcoal [&_svg]:text-rust";

export function JoinForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    whatsapp: "",
    favoriteGenre: "",
    age: "",
  });
  const [isOpen, setIsOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState("");
  const [lastSubmitted, setLastSubmitted] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (formData.name.trim().length < 2) {
      newErrors.name = "Please enter your full name (at least 2 characters).";
    } else if (formData.name.length > 50) {
      newErrors.name =
        "Keep it sweet! Please keep your full name under 50 characters.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      newErrors.email = "Whoops! That doesn't look like a valid email address.";
    }

    const phoneRegex = /^\+?[0-9]{10,15}$/;
    if (!phoneRegex.test(formData.whatsapp.replace(/\s/g, ""))) {
      newErrors.whatsapp =
        "Please enter a valid WhatsApp number (e.g., +234...).";
    }

    const ageNum = parseInt(formData.age, 10);
    if (!formData.age) {
      newErrors.age = "Please enter your age.";
    } else if (isNaN(ageNum) || ageNum < 15 || ageNum > 30) {
      newErrors.age = "Please enter a valid age (15-30).";
    }

    if (!formData.favoriteGenre) {
      newErrors.favoriteGenre = "Please select your favorite genre.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus({ type: null, message: "" });

    // 1. Honeypot check: Bots will fill this out, humans won't.
    if (honeypot) {
      console.log("Bot detected!");
      return;
    }

    // 2. Custom Validation
    if (!validate()) {
      setSubmitStatus({
        type: "error",
        message: "Please fix the errors in the form.",
      });
      return;
    }

    // 3. Simple Rate Limit: Wait 30 seconds between submissions from the same session.
    const now = Date.now();
    if (now - lastSubmitted < 30000) {
      setSubmitStatus({
        type: "error",
        message: "Please wait a moment before sending another request.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      await addDoc(collection(db, "submissions"), {
        ...formData,
        createdAt: serverTimestamp(),
      });

      // Send email notification via our secure backend Resend API route
      try {
        await fetch("/api/notify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        });
      } catch (emailErr) {
        console.error("Failed to send email notification:", emailErr);
      }

      setSubmitStatus({
        type: "success",
        message: "Welcome to the club! We'll be in touch soon.",
      });
      setFormData({
        name: "",
        email: "",
        whatsapp: "",
        favoriteGenre: "",
        age: "",
      });
      setLastSubmitted(now);
    } catch (error) {
      console.error("Error adding document: ", error);
      setSubmitStatus({
        type: "error",
        message: "Something went wrong. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="join"
      className="py-[86px] max-[801px]:py-12 bg-[var(--panel,#efe9d9)] px-[6%]"
    >
      <div className="m-auto max-w-[720px]">
        <div className="text-center mb-10 md:mb-12">
          <p className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-rust before:h-px before:w-9 before:bg-current justify-center after:h-px after:w-9 after:bg-current">
            Membership
          </p>
          <SectionHeading className="font-serif font-normal tracking-[-0.055em] leading-[1.14] text-[clamp(36px,4vw,56px)] mt-[18px]">
            Join the <i>club.</i>
          </SectionHeading>
          <p className="mx-auto my-[18px] max-w-[470px] text-[17px] leading-[1.8] text-[#44554d] max-[801px]:text-[16px]">
            Tell us a little about yourself.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          {/* Honeypot field (hidden from humans) */}
          <div className="hidden">
            <label htmlFor="website">
              Don&apos;t fill this out if you&apos;re human
            </label>
            <input
              id="website"
              type="text"
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <div className="space-y-3 md:col-span-2">
            <label htmlFor="name" className={labelClass}>
              <User weight="bold" /> Full Name
            </label>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => {
                const val = e.target.value;
                setFormData({ ...formData, name: val });
                if (val.length > 50) {
                  setErrors((prev) => ({
                    ...prev,
                    name: "Keep it sweet! Please keep your full name under 50 characters.",
                  }));
                } else if (
                  errors.name ===
                    "Keep it sweet! Please keep your full name under 50 characters." ||
                  (val.trim().length >= 2 && errors.name)
                ) {
                  setErrors((prev) => ({ ...prev, name: "" }));
                }
              }}
              aria-invalid={!!errors.name}
              className={fieldClass}
              placeholder="Jane Doe"
            />
            {errors.name && (
              <p className="text-watermelon-pink text-xs font-bold">
                {errors.name}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label htmlFor="email" className={labelClass}>
              <Envelope weight="bold" /> Email
            </label>
            <input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => {
                const val = e.target.value;
                setFormData({ ...formData, email: val });
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (errors.email && emailRegex.test(val)) {
                  setErrors((prev) => ({ ...prev, email: "" }));
                }
              }}
              onBlur={(e) => {
                const val = e.target.value;
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (val.trim() && !emailRegex.test(val)) {
                  setErrors((prev) => ({
                    ...prev,
                    email:
                      "Whoops! That doesn't look like a valid email address.",
                  }));
                }
              }}
              aria-invalid={!!errors.email}
              className={fieldClass}
              placeholder="jane@itabc.club"
            />
            {errors.email && (
              <p className="text-watermelon-pink text-xs font-bold">
                {errors.email}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label htmlFor="whatsapp" className={labelClass}>
              <WhatsappLogo weight="bold" /> WhatsApp
            </label>
            <input
              id="whatsapp"
              type="tel"
              value={formData.whatsapp}
              onChange={(e) => {
                const val = e.target.value;
                setFormData({ ...formData, whatsapp: val });
                if (errors.whatsapp)
                  setErrors((prev) => ({ ...prev, whatsapp: "" }));
              }}
              onBlur={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                if (val && (val.length < 7 || val.length > 15)) {
                  setErrors((prev) => ({
                    ...prev,
                    whatsapp: "Please enter a valid phone number.",
                  }));
                }
              }}
              aria-invalid={!!errors.whatsapp}
              className={fieldClass}
              placeholder="e.g. 080 1234 5678"
            />
            {errors.whatsapp && (
              <p className="text-watermelon-pink text-xs font-bold">
                {errors.whatsapp}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label htmlFor="age" className={labelClass}>
              <CalendarBlank weight="bold" /> Age
            </label>
            <input
              id="age"
              type="number"
              min="15"
              max="30"
              value={formData.age}
              onChange={(e) => {
                const val = e.target.value;
                setFormData({ ...formData, age: val });
                if (errors.age) {
                  setErrors((prev) => ({ ...prev, age: "" }));
                }
              }}
              onBlur={(e) => {
                const val = e.target.value;
                if (val.trim()) {
                  const ageNum = parseInt(val, 10);
                  if (isNaN(ageNum) || ageNum < 15 || ageNum > 30) {
                    setErrors((prev) => ({
                      ...prev,
                      age: "Please enter a valid age (15-30).",
                    }));
                  }
                }
              }}
              aria-invalid={!!errors.age}
              className={fieldClass}
              placeholder="e.g. 25"
            />
            {errors.age && (
              <p className="text-watermelon-pink text-xs font-bold">
                {errors.age}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <label htmlFor="genre" className={labelClass}>
              <BookOpen weight="bold" /> Genre
            </label>
            <div className="relative">
              {/* Trigger Button */}
              <button
                type="button"
                id="genre"
                aria-expanded={isOpen}
                data-invalid={!!errors.favoriteGenre}
                onClick={() => setIsOpen(!isOpen)}
                className={`${fieldClass} flex items-center justify-between text-left`}
              >
                <span className={formData.favoriteGenre ? "" : "opacity-60"}>
                  {formData.favoriteGenre
                    ? GENRE_LABELS[formData.favoriteGenre]
                    : "Select genre..."}
                </span>
                <motion.div animate={{ rotate: isOpen ? 180 : 0 }}>
                  <CaretDown weight="bold" size={16} />
                </motion.div>
              </button>

              {/* Backdrop listener to close drop-down on click outside */}
              {isOpen && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsOpen(false)}
                />
              )}

              {/* Options List */}
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="rounded-lg border border-rule bg-paper p-[5px] shadow-[0_8px_24px_#0001] [scrollbar-color:var(--ink)_transparent] [scrollbar-width:thin] absolute inset-x-0 top-full mt-2 z-50 max-h-60 overflow-y-auto"
                  >
                    {GENRES.map((g) => (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, favoriteGenre: g.value });
                          setIsOpen(false);
                          if (errors.favoriteGenre) {
                            setErrors((prev) => ({
                              ...prev,
                              favoriteGenre: "",
                            }));
                          }
                        }}
                        aria-pressed={formData.favoriteGenre === g.value}
                        className="w-full rounded-md px-4 py-3 text-left text-sm font-medium focus-visible:outline-offset-[-3px]! aria-pressed:bg-ink aria-pressed:text-paper aria-[pressed=false]:hover:bg-panel"
                      >
                        {g.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {errors.favoriteGenre && (
              <p className="text-watermelon-pink text-xs font-bold">
                {errors.favoriteGenre}
              </p>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={isSubmitting}
            type="submit"
            className="group md:col-span-2 mt-4 flex items-center justify-center gap-4 rounded-full border border-[#908d78] bg-ink px-[26px] py-4 text-[14px] font-semibold leading-[normal] text-paper transition-colors duration-200 hover:bg-rust disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-3">
                Sending...{" "}
                <CircleNotch className="animate-spin" size={24} weight="bold" />
              </span>
            ) : (
              <span className="flex items-center gap-3">
                Request to Join{" "}
                <PaperPlaneRight
                  className="motion-safe:transition-transform duration-200 group-hover:translate-x-1 group-focus-visible:translate-x-1"
                  weight="bold"
                />
              </span>
            )}
          </motion.button>

          {submitStatus.type && (
            <p
              role="status"
              className={`md:col-span-2 flex items-center justify-center gap-2 text-center font-semibold ${submitStatus.type === "success" ? "text-ink" : "text-rust"}`}
            >
              {submitStatus.type === "success" && (
                <CheckCircle
                  aria-hidden
                  weight="fill"
                  size={28}
                  className="shrink-0 motion-safe:animate-[club-check_320ms_ease-out]"
                />
              )}{" "}
              {submitStatus.message}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
