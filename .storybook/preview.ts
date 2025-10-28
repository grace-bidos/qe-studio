import type { Preview } from "@storybook/react";

import "../apps/web/src/styles/globals.css";

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    darkMode: {
      current: "light",
      classTarget: "html",
      darkClass: "dark",
      stylePreview: true,
    },
  },
};

export default preview;
