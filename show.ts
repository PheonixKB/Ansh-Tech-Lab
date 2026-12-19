import fs from "fs";
const t = fs.readFileSync("build.log", "utf8");
const clean = t.replace(/\u0000/g, "");
console.log(clean.slice(clean.length - 2000));