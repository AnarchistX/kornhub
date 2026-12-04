(function () {
  "use strict";
  const R = String.raw;
  /* type: mc (choices[0] is correct) | num (ans number) | point (ans [x,y]) */
  const BANK = [
    { t: "mc", q: "Which placement of a rectangle with length h and width k is most convenient for finding side lengths?", choices: [R`$(0,0),\ (h,0),\ (h,k),\ (0,k)$`, R`$(1,1),\ (h+1,1),\ (h+1,k+1),\ (1,k+1)$`, R`$(0,0),\ (h,k),\ (2h,0),\ (h,-k)$`, R`$(-h,-k),\ (h,-k),\ (h,k),\ (-h,k)$`], exp: R`A vertex at the origin and two sides on the axes make every side length a simple subtraction (Example 1). The last choice works but its sides are $2h$ and $2k$, not $h$ and $k$.`, link: "/math/solutions/#ex-1" },
    { t: "num", q: R`A right triangle has vertices $O(0, 0)$, $A(8, 0)$, and $B(0, 15)$. Find the length of the hypotenuse $\overline{AB}$.`, ans: 17, exp: R`$\sqrt{(0-8)^2+(15-0)^2}=\sqrt{64+225}=\sqrt{289}=17$ (an 8-15-17 triple).`, link: "/math/solutions/#p5" },
    { t: "point", q: R`Find the midpoint of $\overline{AB}$ with $A(-4, 6)$ and $B(10, -2)$.`, ans: [3, 2], exp: R`$\left(\frac{-4+10}{2},\frac{6+(-2)}{2}\right)=\left(\frac{6}{2},\frac{4}{2}\right)=(3,2)$`, link: "/math/learn/#tools" },
    { t: "num", q: R`Find the slope of the line through $P(-1, 5)$ and $Q(3, -3)$.`, ans: -2, exp: R`$\frac{-3-5}{3-(-1)}=\frac{-8}{4}=-2$`, link: "/math/learn/#tools" },
    { t: "mc", q: "To prove that a triangle is a right triangle using coordinates, the most direct method is to show that…", choices: ["two sides have slopes that multiply to −1", "two sides have the same length", "one vertex is the midpoint of the opposite side", "all three sides have the same slope"], exp: "A right angle means two sides are perpendicular, and perpendicular slopes multiply to −1 (#9).", link: "/math/solutions/#p9" },
    { t: "mc", q: "A square has side length n. What is the length of its diagonal?", choices: [R`$n\sqrt2$`, R`$2n$`, R`$n^2$`, R`$\sqrt{n}$`], exp: R`Place it at $(0,0),(n,0),(n,n),(0,n)$. Diagonal $=\sqrt{n^2+n^2}=\sqrt{2n^2}=n\sqrt2$ (#8).`, link: "/math/solutions/#p8" },
    { t: "mc", q: R`$\triangle ABC$ has vertices $A(0, 0)$, $B(4, 6)$, and $C(8, 0)$. Which best describes it?`, choices: ["Isosceles, not right", "Isosceles right", "Scalene right", "Equilateral"], exp: R`$AB=BC=\sqrt{52}=2\sqrt{13}$ and $AC=8$, so it's isosceles. Slopes $\frac32$ and $-\frac32$ multiply to $-\frac94$, not $-1$, so there's no right angle.`, link: "/math/games/triangle-detective/" },
    { t: "mc", q: R`Given $P(-3, 0)$, $Q(0, 5)$, $R(3, 0)$, $O(0, 0)$. Which is the best plan to prove $\triangle PQO\cong\triangle RQO$?`, choices: [R`Use the Distance Formula to show $PQ=RQ$ and $PO=RO$. $\overline{QO}$ is shared. Then use SSS.`, R`Use slopes to show $\overline{PQ}\parallel\overline{RQ}$, then use SSS.`, R`Use the Midpoint Formula to show $Q$ is the midpoint of $\overline{PR}$.`, R`Show both triangles have the same angles, then use AAA.`], exp: "Congruent triangles from coordinates → side lengths (Distance) → SSS. This is Example 3's plan. AAA isn't a congruence theorem, and Q isn't on PR.", link: "/math/solutions/#ex-3" },
    { t: "mc", q: R`A right triangle has vertices $O(0, 0)$, $A(2a, 0)$, $B(0, 2b)$. What is the midpoint of the hypotenuse?`, choices: [R`$(a, b)$`, R`$(2a, 2b)$`, R`$\left(\frac a2,\frac b2\right)$`, R`$(a, 0)$`], exp: R`$\left(\frac{2a+0}{2},\frac{0+2b}{2}\right)=(a,b)$. That's why we use $2a$ and $2b$ (#24a).`, link: "/math/solutions/#p24" },
    { t: "mc", q: R`The four sides of a quadrilateral have slopes $3,\ -\frac13,\ 3,\ -\frac13$ (in order around the shape). It must be a…`, choices: ["rectangle", "trapezoid but not a parallelogram", "rhombus for sure", "shape with no right angles"], exp: R`Opposite sides have equal slopes, so they're parallel. And $3\cdot\left(-\frac13\right)=-1$, so the corners are right angles. That's a rectangle (#19).`, link: "/math/solutions/#p19" },
    { t: "num", q: R`A metal piece is a triangle with $A(0, 0)$, $B(6, 8)$, $C(12, 0)$ (units: cm). Find its perimeter.`, ans: 32, exp: R`$AB=\sqrt{36+64}=10$, $BC=\sqrt{36+64}=10$, $AC=12$. Perimeter $=10+10+12=32$ cm. (And it's isosceles!)`, link: "/math/solutions/#p17" },
    { t: "mc", q: R`Square $TUVW$ has $T(0, 3)$, $U(3, 0)$, $V(0, -3)$, $W(-3, 0)$. Without calculating, why are its diagonals perpendicular?`, choices: ["They lie on the x-axis and y-axis, which are perpendicular.", "All squares have congruent diagonals.", "Their midpoints are both the origin.", "The sides all have slope 1 or −1."], exp: "Congruent diagonals or a shared midpoint don't prove perpendicular. Lying on the two axes does (#22).", link: "/math/solutions/#p22" },
    { t: "mc", q: R`You showed $\overline{OT}\parallel\overline{UV}$ (equal slopes). So $\angle TOU\cong\angle VUO$ by the…`, choices: ["Alternate Interior Angles Theorem", "Alternate Interior Angles Converse", "Vertical Angles Congruence Theorem", "SSS Congruence Theorem"], exp: "You know the lines are parallel and conclude the angles are congruent. That's the theorem. The converse is the reverse direction.", link: "/math/solutions/#notes-2" },
    { t: "mc", q: R`You proved $\triangle ABC\cong\triangle DEF$ by SSS. Which reason lets you conclude $\angle A\cong\angle D$?`, choices: ["Corresponding parts of congruent triangles are congruent", "SSS Congruence Theorem", "Reflexive Property of Congruence", "Definition of midpoint"], exp: "SSS proves the triangles. The matching angles follow from corresponding parts.", link: "/math/solutions/#notes-2" },
    { t: "mc", q: "Which coordinates can represent ANY point on the y-axis?", choices: [R`$(0, c)$`, R`$(c, 0)$`, R`$(c, c)$`, R`$(0, 0)$`], exp: "Every point on the y-axis has x-coordinate 0 (Explore It, p. 273).", link: "/math/solutions/#explore-it" },
    { t: "num", q: R`Two angles, $(5x-8)^\circ$ and $(3x+12)^\circ$, are vertical angles. Find $x$.`, ans: 10, exp: R`Vertical angles are congruent: $5x-8=3x+12\Rightarrow 2x=20\Rightarrow x=10$ (like #32).`, link: "/math/solutions/#p32" },
    { t: "mc", q: "Two triangles have two pairs of congruent angles marked and no sides marked. Can you prove they're congruent?", choices: ["No, you need at least one pair of congruent sides", "Yes, by AAA", "Yes, by ASA", "Yes, by HL"], exp: "Angles alone can't prove congruence; the triangles could be different sizes (#29).", link: "/math/solutions/#p29" },
  ];
  const host = M.$("#testHost");
  let qs, timerOn = false, t0, tick, submitted;

  function intro() {
    const best = M.progress.getBest("test");
    host.innerHTML = `<div class="card"><h2 class="mt0">Before you start</h2><ul><li>12 questions, mixed types. Show your work on paper like a real test.</li><li>Typed answers accept numbers, fractions like <code>-1/2</code>, and points like <code>(3, 2)</code>.</li><li>You'll get a full review with explanations at the end.</li></ul>
      <label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" id="tmr" style="width:22px;height:22px"> <span><b>Timed mode</b> (25 minutes, like class)</span></label>
      ${best != null ? `<p class="mt1 mb0">Best score so far: <b>${best}%</b></p>` : ""}
      <div class="row mt2"><button class="btn btn-primary" id="begin">Start the test ▶</button></div></div>`;
    M.$("#begin").addEventListener("click", () => { timerOn = M.$("#tmr").checked; begin(); });
  }
  function begin() {
    qs = M.shuffle(BANK).slice(0, 12).map((q) => Object.assign({}, q, { order: q.t === "mc" ? M.shuffle(q.choices) : null }));
    submitted = false; t0 = performance.now();
    host.innerHTML = qs.map((q, i) => `<div class="card tq" id="q${i}"><span class="qn">QUESTION ${i + 1} OF 12</span><p class="big-q mt1" style="font-size:1.15rem">${M.md(q.q)}</p>
      ${q.t === "mc" ? `<div class="choices">${q.order.map((c, j) => `<button class="choice" data-q="${i}" data-c="${M.esc(c)}"><span class="key">${"ABCD"[j]}</span><span>${M.md(c)}</span></button>`).join("")}</div>`
        : `<input type="text" class="mono" data-q="${i}" placeholder="${q.t === "point" ? "(x, y)" : "your answer"}" autocomplete="off" autocapitalize="off" spellcheck="false">`}
      <div class="exp" id="e${i}"></div></div>`).join("") +
      `<div class="sticky-bar"><div class="flex-between"><span><b id="answered">0</b>/12 answered${timerOn ? ` · ⏱ <b id="clock">25:00</b>` : ""}</span><button class="btn btn-primary" id="submit">Submit test</button></div></div>`;
    host.addEventListener("click", onPick);
    host.addEventListener("input", countAnswered);
    M.$("#submit").addEventListener("click", () => {
      const btn = M.$("#submit"), n = countAnswered();
      if (n < 12 && btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = `${12 - n} blank. Tap again to submit`; return; }
      submit();
    });
    if (timerOn) tick = setInterval(() => { const left = Math.max(0, 25 * 60 - (performance.now() - t0) / 1000); const el = M.$("#clock"); if (el) el.textContent = Math.floor(left / 60) + ":" + String(Math.floor(left % 60)).padStart(2, "0"); if (left <= 0) { M.toast("Time's up!"); submit(); } }, 500);
    window.scrollTo({ top: host.offsetTop - 80, behavior: "smooth" });
  }
  function onPick(e) {
    const b = e.target.closest(".choice"); if (!b || submitted) return;
    const i = b.getAttribute("data-q");
    M.$$(`.choice[data-q="${i}"]`).forEach((c) => c.classList.toggle("right", c === b));
    qs[i].pick = b.getAttribute("data-c"); countAnswered(); M.sfx("tick");
  }
  function countAnswered() {
    if (!qs) return 0;
    const n = qs.filter((q, i) => (q.t === "mc" ? q.pick != null : (M.$(`input[data-q="${i}"]`) || {}).value)).length;
    const el = M.$("#answered"); if (el) el.textContent = n;
    return n;
  }
  function submit() {
    if (submitted) return; submitted = true; clearInterval(tick);
    let right = 0;
    qs.forEach((q, i) => {
      let ok = false, given = "";
      if (q.t === "mc") { ok = q.pick === q.choices[0]; given = q.pick ? M.md(q.pick) : "(blank)"; }
      else { const v = M.$(`input[data-q="${i}"]`).value; given = M.esc(v || "(blank)"); if (q.t === "num") ok = M.close(M.parseAnswer(v), q.ans); else { const pt = M.parsePoint(v); ok = !!pt && M.close(pt[0], q.ans[0]) && M.close(pt[1], q.ans[1]); } M.$(`input[data-q="${i}"]`).disabled = true; }
      if (ok) right++;
      const card = M.$("#q" + i); card.classList.add(ok ? "ok" : "no");
      M.$$(`.choice[data-q="${i}"]`).forEach((c) => { c.disabled = true; c.classList.remove("right"); if (c.getAttribute("data-c") === q.choices[0]) c.classList.add("right"); else if (c.getAttribute("data-c") === q.pick) c.classList.add("wrong"); });
      const correctTxt = q.t === "mc" ? M.md(q.choices[0]) : q.t === "num" ? q.ans : `(${q.ans[0]}, ${q.ans[1]})`;
      const e = M.$("#e" + i); e.classList.add("show");
      e.innerHTML = `<div class="${ok ? "tip" : "warn"}"><span class="callout-title">${ok ? "✓ Correct" : "✗ Not quite"}</span>${ok ? "" : `You put: ${given}. Correct: <b>${correctTxt}</b><br>`}${M.md(q.exp)} <a href="${q.link}">Review this →</a></div>`;
    });
    const pct = Math.round((100 * right) / 12);
    const isBest = M.progress.best("test", pct);
    const mins = Math.round((performance.now() - t0) / 60000);
    const msg = pct >= 90 ? "You're ready. Seriously. 🏆" : pct >= 80 ? "Test-ready! Review the misses and you're golden." : pct >= 60 ? "Close! Review the red ones, then try a fresh test." : "Good baseline. Watch the videos for the red topics, then retake it.";
    host.insertAdjacentHTML("afterbegin", `<div class="card center" id="result" style="background:${pct >= 80 ? "var(--good-bg)" : "var(--hi-bg)"}"><div class="score-big">${pct}%</div><p class="big-q">${right} of 12 · ${msg}</p><p class="muted mb1">${mins ? `Took about ${mins} min. ` : ""}${isBest ? "🏆 New best!" : ""}</p><div class="row" style="justify-content:center"><button class="btn btn-primary" id="again">Take a new test</button><a class="btn" href="/math/practice/">Practice more</a></div></div>`);
    M.$("#again").addEventListener("click", () => { host.removeEventListener("click", onPick); intro(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    const sb = M.$(".sticky-bar"); if (sb) sb.remove();
    if (pct >= 80) { M.confetti(); M.sfx("win"); }
    window.scrollTo({ top: host.offsetTop - 80, behavior: "smooth" });
  }
  intro();
})();
