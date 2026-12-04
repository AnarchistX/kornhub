(function () {
  "use strict";
  // [segment endpoints, length] - lengths are distinct within a game
  const BANK = [
    ["(0, 0) → (3, 4)", "5"], ["(1, 2) → (7, 10)", "10"], ["(−2, 1) → (3, 13)", "13"], ["(0, 0) → (8, 15)", "17"],
    ["(2, −1) → (9, 23)", "25"], ["(−4, 0) → (5, 12)", "15"], ["(1, 1) → (4, 4)", "3√2"], ["(0, 0) → (2, 4)", "2√5"],
    ["(0, 0) → (h, h)", "h√2"], ["(0, 0) → (2k, 2k)", "2k√2"], ["(0, 0) → (h, k)", "√(h² + k²)"], ["(0, 0) → (0, 7)", "7"],
    ["(−3, 0) → (3, 0)", "6"], ["(1, 1) → (2, 2)", "√2"],
  ];
  const host = M.$("#game");
  let cards, open, moves, matched, t0, timer, lock;

  function start() {
    const pairs = M.shuffle(BANK).slice(0, 6);
    cards = M.shuffle(pairs.flatMap(([q, a], i) => [{ t: q, p: i, kind: "q" }, { t: a, p: i, kind: "a" }]));
    open = []; moves = 0; matched = 0; lock = false; t0 = performance.now();
    clearInterval(timer); timer = setInterval(() => { const el = M.$("#tm"); if (el) el.textContent = Math.floor((performance.now() - t0) / 1000) + "s"; }, 500);
    host.innerHTML = `<div class="hud"><div class="stat"><b id="mv">0</b><span>moves</span></div><div class="stat"><b id="mt">0/6</b><span>pairs</span></div><div class="stat"><b id="tm">0s</b><span>time</span></div></div>
      <div class="mem-grid" id="grid">${cards.map((c, i) => `<button class="mem" data-i="${i}" aria-label="card"><span class="q">?</span></button>`).join("")}</div>
      <p class="muted mt2">Tip: segment lengths come from the Distance Formula. Spot the triples: 3-4-5, 6-8-10, 5-12-13, 8-15-17, 7-24-25, 9-12-15.</p>`;
    M.$("#grid").addEventListener("click", flip);
  }
  function flip(e) {
    const b = e.target.closest("[data-i]"); if (!b || lock) return;
    const i = +b.getAttribute("data-i"), c = cards[i];
    if (c.done || open.includes(i)) return;
    b.classList.add("up"); b.innerHTML = `<span>${M.esc(c.t)}</span>`; M.sfx("flip");
    open.push(i);
    if (open.length === 2) {
      moves++; M.$("#mv").textContent = moves;
      const [a, d] = open.map((j) => cards[j]);
      if (a.p === d.p && a.kind !== d.kind) {
        a.done = d.done = true; matched++; M.$("#mt").textContent = matched + "/6"; M.sfx("good");
        open.forEach((j) => M.$(`[data-i="${j}"]`).classList.add("done")); open = [];
        if (matched === 6) setTimeout(win, 400);
      } else {
        lock = true;
        setTimeout(() => { open.forEach((j) => { const el = M.$(`[data-i="${j}"]`); el.classList.remove("up"); el.innerHTML = '<span class="q">?</span>'; }); open = []; lock = false; }, 950);
      }
    }
  }
  function win() {
    clearInterval(timer);
    const secs = Math.floor((performance.now() - t0) / 1000);
    M.game.end({ id: "memory-match", score: moves, lowerBetter: true, win: true, title: moves <= 9 ? "Photographic memory! 🃏" : "All matched!", stats: [["moves", moves], ["time", secs + "s"], ["pairs", 6]], msg: "Perfect game = 6 moves. Each length is the Distance Formula: √(Δx² + Δy²).", onAgain: start });
  }
  start();
})();
