(function () {
  "use strict";
  const BANK = [
    ["dist", "Prove △ABC is isosceles.", "Isosceles = two congruent sides, and that means lengths."],
    ["dist", "Show that AB ≅ CD.", "Congruent segments have equal lengths."],
    ["dist", "Prove the triangle is scalene.", "Scalene = no equal sides, so compare all three lengths."],
    ["dist", "Prove △PQR ≅ △STU using SSS.", "SSS = three pairs of equal side lengths."],
    ["dist", "Show the diagonals of a rectangle are congruent.", "Congruent diagonals = equal lengths."],
    ["dist", "Show point M is the same distance from A as from B.", "“Same distance” is literally distance."],
    ["dist", "Find the length of the hypotenuse.", "A length."],
    ["dist", "Show the triangle is equilateral.", "All three sides equal → three lengths."],
    ["dist", "Show all four sides of a quadrilateral are congruent (rhombus).", "Four lengths."],
    ["dist", "Find the perimeter of △ABC.", "Perimeter = sum of the side lengths."],
    ["dist", "Prove the plant stand's legs have different lengths.", "Lengths → scalene (Example 5)."],
    ["dist", "Show DG ≅ EH (after you find G and H).", "Comparing two segments' lengths. (#16 uses midpoint first, then distance.)"],
    ["mid", "Find the point exactly halfway between A and B.", "Halfway = the midpoint (the average)."],
    ["mid", "Prove M is the midpoint of AB.", "Compute the midpoint and see if it equals M."],
    ["mid", "Show that segment CD bisects AB.", "Bisect = cut in half, so show they cross at AB's midpoint."],
    ["mid", "Find H, the midpoint of DA.", "Literally a midpoint."],
    ["mid", "Show the diagonals of a parallelogram bisect each other.", "Both diagonals have the same midpoint."],
    ["mid", "Find the center of a segment from (−2h, 0) to (2h, 0).", "Center of a segment = midpoint, which here is the origin."],
    ["mid", "Find where a median meets the opposite side.", "A median goes to the midpoint of the opposite side."],
    ["mid", "One endpoint is (1, 2) and the midpoint is (4, 5). Find the other endpoint.", "Work the midpoint formula backward."],
    ["slope", "Prove AB ∥ CD.", "Parallel = equal slopes."],
    ["slope", "Show two lines are perpendicular.", "Perpendicular = slopes multiply to −1."],
    ["slope", "Prove the triangle is a right triangle.", "A right angle = two perpendicular sides → slopes multiply to −1."],
    ["slope", "Show PQRS is a parallelogram (opposite sides parallel).", "Parallel sides = equal slopes."],
    ["slope", "Show that three points lie on the same line.", "Collinear = the same slope between each pair."],
    ["slope", "Show ∠B is a right angle.", "Right angle = perpendicular sides → slopes."],
    ["slope", "Prove the diagonals of a square are perpendicular.", "Perpendicular → slopes (product −1)."],
    ["slope", "Show UT ∥ OV so you can use alternate interior angles.", "Parallel = equal slopes (Example 4)."],
    ["slope", "Prove a quadrilateral is a rectangle by showing 4 right angles.", "Right angles → perpendicular sides → slopes."],
    ["slope", "Decide whether a side is horizontal, vertical, or slanted.", "Horizontal = slope 0, vertical = undefined."],
  ];
  const NAME = { dist: "Distance", mid: "Midpoint", slope: "Slope" };
  const host = M.$("#game");
  let score, streak, bestStreak, timeLeft, timer, queue, cur, missed, answered, correct, running = false;

  function intro() {
    host.innerHTML = `<div class="card center"><p class="big-q">Ready?</p><p class="muted">60 seconds. Pick the tool for each claim. 3 in a row = <b>×2</b>, 6 in a row = <b>×3</b>.</p><div class="row" style="justify-content:center"><button class="btn btn-primary" id="go">Start ▶</button></div></div>
      <div class="card mt2 flat"><b>Cheat sheet:</b> <span class="chip dist">Distance</span> congruent sides, isosceles, SSS · <span class="chip mid">Midpoint</span> halfway, bisects · <span class="chip slope">Slope</span> parallel, perpendicular, right angles</div>`;
    M.$("#go").addEventListener("click", start);
  }
  function start() {
    score = 0; streak = 0; bestStreak = 0; timeLeft = 60; missed = []; answered = 0; correct = 0; running = true;
    queue = M.shuffle(BANK);
    host.innerHTML = `<div class="hud"><div class="stat"><b id="sc">0</b><span>score</span></div><div class="stat"><b id="st">0</b><span>streak</span></div><div class="stat"><b id="mu">×1</b><span>bonus</span></div><div class="stat"><b id="tl">60</b><span>seconds</span></div></div>
      <div class="timer"><span id="tbar"></span></div>
      <div class="card claim" id="claim"></div>
      <div class="tool-btns mt2">
        <button class="btn btn-dist" data-t="dist">Distance<small>lengths</small></button>
        <button class="btn btn-mid" data-t="mid">Midpoint<small>halfway</small></button>
        <button class="btn btn-slope" data-t="slope">Slope<small>∥ and ⟂</small></button>
      </div>
      <div class="fb" id="fb"></div>`;
    host.querySelector(".tool-btns").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) answer(b.getAttribute("data-t")); });
    next();
    const t0 = performance.now();
    timer = setInterval(() => {
      timeLeft = Math.max(0, 60 - (performance.now() - t0) / 1000);
      M.$("#tl").textContent = Math.ceil(timeLeft);
      M.$("#tbar").style.width = (timeLeft / 60) * 100 + "%";
      if (timeLeft <= 0) finish();
    }, 100);
  }
  function next() {
    if (!queue.length) queue = M.shuffle(BANK);
    cur = queue.pop();
    const c = M.$("#claim"); c.textContent = cur[1];
  }
  const mult = () => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1);
  function answer(t) {
    if (!running) return;
    answered++;
    const fb = M.$("#fb"), claim = M.$("#claim");
    if (t === cur[0]) {
      correct++; streak++; bestStreak = Math.max(bestStreak, streak); score += 10 * mult();
      M.sfx("good"); claim.classList.remove("flash-good"); void claim.offsetWidth; claim.classList.add("flash-good");
      fb.className = "fb show good"; fb.innerHTML = `✓ ${NAME[cur[0]]}. <span class="fb-sub">${cur[2]}</span>`;
    } else {
      streak = 0; missed.push(cur);
      M.sfx("bad"); claim.classList.remove("flash-bad"); void claim.offsetWidth; claim.classList.add("flash-bad", "shake");
      setTimeout(() => claim.classList.remove("shake"), 400);
      fb.className = "fb show bad"; fb.innerHTML = `✗ It's <b>${NAME[cur[0]]}</b>. <span class="fb-sub">${cur[2]}</span>`;
    }
    M.$("#sc").textContent = score; M.$("#st").textContent = streak; M.$("#mu").textContent = "×" + mult();
    next();
  }
  function finish() {
    if (!running) return;
    running = false; clearInterval(timer);
    const acc = answered ? Math.round((100 * correct) / answered) : 0;
    const rev = missed.length ? `<details class="acc"><summary>Review the ones you missed (${missed.length})</summary><div class="acc-body"><ul class="review">${missed.map((m) => `<li><b>${M.esc(m[1])}</b> → <span class="chip ${m[0]}">${NAME[m[0]]}</span><br><span class="muted">${M.esc(m[2])}</span></li>`).join("")}</ul></div></details>` : "<p>Perfect accuracy! 🎯</p>";
    M.game.end({ id: "which-tool", score, title: score >= 150 ? "Tool master! 🧰" : score >= 80 ? "Getting fast!" : "Good start!", stats: [["score", score], ["accuracy", acc + "%"], ["best streak", bestStreak]], extra: rev, onAgain: intro });
    host.innerHTML = `<div class="card center"><p class="big-q">Time! Score: ${score}</p><button class="btn btn-primary" id="again">Play again</button></div>`;
    M.$("#again").addEventListener("click", start);
  }
  intro();
})();
