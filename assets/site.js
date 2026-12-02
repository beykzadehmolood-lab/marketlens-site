// MarketLens - small effects shared by every page

// 1) Highlight the current page in the top menu
var page = location.pathname.split("/").pop() || "index.html";
document.querySelectorAll(".links a").forEach(function (a) {
  if (a.getAttribute("href") === page) {
    a.classList.add("active");
  }
});

// 2) Fade boxes in when they scroll into view
var observer = new IntersectionObserver(function (entries) {
  entries.forEach(function (entry) {
    if (entry.isIntersecting) {
      entry.target.classList.add("show");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach(function (el) {
  observer.observe(el);
});

// 3) Gold light that follows the mouse on the cards
document.querySelectorAll(".card").forEach(function (card) {
  card.addEventListener("mousemove", function (e) {
    var box = card.getBoundingClientRect();
    card.style.setProperty("--mx", (e.clientX - box.left) + "px");
    card.style.setProperty("--my", (e.clientY - box.top) + "px");
  });
});

// 4) Big numbers count up from zero
document.querySelectorAll("[data-count]").forEach(function (el) {
  var end = Number(el.getAttribute("data-count"));
  var start = null;
  function step(time) {
    if (start === null) { start = time; }
    var progress = Math.min((time - start) / 1600, 1);
    var eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(end * eased).toLocaleString("en-US");
    if (progress < 1) { requestAnimationFrame(step); }
  }
  requestAnimationFrame(step);
});