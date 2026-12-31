import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import * as esbuild from "esbuild";

mkdirSync("dist", { recursive: true });
await esbuild.build({
  entryPoints: ["client/src/main.tsx"],
  bundle: true,
  minify: true,
  format: "iife",
  jsx: "automatic",
  outfile: "dist/app.js",
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".css": "empty" },
});
execSync(
  "npx @tailwindcss/cli -i client/src/theme.css -o dist/app.css --minify",
  { stdio: "inherit" },
);
copyFileSync("public/index.html", "dist/index.html");
console.log("build done");
