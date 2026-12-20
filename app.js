// app.js
import { ref, set, onValue, onDisconnect, push } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";
import { WORLD, clampToWorld, getCamera, drawWorld, drawMinimap } from "./world.js";
import { drawCubeSkin } from "./skins.js";

let activeLoopId = null;
let listenersAttached = false;
let currentDarkMode = false;
let currentPlayers = {};
let localPos = { x: WORLD.width / 2, y: WORLD.height / 2 };

export function setThemeMode(isDark) {
  currentDarkMode = isDark;
}

export function CubeClub(database, playerName, cubeColor, cubeSize, darkMode, cubeSkin = "solid") {
  currentDarkMode = darkMode;

  const gameCanvas = document.getElementById("gameCanvas");
  const ctx = gameCanvas.getContext("2d");

  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const messagesDiv = document.getElementById("messages");

  const joystickContainer = document.getElementById("joystick-container");
  const joystickThumb = document.getElementById("joystick-thumb");

  const playersRef = ref(database, "players");
  const chatRef = ref(database, "chat");
  const thisPlayerRef = ref(database, `players/${playerName}`);

  localPos = {
    x: WORLD.width / 2 - cubeSize / 2,
    y: WORLD.height / 2 - cubeSize / 2,
  };

  set(thisPlayerRef, { color: cubeColor, size: cubeSize, skin: cubeSkin, x: localPos.x, y: localPos.y });
  onDisconnect(thisPlayerRef).remove();

  onValue(playersRef, (snapshot) => {
    currentPlayers = snapshot.val() || {};
  });

  onValue(chatRef, (snapshot) => {
    const chat = snapshot.val() || {};
    messagesDiv.innerHTML = "";
    const entries = Object.values(chat).slice(-50);
    for (const m of entries) {
      const div = document.createElement("div");
      const text = m.message || m.text || "";
      div.textContent = `${m.name}:~ ${text}`;
      div.style.color = m.color || (currentDarkMode ? "#eee" : "#222");
      messagesDiv.appendChild(div);
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  });

  function sendMessage() {
    const msg = chatInput.value.trim();
    if (!msg) return;
    const newMsgRef = push(chatRef);
    set(newMsgRef, { name: playerName, color: cubeColor, message: msg });
    chatInput.value = "";
  }

  sendBtn.onclick = sendMessage;
  chatInput.onkeydown = (e) => {
    if (e.key === "Enter") sendMessage();
  };

  const keys = {};
  const joystickVec = { x: 0, y: 0 };

  if (!listenersAttached) {
    listenersAttached = true;

    const clearKeys = () => {
      for (const k in keys) delete keys[k];
      joystickVec.x = 0;
      joystickVec.y = 0;
      if (joystickThumb) joystickThumb.style.transform = "translate(0px, 0px)";
    };

    window.addEventListener("blur", clearKeys);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearKeys();
    });

    gameCanvas.addEventListener("pointerdown", () => {
      if (document.activeElement === chatInput) chatInput.blur();
      window.focus();
    });

    window.addEventListener("keydown", (e) => {
      if (document.activeElement === chatInput) return;
      keys[e.key.toLowerCase()] = true;
    });
    window.addEventListener("keyup", (e) => {
      keys[e.key.toLowerCase()] = false;
    });

    if (joystickContainer && joystickThumb) {
      const maxDist = 25;
      const updateStick = (clientX, clientY) => {
        const rect = joystickContainer.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDist) {
          dx = (dx / dist) * maxDist;
          dy = (dy / dist) * maxDist;
        }
        joystickThumb.style.transform = `translate(${dx}px, ${dy}px)`;
        joystickVec.x = dx / maxDist;
        joystickVec.y = dy / maxDist;
      };
      const resetStick = () => {
        joystickThumb.style.transform = "translate(0px, 0px)";
        joystickVec.x = 0;
        joystickVec.y = 0;
      };
      joystickContainer.addEventListener("touchstart", (e) => {
        e.preventDefault();
        const t = e.touches[0];
        updateStick(t.clientX, t.clientY);
      }, { passive: false });
      joystickContainer.addEventListener("touchmove", (e) => {
        e.preventDefault();
        const t = e.touches[0];
        updateStick(t.clientX, t.clientY);
      }, { passive: false });
      joystickContainer.addEventListener("touchend", resetStick);
      joystickContainer.addEventListener("touchcancel", resetStick);
    }
  }

  const speed = 4;
  let lastSync = 0;

  if (activeLoopId) cancelAnimationFrame(activeLoopId);

  function loop(now) {
    let dx = 0;
    let dy = 0;

    if (keys["arrowup"] || keys["w"]) dy -= 1;
    if (keys["arrowdown"] || keys["s"]) dy += 1;
    if (keys["arrowleft"] || keys["a"]) dx -= 1;
    if (keys["arrowright"] || keys["d"]) dx += 1;

    if (Math.abs(joystickVec.x) > 0.1 || Math.abs(joystickVec.y) > 0.1) {
      dx = joystickVec.x;
      dy = joystickVec.y;
    }

    if (dx !== 0 || dy !== 0) {
      const mag = Math.hypot(dx, dy);
      const next = clampToWorld(
        localPos.x + (dx / mag) * speed,
        localPos.y + (dy / mag) * speed,
        cubeSize
      );
      localPos.x = next.x;
      localPos.y = next.y;

      if (now - lastSync > 50) {
        lastSync = now;
        set(thisPlayerRef, { color: cubeColor, size: cubeSize, skin: cubeSkin, x: Math.round(localPos.x), y: Math.round(localPos.y) });
      }
    }

    const playersToDraw = {
      ...currentPlayers,
      [playerName]: { color: cubeColor, size: cubeSize, skin: cubeSkin, x: localPos.x, y: localPos.y },
    };

    const me = playersToDraw[playerName];
    const { camX, camY } = getCamera(me, gameCanvas.width, gameCanvas.height);

    ctx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);
    ctx.save();
    ctx.translate(-camX, -camY);

    drawWorld(ctx, currentDarkMode);

    for (const [name, p] of Object.entries(playersToDraw)) {
      drawCubeSkin(
        ctx,
        p.x,
        p.y,
        p.size,
        p.color,
        p.skin || "solid",
        name === playerName,
        currentDarkMode
      );

      ctx.font = "bold 14px Arial";
      ctx.fillStyle = currentDarkMode ? "#eee" : "#222";
      ctx.fillText(name, p.x, p.y - 6);
    }

    ctx.restore();

    drawMinimap(ctx, playersToDraw, playerName, gameCanvas.width, gameCanvas.height);

    activeLoopId = requestAnimationFrame(loop);
  }

  activeLoopId = requestAnimationFrame(loop);
}