import {
  ref,
  set,
  onValue,
  onDisconnect,
  push
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

import {
  WORLD,
  TILE_W,
  TILE_H,
  create3DWorld,
  drawWorld2D,
  drawMinimap2D
} from "./world3d.js?v=4";

import { drawCubeSkin } from "./skins.js?v=4";

// ==================================================
// MOVEMENT CONSTANTS
// ==================================================

const WALK_SPEED = 300;
const SPRINT_SPEED = 550;
const WALK_ACCEL = 1800;
const SPRINT_ACCEL = 2600;
const WALK_DECEL = 2000;
const SPRINT_DECEL = 2400;
const AIR_CONTROL = 0.35;

const JUMP_VELOCITY = 900;
const GRAVITY = 2800;
const JUMP_CUT_FACTOR = 0.5;

// ==================================================
// EMOTE DEFINITIONS
// ==================================================

const EMOTES = [
  { id: "wave",  label: "Wave",  icon: "👋" },
  { id: "dance", label: "Dance", icon: "💃" },
  { id: "sit",   label: "Sit",   icon: "🪑" },
  { id: "clap",  label: "Clap",  icon: "👏" },
  { id: "laugh", label: "Laugh", icon: "😂" },
  { id: "point", label: "Point", icon: "👉" },
  { id: "cheer", label: "Cheer", icon: "🙌" },
  { id: "bow",   label: "Bow",   icon: "🙇" },
];

// duration: null means loops until cancelled
const EMOTE_DATA = {
  wave:  { duration: 1800 },
  dance: { duration: null },
  sit:   { duration: null },
  clap:  { duration: 2200 },
  laugh: { duration: 2400 },
  point: { duration: 1500 },
  cheer: { duration: 1800 },
  bow:   { duration: 1600 },
};

// ==================================================
// GLOBAL STATE
// ==================================================

let activeLoopId = null;
let currentDarkMode = false;
let currentPlayers = {};
let localPos = { x: WORLD.width / 2, y: WORLD.height / 2 };

let cleanupHandlers = null;
let world3D = null;
let currentMode = "3d";

const chatBubbles = new Map();
const BUBBLE_DURATION = 5000;

let transition = {
  active: false,
  start: 0,
  duration: 650,
  targetIs3D: true
};

// ==================================================
// PUBLIC FUNCTIONS
// ==================================================

export function setThemeMode(isDark) {
  currentDarkMode = Boolean(isDark);
  if (world3D) world3D.setTheme(currentDarkMode);
}

export function setViewMode(nextMode, overlayEl) {
  const normalized = nextMode === "2d" ? "2d" : "3d";
  if (normalized === currentMode) return;

  // Release the mouse cursor when leaving 3D.
  if (document.pointerLockElement && document.exitPointerLock) {
    document.exitPointerLock();
  }

  currentMode = normalized;

  transition = {
    active: true,
    start: performance.now(),
    duration: 650,
    targetIs3D: currentMode === "3d"
  };

  if (overlayEl) {
    overlayEl.style.transition = "none";
    overlayEl.style.opacity = "1";
    void overlayEl.offsetWidth;
    overlayEl.style.transition = "opacity 0.55s ease";

    requestAnimationFrame(() => {
      overlayEl.style.opacity = "0";
    });
  }
}

export function setCameraMode(mode) {
  if (world3D && typeof world3D.setCameraMode === "function") {
    world3D.setCameraMode(mode);
  }
}

export function getCameraMode() {
  if (world3D && typeof world3D.getCameraMode === "function") {
    return world3D.getCameraMode();
  }
  return "third";
}

// ==================================================
// MAIN GAME
// ==================================================

export function CubeClub(
  database,
  playerName,
  cubeColor,
  cubeSize,
  darkMode,
  cubeSkin = "solid",
  initialMode = "3d",
  initialCameraMode = "third"
) {
  if (cleanupHandlers) {
    cleanupHandlers();
    cleanupHandlers = null;
  }

  if (activeLoopId) {
    cancelAnimationFrame(activeLoopId);
    activeLoopId = null;
  }

  chatBubbles.clear();

  currentDarkMode = Boolean(darkMode);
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

  let logicalWidth = window.innerWidth;
  let logicalHeight = window.innerHeight;

  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const messagesDiv = document.getElementById("messages");

  const joystickContainer = document.getElementById("joystick-container");
  const joystickThumb = document.getElementById("joystick-thumb");
  const jumpBtn = document.getElementById("jumpBtn");
  const emoteBtn = document.getElementById("emoteBtn");

  // ==================================================
  // THREE.JS WORLD
  // ==================================================

  world3D = create3DWorld(sceneMount, currentDarkMode);

  if (initialCameraMode === "first") {
    world3D.setCameraMode("first");
  }

  // ==================================================
  // FIREBASE
  // ==================================================

  const playersRef = ref(database, "players");
  const chatRef = ref(database, "chat");
  const thisPlayerRef = ref(database, `players/${playerName}`);

  localPos = {
    x: TILE_W / 2 - cubeSize / 2,
    y: TILE_H / 2 - cubeSize / 2
  };

  let velX = 0;
  let velY = 0;
  let localJumpY = 0;
  let localJumpVel = 0;
  let isGrounded = true;
  let jumpHeld = false;
  let prevJumpInput = false;
  let jumpButtonDown = false;
  let localSpeed = 0;
  let isSprinting = false;
  let landingImpact = 0;

  // Emote state
  let localEmote = null;
  let localEmoteStart = 0;

  // Emote wheel state
  let emoteWheelOpen = false;
  let emoteWheelEl = null;
  let emoteWheelBackdrop = null;

  const makeLocalData = () => ({
    color: cubeColor,
    size: cubeSize,
    skin: cubeSkin,
    x: localPos.x,
    y: localPos.y,
    z: localJumpY,
    spd: localSpeed,
    land: landingImpact,
    emote: localEmote
  });

  const makeNetworkData = () => ({
    color: cubeColor,
    size: cubeSize,
    skin: cubeSkin,
    x: Math.round(localPos.x),
    y: Math.round(localPos.y),
    z: Math.round(localJumpY),
    spd: Math.round(localSpeed * 100) / 100,
    land: Math.round(landingImpact * 10) / 10,
    emote: localEmote || ""
  });

  set(thisPlayerRef, makeNetworkData());
  onDisconnect(thisPlayerRef).remove();

  let lastSentX = Math.round(localPos.x);
  let lastSentY = Math.round(localPos.y);
  let lastSentZ = 0;
  let lastSentLand = 0;
  let lastSentEmote = "";

  const unsubPlayers = onValue(playersRef, snapshot => {
    currentPlayers = snapshot.val() || {};
  });

  // ==================================================
  // EMOTE WHEEL
  // ==================================================

  function buildEmoteWheel() {
    if (emoteWheelEl) return;

    emoteWheelEl = document.createElement("div");
    emoteWheelEl.id = "emote-wheel";

    const backdrop = document.createElement("div");
    backdrop.id = "emote-wheel-backdrop";

    const dial = document.createElement("div");
    dial.id = "emote-wheel-dial";

    const center = document.createElement("div");
    center.id = "emote-wheel-center";
    center.textContent = "Emotes";
    dial.appendChild(center);

    emoteWheelBackdrop = backdrop;

    backdrop.addEventListener("click", () => {
      closeEmoteWheel();
    });

    EMOTES.forEach((emote, i) => {
      const angleDeg = -90 + i * (360 / EMOTES.length);
      const angleRad = angleDeg * Math.PI / 180;

      const cx = 50 + Math.cos(angleRad) * 42;
      const cy = 50 + Math.sin(angleRad) * 42;

      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "emote-slot";
      slot.style.left = cx + "%";
      slot.style.top = cy + "%";
      slot.dataset.emote = emote.id;

      const icon = document.createElement("div");
      icon.className = "emote-icon";
      icon.textContent = emote.icon;

      const label = document.createElement("div");
      label.className = "emote-label";
      label.textContent = emote.label;

      slot.appendChild(icon);
      slot.appendChild(label);

      slot.addEventListener("click", (e) => {
        e.stopPropagation();
        playEmote(emote.id);
      });

      dial.appendChild(slot);
    });

    emoteWheelEl.appendChild(backdrop);
    emoteWheelEl.appendChild(dial);
    document.body.appendChild(emoteWheelEl);
  }

  function openEmoteWheel() {
    exitPointerLock();
    buildEmoteWheel();
    emoteWheelEl.classList.add("open");
    emoteWheelOpen = true;
    joystickVec.x = 0;
    joystickVec.y = 0;
    if (joystickThumb) joystickThumb.style.transform = "translate(0px, 0px)";
  }

  function closeEmoteWheel() {
    if (!emoteWheelEl) return;
    emoteWheelEl.classList.remove("open");
    emoteWheelOpen = false;
  }

  function playEmote(emoteId) {
    const data = EMOTE_DATA[emoteId];
    if (!data) return;

    if (data.duration === null && localEmote === emoteId) {
      localEmote = null;
      localEmoteStart = 0;
    } else {
      localEmote = emoteId;
      localEmoteStart = performance.now();
    }

    const re = localEmote || "";
    if (re !== lastSentEmote) {
      lastSentEmote = re;
      set(thisPlayerRef, makeNetworkData());
    }

    closeEmoteWheel();
  }

  // ==================================================
  // CHAT
  // ==================================================

  function addWelcomeMessage() {
    if (!messagesDiv) return;
    const welcome = document.createElement("div");
    welcome.className = "chat-welcome";
    welcome.textContent = `Welcome to CubeClub, ${playerName}!`;
    welcome.style.cssText = `
      opacity: 0.7;
      font-size: 12px;
      font-style: italic;
      padding: 6px 8px;
      color: ${currentDarkMode ? "#ddd" : "#555"};
    `;
    messagesDiv.appendChild(welcome);
  }

  if (messagesDiv) {
    messagesDiv.replaceChildren();
    addWelcomeMessage();
  }

  function renderChat(snapshot) {
    if (!messagesDiv) return;
    const chat = snapshot.val() || {};
    messagesDiv.replaceChildren();
    addWelcomeMessage();

    const entries = Object.values(chat).slice(-50);
    for (const message of entries) {
      const div = document.createElement("div");
      div.textContent = `${message.name || "Unknown"}: ${message.message || message.text || ""}`;
      div.style.color = message.color || (currentDarkMode ? "#eee" : "#222");
      messagesDiv.appendChild(div);
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function showBubble(name, message, color = "#ffffff") {
    if (!name || !message) return;
    const cleanMessage = String(message).slice(0, 100);
    chatBubbles.set(name, {
      message: cleanMessage,
      color,
      expires: performance.now() + BUBBLE_DURATION
    });
    if (world3D && typeof world3D.showChatBubble === "function") {
      world3D.showChatBubble(name, cleanMessage, color, BUBBLE_DURATION);
    }
  }

  let initialChatLoad = true;
  let lastSeenChatKeys = new Set();

  const unsubChat = onValue(chatRef, snapshot => {
    renderChat(snapshot);
    const chat = snapshot.val() || {};
    const currentKeys = new Set(Object.keys(chat));

    if (initialChatLoad) {
      lastSeenChatKeys = currentKeys;
      initialChatLoad = false;
      return;
    }

    for (const [key, message] of Object.entries(chat)) {
      if (lastSeenChatKeys.has(key)) continue;
      showBubble(
        message.name,
        message.message || message.text,
        message.color || "#ffffff"
      );
    }
    lastSeenChatKeys = currentKeys;
  });

  function openChat() {
    exitPointerLock();
    if (emoteWheelOpen) closeEmoteWheel();
    if (chatInput) chatInput.focus();
  }

  function closeChat() {
    if (!chatInput) return;
    chatInput.blur();
    window.focus();
  }

  function sendMessage() {
    if (!chatInput) return;
    const message = chatInput.value.trim();
    if (!message) { closeChat(); return; }

    const finalMessage = message.slice(0, 100);
    const newMessageRef = push(chatRef);
    set(newMessageRef, {
      name: playerName,
      color: cubeColor,
      message: finalMessage,
      timestamp: Date.now()
    });

    chatInput.value = "";
    closeChat();
  }

  if (sendBtn) sendBtn.onclick = sendMessage;

  if (chatInput) {
    chatInput.onkeydown = event => {
      if (event.key === "Enter") { event.preventDefault(); sendMessage(); }
      if (event.key === "Escape") { event.preventDefault(); closeChat(); }
    };
  }

  // ==================================================
  // INPUT STATE
  // ==================================================

  const keys = Object.create(null);
  const joystickVec = { x: 0, y: 0 };
  const lookDelta = { x: 0, y: 0 };

  let draggingCamera = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  // Pointer lock state
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const pointerLockSupported = !coarsePointer &&
    typeof HTMLCanvasElement !== "undefined" &&
    "requestPointerLock" in HTMLCanvasElement.prototype;

  let pointerLocked = false;
  let pointerLockFailed = false;

  function exitPointerLock() {
    if (pointerLocked && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  function onPointerLockChange() {
    const canvas = (world3D && world3D.domElement) || sceneMount.querySelector("canvas");
    pointerLocked = document.pointerLockElement === canvas;
    if (pointerLocked) {
      draggingCamera = false;
    }
  }

  function onPointerLockError() {
    pointerLockFailed = true;
    pointerLocked = false;
  }

  let cameraTouchId = null;
  let lastTouchX = 0;
  let lastTouchY = 0;

  const isTypingInChat = () =>
    chatInput && document.activeElement === chatInput;

  function clearInputs() {
    for (const key of Object.keys(keys)) delete keys[key];
    joystickVec.x = 0;
    joystickVec.y = 0;
    lookDelta.x = 0;
    lookDelta.y = 0;
    draggingCamera = false;
    cameraTouchId = null;
    jumpButtonDown = false;
    exitPointerLock();
    if (joystickThumb) joystickThumb.style.transform = "translate(0px, 0px)";
  }

  function onKeyDown(event) {
    if (event.defaultPrevented) return;

    const key = event.key.toLowerCase();

    // While the emote wheel is open, handle its own keys and block the rest.
    if (emoteWheelOpen) {
      if (key === "escape" || key === "e") {
        event.preventDefault();
        closeEmoteWheel();
        return;
      }
      if (/^[1-9]$/.test(key)) {
        const idx = parseInt(key, 10) - 1;
        if (EMOTES[idx]) {
          event.preventDefault();
          playEmote(EMOTES[idx].id);
        }
        return;
      }
      event.preventDefault();
      return;
    }

    // Open emote wheel with E.
    if (key === "e" && !isTypingInChat()) {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) return;

      event.preventDefault();
      openEmoteWheel();
      return;
    }

    // Quick emote hotkeys 1–8 (work even without opening the wheel).
    if (/^[1-9]$/.test(key) && !isTypingInChat()) {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) return;

      const idx = parseInt(key, 10) - 1;
      if (EMOTES[idx]) {
        event.preventDefault();
        playEmote(EMOTES[idx].id);
        return;
      }
    }

    if (key === "enter" && !isTypingInChat()) {
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable
      ) return;

      event.preventDefault();
      openChat();
      return;
    }

    if (key === "escape" && isTypingInChat()) {
      event.preventDefault();
      closeChat();
      return;
    }

    if (isTypingInChat()) return;

    if (["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"," "].includes(key)) {
      event.preventDefault();
    }

    keys[key] = true;
  }

  function onKeyUp(event) {
    keys[event.key.toLowerCase()] = false;
  }

  function onMouseDown(event) {
    if (event.button !== 0) return;
    if (emoteWheelOpen) return;
    if (currentMode !== "3d") return;
    if (!sceneMount.contains(event.target)) return;

    if (
      event.target.closest("button") ||
      event.target.closest("#chat-container") ||
      event.target.closest("#joystick-container") ||
      event.target.closest("#jump-container")
    ) return;

    // Request pointer lock (FPS-style mouse look).
    if (pointerLockSupported && !pointerLocked && !pointerLockFailed) {
      const canvas = (world3D && world3D.domElement) || sceneMount.querySelector("canvas");
      if (canvas && canvas.requestPointerLock) {
        try {
          const result = canvas.requestPointerLock();
          if (result && typeof result.catch === "function") {
            result.catch(() => { pointerLockFailed = true; });
          }
        } catch (err) {
          pointerLockFailed = true;
        }
      }
    }

    // Also start drag-to-look as a fallback (used if lock fails or is pending).
    // When lock engages, onPointerLockChange disables dragging.
    draggingCamera = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
    event.preventDefault();
  }

  function onMouseMove(event) {
    if (pointerLocked) {
      lookDelta.x += event.movementX || 0;
      lookDelta.y += event.movementY || 0;
      return;
    }
    if (!draggingCamera) return;
    lookDelta.x += event.clientX - lastMouseX;
    lookDelta.y += event.clientY - lastMouseY;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
  }

  function onMouseUp(event) {
    if (event.button === 0) draggingCamera = false;
  }

  function onTouchStart(event) {
    if (emoteWheelOpen) return;
    if (currentMode !== "3d") return;
    if (isTypingInChat()) return;

    const target = event.target;
    if (
      target.closest("button") ||
      target.closest("#chat-container") ||
      target.closest("#joystick-container") ||
      target.closest("#jump-container")
    ) return;

    for (const touch of event.changedTouches) {
      if (cameraTouchId === null) {
        cameraTouchId = touch.identifier;
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
        break;
      }
    }
  }

  function onTouchMove(event) {
    if (cameraTouchId === null) return;
    for (const touch of event.changedTouches) {
      if (touch.identifier === cameraTouchId) {
        lookDelta.x += touch.clientX - lastTouchX;
        lookDelta.y += touch.clientY - lastTouchY;
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
        event.preventDefault();
        break;
      }
    }
  }

  function onTouchEnd(event) {
    if (cameraTouchId === null) return;
    for (const touch of event.changedTouches) {
      if (touch.identifier === cameraTouchId) {
        cameraTouchId = null;
        break;
      }
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      clearInputs();
      if (emoteWheelOpen) closeEmoteWheel();
    }
  }

  function onGamePointerDown(event) {
    if (event.target !== chatInput && document.activeElement === chatInput) {
      chatInput.blur();
    }
    window.focus();
  }

  gameScreen.addEventListener("pointerdown", onGamePointerDown);
  gameScreen.addEventListener("mousedown", onMouseDown);
  gameScreen.addEventListener("touchstart", onTouchStart, { passive: true });
  gameScreen.addEventListener("touchmove", onTouchMove, { passive: false });
  gameScreen.addEventListener("touchend", onTouchEnd);
  gameScreen.addEventListener("touchcancel", onTouchEnd);

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("keydown", onKeyDown, { passive: false });
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearInputs);
  document.addEventListener("visibilitychange", onVisibilityChange);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  document.addEventListener("pointerlockerror", onPointerLockError);

  // Emote HUD button
  let cleanupEmoteBtn = null;
  if (emoteBtn) {
    const toggleWheel = (e) => {
      e.preventDefault();
      if (emoteWheelOpen) closeEmoteWheel();
      else openEmoteWheel();
    };
    emoteBtn.addEventListener("click", toggleWheel);
    cleanupEmoteBtn = () => {
      emoteBtn.removeEventListener("click", toggleWheel);
    };
  }

  // ==================================================
  // JOYSTICK
  // ==================================================

  let cleanupJoystick = null;

  if (joystickContainer && joystickThumb) {
    const maxDist = 25;
    let joystickTouchId = null;

    function updateStick(clientX, clientY) {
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
    }

    function resetStick() {
      joystickThumb.style.transform = "translate(0px, 0px)";
      joystickVec.x = 0;
      joystickVec.y = 0;
    }

    function onTouchStart(event) {
      if (emoteWheelOpen) return;
      event.preventDefault();
      for (const touch of event.changedTouches) {
        if (joystickTouchId === null) {
          joystickTouchId = touch.identifier;
          updateStick(touch.clientX, touch.clientY);
          break;
        }
      }
    }

    function onTouchMove(event) {
      if (emoteWheelOpen) return;
      event.preventDefault();
      if (joystickTouchId === null) return;
      for (const touch of event.changedTouches) {
        if (touch.identifier === joystickTouchId) {
          updateStick(touch.clientX, touch.clientY);
          break;
        }
      }
    }

    function onTouchEnd(event) {
      if (joystickTouchId === null) return;
      for (const touch of event.changedTouches) {
        if (touch.identifier === joystickTouchId) {
          joystickTouchId = null;
          resetStick();
          break;
        }
      }
    }

    joystickContainer.addEventListener("touchstart", onTouchStart, { passive: false });
    joystickContainer.addEventListener("touchmove", onTouchMove, { passive: false });
    joystickContainer.addEventListener("touchend", onTouchEnd);
    joystickContainer.addEventListener("touchcancel", onTouchEnd);

    cleanupJoystick = () => {
      joystickContainer.removeEventListener("touchstart", onTouchStart);
      joystickContainer.removeEventListener("touchmove", onTouchMove);
      joystickContainer.removeEventListener("touchend", onTouchEnd);
      joystickContainer.removeEventListener("touchcancel", onTouchEnd);
    };
  }

  // ==================================================
  // JUMP BUTTON
  // ==================================================

  let cleanupJumpBtn = null;

  if (jumpBtn) {
    const pressJump = event => {
      if (emoteWheelOpen) return;
      event.preventDefault();
      jumpButtonDown = true;
    };

    const releaseJump = event => {
      if (event) event.preventDefault();
      jumpButtonDown = false;
    };

    jumpBtn.addEventListener("touchstart", pressJump, { passive: false });
    jumpBtn.addEventListener("touchend", releaseJump);
    jumpBtn.addEventListener("touchcancel", releaseJump);
    jumpBtn.addEventListener("mousedown", pressJump);
    window.addEventListener("mouseup", releaseJump);

    cleanupJumpBtn = () => {
      jumpBtn.removeEventListener("touchstart", pressJump);
      jumpBtn.removeEventListener("touchend", releaseJump);
      jumpBtn.removeEventListener("touchcancel", releaseJump);
      jumpBtn.removeEventListener("mousedown", pressJump);
      window.removeEventListener("mouseup", releaseJump);
    };
  }

  // ==================================================
  // RESIZE
  // ==================================================

  function resize2D() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    logicalWidth = window.innerWidth;
    logicalHeight = window.innerHeight;

    canvas2D.width = Math.floor(logicalWidth * dpr);
    canvas2D.height = Math.floor(logicalHeight * dpr);

    canvas2D.style.width = logicalWidth + "px";
    canvas2D.style.height = logicalHeight + "px";

    ctx2D.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize2D();
  window.addEventListener("resize", resize2D);

  // ==================================================
  // 2D SPEECH BUBBLES
  // ==================================================

  function drawSpeechBubble(ctx, x, y, message, color) {
    ctx.save();
    ctx.font = "13px Arial";

    const maxWidth = 220;
    const padding = 10;
    const text = message.length > 65
      ? message.slice(0, 62) + "..."
      : message;

    const lines = [];
    let currentLine = "";

    for (const word of text.split(" ")) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = 17;
    const textWidth = Math.min(
      maxWidth,
      Math.max(...lines.map(line => ctx.measureText(line).width), 30)
    );

    const width = textWidth + padding * 2;
    const height = lines.length * lineHeight + padding * 2;
    const left = x - width / 2;
    const top = y - height - 14;

    ctx.shadowColor = "rgba(0,0,0,0.2)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = currentDarkMode ? "#252a35" : "#ffffff";
    ctx.beginPath();
    ctx.roundRect(left, top, width, height, 10);
    ctx.fill();

    ctx.shadowColor = "transparent";
    ctx.beginPath();
    ctx.moveTo(x - 7, top + height - 1);
    ctx.lineTo(x, top + height + 8);
    ctx.lineTo(x + 7, top + height - 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = color || (currentDarkMode ? "#fff" : "#222");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    lines.forEach((line, index) => {
      ctx.fillText(
        line,
        x,
        top + padding + lineHeight * index + lineHeight / 2
      );
    });

    ctx.restore();
  }

  // ==================================================
  // 2D RENDERING
  // ==================================================

  function render2D(playersToDraw, now) {
    const me = playersToDraw[playerName];
    if (!me) return;

    const camX = me.x + me.size / 2 - logicalWidth / 2;
    const camY = me.y + me.size / 2 - logicalHeight / 2;

    ctx2D.clearRect(0, 0, logicalWidth, logicalHeight);
    ctx2D.save();
    ctx2D.translate(-camX, -camY);

    const tileStartX = Math.floor(camX / TILE_W);
    const tileEndX = Math.ceil((camX + logicalWidth) / TILE_W);
    const tileStartY = Math.floor(camY / TILE_H);
    const tileEndY = Math.ceil((camY + logicalHeight) / TILE_H);

    for (let tx = tileStartX; tx <= tileEndX; tx++) {
      for (let ty = tileStartY; ty <= tileEndY; ty++) {
        drawWorld2D(ctx2D, currentDarkMode, tx, ty);
      }
    }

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
      ctx2D.textAlign = "left";
      ctx2D.fillStyle = currentDarkMode ? "#eee" : "#222";
      ctx2D.fillText(name, player.x, player.y - 6);

      const bubble = chatBubbles.get(name);
      if (bubble && bubble.expires > now) {
        drawSpeechBubble(
          ctx2D,
          player.x + player.size / 2,
          player.y - 16,
          bubble.message,
          bubble.color
        );
      }
    }

    ctx2D.restore();

    drawMinimap2D(ctx2D, playersToDraw, playerName, logicalWidth, logicalHeight);
  }

  // ==================================================
  // GAME LOOP
  // ==================================================

  let lastSync = 0;
  let previousFrame = performance.now();

  function loop(now) {
    const deltaTime = Math.min((now - previousFrame) / 1000, 0.05);
    previousFrame = now;

    isSprinting = !isTypingInChat() && !emoteWheelOpen && !!keys["shift"];

    let forward = 0;
    let right = 0;

    if (!isTypingInChat() && !emoteWheelOpen) {
      if (keys.arrowup || keys.w) forward += 1;
      if (keys.arrowdown || keys.s) forward -= 1;
      if (keys.arrowright || keys.d) right += 1;
      if (keys.arrowleft || keys.a) right -= 1;
    }

    if (Math.abs(joystickVec.x) > 0.1 || Math.abs(joystickVec.y) > 0.1) {
      forward = -joystickVec.y;
      right = joystickVec.x;
    }

    let dirX = 0;
    let dirY = 0;

    if (forward !== 0 || right !== 0) {
      if (currentMode === "2d") {
        dirX = right;
        dirY = -forward;
      } else {
        const yaw = world3D ? world3D.getCameraYaw() : 0;
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        dirX = -sinY * forward + cosY * right;
        dirY = -cosY * forward - sinY * right;
      }

      const mag = Math.hypot(dirX, dirY);
      if (mag > 0.0001) { dirX /= mag; dirY /= mag; }
    }

    const hasInput = forward !== 0 || right !== 0;
    const targetSpeed = isSprinting ? SPRINT_SPEED : WALK_SPEED;
    const targetVX = hasInput ? dirX * targetSpeed : 0;
    const targetVY = hasInput ? dirY * targetSpeed : 0;

    const accelRate = hasInput
      ? (isSprinting ? SPRINT_ACCEL : WALK_ACCEL)
      : (isSprinting ? SPRINT_DECEL : WALK_DECEL);

    const control = isGrounded ? 1 : AIR_CONTROL;
    const dvx = targetVX - velX;
    const dvy = targetVY - velY;
    const dvMag = Math.hypot(dvx, dvy);
    const maxDelta = accelRate * control * deltaTime;

    if (dvMag > maxDelta && dvMag > 0.001) {
      velX += (dvx / dvMag) * maxDelta;
      velY += (dvy / dvMag) * maxDelta;
    } else {
      velX = targetVX;
      velY = targetVY;
    }

    localPos.x += velX * deltaTime;
    localPos.y += velY * deltaTime;
    localSpeed = Math.hypot(velX, velY) / WALK_SPEED;

    const jumpInput = keys[" "] || jumpButtonDown;
    const jumpJustPressed = jumpInput && !prevJumpInput;
    prevJumpInput = jumpInput;

    // Movement or jump cancels the active emote.
    if (localEmote && (hasInput || (jumpJustPressed && isGrounded))) {
      localEmote = null;
      localEmoteStart = 0;
    }

    // One-shot emote expires automatically.
    if (localEmote) {
      const meta = EMOTE_DATA[localEmote];
      if (meta && meta.duration !== null && now - localEmoteStart > meta.duration) {
        localEmote = null;
        localEmoteStart = 0;
      }
    }

    if (!isTypingInChat() && !emoteWheelOpen && jumpJustPressed && isGrounded) {
      localJumpVel = JUMP_VELOCITY;
      isGrounded = false;
      jumpHeld = true;
    }

    if (!isGrounded && localJumpVel > 0 && jumpHeld && !jumpInput) {
      localJumpVel *= JUMP_CUT_FACTOR;
      jumpHeld = false;
    }

    if (!isGrounded) {
      localJumpVel -= GRAVITY * deltaTime;
      localJumpY += localJumpVel * deltaTime;

      if (localJumpY <= 0) {
        const impactSpeed = Math.abs(localJumpVel);
        landingImpact = Math.min(1, impactSpeed / 1000);
        localJumpY = 0;
        localJumpVel = 0;
        isGrounded = true;
        jumpHeld = false;
      }
    }

    landingImpact = Math.max(0, landingImpact - deltaTime * 4);

    if (world3D && currentMode === "3d" && !emoteWheelOpen) {
      world3D.updateFollowCamera({
        dx: lookDelta.x,
        dy: lookDelta.y
      });
    }
    lookDelta.x = 0;
    lookDelta.y = 0;

    if (now - lastSync > 50) {
      lastSync = now;

      const rx = Math.round(localPos.x);
      const ry = Math.round(localPos.y);
      const rz = Math.round(localJumpY);
      const rl = Math.round(landingImpact * 10) / 10;
      const re = localEmote || "";

      if (
        rx !== lastSentX || ry !== lastSentY ||
        rz !== lastSentZ || rl !== lastSentLand ||
        re !== lastSentEmote
      ) {
        lastSentX = rx;
        lastSentY = ry;
        lastSentZ = rz;
        lastSentLand = rl;
        lastSentEmote = re;
        set(thisPlayerRef, makeNetworkData());
      }
    }

    const playersToDraw = {
      ...currentPlayers,
      [playerName]: makeLocalData()
    };

    for (const [name, bubble] of chatBubbles.entries()) {
      if (bubble.expires <= now) chatBubbles.delete(name);
    }

    let progress = 1;
    if (transition.active) {
      progress = (now - transition.start) / transition.duration;
      if (progress >= 1) { progress = 1; transition.active = false; }
    }

    world3D.syncPlayers(playersToDraw, playerName, deltaTime);

    if (transition.active) {
      sceneMount.style.opacity = "1";
      canvas2D.style.opacity = String(transition.targetIs3D ? 1 - progress : progress);
      world3D.render(playerName, progress, transition.targetIs3D);
      render2D(playersToDraw, now);
    } else if (currentMode === "3d") {
      sceneMount.style.opacity = "1";
      canvas2D.style.opacity = "0";
      canvas2D.style.pointerEvents = "none";
      world3D.render(playerName, 1, true);
    } else {
      sceneMount.style.opacity = "0";
      canvas2D.style.opacity = "1";
      canvas2D.style.pointerEvents = "auto";
      render2D(playersToDraw, now);
    }

    activeLoopId = requestAnimationFrame(loop);
  }

  activeLoopId = requestAnimationFrame(loop);

  // ==================================================
  // CLEANUP
  // ==================================================

  cleanupHandlers = () => {
    if (activeLoopId) {
      cancelAnimationFrame(activeLoopId);
      activeLoopId = null;
    }

    unsubPlayers();
    unsubChat();

    if (cleanupJoystick) cleanupJoystick();
    if (cleanupJumpBtn) cleanupJumpBtn();
    if (cleanupEmoteBtn) cleanupEmoteBtn();

    window.removeEventListener("resize", resize2D);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", clearInputs);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);

    gameScreen.removeEventListener("pointerdown", onGamePointerDown);
    gameScreen.removeEventListener("mousedown", onMouseDown);
    gameScreen.removeEventListener("touchstart", onTouchStart);
    gameScreen.removeEventListener("touchmove", onTouchMove);
    gameScreen.removeEventListener("touchend", onTouchEnd);
    gameScreen.removeEventListener("touchcancel", onTouchEnd);

    document.removeEventListener("visibilitychange", onVisibilityChange);
    document.removeEventListener("pointerlockchange", onPointerLockChange);
    document.removeEventListener("pointerlockerror", onPointerLockError);

    if (sendBtn) sendBtn.onclick = null;
    if (chatInput) chatInput.onkeydown = null;

    // Close & remove wheel
    if (emoteWheelEl && emoteWheelEl.parentNode) {
      emoteWheelEl.parentNode.removeChild(emoteWheelEl);
    }
    emoteWheelEl = null;
    emoteWheelBackdrop = null;
    emoteWheelOpen = false;

    // Clear local emote so it doesn't persist for the next session.
    if (localEmote) {
      localEmote = null;
      localEmoteStart = 0;
    }

    clearInputs();
    chatBubbles.clear();

    if (world3D && typeof world3D.dispose === "function") {
      world3D.dispose();
    }

    world3D = null;
    currentPlayers = {};
  };
}