/* shared helpers for games */
(function () {
  "use strict";
  M.game = {
    /* show the end screen; saves best score under game:<id> (higher is better unless lowerBetter) */
    end(o) {
      const key = "game:" + o.id;
      const prev = M.progress.getBest(key);
      let isBest;
      if (o.lowerBetter) {
        const b = M.store.get("best", {});
        isBest = prev == null || o.score < prev;
        if (isBest) { b[key] = o.score; M.store.set("best", b); }
      } else isBest = M.progress.best(key, o.score);
      if (isBest || o.win) { M.confetti(); M.sfx("win"); }
      const stats = (o.stats || []).map(([k, v]) => `<div><b>${v}</b>${k}</div>`).join("");
      M.modal(`<h2 class="mt0">${o.title || "Nice work!"}</h2>
        ${o.msg ? `<p>${o.msg}</p>` : ""}
        <div class="end-stats">${stats}</div>
        <p class="mb1">${isBest ? "🏆 <b>New best!</b>" : `Best so far: <b>${M.progress.getBest(key) == null ? "–" : M.progress.getBest(key)}</b>`}</p>
        ${o.extra || ""}
        <div class="row mt2"><button class="btn btn-primary" data-close id="againBtn">Play again</button><a class="btn" href="/math/games/">All games</a></div>`,
        { onClose: o.onAgain, dismissable: true });
    },
  };
})();
