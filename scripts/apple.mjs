import { spawnSync, execFile } from "node:child_process";
import { mkdirSync } from "node:fs";
export function apple() {
  if (process.platform !== "darwin" || process.env.SWAYLINE_APPLE === "off")
    return;
  mkdirSync(".cache", { recursive: true });
  const file = "./.cache/assistant";
  if (
    spawnSync(
      "swiftc",
      ["-parse-as-library", "native/Assistant.swift", "-o", file],
      { timeout: 90000 },
    ).status !== 0 ||
    spawnSync(file, ["--check"]).status !== 0
  )
    return;
  console.log("Apple Foundation Models available");
  return (input) =>
    new Promise((resolve, reject) => {
      const p = execFile(
        file,
        [],
        { timeout: 90000, maxBuffer: 50000 },
        (err, out) =>
          err ? reject(Error("Local model unavailable")) : resolve(out.trim()),
      );
      p.stdin.on("error", () => {});
      p.stdin.end(input);
    });
}
