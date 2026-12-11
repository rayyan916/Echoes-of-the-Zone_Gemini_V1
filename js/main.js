(function () {
  var canvas = document.getElementById("game-canvas");

  var state = {
    started: false,
    inPrologue: false,
    prologueIdx: 0,
    prologueDone: false,
    zoneId: "pripyat",
    currentZone: null,
    posX: 0,
    posZ: 9,
    yaw: 0,
    pitch: 0.04,
    isMoving: false,
    timeBlend: 2.0, // 0 = 1986, 1 = 2000, 2 = 2026
    doseRate: 0.2,
    doseAccum: 0,
    unlockedAnchors: ["checkpoint", "pripyat", "red_forest", "duga", "cooling_pond", "nsc", "chernobyl_town"],
    collectedArchives: [],
    seenWildlife: [],
    photos: [],
    mapMarkers: [],
    activeHotspot: null,
    drawerOpen: false,
    drawerTab: "map",
    cameraMode: false,
    cinemaMode: false,
    keys: { forward: false, backward: false, left: false, right: false },
    joy: { active: false, dx: 0, dy: 0 },
    lookDrag: { active: false, pointerId: null, lastX: 0, lastY: 0 },
    settings: {
      tourMode: false,
      lowDose: false,
      highContrast: false,
      fontSize: "normal"
    }
  };

  var rafId = null;
  var lastTs = 0;

  function getZoneById(id) {
    return window.ZONE_DATA.zones.find(function (z) { return z.id === id; }) || window.ZONE_DATA.zones[0];
  }

  function showToast(msg) {
    var stack = document.getElementById("toast-stack");
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  }

  function openModal(title, bodyText, btnText, onClose) {
    var backdrop = document.getElementById("info-modal");
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").textContent = bodyText;
    var btn = document.getElementById("modal-close-btn");
    btn.textContent = btnText || "關閉";
    backdrop.classList.remove("hidden");
    btn.onclick = function () {
      backdrop.classList.add("hidden");
      if (onClose) onClose();
    };
  }

  function applySettings() {
    document.body.classList.toggle("low-dose-mode", !!state.settings.lowDose);
    document.body.classList.toggle("high-contrast", !!state.settings.highContrast);
    document.body.classList.remove("font-lg", "font-xl");
    if (state.settings.fontSize === "lg") document.body.classList.add("font-lg");
    if (state.settings.fontSize === "xl") document.body.classList.add("font-xl");
    window.GeigerAudio.setLowDoseMode(state.settings.lowDose);
  }

  function getDisplayYear(tb) {
    if (tb <= 1) return Math.round(1986 + tb * 14);
    return Math.round(2000 + (tb - 1) * 26);
  }

  function updateHud() {
    var z = state.currentZone;
    document.getElementById("hud-zone-name").textContent = z.code + ". " + z.name;
    var yr = getDisplayYear(state.timeBlend);
    document.getElementById("hud-era-year").textContent = yr;
    document.getElementById("slider-year-label").textContent = yr + " 年";
    document.getElementById("geiger-val").textContent = state.doseRate.toFixed(state.doseRate >= 10 ? 1 : 2) + " μSv/h";

    var gp = document.getElementById("geiger-pill");
    gp.classList.remove("med", "high");
    if (state.doseRate >= 15) gp.classList.add("high");
    else if (state.doseRate >= 3) gp.classList.add("med");

    document.getElementById("dose-fill").style.width = Math.min(100, state.doseAccum) + "%";

    var vig = document.getElementById("rad-vignette");
    if (!state.settings.lowDose && state.doseRate > 5) {
      vig.style.opacity = Math.min(0.85, (state.doseRate - 5) / 60 + (state.doseAccum / 140));
    } else {
      vig.style.opacity = 0;
    }

    var banner = document.getElementById("interact-banner");
    if (state.activeHotspot && state.started && !state.inPrologue && !state.cameraMode) {
      document.getElementById("interact-text").textContent =
        state.activeHotspot.type === "anchor"
          ? "時間錨點：" + state.activeHotspot.title + "（拖動下方時間滑桿即時切換年代）"
          : "點擊 / 按 E 掃描：" + state.activeHotspot.title;
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }

    if (state.cameraMode) {
      document.getElementById("cam-meta-left").textContent = z.code + "." + z.name + " | " + yr + " 年";
      document.getElementById("cam-meta-right").textContent = state.doseRate.toFixed(1) + " μSv/h";
    }
  }

  function computeRadiationAndHotspot(dt) {
    var z = state.currentZone;
    var eraFactor = state.timeBlend <= 1
      ? 1.8 - state.timeBlend * 0.65
      : 1.15 - (state.timeBlend - 1) * 0.15;

    var rate = z.baseRad * eraFactor;
    var nearest = null;
    var nearestDist = 9999;

    z.hotspots.forEach(function (hs) {
      var hx = typeof hs.worldX === "number" ? hs.worldX : 0;
      var hz = typeof hs.worldZ === "number" ? hs.worldZ : -10;
      var d = Math.hypot(hx - state.posX, hz - state.posZ);
      if (d < 10) {
        rate += hs.radBoost * (1 - d / 10) * eraFactor;
      }
      if (d < 4.5 && d < nearestDist) {
        nearestDist = d;
        nearest = hs;
      }
    });

    state.doseRate = Math.max(0.1, rate + (Math.random() - 0.5) * rate * 0.04);
    state.activeHotspot = nearest;

    if (!state.settings.tourMode && state.started && !state.inPrologue) {
      if (state.doseRate > 8) {
        state.doseAccum += Math.min(8, (state.doseRate - 8) * 0.12) * dt;
      } else {
        state.doseAccum = Math.max(0, state.doseAccum - 6 * dt);
      }
      if (state.doseAccum >= 100) {
        state.doseAccum = 0;
        state.zoneId = "checkpoint";
        state.currentZone = getZoneById("checkpoint");
        state.posX = 0;
        state.posZ = 9;
        state.yaw = 0;
        window.GeigerAudio.playAlarm();
        openModal(
          "劑量累積達安全上限 — 緊急撤離",
          "你的隨身劑量計發出高頻警報，視野收窄並出現耳鳴。系統已啟動安全協議，將你撤離回 A. 檢查站安全屋休整。（已收錄的檔案均安全保留；若欲純粹歷史瀏覽，可於設定開啟「歷史導覽模式」。）",
          "返回檢查站繼續記錄"
        );
      }
    }

    window.GeigerAudio.updateAtmosphere(state.doseRate, state.timeBlend);
  }

  function unlockArchive(archiveId) {
    if (!archiveId || !window.ZONE_DATA.archives[archiveId]) return;
    var arc = window.ZONE_DATA.archives[archiveId];
    var isNew = state.collectedArchives.indexOf(archiveId) === -1;
    if (isNew) {
      state.collectedArchives.push(archiveId);
      window.GeigerAudio.playChime();
      window.ZoneStorage.save(state);
      showToast("解鎖新檔案：" + arc.title);
    }
    openModal(arc.title + "（" + arc.zone + "）", arc.body, "收錄至檔案終端");
    if (state.drawerOpen && state.drawerTab === "archive") refreshDrawer();
  }

  function interactWithHotspot() {
    var hs = state.activeHotspot;
    if (!hs) return;
    if (hs.type === "anchor") {
      showToast("已鎖定時間錨點：請拖動下方時間滑桿對比 1986—2026 年變遷！");
      window.GeigerAudio.playChime();
      return;
    }
    if (hs.archiveId) {
      unlockArchive(hs.archiveId);
    }
  }

  function setDrawer(open, tab) {
    if (tab) state.drawerTab = tab;
    state.drawerOpen = open;
    var shell = document.getElementById("drawer-shell");
    var backdrop = document.getElementById("drawer-backdrop");
    shell.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);

    document.querySelectorAll(".drawer-tab").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.drawerTab);
    });
    document.querySelectorAll("[data-open-drawer]").forEach(function (btn) {
      btn.classList.toggle("active", open && btn.getAttribute("data-open-drawer") === state.drawerTab);
    });

    if (open) refreshDrawer();
  }

  function refreshDrawer() {
    var body = document.getElementById("drawer-body");
    window.ZoneDrawers.renderDrawerContent(body, state.drawerTab, state, {
      onSelectZone: function (zoneId) {
        state.zoneId = zoneId;
        state.currentZone = getZoneById(zoneId);
        state.posX = 0;
        state.posZ = 9;
        state.yaw = 0;
        state.pitch = 0.04;
        window.ZoneStorage.save(state);
        showToast("已抵達 " + state.currentZone.code + ". " + state.currentZone.name);
        if (window.innerWidth < 1024) setDrawer(false);
        else refreshDrawer();
      },
      onAddMarker: function (mx, my) {
        state.mapMarkers.push({ x: mx, y: my });
        window.ZoneStorage.save(state);
        showToast("已於紙本地圖手動標註熱點");
      },
      onSetting: function (key, val) {
        state.settings[key] = val;
        applySettings();
        window.ZoneStorage.save(state);
      },
      onExport: function () {
        window.ZoneStorage.exportJson(state);
        showToast("已匯出 JSON 存檔");
      },
      onReplayPrologue: function () {
        setDrawer(false);
        startPrologue();
      },
      onReset: function () {
        window.ZoneStorage.clear();
        state.collectedArchives = [];
        state.photos = [];
        state.mapMarkers = [];
        state.doseAccum = 0;
        state.zoneId = "checkpoint";
        state.currentZone = getZoneById("checkpoint");
        state.posX = 0;
        state.posZ = 9;
        state.yaw = 0;
        showToast("已重置所有探索進度");
        refreshDrawer();
      }
    });
  }

  function takePhoto() {
    window.GeigerAudio.playShutter();
    var yr = getDisplayYear(state.timeBlend);
    var dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    state.photos.unshift({
      zoneId: state.zoneId,
      zoneName: state.currentZone.name,
      year: yr,
      rad: state.doseRate.toFixed(1),
      dataUrl: dataUrl
    });

    var has1986 = state.photos.some(function (p) { return p.zoneId === state.zoneId && p.year <= 1988; });
    var has2026 = state.photos.some(function (p) { return p.zoneId === state.zoneId && p.year >= 2024; });
    if (has1986 && has2026 && state.collectedArchives.indexOf("arc_photo_compare") === -1) {
      unlockArchive("arc_photo_compare");
    } else {
      showToast("已拍攝 3D 紀錄：" + state.currentZone.name + "（" + yr + " 年 · " + state.doseRate.toFixed(1) + " μSv/h）");
    }

    window.ZoneStorage.save(state);
    state.cameraMode = false;
    document.getElementById("camera-overlay").classList.add("hidden");
    if (state.drawerOpen && state.drawerTab === "archive") refreshDrawer();
  }

  // Prologue Sequence Controller
  function renderPrologueStep() {
    var steps = window.ZONE_DATA.prologueSteps;
    var step = steps[state.prologueIdx];
    document.getElementById("pro-time").textContent = step.time;
    document.getElementById("pro-step-num").textContent = (state.prologueIdx + 1) + " / " + steps.length;
    document.getElementById("pro-mwt").textContent = step.mwt + " MWt";
    document.getElementById("pro-bar").style.width = Math.min(100, (step.mwt / step.maxMwt) * 100) + "%";
    document.getElementById("pro-event").textContent = step.event;
    document.getElementById("pro-desc").textContent = step.desc;

    var actions = document.getElementById("pro-actions");
    actions.innerHTML = "";
    var mainBtn = document.createElement("button");
    mainBtn.className = step.isAz5 ? "btn btn-az5" : "btn btn-primary";
    mainBtn.textContent = step.actionLabel;
    mainBtn.addEventListener("click", function () { advancePrologue(false); });
    actions.appendChild(mainBtn);

    if (step.altLabel) {
      var altBtn = document.createElement("button");
      altBtn.className = "btn";
      altBtn.textContent = step.altLabel;
      altBtn.addEventListener("click", function () { advancePrologue(true); });
      actions.appendChild(altBtn);
    }
  }

  function advancePrologue(isAlt) {
    var step = window.ZONE_DATA.prologueSteps[state.prologueIdx];
    if (step.isAz5) window.GeigerAudio.playAlarm();
    else window.GeigerAudio.playChime();

    if (step.archiveUnlock && state.collectedArchives.indexOf(step.archiveUnlock) === -1) {
      state.collectedArchives.push(step.archiveUnlock);
      showToast("解鎖序章檔案：" + window.ZONE_DATA.archives[step.archiveUnlock].title);
    } else if (isAlt) {
      showToast("操作員備註已記錄於控制室日誌");
    }

    if (state.prologueIdx + 1 < window.ZONE_DATA.prologueSteps.length) {
      state.prologueIdx++;
      renderPrologueStep();
    } else {
      state.inPrologue = false;
      state.prologueDone = true;
      document.getElementById("prologue-screen").classList.add("hidden");
      state.zoneId = "checkpoint";
      state.currentZone = getZoneById("checkpoint");
      state.posX = 0;
      state.posZ = 9;
      state.yaw = 0;
      state.timeBlend = 0.0;
      document.getElementById("time-range").value = "0";
      window.ZoneStorage.save(state);
      showToast("序章結束。使用 WASD / 虛擬搖桿前後左右漫步禁區，拖曳畫面可 360° 環顧。");
    }
  }

  function startPrologue() {
    window.GeigerAudio.unlock();
    state.started = true;
    state.inPrologue = true;
    state.prologueIdx = 0;
    document.getElementById("title-screen").classList.add("hidden");
    document.getElementById("prologue-screen").classList.remove("hidden");
    renderPrologueStep();
  }

  function startExplore(zoneId) {
    window.GeigerAudio.unlock();
    state.started = true;
    state.inPrologue = false;
    if (zoneId) {
      state.zoneId = zoneId;
      state.currentZone = getZoneById(zoneId);
      state.posX = 0;
      state.posZ = 9;
      state.yaw = 0;
    }
    document.getElementById("title-screen").classList.add("hidden");
    document.getElementById("prologue-screen").classList.add("hidden");
    showToast("WASD / 左下搖桿前後左右移動 · 拖曳畫面 360° 轉向 · 拖動下方時間滑桿對比 1986→2026");
  }

  function updateMovement(dt) {
    state.isMoving = false;
    if (!state.started || state.inPrologue || state.drawerOpen) return;

    var moveForward = (state.keys.forward ? 1 : 0) - (state.keys.backward ? 1 : 0) - state.joy.dy;
    var moveRight = (state.keys.right ? 1 : 0) - (state.keys.left ? 1 : 0) + state.joy.dx;

    var mag = Math.hypot(moveForward, moveRight);
    if (mag > 0.05) {
      state.isMoving = true;
      var normF = moveForward / Math.max(1, mag);
      var normR = moveRight / Math.max(1, mag);
      var speed = 7.2 * dt;

      // Camera forward vector in XZ plane: (-sin(yaw), -cos(yaw))
      // Camera right vector in XZ plane: (cos(yaw), -sin(yaw))
      var sinY = Math.sin(state.yaw);
      var cosY = Math.cos(state.yaw);
      var vx = (-sinY * normF + cosY * normR) * speed;
      var vz = (-cosY * normF - sinY * normR) * speed;

      var limitZMin = state.zoneId === "cooling_pond" ? 1.5 : -24;
      var limitZMax = state.zoneId === "cooling_pond" ? 14 : 24;
      state.posX = Math.max(-28, Math.min(28, state.posX + vx));
      state.posZ = Math.max(limitZMin, Math.min(limitZMax, state.posZ + vz));
    }
  }

  function loop(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;

    updateMovement(dt);
    computeRadiationAndHotspot(dt);
    window.SceneRenderer.render(state, dt, ts / 1000);
    updateHud();

    rafId = requestAnimationFrame(loop);
  }

  function bindVirtualJoystick() {
    var zone = document.getElementById("joystick-zone");
    var knob = document.getElementById("joystick-knob");
    var activeId = null;
    var maxDist = 30;

    function updateKnob(clientX, clientY) {
      var rect = zone.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var dist = Math.hypot(dx, dy);
      if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      knob.style.transform = "translate(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px)";
      state.joy.dx = dx / maxDist;
      state.joy.dy = dy / maxDist;
    }

    function resetKnob() {
      activeId = null;
      state.joy.active = false;
      state.joy.dx = 0;
      state.joy.dy = 0;
      knob.style.transform = "translate(0px, 0px)";
    }

    zone.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      activeId = e.pointerId;
      state.joy.active = true;
      zone.setPointerCapture(e.pointerId);
      updateKnob(e.clientX, e.clientY);
    });
    zone.addEventListener("pointermove", function (e) {
      if (activeId !== e.pointerId) return;
      e.preventDefault();
      updateKnob(e.clientX, e.clientY);
    });
    zone.addEventListener("pointerup", function (e) {
      if (activeId === e.pointerId) resetKnob();
    });
    zone.addEventListener("pointercancel", function (e) {
      if (activeId === e.pointerId) resetKnob();
    });
  }

  function bindEvents() {
    window.addEventListener("resize", function () {
      window.SceneRenderer.resize(window.innerWidth, window.innerHeight);
    });

    document.getElementById("btn-start-prologue").addEventListener("click", startPrologue);
    document.getElementById("btn-start-explore").addEventListener("click", function () { startExplore("pripyat"); });
    document.getElementById("btn-skip-prologue").addEventListener("click", function () { startExplore("checkpoint"); });

    var timeRange = document.getElementById("time-range");
    timeRange.addEventListener("input", function (e) {
      state.timeBlend = parseFloat(e.target.value);
    });
    timeRange.addEventListener("change", function () {
      window.ZoneStorage.save(state);
    });

    document.getElementById("geiger-pill").addEventListener("click", function () {
      showToast("目前劑量率：" + state.doseRate.toFixed(2) + " μSv/h｜累積壓力：" + Math.round(state.doseAccum) + "%");
    });

    document.getElementById("btn-mute").addEventListener("click", function (e) {
      window.GeigerAudio.unlock();
      var next = !window.GeigerAudio.isMuted();
      window.GeigerAudio.setMuted(next);
      e.currentTarget.textContent = next ? "🔇" : "🔊";
    });

    document.getElementById("btn-cinema").addEventListener("click", function () {
      state.cinemaMode = !state.cinemaMode;
      document.body.classList.toggle("cinema-mode", state.cinemaMode);
      if (state.cinemaMode) setDrawer(false);
      showToast(state.cinemaMode ? "已進入劇院滿版模式（按 H 或點擊按鈕恢復）" : "已恢復完整工具列");
    });

    document.querySelectorAll("[data-open-drawer]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tab = btn.getAttribute("data-open-drawer");
        if (state.drawerOpen && state.drawerTab === tab) setDrawer(false);
        else setDrawer(true, tab);
      });
    });

    document.querySelectorAll(".drawer-tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setDrawer(true, btn.getAttribute("data-tab"));
      });
    });

    document.getElementById("drawer-close-btn").addEventListener("click", function () { setDrawer(false); });
    document.getElementById("drawer-backdrop").addEventListener("click", function () { setDrawer(false); });

    document.getElementById("interact-banner").addEventListener("click", interactWithHotspot);
    document.getElementById("btn-cam-open").addEventListener("click", function () {
      if (!state.started || state.inPrologue) return;
      setDrawer(false);
      state.cameraMode = !state.cameraMode;
      document.getElementById("camera-overlay").classList.toggle("hidden", !state.cameraMode);
    });
    document.getElementById("btn-cam-snap").addEventListener("click", takePhoto);
    document.getElementById("btn-cam-close").addEventListener("click", function () {
      state.cameraMode = false;
      document.getElementById("camera-overlay").classList.add("hidden");
    });

    document.getElementById("btn-scan").addEventListener("click", function () {
      if (state.activeHotspot) interactWithHotspot();
      else showToast("附近無檔案熱點，請走近發光光柱以掃描紀錄。");
    });

    // 360° First-Person Camera Look Drag on Canvas (Mouse & Touch)
    canvas.addEventListener("pointerdown", function (e) {
      if (!state.started || state.inPrologue || state.drawerOpen) return;
      state.lookDrag.active = true;
      state.lookDrag.pointerId = e.pointerId;
      state.lookDrag.lastX = e.clientX;
      state.lookDrag.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!state.lookDrag.active || state.lookDrag.pointerId !== e.pointerId) return;
      var dx = e.clientX - state.lookDrag.lastX;
      var dy = e.clientY - state.lookDrag.lastY;
      state.lookDrag.lastX = e.clientX;
      state.lookDrag.lastY = e.clientY;
      state.yaw -= dx * 0.0045;
      state.pitch = Math.max(-0.52, Math.min(0.58, state.pitch - dy * 0.0038));
    });
    canvas.addEventListener("pointerup", function (e) {
      if (state.lookDrag.pointerId === e.pointerId) state.lookDrag.active = false;
    });
    canvas.addEventListener("pointercancel", function (e) {
      if (state.lookDrag.pointerId === e.pointerId) state.lookDrag.active = false;
    });

    bindVirtualJoystick();

    // Keyboard WASD + Arrow keys + Shortcuts
    window.addEventListener("keydown", function (e) {
      if (!state.started || state.inPrologue) return;
      var k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") state.keys.forward = true;
      if (k === "s" || e.key === "ArrowDown") state.keys.backward = true;
      if (k === "a" || e.key === "ArrowLeft") state.keys.left = true;
      if (k === "d" || e.key === "ArrowRight") state.keys.right = true;
      if (k === "e") interactWithHotspot();
      if (k === "m") setDrawer(!(state.drawerOpen && state.drawerTab === "map"), "map");
      if (k === "tab") {
        e.preventDefault();
        setDrawer(!(state.drawerOpen && state.drawerTab === "archive"), "archive");
      }
      if (k === "c") {
        setDrawer(false);
        state.cameraMode = !state.cameraMode;
        document.getElementById("camera-overlay").classList.toggle("hidden", !state.cameraMode);
      }
      if (k === "h") {
        state.cinemaMode = !state.cinemaMode;
        document.body.classList.toggle("cinema-mode", state.cinemaMode);
        if (state.cinemaMode) setDrawer(false);
      }
      if (k === "escape") {
        setDrawer(false);
        state.cameraMode = false;
        document.getElementById("camera-overlay").classList.add("hidden");
      }
    });

    window.addEventListener("keyup", function (e) {
      var k = e.key.toLowerCase();
      if (k === "w" || e.key === "ArrowUp") state.keys.forward = false;
      if (k === "s" || e.key === "ArrowDown") state.keys.backward = false;
      if (k === "a" || e.key === "ArrowLeft") state.keys.left = false;
      if (k === "d" || e.key === "ArrowRight") state.keys.right = false;
    });
  }

  function init() {
    var saved = window.ZoneStorage.load();
    if (saved) {
      if (saved.zoneId) state.zoneId = saved.zoneId;
      if (typeof saved.posX === "number") state.posX = saved.posX;
      if (typeof saved.posZ === "number") state.posZ = saved.posZ;
      if (typeof saved.yaw === "number") state.yaw = saved.yaw;
      if (typeof saved.timeBlend === "number") state.timeBlend = saved.timeBlend;
      if (Array.isArray(saved.collectedArchives)) state.collectedArchives = saved.collectedArchives;
      if (Array.isArray(saved.photos)) state.photos = saved.photos;
      if (Array.isArray(saved.mapMarkers)) state.mapMarkers = saved.mapMarkers;
      if (saved.settings) state.settings = Object.assign(state.settings, saved.settings);
      document.getElementById("time-range").value = String(state.timeBlend);
    }
    state.currentZone = getZoneById(state.zoneId);
    applySettings();
    window.SceneRenderer.init(canvas);
    bindEvents();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener("load", init);
})();
