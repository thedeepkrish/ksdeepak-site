// game.js — Corporate Climb: Dreg to CEO
// Pure Canvas 2D engine (logical height 216px, adaptive width 240-480px)

import {
  SpritePackManager,
  drawCorporatePanel,
  drawStatusMeter,
  drawMenuCursor,
  drawExclamationBubble,
  drawItemIcon,
  vectorToDir8,
} from './pixelArt.js?v=61';
import {
  ISO_COLS,
  ISO_ROWS,
  ISO_TW,
  ISO_TH,
  F3_TW,
  F3_TH,
  ISO_WORLD_W,
  ISO_WORLD_H,
  isoToScreen,
  isoToScreenFloat,
  screenToIso,
  loadIsoLobbyBackdrop,
  buildOrientationBackdrop,
  buildF3RoomBackdrops,
  loadF3RoomAssets,
  drawIsoProp,
} from './isoScene.js?v=266';
import * as savedRoomsMod from './editorSavedRooms.js?v=46';
const EDITOR_OVERRIDES_VERSION = savedRoomsMod.EDITOR_OVERRIDES_VERSION || 0;
const EDITOR_SAVED_OVERRIDES = savedRoomsMod.EDITOR_SAVED_OVERRIDES || {};
const EDITOR_CUSTOM_MAPS = savedRoomsMod.EDITOR_CUSTOM_MAPS || {};
import {
  PROMOTION_RANKS,
  ACHIEVEMENTS,
  ITEMS,
  HERO_MOVES,
  ENEMY_BRENDA,
  ENEMY_GARY,
  ENEMY_TOBY,
  ENEMY_CHAD,
  LOBBY_COLLIDERS,
  TURNSTILE_GATE_COLLIDERS,
  LOBBY_PROPS,
  INITIAL_NPCS,
  INTERACTABLES,
  ORIENTATION_COLLIDERS,
  ORIENTATION_PROPS,
  ORIENTATION_BRENDA,
  F3_ROOMS,
  CHARITY_CONFIG,
  APP_RELEASE_CONFIG,
} from './gameData.js?v=222';

// Apply any custom maps + colliders/interactables/doors/npcs overrides saved from editor.html
function applyEditorRoomDataOverrides() {
  try {
    if (Number(localStorage.getItem('cc_editor_overrides_ver') || 0) < EDITOR_OVERRIDES_VERSION) {
      localStorage.removeItem('cc_editor_overrides');
      localStorage.setItem('cc_editor_overrides_ver', String(EDITOR_OVERRIDES_VERSION));
    }
    const rawCustom = localStorage.getItem('cc_custom_maps');
    const customMaps = { ...EDITOR_CUSTOM_MAPS, ...(rawCustom ? JSON.parse(rawCustom) : {}) };
    for (const [rid, cm] of Object.entries(customMaps)) {
      if (!cm || F3_ROOMS[rid]) continue;
      F3_ROOMS[rid] = {
        id: rid,
        label: cm.label || rid,
        minGx: cm.minGx ?? 0,
        minGy: cm.minGy ?? 0,
        cols: cm.cols || 7,
        rows: cm.rows || 6,
        colliders: cm.colliders || [],
        props: [],
        npcs: cm.npcs || [],
        interactables: cm.interactables || [],
        doors: cm.doors || [],
      };
    }
    const rawOv = localStorage.getItem('cc_editor_overrides');
    const ovMap = { ...EDITOR_SAVED_OVERRIDES, ...(rawOv ? JSON.parse(rawOv) : {}) };
    for (const [rid, ov] of Object.entries(ovMap)) {
      if (!F3_ROOMS[rid]) continue;
      if (typeof ov.minGx === 'number') F3_ROOMS[rid].minGx = ov.minGx;
      if (typeof ov.minGy === 'number') F3_ROOMS[rid].minGy = ov.minGy;
      if (typeof ov.cols === 'number') F3_ROOMS[rid].cols = ov.cols;
      if (typeof ov.rows === 'number') F3_ROOMS[rid].rows = ov.rows;
      if (Array.isArray(ov.colliders)) F3_ROOMS[rid].colliders = ov.colliders;
      if (Array.isArray(ov.interactables)) F3_ROOMS[rid].interactables = ov.interactables;
      if (Array.isArray(ov.doors)) F3_ROOMS[rid].doors = ov.doors;
      if (Array.isArray(ov.npcs)) F3_ROOMS[rid].npcs = ov.npcs;
    }
  } catch (_) {}
}
applyEditorRoomDataOverrides();
import { audio } from './audio.js?v=75';
import { platform } from './platform.js?v=73';

const LOGICAL_HEIGHT = 320;
const MIN_LOGICAL_WIDTH = 240;
const MAX_LOGICAL_WIDTH = 760;

class CorporateClimbGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.uiCanvas = document.getElementById('ui-canvas');
    this.uiCtx = this.uiCanvas.getContext('2d');
    this.uiScale = 3;
    this.logicalWidth = 384;
    this.logicalHeight = LOGICAL_HEIGHT;

    this.sprites = new SpritePackManager();
    this.sprites.buildAll();
    this.assetsReady = false;
    this.backdrop = null;
    this.orientationBackdrop = buildOrientationBackdrop();
    this.f3Backdrops = buildF3RoomBackdrops();
    this.f3RoomAssets = null;
    this.scene = 'LOBBY'; // LOBBY | ORIENTATION | F3_BREAKROOM | F3_BULLPEN | F3_MAILROOM | F3_WARROOM
    this._lastEditorOverridesRaw = (localStorage.getItem('cc_editor_overrides') || '') + '|' + (localStorage.getItem('cc_custom_maps') || '');
    this.loadAllAssets();
    const syncEditorOverrides = () => {
      const raw = (localStorage.getItem('cc_editor_overrides') || '') + '|' + (localStorage.getItem('cc_custom_maps') || '');
      if (raw === this._lastEditorOverridesRaw) return;
      this._lastEditorOverridesRaw = raw;
      applyEditorRoomDataOverrides();
      for (const [rid, r] of Object.entries(F3_ROOMS)) {
        if (!this.state.f3Npcs[rid] || (r.npcs || []).length !== this.state.f3Npcs[rid].length) {
          this.state.f3Npcs[rid] = (r.npcs || []).map((n) => ({
            ...n,
            isMoving: false,
            walkTick: 0,
            roamTimer: 1.5 + Math.random() * 2.5,
            roamTarget: null,
          }));
        }
      }
      loadF3RoomAssets().then((assets) => {
        if (assets) this.f3RoomAssets = assets;
      }).catch(() => {});
    };
    window.addEventListener('storage', (e) => {
      if (e.key === 'cc_editor_overrides' || e.key === 'cc_custom_maps') syncEditorOverrides();
    });
    window.addEventListener('focus', syncEditorOverrides);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncEditorOverrides();
    });

    // Input state
    this.keys = new Set();
    this.touchDirs = new Set();
    this.runMode = false;
    this.dpadSprint = false;
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.tapToMoveEnabled = true;
    this.showGoalEnabled = localStorage.getItem('cc_show_goal') !== 'false';
    this.safe = { top: 8, right: 8, bottom: 8, left: 8 };

    // Game State
    this.mode = 'TITLE'; // TITLE | NAME_ENTRY | PREAMBLE | ACT_CARD | OVERWORLD | DIALOG | MENU | BATTLE_INTRO | BATTLE | VICTORY
    this.actCard = null;
    this.pendingName = 'Dean';
    this.preambleIndex = 0;
    this.timeMs = 0;
    this.lastFrameTime = performance.now();
    this.stepSoundTimer = 0;
    this.interactCooldown = 0;
    this.nearbyPromptRect = null;
    this.nearbyActionOffset = 0;
    this.nearbyActionKey = '';
    this.nearbyActionRects = [];
    this.nearbySwapRect = null;
    this.sceneEnteredAt = performance.now();
    this.lastStallTrackAt = 0;
    this.cornerSlideDir = 0;
    this.cornerSlideTimer = 0;

    this.state = this.createInitialState();
    this.hasSave = false;
    this.titleCursor = 0; // 0 = NEW GAME, 1 = CONTINUE
    this.loadSavedProgressIfAvailable();
    platform.track('app_open', {
      has_save: this.hasSave,
      scene: this.scene,
      rank_level: (this.state.hero?.rankIndex || 0) + 1,
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (ev) => {
        platform.track('client_error', {
          message: String(ev.message || 'error').slice(0, 140),
          scene: this.scene,
          mode: this.mode,
        });
      });
      window.addEventListener('unhandledrejection', (ev) => {
        platform.track('client_error', {
          message: String(ev.reason?.message || ev.reason || 'rejection').slice(0, 140),
          scene: this.scene,
          mode: this.mode,
        });
      });
      const trackSessionEnd = () => {
        platform.track('session_end', {
          last_scene: this.scene,
          last_mode: this.mode,
          last_goal: this.getObjectiveData?.()?.shortLine || '',
          duration_sec: Math.round((Date.now() - (platform._sessionStartMs || Date.now())) / 1000),
          hp: this.state?.hero?.hp ?? 0,
          xp: this.state?.hero?.xp ?? 0,
          rank_level: (this.state?.hero?.rankIndex || 0) + 1,
        });
        platform.flushAnalytics();
      };
      window.addEventListener('pagehide', trackSessionEnd);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') trackSessionEnd();
      });
    }
    platform.onCloudSave((saved) => {
      if (saved && saved.hero) {
        this.hasSave = true;
        this.titleCursor = 1;
      }
    });

    // Dialog state
    this.dialog = {
      queue: [],
      index: 0,
      charCount: 0,
      onComplete: null,
    };

    // Overworld Menu state
    this.menu = {
      cursor: 0,
      submode: 'MAIN', // MAIN | BAG | IDCARD | CONTROLS
      bagCursor: 0,
    };

    // Battle state
    this.battle = null;
    this.battleIntroTimer = 0;
    this.nativeHingePartiallyOpen = false;
    window.__setNativeHingeState = (isPartial) => {
      this.nativeHingePartiallyOpen = Boolean(isPartial);
      this.handleResize();
    };

    this.bindUI();
    this.checkReleaseNotifications();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    window.visualViewport?.addEventListener('resize', () => this.handleResize());
    window.visualViewport?.addEventListener('scroll', () => this.handleResize());
    document.addEventListener('focusin', (e) => {
      setTimeout(() => {
        this.handleResize();
        if (e.target && e.target.id === 'save-code-input') {
          e.target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      }, 180);
    });
    document.addEventListener('focusout', () => {
      setTimeout(() => this.handleResize(), 120);
    });
    window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 60));

    requestAnimationFrame((t) => this.loop(t));
  }

  async loadAllAssets() {
    const characters = [
      { id: 'Hero', folder: 'Hero_v2' },
      { id: 'clara', folder: 'Clara' },
      { id: 'maya', folder: 'Maya' },
      { id: 'sam', folder: 'Sam_v2' },
      { id: 'alex', folder: 'Alex' },
      { id: 'pat', folder: 'Pat', state: 'Holding_a_coffee_mug' },
      { id: 'brenda', folder: 'Brenda' },
      { id: 'bea', folder: 'Bea' },
      { id: 'chad', folder: 'Chad' },
      { id: 'chloe', folder: 'Chloe' },
      { id: 'gary', folder: 'Gary' },
      { id: 'gary_scratch', folder: 'Gary', state: 'Scratching_his_head' },
      { id: 'gus', folder: 'Gus' },
      { id: 'kenji', folder: 'Kenji' },
      { id: 'mort', folder: 'Mort' },
      { id: 'nina', folder: 'Nina' },
      { id: 'toby', folder: 'Toby' },
    ];
    const [backdrop, titleBackdrop, f3RoomAssets] = await Promise.all([
      loadIsoLobbyBackdrop(),
      new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = './assets/rooms/scenes/title_bg.png';
      }),
      loadF3RoomAssets().catch(() => null),
      ...characters.map(async (c) => {
        const ok = await this.sprites.tryLoadMetadataPack(c.id, `./assets/characters/${c.folder}`, c.state || null);
        if (!ok) {
          await this.sprites.tryLoadFolderPack(c.id, `./assets/characters/${c.folder}`);
        }
      }),
    ]);
    this.backdrop = backdrop;
    this.titleBackdrop = titleBackdrop;
    this.f3RoomAssets = f3RoomAssets;
    this.assetsReady = true;
    platform.track('perf_boot', {
      asset_load_ms: Math.round(performance.now()),
    });
  }

  createInitialState() {
    return {
      hero: {
        name: 'Dean',
        gx: 6.0,
        gy: 10.8,
        dir: 'NE',
        walkTick: 0,
        isMoving: false,
        hp: 45,
        maxHp: 45,
        xp: 0,
        rankIndex: 0,
        floorBonusAtk: 0,
        xpExcess: 0,
      },
      bag: {
        access_badge: 0,
        stress_ball: 0,
        mini_espresso: 1, // Start with 1 courtesy Mini Espresso? Or 0? Let's give 0 so Alex & Sam feel rewarding, or 1? Let's start with 0 and let Alex/Sam reward them!
      },
      moves: HERO_MOVES.map((m) => ({ ...m, pp: m.ppMax })),
      flags: {
        hasBadge: false,
        turnstileUnlocked: false,
        talkedSam: false,
        talkedMaya: false,
        talkedPat: false,
        brendaDefeated: false,
        ninaSeltzer: false,
        breakroomTrashBall: false,
        garyDefeated: false,
        tobyDefeated: false,
        chadDefeated: false,
        visitedFloor3: false,
        talkedChloe: false,
        unpluggedServer: false,
      },
      npcs: (F3_ROOMS.LOBBY?.npcs?.length ? F3_ROOMS.LOBBY.npcs : INITIAL_NPCS).map((n) => ({
        ...n,
        isMoving: false,
        walkTick: 0,
        roamTimer: 1.5 + Math.random() * 2.5,
        roamTarget: null,
      })),
      brendaNpc: {
        ...ORIENTATION_BRENDA,
        isMoving: false,
        walkTick: 0,
        roamTimer: 1.5,
        roamTarget: null,
      },
      f3Npcs: Object.fromEntries(
        Object.entries(F3_ROOMS).map(([roomId, room]) => [
          roomId,
          room.npcs.map((n) => ({
            ...n,
            isMoving: false,
            walkTick: 0,
            roamTimer: 1.5 + Math.random() * 2.5,
            roamTarget: null,
          })),
        ])
      ),
    };
  }

  isF3Scene(scene = this.scene) {
    return Boolean(F3_ROOMS[scene]);
  }

  getF3Room(scene = this.scene) {
    return F3_ROOMS[scene] || null;
  }

  getTileSize() {
    return this.isF3Scene() && this.f3RoomAssets?.[this.scene]
      ? { tw: F3_TW, th: F3_TH }
      : { tw: ISO_TW, th: ISO_TH };
  }

  getWorldZoom() {
    const { tw } = this.getTileSize();
    const base = ISO_TW / tw;
    const roomZoom = this.scene === 'ORIENTATION' || this.scene === 'F3_BREAKROOM' ? 1.25 : 1.15;
    return base * roomZoom;
  }

  getActiveNpcs() {
    if (this.scene === 'ORIENTATION') return [this.state.brendaNpc];
    if (this.scene === 'LOBBY') return (this.state.npcs || []).filter((n) => n.id !== 'devon');
    if (this.isF3Scene()) return (this.state.f3Npcs[this.scene] || []).filter((n) => n.id !== 'devon');
    return (this.state.npcs || []).filter((n) => n.id !== 'devon');
  }

  getActiveProps() {
    if (this.isF3Scene() && this.f3RoomAssets?.[this.scene]) return [];
    if (this.scene === 'ORIENTATION') return ORIENTATION_PROPS;
    const f3Room = this.getF3Room();
    if (f3Room) return f3Room.props || [];
    return LOBBY_PROPS;
  }

  enterOrientationRoom(silent = false) {
    const prevScene = this.scene;
    const timeInPrevSec = Math.round((performance.now() - (this.sceneEnteredAt || performance.now())) / 1000);
    this.sceneEnteredAt = performance.now();
    this.scene = 'ORIENTATION';
    platform.track('scene_enter', { scene: 'ORIENTATION', from_scene: prevScene, time_in_prev_sec: timeInPrevSec });
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.state.hero.gx = 1.1;
    this.state.hero.gy = 3.5;
    this.state.hero.dir = 'SE';
    audio.unlockGate();
    this.saveProgress();
    if (!silent && !this.state.flags.brendaDefeated) {
      this.startDialog([
        { speaker: '2F: ORIENTATION ROOM', text: 'Ding! Welcome to the 2nd Floor Orientation Suite.' },
        { speaker: 'HR BRENDA', text: 'Ah, our newest Dreg! Step up to the table when you\'re ready for your Compliance Check.' },
      ]);
    }
  }

  enterCubicleFloor() {
    this.scene = 'F3_BREAKROOM';
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.state.hero.gx = 1.2;
    this.state.hero.gy = 2.9;
    this.state.hero.dir = 'NE';
    audio.unlockGate();
    if (!this.state.flags.visitedFloor3) {
      this.state.flags.visitedFloor3 = true;
      this.state.flags.ninaSeltzer = true;
      this.state.bag.free_seltzer = (this.state.bag.free_seltzer || 0) + 1;
      this.saveProgress();
      this.startDialog(
        [
          { speaker: '3F: BREAKROOM', text: 'Ding! Welcome to Floor 3: Breakroom & Product Ops.' },
          { speaker: 'NINA (BREAKROOM)', text: `Welcome to 3F, ${this.state.hero.name}! Take a FREE SELTZER (+16 Sanity)—and explore your surroundings! Folks leave useful items and loopholes lying around Floor 3.` },
          { speaker: 'SUPPLIES', text: `${this.state.hero.name} obtained a FREE SELTZER! Check corners, desks, and coworkers as you explore.` },
        ],
        () => audio.itemGet()
      );
    } else {
      this.saveProgress();
    }
  }

  enterF3Room(roomId, spawnGx, spawnGy, spawnDir = 'NE', fromRoomId = null) {
    const targetRoom = F3_ROOMS[roomId];
    if (!targetRoom) return;
    const prevScene = this.scene;
    const timeInPrevSec = Math.round((performance.now() - (this.sceneEnteredAt || performance.now())) / 1000);
    this.sceneEnteredAt = performance.now();
    platform.track('scene_enter', { scene: roomId, from_scene: prevScene, time_in_prev_sec: timeInPrevSec });
    let gx = spawnGx;
    let gy = spawnGy;
    let dir = spawnDir;
    if (fromRoomId) {
      const retDoor = (targetRoom.doors || []).find((d) => d.targetScene === fromRoomId);
      if (retDoor) {
        const minGx = targetRoom.minGx ?? 0;
        const minGy = targetRoom.minGy ?? 0;
        const cx = retDoor.gx + retDoor.gw * 0.5;
        const cy = retDoor.gy + retDoor.gd * 0.5;
        if (retDoor.gx + retDoor.gw >= targetRoom.cols - 0.1) {
          gx = retDoor.gx - 0.45;
          gy = cy;
          dir = 'SW';
        } else if (retDoor.gx <= minGx + 0.1) {
          gx = retDoor.gx + retDoor.gw + 0.45;
          gy = cy;
          dir = 'NE';
        } else if (retDoor.gy + retDoor.gd >= targetRoom.rows - 0.1) {
          gx = cx;
          gy = retDoor.gy - 0.45;
          dir = 'NW';
        } else if (retDoor.gy <= minGy + 0.1) {
          gx = cx;
          gy = retDoor.gy + retDoor.gd + 0.45;
          dir = 'SE';
        } else {
          gx = retDoor.gx - 0.45;
          gy = cy;
        }
        gx = Math.max(minGx + 0.5, Math.min(targetRoom.cols - 0.5, gx));
        gy = Math.max(minGy + 0.5, Math.min(targetRoom.rows - 0.5, gy));
      }
    }
    this.scene = roomId;
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.state.hero.gx = gx;
    this.state.hero.gy = gy;
    this.state.hero.dir = dir;
    this.state.hero.isMoving = false;
    this.ensureHeroUnstuck();
    audio.blip();
    this.saveProgress();
  }

  openElevatorMenu() {
    if (!this.state.flags.brendaDefeated) {
      if (this.scene === 'ORIENTATION') this.returnToLobby();
      else this.enterOrientationRoom();
      return;
    }
    audio.blip();
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.state.hero.isMoving = false;
    this.elevatorCursor = this.scene === 'ORIENTATION' ? 1 : this.scene === 'LOBBY' ? 0 : 2;
    this.mode = 'ELEVATOR';
  }

  confirmElevatorFloor() {
    audio.confirm();
    const choice = this.elevatorCursor || 0;
    platform.track('elevator_used', { from_scene: this.scene, to_floor: choice + 1 });
    this.mode = 'OVERWORLD';
    if (choice === 0) this.returnToLobby();
    else if (choice === 1) this.enterOrientationRoom(true);
    else this.enterCubicleFloor();
  }

  returnToLobby() {
    const prevScene = this.scene;
    const timeInPrevSec = Math.round((performance.now() - (this.sceneEnteredAt || performance.now())) / 1000);
    this.sceneEnteredAt = performance.now();
    this.scene = 'LOBBY';
    platform.track('scene_enter', { scene: 'LOBBY', from_scene: prevScene, time_in_prev_sec: timeInPrevSec });
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.state.hero.gx = 5.5;
    this.state.hero.gy = 1.1;
    this.state.hero.dir = 'SW';
    audio.unlockGate();
    this.saveProgress();
  }

  saveProgress() {
    platform.saveGame({ ...this.state, scene: this.scene });
    this.hasSave = true;
  }

  loadSavedProgressIfAvailable() {
    const saved = platform.loadGame();
    if (!saved || !saved.hero) return;
    this.hasSave = true;
    this.titleCursor = 1;
  }

  applySaveData(saved) {
    if (!saved || typeof saved.hero?.gx !== 'number') return;
    if (saved.scene === 'CUBICLES') {
      this.scene = 'F3_BREAKROOM';
    } else if (['LOBBY', 'ORIENTATION', ...Object.keys(F3_ROOMS)].includes(saved.scene)) {
      this.scene = saved.scene;
    }
    this.state.hero = { ...this.state.hero, ...saved.hero, isMoving: false };
    this.state.hero.rankIndex = Math.max(
      0,
      Math.min(PROMOTION_RANKS.length - 1, Number(this.state.hero.rankIndex) || 0)
    );
    const savedNextRank = PROMOTION_RANKS[this.state.hero.rankIndex + 1];
    const isSavedAtCap = Boolean(savedNextRank && (this.state.hero.xp || 0) >= savedNextRank.xpNeeded);
    if (typeof this.state.hero.floorBonusAtk !== 'number') {
      this.state.hero.floorBonusAtk = isSavedAtCap ? 2 : 0;
    }
    if (typeof this.state.hero.xpExcess !== 'number') {
      this.state.hero.xpExcess = 0;
    }
    this.state.bag = { ...this.state.bag, ...(saved.bag || {}) };
    this.state.flags = { ...this.state.flags, ...(saved.flags || {}) };
    if (!this.state.flags.trashBallResetV1) {
      if (this.state.flags.breakroomTrashBall) {
        this.state.bag.stress_ball = Math.max(0, (this.state.bag.stress_ball || 0) - 1);
      }
      this.state.flags.breakroomTrashBall = false;
      this.state.flags.trashBallResetV1 = true;
      this.saveProgress();
    }
    if (Array.isArray(saved.moves)) {
      if (saved.moves[0] && typeof saved.moves[0].name === 'string') {
        this.state.moves = saved.moves;
      } else {
        this.state.moves.forEach((m, idx) => {
          if (saved.moves[idx] && typeof saved.moves[idx].pp === 'number') {
            m.pp = Math.max(0, Math.min(m.ppMax, saved.moves[idx].pp));
          }
        });
      }
    }
    if (this.state.flags.unpluggedServer && !this.state.flags.garyDefeated) {
      const gary = (this.state.f3Npcs?.F3_BULLPEN || []).find((n) => n.id === 'gary');
      if (gary) {
        gary.gx = 2.3;
        gary.gy = 1.35;
        gary.dir = 'NW';
        gary.spriteId = 'gary_scratch';
        gary.roam = null;
        gary.roamTarget = null;
        gary.walkWaypoints = null;
        gary.isMoving = false;
      }
    }
    this.ensureHeroUnstuck();
  }

  encodeSaveCode() {
    const payload = {
      v: 1,
      scene: this.scene,
      hero: {
        name: this.state.hero.name,
        gx: Math.round(this.state.hero.gx * 100) / 100,
        gy: Math.round(this.state.hero.gy * 100) / 100,
        dir: this.state.hero.dir,
        hp: this.state.hero.hp,
        maxHp: this.state.hero.maxHp,
        xp: this.state.hero.xp,
        rankIndex: this.state.hero.rankIndex,
        floorBonusAtk: this.state.hero.floorBonusAtk || 0,
        xpExcess: this.state.hero.xpExcess || 0,
      },
      bag: this.state.bag,
      flags: this.state.flags,
      moves: this.state.moves.map((m) => ({ pp: m.pp })),
    };
    const json = JSON.stringify(payload);
    const b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    return `CC1:${b64}`;
  }

  decodeSaveCode(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return null;

    const key = trimmed.toUpperCase().replace(/[\s_-]+/g, '');
    const heroName = this.state?.hero?.name || 'Dean';
    const presets = {
      SYNERGY1F: {
        scene: 'LOBBY',
        hero: { name: heroName, gx: 6.0, gy: 10.8, dir: 'NE', hp: 45, maxHp: 45, xp: 0, rankIndex: 0 },
        bag: { access_badge: 0, stress_ball: 0, mini_espresso: 1 },
        flags: { hasBadge: false },
      },
      BADGE901: {
        scene: 'LOBBY',
        hero: { name: heroName, gx: 6.0, gy: 6.5, dir: 'NE', hp: 45, maxHp: 45, xp: 0, rankIndex: 0 },
        bag: { access_badge: 1, stress_ball: 0, mini_espresso: 1 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true },
      },
      COMPLY2F: {
        scene: 'ORIENTATION',
        hero: { name: heroName, gx: 1.1, gy: 3.5, dir: 'SE', hp: 45, maxHp: 45, xp: 0, rankIndex: 0 },
        bag: { access_badge: 1, stress_ball: 0, mini_espresso: 2 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true },
      },
      ESPRESSO3F: {
        scene: 'F3_BREAKROOM',
        hero: { name: heroName, gx: 3.2, gy: 3.0, dir: 'SE', hp: 55, maxHp: 55, xp: 55, rankIndex: 1 },
        bag: { access_badge: 1, stress_ball: 1, mini_espresso: 2 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true, brendaDefeated: true, visitedFloor3: true, trashBallResetV1: true },
      },
      CUBICLE3B: {
        scene: 'F3_BULLPEN',
        hero: { name: heroName, gx: 0.85, gy: 2.4, dir: 'SE', hp: 55, maxHp: 55, xp: 55, rankIndex: 1 },
        bag: { access_badge: 1, stress_ball: 1, mini_espresso: 2 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true, brendaDefeated: true, visitedFloor3: true, trashBallResetV1: true },
      },
      PARCEL3M: {
        scene: 'F3_MAILROOM',
        hero: { name: heroName, gx: 1.3, gy: 5.0, dir: 'NE', hp: 65, maxHp: 65, xp: 160, rankIndex: 2 },
        bag: { access_badge: 1, stress_ball: 2, mini_espresso: 3 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true, brendaDefeated: true, garyDefeated: true, tobyDefeated: true, visitedFloor3: true, trashBallResetV1: true },
      },
      BOARDROOM3W: {
        scene: 'F3_WARROOM',
        hero: { name: heroName, gx: 1.3, gy: 5.0, dir: 'NE', hp: 75, maxHp: 75, xp: 310, rankIndex: 3 },
        bag: { access_badge: 1, stress_ball: 2, mini_espresso: 3 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true, brendaDefeated: true, garyDefeated: true, tobyDefeated: true, chadDefeated: true, visitedFloor3: true, trashBallResetV1: true },
      },
      EXEC999: {
        scene: 'F3_BULLPEN',
        hero: { name: heroName, gx: 4.0, gy: 7.0, dir: 'SE', hp: 95, maxHp: 95, xp: 310, rankIndex: 3 },
        bag: { access_badge: 1, stress_ball: 5, mini_espresso: 5 },
        flags: { hasBadge: true, turnstileUnlocked: true, talkedSam: true, brendaDefeated: true, visitedFloor3: true, trashBallResetV1: true },
      },
    };

    const preset = presets[key];
    if (preset) return preset;

    if (trimmed.toUpperCase().startsWith('CC1:')) {
      try {
        let b64 = trimmed.slice(4).trim().replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const json = decodeURIComponent(escape(atob(b64)));
        const parsed = JSON.parse(json);
        if (parsed && typeof parsed.hero?.gx === 'number' && typeof parsed.scene === 'string') {
          return parsed;
        }
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  applySaveCode(raw) {
    const parsed = this.decodeSaveCode(raw);
    if (!parsed) {
      return { ok: false, error: 'Invalid save code.' };
    }
    this.state = this.createInitialState();
    this.applySaveData(parsed);
    this.battle = null;
    this.pendingBossEnemy = null;
    this.clickTarget = null;
    this.clickPath = null;
    this.pendingInteract = null;
    this.dialog.queue = [];
    this.mode = 'OVERWORLD';
    this.saveProgress();
    return { ok: true, scene: this.scene };
  }

  ensureHeroUnstuck(prevSitSpot = null) {
    const hero = this.state.hero;
    const hasExit = (gx, gy) => {
      if (!Number.isFinite(gx) || !Number.isFinite(gy) || this.collides(gx, gy)) return false;
      let freeDirs = 0;
      const step = 0.32;
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI * 2) / 8;
        if (!this.collides(gx + Math.cos(ang) * step, gy + Math.sin(ang) * step)) {
          freeDirs++;
          if (freeDirs >= 2) return true;
        }
      }
      return false;
    };

    if (hasExit(hero.gx, hero.gy)) return;

    if (prevSitSpot && hasExit(prevSitSpot.standGx, prevSitSpot.standGy)) {
      hero.gx = prevSitSpot.standGx;
      hero.gy = prevSitSpot.standGy;
      return;
    }

    const baseGx = Number.isFinite(hero.gx) ? hero.gx : 1.5;
    const baseGy = Number.isFinite(hero.gy) ? hero.gy : 3.0;
    for (let r = 0.35; r <= 6.0; r += 0.35) {
      for (let a = 0; a < 16; a++) {
        const ang = (a * Math.PI * 2) / 16;
        const tx = baseGx + Math.cos(ang) * r;
        const ty = baseGy + Math.sin(ang) * r;
        if (hasExit(tx, ty)) {
          hero.gx = tx;
          hero.gy = ty;
          return;
        }
      }
    }

    // Fallback to safe floor entrance
    const safeEntrances = {
      F3_BREAKROOM: [1.2, 2.9],
      F3_BULLPEN: [0.85, 2.4],
      F3_MAILROOM: [1.3, 5.0],
      F3_WARROOM: [1.3, 5.0],
      ORIENTATION: [1.1, 3.5],
      LOBBY: [5.5, 1.1],
    };
    const [fx, fy] = safeEntrances[this.scene] || [6.0, 10.8];
    hero.gx = fx;
    hero.gy = fy;
  }

  handleResize() {
    const vv = window.visualViewport;
    const kbInset = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    document.documentElement.style.setProperty('--kb-inset', `${Math.round(kbInset)}px`);
    document.body.classList.toggle('kb-open', kbInset > 80);
    if (kbInset > 80 && window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }

    const isFoldedPortrait = Boolean(
      this.nativeHingePartiallyOpen ||
      window.matchMedia?.('(vertical-viewport-segments: 2)')?.matches ||
      (window.viewport?.segments && window.viewport.segments.length > 1)
    );
    const isPortrait = window.innerHeight > window.innerWidth * 1.05;
    const isClamshell = Boolean(this.padEnabled && isPortrait);
    document.body.classList.toggle('clamshell-portrait', isClamshell);

    const rect = this.canvas.parentElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
    const w = Math.max(MIN_LOGICAL_WIDTH, Math.min(MAX_LOGICAL_WIDTH, Math.round(LOGICAL_HEIGHT * aspect)));
    this.logicalWidth = w;
    this.logicalHeight = LOGICAL_HEIGHT;
    this.worldScale = 4;
    this.canvas.width = w * this.worldScale;
    this.canvas.height = LOGICAL_HEIGHT * this.worldScale;
    this.ctx.setTransform(this.worldScale, 0, 0, this.worldScale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    const dpr = window.devicePixelRatio || 1;
    const renderScale = rect.height > 0 ? (rect.height / LOGICAL_HEIGHT) * dpr : 3;
    this.uiScale = Math.min(4, Math.max(3, Math.ceil(renderScale)));
    this.uiCanvas.width = Math.round(w * this.uiScale);
    this.uiCanvas.height = Math.round(LOGICAL_HEIGHT * this.uiScale);
    this.uiCtx.imageSmoothingEnabled = true;

    // Measure CSS safe-area insets (Dynamic Island, notch, curved corners, home bar)
    const cssScale = rect.height > 0 ? LOGICAL_HEIGHT / rect.height : 1;
    const probe = document.getElementById('safe-probe');
    const minEdge = 'ontouchstart' in window || navigator.maxTouchPoints > 0 ? 12 : 8;
    if (probe) {
      const cs = getComputedStyle(probe);
      this.safe = {
        top: Math.max(minEdge, Math.ceil((parseFloat(cs.paddingTop) || 0) * cssScale) + 4),
        right: Math.max(minEdge, Math.ceil((parseFloat(cs.paddingRight) || 0) * cssScale) + 6),
        bottom: isClamshell ? 8 : Math.max(minEdge, Math.ceil((parseFloat(cs.paddingBottom) || 0) * cssScale) + 4),
        left: Math.max(minEdge, Math.ceil((parseFloat(cs.paddingLeft) || 0) * cssScale) + 6),
      };
    } else {
      this.safe = { top: minEdge, right: minEdge, bottom: isClamshell ? 8 : minEdge, left: minEdge };
    }
    this.updateTouchSafeInsets();
  }

  updateTouchSafeInsets() {
    const frame = this.canvas?.parentElement;
    const frameRect = frame?.getBoundingClientRect();
    const cssScale = frameRect && frameRect.height > 0 ? LOGICAL_HEIGHT / frameRect.height : 1;

    const topControls = document.getElementById('top-controls');
    if (
      !document.body.classList.contains('clamshell-portrait') &&
      topControls &&
      !topControls.classList.contains('hidden') &&
      frameRect &&
      frameRect.height > 0
    ) {
      const topRect = topControls.getBoundingClientRect();
      this.topControlsBottom =
        topRect.height > 0 && topRect.bottom <= frameRect.bottom
          ? Math.max(0, Math.ceil((topRect.bottom - frameRect.top) * cssScale))
          : 0;
    } else {
      this.topControlsBottom = 0;
    }

    if (
      document.body.classList.contains('clamshell-portrait') ||
      !this.touchOverlay ||
      this.touchOverlay.classList.contains('hidden')
    ) {
      this.touchSafe = { left: 0, right: 0 };
      return;
    }
    const dpad = document.getElementById('dpad-cluster');
    const actions = document.getElementById('action-cluster');
    if (!frameRect || frameRect.width <= 0 || frameRect.height <= 0 || !dpad || !actions) {
      this.touchSafe = { left: 0, right: 0 };
      return;
    }
    const dpadRect = dpad.getBoundingClientRect();
    const actRect = actions.getBoundingClientRect();
    if (dpadRect.top >= frameRect.bottom - 2 && actRect.top >= frameRect.bottom - 2) {
      this.touchSafe = { left: 0, right: 0 };
      return;
    }
    const pad = 6;
    const left = dpadRect.width > 0 ? Math.ceil((dpadRect.right - frameRect.left) * cssScale) + pad : 0;
    const right = actRect.width > 0 ? Math.ceil((frameRect.right - actRect.left) * cssScale) + pad : 0;
    this.touchSafe = {
      left: Math.max(0, left),
      right: Math.max(0, right),
    };
  }

  getBottomDockBounds() {
    const sL = this.safe?.left ?? 8;
    const sR = this.safe?.right ?? 8;
    const sB = this.safe?.bottom ?? 8;
    const tL = this.touchSafe?.left ?? 0;
    const tR = this.touchSafe?.right ?? 0;
    const left = Math.max(sL, tL);
    const right = Math.max(sR, tR);
    const width = Math.max(160, this.logicalWidth - left - right);
    return { left, right, width, bottom: sB };
  }

  bindUI() {
    // Keyboard
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) && document.activeElement !== this.nameInput) {
        return;
      }
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) || (code === 'Tab' && this.mode === 'OVERWORLD')) {
        e.preventDefault();
      }
      audio.unlock();

      if (this.mode === 'NAME_ENTRY') {
        if (document.activeElement === this.nameInput) {
          if (e.key === 'Enter') {
            e.preventDefault();
            this.nameInput.blur();
            this.confirmNameEntry();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            this.nameInput.blur();
            audio.cancel();
            this.mode = 'TITLE';
          }
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          this.pendingName = this.pendingName.slice(0, -1);
          if (this.nameInput) this.nameInput.value = this.pendingName;
          audio.blip();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.confirmNameEntry();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          audio.cancel();
          this.mode = 'TITLE';
        } else if (e.key.length === 1 && /^[a-zA-Z0-9 _-]$/.test(e.key) && this.pendingName.length < 12) {
          e.preventDefault();
          this.pendingName += e.key;
          if (this.nameInput) this.nameInput.value = this.pendingName;
          audio.blip();
        }
        return;
      }

      if (!this.keys.has(code)) {
        this.keys.add(code);
        this.onKeyJustPressed(code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'BATTLE' || !this.battle || this.battle.phase !== 'FIGHT_MENU') return;
      const lpt = this.clientToLogical(e.clientX, e.clientY);
      if (!lpt) return;
      const dock = this.getBottomDockBounds();
      const dockY = this.logicalHeight - dock.bottom - 46;
      if (lpt.y < dockY || lpt.y > dockY + 46 || lpt.x < dock.left || lpt.x > dock.left + dock.width) return;
      const gap = 5;
      const cardColW = Math.floor((dock.width - gap) / 2);
      const col = lpt.x >= dock.left + cardColW + gap / 2 ? 1 : 0;
      const row = lpt.y >= dockY + 24 ? 1 : 0;
      const idx = row * 2 + col;
      if (idx >= 0 && idx < this.state.moves.length && idx !== this.battle.cursor) {
        this.battle.cursor = idx;
        this.battle.message = this.getMovePreviewMessage(this.state.moves[idx]);
      }
    });

    // Click-to-move & canvas tap
    this.canvas.addEventListener('pointerdown', (e) => {
      audio.unlock();
      if (this.mode === 'TITLE') {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        const w = this.logicalWidth;
        const h = this.logicalHeight;
        if (this.remoteUpdate && lpt && Math.abs(lpt.x - w / 2) <= 105 && lpt.y >= this.safe.top && lpt.y <= this.safe.top + 22) {
          this.openWhatsNewModal(
            this.remoteUpdate.headline || 'NEW UPDATE AVAILABLE',
            this.remoteUpdate.message || 'A new update is available on the App Store!',
            this.remoteUpdate.appStoreUrl || ''
          );
          return;
        }
        const pillW = Math.min(220, w - 16);
        if (lpt && Math.abs(lpt.x - w / 2) <= pillW / 2 + 4 && lpt.y >= h - 25 && lpt.y <= h - 3) {
          this.openCharitySettings();
          return;
        }
        if (this.hasSave) {
          if (lpt && lpt.x >= w / 2 - 84 && lpt.x <= w / 2 + 84 && lpt.y >= h - 76 && lpt.y <= h - 28) {
            this.titleCursor = lpt.y < h - 52 ? 0 : 1;
            this.startFromTitle();
          }
        } else {
          this.startFromTitle();
        }
        return;
      }
      if (this.mode === 'NAME_ENTRY') {
        // Native HTML #name-input handles keyboard entry on mobile & desktop
        return;
      }
      if (this.mode === 'BATTLE') {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        if (lpt) this.handleBattleTap(lpt.x, lpt.y);
        return;
      }
      if (this.mode === 'MENU') {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        if (lpt) this.handleMenuTap(lpt.x, lpt.y);
        return;
      }
      if (this.mode === 'PREAMBLE') {
        this.advancePreamble();
        return;
      }
      if (this.mode === 'ACT_CARD') {
        this.dismissActCard();
        return;
      }
      if (this.mode === 'DIALOG') {
        const current = this.dialog.queue[this.dialog.index];
        if (current?.choices && this.dialog.charCount >= current.text.length) {
          const lpt = this.clientToLogical(e.clientX, e.clientY);
          const hit = lpt && (this.dialog.choiceBoxes || []).find(
            (b) => lpt.x >= b.x && lpt.x <= b.x + b.w && lpt.y >= b.y && lpt.y <= b.y + b.h
          );
          if (hit) {
            this.dialog.choiceIndex = hit.idx;
            this.pressA();
          }
          return;
        }
        this.pressA();
        return;
      }
      if (this.mode === 'ELEVATOR') {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        if (lpt) {
          const idx = Math.floor((lpt.y - 86) / 22);
          if (idx >= 0 && idx < 3) {
            this.elevatorCursor = idx;
            this.confirmElevatorFloor();
          } else {
            this.pressB();
          }
        }
        return;
      }
      if (this.mode === 'VICTORY') {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        const w = this.logicalWidth;
        const pillY = this.lastDefeatedBossId === 'chad' ? 176 : 162;
        if (lpt && Math.abs(lpt.x - w / 2) <= 120 && lpt.y >= pillY && lpt.y <= pillY + 22) {
          this.openCharitySettings();
          return;
        }
        this.pressA();
        return;
      }
      if (this.mode === 'OVERWORLD' && this.nearbySwapRect) {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        const sr = this.nearbySwapRect;
        if (lpt && lpt.x >= sr.x && lpt.x <= sr.x + sr.w && lpt.y >= sr.y && lpt.y <= sr.y + sr.h) {
          this.cycleNearbyAction();
          return;
        }
      }
      if (this.mode === 'OVERWORLD' && this.nearbyActionRects?.length) {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        const hit = lpt && this.nearbyActionRects.find(
          (r) => lpt.x >= r.x && lpt.x <= r.x + r.w && lpt.y >= r.y && lpt.y <= r.y + r.h
        );
        if (hit) {
          if (this.interactCooldown <= 0) hit.run();
          return;
        }
      }
      if (this.mode === 'OVERWORLD' && this.showGoalEnabled) {
        const lpt = this.clientToLogical(e.clientX, e.clientY);
        const gx = this.safe.left;
        const gy = this.safe.top + 43;
        const gw = Math.min(182, this.logicalWidth - gx - 12);
        if (lpt && lpt.x >= gx && lpt.x <= gx + gw && lpt.y >= gy && lpt.y <= gy + 18) {
          this.openObjectivesModal();
          return;
        }
      }
      if (this.mode !== 'OVERWORLD' || !this.tapToMoveEnabled) return;

      const worldPt = this.clientToWorld(e.clientX, e.clientY);
      if (!worldPt) return;

      const { tw, th } = this.getTileSize();
      const isoPt = screenToIso(worldPt.x, worldPt.y, tw, th);

      // Check if player clicked near an NPC (covers full sprite height from feet to head)
      this.pendingInteract = null;
      const clickedNpc = this.getActiveNpcs().find((n) => {
        const sp = isoToScreen(n.gx, n.gy, tw, th);
        return Math.abs(worldPt.x - sp.x) < 20 && worldPt.y >= sp.y - 52 && worldPt.y <= sp.y + 12;
      });
      if (clickedNpc) {
        this.pendingInteract = { kind: 'npc', target: clickedNpc };
      }

      const f3Room = this.getF3Room();
      const minGx = f3Room?.minGx ?? 0.2;
      const minGy = f3Room?.minGy ?? 0.2;
      const maxGx = f3Room?.cols ?? (this.scene === 'ORIENTATION' ? 8 : ISO_COLS);
      const maxGy = f3Room?.rows ?? (this.scene === 'ORIENTATION' ? 7 : ISO_ROWS);
      let tx = Math.max(minGx + 0.1, Math.min(maxGx - 0.1, isoPt.gx));
      let ty = Math.max(minGy + 0.1, Math.min(maxGy - 0.1, isoPt.gy));

      // If tapped inside a collider (e.g. desk/table), snap to nearest walkable point around it
      if (this.collides(tx, ty)) {
        const hero = this.state.hero;
        let best = null;
        let bestScore = Infinity;
        for (const rad of [0.35, 0.65, 0.95, 1.25]) {
          for (let a = 0; a < 12; a++) {
            const ang = (a * Math.PI * 2) / 12;
            const cx = tx + Math.cos(ang) * rad;
            const cy = ty + Math.sin(ang) * rad;
            if (!this.collides(cx, cy)) {
              const score = rad + Math.hypot(cx - hero.gx, cy - hero.gy) * 0.15;
              if (score < bestScore) {
                bestScore = score;
                best = { gx: cx, gy: cy };
              }
            }
          }
          if (best) break;
        }
        if (best) {
          tx = best.gx;
          ty = best.gy;
        }
      }

      this.clickPath = this.findNpcPath(this.state.hero.gx, this.state.hero.gy, tx, ty);
      this.clickStuckTimer = 0;
      if (this.clickPath && this.clickPath.length > 0) {
        const last = this.clickPath[this.clickPath.length - 1];
        this.clickTarget = { gx: last.gx, gy: last.gy };
      } else {
        this.clickTarget = null;
      }
    });

    // Settings Screen & Toggle Buttons
    const settingsOverlay = document.getElementById('settings-overlay');
    const btnSettings = document.getElementById('btn-settings');
    const btnSettingsClose = document.getElementById('btn-settings-close');
    const btnAudio = document.getElementById('btn-audio');
    const btnBgm = document.getElementById('btn-bgm-toggle');
    const btnHaptics = document.getElementById('btn-haptics-toggle');
    const btnRun = document.getElementById('btn-run-toggle');
    const btnTap = document.getElementById('btn-tap-toggle');
    const btnTouch = document.getElementById('btn-touch-toggle');
    const btnGoal = document.getElementById('btn-goal-toggle');
    const btnPush = document.getElementById('btn-push-toggle');
    const rowPush = document.getElementById('settings-row-push');
    if (rowPush && !platform.isIOS) rowPush.classList.add('hidden');
    const btnRunPill = document.getElementById('btn-run-pill');
    const btnTouchRun = document.getElementById('touch-run');
    const charityModalWrap = document.getElementById('charity-modal-buttons');
    const populateCharityButtons = (container) => {
      if (!container || container.dataset.bound) return;
      container.dataset.bound = '1';
      for (const ch of CHARITY_CONFIG.charities) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hud-pill charity-btn';
        b.textContent = ch.name;
        b.onclick = () => {
          audio.confirm();
          platform.track('charity_click', { shelter_id: ch.id, scene: this.scene, mode: this.mode });
          platform.openExternalUrl(ch.url);
        };
        container.appendChild(b);
      }
    };
    populateCharityButtons(document.getElementById('charity-buttons'));
    populateCharityButtons(charityModalWrap);
    const charityOverlay = document.getElementById('charity-overlay');
    document.getElementById('btn-charity-close')?.addEventListener('click', () => {
      audio.cancel();
      charityOverlay?.classList.add('hidden');
    });
    charityOverlay?.addEventListener('click', (e) => {
      if (e.target === charityOverlay) {
        audio.cancel();
        charityOverlay.classList.add('hidden');
      }
    });

    this.touchOverlay = document.getElementById('touch-overlay');
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    this.padEnabled = isTouchDevice;

    const syncToggleBtn = (btn, on) => {
      if (!btn) return;
      btn.textContent = on ? 'ON' : 'OFF';
      btn.classList.toggle('is-on', Boolean(on));
    };
    this._syncSettingsUI = () => {
      syncToggleBtn(btnAudio, audio.enabled);
      syncToggleBtn(btnBgm, audio.bgmEnabled);
      syncToggleBtn(btnHaptics, platform.hapticsEnabled);
      syncToggleBtn(btnRun, this.runMode);
      syncToggleBtn(btnTap, this.tapToMoveEnabled);
      syncToggleBtn(btnTouch, this.padEnabled);
      syncToggleBtn(btnGoal, this.showGoalEnabled);
      if (btnPush) {
        const st = platform.pushStatus;
        btnPush.textContent = st === 'granted' ? 'ON' : st === 'denied' || st === 'off' ? 'OFF' : 'ENABLE';
        btnPush.classList.toggle('is-on', st === 'granted');
      }
      if (btnRunPill) {
        btnRunPill.textContent = this.runMode ? 'RUN: ON' : 'RUN';
        btnRunPill.classList.toggle('is-on', Boolean(this.runMode));
      }
      if (btnTouchRun) {
        btnTouchRun.textContent = this.runMode ? 'RUN: ON' : 'RUN: OFF';
        btnTouchRun.classList.toggle('is-on', Boolean(this.runMode));
      }
    };
    this._syncSettingsUI();

    const closeSettings = () => {
      if (settingsOverlay) settingsOverlay.classList.add('hidden');
      if (btnSettings) btnSettings.setAttribute('aria-expanded', 'false');
    };
    if (btnSettings && settingsOverlay) {
      btnSettings.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const isHidden = settingsOverlay.classList.toggle('hidden');
        btnSettings.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
        this._syncSettingsUI();
        audio.blip();
      });
    }
    if (btnSettingsClose) {
      btnSettingsClose.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        closeSettings();
        audio.blip();
      });
    }
    if (settingsOverlay) {
      settingsOverlay.addEventListener('pointerdown', (e) => {
        if (e.target === settingsOverlay) {
          closeSettings();
          audio.blip();
        }
      });
    }

    if (btnAudio) {
      btnAudio.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const on = audio.toggle();
        this._syncSettingsUI();
        if (on) audio.blip();
      });
    }

    if (btnBgm) {
      btnBgm.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audio.toggleBgm();
        this._syncSettingsUI();
        audio.blip();
      });
    }

    if (btnHaptics) {
      btnHaptics.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const on = platform.toggleHaptics();
        platform.track('setting_changed', { setting: 'haptics', value: on });
        this._syncSettingsUI();
        audio.blip();
        if (on) platform.haptic('light');
      });
    }

    if (btnGoal) {
      btnGoal.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.showGoalEnabled = !this.showGoalEnabled;
        platform.track('setting_changed', { setting: 'show_goal', value: this.showGoalEnabled });
        try {
          localStorage.setItem('cc_show_goal', String(this.showGoalEnabled));
        } catch {}
        this._syncSettingsUI();
        audio.blip();
      });
    }

    if (btnPush) {
      platform.onPushStatus(() => this._syncSettingsUI());
      btnPush.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audio.blip();
        if (platform.pushStatus === 'granted') {
          platform.disablePushNotifications();
        } else {
          platform.requestPushNotifications();
        }
        this._syncSettingsUI();
      });
    }

    const toggleRunMode = (e) => {
      e.preventDefault();
      audio.unlock();
      this.runMode = !this.runMode;
      platform.track('control_used', { control: 'run_toggle', value: this.runMode, scene: this.scene });
      this._syncSettingsUI();
      audio.blip();
    };
    if (btnRunPill) btnRunPill.addEventListener('pointerdown', toggleRunMode);
    if (btnTouchRun) btnTouchRun.addEventListener('pointerdown', toggleRunMode);

    this.nameEntryOverlay = document.getElementById('name-entry-overlay');
    this.nameInput = document.getElementById('name-input');
    this.nameConfirmBtn = document.getElementById('name-confirm-btn');
    this.nameInput.addEventListener('input', () => {
      const clean = this.nameInput.value.replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 12);
      this.nameInput.value = clean;
      this.pendingName = clean;
    });
    this.nameConfirmBtn.addEventListener('click', () => {
      audio.unlock();
      this.nameInput.blur();
      this.confirmNameEntry();
    });

    if (btnRun) {
      btnRun.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.runMode = !this.runMode;
        platform.track('setting_changed', { setting: 'always_run', value: this.runMode });
        this._syncSettingsUI();
        audio.blip();
      });
    }

    if (btnTap) {
      btnTap.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.tapToMoveEnabled = !this.tapToMoveEnabled;
        platform.track('setting_changed', { setting: 'tap_to_move', value: this.tapToMoveEnabled });
        if (!this.tapToMoveEnabled) {
          this.clickTarget = null;
          this.pendingInteract = null;
        }
        this._syncSettingsUI();
        audio.blip();
      });
    }

    if (btnTouch) {
      btnTouch.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.padEnabled = !this.padEnabled;
        platform.track('setting_changed', { setting: 'touch_pad', value: this.padEnabled });
        this.handleResize();
        this._syncSettingsUI();
        audio.blip();
      });
    }

    const saveCodeInput = document.getElementById('save-code-input');
    const btnSaveCodeLoad = document.getElementById('btn-savecode-load');
    const btnSaveCodeCopy = document.getElementById('btn-savecode-copy');
    const saveCodeStatus = document.getElementById('save-code-status');
    const setSaveCodeStatus = (msg, isOk) => {
      if (!saveCodeStatus) return;
      saveCodeStatus.textContent = msg;
      saveCodeStatus.classList.toggle('is-ok', Boolean(isOk));
      saveCodeStatus.classList.toggle('is-err', isOk === false);
    };
    const triggerSaveCodeLoad = () => {
      if (!saveCodeInput) return;
      audio.unlock();
      const res = this.applySaveCode(saveCodeInput.value);
      platform.track('save_code_used', { action: 'load', success: Boolean(res.ok), scene: res.scene || '' });
      if (res.ok) {
        audio.itemGet();
        setSaveCodeStatus(`Loaded ${res.scene}!`, true);
        saveCodeInput.blur();
        closeSettings();
      } else {
        audio.cancel();
        setSaveCodeStatus(res.error, false);
      }
    };
    if (btnSaveCodeLoad) {
      btnSaveCodeLoad.addEventListener('click', triggerSaveCodeLoad);
    }
    if (saveCodeInput) {
      saveCodeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          triggerSaveCodeLoad();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          saveCodeInput.blur();
          closeSettings();
        }
      });
    }
    if (btnSaveCodeCopy) {
      btnSaveCodeCopy.addEventListener('click', async () => {
        audio.unlock();
        const code = this.encodeSaveCode();
        if (saveCodeInput) {
          saveCodeInput.value = code;
          saveCodeInput.select();
        }
        try {
          if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
        } catch (_) {}
        audio.confirm();
        platform.track('save_code_used', { action: 'copy', success: true, scene: this.scene });
        setSaveCodeStatus('Save code copied & placed in box!', true);
      });
    }

    document.getElementById('btn-menu-pill').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      closeSettings();
      audio.unlock();
      if (this.mode === 'OVERWORLD') {
        this.openMenu();
      } else if (this.mode === 'MENU') {
        this.closeMenu();
      }
    });

    // Xbox-style Circular Dish Touch-and-Drag 8-Way D-Pad
    const dpadCluster = document.getElementById('dpad-cluster');
    const dpadGlow = document.getElementById('dpad-glow');
    const dpadThumb = document.getElementById('dpad-thumb');
    let activeDpadPointer = null;
    let lastMenuDir = null;

    const sectorMap = [
      { key: 'right', dirs: ['right'], angle: 0 },
      { key: 'down-right', dirs: ['down', 'right'], angle: 45 },
      { key: 'down', dirs: ['down'], angle: 90 },
      { key: 'down-left', dirs: ['down', 'left'], angle: 135 },
      { key: 'left', dirs: ['left'], angle: 180 },
      { key: 'up-left', dirs: ['up', 'left'], angle: 225 },
      { key: 'up', dirs: ['up'], angle: 270 },
      { key: 'up-right', dirs: ['up', 'right'], angle: 315 },
    ];

    const clearDpad = () => {
      this.touchDirs.clear();
      this.dpadSprint = false;
      lastMenuDir = null;
      if (dpadGlow) dpadGlow.style.opacity = '0';
      if (dpadThumb) {
        dpadThumb.style.opacity = '0';
        dpadThumb.style.transform = 'translate(0px, 0px)';
        dpadThumb.style.boxShadow = '';
      }
    };

    const updateDpadFromPoint = (clientX, clientY) => {
      const rect = dpadCluster.getBoundingClientRect();
      const radius = Math.max(40, rect.width * 0.5);
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < radius * 0.18) {
        clearDpad();
        return;
      }
      const octant = Math.round((8 * Math.atan2(dy, dx)) / (2 * Math.PI) + 8) % 8;
      const sector = sectorMap[octant];
      this.touchDirs.clear();
      sector.dirs.forEach((d) => this.touchDirs.add(d));
      // Walk across the main dish/cross; only sprint when pushed out to the outer rim (>= 85% radius)
      this.dpadSprint = dist >= radius * 0.85;

      const maxR = radius * 0.65;
      const clampedR = Math.min(maxR, dist);
      const tx = (dx / dist) * clampedR;
      const ty = (dy / dist) * clampedR;
      if (dpadGlow) {
        dpadGlow.style.opacity = '1';
        dpadGlow.style.transform = `rotate(${sector.angle}deg)`;
      }
      if (dpadThumb) {
        dpadThumb.style.opacity = '1';
        dpadThumb.style.boxShadow = this.dpadSprint ? '0 0 8px rgba(230, 184, 76, 0.9)' : '';
        dpadThumb.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      }

      if (this.mode === 'TITLE' && lastMenuDir !== sector.dirs[0]) {
        lastMenuDir = sector.dirs[0];
        if (this.hasSave && (sector.dirs[0] === 'up' || sector.dirs[0] === 'down')) {
          this.titleCursor = this.titleCursor === 0 ? 1 : 0;
          audio.blip();
        }
      } else if ((this.mode === 'MENU' || this.mode === 'BATTLE' || this.mode === 'ELEVATOR') && lastMenuDir !== sector.dirs[0]) {
        lastMenuDir = sector.dirs[0];
        this.handleMenuDirection(sector.dirs[0]);
      }
    };

    dpadCluster.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      audio.unlock();
      activeDpadPointer = ev.pointerId;
      dpadCluster.setPointerCapture(ev.pointerId);
      updateDpadFromPoint(ev.clientX, ev.clientY);
    });

    dpadCluster.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== activeDpadPointer) return;
      ev.preventDefault();
      updateDpadFromPoint(ev.clientX, ev.clientY);
    });

    const releaseDpad = (ev) => {
      if (ev.pointerId !== activeDpadPointer) return;
      ev.preventDefault();
      activeDpadPointer = null;
      clearDpad();
    };
    dpadCluster.addEventListener('pointerup', releaseDpad);
    dpadCluster.addEventListener('pointercancel', releaseDpad);

    // Virtual A / B / Swap
    const btnA = document.getElementById('touch-a');
    const btnB = document.getElementById('touch-b');
    this.touchSwapBtn = document.getElementById('touch-swap');
    if (this.touchSwapBtn) {
      this.touchSwapBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audio.unlock();
        if (this.mode === 'OVERWORLD') this.cycleNearbyAction();
      });
    }
    btnA.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      this.pressA();
    });
    btnB.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      this.pressB();
    });
  }

  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const scale = Math.min(rect.width / this.logicalWidth, rect.height / this.logicalHeight);
    const drawW = this.logicalWidth * scale;
    const drawH = this.logicalHeight * scale;
    const offX = rect.left + (rect.width - drawW) / 2;
    const offY = rect.top + (rect.height - drawH) / 2;
    const lx = (clientX - offX) / scale;
    const ly = (clientY - offY) / scale;
    if (lx < 0 || ly < 0 || lx > this.logicalWidth || ly > this.logicalHeight) return null;
    return { x: lx, y: ly };
  }

  clientToWorld(clientX, clientY) {
    const lpt = this.clientToLogical(clientX, clientY);
    if (!lpt) return null;
    const zoom = this.getWorldZoom();
    const cam = this.getCamera();
    return { x: lpt.x / zoom + cam.x, y: lpt.y / zoom + cam.y };
  }

  handleBattleTap(lx, ly) {
    const b = this.battle;
    if (!b) return;
    const h = this.logicalHeight;
    const dock = this.getBottomDockBounds();
    const dockLeft = dock.left;
    const dockW = dock.width;
    const dockY = h - dock.bottom - 46;
    if (ly < dockY) {
      if (['INTRO_MSG', 'PLAYER_EXEC', 'ENEMY_EXEC', 'WIN_MSG', 'LOSE_MSG'].includes(b.phase)) {
        this.confirmBattle();
      }
      return;
    }
    if (lx < dockLeft || lx > dockLeft + dockW) return;
    if (b.phase === 'ACTION_MENU') {
      const gap = 5;
      const btnW = Math.floor((dockW - gap * 3) / 4);
      const idx = Math.floor((lx - dockLeft) / (btnW + gap));
      if (idx >= 0 && idx < 4) {
        b.cursor = idx;
        this.confirmBattle();
      }
    } else if (b.phase === 'FIGHT_MENU') {
      const gap = 5;
      const cardColW = Math.floor((dockW - gap) / 2);
      const col = lx >= dockLeft + cardColW + gap / 2 ? 1 : 0;
      const row = ly >= dockY + 24 ? 1 : 0;
      b.cursor = row * 2 + col;
      this.confirmBattle();
    } else if (b.phase === 'BAG_MENU') {
      if (b.bagQtyPrompt) {
        // Explicit touch buttons on right: [-] [+] [USE]
        const btnW = 30;
        const gap = 4;
        const useX = dockLeft + dockW - 44 - 10;
        const plusX = useX - btnW - gap;
        const minusX = plusX - btnW - gap;
        if (lx >= useX) {
          this.confirmBattle();
        } else if (lx >= plusX) {
          this.handleMenuDirection('right');
        } else if (lx >= minusX) {
          this.handleMenuDirection('left');
        } else if (lx < dockLeft + dockW * 0.45) {
          this.handleMenuDirection(lx < dockLeft + dockW * 0.25 ? 'left' : 'right');
        } else {
          this.confirmBattle();
        }
      } else {
        const consumables = this.getBagList().filter((i) => i.type === 'consumable');
        if (consumables.length === 0) {
          this.pressB();
          return;
        }
        const maxScroll = Math.max(0, consumables.length - 2);
        b.bagScroll = Math.max(0, Math.min(maxScroll, b.bagScroll || 0));
        if (consumables.length > 2 && lx >= dockLeft + dockW - 22) {
          if (ly < dockY + 23) {
            if (b.bagScroll > 0) {
              b.bagScroll--;
              b.bagCursor = Math.min(b.bagCursor, b.bagScroll + 1);
              audio.blip();
            }
          } else if (b.bagScroll < maxScroll) {
            b.bagScroll++;
            b.bagCursor = Math.max(b.bagCursor, b.bagScroll);
            audio.blip();
          }
          return;
        }
        const visRow = Math.floor((ly - (dockY + 6)) / 18);
        const idx = b.bagScroll + visRow;
        if (visRow >= 0 && visRow < 2 && idx >= 0 && idx < consumables.length) {
          b.bagCursor = idx;
          this.confirmBattle();
        }
      }
    } else if (b.phase === 'POLICY_MENU' || b.phase === 'EXCUSE_MENU') {
      const useX = dockLeft + dockW - 44 - 10;
      if (lx >= useX) {
        this.confirmBattle();
      }
    } else {
      this.confirmBattle();
    }
  }

  handleMenuTap(lx, ly) {
    const w = this.logicalWidth;
    if (this.menu.submode === 'MAIN') {
      const mw = 142;
      const mx = w - mw - this.safe.right;
      const my = Math.max(36, this.safe.top + 28);
      if (lx >= mx && lx <= mx + mw && ly >= my && ly <= my + 136) {
        const idx = Math.floor((ly - (my + 8)) / 20);
        if (idx >= 0 && idx < 6) {
          this.menu.cursor = idx;
          this.confirmMenu();
        }
      } else {
        this.closeMenu();
      }
    } else if (this.menu.submode === 'BAG') {
      if (ly >= 152) {
        if (lx < w / 2) this.confirmMenu();
        else this.pressB();
        return;
      }
      if (this.menu.bagQtyPrompt) {
        if (lx < w * 0.45) this.handleMenuDirection('left');
        else if (lx < w * 0.65) this.handleMenuDirection('right');
        else this.confirmMenu();
        return;
      }
      const list = this.getBagList();
      const idx = Math.floor((ly - 54) / 18);
      if (idx >= 0 && idx < list.length) {
        this.menu.bagCursor = idx;
        this.confirmMenu();
      }
    } else {
      this.pressB();
    }
  }

  onKeyJustPressed(code) {
    if (code === 'KeyM') {
      audio.toggle();
      if (this._syncSettingsUI) this._syncSettingsUI();
      return;
    }

    if (code === 'Tab' && this.mode === 'OVERWORLD') {
      this.cycleNearbyAction();
      return;
    }

    if (this.mode === 'TITLE') {
      if (this.hasSave && ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(code)) {
        this.titleCursor = this.titleCursor === 0 ? 1 : 0;
        audio.blip();
      } else if (['Space', 'Enter', 'KeyZ'].includes(code)) {
        this.startFromTitle();
      }
      return;
    }

    if (this.mode === 'PREAMBLE') {
      if (['Space', 'Enter', 'KeyZ'].includes(code)) {
        this.advancePreamble();
      }
      return;
    }

    if (this.mode === 'ACT_CARD') {
      if (['Space', 'Enter', 'KeyZ'].includes(code)) {
        this.dismissActCard();
      }
      return;
    }

    if (['Space', 'Enter', 'KeyZ'].includes(code)) {
      this.pressA();
      return;
    }

    if (code === 'KeyR' && this.mode === 'OVERWORLD') {
      this.runMode = !this.runMode;
      if (this._syncSettingsUI) this._syncSettingsUI();
      audio.blip();
      return;
    }

    if (['Escape', 'KeyX'].includes(code) || (['ShiftLeft', 'ShiftRight'].includes(code) && this.mode !== 'OVERWORLD')) {
      this.pressB();
      return;
    }

    if (this.mode === 'MENU' || this.mode === 'BATTLE' || this.mode === 'ELEVATOR') {
      if (code === 'ArrowUp' || code === 'KeyW') this.handleMenuDirection('up');
      if (code === 'ArrowDown' || code === 'KeyS') this.handleMenuDirection('down');
      if (code === 'ArrowLeft' || code === 'KeyA') this.handleMenuDirection('left');
      if (code === 'ArrowRight' || code === 'KeyD') this.handleMenuDirection('right');
    }
  }

  startFromTitle() {
    if (!this.assetsReady) return;
    audio.confirm();
    const saved = platform.loadGame();
    if (this.hasSave && this.titleCursor === 1 && saved && saved.hero) {
      this.applySaveData(saved);
      this.mode = 'OVERWORLD';
      platform.track('continue_game', {
        scene: this.scene,
        rank_level: (this.state.hero?.rankIndex || 0) + 1,
        xp: this.state.hero?.xp || 0,
      });
      if (this.scene === 'LOBBY') {
        const name = this.state.hero.name;
        const welcomeText = this.state.flags.brendaDefeated
          ? `Welcome back, ${name}! Use the Elevator to explore.`
          : this.state.flags.hasBadge
            ? `Welcome back, ${name}! Your ACCESS BADGE is active—head through the turnstiles for Orientation.`
            : `Welcome back, ${name}! Check in with Clara at the Reception Desk for your ACCESS BADGE, or explore the lobby and chat with coworkers to learn about OmniSynergy.`;
        this.startDialog([{ speaker: 'DAY 1: OMNISYNERGY HQ', text: welcomeText }]);
      }
      return;
    }
    platform.clearSave();
    this.hasSave = false;
    this.state = this.createInitialState();
    this.pendingName = 'Dean';
    if (this.nameInput) this.nameInput.value = 'Dean';
    this.mode = 'NAME_ENTRY';
    platform.track('new_game_start');
  }

  confirmNameEntry() {
    audio.confirm();
    const raw = this.nameInput ? this.nameInput.value : this.pendingName;
    const clean = raw.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 12);
    this.state.hero.name = clean || 'Dean';
    this.preambleIndex = 0;
    this.mode = 'PREAMBLE';
    platform.track('onboarding_step', { step: 'name_confirm' });
  }

  advancePreamble() {
    audio.blip();
    this.preambleIndex++;
    platform.track('onboarding_step', { step: `preamble_${this.preambleIndex}` });
    if (this.preambleIndex >= 3) {
      this.showActCard({
        act: 'ACT I',
        floors: 'FLOORS 1–3',
        title: 'SURVIVAL & ONBOARDING',
        subtitle: 'From unpaid Dreg to Junior Associate. Survive HR Orientation, win over the Bullpen, and prove you belong at OmniSynergy.',
        onDone: () => {
          this.mode = 'OVERWORLD';
          this.startDialog([
            {
              speaker: 'DAY 1: OMNISYNERGY HQ',
              text: `Welcome, ${this.state.hero.name}! Check in with Clara at the Reception Desk for your ACCESS BADGE, or explore the lobby and chat with coworkers to learn about OmniSynergy.`,
            },
          ]);
        },
      });
    }
  }

  showActCard({ act, floors, title, subtitle, onDone }) {
    this.actCard = { act, floors, title, subtitle, onDone };
    this.mode = 'ACT_CARD';
  }

  dismissActCard() {
    audio.confirm();
    platform.track('onboarding_step', { step: 'act_card_done', act: this.actCard?.act || 'ACT I' });
    const done = this.actCard?.onDone;
    this.actCard = null;
    if (typeof done === 'function') {
      done();
    } else {
      this.mode = 'OVERWORLD';
    }
  }

  pressA() {
    if (this.mode === 'TITLE') {
      this.startFromTitle();
      return;
    }
    if (this.mode === 'NAME_ENTRY') {
      this.confirmNameEntry();
      return;
    }
    if (this.mode === 'PREAMBLE') {
      this.advancePreamble();
      return;
    }
    if (this.mode === 'ACT_CARD') {
      this.dismissActCard();
      return;
    }
    if (this.mode === 'DIALOG') {
      const current = this.dialog.queue[this.dialog.index];
      if (!current) return;
      if (this.dialog.charCount < current.text.length) {
        this.dialog.charCount = current.text.length;
        return;
      }
      if (current.choices && current.choices.length > 0) {
        const picked = current.choices[this.dialog.choiceIndex || 0];
        this.mode = 'OVERWORLD';
        this.interactCooldown = 0.28;
        this.dialog.queue = [];
        this.dialog.choiceBoxes = [];
        if (picked && picked.run) picked.run();
        return;
      }
      audio.blip();
      this.dialog.index++;
      this.dialog.charCount = 0;
      this.dialog.choiceIndex = 0;
      this.dialog.choiceBoxes = [];
      if (this.dialog.index >= this.dialog.queue.length) {
        const cb = this.dialog.onComplete;
        this.mode = 'OVERWORLD';
        this.interactCooldown = 0.28;
        this.dialog.queue = [];
        if (cb) cb();
      }
      return;
    }

    if (this.mode === 'OVERWORLD') {
      this.tryInteract();
      return;
    }

    if (this.mode === 'MENU') {
      this.confirmMenu();
      return;
    }

    if (this.mode === 'ELEVATOR') {
      this.confirmElevatorFloor();
      return;
    }

    if (this.mode === 'BATTLE') {
      this.confirmBattle();
      return;
    }

    if (this.mode === 'VICTORY') {
      audio.confirm();
      this.mode = 'OVERWORLD';
      this.flushAchievementToasts();
      let pushPrompted = false;
      try {
        pushPrompted = localStorage.getItem('cc_push_prompted') === '1';
      } catch {}
      const finalBossId = APP_RELEASE_CONFIG.currentFinalBossId || 'chad';
      if (this.lastDefeatedBossId === finalBossId && platform.isIOS && platform.pushStatus === 'prompt' && !pushPrompted) {
        this.startDialog([
          {
            speaker: 'OMNISYNERGY MEMO',
            text: 'More floors are on the way! Want a quick notification when new floors launch?',
            choices: [
              {
                label: 'NOTIFY ME',
                run: () => platform.requestPushNotifications(),
              },
              {
                label: 'NO THANKS',
                run: () => {
                  try {
                    localStorage.setItem('cc_push_prompted', '1');
                  } catch {}
                  audio.blip();
                },
              },
            ],
          },
        ]);
      }
    }
  }

  closeTopModal() {
    for (const id of ['achievements-overlay', 'objectives-overlay', 'charity-overlay', 'whatsnew-overlay', 'settings-overlay']) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        el.classList.add('hidden');
        if (id === 'settings-overlay') {
          document.getElementById('btn-settings-pill')?.setAttribute('aria-expanded', 'false');
        }
        return true;
      }
    }
    return false;
  }

  pressB() {
    if (this.closeTopModal()) {
      audio.blip();
      return;
    }
    if (this.mode === 'DIALOG') {
      const current = this.dialog.queue[this.dialog.index];
      if (current?.choices && current.choices.length > 0 && this.dialog.charCount >= current.text.length) {
        this.dialog.choiceIndex = current.choices.length - 1;
      }
      this.pressA();
      return;
    }
    if (this.mode === 'OVERWORLD') {
      this.openMenu();
      return;
    }
    if (this.mode === 'ELEVATOR') {
      audio.cancel();
      this.mode = 'OVERWORLD';
      return;
    }
    if (this.mode === 'MENU') {
      audio.cancel();
      if (this.menu.bagQtyPrompt) {
        this.menu.bagQtyPrompt = null;
      } else if (this.menu.submode !== 'MAIN') {
        this.menu.submode = 'MAIN';
      } else {
        this.closeMenu();
      }
      return;
    }
    if (this.mode === 'BATTLE' && this.battle) {
      if (this.battle.phase === 'BAG_MENU' && this.battle.bagQtyPrompt) {
        audio.cancel();
        this.battle.bagQtyPrompt = null;
      } else if (
        this.battle.phase === 'FIGHT_MENU' ||
        this.battle.phase === 'BAG_MENU' ||
        this.battle.phase === 'POLICY_MENU' ||
        this.battle.phase === 'EXCUSE_MENU'
      ) {
        audio.cancel();
        this.battle.phase = 'ACTION_MENU';
        this.battle.message = `What will ${this.state.hero.name.toUpperCase()} do?`;
      }
    }
  }


  startDialog(lines, onComplete = null) {
    this.mode = 'DIALOG';
    this.clickTarget = null;
    this.state.hero.isMoving = false;
    this.dialog = {
      queue: lines,
      index: 0,
      charCount: 0,
      choiceIndex: 0,
      choiceBoxes: [],
      onComplete,
    };
  }

  // ==========================================================================
  // OVERWORLD INTERACTIONS & SITTING
  // ==========================================================================

  getNearbyActions() {
    const hero = this.state.hero;
    const actions = [];

    // 1. Closest NPC within interaction radius
    let closestNpc = null;
    let bestDist = 1.75;
    for (const npc of this.getActiveNpcs()) {
      if (npc.id === 'brenda' && this.state.flags.brendaDefeated) continue;
      const d = Math.hypot(hero.gx - npc.gx, hero.gy - npc.gy);
      if (d < bestDist) {
        bestDist = d;
        closestNpc = npc;
      }
    }
    if (closestNpc) {
      const label = closestNpc.name.toUpperCase();
      actions.push({
        id: `npc:${closestNpc.id}`,
        label,
        hint: `[A] ${label}`,
        run: () => this.interactWithNpc(closestNpc),
      });
    }

    if (this.scene === 'ORIENTATION') {
      if (!this.state.flags.brendaDefeated && hero.gx >= 1.8 && hero.gx <= 5.8 && hero.gy <= 5.2) {
        actions.push({
          id: 'orient:brenda',
          label: 'START ORIENTATION',
          hint: '[A] START ORIENTATION',
          run: () => this.interactWithNpc(this.state.brendaNpc),
        });
      }
    }

    const f3Room = this.getF3Room();
    if (f3Room && this.scene !== 'LOBBY') {
      let bestDoor = null;
      let bestDoorDist = Infinity;
      for (const door of f3Room.doors || []) {
        const pad = 0.6;
        if (
          hero.gx >= door.gx - pad &&
          hero.gx <= door.gx + door.gw + pad &&
          hero.gy >= door.gy - pad &&
          hero.gy <= door.gy + door.gd + pad
        ) {
          const cx = Math.max(door.gx, Math.min(door.gx + door.gw, hero.gx));
          const cy = Math.max(door.gy, Math.min(door.gy + door.gd, hero.gy));
          const d = Math.hypot(hero.gx - cx, hero.gy - cy);
          if (d < bestDoorDist) {
            bestDoorDist = d;
            bestDoor = door;
          }
        }
      }
      if (bestDoor) {
        const roomName = (bestDoor.label || F3_ROOMS[bestDoor.targetScene]?.label || bestDoor.targetScene)
          .replace(/[←→]/g, '')
          .trim()
          .toUpperCase();
        actions.push({
          id: `door:${bestDoor.targetScene}`,
          label: roomName,
          hint: `[A] ${roomName}`,
          run: () => {
            audio.confirm();
            this.enterF3Room(bestDoor.targetScene, bestDoor.spawnGx, bestDoor.spawnGy, bestDoor.spawnDir, this.scene);
          },
        });
      }
      let bestZone = null;
      let bestDist = Infinity;
      for (const zone of f3Room.interactables) {
        const pad = zone.pad ?? 0.5;
        if (
          hero.gx >= zone.gx - pad &&
          hero.gx <= zone.gx + zone.gw + pad &&
          hero.gy >= zone.gy - pad &&
          hero.gy <= zone.gy + zone.gd + pad
        ) {
          const cx = Math.max(zone.gx, Math.min(zone.gx + zone.gw, hero.gx));
          const cy = Math.max(zone.gy, Math.min(zone.gy + zone.gd, hero.gy));
          const d = Math.hypot(hero.gx - cx, hero.gy - cy);
          if (d < bestDist) {
            bestDist = d;
            bestZone = zone;
          }
        }
      }
      if (bestZone) {
        const label =
          bestZone.type === 'elevator'
            ? 'ELEVATOR'
            : (bestZone.speaker || bestZone.label || 'INSPECT').toUpperCase();
        actions.push({
          id: `zone:${bestZone.id || label}`,
          label,
          hint: `[A] ${label}`,
          run: () => this.triggerInteractable(bestZone),
        });
      }
      return actions;
    }

    // 2. Lobby / Default Interactable Zones
    const lobbyInteractables = this.getF3Room()?.interactables?.length
      ? this.getF3Room().interactables
      : INTERACTABLES;
    let bestLobbyZone = null;
    let bestLobbyDist = Infinity;
    for (const zone of lobbyInteractables) {
      if (
        hero.gx >= zone.gx - 0.5 &&
        hero.gx <= zone.gx + zone.gw + 0.5 &&
        hero.gy >= zone.gy - 0.5 &&
        hero.gy <= zone.gy + zone.gd + 0.5
      ) {
        const cx = Math.max(zone.gx, Math.min(zone.gx + zone.gw, hero.gx));
        const cy = Math.max(zone.gy, Math.min(zone.gy + zone.gd, hero.gy));
        const d = Math.hypot(hero.gx - cx, hero.gy - cy);
        if (d < bestLobbyDist) {
          bestLobbyDist = d;
          bestLobbyZone = zone;
        }
      }
    }
    if (bestLobbyZone) {
      let label = (bestLobbyZone.speaker || 'INSPECT').toUpperCase();
      if (bestLobbyZone.type === 'elevator') label = 'ELEVATOR';
      else if (bestLobbyZone.type === 'reception') label = this.state.flags.hasBadge ? 'RECEPTION' : 'CHECK IN';
      else if (bestLobbyZone.type === 'espresso') label = 'ESPRESSO';
      else if (bestLobbyZone.type === 'turnstile') label = this.state.flags.turnstileUnlocked ? 'TURNSTILE' : 'SWIPE BADGE';
      actions.push({
        id: `zone:${bestLobbyZone.id || label}`,
        label,
        hint: `[A] ${label}`,
        run: () => this.triggerInteractable(bestLobbyZone),
      });
    }
    return actions;
  }

  syncNearbyActions(actions) {
    const key = actions.map((a) => a.id).join('|');
    if (key !== this.nearbyActionKey) {
      this.nearbyActionKey = key;
      this.nearbyActionOffset = 0;
    }
  }

  cycleNearbyAction() {
    const actions = this.getNearbyActions();
    if (actions.length < 2) return false;
    this.syncNearbyActions(actions);
    this.nearbyActionOffset = (this.nearbyActionOffset + 1) % actions.length;
    platform.track('control_used', { control: 'swap_action', count: actions.length, scene: this.scene });
    audio.blip();
    return true;
  }

  getNearbyAction() {
    const actions = this.getNearbyActions();
    this.syncNearbyActions(actions);
    if (!actions.length) return null;
    return actions[this.nearbyActionOffset % actions.length];
  }

  tryInteract() {
    if (this.interactCooldown > 0) return;
    const action = this.getNearbyAction();
    if (action) action.run();
  }

  interactWithNpc(npc) {
    audio.confirm();
    platform.track('npc_talked', { npc_id: npc.id, scene: this.scene });
    // Face each other in screen space
    const { tw, th } = this.getTileSize();
    const hp = isoToScreen(this.state.hero.gx, this.state.hero.gy, tw, th);
    const np = isoToScreen(npc.gx, npc.gy, tw, th);
    npc.dir = vectorToDir8(hp.x - np.x, hp.y - np.y, npc.dir);
    this.state.hero.dir = vectorToDir8(np.x - hp.x, np.y - hp.y, this.state.hero.dir);

    switch (npc.id) {
      case 'clara':
        this.handleReceptionCheckIn();
        break;

      case 'maya':
        this.state.flags.talkedMaya = true;
        this.awardObjectXp('npc_maya', 4);
        this.startDialog([
          { speaker: 'MAYA', text: 'Hey! Day 1? Rule #1 at OmniSynergy: never admit you don\'t know what "synergy" means.' },
          { speaker: 'MAYA', text: 'If HR Brenda corners you by the elevator, hit her with a "PER MY LAST EMAIL". Works every time.' },
        ]);
        break;

      case 'sam':
        if (!this.state.flags.talkedSam) {
          this.state.flags.talkedSam = true;
          this.state.bag.stress_ball = (this.state.bag.stress_ball || 0) + 1;
          this.awardObjectXp('npc_sam', 4);
          this.startDialog(
            [
              { speaker: 'SAM', text: 'I\'ve been in this waiting lounge since Q2. Take this—you\'ll need it more than me.' },
              { speaker: 'SUPPLIES', text: `${this.state.hero.name} received a STRESS BALL! (+12 Sanity). Check SUPPLIES in the MENU.` },
            ],
            () => audio.itemGet()
          );
        } else {
          this.startDialog([
            { speaker: 'SAM', text: 'Squeeze that STRESS BALL whenever HR Brenda brings up "unpaid overtime".' },
          ]);
        }
        break;

      case 'alex':
        this.handleEspressoBar();
        break;

      case 'pat':
        this.state.flags.talkedPat = true;
        this.awardObjectXp('npc_pat', 4);
        this.startDialog([
          {
          speaker: 'PAT',
          text: platform.isTouch
            ? 'Pro tip: Open your MENU (MENU button) and check SUPPLIES.'
            : 'Pro tip: Open your MENU (Esc / MENU button) and check SUPPLIES.',
        },
          { speaker: 'PAT', text: 'You can use a STRESS BALL or MINI ESPRESSO anytime—or mid-battle against HR!' },
        ]);
        break;

      case 'brenda':
        this.triggerBrendaEncounter();
        break;

      case 'nina':
        if (!this.state.flags.ninaSeltzer) {
          this.state.flags.ninaSeltzer = true;
          this.state.bag.free_seltzer = (this.state.bag.free_seltzer || 0) + 1;
          this.awardObjectXp('npc_nina', 5);
          platform.track('milestone_reached', { milestone: 'nina_seltzer', scene: this.scene });
          this.startDialog(
            [
              { speaker: 'NINA', text: 'Hold on, you look parched! Here—grab a FREE SELTZER (+16 Sanity) from the stash.' },
              { speaker: 'SUPPLIES', text: `${this.state.hero.name} obtained a FREE SELTZER!` },
            ],
            () => audio.itemGet()
          );
        } else {
          this.startDialog([
            { speaker: 'NINA', text: 'Go find Gary—and explore your surroundings! Check corners, desks, and coworkers for extra supplies or loopholes.' },
          ]);
        }
        break;

      case 'gary':
        if (!this.state.flags.garyDefeated) {
          this.startDialog(
            [
              {
                speaker: 'IT GARY',
                text: this.state.flags.unpluggedServer
                  ? 'WHO UNPLUGGED PROD?! My PagerDuty is melting—wait, YOU?!'
                  : '*sighs* Did you submit a Jira ticket to walk down this aisle? No ticket, no bullpen.',
              },
            ],
            () => this.triggerBossEncounter(ENEMY_GARY)
          );
        } else {
          this.startDialog([
            { speaker: 'IT GARY', text: 'Fine, your badge is provisioned for the bullpen. Don\'t unplug anything.' },
          ]);
        }
        break;

      case 'toby':
        if (!this.state.flags.tobyDefeated) {
          this.startDialog(
            [
              { speaker: 'GROWTH TOBY', text: 'Bro! Quick question—did you see my Reply-All deck on Q3 synergy?! Let\'s spar!' },
            ],
            () => this.triggerBossEncounter(ENEMY_TOBY)
          );
        } else {
          this.startDialog([
            { speaker: 'GROWTH TOBY', text: 'Respect, bro. Adding "survived my pitch" to your LinkedIn endorsements.' },
          ]);
        }
        break;

      case 'mort':
        this.state.flags.talkedMort = true;
        this.awardObjectXp('npc_mort', 4);
        this.saveProgress();
        this.startDialog([
          { speaker: 'MORT (MAILROOM)', text: 'Forty years in this building and that copier still screams "PC LOAD LETTER" at me.' },
          { speaker: 'MORT (MAILROOM)', text: 'Keep an eye on Toby in the maze—he\'s holding an extra Stress Ball if you beat his pitch.' },
        ]);
        break;

      case 'chloe':
        this.state.flags.talkedChloe = true;
        this.awardObjectXp('npc_chloe', 5);
        this.saveProgress();
        this.startDialog([
          { speaker: 'CHLOE (UX)', text: 'I asked users to rate our onboarding 1 to 5. Half of them thought it was a phishing test and the other half cried.' },
          { speaker: 'CHLOE (UX)', text: 'Also, IT took my keyboard at the desk behind me—they\'re calling it a "zero-input minimalist workflow."' },
          { speaker: 'CHLOE (UX)', text: 'Honestly, sometimes I think about unplugging that PROD SERVER RACK in the corner just to rattle IT Gary before dealing with him...' },
        ]);
        break;

      case 'kenji':
        this.awardObjectXp('npc_kenji', 4);
        this.startDialog([
          { speaker: 'KENJI (INTERN)', text: 'I\'ve had four green energy drinks since 8 AM and I can hear the Wi-Fi packets!' },
          { speaker: 'KENJI (INTERN)', text: 'Pro tip: POLICY (Handbook Sec. 4B) cuts Chad\'s big AGILE PIVOT hit by 35%!' },
        ]);
        break;

      case 'gus':
        this.startDialog([
          { speaker: 'GUS (PLANT GUY)', text: 'These ficus trees are the only things on 3F with work-life balance, man.' },
        ]);
        break;

      case 'bea': {
        const rank = PROMOTION_RANKS[this.state.hero.rankIndex];
        this.startDialog([
          {
            speaker: 'BEA (3F SCHEDULER)',
            text: this.state.flags.chadDefeated
              ? `Congrats on clearing 3F, ${rank.title}! You've earned that promotion.`
              : this.state.flags.garyDefeated
                ? `Looking sharp, ${rank.title}! Chad's here in the War Room if you're ready to clear 3F.`
                : `Welcome to 3F, ${rank.title}. Clear IT Gary in the main aisle before taking on Manager Chad in the War Room.`,
          },
          {
            speaker: 'BEA (3F SCHEDULER)',
            text: "That fiddle plant looks moist, doesn't it? Gus mists the leaves on that fiddle-leaf plant every morning while muttering about Q4 burnout.",
          },
        ]);
        break;
      }

      case 'chad':
        if (!this.state.flags.chadDefeated) {
          this.startDialog(
            [
              { speaker: 'MANAGER CHAD', text: 'Hey rockstar! Got a sec for a quick 45-minute agile alignment sync?' },
            ],
            () => this.triggerBossEncounter(ENEMY_CHAD)
          );
        } else {
          const rank = PROMOTION_RANKS[this.state.hero.rankIndex];
          this.startDialog([
            { speaker: 'MANAGER CHAD', text: `Whoa, solid bandwidth. Catch you on 4F, ${rank.title}!` },
          ]);
        }
        break;
    }
  }

  awardXp(amount) {
    const hero = this.state.hero;
    if (!hero || amount <= 0) return;
    const nextRank = PROMOTION_RANKS[hero.rankIndex + 1];
    if (!nextRank) {
      hero.xp += amount;
      return;
    }
    if (hero.xp >= nextRank.xpNeeded) {
      const prevExcess = hero.xpExcess || 0;
      const newExcess = prevExcess + amount;
      hero.xpExcess = newExcess;
      hero.floorBonusAtk =
        Math.max(2, hero.floorBonusAtk || 0) +
        (Math.floor(newExcess / 15) - Math.floor(prevExcess / 15));
      return;
    }
    const newXp = hero.xp + amount;
    if (newXp >= nextRank.xpNeeded) {
      const overflow = newXp - nextRank.xpNeeded;
      hero.xp = nextRank.xpNeeded;
      hero.xpExcess = (hero.xpExcess || 0) + overflow;
      hero.floorBonusAtk = Math.max(hero.floorBonusAtk || 0, 2) + Math.floor(hero.xpExcess / 15);
      platform.track('xp_cap_reached', {
        rank_level: (hero.rankIndex || 0) + 1,
        next_rank_level: nextRank.level,
        floor_bonus_atk: hero.floorBonusAtk,
        scene: this.scene,
      });
    } else {
      hero.xp = newXp;
    }
  }

  getObjectXpValue(zone) {
    if (!zone || !zone.id) return 2;
    if (zone.id === 'lobby_success_poster' || zone.id === 'lobby_chart_poster') return 5;
    const highInsightIds = new Set([
      'sprint_board',
      'wall_desk_inspect',
      'mailroom_shredder',
      'printer_inspect',
      'coffee_table_magazines',
      'water_cooler',
    ]);
    if (highInsightIds.has(zone.id)) return 4;
    const mediumInsightIds = new Set([
      'warroom_fiddle_plant',
      'bullpen_fiddle_plant',
      'bullpen_copier',
      'breakroom_vending',
      'mailroom_poster',
      'bullpen_poster',
      'warroom_poster',
      'bullpen_sw_corner_desk',
    ]);
    if (mediumInsightIds.has(zone.id)) return 3;
    const lowFlavorIds = new Set([
      'breakroom_fern',
      'breakroom_table',
      'warroom_palm',
      'bullpen_south_fern',
    ]);
    if (lowFlavorIds.has(zone.id)) return 1;
    return 2;
  }

  awardObjectXp(zoneId, amount = 2) {
    if (!zoneId) return false;
    if (!this.state.flags.inspectedObjects) this.state.flags.inspectedObjects = {};
    if (this.state.flags.inspectedObjects[zoneId]) return false;
    this.state.flags.inspectedObjects[zoneId] = true;
    this.awardXp(amount);
    this.checkAchievements();
    this.saveProgress();
    platform.track('object_inspected', { zone_id: zoneId, scene: this.scene, xp: amount });
    return true;
  }

  triggerInteractable(zone) {
    audio.confirm();
    if (zone.type === 'reception') {
      this.handleReceptionCheckIn();
    } else if (zone.type === 'espresso') {
      this.handleEspressoBar();
    } else if (zone.type === 'elevator') {
      this.openElevatorMenu();
    } else if (zone.type === 'turnstile') {
      if (!this.state.flags.hasBadge) {
        this.startDialog([
          { speaker: 'TURNSTILE', text: 'ACCESS DENIED. Please check in at the Reception Desk for your ACCESS BADGE.' },
        ]);
      } else if (!this.state.flags.turnstileUnlocked) {
        this.state.flags.turnstileUnlocked = true;
        platform.track('milestone_reached', { milestone: 'turnstile_unlocked', scene: this.scene });
        this.turnstileSwipeSide = this.state.hero.gy >= 2.2 ? 'front' : 'back';
        audio.unlockGate();
        platform.saveGame(this.state);
        this.startDialog([
          { speaker: 'TURNSTILE', text: 'RFID Badge accepted! Turnstiles unlocked—walk through.' },
        ]);
      } else {
        this.startDialog([
          { speaker: 'TURNSTILE', text: 'Turnstiles are open—walk through before they re-lock.' },
        ]);
      }
    } else if (zone.type === 'trash_stress_ball') {
      this.handleBreakroomTrash(zone);
    } else if (zone.id === 'server_rack_inspect') {
      this.handleServerRackInspect(zone);
    } else if (zone.type === 'inspect') {
      this.awardObjectXp(zone.id, this.getObjectXpValue(zone));
      const lines = zone.lines.map((t) => ({
        speaker: zone.speaker,
        text: t.replaceAll('{HERO}', this.state.hero.name),
      }));
      this.startDialog(lines);
    }
  }

  handleServerRackInspect(zone) {
    if (this.state.flags.unpluggedServer) {
      this.startDialog([
        { speaker: zone.speaker, text: 'One power cable is dangling loose. The rack fans are humming in frantic emergency mode.' },
      ]);
      return;
    }
    if (this.state.flags.talkedChloe && !this.state.flags.garyDefeated) {
      this.startDialog([
        {
          speaker: zone.speaker,
          text: 'A sticky note on the blinking rack says: "DO NOT UNPLUG — RUNS PAYROLL + SLACK EMOJIS."',
        },
        {
          speaker: zone.speaker,
          text: 'One cable is held together with masking tape and hope. Unplug it to rattle IT Gary?',
          choices: [
            {
              label: 'UNPLUG CABLE',
              run: () => {
                this.state.flags.unpluggedServer = true;
                this.awardObjectXp('server_rack_unplug', 10);
                platform.track('milestone_reached', { milestone: 'server_unplugged', scene: this.scene });
                audio.cancel();
                const gary = (this.state.f3Npcs?.F3_BULLPEN || []).find((n) => n.id === 'gary');
                if (gary) {
                  gary.roam = null;
                  gary.roamTarget = null;
                  gary.walkWaypoints = this.findNpcPath(gary.gx, gary.gy, 2.3, 1.35, gary.id);
                  gary.arriveDir = 'NW';
                  gary.arriveSpriteId = 'gary_scratch';
                }
                this.saveProgress();
                this.startDialog([
                  {
                    speaker: zone.speaker,
                    text: '*CLICK!* Status LEDs blink amber. Somewhere in the south aisle, IT Gary just got 200 PagerDuty alerts!',
                  },
                ]);
              },
            },
            {
              label: 'LEAVE IT ALONE',
              run: () => audio.blip(),
            },
          ],
        },
      ]);
      return;
    }
    this.startDialog(
      zone.lines.map((t) => ({
        speaker: zone.speaker,
        text: t.replaceAll('{HERO}', this.state.hero.name),
      }))
    );
  }

  handleBreakroomTrash(zone) {
    if (!this.state.flags.breakroomTrashBall) {
      this.startDialog([
        {
          speaker: zone.speaker,
          text: 'A tower of unused paper cups stands guard next to a bin labeled "DREAMS & COMPOST".',
        },
        {
          speaker: zone.speaker,
          text: 'Past the shredded Q2 OKRs, an unopened "Q3 Synergy" STRESS BALL sits on top. Pick it up?',
          choices: [
            {
              label: 'PICK UP STRESS BALL',
              run: () => {
                this.state.flags.breakroomTrashBall = true;
                this.state.bag.stress_ball = (this.state.bag.stress_ball || 0) + 1;
                this.awardObjectXp('breakroom_trash_ball', 6);
                platform.track('milestone_reached', { milestone: 'stress_ball_trash', scene: this.scene });
                audio.itemGet();
                this.saveProgress();
                this.startDialog([
                  {
                    speaker: 'SUPPLIES',
                    text: `${this.state.hero.name} picked up a STRESS BALL (+12 Sanity)!`,
                  },
                ]);
              },
            },
            {
              label: 'LEAVE IT',
              run: () => audio.blip(),
            },
          ],
        },
      ]);
      return;
    }
    this.startDialog(
      zone.lines.map((t) => ({
        speaker: zone.speaker,
        text: t.replaceAll('{HERO}', this.state.hero.name),
      }))
    );
  }

  handleReceptionCheckIn() {
    if (!this.state.flags.hasBadge) {
      this.state.flags.hasBadge = true;
      this.state.bag.access_badge = 1;
      this.awardObjectXp('clara_checkin', 4);
      platform.track('milestone_reached', { milestone: 'badge_acquired', scene: this.scene });
      audio.itemGet();
      this.startDialog(
        [
          { speaker: 'CLARA', text: `Welcome to OmniSynergy HQ, ${this.state.hero.name}! We've been expecting our newest... uh, "Dreg".` },
          { speaker: 'CLARA', text: 'Here\'s your RFID ACCESS BADGE. Swipe it at the security turnstiles to the left of the desk.' },
          { speaker: 'SUPPLIES', text: 'Obtained KEY ITEM: ACCESS BADGE! Swipe it at the security turnstiles to unlock them.' },
        ],
        () => {
          platform.saveGame(this.state);
        }
      );
    } else {
      this.startDialog([
        { speaker: 'CLARA', text: 'Your ACCESS BADGE is active! Head through the turnstiles to the left of the desk for Orientation.' },
      ]);
    }
  }

  handleEspressoBar() {
    const count = this.state.bag.mini_espresso || 0;
    if (count < 2) {
      this.state.bag.mini_espresso = count + 1;
      audio.itemGet();
      this.startDialog([
        { speaker: 'ALEX (BARISTA)', text: 'Fresh Synergy Roast coming right up! One MINI ESPRESSO for your Supplies.' },
        { speaker: 'SUPPLIES', text: 'Received MINI ESPRESSO! (+18 Sanity).' },
      ]);
    } else {
      // Refill Sanity directly on the spot!
      const prevHp = this.state.hero.hp;
      this.state.hero.hp = this.state.hero.maxHp;
      audio.heal();
      this.startDialog([
        { speaker: 'ALEX (BARISTA)', text: 'Your Supplies are stocked, so drink this shot right here!' },
        {
          speaker: this.state.hero.name.toUpperCase(),
          text:
            prevHp < this.state.hero.maxHp
              ? `${this.state.hero.name} downs a double espresso! Sanity fully restored!`
              : `${this.state.hero.name} sips an espresso. Pure corporate focus!`,
        },
      ]);
    }
  }

  triggerBrendaEncounter() {
    if (this.state.flags.brendaDefeated) return;
    this.triggerBossEncounter(ENEMY_BRENDA);
  }

  triggerBossEncounter(enemy) {
    this.pendingBossEnemy = enemy;
    this.mode = 'BATTLE_INTRO';
    this.battleIntroTimer = 2.4;
    this.clickTarget = null;
    this.state.hero.isMoving = false;
    audio.battleStart();
  }

  // ==========================================================================
  // OVERWORLD MENU (ID CARD, BAG, SAVE, CONTROLS)
  // ==========================================================================

  openMenu() {
    audio.confirm();
    platform.track('menu_opened', { submode: 'MAIN', scene: this.scene });
    this.mode = 'MENU';
    this.menu.submode = 'MAIN';
    this.menu.cursor = 0;
    this.menu.bagCursor = 0;
    this.menu.bagQtyPrompt = null;
  }

  closeMenu() {
    this.mode = 'OVERWORLD';
  }

  handleMenuDirection(dir) {
    if (this.mode === 'DIALOG') {
      const current = this.dialog.queue[this.dialog.index];
      if (current?.choices && current.choices.length > 0 && this.dialog.charCount >= current.text.length) {
        const len = current.choices.length;
        if (dir === 'up' || dir === 'left') {
          this.dialog.choiceIndex = ((this.dialog.choiceIndex || 0) + len - 1) % len;
          audio.blip();
        } else if (dir === 'down' || dir === 'right') {
          this.dialog.choiceIndex = ((this.dialog.choiceIndex || 0) + 1) % len;
          audio.blip();
        }
      }
      return;
    }
    if (this.mode === 'ELEVATOR') {
      if (dir === 'up') {
        this.elevatorCursor = ((this.elevatorCursor || 0) + 2) % 3;
        audio.blip();
      } else if (dir === 'down') {
        this.elevatorCursor = ((this.elevatorCursor || 0) + 1) % 3;
        audio.blip();
      }
      return;
    }
    if (this.mode === 'MENU') {
      if (this.menu.submode === 'MAIN') {
        if (dir === 'up') {
          this.menu.cursor = (this.menu.cursor + 5) % 6;
          audio.blip();
        } else if (dir === 'down') {
          this.menu.cursor = (this.menu.cursor + 1) % 6;
          audio.blip();
        }
      } else if (this.menu.submode === 'BAG') {
        if (this.menu.bagQtyPrompt) {
          const p = this.menu.bagQtyPrompt;
          if (dir === 'right' || dir === 'up') {
            p.qty = Math.min(p.item.qty, p.qty + 1);
            audio.blip();
          } else if (dir === 'left' || dir === 'down') {
            p.qty = Math.max(1, p.qty - 1);
            audio.blip();
          }
          return;
        }
        const items = this.getBagList();
        if (items.length > 0) {
          if (dir === 'up') {
            this.menu.bagCursor = (this.menu.bagCursor + items.length - 1) % items.length;
            this.menu.bagNotice = null;
            audio.blip();
          } else if (dir === 'down') {
            this.menu.bagCursor = (this.menu.bagCursor + 1) % items.length;
            this.menu.bagNotice = null;
            audio.blip();
          }
        }
      }
    } else if (this.mode === 'BATTLE' && this.battle) {
      const b = this.battle;
      if (b.phase === 'ACTION_MENU') {
        if (dir === 'left' || dir === 'up') {
          b.cursor = (b.cursor + 3) % 4;
          audio.blip();
        } else if (dir === 'right' || dir === 'down') {
          b.cursor = (b.cursor + 1) % 4;
          audio.blip();
        }
      } else if (b.phase === 'FIGHT_MENU') {
        const map = {
          up: b.cursor >= 2 ? b.cursor - 2 : b.cursor,
          down: b.cursor < 2 ? b.cursor + 2 : b.cursor,
          left: b.cursor % 2 === 1 ? b.cursor - 1 : b.cursor,
          right: b.cursor % 2 === 0 ? b.cursor + 1 : b.cursor,
        };
        if (map[dir] !== b.cursor) {
          b.cursor = map[dir];
          b.message = this.getMovePreviewMessage(this.state.moves[b.cursor]);
          audio.blip();
        }
      } else if (b.phase === 'BAG_MENU') {
        if (b.bagQtyPrompt) {
          const p = b.bagQtyPrompt;
          if (dir === 'right' || dir === 'up') {
            p.qty = Math.min(p.item.qty, p.qty + 1);
            audio.blip();
          } else if (dir === 'left' || dir === 'down') {
            p.qty = Math.max(1, p.qty - 1);
            audio.blip();
          }
          return;
        }
        const consumables = this.getBagList().filter((i) => i.type === 'consumable');
        if (consumables.length > 0) {
          if (dir === 'up') {
            b.bagCursor = (b.bagCursor + consumables.length - 1) % consumables.length;
            audio.blip();
          } else if (dir === 'down') {
            b.bagCursor = (b.bagCursor + 1) % consumables.length;
            audio.blip();
          }
          const maxScroll = Math.max(0, consumables.length - 2);
          b.bagScroll = Math.max(0, Math.min(maxScroll, b.bagScroll || 0));
          if (b.bagCursor < b.bagScroll) b.bagScroll = b.bagCursor;
          if (b.bagCursor >= b.bagScroll + 2) b.bagScroll = b.bagCursor - 1;
        }
      }
    }
  }


  getBagList() {
    const list = [];
    for (const [id, qty] of Object.entries(this.state.bag)) {
      if (qty > 0 && ITEMS[id]) {
        list.push({ ...ITEMS[id], qty });
      }
    }
    return list;
  }

  getBagItemUsability(item) {
    if (!item) return { usable: false, tag: '', message: '' };
    if (item.type === 'key') {
      return {
        usable: false,
        tag: 'KEY ITEM',
        message: 'Key item — cannot be used directly.',
      };
    }
    if (item.type === 'consumable' && this.state.hero.hp >= this.state.hero.maxHp) {
      return {
        usable: false,
        tag: 'SANITY FULL',
        message: 'Sanity is already full!',
      };
    }
    return { usable: true, tag: '', message: '' };
  }

  confirmMenu() {
    if (this.menu.submode === 'MAIN') {
      audio.confirm();
      if (this.menu.cursor === 0) {
        this.menu.submode = 'IDCARD';
        platform.track('menu_opened', { submode: 'IDCARD', scene: this.scene });
      } else if (this.menu.cursor === 1) {
        this.menu.submode = 'BAG';
        platform.track('menu_opened', { submode: 'BAG', scene: this.scene });
        this.menu.bagCursor = 0;
        this.menu.bagNotice = null;
      } else if (this.menu.cursor === 2) {
        this.closeMenu();
        this.openObjectivesModal();
      } else if (this.menu.cursor === 3) {
        this.closeMenu();
        this.openAchievementsModal();
      } else if (this.menu.cursor === 4) {
        this.saveProgress();
        audio.itemGet();
        platform.haptic('light');
        this.closeMenu();
        this.startDialog([{ speaker: 'SYSTEM', text: `Progress saved to ${platform.platformName} storage! Copy or enter Save Codes anytime in SETTINGS.` }]);
      } else if (this.menu.cursor === 5) {
        this.menu.submode = 'CONTROLS';
        platform.track('menu_opened', { submode: 'CONTROLS', scene: this.scene });
      }
    } else if (this.menu.submode === 'BAG') {
      if (this.menu.bagQtyPrompt) {
        const { item, qty } = this.menu.bagQtyPrompt;
        this.state.bag[item.id] = Math.max(0, this.state.bag[item.id] - qty);
        this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + item.heal * qty);
        audio.heal();
        this.menu.bagQtyPrompt = null;
        this.menu.bagNotice = null;
        this.menu.bagCursor = 0;
        return;
      }
      const list = this.getBagList();
      const item = list[this.menu.bagCursor];
      if (!item) return;
      const usability = this.getBagItemUsability(item);
      if (!usability.usable) {
        audio.cancel();
        this.menu.bagNotice = { text: usability.message, timer: 1.4 };
        return;
      }
      if (item.qty > 1) {
        audio.blip();
        this.menu.bagNotice = null;
        this.menu.bagQtyPrompt = { item, qty: 1 };
        return;
      }
      this.state.bag[item.id]--;
      const hpBefore = this.state.hero.hp;
      this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + item.heal);
      platform.track('item_economy', { action: 'used', item_id: item.id, in_battle: false, hp_before: hpBefore, hp_after: this.state.hero.hp });
      audio.heal();
      this.menu.bagNotice = null;
      this.menu.bagCursor = 0;
    } else {
      audio.cancel();
      this.menu.submode = 'MAIN';
    }
  }

  // ==========================================================================
  // TURN-BASED BATTLE VS HR BRENDA
  // ==========================================================================

  getRankAttackBonus() {
    const rankIdx = this.state.hero?.rankIndex || 0;
    return rankIdx * 2 + (this.state.hero?.floorBonusAtk || 0);
  }

  getMovePreviewMessage(move) {
    if (!move) return '';
    const effPower = move.power + this.getRankAttackBonus();
    const acc = Math.round((move.accuracy ?? 1) * 100);
    if (move.effect === 'drain' && move.heal) {
      return `${move.name}: -${effPower} Composure · Restores +${move.heal} Sanity · ${acc}% ACC`;
    }
    if (move.effect === 'debuff_def') {
      return `${move.name}: -${effPower} Composure · Lowers enemy defense (+25% dmg) · ${acc}% ACC`;
    }
    return `${move.name}: -${effPower} Composure · ${acc}% ACC`;
  }

  startBattle(enemy = this.pendingBossEnemy || ENEMY_BRENDA) {
    this.pendingBossEnemy = null;
    this.mode = 'BATTLE';
    const bag = this.state.bag || {};
    const suppliesCount = (bag.stress_ball || 0) + (bag.mini_espresso || 0) + (bag.free_seltzer || 0);
    platform.track('battle_started', {
      enemy_id: enemy.id,
      hero_hp: this.state.hero.hp,
      hero_max_hp: this.state.hero.maxHp,
      rank_level: (this.state.hero.rankIndex || 0) + 1,
      floor_bonus_atk: this.state.hero.floorBonusAtk || 0,
      supplies_count: suppliesCount,
    });
    const garyRattled = enemy.id === 'gary' && this.state.flags.unpluggedServer;
    const initialHp = garyRattled ? Math.max(1, enemy.maxHp - 18) : enemy.maxHp;
    const introQuote =
      enemy.id === 'chad'
        ? 'MANAGER CHAD blocks the War Room! "Let\'s take this offline!"'
        : enemy.id === 'gary'
          ? garyRattled
            ? 'IT GARY is panicking over a P0 server outage! (-18 Composure)'
            : 'IT GARY blocks the bullpen aisle! "Show me your Jira ticket!"'
          : enemy.id === 'toby'
            ? 'GROWTH TOBY ambushes you! "Quick 30-second pitch, bro!"'
            : 'HR BRENDA blocks the way! "Time for Orientation!"';
    this.battle = {
      enemy,
      enemyHp: initialHp,
      enemyMaxHp: enemy.maxHp,
      enemyDefMult: 1.0,
      playerDefMult: 1.0,
      phase: 'INTRO_MSG', // INTRO_MSG | ACTION_MENU | FIGHT_MENU | BAG_MENU | POLICY_MENU | EXCUSE_MENU | PLAYER_EXEC | ENEMY_EXEC | WIN_MSG | LOSE_MSG
      cursor: 0,
      bagCursor: 0,
      message: introQuote,
      timer: 0,
      shakeTarget: null, // 'enemy' | 'player'
      shakeTime: 0,
    };
  }

  confirmBattle() {
    const b = this.battle;
    if (!b) return;

    if (b.phase === 'INTRO_MSG') {
      audio.blip();
      b.phase = 'ACTION_MENU';
      b.cursor = 0;
      b.message = `What will ${this.state.hero.name.toUpperCase()} do?`;
      return;
    }

    if (b.phase === 'ACTION_MENU') {
      audio.confirm();
      if (b.cursor === 0) {
        b.phase = 'FIGHT_MENU';
        b.cursor = 0;
        b.message = this.getMovePreviewMessage(this.state.moves[0]);
      } else if (b.cursor === 1) {
        b.phase = 'BAG_MENU';
        b.bagCursor = 0;
      } else if (b.cursor === 2) {
        const pol = b.enemy?.policyAction;
        b.phase = 'POLICY_MENU';
        b.message = `${pol?.title || 'HANDBOOK SEC. 4B'} — Review impact before using.`;
      } else if (b.cursor === 3) {
        b.phase = 'EXCUSE_MENU';
        b.message =
          b.enemy?.canEscape === false
            ? 'EXCUSE SELF — Attempt to step out of the HR review.'
            : 'EXCUSE SELF — Step out of this meeting and return to the floor.';
      }
      return;
    }

    if (b.phase === 'POLICY_MENU') {
      const pol = b.enemy?.policyAction;
      this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + 6);
      b.playerDefMult = 0.65;
      platform.track('battle_policy_used', {
        enemy_id: b.enemy?.id || 'unknown',
        policy_label: pol?.buttonLabel || 'POLICY',
        hero_hp: this.state.hero.hp,
      });
      audio.heal();
      b.phase = 'PLAYER_EXEC';
      b.timer = 1.25;
      b.message = (pol?.useMessage || '{HERO} cites Handbook Sec. 4B! (+6 Sanity, braces vs corporate jargon!)').replaceAll(
        '{HERO}',
        this.state.hero.name
      );
      return;
    }

    if (b.phase === 'EXCUSE_MENU') {
      if (b.enemy?.canEscape !== false) {
        audio.blip();
        b.phase = 'FLEE_MSG';
        b.message = `${this.state.hero.name} stepped out: "Sorry, hard stop for another sync!"`;
        return;
      }
      audio.cancel();
      b.phase = 'INTRO_MSG';
      b.message = 'Can\'t escape! Mandatory Day-1 HR Orientation!';
      return;
    }

    if (b.phase === 'FIGHT_MENU') {
      const move = this.state.moves[b.cursor];
      if (!move || move.pp <= 0) {
        audio.cancel();
        return;
      }
      move.pp--;
      audio.confirm();
      this.executePlayerMove(move);
      return;
    }

    if (b.phase === 'BAG_MENU') {
      if (b.bagQtyPrompt) {
        const { item, qty } = b.bagQtyPrompt;
        const totalHeal = item.heal * qty;
        this.state.bag[item.id] = Math.max(0, this.state.bag[item.id] - qty);
        this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + totalHeal);
        b.bagQtyPrompt = null;
        audio.heal();
        b.phase = 'PLAYER_EXEC';
        b.message = `${this.state.hero.name} used ${qty > 1 ? `${qty}x ` : ''}${item.name}! Restored +${totalHeal} Sanity!`;
        return;
      }
      const consumables = this.getBagList().filter((i) => i.type === 'consumable');
      const item = consumables[b.bagCursor];
      if (!item) {
        audio.cancel();
        return;
      }
      const usability = this.getBagItemUsability(item);
      if (!usability.usable) {
        audio.cancel();
        b.message = `${usability.message} No need to use ${item.name} now.`;
        return;
      }
      if (item.qty > 1) {
        audio.blip();
        b.bagQtyPrompt = { item, qty: 1 };
        return;
      }
      this.state.bag[item.id]--;
      const hpBefore = this.state.hero.hp;
      this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + item.heal);
      platform.track('item_economy', { action: 'used', item_id: item.id, in_battle: true, hp_before: hpBefore, hp_after: this.state.hero.hp });
      audio.heal();
      b.phase = 'PLAYER_EXEC';
      b.timer = 1.15;
      b.message = `${this.state.hero.name} used ${item.name}! Restored +${item.heal} Sanity!`;
      return;
    }

    if (b.phase === 'PLAYER_EXEC') {
      audio.blip();
      this.executeEnemyTurn();
      return;
    }

    if (b.phase === 'ENEMY_EXEC') {
      audio.blip();
      if (this.state.hero.hp <= 0) {
        b.phase = 'LOSE_MSG';
        b.message = `${this.state.hero.name}'s Sanity hit 0! Corporate burnout!`;
      } else {
        b.phase = 'ACTION_MENU';
        b.cursor = 0;
        b.message = `What will ${this.state.hero.name.toUpperCase()} do?`;
      }
      return;
    }

    if (b.phase === 'FLEE_MSG') {
      audio.confirm();
      platform.track('battle_end', {
        enemy_id: b.enemy?.id || 'unknown',
        result: 'escape',
        hp_left: this.state.hero.hp,
        rank_level: (this.state.hero.rankIndex || 0) + 1,
      });
      this.battle = null;
      this.mode = 'OVERWORLD';
      return;
    }

    if (b.phase === 'WIN_MSG') {
      this.finishBattleVictory();
      return;
    }

    if (b.phase === 'LOSE_MSG') {
      audio.confirm();
      platform.track('battle_end', {
        enemy_id: b.enemy?.id || 'unknown',
        result: 'lose',
        hp_left: 0,
        rank_level: (this.state.hero.rankIndex || 0) + 1,
      });
      // Respawn at lobby with full Sanity HP to try again
      this.scene = 'LOBBY';
      this.state.hero.hp = this.state.hero.maxHp;
      this.state.hero.gx = 6.0;
      this.state.hero.gy = 6.5;
      this.state.hero.dir = 'NE';
      this.battle = null;
      this.mode = 'OVERWORLD';
      this.startDialog([
        { speaker: 'ALEX (BARISTA)', text: 'Whoa, you burned out! Have a courtesy espresso—get back in there!' },
      ]);
    }
  }

  executePlayerMove(move) {
    const b = this.battle;
    b.phase = 'PLAYER_EXEC';
    b.timer = 1.25;

    if (Math.random() > move.accuracy) {
      const enemyName = b.enemy?.name || 'HR Brenda';
      platform.track('battle_move_used', { enemy_id: b.enemy?.id || 'unknown', move_name: move.name, missed: true, damage: 0 });
      b.message = `${this.state.hero.name} tried ${move.name}... but ${enemyName} muted the call!`;
      return;
    }

    const dmg = Math.round((move.power + this.getRankAttackBonus() + Math.floor(Math.random() * 4)) * b.enemyDefMult);
    platform.track('battle_move_used', { enemy_id: b.enemy?.id || 'unknown', move_name: move.name, missed: false, damage: dmg });
    b.enemyHp = Math.max(0, b.enemyHp - dmg);
    b.shakeTarget = 'enemy';
    b.shakeTime = 0.35;
    audio.hit();
    platform.haptic('medium');

    if (move.effect === 'debuff_def') {
      b.enemyDefMult = Math.min(1.5, b.enemyDefMult + 0.25);
    } else if (move.effect === 'drain' && move.heal) {
      this.state.hero.hp = Math.min(this.state.hero.maxHp, this.state.hero.hp + move.heal);
    }

    const enemyShort = b.enemy?.shortName || b.enemy?.name || 'Enemy';
    const rawQuip = move.quip.includes('HR composure drops!')
      ? '{HERO} opens a P1 Jira ticket! {ENEMY}\'s composure drops!'
      : move.quip;
    b.message = `${rawQuip.replaceAll('{HERO}', this.state.hero.name).replaceAll('{ENEMY}', enemyShort)} (-${dmg} Composure)`;
  }

  executeEnemyTurn() {
    const b = this.battle;
    const enemy = b.enemy || ENEMY_BRENDA;
    if (b.enemyHp <= 0) {
      b.phase = 'WIN_MSG';
      b.message =
        enemy.id === 'chad'
          ? `MANAGER CHAD is out of buzzwords! "Okay, you're cleared for 4F, ${this.state.hero.name}!"`
          : enemy.id === 'gary'
            ? `IT GARY closes his laptop! "Ticket resolved. Bullpen is yours."`
            : enemy.id === 'toby'
              ? `GROWTH TOBY taps out! "Whoa, elite synergy! Take my Stress Ball!"`
              : `HR BRENDA is speechless! "Fine... welcome aboard, Intern ${this.state.hero.name}!"`;
      audio.promotion();
      return;
    }

    const move = enemy.moves[Math.floor(Math.random() * enemy.moves.length)];
    b.phase = 'ENEMY_EXEC';
    b.timer = 1.25;

    if (Math.random() > move.accuracy) {
      b.message = `${enemy.name} used ${move.name}... but ${this.state.hero.name} zoned out!`;
      return;
    }

    const dmg = Math.max(1, Math.round((move.power + Math.floor(Math.random() * 3)) * (b.playerDefMult || 1)));
    b.playerDefMult = 1.0;
    this.state.hero.hp = Math.max(0, this.state.hero.hp - dmg);
    b.shakeTarget = 'player';
    b.shakeTime = 0.35;
    audio.enemyHit();
    platform.haptic('heavy');
    b.message = `${move.quip} (-${dmg} Sanity)`;
  }

  finishBattleVictory() {
    const enemy = this.battle?.enemy || ENEMY_BRENDA;
    if (enemy.id === 'chad') {
      this.state.flags.chadDefeated = true;
    } else if (enemy.id === 'gary') {
      this.state.flags.garyDefeated = true;
    } else if (enemy.id === 'toby') {
      this.state.flags.tobyDefeated = true;
      this.state.bag.stress_ball = (this.state.bag.stress_ball || 0) + 1;
    } else {
      this.state.flags.brendaDefeated = true;
    }
    this.lastDefeatedBossId = enemy.id;
    this.lastDefeatedBossXp = enemy.xpReward;

    // Check Promotion (only upon clearing a floor boss)
    const prevRankIndex = this.state.hero.rankIndex;
    if (enemy.promotesFloor) {
      const nextRank = PROMOTION_RANKS[this.state.hero.rankIndex + 1];
      if (nextRank && this.state.hero.xp + enemy.xpReward >= nextRank.xpNeeded) {
        this.state.hero.rankIndex++;
        this.state.hero.maxHp += 10;
        this.state.hero.hp = this.state.hero.maxHp;
        this.state.hero.xp = PROMOTION_RANKS[this.state.hero.rankIndex].xpNeeded;
        this.state.hero.floorBonusAtk = 0;
        this.state.hero.xpExcess = 0;
      } else {
        this.awardXp(enemy.xpReward);
      }
    } else {
      this.awardXp(enemy.xpReward);
    }
    this.lastBattlePromoted = this.state.hero.rankIndex > prevRankIndex;
    platform.track('battle_end', {
      enemy_id: enemy.id,
      result: 'win',
      hp_left: this.state.hero.hp,
      floor_bonus_atk: this.state.hero.floorBonusAtk || 0,
      promoted: this.lastBattlePromoted,
      rank_level: (this.state.hero.rankIndex || 0) + 1,
    });
    if (enemy.promotesFloor) {
      platform.track('floor_cleared', {
        enemy_id: enemy.id,
        promoted: this.lastBattlePromoted,
        new_rank_level: (this.state.hero.rankIndex || 0) + 1,
      });
    }

    this.checkAchievements();
    this.saveProgress();
    platform.submitScore(this.state.hero.xp * 10, this.state.hero.rankIndex + 1);
    if (this.lastBattlePromoted) platform.haptic('success');
    if (enemy.id === 'chad') {
      setTimeout(() => platform.requestReview('chad'), 900);
    }

    this.battle = null;
    this.mode = 'VICTORY';
    audio.confirm();
  }

  // ==========================================================================
  // UPDATE LOOP
  // ==========================================================================

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.timeMs = now;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    if (this.interactCooldown > 0) {
      this.interactCooldown = Math.max(0, this.interactCooldown - dt);
    }
    if (this.cornerSlideTimer > 0) {
      this.cornerSlideTimer = Math.max(0, this.cornerSlideTimer - dt);
      if (this.cornerSlideTimer === 0) this.cornerSlideDir = 0;
    }
    if (this.mode === 'DIALOG') {
      const current = this.dialog.queue[this.dialog.index];
      if (current && this.dialog.charCount < current.text.length) {
        this.dialog.charCount = Math.min(current.text.length, this.dialog.charCount + dt * 42);
      }
      return;
    }

    if (this.mode === 'BATTLE_INTRO') {
      this.battleIntroTimer -= dt;
      if (this.battleIntroTimer <= 0) {
        this.startBattle();
      }
      return;
    }

    if (this.mode === 'BATTLE' && this.battle) {
      const b = this.battle;
      if (b.shakeTime > 0) b.shakeTime = Math.max(0, b.shakeTime - dt);
      return;
    }

    if (this.mode === 'MENU' && this.menu.bagNotice) {
      this.menu.bagNotice.timer -= dt;
      if (this.menu.bagNotice.timer <= 0) {
        this.menu.bagNotice = null;
      }
      return;
    }

    if (this.mode !== 'OVERWORLD') return;

    // 8-way Movement in Isometric Space (Keyboard + Touch + Click-to-Move)
    let svx = 0;
    let svy = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touchDirs.has('left')) svx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touchDirs.has('right')) svx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touchDirs.has('up')) svy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touchDirs.has('down')) svy += 1;

    const hero = this.state.hero;
    let dgx = 0;
    let dgy = 0;

    if (svx !== 0 || svy !== 0) {
      this.clickTarget = null;
      this.clickPath = null;
      this.pendingInteract = null;
      const len = Math.hypot(svx, svy);
      svx /= len;
      svy /= len;
      // Convert screen velocity to 2:1 isometric grid velocity
      dgx = svx * 0.5 + svy;
      dgy = svy - svx * 0.5;
    } else if (this.clickPath && this.clickPath.length > 0) {
      const wp = this.clickPath[0];
      const gxDiff = wp.gx - hero.gx;
      const gyDiff = wp.gy - hero.gy;
      const dist = Math.hypot(gxDiff, gyDiff);
      const isLast = this.clickPath.length === 1;
      const reach = isLast ? 0.18 : 0.28;
      if (dist < reach) {
        this.clickPath.shift();
        if (this.clickPath.length === 0) {
          this.clickPath = null;
          this.clickTarget = null;
          if (this.pendingInteract) {
            const p = this.pendingInteract;
            this.pendingInteract = null;
            if (p.kind === 'npc') this.interactWithNpc(p.target);
          }
        }
      } else {
        dgx = gxDiff / dist;
        dgy = gyDiff / dist;
        svx = (dgx - dgy) * 16;
        svy = (dgx + dgy) * 8;
      }
    } else if (this.clickTarget) {
      const gxDiff = this.clickTarget.gx - hero.gx;
      const gyDiff = this.clickTarget.gy - hero.gy;
      const dist = Math.hypot(gxDiff, gyDiff);
      if (dist < 0.2) {
        this.clickTarget = null;
        if (this.pendingInteract) {
          const p = this.pendingInteract;
          this.pendingInteract = null;
          if (p.kind === 'npc') this.interactWithNpc(p.target);
        }
      } else {
        dgx = gxDiff / dist;
        dgy = gyDiff / dist;
        svx = (dgx - dgy) * 16;
        svy = (dgx + dgy) * 8;
      }
    }

    if (dgx !== 0 || dgy !== 0) {
      const gLen = Math.hypot(dgx, dgy);
      dgx /= gLen;
      dgy /= gLen;

      const wantsRun =
        this.runMode ||
        this.keys.has('ShiftLeft') ||
        this.keys.has('ShiftRight') ||
        this.dpadSprint;
      const speed = wantsRun ? 5.6 : 3.2; // grid tiles/sec
      hero.dir = vectorToDir8(svx, svy, hero.dir);
      hero.isMoving = true;
      hero.isRunning = wantsRun;
      hero.walkTick += dt * (wantsRun ? 14 : 11);

      const prevGx = hero.gx;
      const prevGy = hero.gy;
      const nextGx = hero.gx + dgx * speed * dt;
      if (!this.collides(nextGx, hero.gy)) {
        hero.gx = nextGx;
      }
      const nextGy = hero.gy + dgy * speed * dt;
      if (!this.collides(hero.gx, nextGy)) {
        hero.gy = nextGy;
      }

      // Smart Corner-Glide: probe left/right up to 1.7 tiles to steer smoothly around desks & pods
      const movedDist = Math.hypot(hero.gx - prevGx, hero.gy - prevGy);
      if (movedDist < speed * dt * 0.3) {
        const len = Math.hypot(dgx, dgy) || 1;
        const ux = dgx / len;
        const uy = dgy / len;
        const probes = [0.22, 0.45, 0.72, 1.0, 1.35, 1.7];
        const evalSide = (sx, sy) => {
          if (this.collides(hero.gx + sx * 0.16, hero.gy + sy * 0.16)) return Infinity;
          for (const dist of probes) {
            const px = hero.gx + sx * dist;
            const py = hero.gy + sy * dist;
            if (this.collides(px, py)) return Infinity;
            if (!this.collides(px + ux * 0.32, py + uy * 0.32)) {
              return dist;
            }
          }
          return Infinity;
        };
        const leftScore = evalSide(-uy, ux) - (this.cornerSlideDir === -1 && this.cornerSlideTimer > 0 ? 0.25 : 0);
        const rightScore = evalSide(uy, -ux) - (this.cornerSlideDir === 1 && this.cornerSlideTimer > 0 ? 0.25 : 0);
        let chosenSide = 0;
        if (Number.isFinite(leftScore) || Number.isFinite(rightScore)) {
          chosenSide = leftScore <= rightScore ? -1 : 1;
        }
        if (chosenSide !== 0) {
          const sx = chosenSide === -1 ? -uy : uy;
          const sy = chosenSide === -1 ? ux : -ux;
          const slideStep = speed * 0.85 * dt;
          const sgx = hero.gx + sx * slideStep;
          const sgy = hero.gy + sy * slideStep;
          if (!this.collides(sgx, sgy)) {
            hero.gx = sgx;
            hero.gy = sgy;
          } else {
            if (!this.collides(sgx, hero.gy)) hero.gx = sgx;
            if (!this.collides(hero.gx, sgy)) hero.gy = sgy;
          }
          this.cornerSlideDir = chosenSide;
          this.cornerSlideTimer = 0.28;
        }
      }

      if (this.clickPath) {
        const actualMoved = Math.hypot(hero.gx - prevGx, hero.gy - prevGy);
        if (actualMoved < 0.0005) {
          this.clickStuckTimer = (this.clickStuckTimer || 0) + dt;
          if (this.clickStuckTimer > 0.18) {
            const now = performance.now();
            if (now - (this.lastStallTrackAt || 0) > 10000) {
              this.lastStallTrackAt = now;
              platform.track('tap_move_stalled', {
                scene: this.scene,
                gx: Math.round(hero.gx * 2) / 2,
                gy: Math.round(hero.gy * 2) / 2,
              });
            }
            this.clickPath = null;
            this.clickTarget = null;
            this.clickStuckTimer = 0;
          }
        } else {
          this.clickStuckTimer = 0;
        }
      }

      if (this.scene === 'LOBBY' && this.state.flags.turnstileUnlocked) {
        const crossedToBack = this.turnstileSwipeSide === 'front' && hero.gy < 1.4;
        const crossedToFront = this.turnstileSwipeSide === 'back' && hero.gy > 3.0;
        const backedAway =
          (this.turnstileSwipeSide === 'front' && hero.gy > 3.7) ||
          (this.turnstileSwipeSide === 'back' && hero.gy < 0.85) ||
          (!this.turnstileSwipeSide && (hero.gy < 1.4 || hero.gy > 3.0));
        if (crossedToBack || crossedToFront || backedAway) {
          this.state.flags.turnstileUnlocked = false;
          this.turnstileSwipeSide = null;
        }
      }

    } else {
      hero.isMoving = false;
      hero.isRunning = false;
      hero.walkTick = 0;
    }

    this.updateNpcs(dt);

    // Smooth frame-rate independent camera follow
    const camTarget = this.getCameraTarget();
    if (this.camX === undefined || this.camScene !== this.scene) {
      this.camX = camTarget.x;
      this.camY = camTarget.y;
      this.camScene = this.scene;
    } else {
      const lerp = 1 - Math.exp(-8 * dt);
      this.camX += (camTarget.x - this.camX) * lerp;
      this.camY += (camTarget.y - this.camY) * lerp;
    }
  }

  nudgeBlockingNpcs(targetGx, targetGy, dgx, dgy, dt) {
    const step = 2.6 * dt;
    // Try pushing away from hero, then perpendicular sidesteps
    const candidates = [
      [dgx, dgy],
      [-dgy, dgx],
      [dgy, -dgx],
    ];
    for (const npc of this.getActiveNpcs()) {
      if (!npc.solid || ['clara', 'alex'].includes(npc.id)) continue;
      if (npc.id === 'brenda' && this.state.flags.brendaDefeated) continue;
      if (Math.hypot(targetGx - npc.gx, targetGy - npc.gy) < 0.55) {
        for (const [cx, cy] of candidates) {
          const nx = npc.gx + cx * step;
          const ny = npc.gy + cy * step;
          if (!this.collides(nx, ny, npc.id)) {
            npc.gx = nx;
            npc.gy = ny;
            npc.roamTarget = null;
            npc.roamTimer = 2.0;
            npc.pushTimer = 0.15;
            npc.isMoving = true;
            npc.walkTick += dt * 9;
            break;
          }
        }
      }
    }
  }


  findNpcPath(startGx, startGy, goalGx, goalGy, ignoreNpcId = null) {
    const f3 = this.getF3Room();
    const minGx = f3?.minGx ?? 0;
    const minGy = f3?.minGy ?? 0;
    const maxGx = f3?.cols ?? (this.scene === 'ORIENTATION' ? 8 : ISO_COLS);
    const maxGy = f3?.rows ?? (this.scene === 'ORIENTATION' ? 7 : ISO_ROWS);
    const cell = 0.25;
    const cols = Math.ceil((maxGx - minGx) / cell) + 1;
    const rows = Math.ceil((maxGy - minGy) / cell) + 1;
    const toCell = (gx, gy) => [
      Math.max(0, Math.min(cols - 1, Math.round((gx - minGx) / cell))),
      Math.max(0, Math.min(rows - 1, Math.round((gy - minGy) / cell))),
    ];
    const toWorld = (ix, iy) => ({ gx: minGx + ix * cell, gy: minGy + iy * cell });
    const key = (ix, iy) => iy * cols + ix;

    const blocked = new Uint8Array(cols * rows);
    for (let iy = 0; iy < rows; iy++) {
      for (let ix = 0; ix < cols; ix++) {
        const p = toWorld(ix, iy);
        if (this.collides(p.gx, p.gy, ignoreNpcId)) {
          blocked[key(ix, iy)] = 1;
        }
      }
    }

    const [sx, sy] = toCell(startGx, startGy);
    const [gx, gy] = toCell(goalGx, goalGy);
    blocked[key(sx, sy)] = 0;
    blocked[key(gx, gy)] = 0;

    const gScore = new Float32Array(cols * rows).fill(Infinity);
    const parent = new Int32Array(cols * rows).fill(-1);
    const closed = new Uint8Array(cols * rows);
    const startIdx = key(sx, sy);
    const goalIdx = key(gx, gy);
    gScore[startIdx] = 0;

    const open = [{ idx: startIdx, f: Math.hypot(gx - sx, gy - sy) }];
    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
    ];

    let found = false;
    let bestPartialIdx = startIdx;
    let bestPartialDist = Math.hypot(gx - sx, gy - sy);
    while (open.length > 0) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestI].f) bestI = i;
      }
      const cur = open.splice(bestI, 1)[0];
      if (cur.idx === goalIdx) {
        found = true;
        break;
      }
      if (closed[cur.idx]) continue;
      closed[cur.idx] = 1;

      const cx = cur.idx % cols;
      const cy = Math.floor(cur.idx / cols);
      const dGoal = Math.hypot(gx - cx, gy - cy);
      if (dGoal < bestPartialDist) {
        bestPartialDist = dGoal;
        bestPartialIdx = cur.idx;
      }
      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
        const nIdx = key(nx, ny);
        if (blocked[nIdx] || closed[nIdx]) continue;
        if (dx !== 0 && dy !== 0 && (blocked[key(cx + dx, cy)] || blocked[key(cx, cy + dy)])) continue;

        // Slight clearance bias away from walls/desks so path stays centered in aisles
        let clearancePen = 0;
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ax = nx + ox;
          const ay = ny + oy;
          if (ax >= 0 && ax < cols && ay >= 0 && ay < rows && blocked[key(ax, ay)]) {
            clearancePen += 0.25;
          }
        }
        const ng = gScore[cur.idx] + cost + clearancePen;
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng;
          parent[nIdx] = cur.idx;
          open.push({ idx: nIdx, f: ng + Math.hypot(gx - nx, gy - ny) });
        }
      }
    }

    const endIdx = found ? goalIdx : bestPartialIdx;
    if (endIdx === startIdx) return [];

    const rawPts = [];
    let cur = endIdx;
    while (cur !== -1 && cur !== startIdx) {
      rawPts.push(toWorld(cur % cols, Math.floor(cur / cols)));
      cur = parent[cur];
    }
    rawPts.reverse();
    if (found && rawPts.length > 0) rawPts[rawPts.length - 1] = { gx: goalGx, gy: goalGy };

    // String-pull / line-of-sight smoothing for natural diagonal movement
    const hasLOS = (a, b) => {
      const dist = Math.hypot(b.gx - a.gx, b.gy - a.gy);
      const steps = Math.max(2, Math.ceil(dist / 0.14));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (this.collides(a.gx + (b.gx - a.gx) * t, a.gy + (b.gy - a.gy) * t, ignoreNpcId)) {
          return false;
        }
      }
      return true;
    };

    const smoothed = [];
    let anchor = { gx: startGx, gy: startGy };
    let i = 0;
    while (i < rawPts.length) {
      let furthest = i;
      for (let j = rawPts.length - 1; j > i; j--) {
        if (hasLOS(anchor, rawPts[j])) {
          furthest = j;
          break;
        }
      }
      smoothed.push(rawPts[furthest]);
      anchor = rawPts[furthest];
      i = furthest + 1;
    }
    return smoothed;
  }

  updateNpcs(dt) {
    const hero = this.state.hero;
    for (const npc of this.getActiveNpcs()) {
      if (npc.pushTimer > 0) {
        npc.pushTimer = Math.max(0, npc.pushTimer - dt);
        if (npc.pushTimer > 0) {
          npc.isMoving = true;
          continue;
        }
      }
      if (npc.walkWaypoints && npc.walkWaypoints.length > 0) {
        const wp = npc.walkWaypoints[0];
        const dgx = wp.gx - npc.gx;
        const dgy = wp.gy - npc.gy;
        const dist = Math.hypot(dgx, dgy);
        const isLast = npc.walkWaypoints.length === 1;
        const reachDist = isLast ? 0.12 : 0.28;
        if (dist < reachDist) {
          if (isLast) {
            npc.gx = wp.gx;
            npc.gy = wp.gy;
          }
          npc.walkWaypoints.shift();
          if (npc.walkWaypoints.length === 0) {
            npc.walkWaypoints = null;
            npc.isMoving = false;
            npc.walkTick = 0;
            if (npc.arriveDir) npc.dir = npc.arriveDir;
            if (npc.arriveSpriteId) npc.spriteId = npc.arriveSpriteId;
          }
        } else {
          const speed = 2.6;
          const step = speed * dt;
          const ux = dgx / dist;
          const uy = dgy / dist;
          const trySteps = [
            [ux, uy],
            [ux * 0.7 - uy * 0.7, uy * 0.7 + ux * 0.7],
            [ux * 0.7 + uy * 0.7, uy * 0.7 - ux * 0.7],
            [-uy, ux],
            [uy, -ux],
          ];
          let moved = false;
          for (const [cx, cy] of trySteps) {
            const nx = npc.gx + cx * step;
            const ny = npc.gy + cy * step;
            if (!this.collides(nx, ny, npc.id)) {
              npc.gx = nx;
              npc.gy = ny;
              const svx = (cx - cy) * 16;
              const svy = (cx + cy) * 8;
              npc.dir = vectorToDir8(svx, svy, npc.dir);
              npc.isMoving = true;
              npc.walkTick += dt * 9;
              moved = true;
              break;
            }
          }
          if (!moved) {
            npc.isMoving = false;
            npc.walkTick = 0;
          }
        }
        continue;
      }
      if (!npc.roam) {
        npc.isMoving = false;
        npc.walkTick = 0;
        continue;
      }
      if (npc.id === 'brenda' && this.state.flags.brendaDefeated) continue;
      if (Math.hypot(npc.gx - hero.gx, npc.gy - hero.gy) < 1.85) {
        npc.roamTarget = null;
        npc.isMoving = false;
        npc.walkTick = 0;
        continue;
      }

      if (npc.roamTarget) {
        const dgx = npc.roamTarget.gx - npc.gx;
        const dgy = npc.roamTarget.gy - npc.gy;
        const dist = Math.hypot(dgx, dgy);
        if (dist < 0.12) {
          npc.roamTarget = null;
          npc.isMoving = false;
          npc.walkTick = 0;
          npc.roamTimer = 2.0 + Math.random() * 3.0;
        } else {
          const speed = 1.45; // relaxed stroll
          const stepGx = (dgx / dist) * speed * dt;
          const stepGy = (dgy / dist) * speed * dt;
          const nextGx = npc.gx + stepGx;
          const nextGy = npc.gy + stepGy;
          const nearHero = Math.hypot(nextGx - hero.gx, nextGy - hero.gy) < 0.85;
          if (!nearHero && !this.collides(nextGx, nextGy, npc.id)) {
            npc.gx = nextGx;
            npc.gy = nextGy;
            const svx = (stepGx - stepGy) * 16;
            const svy = (stepGx + stepGy) * 8;
            npc.dir = vectorToDir8(svx, svy, npc.dir);
            npc.isMoving = true;
            npc.walkTick += dt * 7;
          } else {
            npc.roamTarget = null;
            npc.isMoving = false;
            npc.walkTick = 0;
            npc.roamTimer = 1.5 + Math.random() * 2.0;
          }
        }
      } else {
        npc.isMoving = false;
        npc.roamTimer -= dt;
        if (npc.roamTimer <= 0) {
          const r = npc.roam;
          npc.roamTarget = {
            gx: r.minGx + Math.random() * (r.maxGx - r.minGx),
            gy: r.minGy + Math.random() * (r.maxGy - r.minGy),
          };
        }
      }
    }
  }

  renderNameEntryScreen(ctx, ui) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;

    ui.fillStyle = '#081025';
    ui.fillRect(0, 0, w, h);

    const bw = Math.min(280, w - 24);
    const bx = Math.round((w - bw) / 2);
    const by = Math.round(h / 2 - 86);
    drawCorporatePanel(ui, bx, by, bw, 172, 'slate');

    ui.fillStyle = '#e6b84c';
    ui.textAlign = 'center';
    ui.font = 'bold 10px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText('NEW HIRE ONBOARDING', w / 2, by + 22);

    // Hero sprite preview
    const heroFrame = this.sprites.getFrame('Hero', 'S', false, 0, false);
    if (heroFrame) {
      ui.save();
      ui.imageSmoothingEnabled = false;
      ui.drawImage(heroFrame, Math.round(w / 2 - 32), by + 22);
      ui.restore();
    }

    ui.fillStyle = '#94a3b8';
    ui.font = '7px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText('TAP OR CLICK BOX TO TYPE NAME (MAX 12)', w / 2, by + 95);

    ui.fillStyle = '#64748b';
    ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText('TAP CONFIRM OR PRESS ENTER', w / 2, by + 158);
  }

  renderPreambleScreen(ctx, ui) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    const heroName = this.state.hero.name;

    const slides = [
      {
        tag: 'DAY 0 · THE OFFER',
        title: '412 APPLICATIONS SENT.',
        body: 'Only one company replied: OMNISYNERGY CORP. You didn\'t even remember applying, yet here you are.',
      },
      {
        tag: 'DAY 1 · THE ROLE',
        title: 'ENTRY-LEVEL SYNERGY DREG',
        body: 'Starting pay: $0/hr + Exposure. Benefits include bottomless espresso and mandatory team-building.',
      },
      {
        tag: 'THE MISSION',
        title: `${heroName.toUpperCase()} VS. THE LADDER`,
        body: `Survive Day-1 HR Orientation, protect your Sanity, and climb all the way to the CEO's corner office.`,
      },
    ];
    const slide = slides[Math.min(this.preambleIndex, slides.length - 1)];

    const bw = Math.min(310, w - 24);
    const bx = Math.round((w - bw) / 2);
    const by = Math.round(h / 2 - 64);
    drawCorporatePanel(ui, bx, by, bw, 128, 'slate');

    ui.textAlign = 'center';
    ui.fillStyle = '#2dd4bf';
    ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText(`${slide.tag}  (${this.preambleIndex + 1}/3)`, w / 2, by + 20);

    ui.fillStyle = '#e6b84c';
    ui.font = 'bold 11px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText(slide.title, w / 2, by + 40);

    ui.textAlign = 'left';
    ui.fillStyle = '#f1f5f9';
    ui.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
    this.drawWrappedText(ui, slide.body, bx + 18, by + 62, bw - 36, 13);

    ui.textAlign = 'center';
    ui.fillStyle = '#94a3b8';
    ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText('TAP OR PRESS ENTER TO CONTINUE', w / 2, by + 114);
  }

  renderActCardScreen(ctx, ui) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    const card = this.actCard || {
      act: 'ACT I',
      floors: 'FLOORS 1–3',
      title: 'SURVIVAL & ONBOARDING',
      subtitle: '',
    };

    const bw = Math.min(316, w - 24);
    const bx = Math.round((w - bw) / 2);
    const by = Math.round(h / 2 - 64);
    drawCorporatePanel(ui, bx, by, bw, 128, 'slate');

    // Top Act badge + floor range
    ui.textAlign = 'center';
    ui.fillStyle = '#2dd4bf';
    ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText(`${card.act}  ·  ${card.floors}`, w / 2, by + 22);

    // Decorative gold divider lines
    ui.fillStyle = '#e6b84c';
    ui.fillRect(bx + 26, by + 29, bw - 52, 1);

    // Act Title
    ui.fillStyle = '#f8fafc';
    ui.font = 'bold 12px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText(card.title, w / 2, by + 48);

    // Subtitle / Act summary
    if (card.subtitle) {
      ui.textAlign = 'left';
      ui.fillStyle = '#cbd5e1';
      ui.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      this.drawWrappedText(ui, card.subtitle, bx + 20, by + 66, bw - 40, 12);
    }

    // Bottom prompt
    ui.textAlign = 'center';
    ui.fillStyle = '#e6b84c';
    ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText('TAP OR PRESS ENTER TO BEGIN', w / 2, by + 114);
  }

  collides(gx, gy, ignoreNpcId = null) {
    const f3Room = this.getF3Room();
    if (this.scene === 'ORIENTATION') {
      const cols = f3Room?.cols ?? 8;
      const rows = f3Room?.rows ?? 7;
      if (gx < 0.45 || gx > cols - 0.45 || gy < 0.45 || gy > rows - 0.45) return true;
      const r = ignoreNpcId ? 0.24 : 0.2;
      for (const c of f3Room?.colliders || ORIENTATION_COLLIDERS) {
        if (gx + r > c.gx && gx - r < c.gx + c.gw && gy + r > c.gy && gy - r < c.gy + c.gd) {
          return true;
        }
      }
      return false;
    }

    if (this.scene === 'LOBBY') {
      const minX = 0.05;
      const minY = 0.05;
      const maxX = (f3Room?.cols ?? 12) - 0.15;
      const maxY = Math.min(11.85, (f3Room?.rows ?? 12) - 0.15);
      if (gx < minX || gx > maxX || gy < minY || gy > maxY) return true;
      const r = ignoreNpcId ? 0.24 : 0.2;
      const baseColliders = f3Room?.colliders || LOBBY_COLLIDERS;
      const activeColliders = this.state.flags.turnstileUnlocked
        ? baseColliders
        : [...baseColliders, ...TURNSTILE_GATE_COLLIDERS];
      for (const c of activeColliders) {
        if (gx + r > c.gx && gx - r < c.gx + c.gw && gy + r > c.gy && gy - r < c.gy + c.gd) {
          return true;
        }
      }
      return false;
    }

    if (f3Room) {
      const roomMinGx = f3Room.minGx ?? 0;
      const roomMinGy = f3Room.minGy ?? 0;
      const inDoor = (f3Room.doors || []).some(
        (d) => gx >= d.gx - 0.15 && gx <= d.gx + d.gw + 0.15 && gy >= d.gy - 0.15 && gy <= d.gy + d.gd + 0.15
      );
      const pad = inDoor ? 0.1 : 0.45;
      if (gx < roomMinGx + pad || gx > f3Room.cols - pad || gy < roomMinGy + pad || gy > f3Room.rows - pad) return true;
      const r = ignoreNpcId ? 0.24 : 0.2;
      for (const c of f3Room.colliders) {
        if (gx + r > c.gx && gx - r < c.gx + c.gw && gy + r > c.gy && gy - r < c.gy + c.gd) {
          return true;
        }
      }
      return false;
    }

    // Clean 16x16 rectangular room bounds matching regenerated lobby_base.png
    if (gx < 0.45 || gx > ISO_COLS - 0.45 || gy < 0.45 || gy > ISO_ROWS - 0.45) {
      return true;
    }

    const r = ignoreNpcId ? 0.24 : 0.2; // hero foot radius in grid units
    const activeColliders = this.state.flags.turnstileUnlocked
      ? LOBBY_COLLIDERS
      : [...LOBBY_COLLIDERS, ...TURNSTILE_GATE_COLLIDERS];

    for (const c of activeColliders) {
      if (
        gx + r > c.gx &&
        gx - r < c.gx + c.gw &&
        gy + r > c.gy &&
        gy - r < c.gy + c.gd
      ) {
        return true;
      }
    }

    return false;
  }

  // ==========================================================================
  // RENDERING
  // ==========================================================================

  getCameraTarget() {
    const worldW = ISO_WORLD_W;
    const worldH = ISO_WORLD_H;
    const zoom = this.getWorldZoom();
    const viewW = this.logicalWidth / zoom;
    const viewH = this.logicalHeight / zoom;
    const hero = this.state.hero;
    const focusGx = hero.gx;
    const focusGy = hero.gy;
    const { tw, th } = this.getTileSize();
    const heroPos = isoToScreenFloat(focusGx, focusGy, tw, th);
    let camX = heroPos.x - viewW / 2;
    let camY = heroPos.y - viewH / 2;

    if (viewW >= worldW) {
      camX = (worldW - viewW) / 2;
    } else {
      camX = Math.max(0, Math.min(worldW - viewW, camX));
    }

    if (viewH >= worldH) {
      camY = (worldH - viewH) / 2;
    } else {
      camY = Math.max(0, Math.min(worldH - viewH, camY));
    }
    return { x: camX, y: camY };
  }

  getCamera() {
    const target = this.getCameraTarget();
    if (this.camX === undefined || this.camScene !== this.scene) {
      this.camX = target.x;
      this.camY = target.y;
      this.camScene = this.scene;
    }
    return { x: Math.round(this.camX), y: Math.round(this.camY) };
  }

  syncOverlays() {
    const desiredTrack =
      this.mode === 'BATTLE' || this.mode === 'BATTLE_INTRO'
        ? 'battle'
        : this.mode === 'TITLE' || this.mode === 'NAME_ENTRY' || this.mode === 'PREAMBLE' || this.mode === 'ACT_CARD'
          ? 'title'
          : 'lobby';
    audio.playTrack(desiredTrack);

    const btnRunPill = document.getElementById('btn-run-pill');
    if (btnRunPill) {
      const showTopRun = this.mode === 'OVERWORLD' && !this.padEnabled;
      btnRunPill.classList.toggle('hidden', !showTopRun);
    }
    const btnMenu = document.getElementById('btn-menu-pill');
    if (btnMenu) {
      const canMenu = this.mode === 'OVERWORLD' || this.mode === 'MENU';
      btnMenu.classList.toggle('hidden', !canMenu);
      btnMenu.disabled = !canMenu;
    }
    if (this.touchOverlay) {
      const showPad = this.padEnabled && this.mode !== 'NAME_ENTRY';
      const wasHidden = this.touchOverlay.classList.contains('hidden');
      this.touchOverlay.classList.toggle('hidden', !showPad);
      if (!showPad) this.touchDirs.clear();
      if (wasHidden === showPad || !this.touchSafe) {
        this.updateTouchSafeInsets();
      }
    }
    if (this.nameEntryOverlay) {
      const showName = this.mode === 'NAME_ENTRY';
      this.nameEntryOverlay.classList.toggle('hidden', !showName);
      if (showName) {
        const rect = this.canvas.getBoundingClientRect();
        const s = rect.height > 0 ? rect.height / LOGICAL_HEIGHT : 1;
        this.nameEntryOverlay.style.top = `${Math.round(rect.height / 2 + 22 * s)}px`;
        const uiScale = Math.max(0.7, Math.min(1.4, s * 0.62));
        this.nameEntryOverlay.style.transform = `translate(-50%, 0) scale(${uiScale.toFixed(3)})`;
      }
    }
  }

  render() {
    this.syncOverlays();
    const ctx = this.ctx;
    ctx.setTransform(this.worldScale || 2, 0, 0, this.worldScale || 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e131b';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    const ui = this.uiCtx;
    ui.setTransform(1, 0, 0, 1, 0, 0);
    ui.clearRect(0, 0, this.uiCanvas.width, this.uiCanvas.height);
    ui.setTransform(this.uiScale, 0, 0, this.uiScale, 0, 0);
    ui.imageSmoothingEnabled = true;

    if (!this.assetsReady) {
      drawCorporatePanel(ui, Math.round(this.logicalWidth / 2 - 96), Math.round(this.logicalHeight / 2 - 20), 192, 40, 'slate');
      ui.fillStyle = '#eef3fb';
      ui.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'center';
      ui.fillText('LOADING OMNISYNERGY HQ...', this.logicalWidth / 2, Math.round(this.logicalHeight / 2 + 3));
      return;
    }

    if (this.mode === 'TITLE') {
      this.renderTitleScreen(ctx, ui);
      return;
    }

    if (this.mode === 'NAME_ENTRY') {
      this.renderNameEntryScreen(ctx, ui);
      return;
    }

    if (this.mode === 'PREAMBLE') {
      this.renderPreambleScreen(ctx, ui);
      return;
    }

    if (this.mode === 'ACT_CARD') {
      this.renderActCardScreen(ctx, ui);
      return;
    }

    if (this.mode === 'BATTLE') {
      this.renderBattleScreen(ctx, ui);
      return;
    }

    // Overworld / Dialog / Menu / Battle Intro / Victory
    this.renderOverworld(ctx, ui);

    if (this.mode === 'BATTLE_INTRO') {
      // Corporate HR Review shutter wipe: 0.35s alert -> 0.9s close to 50%/50% -> 1.15s hold
      const elapsed = Math.max(0, 2.4 - this.battleIntroTimer);
      const progress = Math.max(0, Math.min(1, (elapsed - 0.35) / 0.9));
      const barH = Math.ceil((this.logicalHeight * 0.5) * progress);
      ui.fillStyle = 'rgba(13, 19, 29, 0.96)';
      ui.fillRect(0, 0, this.logicalWidth, barH);
      ui.fillRect(0, this.logicalHeight - barH, this.logicalWidth, barH);
      if (progress > 0.25) {
        const bannerText = this.pendingBossEnemy?.introBanner || 'CORPORATE SHOWDOWN';
        const panelW = Math.max(192, bannerText.length * 7 + 36);
        drawCorporatePanel(ui, Math.round(this.logicalWidth / 2 - panelW / 2), Math.round(this.logicalHeight / 2 - 16), panelW, 32, 'alert');
        ui.fillStyle = '#f8fafc';
        ui.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
        ui.textAlign = 'center';
        ui.fillText(bannerText, this.logicalWidth / 2, Math.round(this.logicalHeight / 2 + 3));
      }
    }

    if (this.mode === 'DIALOG') {
      this.renderDialogBox(ui);
    } else if (this.mode === 'MENU') {
      this.renderMenuOverlay(ui);
    } else if (this.mode === 'ELEVATOR') {
      this.renderElevatorOverlay(ui);
    } else if (this.mode === 'VICTORY') {
      this.renderVictoryOverlay(ui);
    }
  }

  renderTitleScreen(ctx, ui) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;

    ctx.fillStyle = '#081025';
    ctx.fillRect(0, 0, w, h);

    if (this.titleBackdrop) {
      const artSize = Math.min(w * 0.62, h - 78);
      const artX = Math.round((w - artSize) / 2);
      const artY = Math.round(Math.max(2, (h - 78 - artSize) / 2));
      ui.save();
      ui.imageSmoothingEnabled = false;
      ui.drawImage(this.titleBackdrop, artX, artY, artSize, artSize);
      ui.restore();
    }

    if (this.hasSave) {
      drawCorporatePanel(ui, Math.round(w / 2 - 84), h - 76, 168, 48, 'slate');
      ui.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'left';
      ui.fillStyle = this.titleCursor === 0 ? '#e6b84c' : '#cbd5e1';
      ui.fillText('NEW GAME', Math.round(w / 2 - 42), h - 56);
      ui.fillStyle = this.titleCursor === 1 ? '#e6b84c' : '#cbd5e1';
      ui.fillText('CONTINUE', Math.round(w / 2 - 42), h - 40);
      drawMenuCursor(ui, Math.round(w / 2 - 56), h - (this.titleCursor === 0 ? 63 : 47), this.timeMs);
    } else {
      const pulse = 0.65 + 0.35 * Math.sin(this.timeMs / 650);
      drawCorporatePanel(ui, Math.round(w / 2 - 100), h - 62, 200, 32, 'slate');
      ui.fillStyle = `rgba(230, 184, 76, ${pulse.toFixed(2)})`;
      ui.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'center';
      ui.fillText(
        platform.isTouch ? 'TAP TO CLOCK IN' : 'PRESS ENTER OR CLICK TO CLOCK IN',
        w / 2,
        h - 43
      );
    }

    // Subtle optional Dog Shelter pill (centered below menu)
    const pillW = Math.min(220, w - 16);
    const cx = Math.round(w / 2 - pillW / 2);
    const cy = h - 22;
    drawCorporatePanel(ui, cx, cy, pillW, 16, 'slate');
    ui.fillStyle = '#2dd4bf';
    ui.font = 'bold 6.5px "SF Mono", "Menlo", "Consolas", monospace';
    ui.textAlign = 'center';
    ui.fillText('LOVE THIS GAME? SUPPORT A DOG SHELTER', w / 2, cy + 10.5);

    if (this.remoteUpdate) {
      const uw = Math.min(200, w - 20);
      const ux = Math.round(w / 2 - uw / 2);
      const uy = this.safe.top + 2;
      drawCorporatePanel(ui, ux, uy, uw, 16, 'slate');
      ui.fillStyle = '#e6b84c';
      ui.font = 'bold 6.5px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'center';
      ui.fillText(this.remoteUpdate.headline || 'NEW UPDATE AVAILABLE!', w / 2, uy + 10.5);
    }
  }


  renderOverworld(ctx, ui) {
    const cam = this.getCamera();
    const zoom = this.getWorldZoom();
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-cam.x, -cam.y);

    // 1. Static Isometric Backdrop
    const f3Pack = this.isF3Scene() ? this.f3RoomAssets?.[this.scene] : null;
    const bg = f3Pack
      ? f3Pack.backdropCanvas
      : this.scene === 'ORIENTATION'
        ? this.orientationBackdrop
        : this.isF3Scene()
          ? this.f3Backdrops[this.scene]
          : this.backdrop;
    ctx.drawImage(bg, 0, 0);

    const { tw, th } = this.getTileSize();
    const f3Room = this.getF3Room();

    // 2. Click-to-move destination indicator
    if (this.clickTarget) {
      const tp = isoToScreen(this.clickTarget.gx, this.clickTarget.gy, tw, th);
      ctx.strokeStyle = 'rgba(230, 184, 76, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Box-Aware Topological Depth-Sorted Isometric Props + NPCs + Hero
    const renderables = [];
    const hero = this.state.hero;
    const seatKeyMap = {
      couch_top_back: 'sit_couch_top',
      couch_top_front: 'sit_couch_top',
      couch_mid_back: 'sit_couch_mid',
      couch_mid_front: 'sit_couch_mid',
      armchair_l_back: 'sit_armchair_l',
      armchair_l_front: 'sit_armchair_l',
      armchair_r_back: 'sit_armchair_r',
      armchair_r_front: 'sit_armchair_r',
    };
    const fullSeatBox = {
      sit_couch_top: { gx0: 1.8, gy0: 4.85, gx1: 4.8, gy1: 6.25 },
      sit_couch_mid: { gx0: 1.8, gy0: 8.9, gx1: 4.8, gy1: 10.3 },
      sit_armchair_l: { gx0: 11.75, gy0: 8.3, gx1: 12.8, gy1: 9.3 },
      sit_armchair_r: { gx0: 13.85, gy0: 8.3, gx1: 14.9, gy1: 9.3 },
    };

    const drawPiece = (piece) =>
      piece.sw
        ? ctx.drawImage(
            piece.img,
            piece.sx,
            piece.sy,
            piece.sw,
            piece.sh,
            piece.drawX,
            piece.drawY,
            piece.drawW,
            piece.drawH
          )
        : ctx.drawImage(piece.img, piece.drawX, piece.drawY, piece.drawW, piece.drawH);

    const isFloorDecalPiece = (p) => {
      const n = (p.name || '').toLowerCase();
      return n.includes('shredded paper') || n.includes('loose papers');
    };

    if (f3Pack) {
      const groupEligible = [];
      for (const piece of f3Pack.pieces) {
        if (isFloorDecalPiece(piece)) {
          drawPiece(piece);
          continue;
        }
        // Split paper shredder: left ~76% is flat yellow floor tape (always under characters); right ~24% is the 3D shredder
        if (!piece.sw && (piece.name || '').toLowerCase().includes('paper shredder') && piece.drawW > 100 && piece.img?.width >= 160) {
          const splitRatio = 126 / 165;
          const sxSplit = Math.round(piece.img.width * splitRatio);
          const dwSplit = Math.round(piece.drawW * splitRatio);
          ctx.drawImage(piece.img, 0, 0, sxSplit, piece.img.height, piece.drawX, piece.drawY, dwSplit, piece.drawH);
          renderables.push({
            box: piece.box,
            tie: piece.box ? (piece.box.gx0 + piece.box.gx1 + piece.box.gy0 + piece.box.gy1) * 0.5 : 0,
            sortY: piece.sortY,
            draw: () =>
              ctx.drawImage(
                piece.img,
                sxSplit,
                0,
                piece.img.width - sxSplit,
                piece.img.height,
                piece.drawX + dwSplit,
                piece.drawY,
                piece.drawW - dwSplit,
                piece.drawH
              ),
          });
          continue;
        }
        if (!piece.sw && piece.name === 'turnstile gates' && piece.img?.width >= 100 && piece.box) {
          const b = piece.box;
          const bw = b.gx1 - b.gx0;
          const iw = piece.img.width;
          const scaleX = piece.drawW / iw;
          const pillars = [
            { sx: 0, sw: 38, gx0: b.gx0, gx1: b.gx0 + bw * 0.16, sortY: (piece.sortY ?? 226) - 29 },
            { sx: 38, sw: 24, gx0: b.gx0 + bw * 0.42, gx1: b.gx0 + bw * 0.56, sortY: (piece.sortY ?? 226) - 15 },
            { sx: 62, sw: iw - 62, gx0: b.gx0 + bw * 0.78, gx1: b.gx1, sortY: piece.sortY ?? 226 },
          ];
          for (const pl of pillars) {
            const pBox = { gx0: pl.gx0, gy0: b.gy0, gx1: pl.gx1, gy1: b.gy1 };
            const dx = Math.round(piece.drawX + pl.sx * scaleX);
            const dw = Math.round(pl.sw * scaleX);
            renderables.push({
              box: pBox,
              tie: (pBox.gx0 + pBox.gx1 + pBox.gy0 + pBox.gy1) * 0.5,
              sortY: pl.sortY,
              draw: () => ctx.drawImage(piece.img, pl.sx, 0, pl.sw, piece.img.height, dx, piece.drawY, dw, piece.drawH),
            });
          }
          continue;
        }
        const isStaticNonGroup =
          !piece.box ||
          piece.name.startsWith('curb_') ||
          piece.name.startsWith('tile_grid_');
        if (isStaticNonGroup) {
          renderables.push({
            box: piece.box,
            tie: piece.box ? (piece.box.gx0 + piece.box.gx1 + piece.box.gy0 + piece.box.gy1) * 0.5 : 0,
            sortY: piece.sortY,
            draw: () => drawPiece(piece),
          });
        } else {
          groupEligible.push(piece);
        }
      }

      // Group furniture pieces whose boxes overlap so they sort as one clean unit against hero/NPCs
      if (groupEligible.length > 0) {
        const gn = groupEligible.length;
        const parent = Array.from({ length: gn }, (_, i) => i);
        const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
        const boxesOverlap = (a, b) =>
          a.gx0 < b.gx1 - 0.02 && a.gx1 > b.gx0 + 0.02 && a.gy0 < b.gy1 - 0.02 && a.gy1 > b.gy0 + 0.02;
        for (let i = 0; i < gn; i++) {
          for (let j = i + 1; j < gn; j++) {
            const sameGrp = groupEligible[i].groupId && groupEligible[j].groupId && groupEligible[i].groupId === groupEligible[j].groupId;
            if (sameGrp || boxesOverlap(groupEligible[i].box, groupEligible[j].box)) {
              const ri = find(i);
              const rj = find(j);
              if (ri !== rj) parent[rj] = ri;
            }
          }
        }
        const groups = new Map();
        for (let i = 0; i < gn; i++) {
          const r = find(i);
          if (!groups.has(r)) groups.set(r, []);
          groups.get(r).push(groupEligible[i]);
        }
        for (const grp of groups.values()) {
          if (grp.length === 1) {
            const p = grp[0];
            renderables.push({
              box: p.box,
              tie: (p.box.gx0 + p.box.gx1 + p.box.gy0 + p.box.gy1) * 0.5,
              sortY: p.sortY,
              draw: () => drawPiece(p),
            });
          } else {
            grp.sort((a, b) => (a.sortY ?? 0) - (b.sortY ?? 0));
            const unionBox = grp.reduce(
              (u, p) => ({
                gx0: Math.min(u.gx0, p.box.gx0),
                gy0: Math.min(u.gy0, p.box.gy0),
                gx1: Math.max(u.gx1, p.box.gx1),
                gy1: Math.max(u.gy1, p.box.gy1),
              }),
              { gx0: Infinity, gy0: Infinity, gx1: -Infinity, gy1: -Infinity }
            );
            const maxSortY = Math.max(...grp.map((p) => p.sortY ?? 0));
            renderables.push({
              box: unionBox,
              tie: (unionBox.gx0 + unionBox.gx1 + unionBox.gy0 + unionBox.gy1) * 0.5,
              sortY: maxSortY,
              draw: () => {
                for (const p of grp) drawPiece(p);
              },
            });
          }
        }
      }
    }

    for (const prop of this.getActiveProps()) {
      const seatId = seatKeyMap[prop.id];
      if (seatId) {
        // Unoccupied seat: sort as one solid furniture unit so walking characters never clip under parts
        const box = fullSeatBox[seatId];
        const isFront = prop.id.endsWith('_front');
        renderables.push({
          box,
          tie: (box.gx0 + box.gx1 + box.gy0 + box.gy1) * 0.5 + (isFront ? 0.01 : 0),
          draw: () => drawIsoProp(ctx, prop, this.state, this.timeMs),
        });
      } else {
        const gx0 = prop.sortGx ?? prop.gx;
        const gy0 = prop.sortGy ?? prop.gy;
        const gx1 = gx0 + prop.gw;
        const gy1 = gy0 + prop.gd;
        renderables.push({
          box: { gx0, gy0, gx1, gy1 },
          tie: (gx0 + gx1 + gy0 + gy1) * 0.5,
          draw: () => drawIsoProp(ctx, prop, this.state, this.timeMs),
        });
      }
    }

    const deckZ = () => 0;
    const charScale = tw / ISO_TW;

    for (const npc of this.getActiveNpcs()) {
      if (npc.id === 'brenda' && this.state.flags.brendaDefeated) continue;
      const np = isoToScreenFloat(npc.gx, npc.gy, tw, th);
      const zOff = deckZ(npc.gx, npc.gy);
      renderables.push({
        isChar: true,
        box: { gx0: npc.gx - 0.12, gy0: npc.gy - 0.12, gx1: npc.gx + 0.12, gy1: npc.gy + 0.12 },
        tie: npc.gx + npc.gy,
        sortY: np.y,
        draw: () => {
          let spriteId = npc.spriteId;
          let drawDir = npc.dir;
          let idleTick = this.timeMs / 150;
          if (spriteId === 'gary_scratch' && !npc.isMoving) {
            // 4-stage cycle: face rack (NW) -> look around (SE) -> face rack (NW) -> look around (SW)
            // Each stage plays 9 scratch frames (~1.35s) followed by 13 standing-idle ticks (~1.95s)
            const stageDirs = ['NW', 'SE', 'NW', 'SW'];
            const totalTicks = Math.floor(idleTick);
            const stage = Math.floor(totalTicks / 22) % stageDirs.length;
            const phase = totalTicks % 22;
            drawDir = stageDirs[stage];
            if (phase < 9) {
              idleTick = phase;
            } else {
              spriteId = 'gary';
            }
          }
          const frame = this.sprites.getFrame(
            spriteId,
            drawDir,
            Boolean(npc.isMoving),
            npc.walkTick || 0,
            false,
            idleTick
          );
          if (frame) {
            const dw = Math.round(frame.width * charScale);
            const dh = Math.round(frame.height * charScale);
            const footOff = Math.round((frame.height / 2 + 22) * charScale);
            ctx.drawImage(frame, Math.round(np.x - dw / 2), Math.round(np.y - zOff - footOff), dw, dh);
          }
          if (
            this.mode === 'BATTLE_INTRO' &&
            this.pendingBossEnemy?.id === npc.id
          ) {
            drawExclamationBubble(ctx, np.x, np.y - zOff - Math.round(44 * charScale));
          }
        },
      });
    }

    const hp = isoToScreenFloat(hero.gx, hero.gy, tw, th);
    const hz = deckZ(hero.gx, hero.gy);
    renderables.push({
      isChar: true,
      box: { gx0: hero.gx - 0.12, gy0: hero.gy - 0.12, gx1: hero.gx + 0.12, gy1: hero.gy + 0.12 },
      tie: hero.gx + hero.gy,
      sortY: hp.y,
      draw: () => {
        const frame = this.sprites.getFrame(
          'Hero',
          hero.dir,
          hero.isMoving,
          hero.walkTick,
          false,
          0,
          Boolean(hero.isRunning)
        );
        if (frame) {
          const dw = Math.round(frame.width * charScale);
          const dh = Math.round(frame.height * charScale);
          const footOff = Math.round((frame.height / 2 + 22) * charScale);
          ctx.drawImage(frame, Math.round(hp.x - dw / 2), Math.round(hp.y - hz - footOff), dw, dh);
        }
      },
    });

    const useTopoForF3 = f3Pack && f3Pack.pieces.every((p) => Boolean(p.box));
    const ordered =
      f3Pack && !useTopoForF3
        ? renderables.slice().sort((a, b) => (a.sortY ?? 0) - (b.sortY ?? 0))
        : this.topoSortIsometric(renderables);
    for (const r of ordered) {
      r.draw();
    }

    ctx.restore();

    // Floating interaction prompt(s) above hero when near NPC/object (crisp UI layer)
    this.nearbyPromptRect = null;
    this.nearbyActionRects = [];
    this.nearbySwapRect = null;
    let swapBtnLabel = '';
    if (this.mode === 'OVERWORLD') {
      const actions = this.getNearbyActions();
      this.syncNearbyActions(actions);
      if (actions.length > 0) {
        const idx = this.nearbyActionOffset % actions.length;
        const primary = actions[idx];
        const secondary = actions.length > 1 ? actions[(idx + 1) % actions.length] : null;
        const hx = Math.round((hp.x - cam.x) * zoom);
        const hy = Math.round((hp.y - hz - cam.y) * zoom);
        const promptOff = 60 * charScale * zoom;

        // Primary [A] pill (bottom of stack, closest to hero)
        const pLabel = primary.hint;
        ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
        const pW = Math.max(46, Math.ceil(ui.measureText(pLabel).width) + 14);
        const pX = Math.max(4, Math.min(this.logicalWidth - pW - 4, Math.round(hx - pW / 2)));
        const pY = Math.max(this.safe.top + (secondary ? 18 : 2), Math.round(hy - promptOff));
        ui.fillStyle = 'rgba(20, 27, 38, 0.94)';
        ui.fillRect(pX, pY, pW, 13);
        ui.strokeStyle = 'rgba(230, 184, 76, 0.8)';
        ui.lineWidth = 1;
        ui.strokeRect(pX + 0.5, pY + 0.5, pW - 1, 12);
        ui.fillStyle = '#e6b84c';
        ui.textAlign = 'center';
        ui.fillText(pLabel, pX + pW / 2, pY + 9);
        this.nearbyActionRects.push({ x: pX - 4, y: pY - 3, w: pW + 8, h: 19, run: primary.run });
        this.nearbyPromptRect = this.nearbyActionRects[0];

        // Secondary action pill directly above + separate large [⇄] / [⇄ 1/N] swap button
        if (secondary) {
          const sLabel = secondary.label;
          ui.font = 'bold 6.5px "SF Mono", "Menlo", "Consolas", monospace';
          const swapLabel = actions.length > 2 ? `⇄ ${idx + 1}/${actions.length}` : '⇄';
          swapBtnLabel = swapLabel;
          const sTextW = Math.max(36, Math.ceil(ui.measureText(sLabel).width) + 12);
          ui.font = actions.length > 2
            ? 'bold 7.5px "SF Mono", "Menlo", "Consolas", monospace'
            : 'bold 9.5px "SF Mono", "Menlo", "Consolas", monospace';
          const swapW = Math.max(28, Math.ceil(ui.measureText(swapLabel).width) + 14);
          const swapH = 17;
          const swapGap = 6;
          const totalW = sTextW + swapGap + swapW;
          const sX = Math.max(4, Math.min(this.logicalWidth - totalW - 4, Math.round(hx - totalW / 2)));
          const sY = Math.max(this.safe.top + 4, pY - 19);
          // Secondary label pill
          ui.font = 'bold 6.5px "SF Mono", "Menlo", "Consolas", monospace';
          ui.fillStyle = 'rgba(20, 27, 38, 0.88)';
          ui.fillRect(sX, sY + 2, sTextW, 13);
          ui.strokeStyle = 'rgba(148, 163, 184, 0.6)';
          ui.strokeRect(sX + 0.5, sY + 2.5, sTextW - 1, 12);
          ui.fillStyle = '#cbd5e1';
          ui.textAlign = 'center';
          ui.fillText(sLabel, sX + sTextW / 2, sY + 11);
          // Separate large [⇄] swap button
          const swX = sX + sTextW + swapGap;
          ui.fillStyle = 'rgba(15, 36, 40, 0.95)';
          ui.fillRect(swX, sY, swapW, swapH);
          ui.strokeStyle = 'rgba(45, 212, 191, 0.9)';
          ui.strokeRect(swX + 0.5, sY + 0.5, swapW - 1, swapH - 1);
          ui.fillStyle = '#2dd4bf';
          ui.font = actions.length > 2
            ? 'bold 7.5px "SF Mono", "Menlo", "Consolas", monospace'
            : 'bold 9.5px "SF Mono", "Menlo", "Consolas", monospace';
          ui.fillText(swapLabel, swX + swapW / 2, sY + 12);
          this.nearbyActionRects.push({ x: sX - 3, y: sY - 2, w: sTextW + 1, h: 19, run: secondary.run });
          this.nearbySwapRect = { x: swX - 4, y: sY - 6, w: swapW + 10, h: swapH + 12 };
        }
      }
    }
    if (this.touchSwapBtn) {
      const showSwap = this.mode === 'OVERWORLD' && Boolean(swapBtnLabel);
      this.touchSwapBtn.classList.toggle('hidden', !showSwap);
      if (showSwap && this.touchSwapBtn.textContent !== swapBtnLabel) {
        this.touchSwapBtn.textContent = swapBtnLabel;
      }
    }

    // Compact Overworld Top-Left Status Pill (tucked cleanly at top-left so playfield stays open)
    if (this.mode === 'OVERWORLD') {
      const rankIdx = this.state.hero.rankIndex;
      const rank = PROMOTION_RANKS[rankIdx];
      const nextRank = PROMOTION_RANKS[rankIdx + 1];
      const sx = this.safe.left;
      const sy = this.safe.top + 2;
      drawCorporatePanel(ui, sx, sy, 196, 38, 'slate');
      ui.fillStyle = '#eef3fb';
      ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'left';
      ui.fillText(`${this.state.hero.name.toUpperCase()} · ${rank.title.toUpperCase()} (T${rank.level})`, sx + 7, sy + 10);
      ui.fillStyle = '#94a3b8';
      ui.fillText('SANITY', sx + 7, sy + 20);
      drawStatusMeter(ui, sx + 38, sy + 15, 68, hero.hp, hero.maxHp);
      ui.fillStyle = '#cbd5e1';
      ui.fillText(`${hero.hp}/${hero.maxHp}`, sx + 110, sy + 20);

      // Compact XP bar showing current tier (left), bar, next tier & XP count (right)
      ui.fillStyle = '#94a3b8';
      ui.fillText(`T${rank.level}`, sx + 7, sy + 32);
      if (nextRank) {
        const tierMin = rank.xpNeeded || 0;
        const tierSpan = Math.max(1, nextRank.xpNeeded - tierMin);
        const xpInto = Math.max(0, Math.min(tierSpan, hero.xp - tierMin));
        const isXpCapped = hero.xp >= nextRank.xpNeeded;
        const floorAtk = hero.floorBonusAtk || 0;
        drawStatusMeter(ui, sx + 38, sy + 27, 68, xpInto, tierSpan, '#e6b84c');
        ui.fillStyle = isXpCapped ? '#2dd4bf' : '#e6b84c';
        ui.fillText(
          isXpCapped ? `T${nextRank.level} · MAX (+${floorAtk} ATK)` : `T${nextRank.level} · ${hero.xp}/${nextRank.xpNeeded}`,
          sx + 110,
          sy + 32
        );
      } else {
        drawStatusMeter(ui, sx + 38, sy + 27, 68, 1, 1, '#e6b84c');
        ui.fillStyle = '#e6b84c';
        ui.fillText(`MAX · ${hero.xp} XP`, sx + 110, sy + 32);
      }

      if (this.showGoalEnabled) {
        // Compact tappable Objective pill right below Status Card
        const obj = this.getObjectiveData();
        const oy = sy + 41;
        const ow = Math.min(182, this.logicalWidth - sx - 12);
        drawCorporatePanel(ui, sx, oy, ow, 16, 'slate');
        ui.fillStyle = '#e6b84c';
        ui.font = 'bold 6.5px "SF Mono", "Menlo", "Consolas", monospace';
        ui.textAlign = 'left';
        ui.fillText(obj.shortLine, sx + 7, oy + 10.5);
        ui.fillStyle = '#2dd4bf';
        ui.textAlign = 'right';
        ui.fillText('[?]', sx + ow - 6, oy + 10.5);
      }
    }
  }

  topoSortIsometric(items) {
    const n = items.length;
    const adj = Array.from({ length: n }, () => []);
    const inDeg = new Int32Array(n);
    const eps = 0.03;

    for (let i = 0; i < n; i++) {
      const a = items[i].box;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        let aBehindB = false;
        if (!items[i].isChar && !items[j].isChar && typeof items[i].sortY === 'number' && typeof items[j].sortY === 'number') {
          aBehindB = items[i].sortY < items[j].sortY;
        } else {
          const b = items[j].box;
          aBehindB =
            (a.gx1 <= b.gx0 + eps && a.gy0 < b.gy1 - eps) ||
            (a.gy1 <= b.gy0 + eps && a.gx0 < b.gx1 - eps);
        }
        if (aBehindB) {
          adj[i].push(j);
          inDeg[j]++;
        }
      }
    }

    const done = new Uint8Array(n);
    const out = [];
    const getKey = (it) => (typeof it.sortY === 'number' ? it.sortY : it.tie);
    for (let step = 0; step < n; step++) {
      let best = -1;
      for (let i = 0; i < n; i++) {
        if (!done[i] && inDeg[i] === 0) {
          if (best === -1 || getKey(items[i]) < getKey(items[best])) {
            best = i;
          }
        }
      }
      if (best === -1) {
        // Cycle fallback: pick remaining item with smallest key
        for (let i = 0; i < n; i++) {
          if (!done[i] && (best === -1 || getKey(items[i]) < getKey(items[best]))) {
            best = i;
          }
        }
      }
      done[best] = 1;
      out.push(items[best]);
      for (const nxt of adj[best]) {
        inDeg[nxt]--;
      }
    }
    return out;
  }

  getNearbyHint() {
    return this.getNearbyAction()?.hint || null;
  }

  renderDialogBox(ctx) {
    const current = this.dialog.queue[this.dialog.index];
    if (!current) return;

    const dock = this.getBottomDockBounds();
    const boxW = Math.min(dock.width, 380);
    const boxX = Math.round(dock.left + (dock.width - boxW) / 2);

    ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
    const fullLines = this.getWrappedLines(ctx, current.text, boxW - 22);
    const showChoices = Boolean(
      current.choices && current.choices.length > 0 && this.dialog.charCount >= current.text.length
    );
    const choiceH = showChoices ? current.choices.length * 14 + 4 : 0;
    const boxH = Math.max(56, 28 + fullLines.length * 11 + 8 + choiceH);
    const boxY = this.logicalHeight - dock.bottom - boxH;
    drawCorporatePanel(ctx, boxX, boxY, boxW, boxH, 'slate');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e6b84c';
    ctx.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    ctx.fillText(current.speaker, boxX + 10, boxY + 15);

    const visibleText = current.text.slice(0, Math.floor(this.dialog.charCount));
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
    this.drawWrappedText(ctx, visibleText, boxX + 10, boxY + 28, boxW - 22, 11);

    if (showChoices) {
      const startY = boxY + 28 + fullLines.length * 11 + 6;
      const boxes = [];
      ctx.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
      current.choices.forEach((ch, idx) => {
        const cy = startY + idx * 14;
        const selected = (this.dialog.choiceIndex || 0) === idx;
        if (selected) {
          drawMenuCursor(ctx, boxX + 14, cy - 6, this.timeMs);
        }
        ctx.fillStyle = selected ? '#e6b84c' : '#cbd5e1';
        ctx.fillText(ch.label, boxX + 24, cy);
        boxes.push({ x: boxX + 10, y: cy - 10, w: boxW - 20, h: 14, idx });
      });
      this.dialog.choiceBoxes = boxes;
    } else if (this.dialog.charCount >= current.text.length && Math.floor(this.timeMs / 350) % 2 === 0) {
      ctx.fillStyle = '#2dd4bf';
      ctx.fillText('▼', boxX + boxW - 18, boxY + boxH - 8);
    }
  }

  renderMenuOverlay(ctx) {
    const w = this.logicalWidth;
    if (this.menu.submode === 'MAIN') {
      const mw = 142;
      const mx = w - mw - this.safe.right;
      const my = Math.max(36, this.safe.top + 28);
      drawCorporatePanel(ctx, mx, my, mw, 136, 'slate');
      const items = ['BADGE & RANK', 'SUPPLIES', 'OBJECTIVES', 'ACHIEVEMENTS', 'CLOCK SAVE', 'CONTROLS'];
      ctx.font = 'bold 8.5px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.textAlign = 'left';
      items.forEach((label, i) => {
        const iy = my + 21 + i * 20;
        ctx.fillStyle = i === this.menu.cursor ? '#e6b84c' : '#e2e8f0';
        ctx.fillText(label, mx + 24, iy);
        if (i === this.menu.cursor) {
          drawMenuCursor(ctx, mx + 12, iy - 7, this.timeMs);
        }
      });
    } else if (this.menu.submode === 'IDCARD') {
      const rankIdx = this.state.hero.rankIndex;
      const rank = PROMOTION_RANKS[rankIdx];
      const nextRank = PROMOTION_RANKS[rankIdx + 1];
      const atkBonus = this.getRankAttackBonus();
      const bw = Math.min(264, w - 20);
      const bx = Math.round((w - bw) / 2);
      drawCorporatePanel(ctx, bx, 32, bw, 162, 'slate');
      ctx.fillStyle = '#e6b84c';
      ctx.textAlign = 'left';
      ctx.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText('OMNISYNERGY EMPLOYEE CREDENTIAL', bx + 12, 50);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText(`NAME:   ${this.state.hero.name.toUpperCase()}`, bx + 12, 70);
      ctx.fillText(`RANK:   ${rank.title.toUpperCase()} (T${rank.level})`, bx + 12, 84);
      ctx.fillStyle = '#2dd4bf';
      ctx.fillText(`NEXT:   ${nextRank ? `${nextRank.title.toUpperCase()} (T${nextRank.level})` : 'MAX RANK'}`, bx + 12, 98);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillText(`COMP:   ${rank.salary}`, bx + 12, 112);
      ctx.fillText(`SANITY: ${this.state.hero.hp} / ${this.state.hero.maxHp}   ATK: +${atkBonus}`, bx + 12, 126);
      if (nextRank) {
        const tierMin = rank.xpNeeded || 0;
        const tierSpan = Math.max(1, nextRank.xpNeeded - tierMin);
        const xpInto = Math.max(0, Math.min(tierSpan, this.state.hero.xp - tierMin));
        const isXpCapped = this.state.hero.xp >= nextRank.xpNeeded;
        const floorAtk = this.state.hero.floorBonusAtk || 0;
        ctx.fillText(`XP:     T${rank.level}`, bx + 12, 140);
        drawStatusMeter(ctx, bx + 68, 134, bw - 178, xpInto, tierSpan, '#e6b84c');
        ctx.fillStyle = isXpCapped ? '#2dd4bf' : '#e6b84c';
        ctx.fillText(
          isXpCapped ? `T${nextRank.level} (MAX · +${floorAtk} ATK)` : `T${nextRank.level} (${this.state.hero.xp}/${nextRank.xpNeeded})`,
          bx + bw - 104,
          140
        );
        ctx.fillStyle = '#f1f5f9';
      } else {
        ctx.fillText(`XP:     T${rank.level} · ${this.state.hero.xp} (MAX)`, bx + 12, 140);
      }
      ctx.fillText(
        `BADGE:  ${
          this.state.flags.hasBadge
            ? this.state.flags.turnstileUnlocked
              ? 'ACTIVE (TURNSTILES OPEN)'
              : 'ISSUED (SWIPE AT TURNSTILES)'
            : 'NOT ISSUED'
        }`,
        bx + 12,
        156
      );
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('[B] BACK', bx + bw - 56, 180);
    } else if (this.menu.submode === 'BAG') {
      const bw = Math.min(268, w - 20);
      const bx = Math.round((w - bw) / 2);
      drawCorporatePanel(ctx, bx, 30, bw, 146, 'slate');
      ctx.fillStyle = '#e6b84c';
      ctx.textAlign = 'left';
      ctx.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText(`${this.state.hero.name.toUpperCase()}'S SUPPLIES`, bx + 12, 48);

      const list = this.getBagList();
      const sel = list[this.menu.bagCursor];
      const selUsability = this.getBagItemUsability(sel);
      if (list.length === 0) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
        ctx.fillText('No Supplies left.', bx + 12, 72);
      } else {
        ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
        list.forEach((item, idx) => {
          const iy = 68 + idx * 18;
          const isSel = idx === this.menu.bagCursor;
          const u = this.getBagItemUsability(item);
          ctx.save();
          if (!u.usable) ctx.globalAlpha = 0.55;
          drawItemIcon(ctx, item.id, bx + 22, iy - 9);
          ctx.fillStyle = !u.usable ? (isSel ? '#fca5a5' : '#64748b') : (isSel ? '#e6b84c' : '#e2e8f0');
          ctx.fillText(`${item.name} x${item.qty}`, bx + 38, iy);
          if (!u.usable && u.tag) {
            ctx.textAlign = 'right';
            ctx.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
            ctx.fillStyle = isSel ? '#f87171' : '#64748b';
            ctx.fillText(u.tag, bx + bw - 12, iy);
            ctx.textAlign = 'left';
            ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
          }
          ctx.restore();
          if (isSel) {
            drawMenuCursor(ctx, bx + 12, iy - 6, this.timeMs);
          }
        });
        if (this.menu.bagQtyPrompt) {
          const { item, qty } = this.menu.bagQtyPrompt;
          ctx.fillStyle = '#e6b84c';
          ctx.fillText(`USE HOW MANY?  ‹ ${qty} / ${item.qty} ›  (+${item.heal * qty} Sanity)`, bx + 12, 138);
        } else if (this.menu.bagNotice) {
          ctx.fillStyle = '#f87171';
          ctx.fillText(this.menu.bagNotice.text, bx + 12, 138);
        } else if (sel) {
          ctx.fillStyle = '#94a3b8';
          this.drawWrappedText(ctx, sel.desc, bx + 12, 134, bw - 24, 10);
        }
      }
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      if (list.length === 0 || (sel && !selUsability.usable)) {
        ctx.fillStyle = '#64748b';
        ctx.fillText('[A] USE', bx + 12, 165);
        ctx.fillStyle = '#2dd4bf';
        ctx.fillText('[B] BACK', bx + 64, 165);
      } else {
        ctx.fillStyle = '#2dd4bf';
        ctx.fillText('[A] USE   [B] BACK', bx + 12, 165);
      }
    } else if (this.menu.submode === 'CONTROLS') {
      const bw = Math.min(276, w - 20);
      const bx = Math.round((w - bw) / 2);
      const showTapNote = !this.tapToMoveEnabled;
      const bh = platform.isTouch ? (showTapNote ? 142 : 122) : (showTapNote ? 156 : 136);
      drawCorporatePanel(ctx, bx, 32, bw, bh, 'slate');
      ctx.fillStyle = '#e6b84c';
      ctx.textAlign = 'left';
      ctx.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText('CONTROLS', bx + 12, 50);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      if (platform.isTouch) {
        ctx.fillText('MOVE:   D-Pad or Tap Floor', bx + 12, 70);
        ctx.fillText('RUN:    D-Pad Rim / ALWAYS RUN', bx + 12, 86);
        ctx.fillText('ACTION: A Button or Tap Target', bx + 12, 102);
        ctx.fillText('MENU:   B Button or MENU Pill', bx + 12, 118);
      } else {
        ctx.fillText('MOVE:   WASD / Arrows / Click', bx + 12, 70);
        ctx.fillText('RUN:    Hold Shift or R Key', bx + 12, 86);
        ctx.fillText('ACTION: Space / Enter / Z', bx + 12, 102);
        ctx.fillText('MENU:   Esc / X / MENU Pill', bx + 12, 118);
        ctx.fillText('AUDIO:  M Key or SFX Pill', bx + 12, 134);
      }
      if (showTapNote) {
        ctx.fillStyle = '#e6b84c';
        ctx.font = '7px "SF Mono", "Menlo", "Consolas", monospace';
        this.drawWrappedText(
          ctx,
          'Note: Tap to move is off. Turn on in SETTINGS.',
          bx + 12,
          platform.isTouch ? 136 : 150,
          bw - 24,
          10
        );
      }
      ctx.fillStyle = '#94a3b8';
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText('[B] BACK', bx + bw - 56, 32 + bh - 12);
    }
  }

  renderBattleScreen(ctx, ui) {
    const w = this.logicalWidth;
    const h = this.logicalHeight;
    const b = this.battle;
    if (!b) return;

    // 1. Original Corporate Boardroom Skyline Backdrop (not diagonal turf pads)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h - 88);
    wallGrad.addColorStop(0, '#162030');
    wallGrad.addColorStop(1, '#26364d');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h - 88);

    // Panoramic glass skyline window behind the boardroom table
    const winX = 24;
    const winY = 48;
    const winW = w - 48;
    const winH = h - 164;
    ctx.fillStyle = '#0e1724';
    ctx.fillRect(winX - 2, winY - 2, winW + 4, winH + 4);
    const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
    skyGrad.addColorStop(0, '#1e3554');
    skyGrad.addColorStop(1, '#4b7399');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(winX, winY, winW, winH);

    // Distant office towers silhouette
    ctx.fillStyle = 'rgba(14, 22, 36, 0.55)';
    const towers = [
      [34, 42, 26], [66, 62, 22], [96, 36, 30], [134, 54, 24],
      [w - 160, 48, 28], [w - 126, 68, 24], [w - 94, 40, 32],
    ];
    for (const [tx, th, tw] of towers) {
      ctx.fillRect(tx, winY + winH - th, tw, th);
    }
    // Window mullions
    ctx.fillStyle = '#1b2638';
    ctx.fillRect(Math.round(w / 2) - 2, winY, 4, winH);
    ctx.fillRect(Math.round(w * 0.28), winY, 2, winH);
    ctx.fillRect(Math.round(w * 0.72), winY, 2, winH);

    // Boardroom Floor
    ctx.fillStyle = '#242e3d';
    ctx.fillRect(0, h - 122, w, 34);

    // 2. Side-by-Side Characters facing off across the Conference Table
    const px = Math.round(w * 0.24);
    const py = h - 118;
    const ex = Math.round(w * 0.76);
    const ey = h - 118;

    const playerShake = b.shakeTarget === 'player' && b.shakeTime > 0 ? Math.sin(this.timeMs * 0.1) * 4 : 0;
    const deanFrame = this.sprites.getFrame('Hero', 'E', false, 0, false);
    if (deanFrame) {
      ctx.drawImage(deanFrame, Math.round(px - 32 + playerShake), Math.round(py - 32));
    }

    const enemy = b.enemy || ENEMY_BRENDA;
    const enemyShake = b.shakeTarget === 'enemy' && b.shakeTime > 0 ? Math.sin(this.timeMs * 0.1) * 4 : 0;
    const enemyFrame = this.sprites.getFrame(enemy.id, 'W', false, 0, false);
    if (enemyFrame) {
      ctx.drawImage(enemyFrame, Math.round(ex - 32 + enemyShake), Math.round(ey - 32));
    }

    // Sleek Conference Table spanning between them
    const tblX = Math.round(w * 0.16);
    const tblW = Math.round(w * 0.68);
    const tblY = h - 104;
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(tblX, tblY + 8, tblW, 10);
    ctx.fillStyle = '#6e472d';
    ctx.fillRect(tblX - 4, tblY, tblW + 8, 9);
    ctx.fillStyle = '#8c5c3c';
    ctx.fillRect(tblX - 4, tblY, tblW + 8, 2);
    // Laptop & HR binder on table
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(px + 22, tblY - 6, 14, 7);
    ctx.fillStyle = '#b83232';
    ctx.fillRect(ex - 36, tblY - 4, 14, 4);

    // 3. Top Header Versus Bar (shifted below top-right Settings/Menu buttons)
    const sL = this.safe.left;
    const sR = this.safe.right;
    const sT = Math.max(this.safe.top + 6, (this.topControlsBottom || 0) + 6);
    const sB = this.safe.bottom;
    const usableW = w - sL - sR;
    const cardW = Math.min(154, Math.floor((usableW - 40) / 2));
    const rank = PROMOTION_RANKS[this.state.hero.rankIndex];

    // Left: Dean Sanity Card
    drawCorporatePanel(ui, sL, sT, cardW, 38, 'slate');
    ui.fillStyle = '#f8fafc';
    ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    ui.textAlign = 'left';
    ui.fillText(this.state.hero.name.toUpperCase(), sL + 7, sT + 13);
    ui.fillStyle = '#94a3b8';
    ui.fillText(`T${rank.level}`, sL + cardW - 22, sT + 13);
    drawStatusMeter(ui, sL + 7, sT + 18, cardW - 56, this.state.hero.hp, this.state.hero.maxHp);
    ui.fillStyle = '#cbd5e1';
    ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText(`${this.state.hero.hp}/${this.state.hero.maxHp}`, sL + cardW - 44, sT + 23);

    // Center: HR REVIEW Badge
    ui.fillStyle = '#e6b84c';
    ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
    ui.textAlign = 'center';
    ui.fillText('VS', Math.round(sL + usableW / 2), sT + 20);

    // Right: Enemy Composure Card
    const rx = w - cardW - sR;
    drawCorporatePanel(ui, rx, sT, cardW, 38, 'alert');
    ui.fillStyle = '#f8fafc';
    ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    ui.textAlign = 'left';
    ui.fillText(enemy.name, rx + 8, sT + 13);
    const badgeTag =
      enemy.id === 'chad'
        ? 'SCRUM'
        : enemy.id === 'gary'
          ? 'IT'
          : enemy.id === 'toby'
            ? 'GROWTH'
            : 'LEAD';
    ui.fillStyle = '#fca5a5';
    ui.fillText(badgeTag, rx + cardW - 36, sT + 13);
    drawStatusMeter(ui, rx + 8, sT + 18, cardW - 56, b.enemyHp, b.enemyMaxHp, '#f87171');
    ui.fillStyle = '#fecaca';
    ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
    ui.fillText(`${b.enemyHp}/${b.enemyMaxHp}`, rx + cardW - 42, sT + 23);

    // Status Effect Micro-Pills below Hero & Enemy cards (supports stacking & wrapping)
    const drawStatusPills = (pills, anchorX, startY, maxW, alignRight) => {
      if (!pills.length) return;
      ui.font = 'bold 6px "SF Mono", "Menlo", "Consolas", monospace';
      const ph = 11;
      const gapX = 4;
      const gapY = 3;
      const rows = [];
      let curRow = [];
      let curW = 0;
      for (const p of pills) {
        const pw = Math.ceil(ui.measureText(p.label).width) + 9;
        if (curRow.length > 0 && curW + gapX + pw > maxW) {
          rows.push({ items: curRow, w: curW });
          curRow = [{ ...p, pw }];
          curW = pw;
        } else {
          curRow.push({ ...p, pw });
          curW = curRow.length === 1 ? pw : curW + gapX + pw;
        }
      }
      if (curRow.length) rows.push({ items: curRow, w: curW });

      rows.forEach((row, rIdx) => {
        let px = alignRight ? anchorX + maxW - row.w : anchorX;
        const py = startY + rIdx * (ph + gapY);
        for (const p of row.items) {
          ui.fillStyle = p.bg;
          ui.fillRect(Math.round(px), Math.round(py), p.pw, ph);
          ui.strokeStyle = p.border;
          ui.lineWidth = 1;
          ui.strokeRect(Math.round(px) + 0.5, Math.round(py) + 0.5, p.pw - 1, ph - 1);
          ui.fillStyle = p.text;
          ui.textAlign = 'center';
          ui.fillText(p.label, Math.round(px + p.pw / 2), Math.round(py + 8));
          px += p.pw + gapX;
        }
      });
    };

    const heroPills = [];
    if ((b.playerDefMult || 1) < 1) {
      const pct = Math.round((1 - b.playerDefMult) * 100);
      heroPills.push({
        label: `GUARD -${pct}% (1T)`,
        bg: 'rgba(19, 54, 56, 0.9)',
        border: '#2dd4bf',
        text: '#5eead4',
      });
    }
    if ((this.state.hero.floorBonusAtk || 0) > 0) {
      heroPills.push({
        label: `ATK +${this.state.hero.floorBonusAtk}`,
        bg: 'rgba(56, 44, 16, 0.9)',
        border: '#e6b84c',
        text: '#fde68a',
      });
    }
    drawStatusPills(heroPills, sL, sT + 41, cardW, false);

    const enemyPills = [];
    if ((b.enemyDefMult || 1) > 1) {
      const pct = Math.round((b.enemyDefMult - 1) * 100);
      const arrows = pct >= 50 ? '▼▼' : '▼';
      enemyPills.push({
        label: `${arrows} DEF -${pct}%`,
        bg: 'rgba(68, 22, 26, 0.92)',
        border: '#f87171',
        text: '#fca5a5',
      });
    }
    if (enemy.id === 'gary' && this.state.flags.unpluggedServer) {
      enemyPills.push({
        label: 'RATTLED',
        bg: 'rgba(48, 24, 68, 0.92)',
        border: '#c084fc',
        text: '#e9d5ff',
      });
    }
    drawStatusPills(enemyPills, rx, sT + 41, cardW, true);

    // 4. Bottom Corporate Command Dock
    const dock = this.getBottomDockBounds();
    const dockLeft = dock.left;
    const dockW = dock.width;
    const dockY = h - dock.bottom - 46;
    const logY = dockY - 32;
    drawCorporatePanel(ui, dockLeft, logY, dockW, 28, 'slate');
    ui.fillStyle = '#f1f5f9';
    ui.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
    ui.textAlign = 'left';
    this.drawWrappedText(ui, b.message, dockLeft + 9, logY + 12, dockW - 18, 10);

    if (b.phase === 'ACTION_MENU') {
      const policyLabel = enemy.policyAction?.buttonLabel || 'POLICY';
      const acts = ['NEGOTIATE', 'SUPPLIES', policyLabel, 'EXCUSE SELF'];
      const gap = 5;
      const btnW = Math.floor((dockW - gap * 3) / 4);
      acts.forEach((label, i) => {
        const bx = dockLeft + i * (btnW + gap);
        const selected = i === b.cursor;
        drawCorporatePanel(ui, bx, dockY, btnW, 46, selected ? 'light' : 'slate');
        ui.fillStyle = selected ? '#141b24' : '#e2e8f0';
        ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
        ui.textAlign = 'center';
        ui.fillText(label, bx + Math.round(btnW / 2), dockY + 28);
        if (selected) {
          drawMenuCursor(ui, bx + Math.round(btnW / 2) - 3, dockY + 10, this.timeMs);
        }
      });
    } else if (b.phase === 'FIGHT_MENU') {
      const gap = 5;
      const cardColW = Math.floor((dockW - gap) / 2);
      this.state.moves.forEach((m, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const mx = dockLeft + col * (cardColW + gap);
        const my = dockY + row * 24;
        const selected = i === b.cursor;
        drawCorporatePanel(ui, mx, my, cardColW, 22, selected ? 'light' : 'slate');
        ui.textAlign = 'left';
        ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
        ui.fillStyle = m.pp <= 0 ? '#64748b' : selected ? '#141b24' : '#f1f5f9';
        ui.fillText(m.name, mx + 14, my + 13);
        ui.textAlign = 'right';
        ui.fillStyle = selected ? '#2c7a7b' : '#94a3b8';
        ui.fillText(`${m.pp}/${m.ppMax}`, mx + cardColW - 8, my + 13);
        if (selected) {
          drawMenuCursor(ui, mx + 5, my + 8, this.timeMs);
        }
      });
    } else if (b.phase === 'BAG_MENU') {
      drawCorporatePanel(ui, dockLeft, dockY, dockW, 46, 'slate');
      const consumables = this.getBagList().filter((i) => i.type === 'consumable');
      ui.textAlign = 'left';
      ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
      if (b.bagQtyPrompt) {
        const { item, qty } = b.bagQtyPrompt;
        drawItemIcon(ui, item.id, dockLeft + 10, dockY + 11);
        ui.fillStyle = '#e6b84c';
        ui.fillText(`USE ${item.name}:  ${qty} / ${item.qty}  (+${item.heal * qty})`, dockLeft + 28, dockY + 20);
        ui.fillStyle = '#94a3b8';
        ui.font = '7px "SF Mono", "Menlo", "Consolas", monospace';
        ui.fillText(
          platform.isTouch ? 'TAP -/+ TO ADJUST' : '[◀/▶] AMOUNT   [A] USE   [B] BACK',
          dockLeft + 28,
          dockY + 35
        );

        // Explicit tappable [-] [+] [USE] buttons
        const btnW = 30;
        const gap = 4;
        const useX = dockLeft + dockW - 44 - 10;
        const plusX = useX - btnW - gap;
        const minusX = plusX - btnW - gap;
        const drawDockBtn = (bx, bw, label, variant = 'slate') => {
          drawCorporatePanel(ui, bx, dockY + 10, bw, 26, variant);
          ui.fillStyle = variant === 'light' ? '#141b24' : '#f1f5f9';
          ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
          ui.textAlign = 'center';
          ui.fillText(label, bx + Math.round(bw / 2), dockY + 26);
        };
        drawDockBtn(minusX, btnW, '-');
        drawDockBtn(plusX, btnW, '+');
        drawDockBtn(useX, 44, 'USE', 'light');
      } else if (consumables.length === 0) {
        ui.fillStyle = '#cbd5e1';
        ui.fillText('No Supplies left!', dockLeft + 10, dockY + 26);
      } else {
        const visibleRows = 2;
        const maxScroll = Math.max(0, consumables.length - visibleRows);
        b.bagScroll = Math.max(0, Math.min(maxScroll, b.bagScroll || 0));
        if (b.bagCursor < b.bagScroll) b.bagScroll = b.bagCursor;
        if (b.bagCursor >= b.bagScroll + visibleRows) b.bagScroll = b.bagCursor - visibleRows + 1;

        const hasScroll = consumables.length > visibleRows;
        const rightPad = hasScroll ? 22 : 12;
        const slice = consumables.slice(b.bagScroll, b.bagScroll + visibleRows);
        slice.forEach((item, visIdx) => {
          const i = b.bagScroll + visIdx;
          const iy = dockY + 18 + visIdx * 18;
          const isSel = i === b.bagCursor;
          const u = this.getBagItemUsability(item);
          ui.save();
          if (!u.usable) ui.globalAlpha = 0.55;
          drawItemIcon(ui, item.id, dockLeft + 17, iy - 9);
          ui.fillStyle = !u.usable ? (isSel ? '#fca5a5' : '#64748b') : (isSel ? '#e6b84c' : '#e2e8f0');
          ui.fillText(`${item.name} x${item.qty} (+${item.heal} Sanity)`, dockLeft + 33, iy);
          if (!u.usable && u.tag) {
            ui.textAlign = 'right';
            ui.font = 'bold 7px "SF Mono", "Menlo", "Consolas", monospace';
            ui.fillStyle = isSel ? '#f87171' : '#64748b';
            ui.fillText(u.tag, dockLeft + dockW - rightPad, iy);
            ui.textAlign = 'left';
            ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
          }
          ui.restore();
          if (isSel) drawMenuCursor(ui, dockLeft + 7, iy - 6, this.timeMs);
        });

        if (hasScroll) {
          const sx = dockLeft + dockW - 11;
          const trackY = dockY + 14;
          const trackH = 18;
          ui.fillStyle = 'rgba(148, 163, 184, 0.25)';
          ui.fillRect(sx, trackY, 3, trackH);
          const thumbH = Math.max(6, Math.round((visibleRows / consumables.length) * trackH));
          const thumbY = trackY + Math.round((b.bagScroll / maxScroll) * (trackH - thumbH));
          ui.fillStyle = '#e6b84c';
          ui.fillRect(sx, thumbY, 3, thumbH);

          ui.textAlign = 'center';
          ui.font = 'bold 6px "SF Mono", "Menlo", "Consolas", monospace';
          ui.fillStyle = b.bagScroll > 0 ? '#e6b84c' : '#475569';
          ui.fillText('▲', sx + 1.5, dockY + 11);
          ui.fillStyle = b.bagScroll < maxScroll ? '#e6b84c' : '#475569';
          ui.fillText('▼', sx + 1.5, dockY + 41);
        }
      }
    } else if (b.phase === 'POLICY_MENU' || b.phase === 'EXCUSE_MENU') {
      const pol = enemy.policyAction;
      drawCorporatePanel(ui, dockLeft, dockY, dockW, 46, 'slate');
      ui.textAlign = 'left';
      ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
      ui.fillStyle = '#e6b84c';
      ui.fillText(b.phase === 'POLICY_MENU' ? (pol?.title || 'HANDBOOK SEC. 4B') : 'EXCUSE SELF', dockLeft + 10, dockY + 18);
      ui.font = '7px "SF Mono", "Menlo", "Consolas", monospace';
      ui.fillStyle = '#cbd5e1';
      ui.fillText(
        b.phase === 'POLICY_MENU'
          ? (pol?.desc || '+6 Sanity  ·  -35% dmg next hit')
          : enemy.canEscape === false
            ? 'Attempt to leave HR review'
            : 'Step out of this meeting',
        dockLeft + 10,
        dockY + 34
      );

      const useX = dockLeft + dockW - 44 - 10;
      drawCorporatePanel(ui, useX, dockY + 10, 44, 26, 'light');
      ui.fillStyle = '#141b24';
      ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'center';
      ui.fillText('USE', useX + 22, dockY + 26);
    } else {
      drawCorporatePanel(ui, dockLeft, dockY, dockW, 46, 'slate');
      ui.fillStyle = '#94a3b8';
      ui.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
      ui.textAlign = 'center';
      ui.fillText(
        platform.isTouch ? 'TAP TO CONTINUE' : 'PRESS SPACE / ENTER TO CONTINUE',
        Math.round(dockLeft + dockW / 2),
        dockY + 26
      );
    }
  }

  renderVictoryOverlay(ctx) {
    const w = this.logicalWidth;
    const bw = Math.min(280, w - 20);
    const bx = Math.round((w - bw) / 2);
    const rank = PROMOTION_RANKS[this.state.hero.rankIndex];
    const bossId = this.lastDefeatedBossId;
    const isChad = bossId === 'chad';
    drawCorporatePanel(ctx, bx, 36, bw, isChad ? 166 : 152, 'slate');
    ctx.fillStyle = '#e6b84c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px "SF Mono", "Menlo", "Consolas", monospace';
    const titleText =
      bossId === 'chad'
        ? '3F SPRINT SURVIVED!'
        : bossId === 'gary'
          ? 'IT ONBOARDING CLEARED!'
          : bossId === 'toby'
            ? 'REPLY-ALL DEFLECTED!'
            : 'ORIENTATION CLEARED!';
    ctx.fillText(titleText, w / 2, 58);

    ctx.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    if (this.lastBattlePromoted) {
      ctx.fillStyle = '#2dd4bf';
      ctx.fillText(`PROMOTED TO: ${rank.title.toUpperCase()}`, w / 2, 80);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText(`New Comp: ${rank.salary}`, w / 2, 96);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`CURRENT ROLE: ${rank.title.toUpperCase()}`, w / 2, 80);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText(`Comp: ${rank.salary}  |  +${this.lastDefeatedBossXp || 0} XP`, w / 2, 96);
    }
    ctx.fillText(`Total XP: ${this.state.hero.xp}  |  Max Sanity: ${this.state.hero.maxHp}  |  ATK +${this.getRankAttackBonus()}`, w / 2, 112);
    const subText =
      bossId === 'chad'
        ? 'Floor 4 coming soon.'
        : bossId === 'toby'
          ? 'Found a STRESS BALL (+12 Sanity)!'
          : bossId === 'gary'
            ? 'Bullpen unlocked! Manager Chad awaits on 3F.'
            : 'Floor 3: Cubicle Farm is now UNLOCKED in the Elevator!';
    ctx.fillText(subText, w / 2, 132);
    if (isChad) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '7px "SF Mono", "Menlo", "Consolas", monospace';
      ctx.fillText('Like the game so far? Leave a review.', w / 2, 145);
      ctx.font = '8px "SF Mono", "Menlo", "Consolas", monospace';
    }
    const extraY = isChad ? 14 : 0;
    ctx.fillStyle = '#e6b84c';
    ctx.fillText(
      platform.isTouch ? 'TAP TO CONTINUE' : 'PRESS SPACE / ENTER TO CONTINUE',
      w / 2,
      148 + extraY
    );

    const pillW = Math.min(230, bw - 20);
    const pillX = Math.round(w / 2 - pillW / 2);
    const pillY = 162 + extraY;
    drawCorporatePanel(ctx, pillX, pillY, pillW, 18, 'slate');
    ctx.fillStyle = '#2dd4bf';
    ctx.font = 'bold 6.5px "SF Mono", "Menlo", "Consolas", monospace';
    ctx.fillText('LOVE THIS GAME? SUPPORT A DOG SHELTER', w / 2, pillY + 11.5);
  }

  openCharitySettings() {
    audio.confirm();
    document.getElementById('charity-overlay')?.classList.remove('hidden');
  }

  getObjectiveData() {
    const f = this.state.flags || {};
    let shortLine = 'GOAL: Explore OmniSynergy HQ';
    let detail = 'Explore the floor and talk to coworkers.';
    const steps = [];

    if (!f.visitedFloor3) {
      if (!f.hasBadge) {
        shortLine = 'GOAL: Check in at Reception';
        detail = 'Walk up to the 1F Reception Desk to check in for Day 1.';
        steps.push({ label: 'Check in at 1F Reception Desk', done: false, active: true });
        return { shortLine, detail, steps };
      }
      steps.push({ label: 'Checked in at 1F Reception', done: true, active: false });

      if (!f.brendaDefeated) {
        if (this.scene === 'ORIENTATION') {
          shortLine = 'GOAL: Complete HR Orientation';
          detail = 'Speak with HR Brenda in the Orientation Suite.';
        } else {
          shortLine = 'GOAL: Head to Orientation (2F)';
          detail = 'Swipe your Access Badge at the Turnstile and take the Elevator to 2F.';
        }
        steps.push({ label: 'Complete HR Orientation (2F)', done: false, active: true });
        return { shortLine, detail, steps };
      }

      steps.push({ label: 'Passed HR Orientation (2F)', done: true, active: false });
      shortLine = 'GOAL: Take Elevator to 3F';
      detail = 'Use the Elevator to head up to Floor 3.';
      steps.push({ label: 'Take Elevator to Floor 3', done: false, active: true });
      return { shortLine, detail, steps };
    }

    if (!f.chadDefeated) {
      // Collapse Floors 1-2 into one summary line while progressing through Floor 3
      steps.push({ label: 'Floors 1–2 Cleared (Lobby & Orientation)', done: true, active: false });

      if (!f.garyDefeated) {
        shortLine = 'GOAL: Find IT Gary on 3F';
        detail = 'Explore Floor 3 and find IT Gary in the Cubicle Bullpen.';
        steps.push({ label: 'Find IT Gary in 3F Bullpen', done: false, active: true });
        if (f.talkedChloe && !f.unpluggedServer) {
          steps.push({ label: "Optional: Check Prod Server Rack (Chloe's tip)", done: false, active: false });
        } else if (f.unpluggedServer) {
          steps.push({ label: 'Rattled IT Gary at Prod Server Rack', done: true, active: false });
        }
        if (f.talkedMort && !f.tobyDefeated) {
          steps.push({ label: "Optional: Find Toby in Bullpen maze (Mort's tip)", done: false, active: false });
        } else if (f.tobyDefeated) {
          steps.push({ label: 'Deflected Growth Toby (3F Bullpen)', done: true, active: false });
        }
        return { shortLine, detail, steps };
      }

      steps.push({ label: 'Cleared IT Gary (3F Bullpen)', done: true, active: false });
      if (f.tobyDefeated) {
        steps.push({ label: 'Deflected Growth Toby (3F Bullpen)', done: true, active: false });
      } else if (f.talkedMort) {
        steps.push({ label: "Optional: Find Toby in Bullpen maze (Mort's tip)", done: false, active: false });
      }

      shortLine = 'GOAL: Meet Manager Chad (3F)';
      detail = 'Enter the 3F Sprint War Room and face Manager Chad.';
      steps.push({ label: 'Face Manager Chad in War Room (3F)', done: false, active: true });
      return { shortLine, detail, steps };
    }

    // Collapse Act I (Floors 1-3) once Chad is cleared so future floors stay uncluttered
    steps.push({ label: 'Act I Cleared: Floors 1–3 (Junior Associate)', done: true, active: false });
    if (f.talkedMort && !f.tobyDefeated) {
      steps.push({ label: "Optional: Find Toby in 3F Bullpen maze (Mort's tip)", done: false, active: false });
    }
    shortLine = 'GOAL: 3F Complete! Explore HQ';
    detail = 'You cleared Floors 1–3 and earned Junior Associate! Floor 4 is coming soon.';
    return { shortLine, detail, steps };
  }

  checkAchievements() {
    const f = this.state?.flags || {};
    const h = this.state?.hero || {};
    if (!f.achievements) f.achievements = {};
    const checks = [
      ['badge_checked_in', Boolean(f.hasBadge)],
      ['day1_survivor', Boolean(f.brendaDefeated)],
      ['overachiever', (h.floorBonusAtk || 0) >= 2],
      ['dumpster_diver', Boolean(f.breakroomTrashBall)],
      ['prod_saboteur', Boolean(f.unpluggedServer)],
      ['ticket_closed', Boolean(f.garyDefeated)],
      ['inbox_zero', Boolean(f.tobyDefeated)],
      ['junior_associate', Boolean(f.chadDefeated)],
    ];
    for (const [id, ok] of checks) {
      if (ok && !f.achievements[id]) {
        f.achievements[id] = true;
        const ach = ACHIEVEMENTS.find((a) => a.id === id);
        if (ach) {
          this.showAchievementToast(ach.title);
          platform.reportAchievement(ach.gkId);
          platform.haptic('success');
          platform.track('achievement_unlocked', { id: ach.id, title: ach.title, scene: this.scene });
        }
      }
    }
  }

  showAchievementToast(title) {
    if (!this._pendingAchievementToasts) this._pendingAchievementToasts = [];
    if (this.mode === 'VICTORY' || this.mode === 'BATTLE' || this._achToastActive) {
      this._pendingAchievementToasts.push(title);
      return;
    }
    const toast = document.getElementById('achievement-toast');
    const titleEl = document.getElementById('achievement-toast-title');
    if (!toast || !titleEl) return;
    this._achToastActive = true;
    titleEl.textContent = title;
    toast.classList.remove('hidden');
    clearTimeout(this._achToastTimer);
    this._achToastTimer = setTimeout(() => {
      toast.classList.add('hidden');
      this._achToastActive = false;
      this.flushAchievementToasts();
    }, 3400);
  }

  flushAchievementToasts() {
    if (this._achToastActive || this.mode === 'VICTORY' || this.mode === 'BATTLE') return;
    if (!this._pendingAchievementToasts?.length) return;
    const nextTitle = this._pendingAchievementToasts.shift();
    if (nextTitle) this.showAchievementToast(nextTitle);
  }

  openAchievementsModal() {
    audio.confirm();
    this.checkAchievements();
    const overlay = document.getElementById('achievements-overlay');
    const summaryEl = document.getElementById('achievements-summary');
    const listEl = document.getElementById('achievements-list');
    const closeBtn = document.getElementById('btn-achievements-close');
    if (!overlay || !summaryEl || !listEl) return;

    const unlockedMap = this.state?.flags?.achievements || {};
    const count = ACHIEVEMENTS.filter((a) => unlockedMap[a.id]).length;
    summaryEl.textContent = `UNLOCKED: ${count} / ${ACHIEVEMENTS.length}`;
    listEl.innerHTML = '';
    for (const a of ACHIEVEMENTS) {
      const done = Boolean(unlockedMap[a.id]);
      const row = document.createElement('div');
      row.className = `achievement-item${done ? ' is-unlocked' : ''}`;
      const t = document.createElement('div');
      t.className = 'achievement-item-title';
      t.textContent = `${done ? '★ ' : '○ '}${a.title}`;
      const d = document.createElement('div');
      d.className = 'achievement-item-desc';
      d.textContent = a.desc;
      row.appendChild(t);
      row.appendChild(d);
      listEl.appendChild(row);
    }

    const close = () => {
      audio.blip();
      overlay.classList.add('hidden');
    };
    if (closeBtn) closeBtn.onclick = close;
    overlay.onclick = (e) => {
      if (e.target === overlay) close();
    };
    overlay.classList.remove('hidden');
  }

  openObjectivesModal() {
    audio.confirm();
    const obj = this.getObjectiveData();
    platform.track('objectives_opened', { scene: this.scene, current_goal: obj.shortLine });
    const overlay = document.getElementById('objectives-overlay');
    const descEl = document.getElementById('objectives-current-desc');
    const listEl = document.getElementById('objectives-checklist');
    const closeBtn = document.getElementById('btn-objectives-close');
    if (!overlay || !descEl || !listEl) return;

    descEl.textContent = obj.detail;
    listEl.innerHTML = '';
    for (const s of obj.steps) {
      const row = document.createElement('div');
      row.className = `objective-item${s.done ? ' is-done' : s.active ? ' is-active' : ''}`;
      const prefix = s.done ? '✓' : s.active ? '▸' : '○';
      row.textContent = `${prefix} ${s.label}`;
      listEl.appendChild(row);
    }

    if (closeBtn) {
      closeBtn.onclick = () => {
        audio.blip();
        overlay.classList.add('hidden');
      };
    }
    overlay.onclick = (e) => {
      if (e.target === overlay) {
        audio.blip();
        overlay.classList.add('hidden');
      }
    };
    overlay.classList.remove('hidden');
  }

  compareVersions(a, b) {
    const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da !== db) return da > db ? 1 : -1;
    }
    return 0;
  }

  openWhatsNewModal(title, message, appStoreUrl = '') {
    audio.confirm();
    platform.track('whatsnew_opened', { title: String(title || '').slice(0, 80), has_cta: Boolean(appStoreUrl) });
    const overlay = document.getElementById('whatsnew-overlay');
    const titleEl = document.getElementById('whatsnew-title');
    const descEl = document.getElementById('whatsnew-desc');
    const actionBtn = document.getElementById('btn-whatsnew-action');
    const closeBtn = document.getElementById('btn-whatsnew-close');
    if (!overlay || !titleEl || !descEl) return;

    titleEl.textContent = title || 'CORPORATE MEMO';
    descEl.textContent = message || '';
    if (actionBtn) {
      if (appStoreUrl) {
        actionBtn.classList.remove('hidden');
        actionBtn.onclick = () => {
          audio.confirm();
          platform.track('whatsnew_cta_tapped', { title: String(title || '').slice(0, 80) });
          window.open(appStoreUrl, '_blank', 'noopener,noreferrer');
        };
      } else {
        actionBtn.classList.add('hidden');
        actionBtn.onclick = null;
      }
    }
    if (closeBtn) {
      closeBtn.onclick = () => {
        audio.blip();
        overlay.classList.add('hidden');
      };
    }
    overlay.onclick = (e) => {
      if (e.target === overlay) {
        audio.blip();
        overlay.classList.add('hidden');
      }
    };
    overlay.classList.remove('hidden');
  }

  checkReleaseNotifications() {
    // 1. One-time What's New memo for returning players who updated to a newer app version
    try {
      const key = 'cc_last_seen_version';
      const lastSeen = localStorage.getItem(key);
      if (lastSeen && this.compareVersions(APP_RELEASE_CONFIG.version, lastSeen) > 0) {
        this.openWhatsNewModal(
          APP_RELEASE_CONFIG.whatsNewTitle,
          APP_RELEASE_CONFIG.whatsNewMessage
        );
      }
      localStorage.setItem(key, APP_RELEASE_CONFIG.version);
    } catch {}

    // 2. Silent remote version check on GitHub Pages for players on an older build
    if (!APP_RELEASE_CONFIG.versionUrl) return;
    fetch(APP_RELEASE_CONFIG.versionUrl, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.latestVersion && this.compareVersions(data.latestVersion, APP_RELEASE_CONFIG.version) > 0) {
          this.remoteUpdate = data;
        }
      })
      .catch(() => {});
  }

  renderElevatorOverlay(ctx) {
    const w = this.logicalWidth;
    const bw = Math.min(236, w - 24);
    const bx = Math.round((w - bw) / 2);
    drawCorporatePanel(ctx, bx, 56, bw, 108, 'slate');
    ctx.fillStyle = '#e6b84c';
    ctx.textAlign = 'left';
    ctx.font = 'bold 9px "SF Mono", "Menlo", "Consolas", monospace';
    ctx.fillText('OMNISYNERGY ELEVATOR', bx + 14, 76);

    const floors = [
      '1F  MAIN LOBBY',
      '2F  ORIENTATION SUITE',
      '3F  CUBICLE FARM',
    ];
    ctx.font = 'bold 8px "SF Mono", "Menlo", "Consolas", monospace';
    floors.forEach((label, i) => {
      const fy = 100 + i * 22;
      const selected = (this.elevatorCursor || 0) === i;
      ctx.fillStyle = selected ? '#e6b84c' : '#e2e8f0';
      ctx.fillText(label, bx + 26, fy);
      if (selected) {
        drawMenuCursor(ctx, bx + 13, fy - 7, this.timeMs);
      }
    });
    ctx.fillStyle = '#94a3b8';
    ctx.font = '7px "SF Mono", "Menlo", "Consolas", monospace';
    ctx.fillText('[A] RIDE   [B] CANCEL', bx + 14, 156);
  }

  getWrappedLines(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  drawWrappedText(ctx, text, x, y, maxW, lineH) {
    const lines = this.getWrappedLines(ctx, text, maxW);
    lines.forEach((line, i) => {
      ctx.fillText(line, x, y + i * lineH);
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__corporateClimb = new CorporateClimbGame();
});
