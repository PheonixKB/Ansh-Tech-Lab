import { readFileSync } from "fs";
const txt = readFileSync(
  "C:\\Projects\\Ansh-Tech-Lab\\ansh-tech-labs\\dist\\_astro\\Layout.astro_astro_type_script_index_0_lang.D1kb8jxk.js",
  "utf8",
);
for (const name of ["solutionEyebrow", "solutionCards", "buildMainTimelines"]) {
  const i = txt.indexOf(name);
  console.log("=====", name, "count", txt.split(name).length - 1, "idx", i);
  if (i >= 0) console.log(txt.slice(Math.max(0, i - 400), i + 300));
}