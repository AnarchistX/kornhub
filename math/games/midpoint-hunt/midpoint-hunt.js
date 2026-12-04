(function () {
  "use strict";
  const host = M.$("#game"), R = M.rint;
  let rounds, k, score, done;
  function makeRound(rev) {
    for (;;) {
      const A = [R(-6, 6), R(-5, 5)], B = [R(-6, 6), R(-5, 5)];
      if ((A[0] - B[0]) % 2 || (A[1] - B[1]) % 2) continue;
      if (Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]) < 6) continue;
      const Mp = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      return rev ? { rev: true, A, M: Mp, ans: B } : { rev: false, A, B, ans: Mp };
    }
  }
  function start() { rounds = [0, 0, 0, 0, 0, 0, 1, 1, 1, 1].map((r) => makeRound(!!r)); k = 0; score = 0; load(); }
  function load() {
    const r = rounds[k]; done = false;
    host.innerHTML = `<div class="hud"><div class="stat"><b>${k + 1}/10</b><span>round</span></div><div class="stat"><b id="sc">${score}</b><span>score</span></div></div>
      <div class="card"><p class="big-q mb1">${r.rev ? `🔁 Reverse! <b>M(${r.M[0]}, ${r.M[1]})</b> is the midpoint of A and B. Tap where <b>B</b> must be.` : `Tap the midpoint of <b>A(${r.A[0]}, ${r.A[1]})</b> and <b>B(${r.B[0]}, ${r.B[1]})</b>.`}</p><div id="mp"></div><div class="fb" id="fb"></div><div class="row mt1" id="nx" style="display:none"><button class="btn btn-primary" id="nxb">${k < 9 ? "Next ▶" : "Results"}</button></div></div>`;
    const P = new M.Plane(M.$("#mp"), { xmin: -7, xmax: 7, ymin: -6, ymax: 6, width: 520, numStep: 2 });
    P.svg.style.cursor = "crosshair";
    const base = () => {
      P.clear();
      P.dot(r.A, { label: `A(${r.A[0]}, ${r.A[1]})`, pos: "n", color: "slope", solid: true });
      if (r.rev) P.dot(r.M, { label: `M(${r.M[0]}, ${r.M[1]})`, pos: "n", color: "mid", solid: true });
      else P.dot(r.B, { label: `B(${r.B[0]}, ${r.B[1]})`, pos: "n", color: "slope", solid: true });
    };
    base();
    P.svg.addEventListener("click", (e) => {
      if (done) return;
      const m = P.toMath(e.clientX, e.clientY), g = [Math.round(m.x), Math.round(m.y)];
      if (g[0] < -7 || g[0] > 7 || g[1] < -6 || g[1] > 6) return;
      done = true;
      const off = Math.max(Math.abs(g[0] - r.ans[0]), Math.abs(g[1] - r.ans[1]));
      const pts = off === 0 ? 10 : off === 1 ? 4 : 0; score += pts; M.$("#sc").textContent = score;
      base();
      const end = r.rev ? r.ans : r.B;
      P.seg(r.A, end, { color: "mid", width: 3, dash: true });
      P.dot(r.ans, { label: `(${r.ans[0]}, ${r.ans[1]})`, pos: "s", color: "mid", solid: true, r: 8 });
      if (off) P.dot(g, { color: "dist", r: 7, label: "you", pos: "e" });
      const fb = M.$("#fb");
      const work = r.rev ? `B = (2·${r.M[0]} − ${M.paren(r.A[0])}, 2·${r.M[1]} − ${M.paren(r.A[1])}) = (${r.ans[0]}, ${r.ans[1]}). <i>The midpoint is halfway, so B is as far past M as A is before it.</i>` : `((${r.A[0]} + ${M.paren(r.B[0])})/2, (${r.A[1]} + ${M.paren(r.B[1])})/2) = (${r.ans[0]}, ${r.ans[1]})`;
      fb.className = "fb show " + (pts ? "good" : "bad");
      fb.innerHTML = `${off === 0 ? "🎯 Bullseye! +10" : off === 1 ? "So close! +4" : "Missed."}<span class="fb-sub">${work}</span>`;
      M.sfx(pts === 10 ? "good" : pts ? "tick" : "bad");
      M.$("#nx").style.display = ""; M.$("#nxb").addEventListener("click", () => { k++; if (k < 10) load(); else finish(); });
    });
  }
  function finish() {
    M.game.end({ id: "midpoint-hunt", score, title: score >= 90 ? "Sharpshooter! 🎯" : "Nice hunting!", stats: [["score", score + "/100"], ["rounds", 10], ["reverse", 4]], msg: "Midpoint = average. Reverse: double the midpoint, subtract the endpoint you know.", onAgain: start });
    host.innerHTML = `<div class="card center"><p class="big-q">Score: ${score}/100</p><button class="btn btn-primary" id="again">Play again</button></div>`;
    M.$("#again").addEventListener("click", start);
  }
  start();
})();
