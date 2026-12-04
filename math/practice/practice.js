(function () {
  "use strict";
  const R = String.raw, ri = M.rint, p = M.paren;
  const TOPICS = [["dist", "Distance"], ["mid", "Midpoint"], ["slope", "Slope"], ["classify", "Classify a triangle"], ["pp", "Parallel / perpendicular"], ["rect", "Rectangle?"], ["vars", "With variables"], ["place", "Placement"]];
  let on = new Set(M.store.get("pracTopics", TOPICS.map((t) => t[0])));
  let diff = M.store.get("pracDiff", 2);
  const stats = M.store.get("pracStats", { correct: 0, tries: 0, streak: 0, best: 0 });
  const signs = () => (Math.random() < 0.5 ? -1 : 1);

  /* ---------- generators: each returns {q, fig, type, check(raw)->bool, ans (html), steps:[html], hint} ---------- */
  function pts2(d) {
    const TR = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [8, 15]];
    let dx, dy;
    if (d === 1) { [dx, dy] = M.pick(TR.slice(0, 4)); }
    else if (d === 2) { [dx, dy] = Math.random() < 0.4 ? M.pick(TR) : [ri(1, 7), ri(0, 7)]; dx *= signs(); dy *= signs(); }
    else { dx = ri(-9, 9); dy = ri(-9, 9); if (!dx && !dy) dx = 5; }
    const span = 9;
    const ax = ri(-span + Math.max(0, -dx), span - Math.max(0, dx)), ay = ri(-span + Math.max(0, -dy), span - Math.max(0, dy));
    const A = d === 1 ? [ri(0, 3), ri(0, 3)] : [Math.max(-span, Math.min(span, ax)), Math.max(-span, Math.min(span, ay))];
    const B = [A[0] + dx, A[1] + dy];
    return [A, B];
  }
  const view = (P) => { const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); const lo = Math.min(-1, ...xs, ...ys) - 1, hi = Math.max(1, ...xs, ...ys) + 1; return [Math.min(lo, -1), hi, Math.min(lo, -1), hi]; };
  const viewXY = (P) => { const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); return [Math.min(-1, ...xs) - 1, Math.max(1, ...xs) + 1, Math.min(-1, ...ys) - 1, Math.max(1, ...ys) + 1]; };
  const G = {
    dist(d) {
      const [A, B] = pts2(d), dx = B[0] - A[0], dy = B[1] - A[1], s = dx * dx + dy * dy, val = Math.sqrt(s);
      const simp = M.sqrtTex(s), exact = Number.isInteger(val);
      return { q: R`Find the distance between $A(${A[0]}, ${A[1]})$ and $B(${B[0]}, ${B[1]})$.`, type: "num",
        fig: { view: viewXY([A, B]), width: 400, pts: { A: [...A, `A(${A[0]}, ${A[1]})`, "n"], B: [...B, `B(${B[0]}, ${B[1]})`, "s"] }, segs: [["A", "B", { color: "dist" }]] },
        check: (raw) => M.close(M.parseAnswer(raw), val), ans: R`$AB=${simp}${exact ? "" : R`\approx${val.toFixed(2)}`}$`,
        fmt: "Type a number, a decimal, or a root like 2√5 or sqrt(41).",
        hint: R`Across: $${B[0]}-${p(A[0])}$. Up: $${B[1]}-${p(A[1])}$. Square both, add, take the square root.`,
        steps: [R`$$\begin{aligned}AB&=\sqrt{(${B[0]}-${p(A[0])})^2+(${B[1]}-${p(A[1])})^2}\\&=\sqrt{${p(dx)}^2+${p(dy)}^2}=\sqrt{${dx * dx}+${dy * dy}}=\sqrt{${s}}\end{aligned}$$`, exact ? R`$\sqrt{${s}}=${val}$${[25, 100, 169, 289, 225].includes(s) ? " (a Pythagorean triple!)" : ""}` : simp !== R`\sqrt{${s}}` ? R`Simplify: $\sqrt{${s}}=${simp}\approx${val.toFixed(2)}$` : R`$\sqrt{${s}}$ doesn't simplify. $\approx${val.toFixed(2)}$`] };
    },
    mid(d) {
      let [A, B] = pts2(d);
      if (d < 3 && ((A[0] + B[0]) % 2 || (A[1] + B[1]) % 2)) { B = [B[0] + ((A[0] + B[0]) % 2 ? 1 : 0), B[1] + ((A[1] + B[1]) % 2 ? 1 : 0)]; }
      const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      return { q: R`Find the midpoint of $\overline{AB}$ with $A(${A[0]}, ${A[1]})$ and $B(${B[0]}, ${B[1]})$.`, type: "point",
        fig: { view: viewXY([A, B]), width: 400, pts: { A: [...A, `A(${A[0]}, ${A[1]})`, "n"], B: [...B, `B(${B[0]}, ${B[1]})`, "s"], Mm: [...m, "M", "e", { color: "mid", solid: true, afterOnly: true, after: `M(${M.fmt(m[0])}, ${M.fmt(m[1])})` }] }, segs: [["A", "B", { color: "mid" }]] },
        check: (raw) => { const q = M.parsePoint(raw); return !!q && M.close(q[0], m[0]) && M.close(q[1], m[1]); }, ans: R`$M\left(${M.halfTex(A[0] + B[0])},\ ${M.halfTex(A[1] + B[1])}\right)$`,
        fmt: "Type a point like (3, -2) or (2.5, 4).",
        hint: R`Add the x's and divide by 2. Add the y's and divide by 2.`,
        steps: [R`$$M=\left(\frac{${A[0]}+${p(B[0])}}{2},\ \frac{${A[1]}+${p(B[1])}}{2}\right)=\left(\frac{${A[0] + B[0]}}{2},\ \frac{${A[1] + B[1]}}{2}\right)$$`, R`$M=\left(${M.halfTex(A[0] + B[0])},\ ${M.halfTex(A[1] + B[1])}\right)$`] };
    },
    slope(d) {
      let [A, B] = pts2(d);
      if (d === 1 && A[0] === B[0]) B[0] += 2;
      const dx = B[0] - A[0], dy = B[1] - A[1], val = dx === 0 ? Infinity : dy / dx;
      const t = dx === 0 ? R`\text{undefined}` : M.fracTex(dy, dx);
      return { q: R`Find the slope of the line through $(${A[0]}, ${A[1]})$ and $(${B[0]}, ${B[1]})$.`, type: "num",
        fig: { view: viewXY([A, B]), width: 400, pts: { A: [...A, `(${A[0]}, ${A[1]})`, "n"], B: [...B, `(${B[0]}, ${B[1]})`, "s"] }, segs: [["A", "B", { color: "slope" }]] },
        check: (raw) => M.close(M.parseAnswer(raw), val), ans: R`$m=${t}$`,
        fmt: "Type an integer, a fraction like -3/4, a decimal, or the word undefined.",
        hint: R`Rise over run: $\frac{y_2-y_1}{x_2-x_1}$. Keep the same order on top and bottom.`,
        steps: [R`$$m=\frac{${B[1]}-${p(A[1])}}{${B[0]}-${p(A[0])}}=\frac{${dy}}{${dx}}${dx === 0 ? "" : "=" + t}$$`, dx === 0 ? "The bottom is 0, so the slope is <b>undefined</b> (a vertical line)." : dy === 0 ? "The top is 0, so the slope is <b>0</b> (a horizontal line)." : `${dy / dx > 0 ? "Positive: the line goes uphill." : "Negative: the line goes downhill."}`] };
    },
    classify() {
      const kinds = ["iso", "right", "rightIso", "scalene", "isoSlant"];
      const k = M.pick(kinds);
      let T;
      for (let i = 0; i < 300; i++) {
        const x0 = ri(0, 3), y0 = ri(0, 3);
        if (k === "iso") { const a = ri(1, 3), h = ri(2, 6); if (h === a) continue; T = [[x0, y0], [x0 + 2 * a, y0], [x0 + a, y0 + h]]; }
        else if (k === "isoSlant") { const a = ri(1, 5), b = ri(1, 5); if (a === b) continue; T = [[x0, y0], [x0 + a, y0 + b], [x0 + b, y0 + a]]; }
        else if (k === "right") { const pp = ri(2, 6), qq = ri(2, 6); if (pp === qq) continue; T = [[x0, y0], [x0 + pp, y0], [x0, y0 + qq]]; }
        else if (k === "rightIso") { const a = ri(1, 3), b = ri(0, 3); T = [[x0 + 3, y0], [x0 + 3 + a, y0 + b], [x0 + 3 - b, y0 + a]]; }
        else T = [[ri(0, 8), ri(0, 8)], [ri(0, 8), ri(0, 8)], [ri(0, 8), ri(0, 8)]];
        if (!T.every(([x, y]) => x >= 0 && x <= 9 && y >= 0 && y <= 9)) continue;
        const [A, B, C] = T, area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]));
        if (area < 6) continue;
        const s = [M.distSq(A, B), M.distSq(B, C), M.distSq(C, A)], iso = s[0] === s[1] || s[1] === s[2] || s[0] === s[2];
        const dot = (o, a1, b1) => (a1[0] - o[0]) * (b1[0] - o[0]) + (a1[1] - o[1]) * (b1[1] - o[1]);
        const right = dot(A, B, C) === 0 || dot(B, A, C) === 0 || dot(C, A, B) === 0;
        if (k === "scalene" && (iso || right)) continue;
        T.info = { s, iso, right }; break;
      }
      const [A, B, C] = T, { s, iso, right } = T.info;
      const correct = (iso ? "Isosceles" : "Scalene") + (right ? " right" : "") + " triangle";
      const choices = ["Scalene triangle", "Isosceles triangle", "Scalene right triangle", "Isosceles right triangle"];
      const L = (v) => M.sqrtTex(v);
      const sl = (a, b) => (b[0] === a[0] ? R`\text{undef.}` : M.fracTex(b[1] - a[1], b[0] - a[0]));
      return { q: R`Classify $\triangle ABC$ with $A(${A[0]}, ${A[1]})$, $B(${B[0]}, ${B[1]})$, $C(${C[0]}, ${C[1]})$ by its sides, and decide whether it's a right triangle.`, type: "mc", choices, correct,
        fig: { view: [-1, 10, -1, 10], width: 400, pts: { A: [...A, "A", "n"], B: [...B, "B", "s"], C: [...C, "C", "e"] }, polys: [["A", "B", "C", { fill: "slope" }]] },
        ans: `<b>${correct}</b>`, hint: "Distance for the sides (any two equal?). Slope for the angles (any pair multiply to −1, or horizontal meets vertical?).",
        steps: [R`Sides: $AB=${L(s[0])}$, $BC=${L(s[1])}$, $CA=${L(s[2])}$ → ${iso ? "two are equal: <b>isosceles</b>" : "all different: <b>scalene</b>"}.`, R`Slopes: $m_{AB}=${sl(A, B)}$, $m_{BC}=${sl(B, C)}$, $m_{CA}=${sl(C, A)}$ → ${right ? "two sides are perpendicular: <b>right triangle</b>" : "no perpendicular pair: <b>not</b> a right triangle"}.`] };
    },
    pp() {
      const kind = M.pick(["par", "perp", "neither"]);
      const a = ri(1, 4) * signs(), b = ri(1, 4);
      const A = [ri(-6, -1), ri(-5, 0)], B = [A[0] + b, A[1] + a];
      let C, D;
      if (kind === "par") { const k = M.pick([1, 2]); C = [ri(-6, 0), ri(1, 5)]; D = [C[0] + k * b, C[1] + k * a]; }
      else if (kind === "perp") { C = [ri(0, 4), ri(-4, 2)]; D = [C[0] - a, C[1] + b]; }
      else { C = [ri(0, 4), ri(-4, 2)]; let a2 = a + M.pick([1, -1, 2]); if (a2 === 0) a2 = 3; D = [C[0] + b, C[1] + a2]; }
      const m1 = M.fracTex(B[1] - A[1], B[0] - A[0]), m2 = D[0] === C[0] ? R`\text{undefined}` : M.fracTex(D[1] - C[1], D[0] - C[0]);
      const v1 = (B[1] - A[1]) / (B[0] - A[0]), v2 = D[0] === C[0] ? Infinity : (D[1] - C[1]) / (D[0] - C[0]);
      const truth = Math.abs(v1 - v2) < 1e-9 ? "Parallel" : Math.abs(v1 * v2 + 1) < 1e-9 ? "Perpendicular" : "Neither";
      return { q: R`Is $\overline{AB}$ with $A(${A[0]}, ${A[1]})$, $B(${B[0]}, ${B[1]})$ parallel, perpendicular, or neither to $\overline{CD}$ with $C(${C[0]}, ${C[1]})$, $D(${D[0]}, ${D[1]})$?`, type: "mc", choices: ["Parallel", "Perpendicular", "Neither"], correct: truth,
        fig: { view: viewXY([A, B, C, D]), width: 400, pts: { A: [...A, "A", "w"], B: [...B, "B", "e"], C: [...C, "C", "w"], D: [...D, "D", "e"] }, segs: [["A", "B", { color: "slope" }], ["C", "D", { color: "proof" }]] },
        ans: `<b>${truth}</b>`, hint: "Find both slopes. Equal → parallel. Multiply to −1 → perpendicular.",
        steps: [R`$m_{AB}=\frac{${B[1]}-${p(A[1])}}{${B[0]}-${p(A[0])}}=${m1}$ and $m_{CD}=\frac{${D[1]}-${p(C[1])}}{${D[0]}-${p(C[0])}}=${m2}$`, truth === "Parallel" ? "Same slope, so they're <b>parallel</b>." : truth === "Perpendicular" ? R`$\left(${m1}\right)\left(${m2}\right)=-1$, so they're <b>perpendicular</b>.` : "Not equal, and the product isn't −1, so <b>neither</b>."] };
    },
    rect() {
      const isRect = Math.random() < 0.55;
      const a = ri(1, 3), b = ri(1, 3), k = M.pick([1, 2]);
      const A = [ri(-4, 0), ri(-4, -1)], B = [A[0] + a + 1, A[1] + b];
      const u = isRect ? [-k * b, k * (a + 1)] : [-k * b + M.pick([1, -1]), k * (a + 1)];
      const Dp = [A[0] + u[0], A[1] + u[1]], C = [B[0] + u[0], B[1] + u[1]];
      const sAB = M.fracTex(B[1] - A[1], B[0] - A[0]), sAD = u[0] === 0 ? R`\text{undefined}` : M.fracTex(u[1], u[0]);
      const truth = isRect ? "Yes" : "No";
      return { q: R`Is $ABCD$ with $A(${A[0]}, ${A[1]})$, $B(${B[0]}, ${B[1]})$, $C(${C[0]}, ${C[1]})$, $D(${Dp[0]}, ${Dp[1]})$ a rectangle?`, type: "mc", choices: ["Yes", "No"], correct: truth,
        fig: { view: viewXY([A, B, C, Dp]), width: 400, pts: { A: [...A, "A", "s"], B: [...B, "B", "e"], C: [...C, "C", "n"], D: [...Dp, "D", "w"] }, polys: [["A", "B", "C", "D", { fill: "slope" }]] },
        ans: `<b>${truth}</b>`, hint: "Find the slopes of two neighboring sides, like AB and AD. Do they multiply to −1?",
        steps: [R`Opposite sides are parallel (it's a parallelogram): $m_{AB}=m_{DC}=${sAB}$ and $m_{AD}=m_{BC}=${sAD}$.`, isRect ? R`$\left(${sAB}\right)\left(${sAD}\right)=-1$: neighbors are perpendicular, so all 4 angles are right. **Rectangle.**` : R`$\left(${sAB}\right)\left(${sAD}\right)\ne-1$: the corners are **not** right angles. **Not a rectangle**, just a parallelogram.`] };
    },
    vars() {
      const T = [
        [R`What is the distance from $O(0, 0)$ to $P(2h, 2k)$?`, [R`$2\sqrt{h^2+k^2}$`, R`$2h+2k$`, R`$4\sqrt{h^2+k^2}$`, R`$\sqrt{2h^2+2k^2}$`], [R`$\sqrt{(2h)^2+(2k)^2}=\sqrt{4h^2+4k^2}=\sqrt{4(h^2+k^2)}=2\sqrt{h^2+k^2}$`]],
        [R`What is the midpoint of $(-2a, 0)$ and $(0, 2b)$?`, [R`$(-a, b)$`, R`$(-2a, 2b)$`, R`$(a, b)$`, R`$(-a, 0)$`], [R`$\left(\frac{-2a+0}{2},\frac{0+2b}{2}\right)=(-a,b)$`]],
        [R`What is the slope of the line through $(0, 0)$ and $(h, k)$?`, [R`$\frac{k}{h}$`, R`$\frac{h}{k}$`, R`$hk$`, R`$-\frac{k}{h}$`], [R`$\frac{k-0}{h-0}=\frac{k}{h}$ (rise over run)`]],
        [R`What is the distance between $(h, 0)$ and $(0, h)$?`, [R`$h\sqrt2$`, R`$2h$`, R`$h^2$`, R`$\sqrt h$`], [R`$\sqrt{(0-h)^2+(h-0)^2}=\sqrt{2h^2}=h\sqrt2$`]],
        [R`What is the midpoint of $(0, 0)$ and $(2m, 2n)$?`, [R`$(m, n)$`, R`$(2m, 2n)$`, R`$\left(\frac m2,\frac n2\right)$`, R`$(m+n, 0)$`], [R`$\left(\frac{0+2m}{2},\frac{0+2n}{2}\right)=(m,n)$`]],
        [R`How long is the segment from $(m, k)$ to $(m+h, k)$?`, [R`$h$`, R`$m+h$`, R`$\sqrt{m^2+h^2}$`, R`$2m+h$`], [R`It's horizontal (same y), so subtract: $|(m+h)-m|=h$. (Example 4 in your book.)`]],
        [R`A rectangle has vertices $(0, 0)$, $(\ell, 0)$, and $(0, w)$. What is the fourth vertex?`, [R`$(\ell, w)$`, R`$(w, \ell)$`, R`$(\ell+w, 0)$`, R`$(\ell, \ell)$`], [R`Go $\ell$ across and $w$ up: $(\ell, w)$.`]],
        [R`What is the distance from $(h, k)$ to $(2h, 0)$?`, [R`$\sqrt{h^2+k^2}$`, R`$h+k$`, R`$\sqrt{3h^2+k^2}$`, R`$\sqrt{h^2-k^2}$`], [R`$\sqrt{(2h-h)^2+(0-k)^2}=\sqrt{h^2+k^2}$ (like #11)`]],
        [R`What is the slope of the line through $(-a, 0)$ and $(0, a)$?`, [R`$1$`, R`$-1$`, R`$a$`, R`$0$`], [R`$\frac{a-0}{0-(-a)}=\frac{a}{a}=1$`]],
        [R`Which pair of slopes belongs to perpendicular lines?`, [R`$\frac23$ and $-\frac32$`, R`$\frac23$ and $\frac32$`, R`$\frac23$ and $-\frac23$`, R`$\frac23$ and $\frac23$`], [R`Negative reciprocals: $\frac23\cdot\left(-\frac32\right)=-1$.`]],
        [R`$\triangle$ with $(0, 0)$, $(2a, 0)$, $(a, b)$ is always…`, [R`isosceles`, R`right`, R`equilateral`, R`scalene`], [R`Both slanted sides are $\sqrt{a^2+b^2}$ (the top is above the midpoint $(a,0)$), so it's isosceles.`]],
      ];
      const t = M.pick(T);
      return { q: t[0], type: "mc", choices: t[1].slice(), correct: t[1][0], ans: t[1][0], hint: "Plug the letters into the formula exactly like numbers.", steps: t[2] };
    },
    place() {
      const T = [
        ["the most convenient placement for a right triangle with legs h and k", [R`$(0,0),\ (h,0),\ (0,k)$`, R`$(1,1),\ (h+1,1),\ (1,k+1)$`, R`$(0,0),\ (h,k),\ (2h,0)$`, R`$(-h,0),\ (0,k),\ (h,0)$`], "Right angle at the origin, legs on the axes: rules 1, 2, 3, and 4 all at once."],
        ["the most convenient placement for a square with side s", [R`$(0,0),\ (s,0),\ (s,s),\ (0,s)$`, R`$(2,2),\ (s+2,2),\ (s+2,s+2),\ (2,s+2)$`, R`$(0,0),\ (s,s),\ (2s,0),\ (s,-s)$`, R`$(0,0),\ (s,0),\ (s,2s),\ (0,2s)$`], "Corner at the origin, two sides on the axes, everything in Quadrant I. (The last one isn't even a square!)"],
        ["the best placement for an isosceles triangle when you'll need midpoints", [R`$(-2a,0),\ (2a,0),\ (0,2b)$`, R`$(-a,0),\ (a,0),\ (0,b)$`, R`$(0,0),\ (a,0),\ (b,b)$`, R`$(1,0),\ (3,0),\ (2,5)$`], "Base centered on the origin (symmetry!) and 2a, 2b so midpoints come out with no fractions."],
        ["a placement for a rectangle with length ℓ and width w", [R`$(0,0),\ (\ell,0),\ (\ell,w),\ (0,w)$`, R`$(0,0),\ (\ell,0),\ (w,\ell),\ (0,w)$`, R`$(0,0),\ (w,0),\ (\ell,w),\ (0,\ell)$`, R`$(\ell,w),\ (0,0),\ (w,\ell),\ (\ell,0)$`], "Only the first one is even a rectangle with length ℓ and width w, and it uses the origin and the axes."],
      ];
      const t = M.pick(T);
      return { q: `Which is ${t[0]}?`, type: "mc", choices: t[1].slice(), correct: t[1][0], ans: t[1][0], hint: "Your notes' 4 rules: origin, side on an axis, Quadrant I, simple coordinates.", steps: [t[2]] };
    },
  };

  window.__practiceGen = G; // exposed for automated checks
  /* ---------- UI ---------- */
  const tEl = M.$("#topics"), host = M.$("#prob");
  function paintTopics() {
    tEl.innerHTML = TOPICS.map(([id, n]) => `<button data-t="${id}" aria-pressed="${on.has(id)}">${n}</button>`).join("");
    M.$$("#diff button").forEach((b) => b.setAttribute("aria-pressed", +b.getAttribute("data-d") === diff ? "true" : "false"));
  }
  tEl.addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (!b) return; const id = b.getAttribute("data-t"); if (on.has(id) && on.size > 1) on.delete(id); else on.add(id); M.store.set("pracTopics", [...on]); paintTopics(); next(); });
  M.$("#allT").addEventListener("click", () => { on = new Set(TOPICS.map((t) => t[0])); M.store.set("pracTopics", [...on]); paintTopics(); next(); });
  M.$("#diff").addEventListener("click", (e) => { const b = e.target.closest("[data-d]"); if (!b) return; diff = +b.getAttribute("data-d"); M.store.set("pracDiff", diff); paintTopics(); next(); });
  function paintStats() {
    M.$("#sCorrect").textContent = stats.correct; M.$("#sStreak").textContent = stats.streak; M.$("#sBest").textContent = stats.best;
    M.$("#sAcc").textContent = stats.tries ? Math.round((100 * stats.correct) / stats.tries) + "%" : "–";
    M.store.set("pracStats", stats); M.store.set("practiceCorrect", stats.correct); M.store.set("practiceBestStreak", stats.best);
  }
  let cur, answered;
  function next() {
    const topic = M.pick([...on]);
    cur = G[topic](diff); cur.topic = topic; answered = false;
    const name = TOPICS.find((t) => t[0] === topic)[1];
    const choices = cur.type === "mc" ? M.shuffle(cur.choices) : null;
    host.innerHTML = `${cur.fig ? '<div id="pfig"></div>' : ""}
      <div class="card"><span class="chip">${name}</span><p class="big-q mt1">${M.md(cur.q)}</p>
        ${cur.type === "mc" ? `<div class="choices" id="ch">${choices.map((c, i) => `<button class="choice" data-c="${M.esc(c)}"><span class="key">${"ABCD"[i]}</span><span>${M.md(c)}</span></button>`).join("")}</div>`
          : `<div class="ans-row"><input type="text" id="ans" class="mono" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${cur.type === "point" ? "(x, y)" : "your answer"}" inputmode="text"><button class="btn btn-primary" id="chk">Check</button></div><div class="fmt-hint">${cur.fmt}</div>`}
        <div class="fb" id="fb"></div>
        <div class="row mt2"><button class="btn btn-sm btn-hi" id="hintB">💡 Hint</button><button class="btn btn-sm" id="solB">Show solution</button><span class="spacer"></span><button class="btn btn-sm btn-primary" id="nextB">Next problem ▶</button></div>
        <div class="note mt1" id="hintBox" style="display:none">${M.md(cur.hint)}</div>
        <div class="sol" id="sol"><ol class="steps">${cur.steps.map((s) => `<li>${M.md(s)}</li>`).join("")}</ol><div class="answer"><span class="label">Answer</span>${M.md(cur.ans)}</div></div></div>`;
    if (cur.fig) M.figure(M.$("#pfig"), cur.fig);
    M.$("#hintB").addEventListener("click", () => { M.$("#hintBox").style.display = "block"; });
    M.$("#solB").addEventListener("click", () => { M.$("#sol").classList.add("show"); if (!answered) { answered = true; stats.tries++; stats.streak = 0; paintStats(); } if (cur.fig) { M.$("#pfig").innerHTML = ""; M.figure(M.$("#pfig"), cur.fig, { after: true }); } });
    M.$("#nextB").addEventListener("click", next);
    if (cur.type === "mc") M.$("#ch").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (!b || answered) return; grade(b.getAttribute("data-c") === cur.correct, b); });
    else { const go = () => { const v = M.$("#ans").value; if (!v.trim()) return; grade(cur.check(v)); }; M.$("#chk").addEventListener("click", go); M.$("#ans").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }); }
  }
  function grade(ok, btn) {
    const fb = M.$("#fb");
    if (cur.type === "mc") { answered = true; M.$$("#ch .choice").forEach((c) => { c.disabled = true; if (c.getAttribute("data-c") === cur.correct) c.classList.add("right"); }); if (!ok && btn) btn.classList.add("wrong"); }
    if (!answered || cur.type === "mc") { stats.tries++; }
    if (ok) {
      if (cur.type !== "mc" && answered) { fb.className = "fb show good"; fb.innerHTML = "✓ Correct (after a retry)!"; M.sfx("good"); return; }
      answered = true; stats.correct++; stats.streak++; stats.best = Math.max(stats.best, stats.streak);
      fb.className = "fb show good"; fb.innerHTML = `✓ Correct! ${stats.streak >= 3 ? `🔥 ${stats.streak} in a row` : ""}<span class="fb-sub">Peek at the solution anyway to double-check your method.</span>`;
      M.sfx("good"); if (stats.streak && stats.streak % 5 === 0) M.confetti(70);
      M.$("#sol").classList.add("show");
      if (cur.fig) { M.$("#pfig").innerHTML = ""; M.figure(M.$("#pfig"), cur.fig, { after: true }); }
    } else {
      answered = true; stats.streak = 0;
      fb.className = "fb show bad"; fb.innerHTML = cur.type === "mc" ? `Not quite. The answer is ${M.md(cur.ans)}. Read the solution below.` : `Not quite. Try again, or tap <b>Show solution</b>.<span class="fb-sub">${cur.fmt}</span>`;
      M.sfx("bad");
      if (cur.type === "mc") M.$("#sol").classList.add("show");
    }
    paintStats();
  }
  paintTopics(); paintStats(); next();
})();
