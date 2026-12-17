import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
const bundle = async (entry, extra = {}) =>
  (
    await build({
      entryPoints: [entry],
      write: false,
      bundle: true,
      minify: true,
      target: "es2022",
      ...extra,
    })
  ).outputFiles[0].text;
const logos = JSON.parse(
  await readFile("node_modules/@iconify-json/logos/icons.json", "utf8"),
);
const brands = Object.fromEntries(
  [
    "google-gmail",
    "slack-icon",
    "google-calendar",
    "hubspot",
    "github-icon",
    "google-gemini-icon",
  ].map((k) => {
    const i = logos.icons[k];
    return [
      k,
      "data:image/svg+xml;base64," +
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
            (i.width || logos.width) +
            " " +
            (i.height || logos.height) +
            '">' +
            i.body +
            "</svg>",
        ).toString("base64"),
    ];
  }),
);
const js = await bundle("src/main.jsx", {
    define: { BRANDS: JSON.stringify(brands) },
  }),
  css = await readFile("src/style.css", "utf8");
const font = (
  await readFile(
    "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  )
).toString("base64");
await mkdir("dist/server", { recursive: true });
await cp(".openai", "dist/.openai", { recursive: true });
await cp("drizzle", "dist/drizzle", { recursive: true });
await writeFile(
  "dist/server/index.js",
  await bundle("worker/index.js", {
    format: "esm",
    define: {
      ASSETS: JSON.stringify({
        "/app.js": js,
        "/app.css": css.replace("FONTDATA", font),
      }),
    },
  }),
);
