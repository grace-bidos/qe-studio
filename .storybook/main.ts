import path from "node:path";

import type { StorybookConfig } from "@storybook/react-webpack5";

const config: StorybookConfig = {
  stories: [
    "../apps/web/src/**/*.mdx",
    "../apps/web/src/**/*.stories.@(ts|tsx)",
  ],
  addons: ["@storybook/addon-essentials", "@storybook/addon-interactions"],
  framework: {
    name: "@storybook/react-webpack5",
    options: {},
  },
  docs: {
    autodocs: "tag",
  },
  webpackFinal: async (config) => {
    config.stats = {
      ...(config.stats ?? {}),
      errorDetails: true,
      children: true,
    };
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "~": path.resolve(__dirname, "../apps/web/src"),
    };
    config.resolve.extensions = Array.from(
      new Set([...(config.resolve.extensions ?? []), ".ts", ".tsx", ".js", ".jsx"]),
    );
    config.module = config.module ?? { rules: [] };
    config.module.rules = config.module.rules ?? [];
    config.module.rules.push({
      test: /\.[jt]sx?$/,
      exclude: /node_modules/,
      use: [
        {
          loader: require.resolve("babel-loader"),
          options: {
            presets: [
              require.resolve("@babel/preset-typescript"),
              [
                require.resolve("@babel/preset-react"),
                { runtime: "automatic", development: true },
              ],
            ],
            plugins: [require.resolve("@babel/plugin-transform-runtime")],
          },
        },
      ],
    });
    return config;
  },
};

export default config;
