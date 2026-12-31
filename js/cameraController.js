/**
 * Norden Ice Hall — 4-Stage Camera Choreography & Input Controller
 * Stages:
 *  - "aerial":  Damped orbit + zoom around the floodlit arena
 *  - "section": Eased fly-in directly facing the selected seating block
 *  - "pov":     Fast curved dive into eye-level seat sightline with drag-to-look
 */

import * as THREE from "three";

const DEFAULT_AERIAL_POS = new THREE.Vector3(50, 128, 124);
const DEFAULT_AERIAL_TARGET = new THREE.Vector3(0, 1.5, 0);

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 5);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class CameraController {
  constructor(camera, { onDiveStart, onFirstPovDrag } = {}) {
    this.camera = camera;
    this.onDiveStart = onDiveStart || (() => {});
    this.onFirstPovDrag = onFirstPovDrag || (() => {});

    this.mode = "aerial";
    this.isTransitioning = false;

    // Aerial spherical orbit state
    const offset = DEFAULT_AERIAL_POS.clone().sub(DEFAULT_AERIAL_TARGET);
    this.spherical = new THREE.Spherical().setFromVector3(offset);
    this.targetSpherical = this.spherical.clone();
    this.aerialTarget = DEFAULT_AERIAL_TARGET.clone();

    // Section picker base framing (subtle parallax allowed)
    this.sectionCamBase = new THREE.Vector3();
    this.sectionLookBase = new THREE.Vector3();
    this.sectionParallax = new THREE.Vector2(0, 0);
    this.sectionRight = new THREE.Vector3(1, 0, 0);

    // POV head-look state
    this.povOrigin = new THREE.Vector3();
    this.povBaseYaw = 0;
    this.povBasePitch = -0.14;
    this.povYawOffset = 0;
    this.povPitchOffset = 0;
    this.povTargetYawOffset = 0;
    this.povTargetPitchOffset = 0;
    this.hasDraggedInPov = false;

    // Transition animation envelope
    this.trans = {
      active: false,
      elapsed: 0,
      duration: 1.0,
      startPos: new THREE.Vector3(),
      endPos: new THREE.Vector3(),
      ctrlPos: new THREE.Vector3(),
      startLook: new THREE.Vector3(),
      endLook: new THREE.Vector3(),
      startFov: 42,
      endFov: 42,
      fovKick: 0,
      easing: "cubic",
    };

    // Place camera cleanly at default aerial view immediately
    this.camera.position.copy(DEFAULT_AERIAL_POS);
    this.camera.lookAt(DEFAULT_AERIAL_TARGET);
    this.camera.fov = 42;
    this.camera.updateProjectionMatrix();

    this._tmpLook = new THREE.Vector3();
    this._tmpPos = new THREE.Vector3();
    this._tmpTarget = new THREE.Vector3();
  }

  _startTransition({ endPos, endLook, ctrlPos = null, duration = 1.0, endFov = 42, fovKick = 0, easing = "cubic" }) {
    this.trans.active = true;
    this.isTransitioning = true;
    this.trans.elapsed = 0;
    this.trans.duration = duration;
    this.trans.startPos.copy(this.camera.position);
    this.trans.endPos.copy(endPos);

    if (ctrlPos) {
      this.trans.ctrlPos.copy(ctrlPos);
    } else {
      // Gentle arched midpoint
      this.trans.ctrlPos
        .copy(this.trans.startPos)
        .lerp(endPos, 0.5)
        .add(new THREE.Vector3(0, 6, 0));
    }

    // Derive current look-at point along camera forward vector
    const curDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.trans.startLook.copy(this.camera.position).addScaledVector(curDir, 28);
    this.trans.endLook.copy(endLook);
    this.trans.startFov = this.camera.fov;
    this.trans.endFov = endFov;
    this.trans.fovKick = fovKick;
    this.trans.easing = easing;
  }

  goToAerial(instant = false) {
    this.mode = "aerial";
    this.targetSpherical.setFromVector3(DEFAULT_AERIAL_POS.clone().sub(DEFAULT_AERIAL_TARGET));
    if (instant) {
      this.spherical.copy(this.targetSpherical);
      this.trans.active = false;
      this.isTransitioning = false;
      this.camera.position.copy(DEFAULT_AERIAL_POS);
      this.camera.lookAt(DEFAULT_AERIAL_TARGET);
      this.camera.fov = 42;
      this.camera.updateProjectionMatrix();
      return;
    }

    this._startTransition({
      endPos: DEFAULT_AERIAL_POS.clone(),
      endLook: DEFAULT_AERIAL_TARGET.clone(),
      ctrlPos: this.camera.position.clone().lerp(DEFAULT_AERIAL_POS, 0.45).add(new THREE.Vector3(0, 14, 0)),
      duration: 1.05,
      endFov: 42,
      easing: "cubic",
    });
  }

  goToSection(section) {
    this.mode = "section";
    this.sectionParallax.set(0, 0);

    const n = new THREE.Vector3(section.normal.x, 0, section.normal.z).normalize();
    const inward = n.clone().negate();

    // Frame the block cleanly from inside the arena bowl
    const dist = section.tierKey === "club" ? 18.2 : section.tierKey === "lower" ? 18.5 : 23.0;
    const heightOffset = section.tierKey === "club" ? 2.8 : section.tierKey === "lower" ? 4.4 : 3.4;

    const target = new THREE.Vector3(section.center.x, section.center.y - 0.15, section.center.z);
    const endPos = target
      .clone()
      .addScaledVector(inward, dist)
      .add(new THREE.Vector3(0, heightOffset, 0));

    // Clamp slightly inside bowl so camera never clips behind center-ice low boards awkwardly
    endPos.y = Math.max(4.5, endPos.y);

    this.sectionCamBase.copy(endPos);
    this.sectionLookBase.copy(target);
    this.sectionRight.crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize();

    const ctrlPos = this.camera.position
      .clone()
      .lerp(endPos, 0.52)
      .add(new THREE.Vector3(0, 10, 0));

    this._startTransition({
      endPos,
      endLook: target,
      ctrlPos,
      duration: 1.08,
      endFov: 45,
      easing: "quint",
    });
  }

  goToSeatPov(seat) {
    this.mode = "pov";
    this.hasDraggedInPov = false;

    const inwardX = -seat.nx;
    const inwardZ = -seat.nz;

    // Eye-level seated position slightly forward of backrest
    this.povOrigin.set(
      seat.x + inwardX * 0.18,
      seat.y + 1.24,
      seat.z + inwardZ * 0.18
    );

    // Look directly across the ice toward center ice (0, 0.6, 0) blended slightly with inward normal
    const toCenter = new THREE.Vector3(0 - this.povOrigin.x, 0.5 - this.povOrigin.y, 0 - this.povOrigin.z).normalize();
    const inwardVec = new THREE.Vector3(inwardX, -0.14, inwardZ).normalize();
    const lookDir = toCenter.lerp(inwardVec, 0.2).normalize();

    this.povBaseYaw = Math.atan2(lookDir.x, lookDir.z);
    this.povBasePitch = clamp(Math.asin(lookDir.y), -0.45, 0.4);
    this.povYawOffset = 0;
    this.povPitchOffset = 0;
    this.povTargetYawOffset = 0;
    this.povTargetPitchOffset = 0;

    const endLook = this.povOrigin.clone().addScaledVector(lookDir, 28);
    const ctrlPos = this.camera.position
      .clone()
      .lerp(this.povOrigin, 0.55)
      .add(new THREE.Vector3(0, -1.2, 0));

    this.onDiveStart();

    this._startTransition({
      endPos: this.povOrigin.clone(),
      endLook,
      ctrlPos,
      duration: 0.92,
      endFov: 58,
      fovKick: 10,
      easing: "quint",
    });
  }

  handleDrag(dx, dy) {
    if (this.isTransitioning) return;

    if (this.mode === "aerial") {
      this.targetSpherical.theta -= dx * 0.0052;
      this.targetSpherical.phi = clamp(
        this.targetSpherical.phi - dy * 0.0044,
        THREE.MathUtils.degToRad(24),
        THREE.MathUtils.degToRad(68)
      );
    } else if (this.mode === "section") {
      this.sectionParallax.x = clamp(this.sectionParallax.x - dx * 0.015, -3.2, 3.2);
      this.sectionParallax.y = clamp(this.sectionParallax.y + dy * 0.012, -1.8, 1.8);
    } else if (this.mode === "pov") {
      this.povTargetYawOffset = clamp(
        this.povTargetYawOffset + dx * 0.0042,
        -THREE.MathUtils.degToRad(88),
        THREE.MathUtils.degToRad(88)
      );
      this.povTargetPitchOffset = clamp(
        this.povTargetPitchOffset + dy * 0.0036,
        -THREE.MathUtils.degToRad(30),
        THREE.MathUtils.degToRad(36)
      );
      if (!this.hasDraggedInPov && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
        this.hasDraggedInPov = true;
        this.onFirstPovDrag();
      }
    }
  }

  handleWheel(deltaY) {
    if (this.isTransitioning) return;
    if (this.mode === "aerial") {
      this.targetSpherical.radius = clamp(this.targetSpherical.radius + deltaY * 0.095, 92, 265);
    } else if (this.mode === "pov") {
      this.camera.fov = clamp(this.camera.fov + deltaY * 0.018, 44, 70);
      this.camera.updateProjectionMatrix();
    }
  }

  nudgePov(dYaw, dPitch) {
    if (this.mode !== "pov" || this.isTransitioning) return;
    this.povTargetYawOffset = clamp(
      this.povTargetYawOffset + dYaw,
      -THREE.MathUtils.degToRad(88),
      THREE.MathUtils.degToRad(88)
    );
    this.povTargetPitchOffset = clamp(
      this.povTargetPitchOffset + dPitch,
      -THREE.MathUtils.degToRad(30),
      THREE.MathUtils.degToRad(36)
    );
    if (!this.hasDraggedInPov) {
      this.hasDraggedInPov = true;
      this.onFirstPovDrag();
    }
  }

  update(dt) {
    const damp = 1 - Math.exp(-dt * 8.5);

    if (this.trans.active) {
      this.trans.elapsed += dt;
      const rawT = clamp(this.trans.elapsed / this.trans.duration, 0, 1);
      const t = this.trans.easing === "quint" ? easeOutQuint(rawT) : easeInOutCubic(rawT);

      // Quadratic Bezier curved flight path
      const inv = 1 - t;
      this._tmpPos.set(
        inv * inv * this.trans.startPos.x + 2 * inv * t * this.trans.ctrlPos.x + t * t * this.trans.endPos.x,
        inv * inv * this.trans.startPos.y + 2 * inv * t * this.trans.ctrlPos.y + t * t * this.trans.endPos.y,
        inv * inv * this.trans.startPos.z + 2 * inv * t * this.trans.ctrlPos.z + t * t * this.trans.endPos.z
      );

      this._tmpLook.copy(this.trans.startLook).lerp(this.trans.endLook, t);
      this.camera.position.copy(this._tmpPos);
      this.camera.lookAt(this._tmpLook);

      // FOV kick peak mid-dive for cinematic sensation of speed
      const kick = Math.sin(rawT * Math.PI) * this.trans.fovKick;
      this.camera.fov = THREE.MathUtils.lerp(this.trans.startFov, this.trans.endFov, t) + kick;
      this.camera.updateProjectionMatrix();

      if (rawT >= 1) {
        this.trans.active = false;
        this.isTransitioning = false;
        this.camera.fov = this.trans.endFov;
        this.camera.updateProjectionMatrix();
        if (this.mode === "aerial") {
          this.spherical.setFromVector3(this.camera.position.clone().sub(this.aerialTarget));
          this.targetSpherical.copy(this.spherical);
        }
      }
      return;
    }

    if (this.mode === "aerial") {
      this.spherical.radius += (this.targetSpherical.radius - this.spherical.radius) * damp;
      this.spherical.theta += (this.targetSpherical.theta - this.spherical.theta) * damp;
      this.spherical.phi += (this.targetSpherical.phi - this.spherical.phi) * damp;
      this._tmpPos.setFromSpherical(this.spherical).add(this.aerialTarget);
      this.camera.position.copy(this._tmpPos);
      this.camera.lookAt(this.aerialTarget);
    } else if (this.mode === "section") {
      this._tmpPos
        .copy(this.sectionCamBase)
        .addScaledVector(this.sectionRight, this.sectionParallax.x)
        .add(new THREE.Vector3(0, this.sectionParallax.y, 0));
      this.camera.position.lerp(this._tmpPos, damp);
      this.camera.lookAt(this.sectionLookBase);
    } else if (this.mode === "pov") {
      this.povYawOffset += (this.povTargetYawOffset - this.povYawOffset) * damp;
      this.povPitchOffset += (this.povTargetPitchOffset - this.povPitchOffset) * damp;

      const yaw = this.povBaseYaw + this.povYawOffset;
      const pitch = this.povBasePitch + this.povPitchOffset;

      const dirX = Math.sin(yaw) * Math.cos(pitch);
      const dirY = Math.sin(pitch);
      const dirZ = Math.cos(yaw) * Math.cos(pitch);

      this.camera.position.copy(this.povOrigin);
      this._tmpTarget.set(
        this.povOrigin.x + dirX * 30,
        this.povOrigin.y + dirY * 30,
        this.povOrigin.z + dirZ * 30
      );
      this.camera.lookAt(this._tmpTarget);
    }
  }
}
