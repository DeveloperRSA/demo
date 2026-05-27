/**
 * RaycasterController.js
 *
 * Central hub for ALL raycasting across every island.
 * Tracks mouse position, emits hover/click events, and returns
 * hit metadata for any registered mesh.
 *
 * Other systems register "interactable" meshes with metadata.
 * When the user clicks, RaycasterController fires callbacks with
 * { mesh, name, metadata }.
 */

import * as THREE from 'three';

export class RaycasterController {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {HTMLCanvasElement}       canvas
   */
  constructor(camera, canvas) {
    this.camera  = camera;
    this.canvas  = canvas;

    this._raycaster  = new THREE.Raycaster();
    this._mouse      = new THREE.Vector2(-9999, -9999);

    /** Map<THREE.Mesh, { label: string, action: string, data: any }> */
    this._registry   = new Map();

    /** Currently hovered mesh (or null) */
    this._hoveredMesh = null;

    /** Callback arrays */
    this._onClickCbs = [];
    this._onHoverCbs = [];
    this._onLeaveCbs = [];

    this._bindEvents();
  }

  // ─────────────────────────────────────────────────────────────────
  //  registerMesh(mesh, meta)
  //  meta: { label, action, data? }
  // ─────────────────────────────────────────────────────────────────
  registerMesh(mesh, meta) {
    this._registry.set(mesh, meta);
  }

  /**
   * registerMeshesFromScene(scene, interactionMap)
   * Walk a scene and register all meshes whose names are in the map.
   *
   * interactionMap: { meshName: { label, action, data? }, … }
   */
  registerMeshesFromScene(scene, interactionMap) {
    scene.traverse((child) => {
      if (!child.isMesh) return;
      const meta = interactionMap[child.name];
      if (meta) this._registry.set(child, { ...meta, meshName: child.name });
    });
  }

  /**
   * unregisterScene(scene)
   * Remove all meshes from a scene from the registry (before hiding it).
   */
  unregisterScene(scene) {
    scene.traverse((child) => {
      if (child.isMesh) this._registry.delete(child);
    });
  }

  // ─────────────────────────────────────────────────────────────────
  //  Event subscription
  // ─────────────────────────────────────────────────────────────────
  onClick(cb)  { this._onClickCbs.push(cb); }
  onHover(cb)  { this._onHoverCbs.push(cb); }
  onLeave(cb)  { this._onLeaveCbs.push(cb); }

  // ─────────────────────────────────────────────────────────────────
  //  update()   — call every frame before rendering
  // ─────────────────────────────────────────────────────────────────
  update() {
    if (this._registry.size === 0) return;

    this._raycaster.setFromCamera(this._mouse, this.camera);

    const meshes  = [...this._registry.keys()];
    const hits    = this._raycaster.intersectObjects(meshes, false);
    const topHit  = hits[0] ?? null;
    const hitMesh = topHit ? topHit.object : null;

    // ── Hover enter ───────────────────────────────────────────────
    if (hitMesh && hitMesh !== this._hoveredMesh) {
      const meta = this._registry.get(hitMesh);
      this._hoveredMesh = hitMesh;
      this._onHoverCbs.forEach((cb) => cb({ mesh: hitMesh, meta, point: topHit.point }));
      this.canvas.style.cursor = 'pointer';
    }

    // ── Hover leave ───────────────────────────────────────────────
    if (!hitMesh && this._hoveredMesh) {
      this._onLeaveCbs.forEach((cb) => cb({ mesh: this._hoveredMesh }));
      this._hoveredMesh = null;
      this.canvas.style.cursor = 'default';
    }
  }

  // ─────────────────────────────────────────────────────────────────
  //  Private — DOM events
  // ─────────────────────────────────────────────────────────────────
  _bindEvents() {
    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this._mouse.x =  ((e.clientX - rect.left) / rect.width)  * 2 - 1;
      this._mouse.y = -((e.clientY - rect.top)  / rect.height) * 2 + 1;
    };

    this._onMouseClick = (e) => {
      if (this._registry.size === 0) return;

      // Recompute at click time for accuracy
      const rect = this.canvas.getBoundingClientRect();
      const mx   =  ((e.clientX - rect.left) / rect.width)  * 2 - 1;
      const my   = -((e.clientY - rect.top)  / rect.height) * 2 + 1;

      const clickMouse = new THREE.Vector2(mx, my);
      this._raycaster.setFromCamera(clickMouse, this.camera);

      const hits = this._raycaster.intersectObjects([...this._registry.keys()], false);
      if (hits.length === 0) return;

      const hit  = hits[0];
      const mesh = hit.object;
      const meta = this._registry.get(mesh);

      if (meta) {
        this._onClickCbs.forEach((cb) => cb({
          mesh,
          name    : mesh.name,
          action  : meta.action,
          label   : meta.label,
          data    : meta.data,
          point   : hit.point,
          meta,
        }));
      }
    };

    // Touch support
    this._onTouchMove = (e) => {
      const t    = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      this._mouse.x =  ((t.clientX - rect.left) / rect.width)  * 2 - 1;
      this._mouse.y = -((t.clientY - rect.top)  / rect.height) * 2 + 1;
    };

    this._onTouchEnd = (e) => {
      this._onMouseClick(e.changedTouches[0]);
    };

    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('click',     this._onMouseClick);
    window.addEventListener('touchmove', this._onTouchMove, { passive: true });
    window.addEventListener('touchend',  this._onTouchEnd);
  }

  dispose() {
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('click',     this._onMouseClick);
    window.removeEventListener('touchmove', this._onTouchMove);
    window.removeEventListener('touchend',  this._onTouchEnd);
    this._registry.clear();
  }
}
