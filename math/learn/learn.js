(function () {
  "use strict";
  const p = M.paren;
  const W = 440;

  /* ---------------- distance explorer ---------------- */
  (function () {
    const P = new M.Plane("#distPlane", { xmin: -1, xmax: 8, ymin: -1, ymax: 7, width: W });
    const out = M.$("#distOut");
    function draw() {
      P.clear();
      const a = [A.x, A.y], b = [B.x, B.y];
      if (a[0] !== b[0] && a[1] !== b[1]) P.stairs(a, b, { runText: "across ", riseText: "up ", runColor: "slope", riseColor: "slope" });
      P.seg(a, b, { color: "dist", width: 5 });
      P.label(a, `A(${a[0]}, ${a[1]})`, "sw"); P.label(b, `B(${b[0]}, ${b[1]})`, "ne");
      const dx = b[0] - a[0], dy = b[1] - a[1], s = dx * dx + dy * dy;
      const simp = M.sqrtTex(s);
      const flat = dx === 0 || dy === 0;
      out.innerHTML = M.tex(String.raw`\begin{aligned}AB&=\sqrt{(${b[0]}-${p(a[0])})^2+(${b[1]}-${p(a[1])})^2}\\&=\sqrt{${p(dx)}^2+${p(dy)}^2}\\&=\sqrt{${dx * dx}+${dy * dy}}=\sqrt{${s}}${simp !== "\\sqrt{" + s + "}" && s ? "=" + simp : ""}${Number.isInteger(Math.sqrt(s)) ? "" : String.raw`\approx ${Math.sqrt(s).toFixed(2)}`}\end{aligned}`, true)
        + (flat && s ? `<p class="mb0"><b>Flat segment!</b> Shortcut: ${M.tex(dx === 0 ? `|${b[1]}-${p(a[1])}|=${Math.abs(dy)}` : `|${b[0]}-${p(a[0])}|=${Math.abs(dx)}`)}</p>` : "")
        + ((s === 25 || s === 169 || s === 100 || s === 289) ? `<p class="mb0 c-mid"><b>Pythagorean triple spotted!</b> ${Math.abs(dx)}-${Math.abs(dy)}-${Math.sqrt(s)}</p>` : "");
    }
    const A = P.handle(1, 1, { label: "A", color: "dist", onMove: draw });
    const B = P.handle(4, 5, { label: "B", color: "dist", onMove: draw });
    draw();
  })();

  /* ---------------- midpoint explorer ---------------- */
  (function () {
    const P = new M.Plane("#midPlane", { xmin: -1, xmax: 9, ymin: -1, ymax: 7, width: W });
    const out = M.$("#midOut");
    function draw() {
      P.clear();
      const a = [A.x, A.y], b = [B.x, B.y], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      P.seg(a, b, { color: "mid", width: 5, ticks: 0 });
      P.seg(a, m, { color: "mid", width: 5, ticks: 1 }); P.seg(m, b, { color: "mid", width: 5, ticks: 1 });
      P.seg([m[0], 0], m, { dash: "4 5", color: "mid", width: 1.6 }); P.seg([0, m[1]], m, { dash: "4 5", color: "mid", width: 1.6 });
      P.dot(m, { color: "mid", solid: true, r: 7 });
      P.label(m, `M(${M.fmt(m[0])}, ${M.fmt(m[1])})`, "se", { labelColor: "mid" });
      P.label(a, `(${a[0]}, ${a[1]})`, "nw"); P.label(b, `(${b[0]}, ${b[1]})`, "ne");
      const sx = a[0] + b[0], sy = a[1] + b[1];
      out.innerHTML = M.tex(String.raw`\begin{aligned}M&=\left(\frac{${a[0]}+${p(b[0])}}{2},\ \frac{${a[1]}+${p(b[1])}}{2}\right)\\&=\left(\frac{${sx}}{2},\ \frac{${sy}}{2}\right)=\left(${M.halfTex(sx)},\ ${M.halfTex(sy)}\right)\end{aligned}`, true)
        + (sx % 2 || sy % 2 ? `<p class="mb0 muted">Fractions? Totally fine: ${M.tex(M.halfTex(sx % 2 ? sx : sy))} = ${(sx % 2 ? sx : sy) / 2}. (This is why proofs like to use 2h and 2k.)</p>` : "");
    }
    const A = P.handle(1, 1, { label: "A", color: "mid", onMove: draw });
    const B = P.handle(7, 5, { label: "B", color: "mid", onMove: draw });
    draw();
  })();

  /* ---------------- slope explorer ---------------- */
  function slopeTex(a, b) { const dy = b[1] - a[1], dx = b[0] - a[0]; return dx === 0 ? String.raw`\text{undefined}` : M.fracTex(dy, dx); }
  (function () {
    const P = new M.Plane("#slopePlane", { xmin: -1, xmax: 8, ymin: -1, ymax: 7, width: W });
    const out = M.$("#slopeOut");
    function draw() {
      P.clear();
      const a = [A.x, A.y], b = [B.x, B.y], dy = b[1] - a[1], dx = b[0] - a[0];
      if (dx && dy) P.stairs(a, b, {});
      P.seg(a, b, { color: "slope", width: 5 });
      P.label(a, `(${a[0]}, ${a[1]})`, "sw"); P.label(b, `(${b[0]}, ${b[1]})`, "ne");
      const kind = dx === 0 ? (dy === 0 ? "same point!" : "vertical → <b>undefined</b> slope") : dy === 0 ? "horizontal → slope <b>0</b>" : dy / dx > 0 ? "uphill → <b>positive</b>" : "downhill → <b>negative</b>";
      out.innerHTML = M.tex(String.raw`m=\frac{${b[1]}-${p(a[1])}}{${b[0]}-${p(a[0])}}=\frac{${dy}}{${dx}}${dx === 0 ? String.raw`\ \leftarrow\text{ can't divide by }0` : "=" + slopeTex(a, b)}`, true) + `<p class="mb0">${kind}</p>`;
    }
    const A = P.handle(1, 1, { label: "A", color: "slope", onMove: draw });
    const B = P.handle(6, 4, { label: "B", color: "slope", onMove: draw });
    draw();
  })();

  /* ---------------- parallel / perpendicular lab ---------------- */
  (function () {
    const P = new M.Plane("#ppPlane", { xmin: -1, xmax: 8, ymin: -1, ymax: 7, width: W });
    const out = M.$("#ppOut");
    const fr = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return dx === 0 ? null : [dy, dx]; };
    function draw() {
      P.clear();
      const a = [A.x, A.y], b = [B.x, B.y], c = [C.x, C.y], d = [D.x, D.y];
      P.seg(a, b, { color: "slope", width: 5 }); P.seg(c, d, { color: "proof", width: 5 });
      P.label(a, "A", "sw"); P.label(b, "B", "ne"); P.label(c, "C", "sw"); P.label(d, "D", "ne");
      const s1 = fr(a, b), s2 = fr(c, d);
      const m1 = s1 ? s1[0] / s1[1] : Infinity, m2 = s2 ? s2[0] / s2[1] : Infinity;
      let verdict = "neither", cls = "";
      const horiz1 = s1 && s1[0] === 0, horiz2 = s2 && s2[0] === 0;
      if ((!s1 && !s2) || (s1 && s2 && Math.abs(m1 - m2) < 1e-9)) { verdict = "PARALLEL ∥ (same slope)"; cls = "c-slope"; }
      else if ((!s1 && horiz2) || (!s2 && horiz1) || (s1 && s2 && Math.abs(m1 * m2 + 1) < 1e-9)) { verdict = "PERPENDICULAR ⟂ (product −1)"; cls = "c-proof"; }
      const t1 = slopeTex(a, b), t2 = slopeTex(c, d);
      const prod = s1 && s2 ? String.raw`\quad\left(${t1}\right)\left(${t2}\right)=${M.fracTex(s1[0] * s2[0], s1[1] * s2[1])}` : "";
      out.innerHTML = M.tex(String.raw`m_{AB}=${t1},\qquad m_{CD}=${t2}`, true) + (prod ? M.tex(prod.trim(), true) : "") + `<p class="big-q ${cls}" style="margin:6px 0 0">${verdict}</p>`;
    }
    const A = P.handle(1, 1, { label: "A", color: "slope", onMove: draw });
    const B = P.handle(4, 3, { label: "B", color: "slope", onMove: draw });
    const C = P.handle(1, 4, { label: "C", color: "proof", onMove: draw });
    const D = P.handle(5, 5, { label: "D", color: "proof", onMove: draw });
    draw();
    M.$("#ppPar").addEventListener("click", () => { A.set(1, 1, true); B.set(4, 3, true); C.set(1, 4, true); D.set(4, 6, true); draw(); M.sfx("good"); });
    M.$("#ppPerp").addEventListener("click", () => { A.set(1, 1, true); B.set(4, 3, true); C.set(4, 1, true); D.set(2, 4, true); draw(); M.sfx("good"); });
  })();

  /* ---------------- blanks ---------------- */
  M.$$(".blank").forEach((b) => b.addEventListener("click", () => { b.classList.toggle("on"); if (b.classList.contains("on")) M.sfx("flip"); }));
  M.$("#revealAll").addEventListener("click", () => M.$$(".blank").forEach((b) => b.classList.add("on")));
  M.$("#hideAll").addEventListener("click", () => M.$$(".blank").forEach((b) => b.classList.remove("on")));

  /* ---------------- placement gallery ---------------- */
  const G = [
    ["Rectangle", "Example 1(a): length h, width k", { view: [-1, 6, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "(0, 0)", "sw"], A: [4.5, 0, "(h, 0)", "se"], B: [4.5, 3, "(h, k)", "ne"], C: [0, 3, "(0, k)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]] }],
    ["Square", "Your notes: side a", { view: [-1, 6, -1, 6], numbers: false, width: 300, pts: { O: [0, 0, "(0, 0)", "sw"], A: [4, 0, "(a, 0)", "se"], B: [4, 4, "(a, a)", "ne"], C: [0, 4, "(0, a)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]] }],
    ["Right triangle", "Right angle at the origin", { view: [-1, 6, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "(0, 0)", "sw"], A: [4.5, 0, "(h, 0)", "se"], B: [0, 3.5, "(0, k)", "ne"] }, polys: [["O", "A", "B", { fill: "dist" }]], ra: [["O", "A", "B"]] }],
    ["Isosceles triangle", "Your notes: base centered on the origin", { view: [-5, 5, -1, 4], numbers: false, width: 300, pts: { P: [-4, 0, "(−2a, 0)", "sw"], Q: [0, 2.5, "(0, a)", "ne"], R: [4, 0, "(2a, 0)", "se"] }, polys: [["P", "Q", "R", { fill: "proof" }]], segs: [["P", "Q", { ticks: 1 }], ["Q", "R", { ticks: 1 }]] }],
    ["Any triangle", "Example 1(b): three variables", { view: [-1, 6, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "(0, 0)", "sw"], D: [5, 0, "(d, 0)", "se"], F: [2, 3.5, "(f, g)", "ne"] }, polys: [["O", "D", "F", { fill: "slope" }]] }],
    ["Isosceles right triangle", "Example 2: legs k", { view: [-1, 6, -1, 6], numbers: false, width: 300, pts: { O: [0, 0, "O(0, 0)", "sw"], Q: [4.5, 0, "Q(k, 0)", "se"], P: [0, 4.5, "P(0, k)", "ne"] }, polys: [["O", "Q", "P", { fill: "slope" }]], ra: [["O", "Q", "P"]] }],
    ["Parallelogram", "Example 4: OTUV", { view: [-1, 8, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "O(0, 0)", "sw"], T: [2, 3.5, "T(m, k)", "nw"], U: [7, 3.5, "U(m+h, k)", "ne"], V: [5, 0, "V(h, 0)", "se"] }, polys: [["O", "T", "U", "V", { fill: "dist" }]] }],
    ["Square, diagonals on axes", "#22: diagonals ⟂ for free", { view: [-3, 3, -3, 3], numbers: false, width: 300, pts: { T: [0, 2, "(0, 2)", "ne"], U: [2, 0, "(2, 0)", "se"], V: [0, -2, "(0, −2)", "se"], W: [-2, 0, "(−2, 0)", "sw"] }, polys: [["T", "U", "V", "W", { fill: "slope" }]] }],
  ];
  const gal = M.$("#gallery");
  G.forEach(([h, sub, spec]) => { const c = M.el("div", { class: "card" }); gal.appendChild(c); const f = M.el("div"); c.appendChild(f); M.figure(f, spec); c.appendChild(M.el("h4", null, h)); c.appendChild(M.el("div", { class: "muted", style: "font-size:.92rem" }, sub)); });

  /* ---------------- letters slider (#11) ---------------- */
  (function () {
    const host = M.$("#letterPlane"), out = M.$("#letterOut");
    const hS = M.$("#hS"), kS = M.$("#kS");
    function draw() {
      host.innerHTML = "";
      const h = +hS.value, k = +kS.value;
      const P = new M.Plane(host, { xmin: -1, xmax: 9, ymin: -1, ymax: 6, width: 560, numbers: false });
      const O = [0, 0], D = [h, 0], Mm = [2 * h, 0], N = [h, k];
      P.poly([O, Mm, N], { fill: "dist" });
      P.seg(O, N, { color: "dist", width: 4, ticks: 1 }); P.seg(Mm, N, { color: "dist", width: 4, ticks: 1 }); P.seg(N, D, { dash: true, width: 2 });
      P.rightAngle(D, Mm, N);
      P.dot(O, { label: "O(0, 0)", pos: "sw" }); P.dot(D, { label: "D(h, 0)", pos: "s" }); P.dot(Mm, { label: "M(2h, 0)", pos: "se" }); P.dot(N, { label: "N(h, k)", pos: "n" });
      const v = Math.sqrt(h * h + k * k).toFixed(2);
      out.innerHTML = `<p class="mb1">h = <b>${h.toFixed(1)}</b>, k = <b>${k.toFixed(1)}</b></p>` + M.tex(String.raw`ON=\sqrt{h^2+k^2}\approx ${v}\qquad MN=\sqrt{(-h)^2+k^2}=\sqrt{h^2+k^2}\approx ${v}`, true) + `<p class="mb0 c-mid"><b>Always equal.</b> One calculation with letters covers every possible triangle at once.</p>`;
    }
    hS.addEventListener("input", draw); kS.addEventListener("input", draw);
    draw();
  })();

  /* ---------------- radical simplifier ---------------- */
  function simp() {
    const n = Math.floor(+M.$("#simpIn").value);
    const o = M.$("#simpOut");
    if (!(n >= 1 && n <= 100000)) { o.textContent = "Enter a whole number from 1 to 100000."; return; }
    const [a, b] = M.sqrtParts(n);
    if (a === 1) o.innerHTML = M.tex(String.raw`\sqrt{${n}}`) + " is already simplified (no perfect-square factor except 1)." + (b === n && Number.isInteger(Math.sqrt(n)) ? "" : ` ≈ ${Math.sqrt(n).toFixed(2)}`);
    else if (b === 1) o.innerHTML = M.tex(String.raw`\sqrt{${n}}=${a}`) + " (perfect square!)";
    else o.innerHTML = M.tex(String.raw`\sqrt{${n}}=\sqrt{${a * a}\cdot${b}}=\sqrt{${a * a}}\cdot\sqrt{${b}}=${a}\sqrt{${b}}\approx${Math.sqrt(n).toFixed(2)}`);
  }
  M.$("#simpBtn").addEventListener("click", simp); M.$("#simpIn").addEventListener("keydown", (e) => { if (e.key === "Enter") simp(); });
  simp();

  /* ---------------- mistakes ---------------- */
  const R = String.raw;
  const MS = [
    ["Mixing up coordinates in a midpoint (seen in your notes)", R`$S=\left(\frac{-2a+0}{2},\ \frac{0+0}{2}\right)$`, R`$S=\left(\frac{-2a+0}{2},\ \frac{0+a}{2}\right)=\left(-a,\ \frac{a}{2}\right)$`, R`Take each point's **own** coordinates: $P(-2a, 0)$ gives $x=-2a, y=0$; $Q(0, a)$ gives $x=0, y=a$.`],
    ["Stopping at the triangles when the goal was an angle (your notes)", R`$\triangle TOU\cong\triangle VUO$ (SSS). Done.`, R`$\triangle TOU\cong\triangle VUO$ (SSS), so $\angle TOU\cong\angle VUO$ because **corresponding parts of congruent triangles are congruent**.`, R`Always check: did my last line say exactly what the "Prove" line says?`],
    ["Theorem vs. converse (your notes)", R`$\overline{OT}\parallel\overline{UV}$, so $\angle TOU\cong\angle VUO$ by the Alt. Int. Angles **Converse**.`, R`…by the **Alternate Interior Angles Theorem**.`, R`Parallel → angles is the theorem. Angles → parallel is the converse.`],
    ["Squaring a negative", R`$(-3h)^2=-9h^2$`, R`$(-3h)^2=9h^2$`, R`A negative times a negative is positive. Squares are never negative.`],
    ["Minus a negative", R`$h-(-2h)=-h$`, R`$h-(-2h)=h+2h=3h$`, R`Subtracting a negative = adding.`],
    ["Taking a square root of a sum", R`$\sqrt{h^2+k^2}=h+k$`, R`$\sqrt{h^2+k^2}$ stays as is`, R`You can only split a square root over **multiplication**: $\sqrt{4k^2}=2k$. Not over addition.`],
    ["Slope upside down", R`$m=\frac{x_2-x_1}{y_2-y_1}$`, R`$m=\frac{y_2-y_1}{x_2-x_1}$`, R`**y on top.** Rise over run: up/down first, then across.`],
    ["Mixed-up subtraction order in slope", R`$m=\frac{y_2-y_1}{x_1-x_2}$`, R`$m=\frac{y_2-y_1}{x_2-x_1}$`, R`Whichever point goes first on top must go first on the bottom too.`],
    ["Subtracting in the Midpoint Formula", R`$M=\left(\frac{x_2-x_1}{2},\ \frac{y_2-y_1}{2}\right)$`, R`$M=\left(\frac{x_1+x_2}{2},\ \frac{y_1+y_2}{2}\right)$`, R`Midpoint **adds** (it's an average). Distance and slope **subtract**.`],
    ["Thinking AAA proves congruence (#29)", R`Two pairs of congruent angles → congruent by AAA.`, R`Not enough info. You need a pair of sides (ASA or AAS).`, R`Same angles can belong to a small triangle and a big one.`],
    ["Vertical angles vs. linear pair (#32)", R`$(2x+9)+(3x-4)=180$`, R`$2x+9=3x-4$, so $x=13$`, R`Across from each other at an X → **equal**. Side by side on a line → **add to 180°**.`],
    ["Distributing a negative (#26)", R`$-(x+10)=-x+10$`, R`$-(x+10)=-x-10$`, R`The negative hits **both** terms.`],
  ];
  M.$("#mistakeList").innerHTML = MS.map(([t, bad, good, why], i) => `<details class="acc"${i < 3 ? " open" : ""}><summary>${i + 1}. ${M.esc(t)}</summary><div class="acc-body"><div class="mist"><div class="bad"><span class="label">✗ Wrong</span>${M.md(bad)}</div><div class="good"><span class="label">✓ Right</span>${M.md(good)}</div></div><p class="mb0 mt1">${M.md(why)}</p></div></details>`).join("");
})();
