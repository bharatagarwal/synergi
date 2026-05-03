import { HeroUIProvider } from "@heroui/react";
import type { Preview } from "@storybook/react";
import "../src/index.css";

const PAGE_WASH = `
  radial-gradient(ellipse 60% 50% at 18% 12%, rgb(199 210 230 / 0.55) 0%, transparent 62%),
  radial-gradient(ellipse 55% 45% at 85% 88%, rgb(228 215 230 / 0.40) 0%, transparent 62%),
  radial-gradient(ellipse 70% 55% at 50% 50%, rgb(232 232 240 / 0.30) 0%, transparent 70%),
  #f6f7fb
`;

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: "synergi-glass",
      values: [
        { name: "synergi-glass", value: "transparent" },
        { name: "white", value: "#ffffff" },
        { name: "zinc", value: "#fafafa" },
      ],
    },
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <HeroUIProvider>
        <div
          className="font-sans text-zinc-900 min-h-[480px] w-full p-12"
          style={{ background: PAGE_WASH }}
        >
          <Story />
        </div>
      </HeroUIProvider>
    ),
  ],
};

export default preview;
