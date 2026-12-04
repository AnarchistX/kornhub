(function () {
  "use strict";
  /* ---------- hero: drag B; isosceles while B is on the perpendicular bisector ---------- */
  const P = new M.Plane("#heroPlane", { xmin: -1, xmax: 7, ymin: -1, ymax: 6, width: 460, numbers: true });
  const A = [0, 0], C = [6, 0];
  function lenTex(a, b) { const d2 = M.distSq(a, b); return { tex: M.sqrtTex(d2), val: Math.sqrt(d2) }; }
  function draw() {
    P.clear();
    const Bp = [B.x, B.y];
    P.seg([3, -0.6], [3, 5.6], { dash: true, color: "proof", width: 2 });
    const iso = Math.abs(B.x - 3) < 1e-9;
    P.poly([A, Bp, C], { fill: iso ? "mid" : "dist" });
    const ab = lenTex(A, Bp), bc = lenTex(Bp, C);
    P.seg(A, Bp, { color: "dist", width: 4, ticks: iso ? 1 : 0 });
    P.seg(Bp, C, { color: "dist", width: 4, ticks: iso ? 1 : 0 });
    P.seg(A, C, { width: 4 });
    P.dot(A, { label: "A(0, 0)", pos: "s" }); P.dot(C, { label: "C(6, 0)", pos: "s" });
    P.label(Bp, `B(${B.x}, ${B.y})`, "n");
    P.text((A[0] + Bp[0]) / 2 - 0.35, (A[1] + Bp[1]) / 2 + 0.25, "AB ≈ " + ab.val.toFixed(2), { anchor: "end", color: "dist", weight: 700, size: 13 });
    P.text((C[0] + Bp[0]) / 2 + 0.35, (C[1] + Bp[1]) / 2 + 0.25, "BC ≈ " + bc.val.toFixed(2), { anchor: "start", color: "dist", weight: 700, size: 13 });
    P.text(3, 5.35, iso ? "isosceles ✓" : "scalene", { color: iso ? "mid" : "dist", weight: 800, size: 16 });
  }
  const B = P.handle(3, 4, { label: "B", color: "dist", bounds: [0, 6, 1, 5], onMove: draw });
  draw();

  /* ---------- the path ---------- */
  const pr = M.progress.all(), und = M.store.get("understood", {}), best = M.store.get("best", {});
  const vids = ["v1", "v2", "v3", "v4", "v5", "v6"].filter((v) => pr["video:" + v]).length;
  const asg = (window.ASSIGNED || [2, 4, 6, 8, 11, 12, 15, 16, 22, 23, 25, 26, 29, 32, 33]).filter((n) => und["p" + n]).length;
  const games = Object.keys(best).filter((k) => k.startsWith("game:")).length;
  const practice = M.store.get("practiceCorrect", 0);
  const testBest = best["test"] || 0;
  const steps = [
    ["/math/videos/#v1", "Watch the big idea", "3 minutes. The whole topic in one shot.", !!pr["video:v1"]],
    ["/math/learn/", "Learn the toolkit", "Drag points around and watch the formulas work.", !!pr["visit:learn"]],
    ["/math/videos/", "Watch lessons 2–6", `Distance, midpoint &amp; slope, placement, letters, a full proof. (${vids}/6 watched)`, vids >= 5],
    ["/math/solutions/", "Your homework, step by step", `Hints first, then one step at a time. (${asg}/15 understood)`, asg >= 15],
    ["/math/games/", "Play to lock it in", `Proof Builder, Spot the Mistake, Escape Room… (${games} played)`, games >= 3],
    ["/math/practice/", "Unlimited practice", `Fresh problems every time, with worked answers. (${practice} correct)`, practice >= 15],
    ["/math/test/", "Take the practice test", testBest ? `Best score: ${testBest}%` : "12 questions like the real thing. Aim for 80%+.", testBest >= 80],
  ];
  M.$("#path").innerHTML = steps.map(([href, h, p, done], i) => `<li class="${done ? "done" : ""}"><a href="${href}"><span class="num">${done ? "✓" : i + 1}</span><span><h3>${h}</h3><p>${p}</p></span><span class="go">→</span></a></li>`).join("");
  M.$("#pathCount").textContent = steps.filter((s) => s[3]).length + " of " + steps.length + " done";

  /* ---------- I'm stuck ---------- */
  const STUCK = [
    ["Two sides are equal / isosceles / congruent segments", "dist", "Use the <b class='c-dist'>Distance Formula</b> on the two sides. Equal answers → congruent sides → isosceles.", "#17 (microscope triangle)", "/math/solutions/#p17"],
    ["Two triangles are congruent", "dist", "Find all 3 side lengths of each triangle with the <b class='c-dist'>Distance Formula</b> (subtract for flat sides), match the letters, then write <b>SSS Congruence Theorem</b>. If you're given an angle, SAS or ASA may be faster.", "#15 (△DEC ≅ △BOC)", "/math/solutions/#p15"],
    ["A point is the midpoint / a segment is bisected", "mid", "Use the <b class='c-mid'>Midpoint Formula</b>: average the x's, average the y's. If the answer matches the point, it's the midpoint.", "#16 (find H and G first)", "/math/solutions/#p16"],
    ["Lines are parallel", "slope", "Use the <b class='c-slope'>Slope Formula</b> on both. <b>Same slope → parallel.</b>", "#19 (PQRS)", "/math/solutions/#p19"],
    ["Perpendicular / right angle / right triangle", "slope", "Find both slopes. <b>Multiply to −1 → perpendicular</b> (a right angle). A horizontal side meeting a vertical side is also perpendicular.", "#9 (slopes 1 and −1)", "/math/solutions/#p9"],
    ["It's a rectangle / parallelogram / square", "slope", "Find all 4 slopes. Opposite sides equal slopes → parallelogram. Neighbors multiply to −1 → right angles → rectangle. Add the <b class='c-dist'>Distance Formula</b> if you need equal sides (square).", "#19", "/math/solutions/#p19"],
    ["Two angles are congruent", "proof", "Either prove the triangles congruent (SSS), then add <b>“corresponding parts of congruent triangles are congruent”</b>, or show lines are parallel with slope and use the <b>Alternate Interior Angles Theorem</b>.", "Class notes #2 (∠TOU ≅ ∠VUO)", "/math/solutions/#notes-2"],
    ["Place a figure / assign coordinates", "", "Your notes' 4 rules: origin as a <b>vertex or center</b> · a <b>side on an axis</b> · usually <b>Quadrant I</b> · <b>simple</b> coordinates (use 2h, 2k if midpoints are coming).", "#1–4", "/math/solutions/#p2"],
    ["Write a plan for the proof", "proof", "Say <b>which formula</b>, <b>on which segments</b>, and <b>what theorem</b> finishes it: “Use the Distance Formula to find ___ and ___. Show ___ = ___. Then ___ by the ___ Theorem.”", "#13 and #14", "/math/solutions/#p13"],
    ["Find a missing (unlabeled) vertex", "", "Read the marks! A right angle under a point means same x-coordinate. Tick marks mean equal lengths. Labels like “k units” tell you a height.", "#11 and #12", "/math/solutions/#p11"],
  ];
  const sq = M.$("#stuckQ"), sa = M.$("#stuckA");
  sq.innerHTML = STUCK.map((s, i) => `<button class="choice" data-i="${i}"><span class="key">${i + 1}</span><span>${s[0]}</span></button>`).join("");
  sq.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]"); if (!b) return;
    const s = STUCK[+b.getAttribute("data-i")];
    M.$$(".choice", sq).forEach((c) => c.classList.toggle("right", c === b));
    sa.innerHTML = `<div class="card ${s[1] ? "" : ""}" style="border-color:var(--${s[1] || "ink"}${s[1] ? "-ink" : ""})"><span class="callout-title">Do this:</span>${s[2]}<div class="mt1"><a class="btn btn-sm" href="${s[4]}">See it done: ${s[3]} →</a></div></div>`;
    sa.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });

  /* ---------- badges ---------- */
  const BADGES = [
    ["🎬", "Big Idea", !!pr["video:v1"]], ["🍿", "Binge-watcher", vids === 6], ["🧰", "Toolkit", !!pr["visit:learn"]],
    ["⭐", "Homework Hero", asg >= 15], ["🎮", "Gamer", games >= 3], ["🔥", "On Fire", (M.store.get("practiceBestStreak", 0)) >= 10],
    ["🔓", "Escape Artist", !!pr["escape:done"]], ["🏆", "Test Ready", testBest >= 80],
  ];
  M.$("#badges").innerHTML = BADGES.map(([e, n, on]) => `<div class="badge ${on ? "on" : ""}"><span class="medal emoji">${e}</span>${n}</div>`).join("");
})();
