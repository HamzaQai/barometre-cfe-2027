(function () {
  document.addEventListener("click", function (ev) {
    var target = ev.target;
    var link = target && target.closest ? target.closest("a[data-out-provider]") : null;
    if (!link || typeof navigator.sendBeacon !== "function") return;
    var payload = JSON.stringify({
      provider: link.getAttribute("data-out-provider") || "",
      placement: link.getAttribute("data-out-placement") || "site",
      insee: link.getAttribute("data-out-insee") || "",
    });
    try {
      navigator.sendBeacon("/api/out", new Blob([payload], { type: "application/json" }));
    } catch {
      // Ignore beacon failures
    }
  });
})();
