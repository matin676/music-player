import React from "react";
import { MotionConfig } from "framer-motion";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        className="relative h-dvh w-full overflow-hidden bg-neutral-950 text-white flex flex-col transition-colors duration-700"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, color-mix(in srgb, var(--primary-glow, #ec4899) 24%, transparent) 0%, transparent 52%), radial-gradient(circle at 82% 78%, color-mix(in srgb, var(--secondary-glow, #6366f1) 20%, transparent) 0%, transparent 55%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-neutral-950/55 backdrop-blur-3xl"
        />
        <div className="relative z-10 flex-1 flex flex-col min-h-0">
          {children}
        </div>
      </div>
    </MotionConfig>
  );
}
