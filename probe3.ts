import { readdirSync, readFileSync } from "fs";
import { join } from "path";
const dir = "C:\\Projects\\Ansh-Tech-Lab\\ansh-tech-labs\\dist\\_astro";
const files = readdirSync(dir).filter((f) => f.endsWith(".js"));
console.log("js files", files.length);
for (const f of files) {
  const txt = readFileSync(join(dir, f), "utf8");
  if (!txt.includes("buildMainTimelines")) continue;
  console.log("FILE", f, "len", txt.length);
  for (const name of ["solutionEyebrow", "solutionCards"]) {
    const parts = txt.split(name);
    console.log(name, "count", parts.length - 1);
    if (parts.length > 1) {
      const i = txt.indexOf(name);
      console.log(txt.slice(Math.max(0, i - 300), i + 200));
    }
  }
}