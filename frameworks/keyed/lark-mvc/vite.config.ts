import { defineConfig } from "vite";

export default defineConfig({
  base: "/frameworks/keyed/lark-mvc/dist/",
  build: {
    rolldownOptions: {
      output: {
        minify: true,
      },
    },
  },
});
