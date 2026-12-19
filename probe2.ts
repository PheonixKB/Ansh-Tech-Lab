import { chromium } from "playwright";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";
const b = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  args: ["--headless=new"],
});
const p = await b.newPage({
  viewport: { width: 1900, height: 970 },
  reducedMotion: "no-preference",
});
const errs: string[] = [];
p.on("pageerror", (e) => errs.push(e.message.slice(0, 200)));
await p.goto("http://localhost:4321/?partners-loop=6", {
  waitUntil: "networkidle",
});
await p.waitForTimeout(1500);
console.log("errs", errs);
const dir = "C:\\Projects\\Ansh-Tech-Lab\\ansh-tech-labs\\dist\\_astro";
const files = readdirSync(dir).filter((f) => f.endsWith(".js"));
console.log(files.length);
for (const f of files) {
  const txt = readFileSync(join(dir, f), "utf8");
  if (!txt.includes("buildMainTimelines")) continue;
  console.log("FILE", f);
  for (const name of ["solutionEyebrow", "solutionCards"]) {
    const i = txt.indexOf(name);
    console.log(name, "count", txt.split(name).length - 1, "idx", i);
    if (i > 0) console.log(txt.slice(i - 300, i + 150));
  }
}
await b.close();