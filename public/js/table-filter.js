(function () {
  var deptInput = document.getElementById("dept-filter");
  var deptCount = document.getElementById("dept-count");
  if (deptInput && deptCount) {
    var items = Array.prototype.slice.call(document.querySelectorAll(".dept-item"));
    deptInput.addEventListener("input", function () {
      var q = deptInput.value.trim().toLowerCase();
      var visible = 0;
      items.forEach(function (item) {
        var hay = item.getAttribute("data-dept-search") || "";
        var match = !q || hay.indexOf(q) !== -1;
        item.classList.toggle("hidden", !match);
        if (match) visible++;
      });
      deptCount.textContent = visible + " département" + (visible > 1 ? "s" : "") + " affiché" + (visible > 1 ? "s" : "");
    });
  }

  var comInput = document.getElementById("commune-filter");
  var comCount = document.getElementById("commune-count");
  if (comInput && comCount) {
    var rows = Array.prototype.slice.call(document.querySelectorAll(".commune-row"));
    comInput.addEventListener("input", function () {
      var q = comInput.value.trim().toLowerCase();
      var visible = 0;
      rows.forEach(function (row) {
        var hay = row.getAttribute("data-search") || "";
        var match = !q || hay.indexOf(q) !== -1;
        row.classList.toggle("hidden", !match);
        if (match) visible++;
      });
      comCount.textContent = visible.toLocaleString("fr-FR") + " commune" + (visible > 1 ? "s" : "");
    });
  }
})();
