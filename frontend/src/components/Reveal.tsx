"use client";
import { useEffect, useRef, ReactNode } from "react";

type Animation = "fade-up" | "fade-in" | "slide-left" | "slide-right" | "scale-in" | "slide-up";

interface RevealProps {
  children: ReactNode;
  animation?: Animation;
  delay?: number;       // ms
  threshold?: number;   // 0–1, how much of element must be visible
  className?: string;
}

export default function Reveal({
  children,
  animation = "fade-up",
  delay = 0,
  threshold = 0.15,
  className,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => el.classList.add("revealed"), delay);
          observer.disconnect();
        }
      },
      { threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, threshold]);

  return (
    <div ref={ref} data-reveal={animation} className={className}>
      {children}
    </div>
  );
}
