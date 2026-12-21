import { defineConfig } from "vite";
import { colvia } from "@colvia/vite-plugin";
import { dom } from "@colvia/dom/compiler";

export default defineConfig({
  base: "/frameworks/keyed/colvia/dist/",
  plugins: [colvia({ backend: dom() })],
});
