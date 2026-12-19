import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  args: ["--headless=new"],
});
const p = await b.newPage({
  viewport: { width: 1900, height: 970 },
  reducedMotion: "no-preference",
});
const reqs: string[] = [];
p.on("request", (r) => {
  if (r.resourceType() === "document") reqs.push(r.url());
});
p.on("response", (r) => {
  if (r.status() >= 400) reqs.push("ERR " + r.status() + " " + r.url());
});
await p.goto("http://localhost:4321/", { waitUntil: "domcontentloaded" });
await p.waitForTimeout(2000);
console.log(reqs.slice(0, 10));
console.log("bodyLen", await p.evaluate(() => document.body.innerHTML.length));
console.log("title", await p.title());
await b.close();