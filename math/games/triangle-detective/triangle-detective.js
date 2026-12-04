(function () {
  "use strict";
  const host = M.$("#game");
  const R = M.rint;
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const fits = (T) => T.every(([x, y]) => x >= 0 && x <= 10 && y >= 0 && y <= 10);
  function classify(T) {
    const [A, B, C] = T, s = [d2(A, B), d2(B, C), d2(C, A)];
    const eq = (s[0] === s[1]) + (s[1] === s[2]) + (s[2] === s[0]);
    const sides = eq === 3 ? "equilateral" : eq >= 1 ? "isosceles" : "scalene";
    const dot = (o, p, q) => (p[0] - o[0]) * (q[0] - o[0]) + (p[1] - o[1]) * (q[1] - o[1]);
    const right = dot(A, B, C) === 0 ? "A" : dot(B, A, C) === 0 ? "B" : dot(C, A, B) === 0 ? "C" : null;
    const area2 = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]));
    return { sides, right, area2, s };
  }
  function gen(kind) {
    for (let tries = 0; tries < 400; tries++) {
      let T;
      const x0 = R(0, 4), y0 = R(0, 4);
      if (kind === "iso") { const a = R(1, 3), h = R(2, 7); if (h === a) continue; T = [[x0, y0], [x0 + 2 * a, y0], [x0 + a, y0 + h]]; if (Math.random() < 0.4) T = T.map(([x, y]) => [y, x]); }
      else if (kind === "isoSlant") { const a = R(1, 5), b = R(1, 5); if (a === b) continue; T = [[x0, y0], [x0 + a, y0 + b], [x0 + b, y0 + a]]; }
      else if (kind === "right") { const p = R(2, 6), q = R(2, 6); if (p === q) continue; T = [[x0, y0], [x0 + p, y0], [x0, y0 + q]]; if (Math.random() < 0.5) T = [[x0 + p, y0], [x0, y0], [x0 + p, y0 + q]]; }
      else if (kind === "rightSlant") { const a = R(1, 3), b = R(1, 3), k = R(1, 2); const A = [x0 + 2, y0], B = [A[0] + a, A[1] + b], C = [A[0] - k * b, A[1] + k * a]; T = [A, B, C]; }
      else if (kind === "rightIso") { const a = R(1, 3), b = R(0, 3); const A = [x0 + 3, y0], B = [A[0] + a, A[1] + b], C = [A[0] - b, A[1] + a]; T = [A, B, C]; }
      else { T = [[R(0, 9), R(0, 9)], [R(0, 9), R(0, 9)], [R(0, 9), R(0, 9)]]; }
      if (!fits(T)) continue;
      const c = classify(T);
      if (c.area2 < 6) continue;
      if (kind === "scalene" && (c.sides !== "scalene" || c.right)) continue;
      return M.shuffle(T);
    }
    return [[1, 1], [5, 1], [3, 5]];
  }
  const KINDS = ["iso", "isoSlant", "right", "rightSlant", "rightIso", "scalene", "scalene", "iso", "right", "isoSlant"];
  let cases, k, score, used, answers;

  function start() { cases = M.shuffle(KINDS).map(gen); k = 0; score = 0; load(); }
  function load() {
    const T = cases[k], L = ["A", "B", "C"];
    used = { d: false, s: false }; answers = {};
    host.innerHTML = `<div class="hud"><div class="stat"><b>${k + 1}/10</b><span>case</span></div><div class="stat"><b id="sc">${score}</b><span>score</span></div></div>
      <div class="grid-2" style="align-items:start"><div><div id="tp"></div></div>
      <div class="card"><p class="mb1"><b>Case file:</b> ${T.map((p, i) => `${L[i]}(${p[0]}, ${p[1]})`).join(", ")}</p>
        <p class="mb1"><b>1. By its sides it's…</b></p><div class="row" id="q1"><button class="btn btn-sm" data-a="scalene">Scalene</button><button class="btn btn-sm" data-a="isosceles">Isosceles</button><button class="btn btn-sm" data-a="equilateral">Equilateral</button></div>
        <p class="mb1 mt2"><b>2. Is it a right triangle?</b></p><div class="row" id="q2"><button class="btn btn-sm" data-a="yes">Yes</button><button class="btn btn-sm" data-a="no">No</button></div>
        <p class="mb1 mt2 muted">Tools (cost 1 point each):</p><div class="row"><button class="btn btn-sm btn-dist" id="tD">📏 Distance</button><button class="btn btn-sm btn-slope" id="tS">📐 Slope</button></div>
        <div id="tools" class="mt1"></div><div class="fb" id="fb"></div><div class="row mt1" id="nx" style="display:none"><button class="btn btn-primary" id="nxb">${k < 9 ? "Next case ▶" : "Results"}</button></div></div></div>`;
    M.figure(M.$("#tp"), { view: [-1, 11, -1, 11], width: 420, numStep: 2, pts: { A: [...T[0], `A(${T[0][0]}, ${T[0][1]})`, "n"], B: [...T[1], `B(${T[1][0]}, ${T[1][1]})`, "s"], C: [...T[2], `C(${T[2][0]}, ${T[2][1]})`, "e"] }, polys: [["A", "B", "C", { fill: "slope" }]] });
    const toolsEl = M.$("#tools");
    const sideTex = (P, Q, n) => { const s = d2(P, Q); return `${n} = ${M.tex(M.sqrtTex(s))}${Number.isInteger(Math.sqrt(s)) ? "" : " ≈ " + Math.sqrt(s).toFixed(2)}`; };
    const slopeT = (P, Q) => (Q[0] === P[0] ? "undefined" : M.tex(M.fracTex(Q[1] - P[1], Q[0] - P[0])));
    M.$("#tD").addEventListener("click", () => { if (used.d) return; used.d = true; toolsEl.insertAdjacentHTML("beforeend", `<div class="note"><b>Lengths:</b> ${sideTex(T[0], T[1], "AB")} · ${sideTex(T[1], T[2], "BC")} · ${sideTex(T[2], T[0], "CA")}</div>`); });
    M.$("#tS").addEventListener("click", () => { if (used.s) return; used.s = true; toolsEl.insertAdjacentHTML("beforeend", `<div class="note"><b>Slopes:</b> AB: ${slopeT(T[0], T[1])} · BC: ${slopeT(T[1], T[2])} · CA: ${slopeT(T[2], T[0])}</div>`); });
    const pick = (q, el) => el.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b || answers[q] != null) return; answers[q] = b.getAttribute("data-a"); M.$$("button", el).forEach((x) => (x.style.opacity = x === b ? 1 : 0.45)); if (answers.q1 && answers.q2) grade(); });
    pick("q1", M.$("#q1")); pick("q2", M.$("#q2"));
  }
  function grade() {
    const T = cases[k], c = classify(T), L = ["A", "B", "C"];
    const ok1 = answers.q1 === c.sides, ok2 = answers.q2 === (c.right ? "yes" : "no");
    const pts = Math.max(0, (ok1 ? 5 : 0) + (ok2 ? 5 : 0) - (used.d ? 1 : 0) - (used.s ? 1 : 0));
    score += pts; M.$("#sc").textContent = score;
    const s = c.s.map((v) => M.tex(M.sqrtTex(v)));
    let rightTxt = "No two sides are perpendicular (no pair of slopes multiplies to −1, and no horizontal side meets a vertical side).";
    if (c.right) { const i = L.indexOf(c.right); const P = T[i], Q = T[(i + 1) % 3], S = T[(i + 2) % 3]; const sl = (a, b) => (b[0] === a[0] ? "undefined" : M.tex(M.fracTex(b[1] - a[1], b[0] - a[0]))); rightTxt = `Right angle at ${c.right}: slopes ${sl(P, Q)} and ${sl(P, S)} ${(Q[0] === P[0] || S[0] === P[0]) ? "(one horizontal, one vertical)" : "multiply to −1"}.`; }
    const fb = M.$("#fb");
    fb.className = "fb show " + (ok1 && ok2 ? "good" : "bad");
    fb.innerHTML = `${ok1 && ok2 ? "✓ Case closed!" : "Not quite."} +${pts}<span class="fb-sub">Sides: AB = ${s[0]}, BC = ${s[1]}, CA = ${s[2]} → <b>${c.sides}</b>. ${rightTxt}</span>`;
    M.sfx(ok1 && ok2 ? "good" : "bad");
    M.$("#nx").style.display = ""; M.$("#nxb").addEventListener("click", () => { k++; if (k < 10) load(); else done(); });
  }
  function done() {
    M.game.end({ id: "triangle-detective", score, title: score >= 85 ? "Master detective! 🕵️" : "Case files closed!", stats: [["score", score + "/100"], ["cases", 10], ["tools", "your call"]], msg: "Fun fact: with whole-number coordinates you can never make an equilateral triangle. The heights would need √3!", onAgain: start });
    host.innerHTML = `<div class="card center"><p class="big-q">Score: ${score}/100</p><button class="btn btn-primary" id="again">Play again</button></div>`;
    M.$("#again").addEventListener("click", start);
  }
  start();
})();
