window.ZoneDrawers = (function () {
  var mapLayer = "topo";

  function drawPaperMap(canvas, state) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width = canvas.clientWidth || 320;
    var h = canvas.height = 210;

    // Background by layer
    if (mapLayer === "topo") {
      ctx.fillStyle = "#19231d";
    } else if (mapLayer === "rad") {
      ctx.fillStyle = "#1e1615";
    } else if (mapLayer === "pipe") {
      ctx.fillStyle = "#141d24";
    } else {
      ctx.fillStyle = state.timeBlend < 1 ? "#241f1b" : "#15241b";
    }
    ctx.fillRect(0, 0, w, h);

    // Subtle map grid
    ctx.strokeStyle = "rgba(180, 200, 180, 0.08)";
    ctx.lineWidth = 1;
    for (var gx = 0; gx < w; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (var gy = 0; gy < h; gy += 32) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Pripyat River path
    ctx.strokeStyle = mapLayer === "pipe" ? "rgba(80,170,220,0.45)" : "rgba(75,125,135,0.45)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(w * 0.45, 0);
    ctx.bezierCurveTo(w * 0.62, h * 0.35, w * 0.72, h * 0.65, w * 0.85, h);
    ctx.stroke();

    // Radiation Heatmap layer
    if (mapLayer === "rad") {
      var zones = window.ZONE_DATA.zones;
      zones.forEach(function (z) {
        var r = Math.min(58, 16 + Math.sqrt(z.baseRad) * 7);
        var gr = ctx.createRadialGradient(z.mapX * w, z.mapY * h, 4, z.mapX * w, z.mapY * h, r);
        gr.addColorStop(0, z.baseRad > 10 ? "rgba(223,77,58,0.62)" : "rgba(224,166,59,0.35)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(z.mapX * w, z.mapY * h, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Underground utility lines layer
    if (mapLayer === "pipe") {
      ctx.strokeStyle = "rgba(224, 166, 59, 0.55)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.34);
      ctx.lineTo(w * 0.56, h * 0.36);
      ctx.lineTo(w * 0.67, h * 0.45);
      ctx.moveTo(w * 0.56, h * 0.36);
      ctx.lineTo(w * 0.27, h * 0.56);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Roads connecting zones
    ctx.strokeStyle = "rgba(200, 210, 195, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.78);
    ctx.lineTo(w * 0.72, h * 0.74);
    ctx.lineTo(w * 0.56, h * 0.36);
    ctx.lineTo(w * 0.36, h * 0.34);
    ctx.stroke();

    // Zone nodes
    window.ZONE_DATA.zones.forEach(function (z) {
      var zx = z.mapX * w;
      var zy = z.mapY * h;
      var isCurrent = z.id === state.zoneId;
      ctx.beginPath();
      ctx.arc(zx, zy, isCurrent ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isCurrent ? "#cf6e3e" : "#8aa36c";
      ctx.fill();
      if (isCurrent) {
        ctx.strokeStyle = "#f4f7f2";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.font = "600 10px 'Noto Sans TC', sans-serif";
      ctx.fillStyle = "#edf1ea";
      ctx.fillText(z.code + "." + z.name, zx + 8, zy + 3);
    });

    // User custom markers
    state.mapMarkers.forEach(function (m) {
      ctx.fillStyle = "#e0a63b";
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function renderDrawerContent(container, tab, state, handlers) {
    if (!container) return;
    if (tab === "map") {
      var z = state.currentZone;
      var gpsGlitch = state.doseRate > 12;
      var lat = gpsGlitch ? (z.gps[0] + (Math.random() - 0.5) * 0.04).toFixed(4) + " [干擾]" : z.gps[0].toFixed(4);
      var lng = gpsGlitch ? (z.gps[1] + (Math.random() - 0.5) * 0.04).toFixed(4) : z.gps[1].toFixed(4);

      container.innerHTML =
        '<div class="panel-section-title">紙本地圖與手持 GPS（點擊地圖可標註熱點）</div>' +
        '<div class="map-layer-bar">' +
          '<button class="layer-chip' + (mapLayer === "topo" ? " active" : "") + '" data-layer="topo">地形圖</button>' +
          '<button class="layer-chip' + (mapLayer === "rad" ? " active" : "") + '" data-layer="rad">輻射熱區</button>' +
          '<button class="layer-chip' + (mapLayer === "pipe" ? " active" : "") + '" data-layer="pipe">地下管線</button>' +
          '<button class="layer-chip' + (mapLayer === "hist" ? " active" : "") + '" data-layer="hist">歷史對照</button>' +
        '</div>' +
        '<canvas id="map-canvas"></canvas>' +
        '<div class="gps-box"><span>GPS: ' + lat + ', ' + lng + '</span><span>標註: ' + state.mapMarkers.length + '</span></div>' +
        '<div class="panel-section-title">快速前往禁區七大節點</div>' +
        '<div class="zone-list">' +
          window.ZONE_DATA.zones.map(function (item) {
            return '<button class="zone-item' + (item.id === state.zoneId ? " current" : "") + '" data-goto-zone="' + item.id + '">' +
              '<div><strong>' + item.code + '. ' + item.name + '</strong><small>' + item.role + '</small></div>' +
              '<span class="era-tag">' + item.baseRad + ' μSv/h</span>' +
            '</button>';
          }).join("") +
        '</div>';

      var mapCanvas = container.querySelector("#map-canvas");
      drawPaperMap(mapCanvas, state);
      mapCanvas.addEventListener("click", function (ev) {
        var rect = mapCanvas.getBoundingClientRect();
        var mx = (ev.clientX - rect.left) / rect.width;
        var my = (ev.clientY - rect.top) / rect.height;
        handlers.onAddMarker(mx, my);
        drawPaperMap(mapCanvas, state);
      });
      container.querySelectorAll("[data-layer]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mapLayer = btn.getAttribute("data-layer");
          renderDrawerContent(container, tab, state, handlers);
        });
      });
      container.querySelectorAll("[data-goto-zone]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          handlers.onSelectZone(btn.getAttribute("data-goto-zone"));
        });
      });
    } else if (tab === "archive") {
      var allIds = Object.keys(window.ZONE_DATA.archives);
      var collectedCount = state.collectedArchives.length;
      container.innerHTML =
        '<div class="panel-section-title">已收集檔案（' + collectedCount + ' / ' + allIds.length + '）</div>' +
        allIds.map(function (id) {
          var arc = window.ZONE_DATA.archives[id];
          var unlocked = state.collectedArchives.indexOf(id) !== -1;
          return '<div class="card-item' + (unlocked ? "" : " locked") + '">' +
            '<h4>' + (unlocked ? arc.title : "🔒 未解鎖檔案碎片（" + arc.zone + "）") + '</h4>' +
            '<p>' + (unlocked ? arc.body : "在對應區域探索並掃描熱點以收集此紀錄。") + '</p>' +
          '</div>';
        }).join("") +
        '<div class="panel-section-title" style="margin-top:14px;">拍攝相簿（' + state.photos.length + ' 張 · 同地標拍 1986 與 2026 解鎖隱藏檔案）</div>' +
        (state.photos.length
          ? '<div class="photo-grid">' + state.photos.map(function (p, idx) {
              return '<div class="photo-card">' +
                '<img src="' + p.dataUrl + '" alt="禁區照片">' +
                '<div class="photo-card-meta"><strong>' + p.zoneName + ' (' + p.year + ')</strong><br>' + p.rad + ' μSv/h</div>' +
              '</div>';
            }).join("") + '</div>'
          : '<p style="color:var(--text-muted);font-size:0.84rem;">尚未拍攝照片。點擊畫面中的相機鈕（或按 C 鍵）記錄禁區景觀。</p>');
    } else if (tab === "notes") {
      var curZ = state.currentZone;
      var yr = state.timeBlend < 0.5 ? 1986 : (state.timeBlend < 1.5 ? 2000 : 2026);
      container.innerHTML =
        '<div class="panel-section-title">當前區域無線電筆記</div>' +
        '<div class="card-item">' +
          '<h4>' + curZ.code + '. ' + curZ.name + '（' + yr + ' 年狀態）</h4>' +
          '<p>' + curZ.eraNotes[yr] + '</p>' +
        '</div>' +
        '<div class="panel-section-title" style="margin-top:12px;">1986—2026 環境演變時間軸</div>' +
        window.ZONE_DATA.evolutionTimeline.map(function (t) {
          return '<div class="card-item"><h4>' + t.year + '</h4><p>' + t.state + '</p></div>';
        }).join("") +
        '<div class="panel-section-title" style="margin-top:12px;">禁區野生動物生態觀察</div>' +
        window.ZONE_DATA.wildlife.map(function (wItem) {
          return '<div class="card-item"><h4>' + wItem.icon + ' ' + wItem.name + ' — ' + wItem.role + '</h4><p>常見區域：' + wItem.areas + '</p></div>';
        }).join("");
    } else if (tab === "settings") {
      var s = state.settings;
      container.innerHTML =
        '<div class="panel-section-title">無障礙與遊戲模式</div>' +
        '<div class="setting-row"><label for="chk-tour">歷史導覽模式（關閉劑量撤離壓力）</label><input type="checkbox" id="chk-tour"' + (s.tourMode ? " checked" : "") + '></div>' +
        '<div class="setting-row"><label for="chk-lowdose">低劑量模式（關閉雜訊暗角與耳鳴）</label><input type="checkbox" id="chk-lowdose"' + (s.lowDose ? " checked" : "") + '></div>' +
        '<div class="setting-row"><label for="chk-contrast">高對比介面</label><input type="checkbox" id="chk-contrast"' + (s.highContrast ? " checked" : "") + '></div>' +
        '<div class="setting-row"><label for="sel-font">閱讀字體大小</label>' +
          '<select id="sel-font" class="btn btn-sm">' +
            '<option value="normal"' + (s.fontSize === "normal" ? " selected" : "") + '>標準</option>' +
            '<option value="lg"' + (s.fontSize === "lg" ? " selected" : "") + '>較大</option>' +
            '<option value="xl"' + (s.fontSize === "xl" ? " selected" : "") + '>特大</option>' +
          '</select>' +
        '</div>' +
        '<div class="panel-section-title" style="margin-top:14px;">存檔與跨裝置同步</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">' +
          '<button class="btn btn-sm" id="btn-export-save">匯出 JSON 存檔</button>' +
          '<button class="btn btn-sm" id="btn-replay-prologue">重玩序章 (1986/4/26)</button>' +
          '<button class="btn btn-sm" id="btn-reset-save">重置進度</button>' +
        '</div>' +
        '<div class="panel-section-title">歷史資料來源（啟發自真實事件）</div>' +
        '<ul style="padding-left:18px;margin:0;color:var(--text-muted);font-size:0.8rem;">' +
          window.ZONE_DATA.references.map(function (ref) { return '<li>' + ref + '</li>'; }).join("") +
        '</ul>';

      container.querySelector("#chk-tour").addEventListener("change", function (e) { handlers.onSetting("tourMode", e.target.checked); });
      container.querySelector("#chk-lowdose").addEventListener("change", function (e) { handlers.onSetting("lowDose", e.target.checked); });
      container.querySelector("#chk-contrast").addEventListener("change", function (e) { handlers.onSetting("highContrast", e.target.checked); });
      container.querySelector("#sel-font").addEventListener("change", function (e) { handlers.onSetting("fontSize", e.target.value); });
      container.querySelector("#btn-export-save").addEventListener("click", handlers.onExport);
      container.querySelector("#btn-replay-prologue").addEventListener("click", handlers.onReplayPrologue);
      container.querySelector("#btn-reset-save").addEventListener("click", handlers.onReset);
    }
  }

  return { renderDrawerContent: renderDrawerContent };
})();
