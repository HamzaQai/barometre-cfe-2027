(function () {
  var PARIS_TAUX = 16.52;
  var PARIS_BASES = [416, 416, 416, 2432, 2432, 2432];
  var IDX_MAP = { t1: 0, t2: 1, t3: 2, t4: 3, t5: 4, t6: 5 };

  function computeExact(base, taux) {
    return Math.floor((base * Math.round(taux * 100) + 5000) / 10000);
  }

  function fmtEur(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f") + " €";
  }

  var main = document.querySelector("main[data-commune]");
  var bracketSel = document.getElementById("ssr-bracket");
  var statutSel = document.getElementById("ssr-statut");
  var out = document.getElementById("ssr-dynamic-out");

  if (main && bracketSel && statutSel && out) {
    var data = null;
    try {
      data = JSON.parse(main.getAttribute("data-commune") || "{}");
    } catch {
      data = null;
    }

    function update() {
      if (!data) return;
      var bracket = bracketSel.value;
      var statut = statutSel.value;

      if (bracket === "t0") {
        out.innerHTML =
          "<strong>Exonération totale (0 €)</strong> : en dessous de 5\u202f000 € de CA (N-2), aucune CFE n'est due en France (Art. 1647 D CGI). L'intérêt d'une domiciliation à Paris reste uniquement la protection de votre adresse personnelle.";
        return;
      }

      var idx = IDX_MAP[bracket];
      if (data.etat !== "ok" || !Array.isArray(data.bases) || typeof data.taux !== "number") {
        var parisOnly = Math.round((PARIS_BASES[idx] * PARIS_TAUX) / 100);
        out.innerHTML =
          "Base minimum non diffusée au REI 2025 pour <strong>" +
          data.commune +
          "</strong>. Repère Paris (75) sur cette tranche : <strong>" +
          fmtEur(parisOnly) +
          "/an</strong>.";
        return;
      }

      var localCfe = computeExact(data.bases[idx], data.taux);
      var parisCfe = computeExact(PARIS_BASES[idx], PARIS_TAUX);
      var diff = Math.max(0, localCfe - parisCfe);
      var netSedom = localCfe - (parisCfe + 192);

      if (statut === "micro") {
        out.innerHTML =
          "<strong>CFE " +
          data.commune +
          " : " +
          fmtEur(localCfe) +
          "/an</strong> vs Paris : <strong>" +
          fmtEur(parisCfe) +
          "/an</strong>. Attention BOFiP (BOI-IF-CFE-20-20-40-10) : en micro-entreprise exercée au domicile, la CFE reste rattachée à " +
          data.commune +
          ". Activez gratuitement la non-diffusion INSEE ou passez en SASU/EURL pour sécuriser l'économie.";
      } else if (netSedom > 0) {
        out.innerHTML =
          "<strong>CFE " +
          data.commune +
          " : " +
          fmtEur(localCfe) +
          "/an</strong> vs Paris : <strong>" +
          fmtEur(parisCfe) +
          "/an</strong> (économie brute <strong>-" +
          fmtEur(diff) +
          "/an</strong>). En SASU/EURL : <strong class=\"txt-emerald\">+" +
          fmtEur(netSedom) +
          "/an nets gagnés</strong> après domiciliation Paris (192 € HT/an, charge déductible IS).";
      } else {
        out.innerHTML =
          "<strong>CFE " +
          data.commune +
          " : " +
          fmtEur(localCfe) +
          "/an</strong> vs Paris : <strong>" +
          fmtEur(parisCfe) +
          "/an</strong> (écart " +
          fmtEur(diff) +
          "/an). La domiciliation Paris est ici principalement un levier de confidentialité (masquage adresse Pappers/Google).";
      }
    }

    bracketSel.addEventListener("change", update);
    statutSel.addEventListener("change", update);
    update();
  }

  // Zero-cookie outbound click telemetry via navigator.sendBeacon
  document.addEventListener("click", function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest("a[data-out-provider]") : null;
    if (!link || !navigator.sendBeacon) return;
    var payload = JSON.stringify({
      provider: link.getAttribute("data-out-provider") || "",
      placement: link.getAttribute("data-out-placement") || "commune_ssr",
      insee: link.getAttribute("data-out-insee") || "",
    });
    try {
      navigator.sendBeacon("/api/out", new Blob([payload], { type: "application/json" }));
    } catch {
      // Ignore beacon errors
    }
  });
})();
