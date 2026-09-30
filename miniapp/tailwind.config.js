/** Design tokens mirror the web app (src/app/globals.css) so class names can be shared. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,js,ts,jsx,tsx}"],
  corePlugins: { preflight: false, container: false },
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fff1f5",
          100: "#ffe1ea",
          200: "#ffc2d5",
          300: "#ff94b5",
          400: "#ff5c8f",
          500: "#fc2a74",
          600: "#ec1263",
          700: "#c80a52",
          800: "#a30c47",
          900: "#870f3f",
        },
        "sky-brand": "#0684f6",
        page: "#f6f6f8",
        ink: "#1f1f24",
        muted: "#8a8a93",
        line: "#eeeef2",
      },
      borderRadius: { card: "16px" },
      boxShadow: {
        card: "0 2px 12px rgba(236, 18, 99, 0.05), 0 1px 3px rgba(0, 0, 0, 0.03)",
        float: "0 8px 24px rgba(236, 18, 99, 0.25)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #ff5a92 0%, #fc2a74 45%, #ec1263 100%)",
        "brand-soft": "linear-gradient(180deg, #ffe4ee 0%, #fff5f8 60%, #f6f6f8 100%)",
        "sky-gradient": "linear-gradient(135deg, #0684f6 0%, #05b8fd 100%)",
      },
    },
  },
  plugins: [],
};
