import { defineConfig } from "vite";
import { levia } from "@levia/vite-plugin";
import { dom } from "@levia/dom/compiler";

export default defineConfig({
  base: "/frameworks/keyed/levia/dist/",
  plugins: [levia({ backend: dom() })],
});
