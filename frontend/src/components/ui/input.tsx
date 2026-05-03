import { cn } from "@/lib/utils";
import { type InputHTMLAttributes, forwardRef } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-bold uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            "h-12 w-full border-4 border-black bg-white px-4 text-sm font-medium",
            "placeholder:text-gray-400 placeholder:uppercase",
            "focus:outline-none focus:ring-4 focus:ring-[#ff6600]",
            "disabled:opacity-50",
            error && "border-[#ff0000] bg-red-50",
            className,
          )}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...props}
        />
        {error && (
          <p
            id={`${inputId}-error`}
            className="text-sm text-[#ff0000] font-bold uppercase"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";
