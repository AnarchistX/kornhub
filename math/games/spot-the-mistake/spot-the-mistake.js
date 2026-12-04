(function () {
  "use strict";
  const R = String.raw;
  /* [problem, lines[], index of the wrong line, explanation] */
  const BANK = [
    ["Find the distance from (1, 2) to (4, 6).", [R`$d=\sqrt{(4-1)^2+(6-2)^2}$`, R`$=\sqrt{3+4}$`, R`$=\sqrt{7}$`], 1, R`Forgot to square! It's $\sqrt{3^2+4^2}=\sqrt{9+16}=\sqrt{25}=5$.`],
    ["Midpoint of P(−2a, 0) and Q(0, a). (From your notes.)", [R`$S=\left(\frac{-2a+0}{2},\ \frac{0+0}{2}\right)$`, R`$=\left(-a,\ 0\right)$`], 0, R`The y's are $0$ (from P) and $a$ (from Q): $\frac{0+a}{2}=\frac{a}{2}$. So $S=\left(-a,\frac a2\right)$.`],
    ["Slope through (2, 5) and (6, 3).", [R`$m=\frac{6-2}{3-5}$`, R`$=\frac{4}{-2}=-2$`], 0, R`Upside down! y goes on top: $m=\frac{3-5}{6-2}=\frac{-2}{4}=-\frac12$.`],
    ["#16: Find DG with D(−2h, 0) and G(h, k).", [R`$DG=\sqrt{(h-(-2h))^2+(k-0)^2}$`, R`$=\sqrt{(-h)^2+k^2}$`, R`$=\sqrt{h^2+k^2}$`], 1, R`$h-(-2h)=h+2h=3h$, so it's $\sqrt{(3h)^2+k^2}=\sqrt{9h^2+k^2}$.`],
    ["#16: Find EH with E(2h, 0) and H(−h, k).", [R`$EH=\sqrt{(-h-2h)^2+(k-0)^2}$`, R`$=\sqrt{(-3h)^2+k^2}$`, R`$=\sqrt{-9h^2+k^2}$`], 2, R`$(-3h)^2=+9h^2$. Squaring a negative makes it positive.`],
    ["Prove ∠TOU ≅ ∠VUO. (Your notes.)", [R`$OT=UV=\sqrt{m^2+k^2}$`, R`$TU=OV=h$`, R`$\overline{OU}\cong\overline{OU}$ (Reflexive)`, R`$\triangle TOU\cong\triangle VUO$ (SSS)`, R`So $\angle TOU\cong\angle VUO$ by SSS.`], 4, R`SSS proves **triangles**. The angles follow because **corresponding parts of congruent triangles are congruent**. That's the reason to write.`],
    ["Prove ∠TOU ≅ ∠VUO using slopes. (Your notes.)", [R`$m_{OT}=\frac{k}{m}$, $m_{UV}=\frac{k}{m}$`, R`Same slope, so $\overline{OT}\parallel\overline{UV}$`, R`So $\angle TOU\cong\angle VUO$ by the Alternate Interior Angles Converse.`], 2, R`Parallel → congruent angles is the **Alternate Interior Angles Theorem**. The converse goes the other way (angles → parallel).`],
    ["#29: Can you prove △DEF ≅ △JKL?", [R`$\angle D\cong\angle J$ and $\angle E\cong\angle K$ (marked)`, R`So $\triangle DEF\cong\triangle JKL$ by AAA.`], 1, R`There's no AAA congruence. Same angles could be a small and a big triangle. You'd need a side (ASA/AAS).`],
    ["#32: Find x. (2x + 9)° and (3x − 4)° are vertical angles.", [R`$(2x+9)+(3x-4)=180$`, R`$5x+5=180$`, R`$x=35$`], 0, R`Vertical angles are **equal**, not supplementary: $2x+9=3x-4$, so $x=13$.`],
    ["#17: A(0, 0), B(5, 12), C(10, 0). Classify △ABC.", [R`$AB=13$`, R`$BC=13$`, R`$AC=10$`, R`So $\triangle ABC$ is equilateral.`], 3, R`Only two sides match. That's **isosceles**. Equilateral needs all three equal.`],
    ["Are lines with slopes 2 and −2 perpendicular?", [R`$m_1=2,\ m_2=-2$`, R`They're opposites, so the lines are perpendicular.`], 1, R`Perpendicular slopes multiply to $-1$: $2\cdot(-2)=-4$. You'd need $2$ and $-\frac12$ (flip **and** switch sign).`],
    ["Simplify ON for N(h, k).", [R`$ON=\sqrt{(h-0)^2+(k-0)^2}$`, R`$=\sqrt{h^2+k^2}$`, R`$=h+k$`], 2, R`You can't take the square root of a sum piece by piece. $\sqrt{h^2+k^2}$ is already simplest.`],
    ["#23: Place a rectangle with length ℓ and width w.", [R`$O(0,0)$`, R`$A(\ell,0)$`, R`$B(w,\ell)$`, R`$C(0,w)$`], 2, R`Opposite $O$ is $B(\ell, w)$: go $\ell$ across, then $w$ up.`],
    ["Midpoint of (2, 4) and (6, 8).", [R`$M=\left(\frac{6-2}{2},\ \frac{8-4}{2}\right)$`, R`$=(2,\ 2)$`], 0, R`Midpoint **adds**: $\left(\frac{2+6}{2},\frac{4+8}{2}\right)=(4,6)$.`],
    ["#26: Solve 3(x − 1) = −(x + 10).", [R`$3x-3=-x+10$`, R`$4x-3=10$`, R`$x=\frac{13}{4}$`], 0, R`$-(x+10)=-x-10$. The negative hits both terms. Then $4x=-7$, so $x=-\frac74$.`],
    ["#12: Simplify OT for T(2k, 2k).", [R`$OT=\sqrt{(2k)^2+(2k)^2}$`, R`$=\sqrt{2k^2+2k^2}$`, R`$=\sqrt{4k^2}=2k$`], 1, R`$(2k)^2=4k^2$ (square the 2 too), so $OT=\sqrt{8k^2}=2k\sqrt2$.`],
  ];
  const host = M.$("#game");
  let rounds, r, score, tries, firstTry;

  function start() { rounds = M.shuffle(BANK).slice(0, 10); r = 0; score = 0; firstTry = 0; show(); }
  function show() {
    const q = rounds[r]; tries = 0;
    host.innerHTML = `<div class="hud"><div class="stat"><b>${r + 1}/10</b><span>round</span></div><div class="stat"><b id="sc">${score}</b><span>score</span></div></div>
      <div class="card"><p class="big-q">${M.esc(q[0])}</p><p class="muted mb1">Tap the line with the mistake:</p><div id="lines">${q[1].map((l, i) => `<button class="sm-line" data-i="${i}"><span class="n">${i + 1}</span><span>${M.md(l)}</span></button>`).join("")}</div>
      <div class="fb" id="fb"></div><div class="row mt1" id="nextRow" style="display:none"><button class="btn btn-primary" id="nx">${r < 9 ? "Next ▶" : "See results"}</button></div></div>`;
    M.$("#lines").addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]"); if (!b || b.disabled) return;
      const i = +b.getAttribute("data-i"); tries++;
      if (i === q[2]) {
        const pts = tries === 1 ? 10 : tries === 2 ? 5 : 2; score += pts; if (tries === 1) firstTry++;
        b.classList.add("wrong"); M.sfx("good");
        M.$$(".sm-line").forEach((x) => (x.disabled = true));
        const fb = M.$("#fb"); fb.className = "fb show good"; fb.innerHTML = `✓ Found it! +${pts}<span class="fb-sub">${M.md(q[3])}</span>`;
        M.$("#sc").textContent = score; M.$("#nextRow").style.display = "";
        M.$("#nx").addEventListener("click", () => { r++; if (r < 10) show(); else done(); });
      } else {
        b.classList.add("fine", "shake"); b.disabled = true; M.sfx("bad");
        setTimeout(() => b.classList.remove("shake"), 400);
        const fb = M.$("#fb"); fb.className = "fb show bad"; fb.innerHTML = `Line ${i + 1} is actually fine. Keep looking!`;
      }
    });
  }
  function done() {
    M.game.end({ id: "spot-the-mistake", score, title: score >= 90 ? "Eagle eyes! 🦅" : score >= 60 ? "Sharp!" : "Good practice!", stats: [["score", score + "/100"], ["first try", firstTry + "/10"], ["rounds", 10]], msg: "Every one of these mistakes costs real points on tests. Now you'll catch them in your own work.", onAgain: start });
    host.innerHTML = `<div class="card center"><p class="big-q">Score: ${score}/100</p><button class="btn btn-primary" id="again">Play again</button></div>`;
    M.$("#again").addEventListener("click", start);
  }
  start();
})();
