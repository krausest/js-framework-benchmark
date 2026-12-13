import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build, transform } from "esbuild";
import { compileClient } from "hydro-js-integrations/compiler";
import { minify } from "terser";

await mkdir("build", { recursive: true });
const bundle = await build({
  entryPoints: ["src/app.ts"],
  outfile: "build/app.js",
  write: false,
  bundle: true,
  minify: true,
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
          const contents = await compileClient(code, { entries: ["Row"], filename: path });
          return { contents, loader: "js" };
        });
      },
    },
  ],
});

// esbuild cannot propagate constants across module-level state of the bundled runtime; terser can.
// reduce_funcs is off because it turns hot helpers into per-call IIFEs, which made row creation about 10% slower.
const { code } = await minify(bundle.outputFiles[0].text, {
  module: true,
  ecma: 2022,
  compress: { passes: 3, reduce_funcs: false },
});
await writeFile("build/app.js", code!);

const html = await readFile("src/index.html", "utf8");
await writeFile("build/index.html", html.replace(/>\s+</g, "><").trim());
