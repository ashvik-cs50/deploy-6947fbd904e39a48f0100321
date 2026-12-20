import * as THREE from "https://esm.sh/three@0.170.0";

// ==================================================
// WORLD DATA
// ==================================================

export const WORLD = {
  width: 3600,
  height: 2700,
  gridSize: 90
};

export function clampToWorld(x, y, size = 40) {
  return {
    x: Math.max(0, Math.min(WORLD.width - size, x)),
    y: Math.max(0, Math.min(WORLD.height - size, y))
  };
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

export function drawWorld2D(ctx, darkMode = false) {
  ctx.fillStyle = darkMode ? "#18232c" : "#dce8d9";
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  ctx.fillStyle = darkMode ? "#303a45" : "#b9c2c3";
  ctx.fillRect(0, 1250, WORLD.width, 180);
  ctx.fillRect(1710, 0, 180, WORLD.height);

  for (const zone of ZONES) {
    ctx.fillStyle = darkMode
      ? darkenColor(zone.color)
      : lightenColor(zone.color);

    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

    ctx.strokeStyle = darkMode ? "#667581" : "#ffffff";
    ctx.lineWidth = 5;
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);

    ctx.fillStyle = darkMode ? "#e8edf1" : "#34434a";
    ctx.font = "bold 42px Arial";
    ctx.fillText(zone.name, zone.x + 30, zone.y + 65);
  }

  for (const building of BUILDINGS) {
    ctx.fillStyle = darkMode ? "#3c4652" : "#d0c7b5";
    ctx.fillRect(building.x, building.y, building.w, building.h);

    ctx.fillStyle = darkMode ? "#718397" : "#ffffff";
    ctx.fillRect(
      building.x + 12,
      building.y + 12,
      building.w - 24,
      building.h - 24
    );

    ctx.fillStyle = darkMode ? "#f0f0f0" : "#29343b";
    ctx.font = "bold 22px Arial";
    ctx.fillText(building.name, building.x, building.y - 12);
  }

  ctx.strokeStyle = darkMode ? "#607080" : "#81928b";
  ctx.lineWidth = 20;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);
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

export function drawMinimap2D(
  ctx,
  players,
  playerName,
  canvasWidth,
  canvasHeight
) {
  const width = 170;
  const height = 128;
  const margin = 20;

  const x = canvasWidth - width - margin;
  const y = margin;

  ctx.save();

  ctx.fillStyle = "rgba(15,25,35,0.82)";
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.stroke();

  const scaleX = width / WORLD.width;
  const scaleY = height / WORLD.height;

  for (const zone of ZONES) {
    ctx.fillStyle = lightenColor(zone.color);
    ctx.fillRect(
      x + zone.x * scaleX,
      y + zone.y * scaleY,
      zone.w * scaleX,
      zone.h * scaleY
    );
  }

  for (const building of BUILDINGS) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(
      x + building.x * scaleX,
      y + building.y * scaleY,
      building.w * scaleX,
      building.h * scaleY
    );
  }

  for (const [name, player] of Object.entries(players)) {
    ctx.fillStyle = name === playerName
      ? "#ffffff"
      : player.color || "#ffca65";

    ctx.beginPath();
    ctx.arc(
      x + player.x * scaleX,
      y + player.y * scaleY,
      name === playerName ? 4 : 3,
      0,
      Math.PI * 2
    );
    ctx.fill();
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
  }

  else if (skin === "stripes") {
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
  }

  else if (skin === "checker") {
    const cell = 64;

    ctx.fillStyle = "rgba(0,0,0,0.24)";

    for (let y = 0; y < 256; y += cell) {
      for (let x = 0; x < 256; x += cell) {
        if (((x / cell) + (y / cell)) % 2 === 0) {
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  }

  else if (skin === "target") {
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 12;

    ctx.beginPath();
    ctx.arc(128, 128, 80, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(128, 128, 35, 0, Math.PI * 2);
    ctx.fill();
  }

  else if (skin === "face") {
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
// 3D WORLD
// ==================================================

export function create3DWorld(container, initialDarkMode = false) {
  const scene = new THREE.Scene();

  scene.background = new THREE.Color(
    initialDarkMode ? 0x101a27 : 0x9ec9df
  );

  scene.fog = new THREE.Fog(
    initialDarkMode ? 0x101a27 : 0x9ec9df,
    1800,
    6500
  );

  const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    10000
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.replaceChildren(renderer.domElement);

  const ambient = new THREE.HemisphereLight(0xffffff, 0x71818d, 2);
  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
  sunlight.position.set(-900, 1600, 1200);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  scene.add(sunlight);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const playerObjects = new Map();
  const bubbleObjects = new Map();

  // ==================================================
  // GROUND
  // ==================================================

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD.width, WORLD.height),
    new THREE.MeshStandardMaterial({
      color: initialDarkMode ? 0x26343a : 0xc8d9c1,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.set(WORLD.width / 2, -2, WORLD.height / 2);
  ground.receiveShadow = true;
  worldGroup.add(ground);

  const roadMaterial = new THREE.MeshStandardMaterial({
    color: initialDarkMode ? 0x39434c : 0x9daeb0,
    roughness: 0.95
  });

  function addRoad(x, z, width, depth) {
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(width, 2, depth),
      roadMaterial
    );

    road.position.set(x, 0, z);
    road.receiveShadow = true;
    worldGroup.add(road);
  }

  addRoad(WORLD.width / 2, 1340, WORLD.width, 180);
  addRoad(1800, WORLD.height / 2, 180, WORLD.height);

  // ==================================================
  // ZONES
  // ==================================================

  for (const zone of ZONES) {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(zone.w, 5, zone.h),
      new THREE.MeshStandardMaterial({
        color: zone.color,
        roughness: 0.9
      })
    );

    pad.position.set(
      zone.x + zone.w / 2,
      1,
      zone.y + zone.h / 2
    );

    worldGroup.add(pad);

    const label = makeTextSprite(zone.name, {
      background: "rgba(25,35,45,0.85)",
      fontSize: 36
    });

    label.position.set(
      zone.x + zone.w / 2,
      95,
      zone.y + 70
    );

    worldGroup.add(label);
  }

  // ==================================================
  // BUILDINGS
  // ==================================================

  for (const building of BUILDINGS) {
    const structure = new THREE.Mesh(
      new THREE.BoxGeometry(
        building.w,
        building.height,
        building.h
      ),
      new THREE.MeshStandardMaterial({
        color: building.color,
        roughness: 0.85
      })
    );

    structure.position.set(
      building.x + building.w / 2,
      building.height / 2,
      building.y + building.h / 2
    );

    structure.castShadow = true;
    structure.receiveShadow = true;
    worldGroup.add(structure);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(
        building.w + 14,
        14,
        building.h + 14
      ),
      new THREE.MeshStandardMaterial({ color: 0x536575 })
    );

    roof.position.set(
      structure.position.x,
      building.height + 7,
      structure.position.z
    );

    worldGroup.add(roof);

    const label = makeTextSprite(building.name, { fontSize: 28 });
    label.scale.set(110, 28, 1);
    label.position.set(
      structure.position.x,
      building.height + 65,
      structure.position.z
    );

    worldGroup.add(label);
  }

  // ==================================================
  // TREES
  // ==================================================

  function addTree(x, z) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(9, 13, 75, 7),
      new THREE.MeshStandardMaterial({ color: 0x79573b })
    );

    trunk.position.set(x, 37, z);
    worldGroup.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(48, 115, 8),
      new THREE.MeshStandardMaterial({ color: 0x4c9065 })
    );

    leaves.position.set(x, 120, z);
    leaves.castShadow = true;
    worldGroup.add(leaves);
  }

  for (let i = 0; i < 20; i++) {
    addTree(
      160 + (i % 5) * 145,
      160 + Math.floor(i / 5) * 135
    );
  }

  // ==================================================
  // AVATAR CREATION
  // ==================================================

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

    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x26313b
    });

    const skinMaterial = new THREE.MeshStandardMaterial({
      color: 0xf0c7a4
    });

    // Torso.
    const torso = new THREE.Group();
    torso.position.y = 48;
    group.add(torso);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(32, 42, 20),
      [
        shirtSideMaterial,
        shirtSideMaterial,
        shirtSideMaterial,
        shirtSideMaterial,
        shirtMaterial,
        shirtMaterial
      ]
    );

    body.castShadow = true;
    torso.add(body);

    // Neck.
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(5, 6, 9, 10),
      skinMaterial
    );

    neck.position.y = 25;
    torso.add(neck);

    // Head.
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

    // Hair.
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(
        15.5,
        16,
        8,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2
      ),
      new THREE.MeshStandardMaterial({ color: 0x49382e })
    );

    hair.position.y = 11;
    headPivot.add(hair);

    // Eyes.
    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0x202020
    });

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(1.6, 8, 8),
        eyeMaterial
      );

      eye.position.set(side * 5, 7, 14.2);
      headPivot.add(eye);
    }

    // Arms.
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

    // Legs.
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

    // Name tag.
    const nameSprite = makeTextSprite(name, {
      fontSize: 36
    });

    nameSprite.scale.set(90, 23, 1);
    nameSprite.position.y = 120;
    group.add(nameSprite);

    group.userData = {
      playerName: name,
      torso,
      headPivot,
      armPivots,
      legPivots,
      shirtTexture,
      shirtMaterial,
      shirtSideMaterial,
      currentColor: color,
      currentSkin: skin,
      previousX: player.x + (player.size || 40) / 2,
      previousZ: player.y + (player.size || 40) / 2,
      lastPositionChangeAt: performance.now(),
      lastMovedAt: 0,
      walkAmount: 0,
      gait: 0,
      speed: 0,
      idleOffset: Math.random() * Math.PI * 2
    };

    return group;
  }

  // ==================================================
  // PLAYER SYNC
  // ==================================================

  function syncPlayers(players, selfName, deltaTime = 0.016) {
    const now = performance.now();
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

      const movedX = targetX - state.previousX;
      const movedZ = targetZ - state.previousZ;
      const distance = Math.hypot(movedX, movedZ);

      if (distance > 0.5) {
        const elapsed = Math.max(
          (now - state.lastPositionChangeAt) / 1000,
          0.016
        );

        const velocity = distance / elapsed;

        state.speed = THREE.MathUtils.clamp(
          (velocity - 10) / 65,
          0,
          1.5
        );

        state.lastMovedAt = now;
        state.lastPositionChangeAt = now;

        if (velocity > 12) {
          object.rotation.y = Math.atan2(movedX, movedZ);
        }

        state.previousX = targetX;
        state.previousZ = targetZ;
      }

      if (name === selfName) {
        object.position.x = targetX;
        object.position.z = targetZ;
      } else {
        object.position.x = THREE.MathUtils.damp(
          object.position.x,
          targetX,
          14,
          dt
        );

        object.position.z = THREE.MathUtils.damp(
          object.position.z,
          targetZ,
          14,
          dt
        );
      }

      const nextColor = player.color || "#6ea8ff";
      const nextSkin = player.skin || "solid";

      if (
        nextColor !== state.currentColor ||
        nextSkin !== state.currentSkin
      ) {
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

      if (now - state.lastMovedAt > 180) {
        state.speed = THREE.MathUtils.damp(
          state.speed,
          0,
          7,
          dt
        );
      }

      const targetWalk = state.speed > 0.08
        ? THREE.MathUtils.clamp(state.speed, 0, 1.5)
        : 0;

      state.walkAmount = THREE.MathUtils.damp(
        state.walkAmount,
        targetWalk,
        8,
        dt
      );

      const idle = Math.sin(
        time * 2.1 + state.idleOffset
      );

      state.torso.scale.y = 1 + idle * 0.012;
      state.torso.position.y = 48 + idle * 1.1;

      state.headPivot.rotation.x = Math.sin(
        time * 1.3 + state.idleOffset
      ) * 0.025;

      state.headPivot.rotation.z = Math.sin(
        time * 0.8 + state.idleOffset
      ) * 0.035;

      if (state.walkAmount > 0.03) {
        state.gait += dt * (9 + state.speed * 7);
      }

      const swing = Math.sin(state.gait) * 0.75 * state.walkAmount;
      const oppositeSwing = Math.sin(state.gait + Math.PI) * 0.75 * state.walkAmount;

      state.armPivots[0].rotation.x = swing;
      state.armPivots[1].rotation.x = oppositeSwing;

      state.legPivots[0].rotation.x = oppositeSwing;
      state.legPivots[1].rotation.x = swing;

      object.position.y =
        Math.abs(Math.sin(state.gait * 2)) * 5 * state.walkAmount;

      state.torso.rotation.x = -0.09 * state.walkAmount;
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

    if (player) {
      player.remove(bubble.sprite);
    }

    bubble.sprite.material.dispose();
    bubble.texture.dispose();

    bubbleObjects.delete(name);
  }

  function updateChatBubbles(now) {
    for (const [name, bubble] of bubbleObjects.entries()) {
      const remaining = bubble.expires - now;

      if (remaining <= 0) {
        removeChatBubble(name);
        continue;
      }

      bubble.sprite.material.opacity =
        remaining < 450 ? remaining / 450 : 1;

      bubble.sprite.position.y = 160 + Math.sin(now / 180) * 3;
    }
  }

  // ==================================================
  // CAMERA
  // ==================================================

  const followCamera = {
    yaw: 0,
    pitch: 0.48,          // third-person elevation
    firstPitch: 0,        // first-person look elevation
    distance: 560,
    targetHeight: 45,
    mode: "third"         // "first" | "third"
  };

  function updateFollowCamera(lookDelta = {}) {
    followCamera.yaw -= (lookDelta.dx || 0) * 0.004;

    if (followCamera.mode === "first") {
      followCamera.firstPitch -= (lookDelta.dy || 0) * 0.003;
      followCamera.firstPitch = THREE.MathUtils.clamp(
        followCamera.firstPitch,
        -0.8,
        0.8
      );
    } else {
      followCamera.pitch += (lookDelta.dy || 0) * 0.003;
      followCamera.pitch = THREE.MathUtils.clamp(
        followCamera.pitch,
        0.12,
        1.25
      );
    }
  }

  function setCameraMode(mode) {
    followCamera.mode = mode === "first" ? "first" : "third";
  }

  function getCameraMode() {
    return followCamera.mode;
  }

  function getCameraYaw() {
    return followCamera.yaw;
  }

  function resetFollowCamera() {
    followCamera.yaw = 0;
    followCamera.pitch = 0.48;
    followCamera.firstPitch = 0;
  }

  function getCameraPose(name, mode3D) {
    const player = playerObjects.get(name);

    if (!player) {
      return {
        position: new THREE.Vector3(
          WORLD.width / 2,
          700,
          WORLD.height / 2 + 500
        ),
        target: new THREE.Vector3(
          WORLD.width / 2,
          0,
          WORLD.height / 2
        )
      };
    }

    const center = player.position.clone();

    if (mode3D) {
      if (followCamera.mode === "first") {
        const yaw = followCamera.yaw;
        const fp = followCamera.firstPitch;

        // Eye position: head center is at group.y + 83, eyes at +84.
        const eyePos = new THREE.Vector3(center.x, center.y + 84, center.z);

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

      // Third person — existing orbit logic.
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
      position: center.clone().add(
        new THREE.Vector3(0, 1100, 0)
      ),
      target: center.clone()
    };
  }

  // ==================================================
  // THEME
  // ==================================================

  function setTheme(dark) {
    scene.background.set(dark ? 0x101a27 : 0x9ec9df);
    scene.fog.color.set(dark ? 0x101a27 : 0x9ec9df);

    ground.material.color.set(
      dark ? 0x26343a : 0xc8d9c1
    );

    ambient.intensity = dark ? 1.15 : 2;
    sunlight.intensity = dark ? 1.2 : 2.2;
  }

  // ==================================================
  // RENDER
  // ==================================================

  let previousRenderTime = performance.now();
  let currentTarget = new THREE.Vector3(
    WORLD.width / 2,
    0,
    WORLD.height / 2
  );
  let targetInitialized = false;

  function render(
    selfName,
    transitionProgress = 1,
    targetIs3D = true
  ) {
    const now = performance.now();

    const deltaTime = Math.min(
      (now - previousRenderTime) / 1000,
      0.05
    );

    previousRenderTime = now;

    // Hide the local player mesh in first-person 3D.
    const localPlayer = playerObjects.get(selfName);
    if (localPlayer) {
      localPlayer.visible = !(targetIs3D && followCamera.mode === "first");
    }

    const pose = getCameraPose(selfName, targetIs3D);

    const isFirstPerson = targetIs3D && followCamera.mode === "first";
    const inTransition = transitionProgress < 1;

    if (isFirstPerson && !inTransition) {
      // Instant for snappy first-person controls.
      camera.position.copy(pose.position);
      currentTarget.copy(pose.target);
      targetInitialized = true;
    } else {
      // Lerp for third-person and transitions.
      const posLerp = isFirstPerson
        ? 0.15
        : (inTransition ? 0.08 : 0.12);

      camera.position.lerp(pose.position, posLerp);

      if (!targetInitialized) {
        currentTarget.copy(pose.target);
        targetInitialized = true;
      } else {
        currentTarget.lerp(pose.target, posLerp);
      }
    }

    camera.lookAt(currentTarget);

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

    renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );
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

    playerObjects.clear();
    bubbleObjects.clear();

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