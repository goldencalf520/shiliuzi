import path from "node:path";
import { defineConfig, type UserConfigExport } from "@tarojs/cli";
import devConfig from "./dev";
import prodConfig from "./prod";

const { UnifiedWebpackPluginV5 } = require("weapp-tailwindcss/webpack");

/** Business rules shared with the web app (../src/shared) — compiled straight from the Next.js project */
const SHARED = path.resolve(__dirname, "..", "..", "src", "shared");

export default defineConfig<"webpack5">(async (merge) => {
  const base: UserConfigExport<"webpack5"> = {
    projectName: "shiliuzi-miniapp",
    date: "2026-9-29",
    designWidth: 375,
    deviceRatio: { 640: 2.34 / 2, 750: 1, 375: 2, 828: 1.81 / 2 },
    sourceRoot: "src",
    outputRoot: `dist/${process.env.TARO_ENV}`,
    plugins: ["@tarojs/plugin-html"],
    defineConstants: {},
    alias: {
      "@": path.resolve(__dirname, "..", "src"),
      "@shared": SHARED,
    },
    copy: { patterns: [{ from: "src/assets/tab/", to: `dist/${process.env.TARO_ENV}/assets/tab/` }], options: {} },
    framework: "react",
    compiler: { type: "webpack5", prebundle: { enable: false } },
    cache: { enable: false },
    mini: {
      compile: { include: [SHARED] },
      postcss: {
        pxtransform: { enable: true, config: {} },
        cssModules: { enable: false },
      },
      webpackChain(chain) {
        chain.merge({
          plugin: {
            install: {
              plugin: UnifiedWebpackPluginV5,
              args: [{ appType: "taro", rem2rpx: true }],
            },
          },
        });
      },
    },
    h5: {
      publicPath: "/",
      staticDirectory: "static",
      compile: { include: [SHARED] },
      router: { mode: "hash" },
      devServer: {
        port: 10086,
        // H5 preview talks to the local Next.js server through this proxy
        proxy: {
          "/api": { target: "http://localhost:3000", changeOrigin: true },
          "/images": { target: "http://localhost:3000", changeOrigin: true },
        },
      },
      postcss: {
        autoprefixer: { enable: true, config: {} },
        cssModules: { enable: false },
      },
    },
  };
  if (process.env.NODE_ENV === "development") return merge({}, base, devConfig);
  return merge({}, base, prodConfig);
});
