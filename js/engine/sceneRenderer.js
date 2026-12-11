window.SceneRenderer = (function () {
  var THREE_REF = window.THREE;
  var renderer = null;
  var scene = null;
  var camera = null;
  var sunLight = null;
  var hemiLight = null;
  var fog = null;
  var zoneGroup = null;
  var particleSystem = null;
  var particleGeo = null;
  var currentBuiltZoneId = null;

  // Dynamic era-responsive references per zone
  var eraHooks = {
    groundMat: null,
    foliageMats: [],
    pineMats: [],
    growingTrees: [],
    nscArch: null,
    oldChimney: null,
    waterMesh: null,
    waterBaseY: -0.2,
    hotspots3D: [],
    wildlife3D: [],
    ferrisWheel: null,
    lights: []
  };

  // Cached procedural PBR textures
  var texCache = {};

  function lerp(a, b, t) { return a + (b - a) * t; }

  function lerpRGB(c1, c2, t) {
    return new THREE_REF.Color(
      lerp(c1[0], c2[0], t) / 255,
      lerp(c1[1], c2[1], t) / 255,
      lerp(c1[2], c2[2], t) / 255
    );
  }

  function eraRGB(c1986, c2000, c2026, tb) {
    if (tb <= 1) return lerpRGB(c1986, c2000, tb);
    return lerpRGB(c2000, c2026, tb - 1);
  }

  function makeCanvasTexture(size, drawFn, repeatX, repeatY) {
    var c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    var g = c.getContext("2d");
    drawFn(g, size);
    var tex = new THREE_REF.CanvasTexture(c);
    tex.wrapS = THREE_REF.RepeatWrapping;
    tex.wrapT = THREE_REF.RepeatWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    tex.anisotropy = 4;
    return tex;
  }

  function initTextures() {
    if (texCache.ready) return;
    texCache.ready = true;

    // 1. Ground: soil, cracked moss, gravel noise
    texCache.ground = makeCanvasTexture(512, function (g, s) {
      g.fillStyle = "#5a5c4d";
      g.fillRect(0, 0, s, s);
      for (var i = 0; i < 6000; i++) {
        var x = Math.random() * s;
        var y = Math.random() * s;
        var r = 1 + Math.random() * 4;
        var v = 65 + Math.floor(Math.random() * 55);
        g.fillStyle = "rgba(" + v + "," + (v + 6) + "," + (v - 8) + ",0.35)";
        g.fillRect(x, y, r, r);
      }
      // Subtle moss / dirt patches
      for (var j = 0; j < 45; j++) {
        var px = Math.random() * s;
        var py = Math.random() * s;
        var pr = 18 + Math.random() * 45;
        var grd = g.createRadialGradient(px, py, 2, px, py, pr);
        grd.addColorStop(0, "rgba(52,68,42,0.38)");
        grd.addColorStop(1, "rgba(52,68,42,0)");
        g.fillStyle = grd;
        g.beginPath();
        g.arc(px, py, pr, 0, Math.PI * 2);
        g.fill();
      }
    }, 24, 24);

    // 2. Cracked Asphalt Road
    texCache.asphalt = makeCanvasTexture(512, function (g, s) {
      g.fillStyle = "#3a3d3b";
      g.fillRect(0, 0, s, s);
      for (var i = 0; i < 5000; i++) {
        var v = 42 + Math.floor(Math.random() * 35);
        g.fillStyle = "rgba(" + v + "," + v + "," + (v + 2) + ",0.45)";
        g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
      // Faded dashed center line
      g.fillStyle = "rgba(210,205,180,0.35)";
      g.fillRect(s * 0.48, 20, s * 0.04, s * 0.4);
      // Cracks
      g.strokeStyle = "rgba(20,22,20,0.65)";
      g.lineWidth = 2;
      for (var c = 0; c < 10; c++) {
        g.beginPath();
        var cx = Math.random() * s;
        var cy = Math.random() * s;
        g.moveTo(cx, cy);
        for (var seg = 0; seg < 4; seg++) {
          cx += (Math.random() - 0.5) * 45;
          cy += Math.random() * 35;
          g.lineTo(cx, cy);
        }
        g.stroke();
      }
    }, 1, 14);

    // 3. Weathered Soviet Concrete Panel Facade (with broken windows)
    texCache.apartment = makeCanvasTexture(512, function (g, s) {
      g.fillStyle = "#7a7e78";
      g.fillRect(0, 0, s, s);
      // Panel joints
      g.strokeStyle = "rgba(40,44,42,0.5)";
      g.lineWidth = 3;
      for (var y = 0; y < s; y += 64) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
      }
      for (var x = 0; x < s; x += 128) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke();
      }
      // Rain grime streaks
      for (var st = 0; st < 80; st++) {
        g.fillStyle = "rgba(35,38,34,0.14)";
        g.fillRect(Math.random() * s, Math.random() * s, 4 + Math.random() * 14, 30 + Math.random() * 90);
      }
      // Recessed dark windows
      for (var row = 0; row < 4; row++) {
        for (var col = 0; col < 4; col++) {
          var wx = col * 128 + 26;
          var wy = row * 128 + 28;
          g.fillStyle = "#141917";
          g.fillRect(wx, wy, 76, 68);
          // Window mullions
          g.strokeStyle = "#525852";
          g.lineWidth = 3;
          g.strokeRect(wx, wy, 76, 68);
          g.beginPath();
          g.moveTo(wx + 38, wy); g.lineTo(wx + 38, wy + 68);
          g.moveTo(wx, wy + 24); g.lineTo(wx + 76, wy + 24);
          g.stroke();
          // Concrete sill
          g.fillStyle = "#626660";
          g.fillRect(wx - 4, wy + 68, 84, 8);
        }
      }
    }, 2, 2);

    // 4. Raw Industrial Concrete
    texCache.concrete = makeCanvasTexture(256, function (g, s) {
      g.fillStyle = "#6e716c";
      g.fillRect(0, 0, s, s);
      for (var i = 0; i < 2400; i++) {
        var v = 80 + Math.floor(Math.random() * 45);
        g.fillStyle = "rgba(" + v + "," + v + "," + (v - 4) + ",0.35)";
        g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
      g.strokeStyle = "rgba(35,38,35,0.35)";
      g.lineWidth = 2;
      g.strokeRect(2, 2, s - 4, s - 4);
    }, 3, 3);

    // 5. Corrugated Steel (NSC Arch)
    texCache.nscMetal = makeCanvasTexture(256, function (g, s) {
      g.fillStyle = "#7a858c";
      g.fillRect(0, 0, s, s);
      for (var x = 0; x < s; x += 8) {
        g.fillStyle = x % 16 === 0 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.16)";
        g.fillRect(x, 0, 4, s);
      }
      g.strokeStyle = "rgba(30,36,40,0.35)";
      g.lineWidth = 2;
      for (var y = 0; y < s; y += 64) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke();
      }
    }, 8, 4);

    // 6. Bark
    texCache.bark = makeCanvasTexture(128, function (g, s) {
      g.fillStyle = "#483a30";
      g.fillRect(0, 0, s, s);
      for (var i = 0; i < 200; i++) {
        g.fillStyle = Math.random() > 0.5 ? "rgba(25,20,16,0.5)" : "rgba(95,80,68,0.3)";
        g.fillRect(Math.random() * s, Math.random() * s, 3, 18 + Math.random() * 24);
      }
    }, 1, 3);

    // 7. Radiation Warning Sign
    texCache.radSign = makeCanvasTexture(256, function (g, s) {
      g.fillStyle = "#c99b2e";
      g.fillRect(0, 0, s, s);
      g.strokeStyle = "#1a1815";
      g.lineWidth = 12;
      g.strokeRect(10, 10, s - 20, s - 20);
      // Trefoil
      g.fillStyle = "#1a1815";
      g.beginPath();
      g.arc(s / 2, s * 0.44, 14, 0, Math.PI * 2);
      g.fill();
      for (var k = 0; k < 3; k++) {
        var a0 = k * (Math.PI * 2 / 3) - Math.PI / 6;
        g.beginPath();
        g.moveTo(s / 2, s * 0.44);
        g.arc(s / 2, s * 0.44, 58, a0, a0 + Math.PI / 3);
        g.closePath();
        g.fill();
      }
      g.fillStyle = "#c99b2e";
      g.beginPath();
      g.arc(s / 2, s * 0.44, 21, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#1a1815";
      g.beginPath();
      g.arc(s / 2, s * 0.44, 12, 0, Math.PI * 2);
      g.fill();
      g.font = "bold 28px sans-serif";
      g.textAlign = "center";
      g.fillText("ЗОНА / ZONE", s / 2, s * 0.84);
      // Weathering
      for (var w = 0; w < 220; w++) {
        g.fillStyle = "rgba(85,52,32,0.22)";
        g.fillRect(Math.random() * s, Math.random() * s, 4, 4);
      }
    }, 1, 1);

    // 8. Water ripples
    texCache.water = makeCanvasTexture(256, function (g, s) {
      g.fillStyle = "#2b4a4e";
      g.fillRect(0, 0, s, s);
      for (var i = 0; i < 160; i++) {
        g.fillStyle = "rgba(180,220,225,0.12)";
        g.fillRect(Math.random() * s, Math.random() * s, 24 + Math.random() * 32, 2);
      }
    }, 12, 12);
  }

  function init(canvas) {
    if (!THREE_REF) return false;
    initTextures();

    renderer = new THREE_REF.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE_REF.PCFSoftShadowMap;
    renderer.toneMapping = THREE_REF.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    scene = new THREE_REF.Scene();
    fog = new THREE_REF.FogExp2(0x3a4840, 0.016);
    scene.fog = fog;
    scene.background = new THREE_REF.Color(0x3a4840);

    camera = new THREE_REF.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.2, 260);
    camera.rotation.order = "YXZ";

    hemiLight = new THREE_REF.HemisphereLight(0xb8cbb8, 0x2d352a, 0.72);
    scene.add(hemiLight);

    sunLight = new THREE_REF.DirectionalLight(0xffe6c4, 1.15);
    sunLight.position.set(36, 48, 28);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 160;
    sunLight.shadow.camera.left = -65;
    sunLight.shadow.camera.right = 65;
    sunLight.shadow.camera.top = 65;
    sunLight.shadow.camera.bottom = -65;
    scene.add(sunLight);

    // Floating 3D atmospheric ash / pollen particles
    var pCount = 320;
    var pPos = new Float32Array(pCount * 3);
    for (var i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 90;
      pPos[i * 3 + 1] = 0.5 + Math.random() * 18;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    particleGeo = new THREE_REF.BufferGeometry();
    particleGeo.setAttribute("position", new THREE_REF.BufferAttribute(pPos, 3));
    var pMat = new THREE_REF.PointsMaterial({
      color: 0xd8dfd0,
      size: 0.16,
      transparent: true,
      opacity: 0.55
    });
    particleSystem = new THREE_REF.Points(particleGeo, pMat);
    scene.add(particleSystem);

    zoneGroup = new THREE_REF.Group();
    scene.add(zoneGroup);

    resize(window.innerWidth, window.innerHeight);
    return true;
  }

  function resize(w, h) {
    if (!renderer || !camera) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function clearZoneGroup() {
    while (zoneGroup.children.length > 0) {
      var child = zoneGroup.children[0];
      zoneGroup.remove(child);
    }
    eraHooks = {
      groundMat: null,
      foliageMats: [],
      pineMats: [],
      growingTrees: [],
      nscArch: null,
      oldChimney: null,
      waterMesh: null,
      waterBaseY: -0.2,
      hotspots3D: [],
      wildlife3D: [],
      ferrisWheel: null,
      lights: []
    };
  }

  function addTree(parent, x, z, scale, isPine, growsWithEra) {
    var g = new THREE_REF.Group();
    g.position.set(x, 0, z);
    var trunkH = (isPine ? 6.5 : 4.2) * scale;
    var trunkGeo = new THREE_REF.CylinderGeometry(0.14 * scale, 0.28 * scale, trunkH, 6);
    var trunkMat = new THREE_REF.MeshStandardMaterial({ map: texCache.bark, roughness: 0.95 });
    var trunk = new THREE_REF.Mesh(trunkGeo, trunkMat);
    trunk.position.y = trunkH * 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    if (isPine) {
      var pMat = new THREE_REF.MeshStandardMaterial({ color: 0x3b4e32, roughness: 0.9 });
      eraHooks.pineMats.push(pMat);
      for (var tier = 0; tier < 3; tier++) {
        var cone = new THREE_REF.Mesh(
          new THREE_REF.ConeGeometry((2.1 - tier * 0.45) * scale, 3.0 * scale, 7),
          pMat
        );
        cone.position.y = trunkH * 0.55 + tier * 1.65 * scale;
        cone.castShadow = true;
        g.add(cone);
      }
    } else {
      var fMat = new THREE_REF.MeshStandardMaterial({ color: 0x365b35, roughness: 0.88 });
      eraHooks.foliageMats.push(fMat);
      var crown = new THREE_REF.Mesh(new THREE_REF.DodecahedronGeometry(2.1 * scale, 1), fMat);
      crown.position.y = trunkH + 0.8 * scale;
      crown.scale.set(1.1, 0.92, 1.0);
      crown.castShadow = true;
      g.add(crown);
    }

    if (growsWithEra) {
      eraHooks.growingTrees.push({ mesh: g, baseScale: scale });
    }
    parent.add(g);
    return g;
  }

  function addBox(parent, w, h, d, x, y, z, mat, castShadow) {
    var m = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (castShadow !== false) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    parent.add(m);
    return m;
  }

  function addPerimeterForest(parent, radius, count, isRedForest) {
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + (Math.sin(i * 17.3) * 0.12);
      var r = radius + (Math.abs(Math.sin(i * 9.7)) * 22);
      var x = Math.cos(ang) * r;
      var z = Math.sin(ang) * r;
      var sc = 0.85 + Math.abs(Math.cos(i * 5.1)) * 0.85;
      addTree(parent, x, z, sc, isRedForest || (i % 3 !== 0), false);
    }
  }

  function makeWildlifeSprite(emoji, label) {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 192;
    var g = c.getContext("2d");
    g.font = "96px sans-serif";
    g.textAlign = "center";
    g.fillText(emoji, 128, 108);
    g.fillStyle = "rgba(12, 18, 15, 0.72)";
    g.fillRect(36, 130, 184, 38);
    g.font = "bold 24px 'Noto Sans TC', sans-serif";
    g.fillStyle = "#e8f2e4";
    g.fillText(label, 128, 158);
    var tex = new THREE_REF.CanvasTexture(c);
    var mat = new THREE_REF.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    var sp = new THREE_REF.Sprite(mat);
    sp.scale.set(3.2, 2.4, 1);
    return sp;
  }

  function makeLabelSprite(text, isAnchor) {
    var c = document.createElement("canvas");
    c.width = 512;
    c.height = 96;
    var g = c.getContext("2d");
    g.fillStyle = isAnchor ? "rgba(164, 85, 47, 0.85)" : "rgba(15, 24, 19, 0.85)";
    g.fillRect(16, 16, 480, 64);
    g.strokeStyle = isAnchor ? "#f0bc58" : "#8aa36c";
    g.lineWidth = 4;
    g.strokeRect(16, 16, 480, 64);
    g.font = "bold 28px 'Noto Sans TC', sans-serif";
    g.fillStyle = "#f4f7f2";
    g.textAlign = "center";
    g.fillText(text, 256, 58);
    var tex = new THREE_REF.CanvasTexture(c);
    var mat = new THREE_REF.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    var sp = new THREE_REF.Sprite(mat);
    sp.scale.set(4.8, 0.9, 1);
    return sp;
  }

  function buildZone(zone) {
    clearZoneGroup();
    currentBuiltZoneId = zone.id;

    // Ground plane
    var groundMat = new THREE_REF.MeshStandardMaterial({
      map: texCache.ground,
      color: 0x7c8674,
      roughness: 0.95,
      metalness: 0.02
    });
    eraHooks.groundMat = groundMat;
    var ground = new THREE_REF.Mesh(new THREE_REF.PlaneGeometry(240, 240, 24, 24), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    zoneGroup.add(ground);

    var asphaltMat = new THREE_REF.MeshStandardMaterial({ map: texCache.asphalt, roughness: 0.88 });
    var concreteMat = new THREE_REF.MeshStandardMaterial({ map: texCache.concrete, roughness: 0.9 });
    var aptMat = new THREE_REF.MeshStandardMaterial({ map: texCache.apartment, roughness: 0.85 });
    var rustSteelMat = new THREE_REF.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.78, metalness: 0.45 });
    var darkSteelMat = new THREE_REF.MeshStandardMaterial({ color: 0x3b4244, roughness: 0.65, metalness: 0.55 });
    var signMat = new THREE_REF.MeshStandardMaterial({ map: texCache.radSign, roughness: 0.6 });

    if (zone.id === "checkpoint") {
      // Asphalt entrance road
      var road = new THREE_REF.Mesh(new THREE_REF.PlaneGeometry(9, 110), asphaltMat);
      road.rotation.x = -Math.PI / 2;
      road.position.y = 0.03;
      road.receiveShadow = true;
      zoneGroup.add(road);

      // Guardhouse
      addBox(zoneGroup, 6.5, 3.8, 5, -7.5, 1.9, -10, concreteMat);
      addBox(zoneGroup, 7.2, 0.4, 5.8, -7.5, 4.0, -10, darkSteelMat);
      var winLight = new THREE_REF.PointLight(0xffcb78, 1.4, 18);
      winLight.position.set(-4.0, 2.4, -10);
      zoneGroup.add(winLight);

      // Barrier gate pole
      var pole = addBox(zoneGroup, 8.2, 0.22, 0.22, -0.5, 1.35, -10, new THREE_REF.MeshStandardMaterial({ color: 0xb83a2c, roughness: 0.5 }));
      pole.rotation.z = 0.22;

      // Perimeter barbed wire fence posts
      for (var fx = -34; fx <= 34; fx += 4.5) {
        if (Math.abs(fx) < 5) continue;
        addBox(zoneGroup, 0.16, 3.2, 0.16, fx, 1.6, -12, darkSteelMat);
      }
      // Radiation Warning Sign
      addBox(zoneGroup, 0.15, 2.6, 0.15, 5.8, 1.3, -8, darkSteelMat);
      addBox(zoneGroup, 1.8, 1.8, 0.12, 5.8, 2.2, -7.9, signMat);

      // Overgrowing saplings along fence
      for (var st = 0; st < 12; st++) {
        addTree(zoneGroup, (st % 2 === 0 ? -1 : 1) * (8 + st * 1.4), -16 + st * 2.5, 0.65, false, true);
      }
      addPerimeterForest(zoneGroup, 34, 42, false);

    } else if (zone.id === "pripyat") {
      // Wide cracked concrete plaza
      var plaza = new THREE_REF.Mesh(new THREE_REF.PlaneGeometry(54, 62), asphaltMat);
      plaza.rotation.x = -Math.PI / 2;
      plaza.position.set(0, 0.03, -12);
      plaza.receiveShadow = true;
      zoneGroup.add(plaza);

      // Iconic 3D Pripyat Ferris Wheel
      var fwGroup = new THREE_REF.Group();
      fwGroup.position.set(0, 0, -24);
      // A-frame legs
      var legGeo = new THREE_REF.CylinderGeometry(0.28, 0.38, 17, 6);
      var leg1 = new THREE_REF.Mesh(legGeo, darkSteelMat);
      leg1.position.set(-4.2, 8.0, 0); leg1.rotation.z = -0.25; leg1.castShadow = true;
      var leg2 = new THREE_REF.Mesh(legGeo, darkSteelMat);
      leg2.position.set(4.2, 8.0, 0); leg2.rotation.z = 0.25; leg2.castShadow = true;
      fwGroup.add(leg1, leg2);

      // Rotating Wheel Rim + Spokes + 12 Yellow Cabins
      var wheel = new THREE_REF.Group();
      wheel.position.set(0, 15.5, 0);
      var rim = new THREE_REF.Mesh(new THREE_REF.TorusGeometry(10.5, 0.32, 8, 32), rustSteelMat);
      rim.castShadow = true;
      wheel.add(rim);
      var innerRim = new THREE_REF.Mesh(new THREE_REF.TorusGeometry(6.2, 0.18, 6, 24), darkSteelMat);
      wheel.add(innerRim);

      var cabinMat = new THREE_REF.MeshStandardMaterial({ color: 0xc9a336, roughness: 0.72, metalness: 0.25 });
      for (var sp = 0; sp < 12; sp++) {
        var ang = (sp / 12) * Math.PI * 2;
        var spoke = new THREE_REF.Mesh(new THREE_REF.CylinderGeometry(0.08, 0.08, 21, 5), darkSteelMat);
        spoke.rotation.z = ang;
        wheel.add(spoke);
        var cx = Math.cos(ang) * 10.5;
        var cy = Math.sin(ang) * 10.5;
        var cab = new THREE_REF.Mesh(new THREE_REF.BoxGeometry(1.4, 1.3, 1.6), cabinMat);
        cab.position.set(cx, cy, 0);
        cab.castShadow = true;
        wheel.add(cab);
      }
      fwGroup.add(wheel);
      eraHooks.ferrisWheel = wheel;
      zoneGroup.add(fwGroup);

      // Flanking 9-story Soviet Apartment Blocks
      addBox(zoneGroup, 22, 24, 12, -26, 12, -22, aptMat);
      addBox(zoneGroup, 20, 20, 12, 26, 10, -20, aptMat);
      addBox(zoneGroup, 18, 14, 11, -24, 7, 10, aptMat);

      // Saplings breaking through the asphalt plaza in 2000-2026
      var sapCoords = [[-9, -6], [8, -10], [-12, -16], [13, -18], [-5, -18], [6, -4], [-14, 2], [11, 4]];
      sapCoords.forEach(function (pt) {
        addTree(zoneGroup, pt[0], pt[1], 0.85, false, true);
      });
      addPerimeterForest(zoneGroup, 42, 46, false);

    } else if (zone.id === "red_forest") {
      // Dirt path winding into dense Red Forest
      for (var t = 0; t < 68; t++) {
        var ang = (t * 2.39996);
        var dist = 7 + Math.sqrt(t) * 5.2;
        var tx = Math.cos(ang) * dist;
        var tz = Math.sin(ang) * dist - 8;
        if (Math.abs(tx) < 3.5 && tz > -20 && tz < 14) continue; // Clear walking path
        addTree(zoneGroup, tx, tz, 0.9 + (t % 4) * 0.22, t % 3 !== 0, t % 3 === 0);
      }
      // Radiation Sign near trail
      addBox(zoneGroup, 0.14, 2.4, 0.14, 4.2, 1.2, -9, darkSteelMat);
      addBox(zoneGroup, 1.6, 1.6, 0.1, 4.2, 2.0, -8.9, signMat);

    } else if (zone.id === "duga") {
      // Colossal Duga Radar Steel Lattice Wall
      var dugaGroup = new THREE_REF.Group();
      dugaGroup.position.set(0, 0, -28);
      for (var col = -30; col <= 30; col += 6) {
        addBox(dugaGroup, 0.7, 42, 0.7, col, 21, 0, rustSteelMat);
        addBox(dugaGroup, 0.5, 42, 0.5, col, 21, -5, darkSteelMat);
      }
      for (var row = 4; row <= 40; row += 4.5) {
        addBox(dugaGroup, 62, 0.45, 0.45, 0, row, 0, rustSteelMat);
        addBox(dugaGroup, 62, 0.35, 0.35, 0, row, -5, darkSteelMat);
      }
      // Concrete control bunker
      addBox(zoneGroup, 14, 5.5, 9, -14, 2.75, -10, concreteMat);
      zoneGroup.add(dugaGroup);
      addPerimeterForest(zoneGroup, 38, 44, false);

    } else if (zone.id === "cooling_pond") {
      // Concrete embankment walkway on south side
      addBox(zoneGroup, 90, 2.2, 14, 0, 0.4, 8, concreteMat);
      // Reflective water body to the north
      var waterMat = new THREE_REF.MeshStandardMaterial({
        map: texCache.water,
        color: 0x3a6468,
        roughness: 0.18,
        metalness: 0.35
      });
      var water = new THREE_REF.Mesh(new THREE_REF.PlaneGeometry(160, 110), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.9, -46);
      zoneGroup.add(water);
      eraHooks.waterMesh = water;
      eraHooks.waterBaseY = 0.9;

      // Reeds along shore growing in 2026
      for (var rd = -28; rd <= 28; rd += 4) {
        addTree(zoneGroup, rd, -2.5 - Math.abs(Math.sin(rd)) * 3, 0.45, false, true);
      }
      addPerimeterForest(zoneGroup, 48, 36, false);

    } else if (zone.id === "nsc") {
      // Wide industrial concrete apron facing Reactor #4
      var apron = new THREE_REF.Mesh(new THREE_REF.PlaneGeometry(70, 56), asphaltMat);
      apron.rotation.x = -Math.PI / 2;
      apron.position.set(0, 0.03, -8);
      apron.receiveShadow = true;
      zoneGroup.add(apron);

      // Old 1986 Sarcophagus core structure
      addBox(zoneGroup, 26, 16, 18, 0, 8, -28, concreteMat);
      // Iconic Red & White Ventilation Chimney (fades out in 2026)
      var chimGroup = new THREE_REF.Group();
      chimGroup.position.set(8, 16, -28);
      var chimRed = new THREE_REF.MeshStandardMaterial({ color: 0x9b362b, roughness: 0.7 });
      var chimWhite = new THREE_REF.MeshStandardMaterial({ color: 0xd8d5cc, roughness: 0.7 });
      for (var seg = 0; seg < 6; seg++) {
        var cyl = new THREE_REF.Mesh(
          new THREE_REF.CylinderGeometry(1.1 - seg * 0.07, 1.2 - seg * 0.07, 3.2, 10),
          seg % 2 === 0 ? chimRed : chimWhite
        );
        cyl.position.y = seg * 3.2 + 1.6;
        chimGroup.add(cyl);
      }
      zoneGroup.add(chimGroup);
      eraHooks.oldChimney = chimGroup;

      // Giant Metallic New Safe Confinement Arch (slides over Reactor #4 in 2016-2026)
      var archGeo = new THREE_REF.CylinderGeometry(21, 21, 28, 24, 1, false, 0, Math.PI);
      var archMat = new THREE_REF.MeshStandardMaterial({
        map: texCache.nscMetal,
        color: 0x8a9aa4,
        roughness: 0.42,
        metalness: 0.65,
        side: THREE_REF.DoubleSide
      });
      var archMesh = new THREE_REF.Mesh(archGeo, archMat);
      archMesh.rotation.z = Math.PI / 2;
      archMesh.rotation.y = Math.PI / 2;
      archMesh.position.set(0, 0, -28);
      archMesh.castShadow = true;
      zoneGroup.add(archMesh);
      eraHooks.nscArch = archMesh;

      // Industrial floodlight
      var indLight = new THREE_REF.PointLight(0xffd284, 1.8, 45);
      indLight.position.set(0, 12, -12);
      zoneGroup.add(indLight);

      addPerimeterForest(zoneGroup, 48, 32, false);

    } else if (zone.id === "chernobyl_town") {
      // Town Square & Archive Hall
      var sq = new THREE_REF.Mesh(new THREE_REF.PlaneGeometry(46, 46), asphaltMat);
      sq.rotation.x = -Math.PI / 2;
      sq.position.set(0, 0.03, -8);
      sq.receiveShadow = true;
      zoneGroup.add(sq);

      // Archive Hall
      addBox(zoneGroup, 20, 9, 12, -14, 4.5, -20, aptMat);
      // Liquidators Monument ("To Those Who Saved the World")
      addBox(zoneGroup, 6, 1.2, 6, 10, 0.6, -14, concreteMat);
      addBox(zoneGroup, 2.2, 5.2, 2.2, 10, 3.8, -14, rustSteelMat);
      var monLight = new THREE_REF.PointLight(0xffca7a, 1.5, 22);
      monLight.position.set(10, 6.5, -10);
      zoneGroup.add(monLight);

      addPerimeterForest(zoneGroup, 36, 40, false);
    }

    // Build 3D World Hotspots for this zone (mapped to walkable x,z positions)
    var hsPositions = [
      { x: -11, z: -7 },
      { x: 0, z: -13 },
      { x: 11, z: -7 }
    ];
    zone.hotspots.forEach(function (hs, idx) {
      var pos = hsPositions[idx % hsPositions.length];
      hs.worldX = pos.x;
      hs.worldZ = pos.z;

      var isAnchor = hs.type === "anchor";
      var g = new THREE_REF.Group();
      g.position.set(pos.x, 0, pos.z);

      var ring = new THREE_REF.Mesh(
        new THREE_REF.RingGeometry(0.65, 0.92, 24),
        new THREE_REF.MeshBasicMaterial({
          color: isAnchor ? 0xe0a63b : 0xcf6e3e,
          side: THREE_REF.DoubleSide,
          transparent: true,
          opacity: 0.85
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(ring);

      var beam = new THREE_REF.Mesh(
        new THREE_REF.CylinderGeometry(0.06, 0.14, 2.6, 8),
        new THREE_REF.MeshBasicMaterial({
          color: isAnchor ? 0xe0a63b : 0x8aa36c,
          transparent: true,
          opacity: 0.42
        })
      );
      beam.position.y = 1.3;
      g.add(beam);

      var label = makeLabelSprite(hs.title, isAnchor);
      label.position.y = 3.1;
      g.add(label);

      zoneGroup.add(g);
      eraHooks.hotspots3D.push({ group: g, ring: ring, beam: beam, hs: hs });
    });

    // Build 3D Wildlife Sprites (appear gently in 2000-2026)
    (zone.wildlife || []).forEach(function (spName, idx) {
      var sp = window.ZONE_DATA.wildlife.find(function (w) { return w.name === spName; });
      if (!sp) return;
      var sprite = makeWildlifeSprite(sp.icon, sp.name);
      var bx = (idx % 2 === 0 ? -16 : 16);
      var bz = -20 - idx * 8;
      sprite.position.set(bx, 1.3, bz);
      zoneGroup.add(sprite);
      eraHooks.wildlife3D.push({ sprite: sprite, baseX: bx, baseZ: bz, phase: idx * 2.1 });
    });
  }

  function updateEraVisuals(tb, zoneId, nowSec) {
    // Sky, Fog, Sun Color shift smoothly across 1986 -> 2000 -> 2026
    var fogCol = eraRGB([96, 82, 74], [116, 122, 102], [86, 118, 98], tb);
    if (zoneId === "red_forest" && tb < 1.1) {
      fogCol = eraRGB([124, 72, 54], [112, 106, 84], [82, 118, 92], tb);
    }
    scene.background.copy(fogCol);
    fog.color.copy(fogCol);
    fog.density = lerp(0.022, 0.012, tb / 2);

    var sunCol = eraRGB([235, 178, 138], [238, 232, 200], [242, 250, 232], tb);
    sunLight.color.copy(sunCol);
    sunLight.intensity = lerp(0.85, 1.32, tb / 2);

    if (eraHooks.groundMat) {
      eraHooks.groundMat.color.copy(eraRGB([120, 112, 102], [134, 140, 108], [92, 132, 92], tb));
    }

    // Pine foliage: Red Forest dead rust-red in 1986 -> recovering green in 2026
    var pineCol = zoneId === "red_forest"
      ? eraRGB([152, 62, 36], [108, 86, 54], [46, 98, 56], tb)
      : eraRGB([62, 68, 56], [68, 88, 58], [38, 92, 52], tb);
    for (var i = 0; i < eraHooks.pineMats.length; i++) {
      eraHooks.pineMats[i].color.copy(pineCol);
    }

    var broadCol = eraRGB([84, 78, 62], [88, 116, 68], [44, 116, 62], tb);
    for (var j = 0; j < eraHooks.foliageMats.length; j++) {
      eraHooks.foliageMats[j].color.copy(broadCol);
    }

    // Overgrowing saplings physically grow from tiny sprouts in 1986 to full trees in 2026!
    var growthFactor = Math.max(0.08, tb / 2);
    for (var k = 0; k < eraHooks.growingTrees.length; k++) {
      var item = eraHooks.growingTrees[k];
      var s = item.baseScale * growthFactor;
      item.mesh.scale.set(s, s, s);
      item.mesh.visible = tb > 0.12;
    }

    // Reactor #4 NSC Arch physically glides into place between 2000 and 2026!
    if (eraHooks.nscArch) {
      var archBlend = Math.max(0, Math.min(1, (tb - 0.85) / 0.85));
      eraHooks.nscArch.visible = archBlend > 0.02;
      eraHooks.nscArch.position.x = (1 - archBlend) * 34;
    }
    if (eraHooks.oldChimney) {
      eraHooks.oldChimney.visible = tb < 1.55;
    }

    // Cooling Pond water level visibly recedes from 1986 to 2026
    if (eraHooks.waterMesh) {
      eraHooks.waterMesh.position.y = eraHooks.waterBaseY - tb * 0.55;
      texCache.water.offset.x = (nowSec * 0.015) % 1;
      texCache.water.offset.y = (nowSec * 0.01) % 1;
    }

    // Gentle wind sway on Ferris wheel
    if (eraHooks.ferrisWheel) {
      eraHooks.ferrisWheel.rotation.z = Math.sin(nowSec * 0.25) * 0.04;
    }

    // Hotspot pulse
    for (var hIdx = 0; hIdx < eraHooks.hotspots3D.length; hIdx++) {
      var ho = eraHooks.hotspots3D[hIdx];
      var sc = 1 + Math.sin(nowSec * 3.5 + hIdx) * 0.14;
      ho.ring.scale.set(sc, sc, 1);
    }

    // Wildlife fade in & roam in 2000-2026
    var wildOpacity = Math.max(0, Math.min(0.95, (tb - 0.65) * 0.9));
    for (var wIdx = 0; wIdx < eraHooks.wildlife3D.length; wIdx++) {
      var wo = eraHooks.wildlife3D[wIdx];
      wo.sprite.visible = wildOpacity > 0.05;
      wo.sprite.material.opacity = wildOpacity;
      wo.sprite.position.x = wo.baseX + Math.sin(nowSec * 0.35 + wo.phase) * 4.5;
      wo.sprite.position.y = 1.3 + Math.abs(Math.sin(nowSec * 2.1 + wo.phase)) * 0.18;
    }
  }

  function render(state, dt, nowSec) {
    if (!renderer || !scene || !camera) return;
    if (currentBuiltZoneId !== state.currentZone.id) {
      buildZone(state.currentZone);
    }

    // First-person camera transform + subtle walking head-bob
    var bob = state.isMoving ? Math.sin(nowSec * 9.5) * 0.065 : Math.sin(nowSec * 1.4) * 0.012;
    camera.position.set(state.posX, 1.72 + bob, state.posZ);
    camera.rotation.y = state.yaw;
    camera.rotation.x = state.pitch;

    // Drift 3D particles around player
    if (particleGeo) {
      var arr = particleGeo.attributes.position.array;
      for (var i = 0; i < arr.length; i += 3) {
        arr[i] -= 0.45 * dt;
        arr[i + 1] -= 0.22 * dt;
        if (arr[i + 1] < 0.2) arr[i + 1] = 16;
        if (arr[i] < state.posX - 45) arr[i] += 90;
        if (arr[i] > state.posX + 45) arr[i] -= 90;
      }
      particleGeo.attributes.position.needsUpdate = true;
    }

    updateEraVisuals(state.timeBlend, state.currentZone.id, nowSec);
    renderer.render(scene, camera);
  }

  return {
    init: init,
    resize: resize,
    render: render
  };
})();
