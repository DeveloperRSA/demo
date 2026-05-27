/**
 * SceneManager.js
 *
 * Owns the THREE.Scene, WebGLRenderer, and all island groups.
 * Controls which island is active and manages GPU memory carefully —
 * inactive islands are hidden (invisible) but NOT disposed, so
 * returning to them is instant.
 *
 * Island keys:   'main' | 'projects' | 'experience' | 'achievement'
 */

import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
//  Island configurations
//  These define each island's world position, camera anchor, and label.
// ─────────────────────────────────────────────────────────────────────────────
export const ISLAND_CONFIG = {
  main: {
    label      : 'Main World',
    position   : new THREE.Vector3(0, 0, 0),
    // Camera approaches from slightly elevated angle
    cameraPos  : new THREE.Vector3(0, 18, 38),
    cameraTarget: new THREE.Vector3(0, 0, 0),
  },
  projects: {
    label      : 'Projects',
    position   : new THREE.Vector3(120, 0, 0),
    cameraPos  : new THREE.Vector3(120, 14, 30),
    cameraTarget: new THREE.Vector3(120, 0, 0),
  },
  experience: {
    label      : 'Experience',
    position   : new THREE.Vector3(-120, 0, 0),
    cameraPos  : new THREE.Vector3(-120, 12, 26),
    cameraTarget: new THREE.Vector3(-120, 0, 0),
  },
  achievement: {
    label      : 'Achievements',
    position   : new THREE.Vector3(0, 0, -140),
    cameraPos  : new THREE.Vector3(0, 14, -100),
    cameraTarget: new THREE.Vector3(0, 0, -140),
  },
};

export class SceneManager {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this._canvas = canvas;

    // ── Scene ─────────────────────────────────────────────────────
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);   // sky blue
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.005);

    // ── Renderer ──────────────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias : true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.outputColorSpace  = THREE.SRGBColorSpace;

    // ── Camera ────────────────────────────────────────────────────
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      2000
    );
    const { cameraPos, cameraTarget } = ISLAND_CONFIG.main;
    this.camera.position.copy(cameraPos);
    this.camera.lookAt(cameraTarget);

    // ── Lighting ──────────────────────────────────────────────────
    this._setupLighting();

    // ── Island registry ───────────────────────────────────────────
    /** @type {Map<string, THREE.Group>} */
    this._islands = new Map();

    /** @type {string|null} */
    this._activeIslandKey = null;

    // ── Resize handler ────────────────────────────────────────────
    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  // ─────────────────────────────────────────────────────────────────
  //  Lighting setup
  // ─────────────────────────────────────────────────────────────────
  _setupLighting() {
    // Ambient fill
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    // Main directional (sun)
    const sun = new THREE.DirectionalLight(0xfffbf0, 1.8);
    sun.position.set(60, 120, 80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far  = 400;
    sun.shadow.camera.left   = -80;
    sun.shadow.camera.right  =  80;
    sun.shadow.camera.top    =  80;
    sun.shadow.camera.bottom = -80;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    // Soft fill from below
    const fill = new THREE.HemisphereLight(0x87ceeb, 0x4a7c59, 0.4);
    this.scene.add(fill);
  }

  // ─────────────────────────────────────────────────────────────────
  //  registerIsland(key, gltfScene)
  //  Adds a loaded GLTF scene to the world at the configured position.
  // ─────────────────────────────────────────────────────────────────
  registerIsland(key, gltfScene) {
    if (this._islands.has(key)) return;

    const cfg = ISLAND_CONFIG[key];
    if (!cfg) throw new Error(`[SceneManager] Unknown island key: "${key}"`);

    const group = new THREE.Group();
    group.name  = `island_${key}`;

    // Position island in the world
    group.position.copy(cfg.position);

    // Configure all meshes for shadows
    gltfScene.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow    = true;
      child.receiveShadow = true;
    });

    group.add(gltfScene);
    this.scene.add(group);
    this._islands.set(key, group);

    // Initially hide all non-main islands
    if (key !== 'main') {
      group.visible = false;
    }

    console.log(`[SceneManager] Island registered: "${key}"`);
  }

  // ─────────────────────────────────────────────────────────────────
  //  showIsland(key)  /  hideIsland(key)
  // ─────────────────────────────────────────────────────────────────
  showIsland(key) {
    const group = this._islands.get(key);
    if (group) group.visible = true;
  }

  hideIsland(key) {
    const group = this._islands.get(key);
    if (group) group.visible = false;
  }

  /**
   * switchToIsland(key)
   * Hides all islands and shows only the requested one.
   * Does NOT move the camera — that is CameraController's job.
   *
   * @param {string} key
   */
  switchToIsland(key) {
    for (const [k, group] of this._islands) {
      group.visible = (k === key);
    }
    this._activeIslandKey = key;
    console.log(`[SceneManager] Active island → "${key}"`);
  }

  get activeIslandKey() { return this._activeIslandKey; }

  // ─────────────────────────────────────────────────────────────────
  //  getIslandScene(key)
  //  Returns the THREE.Group for a given island key.
  // ─────────────────────────────────────────────────────────────────
  getIslandScene(key) {
    return this._islands.get(key) ?? null;
  }

  /**
   * getGLTFScene(key)
   * Returns the raw gltf.scene (first child of the island group).
   */
  getGLTFScene(key) {
    const group = this._islands.get(key);
    if (!group) return null;
    return group.children[0] ?? null;
  }

  // ─────────────────────────────────────────────────────────────────
  //  Render loop entry point
  // ─────────────────────────────────────────────────────────────────
  render() {
    this.renderer.render(this.scene, this.camera);
  }

  // ─────────────────────────────────────────────────────────────────
  //  Resize
  // ─────────────────────────────────────────────────────────────────
  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  // ─────────────────────────────────────────────────────────────────
  //  dispose()
  // ─────────────────────────────────────────────────────────────────
  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
