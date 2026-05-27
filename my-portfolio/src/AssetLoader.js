/**
 * AssetLoader.js
 *
 * Responsible for ALL asset loading. One load per asset — ever.
 * Exposes a promise-based API with progress callbacks.
 *
 * Texture groups match the project folder layout exactly:
 *   /textures/pTextures/   → Main Portfolio Island  (A–M + env keys)
 *   /textures/projectTextures/ → Projects Island     (N–V)
 *   /textures/eTextures/   → Experience Island       (W–Z)
 *   /textures/aTextures/   → Achievement Island      (texture, texture (1)…(15))
 *   /textures/video/VSCode.mp4 → Monitor screen
 */

import * as THREE from 'three';
import { GLTFLoader }  from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

// ─────────────────────────────────────────────────────────
//  Internal cache  (module-level singleton)
// ─────────────────────────────────────────────────────────
const _cache = {
  textures : {},   // key → THREE.Texture
  models   : {},   // key → THREE.Group (gltf.scene)
  gltfs    : {},   // key → raw GLTF object (for animations, etc.)
};

// ─────────────────────────────────────────────────────────
//  Loader instances  (created once)
// ─────────────────────────────────────────────────────────
const _textureLoader = new THREE.TextureLoader();

const _dracoLoader = new DRACOLoader();
_dracoLoader.setDecoderPath('/draco/gltf/');
_dracoLoader.preload();

const _gltfLoader = new GLTFLoader();
_gltfLoader.setDRACOLoader(_dracoLoader);

// ─────────────────────────────────────────────────────────
//  Texture definitions — keyed exactly to file paths
// ─────────────────────────────────────────────────────────
const TEXTURE_MANIFEST = {
  // ── Main Island ──────────────────────────────────────
  A        : '/textures/pTextures/A.webp',
  B        : '/textures/pTextures/B.webp',
  C        : '/textures/pTextures/C.webp',
  D        : '/textures/pTextures/D.webp',
  E        : '/textures/pTextures/E.webp',
  F        : '/textures/pTextures/F.webp',
  G        : '/textures/pTextures/G.webp',
  H        : '/textures/pTextures/H.webp',
  I        : '/textures/pTextures/I.webp',
  J        : '/textures/pTextures/J.webp',
  K        : '/textures/pTextures/K.webp',
  L        : '/textures/pTextures/L.webp',
  M        : '/textures/pTextures/M.webp',
  water    : '/textures/pTextures/water.webp',
  robot    : '/textures/pTextures/robot.webp',
  bubbles  : '/textures/pTextures/bubbles.webp',
  brick    : '/textures/pTextures/brick.webp',
  fountain : '/textures/pTextures/fountain.webp',

  // ── Projects Island ──────────────────────────────────
  N : '/textures/projectTextures/N.webp',
  O : '/textures/projectTextures/O.webp',
  P : '/textures/projectTextures/P.webp',
  Q : '/textures/projectTextures/Q.webp',
  R : '/textures/projectTextures/R.webp',
  S : '/textures/projectTextures/S.webp',
  T : '/textures/projectTextures/T.webp',
  U : '/textures/projectTextures/U.webp',
  V : '/textures/projectTextures/V.webp',

  // ── Experience Island ────────────────────────────────
  W : '/textures/eTextures/W.webp',
  X : '/textures/eTextures/X.webp',
  Y : '/textures/eTextures/Y.webp',
  Z : '/textures/eTextures/Z.webp',

  // ── Achievement / Picture Stage ──────────────────────
  ach0  : '/textures/aTextures/texture.webp',
  ach1  : '/textures/aTextures/texture (1).webp',
  ach2  : '/textures/aTextures/texture (2).webp',
  ach3  : '/textures/aTextures/texture (3).webp',
  ach4  : '/textures/aTextures/texture (4).webp',
  ach5  : '/textures/aTextures/texture (5).webp',
  ach6  : '/textures/aTextures/texture (6).webp',
  ach7  : '/textures/aTextures/texture (7).webp',
  ach8  : '/textures/aTextures/texture (8).webp',
  ach9  : '/textures/aTextures/texture (9).webp',
  ach10 : '/textures/aTextures/texture (10).webp',
  ach11 : '/textures/aTextures/texture (11).webp',
  ach12 : '/textures/aTextures/texture (12).webp',
  ach13 : '/textures/aTextures/texture (13).webp',
  ach14 : '/textures/aTextures/texture (14).webp',
  ach15 : '/textures/aTextures/texture (15).webp',
};

// ─────────────────────────────────────────────────────────
//  Model definitions
// ─────────────────────────────────────────────────────────
const MODEL_MANIFEST = {
  mainIsland      : '/models/MyPortfolioIsland.glb',
  projectsIsland  : '/models/projects-v1.glb',
  experienceIsland: '/models/experience-v1.glb',
  achievementIsland: '/models/achievement.glb',
};

// ─────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────

/**
 * Load a single texture with correct colour-space + flipY settings.
 * Returns from cache if already loaded.
 */
function _loadTexture(key, path) {
  if (_cache.textures[key]) return Promise.resolve(_cache.textures[key]);

  return new Promise((resolve, reject) => {
    _textureLoader.load(
      path,
      (texture) => {
        texture.flipY      = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.name       = key;
        _cache.textures[key] = texture;
        resolve(texture);
      },
      undefined,
      (err) => {
        console.warn(`[AssetLoader] Texture failed: ${path}`, err);
        resolve(null);          // graceful degradation — don't reject
      }
    );
  });
}

/**
 * Load a single GLB model. Returns from cache if already loaded.
 */
function _loadModel(key, path) {
  if (_cache.models[key]) {
    return Promise.resolve({ scene: _cache.models[key], gltf: _cache.gltfs[key] });
  }

  return new Promise((resolve, reject) => {
    _gltfLoader.load(
      path,
      (gltf) => {
        _cache.models[key] = gltf.scene;
        _cache.gltfs[key]  = gltf;
        resolve({ scene: gltf.scene, gltf });
      },
      undefined,
      (err) => reject(new Error(`[AssetLoader] Model failed: ${path} → ${err.message}`))
    );
  });
}

// ─────────────────────────────────────────────────────────
//  Public API
// ─────────────────────────────────────────────────────────

/**
 * loadAll()
 * Loads every texture and model with progress reporting.
 *
 * @param {Function} onProgress  – called with (loaded, total, label)
 * @returns {Promise<AssetRegistry>}
 */
export async function loadAll(onProgress = () => {}) {
  const textureKeys = Object.keys(TEXTURE_MANIFEST);
  const modelKeys   = Object.keys(MODEL_MANIFEST);
  const total       = textureKeys.length + modelKeys.length;
  let   loaded      = 0;

  const tick = (label) => {
    loaded++;
    onProgress(loaded, total, label);
  };

  // ── Textures (parallel, graceful-fail per item) ──────
  const texturePromises = textureKeys.map((key) =>
    _loadTexture(key, TEXTURE_MANIFEST[key]).then((t) => {
      tick(`Texture: ${key}`);
      return [key, t];
    })
  );

  // ── Models (sequential to avoid GPU thrashing on low-end HW) ──
  const modelResults = {};
  for (const key of modelKeys) {
    try {
      const result = await _loadModel(key, MODEL_MANIFEST[key]);
      modelResults[key] = result;
    } catch (e) {
      console.error(e.message);
      modelResults[key] = null;
    }
    tick(`Model: ${key}`);
  }

  const textureEntries = await Promise.all(texturePromises);
  const textures = Object.fromEntries(textureEntries.filter(([, t]) => t !== null));

  return {
    textures,
    models: modelResults,
    getTexture : (key) => _cache.textures[key] ?? null,
    getModel   : (key) => _cache.models[key]   ?? null,
    getGltf    : (key) => _cache.gltfs[key]    ?? null,
  };
}

/**
 * loadIslandTextures(islandKey)
 * Lazy-loads only the textures relevant to a specific island.
 * Useful if you want to defer non-critical islands.
 *
 * @param {'main'|'projects'|'experience'|'achievement'} islandKey
 */
export async function loadIslandTextures(islandKey) {
  const groups = {
    main        : ['A','B','C','D','E','F','G','H','I','J','K','L','M',
                   'water','robot','bubbles','brick','fountain'],
    projects    : ['N','O','P','Q','R','S','T','U','V'],
    experience  : ['W','X','Y','Z'],
    achievement : ['ach0','ach1','ach2','ach3','ach4','ach5','ach6','ach7',
                   'ach8','ach9','ach10','ach11','ach12','ach13','ach14','ach15'],
  };

  const keys = groups[islandKey] ?? [];
  await Promise.all(
    keys.map((k) => _loadTexture(k, TEXTURE_MANIFEST[k]))
  );
}

/**
 * applyTexturesToModel(scene, textureMap)
 * Walk a GLTF scene and apply textures by mesh name.
 *
 * @param {THREE.Group}  scene       – gltf.scene
 * @param {Object}       textureMap  – { meshName: textureKey, … }
 * @param {AssetRegistry} registry
 */
export function applyTexturesToModel(scene, textureMap, registry) {
  scene.traverse((child) => {
    if (!child.isMesh) return;

    const texKey = textureMap[child.name];
    if (!texKey) return;

    const tex = registry.getTexture(texKey);
    if (!tex) return;

    if (Array.isArray(child.material)) {
      child.material.forEach((mat) => {
        mat.map = tex;
        mat.needsUpdate = true;
      });
    } else {
      child.material.map = tex;
      child.material.needsUpdate = true;
    }
  });
}

/**
 * getTextureGroup(islandKey)
 * Returns a plain object of { key: THREE.Texture } for a given island.
 */
export function getTextureGroup(islandKey) {
  const groups = {
    main        : ['A','B','C','D','E','F','G','H','I','J','K','L','M',
                   'water','robot','bubbles','brick','fountain'],
    projects    : ['N','O','P','Q','R','S','T','U','V'],
    experience  : ['W','X','Y','Z'],
    achievement : Array.from({ length: 16 }, (_, i) => `ach${i}`),
  };
  return Object.fromEntries(
    (groups[islandKey] ?? []).map((k) => [k, _cache.textures[k]])
  );
}
