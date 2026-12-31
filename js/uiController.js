/**
 * Norden Ice Hall — Minimal Floating HUD & Projected Tooltip Controller
 */

import * as THREE from "three";

export class UIController {
  constructor({ onBack, onToggleHold }) {
    this.backBtn = document.getElementById("back-btn");
    this.backBtnLabel = document.getElementById("back-btn-label");
    this.hudBottom = document.getElementById("hud-bottom");
    this.tooltip = document.getElementById("floating-tooltip");
    this.diveBlur = document.getElementById("dive-blur");

    this.onBack = onBack;
    this.onToggleHold = onToggleHold;

    this.backBtn.addEventListener("click", () => this.onBack());

    this._projVec = new THREE.Vector3();
    this._currentTooltipKey = "";
    this._dragCueEl = null;
  }

  triggerDiveBlur() {
    if (!this.diveBlur) return;
    this.diveBlur.classList.remove("is-diving");
    // Force reflow to restart animation reliably on repeat dives
    void this.diveBlur.offsetWidth;
    this.diveBlur.classList.add("is-diving");
  }

  hideDragCue() {
    if (this._dragCueEl) {
      this._dragCueEl.classList.add("is-hidden");
    }
  }

  updateBackButton(stage, activeSection) {
    if (stage === "aerial") {
      this.backBtn.hidden = true;
      return;
    }
    this.backBtn.hidden = false;
    if (stage === "section") {
      this.backBtnLabel.textContent = "All Sections";
    } else if (stage === "pov" && activeSection) {
      this.backBtnLabel.textContent = `Section ${activeSection.id}`;
    }
  }

  renderBottomHUD({
    stage,
    hoveredSection = null,
    activeSection = null,
    selectedSeat = null,
    isHeld = false,
    hasDraggedInPov = false,
  }) {
    this._dragCueEl = null;

    if (stage === "aerial") {
      if (hoveredSection) {
        this.hudBottom.innerHTML = `
          <div class="hud-block">
            <span class="hud-block__num">${hoveredSection.id}</span>
            <span class="hud-block__divider" aria-hidden="true"></span>
            <div class="hud-block__copy">
              <span class="hud-block__title">${hoveredSection.zoneShort}, ${hoveredSection.tierShort}</span>
              <span class="hud-block__meta">${hoveredSection.displaySeatCount} seats from $${hoveredSection.minPrice}</span>
            </div>
          </div>
        `;
      } else {
        this.hudBottom.innerHTML = `
          <div class="hud-idle">
            <p class="hud-idle__title">CHOOSE A SECTION</p>
            <p class="hud-idle__sub">Lower Tier from $51, Club Level from $190, Upper Tier from $32</p>
          </div>
        `;
      }
      return;
    }

    if (stage === "section" && activeSection) {
      this.hudBottom.innerHTML = `
        <div class="hud-block">
          <span class="hud-block__num">${activeSection.id}</span>
          <span class="hud-block__divider" aria-hidden="true"></span>
          <div class="hud-block__copy">
            <span class="hud-block__title">${activeSection.zoneShort}, ${activeSection.tierShort}</span>
            <span class="hud-block__meta">${activeSection.displaySeatCount} seats from $${activeSection.minPrice}. ${activeSection.perk}</span>
          </div>
          <span class="hud-picker-cue">
            <span class="hud-picker-dot" aria-hidden="true"></span>
            Choose a free seat
          </span>
        </div>
      `;
      return;
    }

    if (stage === "pov" && activeSection && selectedSeat) {
      const btnText = isHeld ? "SEAT HELD FOR YOU" : "BUY THIS SEAT";
      const cueHiddenClass = isHeld || hasDraggedInPov ? "is-hidden" : "";
      this.hudBottom.innerHTML = `
        <div class="hud-pov">
          <div class="hud-pov__info">
            <span class="hud-block__num">${activeSection.id}</span>
            <span class="hud-block__divider" aria-hidden="true"></span>
            <div class="hud-block__copy">
              <span class="hud-pov__seat">ROW ${selectedSeat.row}, SEAT ${selectedSeat.seat}</span>
              <span class="hud-pov__zone">${activeSection.zoneName}, ${activeSection.tierName}</span>
            </div>
          </div>
          <span class="hud-drag-cue ${cueHiddenClass}">Drag to look around</span>
          <button id="buy-seat-btn" type="button" class="cta-pill ${isHeld ? "is-held" : ""}" aria-pressed="${isHeld}">
            <span>${btnText}</span>
            <span class="cta-pill__price">$${selectedSeat.price}</span>
          </button>
        </div>
      `;
      this._dragCueEl = this.hudBottom.querySelector(".hud-drag-cue");
      const buyBtn = this.hudBottom.querySelector("#buy-seat-btn");
      if (buyBtn) {
        buyBtn.addEventListener("click", () => this.onToggleHold());
      }
    }
  }

  hideTooltip() {
    this.tooltip.hidden = true;
    this._currentTooltipKey = "";
  }

  updateTooltipPosition(worldPos, camera, width, height) {
    this._projVec.set(worldPos.x, worldPos.y, worldPos.z);
    this._projVec.project(camera);

    if (this._projVec.z > 1) {
      this.tooltip.style.opacity = "0";
      return;
    }

    const rawX = (this._projVec.x * 0.5 + 0.5) * width;
    const rawY = (-this._projVec.y * 0.5 + 0.5) * height;

    const clampedX = Math.max(96, Math.min(width - 96, rawX));
    const clampedY = Math.max(102, Math.min(height - 96, rawY));

    this.tooltip.style.opacity = "1";
    this.tooltip.style.left = `${clampedX}px`;
    this.tooltip.style.top = `${clampedY}px`;
  }

  showBlockTooltip(section, worldPos, camera, width, height) {
    const key = `block-${section.id}`;
    if (this._currentTooltipKey !== key) {
      this._currentTooltipKey = key;
      this.tooltip.innerHTML = `
        <div class="tooltip-block-num">${section.id}</div>
        <div class="tooltip-block-zone">${section.zoneShort}, ${section.tierShort}</div>
        <div class="tooltip-block-meta">${section.displaySeatCount} seats from $${section.minPrice}</div>
      `;
    }
    this.tooltip.hidden = false;
    this.updateTooltipPosition(worldPos, camera, width, height);
  }

  showSeatTooltip(seat, camera, width, height) {
    const key = `seat-${seat.index}`;
    if (this._currentTooltipKey !== key) {
      this._currentTooltipKey = key;
      this.tooltip.innerHTML = `
        <div class="tooltip-seat-label">ROW ${seat.row}, SEAT ${seat.seat}</div>
        <div class="tooltip-seat-price">$${seat.price}</div>
      `;
    }
    this.tooltip.hidden = false;
    this.updateTooltipPosition({ x: seat.x, y: seat.y + 1.05, z: seat.z }, camera, width, height);
  }
}
