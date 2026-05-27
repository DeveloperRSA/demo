/**
 * main.js  —  Entry point
 *
 * Responsibilities:
 *   1. Instantiate all controllers
 *   2. Wire them together
 *   3. Load assets with progress feedback
 *   4. Apply textures to models
 *   5. Register islands in the scene
 *   6. Start the render loop
 *
 * Everything else lives in its own module.
 */

import './style.scss';

import { loadAll, applyTexturesToModel } from './AssetLoader.js';
import { SceneManager }          from './SceneManager.js';
import { CameraController }      from './CameraController.js';
import { RaycasterController }   from './RaycasterController.js';
import { InteractionController } from './InteractionController.js';
import { UIController }          from './UIController.js';
import { VideoTextureSystem }    from './VideoTextureSystem.js';

// ─────────────────────────────────────────────────────────────────────────────
//  Texture → mesh name mappings  (per island)
//  Keys   = Blender mesh names in the GLB
//  Values = keys from TEXTURE_MANIFEST in AssetLoader.js
//
//  ⚙️  Update these once you inspect your GLB mesh names in the console.
// ─────────────────────────────────────────────────────────────────────────────
const MAIN_TEXTURE_MAP = {
  // Example mappings — update with your actual Blender mesh names:
  Island_Ground   : 'A',
  Ocean_Water     : 'water',
  Island_Grass    : 'B',
  City_Buildings  : 'C',
  Sky_Dome        : 'D',
  Fountain_Base   : 'fountain',
  Fountain_Water  : 'bubbles',
  Wall_Brick      : 'brick',
  Robot_Body      : 'robot',
  // … add all remaining meshes mapped to A–M / env keys
};

const PROJECTS_TEXTURE_MAP = {
  Project_1_Frame : 'N',
  Project_2_Frame : 'O',
  Project_3_Frame : 'P',
  Project_4_Frame : 'Q',
  Project_5_Frame : 'R',
  Project_6_Frame : 'S',
  Island_Surface  : 'T',
  Platform_Top    : 'U',
  Railing         : 'V',
};

const EXPERIENCE_TEXTURE_MAP = {
  Room_1_Wall   : 'W',
  Room_2_Wall   : 'X',
  Room_3_Wall   : 'Y',
  Floor_Tiles   : 'Z',
};

const ACHIEVEMENT_TEXTURE_MAP = {
  // Mapped to aTextures
  Picture_1  : 'ach1',
  Picture_2  : 'ach2',
  Picture_3  : 'ach3',
  Picture_4  : 'ach4',
  Picture_5  : 'ach5',
  Picture_6  : 'ach6',
  Picture_7  : 'ach7',
  Picture_8  : 'ach8',
  Picture_9  : 'ach9',
  Frame_Base : 'ach0',
  Stage_Floor: 'ach10',
  // … up to ach15
};

// ─────────────────────────────────────────────────────────────────────────────
//  Bootstrap
// ─────────────────────────────────────────────────────────────────────────────
async function init() {
  const canvas = document.getElementById('experience-canvas');

  // ── 1. Core systems ───────────────────────────────────────────────────────
  const sceneManager   = new SceneManager(canvas);
  const cameraCtrl     = new CameraController(sceneManager.camera, sceneManager.renderer);
  const raycasterCtrl  = new RaycasterController(sceneManager.camera, canvas);
  const uiCtrl         = new UIController();
  const videoSystem    = new VideoTextureSystem();

  // Snap camera to main island starting position
  cameraCtrl.snapToIsland('main');

  // ── 2. Load all assets with loading screen progress ───────────────────────
  let registry;
  try {
    registry = await loadAll((loaded, total, label) => {
      uiCtrl.updateProgress(loaded, total, label);
    });
  } catch (err) {
    console.error('[main] Asset loading failed:', err);
    return;
  }

  // ── 3. Register islands in the scene ──────────────────────────────────────
  const islandKeys = ['mainIsland', 'projectsIsland', 'experienceIsland', 'achievementIsland'];
  const sceneKeys  = ['main', 'projects', 'experience', 'achievement'];

  for (let i = 0; i < islandKeys.length; i++) {
    const result = registry.models[islandKeys[i]];
    if (!result?.scene) {
      console.warn(`[main] Model not loaded: ${islandKeys[i]}`);
      continue;
    }
    sceneManager.registerIsland(sceneKeys[i], result.scene);
  }

  // ── 4. Apply textures to each island ──────────────────────────────────────
  const textureMaps = {
    main       : MAIN_TEXTURE_MAP,
    projects   : PROJECTS_TEXTURE_MAP,
    experience : EXPERIENCE_TEXTURE_MAP,
    achievement: ACHIEVEMENT_TEXTURE_MAP,
  };

  for (const key of sceneKeys) {
    const gltfScene = sceneManager.getGLTFScene(key);
    if (!gltfScene) continue;
    applyTexturesToModel(gltfScene, textureMaps[key], registry);
  }

  // ── 5. Video texture on monitor ───────────────────────────────────────────
  const experienceGLTF = sceneManager.getGLTFScene('experience');
  if (experienceGLTF) {
    await videoSystem.init(experienceGLTF);
    // Auto-play when the experience island is first shown
  }

  // ── 6. Interaction system ─────────────────────────────────────────────────
  const interactionCtrl = new InteractionController(
    sceneManager,
    cameraCtrl,
    raycasterCtrl,
    uiCtrl,
    videoSystem,
  );

  // Wire back button → InteractionController
  uiCtrl.onBackClick = () => interactionCtrl.returnToMain();

  // ── 7. Set initial island ─────────────────────────────────────────────────
  sceneManager.switchToIsland('main');

  // ── 8. Hide loading screen, reveal world ──────────────────────────────────
  uiCtrl.hideLoadingScreen();

  // Start idle camera drift on main island
  cameraCtrl._startIdleDrift(
    sceneManager.camera.position.clone(),
    sceneManager.camera.position.clone().setY(0),
  );

  // ── 9. Render loop ────────────────────────────────────────────────────────
  function tick() {
    requestAnimationFrame(tick);
    cameraCtrl.update();       // apply lookAt each frame
    raycasterCtrl.update();    // hover detection
    videoSystem.update();      // VideoTexture.needsUpdate
    sceneManager.render();     // renderer.render(scene, camera)
  }
  tick();

  // ── Dev helpers (remove in production) ───────────────────────────────────
  if (import.meta.env.DEV) {
    window.__portfolio = { sceneManager, cameraCtrl, raycasterCtrl, uiCtrl, videoSystem, registry };
    console.log('%c🌍 Portfolio World loaded', 'color:#6c63ff;font-weight:bold;font-size:14px');
    console.log('  window.__portfolio → access all systems in DevTools');

    // Print all mesh names in each island for texture/interaction mapping
    for (const key of sceneKeys) {
      const s = sceneManager.getGLTFScene(key);
      if (!s) continue;
      const names = [];
      s.traverse((c) => { if (c.isMesh) names.push(c.name); });
      console.groupCollapsed(`Mesh names — ${key} island (${names.length})`);
      names.forEach((n) => console.log(' •', n));
      console.groupEnd();
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
//  Run
// ─────────────────────────────────────────────────────────────────────────────
init().catch((err) => {
  console.error('[main] Unhandled init error:', err);
});
