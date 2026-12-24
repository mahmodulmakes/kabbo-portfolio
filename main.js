const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

// Placeholder artwork per project kind, replaced by nothing until real video is added.
const art = {
  ui: `<rect x="40" y="30" width="240" height="140" rx="12" fill="#171b25"/><rect x="56" y="48" width="60" height="104" rx="6" fill="#222838"/><rect x="128" y="48" width="66" height="44" rx="6" fill="#7aa7ff"/><rect x="200" y="48" width="64" height="44" rx="6" fill="#222838"/><path d="M130 146 C160 146 165 108 195 118 S235 112 262 100" stroke="#ffb457" stroke-width="3" fill="none"/>`,
  talk: `<circle cx="160" cy="78" r="30" fill="#2b3346"/><path d="M100 170c4-40 30-54 60-54s56 14 60 54z" fill="#2b3346"/><rect x="92" y="146" width="62" height="14" rx="3" fill="#f3f5f9"/><rect x="160" y="146" width="68" height="14" rx="3" fill="#ffb457"/>`,
  doc: `<rect x="126" y="28" width="68" height="144" rx="14" fill="none" stroke="#7aa7ff" stroke-width="3"/><rect x="146" y="36" width="28" height="7" rx="3.5" fill="#7aa7ff"/><path d="M30 100h80M210 100h80" stroke="#ffb457" stroke-width="2" stroke-dasharray="2 8"/>`,
  ad: `<ellipse cx="160" cy="166" rx="76" ry="12" fill="#2b3346"/><rect x="130" y="70" width="60" height="94" rx="14" fill="#ffb457"/><rect x="144" y="48" width="32" height="24" rx="4" fill="#f3f5f9"/><rect x="142" y="102" width="36" height="34" rx="3" fill="#000" opacity=".35"/>`,
  script: `<g fill="#222838"><rect x="44" y="44" width="70" height="112" rx="8"/><rect x="125" y="44" width="70" height="112" rx="8"/><rect x="206" y="44" width="70" height="112" rx="8"/></g><rect x="125" y="44" width="70" height="112" rx="8" fill="none" stroke="#7aa7ff" stroke-width="2"/><g fill="#ffb457"><path d="M125 38l6 6-6 6-6-6zM195 150l6 6-6 6-6-6z"/></g>`
};

function embedUrl(url) {
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  return vm ? `https://player.vimeo.com/video/${vm[1]}?autoplay=1` : null;
}

function play(url) {
  const src = embedUrl(url);
  $("frame").replaceChildren(src
    ? el("iframe", { src, allow: "autoplay; fullscreen", title: "Project video" })
    : el("video", { src: url, controls: true, autoplay: true }));
  $("player").showModal();
}
$("close").onclick = () => $("player").close();
$("player").onclose = () => $("frame").replaceChildren();

for (const p of SITE.work) {
  const shot = p.video ? el("button", { type: "button", onclick: () => play(p.video) })
    : p.link ? el("a", { href: p.link, target: "_blank", rel: "noopener" })
    : el("div");
  shot.className = "shot";
  if (p.video || p.link) shot.setAttribute("aria-label", `Open ${p.title}`);
  shot.innerHTML = `<svg viewBox="0 0 320 200" aria-hidden="true">${art[p.kind] || art.ui}</svg>`;
  $("workList").append(el("article", { className: "piece" }, shot, el("h3", { textContent: p.title }), el("p", { textContent: p.text })));
}

for (const j of SITE.experience) {
  $("jobs").append(el("li", {}, el("strong", { textContent: j.place }), el("span", { textContent: j.role }), el("span", { textContent: j.when })));
}

for (const [group, list] of Object.entries(SITE.tools)) {
  $("tools").append(el("div", {}, el("dt", { textContent: group }), el("dd", { textContent: list.join(", ") })));
}

const { email, ...socials } = SITE.contact;
const links = [];
if (email) links.push(el("a", { href: `mailto:${email}`, textContent: "Email me" }));
for (const [name, url] of Object.entries(socials)) {
  if (url) links.push(el("a", { href: url, target: "_blank", rel: "noopener", textContent: name[0].toUpperCase() + name.slice(1) }));
}
$("links").append(...(links.length ? links : [el("p", { textContent: "Add your email and profile links in content.js." })]));
$("year").textContent = new Date().getFullYear();

// Timeline: the playhead position drives the headline's width.
// Each line is sized to fit, so the widest setting never overflows.
const head = $("headline");
function fit() {
  head.style.fontSize = "";
  head.style.setProperty("--stretch", "125%");
  const widest = Math.max(...[...head.children].map((s) => {
    const r = document.createRange();
    r.selectNodeContents(s);
    return r.getBoundingClientRect().width;
  }));
  const size = parseFloat(getComputedStyle(head).fontSize);
  if (widest > head.clientWidth) head.style.fontSize = `${size * head.clientWidth / widest}px`;
  set($("scrub").value / 1000);
}
function set(t) {
  head.style.setProperty("--stretch", `${62 + t * 63}%`);
  $("playhead").parentElement.parentElement.style.setProperty("--t", t);
}

let intro;
$("scrub").addEventListener("input", (e) => {
  cancelAnimationFrame(intro);
  set(e.target.value / 1000);
});

document.fonts.ready.then(() => {
  fit();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // One load sequence: play from condensed to the resting width.
  const start = performance.now();
  const step = (now) => {
    const p = Math.min((now - start) / 1400, 1);
    const t = 0.38 * (1 - Math.pow(1 - p, 3));
    $("scrub").value = t * 1000;
    set(t);
    if (p < 1) intro = requestAnimationFrame(step);
  };
  intro = requestAnimationFrame(step);
});
addEventListener("resize", fit);
