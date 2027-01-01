import { mkdir, readFile, writeFile } from "node:fs/promises";
import { minify } from "@swc/core";
import { build, transform } from "esbuild";
import { compileClient } from "hydro-js-integrations/compiler";

await mkdir("build", { recursive: true });
const bundle = await build({
  entryPoints: ["src/app.ts"],
  outfile: "build/app.js",
  write: false,
  bundle: true,
  format: "esm",
  target: "esnext",
  plugins: [
    {
      name: "hydro-client-compiler",
      setup(builder) {
        builder.onLoad({ filter: /\/row\.tsx$/ }, async ({ path }) => {
          const source = await readFile(path, "utf8");
          const { code } = await transform(source, {
            loader: "tsx",
            jsxFactory: "h",
            sourcefile: path,
          });
          const contents = await compileClient(code, { entries: ["Row"], runtime: "auto", filename: path });
          return { contents, loader: "js" };
        });
      },
    },
  ],
});

// esbuild only bundles: SWC also propagates constants across the runtime's module-level state, and its output is smaller without a prior esbuild minify.
const { code } = await minify(bundle.outputFiles[0].text, {
  module: true,
  ecma: 2022,
  compress: { passes: 3 },
  mangle: { toplevel: true },
});
await writeFile("build/app.js", code);

const html = await readFile("src/index.html", "utf8");
await writeFile("build/index.html", html.replace(/>\s+</g, "><").trim());
