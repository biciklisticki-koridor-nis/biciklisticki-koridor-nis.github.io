// Naslovna: smena fotografija u zaglavlju, meni, harmonika analiza,
// vrteška galerije i pojavljivanje sekcija pri skrolu.
// Podatke (brojke, mapa, anketa, galerija) puni app.js.

(function () {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- zaglavlje: smena fotografija ----------
  const SLIDE_MS = 7000;
  const slides = [...document.querySelectorAll(".nk-slide")];
  const prog = document.getElementById("nk-hero-progress");
  const cap = document.getElementById("nk-hero-cap");
  let cur = 0, timer = null;
  document.documentElement.style.setProperty("--nk-slide-ms", SLIDE_MS + "ms");

  const dots = slides.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Fotografija " + (i + 1));
    b.addEventListener("click", () => { go(i); });
    prog.appendChild(b);
    return b;
  });
  prog.removeAttribute("aria-hidden");

  function go(i) {
    const n = slides.length;
    cur = (i + n) % n;
    slides.forEach((s, k) => s.classList.toggle("is-active", k === cur));
    dots.forEach((d, k) => {
      d.classList.remove("is-active");
      d.classList.toggle("is-done", k < cur);
    });
    void dots[cur].offsetWidth;          // ponovo pokreni animaciju trake
    dots[cur].classList.add("is-active");
    const img = slides[cur].querySelector("img");
    if (img && img.loading === "lazy") img.loading = "eager";
    const next = slides[(cur + 1) % n].querySelector("img");
    if (next && next.loading === "lazy") next.loading = "eager";
    cap.style.opacity = 0;
    setTimeout(() => { cap.textContent = slides[cur].dataset.cap || ""; cap.style.opacity = 1; }, 300);
    clearTimeout(timer);
    timer = setTimeout(() => go(cur + 1), SLIDE_MS);
  }
  if (slides.length) go(0);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(timer); else go(cur);
  });

  // ---------- navigacija ----------
  const nav = document.getElementById("nk-nav");
  const hero = document.querySelector(".nk-hero");
  // Meni nestaje dok se skroluje nadole, a vraća se čim se krene nagore
  // ili se stigne blizu vrha strane.
  let lastY = window.scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY);
    nav.classList.toggle("is-scrolled", y > hero.offsetHeight - 90);
    const dy = y - lastY;
    if (Math.abs(dy) < 6) return;          // sitni trzaji (npr. iOS odskok) ne menjaju stanje
    const menuOpen = !document.getElementById("nk-menu").hidden;
    nav.classList.toggle("is-hidden", dy > 0 && y > 80 && !menuOpen);
    lastY = y;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  const menuBtn = document.getElementById("nk-menu-btn");
  const menu = document.getElementById("nk-menu");
  const setMenu = (open) => { menu.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.textContent = open ? "Zatvori" : "Meni"; };
  menuBtn.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });

  // ---------- harmonika analiza ----------
  const acc = document.getElementById("nk-acc");
  const photo = document.querySelector("#nk-acc-photo img");
  acc.addEventListener("click", (e) => {
    const head = e.target.closest(".nk-acc-head");
    if (!head) return;
    const item = head.parentElement;
    if (item.classList.contains("is-open")) return;
    acc.querySelectorAll(".nk-acc-item").forEach((it) => {
      const open = it === item;
      it.classList.toggle("is-open", open);
      it.querySelector(".nk-acc-head").setAttribute("aria-expanded", String(open));
      it.querySelector(".nk-acc-body").hidden = !open;
    });
    const src = item.dataset.img;
    if (photo && src && photo.getAttribute("src") !== src) {
      photo.classList.add("is-swapping");
      const pre = new Image();
      pre.onload = pre.onerror = () => setTimeout(() => {
        photo.src = src; photo.alt = item.dataset.alt || "";
        requestAnimationFrame(() => photo.classList.remove("is-swapping"));
      }, reduce ? 0 : 280);
      pre.src = src;
    }
  });

  // ---------- galerija kao vrteška ----------
  const track = document.getElementById("gallery-grid");
  const prev = document.getElementById("gal-prev");
  const next = document.getElementById("gal-next");
  const counter = document.getElementById("gal-counter");
  const visibleItems = () => [...track.querySelectorAll(".gallery-item")].filter((el) => el.style.display !== "none");
  function step() {
    const it = visibleItems()[0];
    return it ? it.getBoundingClientRect().width + 14 : 300;
  }
  function updateCounter() {
    const items = visibleItems();
    if (!items.length) { counter.textContent = "—"; return; }
    const left = track.getBoundingClientRect().left + parseFloat(getComputedStyle(track).paddingLeft);
    let first = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].getBoundingClientRect().right > left + 20) { first = i; break; }
    }
    counter.textContent = (first + 1) + " / " + items.length;
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  }
  prev.addEventListener("click", () => track.scrollBy({ left: -step() * 2, behavior: reduce ? "auto" : "smooth" }));
  next.addEventListener("click", () => track.scrollBy({ left: step() * 2, behavior: reduce ? "auto" : "smooth" }));
  let raf = 0;
  track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateCounter); }, { passive: true });
  window.addEventListener("resize", updateCounter);
  // app.js puni galeriju i filtere asinhrono
  new MutationObserver(() => { updateCounter(); }).observe(track, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
  document.getElementById("gallery-filters").addEventListener("click", () => {
    setTimeout(() => { track.scrollTo({ left: 0 }); updateCounter(); }, 0);
  });

  // ---------- pojavljivanje pri skrolu ----------
  if (!reduce && "IntersectionObserver" in window) {
    document.body.classList.add("nk-anim");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  }
})();
