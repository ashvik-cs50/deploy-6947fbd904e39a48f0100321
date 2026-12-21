import * as THREE from "https://esm.sh/three@0.170.0";

// ==================================================
// WORLD DATA
// ==================================================

export const TILE_W = 3600;
export const TILE_H = 2700;

export const WORLD = {
  width: TILE_W,
  height: TILE_H,
  gridSize: 90
};

export function clampToWorld(x, y) {
  return { x, y };
}

export const ZONES = [
  { name: "Central Plaza", x: 1350, y: 975, w: 900, h: 750, color: 0x7e9fbb },
  { name: "Chill Park", x: 240, y: 220, w: 760, h: 620, color: 0x76ad83 },
  { name: "Chat Lounge", x: 2600, y: 220, w: 760, h: 620, color: 0xc49a78 },
  { name: "South Arena", x: 1350, y: 1960, w: 900, h: 520, color: 0x9c8bc4 },
  { name: "Neon Arcade", x: 240, y: 1850, w: 760, h: 620, color: 0x7b9fc9 },
  { name: "Sky Deck", x: 2600, y: 1850, w: 760, h: 620, color: 0x7eafb1 }
];

export const BUILDINGS = [
  { name: "Plaza Spire", x: 1680, y: 1200, w: 240, h: 240, height: 260, color: 0x647f9c },
  { name: "Park Gazebo", x: 510, y: 430, w: 180, h: 150, height: 90, color: 0xb8a078 },
  { name: "Lounge Cafe", x: 2800, y: 400, w: 260, h: 190, height: 130, color: 0xc28c68 },
  { name: "Arena Tower", x: 1650, y: 2080, w: 300, h: 180, height: 150, color: 0x8473ae },
  { name: "Arcade", x: 440, y: 2050, w: 300, h: 220, height: 180, color: 0x587da9 },
  { name: "Observatory", x: 2780, y: 2030, w: 280, h: 220, height: 210, color: 0x66969b },
  { name: "Library", x: 1050, y: 850, w: 180, h: 220, height: 130, color: 0x9d8b72 },
  { name: "Student Center", x: 2350, y: 850, w: 180, h: 220, height: 130, color: 0x9b9b79 }
];

// ==================================================
// 2D WORLD
// ==================================================

export function drawWorld2D(ctx, darkMode = false, tileX = 0, tileY = 0) {
  const ox = tileX * TILE_W;
  const oy = tileY * TILE_H;

  ctx.fillStyle = darkMode ? "#18232c" : "#dce8d9";
  ctx.fillRect(ox, oy, TILE_W, TILE_H);

  ctx.fillStyle = darkMode ? "#303a45" : "#b9c2c3";
  ctx.fillRect(ox, oy + 1250, TILE_W, 180);
  ctx.fillRect(ox + 1710, oy, 180, TILE_H);

  for (const zone of ZONES) {
    ctx.fillStyle = darkMode
      ? darkenColor(zone.color)
      : lightenColor(zone.color);
    ctx.fillRect(ox + zone.x, oy + zone.y, zone.w, zone.h);

    ctx.strokeStyle = darkMode ? "#667581" : "#ffffff";
    ctx.lineWidth = 5;
    ctx.strokeRect(ox + zone.x, oy + zone.y, zone.w, zone.h);

    ctx.fillStyle = darkMode ? "#e8edf1" : "#34434a";
    ctx.font = "bold 42px Arial";
    ctx.fillText(zone.name, ox + zone.x + 30, oy + zone.y + 65);
  }

  for (const building of BUILDINGS) {
    ctx.fillStyle = darkMode ? "#3c4652" : "#d0c7b5";
    ctx.fillRect(ox + building.x, oy + building.y, building.w, building.h);

    ctx.fillStyle = darkMode ? "#718397" : "#ffffff";
    ctx.fillRect(
      ox + building.x + 12,
      oy + building.y + 12,
      building.w - 24,
      building.h - 24
    );

    ctx.fillStyle = darkMode ? "#f0f0f0" : "#29343b";
    ctx.font = "bold 22px Arial";
    ctx.fillText(building.name, ox + building.x, oy + building.y - 12);
  }
}

function lightenColor(hex) {
  const color = new THREE.Color(hex);
  color.lerp(new THREE.Color(0xffffff), 0.55);
  return `#${color.getHexString()}`;
}

function darkenColor(hex) {
  const color = new THREE.Color(hex);
  color.multiplyScalar(0.48);
  return `#${color.getHexString()}`;
}

// ==================================================
// MINIMAP
// ==================================================

export function drawMinimap2D(ctx, players, playerName, canvasWidth, canvasHeight) {
  const width = 170;
  const height = 128;
  const margin = 20;
  const x = canvasWidth - width - margin;
  const y = margin;

  const me = players[playerName];

  const viewSizeY = 2700;
  const viewSizeX = viewSizeY * (width / height);
  const scaleX = width / viewSizeX;
  const scaleY = height / viewSizeY;

  ctx.save();
  ctx.fillStyle = "rgba(15,25,35,0.82)";
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.clip();

  if (me) {
    const viewX = me.x - viewSizeX / 2;
    const viewY = me.y - viewSizeY / 2;

    const tileStartX = Math.floor(viewX / TILE_W);
    const tileEndX = Math.ceil((viewX + viewSizeX) / TILE_W);
    const tileStartY = Math.floor(viewY / TILE_H);
    const tileEndY = Math.ceil((viewY + viewSizeY) / TILE_H);

    for (let tx = tileStartX; tx <= tileEndX; tx++) {
      for (let ty = tileStartY; ty <= tileEndY; ty++) {
        const ox = tx * TILE_W;
        const oy = ty * TILE_H;

        for (const zone of ZONES) {
          const zx = ox + zone.x - viewX;
          const zy = oy + zone.y - viewY;
          if (zx + zone.w < 0 || zx > viewSizeX) continue;
          if (zy + zone.h < 0 || zy > viewSizeY) continue;

          ctx.fillStyle = lightenColor(zone.color);
          ctx.fillRect(
            x + zx * scaleX,
            y + zy * scaleY,
            zone.w * scaleX,
            zone.h * scaleY
          );
        }

        for (const building of BUILDINGS) {
          const bx = ox + building.x - viewX;
          const by = oy + building.y - viewY;
          if (bx + building.w < 0 || bx > viewSizeX) continue;
          if (by + building.h < 0 || by > viewSizeY) continue;

          ctx.fillStyle = "rgba(255,255,255,0.18)";
          ctx.fillRect(
            x + bx * scaleX,
            y + by * scaleY,
            building.w * scaleX,
            building.h * scaleY
          );
        }
      }
    }

    for (const [name, player] of Object.entries(players)) {
      const px = player.x - viewX;
      const py = player.y - viewY;
      if (px < -50 || px > viewSizeX + 50) continue;
      if (py < -50 || py > viewSizeY + 50) continue;

      ctx.fillStyle = name === playerName
        ? "#ffffff"
        : player.color || "#ffca65";

      ctx.beginPath();
      ctx.arc(
        x + px * scaleX,
        y + py * scaleY,
        name === playerName ? 4 : 3,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  ctx.restore();
}

// ==================================================
// TEXT SPRITES
// ==================================================

function makeTextSprite(text, options = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");
  ctx.font = `bold ${options.fontSize || 38}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = options.background || "rgba(20,25,35,0.8)";
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 112, 22);
  ctx.fill();

  ctx.fillStyle = options.color || "#ffffff";
  ctx.fillText(String(text).slice(0, 45), 256, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    })
  );

  sprite.scale.set(95, 24, 1);
  return sprite;
}

function makeBubbleTexture(message, color = "#ffffff") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;

  const ctx = canvas.getContext("2d");
  const fontSize = 25;
  const lineHeight = 34;
  const padding = 24;
  const maxWidth = 420;

  ctx.font = `${fontSize}px Arial`;

  const words = String(message).slice(0, 100).split(" ");
  const lines = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const contentWidth = Math.min(
    maxWidth,
    Math.max(100, ...lines.map(value => ctx.measureText(value).width))
  );

  const bubbleWidth = contentWidth + padding * 2;
  const bubbleHeight = lines.length * lineHeight + padding * 2;
  const left = (canvas.width - bubbleWidth) / 2;
  const top = 12;

  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.roundRect(left + 5, top + 5, bubbleWidth, bubbleHeight, 22);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(left, top, bubbleWidth, bubbleHeight, 22);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(244, top + bubbleHeight - 1);
  ctx.lineTo(256, top + bubbleHeight + 22);
  ctx.lineTo(268, top + bubbleHeight - 1);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.font = `${fontSize}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  lines.forEach((value, index) => {
    ctx.fillText(
      value,
      canvas.width / 2,
      top + padding + lineHeight * index + lineHeight / 2
    );
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// ==================================================
// 3D SHIRT TEXTURES
// ==================================================

function makeShirtTexture(color, skin = "solid") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;

  const ctx = canvas.getContext("2d");
  const base = color || "#6ea8ff";

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();

  if (skin === "outline") {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.fillRect(35, 35, 186, 186);
    ctx.strokeStyle = base;
    ctx.lineWidth = 13;
    ctx.strokeRect(48, 48, 160, 160);
  } else if (skin === "stripes") {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let x = -256; x < 512; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 36, 0);
      ctx.lineTo(x - 100, 256);
      ctx.lineTo(x - 136, 256);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skin === "checker") {
    const cell = 64;
    ctx.fillStyle = "rgba(0,0,0,0.24)";
    for (let y = 0; y < 256; y += cell) {
      for (let x = 0; x < 256; x += cell) {
        if (((x / cell) + (y / cell)) % 2 === 0) ctx.fillRect(x, y, cell, cell);
      }
    }
  } else if (skin === "target") {
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(128, 128, 80, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(128, 128, 35, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === "face") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(88, 100, 12, 0, Math.PI * 2);
    ctx.arc(168, 100, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#18202b";
    ctx.beginPath();
    ctx.arc(88, 100, 6, 0, Math.PI * 2);
    ctx.arc(168, 100, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#18202b";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(128, 120, 58, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();

  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 250);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// ==================================================
// REALISTIC TEXTURES
// ==================================================

function makeGrassTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#5a8a4a";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const h = 4 + Math.random() * 9;
    const r = Math.random();

    if (r < 0.4) ctx.strokeStyle = "#3f6d34";
    else if (r < 0.75) ctx.strokeStyle = "#6aa554";
    else ctx.strokeStyle = "#7fb46a";

    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y - h);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(80, 80);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeContactShadowTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(
    size / 2, size / 2, 0,
    size / 2, size / 2, size / 2
  );

  gradient.addColorStop(0, "rgba(0,0,0,0.55)");
  gradient.addColorStop(0.5, "rgba(0,0,0,0.25)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// ==================================================
// SKY DOME
// ==================================================

function makeSkyDome(uniforms) {
  const geo = new THREE.SphereGeometry(8000, 32, 16);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vLocalPosition;
      void main() {
        vLocalPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vLocalPosition;

      void main() {
        float h = normalize(vLocalPosition).y;

        vec3 col;
        if (h > 0.0) {
          col = mix(horizonColor, topColor, smoothstep(0.0, 0.7, h));
        } else {
          col = mix(horizonColor, bottomColor, smoothstep(0.0, 0.5, -h));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

// ==================================================
// 3D WORLD
// ==================================================

export function create3DWorld(container, initialDarkMode = false) {
  // ---- QUALITY / DEVICE DETECTION ----

  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const pixelRatioCap = coarsePointer ? 1.5 : 2;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, pixelRatioCap);

  // Shadow map resolution: smaller on touch devices for perf.
  const shadowMapSize = coarsePointer ? 1024 : 2048;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    12000
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // ACES Filmic tone mapping for realistic highlight rolloff.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  container.replaceChildren(renderer.domElement);

  // ---- SKY DOME ----

  const skyUniforms = {
    topColor: { value: new THREE.Color(initialDarkMode ? 0x0a1220 : 0x3a8ddb) },
    horizonColor: { value: new THREE.Color(initialDarkMode ? 0x1a2a3f : 0xb8dce8) },
    bottomColor: { value: new THREE.Color(initialDarkMode ? 0x2a3a4f : 0xd8e6e8) }
  };

  const skyDome = makeSkyDome(skyUniforms);
  scene.add(skyDome);

  // Fallback background in case sky dome fails.
  scene.background = skyUniforms.horizonColor.value.clone();

  scene.fog = new THREE.Fog(
    skyUniforms.horizonColor.value.clone(),
    1800,
    6500
  );

  // ---- LIGHTING ----

  const ambient = new THREE.HemisphereLight(
    0xa5d8ff,
    initialDarkMode ? 0x1a2028 : 0x6b7a5a,
    initialDarkMode ? 1.4 : 2.0
  );
  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    initialDarkMode ? 0xc4d0ff : 0xfff4e0,
    initialDarkMode ? 1.8 : 3.0
  );

  sunlight.position.set(-900, 1600, 1200);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sunlight.shadow.camera.left = -1500;
  sunlight.shadow.camera.right = 1500;
  sunlight.shadow.camera.top = 1500;
  sunlight.shadow.camera.bottom = -1500;
  sunlight.shadow.camera.near = 100;
  sunlight.shadow.camera.far = 4000;
  sunlight.shadow.bias = -0.0003;
  sunlight.shadow.normalBias = 0.02;

  scene.add(sunlight);
  scene.add(sunlight.target);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const playerObjects = new Map();
  const bubbleObjects = new Map();
  const tileGroups = new Map();
  const CHUNK_RANGE = 1;

  // ---- GROUND ----

  const GROUND_SIZE = 20000;
  const grassTexture = makeGrassTexture();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE),
    new THREE.MeshStandardMaterial({
      map: grassTexture,
      color: initialDarkMode ? 0x6a7a5a : 0xffffff,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -2, 0);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  const roadMaterial = new THREE.MeshStandardMaterial({
    color: initialDarkMode ? 0x39434c : 0x9daeb0,
    roughness: 0.95
  });

  // ==================================================
  // TILE CONTENT (unchanged)
  // ==================================================

  function createBuildingLOD(building, ox, oz) {
    const lod = new THREE.LOD();
    const cx = ox + building.x + building.w / 2;
    const cz = oz + building.y + building.h / 2;
    const cy = building.height / 2;

    const high = new THREE.Group();

    const structure = new THREE.Mesh(
      new THREE.BoxGeometry(building.w, building.height, building.h),
      new THREE.MeshStandardMaterial({
        color: building.color,
        roughness: 0.85
      })
    );
    structure.castShadow = true;
    structure.receiveShadow = true;
    high.add(structure);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(building.w + 14, 14, building.h + 14),
      new THREE.MeshStandardMaterial({ color: 0x536575 })
    );
    roof.position.y = building.height / 2 + 7;
    high.add(roof);

    const label = makeTextSprite(building.name, { fontSize: 28 });
    label.scale.set(110, 28, 1);
    label.position.set(0, building.height / 2 + 65, 0);
    high.add(label);

    const med = new THREE.Mesh(
      new THREE.BoxGeometry(building.w, building.height, building.h),
      new THREE.MeshStandardMaterial({
        color: building.color,
        roughness: 0.85
      })
    );

    const low = new THREE.Group();

    lod.addLevel(high, 0);
    lod.addLevel(med, 700);
    lod.addLevel(low, 3000);

    lod.position.set(cx, cy, cz);
    return lod;
  }

  function createTreeLOD(x, z) {
    const lod = new THREE.LOD();

    const high = new THREE.Group();

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(9, 13, 75, 7),
      new THREE.MeshStandardMaterial({ color: 0x79573b })
    );
    trunk.position.y = -82.5;
    trunk.castShadow = true;
    high.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(48, 115, 8),
      new THREE.MeshStandardMaterial({ color: 0x4c9065 })
    );
    leaves.castShadow = true;
    high.add(leaves);

    const low = new THREE.Mesh(
      new THREE.ConeGeometry(48, 175, 6),
      new THREE.MeshStandardMaterial({ color: 0x4c9065 })
    );

    lod.addLevel(high, 0);
    lod.addLevel(low, 500);
    lod.addLevel(new THREE.Group(), 3000);

    lod.position.set(x, 120, z);
    return lod;
  }

  function createTileContent(tileX, tileY) {
    const group = new THREE.Group();
    const ox = tileX * TILE_W;
    const oz = tileY * TILE_H;

    const road1 = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_W, 2, 180),
      roadMaterial
    );
    road1.position.set(ox + TILE_W / 2, 0, oz + 1340);
    road1.receiveShadow = true;
    group.add(road1);

    const road2 = new THREE.Mesh(
      new THREE.BoxGeometry(180, 2, TILE_H),
      roadMaterial
    );
    road2.position.set(ox + 1800, 0, oz + TILE_H / 2);
    road2.receiveShadow = true;
    group.add(road2);

    for (const zone of ZONES) {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(zone.w, 5, zone.h),
        new THREE.MeshStandardMaterial({
          color: zone.color,
          roughness: 0.9
        })
      );

      pad.position.set(ox + zone.x + zone.w / 2, 1, oz + zone.y + zone.h / 2);
      pad.receiveShadow = true;
      group.add(pad);

      const label = makeTextSprite(zone.name, {
        background: "rgba(25,35,45,0.85)",
        fontSize: 36
      });

      label.position.set(ox + zone.x + zone.w / 2, 95, oz + zone.y + 70);
      group.add(label);
    }

    for (const building of BUILDINGS) {
      group.add(createBuildingLOD(building, ox, oz));
    }

    for (let i = 0; i < 20; i++) {
      const tx = ox + 160 + (i % 5) * 145;
      const tz = oz + 160 + Math.floor(i / 5) * 135;
      group.add(createTreeLOD(tx, tz));
    }

    return group;
  }

  function updateVisibleTiles(camX, camZ) {
    const centerTileX = Math.floor(camX / TILE_W);
    const centerTileZ = Math.floor(camZ / TILE_H);
    const needed = new Set();

    for (
      let tx = centerTileX - CHUNK_RANGE;
      tx <= centerTileX + CHUNK_RANGE;
      tx++
    ) {
      for (
        let tz = centerTileZ - CHUNK_RANGE;
        tz <= centerTileZ + CHUNK_RANGE;
        tz++
      ) {
        const key = `${tx},${tz}`;
        needed.add(key);

        if (!tileGroups.has(key)) {
          const group = createTileContent(tx, tz);
          worldGroup.add(group);
          tileGroups.set(key, group);
        }
      }
    }

    for (const [key, group] of tileGroups) {
      if (!needed.has(key)) {
        worldGroup.remove(group);
        disposeObject(group);
        tileGroups.delete(key);
      }
    }
  }

  // ==================================================
  // AVATAR CREATION
  // ==================================================

  const contactShadowTexture = makeContactShadowTexture();

  function createPlayer(name, player) {
    const group = new THREE.Group();

    const color = player.color || "#6ea8ff";
    const skin = player.skin || "solid";

    const shirtTexture = makeShirtTexture(color, skin);
    const shirtMaterial = new THREE.MeshStandardMaterial({
      map: shirtTexture,
      roughness: 0.8
    });
    const shirtSideMaterial = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.8
    });
    const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x26313b });
    const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xf0c7a4 });

    const torso = new THREE.Group();
    torso.position.y = 48;
    group.add(torso);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(32, 42, 20),
      [
        shirtSideMaterial, shirtSideMaterial, shirtSideMaterial,
        shirtSideMaterial, shirtMaterial, shirtMaterial
      ]
    );
    body.castShadow = true;
    torso.add(body);

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(5, 6, 9, 10),
      skinMaterial
    );
    neck.position.y = 25;
    torso.add(neck);

    const headPivot = new THREE.Group();
    headPivot.position.y = 29;
    torso.add(headPivot);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(15, 16, 12),
      skinMaterial
    );
    head.position.y = 6;
    head.castShadow = true;
    headPivot.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(15.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x49382e })
    );
    hair.position.y = 11;
    headPivot.add(hair);

    const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x202020 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), eyeMaterial);
      eye.position.set(side * 5, 7, 14.2);
      headPivot.add(eye);
    }

    const armPivots = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 21, 16, 0);
      torso.add(pivot);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(10, 34, 11),
        shirtSideMaterial
      );
      arm.position.y = -17;
      arm.castShadow = true;
      pivot.add(arm);

      const hand = new THREE.Mesh(
        new THREE.SphereGeometry(5.5, 10, 8),
        skinMaterial
      );
      hand.position.y = -35;
      pivot.add(hand);

      armPivots.push(pivot);
    }

    const legPivots = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 9, 29, 0);
      group.add(pivot);

      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(12, 29, 14),
        darkMaterial
      );
      leg.position.y = -14.5;
      leg.castShadow = true;
      pivot.add(leg);

      const shoe = new THREE.Mesh(
        new THREE.BoxGeometry(14, 7, 22),
        new THREE.MeshStandardMaterial({ color: 0x20242b })
      );
      shoe.position.set(0, -27, 4);
      pivot.add(shoe);

      legPivots.push(pivot);
    }

    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      opacity: 0.6,
      depthWrite: false
    });

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(64, 64),
      shadowMat
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.5;
    shadow.renderOrder = 1;
    group.add(shadow);

    const nameSprite = makeTextSprite(name, { fontSize: 36 });
    nameSprite.scale.set(90, 23, 1);
    nameSprite.position.y = 120;
    group.add(nameSprite);

    group.userData = {
      playerName: name,
      torso,
      headPivot,
      armPivots,
      legPivots,
      shadow,
      shadowMat,
      shirtTexture,
      shirtMaterial,
      shirtSideMaterial,
      currentColor: color,
      currentSkin: skin,
      previousX: player.x + (player.size || 40) / 2,
      previousZ: player.y + (player.size || 40) / 2,
      lastMovedAt: 0,
      walkAmount: 0,
      gait: 0,
      speed: 0,
      jumpHeight: 0,
      jumpFactor: 0,
      jumpRising: false,
      lastJumpHeight: 0,
      landingImpact: 0,
      lastSeenLand: 0,
      idleOffset: Math.random() * Math.PI * 2
    };

    return group;
  }

  // ==================================================
  // PLAYER SYNC
  // ==================================================

  let cameraShake = 0;

  function syncPlayers(players, selfName, deltaTime = 0.016) {
    const dt = Math.min(deltaTime, 0.05);

    for (const [name, player] of Object.entries(players)) {
      if (!player) continue;

      let object = playerObjects.get(name);
      if (!object) {
        object = createPlayer(name, player);
        playerObjects.set(name, object);
        worldGroup.add(object);
      }

      const state = object.userData;
      const targetX = player.x + (player.size || 40) / 2;
      const targetZ = player.y + (player.size || 40) / 2;

      state.speed = player.spd || 0;

      const movedX = targetX - state.previousX;
      const movedZ = targetZ - state.previousZ;

      if (Math.hypot(movedX, movedZ) > 0.5) {
        if (state.speed > 0.1) {
          object.rotation.y = Math.atan2(movedX, movedZ);
        }
        state.previousX = targetX;
        state.previousZ = targetZ;
      }

      if (name === selfName) {
        object.position.x = targetX;
        object.position.z = targetZ;
        state.jumpHeight = player.z || 0;
      } else {
        object.position.x = THREE.MathUtils.damp(object.position.x, targetX, 14, dt);
        object.position.z = THREE.MathUtils.damp(object.position.z, targetZ, 14, dt);
        state.jumpHeight = THREE.MathUtils.damp(state.jumpHeight, player.z || 0, 14, dt);
      }

      const land = player.land || 0;
      if (name === selfName) {
        if (land > state.lastSeenLand + 0.3) {
          cameraShake = Math.max(cameraShake, land * 0.6);
        }
        state.lastSeenLand = land;
      }
      state.landingImpact = land;

      const nextColor = player.color || "#6ea8ff";
      const nextSkin = player.skin || "solid";

      if (nextColor !== state.currentColor || nextSkin !== state.currentSkin) {
        const newTexture = makeShirtTexture(nextColor, nextSkin);
        state.shirtMaterial.map = newTexture;
        state.shirtMaterial.needsUpdate = true;
        state.shirtSideMaterial.color.set(nextColor);
        state.shirtTexture.dispose();
        state.shirtTexture = newTexture;
        state.currentColor = nextColor;
        state.currentSkin = nextSkin;
      }
    }

    for (const [name, object] of playerObjects.entries()) {
      if (!players[name]) {
        worldGroup.remove(object);
        disposeObject(object);
        playerObjects.delete(name);
        removeChatBubble(name);
      }
    }
  }

  // ==================================================
  // AVATAR ANIMATIONS
  // ==================================================

  function updateAvatarAnimations(now, deltaTime) {
    const dt = Math.min(deltaTime, 0.05);
    const time = now / 1000;

    for (const object of playerObjects.values()) {
      const state = object.userData;
      const inAir = state.jumpHeight > 3;

      state.jumpRising = state.jumpHeight > state.lastJumpHeight;
      state.lastJumpHeight = state.jumpHeight;

      state.jumpFactor = THREE.MathUtils.damp(state.jumpFactor, inAir ? 1 : 0, 14, dt);
      const jf = state.jumpFactor;

      const targetWalk = state.speed > 0.08 && !inAir
        ? THREE.MathUtils.clamp(state.speed, 0, 1.83)
        : 0;

      state.walkAmount = THREE.MathUtils.damp(state.walkAmount, targetWalk, 10, dt);

      const idle = Math.sin(time * 2.1 + state.idleOffset);

      if (state.walkAmount > 0.03) {
        state.gait += dt * (9 + state.speed * 7);
      }

      const swing = Math.sin(state.gait) * 0.75 * state.walkAmount;
      const oppositeSwing = Math.sin(state.gait + Math.PI) * 0.75 * state.walkAmount;

      const isSprinting = state.speed > 1.1;
      const sprintBoost = isSprinting ? 1.15 : 1;

      const jumpArmRot = -0.75;
      const jumpLegRot = state.jumpRising ? 0.7 : 0.5;

      state.armPivots[0].rotation.x = swing * sprintBoost * (1 - jf) + jumpArmRot * jf;
      state.armPivots[1].rotation.x = oppositeSwing * sprintBoost * (1 - jf) + jumpArmRot * jf;
      state.legPivots[0].rotation.x = oppositeSwing * (1 - jf) + jumpLegRot * jf;
      state.legPivots[1].rotation.x = swing * (1 - jf) + jumpLegRot * jf;

      const walkLean = -0.09 * state.walkAmount;
      const sprintLean = isSprinting ? -0.18 : 0;
      const landingSquash = state.landingImpact;

      const squashY = 1 - landingSquash * 0.25;
      const squashXZ = 1 + landingSquash * 0.15;

      state.torso.rotation.x = (walkLean + sprintLean) * (1 - jf) - landingSquash * 0.3;
      state.torso.scale.y = (1 + idle * 0.012) * squashY;
      state.torso.scale.x = squashXZ;
      state.torso.scale.z = squashXZ;
      state.torso.position.y = 48 + idle * 1.1 - landingSquash * 6;

      state.headPivot.rotation.x = Math.sin(time * 1.3 + state.idleOffset) * 0.025;
      state.headPivot.rotation.z = Math.sin(time * 0.8 + state.idleOffset) * 0.035;

      const walkBob =
        Math.abs(Math.sin(state.gait * 2)) *
        5 *
        state.walkAmount *
        (1 - jf);

      object.position.y = walkBob + state.jumpHeight;

      state.shadow.position.y = -object.position.y + 0.5;
      const heightRatio = Math.min(1, state.jumpHeight / 250);
      const shadowScale = 1 - heightRatio * 0.55;
      state.shadow.scale.set(shadowScale, shadowScale, 1);
      state.shadowMat.opacity = 0.6 * (1 - heightRatio * 0.6);
    }
  }

  // ==================================================
  // CHAT BUBBLES
  // ==================================================

  function showChatBubble(name, message, color = "#ffffff", duration = 5000) {
    if (!name || !message) return;
    const player = playerObjects.get(name);
    if (!player) return;

    removeChatBubble(name);

    const texture = makeBubbleTexture(message, color);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });

    const sprite = new THREE.Sprite(material);
    sprite.scale.set(125, 62, 1);
    sprite.position.set(0, 160, 0);
    sprite.renderOrder = 1000;

    player.add(sprite);
    bubbleObjects.set(name, {
      sprite,
      texture,
      expires: performance.now() + duration
    });
  }

  function removeChatBubble(name) {
    const bubble = bubbleObjects.get(name);
    if (!bubble) return;

    const player = playerObjects.get(name);
    if (player) player.remove(bubble.sprite);

    bubble.sprite.material.dispose();
    bubble.texture.dispose();
    bubbleObjects.delete(name);
  }

  function updateChatBubbles(now) {
    for (const [name, bubble] of bubbleObjects.entries()) {
      const remaining = bubble.expires - now;
      if (remaining <= 0) { removeChatBubble(name); continue; }
      bubble.sprite.material.opacity = remaining < 450 ? remaining / 450 : 1;
      bubble.sprite.position.y = 160 + Math.sin(now / 180) * 3;
    }
  }

  // ==================================================
  // CAMERA
  // ==================================================

  const followCamera = {
    yaw: 0,
    pitch: 0.48,
    firstPitch: 0,
    distance: 560,
    targetHeight: 45,
    mode: "third"
  };

  function updateFollowCamera(lookDelta = {}) {
    followCamera.yaw -= (lookDelta.dx || 0) * 0.004;

    if (followCamera.mode === "first") {
      followCamera.firstPitch -= (lookDelta.dy || 0) * 0.003;
      followCamera.firstPitch = THREE.MathUtils.clamp(followCamera.firstPitch, -0.8, 0.8);
    } else {
      followCamera.pitch += (lookDelta.dy || 0) * 0.003;
      followCamera.pitch = THREE.MathUtils.clamp(followCamera.pitch, 0.12, 1.25);
    }
  }

  function setCameraMode(mode) {
    followCamera.mode = mode === "first" ? "first" : "third";
  }

  function getCameraMode() { return followCamera.mode; }
  function getCameraYaw() { return followCamera.yaw; }

  function resetFollowCamera() {
    followCamera.yaw = 0;
    followCamera.pitch = 0.48;
    followCamera.firstPitch = 0;
  }

  function getCameraPose(name, mode3D, now) {
    const player = playerObjects.get(name);

    if (!player) {
      return {
        position: new THREE.Vector3(0, 700, 500),
        target: new THREE.Vector3(0, 0, 0)
      };
    }

    const center = player.position.clone();
    const state = player.userData;

    if (mode3D) {
      if (followCamera.mode === "first") {
        const yaw = followCamera.yaw;
        const fp = followCamera.firstPitch;

        const eyePos = new THREE.Vector3(center.x, center.y + 84, center.z);

        if (state.walkAmount > 0.1) {
          const bob = Math.sin(state.gait * 2) * 2.2 * state.walkAmount;
          eyePos.y += bob;
        }

        const cosPitch = Math.cos(fp);
        const forward = new THREE.Vector3(
          -Math.sin(yaw) * cosPitch,
          Math.sin(fp),
          -Math.cos(yaw) * cosPitch
        );

        return {
          position: eyePos,
          target: eyePos.clone().add(forward.multiplyScalar(100))
        };
      }

      const distance = followCamera.distance;
      const pitch = followCamera.pitch;
      const yaw = followCamera.yaw;
      const horizontal = Math.cos(pitch) * distance;

      const offset = new THREE.Vector3(
        Math.sin(yaw) * horizontal,
        Math.sin(pitch) * distance,
        Math.cos(yaw) * horizontal
      );

      const target = center.clone().add(
        new THREE.Vector3(0, followCamera.targetHeight, 0)
      );

      return {
        position: target.clone().add(offset),
        target
      };
    }

    return {
      position: center.clone().add(new THREE.Vector3(0, 1100, 0)),
      target: center.clone()
    };
  }

  // ==================================================
  // THEME
  // ==================================================

  function setTheme(dark) {
    if (dark) {
      skyUniforms.topColor.value.set(0x0a1220);
      skyUniforms.horizonColor.value.set(0x1a2a3f);
      skyUniforms.bottomColor.value.set(0x2a3a4f);
    } else {
      skyUniforms.topColor.value.set(0x3a8ddb);
      skyUniforms.horizonColor.value.set(0xb8dce8);
      skyUniforms.bottomColor.value.set(0xd8e6e8);
    }

    scene.fog.color.copy(skyUniforms.horizonColor.value);
    scene.background.copy(skyUniforms.horizonColor.value);

    ground.material.color.set(dark ? 0x6a7a5a : 0xffffff);
    roadMaterial.color.set(dark ? 0x39434c : 0x9daeb0);

    ambient.color.set(dark ? 0x8ea8d0 : 0xa5d8ff);
    ambient.groundColor.set(dark ? 0x1a2028 : 0x6b7a5a);
    ambient.intensity = dark ? 1.4 : 2.0;

    sunlight.color.set(dark ? 0xc4d0ff : 0xfff4e0);
    sunlight.intensity = dark ? 1.8 : 3.0;
  }

  // ==================================================
  // RENDER
  // ==================================================

  let previousRenderTime = performance.now();
  let baseTarget = new THREE.Vector3(0, 0, 0);
  let targetInitialized = false;

  function render(selfName, transitionProgress = 1, targetIs3D = true) {
    const now = performance.now();
    const deltaTime = Math.min((now - previousRenderTime) / 1000, 0.05);
    previousRenderTime = now;

    const localPlayer = playerObjects.get(selfName);
    if (localPlayer) {
      localPlayer.visible = !(targetIs3D && followCamera.mode === "first");
    }

    const pose = getCameraPose(selfName, targetIs3D, now);
    const isFirstPerson = targetIs3D && followCamera.mode === "first";
    const inTransition = transitionProgress < 1;

    if (isFirstPerson && !inTransition) {
      camera.position.copy(pose.position);
      baseTarget.copy(pose.target);
      targetInitialized = true;
    } else {
      const posLerp = isFirstPerson ? 0.15 : (inTransition ? 0.08 : 0.12);
      camera.position.lerp(pose.position, posLerp);

      if (!targetInitialized) {
        baseTarget.copy(pose.target);
        targetInitialized = true;
      } else {
        baseTarget.lerp(pose.target, posLerp);
      }
    }

    const lookTarget = baseTarget.clone();

    if (cameraShake > 0.01) {
      lookTarget.x += Math.sin(now * 0.09) * cameraShake * 12;
      lookTarget.y += Math.cos(now * 0.12) * cameraShake * 12;
      cameraShake = Math.max(0, cameraShake - deltaTime * 3);
    }

    camera.lookAt(lookTarget);

    const localState = localPlayer ? localPlayer.userData : null;
    let targetFov = isFirstPerson ? 70 : 65;
    if (localState && localState.speed > 1.1) targetFov += 5;

    camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 6, deltaTime);
    camera.updateProjectionMatrix();

    // Sky dome follows camera so the infinite world always has a horizon.
    skyDome.position.copy(camera.position);

    // Sun follows camera so shadow map covers the visible area.
    sunlight.position.set(
      camera.position.x - 900,
      1600,
      camera.position.z + 1200
    );
    sunlight.target.position.set(
      camera.position.x,
      0,
      camera.position.z
    );
    sunlight.target.updateMatrixWorld();

    updateVisibleTiles(camera.position.x, camera.position.z);
    updateAvatarAnimations(now, deltaTime);
    updateChatBubbles(now);

    renderer.render(scene, camera);
  }

  // ==================================================
  // RESIZE
  // ==================================================

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  window.addEventListener("resize", resize);

  // ==================================================
  // DISPOSAL
  // ==================================================

  function disposeObject(object) {
    object.traverse(child => {
      if (child.geometry) child.geometry.dispose();

      if (child.material) {
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];

        for (const material of materials) {
          if (material.map) material.map.dispose();
          material.dispose();
        }
      }
    });
  }

  function dispose() {
    window.removeEventListener("resize", resize);

    for (const name of [...bubbleObjects.keys()]) {
      removeChatBubble(name);
    }

    for (const object of playerObjects.values()) {
      worldGroup.remove(object);
      disposeObject(object);
    }

    for (const group of tileGroups.values()) {
      worldGroup.remove(group);
      disposeObject(group);
    }

    playerObjects.clear();
    bubbleObjects.clear();
    tileGroups.clear();

    disposeObject(worldGroup);
    renderer.dispose();
    renderer.domElement.remove();
  }

  // ==================================================
  // PUBLIC API
  // ==================================================

  return {
    domElement: renderer.domElement,
    setTheme,
    syncPlayers,
    showChatBubble,
    removeChatBubble,
    updateFollowCamera,
    resetFollowCamera,
    setCameraMode,
    getCameraMode,
    getCameraYaw,
    render,
    dispose
  };
}