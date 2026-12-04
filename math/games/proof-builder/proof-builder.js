(function () {
  "use strict";
  const R = String.raw;
  /* steps: array of groups; steps inside one group may go in any order. fakes: steps that don't belong. */
  const PUZ = [
    { name: "#17 · Microscope metal", given: "A(0, 0), B(5, 12), C(10, 0)", prove: "△ABC is isosceles",
      fig: { view: [-1, 11, -1, 13], numStep: 2, width: 300, pts: { A: [0, 0, "A", "sw"], B: [5, 12, "B", "n"], C: [10, 0, "C", "se"] }, polys: [["A", "B", "C", { fill: "dist" }]] },
      steps: [[R`$AB=\sqrt{(5-0)^2+(12-0)^2}=\sqrt{169}=13$`, R`$BC=\sqrt{(10-5)^2+(0-12)^2}=\sqrt{169}=13$`], [R`$AB=BC$, so $\overline{AB}\cong\overline{BC}$`], [R`So $\triangle ABC$ is isosceles by definition.`]],
      fakes: [R`So $\triangle ABC$ is equilateral.`, R`Slope of $\overline{AB}=\frac{12}{5}$, so $\triangle ABC$ is isosceles.`] },
    { name: "#16 · DG ≅ EH", given: "D(−2h, 0), E(2h, 0), A(0, 2k); H midpoint of DA, G midpoint of EA", prove: "DG ≅ EH",
      fig: { view: [-5, 5, -1, 5], numbers: false, width: 300, pts: { D: [-4, 0, "D", "sw"], E: [4, 0, "E", "se"], A: [0, 4, "A", "n"], H: [-2, 2, "H", "nw"], G: [2, 2, "G", "ne"] }, polys: [["D", "E", "A", { fill: "proof", fillOpacity: 0.08 }]], segs: [["D", "G", { color: "dist" }], ["E", "H", { color: "slope" }]] },
      steps: [[R`$H=\left(\frac{-2h+0}{2},\frac{0+2k}{2}\right)=(-h,k)$`, R`$G=\left(\frac{2h+0}{2},\frac{0+2k}{2}\right)=(h,k)$`], [R`$DG=\sqrt{(h-(-2h))^2+(k-0)^2}=\sqrt{9h^2+k^2}$`, R`$EH=\sqrt{(-h-2h)^2+(k-0)^2}=\sqrt{9h^2+k^2}$`], [R`$DG=EH$, so $\overline{DG}\cong\overline{EH}$.`]],
      fakes: [R`$H=(-2h+0,\ 0+2k)=(-2h,2k)$`, R`$DG=3h+k$`] },
    { name: "#15 · △DEC ≅ △BOC", given: "D(h, 2k), E(2h, 2k), C(h, k), B(h, 0), O(0, 0)", prove: "△DEC ≅ △BOC",
      fig: { view: [-1, 7, -1, 6], numbers: false, width: 300, pts: { O: [0, 0, "O", "sw"], B: [3, 0, "B", "se"], C: [3, 2.4, "C", "e"], D: [3, 4.8, "D", "nw"], E: [6, 4.8, "E", "ne"] }, polys: [["D", "E", "C", { fill: "dist" }], ["B", "O", "C", { fill: "mid" }]] },
      steps: [[R`$DE=|2h-h|=h$ and $BO=|h-0|=h$, so $\overline{DE}\cong\overline{BO}$`, R`$DC=|2k-k|=k$ and $BC=|k-0|=k$, so $\overline{DC}\cong\overline{BC}$`, R`$EC=\sqrt{h^2+k^2}$ and $OC=\sqrt{h^2+k^2}$, so $\overline{EC}\cong\overline{OC}$`], [R`$\triangle DEC\cong\triangle BOC$ by the SSS Congruence Theorem.`]],
      fakes: [R`$\triangle DEC\cong\triangle BOC$ by AAA.`, R`$EC=h+k$`] },
    { name: "Example 4 · △OTU ≅ △UVO (SAS)", given: "O(0, 0), T(m, k), U(m + h, k), V(h, 0)", prove: "△OTU ≅ △UVO",
      fig: { view: [-1, 8, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "O", "sw"], T: [2, 3.6, "T", "nw"], U: [7, 3.6, "U", "ne"], V: [5, 0, "V", "se"] }, polys: [["O", "T", "U", { fill: "dist" }], ["U", "V", "O", { fill: "mid" }]] },
      steps: [[R`$OV=|h-0|=h$ and $UT=|(m+h)-m|=h$, so $\overline{OV}\cong\overline{UT}$`, R`$\overline{UT}$ and $\overline{OV}$ both have slope 0, so they're parallel and $\angle TUO\cong\angle VOU$ (Alternate Interior Angles Theorem)`, R`$\overline{OU}\cong\overline{OU}$ (Reflexive Property of Segment Congruence)`], [R`$\triangle OTU\cong\triangle UVO$ by the SAS Congruence Theorem.`]],
      fakes: [R`$\angle TUO\cong\angle VOU$ by the Alternate Interior Angles **Converse**`, R`$\triangle OTU\cong\triangle UVO$ by SSA.`] },
    { name: "Class notes · ∠TOU ≅ ∠VUO", given: "O(0, 0), T(m, k), U(m + h, k), V(h, 0)", prove: "∠TOU ≅ ∠VUO",
      fig: { view: [-1, 8, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "O", "sw"], T: [2, 3.6, "T", "nw"], U: [7, 3.6, "U", "ne"], V: [5, 0, "V", "se"] }, polys: [["T", "O", "U", { fill: "dist" }], ["V", "U", "O", { fill: "mid" }]] },
      steps: [[R`$OT=\sqrt{m^2+k^2}$ and $UV=\sqrt{m^2+k^2}$, so $\overline{OT}\cong\overline{UV}$`, R`$TU=h$ and $OV=h$, so $\overline{TU}\cong\overline{OV}$`, R`$\overline{OU}\cong\overline{OU}$ (Reflexive Property)`], [R`$\triangle TOU\cong\triangle VUO$ by the SSS Congruence Theorem`], [R`$\angle TOU\cong\angle VUO$ because corresponding parts of congruent triangles are congruent.`]],
      fakes: [R`$\angle TOU\cong\angle VUO$ by SSS.`] },
    { name: "#23 · Rectangle diagonals", given: "a rectangle with length ℓ and width w", prove: "the diagonals are congruent",
      fig: { view: [-1, 7, -1, 5], numbers: false, width: 300, pts: { O: [0, 0, "O", "sw"], A: [5.5, 0, "A", "se"], B: [5.5, 3.5, "B", "ne"], C: [0, 3.5, "C", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], segs: [["O", "B", { color: "dist" }], ["A", "C", { color: "slope" }]] },
      steps: [[R`Place it: $O(0,0),\ A(\ell,0),\ B(\ell,w),\ C(0,w)$`], [R`$OB=\sqrt{(\ell-0)^2+(w-0)^2}=\sqrt{\ell^2+w^2}$`, R`$AC=\sqrt{(0-\ell)^2+(w-0)^2}=\sqrt{\ell^2+w^2}$`], [R`$OB=AC$, so $\overline{OB}\cong\overline{AC}$.`]],
      fakes: [R`$OB=\ell+w$`, R`Place it: $O(0,0),\ A(\ell,0),\ B(w,\ell),\ C(0,w)$`] },
    { name: "#19 · Is PQRS a rectangle?", given: "P(0, 2), Q(3, −4), R(1, −5), S(−2, 1)", prove: "PQRS is a rectangle",
      fig: { view: [-4, 5, -7, 4], numStep: 2, width: 300, pts: { P: [0, 2, "P", "ne"], Q: [3, -4, "Q", "e"], R: [1, -5, "R", "s"], S: [-2, 1, "S", "w"] }, polys: [["P", "Q", "R", "S", { fill: "slope" }]] },
      steps: [[R`Slopes: $m_{PQ}=-2$ and $m_{RS}=-2$`, R`Slopes: $m_{QR}=\frac12$ and $m_{SP}=\frac12$`], [R`Opposite sides have equal slopes, so they're parallel.`], [R`$(-2)\left(\frac12\right)=-1$, so adjacent sides are perpendicular.`], [R`So $PQRS$ has four right angles. It's a rectangle.`]],
      fakes: [R`$PQ=QR$, so $PQRS$ is a rectangle.`] },
  ];
  const host = M.$("#game");
  let idx = M.store.get("pbIdx", 0) % PUZ.length, placed, bank, solvedCount = M.store.get("pbSolved", 0), hintsUsed = 0;

  function build() {
    const z = PUZ[idx];
    const flat = []; z.steps.forEach((g, gi) => g.forEach((s) => flat.push({ s, g: gi })));
    z.fakes.forEach((s) => flat.push({ s, g: -1 }));
    bank = M.shuffle(flat); placed = []; hintsUsed = 0;
    host.innerHTML = `<div class="hud"><div class="stat"><b>${idx + 1}/${PUZ.length}</b><span>puzzle</span></div><div class="stat"><b id="solved">${solvedCount}</b><span>solved</span></div></div>
      <div class="card"><div class="grid-2" style="align-items:center"><div><span class="chip proof">${M.esc(z.name)}</span><p class="mt1 mb1"><b>Given:</b> ${M.esc(z.given)}</p><p class="mb0"><b>Prove:</b> ${M.esc(z.prove)}</p></div><div id="pfig"></div></div></div>
      <div class="grid-2 mt2">
        <div><h3 class="mt0">Your proof</h3><div class="pz-zone proof" id="proofZone"></div></div>
        <div><h3 class="mt0">Step bank <span class="faint" style="font-size:.9rem;font-weight:400">(some are fakes!)</span></h3><div class="pz-zone" id="bankZone"></div></div>
      </div>
      <div class="row mt2"><button class="btn btn-primary" id="check">Check my proof</button><button class="btn btn-hi" id="hint">💡 Next step</button><button class="btn btn-ghost" id="reset">Reset</button><span class="spacer"></span><button class="btn" id="prev">◀</button><button class="btn" id="nextP">Next puzzle ▶</button></div>
      <div class="fb" id="fb"></div>`;
    M.figure(M.$("#pfig"), z.fig);
    paint();
    M.$("#check").addEventListener("click", check);
    M.$("#hint").addEventListener("click", hint);
    M.$("#reset").addEventListener("click", build);
    M.$("#nextP").addEventListener("click", () => { idx = (idx + 1) % PUZ.length; M.store.set("pbIdx", idx); build(); });
    M.$("#prev").addEventListener("click", () => { idx = (idx - 1 + PUZ.length) % PUZ.length; M.store.set("pbIdx", idx); build(); });
  }
  function paint(marks) {
    const pz = M.$("#proofZone"), bz = M.$("#bankZone");
    pz.innerHTML = placed.length ? placed.map((it, i) => `<button class="pz-card ${marks ? (marks[i] ? "ok" : "no") : ""}" data-p="${i}"><span class="n">${i + 1}</span><span>${M.md(it.s)}</span></button>`).join("") : `<div class="pz-empty">Tap steps from the bank to build your proof here.</div>`;
    bz.innerHTML = bank.length ? bank.map((it, i) => `<button class="pz-card${it.hint ? " hinted" : ""}" data-b="${i}"><span class="n">+</span><span>${M.md(it.s)}</span></button>`).join("") : `<div class="pz-empty">Bank empty. Check your proof!</div>`;
    pz.onclick = (e) => { const b = e.target.closest("[data-p]"); if (!b) return; const it = placed.splice(+b.getAttribute("data-p"), 1)[0]; bank.push(it); M.sfx("tick"); paint(); M.$("#fb").className = "fb"; };
    bz.onclick = (e) => { const b = e.target.closest("[data-b]"); if (!b) return; const it = bank.splice(+b.getAttribute("data-b"), 1)[0]; it.hint = false; placed.push(it); M.sfx("tick"); paint(); M.$("#fb").className = "fb"; };
  }
  function expectedGroups() { const z = PUZ[idx]; const out = []; z.steps.forEach((g, gi) => g.forEach(() => out.push(gi))); return out; }
  function check() {
    const exp = expectedGroups(), fb = M.$("#fb");
    const marks = placed.map((it, i) => it.g >= 0 && it.g === exp[i]);
    const fakeUsed = placed.some((it) => it.g < 0);
    const allRight = placed.length === exp.length && marks.every(Boolean);
    paint(marks);
    if (allRight) {
      M.sfx("win"); M.confetti(); solvedCount++; M.store.set("pbSolved", solvedCount); M.$("#solved").textContent = solvedCount;
      M.progress.best("game:proof-builder", solvedCount);
      fb.className = "fb show good"; fb.innerHTML = `✓ Proof complete!${hintsUsed ? ` (${hintsUsed} hint${hintsUsed > 1 ? "s" : ""})` : " No hints, too. 🔥"} <span class="fb-sub">Notice the last line names the definition or theorem. That's what earns full credit.</span>`;
    } else {
      M.sfx("bad");
      const nWrong = marks.filter((m) => !m).length;
      fb.className = "fb show bad";
      fb.innerHTML = fakeUsed ? `A <b>fake step</b> snuck in (in red). Tap it to send it back. <span class="fb-sub">Fakes have a math error or the wrong theorem.</span>` : placed.length < exp.length ? `So far: ${placed.length - nWrong} in a good spot${nWrong ? `, ${nWrong} out of order (red)` : ""}. You need ${exp.length} steps total.` : `${nWrong} step${nWrong > 1 ? "s are" : " is"} out of order (red). What has to be known <i>before</i> that step?`;
    }
  }
  function hint() {
    const exp = expectedGroups();
    // find first wrong/missing position
    let i = 0; while (i < placed.length && placed[i].g === exp[i]) i++;
    // remove anything after the correct prefix back to the bank
    const back = placed.splice(i); bank.push(...back);
    const need = exp[i];
    if (need == null) { check(); return; }
    const j = bank.findIndex((it) => it.g === need);
    if (j >= 0) { bank.forEach((it) => (it.hint = false)); bank[j].hint = true; }
    hintsUsed++; paint();
    M.$("#fb").className = "fb show good"; M.$("#fb").innerHTML = `The highlighted step comes next (step ${i + 1}).`;
  }
  build();
})();
