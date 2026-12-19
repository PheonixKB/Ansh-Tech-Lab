import { readdirSync, readFileSync } from "fs";
import { join } from "path";
const dir = "C:\\Projects\\Ansh-Tech-Lab\\ansh-tech-labs\\dist\\_astro";
const files = readdirSync(dir).filter((f) => f.endsWith(".js"));
console.log("js files", files.length, files);
for (const f of files) {
  const txt = readFileSync(join(dir, f), "utf8");
  console.log(f, txt.length, txt.includes("buildMainTimelines"), txt.includes("solutionEyebrow"));
}