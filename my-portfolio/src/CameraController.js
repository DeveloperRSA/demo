/**
 * CameraController.js
 *
 * All camera movement in the portfolio goes through here.
 * Uses GSAP for smooth, eased transitions — no hard cuts ever.
 *
 * Supports:
 *   • Island-to-island transitions  (fly across the world)
 *   • Focus shots  (zoom to a specific point of interest)
 *   • Return to island overview
 *   • Idle drift  (subtle looping ambient movement)
 */

import * as THREE from 'three';
import gsap from 'gsap';
import { ISLAND_CONFIG } from './SceneManager.js';

export class CameraController {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {THREE.WebGLRenderer}     renderer   – for pointer events
   */
  constructor(camera, renderer) {
    this.camera   = camera;
    this.renderer = renderer;

    /** Look-at target that GSAP animates */
    this._lookTarget = new THREE.Vector3(0, 0, 0);

    /** Filled during an active tween to allow interruption */
    this._activeTween = null;

    /** Idle drift tween reference */
    this._idleTween = null;

    /** True while a transition is playing */
    this.isTransitioning = false;

    /** Base camera position for the current island (restored by returnToIsland) */
    this._currentBase = {
      pos    : ISLAND_CONFIG.main.cameraPos.clone(),
      target : ISLAND_CONFIG.main.cameraTarget.clone(),
    };
  }

  // ─────────────────────────────────────────────────────────────────
  //  update()   — call every frame
  // ─────────────────────────────────────────────────────────────────
  update() {
    this.camera.lookAt(this._lookTarget);
  }

  // ─────────────────────────────────────────────────────────────────
  //  flyToIsland(key, options?)
  //  Cinematic transition to a new island.
  //
  //  Phases:
  //    1. Pull back + rise  (dramatic departure)
  //    2. Fly across        (long arc)
  //    3. Settle in         (gentle arrival)
  // ─────────────────────────────────────────────────────────────────
  flyToIsland(key, { onComplete } = {}) {
    this._killActive();
    this.isTransitioning = true;
    this._stopIdleDrift();

    const cfg = ISLAND_CONFIG[key];
    if (!cfg) { console.warn(`[CameraController] Unknown island: ${key}`); return; }

    const destPos    = cfg.cameraPos.clone();
    const destTarget = cfg.cameraTarget.clone();

    const cam    = this.camera;
    const looker = this._lookTarget;

    // Intermediate "pull-up" waypoint
    const midPos = new THREE.Vector3(
      (cam.position.x + destPos.x) / 2,
      Math.max(cam.position.y, destPos.y) + 55,
      (cam.position.z + destPos.z) / 2,
    );
    const midTarget = new THREE.Vector3(
      (looker.x + destTarget.x) / 2,
      (looker.y + destTarget.y) / 2,
      (looker.z + destTarget.z) / 2,
    );

    const tl = gsap.timeline({
      onComplete: () => {
        this.isTransitioning = false;
        this._currentBase = { pos: destPos.clone(), target: destTarget.clone() };
        this._startIdleDrift(destPos, destTarget);
        onComplete?.();
      }
    });

    // Phase 1 — pull back & rise  (0.7s)
    tl.to(cam.position, {
      x: midPos.x, y: midPos.y, z: midPos.z,
      duration : 0.9,
      ease     : 'power2.inOut',
    }, 0);
    tl.to(looker, {
      x: midTarget.x, y: midTarget.y, z: midTarget.z,
      duration : 0.9,
      ease     : 'power2.inOut',
    }, 0);

    // Phase 2 — fly across + settle (1.2s, overlaps phase 1)
    tl.to(cam.position, {
      x: destPos.x, y: destPos.y, z: destPos.z,
      duration : 1.3,
      ease     : 'power3.inOut',
    }, 0.6);
    tl.to(looker, {
      x: destTarget.x, y: destTarget.y, z: destTarget.z,
      duration : 1.3,
      ease     : 'power3.inOut',
    }, 0.6);

    this._activeTween = tl;
  }

  // ─────────────────────────────────────────────────────────────────
  //  focusOn(targetPos, options?)
  //  Zoom camera toward a specific world point (e.g., a clicked mesh).
  // ─────────────────────────────────────────────────────────────────
  focusOn(targetPos, { distance = 8, duration = 0.9, onComplete } = {}) {
    this._killActive();
    this._stopIdleDrift();

    const direction = new THREE.Vector3()
      .subVectors(this.camera.position, targetPos)
      .normalize();
    const focusPos = targetPos.clone().addScaledVector(direction, distance);

    const tl = gsap.timeline({ onComplete });

    tl.to(this.camera.position, {
      x: focusPos.x, y: focusPos.y + 2, z: focusPos.z,
      duration,
      ease: 'power2.inOut',
    }, 0);
    tl.to(this._lookTarget, {
      x: targetPos.x, y: targetPos.y, z: targetPos.z,
      duration,
      ease: 'power2.inOut',
    }, 0);

    this._activeTween = tl;
  }

  // ─────────────────────────────────────────────────────────────────
  //  returnToIslandOverview(key)
  //  Smoothly fly back to the current island's overview position.
  // ─────────────────────────────────────────────────────────────────
  returnToIslandOverview(key, { onComplete } = {}) {
    this._killActive();
    this._stopIdleDrift();

    const cfg = ISLAND_CONFIG[key];
    if (!cfg) return;

    const tl = gsap.timeline({
      onComplete: () => {
        this._currentBase = {
          pos    : cfg.cameraPos.clone(),
          target : cfg.cameraTarget.clone(),
        };
        this._startIdleDrift(cfg.cameraPos, cfg.cameraTarget);
        onComplete?.();
      }
    });

    tl.to(this.camera.position, {
      x: cfg.cameraPos.x, y: cfg.cameraPos.y, z: cfg.cameraPos.z,
      duration : 1.0,
      ease     : 'power3.inOut',
    }, 0);
    tl.to(this._lookTarget, {
      x: cfg.cameraTarget.x, y: cfg.cameraTarget.y, z: cfg.cameraTarget.z,
      duration : 1.0,
      ease     : 'power3.inOut',
    }, 0);

    this._activeTween = tl;
  }

  // ─────────────────────────────────────────────────────────────────
  //  Idle drift — subtle ambient camera sway on arrival
  // ─────────────────────────────────────────────────────────────────
  _startIdleDrift(basePos, baseTarget) {
    const SWAY = 1.2;
    const obj  = { t: 0 };

    this._idleTween = gsap.to(obj, {
      t       : Math.PI * 2,
      duration: 18,
      repeat  : -1,
      ease    : 'none',
      onUpdate: () => {
        this.camera.position.x = basePos.x + Math.sin(obj.t * 0.7) * SWAY;
        this.camera.position.y = basePos.y + Math.sin(obj.t * 0.5) * (SWAY * 0.4);
        this._lookTarget.copy(baseTarget);
      },
    });
  }

  _stopIdleDrift() {
    if (this._idleTween) {
      this._idleTween.kill();
      this._idleTween = null;
    }
  }

  // ─────────────────────────────────────────────────────────────────
  //  Helpers
  // ─────────────────────────────────────────────────────────────────
  _killActive() {
    if (this._activeTween) {
      this._activeTween.kill();
      this._activeTween = null;
    }
  }

  /**
   * Instantly snap camera to island position (for initial setup only).
   */
  snapToIsland(key) {
    const cfg = ISLAND_CONFIG[key];
    if (!cfg) return;
    this.camera.position.copy(cfg.cameraPos);
    this._lookTarget.copy(cfg.cameraTarget);
    this._currentBase = {
      pos    : cfg.cameraPos.clone(),
      target : cfg.cameraTarget.clone(),
    };
  }
}
