
import {
  ref,
  set,
  onValue,
  onDisconnect,
  push
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

import {
  WORLD,
  clampToWorld,
  create3DWorld,
  drawWorld2D,
  drawMinimap2D
} from "./world3d.js";

import { drawCubeSkin } from "./skins.js";

let activeLoopId = null;
let currentDarkMode = false;
let currentPlayers = {};
let localPos = { x: WORLD.width / 2, y: WORLD.height / 2 };

let cleanupHandlers = null;
let world3D = null;
let currentMode = "3d";

let freeCamEnabled = false;
let freeCamPlayerName = "";

let transition = {
  active: false,
  start: 0,
  duration: 650,
  targetIs3D: true
};

export function setThemeMode(isDark) {
  currentDarkMode = Boolean(isDark);
  if (world3D) world3D.setTheme(currentDarkMode);
}

export function setViewMode(nextMode, overlayEl) {
  const normalized = nextMode === "2d" ? "2d" : "3d";
  if (normalized === currentMode) return;

  currentMode = normalized;

  transition = {
    active: true,
    start: performance.now(),
    duration: 650,
    targetIs3D: currentMode === "3d"
  };

  if (overlayEl) {
    overlayEl.style.opacity = "1";
    requestAnimationFrame(() => {
      overlayEl.style.opacity = "0";
    });
  }
}

export function setFreeCam(enabled, playerName = "") {
  freeCamEnabled = Boolean(enabled);

  if (playerName) freeCamPlayerName = playerName;

  if (freeCamEnabled && world3D) {
    world3D.resetFreeCamToPlayer(freeCamPlayerName);
  }
}

export function CubeClub(
  database,
  playerName,
  cubeColor,
  cubeSize,
  darkMode,
  cubeSkin = "solid",
  initialMode = "3d"
) {
  if (cleanupHandlers) {
    cleanupHandlers();
    cleanupHandlers = null;
  }

  if (activeLoopId) {
    cancelAnimationFrame(activeLoopId);
    activeLoopId = null;
  }

  currentDarkMode = darkMode;
  currentMode = initialMode === "2d" ? "2d" : "3d";

  transition = {
    active: false,
    start: 0,
    duration: 650,
    targetIs3D: currentMode === "3d"
  };

  const gameScreen = document.getElementById("game-screen");
  const sceneMount = document.getElementById("scene-mount");
  const canvas2D = document.getElementById("canvas-2d");

  if (!gameScreen || !sceneMount || !canvas2D) {
    console.error("CubeClub: Missing game elements.");
    return;
  }

  const ctx2D = canvas2D.getContext("2d");

  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const messagesDiv = document.getElementById("messages");

  const joystickContainer = document.getElementById("joystick-container");
  const joystickThumb = document.getElementById("joystick-thumb");

  world3D = create3DWorld(sceneMount, darkMode);

  if (freeCamEnabled) {
    world3D.resetFreeCamToPlayer(playerName);
    freeCamPlayerName = playerName;
  }

  const resize2D = () => {
    canvas2D.width = window.innerWidth;
    canvas2D.height = window.innerHeight;
  };

  resize2D();
  window.addEventListener("resize", resize2D);

  const playersRef = ref(database, "players");
  const chatRef = ref(database, "chat");
  const thisPlayerRef = ref(database, `players/${playerName}`);

  localPos = {
    x: WORLD.width / 2 - cubeSize / 2,
    y: WORLD.height / 2 - cubeSize / 2
  };

  set(thisPlayerRef, {
    color: cubeColor,
    size: cubeSize,
    skin: cubeSkin,
    x: localPos.x,
    y: localPos.y
  });

  onDisconnect(thisPlayerRef).remove();

  const unsubPlayers = onValue(playersRef, (snapshot) => {
    currentPlayers = snapshot.val() || {};
  });

  // ================================================
  // CHAT: CLEAR LOCAL DISPLAY ON JOIN
  // ================================================

  if (messagesDiv) {
    messagesDiv.replaceChildren();

    const welcome = document.createElement("div");
    welcome.className = "chat-welcome";
    welcome.textContent = `Welcome to CubeClub, ${playerName}!`;
    welcome.style.opacity = "0.65";
    welcome.style.fontSize = "12px";
    welcome.style.fontStyle = "italic";
    welcome.style.padding = "5px 8px";
    welcome.style.color = currentDarkMode ? "#ddd" : "#555";

    messagesDiv.appendChild(welcome);
  }

  // Listen for existing and new messages.
  const unsubChat = onValue(chatRef, (snapshot) => {
    if (!messagesDiv) return;

    const chat = snapshot.val() || {};

    // Keep the welcome message at the top.
    messagesDiv.replaceChildren();

    const welcome = document.createElement("div");
    welcome.className = "chat-welcome";
    welcome.textContent = `Welcome to CubeClub, ${playerName}!`;
    welcome.style.opacity = "0.65";
    welcome.style.fontSize = "12px";
    welcome.style.fontStyle = "italic";
    welcome.style.padding = "5px 8px";
    welcome.style.color = currentDarkMode ? "#ddd" : "#555";

    messagesDiv.appendChild(welcome);

    const entries = Object.values(chat).slice(-50);

    for (const message of entries) {
      const div = document.createElement("div");
      const text = message.message || message.text || "";

      div.textContent = `${message.name}:~ ${text}`;
      div.style.color =
        message.color || (currentDarkMode ? "#eee" : "#222");

      messagesDiv.appendChild(div);
    }

    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  });

  function sendMessage() {
    if (!chatInput) return;

    const message = chatInput.value.trim();
    if (!message) return;

    const newMessageRef = push(chatRef);

    set(newMessageRef, {
      name: playerName,
      color: cubeColor,
      message
    });

    chatInput.value = "";
    chatInput.blur();
    window.focus();
  }

  if (sendBtn) sendBtn.onclick = sendMessage;

  if (chatInput) {
    chatInput.onkeydown = (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        sendMessage();
      }
    };
  }

  // ================================================
  // INPUT
  // ================================================

  const keys = Object.create(null);
  const joystickVec = { x: 0, y: 0 };
  const lookDelta = { x: 0, y: 0 };

  let draggingCamera = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const clearInputs = () => {
    for (const key of Object.keys(keys)) delete keys[key];

    joystickVec.x = 0;
    joystickVec.y = 0;

    lookDelta.x = 0;
    lookDelta.y = 0;

    draggingCamera = false;

    if (joystickThumb) {
      joystickThumb.style.transform = "translate(0px, 0px)";
    }
  };

  const isTypingInChat = () =>
    chatInput && document.activeElement === chatInput;

  const onKeyDown = (event) => {
    if (isTypingInChat()) return;

    const key = event.key.toLowerCase();

    if ([
      "arrowup", "arrowdown", "arrowleft", "arrowright",
      "w", "a", "s", "d", " ", "shift"
    ].includes(key)) {
      event.preventDefault();
    }

    keys[key] = true;
  };

  const onKeyUp = (event) => {
    keys[event.key.toLowerCase()] = false;
  };

  const onBlur = () => clearInputs();
  const onFocus = () => clearInputs();

  const onVisibilityChange = () => {
    if (document.hidden) clearInputs();
  };

  const onGamePointerDown = (event) => {
    if (
      event.target !== chatInput &&
      document.activeElement === chatInput
    ) {
      chatInput.blur();
    }

    window.focus();
  };

  const onMouseDown = (event) => {
    if (!freeCamEnabled || event.button !== 0) return;

    if (
      event.target.closest("button") ||
      event.target.closest("#chat") ||
      event.target.closest("#joystick-container")
    ) return;

    draggingCamera = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
  };

  const onMouseMove = (event) => {
    if (!draggingCamera || !freeCamEnabled) return;

    lookDelta.x += event.clientX - lastMouseX;
    lookDelta.y += event.clientY - lastMouseY;

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
  };

  const onMouseUp = () => {
    draggingCamera = false;
  };

  gameScreen.addEventListener("pointerdown", onGamePointerDown);
  gameScreen.addEventListener("mousedown", onMouseDown);

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);

  window.addEventListener("keydown", onKeyDown, { passive: false });
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  window.addEventListener("focus", onFocus);

  document.addEventListener("visibilitychange", onVisibilityChange);

  // ================================================
  // JOYSTICK
  // ================================================

  let cleanupJoystick = null;

  if (joystickContainer && joystickThumb) {
    const maxDist = 25;

    const updateStick = (clientX, clientY) => {
      const rect = joystickContainer.getBoundingClientRect();

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      let dx = clientX - cx;
      let dy = clientY - cy;

      const distance = Math.hypot(dx, dy);

      if (distance > maxDist) {
        dx = dx / distance * maxDist;
        dy = dy / distance * maxDist;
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

    const onTouchStart = (event) => {
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) updateStick(touch.clientX, touch.clientY);
    };

    const onTouchMove = (event) => {
      event.preventDefault();
      const touch = event.touches[0];
      if (touch) updateStick(touch.clientX, touch.clientY);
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

  // ================================================
  // 2D RENDERING
  // ================================================

  const speed = 5;
  let lastSync = 0;
  let previousFrame = performance.now();

  function render2D(playersToDraw) {
    const me = playersToDraw[playerName];
    if (!me) return;

    const camX = Math.max(
      0,
      Math.min(
        WORLD.width - canvas2D.width,
        me.x + me.size / 2 - canvas2D.width / 2
      )
    );

    const camY = Math.max(
      0,
      Math.min(
        WORLD.height - canvas2D.height,
        me.y + me.size / 2 - canvas2D.height / 2
      )
    );

    ctx2D.clearRect(0, 0, canvas2D.width, canvas2D.height);

    ctx2D.save();
    ctx2D.translate(-camX, -camY);

    drawWorld2D(ctx2D, currentDarkMode);

    for (const [name, player] of Object.entries(playersToDraw)) {
      drawCubeSkin(
        ctx2D,
        player.x,
        player.y,
        player.size,
        player.color,
        player.skin || "solid",
        name === playerName,
        currentDarkMode
      );

      ctx2D.font = "bold 14px Arial";
      ctx2D.fillStyle = currentDarkMode ? "#eee" : "#222";
      ctx2D.fillText(name, player.x, player.y - 6);
    }

    ctx2D.restore();

    drawMinimap2D(
      ctx2D,
      playersToDraw,
      playerName,
      canvas2D.width,
      canvas2D.height
    );
  }

  // ================================================
  // GAME LOOP
  // ================================================

  function loop(now) {
    const deltaTime = Math.min((now - previousFrame) / 1000, 0.05);
    previousFrame = now;

    let dx = 0;
    let dy = 0;

    if (!isTypingInChat()) {
      if (keys.arrowup || keys.w) dy -= 1;
      if (keys.arrowdown || keys.s) dy += 1;
      if (keys.arrowleft || keys.a) dx -= 1;
      if (keys.arrowright || keys.d) dx += 1;
    }

    if (
      Math.abs(joystickVec.x) > 0.1 ||
      Math.abs(joystickVec.y) > 0.1
    ) {
      dx = joystickVec.x;
      dy = joystickVec.y;
    }

    if (freeCamEnabled && currentMode === "3d") {
      const movement = {
        x: dx,
        y: (keys[" "] ? 1 : 0) - (keys.shift ? 1 : 0),
        z: dy
      };

      world3D.updateFreeCam(
        movement,
        { x: lookDelta.x, y: lookDelta.y },
        1.4 * Math.max(deltaTime, 0.016)
      );

      lookDelta.x = 0;
      lookDelta.y = 0;
    } else if (!freeCamEnabled && (dx !== 0 || dy !== 0)) {
      const magnitude = Math.hypot(dx, dy);

      const next = clampToWorld(
        localPos.x + dx / magnitude * speed,
        localPos.y + dy / magnitude * speed,
        cubeSize
      );

      localPos.x = next.x;
      localPos.y = next.y;

      if (now - lastSync > 50) {
        lastSync = now;

        set(thisPlayerRef, {
          color: cubeColor,
          size: cubeSize,
          skin: cubeSkin,
          x: Math.round(localPos.x),
          y: Math.round(localPos.y)
        });
      }
    }

    const playersToDraw = {
      ...currentPlayers,
      [playerName]: {
        color: cubeColor,
        size: cubeSize,
        skin: cubeSkin,
        x: localPos.x,
        y: localPos.y
      }
    };

    let progress = 1;

    if (transition.active) {
      progress = (now - transition.start) / transition.duration;

      if (progress >= 1) {
        progress = 1;
        transition.active = false;
      }
    }

    world3D.syncPlayers(playersToDraw, playerName);

    if (transition.active) {
      sceneMount.style.opacity = "1";

      canvas2D.style.opacity = String(
        transition.targetIs3D ? 1 - progress : progress
      );

      world3D.render(playerName, progress, transition.targetIs3D, freeCamEnabled);
      render2D(playersToDraw);
    } else if (currentMode === "3d") {
      sceneMount.style.opacity = "1";
      canvas2D.style.opacity = "0";
      canvas2D.style.pointerEvents = "none";

      world3D.render(playerName, 1, true, freeCamEnabled);
    } else {
      sceneMount.style.opacity = "0";
      canvas2D.style.opacity = "1";
      canvas2D.style.pointerEvents = "auto";

      render2D(playersToDraw);
    }

    activeLoopId = requestAnimationFrame(loop);
  }

  activeLoopId = requestAnimationFrame(loop);

  // ================================================
  // CLEANUP
  // ================================================

  cleanupHandlers = () => {
    if (activeLoopId) {
      cancelAnimationFrame(activeLoopId);
      activeLoopId = null;
    }

    unsubPlayers();
    unsubChat();

    if (cleanupJoystick) cleanupJoystick();

    window.removeEventListener("resize", resize2D);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    window.removeEventListener("focus", onFocus);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);

    gameScreen.removeEventListener("pointerdown", onGamePointerDown);
    gameScreen.removeEventListener("mousedown", onMouseDown);

    document.removeEventListener("visibilitychange", onVisibilityChange);

    if (sendBtn) sendBtn.onclick = null;
    if (chatInput) chatInput.onkeydown = null;

    clearInputs();

    if (world3D && typeof world3D.dispose === "function") {
      world3D.dispose();
    }

    world3D = null;
  };
}
