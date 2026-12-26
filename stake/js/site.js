// Reveals and the download bar. Without this script the page is simply still.
(() => {
  const all = (selector) => [...document.querySelectorAll(selector)];

  const reveal = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.add("in");
      reveal.unobserve(target);
    }
  }, { threshold: 0.25 });
  all(".seen, .plays").forEach((el) => reveal.observe(el));

  const root = document.documentElement;
  const bar = document.querySelector(".bar");
  const shade = () => {
    bar.classList.toggle("on", scrollY > 8);
    root.classList.toggle("mid", scrollY > 8);
  };
  addEventListener("scroll", shade, { passive: true });
  shade();

  const last = document.querySelector(".last");
  if (last) {
    new IntersectionObserver(([entry]) => {
      root.classList.toggle("deep", entry.isIntersecting || entry.boundingClientRect.top < 0);
    }).observe(last);
  }

  // The bar at the bottom appears only while no other download button is on screen.
  const dock = document.querySelector(".dock");
  const floor = document.querySelector(".floor");
  const buttons = new Map(all("[data-get]").map((el) => [el, true]));
  if (!dock || !buttons.size) return;
  const watch = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) buttons.set(target, isIntersecting);
    const isNeeded = ![...buttons.values()].some(Boolean);
    dock.classList.toggle("on", isNeeded);
    floor.classList.toggle("on", isNeeded);
  });
  for (const el of buttons.keys()) watch.observe(el);
})();
