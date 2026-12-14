(function () {
  var sel = document.getElementById("embed-city-select");
  var codeEl = document.getElementById("embed-code");
  var frameEl = document.getElementById("embed-preview-frame");
  var copyBtn = document.getElementById("embed-copy-btn");
  var statusEl = document.getElementById("embed-copy-status");
  if (!sel || !codeEl || !frameEl || !copyBtn || !statusEl) return;

  function update() {
    var insee = sel.value;
    var snippet =
      '<iframe src="https://barometre-cfe.com/embed/?insee=' +
      insee +
      '" width="100%" height="760" style="border:1px solid #e2e8f0;border-radius:14px;max-width:100%;" loading="lazy" title="Simulateur CFE officiel — Baromètre CFE"></iframe>\n' +
      '<p style="font-size:12px;color:#475569;margin-top:6px;">Simulateur gratuit propulsé par <a href="https://barometre-cfe.com/" target="_blank" rel="noopener">Baromètre CFE (DGFiP REI 2025)</a>.</p>';
    codeEl.textContent = snippet;
    frameEl.src = "/embed/?insee=" + insee;
  }

  sel.addEventListener("change", update);
  copyBtn.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(codeEl.textContent || "")
        .then(function () {
          statusEl.textContent = "Code HTML du widget copié dans le presse-papiers.";
        })
        .catch(function () {
          statusEl.textContent = "Sélectionnez et copiez le bloc de code ci-dessus.";
        });
    } else {
      statusEl.textContent = "Sélectionnez et copiez le bloc de code ci-dessus.";
    }
  });
})();
