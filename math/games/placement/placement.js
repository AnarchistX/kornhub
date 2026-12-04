(function () {
  "use strict";
  const SHAPES = [
    { name: "Rectangle, 5 by 3", v: [[0, 0], [5, 0], [5, 3], [0, 3]], start: [2, 1, 1] },
    { name: "Right triangle, legs 4 and 3", v: [[0, 0], [4, 0], [0, 3]], start: [-4, 2, 2] },
    { name: "Square, side 4", v: [[0, 0], [4, 0], [4, 4], [0, 4]], start: [-5, -4, 0] },
    { name: "Isosceles triangle, base 6, height 4", v: [[0, 0], [6, 0], [3, 4]], start: [-3, -5, 1] },
    { name: "Isosceles right triangle, legs 4", v: [[0, 0], [4, 0], [0, 4]], start: [1, -5, 3] },
  ];
  const XR = [-7, 7], YR = [-6, 6];
  const host = M.$("#game");
  let si, pos, total, locked;

  const rot = (p, r) => { let [x, y] = p; for (let i = 0; i < r; i++) [x, y] = [-y, x]; return [x, y]; };
  const verts = (s, tx, ty, r) => s.v.map((p) => { const q = rot(p, r); return [q[0] + tx, q[1] + ty]; });
  const inside = (V) => V.every(([x, y]) => x >= XR[0] && x <= XR[1] && y >= YR[0] && y <= YR[1]);
  function rules(V) {
    const sides = V.map((p, i) => [p, V[(i + 1) % V.length]]);
    const vtx = V.some(([x, y]) => x === 0 && y === 0);
    const midO = sides.some(([a, b]) => a[0] + b[0] === 0 && a[1] + b[1] === 0);
    const cx = V.reduce((s, p) => s + p[0], 0) / V.length, cy = V.reduce((s, p) => s + p[1], 0) / V.length;
    const ctr = V.length === 4 && Math.abs(cx) < 1e-9 && Math.abs(cy) < 1e-9;
    const origin = vtx || midO || ctr;
    const onAxis = sides.filter(([a, b]) => (a[1] === 0 && b[1] === 0) || (a[0] === 0 && b[0] === 0)).length;
    const q1 = V.every(([x, y]) => x >= 0 && y >= 0);
    const key = (p) => p[0] + "," + p[1];
    const set = new Set(V.map(key));
    const sym = V.every(([x, y]) => set.has(-x + "," + y));
    return { origin, how: vtx ? "vertex" : midO ? "center of a side" : ctr ? "center" : "", onAxis, q1, sym, score: (origin ? 3 : 0) + 2 * Math.min(onAxis, 2) + (q1 || sym ? 1 : 0) };
  }
  function maxScore(s) {
    let best = 0;
    for (let r = 0; r < 4; r++) for (let tx = XR[0]; tx <= XR[1]; tx++) for (let ty = YR[0]; ty <= YR[1]; ty++) {
      const V = verts(s, tx, ty, r); if (!inside(V)) continue;
      best = Math.max(best, rules(V).score);
    }
    return best;
  }
  function start() { si = 0; total = 0; load(); }
  function load() {
    const s = SHAPES[si]; pos = { tx: s.start[0], ty: s.start[1], r: s.start[2] }; locked = false;
    s.max = s.max || maxScore(s);
    host.innerHTML = `<div class="hud"><div class="stat"><b>${si + 1}/${SHAPES.length}</b><span>shape</span></div><div class="stat"><b id="tot">${total}</b><span>points</span></div></div>
      <div class="grid-2" style="align-items:start"><div><div id="pl"></div>
        <div class="row mt1" style="justify-content:center"><button class="btn btn-sm" data-m="-1,0" aria-label="left">◀</button><button class="btn btn-sm" data-m="0,1" aria-label="up">▲</button><button class="btn btn-sm" data-m="0,-1" aria-label="down">▼</button><button class="btn btn-sm" data-m="1,0" aria-label="right">▶</button><button class="btn btn-sm btn-hi" id="rot">⟳ Rotate</button></div></div>
        <div class="card"><h3 class="mt0">${M.esc(s.name)}</h3><p class="muted mb1">Drag the shape (or use the arrows). Score it on your notes' rules:</p><div class="meter" id="meter"></div>
          <p class="big-q mb1" id="sc"></p><div class="row"><button class="btn btn-primary" id="lock">🔒 Lock it in</button></div><div class="fb" id="fb"></div></div></div>`;
    const P = new M.Plane(M.$("#pl"), { xmin: XR[0], xmax: XR[1], ymin: YR[0], ymax: YR[1], width: 480, numStep: 2 });
    let drag = null;
    function draw() {
      P.clear();
      const V = verts(s, pos.tx, pos.ty, pos.r);
      const poly = P.poly(V, { fill: "slope", fillOpacity: 0.28, width: 3.5 });
      poly.style.cursor = "grab"; poly.style.touchAction = "none";
      poly.addEventListener("pointerdown", (e) => { if (locked) return; e.preventDefault(); const m = P.toMath(e.clientX, e.clientY); drag = { x: m.x, y: m.y, tx: pos.tx, ty: pos.ty }; P.svg.setPointerCapture(e.pointerId); });
      const ru = rules(V);
      const sides = V.map((p, i) => [p, V[(i + 1) % V.length]]);
      sides.forEach(([a, b]) => { const on = (a[1] === 0 && b[1] === 0) || (a[0] === 0 && b[0] === 0); if (on) P.seg(a, b, { color: "mid", width: 7 }); });
      V.forEach((p) => P.dot(p, { label: `(${p[0]}, ${p[1]})`, pos: p[1] >= (V.reduce((s2, q) => s2 + q[1], 0) / V.length) ? "n" : "s", solid: p[0] === 0 && p[1] === 0, color: p[0] === 0 && p[1] === 0 ? "dist" : null }));
      const m = M.$("#meter");
      m.innerHTML = `<div class="${ru.origin ? "ok" : "no"}">${ru.origin ? "✓" : "○"} Origin as a vertex or center${ru.origin ? ` (${ru.how})` : ""} <span class="faint">+3</span></div>
        <div class="${ru.onAxis ? "ok" : "no"}">${ru.onAxis ? "✓" : "○"} Sides on an axis: ${ru.onAxis} <span class="faint">+2 each</span></div>
        <div class="${ru.q1 || ru.sym ? "ok" : "no"}">${ru.q1 || ru.sym ? "✓" : "○"} ${ru.sym && !ru.q1 ? "Symmetric about the y-axis" : "In Quadrant I (all positive)"} <span class="faint">+1</span></div>`;
      M.$("#sc").textContent = `Convenience: ${ru.score} / ${s.max}`;
      return ru;
    }
    P.svg.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const m = P.toMath(e.clientX, e.clientY);
      const ntx = drag.tx + Math.round(m.x - drag.x), nty = drag.ty + Math.round(m.y - drag.y);
      if ((ntx !== pos.tx || nty !== pos.ty) && inside(verts(s, ntx, nty, pos.r))) { pos.tx = ntx; pos.ty = nty; draw(); M.sfx("tick"); }
    });
    const endDrag = () => { drag = null; };
    P.svg.addEventListener("pointerup", endDrag); P.svg.addEventListener("pointercancel", endDrag);
    host.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => {
      if (locked) return;
      const [dx, dy] = b.getAttribute("data-m").split(",").map(Number);
      if (inside(verts(s, pos.tx + dx, pos.ty + dy, pos.r))) { pos.tx += dx; pos.ty += dy; draw(); M.sfx("tick"); }
    }));
    M.$("#rot").addEventListener("click", () => {
      if (locked) return;
      const nr = (pos.r + 1) % 4; let V = verts(s, pos.tx, pos.ty, nr);
      // nudge back inside if rotation pushed it out
      for (let k = 0; k < 14 && !inside(V); k++) { const bad = V.find(([x, y]) => x < XR[0] || x > XR[1] || y < YR[0] || y > YR[1]); pos.tx += bad[0] < XR[0] ? 1 : bad[0] > XR[1] ? -1 : 0; pos.ty += bad[1] < YR[0] ? 1 : bad[1] > YR[1] ? -1 : 0; V = verts(s, pos.tx, pos.ty, nr); }
      if (inside(V)) { pos.r = nr; draw(); M.sfx("flip"); }
    });
    M.$("#lock").addEventListener("click", () => {
      if (locked) return;
      const ru = draw(); locked = true;
      const pts = Math.round((10 * ru.score) / s.max); total += pts; M.$("#tot").textContent = total;
      const fb = M.$("#fb");
      if (ru.score === s.max) { fb.className = "fb show good"; fb.innerHTML = `🎯 Perfect placement! +${pts}<span class="fb-sub">Look how many coordinates are 0. That's what makes the formulas short.</span>`; M.sfx("win"); M.confetti(60); }
      else {
        const tips = []; if (!ru.origin) tips.push("put a vertex on the origin (0, 0)"); if (ru.onAxis < 2) tips.push("line up sides with the x-axis and y-axis"); if (!(ru.q1 || ru.sym)) tips.push("keep it in Quadrant I");
        fb.className = "fb show bad"; fb.innerHTML = `+${pts}. Close! Next time ${tips.join(", and ")}.`; M.sfx("bad");
      }
      const b = M.$("#lock"); b.textContent = si < SHAPES.length - 1 ? "Next shape ▶" : "Finish"; locked = true;
      b.replaceWith(b.cloneNode(true)); M.$("#lock").addEventListener("click", () => { si++; if (si < SHAPES.length) load(); else finish(); });
    });
    draw();
  }
  function finish() {
    M.game.end({ id: "placement", score: total, title: total >= 45 ? "Placement pro! 📐" : "Nice placing!", stats: [["points", total + "/50"], ["shapes", SHAPES.length], ["rules", 4]], msg: "Rule of thumb: a corner on (0, 0) and sides on the axes. For isosceles triangles, centering the base on the origin works great too.", onAgain: start });
    host.innerHTML = `<div class="card center"><p class="big-q">Total: ${total}/50</p><button class="btn btn-primary" id="again">Play again</button></div>`;
    M.$("#again").addEventListener("click", start);
  }
  start();
})();
