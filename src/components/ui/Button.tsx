import React from "react";
import { cn } from "../../features/player/utils/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "icon";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-white text-neutral-950 hover:bg-neutral-100 shadow-lg shadow-black/25",
      secondary:
        "bg-white/10 text-white hover:bg-white/15 border border-white/10",
      ghost:
        "bg-transparent text-neutral-300 hover:text-white hover:bg-white/10",
      icon:
        "bg-transparent text-neutral-300 hover:text-white hover:bg-white/10 rounded-full",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "min-h-[36px] min-w-[36px] px-3 py-1.5 text-xs rounded-full",
      md: "min-h-[44px] min-w-[44px] px-4 py-2 text-sm rounded-full",
      lg: "min-h-[56px] min-w-[56px] p-4 rounded-full",
      icon: "h-11 w-11 min-h-[44px] min-w-[44px] p-2 rounded-full",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium select-none transition-all duration-150 ease-out active:scale-95 disabled:opacity-45 disabled:pointer-events-none cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";
