import { readFileSync } from "fs";
const txt = readFileSync(
  "C:\\Projects\\Ansh-Tech-Lab\\ansh-tech-labs\\dist\\_astro\\Layout.astro_astro_type_script_index_0_lang.PMMGWpqc.js",
  "utf8",
);
const i = txt.indexOf("solutionEyebrow");
console.log("idx", i);
const j = txt.indexOf("solutionCards");
console.log("cards idx", j);
console.log(txt.slice(Math.max(0, j - 500), j + 800));