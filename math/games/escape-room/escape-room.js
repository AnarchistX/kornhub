(function () {
  "use strict";
  const R = String.raw;
  const LOCKS = [
    { story: "The lab door slams shut behind you. The keypad glows: “AB = ?” Two dots are taped to the grid on the door.", q: R`Find the distance from $A(1, 2)$ to $B(7, 10)$.`, code: "10",
      fig: { view: [-1, 9, -1, 11], numStep: 2, width: 320, pts: { A: [1, 2, "A(1, 2)", "se"], B: [7, 10, "B(7, 10)", "nw"] }, segs: [["A", "B", { color: "dist" }]] },
      hint: R`$\sqrt{(7-1)^2+(10-2)^2}=\sqrt{36+64}$. Is that a famous triple, doubled?`, why: R`$\sqrt{6^2+8^2}=\sqrt{100}=10$ (a 6-8-10 triangle).` },
    { story: "A cabinet has a sticky note: “Midpoint of (−4, 9) and (10, 3). Code = x then y.”", q: R`Find the midpoint of $(-4, 9)$ and $(10, 3)$. Type the x-coordinate, then the y-coordinate.`, code: "36",
      fig: { view: [-5, 11, -1, 10], numStep: 2, width: 320, pts: { P: [-4, 9, "(−4, 9)", "ne"], Q: [10, 3, "(10, 3)", "nw"] }, segs: [["P", "Q", { color: "mid" }]] },
      hint: R`Average the x's: $\frac{-4+10}{2}$. Average the y's: $\frac{9+3}{2}$.`, why: R`$\left(\frac{6}{2}, \frac{12}{2}\right)=(3, 6)$, so the code is 3 then 6.` },
    { story: "Inside: a laser grid. One beam runs through (2, −3) and (5, 9). The lock wants its slope.", q: R`Find the slope of the line through $(2, -3)$ and $(5, 9)$.`, code: "4",
      fig: { view: [-1, 7, -4, 10], numStep: 2, width: 320, pts: { P: [2, -3, "(2, −3)", "se"], Q: [5, 9, "(5, 9)", "nw"] }, segs: [["P", "Q", { color: "slope" }]] },
      hint: R`$m=\frac{9-(-3)}{5-2}$. Careful with minus a negative.`, why: R`$\frac{12}{3}=4$.` },
    { story: "A second beam must cross the first at a perfect right angle. The first beam's slope is 2/3. The panel shows: “m = −?/? — type both digits.”", q: R`A line is perpendicular to a line with slope $\frac{2}{3}$. Its slope is $-\frac{a}{b}$. Type $a$ then $b$.`, code: "32",
      fig: null, hint: R`Perpendicular slopes: flip the fraction and switch the sign.`, why: R`$\frac23 \to -\frac32$, and $\frac23\cdot\left(-\frac32\right)=-1$. Code: 3, 2.` },
    { story: "The last door. A triangle is etched into the steel: A(0, 0), B(8, 15), C(16, 0). “PERIMETER UNLOCKS.”", q: R`Find the perimeter of $\triangle ABC$ with $A(0, 0)$, $B(8, 15)$, $C(16, 0)$.`, code: "50",
      fig: { view: [-1, 17, -1, 16], numStep: 4, width: 320, pts: { A: [0, 0, "A", "sw"], B: [8, 15, "B(8, 15)", "n"], C: [16, 0, "C(16, 0)", "se"] }, polys: [["A", "B", "C", { fill: "dist" }]] },
      hint: R`$AB=\sqrt{8^2+15^2}$. That's another famous triple! $BC$ is the mirror image. $AC$ is flat.`, why: R`$AB=BC=17$ (8-15-17), $AC=16$, so $17+17+16=50$. Bonus: it's isosceles!` },
  ];
  const host = M.$("#game");
  let li, entry, t0, timer, hintsUsed, wrongs;

  function intro() {
    host.innerHTML = `<div class="card"><p class="story">It's 4:59 PM on a Friday. You stayed late to finish your coordinate proofs… and the lab door just locked itself.</p><p>Five locks stand between you and the weekend. Each code is the answer to a coordinate puzzle. Hints cost 30 seconds.</p><div class="row"><button class="btn btn-primary" id="go">Start the clock ⏱</button></div></div>`;
    M.$("#go").addEventListener("click", () => { li = 0; hintsUsed = 0; wrongs = 0; t0 = performance.now(); timer = setInterval(tick, 250); load(); });
  }
  const secs = () => Math.floor((performance.now() - t0) / 1000) + hintsUsed * 30;
  const fmt = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function tick() { const el = M.$("#clock"); if (el) el.textContent = fmt(secs()); }
  function load() {
    const L = LOCKS[li]; entry = "";
    host.innerHTML = `<div class="hud"><div class="stat"><b id="clock">${fmt(secs())}</b><span>time</span></div><div class="stat"><b>${li + 1}/5</b><span>lock</span></div></div>
      <div class="locks">${LOCKS.map((_, i) => `<span class="emoji ${i < li ? "open" : ""}">${i < li ? "🔓" : "🔒"}</span>`).join("")}</div>
      <div class="lockbox"><div class="card"><p class="story mb1">${M.esc(L.story)}</p><p class="mb1"><b>${M.md(L.q)}</b></p>${L.fig ? '<div id="efig"></div>' : ""}<div class="row mt1"><button class="btn btn-sm btn-hi" id="hint">💡 Hint (+30 s)</button></div><div class="note hintbox" id="hintbox" style="display:none">${M.md(L.hint)}</div></div>
        <div class="card"><div class="codewin" id="code">_</div><div class="keypad" id="kp">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="btn" data-k="${n}">${n}</button>`).join("")}<button class="btn" data-k="del">⌫</button><button class="btn" data-k="0">0</button><button class="btn btn-primary" data-k="ok">↵</button></div><div class="fb" id="fb"></div></div></div>`;
    if (L.fig) M.figure(M.$("#efig"), L.fig);
    M.$("#hint").addEventListener("click", () => { if (M.$("#hintbox").style.display === "none") { M.$("#hintbox").style.display = "block"; hintsUsed++; tick(); } });
    M.$("#kp").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) key(b.getAttribute("data-k")); });
    paintCode();
  }
  function paintCode() { M.$("#code").textContent = entry || "_"; }
  function key(k) {
    if (k === "del") entry = entry.slice(0, -1);
    else if (k === "ok") return submit();
    else if (entry.length < 4) entry += k;
    M.sfx("tick"); paintCode();
  }
  document.addEventListener("keydown", (e) => { if (!M.$("#kp")) return; if (/^[0-9]$/.test(e.key)) key(e.key); else if (e.key === "Backspace") key("del"); else if (e.key === "Enter") key("ok"); });
  function submit() {
    const L = LOCKS[li], fb = M.$("#fb");
    if (entry === L.code) {
      M.sfx("unlock"); fb.className = "fb show good"; fb.innerHTML = `🔓 CLICK. <span class="fb-sub">${M.md(L.why)}</span>`;
      M.$("#kp").style.pointerEvents = "none";
      setTimeout(() => { li++; if (li < LOCKS.length) load(); else win(); }, 1900);
    } else {
      wrongs++; M.sfx("bad"); const c = M.$("#code"); c.classList.add("shake"); setTimeout(() => c.classList.remove("shake"), 400);
      fb.className = "fb show bad"; fb.textContent = "BZZT. Wrong code. Check your work (or grab a hint)."; entry = ""; paintCode();
    }
  }
  function win() {
    clearInterval(timer);
    const s = secs();
    M.progress.mark("escape:done");
    M.game.end({ id: "escape-room", score: s, lowerBetter: true, win: true, title: "You escaped! 🎉", msg: `The door swings open. Distance, midpoint, slope, perpendicular slopes, and an isosceles perimeter, all cracked.`, stats: [["time", fmt(s)], ["hints", hintsUsed], ["wrong codes", wrongs]], onAgain: intro });
    host.innerHTML = `<div class="card center"><p class="story">Freedom! Time: ${fmt(s)}</p><div class="locks">${LOCKS.map(() => '<span class="emoji open">🔓</span>').join("")}</div><button class="btn btn-primary" id="again">Play again</button></div>`;
    M.$("#again").addEventListener("click", intro);
  }
  intro();
})();
