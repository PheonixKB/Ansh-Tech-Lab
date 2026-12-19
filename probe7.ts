import { readdirSync, readFileSync } from "fs";
import { join } from "path";
const dir = "C:\\Projects\\Ansh-Tech-Lab\\ansh-tech-labs\\dist\\_astro";
const files = readdirSync(dir).filter((f) => f.startsWith("Layout"));
const txt = readFileSync(join(dir, files[0]), "utf8");
const i = txt.indexOf("solutionEyebrowWords");
console.log(txt.slice(i - 1500, i + 600));