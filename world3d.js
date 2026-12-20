
import * as THREE from "https://esm.sh/three@0.170.0";
import { drawCubeSkin } from "./skins.js";

export const WORLD = {
  width: 3600,
  height: 2700,
  gridSize: 90,
  scale: 10,
};

// FIX: Export required by app.js
export function clampToWorld(x, y, size) {
  return {
    x: Math.max(0, Math.min(WORLD.width - size, x)),
    y: Math.max(0, Math.min(WORLD.height - size, y)),
  };
}

export const ZONES = [
  { name: "Central Plaza", x: 1350, y: 975, w: 900, h: 750, light: "#dbeafe", dark: "#1e3a5f", hexLight: 0xdbeafe, hexDark: 0x1e3a5f },
  { name: "Chill Park", x: 240, y: 220, w: 760, h: 620, light: "#dcfce7", dark: "#1b4332", hexLight: 0xdcfce7, hexDark: 0x1b4332 },
  { name: "Chat Lounge", x: 2600, y: 220, w: 760, h: 620, light: "#fef3c7", dark: "#4a3712", hexLight: 0xfef3c7, hexDark: 0x4a3712 },
  { name: "South Arena", x: 1350, y: 1960, w: 900, h: 520, light: "#f3e8ff", dark: "#3b2354", hexLight: 0xf3e8ff, hexDark: 0x3b2354 },
  { name: "Neon Arcade", x: 240, y: 1850, w: 760, h: 620, light: "#fce7f3", dark: "#4a1942", hexLight: 0xfce7f3, hexDark: 0x4a1942 },
  { name: "Sky Deck", x: 2600, y: 1850, w: 760, h: 620, light: "#e0f2fe", dark: "#0f2942", hexLight: 0xe0f2fe, hexDark: 0x0f2942 },
];

export const BUILDINGS = [
  { name: "Plaza Spire", x: 1710, y: 1260, w: 180, h: 180, height: 22, light: 0x94a3b8, dark: 0x475569, accent: 0x38bdf8 },
  { name: "Park Gazebo", x: 530, y: 440, w: 180, h: 180, height: 9, light: 0x86efac, dark: 0x166534, accent: 0xfbbf24 },
  { name: "Pine A", x: 330, y: 320, w: 70, h: 70, height: 14, light: 0x15803d, dark: 0x14532d, kind: "tree" },
  { name: "Pine B", x: 840, y: 660, w: 70, h: 70, height: 12, light: 0x15803d, dark: 0x14532d, kind: "tree" },
  { name: "Lounge Cafe", x: 2860, y: 410, w: 240, h: 220, height: 15, light: 0xfde68a, dark: 0x92400e, accent: 0xf97316 },
  { name: "Pillar NW", x: 1520, y: 2080, w: 90, h: 90, height: 16, light: 0xc084fc, dark: 0x581c87 },
  { name: "Pillar NE", x: 1990, y: 2080, w: 90, h: 90, height: 16, light: 0xc084fc, dark: 0x581c87 },
  { name: "Pillar SW", x: 1520, y: 2270, w: 90, h: 90, height: 16, light: 0xc084fc, dark: 0x581c87 },
  { name: "Pillar SE", x: 1990, y: 2270, w: 90, h: 90, height: 16, light: 0xc084fc, dark: 0x581c87 },
  { name: "Arcade Tower", x: 500, y: 2030, w: 240, h: 240, height: 28, light: 0xf472b6, dark: 0x831843, accent: 0x22d3ee },
  { name: "Observatory", x: 2850, y: 2020, w: 260, h: 260, height: 24, light: 0x7dd3fc, dark: 0x0369a1, accent: 0xe2e8f0 },
  { name: "Block N-W", x: 1120, y: 240, w: 220, h: 260, height: 20, light: 0xcbd5e1, dark: 0x334155, accent: 0x64748b },
  { name: "Block N-E", x: 2260, y: 240, w: 220, h: 260, height: 26, light: 0xcbd5e1, dark: 0x334155, accent: 0x64748b },
  { name: "Block W-M", x: 260, y: 1180, w: 240, h: 280, height: 18, light: 0xcbd5e1, dark: 0x334155, accent: 0x64748b },
  { name: "Block E-M", x: 3100, y: 1180, w: 240, h: 280, height: 22, light: 0xcbd5e1, dark: 0x334155, accent: 0x64748b },
];

export function resolveBuildingCollisions(x, y, size) {
  let nx = Math.max(0, Math.min(WORLD.width - size, x));
  let ny = Math.max(0, Math.min(WORLD.height - size, y));

  for (const b of BUILDINGS) {
    const overlapX = nx < b.x + b.w && nx + size > b.x;
    const overlapY = ny < b.y + b.h && ny + size > b.y;
    if (!overlapX || !overlapY) continue;

    const pushLeft = (nx + size) - b.x;
    const pushRight = (b.x + b.w) - nx;
    const pushTop = (ny + size) - b.y;
    const pushBottom = (b.y + b.h) - ny;
    const minPush = Math.min(pushLeft, pushRight, pushTop, pushBottom);

    if (minPush === pushLeft) nx = b.x - size;
    else if (minPush === pushRight) nx = b.x + b.w;
    else if (minPush === pushTop) ny = b.y - size;
    else ny = b.y + b.h;
  }

  return clampToWorld(nx, ny, size);
}

export function drawWorld2D(ctx, darkMode) {
  ctx.fillStyle = darkMode ? "#22252a" : "#eef2f6";
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  ctx.fillStyle = darkMode ? "#343840" : "#cbd5e1";
  ctx.fillRect(0, 1260, WORLD.width, 180);
  ctx.fillRect(1710, 0, 180, WORLD.height);

  ctx.font = "bold 22px Arial";

  for (const z of ZONES) {
    ctx.fillStyle = darkMode ? z.dark : z.light;
    ctx.fillRect(z.x, z.y, z.w, z.h);
    ctx.strokeStyle = darkMode ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.15)";
    ctx.lineWidth = 3;
    ctx.strokeRect(z.x, z.y, z.w, z.h);

    ctx.fillStyle = darkMode ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.55)";
    ctx.fillText(z.name, z.x + 18, z.y + 34);
  }

  ctx.strokeStyle = darkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= WORLD.width; x += WORLD.gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, WORLD.height);
    ctx.stroke();
  }

  for (let y = 0; y <= WORLD.height; y += WORLD.gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WORLD.width, y);
    ctx.stroke();
  }

  for (const b of BUILDINGS) {
    ctx.fillStyle = darkMode ? "#475569" : "#64748b";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = darkMode ? "#e2e8f0" : "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }

  ctx.strokeStyle = darkMode ? "#888" : "#333";
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);
  ctx.lineWidth = 1;
}

export function drawMinimap2D(ctx, players, playerName, canvasWidth, canvasHeight) {
  const mw = 168;
  const mh = 126;
  const mx = canvasWidth - mw - 14;
  const my = canvasHeight - mh - 14;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.58)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.strokeRect(mx, my, mw, mh);

  for (const z of ZONES) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(mx + z.x * sx, my + z.y * sy, z.w * sx, z.h * sy);
  }

  ctx.fillStyle = "rgba(255,255,255,0.45)";
  for (const b of BUILDINGS) {
    ctx.fillRect(mx + b.x * sx, my + b.y * sy, Math.max(2, b.w * sx), Math.max(2, b.h * sy));
  }

  for (const [name, p] of Object.entries(players)) {
    ctx.fillStyle = p.color || "#888";
    const size = p.size || 40;
    const r = name === playerName ? 4 : 3;
    ctx.beginPath();
    ctx.arc(mx + (p.x + size / 2) * sx, my + (p.y + size / 2) * sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function makeSkinTexture(color, skin, isSelf, darkMode) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");

  drawCubeSkin(ctx, 0, 0, 128, color, skin, isSelf, darkMode);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLabelSprite(text, darkMode) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");

  ctx.font = "bold 28px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = darkMode ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.85)";
  ctx.fillRect(16, 12, 224, 40);
  ctx.fillStyle = darkMode ? "#ffffff" : "#111111";
  ctx.fillText(text, 128, 32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(11, 2.75, 1);
  return sprite;
}

export function create3DWorld(container, initialDarkMode) {
  const scene = new THREE.Scene();
  const s = WORLD.scale;
  const w3 = WORLD.width / s;
  const h3 = WORLD.height / s;

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1500
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100vw";
  renderer.domElement.style.height = "100vh";

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(90, 140, 110);
  scene.add(dirLight);

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f6,
    roughness: 0.92,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w3, h3), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.95,
  });

  const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(w3, 18), roadMat);
  roadEW.rotation.x = -Math.PI / 2;
  roadEW.position.set(0, 0.03, 1350 / s - h3 / 2 + 9);
  scene.add(roadEW);

  const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(18, h3), roadMat);
  roadNS.rotation.x = -Math.PI / 2;
  roadNS.position.set(1710 / s - w3 / 2 + 9, 0.03, 0);
  scene.add(roadNS);

  const grid = new THREE.GridHelper(w3, 40, 0x94a3b8, 0xcbd5e1);
  grid.position.y = 0.02;
  scene.add(grid);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
  const wallH = 6;
  const wallT = 2.5;

  const walls = [
    [w3 + wallT, wallH, wallT, 0, wallH / 2, -h3 / 2],
    [w3 + wallT, wallH, wallT, 0, wallH / 2, h3 / 2],
    [wallT, wallH, h3, -w3 / 2, wallH / 2, 0],
    [wallT, wallH, h3, w3 / 2, wallH / 2, 0],
  ];

  for (const [bw, bh, bd, bx, by, bz] of walls) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), wallMat);
    m.position.set(bx, by, bz);
    scene.add(m);
  }

  const zoneMeshes = [];

  for (const z of ZONES) {
    const zw = z.w / s;
    const zh = z.h / s;
    const zx = (z.x + z.w / 2) / s - w3 / 2;
    const zz = (z.y + z.h / 2) / s - h3 / 2;

    const mat = new THREE.MeshStandardMaterial({
      color: initialDarkMode ? z.hexDark : z.hexLight,
      roughness: 0.95,
    });

    const pad = new THREE.Mesh(new THREE.PlaneGeometry(zw, zh), mat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(zx, 0.06, zz);
    scene.add(pad);
    zoneMeshes.push({ mesh: pad, data: z });

    const sign = makeLabelSprite(z.name, initialDarkMode);
    sign.position.set(zx, 3.2, zz - zh / 2 + 4);
    sign.scale.set(20, 5, 1);
    scene.add(sign);
  }

  const buildingMeshes = [];

  for (const b of BUILDINGS) {
    const bw = b.w / s;
    const bd = b.h / s;
    const bh = b.height || 16;
    const bx = (b.x + b.w / 2) / s - w3 / 2;
    const bz = (b.y + b.h / 2) / s - h3 / 2;

    const group = new THREE.Group();
    group.position.set(bx, 0, bz);

    if (b.kind === "tree") {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 1.1, bh * 0.45, 8),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );

      trunk.position.y = bh * 0.225;
      group.add(trunk);

      const foliageMat = new THREE.MeshStandardMaterial({
        color: initialDarkMode ? b.dark : b.light,
      });

      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(bw, bd) * 0.65, bh * 0.7, 7),
        foliageMat
      );

      foliage.position.y = bh * 0.68;
      group.add(foliage);
      buildingMeshes.push({ mat: foliageMat, light: b.light, dark: b.dark });
    } else {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: initialDarkMode ? b.dark : b.light,
        roughness: 0.75,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bodyMat);
      body.position.y = bh / 2;
      group.add(body);

      buildingMeshes.push({ mat: bodyMat, light: b.light, dark: b.dark });

      if (b.accent) {
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(bw * 1.06, 1.2, bd * 1.06),
          new THREE.MeshStandardMaterial({
            color: b.accent,
            roughness: 0.5,
          })
        );

        cap.position.y = bh + 0.6;
        group.add(cap);
      }
    }

    scene.add(group);
  }

  let isDark = initialDarkMode;

  function setTheme(dark) {
    isDark = dark;
    scene.background = new THREE.Color(dark ? 0x111827 : 0xdbeafe);
    scene.fog = new THREE.Fog(dark ? 0x111827 : 0xdbeafe, 130, 420);

    floorMat.color.setHex(dark ? 0x22252a : 0xeef2f6);
    roadMat.color.setHex(dark ? 0x343840 : 0xcbd5e1);
    wallMat.color.setHex(dark ? 0x475569 : 0x334155);

    for (const zm of zoneMeshes) {
      zm.mesh.material.color.setHex(dark ? zm.data.hexDark : zm.data.hexLight);
    }

    for (const bm of buildingMeshes) {
      bm.mat.color.setHex(dark ? bm.dark : bm.light);
    }
  }

  setTheme(initialDarkMode);

  const playerObjs = new Map();
  let cameraInitialized = false;

  const freeCam = {
    pos: new THREE.Vector3(0, 45, 75),
    yaw: 0,
    pitch: -0.45,
    initialized: false,
  };

  function syncPlayers(players, selfName) {
    const seen = new Set();

    for (const [name, p] of Object.entries(players)) {
      seen.add(name);

      const isSelf = name === selfName;
      const size = (p.size || 40) / s;
      const visualKey = `${p.color}|${p.skin || "solid"}|${isSelf}|${isDark}`;

      let obj = playerObjs.get(name);

      if (!obj) {
        const group = new THREE.Group();

        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1, 1, 1),
          new THREE.MeshStandardMaterial({
            map: makeSkinTexture(p.color, p.skin, isSelf, isDark),
          })
        );

        const label = makeLabelSprite(name, isDark);
        group.add(mesh);
        group.add(label);
        scene.add(group);

        obj = { group, mesh, label, key: visualKey };
        playerObjs.set(name, obj);
      } else if (obj.key !== visualKey) {
        obj.mesh.material.map?.dispose();
        obj.mesh.material.map = makeSkinTexture(p.color, p.skin, isSelf, isDark);
        obj.mesh.material.needsUpdate = true;

        obj.group.remove(obj.label);
        obj.label.material.map?.dispose();
        obj.label.material.dispose();

        obj.label = makeLabelSprite(name, isDark);
        obj.group.add(obj.label);
        obj.key = visualKey;
      }

      obj.mesh.scale.set(size, size, size);
      obj.mesh.position.y = size / 2;
      obj.label.position.y = size + 2.4;

      const wx = (p.x + (p.size || 40) / 2) / s - w3 / 2;
      const wz = (p.y + (p.size || 40) / 2) / s - h3 / 2;

      obj.group.position.set(wx, 0, wz);
    }

    for (const [name, obj] of playerObjs.entries()) {
      if (!seen.has(name)) {
        scene.remove(obj.group);
        obj.mesh.geometry.dispose();
        obj.mesh.material.map?.dispose();
        obj.mesh.material.dispose();
        obj.label.material.map?.dispose();
        obj.label.material.dispose();
        playerObjs.delete(name);
      }
    }
  }

  function resetFreeCamToPlayer(selfName) {
    const me = playerObjs.get(selfName);

    if (me) {
      freeCam.pos.set(
        me.group.position.x,
        24,
        me.group.position.z + 36
      );
    } else {
      freeCam.pos.set(0, 45, 75);
    }

    freeCam.yaw = 0;
    freeCam.pitch = -0.45;
    freeCam.initialized = true;
  }

  function updateFreeCam(moveVec, lookDelta, dtSpeed = 1.4) {
    if (!freeCam.initialized) {
      freeCam.initialized = true;
    }

    freeCam.yaw -= lookDelta.dx * 0.004;

    freeCam.pitch = Math.max(
      -Math.PI / 2 + 0.08,
      Math.min(
        Math.PI / 2 - 0.08,
        freeCam.pitch - lookDelta.dy * 0.004
      )
    );

    const forward = new THREE.Vector3(
      -Math.sin(freeCam.yaw) * Math.cos(freeCam.pitch),
      Math.sin(freeCam.pitch),
      -Math.cos(freeCam.yaw) * Math.cos(freeCam.pitch)
    ).normalize();

    const right = new THREE.Vector3()
      .crossVectors(forward, new THREE.Vector3(0, 1, 0))
      .normalize();

    freeCam.pos.addScaledVector(forward, moveVec.forward * dtSpeed);
    freeCam.pos.addScaledVector(right, moveVec.right * dtSpeed);

    freeCam.pos.y = Math.max(
      2,
      Math.min(220, freeCam.pos.y + moveVec.up * dtSpeed)
    );

    freeCam.pos.x = Math.max(
      -w3 / 2 - 10,
      Math.min(w3 / 2 + 10, freeCam.pos.x)
    );

    freeCam.pos.z = Math.max(
      -h3 / 2 - 10,
      Math.min(h3 / 2 + 10, freeCam.pos.z)
    );
  }

  function getCameraPose(selfName, mode3D) {
    const me = playerObjs.get(selfName);
    if (!me) return null;

    if (mode3D) {
      return {
        pos: new THREE.Vector3(
          me.group.position.x,
          22,
          me.group.position.z + 34
        ),
        look: new THREE.Vector3(
          me.group.position.x,
          2.5,
          me.group.position.z
        ),
      };
    }

    return {
      pos: new THREE.Vector3(
        me.group.position.x,
        128,
        me.group.position.z + 0.01
      ),
      look: new THREE.Vector3(
        me.group.position.x,
        0,
        me.group.position.z
      ),
    };
  }

  function render(selfName, transitionProgress = 1, targetIs3D = true, isFreeCam = false) {
    if (isFreeCam) {
      if (!freeCam.initialized) resetFreeCamToPlayer(selfName);

      const lookTarget = new THREE.Vector3(
        freeCam.pos.x - Math.sin(freeCam.yaw) * Math.cos(freeCam.pitch),
        freeCam.pos.y + Math.sin(freeCam.pitch),
        freeCam.pos.z - Math.cos(freeCam.yaw) * Math.cos(freeCam.pitch)
      );

      camera.position.copy(freeCam.pos);
      camera.lookAt(lookTarget);
    } else {
      freeCam.initialized = false;

      const me = playerObjs.get(selfName);

      if (me) {
        const fromPose = getCameraPose(selfName, !targetIs3D);
        const toPose = getCameraPose(selfName, targetIs3D);

        const t = Math.max(0, Math.min(1, transitionProgress));
        const smooth = t * t * (3 - 2 * t);

        const desiredPos = fromPose.pos.clone().lerp(toPose.pos, smooth);
        const desiredLook = fromPose.look.clone().lerp(toPose.look, smooth);

        if (!cameraInitialized) {
          camera.position.copy(desiredPos);
          camera.lookAt(desiredLook);
          cameraInitialized = true;
        } else if (t < 1) {
          camera.position.copy(desiredPos);
          camera.lookAt(desiredLook);
        } else {
          camera.position.lerp(desiredPos, 0.14);
          camera.lookAt(desiredLook);
        }
      }
    }

    renderer.render(scene, camera);
  }

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("resize", onResize);

  function dispose() {
    window.removeEventListener("resize", onResize);

    for (const obj of playerObjs.values()) {
      obj.mesh.geometry.dispose();
      obj.mesh.material.map?.dispose();
      obj.mesh.material.dispose();
      obj.label.material.map?.dispose();
      obj.label.material.dispose();
    }

    renderer.dispose();
    renderer.domElement.remove();
  }

  return {
    domElement: renderer.domElement,
    setTheme,
    syncPlayers,
    resetFreeCamToPlayer,
    updateFreeCam,
    render,
    dispose,
  };
}
