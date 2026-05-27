/**
 * VideoTextureSystem.js
 *
 * Creates a looping VideoTexture from VSCode.mp4 and applies it to
 * the monitor mesh inside the Experience Island GLB.
 *
 * Usage:
 *   const vts = new VideoTextureSystem();
 *   await vts.init(experienceScene);
 *   vts.play();
 */

import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
//  ⚙️  CONFIG — adjust these names to match your actual Blender mesh names
// ─────────────────────────────────────────────────────────────────────────────
const MONITOR_MESH_NAMES = [
  'Monitor_Screen',
  'MonitorScreen',
  'Screen',
  'monitor_screen',
  'screen',
  'Display',
  'display',
  'TV_Screen',
  // Add any name Blender exported for the screen mesh
];

const VIDEO_PATH = '/textures/video/VSCode.mp4';

export class VideoTextureSystem {
  constructor() {
    /** @type {HTMLVideoElement|null} */
    this._videoEl   = null;
    /** @type {THREE.VideoTexture|null} */
    this._videoTex  = null;
    /** @type {THREE.Mesh|null} */
    this._mesh      = null;
    /** @type {THREE.Material|null} */
    this._material  = null;
    this._ready     = false;
  }

  // ─────────────────────────────────────────────────────────────────
  //  init(experienceScene)
  //  Finds the monitor mesh, creates the video element + texture,
  //  and patches the mesh material.
  // ─────────────────────────────────────────────────────────────────
  async init(experienceScene) {
    if (this._ready) return;

    // 1. Find the monitor mesh ─────────────────────────────────────
    let monitorMesh = null;

    experienceScene.traverse((child) => {
      if (!child.isMesh || monitorMesh) return;
      if (MONITOR_MESH_NAMES.includes(child.name)) {
        monitorMesh = child;
      }
    });

    if (!monitorMesh) {
      // Fallback: print all mesh names so the developer can update the list
      console.warn('[VideoTextureSystem] Monitor mesh not found. Available meshes:');
      experienceScene.traverse((c) => {
        if (c.isMesh) console.warn('  •', c.name);
      });
      return;
    }

    this._mesh = monitorMesh;
    console.log(`[VideoTextureSystem] Found monitor mesh: "${monitorMesh.name}"`);

    // 2. Create the HTML video element ─────────────────────────────
    const video   = document.createElement('video');
    video.src     = VIDEO_PATH;
    video.loop    = true;
    video.muted   = true;           // required for autoplay in browsers
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    video.style.display = 'none';
    document.body.appendChild(video);
    this._videoEl = video;

    // 3. Create the VideoTexture ───────────────────────────────────
    await this._waitForVideoReady(video);

    const videoTex = new THREE.VideoTexture(video);
    videoTex.flipY      = false;
    videoTex.colorSpace = THREE.SRGBColorSpace;
    videoTex.minFilter  = THREE.LinearFilter;
    videoTex.magFilter  = THREE.LinearFilter;
    videoTex.format     = THREE.RGBAFormat;
    this._videoTex      = videoTex;

    // 4. Apply to mesh material ────────────────────────────────────
    const mat = new THREE.MeshBasicMaterial({
      map           : videoTex,
      toneMapped    : false,
    });

    // Swap material while keeping a reference to the original
    this._originalMat   = monitorMesh.material;
    monitorMesh.material = mat;
    this._material      = mat;

    this._ready = true;
    console.log('[VideoTextureSystem] Initialised — video texture applied.');
  }

  // ─────────────────────────────────────────────────────────────────
  //  play() / pause() / toggle()
  // ─────────────────────────────────────────────────────────────────
  play() {
    if (!this._videoEl) return;
    this._videoEl.play().catch((e) =>
      console.warn('[VideoTextureSystem] play() blocked:', e.message)
    );
  }

  pause() {
    this._videoEl?.pause();
  }

  toggle() {
    if (!this._videoEl) return;
    this._videoEl.paused ? this.play() : this.pause();
  }

  get isPlaying() {
    return this._videoEl ? !this._videoEl.paused : false;
  }

  // ─────────────────────────────────────────────────────────────────
  //  update()  — must be called every frame for VideoTexture to work
  // ─────────────────────────────────────────────────────────────────
  update() {
    if (this._videoTex && this.isPlaying) {
      this._videoTex.needsUpdate = true;
    }
  }

  // ─────────────────────────────────────────────────────────────────
  //  dispose()
  // ─────────────────────────────────────────────────────────────────
  dispose() {
    this.pause();
    this._videoTex?.dispose();
    this._material?.dispose();
    if (this._mesh && this._originalMat) {
      this._mesh.material = this._originalMat;
    }
    this._videoEl?.remove();
    this._ready    = false;
    this._videoEl  = null;
    this._videoTex = null;
  }

  // ─────────────────────────────────────────────────────────────────
  //  Private helpers
  // ─────────────────────────────────────────────────────────────────
  _waitForVideoReady(video) {
    return new Promise((resolve, reject) => {
      if (video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        resolve();
        return;
      }
      const onCanPlay = () => { video.removeEventListener('canplaythrough', onCanPlay); resolve(); };
      const onError   = (e) => { video.removeEventListener('error', onError); reject(e); };
      video.addEventListener('canplaythrough', onCanPlay);
      video.addEventListener('error', onError);
      video.load();
    });
  }
}
