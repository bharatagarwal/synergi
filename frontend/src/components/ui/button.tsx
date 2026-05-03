import { cn } from "@/lib/utils";
import { type ButtonHTMLAttributes, forwardRef } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-bold uppercase tracking-wider",
          "border-4 border-black transition-all duration-100",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ff6600]",
          "disabled:opacity-50",
          "active:translate-x-1 active:translate-y-1 active:shadow-none",
          variant === "primary" &&
            "bg-black text-white hover:bg-[#ff6600] hover:text-black",
          variant === "secondary" &&
            "bg-white text-black hover:bg-[#ff6600] hover:text-black",
          variant === "ghost" && "border-transparent hover:border-black",
          size === "sm" && "h-8 px-3 text-xs",
          size === "md" && "h-12 px-6 text-sm",
          size === "lg" && "h-14 px-8 text-base",
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
