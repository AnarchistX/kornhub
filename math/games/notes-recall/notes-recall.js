(function () {
  "use strict";
  /* her worksheet, with {{answer|group}} blanks. Words in the same group can go in any order. */
  const NOTES = String.raw`<b>Coordinate Proof</b><br>
Place geometric {{figures}} in a {{coordinate}} plane ({{graph}}).<br>
When {{variables}} are used for the {{coordinates}}, the result is true for {{all}} figures of that type.<br>
Use formulas to prove things:<br>
• {{Midpoint}} formula: $\text{Midpt}=\left(\frac{x_1+x_2}{2},\frac{y_1+y_2}{2}\right)$<br>
• {{Distance}} formula: $d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$<br>
• {{Slope}} formula: $m=\frac{y_2-y_1}{x_2-x_1}$<br>
1. Use the {{origin}} as a {{vertex|vc}} or {{center|vc}}.<br>
2. Place at least one {{side}} of the polygon on an {{axis}}.<br>
3. Usually keep the {{figure}} within the {{first quadrant}}.<br>
4. Use {{coordinates}} that make {{computations}} as {{simple}} as possible.<br>
• You will prove things by {{calculating}} things like {{slope|sdm}}, {{distance|sdm}}, and {{midpoints|sdm}}.`;
  const host = M.$("#game");
  let blanks, filled, sel, checked;

  function render() {
    blanks = []; filled = []; sel = 0; checked = false;
    let html = M.md(NOTES.replace(/\{\{([^}|]+)(?:\|([^}]+))?\}\}/g, (_, a, g) => { blanks.push({ ans: a, g: g || null }); return `<span class="slot" data-s="${blanks.length - 1}" role="button" tabindex="0">&nbsp;</span>`; }));
    filled = blanks.map(() => null);
    const words = M.shuffle(blanks.map((b, i) => ({ w: b.ans, i })));
    host.innerHTML = `<div class="hud"><div class="stat"><b id="cnt">0/${blanks.length}</b><span>filled</span></div><div class="stat"><b>${M.progress.getBest("game:notes-recall") ?? "–"}</b><span>best</span></div></div>
      <div class="notes-page" id="page">${html}</div>
      <p class="muted mt1 mb0">Word bank (tap one to fill the highlighted blank):</p>
      <div class="bank" id="bank">${words.map((o, k) => `<button data-k="${k}" data-w="${M.esc(o.w)}">${M.esc(o.w)}</button>`).join("")}</div>
      <div class="row mt2"><button class="btn btn-primary" id="check">Check</button><button class="btn" id="show">Show answers</button><button class="btn btn-ghost" id="reset">Start over</button></div>
      <div class="fb" id="fb"></div>`;
    paintSel();
    M.$("#page").addEventListener("click", (e) => {
      const s = e.target.closest("[data-s]"); if (!s || checked) return;
      const i = +s.getAttribute("data-s");
      if (filled[i] != null) { // send the word back
        const k = filled[i].k; M.$(`#bank [data-k="${k}"]`).classList.remove("used"); filled[i] = null; s.innerHTML = "&nbsp;";
      }
      sel = i; paintSel(); M.sfx("tick");
    });
    M.$("#bank").addEventListener("click", (e) => {
      const b = e.target.closest("[data-k]"); if (!b || b.classList.contains("used") || checked) return;
      if (sel == null || filled[sel] != null) sel = filled.findIndex((f) => f == null);
      if (sel < 0) return;
      filled[sel] = { w: b.getAttribute("data-w"), k: b.getAttribute("data-k") };
      M.$(`[data-s="${sel}"]`).textContent = filled[sel].w; b.classList.add("used"); M.sfx("flip");
      const nx = filled.findIndex((f, j) => f == null && j > sel); sel = nx >= 0 ? nx : filled.findIndex((f) => f == null);
      paintSel(); M.$("#cnt").textContent = filled.filter(Boolean).length + "/" + blanks.length;
    });
    M.$("#check").addEventListener("click", check);
    M.$("#show").addEventListener("click", () => { blanks.forEach((b, i) => { const s = M.$(`[data-s="${i}"]`); s.textContent = b.ans; s.classList.remove("no", "sel"); s.classList.add("ok"); }); M.$$("#bank button").forEach((b) => b.classList.add("used")); checked = true; M.$("#fb").className = "fb show good"; M.$("#fb").textContent = "Read it through once out loud, then hit “Start over” and try from memory."; });
    M.$("#reset").addEventListener("click", render);
  }
  function paintSel() { M.$$(".slot").forEach((s) => s.classList.toggle("sel", +s.getAttribute("data-s") === sel && !checked)); }
  function check() {
    if (checked) return;
    let right = 0;
    const norm = (w) => (w || "").toLowerCase();
    const groups = {};
    blanks.forEach((b, i) => { if (b.g) (groups[b.g] = groups[b.g] || []).push(i); });
    const ok = blanks.map((b, i) => {
      if (!filled[i]) return false;
      if (!b.g) return norm(filled[i].w) === norm(b.ans);
      const want = groups[b.g].map((j) => norm(blanks[j].ans));
      return want.includes(norm(filled[i].w)) && groups[b.g].filter((j) => filled[j] && norm(filled[j].w) === norm(filled[i].w)).length === 1;
    });
    ok.forEach((v, i) => { const s = M.$(`[data-s="${i}"]`); s.classList.remove("sel"); s.classList.add(v ? "ok" : "no"); if (v) right++; });
    checked = true;
    const fb = M.$("#fb");
    fb.className = "fb show " + (right === blanks.length ? "good" : "bad");
    fb.innerHTML = right === blanks.length ? "💯 Every blank! You know these notes cold." : `${right}/${blanks.length} correct. The red ones are worth one more look. Hit “Start over” to try again.`;
    if (right === blanks.length) { M.sfx("win"); M.confetti(); } else M.sfx(right > blanks.length * 0.7 ? "good" : "bad");
    M.progress.best("game:notes-recall", right);
  }
  render();
})();
