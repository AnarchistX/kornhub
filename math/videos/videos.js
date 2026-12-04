(function () {
  "use strict";
  const LESSONS = [
    { id: "v1", title: "The big idea", sub: "Coordinate proofs in about 3 minutes", next: [["Try #17 yourself", "/math/solutions/#p17"], ["Play Which Tool?", "/math/games/which-tool/"]] },
    { id: "v2", title: "Distance = Pythagoras", sub: "The Distance Formula is just a right triangle", next: [["Drag points in the Distance explorer", "/math/learn/#tools"], ["Do #11", "/math/solutions/#p11"]] },
    { id: "v3", title: "Midpoint & Slope", sub: "Two tools, and exactly what each one proves", next: [["Do #16", "/math/solutions/#p16"], ["Try #19 (rectangle?)", "/math/solutions/#p19"]] },
    { id: "v4", title: "Placing figures like a pro", sub: "The 4 placement rules from your notes", next: [["Play Smart Placement", "/math/games/placement/"], ["Do #2, #4, #8", "/math/solutions/#p2"]] },
    { id: "v5", title: "Why letters?", sub: "One proof for every triangle", next: [["Play with the Explore It", "/math/solutions/#explore-it"], ["Slide h and k", "/math/learn/#letters"]] },
    { id: "v6", title: "A full proof, start to finish", sub: "Exercise 15, the way your teacher wants it", next: [["Play Proof Builder", "/math/games/proof-builder/"], ["Do #15 and #16", "/math/solutions/#p15"]] },
  ];
  const video = M.$("#player"), live = M.$("#livecap"), tr = M.$("#transcript");
  let cues = [], cur = null, capsOn = M.store.get("capsOn", true), marked = false;

  const fmtT = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  function parseVTT(txt) {
    const out = [];
    const toS = (t) => { const [h, m, s] = t.split(":"); return +h * 3600 + +m * 60 + parseFloat(s); };
    txt.replace(/\r/g, "").split("\n\n").forEach((block) => {
      const lines = block.trim().split("\n");
      const i = lines.findIndex((l) => l.includes("-->"));
      if (i < 0) return;
      const [a, b] = lines[i].split("-->").map((x) => toS(x.trim().split(" ")[0]));
      out.push({ start: a, end: b, text: lines.slice(i + 1).join(" ") });
    });
    return out;
  }
  async function load(id, autoplay) {
    const L = LESSONS.find((l) => l.id === id) || LESSONS[0];
    cur = L; marked = M.progress.has("video:" + L.id);
    video.innerHTML = "";
    video.poster = `/math/videos/${L.id}.jpg`;
    video.src = `/math/videos/${L.id}.mp4`;
    const track = document.createElement("track");
    track.kind = "captions"; track.label = "English"; track.srclang = "en"; track.src = `/math/videos/${L.id}.vtt`;
    video.appendChild(track);
    // keep the native caption track hidden; we draw our own big caption line below the video
    track.addEventListener("load", () => { try { video.textTracks[0].mode = "hidden"; } catch (e) {} });
    try { if (video.textTracks[0]) video.textTracks[0].mode = "hidden"; } catch (e) {}
    video.playbackRate = M.store.get("rate", 1);
    M.$("#nowTitle").textContent = `Transcript · Lesson ${L.id.slice(1)}: ${L.title}`;
    live.textContent = "Press play ▶";
    try { cues = parseVTT(await (await fetch(`/math/videos/${L.id}.vtt`)).text()); } catch (e) { cues = []; }
    tr.innerHTML = cues.map((c, i) => `<button data-i="${i}"><span class="ts">${fmtT(c.start)}</span><span>${M.esc(c.text)}</span></button>`).join("");
    M.$$(".lesson").forEach((el) => el.classList.toggle("cur", el.getAttribute("data-id") === L.id));
    M.$("#nextUp").innerHTML = `<div class="card flat"><b>After this lesson:</b> ${L.next.map(([t, h]) => `<a class="btn btn-sm" style="margin:4px 6px 0 0" href="${h}">${t} →</a>`).join("")}</div>`;
    if (location.hash !== "#" + L.id) history.replaceState(null, "", "#" + L.id);
    if (autoplay) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
  }
  let lastIdx = -1;
  video.addEventListener("timeupdate", () => {
    const t = video.currentTime;
    const i = cues.findIndex((c) => t >= c.start && t < c.end + 0.25);
    if (i !== lastIdx) {
      lastIdx = i;
      live.textContent = i >= 0 ? cues[i].text : "";
      M.$$("button", tr).forEach((b, j) => b.classList.toggle("cur", j === i));
      const b = tr.querySelector(`button[data-i="${i}"]`);
      if (b) { const top = b.offsetTop - tr.clientHeight / 2 + b.clientHeight / 2; tr.scrollTo({ top, behavior: "smooth" }); }
    }
    if (!marked && video.duration && t / video.duration > 0.8) {
      marked = true; M.progress.mark("video:" + cur.id); paintLessons(); M.toast("Lesson " + cur.id.slice(1) + " watched ✓", 1800);
    }
  });
  video.addEventListener("ended", () => {
    const i = LESSONS.indexOf(cur);
    if (i < LESSONS.length - 1) live.innerHTML = `Nice! Next up: <a href="#${LESSONS[i + 1].id}">Lesson ${i + 2}: ${LESSONS[i + 1].title} →</a>`;
    else { live.textContent = "That's all 6 lessons. You're ready for the practice test! 🎉"; M.confetti(); }
  });
  tr.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (!b) return; video.currentTime = cues[+b.getAttribute("data-i")].start + 0.01; const p = video.play(); if (p && p.catch) p.catch(() => {}); });
  const capBtn = M.$("#capBtn");
  const paintCaps = () => { live.classList.toggle("off", !capsOn); capBtn.classList.toggle("on", capsOn); capBtn.textContent = "Captions: " + (capsOn ? "on" : "off"); capBtn.setAttribute("aria-pressed", capsOn); };
  capBtn.addEventListener("click", () => { capsOn = !capsOn; M.store.set("capsOn", capsOn); paintCaps(); });
  paintCaps();
  M.$$("[data-rate]").forEach((b) => {
    if (+b.getAttribute("data-rate") === M.store.get("rate", 1)) { M.$$("[data-rate]").forEach((x) => x.classList.remove("on")); b.classList.add("on"); }
    b.addEventListener("click", () => { const r = +b.getAttribute("data-rate"); video.playbackRate = r; M.store.set("rate", r); M.$$("[data-rate]").forEach((x) => x.classList.toggle("on", x === b)); });
  });
  function paintLessons() {
    M.$("#lessons").innerHTML = LESSONS.map((L, i) => `<button class="card lesson${cur && cur.id === L.id ? " cur" : ""}" data-id="${L.id}"><img src="/math/videos/${L.id}.jpg" alt="" loading="lazy"><div class="body"><h3>${i + 1}. ${M.esc(L.title)}</h3><div class="muted" style="font-size:.92rem">${M.esc(L.sub)}</div><div class="meta"><span id="dur-${L.id}"></span>${M.progress.has("video:" + L.id) ? '<span class="done">✓ watched</span>' : "<span>not yet</span>"}</div></div></button>`).join("");
  }
  M.$("#lessons").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (!b) return; load(b.getAttribute("data-id"), true); window.scrollTo({ top: M.$(".player-wrap").offsetTop - 80, behavior: "smooth" }); });
  window.addEventListener("hashchange", () => { const id = location.hash.slice(1); if (LESSONS.some((l) => l.id === id) && (!cur || cur.id !== id)) load(id, false); });
  paintLessons();
  const start = location.hash.slice(1);
  load(LESSONS.some((l) => l.id === start) ? start : "v1", false);
})();
