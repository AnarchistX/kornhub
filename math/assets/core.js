/* PROOF LAB core: page chrome, KaTeX helpers, storage, progress, SVG coordinate planes, FX.
   Everything hangs off window.M. No dependencies except KaTeX (loaded before this file). */
(function () {
  "use strict";
  const M = (window.M = window.M || {});
  const SVGNS = "http://www.w3.org/2000/svg";

  /* ------------------------------------------------------------------ storage */
  const NS = "kxmath:";
  M.store = {
    get(k, d) {
      try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* private mode etc. */ } },
  };

  /* ------------------------------------------------------------------ progress */
  M.progress = {
    all() { return M.store.get("progress", {}); },
    has(id) { return !!this.all()[id]; },
    mark(id, val) {
      const p = this.all();
      if (!p[id]) { p[id] = val == null ? Date.now() : val; M.store.set("progress", p); }
      return p;
    },
    best(id, score) { // keeps the best score for a game
      const b = M.store.get("best", {});
      if (score != null && (b[id] == null || score > b[id])) { b[id] = score; M.store.set("best", b); return true; }
      return false;
    },
    getBest(id) { return M.store.get("best", {})[id]; },
  };

  /* ------------------------------------------------------------------ theme */
  const savedTheme = M.store.get("theme", null);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", savedTheme || (prefersDark ? "dark" : "light"));
  M.toggleTheme = function () {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", cur);
    M.store.set("theme", cur);
    document.dispatchEvent(new CustomEvent("themechange"));
  };

  /* ------------------------------------------------------------------ escaping + KaTeX */
  M.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  M.tex = function (src, display) {
    if (!window.katex) return M.esc(src);
    try { return window.katex.renderToString(src, { displayMode: !!display, throwOnError: false, strict: false, trust: false }); }
    catch (e) { return M.esc(src); }
  };
  /* md(): small authoring helper. $$...$$ = display math, $...$ = inline math, **bold**, rest is trusted HTML we wrote ourselves. */
  M.md = function (str) {
    if (str == null) return "";
    let s = String(str);
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => M.tex(t, true));
    s = s.replace(/\$([^$]+?)\$/g, (_, t) => M.tex(t, false));
    s = s.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>");
    return s;
  };
  M.renderMath = function (root) {
    (root || document).querySelectorAll(".tex:not([data-done]),.texd:not([data-done])").forEach((el) => {
      const display = el.classList.contains("texd");
      el.innerHTML = M.tex(el.textContent, display);
      el.setAttribute("data-done", "1");
    });
    (root || document).querySelectorAll("[data-md]:not([data-done])").forEach((el) => {
      el.innerHTML = M.md(el.innerHTML);
      el.setAttribute("data-done", "1");
    });
  };

  /* ------------------------------------------------------------------ small DOM helpers */
  M.$ = (sel, root) => (root || document).querySelector(sel);
  M.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  M.el = function (tag, attrs, html) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "style") e.setAttribute("style", attrs[k]);
      else if (k.startsWith("on") && typeof attrs[k] === "function") e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  };
  M.shuffle = function (a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  M.pick = (a) => a[Math.floor(Math.random() * a.length)];
  M.rint = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  M.cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /* ------------------------------------------------------------------ exact math helpers (integers) */
  M.gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  M.sqrtParts = function (n) { // n >= 0 integer -> [outside, inside] with n = outside^2 * inside
    if (n === 0) return [0, 1];
    let out = 1, inn = n;
    for (let f = 2; f * f <= inn; f++) { while (inn % (f * f) === 0) { out *= f; inn /= f * f; } }
    return [out, inn];
  };
  M.sqrtTex = function (n) {
    const [o, i] = M.sqrtParts(n);
    if (n === 0) return "0";
    if (i === 1) return String(o);
    return (o === 1 ? "" : o) + "\\sqrt{" + i + "}";
  };
  M.fracTex = function (num, den) {
    if (den === 0) return "\\text{undefined}";
    if (num === 0) return "0";
    const g = M.gcd(num, den); num /= g; den /= g;
    if (den < 0) { num = -num; den = -den; }
    if (den === 1) return String(num);
    return (num < 0 ? "-" : "") + "\\frac{" + Math.abs(num) + "}{" + den + "}";
  };
  M.fracStr = function (num, den) { // plain text version for inputs/answers
    if (den === 0) return "undefined";
    if (num === 0) return "0";
    const g = M.gcd(num, den); num /= g; den /= g;
    if (den < 0) { num = -num; den = -den; }
    return den === 1 ? String(num) : num + "/" + den;
  };
  M.halfTex = function (n) { return n % 2 === 0 ? String(n / 2) : M.fracTex(n, 2); };
  M.halfStr = function (n) { return n % 2 === 0 ? String(n / 2) : (n / 2).toString(); };
  M.paren = (n) => (n < 0 ? "(" + n + ")" : String(n));
  M.distSq = (a, b) => (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
  M.dist = (a, b) => Math.sqrt(M.distSq(a, b));
  /* parse what a student types: "5", "2.83", "sqrt(8)", "2sqrt2", "2√2", "√13", "-1/2", "3/4" -> number (NaN if unreadable) */
  M.parseAnswer = function (raw) {
    if (raw == null) return NaN;
    let s = String(raw).toLowerCase().replace(/\s+/g, "").replace(/−/g, "-").replace(/,/g, ".");
    if (!s) return NaN;
    if (s === "undefined" || s === "und" || s === "none" || s === "undef") return Infinity;
    s = s.replace(/√/g, "sqrt").replace(/root/g, "sqrt");
    // a sqrt b  or  sqrt b  or  sqrt(b)
    let m = s.match(/^(-?\d*\.?\d*)\*?sqrt\(?(\d+\.?\d*)\)?$/);
    if (m) { const c = m[1] === "" ? 1 : m[1] === "-" ? -1 : parseFloat(m[1]); return c * Math.sqrt(parseFloat(m[2])); }
    m = s.match(/^(-?\d+\.?\d*)\/(-?\d+\.?\d*)$/);
    if (m) { const d = parseFloat(m[2]); return d === 0 ? Infinity : parseFloat(m[1]) / d; }
    if (/^-?\d*\.?\d+$/.test(s)) return parseFloat(s);
    return NaN;
  };
  M.close = (a, b, tol) => (a === Infinity && b === Infinity) || Math.abs(a - b) <= (tol == null ? 0.011 : tol);
  /* parse "(3, -2)" or "3,-2" -> [3,-2] (numbers can be decimals or fractions) */
  M.parsePoint = function (raw) {
    if (raw == null) return null;
    const s = String(raw).replace(/[()\[\]\s]/g, "").replace(/−/g, "-");
    const parts = s.split(/[,;]/);
    if (parts.length !== 2) return null;
    const a = M.parseAnswer(parts[0]), b = M.parseAnswer(parts[1]);
    if (!isFinite(a) || !isFinite(b)) return null;
    return [a, b];
  };

  /* ------------------------------------------------------------------ SVG coordinate plane */
  function svg(tag, attrs, parent) {
    const e = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  M.svg = svg;
  const COLORS = { dist: "var(--dist)", mid: "var(--mid)", slope: "var(--slope)", proof: "var(--proof)", ink: "var(--ink)", hi: "var(--hi)", muted: "var(--ink-3)", good: "var(--good)", bad: "var(--bad)" };
  const col = (c) => (c && COLORS[c]) || c || "var(--ink)";
  M.col = col;

  class Plane {
    constructor(host, opts) {
      const o = (this.o = Object.assign({
        xmin: -1, xmax: 10, ymin: -1, ymax: 8, width: 520, pad: 22,
        grid: true, axes: true, numbers: true, numStep: null, axisNames: true, label: null,
      }, opts || {}));
      this.unit = (o.width - 2 * o.pad) / (o.xmax - o.xmin);
      this.w = o.width;
      this.h = (o.ymax - o.ymin) * this.unit + 2 * o.pad;
      const host_ = typeof host === "string" ? document.querySelector(host) : host;
      this.svg = svg("svg", { viewBox: `0 0 ${this.w} ${this.h}`, class: "plane", role: "img", "aria-label": o.label || "coordinate plane" }, host_);
      if (o.maxHeight) this.svg.style.maxHeight = o.maxHeight;
      this.gGrid = svg("g", null, this.svg);
      this.gFill = svg("g", null, this.svg);
      this.gDyn = svg("g", null, this.svg);
      this.gTop = svg("g", null, this.svg);
      this.gHandles = svg("g", null, this.svg);
      this.handles = [];
      this.drawGrid();
    }
    X(x) { return this.o.pad + (x - this.o.xmin) * this.unit; }
    Y(y) { return this.o.pad + (this.o.ymax - y) * this.unit; }
    xy(p) { return Array.isArray(p) ? p : [p.x, p.y]; }
    drawGrid() {
      const o = this.o, g = this.gGrid;
      g.innerHTML = "";
      const span = Math.max(o.xmax - o.xmin, o.ymax - o.ymin);
      const gs = o.gridStep || (span <= 16 ? 1 : span <= 30 ? 2 : span <= 60 ? 5 : 10);
      if (o.grid) {
        for (let x = Math.ceil(o.xmin / gs) * gs; x <= o.xmax; x += gs) svg("line", { x1: this.X(x), y1: this.Y(o.ymin), x2: this.X(x), y2: this.Y(o.ymax), class: "gl" }, g);
        for (let y = Math.ceil(o.ymin / gs) * gs; y <= o.ymax; y += gs) svg("line", { x1: this.X(o.xmin), y1: this.Y(y), x2: this.X(o.xmax), y2: this.Y(y), class: "gl" }, g);
      }
      if (o.axes) {
        const ax0 = Math.min(Math.max(0, o.xmin), o.xmax), ay0 = Math.min(Math.max(0, o.ymin), o.ymax);
        if (o.ymin <= 0 && o.ymax >= 0) {
          svg("line", { x1: this.X(o.xmin) - 8, y1: this.Y(0), x2: this.X(o.xmax) + 8, y2: this.Y(0), class: "ax" }, g);
          this.arrow(g, this.X(o.xmax) + 10, this.Y(0), 0); this.arrow(g, this.X(o.xmin) - 10, this.Y(0), 180);
          if (o.axisNames) svg("text", { x: this.X(o.xmax) + 2, y: this.Y(0) + 18, class: "axname", "text-anchor": "end" }, g).textContent = "x";
        }
        if (o.xmin <= 0 && o.xmax >= 0) {
          svg("line", { x1: this.X(0), y1: this.Y(o.ymin) + 8, x2: this.X(0), y2: this.Y(o.ymax) - 8, class: "ax" }, g);
          this.arrow(g, this.X(0), this.Y(o.ymax) - 10, -90); this.arrow(g, this.X(0), this.Y(o.ymin) + 10, 90);
          if (o.axisNames) svg("text", { x: this.X(0) + 9, y: this.Y(o.ymax) + 4, class: "axname" }, g).textContent = "y";
        }
        if (o.numbers) {
          const st = o.numStep || (o.xmax - o.xmin > 16 ? 5 : o.xmax - o.xmin > 10 ? 2 : 1);
          for (let x = Math.ceil(o.xmin / st) * st; x <= o.xmax; x += st) if (x !== 0 && o.ymin <= 0 && o.ymax >= 0)
            svg("text", { x: this.X(x), y: this.Y(0) + 15, class: "axl", "text-anchor": "middle" }, g).textContent = x < 0 ? "−" + -x : x;
          for (let y = Math.ceil(o.ymin / st) * st; y <= o.ymax; y += st) if (y !== 0 && o.xmin <= 0 && o.xmax >= 0)
            svg("text", { x: this.X(0) - 6, y: this.Y(y) + 4, class: "axl", "text-anchor": "end" }, g).textContent = y < 0 ? "−" + -y : y;
        }
        void ax0; void ay0;
      }
    }
    arrow(g, x, y, deg) {
      svg("path", { d: "M0,0 L-9,-5 L-9,5 Z", transform: `translate(${x},${y}) rotate(${deg})`, fill: "var(--ink)" }, g);
    }
    clear() { this.gFill.innerHTML = ""; this.gDyn.innerHTML = ""; this.gTop.innerHTML = ""; }
    /* drawing primitives (points may be [x,y] or handles) */
    seg(a, b, s) {
      s = s || {};
      const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b);
      const e = svg("line", { x1: this.X(x1), y1: this.Y(y1), x2: this.X(x2), y2: this.Y(y2), class: "seg " + (s.cls || "") }, s.layer || this.gDyn);
      if (s.color) e.style.stroke = col(s.color);
      if (s.width) e.style.strokeWidth = s.width;
      if (s.dash) e.setAttribute("stroke-dasharray", s.dash === true ? "7 6" : s.dash);
      if (s.opacity != null) e.style.opacity = s.opacity;
      if (s.ticks) this.ticks(a, b, s.ticks, s.tickColor || s.color);
      return e;
    }
    poly(pts, s) {
      s = s || {};
      const d = pts.map((p, i) => { const [x, y] = this.xy(p); return (i ? "L" : "M") + this.X(x) + "," + this.Y(y); }).join(" ") + " Z";
      const e = svg("path", { d, class: "poly" }, s.layer || this.gFill);
      e.style.fill = s.fill ? col(s.fill) : "none";
      e.style.fillOpacity = s.fillOpacity != null ? s.fillOpacity : 0.16;
      e.style.stroke = s.stroke === false ? "none" : col(s.stroke || "ink");
      if (s.width) e.style.strokeWidth = s.width;
      return e;
    }
    dot(p, s) {
      s = s || {};
      const [x, y] = this.xy(p);
      const c = svg("circle", { cx: this.X(x), cy: this.Y(y), r: s.r || 6, class: "pt" + (s.solid ? " solid" : "") }, s.layer || this.gTop);
      if (s.color) { c.style.stroke = col(s.color); if (s.solid) c.style.fill = col(s.color); }
      if (s.label) this.label(p, s.label, s.pos || "ne", s);
      return c;
    }
    label(p, text, pos, s) {
      s = s || {};
      const [x, y] = this.xy(p);
      const off = { n: [0, -13], s: [0, 22], e: [11, 5], w: [-11, 5], ne: [8, -10], nw: [-8, -10], se: [8, 20], sw: [-8, 20], c: [0, 5] }[pos || "ne"] || [8, -10];
      const anchor = /w/.test(pos) ? "end" : /e/.test(pos) ? "start" : "middle";
      const t = svg("text", { x: this.X(x) + off[0] + (s.dx || 0), y: this.Y(y) + off[1] + (s.dy || 0), class: "lbl" + (s.big ? " big" : ""), "text-anchor": anchor }, s.layer || this.gTop);
      t.textContent = text;
      if (s.labelColor) t.style.fill = col(s.labelColor);
      this.keepInside(t);
      return t;
    }
    keepInside(t) { // nudge a label back inside the viewBox so it never gets clipped
      try {
        const bb = t.getBBox(); if (!bb.width) return;
        let dx = 0, dy = 0;
        if (bb.x < 3) dx = 3 - bb.x; else if (bb.x + bb.width > this.w - 3) dx = this.w - 3 - (bb.x + bb.width);
        if (bb.y < 3) dy = 3 - bb.y; else if (bb.y + bb.height > this.h - 3) dy = this.h - 3 - (bb.y + bb.height);
        if (dx || dy) { t.setAttribute("x", +t.getAttribute("x") + dx); t.setAttribute("y", +t.getAttribute("y") + dy); }
      } catch (e) { /* not rendered yet */ }
    }
    text(x, y, str, s) { // free text at math coords (no halo)
      s = s || {};
      const t = svg("text", { x: this.X(x) + (s.dx || 0), y: this.Y(y) + (s.dy || 0), class: s.cls || "note-text", "text-anchor": s.anchor || "middle" }, s.layer || this.gTop);
      t.textContent = str;
      if (s.color) t.style.fill = col(s.color);
      if (s.size) t.style.fontSize = s.size + "px";
      if (s.weight) t.style.fontWeight = s.weight;
      this.keepInside(t);
      return t;
    }
    ticks(a, b, n, color) {
      const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b);
      const X1 = this.X(x1), Y1 = this.Y(y1), X2 = this.X(x2), Y2 = this.Y(y2);
      const mx = (X1 + X2) / 2, my = (Y1 + Y2) / 2, L = Math.hypot(X2 - X1, Y2 - Y1) || 1;
      const ux = (X2 - X1) / L, uy = (Y2 - Y1) / L, nx = -uy, ny = ux;
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * 6;
        const cx = mx + ux * o, cy = my + uy * o;
        const t = svg("line", { x1: cx - nx * 7, y1: cy - ny * 7, x2: cx + nx * 7, y2: cy + ny * 7, class: "tick" }, this.gDyn);
        if (color) t.style.stroke = col(color);
      }
    }
    rightAngle(v, a, b, size) {
      size = size || 11;
      const [vx, vy] = this.xy(v), [ax, ay] = this.xy(a), [bx, by] = this.xy(b);
      const V = [this.X(vx), this.Y(vy)], A = [this.X(ax), this.Y(ay)], B = [this.X(bx), this.Y(by)];
      const ua = norm([A[0] - V[0], A[1] - V[1]]), ub = norm([B[0] - V[0], B[1] - V[1]]);
      const p1 = [V[0] + ua[0] * size, V[1] + ua[1] * size], p3 = [V[0] + ub[0] * size, V[1] + ub[1] * size];
      const p2 = [p1[0] + ub[0] * size, p1[1] + ub[1] * size];
      return svg("path", { d: `M${p1} L${p2} L${p3}`, class: "ra" }, this.gDyn);
    }
    angleArc(v, a, b, s) {
      s = s || {};
      const r = s.r || 20, n = s.n || 1;
      const [vx, vy] = this.xy(v), [ax, ay] = this.xy(a), [bx, by] = this.xy(b);
      const V = [this.X(vx), this.Y(vy)];
      let a1 = Math.atan2(this.Y(ay) - V[1], this.X(ax) - V[0]), a2 = Math.atan2(this.Y(by) - V[1], this.X(bx) - V[0]);
      let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      for (let i = 0; i < n; i++) {
        const rr = r + i * 5, sweep = d > 0 ? 1 : 0;
        const p1 = [V[0] + rr * Math.cos(a1), V[1] + rr * Math.sin(a1)], p2 = [V[0] + rr * Math.cos(a1 + d), V[1] + rr * Math.sin(a1 + d)];
        const e = svg("path", { d: `M${p1} A${rr},${rr} 0 0 ${sweep} ${p2}`, fill: "none", "stroke-width": 2 }, this.gDyn);
        e.style.stroke = col(s.color || "ink");
      }
      if (s.text) {
        const mid = a1 + d / 2, rr = r + n * 5 + 12;
        const t = svg("text", { x: V[0] + rr * Math.cos(mid), y: V[1] + rr * Math.sin(mid) + 4, class: "lbl", "text-anchor": "middle" }, this.gTop);
        t.textContent = s.text;
      }
    }
    /* right-triangle "staircase" behind a segment: run (horizontal) then rise (vertical) */
    stairs(a, b, s) {
      s = s || {};
      const [x1, y1] = this.xy(a), [x2, y2] = this.xy(b);
      const c = [x2, y1];
      this.seg(a, c, { color: s.runColor || "slope", dash: "6 5", width: 2.5 });
      this.seg(c, b, { color: s.riseColor || "slope", dash: "6 5", width: 2.5 });
      if (x1 !== x2 && y1 !== y2) this.rightAngle(c, a, b, 9);
      if (s.labels !== false) {
        const dx = x2 - x1, dy = y2 - y1;
        this.text((x1 + x2) / 2, y1, (s.runText || "run = ") + fmtSigned(dx), { dy: dy >= 0 ? 18 : -9, color: s.runColor || "slope", weight: 700 });
        this.text(x2, (y1 + y2) / 2, (s.riseText || "rise = ") + fmtSigned(dy), { dx: dx >= 0 ? 8 : -8, anchor: dx >= 0 ? "start" : "end", color: s.riseColor || "slope", weight: 700 });
      }
      return c;
    }
    /* draggable handle (persistent element so pointer capture survives redraws) */
    handle(x, y, s) {
      s = s || {};
      const self = this;
      const h = { x, y, label: s.label || "", color: s.color || "ink", onMove: s.onMove, snap: s.snap == null ? 1 : s.snap, bounds: s.bounds, lockX: s.lockX, lockY: s.lockY };
      const g = svg("g", { class: "drag", tabindex: "0", role: "slider", "aria-label": "Point " + (s.label || "") + " (drag or use arrow keys)" }, this.gHandles);
      const halo = svg("circle", { r: 16, class: "halo" }, g);
      const hit = svg("circle", { r: 24, class: "hit" }, g);
      const c = svg("circle", { r: 8.5, class: "pt solid" }, g);
      c.style.fill = col(h.color); c.style.stroke = "var(--card)"; c.style.strokeWidth = 3;
      halo.style.fill = col(h.color); halo.style.opacity = 0.22;
      h.g = g;
      h.place = function () { g.setAttribute("transform", `translate(${self.X(h.x)},${self.Y(h.y)})`); };
      h.set = function (nx, ny, silent) {
        const o = self.o, b = h.bounds || [o.xmin, o.xmax, o.ymin, o.ymax];
        if (h.snap) { nx = Math.round(nx / h.snap) * h.snap; ny = Math.round(ny / h.snap) * h.snap; }
        if (h.lockX != null) nx = h.lockX; if (h.lockY != null) ny = h.lockY;
        nx = Math.min(b[1], Math.max(b[0], nx)); ny = Math.min(b[3], Math.max(b[2], ny));
        const changed = nx !== h.x || ny !== h.y;
        h.x = +nx.toFixed(4); h.y = +ny.toFixed(4); h.place();
        if (changed && !silent && h.onMove) h.onMove(h);
      };
      let dragging = false;
      g.addEventListener("pointerdown", (ev) => {
        dragging = true; g.setPointerCapture(ev.pointerId); ev.preventDefault();
        g.classList.add("dragging"); M.sfx && M.sfx("tick");
      });
      g.addEventListener("pointermove", (ev) => {
        if (!dragging) return;
        const pt = self.toMath(ev.clientX, ev.clientY);
        h.set(pt.x, pt.y);
      });
      const end = () => { dragging = false; g.classList.remove("dragging"); if (s.onEnd) s.onEnd(h); };
      g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
      g.addEventListener("keydown", (ev) => {
        const st = h.snap || 0.5, k = ev.key;
        const d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[k];
        if (d) { ev.preventDefault(); h.set(h.x + d[0], h.y + d[1]); if (s.onEnd) s.onEnd(h); }
      });
      h.place();
      this.handles.push(h);
      return h;
    }
    toMath(cx, cy) {
      const pt = this.svg.createSVGPoint(); pt.x = cx; pt.y = cy;
      const ctm = this.svg.getScreenCTM();
      const p = ctm ? pt.matrixTransform(ctm.inverse()) : pt;
      return { x: this.o.xmin + (p.x - this.o.pad) / this.unit, y: this.o.ymax - (p.y - this.o.pad) / this.unit };
    }
  }
  function norm(v) { const L = Math.hypot(v[0], v[1]) || 1; return [v[0] / L, v[1] / L]; }
  function fmtSigned(n) { const r = Math.round(n * 100) / 100; return r < 0 ? "−" + -r : String(r); }
  M.fmt = fmtSigned;
  M.Plane = Plane;

  /* ------------------------------------------------------------------ figure spec renderer (used by solutions/practice)
     spec = { view:[xmin,xmax,ymin,ymax], numbers:bool, width,
              pts:{A:[x,y,'A(0, 0)','ne']}, segs:[['A','B',{ticks:1,color:'dist',dash:true}]],
              polys:[['A','B','C',{fill:'dist'}]], ra:[['V','A','B']], arcs:[['V','A','B',{n:2}]] , texts:[[x,y,'text',{...}]] } */
  /* opts.after = true draws spec.after extras too and swaps in each point's {after:'label'} (used once all steps are revealed) */
  M.figure = function (host, spec, opts) {
    opts = opts || {};
    const [xmin, xmax, ymin, ymax] = spec.view;
    const P = new Plane(host, { xmin, xmax, ymin, ymax, width: spec.width || 460, numbers: spec.numbers !== false, numStep: spec.numStep, gridStep: spec.gridStep, grid: spec.grid !== false, axes: spec.axes !== false, label: spec.alt });
    const pts = spec.pts || {};
    const get = (k) => (Array.isArray(k) ? k : pts[k]);
    const layers = [spec];
    if (opts.after && spec.after) layers.push(spec.after);
    layers.forEach((L) => {
      (L.polys || []).forEach((p) => { const o2 = typeof p[p.length - 1] === "object" && !Array.isArray(p[p.length - 1]) ? p[p.length - 1] : {}; const names = p.filter((x) => typeof x === "string" || Array.isArray(x)); P.poly(names.map(get), o2); });
      (L.segs || []).forEach((s) => P.seg(get(s[0]), get(s[1]), s[2] || {}));
      (L.ra || []).forEach((r) => P.rightAngle(get(r[0]), get(r[1]), get(r[2])));
      (L.arcs || []).forEach((r) => P.angleArc(get(r[0]), get(r[1]), get(r[2]), r[3] || {}));
      (L.texts || []).forEach((t) => P.text(t[0], t[1], t[2], t[3] || {}));
    });
    Object.keys(pts).forEach((k) => {
      const p = pts[k], po = p[4] || {};
      if (po.hidden) return;
      if (po.afterOnly && !opts.after) return;
      const lab = opts.after && po.after != null ? po.after : p[2] == null ? k : p[2];
      P.dot([p[0], p[1]], { label: lab, pos: p[3] || "ne", color: po.color, solid: po.solid });
    });
    return P;
  };

  /* ------------------------------------------------------------------ sound (tiny WebAudio synth, muted by toggle) */
  let actx = null;
  M.soundOn = () => M.store.get("sound", true);
  M.sfx = function (type) {
    if (!M.soundOn()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const now = actx.currentTime;
      const tone = (f, t0, dur, vol, wave) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = wave || "sine"; o.frequency.setValueAtTime(f, now + t0);
        g.gain.setValueAtTime(0.0001, now + t0); g.gain.exponentialRampToValueAtTime(vol || 0.12, now + t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
        o.connect(g).connect(actx.destination); o.start(now + t0); o.stop(now + t0 + dur + 0.02);
      };
      if (type === "good") { tone(660, 0, 0.12, 0.12, "triangle"); tone(990, 0.09, 0.18, 0.12, "triangle"); }
      else if (type === "bad") { tone(190, 0, 0.22, 0.09, "sawtooth"); tone(150, 0.08, 0.22, 0.07, "sawtooth"); }
      else if (type === "win") { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.22, 0.11, "triangle")); }
      else if (type === "tick") { tone(1200, 0, 0.03, 0.04, "square"); }
      else if (type === "flip") { tone(520, 0, 0.06, 0.06, "triangle"); tone(780, 0.05, 0.06, 0.05, "triangle"); }
      else if (type === "unlock") { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.07, 0.25, 0.1, "triangle")); }
    } catch (e) { /* audio not available */ }
  };

  /* ------------------------------------------------------------------ confetti + toast */
  M.confetti = function (n) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = document.createElement("canvas");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:130";
    document.body.appendChild(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    const cols = ["#e2503a", "#12a173", "#2f68e0", "#7a46e8", "#ffd23f"];
    const parts = Array.from({ length: n || 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 13 - 4,
      s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[Math.floor(Math.random() * cols.length)], sh: Math.random() < 0.5,
    }));
    let t0 = performance.now();
    (function frame(t) {
      const el = t - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach((p) => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - el / 2200);
        if (p.sh) ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); else { ctx.beginPath(); ctx.arc(0, 0, p.s / 2.6, 0, 7); ctx.fill(); }
        ctx.restore();
      });
      if (el < 2300) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  };
  M.toast = function (msg, ms) {
    const t = M.el("div", { class: "toast", role: "status" }, msg);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2200);
  };
  M.modal = function (html, opts) {
    opts = opts || {};
    const back = M.el("div", { class: "modal-back" });
    const box = M.el("div", { class: "modal", role: "dialog", "aria-modal": "true" }, html);
    back.appendChild(box); document.body.appendChild(back);
    const close = () => { back.remove(); if (opts.onClose) opts.onClose(); };
    back.addEventListener("click", (e) => { if (e.target === back && opts.dismissable !== false) close(); });
    M.$$("[data-close]", box).forEach((b) => b.addEventListener("click", close));
    M.renderMath(box);
    const f = box.querySelector("button, a"); if (f) f.focus();
    return { box, close };
  };

  /* ------------------------------------------------------------------ chrome (header + footer) */
  const NAV = [
    ["/math/", "Home", "home"], ["/math/learn/", "Learn", "learn"], ["/math/videos/", "Watch", "videos"],
    ["/math/solutions/", "Solutions", "solutions"], ["/math/games/", "Play", "games"],
    ["/math/practice/", "Practice", "practice"], ["/math/test/", "Test", "test"],
  ];
  const ICON = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M5.2 18.8l1.6-1.6M17.2 6.8l1.6-1.6"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  };
  M.ICON = ICON;
  M.logo = '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="37" rx="9" fill="var(--hi)" stroke="var(--ink)" stroke-width="2.5"/><path d="M8 32V8M8 32h24" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/><path d="M8 32L20 12L32 32" fill="none" stroke="var(--dist)" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="12" r="3" fill="var(--slope)" stroke="var(--ink)" stroke-width="1.5"/><circle cx="14" cy="22" r="2.6" fill="var(--mid)" stroke="var(--ink)" stroke-width="1.4"/></svg>';

  function mountChrome() {
    const page = document.body.getAttribute("data-page") || "";
    const bar = M.el("header", { class: "topbar" });
    const links = NAV.map(([href, name, id]) => `<a href="${href}"${id === page ? ' aria-current="page"' : ""}>${name}</a>`).join("");
    bar.innerHTML = `<div class="wrap topbar-in">
        <a class="brand" href="/math/">${M.logo}<span>Proof Lab<small>Geometry 5.8 · Coordinate Proofs</small></span></a>
        <nav class="nav" id="mainnav" aria-label="Main">${links}</nav>
        <button class="iconbtn" id="soundBtn" aria-label="Toggle sound"></button>
        <button class="iconbtn" id="themeBtn" aria-label="Toggle dark mode"></button>
        <button class="iconbtn menu-btn" id="menuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="mainnav">${ICON.menu}</button>
      </div>`;
    document.body.prepend(bar);
    const themeBtn = M.$("#themeBtn"), soundBtn = M.$("#soundBtn"), menuBtn = M.$("#menuBtn"), nav = M.$("#mainnav");
    const paintTheme = () => { themeBtn.innerHTML = document.documentElement.getAttribute("data-theme") === "dark" ? ICON.sun : ICON.moon; };
    const paintSound = () => { soundBtn.innerHTML = M.soundOn() ? ICON.soundOn : ICON.soundOff; soundBtn.setAttribute("aria-pressed", M.soundOn() ? "true" : "false"); };
    paintTheme(); paintSound();
    themeBtn.addEventListener("click", () => { M.toggleTheme(); paintTheme(); });
    soundBtn.addEventListener("click", () => { M.store.set("sound", !M.soundOn()); paintSound(); M.sfx("tick"); M.toast(M.soundOn() ? "Sound on" : "Sound off", 1200); });
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.innerHTML = open ? ICON.close : ICON.menu;
    });
    const foot = M.el("footer", { class: "foot" });
    foot.innerHTML = `<div class="wrap flex-between">
        <span>Proof Lab · made for one geometry student who's got this. Matches <em>Big Ideas Geometry</em> §5.8 (pp. 273–278).</span>
        <span><a href="/math/cheatsheet/">Cheat sheet</a> · <a href="/math/flashcards/">Flashcards</a> · <a href="#top" onclick="window.scrollTo({top:0,behavior:'smooth'});return false;">Back to top ↑</a></span>
      </div>`;
    document.body.appendChild(foot);
  }
  M.mountChrome = mountChrome;

  document.addEventListener("DOMContentLoaded", function () {
    if (!document.body.hasAttribute("data-nochrome")) mountChrome();
    M.renderMath(document);
    const pid = document.body.getAttribute("data-page");
    if (pid) M.progress.mark("visit:" + pid);
  });
})();
