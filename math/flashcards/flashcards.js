(function () {
  "use strict";
  const R = String.raw;
  const CARDS = [
    ["The Distance Formula", R`$d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}$`],
    ["The Midpoint Formula", R`$\left(\frac{x_1+x_2}{2},\ \frac{y_1+y_2}{2}\right)$`],
    ["The Slope Formula", R`$m=\frac{y_2-y_1}{x_2-x_1}$`],
    ["What does the Distance Formula prove?", "Congruent sides: isosceles, scalene, congruent segments, SSS"],
    ["What does the Midpoint Formula prove?", "That a point is the middle of a segment (bisects)"],
    ["What does slope prove?", "Parallel (same slope) and perpendicular (product −1)"],
    ["Parallel lines have…", "equal slopes"],
    ["Perpendicular lines have…", R`slopes that multiply to $-1$ (negative reciprocals, like $2$ and $-\frac12$)`],
    ["Slope of a horizontal line", "0"],
    ["Slope of a vertical line", "undefined (you'd divide by 0)"],
    ["Placement rule 1", "Use the origin as a vertex or center."],
    ["Placement rule 2", "Place at least one side of the polygon on an axis."],
    ["Placement rule 3", "Usually keep the figure within the first quadrant."],
    ["Placement rule 4", "Use coordinates that make computations as simple as possible."],
    ["Why use variables like h and k for coordinates?", "The result is true for ALL figures of that type, not just one."],
    ["What is a coordinate proof?", "A proof where you place a figure in a coordinate plane and use coordinates (and formulas) to prove things."],
    ["Why use 2h and 2k instead of h and k?", "So midpoints come out with no fractions: (0 + 2h)/2 = h."],
    ["Convenient rectangle placement", R`$(0,0),\ (h,0),\ (h,k),\ (0,k)$`],
    ["Convenient right-triangle placement", R`$(0,0),\ (h,0),\ (0,k)$ (right angle at the origin)`],
    ["Convenient isosceles-triangle placement", R`$(-2a,0),\ (0,b),\ (2a,0)$ (base centered on the origin)`],
    ["Coordinates of any point on the y-axis", R`$(0,c)$`],
    ["Diagonal of a square with side n", R`$n\sqrt2$`],
    ["Hypotenuse of an isosceles right triangle with legs k", R`$k\sqrt2$ (Example 2)`],
    ["Isosceles triangle", "At least two congruent sides"],
    ["Scalene triangle", "No congruent sides"],
    ["The triangle congruence theorems", "SSS, SAS, ASA, AAS, HL (never AAA or SSA)"],
    ["You proved two triangles congruent. How do you get a matching angle?", "Corresponding parts of congruent triangles are congruent."],
    ["Parallel lines → alternate interior angles are congruent. Name it.", "Alternate Interior Angles Theorem"],
    ["Congruent alternate interior angles → lines are parallel. Name it.", "Alternate Interior Angles Converse"],
    ["Vertical angles are…", "congruent (Vertical Angles Congruence Theorem)"],
    ["Length of a horizontal segment (shortcut)", R`$|x_2-x_1|$ (like $OV=|h-0|=h$)`],
    ["Famous Pythagorean triples", "3-4-5 · 5-12-13 · 8-15-17 · 7-24-25 (and multiples like 6-8-10)"],
    [R`Simplify $\sqrt{8k^2}$`, R`$\sqrt{4\cdot2\cdot k^2}=2k\sqrt2$`],
    [R`Simplify $(-3h)^2$`, R`$9h^2$ (squares are never negative)`],
    ["What goes in a “plan for proof”?", "Which formula, on which segments, and which definition or theorem finishes it."],
  ];
  let deck = M.store.get("fcDeck", null), known = M.store.get("fcKnown", []);
  if (!deck || deck.length + known.length !== CARDS.length) { deck = M.shuffle(CARDS.map((_, i) => i)); known = []; }
  let flipped = false;
  const card = M.$("#card");
  function save() { M.store.set("fcDeck", deck); M.store.set("fcKnown", known); }
  function paint() {
    M.$("#known").textContent = known.length; M.$("#left").textContent = deck.length;
    M.$("#kbar").style.width = (100 * known.length) / CARDS.length + "%";
    if (!deck.length) {
      card.classList.remove("back");
      card.innerHTML = `<div class="side">all done</div><div class="txt">🎉 You know all ${CARDS.length} cards!</div><p class="muted mt1">Hit “Reset progress” to go again.</p>`;
      return;
    }
    const c = CARDS[deck[0]];
    card.classList.toggle("back", flipped);
    card.innerHTML = `<div class="side">${flipped ? "answer" : "question · tap to flip"}</div><div class="txt">${M.md(flipped ? c[1] : c[0])}</div>`;
  }
  const flip = () => { if (!deck.length) return; flipped = !flipped; M.sfx("flip"); paint(); };
  card.addEventListener("click", flip);
  card.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });
  M.$("#got").addEventListener("click", () => { if (!deck.length) return; known.push(deck.shift()); flipped = false; save(); M.sfx("good"); if (!deck.length) { M.confetti(); M.progress.mark("flashcards:done"); } paint(); });
  M.$("#again").addEventListener("click", () => { if (!deck.length) return; const i = deck.shift(); deck.splice(Math.min(3, deck.length), 0, i); flipped = false; save(); M.sfx("tick"); paint(); });
  M.$("#shuffle").addEventListener("click", () => { deck = M.shuffle(deck); flipped = false; save(); paint(); });
  M.$("#reset").addEventListener("click", () => { deck = M.shuffle(CARDS.map((_, i) => i)); known = []; flipped = false; save(); paint(); });
  paint();
})();
