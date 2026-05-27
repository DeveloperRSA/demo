/**
 * InteractionController.js
 *
 * Maps every interactable mesh on every island to its action.
 * When the raycaster fires a click event, this controller decides:
 *   – which modal to open
 *   – which island to fly to
 *   – which external link to open
 *   – which video to play
 *   etc.
 *
 * MESH NAME MAPS
 * ──────────────
 * These keys are Blender object names (as exported to the GLB).
 * If your mesh is named differently in Blender, update the key here —
 * the system is purely data-driven, no logic changes needed.
 *
 *   ⚙️  To find your mesh names: open the browser console after the
 *       scene loads and look for the "Available meshes" log printed
 *       by VideoTextureSystem, or add this snippet temporarily to main.js:
 *
 *       scene.traverse(c => c.isMesh && console.log(c.name))
 */

// ─────────────────────────────────────────────────────────────────────────────
//  INTERACTION MAPS
//  Structure: { blenderMeshName: { label, action, data? } }
// ─────────────────────────────────────────────────────────────────────────────

export const MAIN_ISLAND_INTERACTIONS = {
  // ── Robot ─────────────────────────────────────────────────────────────────
  Robot          : { label: 'Chat with AI', action: 'openChatModal' },
  robot          : { label: 'Chat with AI', action: 'openChatModal' },
  Robot_Body     : { label: 'Chat with AI', action: 'openChatModal' },
  Robot_Head     : { label: 'Chat with AI', action: 'openChatModal' },

  // ── Billboard / About ─────────────────────────────────────────────────────
  Billboard      : { label: 'About Me',    action: 'openAboutModal' },
  billboard      : { label: 'About Me',    action: 'openAboutModal' },
  Billboard_Sign : { label: 'About Me',    action: 'openAboutModal' },
  Sign           : { label: 'About Me',    action: 'openAboutModal' },

  // ── Blog / Tuck Shop — opens external link ─────────────────────────────
  Blog           : { label: 'Read Blog',   action: 'openExternalLink', data: { url: 'https://dev.to/' } },
  TuckShop       : { label: 'Blog & Shop', action: 'openExternalLink', data: { url: 'https://dev.to/' } },
  Tuck_Shop      : { label: 'Blog & Shop', action: 'openExternalLink', data: { url: 'https://dev.to/' } },
  Shop           : { label: 'Shop',        action: 'openExternalLink', data: { url: 'https://dev.to/' } },

  // ── Fountain — spawns orbiting tech-stack icons ────────────────────────
  Fountain       : { label: 'Tech Stack',  action: 'openFountainOverlay' },
  fountain       : { label: 'Tech Stack',  action: 'openFountainOverlay' },
  Fountain_Base  : { label: 'Tech Stack',  action: 'openFountainOverlay' },
  Fountain_Water : { label: 'Tech Stack',  action: 'openFountainOverlay' },

  // ── Museum / Gallery → Projects Island ────────────────────────────────
  Museum         : { label: 'Projects →',      action: 'flyToIsland', data: { island: 'projects' } },
  museum         : { label: 'Projects →',      action: 'flyToIsland', data: { island: 'projects' } },
  Museum_Door    : { label: 'Projects →',      action: 'flyToIsland', data: { island: 'projects' } },
  Gallery        : { label: 'Projects →',      action: 'flyToIsland', data: { island: 'projects' } },

  // ── Skyscraper → Experience Island ────────────────────────────────────
  Skyscraper     : { label: 'Experience →',    action: 'flyToIsland', data: { island: 'experience' } },
  skyscraper     : { label: 'Experience →',    action: 'flyToIsland', data: { island: 'experience' } },
  Office         : { label: 'Experience →',    action: 'flyToIsland', data: { island: 'experience' } },
  Tower          : { label: 'Experience →',    action: 'flyToIsland', data: { island: 'experience' } },

  // ── Trophy → Achievement / Picture Stage ──────────────────────────────
  Trophy         : { label: 'Achievements →',  action: 'flyToIsland', data: { island: 'achievement' } },
  trophy         : { label: 'Achievements →',  action: 'flyToIsland', data: { island: 'achievement' } },
  Trophy_Stand   : { label: 'Achievements →',  action: 'flyToIsland', data: { island: 'achievement' } },
  PictureStage   : { label: 'Achievements →',  action: 'flyToIsland', data: { island: 'achievement' } },
};

// ─────────────────────────────────────────────────────────────────────────────
export const PROJECTS_ISLAND_INTERACTIONS = {
  // Each project mesh opens its own detail modal.
  // 'data' holds the project details that UIController renders.
  Project_1  : { label: 'View Project', action: 'openProjectModal', data: { id: 1 } },
  Project_2  : { label: 'View Project', action: 'openProjectModal', data: { id: 2 } },
  Project_3  : { label: 'View Project', action: 'openProjectModal', data: { id: 3 } },
  Project_4  : { label: 'View Project', action: 'openProjectModal', data: { id: 4 } },
  Project_5  : { label: 'View Project', action: 'openProjectModal', data: { id: 5 } },
  Project_6  : { label: 'View Project', action: 'openProjectModal', data: { id: 6 } },
  // Fallback for numerically named meshes
  Cube       : { label: 'View Project', action: 'openProjectModal', data: { id: 1 } },
};

// ─────────────────────────────────────────────────────────────────────────────
export const EXPERIENCE_ISLAND_INTERACTIONS = {
  // ── Monitor / VSCode screen ──────────────────────────────────────────────
  Monitor_Screen : { label: 'Play Demo',       action: 'playMonitorVideo' },
  MonitorScreen  : { label: 'Play Demo',       action: 'playMonitorVideo' },
  Screen         : { label: 'Play Demo',       action: 'playMonitorVideo' },
  monitor_screen : { label: 'Play Demo',       action: 'playMonitorVideo' },
  TV_Screen      : { label: 'Play Demo',       action: 'playMonitorVideo' },
  Display        : { label: 'Play Demo',       action: 'playMonitorVideo' },

  // ── Experience rooms ─────────────────────────────────────────────────────
  Room_1         : { label: 'Work Experience', action: 'openExperienceModal', data: { id: 1 } },
  Room_2         : { label: 'Work Experience', action: 'openExperienceModal', data: { id: 2 } },
  Room_3         : { label: 'Work Experience', action: 'openExperienceModal', data: { id: 3 } },
  Office_Room    : { label: 'Work Experience', action: 'openExperienceModal', data: { id: 1 } },
  Study          : { label: 'Work Experience', action: 'openExperienceModal', data: { id: 2 } },
  Lab            : { label: 'Work Experience', action: 'openExperienceModal', data: { id: 3 } },
};

// ─────────────────────────────────────────────────────────────────────────────
export const ACHIEVEMENT_ISLAND_INTERACTIONS = {
  // Picture / frame meshes on the achievement stage
  Picture_1  : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 1 } },
  Picture_2  : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 2 } },
  Picture_3  : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 3 } },
  Picture_4  : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 4 } },
  Frame_1    : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 1 } },
  Frame_2    : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 2 } },
  Trophy_1   : { label: 'View Achievement', action: 'openAchievementModal', data: { id: 1 } },
  Certificate: { label: 'View Achievement', action: 'openAchievementModal', data: { id: 2 } },
};

// ─────────────────────────────────────────────────────────────────────────────
//  InteractionController class
// ─────────────────────────────────────────────────────────────────────────────

export class InteractionController {
  /**
   * @param {SceneManager}      sceneManager
   * @param {CameraController}  cameraController
   * @param {RaycasterController} raycasterController
   * @param {UIController}      uiController
   * @param {VideoTextureSystem} videoTextureSystem
   */
  constructor(sceneManager, cameraController, raycasterController, uiController, videoTextureSystem) {
    this._scene    = sceneManager;
    this._camera   = cameraController;
    this._raycaster= raycasterController;
    this._ui       = uiController;
    this._video    = videoTextureSystem;

    this._registerIsland('main',        MAIN_ISLAND_INTERACTIONS);
    this._registerIsland('projects',    PROJECTS_ISLAND_INTERACTIONS);
    this._registerIsland('experience',  EXPERIENCE_ISLAND_INTERACTIONS);
    this._registerIsland('achievement', ACHIEVEMENT_ISLAND_INTERACTIONS);

    // Subscribe to click events ─────────────────────────────────────
    this._raycaster.onClick(this._handleClick.bind(this));

    // Subscribe to hover for tooltip ────────────────────────────────
    this._raycaster.onHover(({ meta, point }) => {
      this._ui.showTooltip(meta?.label ?? '', point);
    });
    this._raycaster.onLeave(() => {
      this._ui.hideTooltip();
    });
  }

  // ─────────────────────────────────────────────────────────────────
  //  Register all meshes in a scene with the raycaster
  // ─────────────────────────────────────────────────────────────────
  _registerIsland(key, interactionMap) {
    const islandGroup = this._scene.getGLTFScene(key);
    if (!islandGroup) return;
    this._raycaster.registerMeshesFromScene(islandGroup, interactionMap);
  }

  /**
   * Called after late-loading an island
   */
  refreshIsland(key) {
    const map = { main: MAIN_ISLAND_INTERACTIONS, projects: PROJECTS_ISLAND_INTERACTIONS,
                  experience: EXPERIENCE_ISLAND_INTERACTIONS, achievement: ACHIEVEMENT_ISLAND_INTERACTIONS };
    this._registerIsland(key, map[key] ?? {});
  }

  // ─────────────────────────────────────────────────────────────────
  //  Master click handler — dispatches to the right action
  // ─────────────────────────────────────────────────────────────────
  _handleClick({ action, data, point, mesh }) {
    // Ignore clicks while camera is mid-flight
    if (this._camera.isTransitioning) return;

    console.log(`[InteractionController] Action: "${action}"`, data ?? '');

    switch (action) {

      // ── Chat modal (Robot) ────────────────────────────────────
      case 'openChatModal':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 5 });
        this._ui.openModal('modal-chat');
        break;

      // ── About modal (Billboard) ───────────────────────────────
      case 'openAboutModal':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 6 });
        this._ui.openModal('modal-about');
        break;

      // ── External link (Blog, Shop) ────────────────────────────
      case 'openExternalLink':
        if (data?.url) window.open(data.url, '_blank', 'noopener');
        break;

      // ── Fountain overlay (Tech stack) ─────────────────────────
      case 'openFountainOverlay':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 7 });
        this._ui.openFountainOverlay();
        break;

      // ── Fly to another island ─────────────────────────────────
      case 'flyToIsland': {
        const targetIsland = data?.island;
        if (!targetIsland) break;

        this._ui.startTransitionWipe(() => {
          this._scene.switchToIsland(targetIsland);
          this._camera.flyToIsland(targetIsland, {
            onComplete: () => {
              this._ui.endTransitionWipe();
              this._ui.showBackButton();
              this._ui.setIslandLabel(targetIsland);
              // Re-register meshes in case not done yet
              this.refreshIsland(targetIsland);
            },
          });
        });
        break;
      }

      // ── Project modal ─────────────────────────────────────────
      case 'openProjectModal':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 4 });
        this._ui.openProjectModal(data?.id ?? 1);
        break;

      // ── Experience modal ──────────────────────────────────────
      case 'openExperienceModal':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 4 });
        this._ui.openExperienceModal(data?.id ?? 1);
        break;

      // ── Monitor video ─────────────────────────────────────────
      case 'playMonitorVideo':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 3 });
        this._video.toggle();
        break;

      // ── Achievement modal ─────────────────────────────────────
      case 'openAchievementModal':
        this._camera.focusOn(mesh.getWorldPosition(new THREE.Vector3()), { distance: 5 });
        this._ui.openAchievementModal(data?.id ?? 1);
        break;

      default:
        console.warn('[InteractionController] Unhandled action:', action);
    }
  }

  // ─────────────────────────────────────────────────────────────────
  //  Back-to-main  (called by UIController back button)
  // ─────────────────────────────────────────────────────────────────
  returnToMain() {
    if (this._camera.isTransitioning) return;

    this._ui.startTransitionWipe(() => {
      this._scene.switchToIsland('main');
      this._camera.flyToIsland('main', {
        onComplete: () => {
          this._ui.endTransitionWipe();
          this._ui.hideBackButton();
          this._ui.setIslandLabel('main');
        },
      });
    });
  }
}
