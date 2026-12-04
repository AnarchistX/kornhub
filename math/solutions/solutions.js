/* Solutions page: renders window.SOLUTIONS as step-by-step cards with hints, reveal, figures, and progress. */
(function () {
  "use strict";
  const list = M.$("#list"), jump = M.$("#jump");
  const TOOL = {
    dist: ["Distance", "dist"], mid: ["Midpoint", "mid"], slope: ["Slope", "slope"],
    proof: ["Proof", "proof"], place: ["Placement", ""], algebra: ["Algebra/Angles", ""],
  };
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const idOf = (s) => (s.src === "hw" ? "p" + s.n : slug(s.n));
  const understood = () => M.store.get("understood", {});
  let filter = M.store.get("solFilter", "assigned");

  function card(s) {
    const id = idOf(s);
    const el = M.el("article", { class: "prob card" + (s.assigned ? " assigned" : ""), id, "data-src": s.src });
    const isLong = String(s.n).length > 3;
    const chips = (s.tools || []).map((t) => `<span class="chip ${TOOL[t][1]}">${TOOL[t][0]}</span>`).join("");
    const figs = s.figs || (s.fig ? [s.fig] : []);
    const hasFig = figs.length || s.interactive;
    el.innerHTML = `
      <div class="prob-head">
        <div class="pnum${isLong ? " long" : ""}">${s.src === "hw" ? "#" + s.n : M.esc(s.n)}</div>
        <div style="flex:1;min-width:0">
          <span class="src-pill">${s.src === "hw" ? "Homework · p. " + (+s.n <= 17 ? 277 : 278) + (s.assigned ? " · ⭐ assigned" : "") : s.src === "book" ? "Lesson example" : "Class notes"}</span>
          <h3>${M.esc(s.title)}</h3>
          <div class="meta-chips">${chips}</div>
        </div>
      </div>
      <div class="prob-body${hasFig ? " has-fig" : ""}">
        ${hasFig ? `<div class="figcol"><div class="figs ${figs.length > 1 ? "figs-2" : ""}"></div>${s.interactive ? '<div class="explore"></div>' : ""}</div>` : ""}
        <div>
          <p class="q">${M.esc(s.q)}</p>
          <div class="ctrls">
            <button class="btn btn-sm btn-hi" data-act="hint">💡 Hint</button>
            <button class="btn btn-sm btn-primary" data-act="next">Next step ▸</button>
            <button class="btn btn-sm" data-act="all">Show all</button>
            <button class="btn btn-sm btn-ghost" data-act="reset">Reset</button>
          </div>
          <div class="note hintbox"><span class="callout-title">Hint</span>${M.md(s.hint || "")}</div>
          <ol class="steps">${s.steps.map((st) => `<li class="hidden">${M.md(st)}</li>`).join("")}</ol>
          <div class="after">
            ${s.table ? `<div class="table-wrap proof"><table class="proof-table"><thead><tr><th>Statements</th><th>Reasons</th></tr></thead><tbody>${s.table.map((r) => `<tr><td>${M.esc(r[0])}</td><td>${M.esc(r[1])}</td></tr>`).join("")}</tbody></table></div>` : ""}
            <div class="answer"><span class="label">Answer</span>${M.md(s.answer)}</div>
            ${s.why ? `<div class="why"><span class="label">Why it works</span>${M.md(s.why)}</div>` : ""}
            ${s.trap ? `<div class="warn"><span class="callout-title">Watch out</span>${M.md(s.trap)}</div>` : ""}
            <div class="row mt1"><button class="btn btn-sm understood-btn" data-act="got" aria-pressed="false">✓ I get this one</button><span class="faint" style="font-size:.9rem">Can you explain it out loud? That's the real test.</span></div>
          </div>
        </div>
      </div>`;
    // figures
    const figHost = el.querySelector(".figs");
    const drawFigs = (after) => { if (!figHost) return; figHost.innerHTML = ""; figs.forEach((f) => { const d = M.el("div"); figHost.appendChild(d); M.figure(d, f, { after }); }); };
    drawFigs(false);
    if (s.interactive === "explore") exploreWidget(el.querySelector(".explore"));
    // controls
    const steps = M.$$(".steps > li", el), after = el.querySelector(".after"), hint = el.querySelector(".hintbox");
    const nextBtn = el.querySelector('[data-act="next"]');
    let shown = 0;
    const finish = () => { after.classList.add("show"); nextBtn.disabled = true; nextBtn.textContent = "All steps shown ✓"; drawFigs(true); M.progress.mark("sol:" + id); };
    const reveal = (n) => {
      for (let i = shown; i < Math.min(n, steps.length); i++) { steps[i].classList.remove("hidden"); steps[i].classList.add("reveal"); }
      shown = Math.min(n, steps.length);
      if (shown >= steps.length) finish();
      else nextBtn.textContent = `Next step ▸ (${shown}/${steps.length})`;
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.getAttribute("data-act");
      if (act === "hint") { hint.classList.toggle("show"); M.progress.mark("hint-used"); }
      if (act === "next") { reveal(shown + 1); if (shown < steps.length) steps[shown - 1].scrollIntoView({ block: "nearest", behavior: "smooth" }); }
      if (act === "all") reveal(steps.length);
      if (act === "reset") {
        shown = 0; steps.forEach((li) => { li.classList.add("hidden"); li.classList.remove("reveal"); });
        after.classList.remove("show"); hint.classList.remove("show"); nextBtn.disabled = false; nextBtn.textContent = "Next step ▸"; drawFigs(false);
      }
      if (act === "got") {
        const u = understood(); const on = !u[id];
        if (on) u[id] = Date.now(); else delete u[id];
        M.store.set("understood", u);
        b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "✓ Got it!" : "✓ I get this one";
        el.classList.toggle("understood", on);
        if (on) { M.sfx("good"); if (s.assigned && countAssigned() === window.ASSIGNED.length) { M.confetti(); M.sfx("win"); M.toast("All 15 assigned problems understood. Legend. 🏆", 3500); } }
        paintStats(); paintJump();
      }
    });
    if (understood()[id]) { el.classList.add("understood"); const b = el.querySelector('[data-act="got"]'); b.setAttribute("aria-pressed", "true"); b.textContent = "✓ Got it!"; }
    return el;
  }

  /* Explore It (p. 273): drag C up and down the y-axis */
  function exploreWidget(host) {
    const P = new M.Plane(host, { xmin: -5, xmax: 5, ymin: -7, ymax: 7, width: 440, numStep: 2 });
    const out = M.el("div", { class: "explore-out card flat mt1", "aria-live": "polite" });
    host.appendChild(out);
    const A = [-3, 0], B = [3, 0];
    const draw = () => {
      P.clear();
      const c = C.y, Cp = [0, c];
      if (Math.abs(c) < 0.05) { P.seg(A, B, { color: "bad", width: 4 }); }
      else { P.poly([A, B, Cp], { fill: "dist" }); P.seg(A, Cp, { color: "dist", width: 4, ticks: 1 }); P.seg(B, Cp, { color: "dist", width: 4, ticks: 1 }); }
      P.dot(A, { label: "A(−3, 0)", pos: "sw" }); P.dot(B, { label: "B(3, 0)", pos: "se" });
      P.label(Cp, "C(0, " + M.fmt(c) + ")", c >= 0 ? "e" : "e");
      const L = Math.sqrt(9 + c * c), eq = Math.abs(L - 6) < 0.02;
      out.innerHTML = Math.abs(c) < 0.05
        ? `<b>C is at the origin:</b> no triangle, just a flat segment. Move C up or down!`
        : `AC = √(9 + ${M.fmt(c)}²) ≈ <b>${L.toFixed(2)}</b><br>BC = √(9 + ${M.fmt(c)}²) ≈ <b>${L.toFixed(2)}</b><br>AB = <b>6</b> → ${eq ? "<b class='c-mid'>Equilateral! (c = ±3√3 ≈ ±5.20)</b>" : "<b class='c-dist'>isosceles (AC = BC)</b>"}`;
    };
    const C = P.handle(0, 4, { label: "C", color: "dist", lockX: 0, snap: 0.1, onMove: draw });
    draw();
    const row = M.el("div", { class: "row mt1" });
    row.innerHTML = `<button class="btn btn-sm" data-c="up">Make it equilateral ▲</button><button class="btn btn-sm" data-c="down">Equilateral ▼</button>`;
    host.appendChild(row);
    row.addEventListener("click", (e) => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      C.snap = 0; C.set(0, (b.getAttribute("data-c") === "up" ? 1 : -1) * 3 * Math.sqrt(3)); C.snap = 0.1;
      M.sfx("good");
    });
  }

  function countAssigned() { const u = understood(); return window.ASSIGNED.filter((n) => u["p" + n]).length; }
  function paintStats() {
    const n = countAssigned(), tot = window.ASSIGNED.length;
    M.$("#statText").textContent = `${n} of ${tot} assigned understood`;
    M.$("#statBar").style.width = (100 * n) / tot + "%";
  }
  function visible(s) {
    if (filter === "assigned") return s.assigned;
    return s.src === filter;
  }
  function paintJump() {
    const u = understood();
    jump.innerHTML = window.SOLUTIONS.filter(visible).map((s) => {
      const id = idOf(s);
      return `<a href="#${id}" class="${s.assigned ? "as" : ""} ${u[id] ? "done" : ""}" title="${M.esc(s.title)}">${s.src === "hw" ? s.n : M.esc(s.n.replace("Notes ", "N").replace("Explore It", "Exp").replace("Ex ", "E").replace("SA ", "SA"))}</a>`;
    }).join("");
  }
  function render() {
    list.innerHTML = "";
    let lastGroup = null;
    window.SOLUTIONS.filter(visible).forEach((s) => {
      if (s.group !== lastGroup) {
        lastGroup = s.group;
        list.appendChild(M.el("div", { class: "group-title" }, `<h2>${M.esc(s.group)}</h2>`));
      }
      list.appendChild(card(s));
    });
    M.$$("#filterTabs button").forEach((b) => b.setAttribute("aria-selected", b.getAttribute("data-f") === filter ? "true" : "false"));
    M.$("#assignNote").style.display = filter === "assigned" ? "" : "none";
    paintJump(); paintStats();
  }
  M.$("#filterTabs").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    filter = b.getAttribute("data-f"); M.store.set("solFilter", filter); render();
  });
  // deep links like #p16 or #ex-4: switch to the right tab and open it
  function openHash() {
    const id = decodeURIComponent(location.hash.slice(1)); if (!id || id === "top") return;
    const s = window.SOLUTIONS.find((x) => idOf(x) === id); if (!s) return;
    if (!visible(s)) { filter = s.assigned ? "assigned" : s.src; render(); }
    const el = document.getElementById(id);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
  render();
  window.addEventListener("hashchange", openHash);
  openHash();
})();
