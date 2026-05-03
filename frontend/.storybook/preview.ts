import type { Preview } from "@storybook/react";
import "../src/index.css";

const preview: Preview = {
  parameters: {
    backgrounds: {
      default: "light",
      values: [
        { name: "light", value: "#fafaf9" },
        { name: "white", value: "#ffffff" },
      ],
    },
    layout: "centered",
  },
};

export default preview;
