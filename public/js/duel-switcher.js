(function () {
  var root = document.getElementById("duel-root");
  if (!root) return;

  var scenarios = JSON.parse(root.getAttribute("data-scenarios") || "{}");
  var links = JSON.parse(root.getAttribute("data-links") || "{}");

  var statut = "sasu";
  var mail = "scan";
  var ca = "t3";

  var WIN_CTA_CLS =
    "inline-flex items-center justify-center min-h-11 px-4 rounded-lg text-sm font-semibold transition-colors bg-slate-950 text-white hover:bg-slate-800";
  var ALT_CTA_CLS =
    "inline-flex items-center justify-center min-h-11 px-4 rounded-lg text-sm font-semibold transition-colors bg-white text-slate-900 border border-slate-300 hover:border-slate-950";
  var WIN_CARD_CLS =
    "surface-card p-6 flex flex-col justify-between gap-5 transition-colors border-emerald-500 ring-1 ring-emerald-500/30";
  var ALT_CARD_CLS =
    "surface-card p-6 flex flex-col justify-between gap-5 transition-colors";
  var WIN_BADGE_CLS = "text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-700 text-white";
  var ALT_BADGE_CLS = "text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600";

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function updateSide(side, data, isWinner) {
    var card = document.getElementById("duel-card-" + side);
    var name = document.getElementById("duel-" + side + "-name");
    var badge = document.getElementById("duel-" + side + "-badge");
    var annual = document.getElementById("duel-" + side + "-annual");
    var monthly = document.getElementById("duel-" + side + "-monthly");
    var stat = document.getElementById("duel-" + side + "-stat");
    var pros = document.getElementById("duel-" + side + "-pros");
    var cons = document.getElementById("duel-" + side + "-cons");
    var cta = document.getElementById("duel-" + side + "-cta");
    if (!card || !cta) return;

    card.className = isWinner ? WIN_CARD_CLS : ALT_CARD_CLS;
    name.textContent = data.name;
    badge.className = isWinner ? WIN_BADGE_CLS : ALT_BADGE_CLS;
    badge.textContent = isWinner ? "Gagnant" : "Alternative";
    annual.textContent = data.annualCostEur + " €/an";
    monthly.textContent = data.monthlyLabel;
    stat.textContent = data.headlineStat;
    pros.innerHTML = data.pros.map(function (p) { return "<li>" + escapeHtml(p) + "</li>"; }).join("");
    cons.innerHTML = data.cons.map(function (c) { return "<li>" + escapeHtml(c) + "</li>"; }).join("");

    var link = links[data.providerId] || { href: "/", rel: "noopener noreferrer" };
    cta.setAttribute("href", link.href);
    cta.setAttribute("rel", link.rel);
    cta.setAttribute("data-out-provider", data.providerId);
    cta.className = isWinner ? WIN_CTA_CLS : ALT_CTA_CLS;
    cta.textContent = data.ctaLabel + " →";
  }

  function renderDuel() {
    root.querySelectorAll("[data-duel-statut]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-duel-statut") === statut));
    });
    root.querySelectorAll("[data-duel-mail]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-duel-mail") === mail));
    });
    root.querySelectorAll("[data-duel-ca]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-duel-ca") === ca));
    });

    var res = scenarios[statut + "_" + mail + "_" + ca];
    if (!res) return;

    var deltaEl = document.getElementById("duel-delta-badge");
    var headEl = document.getElementById("duel-verdict-headline");
    var reasonEl = document.getElementById("duel-verdict-reason");
    if (deltaEl) deltaEl.textContent = "Écart : " + res.deltaEurPerYear + " €/an";
    if (headEl) headEl.textContent = res.verdictHeadline;
    if (reasonEl) reasonEl.textContent = res.verdictReason;

    updateSide("left", res.left, res.winnerSide === "left");
    updateSide("right", res.right, res.winnerSide === "right");
  }

  root.querySelectorAll("[data-duel-statut]").forEach(function (b) {
    b.addEventListener("click", function () {
      statut = b.getAttribute("data-duel-statut") || "sasu";
      renderDuel();
    });
  });
  root.querySelectorAll("[data-duel-mail]").forEach(function (b) {
    b.addEventListener("click", function () {
      mail = b.getAttribute("data-duel-mail") || "scan";
      renderDuel();
    });
  });
  root.querySelectorAll("[data-duel-ca]").forEach(function (b) {
    b.addEventListener("click", function () {
      ca = b.getAttribute("data-duel-ca") || "t3";
      renderDuel();
    });
  });
})();
