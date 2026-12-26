import { ScrollSmoother } from "gsap/ScrollSmoother";

// Home only: crosshair cursor, hero scope drift and stacked product cards (small screens).
const home = document.querySelector<HTMLElement>(".home-page");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (home && !calm && matchMedia("(pointer: fine)").matches) {
  const cursor = document.createElement("div");
  cursor.className = "atl-cursor";
  cursor.setAttribute("aria-hidden", "true");
  const ring = document.createElement("i");
  const label = document.createElement("b");
  cursor.append(ring, label);
  document.body.append(cursor);
  const drift = home.querySelector<SVGGElement>(".scope-tilt");
  let tx = -100;
  let ty = -100;
  let x = tx;
  let y = ty;

  addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    const target = e.target as Element;
    cursor.classList.toggle(
      "is-on",
      !!target.closest("a, button, summary, input, select, textarea"),
    );
    if (drift) {
      const atHero = scrollY < 80;
      const dx = atHero ? (tx / innerWidth - 0.5) * -22 : 0;
      const dy = atHero ? (ty / innerHeight - 0.5) * -22 : 0;
      drift.style.transform = `translate(${dx}px, ${dy}px)`;
    }
  });

  const tick = () => {
    const dx = (tx - x) * 0.2;
    const dy = (ty - y) * 0.2;
    x += dx;
    y += dy;
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    const speed = Math.min(99, Math.round(Math.hypot(dx, dy)));
    if (speed) {
      const heading =
        Math.round((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      label.textContent = `SPD ${String(speed).padStart(2, "0")} · HDG ${String(heading).padStart(3, "0")}°`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const drawer = matchMedia(
  "(max-width: 767px) and (min-height: 500px) and (prefers-reduced-motion: no-preference)",
);
const cards = home
  ? [...home.querySelectorAll<HTMLElement>(".solution-stack > li")]
  : [];
const stack = () =>
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    let p = 0;
    if (drawer.matches && next) {
      const gap =
        next.getBoundingClientRect().top - card.getBoundingClientRect().top;
      p = Math.min(1, Math.max(0, 1 - gap / card.offsetHeight));
    }
    card.style.scale = p ? String(1 - p * 0.06) : "";
  });
addEventListener("scroll", () => requestAnimationFrame(stack), {
  passive: true,
});

// "/#about" and "/#contact" on the home page: the staged scroll resets to the top on
// load and its own handler only sees "#..." links, so jump to these here.
function jumpTo(hash: string, smooth: boolean) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  const smoother = ScrollSmoother.get();
  if (smoother) smoother.scrollTo(target, smooth, "top 64px");
  else target.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
}
if (home) {
  document.addEventListener("click", (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>(
      "a[href*='#']",
    );
    if (!link?.hash || link.pathname !== location.pathname) return;
    if (!["#about", "#contact"].includes(link.hash)) return;
    e.preventDefault();
    history.pushState(null, "", link.hash);
    jumpTo(link.hash, !calm);
  });
  addEventListener("load", () => {
    if (!location.hash) return;
    const wait = () => {
      if (document.querySelector(".is-prestaged")) requestAnimationFrame(wait);
      else setTimeout(() => jumpTo(location.hash, false), 300);
    };
    wait();
  });
}
