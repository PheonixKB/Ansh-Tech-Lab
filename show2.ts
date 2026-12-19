import fs from "fs";
const s = fs.readFileSync("src/pages/index.astro", "utf8");
console.log("len", s.length);
console.log(s.slice(0, 400));
console.log("...tail...", JSON.stringify(s.slice(-400)));