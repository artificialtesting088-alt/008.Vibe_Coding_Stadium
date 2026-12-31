/**
 * Norden Ice Hall — Main Application Orchestrator
 */

import * as THREE from "three";
import { buildArenaData } from "./arenaData.js";
import { buildArena } from "./arenaBuilder.js";
import { CameraController } from "./cameraController.js";
import { UIController } from "./uiController.js";

function showFallback() {
  const fb = document.getElementById("webgl-fallback");
  if (fb) fb.hidden = false;
}

async function init() {
  const stageEl = document.getElementById("webgl-stage");
  if (!stageEl) return;

  // Ensure display font is loaded before generating procedural canvas LED ribbon text
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.load("700 58px 'Barlow Condensed'"),
        new Promise((resolve) => setTimeout(resolve, 900)),
      ]);
    } catch {
      // Fallback font renders gracefully
    }
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
  } catch (err) {
    console.error("WebGL initialization failed:", err);
    showFallback();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.25, 860);

  // Build data & 3D arena
  const arenaData = buildArenaData();
  const arena = buildArena(scene, arenaData);

  // App state
  const state = {
    stage: "aerial", // "aerial" | "section" | "pov"
    hoveredSectionId: null,
    activeSectionId: null,
    hoveredSeatIndex: null,
    selectedSeatIndex: null,
    heldSeatIndex: null,
  };

  let ui;
  const camCtrl = new CameraController(camera, {
    onDiveStart: () => {
      if (ui) ui.triggerDiveBlur();
    },
    onFirstPovDrag: () => {
      if (ui) ui.hideDragCue();
    },
  });

  function syncSeats() {
    arena.updateSeatColors({
      stage: state.stage,
      hoveredSectionId: state.hoveredSectionId,
      activeSectionId: state.activeSectionId,
      hoveredSeatIndex: state.hoveredSeatIndex,
      heldSeatIndex: state.heldSeatIndex,
    });
  }

  function refreshHUD() {
    const hoveredSection =
      state.hoveredSectionId !== null ? arenaData.sectionMap.get(state.hoveredSectionId) : null;
    const activeSection =
      state.activeSectionId !== null ? arenaData.sectionMap.get(state.activeSectionId) : null;
    const selectedSeat =
      state.selectedSeatIndex !== null ? arenaData.seats[state.selectedSeatIndex] : null;
    const isHeld =
      state.selectedSeatIndex !== null && state.heldSeatIndex === state.selectedSeatIndex;

    ui.updateBackButton(state.stage, activeSection);
    ui.renderBottomHUD({
      stage: state.stage,
      hoveredSection,
      activeSection,
      selectedSeat,
      isHeld,
      hasDraggedInPov: camCtrl.hasDraggedInPov,
    });
  }

  function goToAerial() {
    state.stage = "aerial";
    state.activeSectionId = null;
    state.hoveredSeatIndex = null;
    state.selectedSeatIndex = null;
    state.hoveredSectionId = null;
    ui.hideTooltip();
    stageEl.classList.remove("is-pointer");
    syncSeats();
    refreshHUD();
    camCtrl.goToAerial();
  }

  function goToSection(sectionId) {
    const section = arenaData.sectionMap.get(sectionId);
    if (!section) return;
    state.stage = "section";
    state.activeSectionId = sectionId;
    state.hoveredSectionId = null;
    state.hoveredSeatIndex = null;
    state.selectedSeatIndex = null;
    ui.hideTooltip();
    stageEl.classList.remove("is-pointer");
    syncSeats();
    refreshHUD();
    camCtrl.goToSection(section);
  }

  function goToSeatPov(seatIndex) {
    const seat = arenaData.seats[seatIndex];
    if (!seat || !seat.available) return;
    state.stage = "pov";
    state.selectedSeatIndex = seatIndex;
    state.hoveredSeatIndex = null;
    ui.hideTooltip();
    stageEl.classList.remove("is-pointer");
    syncSeats();
    refreshHUD();
    camCtrl.goToSeatPov(seat);
  }

  function handleBack() {
    if (state.stage === "pov") {
      if (state.activeSectionId !== null) {
        goToSection(state.activeSectionId);
      } else {
        goToAerial();
      }
    } else if (state.stage === "section") {
      goToAerial();
    }
  }

  function handleToggleHold() {
    if (state.selectedSeatIndex === null) return;
    if (state.heldSeatIndex === state.selectedSeatIndex) {
      state.heldSeatIndex = null;
    } else {
      state.heldSeatIndex = state.selectedSeatIndex;
    }
    syncSeats();
    refreshHUD();
  }

  ui = new UIController({
    onBack: handleBack,
    onToggleHold: handleToggleHold,
  });

  // Initial HUD render
  refreshHUD();

  // ---------- Pointer / Raycasting & Drag Disambiguation ----------
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-10, -10);
  let pointerDown = false;
  let dragDistance = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let hoverDirty = false;
  let hoveredBlockHitPoint = new THREE.Vector3();

  function updatePointerNdc(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function performRaycastHover() {
    if (camCtrl.isTransitioning || state.stage === "pov") {
      ui.hideTooltip();
      stageEl.classList.remove("is-pointer");
      return;
    }

    raycaster.setFromCamera(pointerNdc, camera);

    if (state.stage === "aerial") {
      const hits = raycaster.intersectObjects(arena.sectionHitMeshes, false);
      const nextSectionId = hits.length > 0 ? hits[0].object.userData.sectionId : null;

      if (nextSectionId !== null) {
        const sec = arenaData.sectionMap.get(nextSectionId);
        hoveredBlockHitPoint.set(sec.center.x, sec.center.y + 3.2, sec.center.z);
        stageEl.classList.add("is-pointer");
        ui.showBlockTooltip(sec, hoveredBlockHitPoint, camera, window.innerWidth, window.innerHeight);
      } else {
        stageEl.classList.remove("is-pointer");
        ui.hideTooltip();
      }

      if (nextSectionId !== state.hoveredSectionId) {
        state.hoveredSectionId = nextSectionId;
        syncSeats();
        refreshHUD();
      }
      return;
    }

    if (state.stage === "section") {
      const hits = raycaster.intersectObject(arena.seatMesh, false);
      let nextSeatIndex = null;
      for (const hit of hits) {
        if (hit.instanceId === undefined) continue;
        const st = arenaData.seats[hit.instanceId];
        if (st && st.sectionId === state.activeSectionId && st.available) {
          nextSeatIndex = st.index;
          break;
        }
      }

      if (nextSeatIndex !== null) {
        const seat = arenaData.seats[nextSeatIndex];
        stageEl.classList.add("is-pointer");
        ui.showSeatTooltip(seat, camera, window.innerWidth, window.innerHeight);
      } else {
        stageEl.classList.remove("is-pointer");
        ui.hideTooltip();
      }

      if (nextSeatIndex !== state.hoveredSeatIndex) {
        state.hoveredSeatIndex = nextSeatIndex;
        syncSeats();
      }
    }
  }

  const dom = renderer.domElement;

  dom.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    pointerDown = true;
    dragDistance = 0;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    stageEl.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", (e) => {
    updatePointerNdc(e);
    if (pointerDown) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      dragDistance += Math.hypot(dx, dy);
      camCtrl.handleDrag(dx, dy);
    }
    hoverDirty = true;
  });

  window.addEventListener("pointerup", () => {
    if (!pointerDown) return;
    pointerDown = false;
    stageEl.classList.remove("is-dragging");

    // Treat as intentional click when drag movement stays under 6px
    if (dragDistance < 6 && !camCtrl.isTransitioning) {
      performRaycastHover();
      if (state.stage === "aerial" && state.hoveredSectionId !== null) {
        goToSection(state.hoveredSectionId);
      } else if (state.stage === "section" && state.hoveredSeatIndex !== null) {
        goToSeatPov(state.hoveredSeatIndex);
      }
    }
  });

  dom.addEventListener("pointerleave", () => {
    if (!pointerDown) {
      if (state.hoveredSectionId !== null || state.hoveredSeatIndex !== null) {
        state.hoveredSectionId = null;
        state.hoveredSeatIndex = null;
        syncSeats();
        if (state.stage === "aerial") refreshHUD();
      }
      ui.hideTooltip();
      stageEl.classList.remove("is-pointer");
    }
  });

  dom.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      camCtrl.handleWheel(e.deltaY);
    },
    { passive: false }
  );

  // Keyboard navigation
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      handleBack();
    } else if (state.stage === "pov") {
      const step = 0.09;
      if (e.key === "ArrowLeft") camCtrl.nudgePov(step, 0);
      if (e.key === "ArrowRight") camCtrl.nudgePov(-step, 0);
      if (e.key === "ArrowUp") camCtrl.nudgePov(0, step * 0.65);
      if (e.key === "ArrowDown") camCtrl.nudgePov(0, -step * 0.65);
    }
  });

  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Expose tiny read-only debug hook for testing/inspection without altering behavior
  const debugApi = {
    getState: () => ({ ...state, isTransitioning: camCtrl.isTransitioning }),
    goToAerial,
    goToSection,
    goToSeatPov,
    holdCurrentSeat: handleToggleHold,
  };
  window.__bernabeuArena = debugApi;
  window.__stadiumArena = debugApi;

  // ---------- Main Animation Loop ----------
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    arena.update(dt);
    camCtrl.update(dt);

    if (hoverDirty && !pointerDown) {
      hoverDirty = false;
      performRaycastHover();
    } else if (state.stage === "aerial" && state.hoveredSectionId !== null && !camCtrl.isTransitioning) {
      ui.updateTooltipPosition(hoveredBlockHitPoint, camera, window.innerWidth, window.innerHeight);
    } else if (state.stage === "section" && state.hoveredSeatIndex !== null && !camCtrl.isTransitioning) {
      const seat = arenaData.seats[state.hoveredSeatIndex];
      ui.updateTooltipPosition({ x: seat.x, y: seat.y + 1.05, z: seat.z }, camera, window.innerWidth, window.innerHeight);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

init();
