import { heroui } from "@heroui/react";
import type { Config } from "tailwindcss";

// HeroUI is treated as plumbing here, not as a styling channel.
// All visual decisions live in this file's `theme.extend` block (consumed
// from JSX via Tailwind classes) and in src/index.css component layer.
// The heroui() plugin's theme is intentionally minimal — it only defines
// what HeroUI internals reference (focus ring, layout radius). No color
// palettes here: callsites style with explicit Tailwind classes, never via
// `color="primary"` props.
export default {
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        vivid: "18px",
      },
      boxShadow: {
        glass:
          "0 12px 36px rgb(15 23 42 / 0.08), 0 1px 2px rgb(15 23 42 / 0.04), inset 0 1px 0 rgb(255 255 255 / 0.85)",
        "glass-lg":
          "0 24px 60px rgb(15 23 42 / 0.10), 0 1px 2px rgb(15 23 42 / 0.04), inset 0 1px 0 rgb(255 255 255 / 0.92)",
        "vivid-button":
          "0 8px 22px rgb(15 23 42 / 0.22), inset 0 1px 0 rgb(255 255 255 / 0.18)",
      },
      backgroundImage: {
        "accent-vivid": "linear-gradient(135deg, #18181b 0%, #52525b 100%)",
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui({
      themes: {
        light: {
          colors: {
            focus: "#18181b",
          },
          layout: {
            radius: {
              small: "10px",
              medium: "14px",
              large: "18px",
            },
          },
        },
      },
    }),
  ],
} satisfies Config;
