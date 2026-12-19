// world.js
export const WORLD = {
  width: 2400,
  height: 1800,
  gridSize: 80,
};

export const ZONES = [
  { name: "Central Plaza", x: 900, y: 650, w: 600, h: 500, light: "#dbeafe", dark: "#1e3a5f" },
  { name: "Chill Park",    x: 150, y: 150, w: 500, h: 400, light: "#dcfce7", dark: "#1b4332" },
  { name: "Chat Lounge",   x: 1750, y: 150, w: 500, h: 400, light: "#fef3c7", dark: "#4a3712" },
  { name: "South Arena",   x: 900, y: 1300, w: 600, h: 350, light: "#f3e8ff", dark: "#3b2354" },
];

export function clampToWorld(x, y, size) {
  return {
    x: Math.max(0, Math.min(WORLD.width - size, x)),
    y: Math.max(0, Math.min(WORLD.height - size, y)),
  };
}

export function getCamera(player, canvasWidth, canvasHeight) {
  const camX = Math.max(0, Math.min(WORLD.width - canvasWidth, player.x + player.size / 2 - canvasWidth / 2));
  const camY = Math.max(0, Math.min(WORLD.height - canvasHeight, player.y + player.size / 2 - canvasHeight / 2));
  return { camX, camY };
}

export function drawWorld(ctx, darkMode) {
  ctx.fillStyle = darkMode ? "#262626" : "#f7f7f7";
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  ctx.font = "bold 20px Arial";
  for (const z of ZONES) {
    ctx.fillStyle = darkMode ? z.dark : z.light;
    ctx.fillRect(z.x, z.y, z.w, z.h);
    ctx.strokeStyle = darkMode ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.12)";
    ctx.strokeRect(z.x, z.y, z.w, z.h);

    ctx.fillStyle = darkMode ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.45)";
    ctx.fillText(z.name, z.x + 16, z.y + 32);
  }

  ctx.strokeStyle = darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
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

  ctx.strokeStyle = darkMode ? "#888" : "#333";
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);
  ctx.lineWidth = 1;
}

export function drawMinimap(ctx, players, playerName, canvasWidth, canvasHeight) {
  const mw = 140;
  const mh = 105;
  const mx = canvasWidth - mw - 12;
  const my = canvasHeight - mh - 12;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.strokeRect(mx, my, mw, mh);

  for (const z of ZONES) {
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(mx + z.x * sx, my + z.y * sy, z.w * sx, z.h * sy);
  }

  for (const [name, p] of Object.entries(players)) {
    ctx.fillStyle = p.color || "#888";
    const r = name === playerName ? 4 : 3;
    ctx.beginPath();
    ctx.arc(mx + (p.x + p.size / 2) * sx, my + (p.y + p.size / 2) * sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}