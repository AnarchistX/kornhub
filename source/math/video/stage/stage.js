/* Proof Lab video stage: deterministic, seekable animation. renderAt(t) draws frame t and returns true if anything is moving.
   Canvas = board/graphics. Overlay = HTML/KaTeX text. Timing comes from the narration (out/<id>/timing.json). */
(function () {
  "use strict";
  const W = 1280, H = 720;
  const cv = document.getElementById("c"), ctx = cv.getContext("2d"), ov = document.getElementById("ov");
  const C = { ink: "#1b2232", ink2: "#4b5468", ink3: "#7a8296", paper: "#fbf8f1", grid: "#e4eaf3", gridS: "#cfd8e6", white: "#ffffff",
    dist: "#e2503a", distD: "#b8331f", distL: "#ffe7e1", mid: "#12a173", midD: "#0b7552", midL: "#dcf6ea",
    slope: "#2f68e0", slopeD: "#2050b8", slopeL: "#e1eaff", proof: "#7a46e8", proofD: "#5b2bc4", proofL: "#ece3ff", hi: "#ffe15c", hiL: "#fff6c7", bad: "#d93a3a" };

  /* ---------------- time helpers ---------------- */
  let T = 0, MOV = false, TM = null;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const eout = (x) => 1 - Math.pow(1 - x, 3);
  const lin = (x) => x;
  function P(a, b, e) { if (T <= a) return 0; if (T >= b) return 1; MOV = true; return (e || eio)((T - a) / (b - a)); }
  const fade = (a, d) => P(a, a + (d || 0.45), eout);
  const life = (a, b, fi, fo) => Math.min(fade(a, fi), 1 - P(b, b + (fo || 0.35)));
  const lerp = (a, b, u) => a + (b - a) * u;
  const beat = (id) => { const b = TM.beats.find((x) => x.id === id); if (!b) throw new Error("no beat " + id); return b; };
  const B = (id) => beat(id).start;
  const E = (id) => beat(id).end;
  const NX = (id) => { const i = TM.beats.findIndex((x) => x.id === id); return i + 1 < TM.beats.length ? TM.beats[i + 1].start : TM.total; };
  /* continuous motion (e.g. a point wandering) must flag MOV for every frame it's active */
  const moving = (a, b) => { if (T > a && T < b) MOV = true; return clamp((T - a) / (b - a)); };

  /* ---------------- overlay (HTML / KaTeX) ---------------- */
  const OV = [];
  function put(html, x, y, o) {
    o = o || {};
    const el = document.createElement("div");
    el.className = "o " + (o.cls || "");
    el.innerHTML = html;
    el.style.top = y + "px";
    if (o.anchor === "tr") { el.style.right = (W - x) + "px"; o.anchor = "tl0"; } else el.style.left = x + "px";
    el.style.width = o.w ? o.w + "px" : "max-content";
    ov.appendChild(el);
    const it = { el, o };
    OV.push(it);
    return it;
  }
  const K = (t, display) => katex.renderToString(t, { displayMode: !!display, throwOnError: false, strict: false });
  function tex(t, x, y, o) { o = o || {}; return put(`<div class="tex ${o.size || ""}">${K(t)}</div>`, x, y, o); }
  const ANCH = { tl: "0,0", tl0: "0,0", tc: "-50%,0", cc: "-50%,-50%", tr: "-100%,0", cl: "0,-50%" };
  function paintOverlay() {
    for (const it of OV) {
      const o = it.o;
      let a = 1, dx = 0, dy = 0, s = 1;
      if (o.fn) { const r = o.fn() || {}; a = r.a == null ? 1 : r.a; dx = r.dx || 0; dy = r.dy || 0; s = r.s || 1; }
      else if (o.show) {
        const u = fade(o.show[0], o.fi || 0.5), v = P(o.show[1], o.show[1] + 0.35);
        a = Math.min(u, 1 - v);
        if (o.rise !== false) dy = (1 - u) * 26;
        if (o.pop) s = 0.85 + 0.15 * eout(u) + (u < 1 ? 0.06 * Math.sin(u * Math.PI) : 0);
        if (o.dim) a *= 1 - 0.6 * P(o.dim[0], o.dim[0] + 0.4) * (1 - P(o.dim[1], o.dim[1] + 0.4));
        if (o.glow) s *= 1 + 0.045 * Math.sin(Math.PI * clamp((T - o.glow) / 0.7)) * (T > o.glow && T < o.glow + 0.7 ? (MOV = true, 1) : 0);
      }
      const an = ANCH[o.anchor || "tl"];
      it.el.style.opacity = a.toFixed(3);
      it.el.style.visibility = a <= 0.001 ? "hidden" : "visible";
      it.el.style.transform = `translate(${an.split(",")[0]},${an.split(",")[1]}) translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${s.toFixed(4)})`;
    }
  }

  /* ---------------- canvas helpers ---------------- */
  function bg() {
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0.5; x < W; x += 32) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 0.5; y < H; y += 32) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
  }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function boardCard(a, x, y, w, h) {
    if (a <= 0) return;
    x = x || 36; y = y || 92; w = w || 612; h = h || 600;
    ctx.save(); ctx.globalAlpha = a;
    rrect(x + 7, y + 7, w, h, 20); ctx.fillStyle = C.ink; ctx.fill();
    rrect(x, y, w, h, 20); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
    ctx.restore();
  }
  function txt(s, x, y, o) {
    o = o || {};
    ctx.save();
    ctx.globalAlpha = o.a == null ? 1 : o.a;
    ctx.font = `${o.weight || 700} ${o.size || 26}px ${o.font || "JBMono"}`;
    ctx.textAlign = o.align || "left"; ctx.textBaseline = o.base || "alphabetic";
    if (o.halo !== false) { ctx.lineWidth = o.haloW || 7; ctx.strokeStyle = o.haloColor || C.white; ctx.lineJoin = "round"; ctx.strokeText(s, x, y); }
    ctx.fillStyle = o.color || C.ink; ctx.fillText(s, x, y);
    ctx.restore();
  }
  class Plane {
    /* fits math box [x0,x1]x[y0,y1] into the pixel rect (bx,by,bw,bh) */
    constructor(x0, x1, y0, y1, rect) {
      const [bx, by, bw, bh] = rect || [36, 92, 612, 600];
      const pad = 44;
      this.u = Math.min((bw - 2 * pad) / (x1 - x0), (bh - 2 * pad) / (y1 - y0));
      this.x0 = x0; this.x1 = x1; this.y0 = y0; this.y1 = y1;
      this.left = bx + (bw - (x1 - x0) * this.u) / 2; this.top = by + (bh - (y1 - y0) * this.u) / 2;
      this.rect = [bx, by, bw, bh];
    }
    X(x) { return this.left + (x - this.x0) * this.u; }
    Y(y) { return this.top + (this.y1 - y) * this.u; }
    grid(a, step, nums) {
      if (a <= 0) return;
      step = step || 1;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.gridS; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let x = Math.ceil(this.x0 / step) * step; x <= this.x1 + 1e-9; x += step) { ctx.moveTo(this.X(x), this.Y(this.y0)); ctx.lineTo(this.X(x), this.Y(this.y1)); }
      for (let y = Math.ceil(this.y0 / step) * step; y <= this.y1 + 1e-9; y += step) { ctx.moveTo(this.X(this.x0), this.Y(y)); ctx.lineTo(this.X(this.x1), this.Y(y)); }
      ctx.stroke();
      // axes
      ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.fillStyle = C.ink;
      if (this.y0 <= 0 && this.y1 >= 0) { ctx.beginPath(); ctx.moveTo(this.X(this.x0) - 10, this.Y(0)); ctx.lineTo(this.X(this.x1) + 10, this.Y(0)); ctx.stroke(); this.arrowHead(this.X(this.x1) + 14, this.Y(0), 0); this.arrowHead(this.X(this.x0) - 14, this.Y(0), Math.PI); txt("x", this.X(this.x1) + 4, this.Y(0) + 30, { font: "Atkinson", size: 24, weight: 700, color: C.ink2, halo: false }); }
      if (this.x0 <= 0 && this.x1 >= 0) { ctx.beginPath(); ctx.moveTo(this.X(0), this.Y(this.y0) + 10); ctx.lineTo(this.X(0), this.Y(this.y1) - 10); ctx.stroke(); this.arrowHead(this.X(0), this.Y(this.y1) - 14, -Math.PI / 2); this.arrowHead(this.X(0), this.Y(this.y0) + 14, Math.PI / 2); txt("y", this.X(0) + 12, this.Y(this.y1) + 2, { font: "Atkinson", size: 24, weight: 700, color: C.ink2, halo: false }); }
      if (nums) {
        const ns = nums === true ? step : nums;
        for (let x = Math.ceil(this.x0 / ns) * ns; x <= this.x1; x += ns) if (x !== 0) txt(x < 0 ? "−" + -x : String(x), this.X(x), this.Y(0) + 24, { size: 17, color: C.ink3, align: "center", weight: 700, haloW: 4 });
        for (let y = Math.ceil(this.y0 / ns) * ns; y <= this.y1; y += ns) if (y !== 0) txt(y < 0 ? "−" + -y : String(y), this.X(0) - 9, this.Y(y) + 6, { size: 17, color: C.ink3, align: "right", weight: 700, haloW: 4 });
      }
      ctx.restore();
    }
    arrowHead(x, y, ang) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, -7); ctx.lineTo(-12, 7); ctx.closePath(); ctx.fill(); ctx.restore(); }
    seg(p, q, o) {
      o = o || {};
      const prog = o.prog == null ? 1 : o.prog, a = o.a == null ? 1 : o.a;
      if (prog <= 0 || a <= 0) return;
      const x1 = this.X(p[0]), y1 = this.Y(p[1]), x2 = this.X(q[0]), y2 = this.Y(q[1]);
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = o.w || 5; ctx.lineCap = "round";
      if (o.dash) ctx.setLineDash(o.dash === true ? [12, 10] : o.dash);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(lerp(x1, x2, prog), lerp(y1, y2, prog)); ctx.stroke(); ctx.restore();
    }
    poly(pts, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(this.X(p[0]), this.Y(p[1])) : ctx.moveTo(this.X(p[0]), this.Y(p[1]))));
      ctx.closePath();
      if (o.fill) { ctx.fillStyle = o.fill; ctx.globalAlpha = a * (o.fa == null ? 0.22 : o.fa); ctx.fill(); ctx.globalAlpha = a; }
      if (o.stroke !== false) { ctx.strokeStyle = o.stroke || C.ink; ctx.lineWidth = o.w || 5; ctx.lineJoin = "round"; ctx.stroke(); }
      ctx.restore();
    }
    dot(p, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      const r = (o.r || 10) * (o.s || 1);
      ctx.save(); ctx.globalAlpha = a;
      if (o.halo) { ctx.beginPath(); ctx.arc(this.X(p[0]), this.Y(p[1]), r * 2.1, 0, 7); ctx.fillStyle = o.color || C.ink; ctx.globalAlpha = a * 0.18; ctx.fill(); ctx.globalAlpha = a; }
      ctx.beginPath(); ctx.arc(this.X(p[0]), this.Y(p[1]), r, 0, 7);
      ctx.fillStyle = o.solid === false ? C.white : o.color || C.ink; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = o.solid === false ? o.color || C.ink : C.white; ctx.stroke();
      ctx.restore();
    }
    label(p, s, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      const size = o.size || 26, off = size * 0.75;
      const pos = o.pos || "ne";
      const d = { n: [0, -off - 4], s: [0, off + size * 0.75], e: [off, size * 0.35], w: [-off, size * 0.35], ne: [off * 0.6, -off * 0.8], nw: [-off * 0.6, -off * 0.8], se: [off * 0.6, off + size * 0.55], sw: [-off * 0.6, off + size * 0.55], c: [0, size * 0.35] }[pos];
      let align = /w/.test(pos) ? "right" : /e/.test(pos) ? "left" : "center";
      let x = this.X(p[0]) + d[0] + (o.dx || 0);
      ctx.save(); ctx.font = `${o.weight || 700} ${size}px ${o.font || "JBMono"}`; const wTxt = ctx.measureText(s).width; ctx.restore();
      let left = align === "left" ? x : align === "right" ? x - wTxt : x - wTxt / 2;
      const [bx, , bw] = this.rect, lo = bx + 10, hi = bx + bw - 10;
      if (left < lo) left = lo; if (left + wTxt > hi) left = hi - wTxt;
      txt(s, left, this.Y(p[1]) + d[1] + (o.dy || 0), { size, color: o.color || C.ink, a, align: "left", font: o.font, weight: o.weight });
    }
    ra(v, p, q, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      const s = o.size || 18;
      const V = [this.X(v[0]), this.Y(v[1])];
      const n = (pt) => { const dx = this.X(pt[0]) - V[0], dy = this.Y(pt[1]) - V[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
      const u1 = n(p), u2 = n(q);
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(V[0] + u1[0] * s, V[1] + u1[1] * s); ctx.lineTo(V[0] + (u1[0] + u2[0]) * s, V[1] + (u1[1] + u2[1]) * s); ctx.lineTo(V[0] + u2[0] * s, V[1] + u2[1] * s);
      ctx.stroke(); ctx.restore();
    }
    ticks(p, q, n, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      const x1 = this.X(p[0]), y1 = this.Y(p[1]), x2 = this.X(q[0]), y2 = this.Y(q[1]);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = 4; ctx.lineCap = "round";
      for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 9, cx = mx + ux * off, cy = my + uy * off; ctx.beginPath(); ctx.moveTo(cx + uy * 11, cy - ux * 11); ctx.lineTo(cx - uy * 11, cy + ux * 11); ctx.stroke(); }
      ctx.restore();
    }
    arc(v, p, q, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      const V = [this.X(v[0]), this.Y(v[1])];
      let a1 = Math.atan2(this.Y(p[1]) - V[1], this.X(p[0]) - V[0]), a2 = Math.atan2(this.Y(q[1]) - V[1], this.X(q[0]) - V[0]);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = 3.5;
      for (let i = 0; i < (o.n || 1); i++) { ctx.beginPath(); ctx.arc(V[0], V[1], (o.r || 30) + i * 7, a1, a1 + d, d < 0); ctx.stroke(); }
      if (o.fill) { ctx.beginPath(); ctx.moveTo(V[0], V[1]); ctx.arc(V[0], V[1], o.r || 30, a1, a1 + d, d < 0); ctx.closePath(); ctx.fillStyle = o.fill; ctx.globalAlpha = a * 0.3; ctx.fill(); }
      ctx.restore();
    }
    /* staircase: across then up, with leg labels */
    stairs(p, q, o) {
      o = o || {};
      const a = o.a == null ? 1 : o.a; if (a <= 0) return;
      const c = [q[0], p[1]];
      this.seg(p, c, { color: o.color || C.slope, w: 4, dash: [10, 8], a, prog: o.p1 == null ? 1 : o.p1 });
      this.seg(c, q, { color: o.color || C.slope, w: 4, dash: [10, 8], a, prog: o.p2 == null ? 1 : o.p2 });
      if ((o.p2 == null ? 1 : o.p2) >= 1 && p[0] !== q[0] && p[1] !== q[1]) this.ra(c, p, q, { a, size: 15 });
      if (o.run) txt(o.run, (this.X(p[0]) + this.X(q[0])) / 2, this.Y(p[1]) + (q[1] >= p[1] ? 36 : -14), { size: o.size || 28, color: o.color || C.slopeD, align: "center", a: a * (o.la == null ? 1 : o.la) });
      if (o.rise) txt(o.rise, this.X(q[0]) + (q[0] >= p[0] ? 16 : -16), (this.Y(p[1]) + this.Y(q[1])) / 2 + 10, { size: o.size || 28, color: o.color || C.slopeD, align: q[0] >= p[0] ? "left" : "right", a: a * (o.la == null ? 1 : o.la) });
      return c;
    }
  }

  /* ---------------- shared scene pieces ---------------- */
  const LESSONS = { v1: 1, v2: 2, v3: 3, v4: 4, v5: 5, v6: 6 };
  function chrome(id) {
    put(`<span class="chip" style="background:#ffe15c;color:#1b2232;border:3px solid #1b2232">PROOF LAB · 5.8</span>`, 36, 26, { show: [B("intro") + 0.6, 9999], rise: false });
    put(`<span class="chip">Lesson ${LESSONS[id]} · ${TM.title}</span>`, 1244, 26, { anchor: "tr", show: [NX("intro") - 0.2, 9999], rise: false });
  }
  function titleCard(id, titleHTML, sub) {
    const end = NX("intro") - 0.35;
    put(`<span class="chip">Lesson ${LESSONS[id]} of 6 · Coordinate Proofs</span>`, 110, 190, { show: [0.15, end] });
    put(`<div class="big-title">${titleHTML}</div>`, 110, 250, { show: [0.3, end], w: 1060 });
    put(`<div class="big-sub">${sub}</div>`, 110, 470, { show: [0.55, end], w: 1000 });
    return end;
  }
  /* big decorative triangle behind the title */
  function titleArt(end) {
    const a = life(0.1, end, 0.6, 0.4);
    if (a <= 0) return;
    const spin = P(0, end + 0.4, lin);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(1040, 420); ctx.rotate(-0.12 + spin * 0.08);
    ctx.beginPath(); ctx.moveTo(-150, 150); ctx.lineTo(150, 150); ctx.lineTo(0, -150); ctx.closePath();
    ctx.fillStyle = C.distL; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = C.ink; ctx.lineJoin = "round"; ctx.stroke();
    [[-150, 150, C.slope], [150, 150, C.mid], [0, -150, C.dist]].forEach(([x, y, c]) => { ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.white; ctx.stroke(); });
    ctx.restore();
  }
  function recapList(t0, t1, items, x, y) {
    put(`<div class="head">The recipe</div>`, x, y, { show: [t0, t1] });
    items.forEach((s, i) => put(`<div class="rule"><span class="n">${i + 1}</span><span>${s}</span></div>`, x, y + 74 + i * 68, { show: [t0 + 0.35 + i * 0.45, t1] }));
  }

  /* ======================================================================= VIDEOS */
  const V = {};

  /* ---------------- v1: the big idea ---------------- */
  V.v1 = function () {
    const tit = titleCard("v1", 'The big <span class="hl">idea</span>', TM.sub);
    chrome("v1");
    const tM = B("measure"), tT = B("tools"), tD = B("dist"), tMi = B("mid"), tS = B("slope"), tE = B("ex"), tP = B("plan"), tAB = B("ab"), tBC = B("bc"), tAC = B("ac"), tDone = B("done"), tV = B("vars"), tR = B("recap");
    put(`<div class="head">Put it on a grid.<br>Every corner gets an<br><span class="hl">address</span>: (x, y)</div>`, 690, 170, { show: [tM + 0.3, tT - 0.3] });
    put(`<div class="hand">…then the formulas do<br>the arguing for you.</div>`, 700, 420, { show: [tM + 3.2, tT - 0.3] });
    // tool cards
    const cards = [
      ["Distance", "dist", String.raw`d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}`, "proves <b>congruent sides</b>: isosceles, SSS", tD],
      ["Midpoint", "mid", String.raw`\left(\tfrac{x_1+x_2}{2},\tfrac{y_1+y_2}{2}\right)`, "proves a point is the <b>middle</b> (bisects)", tMi],
      ["Slope", "slope", String.raw`m=\frac{y_2-y_1}{x_2-x_1}`, "proves <b>parallel</b> (same slope) &amp; <b>perpendicular</b> (product −1)", tS],
    ];
    const focus = [() => life(tD, tMi - 0.15), () => life(tMi, tS - 0.15), () => life(tS, tE - 0.3)];
    cards.forEach((c, i) => {
      const y0 = 100 + i * 196;
      const t0 = tT + 1.2 + i * 2.6;
      const fn = () => {
        const base = Math.min(fade(t0), 1 - P(tE - 0.3, tE + 0.05));
        const dim = Math.max(...focus.map((f, j) => (j === i ? 0 : f())));
        const me = focus[i]();
        return { a: base * (1 - 0.6 * dim), dy: (1 - fade(t0)) * 26, s: 1 + 0.025 * me };
      };
      put(`<div class="card ${c[1]}" style="width:1120px;height:122px;box-sizing:border-box;display:flex;gap:26px;align-items:center"><div style="font-family:Bricolage;font-weight:800;font-size:44px;min-width:230px" class="c-${c[1]}">${c[0]}</div><div class="tex">${K(c[2])}</div></div>`, 80, y0, { fn });
      put(`<div class="proves c-${c[1]}" style="font-size:30px">→ ${c[3]}</div>`, 110, y0 + 138, { show: [c[4] + 0.6, tE - 0.3] });
    });
    put(`<span class="chip">Exercise 17 · p. 277</span>`, 690, 110, { show: [tE + 0.2, tV - 0.3] });
    put(`<div class="head" style="font-size:40px">Prove △ABC is isosceles.</div>`, 690, 160, { show: [tE + 0.5, tV - 0.3] });
    put(`<div class="panel-text" style="font-size:29px"><span class="u">isosceles</span> → 2 congruent sides → <span class="c-dist">lengths</span> → <span class="c-dist">Distance Formula</span></div>`, 690, 225, { w: 560, show: [tP + 0.3, tV - 0.3] });
    tex(String.raw`AB=\sqrt{5^2+12^2}=\sqrt{169}={\color{#b8331f}13}`, 690, 330, { show: [tAB + 0.3, tV - 0.3], size: "sm" });
    tex(String.raw`BC=\sqrt{5^2+(-12)^2}={\color{#b8331f}13}`, 690, 405, { show: [tBC + 0.3, tV - 0.3], size: "sm" });
    tex(String.raw`AC=|10-0|=10`, 690, 480, { show: [tAC + 0.3, tV - 0.3], size: "sm" });
    put(`<div class="card mid panel-text" style="font-size:31px;width:520px">AB = BC, so <b>△ABC is isosceles.</b> ∎</div>`, 690, 560, { show: [tDone + 0.3, tV - 0.3], pop: true });
    put(`<div class="stamp">ISOSCELES ✓</div>`, 342, 600, { anchor: "tc", show: [tDone + 1.0, tV - 0.3], pop: true, rise: false });
    // variables
    put(`<div class="card hi" style="width:540px"><div class="small" style="color:#1b2232;font-weight:700">From your class notes:</div><div class="hand" style="margin-top:8px">"When <u>variables</u> are used for the coordinates, the result is true for <u>all</u> figures of that type."</div></div>`, 690, 150, { show: [tV + 3.6, tR - 0.3] });
    put(`<div class="panel-text">Numbers → one triangle.<br><span class="c-proof">Letters → every triangle.</span></div>`, 690, 470, { show: [tV + 1.0, tR - 0.3] });
    recapList(tR + 0.2, 9999, ["<b>Place</b> it (zeros!)", "<b>Label</b> every corner", "<b>Pick</b> your tool", "<b>Calculate</b>", "<b>Conclude</b> + name the theorem"], 380, 130);

    const A = [0, 0], Bp = [5, 12], Cp = [10, 0];
    const P1 = new Plane(-1, 11, -1, 13);
    return function draw() {
      titleArt(tit);
      // board for measure + example
      const boardA = Math.max(life(tM, tT - 0.2), life(tE, tR - 0.2));
      boardCard(boardA);
      if (boardA > 0) {
        if (T < tV) {
          P1.grid(boardA, 1, 2);
          const draw1 = P(tM + 0.3, tM + 1.6);
          const ta = boardA;
          P1.poly([A, Bp, Cp], { fill: C.dist, a: ta * draw1, fa: 0.15 });
          [[A, "A(0, 0)", "s", tM + 1.0], [Bp, "B(5, 12)", "e", tM + 1.6], [Cp, "C(10, 0)", "s", tM + 2.2]].forEach(([p, s, pos, t]) => { P1.dot(p, { a: ta * fade(t), color: C.ink }); P1.label(p, s, { pos, a: ta * fade(t + 0.2), size: 26 }); });
          // AB staircase
          const sAB = life(tAB + 0.2, tBC + 0.1);
          P1.stairs(A, Bp, { a: ta * sAB, color: C.dist, p1: P(tAB + 0.2, tAB + 0.9), p2: P(tAB + 0.9, tAB + 1.6), run: "5", rise: "12", la: fade(tAB + 1.5) });
          const sBC = life(tBC + 0.2, tAC + 0.1);
          P1.stairs(Cp, Bp, { a: ta * sBC, color: C.dist, p1: P(tBC + 0.2, tBC + 0.9), p2: P(tBC + 0.9, tBC + 1.6), run: "5", rise: "12", la: fade(tBC + 1.5) });
          P1.seg(A, Cp, { color: C.slope, w: 9, a: ta * life(tAC + 0.2, tDone), prog: P(tAC + 0.2, tAC + 1.0) });
          P1.seg(A, Bp, { color: C.dist, w: 8, a: ta * fade(tAB + 2.2) });
          P1.seg(Bp, Cp, { color: C.dist, w: 8, a: ta * fade(tBC + 2.2) });
          P1.ticks(A, Bp, 1, { a: ta * fade(tDone + 0.4) }); P1.ticks(Bp, Cp, 1, { a: ta * fade(tDone + 0.4) });
        } else {
          // variables: triangle morphs while labels stay symbolic
          const P2 = new Plane(-1, 11, -1, 11);
          P2.grid(boardA, 1, false);
          const w = moving(tV + 0.3, tR - 0.2) * Math.PI * 4;
          const h = 3.2 + 1.4 * Math.sin(w), k = 5 + 3 * Math.sin(w * 0.73 + 1);
          const a2 = boardA * fade(tV + 0.2);
          const pA = [0, 0], pB = [h, k], pC = [2 * h, 0];
          P2.poly([pA, pB, pC], { fill: C.proof, a: a2, fa: 0.16 });
          P2.ticks(pA, pB, 1, { a: a2 }); P2.ticks(pB, pC, 1, { a: a2 });
          P2.dot(pA, { a: a2 }); P2.dot(pB, { a: a2 }); P2.dot(pC, { a: a2 });
          P2.label(pA, "(0, 0)", { pos: "s", a: a2 }); P2.label(pB, "(h, k)", { pos: "n", a: a2 }); P2.label(pC, "(2h, 0)", { pos: "s", a: a2 });
        }
      }
    };
  };

  /* ---------------- v2: distance ---------------- */
  V.v2 = function () {
    const tit = titleCard("v2", 'Distance <span class="hl">=</span><br>Pythagoras', TM.sub);
    chrome("v2");
    const t = (id) => B(id);
    const tP = t("pts"), tTri = t("tri"), tL = t("legs"), tPy = t("pyth"), tF = t("five"), tG = t("general"), tN = t("neg"), tFl = t("flat"), tVa = t("vars"), tMN = t("mn"), tS = t("same"), tTr = t("triples"), tR = t("recap");
    put(`<div class="head">How far is it<br>from A to B?</div>`, 690, 150, { show: [tP + 0.4, tL - 0.2] });
    tex(String.raw`\text{across: } 4-1={\color{#2050b8}3}`, 690, 170, { show: [tL + 0.4, tG - 0.2] });
    tex(String.raw`\text{up: } 5-1={\color{#2050b8}4}`, 690, 240, { show: [tL + 2.6, tG - 0.2] });
    tex(String.raw`3^2+4^2=9+16=25`, 690, 330, { show: [tPy + 3.2, tG - 0.2] });
    tex(String.raw`AB=\sqrt{25}={\color{#b8331f}5}`, 690, 410, { show: [tF + 0.3, tG - 0.2], size: "lg" });
    put(`<div class="card dist" style="width:560px"><div class="small" style="color:#1b2232;font-weight:700;margin-bottom:6px">The Distance Formula</div><div class="tex">${K(String.raw`d=\sqrt{({\color{#2050b8}x_2-x_1})^2+({\color{#2050b8}y_2-y_1})^2}`)}</div></div>`, 676, 140, { show: [tG + 1.0, tFl - 0.2] });
    put(`<div class="panel-text">across² + up², then √</div>`, 700, 300, { show: [tG + 4.0, tFl - 0.2] });
    tex(String.raw`(1-4)^2=(-3)^2=9\ \checkmark`, 690, 400, { show: [tN + 1.2, tFl - 0.2] });
    put(`<div class="small">Negative or not, <b>squaring makes it positive.</b></div>`, 690, 480, { show: [tN + 2.4, tFl - 0.2], w: 540 });
    put(`<div class="head" style="font-size:40px">Flat segment?<br>Just subtract.</div>`, 690, 150, { show: [tFl + 0.3, tVa - 0.2] });
    tex(String.raw`OV=|h-0|=h`, 690, 320, { show: [tFl + 6.5, tVa - 0.2], size: "lg" });
    put(`<span class="chip">Exercise 11 · with letters</span>`, 690, 112, { show: [tVa + 0.2, tTr - 0.2] });
    tex(String.raw`ON=\sqrt{(h-0)^2+(k-0)^2}`, 690, 170, { show: [tVa + 1.4, tTr - 0.2], size: "sm" });
    tex(String.raw`\phantom{ON}=\sqrt{h^2+k^2}`, 690, 228, { show: [tVa + 3.2, tTr - 0.2], size: "sm" });
    tex(String.raw`MN=\sqrt{(h-2h)^2+(k-0)^2}`, 690, 300, { show: [tMN + 0.8, tTr - 0.2], size: "sm" });
    tex(String.raw`\phantom{MN}=\sqrt{(-h)^2+k^2}=\sqrt{h^2+k^2}`, 690, 358, { show: [tMN + 3.0, tTr - 0.2], size: "sm" });
    put(`<div class="card mid panel-text" style="width:540px;font-size:30px">ON = MN, so △ONM is isosceles, for <b>every</b> h and k.</div>`, 690, 450, { show: [tS + 0.3, tTr - 0.2], pop: true });
    put(`<div class="head">Famous trios</div>`, 690, 120, { show: [tTr + 0.2, tR - 0.2] });
    ["3 – 4 – 5", "5 – 12 – 13", "8 – 15 – 17", "6 – 8 – 10 (double 3-4-5)"].forEach((s, i) => put(`<div class="card ${["dist", "mid", "slope", "hi"][i]} panel-text" style="width:520px;font-family:JBMono">${s}</div>`, 690, 200 + i * 104, { show: [tTr + 1.6 + i * 1.5, tR - 0.2] }));
    put(`<div class="card dist" style="width:1100px"><div class="head c-dist">Distance → congruent sides</div><div class="panel-text" style="margin-top:10px">isosceles · scalene · congruent segments · SSS</div></div>`, 640, 300, { anchor: "cc", show: [tR + 0.2, 9999], pop: true });

    const A = [1, 1], Bq = [4, 5];
    const P1 = new Plane(-4, 9, -3, 9);
    const P2 = new Plane(-1, 9, -1, 7);
    return function draw() {
      titleArt(tit);
      const b1 = life(tP, tFl - 0.1);
      boardCard(Math.max(b1, life(tFl, tR - 0.2)));
      if (b1 > 0) {
        P1.grid(b1, 1, 2);
        const sq = life(tPy + 0.5, tG + 0.5);
        // squares on the legs and hypotenuse
        P1.poly([[1, 1], [4, 1], [4, -2], [1, -2]], { fill: C.slope, a: b1 * sq * P(tPy + 0.6, tPy + 1.4), fa: 0.25, stroke: C.slopeD, w: 3 });
        P1.poly([[4, 1], [8, 1], [8, 5], [4, 5]], { fill: C.slope, a: b1 * sq * P(tPy + 1.4, tPy + 2.2), fa: 0.25, stroke: C.slopeD, w: 3 });
        P1.poly([[1, 1], [4, 5], [0, 8], [-3, 4]], { fill: C.dist, a: b1 * sq * P(tPy + 3.4, tPy + 4.4), fa: 0.25, stroke: C.distD, w: 3 });
        if (sq > 0) { P1.label([2.5, -0.5], "9", { pos: "c", a: b1 * sq * fade(tPy + 1.0), size: 40, color: C.slopeD }); P1.label([6, 3], "16", { pos: "c", a: b1 * sq * fade(tPy + 1.8), size: 40, color: C.slopeD }); P1.label([0.5, 4.5], "25", { pos: "c", a: b1 * sq * fade(tPy + 4.2), size: 40, color: C.distD }); }
        const gen = P(tG + 0.5, tG + 1.2);
        P1.stairs(A, Bq, { a: b1 * fade(tTri + 0.3), p1: P(tTri + 0.3, tTri + 1.3), p2: P(tTri + 1.3, tTri + 2.3), run: gen > 0.5 ? "x₂ − x₁" : "3", rise: gen > 0.5 ? "y₂ − y₁" : "4", la: fade(tL + 0.4) * (1 - sq), size: 30 });
        P1.seg(A, Bq, { color: C.dist, w: 7, a: b1, prog: P(tP + 1.2, tP + 2.2) });
        P1.dot(A, { a: b1 * fade(tP + 0.4) }); P1.dot(Bq, { a: b1 * fade(tP + 0.8) });
        P1.label(A, gen > 0.5 ? "(x₁, y₁)" : "A(1, 1)", { pos: "nw", a: b1 * fade(tP + 0.5) });
        P1.label(Bq, gen > 0.5 ? "(x₂, y₂)" : "B(4, 5)", { pos: "e", a: b1 * fade(tP + 0.9), dy: -14 });
        if (T > tF && T < tG + 0.6) P1.label([3.1, 2.3], "5", { pos: "c", size: 40, color: C.distD, a: b1 * fade(tF + 0.5) * (1 - gen) });
      }
      // flat segment + exercise 11
      const b2 = life(tFl, tR - 0.2);
      if (b2 > 0) {
        if (T < tVa) {
          P2.grid(b2, 1, false);
          const pr = P(tFl + 1.0, tFl + 2.2);
          P2.seg([0, 0], [6, 0], { color: C.slope, w: 10, a: b2, prog: pr });
          P2.dot([0, 0], { a: b2 }); P2.dot([6, 0], { a: b2 * fade(tFl + 2.2) });
          P2.label([0, 0], "O(0, 0)", { pos: "nw", a: b2 }); P2.label([6, 0], "V(h, 0)", { pos: "n", a: b2 * fade(tFl + 2.2) });
          P2.seg([4, 2], [4, 5.5], { color: C.mid, w: 10, a: b2 * fade(tFl + 3.6), prog: P(tFl + 3.6, tFl + 4.4) });
          P2.label([4, 5.5], "vertical: subtract y's", { pos: "n", a: b2 * fade(tFl + 4.2), size: 22, color: C.midD });
        } else {
          const Pv = new Plane(-1, 9, -1, 7);
          Pv.grid(b2, 1, false);
          const k = T > tS + 0.5 ? 4.2 + 1.5 * Math.sin(moving(tS + 0.8, tTr - 0.3) * Math.PI * 4) : 4.2, h = T > tS + 0.5 ? 3.5 + 0.8 * Math.sin(moving(tS + 0.8, tTr - 0.3) * Math.PI * 3 + 0.5) : 3.5;
          const O = [0, 0], D = [h, 0], Mp = [2 * h, 0], N = [h, k];
          const a = b2 * fade(tVa + 0.2);
          Pv.poly([O, Mp, N], { fill: C.dist, a, fa: 0.13 });
          Pv.seg(N, D, { a, w: 3, dash: [8, 7] }); Pv.ra(D, Mp, N, { a });
          Pv.seg(O, N, { color: C.dist, w: 8, a: a * fade(tVa + 1.2), prog: P(tVa + 1.2, tVa + 2.2) });
          Pv.seg(Mp, N, { color: C.dist, w: 8, a: a * fade(tMN + 0.6), prog: P(tMN + 0.6, tMN + 1.6) });
          Pv.ticks(O, N, 1, { a: a * fade(tS + 0.4) }); Pv.ticks(Mp, N, 1, { a: a * fade(tS + 0.4) });
          [[O, "O(0, 0)", "sw"], [D, "D(h, 0)", "s"], [Mp, "M(2h, 0)", "se"], [N, "N(h, k)", "n"]].forEach(([p, s, pos]) => { Pv.dot(p, { a }); Pv.label(p, s, { pos, a, size: 25 }); });
        }
      }
    };
  };

  /* ---------------- v3: midpoint & slope ---------------- */
  V.v3 = function () {
    const tit = titleCard("v3", 'Midpoint <span class="hl">&amp;</span> Slope', TM.sub);
    chrome("v3");
    const t = (id) => B(id);
    const tA = t("avg"), tPl = t("plane"), tEx = t("ex16"), tW = t("why2"), tS = t("slope"), tK = t("kinds"), tPa = t("par"), tPe = t("perp"), tE19 = t("ex19"), tSl = t("slopes"), tRe = t("rect"), tR = t("recap");
    tex(String.raw`\frac{2+8}{2}=\frac{10}{2}=5`, 640, 470, { anchor: "tc", show: [tA + 3.0, tPl - 0.2], size: "lg" });
    put(`<div class="card mid" style="width:560px"><div class="small" style="color:#1b2232;font-weight:700;margin-bottom:6px">Midpoint = the average</div><div class="tex">${K(String.raw`\left(\frac{x_1+x_2}{2},\ \frac{y_1+y_2}{2}\right)`)}</div></div>`, 676, 150, { show: [tPl + 0.6, tEx - 0.2] });
    put(`<div class="panel-text">x's with x's.<br>y's with y's.</div>`, 700, 360, { show: [tPl + 3.5, tEx - 0.2] });
    put(`<span class="chip">Exercise 16</span>`, 690, 112, { show: [tEx + 0.2, tS - 0.2] });
    tex(String.raw`H=\left(\frac{-2h+0}{2},\ \frac{0+2k}{2}\right)`, 690, 170, { show: [tEx + 4.5, tS - 0.2], size: "sm" });
    tex(String.raw`\phantom{H}=({\color{#0b7552}-h},\ {\color{#0b7552}k})`, 690, 260, { show: [tEx + 9.0, tS - 0.2], size: "sm" });
    put(`<div class="card hi panel-text" style="width:540px">Why <b>2h</b> and <b>2k</b>? Halving gives clean answers. <b>No fractions.</b></div>`, 690, 380, { show: [tW + 0.3, tS - 0.2], pop: true });
    put(`<div class="card slope" style="width:560px"><div class="small" style="color:#1b2232;font-weight:700;margin-bottom:6px">Slope = rise over run</div><div class="tex">${K(String.raw`m=\frac{y_2-y_1}{x_2-x_1}=\frac{\text{rise}}{\text{run}}`)}</div></div>`, 676, 150, { show: [tS + 0.5, tK - 0.2] });
    [["↗ uphill", "positive", "c-slope"], ["↘ downhill", "negative", "c-dist"], ["→ horizontal", "zero", "c-mid"], ["↑ vertical", "undefined (÷ 0)", "c-proof"]].forEach(([a1, b1, c1], i) => put(`<div class="panel-text"><span class="${c1}">${a1}:</span> ${b1}</div>`, 690, 150 + i * 92, { show: [tK + 0.6 + i * 2.2, tPa - 0.2] }));
    put(`<div class="head">What slope proves</div>`, 690, 120, { show: [tPa + 0.2, tE19 - 0.2] });
    put(`<div class="card slope panel-text" style="width:540px">same slope → <b>parallel ∥</b></div>`, 690, 210, { show: [tPa + 0.8, tE19 - 0.2] });
    put(`<div class="card proof panel-text" style="width:540px">product = −1 → <b>perpendicular ⟂</b><div class="tex sm" style="margin-top:8px">${K(String.raw`2\times\left(-\tfrac12\right)=-1`)}</div></div>`, 690, 330, { show: [tPe + 0.6, tE19 - 0.2] });
    put(`<div class="hand">flip the fraction,<br>switch the sign</div>`, 760, 540, { show: [tPe + 5.2, tE19 - 0.2] });
    put(`<span class="chip">Exercise 19 · p. 278</span>`, 690, 112, { show: [tE19 + 0.2, tR - 0.2] });
    put(`<div class="head" style="font-size:40px">Is PQRS a rectangle?</div>`, 690, 160, { show: [tE19 + 0.5, tR - 0.2] });
    [["PQ", "-2", tSl + 0.4], ["QR", String.raw`\tfrac12`, tSl + 2.0], ["RS", "-2", tSl + 3.6], ["SP", String.raw`\tfrac12`, tSl + 5.0]].forEach(([n, v, tt], i) => tex(String.raw`m_{${n}}=${v}`, 700 + (i % 2) * 270, 250 + Math.floor(i / 2) * 76, { show: [tt, tR - 0.2], size: "sm" }));
    put(`<div class="card mid panel-text" style="width:540px;font-size:29px">Opposite sides: same slope → ∥<br>(−2)(½) = −1 → right angles<br><b>Yes, it's a rectangle!</b></div>`, 690, 420, { show: [tRe + 0.4, tR - 0.2], pop: true });
    put(`<div class="card mid" style="width:520px"><div class="head c-mid" style="font-size:40px">Midpoint</div><div class="panel-text" style="font-size:28px;margin-top:6px">average the coordinates → proves <b>the middle</b> (bisects)</div></div>`, 80, 230, { show: [tR + 0.3, 9999], pop: true });
    put(`<div class="card slope" style="width:520px"><div class="head c-slope" style="font-size:40px">Slope</div><div class="panel-text" style="font-size:28px;margin-top:6px">rise ÷ run → proves <b>∥</b> (same) and <b>⟂</b> (product −1)</div></div>`, 680, 230, { show: [tR + 1.2, 9999], pop: true });

    return function draw() {
      titleArt(tit);
      // number line (avg)
      const nl = life(tA, tPl - 0.1);
      if (nl > 0) {
        const x0 = 140, x1 = 1140, y = 330, X = (v) => x0 + (v / 10) * (x1 - x0);
        ctx.save(); ctx.globalAlpha = nl; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0 - 20, y); ctx.lineTo(x1 + 20, y); ctx.stroke();
        for (let v = 0; v <= 10; v++) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(v), y - 12); ctx.lineTo(X(v), y + 12); ctx.stroke(); txt(String(v), X(v), y + 50, { size: 28, align: "center", color: C.ink2, halo: false }); }
        ctx.restore();
        const dotAt = (v, c, a) => { if (a <= 0) return; ctx.save(); ctx.globalAlpha = a * nl; ctx.beginPath(); ctx.arc(X(v), y, 16, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.white; ctx.stroke(); ctx.restore(); };
        dotAt(2, C.slope, fade(tA + 1.2)); dotAt(8, C.slope, fade(tA + 1.6));
        const m = P(tA + 3.0, tA + 4.6);
        if (m > 0) { ctx.save(); ctx.globalAlpha = nl; ctx.strokeStyle = C.mid; ctx.lineWidth = 5; ctx.setLineDash([12, 9]); ctx.beginPath(); ctx.moveTo(X(2), y - 50); ctx.lineTo(X(lerp(2, 5, m)), y - 50); ctx.moveTo(X(8), y - 50); ctx.lineTo(X(lerp(8, 5, m)), y - 50); ctx.stroke(); ctx.restore(); }
        dotAt(5, C.mid, fade(tA + 4.6));
        if (T > tA + 4.6) txt("5 is the midpoint", X(5), y - 80, { size: 32, align: "center", color: C.midD, a: nl * fade(tA + 4.8) });
      }
      // plane midpoint demo + ex16
      const b1 = life(tPl, tS - 0.1);
      boardCard(Math.max(b1, life(tS, tR - 0.2)));
      if (b1 > 0) {
        if (T < tEx) {
          const Pm = new Plane(-1, 9, -1, 7);
          Pm.grid(b1, 1, 1);
          const p1 = [2, 1], p2 = [8, 5], m = [5, 3];
          Pm.seg(p1, p2, { a: b1 * fade(tPl + 0.4), w: 6, prog: P(tPl + 0.4, tPl + 1.3) });
          Pm.dot(p1, { a: b1, color: C.slope }); Pm.dot(p2, { a: b1, color: C.slope });
          Pm.label(p1, "(2, 1)", { pos: "sw", a: b1 }); Pm.label(p2, "(8, 5)", { pos: "ne", a: b1 });
          const pr = fade(tPl + 2.0);
          Pm.seg([5, 0], [5, 3], { color: C.mid, w: 3, dash: [8, 7], a: b1 * pr }); Pm.seg([0, 3], [5, 3], { color: C.mid, w: 3, dash: [8, 7], a: b1 * pr });
          Pm.label([5, 0], "(2+8)/2 = 5", { pos: "s", a: b1 * pr, color: C.midD, size: 22, dy: 22 });
          Pm.label([0, 3], "(1+5)/2 = 3", { pos: "e", a: b1 * fade(tPl + 3.0), color: C.midD, size: 22, dy: -26 });
          Pm.dot(m, { a: b1 * fade(tPl + 3.6), color: C.mid, s: 1.25, halo: true }); Pm.label(m, "(5, 3)", { pos: "se", a: b1 * fade(tPl + 3.8), color: C.midD });
        } else {
          const Pe = new Plane(-5, 5, -1, 6);
          Pe.grid(b1, 1, false);
          const D = [-4, 0], Ee = [4, 0], A = [0, 4], Hm = [-2, 2];
          const a = b1 * fade(tEx + 0.2);
          Pe.poly([D, Ee, A], { fill: C.proof, a, fa: 0.1 });
          Pe.seg(D, A, { color: C.mid, w: 8, a: a * fade(tEx + 3.0) });
          [[D, "D(−2h, 0)", "s"], [Ee, "E(2h, 0)", "s"], [A, "A(0, 2k)", "e"]].forEach(([p, s, pos]) => { Pe.dot(p, { a }); Pe.label(p, s, { pos, a, size: 25 }); });
          Pe.dot(Hm, { a: a * fade(tEx + 9.0), color: C.mid, s: 1.3, halo: true }); Pe.label(Hm, "H(−h, k)", { pos: "nw", a: a * fade(tEx + 9.2), color: C.midD });
        }
      }
      // slope section
      const b2 = life(tS, tR - 0.2);
      if (b2 > 0) {
        if (T < tK) {
          const Ps = new Plane(-1, 9, -1, 7);
          Ps.grid(b2, 1, 1);
          const p1 = [1, 1], p2 = [7, 5];
          Ps.seg(p1, p2, { color: C.slope, w: 7, a: b2, prog: P(tS + 0.3, tS + 1.2) });
          Ps.stairs(p1, p2, { a: b2 * fade(tS + 1.5), p1: P(tS + 1.5, tS + 2.4), p2: P(tS + 2.4, tS + 3.3), run: "run 6", rise: "rise 4", la: fade(tS + 3.2), size: 26 });
          Ps.dot(p1, { a: b2 }); Ps.dot(p2, { a: b2 });
          if (T > tS + 4) Ps.label([4, 3], "m = 4/6 = 2/3", { pos: "nw", a: b2 * fade(tS + 4.2), color: C.slopeD, size: 26, dy: -8 });
        } else if (T < tPa) {
          // four mini graphs
          const kinds = [["positive ↗", [[-1, -1], [1, 1]], C.slope], ["negative ↘", [[-1, 1], [1, -1]], C.dist], ["zero →", [[-1, 0], [1, 0]], C.mid], ["undefined ↑", [[0, -1], [0, 1]], C.proof]];
          kinds.forEach(([name, seg, c], i) => {
            const bx = 60 + (i % 2) * 290, by = 110 + Math.floor(i / 2) * 290;
            const a = b2 * fade(tK + 0.6 + i * 2.2);
            const Pk = new Plane(-1.6, 1.6, -1.4, 1.8, [bx, by, 270, 270]);
            ctx.save(); ctx.globalAlpha = a; ctx.restore();
            if (a > 0) { Pk.grid(a * 0.9, 1, false); Pk.seg(seg[0], seg[1], { color: c, w: 9, a, prog: P(tK + 0.6 + i * 2.2, tK + 1.4 + i * 2.2) }); txt(name, bx + 135, by + 262, { size: 26, align: "center", color: c, a }); }
          });
          kinds.forEach(([name], i) => { void name; });
          // right side text for kinds
        } else if (T < tE19) {
          const Pp = new Plane(-1, 8, -1, 7);
          Pp.grid(b2, 1, false);
          if (T < tPe) {
            const a = b2 * fade(tPa + 0.3);
            Pp.seg([0, 0], [6, 4], { color: C.slope, w: 7, a, prog: P(tPa + 0.3, tPa + 1.3) });
            Pp.seg([0, 2.5], [6, 6.5], { color: C.slope, w: 7, a, prog: P(tPa + 0.8, tPa + 1.8) });
            Pp.stairs([0, 0], [3, 2], { a: a * fade(tPa + 1.8), run: "3", rise: "2", size: 24 });
            Pp.stairs([0, 2.5], [3, 4.5], { a: a * fade(tPa + 2.2), run: "3", rise: "2", size: 24 });
          } else {
            const a = b2 * fade(tPe + 0.3), c = [3.5, 3];
            Pp.seg([c[0] - 1.6, c[1] - 3.2], [c[0] + 1.6, c[1] + 3.2], { color: C.slope, w: 7, a, prog: P(tPe + 0.3, tPe + 1.2) });
            Pp.seg([c[0] - 3.4, c[1] + 1.7], [c[0] + 3.4, c[1] - 1.7], { color: C.proof, w: 7, a, prog: P(tPe + 1.0, tPe + 1.9) });
            Pp.ra(c, [c[0] + 1, c[1] + 2], [c[0] + 2, c[1] - 1], { a: a * fade(tPe + 2.0), size: 22 });
            Pp.label([c[0] + 1.6, c[1] + 3.2], "m = 2", { pos: "e", a, color: C.slopeD });
            Pp.label([c[0] + 3.4, c[1] - 1.7], "m = −½", { pos: "s", a: a * fade(tPe + 1.6), color: C.proofD });
          }
        } else {
          const Pr = new Plane(-4, 5, -7, 4);
          Pr.grid(b2, 1, 2);
          const Pq = [0, 2], Q = [3, -4], R = [1, -5], S = [-2, 1];
          const a = b2 * fade(tE19 + 0.3);
          Pr.poly([Pq, Q, R, S], { fill: C.slope, a, fa: 0.12, w: 4 });
          const segs = [[Pq, Q, "−2", tSl + 0.4, C.dist], [Q, R, "½", tSl + 2.0, C.mid], [R, S, "−2", tSl + 3.6, C.dist], [S, Pq, "½", tSl + 5.0, C.mid]];
          segs.forEach(([p, q, s, tt, c]) => { const sa = a * fade(tt); Pr.seg(p, q, { color: c, w: 8, a: sa }); Pr.label([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s, { pos: "c", a: sa, size: 30, color: c === C.dist ? C.distD : C.midD }); });
          [[Pq, "P", "n"], [Q, "Q", "e"], [R, "R", "s"], [S, "S", "w"]].forEach(([p, s, pos]) => { Pr.dot(p, { a }); Pr.label(p, s, { pos, a, size: 28 }); });
          const ra = a * fade(tRe + 2.5);
          Pr.ra(Pq, S, Q, { a: ra }); Pr.ra(Q, Pq, R, { a: ra }); Pr.ra(R, Q, S, { a: ra }); Pr.ra(S, R, Pq, { a: ra });
        }
      }
    };
  };

  /* ---------------- v4: placing figures ---------------- */
  V.v4 = function () {
    const tit = titleCard("v4", 'Placing figures<br><span class="hl">like a pro</span>', TM.sub);
    chrome("v4");
    const t = (id) => B(id);
    const t1 = t("r1"), t2 = t("r2"), t3 = t("r3"), t4 = t("r4"), tB = t("bad"), tG = t("good"), tRt = t("right"), tI = t("isos"), tH = t("twoh"), tX = t("ex22"), tR = t("recap");
    const rules = [
      ['Use the <span class="u">origin</span> as a <span class="u">vertex</span> or <span class="u">center</span>.', t1],
      ['Place at least one <span class="u">side</span> on an <span class="u">axis</span>.', t2],
      ['Usually keep the <span class="u">figure</span> in the <span class="u">first quadrant</span>.', t3],
      ['Use <span class="u">coordinates</span> that make <span class="u">computations</span> as <span class="u">simple</span> as possible.', t4],
    ];
    put(`<div class="small" style="font-weight:700;color:#1b2232">From your class notes:</div>`, 690, 112, { show: [t1 + 0.1, tB - 0.2] });
    rules.forEach(([s, tt], i) => put(`<div class="rule"><span class="n">${i + 1}</span><span>${s}</span></div>`, 690, 160 + i * 124, { show: [tt + 0.2, tB - 0.2], w: 560 }));
    put(`<div class="stamp red">MESSY</div>`, 980, 200, { anchor: "tc", show: [tB + 1.8, tG + 0.2], pop: true, rise: false });
    put(`<div class="stamp">CLEAN ✓</div>`, 980, 200, { anchor: "tc", show: [tG + 3.0, tRt - 0.2], pop: true, rise: false });
    put(`<div class="panel-text" style="width:520px">(0, 0) · (a, 0)<br>(a, a) · (0, a)</div>`, 720, 330, { show: [tG + 3.4, tRt - 0.2] });
    put(`<div class="head" style="font-size:40px">Right triangle</div><div class="panel-text" style="margin-top:12px">right angle at the origin,<br>legs on the axes</div>`, 690, 170, { show: [tRt + 0.3, tI - 0.2] });
    put(`<div class="head" style="font-size:40px">Isosceles triangle</div><div class="panel-text" style="margin-top:12px">center the base on the origin.<br><span class="c-proof">The y-axis is a mirror.</span></div>`, 690, 170, { show: [tI + 0.3, tH - 0.2] });
    put(`<div class="head" style="font-size:40px">Midpoints coming?<br>Use <span class="hl">2h</span> and <span class="hl">2k</span>.</div>`, 690, 130, { show: [tH + 0.2, tX - 0.2] });
    tex(String.raw`\left(\frac{0+2h}{2},0\right)=(h,0)\ {\color{#0b7552}\checkmark}`, 690, 300, { show: [tH + 2.4, tX - 0.2], size: "sm" });
    tex(String.raw`\left(\frac{0+h}{2},0\right)=\left(\frac{h}{2},0\right)\ {\color{#b8331f}\text{fractions}}`, 690, 400, { show: [tH + 4.2, tX - 0.2], size: "sm" });
    put(`<span class="chip">Exercise 22 · p. 278</span>`, 690, 112, { show: [tX + 0.2, tR - 0.2] });
    put(`<div class="panel-text" style="width:540px">Diagonals lie <b>on the axes</b>.<br>Axes are perpendicular,<br>so the diagonals are too.<br><span class="c-mid">No calculation needed!</span></div>`, 690, 170, { show: [tX + 1.2, tR - 0.2] });
    put(`<div class="big-title" style="font-size:78px;text-align:center">Where can I<br>put <span class="hl">zeros</span>?</div>`, 640, 250, { anchor: "tc", show: [tR + 0.3, 9999], pop: true, w: 1000 });

    return function draw() {
      titleArt(tit);
      const b = life(t1, tR - 0.2);
      boardCard(b);
      if (b <= 0) return;
      if (T < tB) {
        const Pr = new Plane(-1, 7, -1, 7);
        Pr.grid(b, 1, false);
        // rule visuals
        const r1 = life(t1 + 0.3, t2 + 0.1);
        Pr.dot([0, 0], { a: b * r1, color: C.dist, s: 1 + 0.3 * Math.sin(moving(t1 + 0.3, t2) * Math.PI * 8), halo: true });
        Pr.label([0, 0], "(0, 0)", { pos: "ne", a: b * r1, color: C.distD, size: 30 });
        const r2 = life(t2 + 0.3, t3 + 0.1);
        Pr.poly([[0, 0], [4, 0], [2.6, 3.5]], { fill: C.slope, a: b * r2, fa: 0.15 });
        Pr.seg([0, 0], [4, 0], { color: C.slope, w: 10, a: b * r2, prog: P(t2 + 0.3, t2 + 1.2) });
        Pr.label([2, 0], "length = 4 − 0", { pos: "s", a: b * r2 * fade(t2 + 1.6), color: C.slopeD, size: 24 });
        const r3 = life(t3 + 0.3, t4 + 0.1);
        Pr.poly([[0, 0], [6.6, 0], [6.6, 6.6], [0, 6.6]], { fill: C.mid, a: b * r3, fa: 0.18, stroke: false });
        Pr.label([3.3, 3.3], "Quadrant I", { pos: "c", a: b * r3, size: 34, color: C.midD });
        Pr.label([3.3, 2.3], "(+, +)", { pos: "c", a: b * r3, size: 30, color: C.midD });
        const r4 = life(t4 + 0.3, tB);
        Pr.label([3, 3.6], "0  0  0  0", { pos: "c", a: b * r4, size: 44, color: C.proofD });
        Pr.label([3, 2.4], "simple!", { pos: "c", a: b * r4, size: 32, color: C.proofD, font: "Atkinson" });
      } else if (T < tRt) {
        const Pq = new Plane(-1, 9, -1, 9);
        const u = P(tG + 0.2, tG + 2.4);
        Pq.grid(b, 1, u < 0.5 ? 2 : false);
        const ang = lerp(0.42, 0, u), cx = lerp(5.4, 2.5, u), cy = lerp(5.2, 2.5, u), s = 2.5;
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [cx + s * (x * Math.cos(ang) - y * Math.sin(ang)), cy + s * (x * Math.sin(ang) + y * Math.cos(ang))]);
        const a = b * fade(tB + 0.3);
        Pq.poly(corners, { fill: u < 1 ? C.dist : C.mid, a, fa: 0.2 });
        corners.forEach((p) => Pq.dot(p, { a }));
        if (u <= 0) { ["(3.6, 2.4)", "(6.5, 3.6)", "(7.2, 7.5)", "(4.3, 6.3)"].forEach((s2, i) => Pq.label(corners[i], s2, { pos: ["sw", "se", "ne", "nw"][i], a: a * fade(tB + 1.0), size: 22, color: C.distD })); }
        if (u >= 1) { ["(0, 0)", "(a, 0)", "(a, a)", "(0, a)"].forEach((s2, i) => Pq.label(corners[i], s2, { pos: ["sw", "se", "ne", "nw"][i], a: a * fade(tG + 2.4), size: 26, color: C.midD })); Pq.ra(corners[0], corners[1], corners[3], { a: a * fade(tG + 2.6) }); }
      } else if (T < tI) {
        const Pt = new Plane(-1, 8, -1, 7);
        Pt.grid(b, 1, false);
        const a = b * fade(tRt + 0.3), O = [0, 0], A = [6, 0], Bt = [0, 5];
        Pt.poly([O, A, Bt], { fill: C.dist, a, fa: 0.18 });
        Pt.ra(O, A, Bt, { a: a * fade(tRt + 2.0), size: 24, color: C.distD });
        Pt.seg(O, A, { color: C.slope, w: 10, a: a * fade(tRt + 1.0) }); Pt.seg(O, Bt, { color: C.slope, w: 10, a: a * fade(tRt + 1.4) });
        [[O, "(0, 0)", "sw"], [A, "(h, 0)", "s"], [Bt, "(0, k)", "e"]].forEach(([p, s, pos]) => { Pt.dot(p, { a }); Pt.label(p, s, { pos, a, size: 28 }); });
      } else if (T < tX) {
        const Pi = new Plane(-5.6, 5.6, -1, 5);
        Pi.grid(b, 1, false);
        const a = b * fade(tI + 0.3), Pp = [-4, 0], Q = [0, 2.4], R = [4, 0];
        Pi.poly([Pp, Q, R], { fill: C.proof, a, fa: 0.16 });
        Pi.seg([0, -0.6], [0, 4.6], { color: C.proof, w: 6, dash: [12, 9], a: a * fade(tI + 6.0) });
        Pi.ticks(Pp, Q, 1, { a: a * fade(tI + 7.0) }); Pi.ticks(R, Q, 1, { a: a * fade(tI + 7.0) });
        [[Pp, "P(−2a, 0)", "s", tI + 2.2], [R, "R(2a, 0)", "s", tI + 3.6], [Q, "Q(0, a)", "e", tI + 5.0]].forEach(([p, s, pos, tt]) => { Pi.dot(p, { a: a * fade(tt) }); Pi.label(p, s, { pos, a: a * fade(tt), size: 27 }); });
        if (T > tH) { const pa = b * fade(tH + 2.4); const Pm = [2, 0]; void Pm; Pi.dot([0, 0], { a: pa, color: C.mid, s: 1.2 }); }
      } else {
        const Ps = new Plane(-4, 4, -4, 4);
        Ps.grid(b, 1, false);
        const a = b * fade(tX + 0.3), Tt = [0, 2], U = [2, 0], Vv = [0, -2], Wd = [-2, 0];
        Ps.poly([Tt, U, Vv, Wd], { fill: C.slope, a, fa: 0.16 });
        Ps.seg(Tt, Vv, { color: C.dist, w: 9, a: a * fade(tX + 2.0), prog: P(tX + 2.0, tX + 2.8) });
        Ps.seg(Wd, U, { color: C.mid, w: 9, a: a * fade(tX + 3.0), prog: P(tX + 3.0, tX + 3.8) });
        Ps.ra([0, 0], U, Tt, { a: a * fade(tX + 5.0), size: 22 });
        [[Tt, "T(0, 2)", "ne"], [U, "U(2, 0)", "se"], [Vv, "V(0, −2)", "se"], [Wd, "W(−2, 0)", "sw"]].forEach(([p, s, pos]) => { Ps.dot(p, { a }); Ps.label(p, s, { pos, a, size: 24 }); });
      }
    };
  };

  /* ---------------- v5: why letters ---------------- */
  V.v5 = function () {
    const tit = titleCard("v5", 'Why <span class="hl">letters</span>?', TM.sub);
    chrome("v5");
    const t = (id) => B(id);
    const tS = t("setup"), t4 = t("c4"), t6 = t("c6"), tN = t("cneg"), tNP = t("notproof"), tL = t("letc"), tA = t("ac"), tB = t("bc"), tAll = t("all"), tEq = t("equi"), tR = t("recap");
    // live readout element (updated each frame)
    const live = put(`<div class="card panel-text" style="width:540px;font-family:JBMono;font-size:32px"></div>`, 690, 200, { fn: () => ({ a: life(t4, tNP - 0.1) }) });
    put(`<span class="chip">Explore It · p. 273</span>`, 690, 112, { show: [tS + 0.2, tL - 0.2] });
    put(`<div class="card dist panel-text" style="width:540px">AC = BC <b>every time</b>.<br>Coincidence?</div>`, 690, 420, { show: [tN + 1.0, tNP - 0.2], pop: true });
    put(`<div class="big-title" style="font-size:66px">∞ spots for C.</div><div class="panel-text" style="margin-top:14px">We can't check them all.</div>`, 690, 300, { show: [tNP + 0.5, tL - 0.2] });
    put(`<div class="head" style="font-size:40px">Call it <span class="hl">C(0, c)</span></div><div class="small" style="margin-top:8px">any point on the y-axis has x = 0</div>`, 690, 120, { show: [tL + 0.6, tEq - 0.2] });
    tex(String.raw`AC=\sqrt{(0-(-3))^2+(c-0)^2}`, 690, 250, { show: [tA + 0.6, tEq - 0.2], size: "sm" });
    tex(String.raw`\phantom{AC}={\color{#b8331f}\sqrt{9+c^2}}`, 690, 312, { show: [tA + 5.0, tEq - 0.2], size: "sm" });
    tex(String.raw`BC=\sqrt{(0-3)^2+(c-0)^2}`, 690, 390, { show: [tB + 0.6, tEq - 0.2], size: "sm" });
    tex(String.raw`\phantom{BC}={\color{#b8331f}\sqrt{9+c^2}}`, 690, 452, { show: [tB + 3.6, tEq - 0.2], size: "sm" });
    put(`<div class="stamp">EQUAL FOR EVERY c ✓</div>`, 960, 560, { anchor: "tc", show: [tAll + 0.6, tEq - 0.2], pop: true, rise: false });
    put(`<span class="chip">Bonus · part (e)</span>`, 690, 112, { show: [tEq + 0.2, tR - 0.2] });
    tex(String.raw`9+c^2=36`, 690, 180, { show: [tEq + 3.0, tR - 0.2] });
    tex(String.raw`c^2=27`, 690, 260, { show: [tEq + 4.6, tR - 0.2] });
    tex(String.raw`c=\pm3\sqrt3\approx\pm5.2`, 690, 340, { show: [tEq + 6.4, tR - 0.2], size: "lg" });
    put(`<div class="card hi" style="width:1080px;text-align:center"><div class="big-title" style="font-size:60px">A number proves <u>one</u> triangle.<br><span class="c-proof">A letter proves them <u>all</u>.</span></div></div>`, 640, 220, { anchor: "tc", show: [tR + 0.3, 9999], pop: true });

    const P1 = new Plane(-5, 5, -7, 8);
    const cAt = () => {
      if (T < t6 + 0.4) return 4;
      if (T < tN) return lerp(4, 6, P(t6 + 0.4, t6 + 2.2));
      if (T < tNP) return lerp(6, -5, P(tN + 0.3, tN + 2.6));
      if (T < tL) return 1 + 5.5 * Math.sin(moving(tNP + 0.2, tL) * Math.PI * 6);
      if (T < tAll) return 4;
      if (T < tEq) return 1.2 + 5.2 * Math.sin(moving(tAll + 0.2, tEq) * Math.PI * 5);
      return lerp(4, 3 * Math.sqrt(3), P(tEq + 6.0, tEq + 7.5));
    };
    return function draw() {
      titleArt(tit);
      const b = life(tS, tR - 0.2);
      boardCard(b);
      if (b <= 0) { return; }
      P1.grid(b, 1, false);
      const Ap = [-3, 0], Bp = [3, 0];
      P1.seg([0, -6.6], [0, 7.6], { color: C.proof, w: 7, a: b * life(tS + 2.0, tS + 4.5) * 0.7 });
      let c = cAt(); if (Math.abs(c) < 0.25) c = c < 0 ? -0.25 : 0.25;
      const Cp = [0, c];
      const a = b * fade(tS + 2.6);
      const equi = T > tEq + 7.4;
      P1.poly([Ap, Bp, Cp], { fill: equi ? C.mid : C.dist, a, fa: 0.18 });
      P1.ticks(Ap, Cp, 1, { a: a * fade(t4 + 1.0) }); P1.ticks(Bp, Cp, 1, { a: a * fade(t4 + 1.0) });
      if (equi) P1.ticks(Ap, Bp, 1, { a: b });
      P1.dot(Ap, { a: b }); P1.dot(Bp, { a: b }); P1.label(Ap, "A(−3, 0)", { pos: c > 0 ? "s" : "n", a: b, size: 24 }); P1.label(Bp, "B(3, 0)", { pos: c > 0 ? "s" : "n", a: b, size: 24 });
      P1.dot(Cp, { a, color: C.dist, s: 1.25, halo: true });
      const lab = T >= tL + 0.4 ? "C(0, c)" : "C(0, " + (Math.round(c * 10) / 10).toString().replace("-", "−") + ")";
      P1.label(Cp, lab, { pos: "e", a, size: 26, color: C.distD });
      const L = Math.sqrt(9 + c * c);
      live.el.firstChild.innerHTML = `C = (0, ${(Math.round(c * 10) / 10).toFixed(1).replace("-", "−")})<br>AC ≈ <b class="c-dist">${L.toFixed(2)}</b><br>BC ≈ <b class="c-dist">${L.toFixed(2)}</b>`;
    };
  };

  /* ---------------- v6: full proof ---------------- */
  V.v6 = function () {
    const tit = titleCard("v6", 'A full proof,<br><span class="hl">start to finish</span>', TM.sub);
    chrome("v6");
    const t = (id) => B(id);
    const tG = t("given"), tRd = t("read"), tT = t("tool"), tM = t("match"), t1 = t("s1"), t2 = t("s2"), t3 = t("s3"), tC = t("conclude"), tCp = t("cpctc"), tAl = t("alt"), tR = t("recap");
    put(`<span class="chip">Exercise 15 · p. 277</span>`, 690, 110, { show: [tG + 0.2, tCp - 0.2] });
    put(`<div class="panel-text" style="width:560px;font-size:30px"><b>Given:</b> coordinates of △DEC and △BOC<br><b>Prove:</b> △DEC ≅ △BOC</div>`, 690, 160, { show: [tG + 0.6, tT - 0.2] });
    put(`<div class="panel-text" style="width:560px;font-size:30px">congruent triangles → <b>SSS</b><br>side lengths → <span class="c-dist"><b>Distance Formula</b></span></div>`, 690, 170, { show: [tT + 0.4, tM - 0.2] });
    put(`<div class="panel-text" style="width:560px;font-size:31px;font-family:JBMono">D ↔ B · E ↔ O · C ↔ C</div>`, 690, 170, { show: [tM + 0.6, tC - 0.2] });
    const rows = [
      [String.raw`DE=|2h-h|={\color{#b8331f}h}`, String.raw`BO=|h-0|={\color{#b8331f}h}`, t1],
      [String.raw`DC=|2k-k|={\color{#2050b8}k}`, String.raw`BC=|k-0|={\color{#2050b8}k}`, t2],
      [String.raw`EC=\sqrt{h^2+k^2}`, String.raw`OC=\sqrt{h^2+k^2}`, t3],
    ];
    rows.forEach(([l, r, tt], i) => {
      tex(l, 690, 250 + i * 92, { show: [tt + 0.6, tC - 0.2], size: "sm" });
      tex(r, 690, 250 + i * 92 + 44, { show: [tt + (i === 2 ? 4.2 : 3.4), tC - 0.2], size: "sm" });
    });
    put(`<div class="card proof" style="width:560px"><div class="panel-text" style="font-size:30px">DE ≅ BO, DC ≅ BC, EC ≅ OC</div><div class="head" style="font-size:38px;margin-top:8px">△DEC ≅ △BOC<br><span class="c-proof" style="font-size:32px">by the SSS Congruence Theorem ∎</span></div></div>`, 690, 250, { show: [tC + 0.4, tCp - 0.2], pop: true });
    put(`<div class="card dist" style="width:1120px"><div class="head c-dist" style="font-size:36px">Mistake #1: stopping too early</div><div class="panel-text" style="margin-top:10px;font-size:30px">Proving <b>angles</b>? After the triangles, add one more line:<br><span class="c-proof">Corresponding parts of congruent triangles are congruent.</span></div></div>`, 80, 120, { show: [tCp + 0.4, tR - 0.2] });
    put(`<div class="card slope" style="width:620px"><div class="head c-slope" style="font-size:34px">Mistake #2: theorem vs. converse</div><div class="panel-text" style="margin-top:10px;font-size:27px">∥ lines → alt. int. ∠s ≅<br>= <b>Alternate Interior Angles Theorem</b><br><span class="small">Converse = the reverse: ≅ alt. int. ∠s → ∥ lines</span></div></div>`, 620, 360, { show: [tAl + 0.4, tR - 0.2] });
    recapList(tR + 0.2, 9999, ["<b>Place</b> &amp; read the corners", "<b>Pick</b> the tool (SSS → distance)", "<b>Match</b> the letters", "<b>Calculate</b> every pair", "<b>Conclude</b> + name the theorem"], 380, 130);

    const P1 = new Plane(-1, 7, -1, 6.4);
    return function draw() {
      titleArt(tit);
      const b = life(tG, tCp - 0.1);
      boardCard(b);
      if (b > 0) {
        P1.grid(b, 1, false);
        const O = [0, 0], Bb = [3, 0], Cc = [3, 2.5], D = [3, 5], Ee = [6, 5];
        const tri = fade(tM + 1.0);
        P1.poly([D, Ee, Cc], { fill: C.dist, a: b, fa: 0.08 + 0.14 * tri });
        P1.poly([Bb, O, Cc], { fill: C.mid, a: b, fa: 0.08 + 0.14 * tri });
        const hl = (p, q, tt, n, col) => { const a2 = b * fade(tt); P1.seg(p, q, { color: col, w: 9, a: a2 * life(tt, tC + 0.5) }); P1.ticks(p, q, n, { a: a2 }); };
        hl(D, Ee, t1 + 0.6, 1, C.dist); hl(Bb, O, t1 + 3.4, 1, C.dist);
        hl(D, Cc, t2 + 0.6, 2, C.slope); hl(Bb, Cc, t2 + 3.4, 2, C.slope);
        hl(Ee, Cc, t3 + 0.6, 3, C.proof); hl(O, Cc, t3 + 4.2, 3, C.proof);
        const labs = [[D, "D(h, 2k)", "nw", tRd + 2.2], [Ee, "E(2h, 2k)", "ne", tRd + 3.8], [Cc, "C(h, k)", "e", tRd + 5.6], [Bb, "B(h, 0)", "se", tRd + 7.0], [O, "O(0, 0)", "sw", tRd + 8.4]];
        labs.forEach(([p, s, pos, tt]) => { P1.dot(p, { a: b * fade(Math.min(tt, tG + 1)) }); P1.label(p, s, { pos, a: b * fade(tt), size: 25 }); });
      }
      // parallel lines drawing for mistake #2
      const a3 = life(tAl + 0.4, tR - 0.2);
      if (a3 > 0) {
        const Pp = new Plane(-4, 4, -2.6, 2.6, [80, 350, 500, 330]);
        ctx.save(); ctx.globalAlpha = a3; rrect(80, 360, 500, 320, 18); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore();
        Pp.seg([-3.6, 1.2], [3.6, 1.2], { a: a3, w: 5 }); Pp.seg([-3.6, -1.2], [3.6, -1.2], { a: a3, w: 5 });
        Pp.seg([-2.2, -2.4], [2.2, 2.4], { a: a3, w: 5, color: C.slope });
        const x1 = 1.2 * 2.2 / 2.4, x2 = -x1;
        Pp.arc([x1, 1.2], [3.6, 1.2], [-2.2, -2.4], { a: a3 * fade(tAl + 2.0), r: 26, color: C.distD, fill: C.dist });
        Pp.arc([x2, -1.2], [-3.6, -1.2], [2.2, 2.4], { a: a3 * fade(tAl + 2.0), r: 26, color: C.distD, fill: C.dist });
        txt("▶", Pp.X(3.0), Pp.Y(1.2) + 8, { size: 22, a: a3, halo: false }); txt("▶", Pp.X(3.0), Pp.Y(-1.2) + 8, { size: 22, a: a3, halo: false });
      }
    };
  };

  /* ======================================================================= boot */
  let draw = null;
  window.loadVideo = async function (id) {
    TM = await (await fetch(`/_stage/out/${id}/timing.json`)).json();
    await Promise.all(["800 40px Bricolage", "700 40px Bricolage", "400 20px Atkinson", "700 20px Atkinson", "700 20px JBMono", "600 20px Caveat"].map((f) => document.fonts.load(f)));
    await document.fonts.ready;
    draw = V[id]();
    return TM.total;
  };
  window.renderAt = function (t) {
    T = t; MOV = false;
    bg();
    draw();
    paintOverlay();
    return MOV;
  };
  window.__ready = true;
})();
