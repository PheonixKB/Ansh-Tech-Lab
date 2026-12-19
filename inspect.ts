import fs from "fs";
const p = "src/scripts/animation/index.ts";
const s = fs.readFileSync(p, "utf8");
const i = s.indexOf("const reveals: RevealCollections");
const j = s.indexOf("    };", i);
const block = s.slice(i, j + 6);
console.log("SECTION:", JSON.stringify(block.slice(120, 400)));