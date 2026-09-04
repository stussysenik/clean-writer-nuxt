import type { Config } from "tailwindcss"

export default {
  content: [
    "./app.vue",
    "./pages/**/*.vue",
    "./components/**/*.vue",
    "./composables/**/*.ts",
    "./utils/**/*.ts",
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"Space Mono"', '"Noto Sans TC"', '"Noto Sans SC"', "ui-monospace", "monospace"],
        sans: ['"Noto Sans TC"', '"Noto Sans SC"', "system-ui", "sans-serif"],
        serif: ["Georgia", '"Noto Serif TC"', "ui-serif", "serif"],
      },
      spacing: {
        // Golden-ratio spacing scale
        "0": "0",
        "1": "4px",
        "2": "6px",
        "3": "10px",
        "4": "16px",
        "5": "26px",
        "6": "42px",
        "7": "68px",
        "8": "110px",
        touch: "44px",
      },
      transitionTimingFunction: {
        swift: "cubic-bezier(0.4, 0, 0.2, 1)",
        bounce: "cubic-bezier(0.34, 1.56, 0.64, 1)",
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      zIndex: {
        5: "5",
        50: "50",
        60: "60",
        70: "70",
        80: "80",
        90: "90",
        100: "100",
      },
    },
  },
  plugins: [],
} satisfies Config
