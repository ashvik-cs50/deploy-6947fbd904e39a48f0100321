// app.js
import { ref, set, onValue, onDisconnect, push } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";
import { WORLD, clampToWorld, getCamera, drawWorld, drawMinimap } from "./world.js";
import { drawCubeSkin } from "./skins.js";

let activeLoopId = null;
let currentDarkMode = false;
let currentPlayers = {};
let localPos = { x: WORLD.width / 2, y: WORLD.height / 2 };
let cleanupHandlers = null;

export function setThemeMode(isDark) {
  currentDarkMode = isDark;
}

export function CubeClub(database, playerName, cubeColor, cubeSize, darkMode, cubeSkin = "solid") {
  currentDarkMode = darkMode;

  if (cleanupHandlers) {
    cleanupHandlers();
    cleanupHandlers = null;
  }

  const gameScreen = document.getElementById("game-screen");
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

  const unsubPlayers = onValue(playersRef, (snapshot) => {
    currentPlayers = snapshot.val() || {};
  });

  const unsubChat = onValue(chatRef, (snapshot) => {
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
    chatInput.blur();
    window.focus();
  }

  sendBtn.onclick = sendMessage;
  chatInput.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  };

  const keys = Object.create(null);
  const joystickVec = { x: 0, y: 0 };

  const clearInputs = () => {
    for (const k of Object.keys(keys)) delete keys[k];
    joystickVec.x = 0;
    joystickVec.y = 0;
    if (joystickThumb) joystickThumb.style.transform = "translate(0px, 0px)";
  };

  const isTypingInChat = () => {
    const el = document.activeElement;
    return el === chatInput || (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA") && el !== chatInput);
  };

  const onKeyDown = (e) => {
    if (isTypingInChat()) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
      e.preventDefault();
    }
    keys[k] = true;
  };

  const onKeyUp = (e) => {
    keys[e.key.toLowerCase()] = false;
  };

  const onBlur = () => clearInputs();
  const onVisibilityChange = () => {
    if (document.hidden) clearInputs();
  };
  const onFocus = () => clearInputs();

  const onGamePointerDown = (e) => {
    if (e.target !== chatInput && document.activeElement === chatInput) {
      chatInput.blur();
    }
    if (e.target === gameCanvas || e.target === gameScreen) {
      window.focus();
    }
  };

  window.addEventListener("keydown", onKeyDown, { passive: false });
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVisibilityChange);
  gameScreen.addEventListener("pointerdown", onGamePointerDown);

  let cleanupJoystick = null;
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
    const onTouchStart = (e) => {
      e.preventDefault();
      const t = e.touches[0];
      updateStick(t.clientX, t.clientY);
    };
    const onTouchMove = (e) => {
      e.preventDefault();
      const t = e.touches[0];
      updateStick(t.clientX, t.clientY);
    };
    joystickContainer.addEventListener("touchstart", onTouchStart, { passive: false });
    joystickContainer.addEventListener("touchmove", onTouchMove, { passive: false });
    joystickContainer.addEventListener("touchend", resetStick);
    joystickContainer.addEventListener("touchcancel", resetStick);

    cleanupJoystick = () => {
      joystickContainer.removeEventListener("touchstart", onTouchStart);
      joystickContainer.removeEventListener("touchmove", onTouchMove);
      joystickContainer.removeEventListener("touchend", resetStick);
      joystickContainer.removeEventListener("touchcancel", resetStick);
    };
  }

  const speed = 4;
  let lastSync = 0;

  if (activeLoopId) cancelAnimationFrame(activeLoopId);

  function loop(now) {
    let dx = 0;
    let dy = 0;

    if (!isTypingInChat()) {
      if (keys["arrowup"] || keys["w"]) dy -= 1;
      if (keys["arrowdown"] || keys["s"]) dy += 1;
      if (keys["arrowleft"] || keys["a"]) dx -= 1;
      if (keys["arrowright"] || keys["d"]) dx += 1;
    }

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

  cleanupHandlers = () => {
    if (activeLoopId) cancelAnimationFrame(activeLoopId);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    window.removeEventListener("focus", onFocus);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    gameScreen.removeEventListener("pointerdown", onGamePointerDown);
    if (cleanupJoystick) cleanupJoystick();
    unsubPlayers();
    unsubChat();
  };
}