/* All worked solutions. Strings use $...$ (inline TeX) and $$...$$ (display TeX); see M.md().
   Every number here was re-checked with SymPy (work/verify/verify_all.py). */
(function () {
  const R = String.raw;
  // her assignment from the class notes: 277 #2, 4, 6, 8, 11, 12, 15, 16, 22, 23, 25, 26, 29, 32, 33
  const ASSIGNED = [2, 4, 6, 8, 11, 12, 15, 16, 22, 23, 25, 26, 29, 32, 33];

  const S = [];
  const add = (o) => { o.assigned = o.src === "hw" && ASSIGNED.includes(+o.n); S.push(o); };

  /* ===================================================== HOMEWORK p.277–278 ===================================================== */

  add({ src: "hw", n: "1", group: "Place the figure (#1–4)", tools: ["place"],
    title: "Right triangle with legs 3 and 2",
    q: "Place a right triangle with leg lengths of 3 units and 2 units in a coordinate plane in a convenient way. Assign coordinates to each vertex. Explain the advantages of your placement.",
    fig: { view: [-1, 5, -1, 4], pts: { O: [0, 0, "O(0, 0)", "sw"], A: [3, 0, "A(3, 0)", "se"], B: [0, 2, "B(0, 2)", "ne"] }, polys: [["O", "A", "B", { fill: "dist" }]], ra: [["O", "A", "B"]] },
    hint: "Where does a right angle fit perfectly? Look at where the x-axis and y-axis meet.",
    steps: [
      R`**Put the right angle at the origin** (rule 1 from your notes: use the origin as a vertex). The x-axis and y-axis already make a perfect right angle there.`,
      R`**Lay one leg on each axis** (rule 2: put a side on an axis). The 3-unit leg goes along the x-axis to $(3, 0)$. The 2-unit leg goes up the y-axis to $(0, 2)$. Everything stays in Quadrant I (rule 3).`,
      R`**Label the vertices:** $O(0, 0)$, $A(3, 0)$, $B(0, 2)$.`,
    ],
    answer: R`$O(0, 0),\ A(3, 0),\ B(0, 2)$`,
    why: R`**Advantages:** both legs sit on the axes, so you can read their lengths by subtracting: $OA = |3 - 0| = 3$ and $OB = |2 - 0| = 2$. The right angle is automatic because the axes are perpendicular. Lots of zeros means easy arithmetic. Only the hypotenuse needs the Distance Formula: $AB = \sqrt{(0-3)^2 + (2-0)^2} = \sqrt{13}$.` });

  add({ src: "hw", n: "2", group: "Place the figure (#1–4)", tools: ["place"],
    title: "Square with side length 3",
    q: "Place a square with a side length of 3 units in a coordinate plane in a convenient way. Assign coordinates to each vertex. Explain the advantages of your placement.",
    fig: { view: [-1, 5, -1, 5], pts: { O: [0, 0, "O(0, 0)", "sw"], A: [3, 0, "A(3, 0)", "se"], B: [3, 3, "B(3, 3)", "ne"], C: [0, 3, "C(0, 3)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], ra: [["O", "A", "C"]] },
    hint: "Start one corner at (0, 0). Then walk 3 units right and 3 units up.",
    steps: [
      R`**Corner at the origin:** $O(0, 0)$.`,
      R`**Bottom side on the x-axis:** walk 3 right to $A(3, 0)$. **Left side on the y-axis:** walk 3 up to $C(0, 3)$.`,
      R`**The last corner** is 3 right and 3 up: $B(3, 3)$.`,
    ],
    answer: R`$O(0, 0),\ A(3, 0),\ B(3, 3),\ C(0, 3)$`,
    why: R`**Advantages:** two sides lie on the axes, and every coordinate is a 0 or a 3, so side lengths are simple subtraction ($|3 - 0| = 3$). Even the diagonal is quick: $OB = \sqrt{3^2 + 3^2} = \sqrt{18} = 3\sqrt{2}$.` });

  add({ src: "hw", n: "3", group: "Place the figure (#1–4)", tools: ["place"],
    title: "Isosceles right triangle, leg length p",
    q: "Place an isosceles right triangle with leg length p in a coordinate plane in a convenient way. Assign coordinates to each vertex. Explain the advantages of your placement.",
    fig: { view: [-1, 6, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [4, 0, "A(p, 0)", "se"], B: [0, 4, "B(0, p)", "ne"] }, polys: [["O", "A", "B", { fill: "slope" }]], segs: [["O", "A", { ticks: 1 }], ["O", "B", { ticks: 1 }]], ra: [["O", "A", "B"]] },
    hint: "Same plan as #1, but both legs have the same length p. That's just like Example 2 in your book (which used k).",
    steps: [
      R`**Right angle at the origin:** $O(0, 0)$.`,
      R`**Both legs on the axes,** each $p$ long: $A(p, 0)$ on the x-axis and $B(0, p)$ on the y-axis.`,
      R`**Quick check:** $OA = |p - 0| = p$ and $OB = |p - 0| = p$. Equal legs, so it really is isosceles.`,
    ],
    answer: R`$O(0, 0),\ A(p, 0),\ B(0, p)$`,
    why: R`**Advantages:** the two equal legs lie on the axes, so their lengths are obviously $p$, and the right angle comes free from the axes. Using the letter $p$ (instead of a number) means whatever you prove works for **every** isosceles right triangle. Bonus: the hypotenuse is $AB = \sqrt{p^2 + p^2} = \sqrt{2p^2} = p\sqrt{2}$.` });

  add({ src: "hw", n: "4", group: "Place the figure (#1–4)", tools: ["place"],
    title: "Scalene triangle with one side 2m",
    q: "Place a scalene triangle with one side length of 2m in a coordinate plane in a convenient way. Assign coordinates to each vertex. Explain the advantages of your placement.",
    fig: { view: [-1, 7, -1, 5], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [5, 0, "A(2m, 0)", "se"], B: [1.6, 3.4, "B(a, b)", "ne"] }, polys: [["O", "A", "B", { fill: "proof" }]] },
    hint: "Put the side you know (2m) on the x-axis starting at the origin. The third corner can be anywhere, so it needs its own letters.",
    steps: [
      R`**Put the known side on the x-axis** from the origin: $O(0, 0)$ to $A(2m, 0)$. Its length is $|2m - 0| = 2m$.`,
      R`**The third vertex** gets new variables, $B(a, b)$, because a scalene triangle has no equal sides or symmetry to "lock" it anywhere. (This is just like Example 1(b), which used $(f, g)$.)`,
      R`**Keep it scalene:** pick $a$ and $b$ positive, with $a \ne m$ (if $B$ were straight above $(m, 0)$, the triangle would be isosceles) and with all three sides different lengths.`,
    ],
    answer: R`$O(0, 0),\ A(2m, 0),\ B(a, b)$`,
    why: R`**Advantages:** the $2m$ side is on the x-axis starting at the origin, so its length is just $2m$. Using $2m$ (instead of $m$) also makes its midpoint come out with no fractions: $\left(\frac{0 + 2m}{2}, 0\right) = (m, 0)$.` });

  add({ src: "hw", n: "5", group: "Find the length (#5–8)", tools: ["place", "dist"],
    title: "Right triangle, legs 7 and 9: find the hypotenuse",
    q: "Place a right triangle with leg lengths of 7 and 9 units in a coordinate plane. Find the length of the hypotenuse.",
    fig: { view: [-1, 9, -1, 10], numStep: 2, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [7, 0, "A(7, 0)", "se"], B: [0, 9, "B(0, 9)", "ne"] }, polys: [["O", "A", "B", { fill: "dist" }]], ra: [["O", "A", "B"]], segs: [["A", "B", { color: "dist", width: 4 }]] },
    hint: "Legs on the axes, then use the Distance Formula on the slanted side (the hypotenuse).",
    steps: [
      R`**Place it:** right angle at $O(0, 0)$, legs on the axes: $A(7, 0)$ and $B(0, 9)$.`,
      R`**Distance Formula** on the hypotenuse $\overline{AB}$: $$\begin{aligned}AB &= \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2} \\ &= \sqrt{(0 - 7)^2 + (9 - 0)^2}\end{aligned}$$`,
      R`$$= \sqrt{49 + 81} = \sqrt{130} \approx 11.40$$`,
    ],
    answer: R`The hypotenuse is $\sqrt{130} \approx 11.4$ units.`,
    why: R`This is the Pythagorean Theorem in disguise: $7^2 + 9^2 = 130$. The Distance Formula always builds that right triangle for you. ($\sqrt{130}$ can't be simplified: $130 = 2 \cdot 5 \cdot 13$ has no perfect-square factor.)` });

  add({ src: "hw", n: "6", group: "Find the length (#5–8)", tools: ["place", "dist"],
    title: "Isosceles triangle, base 60, height 50: find a leg",
    q: "Place an isosceles triangle with a base length of 60 units and a height of 50 units in a coordinate plane. Find the length of one of the legs.",
    fig: { view: [-6, 66, -6, 58], numStep: 10, pts: { O: [0, 0, "O(0, 0)", "sw"], B: [60, 0, "B(60, 0)", "se"], A: [30, 50, "A(30, 50)", "ne"], D: [30, 0, "", "s"] }, polys: [["O", "B", "A", { fill: "dist" }]], segs: [["A", "D", { dash: true, color: "muted" }], ["O", "A", { color: "dist", width: 4 }]], ra: [["D", "B", "A"]] },
    hint: "Put the base on the x-axis. The top vertex is directly above the middle of the base (the height lands at the midpoint in an isosceles triangle).",
    steps: [
      R`**Base on the x-axis from the origin:** $O(0, 0)$ and $B(60, 0)$.`,
      R`**The top vertex is above the middle of the base.** The middle of the base is $\left(\frac{0 + 60}{2}, 0\right) = (30, 0)$, and the height is 50, so the top is $A(30, 50)$.`,
      R`**Distance Formula** for leg $\overline{OA}$: $$\begin{aligned}OA &= \sqrt{(30 - 0)^2 + (50 - 0)^2} \\ &= \sqrt{900 + 2500} \\ &= \sqrt{3400}\end{aligned}$$`,
      R`**Simplify:** $3400 = 100 \cdot 34$, so $\sqrt{3400} = \sqrt{100}\cdot\sqrt{34} = 10\sqrt{34} \approx 58.3$.`,
    ],
    answer: R`Each leg is $10\sqrt{34} \approx 58.3$ units long.`,
    why: R`The other leg gives the same answer: $AB = \sqrt{(60 - 30)^2 + (0 - 50)^2} = \sqrt{3400}$. That matches, so the triangle really is isosceles. **Another good placement:** center the base on the origin, $(-30, 0)$ and $(30, 0)$, with the top at $(0, 50)$ (rule 1 says the origin can be a vertex **or the center**).` });

  add({ src: "hw", n: "7", group: "Find the length (#5–8)", tools: ["place", "dist"],
    title: "Rectangle 5 by 4: find the diagonal",
    q: "Place a rectangle with a length of 5 units and a width of 4 units in a coordinate plane. Find the length of the diagonal.",
    fig: { view: [-1, 7, -1, 6], pts: { O: [0, 0, "O(0, 0)", "sw"], A: [5, 0, "A(5, 0)", "se"], B: [5, 4, "B(5, 4)", "ne"], C: [0, 4, "C(0, 4)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], segs: [["O", "B", { color: "dist", width: 4 }]], ra: [["O", "A", "C"]] },
    hint: "Corner at the origin, sides on the axes. The diagonal goes from (0, 0) to the opposite corner.",
    steps: [
      R`**Place it:** $O(0, 0)$, $A(5, 0)$, $B(5, 4)$, $C(0, 4)$.`,
      R`**Diagonal** $\overline{OB}$: $$\begin{aligned}OB &= \sqrt{(5 - 0)^2 + (4 - 0)^2} \\ &= \sqrt{25 + 16} \\ &= \sqrt{41} \\ &\approx 6.4\end{aligned}$$`,
    ],
    answer: R`The diagonal is $\sqrt{41} \approx 6.4$ units.`,
    why: R`From the origin, the Distance Formula is just $\sqrt{x^2 + y^2}$ (everything minus 0). That's exactly why we like a corner at $(0, 0)$.` });

  add({ src: "hw", n: "8", group: "Find the length (#5–8)", tools: ["place", "dist"],
    title: "Square with side n: find the diagonal",
    q: "Place a square with side length n in a coordinate plane. Find the length of the diagonal.",
    fig: { view: [-1, 6, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [4, 0, "A(n, 0)", "se"], B: [4, 4, "B(n, n)", "ne"], C: [0, 4, "C(0, n)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], segs: [["O", "B", { color: "dist", width: 4 }]], ra: [["O", "A", "C"]] },
    hint: "Same as #7 but with letters: corners at (0, 0), (n, 0), (n, n), (0, n).",
    steps: [
      R`**Place it:** $O(0, 0)$, $A(n, 0)$, $B(n, n)$, $C(0, n)$.`,
      R`**Diagonal** $\overline{OB}$: $$\begin{aligned}OB &= \sqrt{(n - 0)^2 + (n - 0)^2} \\ &= \sqrt{n^2 + n^2} \\ &= \sqrt{2n^2}\end{aligned}$$`,
      R`**Simplify:** $\sqrt{2n^2} = \sqrt{n^2}\cdot\sqrt{2} = n\sqrt{2}$.`,
    ],
    answer: R`The diagonal is $n\sqrt{2}$ units.`,
    why: R`Because we used a variable, this says **every** square's diagonal is its side times $\sqrt{2}$. Check with #2: side 3 gives $3\sqrt{2}$. ✔` });

  add({ src: "hw", n: "9", group: "Graph & analyze (#9–10)", tools: ["dist", "slope", "mid"],
    title: "A(0, 0), B(h, h), C(2h, 0)",
    q: "Graph the triangle with vertices A(0, 0), B(h, h), C(2h, 0). Find the length and the slope of each side. Then find the coordinates of the midpoint of each side. Is the triangle a right triangle? isosceles? Explain. (Assume all variables are positive.)",
    fig: { view: [-1, 7, -1, 5], numbers: false, pts: { A: [0, 0, "A(0, 0)", "sw"], B: [3, 3, "B(h, h)", "n"], C: [6, 0, "C(2h, 0)", "se"] }, polys: [["A", "B", "C", { fill: "slope" }]], after: { segs: [["A", "B", { ticks: 1 }], ["B", "C", { ticks: 1 }]], ra: [["B", "A", "C"]] } },
    hint: "Do all three sides with all three formulas. Then compare: equal lengths → isosceles; slopes that multiply to −1 → right angle.",
    steps: [
      R`**Side $\overline{AB}$:** length $\sqrt{(h-0)^2 + (h-0)^2} = \sqrt{2h^2} = h\sqrt{2}$; slope $\frac{h - 0}{h - 0} = 1$; midpoint $\left(\frac{0 + h}{2}, \frac{0 + h}{2}\right) = \left(\frac{h}{2}, \frac{h}{2}\right)$.`,
      R`**Side $\overline{BC}$:** length $\sqrt{(2h-h)^2 + (0-h)^2} = \sqrt{h^2 + h^2} = h\sqrt{2}$; slope $\frac{0 - h}{2h - h} = \frac{-h}{h} = -1$; midpoint $\left(\frac{h + 2h}{2}, \frac{h + 0}{2}\right) = \left(\frac{3h}{2}, \frac{h}{2}\right)$.`,
      R`**Side $\overline{AC}$:** length $|2h - 0| = 2h$; slope $\frac{0 - 0}{2h - 0} = 0$; midpoint $\left(\frac{0 + 2h}{2}, 0\right) = (h, 0)$.`,
      R`**Right triangle?** Slope of $\overline{AB}$ × slope of $\overline{BC}$ $= (1)(-1) = -1$, so $\overline{AB} \perp \overline{BC}$. There's a right angle at $B$. **Yes.**`,
      R`**Isosceles?** $AB = BC = h\sqrt{2}$, so two sides are congruent. **Yes.**`,
    ],
    answer: R`$AB = BC = h\sqrt{2}$, $AC = 2h$; slopes $1, -1, 0$; midpoints $\left(\tfrac{h}{2}, \tfrac{h}{2}\right), \left(\tfrac{3h}{2}, \tfrac{h}{2}\right), (h, 0)$. It is a **right isosceles triangle**.`,
    why: R`Perpendicular slopes are **negative reciprocals**: their product is $-1$. Here $1$ and $-1$ fit that rule.` });

  add({ src: "hw", n: "10", group: "Graph & analyze (#9–10)", tools: ["dist", "slope", "mid"],
    title: "D(0, n), E(m, n), F(m, 0)",
    q: "Graph the triangle with vertices D(0, n), E(m, n), F(m, 0). Find the length and the slope of each side. Then find the coordinates of the midpoint of each side. Is the triangle a right triangle? isosceles? Explain. (Assume all variables are positive and m ≠ n.)",
    fig: { view: [-1, 7, -1, 5], numbers: false, pts: { D: [0, 3.5, "D(0, n)", "nw"], E: [5.5, 3.5, "E(m, n)", "ne"], F: [5.5, 0, "F(m, 0)", "se"] }, polys: [["D", "E", "F", { fill: "slope" }]], after: { ra: [["E", "D", "F"]] } },
    hint: "Two sides are horizontal/vertical (easy!). Watch out: a vertical side has an undefined slope.",
    steps: [
      R`**Side $\overline{DE}$** (horizontal): length $|m - 0| = m$; slope $\frac{n - n}{m - 0} = 0$; midpoint $\left(\frac{m}{2}, n\right)$.`,
      R`**Side $\overline{EF}$** (vertical): length $|0 - n| = n$; slope $\frac{0 - n}{m - m} = \frac{-n}{0}$ → **undefined**; midpoint $\left(m, \frac{n}{2}\right)$.`,
      R`**Side $\overline{DF}$:** length $\sqrt{(m - 0)^2 + (0 - n)^2} = \sqrt{m^2 + n^2}$; slope $\frac{0 - n}{m - 0} = -\frac{n}{m}$; midpoint $\left(\frac{m}{2}, \frac{n}{2}\right)$.`,
      R`**Right triangle?** $\overline{DE}$ is horizontal and $\overline{EF}$ is vertical, so they're perpendicular. Right angle at $E$. **Yes.**`,
      R`**Isosceles?** $DE = m$ and $EF = n$, and we're told $m \ne n$. The hypotenuse $\sqrt{m^2 + n^2}$ is longer than both. No two sides match. **No** (it's scalene).`,
    ],
    answer: R`$DE = m$ (slope 0), $EF = n$ (undefined slope), $DF = \sqrt{m^2 + n^2}$ (slope $-\tfrac{n}{m}$). Midpoints $\left(\tfrac{m}{2}, n\right), \left(m, \tfrac{n}{2}\right), \left(\tfrac{m}{2}, \tfrac{n}{2}\right)$. **Right triangle, not isosceles.**`,
    why: R`"Horizontal ⟂ vertical" is the one perpendicular pair you can't test with "multiply to $-1$" (undefined slope). Just say it: a horizontal line and a vertical line are perpendicular.` });

  add({ src: "hw", n: "11", group: "Unlabeled vertices (#11–12)", tools: ["dist"],
    title: "Find ON and MN",
    q: "Find the coordinates of any unlabeled vertices. Then find ON and MN. (Figure: O(0, 0), D(h, 0), M(2h, 0); N is k units above D, with a right angle at D.)",
    fig: { view: [-1, 7, -1, 5], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], D: [3, 0, "D(h, 0)", "s"], M: [6, 0, "M(2h, 0)", "se"], N: [3, 3.6, "N", "n", { after: "N(h, k)" }] }, polys: [["O", "M", "N", { fill: "dist" }]], segs: [["N", "D", { color: "ink" }]], ra: [["D", "M", "N"]], texts: [[3.25, 1.8, "k", { anchor: "start", color: "proof", weight: 700, size: 15 }]] },
    hint: "The right angle at D means N is straight up from D. So N has the same x-coordinate as D.",
    steps: [
      R`**Find N.** The right-angle mark at $D$ means $\overline{ND}$ is vertical, so $N$ has the same x-coordinate as $D$: $h$. The "$k$ units" label says $N$ is $k$ above the x-axis. So $N(h, k)$.`,
      R`**ON:** $$\begin{aligned}ON &= \sqrt{(h - 0)^2 + (k - 0)^2} \\ &= \sqrt{h^2 + k^2}\end{aligned}$$`,
      R`**MN:** $$\begin{aligned}MN &= \sqrt{(h - 2h)^2 + (k - 0)^2} \\ &= \sqrt{(-h)^2 + k^2} \\ &= \sqrt{h^2 + k^2}\end{aligned}$$`,
    ],
    answer: R`$N(h, k)$; $ON = \sqrt{h^2 + k^2}$ and $MN = \sqrt{h^2 + k^2}$.`,
    why: R`They came out equal, so $\triangle ONM$ is isosceles. That makes sense: $D$ is the midpoint of $\overline{OM}$ and $N$ is straight above it.`,
    trap: R`$(-h)^2 = h^2$, **not** $-h^2$. Squaring always makes it positive.` });

  add({ src: "hw", n: "12", group: "Unlabeled vertices (#11–12)", tools: ["dist"],
    title: "Find OT",
    q: "Find the coordinates of any unlabeled vertices. Then find OT. (Figure: O at the origin; U on the x-axis; R above U; S above R; T to the right of S, with O, R, T in a line. Right angles at U and S; tick marks show OU, UR, RS, and ST are all congruent; T is 2k units above the x-axis.)",
    fig: { view: [-1, 6, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], U: [2.2, 0, "U", "se", { after: "U(k, 0)" }], R: [2.2, 2.2, "R", "e", { after: "R(k, k)" }], S: [2.2, 4.4, "S", "nw", { after: "S(k, 2k)" }], T: [4.4, 4.4, "T", "ne", { after: "T(2k, 2k)" }] }, segs: [["O", "U", { ticks: 1 }], ["U", "R", { ticks: 1 }], ["R", "S", { ticks: 1 }], ["S", "T", { ticks: 1 }], ["O", "T", { color: "dist", width: 4 }]], ra: [["U", "O", "R"], ["S", "R", "T"]], texts: [[5.3, 2.2, "2k units", { color: "proof", weight: 700, size: 14 }]] },
    hint: "All four little segments are congruent (tick marks). U-to-S is 2k tall, and R is halfway, so each little segment is k.",
    steps: [
      R`**Use the tick marks.** $\overline{OU}, \overline{UR}, \overline{RS}, \overline{ST}$ are all congruent. $S$ is $2k$ above the x-axis, and $R$ splits $\overline{US}$ into two equal parts, so each part is $k$.`,
      R`**Label everything:** $U(k, 0)$ (since $OU = k$), $R(k, k)$, $S(k, 2k)$, and $T(k + k, 2k) = T(2k, 2k)$.`,
      R`**OT:** $$\begin{aligned}OT &= \sqrt{(2k - 0)^2 + (2k - 0)^2} \\ &= \sqrt{4k^2 + 4k^2} \\ &= \sqrt{8k^2}\end{aligned}$$`,
      R`**Simplify:** $\sqrt{8k^2} = \sqrt{4 \cdot 2 \cdot k^2} = 2k\sqrt{2}$.`,
    ],
    answer: R`$U(k, 0),\ R(k, k),\ S(k, 2k),\ T(2k, 2k)$; $OT = 2k\sqrt{2}$.`,
    why: R`Check that the picture makes sense: slope of $\overline{OR}$ is $\frac{k}{k} = 1$ and slope of $\overline{RT}$ is $\frac{2k - k}{2k - k} = 1$. Same slope, so $O$, $R$, $T$ really are on one line.`,
    trap: R`$(2k)^2 = 4k^2$. Square the 2 **and** the $k$.` });

  add({ src: "hw", n: "13", group: "Write a plan (#13–14)", tools: ["dist"],
    title: "Plan: △OPM and △ONM are isosceles",
    q: "Write a plan for the proof. Given: coordinates of vertices of △OPM and △ONM. Prove: △OPM and △ONM are isosceles triangles. (O(0, 0), P(3, 4), M(8, 4), N(5, 0))",
    fig: { view: [-1, 9, -1, 5], pts: { O: [0, 0, "O(0, 0)", "sw"], P: [3, 4, "P(3, 4)", "nw"], M: [8, 4, "M(8, 4)", "ne"], N: [5, 0, "N(5, 0)", "se"] }, polys: [["O", "P", "M", { fill: "dist" }], ["O", "N", "M", { fill: "mid" }]], after: { segs: [["O", "P", { ticks: 1 }], ["P", "M", { ticks: 1 }], ["O", "N", { ticks: 2 }], ["N", "M", { ticks: 2 }]] } },
    hint: "Isosceles = two congruent sides. Which formula measures sides?",
    steps: [
      R`**Goal check:** "isosceles" means two congruent sides, so the tool is the **Distance Formula**.`,
      R`**Plan for Proof:** Use the Distance Formula to find $OP$, $PM$, $ON$, and $NM$. Show that $OP = PM$, so $\overline{OP} \cong \overline{PM}$ and $\triangle OPM$ is isosceles. Show that $ON = NM$, so $\overline{ON} \cong \overline{NM}$ and $\triangle ONM$ is isosceles.`,
      R`**Make sure the plan works:** $OP = \sqrt{3^2 + 4^2} = 5$, $PM = |8 - 3| = 5$, $ON = |5 - 0| = 5$, $NM = \sqrt{(8-5)^2 + (4-0)^2} = 5$. ✔`,
    ],
    answer: R`Use the Distance Formula to show $OP = PM\ (= 5)$ and $ON = NM\ (= 5)$. By definition, a triangle with two congruent sides is isosceles, so both triangles are isosceles.`,
    why: R`A "plan" is the proof in sentence form: **which formula**, **on which segments**, and **what that lets you conclude**. Your book's Example 3 is the model.` });

  add({ src: "hw", n: "14", group: "Write a plan (#13–14)", tools: ["mid", "dist"],
    title: "Plan: △GHJ ≅ △GFO",
    q: "Write a plan for the proof. Given: G is the midpoint of HF. Prove: △GHJ ≅ △GFO. (H(1, 4), J(6, 4), F(5, 0), O(0, 0); segments HF and OJ cross at G.)",
    fig: { view: [-1, 7, -1, 5], pts: { O: [0, 0, "O(0, 0)", "sw"], H: [1, 4, "H(1, 4)", "nw"], J: [6, 4, "J(6, 4)", "ne"], F: [5, 0, "F(5, 0)", "se"], G: [3, 2, "G", "e", { after: "G(3, 2)" }] }, polys: [["G", "H", "J", { fill: "dist" }], ["G", "F", "O", { fill: "mid" }]], after: { segs: [["G", "H", { ticks: 1 }], ["G", "F", { ticks: 1 }], ["H", "J", { ticks: 2 }], ["F", "O", { ticks: 2 }], ["G", "J", { ticks: 3 }], ["G", "O", { ticks: 3 }]] } },
    hint: "First find G with the Midpoint Formula. Then compare the sides of the two triangles.",
    steps: [
      R`**Find G** with the Midpoint Formula: $G = \left(\frac{1 + 5}{2}, \frac{4 + 0}{2}\right) = (3, 2)$.`,
      R`**Plan for Proof:** Use the Distance Formula to find the side lengths of $\triangle GHJ$ and $\triangle GFO$. Then use the **SSS Congruence Theorem** to show $\triangle GHJ \cong \triangle GFO$.`,
      R`**Make sure the plan works:** $GH = \sqrt{(1-3)^2 + (4-2)^2} = \sqrt{8}$ and $GF = \sqrt{(5-3)^2 + (0-2)^2} = \sqrt{8}$; $HJ = |6 - 1| = 5$ and $FO = |5 - 0| = 5$; $GJ = \sqrt{(6-3)^2 + (4-2)^2} = \sqrt{13}$ and $GO = \sqrt{3^2 + 2^2} = \sqrt{13}$. ✔`,
    ],
    answer: R`Find $G(3, 2)$ with the Midpoint Formula. Use the Distance Formula to show $\overline{GH} \cong \overline{GF}$, $\overline{HJ} \cong \overline{FO}$, and $\overline{GJ} \cong \overline{GO}$. Then $\triangle GHJ \cong \triangle GFO$ by the SSS Congruence Theorem.`,
    why: R`**Another valid plan:** $G$ is also the midpoint of $\overline{OJ}$ (check: $\left(\frac{0+6}{2}, \frac{0+4}{2}\right) = (3, 2)$), so $\overline{GJ} \cong \overline{GO}$. $\angle HGJ \cong \angle FGO$ (vertical angles), and $\overline{GH} \cong \overline{GF}$ (midpoint). Then use **SAS**.` });

  add({ src: "hw", n: "15", group: "Coordinate proofs (#15–16)", tools: ["dist", "proof"],
    title: "Prove △DEC ≅ △BOC",
    q: "Write a coordinate proof. Given: coordinates of vertices of △DEC and △BOC. Prove: △DEC ≅ △BOC. (D(h, 2k), E(2h, 2k), C(h, k), B(h, 0), O(0, 0))",
    fig: { view: [-1, 7, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], B: [3, 0, "B(h, 0)", "se"], C: [3, 2.4, "C(h, k)", "e"], D: [3, 4.8, "D(h, 2k)", "nw"], E: [6, 4.8, "E(2h, 2k)", "ne"] }, polys: [["D", "E", "C", { fill: "dist" }], ["B", "O", "C", { fill: "mid" }]], after: { ra: [["D", "E", "C"], ["B", "O", "C"]], segs: [["D", "E", { ticks: 1 }], ["B", "O", { ticks: 1 }], ["D", "C", { ticks: 2 }], ["B", "C", { ticks: 2 }], ["E", "C", { ticks: 3 }], ["O", "C", { ticks: 3 }]] } },
    hint: "Find all 3 sides of each triangle. Two sides in each triangle are horizontal/vertical, so you can just subtract (like the book does: |h − 0| = h).",
    steps: [
      R`**Horizontal sides:** $DE = |2h - h| = h$ and $BO = |h - 0| = h$. So $\overline{DE} \cong \overline{BO}$.`,
      R`**Vertical sides:** $DC = |2k - k| = k$ and $BC = |k - 0| = k$. So $\overline{DC} \cong \overline{BC}$.`,
      R`**Slanted sides** (Distance Formula): $$\begin{aligned}EC &= \sqrt{(2h - h)^2 + (2k - k)^2} \\ &= \sqrt{h^2 + k^2}\end{aligned}$$ $$\begin{aligned}OC &= \sqrt{(h - 0)^2 + (k - 0)^2} \\ &= \sqrt{h^2 + k^2}\end{aligned}$$ So $\overline{EC} \cong \overline{OC}$.`,
      R`**Conclude:** all three pairs of sides are congruent, so $\triangle DEC \cong \triangle BOC$ by the **SSS Congruence Theorem**.`,
    ],
    answer: R`$DE = BO = h$, $DC = BC = k$, $EC = OC = \sqrt{h^2 + k^2}$, so $\triangle DEC \cong \triangle BOC$ by SSS.`,
    why: R`**Matching letters:** $\triangle DEC \cong \triangle BOC$ means $D \leftrightarrow B$, $E \leftrightarrow O$, $C \leftrightarrow C$. So compare $DE$ with $BO$, $DC$ with $BC$, $EC$ with $OC$. **Shortcut:** $\angle D$ and $\angle B$ are both right angles (horizontal meets vertical), so SAS works too.` });

  add({ src: "hw", n: "16", group: "Coordinate proofs (#15–16)", tools: ["mid", "dist", "proof"],
    title: "Prove DG ≅ EH",
    q: "Write a coordinate proof. Given: coordinates of vertices of △DEA; H is the midpoint of DA, G is the midpoint of EA. Prove: DG ≅ EH. (D(−2h, 0), E(2h, 0), A(0, 2k))",
    fig: { view: [-5, 5, -1, 5], numbers: false, pts: { D: [-4, 0, "D(−2h, 0)", "sw"], E: [4, 0, "E(2h, 0)", "se"], A: [0, 4, "A(0, 2k)", "ne"], H: [-2, 2, "H", "nw", { after: "H(−h, k)" }], G: [2, 2, "G", "ne", { after: "G(h, k)" }] }, polys: [["D", "E", "A", { fill: "proof", fillOpacity: 0.08 }]], segs: [["D", "G", { color: "dist", width: 4 }], ["E", "H", { color: "slope", width: 4 }]] },
    hint: "You can't measure DG until you know where G is. Midpoints first, then distances.",
    steps: [
      R`**Find H**, the midpoint of $\overline{DA}$: $$\begin{aligned}H &= \left(\frac{-2h + 0}{2}, \frac{0 + 2k}{2}\right) \\ &= (-h, k)\end{aligned}$$`,
      R`**Find G**, the midpoint of $\overline{EA}$: $$\begin{aligned}G &= \left(\frac{2h + 0}{2}, \frac{0 + 2k}{2}\right) \\ &= (h, k)\end{aligned}$$`,
      R`**DG:** $$\begin{aligned}DG &= \sqrt{\big(h - (-2h)\big)^2 + (k - 0)^2} \\ &= \sqrt{(3h)^2 + k^2} \\ &= \sqrt{9h^2 + k^2}\end{aligned}$$`,
      R`**EH:** $$\begin{aligned}EH &= \sqrt{(-h - 2h)^2 + (k - 0)^2} \\ &= \sqrt{(-3h)^2 + k^2} \\ &= \sqrt{9h^2 + k^2}\end{aligned}$$`,
      R`**Conclude:** $DG = EH$, so $\overline{DG} \cong \overline{EH}$ (definition of congruent segments).`,
    ],
    answer: R`$H(-h, k)$ and $G(h, k)$; $DG = EH = \sqrt{9h^2 + k^2}$, so $\overline{DG} \cong \overline{EH}$.`,
    why: R`**Why "2h" and "2k"?** Because you'll take midpoints. Halving $2h$ gives $h$, so there are no fractions. (Rule 4 from your notes: choose coordinates that make the computations simple.)`,
    trap: R`$h - (-2h) = 3h$ (minus a negative is plus), and $(-3h)^2 = 9h^2$ (positive).` });

  add({ src: "hw", n: "17", group: "Real life (#17–18)", tools: ["dist", "proof"],
    title: "Microscope metal: prove △ABC is isosceles",
    q: "A manufacturer cuts a piece of metal for a microscope. It can be represented by a triangle with A(0, 0), B(5, 12), and C(10, 0). One unit represents one millimeter. Prove that △ABC is isosceles.",
    fig: { view: [-1, 11, -1, 13], numStep: 2, pts: { A: [0, 0, "A(0, 0)", "sw"], B: [5, 12, "B(5, 12)", "n"], C: [10, 0, "C(10, 0)", "se"] }, polys: [["A", "B", "C", { fill: "dist" }]], after: { segs: [["A", "B", { ticks: 1 }], ["B", "C", { ticks: 1 }]] } },
    hint: "Find all three side lengths. Look for a famous right-triangle trio: 5, 12, 13.",
    steps: [
      R`$AB = \sqrt{(5 - 0)^2 + (12 - 0)^2} = \sqrt{25 + 144} = \sqrt{169} = 13$`,
      R`$BC = \sqrt{(10 - 5)^2 + (0 - 12)^2} = \sqrt{25 + 144} = \sqrt{169} = 13$`,
      R`$AC = |10 - 0| = 10$`,
      R`**Conclude:** $AB = BC = 13$ mm, so $\overline{AB} \cong \overline{BC}$. By definition, $\triangle ABC$ is isosceles.`,
    ],
    answer: R`$AB = BC = 13$ mm (and $AC = 10$ mm), so $\triangle ABC$ is isosceles.`,
    why: R`5-12-13 is a Pythagorean triple. Spotting triples (3-4-5, 5-12-13, 8-15-17, and doubles like 6-8-10) saves time.` });

  add({ src: "hw", n: "18", group: "Real life (#17–18)", tools: ["dist", "proof"],
    title: "Phone tripod: prove scalene, fix stability",
    q: "The front of a phone tripod is a triangle with A(0, 0), B(12, 16), and C(22, 0). One unit represents one inch. Prove that △ABC is a scalene triangle. Describe how to adjust point C to improve stability.",
    fig: { view: [-1, 25, -1, 18], numStep: 4, pts: { A: [0, 0, "A(0, 0)", "sw"], B: [12, 16, "B(12, 16)", "n"], C: [22, 0, "C(22, 0)", "s"], C2: [24, 0, "C′(24, 0)", "se", { color: "mid", afterOnly: true }] }, polys: [["A", "B", "C", { fill: "slope" }]], after: { segs: [["B", "C2", { color: "mid", dash: true, width: 2.5 }]] } },
    hint: "Scalene = no two sides equal. For stability, think about Example 5 (the plant stand): which way is it leaning?",
    steps: [
      R`$AB = \sqrt{(12 - 0)^2 + (16 - 0)^2} = \sqrt{144 + 256} = \sqrt{400} = 20$ in.`,
      R`$BC = \sqrt{(22 - 12)^2 + (0 - 16)^2} = \sqrt{100 + 256} = \sqrt{356} \approx 18.9$ in.`,
      R`$AC = |22 - 0| = 22$ in.`,
      R`**Conclude:** no two sides are congruent ($20$, $\approx 18.9$, $22$), so $\triangle ABC$ is scalene by definition.`,
      R`**Stability:** like the plant stand in Example 5, $AB$ is longer than $BC$, so the top isn't centered. The base runs from $x = 0$ to $x = 22$ (middle at 11), but $B$ is at $x = 12$, so it leans right. Move $C$ to $(24, 0)$: then $BC = \sqrt{(24-12)^2 + (0-16)^2} = \sqrt{400} = 20 = AB$, and $B$ sits right above the middle of the base.`,
    ],
    answer: R`$AB = 20$ in., $BC = \sqrt{356} \approx 18.9$ in., $AC = 22$ in., so it is scalene. Move $C$ to $(24, 0)$ to make $AB = BC$ (isosceles), which centers the top over the base.`,
    why: R`An isosceles triangle balances because its top vertex is directly above the midpoint of its base.` });

  add({ src: "hw", n: "19", group: "Reasoning (#19–24)", tools: ["slope", "dist"],
    title: "Is PQRS a rectangle?",
    q: "Your friend says that quadrilateral PQRS with vertices P(0, 2), Q(3, −4), R(1, −5), and S(−2, 1) is a rectangle. Is your friend correct? Explain.",
    fig: { view: [-4, 5, -7, 4], numStep: 2, pts: { P: [0, 2, "P(0, 2)", "ne"], Q: [3, -4, "Q(3, −4)", "e"], R: [1, -5, "R(1, −5)", "s"], S: [-2, 1, "S(−2, 1)", "w"] }, polys: [["P", "Q", "R", "S", { fill: "slope" }]], after: { ra: [["P", "S", "Q"], ["Q", "P", "R"], ["R", "Q", "S"], ["S", "R", "P"]] } },
    hint: "A rectangle has 4 right angles. Find all 4 slopes and check which pairs multiply to −1.",
    steps: [
      R`**Slopes:** $PQ$: $\frac{-4 - 2}{3 - 0} = \frac{-6}{3} = -2$. $QR$: $\frac{-5 - (-4)}{1 - 3} = \frac{-1}{-2} = \frac{1}{2}$. $RS$: $\frac{1 - (-5)}{-2 - 1} = \frac{6}{-3} = -2$. $SP$: $\frac{2 - 1}{0 - (-2)} = \frac{1}{2}$.`,
      R`**Opposite sides are parallel** (same slope): $\overline{PQ} \parallel \overline{RS}$ (both $-2$) and $\overline{QR} \parallel \overline{SP}$ (both $\frac{1}{2}$).`,
      R`**Neighboring sides are perpendicular:** $(-2)\left(\frac{1}{2}\right) = -1$. So every corner is a right angle.`,
      R`**Bonus check:** the diagonals are equal: $PR = \sqrt{1^2 + (-7)^2} = \sqrt{50}$ and $QS = \sqrt{(-5)^2 + 5^2} = \sqrt{50}$.`,
    ],
    answer: R`**Yes, your friend is correct.** Opposite sides have equal slopes (parallel), and adjacent slopes $-2$ and $\frac{1}{2}$ multiply to $-1$ (perpendicular), so $PQRS$ has four right angles. It's a rectangle.`,
    why: R`It doesn't look like a "normal" rectangle because it's tilted. Slopes don't care about tilt.` });

  add({ src: "hw", n: "20", group: "Reasoning (#19–24)", tools: ["mid", "slope", "dist", "proof"],
    title: "Thought provoking: a theorem that's easier with coordinates",
    q: "Choose one of the theorems you have encountered that is easier to prove with a coordinate proof than with another type of proof. Explain. Then write a coordinate proof.",
    fig: { view: [-1, 9, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], B: [8, 0, "B(2c, 0)", "se"], A: [3, 5, "A(2a, 2b)", "n"], Mp: [1.5, 2.5, "M", "w", { color: "mid", solid: true, after: "M(a, b)" }], Np: [5.5, 2.5, "N", "e", { color: "mid", solid: true, after: "N(a + c, b)" }] }, polys: [["O", "B", "A", { fill: "proof", fillOpacity: 0.08 }]], segs: [["Mp", "Np", { color: "mid", width: 4 }]] },
    hint: "Pick something about midpoints, parallel lines, or lengths. Those are exactly what the three formulas measure.",
    steps: [
      R`**This one is open-ended.** Here's a strong sample. **Theorem:** the segment joining the midpoints of two sides of a triangle is parallel to the third side and half as long. (If your class hasn't met this theorem yet, #24(a) works the same way.)`,
      R`**Why coordinates are easier:** a regular proof needs extra constructions. With coordinates, the Midpoint, Slope, and Distance Formulas do all the work.`,
      R`**Place it:** $O(0, 0)$, $B(2c, 0)$, $A(2a, 2b)$. (Using $2a$, $2b$, $2c$ avoids fractions.) Midpoints: $M = \left(\frac{0 + 2a}{2}, \frac{0 + 2b}{2}\right) = (a, b)$ and $N = \left(\frac{2a + 2c}{2}, \frac{2b + 0}{2}\right) = (a + c, b)$.`,
      R`**Parallel:** slope of $\overline{MN} = \frac{b - b}{(a + c) - a} = 0$, and slope of $\overline{OB} = \frac{0 - 0}{2c - 0} = 0$. Equal slopes, so $\overline{MN} \parallel \overline{OB}$.`,
      R`**Half as long:** $MN = |(a + c) - a| = c$ and $OB = |2c - 0| = 2c$. So $MN = \frac{1}{2}OB$. ∎`,
    ],
    answer: R`Sample: the midsegment of a triangle is parallel to the third side (both slopes 0) and half its length ($c$ vs. $2c$).`,
    why: R`Any theorem works if you explain why coordinates help. Look for claims about **lengths, midpoints, parallel, or perpendicular**, since those are exactly what your three formulas measure.` });

  add({ src: "hw", n: "21", group: "Reasoning (#19–24)", tools: ["mid"],
    title: "Segment whose midpoint is the origin",
    q: "Write an algebraic expression for the coordinates of each endpoint of a line segment whose midpoint is the origin.",
    fig: { view: [-5, 5, -4, 4], numbers: false, pts: { P: [3, 2, "P(?, ?)", "ne", { after: "P(a, b)" }], Q: [-3, -2, "Q(?, ?)", "sw", { after: "Q(−a, −b)" }], O: [0, 0, "midpoint (0, 0)", "se", { color: "mid", solid: true }] }, segs: [["P", "Q", { color: "mid", width: 4 }]] },
    hint: "The midpoint is the average. What two numbers average to 0?",
    steps: [
      R`**The midpoint is the average** of the endpoints. For the averages to be $0$, the coordinates must be opposites.`,
      R`**So use** $(a, b)$ and $(-a, -b)$.`,
      R`**Check:** $\left(\frac{a + (-a)}{2}, \frac{b + (-b)}{2}\right) = \left(\frac{0}{2}, \frac{0}{2}\right) = (0, 0)$. ✔`,
    ],
    answer: R`$(a, b)$ and $(-a, -b)$`,
    why: R`This is why symmetric placements like $D(-2h, 0)$ and $E(2h, 0)$ in #16 are so handy: the midpoint is the origin.` });

  add({ src: "hw", n: "22", group: "Reasoning (#19–24)", tools: ["slope"],
    title: "Why are the square's diagonals perpendicular?",
    q: "Without performing any calculations, how do you know that the diagonals of square TUVW are perpendicular to each other? (T(0, 2), U(2, 0), V(0, −2), W(−2, 0))",
    fig: { view: [-4, 4, -3, 3], pts: { T: [0, 2, "T(0, 2)", "ne"], U: [2, 0, "U(2, 0)", "se"], V: [0, -2, "V(0, −2)", "se"], W: [-2, 0, "W(−2, 0)", "sw"] }, polys: [["T", "U", "V", "W", { fill: "slope" }]], segs: [["T", "V", { color: "dist", width: 4 }], ["W", "U", { color: "mid", width: 4 }]] },
    hint: "Where do the diagonals lie? Look at which coordinate is 0 for each diagonal.",
    steps: [
      R`**Diagonal $\overline{TV}$:** both endpoints have $x = 0$, so it lies on the **y-axis**.`,
      R`**Diagonal $\overline{WU}$:** both endpoints have $y = 0$, so it lies on the **x-axis**.`,
      R`**The axes are perpendicular,** so the diagonals are perpendicular.`,
    ],
    answer: R`The diagonals lie on the x-axis and y-axis, and the axes are perpendicular to each other.`,
    why: R`This is the payoff of smart placement. Put the figure so its important segments land **on the axes**, and some facts become obvious.` });

  add({ src: "hw", n: "23", group: "Reasoning (#19–24)", tools: ["place", "dist", "proof"],
    title: "Rectangle diagonals are congruent",
    q: "A rectangle has a length of ℓ inches and width of w inches. Represent this rectangle in the coordinate plane. Show that the diagonals of the rectangle are congruent.",
    fig: { view: [-1, 7, -1, 5], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [5.5, 0, "A(ℓ, 0)", "se"], B: [5.5, 3.5, "B(ℓ, w)", "ne"], C: [0, 3.5, "C(0, w)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], segs: [["O", "B", { color: "dist", width: 4 }], ["A", "C", { color: "slope", width: 4 }]], ra: [["O", "A", "C"]] },
    hint: "Corner at the origin, sides on the axes (exactly like Example 1(a) with h and k). Then use the Distance Formula on both diagonals.",
    steps: [
      R`**Place it:** $O(0, 0)$, $A(\ell, 0)$, $B(\ell, w)$, $C(0, w)$.`,
      R`**Diagonal $\overline{OB}$:** $$\begin{aligned}OB &= \sqrt{(\ell - 0)^2 + (w - 0)^2} \\ &= \sqrt{\ell^2 + w^2}\end{aligned}$$`,
      R`**Diagonal $\overline{AC}$:** $$\begin{aligned}AC &= \sqrt{(0 - \ell)^2 + (w - 0)^2} \\ &= \sqrt{\ell^2 + w^2}\end{aligned}$$`,
      R`**Conclude:** $OB = AC$, so $\overline{OB} \cong \overline{AC}$.`,
    ],
    answer: R`With $O(0,0), A(\ell, 0), B(\ell, w), C(0, w)$: $OB = AC = \sqrt{\ell^2 + w^2}$, so the diagonals are congruent.`,
    why: R`Because $\ell$ and $w$ are variables, this proves it for **every** rectangle, not just one example.`,
    trap: R`$(0 - \ell)^2 = \ell^2$. The negative disappears when you square.` });

  add({ src: "hw", n: "24", group: "Reasoning (#19–24)", tools: ["mid", "dist", "proof"],
    title: "Two coordinate proofs (a) and (b)",
    q: "Write a coordinate proof for each statement. (a) The midpoint of the hypotenuse of a right triangle is the same distance from each vertex of the triangle. (b) Any two congruent right isosceles triangles can be combined to form a single isosceles triangle.",
    fig: { view: [-1, 7, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [6, 0, "A(2a, 0)", "se"], B: [0, 5, "B(0, 2b)", "ne"], Mm: [3, 2.5, "M", "ne", { color: "mid", solid: true, after: "M(a, b)" }] }, polys: [["O", "A", "B", { fill: "dist", fillOpacity: 0.08 }]], ra: [["O", "A", "B"]], after: { segs: [["Mm", "O", { color: "mid", dash: true, ticks: 1 }], ["Mm", "A", { color: "mid", dash: true, ticks: 1 }], ["Mm", "B", { color: "mid", dash: true, ticks: 1 }]] } },
    hint: "(a) Use 2a and 2b so the midpoint is clean. (b) Place one triangle, then reflect it across the y-axis.",
    steps: [
      R`**(a) Place it:** right angle at $O(0, 0)$, $A(2a, 0)$, $B(0, 2b)$. Midpoint of hypotenuse $\overline{AB}$: $M = \left(\frac{2a + 0}{2}, \frac{0 + 2b}{2}\right) = (a, b)$.`,
      R`**(a) Distances:** $MO = \sqrt{a^2 + b^2}$; $MA = \sqrt{(2a - a)^2 + (0 - b)^2} = \sqrt{a^2 + b^2}$; $MB = \sqrt{(0 - a)^2 + (2b - b)^2} = \sqrt{a^2 + b^2}$. All three are equal. ∎`,
      R`**(b) Place them:** $\triangle BOA$ with $B(0, a)$, $O(0, 0)$, $A(a, 0)$, and its mirror image $\triangle BOC$ with $C(-a, 0)$. Each has legs $a$ and a right angle at $O$. They're congruent by SSS ($OA = OC = a$, $\overline{OB}$ is shared, $AB = CB = a\sqrt{2}$).`,
      R`**(b) Combine them:** $C$, $O$, and $A$ all lie on the x-axis, so together they form one triangle, $\triangle CAB$. $BA = \sqrt{(a - 0)^2 + (0 - a)^2} = a\sqrt{2}$ and $BC = \sqrt{(-a - 0)^2 + (0 - a)^2} = a\sqrt{2}$. Since $BA = BC$, $\triangle CAB$ is isosceles. ∎`,
    ],
    answer: R`(a) $M(a, b)$ is $\sqrt{a^2 + b^2}$ from all three vertices. (b) Together the triangles form $\triangle CAB$ with $BA = BC = a\sqrt{2}$, which is isosceles.`,
    why: R`In (b), the big triangle is even a **right** isosceles triangle: the slopes of $\overline{BA}$ and $\overline{BC}$ are $-1$ and $1$, and their product is $-1$.` });

  add({ src: "hw", n: "25", group: "Review & Refresh (#25–33)", tools: ["algebra"],
    title: "Solve 6x + 13 = −5 (justify each step)",
    q: "Solve the equation. Justify each step. 6x + 13 = −5",
    table: [["6x + 13 = −5", "Given"], ["6x = −18", "Subtraction Property of Equality (subtract 13 from each side)"], ["x = −3", "Division Property of Equality (divide each side by 6)"]],
    hint: "Undo the +13 first, then undo the ×6. Each 'undo' has a property name.",
    steps: [
      R`$6x + 13 = -5$ **Given** (write the equation)`,
      R`$6x = -18$ **Subtraction Property of Equality** (subtract 13 from each side)`,
      R`$x = -3$ **Division Property of Equality** (divide each side by 6)`,
      R`**Check:** $6(-3) + 13 = -18 + 13 = -5$ ✔`,
    ],
    answer: R`$x = -3$`,
    why: R`Whatever you do to one side, you do to the other. That's what the "Properties of Equality" mean.` });

  add({ src: "hw", n: "26", group: "Review & Refresh (#25–33)", tools: ["algebra"],
    title: "Solve 3(x − 1) = −(x + 10) (justify each step)",
    q: "Solve the equation. Justify each step. 3(x − 1) = −(x + 10)",
    table: [["3(x − 1) = −(x + 10)", "Given"], ["3x − 3 = −x − 10", "Distributive Property"], ["4x − 3 = −10", "Addition Property of Equality (add x to each side)"], ["4x = −7", "Addition Property of Equality (add 3 to each side)"], ["x = −7/4", "Division Property of Equality (divide each side by 4)"]],
    hint: "Distribute first. The minus sign in front of (x + 10) hits BOTH terms.",
    steps: [
      R`$3(x - 1) = -(x + 10)$ **Given**`,
      R`$3x - 3 = -x - 10$ **Distributive Property**`,
      R`$4x - 3 = -10$ **Addition Property of Equality** (add $x$ to each side)`,
      R`$4x = -7$ **Addition Property of Equality** (add 3 to each side)`,
      R`$x = -\frac{7}{4}$ **Division Property of Equality** (divide each side by 4)`,
      R`**Check:** left $3\left(-\frac{7}{4} - 1\right) = 3\left(-\frac{11}{4}\right) = -\frac{33}{4}$; right $-\left(-\frac{7}{4} + 10\right) = -\frac{33}{4}$ ✔`,
    ],
    answer: R`$x = -\frac{7}{4}$ (or $-1.75$)`,
    trap: R`$-(x + 10) = -x - 10$, not $-x + 10$. The negative distributes to both terms.` });

  add({ src: "hw", n: "27", group: "Review & Refresh (#25–33)", tools: ["algebra"],
    title: "Factor 14a² + 23a + 3",
    q: "Factor the polynomial 14a² + 23a + 3.",
    hint: "Multiply 14 × 3 = 42. Which two factors of 42 add to 23?",
    steps: [
      R`**Multiply the outside numbers:** $14 \cdot 3 = 42$. Find factors of 42 that add to 23: $21 + 2 = 23$. ✔`,
      R`**Split the middle term:** $14a^2 + 21a + 2a + 3$.`,
      R`**Group and factor:** $7a(2a + 3) + 1(2a + 3) = (7a + 1)(2a + 3)$.`,
      R`**Check by FOIL:** $(7a + 1)(2a + 3) = 14a^2 + 21a + 2a + 3 = 14a^2 + 23a + 3$ ✔`,
    ],
    answer: R`$(7a + 1)(2a + 3)$` });

  add({ src: "hw", n: "28", group: "Review & Refresh (#25–33)", tools: ["proof"],
    title: "Explain how to prove ∠J ≅ ∠L",
    q: "Explain how to prove that ∠J ≅ ∠L. (In △JKL, JK ≅ LK, and KM ⊥ JL at M.)",
    fig: { view: [-1, 9, -1, 5], numbers: false, grid: false, pts: { J: [0, 0, "J", "sw"], L: [8, 0, "L", "se"], K: [4, 4, "K", "n"], Mm: [4, 0, "M", "s"] }, polys: [["J", "K", "L", { fill: "proof", fillOpacity: 0.08 }]], segs: [["J", "K", { ticks: 1 }], ["K", "L", { ticks: 1 }], ["K", "Mm"]], ra: [["Mm", "L", "K"]] },
    hint: "Two right triangles, KMJ and KML. What do they share? What's given about their hypotenuses?",
    steps: [
      R`**Right triangles:** $\overline{KM} \perp \overline{JL}$, so $\angle KMJ$ and $\angle KML$ are right angles. That makes $\triangle KMJ$ and $\triangle KML$ right triangles.`,
      R`**Hypotenuses:** $\overline{JK} \cong \overline{LK}$ (given by the tick marks).`,
      R`**Legs:** $\overline{KM} \cong \overline{KM}$ (Reflexive Property of Segment Congruence).`,
      R`**So** $\triangle KMJ \cong \triangle KML$ by the **HL Congruence Theorem**, and $\angle J \cong \angle L$ because corresponding parts of congruent triangles are congruent.`,
    ],
    answer: R`Show $\triangle KMJ \cong \triangle KML$ by HL (hypotenuses $\overline{JK} \cong \overline{LK}$, shared leg $\overline{KM}$), then corresponding parts are congruent, so $\angle J \cong \angle L$.`,
    why: R`**Faster way:** $\overline{JK} \cong \overline{LK}$ makes $\triangle JKL$ isosceles, so $\angle J \cong \angle L$ by the **Base Angles Theorem**.` });

  add({ src: "hw", n: "29", group: "Review & Refresh (#25–33)", tools: ["proof"],
    title: "Enough info to prove △DEF ≅ △JKL?",
    q: "Decide whether enough information is given to prove that △DEF and △JKL are congruent. If so, state the theorem you can use. (Marked: ∠D ≅ ∠J and ∠E ≅ ∠K. No sides are marked.)",
    fig: { view: [-1, 11, -1, 4], numbers: false, grid: false, axes: false, pts: { D: [0, 0.6, "D", "w"], E: [1.2, 3, "E", "n"], F: [4, 0, "F", "se"], J: [5.6, 0.6, "J", "w"], K: [6.8, 3, "K", "n"], L: [10, 0, "L", "se"] }, polys: [["D", "E", "F", { fill: "slope", fillOpacity: 0.08 }], ["J", "K", "L", { fill: "slope", fillOpacity: 0.08 }]], arcs: [["D", "E", "F", { n: 1 }], ["E", "D", "F", { n: 2 }], ["J", "K", "L", { n: 1 }], ["K", "J", "L", { n: 2 }]] },
    hint: "Count what's marked. Are any sides marked congruent?",
    steps: [
      R`**What's marked:** $\angle D \cong \angle J$ (one arc) and $\angle E \cong \angle K$ (two arcs). **No sides are marked.**`,
      R`**Angles alone can't prove congruence.** Two triangles can have the same angles but be different sizes (one a blown-up copy of the other). AAA is **not** a congruence theorem.`,
      R`**To use ASA or AAS,** you'd need one pair of congruent sides too.`,
    ],
    answer: R`**No.** Only two pairs of angles are congruent. You need at least one pair of corresponding congruent sides (for ASA or AAS).`,
    why: R`Congruence theorems: **SSS, SAS, ASA, AAS, HL**. Every one includes at least one side.` });

  add({ src: "hw", n: "30", group: "Review & Refresh (#25–33)", tools: ["proof"],
    title: "Prove △VWZ ≅ △ZXV",
    q: "Write a proof. Given: XY ≅ ZY, WY ≅ VY, VW ≅ ZX. Prove: △VWZ ≅ △ZXV. (Diagonals WZ and XV cross at Y.)",
    fig: { view: [-1, 11, -1, 5], numbers: false, grid: false, axes: false, pts: { W: [0, 4, "W", "nw"], X: [10, 4, "X", "ne"], V: [0, 0, "V", "sw"], Z: [10, 0, "Z", "se"], Y: [5, 2, "Y", "n"] }, segs: [["W", "V", { ticks: 3 }], ["X", "Z", { ticks: 3 }], ["W", "Y", { ticks: 2 }], ["V", "Y", { ticks: 2 }], ["Y", "X", { ticks: 1 }], ["Y", "Z", { ticks: 1 }], ["V", "Z"]] },
    table: [["1. XY ≅ ZY, WY ≅ VY, VW ≅ ZX", "1. Given"], ["2. XY = ZY, WY = VY", "2. Definition of congruent segments"], ["3. WY + ZY = VY + XY", "3. Addition Property of Equality"], ["4. WY + YZ = WZ, VY + YX = VX", "4. Segment Addition Postulate"], ["5. WZ = VX", "5. Substitution Property of Equality"], ["6. WZ ≅ VX", "6. Definition of congruent segments"], ["7. VZ ≅ ZV", "7. Reflexive Property of Segment Congruence"], ["8. △VWZ ≅ △ZXV", "8. SSS Congruence Theorem"]],
    hint: "SSS needs three pairs of sides. You're given one pair (VW, ZX). The bottom side VZ is shared. The third pair is the long diagonals, built from the little pieces.",
    steps: [
      R`**Match the letters:** $\triangle VWZ \cong \triangle ZXV$ pairs $V \leftrightarrow Z$, $W \leftrightarrow X$, $Z \leftrightarrow V$. You need $\overline{VW} \cong \overline{ZX}$ (given), $\overline{WZ} \cong \overline{XV}$, and $\overline{ZV} \cong \overline{VZ}$.`,
      R`**Build the long diagonals** from the little pieces: $WY = VY$ and $ZY = XY$. Add them: $WY + YZ = VY + YX$, so $WZ = VX$ (Segment Addition Postulate).`,
      R`**Shared side:** $\overline{VZ} \cong \overline{ZV}$ (Reflexive Property).`,
      R`**Conclude with SSS.** The two-column proof is in the table below.`,
    ],
    answer: R`$\overline{VW} \cong \overline{ZX}$ (given), $\overline{WZ} \cong \overline{XV}$ (segment addition), and $\overline{VZ} \cong \overline{ZV}$ (reflexive), so $\triangle VWZ \cong \triangle ZXV$ by SSS.` });

  add({ src: "hw", n: "31", group: "Review & Refresh (#25–33)", tools: ["place", "dist"],
    title: "Square with side m: placement for the diagonal",
    q: "Place a square with a side length of m units in a coordinate plane in a convenient way for finding the length of the diagonal. Assign coordinates to each vertex.",
    fig: { view: [-1, 6, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], A: [4, 0, "A(m, 0)", "se"], B: [4, 4, "B(m, m)", "ne"], C: [0, 4, "C(0, m)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], segs: [["O", "B", { color: "dist", width: 4 }]], ra: [["O", "A", "C"]] },
    hint: "Exactly like #8, with m instead of n.",
    steps: [
      R`**Place it:** $O(0, 0)$, $A(m, 0)$, $B(m, m)$, $C(0, m)$.`,
      R`**Diagonal:** $OB = \sqrt{(m - 0)^2 + (m - 0)^2} = \sqrt{2m^2} = m\sqrt{2}$.`,
    ],
    answer: R`$O(0, 0),\ A(m, 0),\ B(m, m),\ C(0, m)$; the diagonal is $m\sqrt{2}$.` });

  add({ src: "hw", n: "32", group: "Review & Refresh (#25–33)", tools: ["algebra"],
    title: "Find x: (2x + 9)° and (3x − 4)°",
    q: "Find the value of x. (Two lines cross. The angles (2x + 9)° and (3x − 4)° are opposite each other.)",
    fig: { view: [-5, 5, -3, 3], numbers: false, grid: false, axes: false, pts: { A1: [-4.5, 2.4, " ", "n", { hidden: true }], A2: [4.5, -2.4, " ", "n", { hidden: true }], B1: [-4.5, -0.9, " ", "n", { hidden: true }], B2: [4.5, 0.9, " ", "n", { hidden: true }] }, segs: [["A1", "A2", { width: 3 }], ["B1", "B2", { width: 3 }]], texts: [[-2.6, 0.4, "(2x + 9)°", { color: "dist", weight: 700, size: 15 }], [2.6, -0.65, "(3x − 4)°", { color: "dist", weight: 700, size: 15 }]] },
    hint: "Opposite angles at an X are called vertical angles. What's true about vertical angles?",
    steps: [
      R`**The angles are vertical angles** (opposite each other where two lines cross), so they're congruent (Vertical Angles Congruence Theorem).`,
      R`**Set them equal:** $2x + 9 = 3x - 4$.`,
      R`**Solve:** subtract $2x$: $9 = x - 4$. Add 4: $x = 13$.`,
      R`**Check:** $2(13) + 9 = 35$ and $3(13) - 4 = 35$. ✔`,
    ],
    answer: R`$x = 13$ (each angle is $35^\circ$)`,
    trap: R`Don't add them to $180$. That's for a **linear pair** (angles side by side on a line). These are across from each other.` });

  add({ src: "hw", n: "33", group: "Review & Refresh (#25–33)", tools: ["algebra"],
    title: "Find x: parallel lines, 4x° and 136°",
    q: "Find the value of x. (Two parallel lines, marked with arrows, are cut by a transversal. The 136° angle and the 4x° angle are both between the parallel lines, on opposite sides of the transversal.)",
    fig: { view: [-5, 5, -3, 3], numbers: false, grid: false, axes: false, pts: { P1: [-4.6, 1.2, " ", "n", { hidden: true }], P2: [4.6, 1.2, " ", "n", { hidden: true }], Q1: [-4.6, -1.2, " ", "n", { hidden: true }], Q2: [4.6, -1.2, " ", "n", { hidden: true }], T1: [-2.4, -2.8, " ", "n", { hidden: true }], T2: [2.4, 2.8, " ", "n", { hidden: true }] }, segs: [["P1", "P2", { width: 3 }], ["Q1", "Q2", { width: 3 }], ["T1", "T2", { width: 3, color: "slope" }]], texts: [[1.75, 0.55, "4x°", { color: "dist", weight: 700, size: 15 }], [-1.85, -0.75, "136°", { color: "dist", weight: 700, size: 15 }], [3.6, 1.1, "▶", { size: 13 }], [3.6, -1.3, "▶", { size: 13 }]] },
    hint: "Both angles are 'inside' the parallel lines, on opposite sides of the transversal. What are those called?",
    steps: [
      R`**Name the pair:** both angles are between the parallel lines (interior) and on opposite sides of the transversal (alternate). They're **alternate interior angles**.`,
      R`**The lines are parallel** (arrows), so alternate interior angles are congruent (Alternate Interior Angles Theorem): $4x = 136$.`,
      R`**Solve:** $x = \frac{136}{4} = 34$.`,
    ],
    answer: R`$x = 34$`,
    why: R`Both angles look obtuse (wider than a right angle), which is a good sign they're equal. If one were acute and one obtuse, they'd add to $180^\circ$ instead.` });

  /* ===================================================== BOOK EXAMPLES pp. 273–276 ===================================================== */

  add({ src: "book", n: "Explore It", group: "Lesson pages 273–276", tools: ["dist"],
    title: "Explore It (p. 273): C on the y-axis",
    q: "Draw AB with A(−3, 0) and B(3, 0). Draw △ABC so that C lies on the y-axis. (b) Classify △ABC by its sides. (c) Repeat with C at different points on the y-axis. What do you notice? (d) How can you prove that if C lies on the y-axis, then △ABC is isosceles? (e) What coordinates of C make △ABC equilateral?",
    interactive: "explore",
    hint: "Any point on the y-axis looks like (0, c). Its x-coordinate is always 0.",
    steps: [
      R`**(b)** With $C$ on the y-axis, $AC = BC$, so $\triangle ABC$ is **isosceles**.`,
      R`**(c)** No matter where $C$ is on the y-axis, it's always isosceles. (Except $C = (0, 0)$: then there's no triangle, just a segment.)`,
      R`**(d)** Let $C = (0, c)$ (any point on the y-axis has $x = 0$). Then $$\begin{aligned}AC &= \sqrt{(0 - (-3))^2 + (c - 0)^2} \\ &= \sqrt{9 + c^2}\end{aligned}$$ $$BC = \sqrt{(0 - 3)^2 + (c - 0)^2} = \sqrt{9 + c^2}$$ $AC = BC$ for every $c$, so the triangle is always isosceles.`,
      R`**(e)** Equilateral means all sides equal $AB = 6$. So $\sqrt{9 + c^2} = 6 \Rightarrow 9 + c^2 = 36 \Rightarrow c^2 = 27 \Rightarrow c = \pm\sqrt{27} = \pm 3\sqrt{3}$.`,
    ],
    answer: R`Always isosceles because $AC = BC = \sqrt{9 + c^2}$. Equilateral when $C = (0, 3\sqrt{3})$ or $(0, -3\sqrt{3})$, about $(0, \pm 5.2)$.`,
    why: R`**Math Practice question:** "How can you write coordinates that represent any point on the y-axis?" Answer: $(0, c)$. Using a letter is what turns one example into a proof for **all** cases.` });

  add({ src: "book", n: "Ex 1", group: "Lesson pages 273–276", tools: ["place"],
    title: "Example 1 (p. 274): place a rectangle and a triangle",
    q: "Place each figure in a coordinate plane in a way that is convenient for finding side lengths. Assign coordinates to each vertex. (a) a rectangle (b) a triangle",
    figs: [{ view: [-1, 7, -1, 5], numbers: false, pts: { O: [0, 0, "(0, 0)", "sw"], A: [5, 0, "(h, 0)", "se"], B: [5, 3.5, "(h, k)", "ne"], C: [0, 3.5, "(0, k)", "nw"] }, polys: [["O", "A", "B", "C", { fill: "mid" }]], ra: [["O", "A", "C"]] },
           { view: [-1, 7, -1, 5], numbers: false, pts: { O: [0, 0, "(0, 0)", "sw"], D: [5.5, 0, "(d, 0)", "se"], F: [2.6, 3.8, "(f, g)", "n"] }, polys: [["O", "D", "F", { fill: "dist" }]] }],
    hint: "One vertex at the origin, sides on the axes.",
    steps: [
      R`**(a) Rectangle:** let $h$ be the length and $k$ the width. Use $(0, 0)$, $(h, 0)$, $(h, k)$, $(0, k)$.`,
      R`**(b) Triangle:** one vertex at the origin, one side on the x-axis: $(0, 0)$ and $(d, 0)$. The third vertex can be anywhere, so it needs two more letters: $(f, g)$. That's **three different variables**.`,
    ],
    answer: R`Rectangle $(0,0), (h,0), (h,k), (0,k)$. Triangle $(0,0), (d,0), (f,g)$.`,
    why: R`It's easy to find the lengths of horizontal and vertical segments, and distances from $(0, 0)$. So put a vertex at the origin and sides on the axes.` });

  add({ src: "book", n: "Ex 2", group: "Lesson pages 273–276", tools: ["place", "dist", "mid"],
    title: "Example 2 (p. 274): isosceles right triangle",
    q: "Place an isosceles right triangle in a coordinate plane. Then find the length of the hypotenuse and the coordinates of its midpoint M.",
    fig: { view: [-1, 6, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], Q: [4.5, 0, "Q(k, 0)", "se"], P: [0, 4.5, "P(0, k)", "ne"], Mm: [2.25, 2.25, "M", "ne", { color: "mid", solid: true, after: "M(k/2, k/2)" }] }, polys: [["O", "Q", "P", { fill: "slope" }]], ra: [["O", "Q", "P"]], after: { segs: [["P", "Mm", { ticks: 1 }], ["Mm", "Q", { ticks: 1 }]] } },
    hint: "Right angle at the origin, both legs length k.",
    steps: [
      R`**Place it:** right angle at $O(0, 0)$, legs of length $k$: $P(0, k)$ and $Q(k, 0)$.`,
      R`**Hypotenuse:** $$\begin{aligned}PQ &= \sqrt{(k - 0)^2 + (0 - k)^2} \\ &= \sqrt{k^2 + (-k)^2} \\ &= \sqrt{k^2 + k^2} \\ &= \sqrt{2k^2} \\ &= k\sqrt{2}\end{aligned}$$`,
      R`**Midpoint:** $$\begin{aligned}M &= \left(\frac{0 + k}{2}, \frac{k + 0}{2}\right) \\ &= \left(\frac{k}{2}, \frac{k}{2}\right)\end{aligned}$$`,
      R`**Math Practice (other placement):** put the hypotenuse on the x-axis, $A(-k, 0)$ and $B(k, 0)$, with $C(0, k)$ on the y-axis. Then $AC = BC = k\sqrt{2}$, the hypotenuse $AB = 2k$, and the midpoint of the hypotenuse is the origin, $(0, 0)$.`,
    ],
    answer: R`$PQ = k\sqrt{2}$ and $M\left(\frac{k}{2}, \frac{k}{2}\right)$.` });

  add({ src: "book", n: "Ex 3", group: "Lesson pages 273–276", tools: ["dist", "proof"],
    title: "Example 3 (p. 275): plan that SO bisects ∠PSR",
    q: "Write a plan to prove that ray SO bisects ∠PSR. Given: coordinates of vertices of △POS and △ROS (S(0, 4), P(−3, 0), R(3, 0), O(0, 0)).",
    fig: { view: [-4, 4, -1, 5], pts: { S: [0, 4, "S(0, 4)", "ne"], P: [-3, 0, "P(−3, 0)", "sw"], R: [3, 0, "R(3, 0)", "se"], O: [0, 0, "O(0, 0)", "s"] }, polys: [["P", "O", "S", { fill: "dist" }], ["R", "O", "S", { fill: "mid" }]], after: { arcs: [["S", "P", "O", { n: 1, r: 24 }], ["S", "O", "R", { n: 1, r: 28 }]] } },
    hint: "If the two triangles are congruent, their angles at S match.",
    steps: [
      R`**Plan for Proof:** Use the Distance Formula to find the side lengths of $\triangle POS$ and $\triangle ROS$. Then use the SSS Congruence Theorem to show $\triangle POS \cong \triangle ROS$. Finally, corresponding parts of congruent triangles are congruent, so $\angle PSO \cong \angle RSO$, which means $\overrightarrow{SO}$ bisects $\angle PSR$.`,
      R`**The numbers:** $SP = \sqrt{3^2 + 4^2} = 5$ and $SR = 5$; $PO = 3$ and $RO = 3$; $\overline{SO}$ is shared.`,
      R`**General version (p. 275):** use $S(0, k)$, $P(-h, 0)$, $R(h, 0)$. Then $SP = SR = \sqrt{h^2 + k^2}$ and $PO = RO = h$, so it works for **any** triangle that fits this pattern.`,
    ],
    answer: R`SSS with $SP = SR = 5$, $PO = RO = 3$, shared $\overline{SO}$. Then $\angle PSO \cong \angle RSO$ (corresponding parts), so $\overrightarrow{SO}$ bisects $\angle PSR$.` });

  add({ src: "book", n: "SA 1–3", group: "Lesson pages 273–276", tools: ["place", "dist", "mid"],
    title: "Self-Assessment 1–3 (p. 275)",
    q: "(1) Show another way to place the rectangle in Example 1(a) that is convenient for finding side lengths. (2) A square has vertices (0, 0), (m, 0), and (0, m). Find the fourth vertex. (3) Graph O(0, 0), H(m, n), and J(m, 0). What kind of triangle is △OHJ? Find the side lengths and the midpoint of each side.",
    fig: { view: [-1, 7, -1, 5], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], J: [5.5, 0, "J(m, 0)", "se"], H: [5.5, 3.6, "H(m, n)", "ne"] }, polys: [["O", "J", "H", { fill: "slope" }]], after: { ra: [["J", "O", "H"]] } },
    hint: "For (3), notice that OJ is horizontal and JH is vertical.",
    steps: [
      R`**(1)** Many answers work. For example, rotate it: $(0, 0), (k, 0), (k, h), (0, h)$. Or put it in Quadrant II: $(0, 0), (-h, 0), (-h, k), (0, k)$. It's still convenient because a vertex is at the origin and two sides are on the axes.`,
      R`**(2)** The fourth vertex is $(m, m)$.`,
      R`**(3)** $\overline{OJ}$ is horizontal and $\overline{JH}$ is vertical, so there's a right angle at $J$. It's a **right triangle**. $OJ = |m - 0| = m$, $JH = |n - 0| = n$, $OH = \sqrt{m^2 + n^2}$.`,
      R`**(3) Midpoints:** $\overline{OJ}$: $\left(\frac{m}{2}, 0\right)$; $\overline{JH}$: $\left(m, \frac{n}{2}\right)$; $\overline{OH}$: $\left(\frac{m}{2}, \frac{n}{2}\right)$.`,
    ],
    answer: R`(2) $(m, m)$. (3) Right triangle; sides $m$, $n$, $\sqrt{m^2 + n^2}$; midpoints $\left(\tfrac{m}{2}, 0\right), \left(m, \tfrac{n}{2}\right), \left(\tfrac{m}{2}, \tfrac{n}{2}\right)$.` });

  add({ src: "book", n: "SA 4", group: "Lesson pages 273–276", tools: ["dist", "proof"],
    title: "Self-Assessment 4 (p. 275): plan for △GJO ≅ △GJH",
    q: "Write a plan for the proof. Given: ray GJ bisects ∠OGH. Prove: △GJO ≅ △GJH. (From the graph: O(0, 0), H(6, 0), G(3, 5), J(3, 2).)",
    fig: { view: [-1, 7, -1, 6], pts: { O: [0, 0, "O(0, 0)", "sw"], H: [6, 0, "H(6, 0)", "se"], G: [3, 5, "G(3, 5)", "ne"], J: [3, 2, "J(3, 2)", "e"] }, polys: [["G", "J", "O", { fill: "dist" }], ["G", "J", "H", { fill: "mid" }]], arcs: [["G", "O", "J", { n: 1, r: 26 }], ["G", "J", "H", { n: 1, r: 30 }]] },
    hint: "'Bisects' hands you a pair of congruent angles. Find a pair of sides on each side of that angle.",
    steps: [
      R`**From the given:** $\overrightarrow{GJ}$ bisects $\angle OGH$, so $\angle OGJ \cong \angle HGJ$ (definition of angle bisector).`,
      R`**Distance Formula:** $GO = \sqrt{(3 - 0)^2 + (5 - 0)^2} = \sqrt{34}$ and $GH = \sqrt{(6 - 3)^2 + (0 - 5)^2} = \sqrt{34}$, so $\overline{GO} \cong \overline{GH}$.`,
      R`**Shared side:** $\overline{GJ} \cong \overline{GJ}$ (Reflexive Property).`,
      R`**Plan for Proof:** Use the Distance Formula to show $\overline{GO} \cong \overline{GH}$. Use the definition of angle bisector to get $\angle OGJ \cong \angle HGJ$, and the Reflexive Property for $\overline{GJ}$. Then $\triangle GJO \cong \triangle GJH$ by **SAS**. (SSS works too: $JO = JH = \sqrt{13}$.)`,
    ],
    answer: R`$\overline{GO} \cong \overline{GH}$ (both $\sqrt{34}$), $\angle OGJ \cong \angle HGJ$ (bisector), $\overline{GJ} \cong \overline{GJ}$, so the triangles are congruent by SAS.` });

  add({ src: "book", n: "Ex 4", group: "Lesson pages 273–276", tools: ["dist", "slope", "proof"],
    title: "Example 4 (p. 276): prove △OTU ≅ △UVO",
    q: "Write a coordinate proof. Given: coordinates of vertices of quadrilateral OTUV (O(0, 0), T(m, k), U(m + h, k), V(h, 0)). Prove: △OTU ≅ △UVO.",
    fig: { view: [-1, 8, -1, 5], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], T: [2, 3.6, "T(m, k)", "nw"], U: [7, 3.6, "U(m + h, k)", "ne"], V: [5, 0, "V(h, 0)", "se"] }, polys: [["O", "T", "U", { fill: "dist" }], ["U", "V", "O", { fill: "mid" }]], after: { segs: [["T", "U", { ticks: 1 }], ["O", "V", { ticks: 1 }]], arcs: [["U", "T", "O", { n: 1, r: 26 }], ["O", "U", "V", { n: 1, r: 26 }]] } },
    hint: "The book uses SAS: one pair of sides by subtracting, one pair of angles from parallel lines, and a shared side.",
    steps: [
      R`**Same length:** $OV = |h - 0| = h$ and $UT = |(m + h) - m| = h$. So $\overline{OV} \cong \overline{UT}$.`,
      R`**Parallel:** $\overline{UT}$ and $\overline{OV}$ are horizontal, so both have slope 0. That means they're parallel.`,
      R`**Angles:** $\overline{OU}$ cuts across the parallel segments, making alternate interior angles $\angle TUO$ and $\angle VOU$. They're congruent by the **Alternate Interior Angles Theorem**.`,
      R`**Shared side:** $\overline{OU} \cong \overline{OU}$ (Reflexive Property of Segment Congruence).`,
      R`**Conclude:** $\triangle OTU \cong \triangle UVO$ by the **SAS Congruence Theorem**.`,
    ],
    answer: R`$\overline{UT} \cong \overline{OV}$ (both $h$), $\angle TUO \cong \angle VOU$ (alternate interior angles of parallel segments), $\overline{OU} \cong \overline{OU}$, so the triangles are congruent by SAS.` });

  add({ src: "book", n: "Ex 5", group: "Lesson pages 273–276", tools: ["dist", "proof"],
    title: "Example 5 (p. 276): the wobbly plant stand",
    q: "A plant stand's legs, extended, form △OBC with O(0, 0), B(12, 48), C(18, 0). One unit is one inch. Prove that △OBC is scalene. Explain why the stand may be unstable.",
    fig: { view: [-2, 20, -2, 50], numStep: 10, pts: { O: [0, 0, "O(0, 0)", "sw"], B: [12, 48, "B(12, 48)", "ne"], C: [18, 0, "C(18, 0)", "se"] }, polys: [["O", "B", "C", { fill: "dist" }]] },
    hint: "Three different lengths = scalene. Then compare the two slanted legs.",
    steps: [
      R`$OB = \sqrt{(12 - 0)^2 + (48 - 0)^2} = \sqrt{2448} \approx 49.5$ in.`,
      R`$BC = \sqrt{(18 - 12)^2 + (0 - 48)^2} = \sqrt{2340} \approx 48.4$ in.`,
      R`$OC = |18 - 0| = 18$ in.`,
      R`**Conclude:** no sides are congruent, so $\triangle OBC$ is scalene by definition. It may be unstable because $\overline{OB}$ is longer than $\overline{BC}$, so the stand leans to the right.`,
    ],
    answer: R`Sides $\approx 49.5$, $\approx 48.4$, and $18$ in. are all different, so it's scalene. It leans right because $OB > BC$.` });

  add({ src: "book", n: "SA 5", group: "Lesson pages 273–276", tools: ["dist", "proof"],
    title: "Self-Assessment 5 (p. 276): prove △NPO ≅ △NMO",
    q: "Write a coordinate proof. Given: coordinates of vertices of △NPO and △NMO (P(0, 2h), N(h, h), O(0, 0), M(2h, 0)). Prove: △NPO ≅ △NMO.",
    fig: { view: [-1, 6, -1, 6], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], P: [0, 5, "P(0, 2h)", "ne"], N: [2.5, 2.5, "N(h, h)", "ne"], M: [5, 0, "M(2h, 0)", "se"] }, polys: [["N", "P", "O", { fill: "dist" }], ["N", "M", "O", { fill: "mid" }]] },
    hint: "Find NP, NM, PO, MO. The side NO is in both triangles.",
    steps: [
      R`$NP = \sqrt{(h - 0)^2 + (h - 2h)^2} = \sqrt{h^2 + h^2} = h\sqrt{2}$ and $NM = \sqrt{(2h - h)^2 + (0 - h)^2} = \sqrt{h^2 + h^2} = h\sqrt{2}$. So $\overline{NP} \cong \overline{NM}$.`,
      R`$PO = |2h - 0| = 2h$ and $MO = |2h - 0| = 2h$. So $\overline{PO} \cong \overline{MO}$.`,
      R`$\overline{NO} \cong \overline{NO}$ (Reflexive Property).`,
      R`**Conclude:** $\triangle NPO \cong \triangle NMO$ by the **SSS Congruence Theorem**.`,
    ],
    answer: R`$NP = NM = h\sqrt{2}$, $PO = MO = 2h$, shared $\overline{NO}$, so the triangles are congruent by SSS.` });

  /* ===================================================== CLASS NOTES ===================================================== */

  add({ src: "notes", n: "Notes 1", group: "From your class notes", tools: ["dist", "mid"],
    title: "Isosceles triangle P(−2a, 0), Q(0, a), R(2a, 0)",
    q: "Place an isosceles triangle in a coordinate plane with vertices P(−2a, 0), Q(0, a), and R(2a, 0). Then find the side lengths and the coordinates of the midpoint of each side.",
    fig: { view: [-5, 5, -1, 3], numbers: false, pts: { P: [-4, 0, "P(−2a, 0)", "sw"], Q: [0, 2, "Q(0, a)", "n"], R: [4, 0, "R(2a, 0)", "se"], S2: [-2, 1, "S", "nw", { color: "mid", solid: true, after: "S(−a, a/2)" }], T2: [2, 1, "T", "ne", { color: "mid", solid: true, after: "T(a, a/2)" }], U2: [0, 0, "U", "s", { color: "mid", solid: true, after: "U(0, 0)" }] }, polys: [["P", "Q", "R", { fill: "dist" }]], after: { segs: [["P", "Q", { ticks: 1 }], ["Q", "R", { ticks: 1 }]] } },
    hint: "Midpoints: add the x's, add the y's, and keep them in separate slots.",
    steps: [
      R`**Midpoint of $\overline{PQ}$:** $$\begin{aligned}S &= \left(\frac{-2a + 0}{2}, \frac{0 + a}{2}\right) \\ &= \left(-a, \frac{a}{2}\right)\end{aligned}$$ ⚠️ The y-coordinates are $0$ (from $P$) and $a$ (from $Q$), so the top of the second fraction is $0 + a$, not $0 + 0$. (Your notes have $0 + 0$ there, but the final answer still needs $\frac{a}{2}$.)`,
      R`**Midpoint of $\overline{QR}$:** $T = \left(\frac{0 + 2a}{2}, \frac{a + 0}{2}\right) = \left(a, \frac{a}{2}\right)$. **Midpoint of $\overline{PR}$:** $U = \left(\frac{-2a + 2a}{2}, \frac{0 + 0}{2}\right) = (0, 0)$.`,
      R`**Side lengths:** $PQ = \sqrt{(0 - (-2a))^2 + (a - 0)^2} = \sqrt{4a^2 + a^2} = \sqrt{5a^2} = a\sqrt{5}$. $QR = \sqrt{(2a - 0)^2 + (0 - a)^2} = \sqrt{4a^2 + a^2} = a\sqrt{5}$. $PR = |2a - (-2a)| = 4a$.`,
    ],
    answer: R`$PQ = QR = a\sqrt{5}$, $PR = 4a$; midpoints $\left(-a, \tfrac{a}{2}\right)$, $\left(a, \tfrac{a}{2}\right)$, $(0, 0)$.`,
    why: R`$\sqrt{5}\cdot a$ (how your notes write it) and $a\sqrt{5}$ are the same thing. Books usually put the letter in front: $a\sqrt{5}$, like $k\sqrt{2}$ in Example 2.` });

  add({ src: "notes", n: "Notes 2", group: "From your class notes", tools: ["dist", "slope", "proof"],
    title: "Prove ∠TOU ≅ ∠VUO (two ways)",
    q: "Given: coordinates of vertices of quadrilateral OTUV (O(0, 0), T(m, k), U(m + h, k), V(h, 0)). Prove: ∠TOU ≅ ∠VUO.",
    fig: { view: [-1, 8, -1, 5], numbers: false, pts: { O: [0, 0, "O(0, 0)", "sw"], T: [2, 3.6, "T(m, k)", "nw"], U: [7, 3.6, "U(m + h, k)", "ne"], V: [5, 0, "V(h, 0)", "se"] }, polys: [["T", "O", "U", { fill: "dist" }], ["V", "U", "O", { fill: "mid" }]], after: { arcs: [["O", "T", "U", { n: 2, r: 24 }], ["U", "V", "O", { n: 2, r: 24 }]] } },
    hint: "Way 1: SSS, then one more step. Way 2: slopes → parallel → alternate interior angles.",
    steps: [
      R`**Way 1, distances:** $OT = \sqrt{(m - 0)^2 + (k - 0)^2} = \sqrt{m^2 + k^2}$ and $UV = \sqrt{(m + h - h)^2 + (k - 0)^2} = \sqrt{m^2 + k^2}$. $TU = |(m + h) - m| = h$ and $OV = |h - 0| = h$. $\overline{OU} \cong \overline{OU}$ (Reflexive). So $\triangle TOU \cong \triangle VUO$ by SSS.`,
      R`**Way 1, don't stop there!** The goal was the **angles**, so finish: $\angle TOU \cong \angle VUO$ because **corresponding parts of congruent triangles are congruent**. (This last line is missing from your notes, and teachers take points for it.)`,
      R`**Way 2, slopes:** slope of $\overline{OT} = \frac{k - 0}{m - 0} = \frac{k}{m}$ and slope of $\overline{UV} = \frac{k - 0}{(m + h) - h} = \frac{k}{m}$. Same slope, so $\overline{OT} \parallel \overline{UV}$.`,
      R`**Way 2, conclude:** $\overline{OU}$ is a transversal, and $\angle TOU$ and $\angle VUO$ are alternate interior angles. So $\angle TOU \cong \angle VUO$ by the **Alternate Interior Angles Theorem**.`,
      R`⚠️ **Theorem vs. converse:** your notes say "alt. int. ∠'s **converse**," but here you already know the lines are parallel and you're concluding the angles are congruent. That's the **theorem**. The **converse** goes the other way: congruent alternate interior angles → parallel lines.`,
    ],
    answer: R`Way 1: SSS, then corresponding parts. Way 2: equal slopes $\frac{k}{m}$ → $\overline{OT} \parallel \overline{UV}$ → Alternate Interior Angles Theorem.` });

  window.SOLUTIONS = S;
  window.ASSIGNED = ASSIGNED;
})();
