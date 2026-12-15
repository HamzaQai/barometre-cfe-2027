(function () {
  var match = /^\/cfe\/[a-z0-9-]+-([0-9]{5}|2[AB][0-9]{3})\/?$/i.exec(window.location.pathname);
  if (!match) return;
  var insee = match[1].toUpperCase();
  var dept = insee.indexOf("97") === 0 ? insee.slice(0, 3) : insee.slice(0, 2);
  fetch("/data/dept/" + encodeURIComponent(dept) + ".json")
    .then(function (res) {
      if (!res.ok) return null;
      return res.json();
    })
    .then(function (shard) {
      if (!shard || !shard.communes) return;
      if (Object.prototype.hasOwnProperty.call(shard.communes, insee)) {
        window.location.replace("/?insee=" + encodeURIComponent(insee));
      }
    })
    .catch(function () {
      // Keep 404 fallback visible if offline or fetch fails
    });
})();
