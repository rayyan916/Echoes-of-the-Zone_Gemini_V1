window.ZoneStorage = (function () {
  var KEY = "echoes_of_the_zone_3d_v25_save";

  function save(state) {
    try {
      var payload = {
        zoneId: state.zoneId,
        posX: state.posX,
        posZ: state.posZ,
        yaw: state.yaw,
        timeBlend: state.timeBlend,
        unlockedAnchors: state.unlockedAnchors,
        collectedArchives: state.collectedArchives,
        seenWildlife: state.seenWildlife,
        photos: state.photos.slice(0, 12),
        mapMarkers: state.mapMarkers,
        prologueDone: state.prologueDone,
        settings: state.settings
      };
      window.localStorage.setItem(KEY, JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function clear() {
    try {
      window.localStorage.removeItem(KEY);
    } catch (e) {}
  }

  function exportJson(state) {
    var data = JSON.stringify({
      app: "Echoes of the Zone (HTML5 3D v2.5)",
      exportedAt: new Date().toISOString(),
      zoneId: state.zoneId,
      posX: state.posX,
      posZ: state.posZ,
      yaw: state.yaw,
      timeBlend: state.timeBlend,
      unlockedAnchors: state.unlockedAnchors,
      collectedArchives: state.collectedArchives,
      seenWildlife: state.seenWildlife,
      mapMarkers: state.mapMarkers,
      prologueDone: state.prologueDone,
      settings: state.settings
    }, null, 2);
    var blob = new Blob([data], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "echoes-of-the-zone-save.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  return {
    save: save,
    load: load,
    clear: clear,
    exportJson: exportJson
  };
})();
