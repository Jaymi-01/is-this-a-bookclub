"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

export function SectionHeading({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const visible = useInView(ref, { once: true, amount: 0.25 });
  return (
    <h2
      ref={ref}
      className={
        className +
        (visible ? " motion-safe:animate-[club-rise_360ms_ease-out_both]" : "")
      }
    >
      {children}
    </h2>
  );
}

export function CountUp({
  value,
  rating = false,
}: {
  value: number;
  rating?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const format = (n: number) =>
    rating ? n.toFixed(1) + "/5" : String(Math.round(n));
  const finalValue = format(value);
  useEffect(() => {
    const node = ref.current;
    if (!visible || !node || reduced) return;
    const controls = animate(0, value, {
      duration: 0.4,
      ease: "easeOut",
      onUpdate(n) {
        node.textContent = rating ? n.toFixed(1) + "/5" : String(Math.round(n));
      },
    });
    return () => {
      controls.stop();
      node.textContent = finalValue;
    };
  }, [visible, value, rating, reduced, finalValue]);
  return (
    <b>
      <span className="sr-only">{finalValue}</span>
      <span aria-hidden ref={ref}>
        {finalValue}
      </span>
    </b>
  );
}
