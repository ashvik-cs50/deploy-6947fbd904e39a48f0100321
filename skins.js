// skins.js
export const SKINS = [
  { id: "solid", label: "Classic Solid" },
  { id: "outline", label: "Neon Outline" },
  { id: "stripes", label: "Stripes" },
  { id: "checker", label: "Checker" },
  { id: "target", label: "Core Ring" },
  { id: "face", label: "Happy Cube" },
];

export function drawCubeSkin(ctx, x, y, size, color, skin = "solid", isSelf = false, darkMode = false) {
  const skinId = SKINS.some((s) => s.id === skin) ? skin : "solid";

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();

  ctx.fillStyle = color || "#4f46e5";
  ctx.fillRect(x, y, size, size);

  if (skinId === "outline") {
    ctx.fillStyle = darkMode ? "#18181b" : "#ffffff";
    const pad = Math.max(4, Math.round(size * 0.16));
    ctx.fillRect(x + pad, y + pad, size - pad * 2, size - pad * 2);
    ctx.strokeStyle = color || "#4f46e5";
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.strokeRect(x + pad, y + pad, size - pad * 2, size - pad * 2);
  } else if (skinId === "stripes") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    const step = Math.max(6, Math.round(size * 0.22));
    for (let i = -size; i < size * 2; i += step * 2) {
      ctx.beginPath();
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i + step, y);
      ctx.lineTo(x + i + step - size, y + size);
      ctx.lineTo(x + i - size, y + size);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skinId === "checker") {
    const cell = Math.max(5, Math.round(size / 4));
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    for (let r = 0; r < size; r += cell) {
      for (let c = 0; c < size; c += cell) {
        if (((r / cell) + (c / cell)) % 2 === 0) {
          ctx.fillRect(x + c, y + r, cell, cell);
        }
      }
    }
  } else if (skinId === "target") {
    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = Math.max(2, size * 0.06);
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = darkMode ? "#111827" : "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === "face") {
    const eyeY = y + size * 0.38;
    const leftEyeX = x + size * 0.32;
    const rightEyeX = x + size * 0.68;
    const eyeR = Math.max(2, size * 0.07);

    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(rightEyeX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#111827";
    ctx.lineWidth = Math.max(2, size * 0.06);
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size * 0.56, size * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();

  if (isSelf) {
    ctx.strokeStyle = darkMode ? "#ffffff" : "#000000";
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.strokeRect(x, y, size, size);
  }
}