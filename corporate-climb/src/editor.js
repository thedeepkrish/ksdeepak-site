import {
  F3_TW,
  F3_TH,
  F3_PACK_SCALE,
  ISO_WORLD_W,
  ISO_WORLD_H,
  isoToScreen,
  isoToScreenFloat,
  screenToIso,
  loadF3RoomAssets,
  F3_KIT_CATALOG,
  F3_FURNITURE_CATALOG,
  F3_ROOM_PACKS,
  buildBlankRoomCanvas,
  buildKitRoomCanvas,
  generateRoomTileGrid,
  renderTileGridToPack,
  buildPosterTileCanvas,
  getPosterSpriteSrc,
  extractOriginalPosterFromCanvas,
  F3_EXTRACTED_POSTERS,
  F3_EXTRACTED_CABLES,
  extractWallCablesFromCanvas,
  buildSeCurbCapCanvas,
  getTileDefaultSortY,
  buildOpenDoorFrameCanvas,
  getSpritesheetFrameSrc,
  bumpAssetRev,
} from './isoScene.js?v=266';
import { F3_ROOMS } from './gameData.js?v=222';
import * as savedRoomsMod from './editorSavedRooms.js?v=46';
import { CUSTOM_KIT_TILES } from './customKitTiles.js?v=5';
let persistedKitTiles = [...CUSTOM_KIT_TILES];
const EDITOR_OVERRIDES_VERSION = savedRoomsMod.EDITOR_OVERRIDES_VERSION || 0;
const EDITOR_SAVED_OVERRIDES = savedRoomsMod.EDITOR_SAVED_OVERRIDES || {};
const EDITOR_CUSTOM_MAPS = savedRoomsMod.EDITOR_CUSTOM_MAPS || {};

const canvas = document.getElementById('editorCanvas');
const ctx = canvas.getContext('2d');
const roomSelect = document.getElementById('roomSelect');
const kitSelect = document.getElementById('kitSelect');
const coordStatus = document.getElementById('coordStatus');
const objectList = document.getElementById('objectList');
const objCount = document.getElementById('objCount');
const inspectorBody = document.getElementById('inspectorBody');
const exportBox = document.getElementById('exportBox');
const tilePalettePanel = document.getElementById('tilePalettePanel');
const tilePalette = document.getElementById('tilePalette');
const furniturePalettePanel = document.getElementById('furniturePalettePanel');
const furnitureCatalogList = document.getElementById('furnitureCatalogList');

const DEFAULT_ROOM_KITS = {
  LOBBY: 'lobby',
  ORIENTATION: 'orientation',
  F3_BREAKROOM: 'breakroom',
  F3_BULLPEN: 'bullpen',
  F3_MAILROOM: 'mailroom',
  F3_WARROOM: 'warroom',
};

const TILE_LABELS = {
  0: 'Empty',
  1: 'SE Tip',
  2: 'SW Tip',
  3: 'N Edge',
  4: 'NE Tip',
  5: 'NW Wall',
  6: 'Diag',
  7: 'NW+Cap',
  8: 'NW Tip',
  9: 'W Edge',
  10: 'SE Curb',
  11: 'NE+SE',
  12: 'SW Curb',
  13: 'NE Wall',
  14: 'SW+SE',
  15: 'Oak Floor',
};

const OVERRIDES_KEY = 'cc_editor_overrides';
const CUSTOM_MAPS_KEY = 'cc_custom_maps';
if (Number(localStorage.getItem('cc_editor_overrides_ver') || 0) < EDITOR_OVERRIDES_VERSION) {
  localStorage.removeItem(OVERRIDES_KEY);
  localStorage.setItem('cc_editor_overrides_ver', String(EDITOR_OVERRIDES_VERSION));
}

const state = {
  roomId: 'F3_BULLPEN',
  packs: null,
  kitImages: {},
  roomKits: { ...DEFAULT_ROOM_KITS },
  fromScratch: {},
  removedPieces: {},
  customMaps: {},
  tileGrids: {},
  tileGridUndo: {},
  origPieces: {},
  tileEdits: { F3_BREAKROOM: [], F3_BULLPEN: [], F3_MAILROOM: [], F3_WARROOM: [] }, // [{ q, r, mask, erase? }]
  rooms: structuredClone(F3_ROOMS),
  showGrid: true,
  cleanBackdrop: (() => {
    const c = document.createElement('canvas');
    c.width = ISO_WORLD_W;
    c.height = ISO_WORLD_H;
    return c;
  })(),
  cleanCurbs: (() => {
    const c = document.createElement('canvas');
    c.width = ISO_WORLD_W;
    c.height = ISO_WORLD_H;
    return c;
  })(),
  moveTileMode: false,
  boundsMode: false,
  boundsDrag: null, // 'min' | 'max' | null
  moveSize: { w: 0.5, d: 0.5 },
  selectingMove: null, // { startQ, startR, endQ, endR }
  movingTile: null, // { fromQ, fromR, toQ, toR, w, d, imgCanvas }
  tileBrushMode: false,
  eyedropperMode: false,
  eraserMode: false,
  autoTile: true,
  stackLayer: 0,
  brushStep: 0.5,
  selectedTileMask: 15,
  selectedTerrainId: 1,
  selectedDoorIdx: null,
  selectedPosterIdx: null,
  selectedSeCap: null,
  selectedCustomTile: null,
  pickedTileRef: null,
  userCustomTiles: [],
  hoverTile: null, // { q, r }
  isPainting: false,
  lastPaintKey: null,
  layers: {
    collider: true,
    interactable: true,
    door: true,
    npc: true,
    furniture: false,
    zbox: false,
  },
  selected: null,
  multiSelectedFurniture: new Set(),
  drag: null,
};

const round2 = (n) => Math.round(n * 20) / 20;
const snapHalf = (n) => Math.round(n * 2) / 2;
const snapFloorHalf = (n) => Math.floor(n * 2) / 2;
const snapBrush = (n) =>
  state.brushStep === 1 ? Math.round(n) : Math.round(n * 2) / 2;

function getRoom() {
  return state.rooms[state.roomId];
}

function getPack() {
  return state.packs?.[state.roomId] || null;
}

function getActiveKitId(roomId = state.roomId) {
  return state.roomKits[roomId] || DEFAULT_ROOM_KITS[roomId] || 'bullpen';
}

function getActiveKitImg(roomId = state.roomId) {
  return state.kitImages[getActiveKitId(roomId)] || null;
}

function loadKitImage(kitIdOrRoomId) {
  const kitId = F3_KIT_CATALOG[kitIdOrRoomId] ? kitIdOrRoomId : getActiveKitId(kitIdOrRoomId);
  if (state.kitImages[kitId]) return Promise.resolve(state.kitImages[kitId]);
  const cfg = F3_KIT_CATALOG[kitId] || F3_KIT_CATALOG.bullpen;
  if (cfg.dir && cfg.count) {
    return Promise.all(
      Array.from({ length: cfg.count }, (_, idx) => new Promise((res) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = `${cfg.dir}/terrain-${idx + 1}.png`;
      }))
    ).then((imgs) => {
      const arr = [null, ...imgs];
      state.kitImages[kitId] = arr;
      return arr;
    });
  }
  const src = cfg.tiles || F3_KIT_CATALOG.bullpen.tiles;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      state.kitImages[kitId] = img;
      const pending = [];
      if (cfg.doorTiles && !state.kitImages[`${kitId}_doors`]) {
        pending.push(new Promise((res) => {
          const dImg = new Image();
          dImg.onload = () => { state.kitImages[`${kitId}_doors`] = dImg; res(); };
          dImg.onerror = res;
          dImg.src = cfg.doorTiles;
        }));
      }
      if (cfg.kitImg && !state.kitImages[`${kitId}_kit`]) {
        pending.push(new Promise((res) => {
          const kImg = new Image();
          kImg.onload = () => { state.kitImages[`${kitId}_kit`] = kImg; res(); };
          kImg.onerror = res;
          kImg.src = cfg.kitImg;
        }));
      }
      Promise.all(pending).then(() => resolve(img));
    };
    img.src = src;
  });
}

function updateSelectedTileLabel() {
  const lbl = document.getElementById('selectedTileLabel');
  if (!lbl) return;
  const kitId = getActiveKitId();
  if (state.selectedCustomTile) {
    lbl.textContent = state.selectedCustomTile.label;
  } else if (state.selectedPosterIdx !== null) {
    lbl.textContent = state.selectedPosterIdx === 1 ? 'Sign NE' : 'Poster NE';
  } else if (state.selectedDoorIdx !== null) {
    const dNames = ['Door NE', 'Elevator NW', 'Frame NE', 'Frame NW'];
    lbl.textContent = dNames[state.selectedDoorIdx] || 'Door';
  } else if (kitId === 'plain_v2') {
    lbl.textContent = `Terrain #${state.selectedTerrainId}`;
  } else if (state.selectedSeCap) {
    lbl.textContent = state.selectedSeCap === 'ne' ? 'SE Curb (Cap NE)' : 'SE Curb (Cap SW)';
  } else {
    lbl.textContent = `${TILE_LABELS[state.selectedTileMask] || 'Tile'} (#${state.selectedTileMask})`;
  }
  if (state.pickedTileRef && state.pickedTileRef.roomId === state.roomId) {
    lbl.textContent += ` @ (${state.pickedTileRef.q},${state.pickedTileRef.r})`;
  }
  const delBtn = document.getElementById('deletePaletteTileBtn');
  if (delBtn) delBtn.style.display = state.selectedCustomTile ? 'inline-block' : 'none';
}

function buildTilePalette() {
  const kitId = getActiveKitId();
  const kitImg = getActiveKitImg();
  if (!kitImg) return;
  tilePalette.innerHTML = '';
  const isTerrainArr = Array.isArray(kitImg);
  const count = isTerrainArr ? kitImg.length - 1 : 16;
  for (let idx = isTerrainArr ? 1 : 0; idx < (isTerrainArr ? kitImg.length : 16); idx++) {
    const btn = document.createElement('button');
    btn.style.padding = '2px';
    btn.style.display = 'flex';
    btn.style.flexDirection = 'column';
    btn.style.alignItems = 'center';
    const isActive =
      state.selectedDoorIdx === null &&
      state.selectedPosterIdx === null &&
      !state.selectedSeCap &&
      !state.selectedCustomTile &&
      !state.eraserMode &&
      (isTerrainArr ? state.selectedTerrainId === idx : state.selectedTileMask === idx);
    if (isActive) btn.classList.add('active');

    const tc = document.createElement('canvas');
    tc.width = 40;
    tc.height = 56;
    const tctx = tc.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    if (isTerrainArr) {
      if (kitImg[idx]) tctx.drawImage(kitImg[idx], 0, 0, 64, 128, 4, 0, 32, 56);
    } else {
      const sx = (idx % 4) * 64;
      const sy = Math.floor(idx / 4) * 128;
      tctx.drawImage(kitImg, sx, sy, 64, 128, 4, 0, 32, 56);
    }
    btn.appendChild(tc);

    const lbl = document.createElement('span');
    lbl.textContent = isTerrainArr ? `#${idx}` : (TILE_LABELS[idx] || `#${idx}`);
    lbl.style.fontSize = '9px';
    btn.appendChild(lbl);

    btn.onclick = () => {
      state.eraserMode = false;
      state.eyedropperMode = false;
      state.selectedDoorIdx = null;
      state.selectedPosterIdx = null;
      state.selectedSeCap = null;
      state.selectedCustomTile = null;
      document.getElementById('toggleEraser').classList.remove('active');
      document.getElementById('toggleEyedropper')?.classList.remove('active');
      if (isTerrainArr) state.selectedTerrainId = idx;
      else state.selectedTileMask = idx;
      updateSelectedTileLabel();
      buildTilePalette();
    };
    tilePalette.appendChild(btn);
  }
  const doorImg = state.kitImages[`${kitId}_doors`];
  if (doorImg) {
    for (let dIdx = 0; dIdx < 4; dIdx++) {
      const btn = document.createElement('button');
      btn.style.padding = '2px';
      btn.style.display = 'flex';
      btn.style.flexDirection = 'column';
      btn.style.alignItems = 'center';
      if (!state.eraserMode && state.selectedDoorIdx === dIdx) btn.classList.add('active');
      const tc = document.createElement('canvas');
      tc.width = 40;
      tc.height = 56;
      const tctx = tc.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      if (dIdx >= 2) {
        const frame = buildOpenDoorFrameCanvas(doorImg, dIdx);
        if (frame) tctx.drawImage(frame, 0, 0, 55, 136, 6, 0, 28, 56);
      } else {
        tctx.drawImage(doorImg, dIdx * 79, 0, 79, 136, 2, 0, 36, 56);
      }
      btn.appendChild(tc);
      const lbl = document.createElement('span');
      lbl.textContent = ['Door NE', 'Elev/Door NW', 'Frame NE', 'Frame NW'][dIdx];
      lbl.style.fontSize = '9px';
      btn.appendChild(lbl);
      btn.onclick = () => {
        state.eraserMode = false;
        state.eyedropperMode = false;
        state.selectedDoorIdx = dIdx;
        state.selectedPosterIdx = null;
        state.selectedSeCap = null;
        state.selectedCustomTile = null;
        document.getElementById('toggleEraser').classList.remove('active');
        document.getElementById('toggleEyedropper')?.classList.remove('active');
        updateSelectedTileLabel();
        buildTilePalette();
      };
      tilePalette.appendChild(btn);
    }
  }
  for (let pIdx = 0; pIdx < 2; pIdx++) {
    const btn = document.createElement('button');
    btn.style.padding = '2px';
    btn.style.display = 'flex';
    btn.style.flexDirection = 'column';
    btn.style.alignItems = 'center';
    if (!state.eraserMode && state.selectedPosterIdx === pIdx) btn.classList.add('active');
    const tc = document.createElement('canvas');
    tc.width = 40;
    tc.height = 56;
    const tctx = tc.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(buildPosterTileCanvas(pIdx), 0, 0, 64, 128, 4, 0, 32, 56);
    btn.appendChild(tc);
    const lbl = document.createElement('span');
    lbl.textContent = pIdx === 1 ? 'Sign NE' : 'Poster NE';
    lbl.style.fontSize = '9px';
    btn.appendChild(lbl);
    btn.onclick = () => {
      state.eraserMode = false;
      state.eyedropperMode = false;
      state.selectedDoorIdx = null;
      state.selectedPosterIdx = pIdx;
      state.selectedSeCap = null;
      state.selectedCustomTile = null;
      document.getElementById('toggleEraser').classList.remove('active');
      document.getElementById('toggleEyedropper')?.classList.remove('active');
      updateSelectedTileLabel();
      buildTilePalette();
    };
    tilePalette.appendChild(btn);
  }
  if (!isTerrainArr) {
    const kitPreview = state.kitImages[`${kitId}_kit`] || null;
    for (const side of ['ne', 'sw']) {
      const cap = buildSeCurbCapCanvas(kitImg, side, kitPreview);
      if (!cap) continue;
      const btn = document.createElement('button');
      btn.style.padding = '2px';
      btn.style.display = 'flex';
      btn.style.flexDirection = 'column';
      btn.style.alignItems = 'center';
      if (!state.eraserMode && state.selectedSeCap === side) btn.classList.add('active');
      const tc = document.createElement('canvas');
      tc.width = 40;
      tc.height = 56;
      const tctx = tc.getContext('2d');
      tctx.imageSmoothingEnabled = false;
      tctx.drawImage(cap, 0, 0, 64, 128, 4, 0, 32, 56);
      btn.appendChild(tc);
      const lbl = document.createElement('span');
      lbl.textContent = side === 'ne' ? 'SE Curb (NE)' : 'SE Curb (SW)';
      lbl.style.fontSize = '9px';
      btn.appendChild(lbl);
      btn.onclick = () => {
        state.eraserMode = false;
        state.eyedropperMode = false;
        state.selectedDoorIdx = null;
        state.selectedPosterIdx = null;
        state.selectedSeCap = side;
        state.selectedCustomTile = null;
        state.selectedTileMask = 10;
        document.getElementById('toggleEraser').classList.remove('active');
        document.getElementById('toggleEyedropper')?.classList.remove('active');
        updateSelectedTileLabel();
        buildTilePalette();
      };
      tilePalette.appendChild(btn);
    }
    const seenCustom = new Set();
    for (const ct of [...persistedKitTiles.filter((t) => t.kit === kitId || t.kit === 'all'), ...state.userCustomTiles]) {
      const cleanSrc = ct.src.split('?')[0];
      if (seenCustom.has(cleanSrc)) continue;
      seenCustom.add(cleanSrc);
      const btn = document.createElement('button');
      btn.style.padding = '2px';
      btn.style.display = 'flex';
      btn.style.flexDirection = 'column';
      btn.style.alignItems = 'center';
      if (!state.eraserMode && state.selectedCustomTile?.src === ct.src) btn.classList.add('active');
      const imgEl = document.createElement('img');
      imgEl.src = ct.src;
      imgEl.onload = () => {
        if (!state.kitImages._customImgs) state.kitImages._customImgs = {};
        if (!state.kitImages._customImgs[ct.src]) state.kitImages._customImgs[ct.src] = imgEl;
      };
      imgEl.onerror = () => btn.remove();
      imgEl.style.width = '32px';
      imgEl.style.height = '56px';
      imgEl.style.objectFit = 'contain';
      imgEl.style.imageRendering = 'pixelated';
      btn.appendChild(imgEl);
      const lbl = document.createElement('span');
      lbl.textContent = ct.label;
      lbl.style.fontSize = '9px';
      btn.appendChild(lbl);
      btn.onclick = () => {
        state.eraserMode = false;
        state.eyedropperMode = false;
        state.selectedDoorIdx = null;
        state.selectedPosterIdx = null;
        state.selectedSeCap = null;
        state.selectedCustomTile = ct;
        document.getElementById('toggleEraser').classList.remove('active');
        document.getElementById('toggleEyedropper')?.classList.remove('active');
        updateSelectedTileLabel();
        buildTilePalette();
      };
      tilePalette.appendChild(btn);
    }
  }
  updateSelectedTileLabel();
}

function getItemsForList() {
  const room = getRoom();
  const pack = getPack();
  const items = [];
  (state.tileEdits[state.roomId] || []).forEach((te, i) => {
    if (te.erase) return;
    const lbl =
      te.type === 'move'
        ? `move (${te.fromQ},${te.fromR})→(${te.toQ},${te.toR})`
        : `${TILE_LABELS[te.mask] || `mask #${te.mask}`} (${te.q},${te.r})`;
    items.push({ kind: 'tile', index: i, label: lbl, obj: te });
  });
  if (state.layers.furniture && pack) {
    pack.pieces.forEach((p, i) => {
      if (!p.name.startsWith('curb_')) {
        items.push({ kind: 'furniture', index: i, label: p.name, obj: p });
      }
    });
  }
  if (state.layers.collider) {
    room.colliders.forEach((c, i) =>
      items.push({ kind: 'collider', index: i, label: `collider #${i}`, obj: c })
    );
  }
  if (state.layers.interactable) {
    room.interactables.forEach((z, i) =>
      items.push({ kind: 'interactable', index: i, label: z.id || `inspect #${i}`, obj: z })
    );
  }
  if (state.layers.door) {
    room.doors.forEach((d, i) =>
      items.push({ kind: 'door', index: i, label: d.id || `door #${i}`, obj: d })
    );
  }
  if (state.layers.npc) {
    room.npcs.forEach((n, i) =>
      items.push({ kind: 'npc', index: i, label: n.name || n.id, obj: n })
    );
  }
  if (state.layers.zbox && pack) {
    const edits = state.tileEdits[state.roomId] || [];
    pack.pieces.forEach((p, i) => {
      if (p.box) {
        if (p.name.startsWith('curb_') && isCurbBoxErased(p.box, edits)) return;
        items.push({ kind: 'zbox', index: i, label: p.name, obj: p.box });
      }
    });
  }
  return items;
}

function drawIsoRect(gx, gy, gw, gd, fill, stroke, label = '') {
  const p0 = isoToScreenFloat(gx, gy, F3_TW, F3_TH);
  const p1 = isoToScreenFloat(gx + gw, gy, F3_TW, F3_TH);
  const p2 = isoToScreenFloat(gx + gw, gy + gd, F3_TW, F3_TH);
  const p3 = isoToScreenFloat(gx, gy + gd, F3_TW, F3_TH);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (label) {
    const cx = (p0.x + p2.x) / 2;
    const cy = (p0.y + p2.y) / 2;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 3);
  }
}

function getTilePrismPts(q, r, w = 1, d = 1, topPad = 96, botPad = 18) {
  const p0 = isoToScreenFloat(q, r, F3_TW, F3_TH);
  const p1 = isoToScreenFloat(q + w, r, F3_TW, F3_TH);
  const p2 = isoToScreenFloat(q + w, r + d, F3_TW, F3_TH);
  const p3 = isoToScreenFloat(q, r + d, F3_TW, F3_TH);
  if (topPad === 0 && botPad === 0) {
    return [p0, p1, p2, p3];
  }
  return [
    { x: p0.x, y: p0.y - topPad },
    { x: p1.x, y: p1.y - topPad },
    { x: p1.x, y: p1.y + botPad },
    { x: p2.x, y: p2.y + botPad },
    { x: p3.x, y: p3.y + botPad },
    { x: p3.x, y: p3.y - topPad },
  ];
}

function getErasePads(q, r, room) {
  const minGx = room?.minGx ?? 0;
  const minGy = room?.minGy ?? 0;
  const cols = room?.cols ?? 7;
  const rows = room?.rows ?? 6;
  if (q < minGx || r < minGy) return { topPad: 96, botPad: 0 };
  if (q >= cols - 0.5 || r >= rows - 0.5) return { topPad: 16, botPad: 18 };
  return { topPad: 0, botPad: 0 };
}

function getTilePatchBounds(q, r, w = 1, d = 1) {
  const p0 = isoToScreenFloat(q, r, F3_TW, F3_TH);
  const p1 = isoToScreenFloat(q + w, r, F3_TW, F3_TH);
  const p2 = isoToScreenFloat(q + w, r + d, F3_TW, F3_TH);
  const p3 = isoToScreenFloat(q, r + d, F3_TW, F3_TH);
  const ox = Math.floor(p3.x);
  const oy = Math.floor(p0.y - 96);
  const width = Math.max(1, Math.ceil(p1.x) - ox);
  const height = Math.max(1, Math.ceil(p2.y + 18) - oy);
  return { ox, oy, width, height };
}

function captureTilePatch(q, r, w, d, sources, topPad = 96, botPad = 18) {
  const { ox, oy, width, height } = getTilePatchBounds(q, r, w, d);
  const patch = document.createElement('canvas');
  patch.width = width;
  patch.height = height;
  const pctx = patch.getContext('2d');
  const pts = getTilePrismPts(q, r, w, d, topPad, botPad);
  pctx.save();
  pctx.beginPath();
  pts.forEach((pt, idx) => {
    if (idx === 0) pctx.moveTo(pt.x - ox, pt.y - oy);
    else pctx.lineTo(pt.x - ox, pt.y - oy);
  });
  pctx.closePath();
  pctx.clip();
  for (const src of sources) {
    if (src) pctx.drawImage(src, ox, oy, width, height, 0, 0, width, height);
  }
  pctx.restore();
  const imgData = pctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] === 13 && data[i + 1] === 19 && data[i + 2] === 29) {
      data[i + 3] = 0;
    }
  }
  pctx.putImageData(imgData, 0, 0);
  return patch;
}

function eraseTilePoly(targetCtx, q, r, w = 1, d = 1, fillStyle = '#0d131d', composite = 'source-over', topPad = 96, botPad = 18) {
  const pts = getTilePrismPts(q, r, w, d, topPad, botPad);
  targetCtx.save();
  targetCtx.globalCompositeOperation = composite;
  targetCtx.beginPath();
  pts.forEach((pt, idx) => {
    if (idx === 0) targetCtx.moveTo(pt.x, pt.y);
    else targetCtx.lineTo(pt.x, pt.y);
  });
  targetCtx.closePath();
  targetCtx.fillStyle = fillStyle;
  targetCtx.fill();
  targetCtx.restore();
}

function applyTileEditToCtx(targetCtx, sourceCanvas, curbCanvas, te, kitImg, skipErase = false) {
  if (te.type === 'move') {
    const w = te.w ?? 1;
    const d = te.d ?? 1;
    const patch = captureTilePatch(te.fromQ, te.fromR, w, d, [sourceCanvas, curbCanvas]);
    if (!skipErase) eraseTilePoly(targetCtx, te.fromQ, te.fromR, w, d, '#0d131d', 'source-over');
    const { ox, oy } = getTilePatchBounds(te.toQ, te.toR, w, d);
    targetCtx.drawImage(patch, ox, oy);
  } else if (te.erase) {
    if (!skipErase) eraseTilePoly(targetCtx, te.q, te.r, 1, 1, '#0d131d', 'source-over', te.topPad ?? 0, te.botPad ?? 0);
  } else if (te.posterIdx !== undefined) {
    const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
    targetCtx.drawImage(buildPosterTileCanvas(te.posterIdx), bot.x - 32, bot.y - 128);
  } else if (te.doorIdx !== undefined) {
    const dImg = state.kitImages[`${te.kit || getActiveKitId()}_doors`];
    if (dImg) {
      const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
      if (te.doorIdx === 2 || te.doorIdx === 3) {
        const frame = buildOpenDoorFrameCanvas(dImg, te.doorIdx);
        if (frame) targetCtx.drawImage(frame, bot.x - 32 + (te.doorIdx === 3 ? 41 : -8), bot.y - 128 - 24);
      } else {
        const trimL = te.doorIdx === 1 ? 24 : 0;
        const sw = 79 - trimL;
        const dx = bot.x - 32 + (te.doorIdx === 1 ? 17 + trimL : -32);
        const dy = bot.y - 128 - 24;
        targetCtx.drawImage(dImg, te.doorIdx * 79 + trimL, 0, sw, 136, dx, dy, sw, 136);
      }
    }
  } else if (te.terrainId && Array.isArray(kitImg)) {
    const img = kitImg[te.terrainId];
    const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
    if (img) targetCtx.drawImage(img, 0, 0, 64, 128, bot.x - 32, bot.y - 128, 64, 128);
  } else if (kitImg && !Array.isArray(kitImg)) {
    const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
    if (te.seCap) {
      const cap = buildSeCurbCapCanvas(kitImg, te.seCap === 'ne' ? 'ne' : 'sw', state.kitImages[`${te.kit || getActiveKitId()}_kit`] || null);
      if (cap) targetCtx.drawImage(cap, bot.x - 32, bot.y - 128, 64, 128);
    } else {
      const sx = (te.mask % 4) * 64;
      const sy = Math.floor(te.mask / 4) * 128;
      targetCtx.drawImage(kitImg, sx, sy, 64, 128, bot.x - 32, bot.y - 128, 64, 128);
    }
  }
}

function getTileEditBox(te) {
  if (te.box) return te.box;
  if (te.type === 'move') {
    const w = te.w ?? 1;
    const d = te.d ?? 1;
    return { gx0: te.toQ, gy0: te.toR, gx1: te.toQ + w, gy1: te.toR + d };
  }
  if (te.mask === 12) return { gx0: te.q, gy0: te.r - 0.35, gx1: te.q + 1, gy1: te.r + 0.65 };
  if (te.mask === 10) return { gx0: te.q - 0.35, gy0: te.r, gx1: te.q + 0.65, gy1: te.r + 1 };
  if (te.mask === 8 || te.mask === 14) return { gx0: te.q - 0.35, gy0: te.r - 0.35, gx1: te.q + 0.65, gy1: te.r + 0.65 };
  return { gx0: te.q, gy0: te.r, gx1: te.q + 1, gy1: te.r + 1 };
}

function isCurbBoxErased(box, tileEdits) {
  const cx = (box.gx0 + box.gx1) * 0.5;
  const cy = (box.gy0 + box.gy1) * 0.5;
  return tileEdits.some((te) => {
    if (te.type === 'move') {
      const w = te.w ?? 1;
      const d = te.d ?? 1;
      return cx >= te.fromQ && cx <= te.fromQ + w && cy >= te.fromR && cy <= te.fromR + d;
    }
    if (te.erase) {
      return cx >= te.q && cx <= te.q + 1 && cy >= te.r && cy <= te.r + 1;
    }
    return false;
  });
}

function render() {
  ctx.clearRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);

  const room = getRoom();
  const pack = getPack();
  const kitImg = getActiveKitImg();
  if (pack) {
    const grid = state.tileGrids[state.roomId];
    if (Array.isArray(grid)) {
      renderTileGridToPack(grid, state.kitImages, pack);
    }
    const cbCtx = state.cleanBackdrop.getContext('2d');
    cbCtx.clearRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);
    cbCtx.drawImage(pack.backdropCanvas, 0, 0);

    const ccCtx = state.cleanCurbs.getContext('2d');
    ccCtx.clearRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);
    for (const p of pack.pieces) {
      if (p.name.startsWith('curb_') || p.name.startsWith('tile_grid_')) {
        ccCtx.drawImage(p.img, p.drawX, p.drawY, p.drawW, p.drawH);
      }
    }

    for (const te of state.tileEdits[state.roomId]) {
      const isFront = te.zLayer === 'front' || typeof te.sortY === 'number';
      if (te.type === 'move' || te.erase) {
        eraseTilePoly(
          ccCtx,
          te.type === 'move' ? te.fromQ : te.q,
          te.type === 'move' ? te.fromR : te.r,
          te.type === 'move' ? (te.w ?? 1) : 1,
          te.type === 'move' ? (te.d ?? 1) : 1,
          '#000',
          'destination-out',
          te.type === 'move' ? 96 : (te.topPad ?? 0),
          te.type === 'move' ? 18 : (te.botPad ?? 0)
        );
      }
      applyTileEditToCtx(isFront ? ccCtx : cbCtx, state.cleanBackdrop, state.cleanCurbs, te, kitImg, isFront);
    }
    if (state.movingTile) {
      eraseTilePoly(cbCtx, state.movingTile.fromQ, state.movingTile.fromR, state.movingTile.w, state.movingTile.d, '#0d131d', 'source-over');
      eraseTilePoly(ccCtx, state.movingTile.fromQ, state.movingTile.fromR, state.movingTile.w, state.movingTile.d, '#000', 'destination-out');
    }

    const useSortedGridPieces = Array.isArray(grid) && !state.tileEdits[state.roomId].length && !state.movingTile;
    ctx.drawImage(state.cleanBackdrop, 0, 0);
    const sortedPieces = [...pack.pieces].sort((a, b) => (a.sortY ?? 0) - (b.sortY ?? 0));
    for (const p of sortedPieces) {
      if (!useSortedGridPieces && (p.name.startsWith('curb_') || p.name.startsWith('tile_grid_'))) continue;
      if (p.sw) {
        ctx.drawImage(p.img, p.sx, p.sy, p.sw, p.sh, p.drawX, p.drawY, p.drawW, p.drawH);
      } else {
        ctx.drawImage(p.img, p.drawX, p.drawY, p.drawW, p.drawH);
      }
    }
    if (!useSortedGridPieces) ctx.drawImage(state.cleanCurbs, 0, 0);
    if (state.movingTile) {
      const { ox, oy } = getTilePatchBounds(state.movingTile.toQ, state.movingTile.toR, state.movingTile.w, state.movingTile.d);
      ctx.drawImage(state.movingTile.imgCanvas, ox, oy);
    }
  }

  const minGx = room.minGx ?? 0;
  const minGy = room.minGy ?? 0;
  if (state.showGrid) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    for (let x = minGx; x <= room.cols; x++) {
      const a = isoToScreenFloat(x, minGy, F3_TW, F3_TH);
      const b = isoToScreenFloat(x, room.rows, F3_TW, F3_TH);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let y = minGy; y <= room.rows; y++) {
      const a = isoToScreenFloat(minGx, y, F3_TW, F3_TH);
      const b = isoToScreenFloat(room.cols, y, F3_TW, F3_TH);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  if (state.boundsMode) {
    drawIsoRect(
      minGx,
      minGy,
      room.cols - minGx,
      room.rows - minGy,
      'rgba(34, 197, 94, 0.08)',
      '#4ade80',
      `BOUNDS (${minGx}..${room.cols}, ${minGy}..${room.rows})`
    );
    const minPt = isoToScreenFloat(minGx, minGy, F3_TW, F3_TH);
    const maxPt = isoToScreenFloat(room.cols, room.rows, F3_TW, F3_TH);
    for (const [hp, lbl] of [
      [minPt, 'X0,Y0'],
      [maxPt, 'COLS,ROWS'],
    ]) {
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#bbf7d0';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, hp.x, hp.y - 9);
    }
  }

  if (state.moveTileMode && state.selectingMove) {
    const q0 = Math.min(state.selectingMove.startQ, state.selectingMove.endQ);
    const r0 = Math.min(state.selectingMove.startR, state.selectingMove.endR);
    const w = Math.abs(state.selectingMove.endQ - state.selectingMove.startQ) + 0.5;
    const d = Math.abs(state.selectingMove.endR - state.selectingMove.startR) + 0.5;
    drawIsoRect(q0, r0, w, d, 'rgba(56, 189, 248, 0.25)', '#38bdf8', `SELECT ${w}×${d}`);
  } else if ((state.moveTileMode || state.tileBrushMode || state.eraserMode) && state.hoverTile) {
    const w = state.moveTileMode ? state.moveSize.w : 1;
    const d = state.moveTileMode ? state.moveSize.d : 1;
    drawIsoRect(
      state.hoverTile.q,
      state.hoverTile.r,
      w,
      d,
      state.eraserMode ? 'rgba(239, 68, 68, 0.3)' : 'rgba(251, 191, 36, 0.25)',
      state.eraserMode ? '#ef4444' : '#fbbf24',
      state.moveTileMode
        ? `MOVE ${w}×${d}`
        : state.eraserMode
        ? 'ERASE'
        : state.selectedSeCap
        ? (state.selectedSeCap === 'ne' ? 'SE Curb (NE)' : 'SE Curb (SW)')
        : TILE_LABELS[state.selectedTileMask] || `#${state.selectedTileMask}`
    );
  }

  const isSel = (kind, i) => state.selected?.kind === kind && state.selected?.index === i;

  if (state.layers.furniture && pack) {
    pack.pieces.forEach((p, i) => {
      if (p.name.startsWith('curb_')) return;
      if (p.name.startsWith('tile_grid_') && !isSel('furniture', i)) return;
      const sel = isSel('furniture', i);
      const multi = state.multiSelectedFurniture.has(i);
      ctx.strokeStyle = sel ? '#fbbf24' : multi ? '#38bdf8' : 'rgba(244, 114, 182, 0.7)';
      ctx.lineWidth = sel || multi ? 2 : 1;
      ctx.strokeRect(p.drawX, p.drawY, p.drawW, p.drawH);
    });
  }

  if (state.layers.zbox && pack) {
    const edits = state.tileEdits[state.roomId] || [];
    pack.pieces.forEach((p, i) => {
      if (!p.box) return;
      if (p.name.startsWith('curb_')) {
        if (isCurbBoxErased(p.box, edits)) return;
        const sel = isSel('zbox', i);
        drawIsoRect(
          p.box.gx0,
          p.box.gy0,
          p.box.gx1 - p.box.gx0,
          p.box.gy1 - p.box.gy0,
          sel ? 'rgba(251,191,36,0.32)' : 'rgba(56, 189, 248, 0.16)',
          sel ? '#fbbf24' : '#38bdf8',
          p.name
        );
        return;
      }
      const sel = isSel('zbox', i);
      drawIsoRect(
        p.box.gx0,
        p.box.gy0,
        p.box.gx1 - p.box.gx0,
        p.box.gy1 - p.box.gy0,
        sel ? 'rgba(59,130,246,0.35)' : 'rgba(59,130,246,0.12)',
        sel ? '#fbbf24' : '#60a5fa',
        p.name
      );
      if (sel) {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.drawX, p.drawY, p.drawW, p.drawH);
        ctx.restore();
      }
    });
    edits.forEach((te, i) => {
      if (te.erase || (te.zLayer !== 'front' && typeof te.sortY !== 'number')) return;
      const b = getTileEditBox(te);
      drawIsoRect(
        b.gx0,
        b.gy0,
        b.gx1 - b.gx0,
        b.gy1 - b.gy0,
        'rgba(56, 189, 248, 0.22)',
        '#38bdf8',
        `z_tile_${i}`
      );
    });
  }

  if (state.layers.collider) {
    room.colliders.forEach((c, i) => {
      const sel = isSel('collider', i);
      drawIsoRect(
        c.gx,
        c.gy,
        c.gw,
        c.gd,
        sel ? 'rgba(239,68,68,0.42)' : 'rgba(239,68,68,0.22)',
        sel ? '#fbbf24' : '#ef4444',
        `C${i}`
      );
    });
  }

  if (state.layers.interactable) {
    room.interactables.forEach((z, i) => {
      const sel = isSel('interactable', i);
      drawIsoRect(
        z.gx,
        z.gy,
        z.gw,
        z.gd,
        sel ? 'rgba(45,212,191,0.35)' : 'rgba(45,212,191,0.16)',
        sel ? '#fbbf24' : '#2dd4bf',
        z.id.replace('breakroom_', '').replace('bullpen_', '')
      );
    });
  }

  if (state.layers.door) {
    room.doors.forEach((d, i) => {
      const sel = isSel('door', i);
      drawIsoRect(
        d.gx,
        d.gy,
        d.gw,
        d.gd,
        sel ? 'rgba(245,158,11,0.45)' : 'rgba(245,158,11,0.25)',
        sel ? '#fff' : '#f59e0b',
        d.label
      );
    });
  }

  if (state.layers.npc) {
    room.npcs.forEach((n, i) => {
      const sel = isSel('npc', i);
      const pt = isoToScreenFloat(n.gx, n.gy, F3_TW, F3_TH);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
      ctx.fillStyle = sel ? 'rgba(251,191,36,0.5)' : 'rgba(168,85,247,0.45)';
      ctx.fill();
      ctx.strokeStyle = sel ? '#fbbf24' : '#d8b4fe';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(n.name, pt.x, pt.y - 14);
    });
  }

  if (state.selected?.kind === 'tile') {
    const te = getSelectedObj();
    if (te && !te.erase) {
      const q = te.type === 'move' ? te.toQ : te.q;
      const r = te.type === 'move' ? te.toR : te.r;
      const w = te.type === 'move' ? (te.w ?? 1) : 1;
      const d = te.type === 'move' ? (te.d ?? 1) : 1;
      drawIsoRect(q, r, w, d, 'rgba(251, 191, 36, 0.28)', '#fbbf24', te.zLayer === 'front' ? `Z:${te.sortY ?? 'auto'}` : 'BACK');
    }
  }

  if (state.selected && state.selected.kind !== 'npc' && state.selected.kind !== 'furniture' && state.selected.kind !== 'tile') {
    const obj = getSelectedObj();
    if (obj) {
      const gx1 = obj.gx1 !== undefined ? obj.gx1 : obj.gx + obj.gw;
      const gy1 = obj.gy1 !== undefined ? obj.gy1 : obj.gy + obj.gd;
      const hp = isoToScreenFloat(gx1, gy1, F3_TW, F3_TH);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(hp.x - 5, hp.y - 5, 10, 10);
      ctx.strokeStyle = '#0f172a';
      ctx.strokeRect(hp.x - 5, hp.y - 5, 10, 10);
    }
  }
}

function syncSelectedZBoxToTile() {
  if (state.selected?.kind !== 'zbox') return;
  const pack = getPack();
  const piece = pack?.pieces[state.selected.index];
  if (!piece || !piece.box) return;
  if (piece.tileRef) {
    piece.tileRef.box = { ...piece.box };
    piece.tileRef.sortY = getTileDefaultSortY({ ...piece.tileRef, box: piece.box });
  } else if (piece.name.startsWith('curb_')) {
    piece.sortY = Math.round(isoToScreenFloat(piece.box.gx1, piece.box.gy1, F3_TW, F3_TH).y);
  }
}

function getSelectedObj() {
  if (!state.selected) return null;
  const room = getRoom();
  const pack = getPack();
  const { kind, index } = state.selected;
  if (kind === 'tile') return state.tileEdits[state.roomId]?.[index];
  if (kind === 'collider') return room.colliders[index];
  if (kind === 'interactable') return room.interactables[index];
  if (kind === 'door') return room.doors[index];
  if (kind === 'npc') return room.npcs[index];
  if (kind === 'furniture') return pack?.pieces[index];
  if (kind === 'zbox') return pack?.pieces[index]?.box;
  return null;
}

function refreshSidebar() {
  const items = getItemsForList();
  objCount.textContent = items.length;
  objectList.innerHTML = '';
  items.forEach((it) => {
    const div = document.createElement('div');
    div.className =
      'list-item' +
      ((state.selected?.kind === it.kind && state.selected?.index === it.index) ||
      (it.kind === 'furniture' && state.multiSelectedFurniture.has(it.index))
        ? ' selected'
        : '');
    div.innerHTML = `<span>${it.label}</span><span class="tag ${it.kind}">${it.kind}</span>`;
    div.onclick = (e) => {
      if (e.shiftKey && it.kind === 'furniture') {
        if (state.selected?.kind === 'furniture') state.multiSelectedFurniture.add(state.selected.index);
        if (state.multiSelectedFurniture.has(it.index)) state.multiSelectedFurniture.delete(it.index);
        else state.multiSelectedFurniture.add(it.index);
      } else {
        state.multiSelectedFurniture.clear();
      }
      state.selected = { kind: it.kind, index: it.index };
      refreshSidebar();
      render();
    };
    objectList.appendChild(div);
  });

  const obj = getSelectedObj();
  if (!obj) {
    inspectorBody.innerHTML =
      '<div style="color:#64748b;">Use Wall/Floor Brush or Eraser to paint/remove walls, floors, and curbs, or click any object/furniture to move it.</div>';
  } else {
    const keys = Object.keys(obj).filter((k) => typeof obj[k] === 'number' || typeof obj[k] === 'string');
    const zOwner = state.selected.kind === 'zbox' ? getPack()?.pieces[state.selected.index] : null;
    inspectorBody.innerHTML = `${
      zOwner
        ? `<div style="font-size:11px;color:#93c5fd;margin-bottom:6px;">Owner: <strong style="color:#f472b6;">${zOwner.name}</strong> (sortY: ${zOwner.sortY ?? 'auto'})</div>`
        : ''
    }<div class="form-grid">${keys
      .map(
        (k) => `
      <div class="field">
        <label>${k}</label>
        <input data-key="${k}" type="${typeof obj[k] === 'number' ? 'number' : 'text'}" step="${state.selected.kind === 'furniture' || k === 'sortY' ? '1' : '0.05'}" value="${obj[k]}" />
      </div>`
      )
      .join('')}</div>${
      state.selected.kind === 'tile'
        ? `<div style="display:flex;gap:6px;margin-top:8px;">
            <button id="tileZFront" class="primary" style="flex:1;">Z-Sort (Front)</button>
            <button id="tileZBack" style="flex:1;">Backdrop (Back)</button>
          </div>`
        : state.selected.kind === 'furniture'
        ? `<div style="display:flex;gap:4px;margin-top:8px;flex-wrap:wrap;">
            <button data-znudge="-40" style="flex:1;min-width:42px;">Z -40</button>
            <button data-znudge="-10" style="flex:1;min-width:42px;">Z -10</button>
            <button data-znudge="-1" style="flex:1;min-width:36px;">-1</button>
            <button data-znudge="1" style="flex:1;min-width:36px;">+1</button>
            <button data-znudge="10" style="flex:1;min-width:42px;">+10</button>
            <button data-znudge="40" style="flex:1;min-width:42px;">+40</button>
            ${
              obj.tileRef
                ? `<button id="tileAutoZBtn" style="flex:1;min-width:56px;">Auto Z</button>
                   <button id="tileToFurnBtn" class="primary" style="flex:1 1 100%;margin-top:2px;">Treat as Furniture</button>`
                : ''
            }
          </div>`
        : ''
    }`;
    if (state.selected.kind === 'furniture') {
      inspectorBody.querySelectorAll('button[data-znudge]').forEach((btn) => {
        btn.onclick = () => {
          const delta = parseInt(btn.dataset.znudge, 10) || 0;
          const nextSort = Math.round((obj.sortY ?? 0) + delta);
          obj.sortY = nextSort;
          if (obj.tileRef) obj.tileRef.sortY = nextSort;
          saveOverrides();
          refreshSidebar();
          render();
        };
      });
    }
    if (state.selected.kind === 'furniture' && obj.tileRef) {
      document.getElementById('tileAutoZBtn').onclick = () => {
        delete obj.tileRef.sortY;
        obj.sortY = getTileDefaultSortY(obj.tileRef);
        saveOverrides();
        refreshSidebar();
        render();
      };
      document.getElementById('tileToFurnBtn').onclick = () => {
        const grid = state.tileGrids[state.roomId];
        const pack = getPack();
        if (!Array.isArray(grid) || !pack) return;
        const tIdx = grid.indexOf(obj.tileRef);
        if (tIdx >= 0) grid.splice(tIdx, 1);
        const srcUrl = obj.tileRef.customSrc || '';
        const newPiece = {
          name: (srcUrl.split('/').pop() || 'barrier').replace('.png', '') + ` #${pack.pieces.length + 1}`,
          src: srcUrl,
          isCustom: true,
          img: obj.img,
          drawX: obj.drawX,
          drawY: obj.drawY,
          drawW: obj.drawW,
          drawH: obj.drawH,
          sortY: obj.sortY,
          box: obj.box ? { ...obj.box } : { gx0: obj.tileRef.q, gy0: obj.tileRef.r, gx1: obj.tileRef.q + 1, gy1: obj.tileRef.r + 1 },
        };
        pack.pieces.push(newPiece);
        state.selected = { kind: 'furniture', index: pack.pieces.indexOf(newPiece) };
        saveOverrides();
        refreshSidebar();
        render();
      };
    }
    if (state.selected.kind === 'tile') {
      const q = obj.type === 'move' ? obj.toQ : obj.q;
      const r = obj.type === 'move' ? obj.toR : obj.r;
      const w = obj.type === 'move' ? (obj.w ?? 1) : 1;
      const d = obj.type === 'move' ? (obj.d ?? 1) : 1;
      document.getElementById('tileZFront').onclick = () => {
        obj.zLayer = 'front';
        if (typeof obj.sortY !== 'number') {
          obj.sortY = Math.round(isoToScreenFloat(q + w, r + d, F3_TW, F3_TH).y + 18);
        }
        saveOverrides();
        refreshSidebar();
        render();
      };
      document.getElementById('tileZBack').onclick = () => {
        obj.zLayer = 'back';
        delete obj.sortY;
        saveOverrides();
        refreshSidebar();
        render();
      };
    }
    inspectorBody.querySelectorAll('input').forEach((inp) => {
      inp.oninput = () => {
        const k = inp.dataset.key;
        const prev = obj[k];
        const next = inp.type === 'number' ? parseFloat(inp.value) || 0 : inp.value;
        obj[k] = next;
        if (state.selected?.kind === 'furniture' && k === 'sortY' && obj.tileRef && typeof next === 'number') {
          obj.tileRef.sortY = next;
        }
        if (state.selected?.kind === 'furniture' && (k === 'drawX' || k === 'drawY') && typeof prev === 'number' && typeof next === 'number') {
          const delta = next - prev;
          const dsx = k === 'drawX' ? delta : 0;
          const dsy = k === 'drawY' ? delta : 0;
          const g0 = screenToIso(0, 0, F3_TW, F3_TH);
          const g1 = screenToIso(dsx, dsy, F3_TW, F3_TH);
          const dgx = g1.gx - g0.gx;
          const dgy = g1.gy - g0.gy;
          const grp = document.getElementById('moveOverlapGroupToggle')?.checked ? getOverlappingFurnitureGroup(obj) : [obj];
          for (const piece of grp) {
            if (piece !== obj) piece[k] = (piece[k] ?? 0) + delta;
            if (dsy !== 0 && typeof piece.sortY === 'number') piece.sortY += dsy;
            if (piece.box) {
              piece.box.gx0 = round2(piece.box.gx0 + dgx);
              piece.box.gy0 = round2(piece.box.gy0 + dgy);
              piece.box.gx1 = round2(piece.box.gx1 + dgx);
              piece.box.gy1 = round2(piece.box.gy1 + dgy);
            }
          }
          if (dsy !== 0) {
            const sortInp = inspectorBody.querySelector('input[data-key="sortY"]');
            if (sortInp) sortInp.value = obj.sortY;
          }
        }
        if (state.selected?.kind === 'door' && typeof prev === 'number' && typeof next === 'number') {
          const delta = round2(next - prev);
          if (k === 'gx' && obj.drawGx !== undefined) obj.drawGx = round2(obj.drawGx + delta);
          if (k === 'gy' && obj.drawGy !== undefined) obj.drawGy = round2(obj.drawGy + delta);
          if (k === 'gw' && obj.drawGw !== undefined) obj.drawGw = Math.max(0.15, round2(obj.drawGw + delta));
          if (k === 'gd' && obj.drawGd !== undefined) obj.drawGd = Math.max(0.15, round2(obj.drawGd + delta));
        }
        syncSelectedZBoxToTile();
        updateExport();
        saveOverrides();
        render();
      };
    });
  }
  updateExport();
}

function updateExport() {
  const room = getRoom();
  const pack = getPack();
  const furniturePositions = pack
    ? pack.pieces
        .filter((p) => !p.name.startsWith('curb_') && !p.name.startsWith('tile_grid_'))
        .map((p) => ({
          name: p.name,
          drawX: p.drawX,
          drawY: p.drawY,
          sortY: p.sortY,
          ...(p.groupId ? { groupId: p.groupId } : {}),
        }))
    : [];
  exportBox.value = JSON.stringify(
    {
      minGx: room.minGx ?? 0,
      minGy: room.minGy ?? 0,
      cols: room.cols,
      rows: room.rows,
      tileEdits: state.tileEdits[state.roomId],
      furniturePositions,
      colliders: room.colliders,
      npcs: room.npcs,
      interactables: room.interactables,
      doors: room.doors,
    },
    null,
    2
  );
}

function canvasToIso(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
  return { sx, sy, ...screenToIso(sx, sy, F3_TW, F3_TH) };
}

function updateGridAutoTile(grid, targetQ, targetR, addFloor, kitId) {
  // Collect existing floor vertices from layer-0 full-floor tiles (mask 15)
  const floorSet = new Set();
  for (const t of grid) {
    if (t.layer === 0 && t.mask === 15) {
      floorSet.add(`${t.q},${t.r}`);
    }
  }
  const key = `${targetQ},${targetR}`;
  if (addFloor) floorSet.add(key);
  else floorSet.delete(key);

  // Recompute layer-0 tiles around all floor cells
  const isFloor = (vq, vr) => floorSet.has(`${vq},${vr}`) || floorSet.has(`${vq - 1},${vr}`) || floorSet.has(`${vq},${vr - 1}`) || floorSet.has(`${vq - 1},${vr - 1}`);
  // Simpler: a cell (q, r) is inside floorSet if (q, r) is in floorSet, and its 4 vertices determine marching-squares
  const hasCell = (cq, cr) => floorSet.has(`${cq},${cr}`);
  const minQ = Math.min(...[...floorSet].map((s) => parseFloat(s.split(',')[0])), targetQ) - 1;
  const maxQ = Math.max(...[...floorSet].map((s) => parseFloat(s.split(',')[0])), targetQ) + 1;
  const minR = Math.min(...[...floorSet].map((s) => parseFloat(s.split(',')[1])), targetR) - 1;
  const maxR = Math.max(...[...floorSet].map((s) => parseFloat(s.split(',')[1])), targetR) + 1;

  const kept = grid.filter((t) => t.layer !== 0);
  for (let q = minQ; q <= maxQ; q++) {
    for (let r = minR; r <= maxR; r++) {
      const nw = hasCell(q, r) ? 8 : 0;
      const ne = hasCell(q + 1, r) ? 4 : 0;
      const sw = hasCell(q, r + 1) ? 2 : 0;
      const se = hasCell(q + 1, r + 1) ? 1 : 0;
      const mask = nw | ne | sw | se;
      if (mask === 0) continue;
      const isCurb = [10, 12, 14].includes(mask);
      kept.push({ q, r, layer: 0, kit: kitId, mask, zLayer: isCurb ? 'front' : 'back' });
    }
  }
  state.tileGrids[state.roomId] = kept;
}

function pushGridUndo(roomId = state.roomId) {
  const grid = state.tileGrids[roomId];
  if (!Array.isArray(grid)) return;
  const stack = (state.tileGridUndo[roomId] ||= []);
  stack.push(grid.map((t) => ({ ...t })));
  if (stack.length > 50) stack.shift();
}

function getBrushCoord(pt) {
  if (Array.isArray(state.tileGrids[state.roomId]) && (state.eraserMode || state.eyedropperMode || state.brushStep === 1)) {
    return { q: Math.floor(pt.gx), r: Math.floor(pt.gy) };
  }
  return { q: snapBrush(pt.gx - 0.5), r: snapBrush(pt.gy - 0.5) };
}

function paintAt(pt) {
  let { q, r } = getBrushCoord(pt);
  const kitId = getActiveKitId();
  const isPlain = kitId === 'plain_v2';
  const key = `${q},${r},${state.stackLayer},${state.eraserMode ? 'E' : (state.selectedCustomTile ? `C${state.selectedCustomTile.src}` : state.selectedPosterIdx !== null ? `P${state.selectedPosterIdx}` : state.selectedDoorIdx !== null ? `D${state.selectedDoorIdx}` : isPlain ? `T${state.selectedTerrainId}` : state.selectedSeCap ? `SC${state.selectedSeCap}` : state.selectedTileMask)}`;
  if (state.lastPaintKey === key) return;
  state.lastPaintKey = key;

  if (!state.eraserMode && state.selectedCustomTile && document.getElementById('tileAsFurnitureToggle')?.checked) {
    const pack = getPack();
    const ct = state.selectedCustomTile;
    const img = state.kitImages._customImgs?.[ct.src];
    if (pack && img) {
      const bot = isoToScreen(q + 1, r + 1, F3_TW, F3_TH);
      const is2x2 = img.width === 128;
      const drawX = is2x2 ? bot.x - 64 : bot.x - 32;
      const drawY = is2x2 ? bot.y - 32 : bot.y - 128;
      const piece = {
        name: `${ct.label} #${pack.pieces.length + 1}`,
        src: ct.src,
        isCustom: true,
        img,
        drawX,
        drawY,
        drawW: img.width || 64,
        drawH: img.height || 128,
        sortY: bot.y + 18,
        box: { gx0: q, gy0: r, gx1: q + (is2x2 ? 2 : 1), gy1: r + (is2x2 ? 2 : 1) },
      };
      pack.pieces.push(piece);
      if (!state.layers.furniture) {
        state.layers.furniture = true;
        document.getElementById('layerFurniture')?.classList.add('active');
      }
      state.selected = { kind: 'furniture', index: pack.pieces.indexOf(piece) };
      saveOverrides();
      refreshSidebar();
      render();
      return;
    }
  }

  const grid = state.tileGrids[state.roomId];
  if (Array.isArray(grid)) {
    pushGridUndo();
    if (!state.eraserMode && !state.selectedCustomTile && state.selectedDoorIdx === null && state.selectedPosterIdx === null && state.autoTile && state.stackLayer === 0 && !isPlain && state.selectedTileMask === 15) {
      updateGridAutoTile(grid, Math.round(q), Math.round(r), true, kitId);
    } else {
      const findBestAt = (cq, cr) => {
        const tileLayer = state.selectedCustomTile?.layer ?? state.stackLayer;
        let found = grid.findIndex((t) => t.q === cq && t.r === cr && t.layer === tileLayer);
        if (state.eraserMode && found < 0) {
          let bestLayer = -1;
          grid.forEach((t, i) => {
            if (t.q === cq && t.r === cr && t.layer >= bestLayer) {
              bestLayer = t.layer;
              found = i;
            }
          });
        }
        return found;
      };
      let idx = findBestAt(q, r);
      if (state.eraserMode && idx < 0) {
        const hq = snapHalf(pt.gx - 0.5);
        const hr = snapHalf(pt.gy - 0.5);
        idx = findBestAt(hq, hr);
      }
      if (idx >= 0) grid.splice(idx, 1);
      if (!state.eraserMode) {
        const isCurb = state.selectedCustomTile ? state.selectedCustomTile.isCurb : (state.selectedDoorIdx === null && state.selectedPosterIdx === null && !isPlain && (state.selectedSeCap || [8, 10, 12, 14].includes(state.selectedTileMask)));
        const tile = {
          q,
          r,
          layer: state.selectedCustomTile?.layer ?? state.stackLayer,
          kit: kitId,
          zLayer: isCurb ? 'front' : 'back',
        };
        if (state.selectedCustomTile) tile.customSrc = state.selectedCustomTile.src;
        else if (state.selectedPosterIdx !== null) tile.posterIdx = state.selectedPosterIdx;
        else if (state.selectedDoorIdx !== null) tile.doorIdx = state.selectedDoorIdx;
        else if (isPlain) tile.terrainId = state.selectedTerrainId;
        else if (state.selectedSeCap) {
          tile.mask = 10;
          tile.seCap = state.selectedSeCap;
        } else tile.mask = state.selectedTileMask;
        grid.push(tile);
      }
    }
    updateExport();
    saveOverrides();
    refreshSidebar();
    render();
    return;
  }

  if (state.eraserMode) {
    const { topPad, botPad } = getErasePads(q, r, getRoom());
    state.tileEdits[state.roomId].push({ q, r, erase: true, topPad, botPad });
  } else {
    const isCurb = state.selectedCustomTile ? state.selectedCustomTile.isCurb : (state.selectedDoorIdx === null && state.selectedPosterIdx === null && !isPlain && (state.selectedSeCap || [8, 10, 12, 14].includes(state.selectedTileMask)));
    const te = { q, r, kit: kitId, zLayer: isCurb ? 'front' : 'back' };
    if (state.selectedCustomTile) te.customSrc = state.selectedCustomTile.src;
    else if (state.selectedPosterIdx !== null) te.posterIdx = state.selectedPosterIdx;
    else if (state.selectedDoorIdx !== null) te.doorIdx = state.selectedDoorIdx;
    else if (isPlain) te.terrainId = state.selectedTerrainId;
    else if (state.selectedSeCap) {
      te.mask = 10;
      te.seCap = state.selectedSeCap;
    } else te.mask = state.selectedTileMask;
    if (isCurb) {
      te.sortY = getTileDefaultSortY(te);
    }
    state.tileEdits[state.roomId].push(te);
  }
  updateExport();
  saveOverrides();
  refreshSidebar();
  render();
}

function getMoveHoverOrigin(pt) {
  return {
    q: snapHalf(pt.gx - state.moveSize.w / 2),
    r: snapHalf(pt.gy - state.moveSize.d / 2),
  };
}

function updateMoveSizeUI() {
  const wrap = document.getElementById('moveSizeControls');
  const lbl = document.getElementById('moveSizeLabel');
  if (wrap) wrap.style.display = state.moveTileMode ? 'inline-flex' : 'none';
  if (lbl) lbl.textContent = `${state.moveSize.w}×${state.moveSize.d}`;
}

function updateBoundsUI() {
  const wrap = document.getElementById('boundsControls');
  if (wrap) wrap.style.display = state.boundsMode ? 'inline-flex' : 'none';
  const room = getRoom();
  const minXEl = document.getElementById('boundMinX');
  const minYEl = document.getElementById('boundMinY');
  const colsEl = document.getElementById('boundCols');
  const rowsEl = document.getElementById('boundRows');
  if (minXEl) minXEl.value = room.minGx ?? 0;
  if (minYEl) minYEl.value = room.minGy ?? 0;
  if (colsEl) colsEl.value = room.cols;
  if (rowsEl) rowsEl.value = room.rows;
}

function getOverlappingFurnitureGroup(p) {
  const pack = getPack();
  if (!pack || !p?.box || p.name.startsWith('curb_') || p.name.startsWith('tile_grid_') || (p.sortY ?? 999) <= 30) {
    return p ? [p] : [];
  }
  const furn = pack.pieces.filter((fp) => fp.box && !fp.name.startsWith('curb_') && !fp.name.startsWith('tile_grid_') && (fp.sortY ?? 999) > 30);
  // If piece has an explicit manual groupId, move ONLY members of that groupId (never transitively chain across the room)
  if (p.groupId) {
    return furn.filter((cand) => cand.groupId === p.groupId);
  }
  // Otherwise only direct (1-hop) overlapping neighbors, never a full-map transitive chain
  return furn.filter(
    (cand) =>
      cand === p ||
      (p.box.gx0 < cand.box.gx1 - 0.02 &&
        p.box.gx1 > cand.box.gx0 + 0.02 &&
        p.box.gy0 < cand.box.gy1 - 0.02 &&
        p.box.gy1 > cand.box.gy0 + 0.02)
  );
}

canvas.addEventListener('mousedown', (e) => {
  const pt = canvasToIso(e);
  if (state.boundsMode) {
    const room = getRoom();
    const minGx = room.minGx ?? 0;
    const minGy = room.minGy ?? 0;
    const minPt = isoToScreenFloat(minGx, minGy, F3_TW, F3_TH);
    const maxPt = isoToScreenFloat(room.cols, room.rows, F3_TW, F3_TH);
    if (Math.hypot(pt.sx - minPt.x, pt.sy - minPt.y) <= 12) {
      state.boundsDrag = 'min';
      return;
    }
    if (Math.hypot(pt.sx - maxPt.x, pt.sy - maxPt.y) <= 12) {
      state.boundsDrag = 'max';
      return;
    }
  }
  if (state.moveTileMode) {
    if (e.shiftKey) {
      const sq = snapFloorHalf(pt.gx);
      const sr = snapFloorHalf(pt.gy);
      state.selectingMove = { startQ: sq, startR: sr, endQ: sq, endR: sr };
      render();
      return;
    }
    const { q, r } = getMoveHoverOrigin(pt);
    const { w, d } = state.moveSize;
    const patch = captureTilePatch(q, r, w, d, [state.cleanBackdrop, state.cleanCurbs]);
    state.movingTile = { fromQ: q, fromR: r, toQ: q, toR: r, w, d, imgCanvas: patch };
    render();
    return;
  }
  if (state.eyedropperMode) {
    const grid = state.tileGrids[state.roomId];
    if (Array.isArray(grid)) {
      let matches = grid
        .filter((t) => pt.gx >= t.q && pt.gx < t.q + (t.w ?? 1) && pt.gy >= t.r && pt.gy < t.r + (t.d ?? 1))
        .sort((a, b) => (b.layer ?? 0) - (a.layer ?? 0));
      if (!matches.length) {
        let best = null;
        let bestD = 1.2;
        for (const t of grid) {
          const d = Math.hypot(t.q + 0.5 - pt.gx, t.r + 0.5 - pt.gy);
          if (d < bestD) {
            bestD = d;
            best = t;
          }
        }
        if (best) matches = [best];
      }
      if (matches[0]) {
        const picked = matches[0];
        const kitId = picked.kit || getActiveKitId();
        state.roomKits[state.roomId] = kitId;
        kitSelect.value = kitId;
        state.stackLayer = picked.layer ?? 0;
        document.getElementById('stackLayerLabel').textContent = state.stackLayer;
        state.pickedTileRef = { roomId: state.roomId, q: picked.q, r: picked.r, layer: picked.layer ?? 0 };
        state.selectedDoorIdx = null;
        state.selectedPosterIdx = null;
        state.selectedSeCap = null;
        if (picked.customSrc) {
          const clean = picked.customSrc.split('?')[0];
          const found = [...persistedKitTiles, ...state.userCustomTiles].find((t) => t.src.split('?')[0] === clean);
          state.selectedCustomTile = found || {
            kit: kitId,
            label: clean.split('/').pop().replace('.png', ''),
            src: clean,
            isCurb: picked.zLayer === 'front',
            layer: picked.layer ?? 0,
          };
        } else {
          state.selectedCustomTile = null;
          if (picked.terrainId) state.selectedTerrainId = picked.terrainId;
          else state.selectedTileMask = picked.mask ?? 15;
        }
        loadKitImage(kitId).then(() => {
          updateSelectedTileLabel();
          buildTilePalette();
          render();
        });
      }
    }
    state.eyedropperMode = false;
    document.getElementById('toggleEyedropper')?.classList.remove('active');
    return;
  }
  if (state.tileBrushMode || state.eraserMode) {
    state.isPainting = true;
    state.lastPaintKey = null;
    paintAt(pt);
    return;
  }

  if (state.selected?.kind === 'tile') {
    const te = getSelectedObj();
    if (te && !te.erase) {
      const q = te.type === 'move' ? te.toQ : te.q;
      const r = te.type === 'move' ? te.toR : te.r;
      const w = te.type === 'move' ? (te.w ?? 1) : 1;
      const d = te.type === 'move' ? (te.d ?? 1) : 1;
      drawIsoRect(q, r, w, d, 'rgba(251, 191, 36, 0.28)', '#fbbf24', te.zLayer === 'front' ? `Z:${te.sortY ?? 'auto'}` : 'BACK');
    }
  }

  if (state.selected && state.selected.kind !== 'npc' && state.selected.kind !== 'furniture' && state.selected.kind !== 'tile') {
    const obj = getSelectedObj();
    if (obj) {
      const gx1 = obj.gx1 !== undefined ? obj.gx1 : obj.gx + obj.gw;
      const gy1 = obj.gy1 !== undefined ? obj.gy1 : obj.gy + obj.gd;
      const hp = isoToScreenFloat(gx1, gy1, F3_TW, F3_TH);
      if (Math.hypot(pt.sx - hp.x, pt.sy - hp.y) <= 10) {
        state.drag = { mode: 'resize', startGx: pt.gx, startGy: pt.gy, orig: { ...obj } };
        return;
      }
    }
  }

  const rawItems = getItemsForList().reverse();
  const items = e.shiftKey && state.layers.furniture
    ? [...rawItems.filter((it) => it.kind === 'furniture'), ...rawItems.filter((it) => it.kind !== 'furniture')]
    : rawItems;
  for (const it of items) {
    if (it.kind === 'npc') {
      const np = isoToScreenFloat(it.obj.gx, it.obj.gy, F3_TW, F3_TH);
      if (Math.hypot(pt.sx - np.x, pt.sy - np.y) <= 14) {
        state.selected = { kind: it.kind, index: it.index };
        state.drag = { mode: 'move', startGx: pt.gx, startGy: pt.gy, orig: { ...it.obj } };
        refreshSidebar();
        render();
        return;
      }
    } else if (it.kind === 'furniture') {
      const p = it.obj;
      if (pt.sx >= p.drawX && pt.sx <= p.drawX + p.drawW && pt.sy >= p.drawY && pt.sy <= p.drawY + p.drawH) {
        if (e.shiftKey) {
          if (state.selected?.kind === 'furniture') state.multiSelectedFurniture.add(state.selected.index);
          if (state.multiSelectedFurniture.has(it.index)) state.multiSelectedFurniture.delete(it.index);
          else state.multiSelectedFurniture.add(it.index);
          state.selected = { kind: it.kind, index: it.index };
          refreshSidebar();
          render();
          return;
        } else {
          state.multiSelectedFurniture.clear();
        }
        state.selected = { kind: it.kind, index: it.index };
        const moveGrp = document.getElementById('moveOverlapGroupToggle')?.checked;
        const grp = moveGrp ? getOverlappingFurnitureGroup(p) : [p];
        const groupOrig = grp.length > 1
          ? grp.map((piece) => ({ piece, drawX: piece.drawX, drawY: piece.drawY, sortY: piece.sortY, box: piece.box ? { ...piece.box } : null }))
          : null;
        state.drag = {
          mode: 'move',
          startSx: pt.sx,
          startSy: pt.sy,
          startGx: pt.gx,
          startGy: pt.gy,
          orig: { ...p },
          origBox: p.box ? { ...p.box } : null,
          groupOrig,
        };
        refreshSidebar();
        render();
        return;
      }
    } else {
      const x0 = it.obj.gx0 ?? it.obj.gx;
      const y0 = it.obj.gy0 ?? it.obj.gy;
      const x1 = it.obj.gx1 ?? x0 + it.obj.gw;
      const y1 = it.obj.gy1 ?? y0 + it.obj.gd;
      if (pt.gx >= x0 && pt.gx <= x1 && pt.gy >= y0 && pt.gy <= y1) {
        state.selected = { kind: it.kind, index: it.index };
        state.drag = { mode: 'move', startGx: pt.gx, startGy: pt.gy, orig: { ...it.obj } };
        refreshSidebar();
        render();
        return;
      }
    }
  }
  state.selected = null;
  refreshSidebar();
  render();
});

window.addEventListener('mousemove', (e) => {
  const pt = canvasToIso(e);
  coordStatus.textContent = `gx: ${pt.gx.toFixed(2)}, gy: ${pt.gy.toFixed(2)}`;
  if (state.boundsDrag) {
    const room = getRoom();
    if (state.boundsDrag === 'min') {
      room.minGx = Math.min(room.cols - 1, snapHalf(pt.gx));
      room.minGy = Math.min(room.rows - 1, snapHalf(pt.gy));
    } else {
      room.cols = Math.max((room.minGx ?? 0) + 1, snapHalf(pt.gx));
      room.rows = Math.max((room.minGy ?? 0) + 1, snapHalf(pt.gy));
    }
    updateBoundsUI();
    updateExport();
    render();
    return;
  }
  if (state.moveTileMode) {
    if (state.selectingMove) {
      state.selectingMove.endQ = snapFloorHalf(pt.gx);
      state.selectingMove.endR = snapFloorHalf(pt.gy);
      render();
      return;
    }
    state.hoverTile = getMoveHoverOrigin(pt);
    if (state.movingTile) {
      state.movingTile.toQ = state.hoverTile.q;
      state.movingTile.toR = state.hoverTile.r;
    }
    render();
    return;
  }
  if (state.eyedropperMode) {
    state.hoverTile = getBrushCoord(pt);
    render();
    return;
  }
  if (state.tileBrushMode || state.eraserMode) {
    state.hoverTile = getBrushCoord(pt);
    if (state.isPainting) paintAt(pt);
    else render();
    return;
  }
  if (!state.drag || !state.selected) return;
  const obj = getSelectedObj();
  if (!obj) return;
  if (state.selected.kind === 'furniture') {
    const dsx = Math.round(pt.sx - state.drag.startSx);
    const dsy = Math.round(pt.sy - state.drag.startSy);
    const g0 = screenToIso(0, 0, F3_TW, F3_TH);
    const g1 = screenToIso(dsx, dsy, F3_TW, F3_TH);
    const dgx = g1.gx - g0.gx;
    const dgy = g1.gy - g0.gy;
    if (Array.isArray(state.drag.groupOrig)) {
      for (const item of state.drag.groupOrig) {
        item.piece.drawX = item.drawX + dsx;
        item.piece.drawY = item.drawY + dsy;
        item.piece.sortY = item.sortY + dsy;
        if (item.piece.box && item.box) {
          item.piece.box.gx0 = round2(item.box.gx0 + dgx);
          item.piece.box.gy0 = round2(item.box.gy0 + dgy);
          item.piece.box.gx1 = round2(item.box.gx1 + dgx);
          item.piece.box.gy1 = round2(item.box.gy1 + dgy);
        }
      }
    } else {
      obj.drawX = state.drag.orig.drawX + dsx;
      obj.drawY = state.drag.orig.drawY + dsy;
      obj.sortY = state.drag.orig.sortY + dsy;
      if (obj.box && state.drag.origBox) {
        obj.box.gx0 = round2(state.drag.origBox.gx0 + dgx);
        obj.box.gy0 = round2(state.drag.origBox.gy0 + dgy);
        obj.box.gx1 = round2(state.drag.origBox.gx1 + dgx);
        obj.box.gy1 = round2(state.drag.origBox.gy1 + dgy);
      }
    }
    refreshSidebar();
    render();
    return;
  }
  const dx = round2(pt.gx - state.drag.startGx);
  const dy = round2(pt.gy - state.drag.startGy);
  if (state.drag.mode === 'move') {
    if (obj.gx0 !== undefined) {
      obj.gx0 = round2(state.drag.orig.gx0 + dx);
      obj.gy0 = round2(state.drag.orig.gy0 + dy);
      obj.gx1 = round2(state.drag.orig.gx1 + dx);
      obj.gy1 = round2(state.drag.orig.gy1 + dy);
    } else {
      obj.gx = round2(state.drag.orig.gx + dx);
      obj.gy = round2(state.drag.orig.gy + dy);
      if (obj.drawGx !== undefined) obj.drawGx = round2(state.drag.orig.drawGx + dx);
      if (obj.drawGy !== undefined) obj.drawGy = round2(state.drag.orig.drawGy + dy);
    }
  } else if (state.drag.mode === 'resize') {
    if (obj.gx1 !== undefined) {
      obj.gx1 = Math.max(round2(obj.gx0 + 0.15), round2(state.drag.orig.gx1 + dx));
      obj.gy1 = Math.max(round2(obj.gy0 + 0.15), round2(state.drag.orig.gy1 + dy));
    } else {
      obj.gw = Math.max(0.15, round2(state.drag.orig.gw + dx));
      obj.gd = Math.max(0.15, round2(state.drag.orig.gd + dy));
      if (obj.drawGw !== undefined) obj.drawGw = Math.max(0.15, round2(state.drag.orig.drawGw + dx));
      if (obj.drawGd !== undefined) obj.drawGd = Math.max(0.15, round2(state.drag.orig.drawGd + dy));
    }
  }
  syncSelectedZBoxToTile();
  refreshSidebar();
  render();
});

window.addEventListener('mouseup', () => {
  if (state.boundsDrag) {
    state.boundsDrag = null;
    saveOverrides();
    render();
  }
  if (state.selectingMove) {
    state.moveSize.w = Math.min(8, Math.max(0.5, Math.abs(state.selectingMove.endQ - state.selectingMove.startQ) + 0.5));
    state.moveSize.d = Math.min(8, Math.max(0.5, Math.abs(state.selectingMove.endR - state.selectingMove.startR) + 0.5));
    state.selectingMove = null;
    updateMoveSizeUI();
    render();
  }
  if (state.movingTile) {
    const mt = state.movingTile;
    if (mt.fromQ !== mt.toQ || mt.fromR !== mt.toR) {
      const pack = getPack();
      const overlapsCurb = pack?.pieces.some(
        (p) =>
          p.name.startsWith('curb_') &&
          p.box &&
          p.box.gx1 > mt.fromQ &&
          p.box.gx0 < mt.fromQ + mt.w &&
          p.box.gy1 > mt.fromR &&
          p.box.gy0 < mt.fromR + mt.d
      );
      const edit = {
        type: 'move',
        fromQ: mt.fromQ,
        fromR: mt.fromR,
        toQ: mt.toQ,
        toR: mt.toR,
        w: mt.w,
        d: mt.d,
      };
      if (overlapsCurb) {
        edit.zLayer = 'front';
        edit.sortY = Math.round(isoToScreenFloat(mt.toQ + mt.w, mt.toR + mt.d, F3_TW, F3_TH).y + 18);
      }
      state.tileEdits[state.roomId].push(edit);
      updateExport();
      saveOverrides();
      refreshSidebar();
    }
    state.movingTile = null;
    render();
  }
  if (state.drag) saveOverrides();
  state.drag = null;
  state.isPainting = false;
  state.lastPaintKey = null;
});

function syncKitAndMapButtons() {
  kitSelect.value = getActiveKitId();
  document.getElementById('deleteMapBtn').style.display = state.customMaps[state.roomId] ? 'inline-block' : 'none';
}

function addRoomOptionIfMissing(rid, label) {
  if (![...roomSelect.options].some((o) => o.value === rid)) {
    const opt = document.createElement('option');
    opt.value = rid;
    opt.textContent = label || rid;
    roomSelect.appendChild(opt);
  }
}

roomSelect.onchange = async () => {
  state.roomId = roomSelect.value;
  if (!state.tileEdits[state.roomId]) state.tileEdits[state.roomId] = [];
  state.selected = null;
  await loadKitImage(getActiveKitId());
  buildTilePalette();
  syncKitAndMapButtons();
  updateBoundsUI();
  refreshSidebar();
  render();
};

kitSelect.onchange = async () => {
  state.roomKits[state.roomId] = kitSelect.value;
  await loadKitImage(kitSelect.value);
  buildTilePalette();
  saveOverrides();
  render();
};

document.getElementById('newMapBtn').onclick = () => {
  const bar = document.getElementById('newMapBar');
  bar.style.display = bar.style.display === 'none' ? 'inline-flex' : 'none';
};
document.getElementById('cancelNewMap').onclick = () => {
  document.getElementById('newMapBar').style.display = 'none';
};

async function createCustomMap(mode) {
  const rawId = (document.getElementById('newMapId').value || '').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  const rid = rawId || `CUSTOM_MAP_${Object.keys(state.customMaps).length + 1}`;
  if (state.rooms[rid]) {
    alert(`Map "${rid}" already exists.`);
    return;
  }
  const cols = Math.max(3, Math.min(16, parseInt(document.getElementById('newMapCols').value, 10) || 7));
  const rows = Math.max(3, Math.min(16, parseInt(document.getElementById('newMapRows').value, 10) || 6));
  const kitId = kitSelect.value || 'bullpen';
  const kitImg = await loadKitImage(kitId);
  const cm = {
    id: rid,
    label: rid,
    minGx: 0,
    minGy: 0,
    cols,
    rows,
    kitId,
    fromScratch: mode,
    colliders: [],
    props: [],
    npcs: [],
    interactables: [],
    doors: [],
  };
  state.customMaps[rid] = cm;
  localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(state.customMaps));
  state.rooms[rid] = structuredClone(cm);
  state.roomKits[rid] = kitId;
  state.fromScratch[rid] = mode;
  state.tileEdits[rid] = [];
  state.tileGrids[rid] = mode === 'kit' ? generateRoomTileGrid(cols, rows, kitId, []) : [];
  state.packs[rid] = {
    backdropCanvas: buildBlankRoomCanvas(),
    pieces: [],
  };
  addRoomOptionIfMissing(rid, rid);
  roomSelect.value = rid;
  state.roomId = rid;
  state.selected = null;
  document.getElementById('newMapBar').style.display = 'none';
  document.getElementById('newMapId').value = '';
  buildTilePalette();
  syncKitAndMapButtons();
  updateBoundsUI();
  saveOverrides();
  refreshSidebar();
  render();
}
document.getElementById('createShellMap').onclick = () => createCustomMap('kit');
document.getElementById('createBlankMap').onclick = () => createCustomMap('blank');

document.getElementById('clearBlankBtn').onclick = () => {
  const room = getRoom();
  const pack = getPack();
  if (!pack || !room) return;
  state.fromScratch[state.roomId] = 'blank';
  state.tileEdits[state.roomId] = [];
  state.tileGrids[state.roomId] = [];
  state.removedPieces[state.roomId] = [];
  pack.backdropCanvas = buildBlankRoomCanvas();
  pack.pieces = [];
  room.colliders = [];
  room.interactables = [];
  room.doors = [];
  room.npcs = [];
  state.selected = null;
  saveOverrides();
  refreshSidebar();
  render();
};

document.getElementById('rebuildKitBtn').onclick = async () => {
  const room = getRoom();
  const pack = getPack();
  if (!pack || !room) return;
  const kitId = getActiveKitId();
  await loadKitImage(kitId);
  state.fromScratch[state.roomId] = 'kit';
  state.tileEdits[state.roomId] = [];
  state.tileGrids[state.roomId] = generateRoomTileGrid(room.cols, room.rows, kitId, [], room.minGx ?? 0, room.minGy ?? 0);
  state.removedPieces[state.roomId] = [];
  pack.pieces = [];
  state.selected = null;
  saveOverrides();
  refreshSidebar();
  render();
};

function sliceRoomToTileGrid(cbCanvas, ccCanvas, room, kitId) {
  const minGx = Math.floor(room?.minGx ?? 0);
  const minGy = Math.floor(room?.minGy ?? 0);
  const cols = Math.ceil(room?.cols ?? 7);
  const rows = Math.ceil(room?.rows ?? 6);
  const tiles = [];
  for (let s = minGx + minGy - 2; s <= cols + rows; s++) {
    for (let q = minGx - 1; q <= cols; q++) {
      const r = s - q;
      if (r < minGy - 1 || r > rows) continue;
      const { topPad, botPad } = getErasePads(q, r, room);
      const patch = captureTilePatch(q, r, 1, 1, [cbCanvas, ccCanvas], topPad, botPad);
      const data = patch.getContext('2d').getImageData(0, 0, patch.width, patch.height).data;
      let hasPixels = false;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 0) {
          hasPixels = true;
          break;
        }
      }
      if (!hasPixels) continue;
      const isCurb = q >= cols - 0.5 || r >= rows - 0.5;
      const isWall = q < minGx || r < minGy;
      tiles.push({
        q,
        r,
        layer: 0,
        kit: kitId,
        mask: !isWall && !isCurb ? 15 : undefined,
        zLayer: isCurb ? 'front' : 'back',
        customCanvas: patch,
        customSrc: patch.toDataURL('image/png'),
      });
    }
  }
  return tiles;
}

function addWallPosterPiece(pack, name, posterIdx, gx, gy, offX, offY) {
  pack.pieces = pack.pieces.filter((p) => p.name !== name);
  let src, drawX, drawY, drawW, drawH;
  if (posterIdx === 0) {
    const ext = F3_EXTRACTED_POSTERS[state.roomId] || extractOriginalPosterFromCanvas(pack.backdropCanvas, getActiveKitImg());
    if (ext) {
      ({ src, drawX, drawY, drawW, drawH } = ext);
    }
  }
  if (!src) {
    src = getPosterSpriteSrc(posterIdx);
    const pt = isoToScreen(gx, gy, F3_TW, F3_TH);
    drawX = pt.x + offX;
    drawY = pt.y + offY;
    drawW = posterIdx === 1 ? 16 : 22;
    drawH = posterIdx === 1 ? 20 : 46;
  }
  const img = new Image();
  img.src = src;
  pack.pieces.push({
    name,
    src,
    isCustom: true,
    img,
    drawX,
    drawY,
    drawW,
    drawH,
    sortY: 10,
    box: { gx0: gx, gy0: 0, gx1: gx + 0.6, gy1: 0.2 },
  });
}

document.getElementById('decomposeBtn').onclick = async () => {
  const room = getRoom();
  const pack = getPack();
  if (!pack || !room) return;
  const kitId = getActiveKitId();
  await loadKitImage(kitId);
  const cfg = F3_ROOM_PACKS[state.roomId];
  const openings = cfg?.curbOpenings || cfg?.openings || [];
  const grid = generateRoomTileGrid(room.cols, room.rows, kitId, openings, room.minGx ?? 0, room.minGy ?? 0);
  if (state.roomId === 'F3_BREAKROOM') {
    grid.push({ q: -1, r: 2, layer: 1, kit: 'breakroom', doorIdx: 1, zLayer: 'back' });
    addWallPosterPiece(pack, 'mountain poster', 0, 5.5, 0, 5, -50);
    addWallPosterPiece(pack, 'espresso sign', 1, 2.25, 0, 0, -68);
  } else if (state.roomId === 'F3_BULLPEN') {
    grid.push({ q: -1, r: 2, layer: 1, kit: 'bullpen', doorIdx: 3, zLayer: 'back' });
    addWallPosterPiece(pack, 'mountain poster', 0, 5.5, 0, 5, -50);
    const cables = F3_EXTRACTED_CABLES[state.roomId] || extractWallCablesFromCanvas(pack.backdropCanvas);
    if (cables) {
      pack.pieces = pack.pieces.filter((p) => p.name !== 'server cables');
      const cImg = new Image();
      cImg.src = cables.src;
      pack.pieces.push({
        name: 'server cables',
        src: cables.src,
        isCustom: true,
        img: cImg,
        drawX: cables.drawX,
        drawY: cables.drawY,
        drawW: cables.drawW,
        drawH: cables.drawH,
        sortY: 10,
        box: { gx0: 0.85, gy0: 0, gx1: 2.72, gy1: 0.2 },
      });
    }
  }
  state.tileGrids[state.roomId] = grid;
  state.tileEdits[state.roomId] = [];
  state.selected = null;
  saveOverrides();
  refreshSidebar();
  render();
};

document.getElementById('deleteMapBtn').onclick = () => {
  if (!state.customMaps[state.roomId]) return;
  const rid = state.roomId;
  delete state.customMaps[rid];
  localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(state.customMaps));
  const ov = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
  delete ov[rid];
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(ov));
  delete state.rooms[rid];
  delete state.packs[rid];
  const opt = [...roomSelect.options].find((o) => o.value === rid);
  if (opt) opt.remove();
  roomSelect.value = 'F3_BULLPEN';
  roomSelect.onchange();
};

document.getElementById('toggleGrid').onclick = (e) => {
  state.showGrid = !state.showGrid;
  e.target.classList.toggle('active', state.showGrid);
  e.target.textContent = `Grid: ${state.showGrid ? 'ON' : 'OFF'}`;
  render();
};

document.getElementById('toggleMoveTile').onclick = (e) => {
  state.moveTileMode = !state.moveTileMode;
  if (state.moveTileMode) {
    state.tileBrushMode = false;
    state.eraserMode = false;
    state.boundsMode = false;
    document.getElementById('toggleTileBrush').classList.remove('active');
    document.getElementById('toggleEraser').classList.remove('active');
    document.getElementById('toggleBounds').classList.remove('active');
    tilePalettePanel.style.display = 'none';
    updateBoundsUI();
  }
  e.target.classList.toggle('active', state.moveTileMode);
  updateMoveSizeUI();
  render();
};

const adjustMoveSize = (dw, dd) => {
  state.moveSize.w = Math.min(8, Math.max(0.5, snapHalf(state.moveSize.w + dw)));
  state.moveSize.d = Math.min(8, Math.max(0.5, snapHalf(state.moveSize.d + dd)));
  updateMoveSizeUI();
  render();
};
document.getElementById('moveWMinus').onclick = () => adjustMoveSize(-0.5, 0);
document.getElementById('moveWPlus').onclick = () => adjustMoveSize(0.5, 0);
document.getElementById('moveDMinus').onclick = () => adjustMoveSize(0, -0.5);
document.getElementById('moveDPlus').onclick = () => adjustMoveSize(0, 0.5);
document.getElementById('moveSizeReset').onclick = () => {
  state.moveSize = { w: 0.5, d: 0.5 };
  updateMoveSizeUI();
  render();
};
// ---- Zoom ----
const canvasWrap = canvas.parentElement;
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 6;
let zoomLevel = 1;

function applyZoom(newZoom, anchorClientX, anchorClientY) {
  newZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, newZoom));
  const rect = canvas.getBoundingClientRect();
  const wrapRect = canvasWrap.getBoundingClientRect();
  const ax = anchorClientX ?? wrapRect.left + wrapRect.width / 2;
  const ay = anchorClientY ?? wrapRect.top + wrapRect.height / 2;
  // Canvas-space fraction under the anchor point before zoom
  const fx = rect.width ? (ax - rect.left) / rect.width : 0.5;
  const fy = rect.height ? (ay - rect.top) / rect.height : 0.5;
  zoomLevel = newZoom;
  canvas.style.width = `${canvas.width * zoomLevel}px`;
  canvas.style.height = `${canvas.height * zoomLevel}px`;
  const newRect = canvas.getBoundingClientRect();
  // Keep the same canvas point under the anchor
  canvasWrap.scrollLeft += newRect.left + fx * newRect.width - ax;
  canvasWrap.scrollTop += newRect.top + fy * newRect.height - ay;
  document.getElementById('zoomLabel').textContent = `${Math.round(zoomLevel * 100)}%`;
}

function zoomToFit() {
  const z = Math.min(canvasWrap.clientWidth / canvas.width, canvasWrap.clientHeight / canvas.height);
  applyZoom(z);
  canvasWrap.scrollLeft = 0;
  canvasWrap.scrollTop = 0;
}

document.getElementById('zoomIn').onclick = () => applyZoom(zoomLevel * 1.25);
document.getElementById('zoomOut').onclick = () => applyZoom(zoomLevel / 1.25);
document.getElementById('zoomFit').onclick = zoomToFit;
document.getElementById('zoomReset').onclick = () => applyZoom(1);

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '+' || e.key === '=') applyZoom(zoomLevel * 1.25);
  else if (e.key === '-' || e.key === '_') applyZoom(zoomLevel / 1.25);
  else if (e.key === '0') zoomToFit();
  else if (e.key === '1') applyZoom(1);
});

// Wheel zoom: Ctrl/Cmd+wheel (or trackpad pinch) always zooms; plain wheel zooms
// unless Move Wall/Tile mode is using it to resize the selection.
canvasWrap.addEventListener('wheel', (e) => {
  const wantsZoom = e.ctrlKey || e.metaKey || !state.moveTileMode;
  if (!wantsZoom) return;
  e.preventDefault();
  e.stopPropagation();
  const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
  applyZoom(zoomLevel * factor, e.clientX, e.clientY);
}, { passive: false, capture: true });

canvas.addEventListener('wheel', (e) => {
  if (!state.moveTileMode) return;
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.5 : -0.5;
  if (e.shiftKey) adjustMoveSize(delta, 0);
  else if (e.altKey) adjustMoveSize(0, delta);
  else adjustMoveSize(delta, delta);
}, { passive: false });

document.getElementById('toggleTileBrush').onclick = async (e) => {
  state.tileBrushMode = !state.tileBrushMode;
  if (state.tileBrushMode) {
    state.moveTileMode = false;
    state.eraserMode = false;
    state.boundsMode = false;
    document.getElementById('toggleMoveTile').classList.remove('active');
    document.getElementById('toggleEraser').classList.remove('active');
    document.getElementById('toggleBounds').classList.remove('active');
    updateMoveSizeUI();
    updateBoundsUI();
  }
  e.target.classList.toggle('active', state.tileBrushMode);
  tilePalettePanel.style.display = state.tileBrushMode ? 'block' : 'none';
  if (state.tileBrushMode) {
    await loadKitImage(state.roomId);
    buildTilePalette();
  }
  render();
};

document.getElementById('toggleEraser').onclick = (e) => {
  state.eraserMode = !state.eraserMode;
  if (state.eraserMode) {
    state.moveTileMode = false;
    state.tileBrushMode = false;
    state.boundsMode = false;
    document.getElementById('toggleMoveTile').classList.remove('active');
    document.getElementById('toggleTileBrush').classList.remove('active');
    document.getElementById('toggleBounds').classList.remove('active');
    tilePalettePanel.style.display = 'none';
    updateMoveSizeUI();
    updateBoundsUI();
  }
  e.target.classList.toggle('active', state.eraserMode);
  render();
};

document.getElementById('toggleBounds').onclick = (e) => {
  state.boundsMode = !state.boundsMode;
  if (state.boundsMode) {
    state.moveTileMode = false;
    state.tileBrushMode = false;
    state.eraserMode = false;
    document.getElementById('toggleMoveTile').classList.remove('active');
    document.getElementById('toggleTileBrush').classList.remove('active');
    document.getElementById('toggleEraser').classList.remove('active');
    tilePalettePanel.style.display = 'none';
    updateMoveSizeUI();
  }
  e.target.classList.toggle('active', state.boundsMode);
  updateBoundsUI();
  render();
};

const bindBoundsInput = (id, key, isMin) => {
  document.getElementById(id).oninput = (e) => {
    const val = parseFloat(e.target.value);
    if (Number.isNaN(val)) return;
    const room = getRoom();
    if (isMin) {
      room[key] = Math.min((key === 'minGx' ? room.cols : room.rows) - 1, snapHalf(val));
    } else {
      room[key] = Math.max((key === 'cols' ? room.minGx ?? 0 : room.minGy ?? 0) + 1, snapHalf(val));
    }
    updateExport();
    saveOverrides();
    render();
  };
};
bindBoundsInput('boundMinX', 'minGx', true);
bindBoundsInput('boundMinY', 'minGy', true);
bindBoundsInput('boundCols', 'cols', false);
bindBoundsInput('boundRows', 'rows', false);

document.getElementById('toggleStep').onclick = (e) => {
  state.brushStep = state.brushStep === 0.5 ? 1 : 0.5;
  e.target.textContent = `Step: ${state.brushStep}`;
};

document.getElementById('toggleEyedropper').onclick = (e) => {
  state.eyedropperMode = !state.eyedropperMode;
  e.target.classList.toggle('active', state.eyedropperMode);
};

document.getElementById('autoTileToggle').onchange = (e) => {
  state.autoTile = e.target.checked;
};

document.getElementById('layerMinus').onclick = () => {
  state.stackLayer = Math.max(0, state.stackLayer - 1);
  document.getElementById('stackLayerLabel').textContent = state.stackLayer;
};

document.getElementById('layerPlus').onclick = () => {
  state.stackLayer = Math.min(5, state.stackLayer + 1);
  document.getElementById('stackLayerLabel').textContent = state.stackLayer;
};

document.getElementById('undoTile').onclick = () => {
  const gridStack = state.tileGridUndo[state.roomId];
  if (Array.isArray(state.tileGrids[state.roomId]) && gridStack?.length) {
    state.tileGrids[state.roomId] = gridStack.pop();
  } else {
    state.tileEdits[state.roomId].pop();
  }
  updateExport();
  saveOverrides();
  refreshSidebar();
  render();
};

function saveOverrides() {
  if (!state.packs) return;
  const existing = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
  const pack = getPack();
  const room = getRoom();
  existing[state.roomId] = {
    minGx: room.minGx ?? 0,
    minGy: room.minGy ?? 0,
    cols: room.cols,
    rows: room.rows,
    kitId: getActiveKitId(),
    fromScratch: state.fromScratch[state.roomId] || null,
    removedPieces: state.removedPieces[state.roomId] || [],
    addedFurniture: pack
      ? pack.pieces
          .filter((p) => p.isCustom)
          .map((p) => ({ name: p.name, src: p.src, drawX: p.drawX, drawY: p.drawY, drawW: p.drawW, drawH: p.drawH, sortY: p.sortY, box: p.box }))
      : [],
    tileGrid: Array.isArray(state.tileGrids[state.roomId])
      ? state.tileGrids[state.roomId].map(({ customCanvas, ...rest }) => rest)
      : null,
    tileEdits: state.tileEdits[state.roomId] || [],
    furniturePositions: pack
      ? pack.pieces
          .filter((p) => !p.name.startsWith('curb_') && !p.name.startsWith('tile_grid_'))
          .map((p) => ({
            name: p.name,
            drawX: p.drawX,
            drawY: p.drawY,
            sortY: p.sortY,
            box: p.box,
            ...(p.groupId ? { groupId: p.groupId } : {}),
          }))
      : [],
    curbBoxes: pack
      ? Object.fromEntries(pack.pieces.filter((p) => p.name.startsWith('curb_') && p.box).map((p) => [p.name, { ...p.box }]))
      : {},
    colliders: room.colliders,
    interactables: room.interactables,
    doors: room.doors,
    npcs: room.npcs,
  };
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(existing));
}

document.getElementById('autoFixBtn').onclick = () => {
  const room = getRoom();
  const pack = getPack();
  if (!room || !pack) return;

  // 1. Auto-fit Bounds from tileGrid or tileEdits
  const grid = state.tileGrids[state.roomId];
  if (Array.isArray(grid) && grid.length > 0) {
    const floorTiles = grid.filter((t) => t.layer === 0 && t.mask === 15);
    const src = floorTiles.length > 0 ? floorTiles : grid;
    room.minGx = Math.min(...src.map((t) => t.q));
    room.minGy = Math.min(...src.map((t) => t.r));
    room.cols = Math.max(...src.map((t) => t.q + 1));
    room.rows = Math.max(...src.map((t) => t.r + 1));
  } else {
    const edits = state.tileEdits[state.roomId] || [];
    for (const te of edits) {
      if (te.erase) continue;
      const q = te.type === 'move' ? te.toQ : te.q;
      const r = te.type === 'move' ? te.toR : te.r;
      const w = te.type === 'move' ? (te.w ?? 1) : 1;
      const d = te.type === 'move' ? (te.d ?? 1) : 1;
      if (te.mask === 15 || te.zLayer === 'front') {
        room.minGx = Math.min(room.minGx ?? 0, q);
        room.minGy = Math.min(room.minGy ?? 0, r);
        room.cols = Math.max(room.cols, q + w);
        room.rows = Math.max(room.rows, r + d);
      }
    }
  }

  // 2. Sync moved furniture pieces' Z-Box, sortY, Colliders, and Interactables using original baseline delta
  const basePieces = state.packs?.[state.roomId]?.pieces || [];
  const origMap = state.origPieces[state.roomId] || {};
  const g0 = screenToIso(0, 0, F3_TW, F3_TH);
  for (const p of basePieces) {
    if (p.name.startsWith('curb_') || p.name.startsWith('tile_grid_')) continue;
    const orig = origMap[p.name];
    if (!orig || !orig.box || !p.box) continue;
    const dsx = p.drawX - orig.drawX;
    const dsy = p.drawY - orig.drawY;
    if (Math.hypot(dsx, dsy) < 2) continue;

    const g1 = screenToIso(dsx, dsy, F3_TW, F3_TH);
    const dgx = g1.gx - g0.gx;
    const dgy = g1.gy - g0.gy;
    const bw = round2(orig.box.gx1 - orig.box.gx0);
    const bd = round2(orig.box.gy1 - orig.box.gy0);

    p.box.gx0 = round2(orig.box.gx0 + dgx);
    p.box.gy0 = round2(orig.box.gy0 + dgy);
    p.box.gx1 = round2(orig.box.gx1 + dgx);
    p.box.gy1 = round2(orig.box.gy1 + dgy);
    p.sortY = Math.round(orig.sortY + dsy);

    const origCx = (orig.box.gx0 + orig.box.gx1) * 0.5;
    const origCy = (orig.box.gy0 + orig.box.gy1) * 0.5;
    const matchCollider = room.colliders.find((c) => {
      const ccx = c.gx + c.gw * 0.5;
      const ccy = c.gy + c.gd * 0.5;
      return Math.abs(c.gw - bw) < 0.2 && Math.abs(c.gd - bd) < 0.2 &&
        (Math.hypot(ccx - origCx, ccy - origCy) < 0.6 || Math.hypot(ccx - (p.box.gx0 + bw * 0.5), ccy - (p.box.gy0 + bd * 0.5)) < 0.6);
    });
    if (matchCollider) {
      matchCollider.gx = p.box.gx0;
      matchCollider.gy = p.box.gy0;
      matchCollider.gw = bw;
      matchCollider.gd = bd;
    }

    const nameKey = p.name.toLowerCase();
    const matchInter = room.interactables.find((z) => {
      if (nameKey.includes('water cooler') && z.id.includes('watercooler')) return true;
      if (nameKey.includes('refrigerator') && z.id.includes('cooler')) return true;
      if (nameKey.includes('vending') && z.id.includes('vending')) return true;
      if (nameKey.includes('fern') && z.id.includes('fern')) return true;
      if (nameKey.includes('counter') && z.id.includes('microwave')) return true;
      if (nameKey.includes('trash') && z.id.includes('trash')) return true;
      return false;
    });
    if (matchInter) {
      matchInter.gx = p.box.gx0;
      matchInter.gy = p.box.gy0;
      matchInter.gw = bw;
      matchInter.gd = bd;
    }
  }

  updateBoundsUI();
  saveOverrides();
  refreshSidebar();
  render();
  const btn = document.getElementById('autoFixBtn');
  btn.textContent = 'Fixed!';
  setTimeout(() => (btn.textContent = 'Auto-Fix Boxes'), 1200);
};

document.getElementById('reloadAssetsBtn').onclick = async () => {
  bumpAssetRev();
  const prevPositions = {};
  for (const [rid, pck] of Object.entries(state.packs || {})) {
    prevPositions[rid] = Object.fromEntries(
      pck.pieces
        .filter((p) => !p.name.startsWith('curb_') && !p.name.startsWith('tile_grid_'))
        .map((p) => [p.name, { drawX: p.drawX, drawY: p.drawY, sortY: p.sortY, box: p.box }])
    );
  }
  state.packs = await loadF3RoomAssets({ applyOverrides: false });
  for (const [rid, pck] of Object.entries(state.packs)) {
    const posMap = prevPositions[rid] || {};
    for (const p of pck.pieces) {
      const fp = posMap[p.name];
      if (fp) {
        p.drawX = fp.drawX;
        p.drawY = fp.drawY;
        p.sortY = fp.sortY;
        if (fp.box) p.box = fp.box;
      }
    }
  }
  state.kitImages = {};
  await loadKitImage(getActiveKitId());
  buildTilePalette();
  render();
  const btn = document.getElementById('reloadAssetsBtn');
  btn.textContent = 'Reloaded!';
  setTimeout(() => (btn.textContent = 'Reload Assets'), 1200);
};

document.getElementById('applyToGame').onclick = () => {
  saveOverrides();
  const btn = document.getElementById('applyToGame');
  btn.textContent = 'Applied!';
  setTimeout(() => (btn.textContent = 'Apply to Game'), 1200);
};

document.getElementById('overrideGameFiles').onclick = async () => {
  saveOverrides();
  const btn = document.getElementById('overrideGameFiles');
  btn.textContent = 'Saving...';
  try {
    const rid = state.roomId;
    const allOverrides = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
    const allCustomMaps = JSON.parse(localStorage.getItem(CUSTOM_MAPS_KEY) || '{}');
    // Only send the active room so saving one room never overwrites other rooms on disk
    const overrides = allOverrides[rid] ? { [rid]: allOverrides[rid] } : {};
    const customMaps = allCustomMaps[rid] ? { [rid]: allCustomMaps[rid] } : {};
    const resp = await fetch('/__override_game_files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ overrides, customMaps }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) throw new Error(data.error || `HTTP ${resp.status}`);
    if (data.version) {
      localStorage.setItem('cc_editor_overrides_ver', String(data.version));
    }
    btn.textContent = 'Saved to Files ✓';
  } catch (err) {
    console.error('Override Game Files failed:', err);
    btn.textContent = 'Save Failed (use dev_server.py)';
  }
  setTimeout(() => (btn.textContent = 'Override Game Files'), 2000);
};

// Auto-pick up newer disk edits to editorSavedRooms.js whenever the editor tab regains focus
let _syncingDiskVer = false;
window.addEventListener('focus', async () => {
  if (_syncingDiskVer) return;
  _syncingDiskVer = true;
  try {
    const mod = await import(`./editorSavedRooms.js?t=${Date.now()}`);
    const diskVer = Number(mod.EDITOR_OVERRIDES_VERSION || 0);
    const localVer = Number(localStorage.getItem('cc_editor_overrides_ver') || 0);
    if (diskVer > localVer) {
      localStorage.setItem('cc_editor_overrides_ver', String(diskVer));
      document.getElementById('loadSavedMapBtn')?.click();
    }
  } catch (_) {}
  _syncingDiskVer = false;
});

document.getElementById('loadSavedMapBtn').onclick = async () => {
  const btn = document.getElementById('loadSavedMapBtn');
  const rid = state.roomId;
  btn.textContent = 'Loading...';
  try {
    const mod = await import(`./editorSavedRooms.js?t=${Date.now()}`);
    const savedOv = mod.EDITOR_SAVED_OVERRIDES?.[rid] || null;
    const savedCm = mod.EDITOR_CUSTOM_MAPS?.[rid] || null;

    const existingOv = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
    if (savedOv) existingOv[rid] = structuredClone(savedOv);
    else delete existingOv[rid];
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(existingOv));

    const existingCm = JSON.parse(localStorage.getItem(CUSTOM_MAPS_KEY) || '{}');
    if (savedCm) {
      existingCm[rid] = structuredClone(savedCm);
      state.customMaps[rid] = structuredClone(savedCm);
    }
    localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(existingCm));

    state.selected = null;
    delete state.tileGridUndo[rid];
    delete state.fromScratch[rid];
    delete state.removedPieces[rid];
    delete state.tileGrids[rid];
    state.tileEdits[rid] = [];

    if (F3_ROOMS[rid]) {
      state.rooms[rid] = structuredClone(F3_ROOMS[rid]);
    } else if (savedCm) {
      state.rooms[rid] = structuredClone(savedCm);
    }

    state.roomKits[rid] =
      savedOv?.kitId || DEFAULT_ROOM_KITS[rid] || savedCm?.kitId || 'bullpen';

    if (savedOv) {
      if (savedOv.fromScratch) state.fromScratch[rid] = savedOv.fromScratch;
      if (Array.isArray(savedOv.removedPieces)) state.removedPieces[rid] = [...savedOv.removedPieces];
      if (Array.isArray(savedOv.tileEdits)) state.tileEdits[rid] = structuredClone(savedOv.tileEdits);
      if (Array.isArray(savedOv.tileGrid)) {
        state.tileGrids[rid] = structuredClone(savedOv.tileGrid);
        if (!state.kitImages._customImgs) state.kitImages._customImgs = {};
        for (const t of savedOv.tileGrid) {
          if (t.kit) await loadKitImage(t.kit);
        }
      }
      const r = state.rooms[rid];
      if (r) {
        if (typeof savedOv.minGx === 'number') r.minGx = savedOv.minGx;
        if (typeof savedOv.minGy === 'number') r.minGy = savedOv.minGy;
        if (typeof savedOv.cols === 'number') r.cols = savedOv.cols;
        if (typeof savedOv.rows === 'number') r.rows = savedOv.rows;
        if (Array.isArray(savedOv.colliders)) r.colliders = structuredClone(savedOv.colliders);
        if (Array.isArray(savedOv.interactables) && (rid !== 'LOBBY' || savedOv.interactables.length > 0)) r.interactables = structuredClone(savedOv.interactables);
        if (Array.isArray(savedOv.doors)) r.doors = structuredClone(savedOv.doors);
        if (Array.isArray(savedOv.npcs) && (rid !== 'LOBBY' || savedOv.npcs.length > 0)) r.npcs = structuredClone(savedOv.npcs);
      }
    }

    state.packs = await loadF3RoomAssets({ applyOverrides: true });
    syncKitAndMapButtons();
    updateBoundsUI();
    refreshSidebar();
    render();
    btn.textContent = 'Loaded ✓';
  } catch (err) {
    console.error('Load Saved Map failed:', err);
    btn.textContent = 'Load Failed';
  }
  setTimeout(() => (btn.textContent = 'Load Saved Map'), 1600);
};

document.getElementById('resetEdits').onclick = async () => {
  const existing = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
  delete existing[state.roomId];
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(existing));
  delete state.fromScratch[state.roomId];
  delete state.removedPieces[state.roomId];
  delete state.tileGrids[state.roomId];
  delete state.tileGridUndo[state.roomId];
  state.roomKits[state.roomId] = DEFAULT_ROOM_KITS[state.roomId] || state.customMaps[state.roomId]?.kitId || 'bullpen';
  state.tileEdits[state.roomId] = [];
  if (F3_ROOMS[state.roomId]) {
    state.rooms[state.roomId] = structuredClone(F3_ROOMS[state.roomId]);
  } else if (state.customMaps[state.roomId]) {
    state.rooms[state.roomId] = structuredClone(state.customMaps[state.roomId]);
  }
  state.packs = await loadF3RoomAssets({ applyOverrides: false });
  syncKitAndMapButtons();
  updateBoundsUI();
  refreshSidebar();
  render();
};

document.getElementById('downloadPng').onclick = () => {
  const link = document.createElement('a');
  link.download = `${state.roomId.toLowerCase()}-edited.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
};

const bindLayerBtn = (id, key) => {
  document.getElementById(id).onclick = (e) => {
    state.layers[key] = !state.layers[key];
    e.target.classList.toggle('active', state.layers[key]);
    refreshSidebar();
    render();
  };
};
bindLayerBtn('layerColliders', 'collider');
bindLayerBtn('layerInteractables', 'interactable');
bindLayerBtn('layerDoors', 'door');
bindLayerBtn('layerNpcs', 'npc');
bindLayerBtn('layerFurniture', 'furniture');
bindLayerBtn('layerZboxes', 'zbox');

document.getElementById('addCollider').onclick = () => {
  const room = getRoom();
  room.colliders.push({ gx: 3.0, gy: 3.0, gw: 1.0, gd: 1.0 });
  state.selected = { kind: 'collider', index: room.colliders.length - 1 };
  saveOverrides();
  refreshSidebar();
  render();
};

document.getElementById('addInteractable').onclick = () => {
  const room = getRoom();
  room.interactables.push({
    id: `custom_${room.interactables.length + 1}`,
    gx: 3.0,
    gy: 3.0,
    gw: 1.0,
    gd: 1.0,
    type: 'inspect',
    speaker: 'OBJECT',
    lines: ['Description here.'],
  });
  state.selected = { kind: 'interactable', index: room.interactables.length - 1 };
  saveOverrides();
  refreshSidebar();
  render();
};

const addElevatorBtn = document.getElementById('addElevator');
if (addElevatorBtn) {
  addElevatorBtn.onclick = () => {
    const room = getRoom();
    room.interactables.push({
      id: `${state.roomId.toLowerCase()}_elevator`,
      gx: 0.0,
      gy: 2.5,
      gw: 0.8,
      gd: 1.0,
      type: 'elevator',
      speaker: 'ELEVATOR',
    });
    state.selected = { kind: 'interactable', index: room.interactables.length - 1 };
    saveOverrides();
    refreshSidebar();
    render();
  };
}

document.getElementById('addDoor').onclick = () => {
  const room = getRoom();
  room.doors.push({
    id: `door_${room.doors.length + 1}`,
    label: 'DOOR',
    gx: 1.0,
    gy: 1.0,
    gw: 0.6,
    gd: 1.0,
    targetScene: 'F3_BULLPEN',
    spawnGx: 1.5,
    spawnGy: 2.5,
    spawnDir: 'NE',
  });
  state.selected = { kind: 'door', index: room.doors.length - 1 };
  saveOverrides();
  refreshSidebar();
  render();
};

document.getElementById('addNpc').onclick = () => {
  const room = getRoom();
  room.npcs.push({
    id: `npc_${room.npcs.length + 1}`,
    name: 'NPC',
    role: 'Coworker',
    spriteId: 'nina',
    gx: 2.5,
    gy: 2.5,
    dir: 'SW',
    solid: true,
    roam: null,
  });
  state.selected = { kind: 'npc', index: room.npcs.length - 1 };
  saveOverrides();
  refreshSidebar();
  render();
};

function getFurnitureGroup(item) {
  if (item.posterIdx !== undefined || (item.src && (item.src.includes('/posters/') || item.src.includes('poster') || item.src.includes('windows_')))) return 'posters';
  if (item.sheet || (item.src && item.src.includes('/assets/props/'))) return 'props';
  return item.kit || 'props';
}

function buildFurnitureCatalog() {
  furnitureCatalogList.innerHTML = '';
  const group = document.getElementById('furnitureGroupFilter')?.value || 'all';
  F3_FURNITURE_CATALOG.filter((item) => group === 'all' || getFurnitureGroup(item) === group || item.kit === group).forEach((item) => {
    const div = document.createElement('div');
    div.className = 'list-item';
    div.innerHTML = `<span>${item.name}</span><span class="tag furniture">${item.kit}</span>`;
    div.onclick = async () => {
      const pack = getPack();
      const room = getRoom();
      if (!pack || !room) return;
      const imgSrc =
        item.posterIdx !== undefined
          ? getPosterSpriteSrc(item.posterIdx)
          : item.sheet
          ? await getSpritesheetFrameSrc(item.sheet, item.frameIdx, item.cellW, item.cellH, item.scale)
          : item.src;
      const img = new Image();
      img.onload = () => {
        const cx = ((room.minGx ?? 0) + room.cols) * 0.5;
        const cy = ((room.minGy ?? 0) + room.rows) * 0.5;
        const pt = isoToScreenFloat(cx, cy, F3_TW, F3_TH);
        const drawW = Math.round(img.width * F3_PACK_SCALE);
        const drawH = Math.round(img.height * F3_PACK_SCALE);
        const piece = {
          name: `${item.name} #${pack.pieces.length + 1}`,
          src: imgSrc,
          isCustom: true,
          img,
          drawX: Math.round(pt.x - drawW / 2),
          drawY: Math.round(pt.y - drawH),
          drawW,
          drawH,
          sortY: Math.round(pt.y),
          box: { gx0: cx - 0.4, gy0: cy - 0.4, gx1: cx + 0.4, gy1: cy + 0.4 },
        };
        pack.pieces.push(piece);
        if (!state.layers.furniture) {
          state.layers.furniture = true;
          document.getElementById('layerFurniture').classList.add('active');
        }
        saveOverrides();
        render();
        state.selected = { kind: 'furniture', index: pack.pieces.indexOf(piece) };
        saveOverrides();
        refreshSidebar();
        render();
      };
      img.src = imgSrc;
    };
    furnitureCatalogList.appendChild(div);
  });
}

document.getElementById('toggleFurniturePalette').onclick = (e) => {
  const open = furniturePalettePanel.style.display === 'none';
  furniturePalettePanel.style.display = open ? 'block' : 'none';
  e.target.classList.toggle('active', open);
  if (open) buildFurnitureCatalog();
};

function duplicateSelected() {
  if (!state.selected) return;
  const room = getRoom();
  const pack = getPack();
  const { kind, index } = state.selected;
  if (kind === 'furniture' && pack) {
    const p = pack.pieces[index];
    if (!p) return;
    const src = p.src || (p.img instanceof HTMLCanvasElement ? p.img.toDataURL('image/png') : p.img?.src);
    if (!src) return;
    const img = new Image();
    img.src = src;
    const baseName = p.name.replace(/\s+#\d+$/, '');
    const copy = {
      name: `${baseName} #${pack.pieces.length + 1}`,
      src,
      isCustom: true,
      img,
      drawX: p.drawX + 16,
      drawY: p.drawY + 8,
      drawW: p.drawW,
      drawH: p.drawH,
      sortY: (p.sortY ?? 0) + 8,
      box: p.box
        ? {
            gx0: round2(p.box.gx0 + 0.5),
            gy0: round2(p.box.gy0 + 0.5),
            gx1: round2(p.box.gx1 + 0.5),
            gy1: round2(p.box.gy1 + 0.5),
          }
        : null,
    };
    pack.pieces.push(copy);
    saveOverrides();
    render();
    state.selected = { kind: 'furniture', index: pack.pieces.indexOf(copy) };
    refreshSidebar();
    render();
    return;
  } else if (kind === 'collider') {
    const c = room.colliders[index];
    if (!c) return;
    room.colliders.push({ ...c, gx: round2(c.gx + 0.5), gy: round2(c.gy + 0.5) });
    state.selected = { kind: 'collider', index: room.colliders.length - 1 };
  } else if (kind === 'interactable') {
    const z = room.interactables[index];
    if (!z) return;
    room.interactables.push({
      ...structuredClone(z),
      id: `${z.id || 'inspect'}_${room.interactables.length + 1}`,
      gx: round2(z.gx + 0.5),
      gy: round2(z.gy + 0.5),
    });
    state.selected = { kind: 'interactable', index: room.interactables.length - 1 };
  } else if (kind === 'door') {
    const d = room.doors[index];
    if (!d) return;
    const copy = {
      ...structuredClone(d),
      id: `${d.id || 'door'}_${room.doors.length + 1}`,
      gx: round2(d.gx + 0.5),
      gy: round2(d.gy + 0.5),
    };
    if (copy.drawGx !== undefined) copy.drawGx = round2(copy.drawGx + 0.5);
    if (copy.drawGy !== undefined) copy.drawGy = round2(copy.drawGy + 0.5);
    room.doors.push(copy);
    state.selected = { kind: 'door', index: room.doors.length - 1 };
  } else if (kind === 'npc') {
    const n = room.npcs[index];
    if (!n) return;
    room.npcs.push({
      ...structuredClone(n),
      id: `${n.id || 'npc'}_${room.npcs.length + 1}`,
      gx: round2(n.gx + 0.5),
      gy: round2(n.gy + 0.5),
    });
    state.selected = { kind: 'npc', index: room.npcs.length - 1 };
  } else {
    return;
  }
  saveOverrides();
  refreshSidebar();
  render();
}

document.getElementById('duplicateSelected').onclick = duplicateSelected;

window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
    e.preventDefault();
    duplicateSelected();
  }
});

document.getElementById('deleteSelected').onclick = () => {
  if (!state.selected) return;
  const room = getRoom();
  const pack = getPack();
  const { kind, index } = state.selected;
  if (kind === 'tile') state.tileEdits[state.roomId].splice(index, 1);
  else if (kind === 'furniture' && pack) {
    const p = pack.pieces[index];
    if (p && !p.isCustom) {
      if (!state.removedPieces[state.roomId]) state.removedPieces[state.roomId] = [];
      state.removedPieces[state.roomId].push(p.name);
    }
    pack.pieces.splice(index, 1);
  }
  else if (kind === 'collider') room.colliders.splice(index, 1);
  else if (kind === 'interactable') room.interactables.splice(index, 1);
  else if (kind === 'door') room.doors.splice(index, 1);
  else if (kind === 'npc') room.npcs.splice(index, 1);
  state.selected = null;
  saveOverrides();
  refreshSidebar();
  render();
};

document.getElementById('copyExport').onclick = async () => {
  await navigator.clipboard.writeText(exportBox.value);
  const btn = document.getElementById('copyExport');
  btn.textContent = 'Copied!';
  setTimeout(() => (btn.textContent = 'Copy JSON'), 1200);
};

Promise.all([loadF3RoomAssets({ applyOverrides: false }), loadKitImage(getActiveKitId())]).then(async ([packs]) => {
  state.packs = packs;
  for (const [rid, pck] of Object.entries(packs)) {
    state.origPieces[rid] = Object.fromEntries(
      pck.pieces
        .filter((p) => !p.name.startsWith('curb_'))
        .map((p) => [p.name, { drawX: p.drawX, drawY: p.drawY, sortY: p.sortY, box: p.box ? { ...p.box } : null }])
    );
  }
  const customMaps = { ...EDITOR_CUSTOM_MAPS, ...JSON.parse(localStorage.getItem(CUSTOM_MAPS_KEY) || '{}') };
  state.customMaps = customMaps;
  for (const [rid, cm] of Object.entries(customMaps)) {
    if (!state.rooms[rid]) state.rooms[rid] = structuredClone(cm);
    if (cm.kitId) state.roomKits[rid] = cm.kitId;
    if (!state.tileEdits[rid]) state.tileEdits[rid] = [];
    addRoomOptionIfMissing(rid, cm.label || rid);
  }
  const saved = { ...EDITOR_SAVED_OVERRIDES, ...JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}') };
  for (const [rid, ov] of Object.entries(saved)) {
    if (ov.kitId) state.roomKits[rid] = ov.kitId;
    if (ov.fromScratch) state.fromScratch[rid] = ov.fromScratch;
    if (Array.isArray(ov.tileGrid)) {
      state.tileGrids[rid] = ov.tileGrid;
      if (!state.kitImages._customImgs) state.kitImages._customImgs = {};
      for (const t of ov.tileGrid) {
        if (t.kit) await loadKitImage(t.kit);
        if (t.customSrc && !state.kitImages._customImgs[t.customSrc]) {
          await new Promise((res) => {
            const img = new Image();
            img.onload = () => {
              state.kitImages._customImgs[t.customSrc] = img;
              res();
            };
            img.onerror = () => res();
            img.src = t.customSrc;
          });
        }
      }
    }
    if (Array.isArray(ov.removedPieces)) state.removedPieces[rid] = ov.removedPieces;
    if (ov.tileEdits) state.tileEdits[rid] = ov.tileEdits;
    const pack = state.packs[rid];
    if (pack) {
      if (ov.fromScratch === 'blank') {
        pack.backdropCanvas = buildBlankRoomCanvas();
        pack.pieces = [];
      } else if (ov.fromScratch === 'kit') {
        const kitImg = await loadKitImage(getActiveKitId(rid));
        pack.backdropCanvas = buildKitRoomCanvas(kitImg, { cols: ov.cols ?? state.rooms[rid]?.cols ?? 7, rows: ov.rows ?? state.rooms[rid]?.rows ?? 6, openings: [] });
        pack.pieces = [];
      }
      if (Array.isArray(ov.removedPieces) && ov.removedPieces.length > 0) {
        const rem = new Set(ov.removedPieces);
        pack.pieces = pack.pieces.filter((p) => !rem.has(p.name));
      }
      if (Array.isArray(ov.addedFurniture)) {
        for (const af of ov.addedFurniture) {
          const img = new Image();
          img.src = af.src;
          pack.pieces.push({
            name: af.name,
            src: af.src,
            isCustom: true,
            img,
            drawX: af.drawX,
            drawY: af.drawY,
            drawW: af.drawW,
            drawH: af.drawH,
            sortY: af.sortY,
            box: af.box,
          });
        }
      }
      if (Array.isArray(ov.furniturePositions)) {
        const posMap = Object.fromEntries(ov.furniturePositions.map((fp) => [fp.name, fp]));
        for (const p of pack.pieces) {
          const fp = posMap[p.name];
          if (fp) {
            p.drawX = fp.drawX;
            p.drawY = fp.drawY;
            p.sortY = fp.sortY;
            if (fp.box) p.box = fp.box;
          }
        }
      }
      if (ov.curbBoxes) {
        for (const p of pack.pieces) {
          if (p.name.startsWith('curb_') && ov.curbBoxes[p.name]) {
            p.box = { ...ov.curbBoxes[p.name] };
            p.sortY = Math.round(isoToScreenFloat(p.box.gx1, p.box.gy1, F3_TW, F3_TH).y);
          }
        }
      }
    }
    if (state.rooms[rid]) {
      if (typeof ov.minGx === 'number') state.rooms[rid].minGx = ov.minGx;
      if (typeof ov.minGy === 'number') state.rooms[rid].minGy = ov.minGy;
      if (typeof ov.cols === 'number') state.rooms[rid].cols = ov.cols;
      if (typeof ov.rows === 'number') state.rooms[rid].rows = ov.rows;
      if (Array.isArray(ov.colliders)) state.rooms[rid].colliders = ov.colliders;
      if (Array.isArray(ov.interactables) && (rid !== 'LOBBY' || ov.interactables.length > 0)) state.rooms[rid].interactables = ov.interactables;
      if (Array.isArray(ov.doors)) state.rooms[rid].doors = ov.doors;
      if (Array.isArray(ov.npcs) && (rid !== 'LOBBY' || ov.npcs.length > 0)) state.rooms[rid].npcs = ov.npcs;
    }
  }
  buildTilePalette();
  syncKitAndMapButtons();
  updateBoundsUI();
  refreshSidebar();
  render();
});

// ======================== PIXEL EDITOR (TILES & FURNITURE) ========================
const pxModal = document.getElementById('pixelEditorModal');
const pxCanvas = document.getElementById('pxCanvas');
const pxCtx = pxCanvas?.getContext('2d');
const pxWork = document.createElement('canvas');
pxWork.width = 64;
pxWork.height = 128;
const pxWctx = pxWork.getContext('2d');

const pxState = {
  mode: 'tile', // tile | furniture
  targetPiece: null,
  w: 64,
  h: 128,
  zoom: 4,
  tool: 'pencil', // pencil | eraser | fill | dropper | magic
  size: 1,
  color: '#6b7280',
  alpha: 100, // 0..100
  magicTol: 24,
  selection: null, // Uint8Array(w * h) | null
  strokeSeen: null,
  drawing: false,
  lastPt: null,
  hoverPt: null,
  undo: [],
  redo: [],
};

function hexToRgba(hex, alphaPct = pxState.alpha) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16) || 0;
  const a = Math.max(0, Math.min(255, Math.round((alphaPct / 100) * 255)));
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

function rgbaToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function pushPxUndo() {
  pxState.undo.push(pxWctx.getImageData(0, 0, pxState.w, pxState.h));
  if (pxState.undo.length > 30) pxState.undo.shift();
  pxState.redo = [];
}

function renderPxCanvas() {
  if (!pxCtx) return;
  const { w, h, zoom } = pxState;
  pxCtx.clearRect(0, 0, w * zoom, h * zoom);
  pxCtx.imageSmoothingEnabled = false;
  pxCtx.drawImage(pxWork, 0, 0, w * zoom, h * zoom);

  if (document.getElementById('pxGridToggle')?.checked && zoom >= 3) {
    pxCtx.strokeStyle = 'rgba(148,163,184,0.16)';
    pxCtx.lineWidth = 1;
    pxCtx.beginPath();
    for (let x = 0; x <= w; x++) {
      pxCtx.moveTo(x * zoom + 0.5, 0);
      pxCtx.lineTo(x * zoom + 0.5, h * zoom);
    }
    for (let y = 0; y <= h; y++) {
      pxCtx.moveTo(0, y * zoom + 0.5);
      pxCtx.lineTo(w * zoom, y * zoom + 0.5);
    }
    pxCtx.stroke();
  }

  if (pxState.mode === 'tile' && document.getElementById('pxGuideToggle')?.checked) {
    pxCtx.strokeStyle = 'rgba(251,191,36,0.65)';
    pxCtx.lineWidth = 1;
    pxCtx.beginPath();
    pxCtx.moveTo(32 * zoom, 96 * zoom);
    pxCtx.lineTo(64 * zoom, 112 * zoom);
    pxCtx.lineTo(32 * zoom, 128 * zoom);
    pxCtx.lineTo(0, 112 * zoom);
    pxCtx.closePath();
    pxCtx.stroke();
  }

  if (pxState.selection && pxState.selection.length === w * h) {
    const sel = pxState.selection;
    pxCtx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (sel[y * w + x]) pxCtx.fillRect(x * zoom, y * zoom, zoom, zoom);
      }
    }
    pxCtx.strokeStyle = '#38bdf8';
    pxCtx.lineWidth = 1;
    pxCtx.beginPath();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!sel[y * w + x]) continue;
        if (x === 0 || !sel[y * w + (x - 1)]) {
          pxCtx.moveTo(x * zoom + 0.5, y * zoom);
          pxCtx.lineTo(x * zoom + 0.5, (y + 1) * zoom);
        }
        if (x === w - 1 || !sel[y * w + (x + 1)]) {
          pxCtx.moveTo((x + 1) * zoom - 0.5, y * zoom);
          pxCtx.lineTo((x + 1) * zoom - 0.5, (y + 1) * zoom);
        }
        if (y === 0 || !sel[(y - 1) * w + x]) {
          pxCtx.moveTo(x * zoom, y * zoom + 0.5);
          pxCtx.lineTo((x + 1) * zoom, y * zoom + 0.5);
        }
        if (y === h - 1 || !sel[(y + 1) * w + x]) {
          pxCtx.moveTo(x * zoom, (y + 1) * zoom - 0.5);
          pxCtx.lineTo((x + 1) * zoom, (y + 1) * zoom - 0.5);
        }
      }
    }
    pxCtx.stroke();
  }

  if (pxState.hoverPt && pxState.hoverPt.x >= 0 && pxState.hoverPt.x < w && pxState.hoverPt.y >= 0 && pxState.hoverPt.y < h) {
    const isBrush = pxState.tool === 'pencil' || pxState.tool === 'eraser';
    const sz = isBrush ? Math.max(1, Math.min(64, Math.round(pxState.size || 1))) : 1;
    const off = isBrush ? Math.floor(sz / 2) : 0;
    const rx = (pxState.hoverPt.x - off) * zoom + 0.5;
    const ry = (pxState.hoverPt.y - off) * zoom + 0.5;
    const rw = sz * zoom - 1;
    const rh = sz * zoom - 1;
    if (pxState.tool === 'eraser') {
      pxCtx.fillStyle = 'rgba(248, 113, 113, 0.18)';
      pxCtx.fillRect(rx, ry, rw, rh);
    }
    pxCtx.strokeStyle = '#0f172a';
    pxCtx.lineWidth = 2;
    pxCtx.strokeRect(rx, ry, rw, rh);
    pxCtx.strokeStyle = pxState.tool === 'eraser' ? '#f87171' : '#fbbf24';
    pxCtx.lineWidth = 1;
    pxCtx.strokeRect(rx, ry, rw, rh);
  }
}

function refreshPxSwatches() {
  const wrap = document.getElementById('pxSwatches');
  if (!wrap) return;
  const counts = new Map();
  const d = pxWctx.getImageData(0, 0, pxState.w, pxState.h).data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const hex = rgbaToHex(d[i], d[i + 1], d[i + 2]);
    counts.set(hex, (counts.get(hex) || 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16).map((e) => e[0]);
  wrap.innerHTML = '';
  for (const hex of top) {
    const sw = document.createElement('button');
    sw.title = hex;
    sw.style.width = '22px';
    sw.style.height = '18px';
    sw.style.padding = '0';
    sw.style.background = hex;
    sw.style.border = '1px solid #475569';
    sw.onclick = () => setPxColor(hex);
    wrap.appendChild(sw);
  }
}

function setPxColor(hex) {
  pxState.color = hex;
  const cp = document.getElementById('pxColorPicker');
  const hx = document.getElementById('pxHexInput');
  if (cp) cp.value = hex;
  if (hx) hx.value = hex;
}

function setPxAlpha(pct) {
  const v = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  pxState.alpha = v;
  const sl = document.getElementById('pxAlphaSlider');
  const inp = document.getElementById('pxAlphaInput');
  if (sl) sl.value = String(v);
  if (inp) inp.value = String(v);
}

function updatePxSelUI() {
  const panel = document.getElementById('pxSelActions');
  const cntEl = document.getElementById('pxSelCount');
  let count = 0;
  if (pxState.selection) {
    for (let i = 0; i < pxState.selection.length; i++) {
      if (pxState.selection[i]) count++;
    }
  }
  if (panel) panel.style.display = count > 0 ? 'flex' : 'none';
  if (cntEl) cntEl.textContent = `Selected: ${count} px`;
}

function clearPxSelection() {
  pxState.selection = null;
  updatePxSelUI();
  renderPxCanvas();
}

function setPxTool(tool) {
  pxState.tool = tool;
  const map = {
    pencil: 'pxToolPencil',
    eraser: 'pxToolEraser',
    fill: 'pxToolFill',
    dropper: 'pxToolDropper',
    magic: 'pxToolMagic',
  };
  for (const [k, id] of Object.entries(map)) {
    document.getElementById(id)?.classList.toggle('primary', k === tool);
  }
}

function getSelectedTileSourceCanvas() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const kitId = getActiveKitId();
  const kitImg = state.kitImages[kitId];
  let isFront = false;

  if (state.selectedCustomTile) {
    const img = state.kitImages._customImgs?.[state.selectedCustomTile.src];
    if (img) ctx.drawImage(img, 0, 0, 64, 128);
    isFront = Boolean(state.selectedCustomTile.isCurb);
  } else if (state.selectedPosterIdx !== null) {
    ctx.drawImage(buildPosterTileCanvas(state.selectedPosterIdx), 0, 0);
  } else if (state.selectedDoorIdx !== null) {
    const doorImg = state.kitImages[`${kitId}_doors`];
    if (doorImg) {
      if (state.selectedDoorIdx === 2 || state.selectedDoorIdx === 3) {
        const frame = buildOpenDoorFrameCanvas(doorImg, state.selectedDoorIdx);
        if (frame) ctx.drawImage(frame, 0, 0, 64, 128);
      } else {
        const trimL = state.selectedDoorIdx === 1 ? 24 : 0;
        ctx.drawImage(doorImg, state.selectedDoorIdx * 79 + trimL, 0, 79 - trimL, 136, 0, 0, 64, 128);
      }
    }
  } else if (state.selectedSeCap) {
    const cap = buildSeCurbCapCanvas(kitImg, state.selectedSeCap, state.kitImages[`${kitId}_kit`] || null);
    if (cap) ctx.drawImage(cap, 0, 0);
    isFront = true;
  } else if (Array.isArray(kitImg)) {
    const tImg = kitImg[state.selectedTerrainId];
    if (tImg) ctx.drawImage(tImg, 0, 0, 64, 128);
  } else if (kitImg) {
    const m = state.selectedTileMask;
    ctx.drawImage(kitImg, (m % 4) * 64, Math.floor(m / 4) * 128, 64, 128, 0, 0, 64, 128);
    isFront = [8, 10, 12, 14].includes(m);
  }
  return { canvas: c, isFront };
}

function configurePxCanvas(w, h) {
  pxState.w = w;
  pxState.h = h;
  pxState.zoom = Math.max(2, Math.min(6, Math.floor(460 / Math.max(w, h))));
  pxWork.width = w;
  pxWork.height = h;
  if (pxCanvas) {
    pxCanvas.width = w * pxState.zoom;
    pxCanvas.height = h * pxState.zoom;
  }
}

function openPixelEditor(forceTile = false) {
  if (!pxModal) return;
  const pack = getPack();
  const selectedFurn =
    !forceTile && state.selected?.kind === 'furniture' && pack
      ? pack.pieces[state.selected.index]
      : null;

  const titleEl = document.getElementById('pxModalTitle');
  const saveBtn = document.getElementById('pxSaveUseBtn');
  const saveAsFurnBtn = document.getElementById('pxSaveAsFurnBtn');
  const kitSaveRow = document.getElementById('pxKitSaveRow');
  const nameInp = document.getElementById('pxTileNameInput');
  const frontChk = document.getElementById('pxFrontLayerToggle');

  if (selectedFurn && selectedFurn.img) {
    pxState.mode = 'furniture';
    pxState.targetPiece = selectedFurn;
    const fw = selectedFurn.drawW || selectedFurn.img.width || 64;
    const fh = selectedFurn.drawH || selectedFurn.img.height || 64;
    configurePxCanvas(fw, fh);
    pxWctx.clearRect(0, 0, fw, fh);
    pxWctx.drawImage(selectedFurn.img, 0, 0, fw, fh);
    if (titleEl) titleEl.textContent = `Pixel Editor (${fw}×${fh}) — ${selectedFurn.name}`;
    if (kitSaveRow) kitSaveRow.style.display = 'none';
    if (saveBtn) saveBtn.textContent = 'Save Furniture Pixels';
    if (saveAsFurnBtn) saveAsFurnBtn.style.display = 'block';
    if (nameInp) {
      nameInp.value = selectedFurn.name;
      nameInp.disabled = true;
    }
    if (frontChk?.parentElement) frontChk.parentElement.style.display = 'none';
  } else {
    pxState.mode = 'tile';
    pxState.targetPiece = null;
    configurePxCanvas(64, 128);
    const { canvas, isFront } = getSelectedTileSourceCanvas();
    pxWctx.clearRect(0, 0, 64, 128);
    pxWctx.drawImage(canvas, 0, 0);
    if (titleEl) titleEl.textContent = 'Pixel Tile Editor (64×128)';
    if (kitSaveRow) kitSaveRow.style.display = 'grid';
    if (saveBtn) saveBtn.textContent = 'Use Brush (Session)';
    if (saveAsFurnBtn) saveAsFurnBtn.style.display = 'none';
    if (nameInp) {
      nameInp.disabled = false;
      const baseLabel =
        state.selectedCustomTile?.label ||
        (state.selectedSeCap === 'ne'
          ? 'SE Curb (Cap NE)'
          : state.selectedSeCap === 'sw'
          ? 'SE Curb (Cap SW)'
          : state.selectedDoorIdx !== null
          ? ['Door NE', 'Elevator NW', 'Frame NE', 'Frame NW'][state.selectedDoorIdx] || 'Door'
          : state.selectedPosterIdx !== null
          ? state.selectedPosterIdx === 1
            ? 'Sign NE'
            : 'Poster NE'
          : TILE_LABELS[state.selectedTileMask] || `Custom ${state.userCustomTiles.length + 1}`);
      nameInp.value = state.pickedTileRef
        ? `${baseLabel} ${state.pickedTileRef.q}_${state.pickedTileRef.r}`
        : baseLabel;
    }
    if (frontChk) {
      frontChk.checked = isFront;
      if (frontChk.parentElement) frontChk.parentElement.style.display = 'flex';
    }
  }

  pxState.undo = [];
  pxState.redo = [];
  pxState.selection = null;
  updatePxSelUI();
  refreshPxSwatches();
  renderPxCanvas();
  pxModal.style.display = 'flex';
}

function applyPxBrushAt(x, y) {
  if (x < 0 || x >= pxState.w || y < 0 || y >= pxState.h) return;
  const { w, h, selection, strokeSeen } = pxState;
  const sz = Math.max(1, Math.min(64, Math.round(pxState.size || 1)));
  const off = Math.floor(sz / 2);
  const [r, g, b, a] = hexToRgba(pxState.color);
  const imgData = pxWctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  let changed = false;
  for (let dy = 0; dy < sz; dy++) {
    const py = y - off + dy;
    if (py < 0 || py >= h) continue;
    for (let dx = 0; dx < sz; dx++) {
      const px = x - off + dx;
      if (px < 0 || px >= w) continue;
      const p = py * w + px;
      if (selection && !selection[p]) continue;
      if (strokeSeen && strokeSeen[p]) continue;
      if (strokeSeen) strokeSeen[p] = 1;
      const i = p * 4;
      if (pxState.tool === 'eraser') {
        d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
      } else if (pxState.tool === 'pencil') {
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
      }
      changed = true;
    }
  }
  if (changed) pxWctx.putImageData(imgData, 0, 0);
}

function magicSelectPx(sx, sy, mode = 'replace') {
  const { w, h, magicTol } = pxState;
  const d = pxWctx.getImageData(0, 0, w, h).data;
  const si = (sy * w + sx) * 4;
  const tr = d[si], tg = d[si + 1], tb = d[si + 2], ta = d[si + 3];
  const sel = mode !== 'replace' && pxState.selection?.length === w * h
    ? new Uint8Array(pxState.selection)
    : new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const stack = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const p = y * w + x;
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    const diff = Math.max(
      Math.abs(d[i] - tr),
      Math.abs(d[i + 1] - tg),
      Math.abs(d[i + 2] - tb),
      Math.abs(d[i + 3] - ta)
    );
    if (diff > magicTol) continue;
    sel[p] = mode === 'sub' ? 0 : 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  pxState.selection = sel;
  updatePxSelUI();
  renderPxCanvas();
}

function applyPxSelection({ applyColor = false, applyAlpha = false, erase = false }) {
  const { w, h, selection } = pxState;
  if (!selection) return;
  pushPxUndo();
  const imgData = pxWctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const [cr, cg, cb, ca] = hexToRgba(pxState.color);
  for (let p = 0; p < w * h; p++) {
    if (!selection[p]) continue;
    const i = p * 4;
    if (erase) {
      d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
    } else {
      if (applyColor) {
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb;
      }
      if (applyAlpha) {
        d[i + 3] = ca;
      }
    }
  }
  pxWctx.putImageData(imgData, 0, 0);
  renderPxCanvas();
  refreshPxSwatches();
}

function floodFillPx(sx, sy) {
  const { w, h } = pxState;
  const imgData = pxWctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const si = (sy * w + sx) * 4;
  const target = [d[si], d[si + 1], d[si + 2], d[si + 3]];
  const rep = hexToRgba(pxState.color);
  if (target[0] === rep[0] && target[1] === rep[1] && target[2] === rep[2] && target[3] === rep[3]) return;
  const match = (i) => d[i] === target[0] && d[i + 1] === target[1] && d[i + 2] === target[2] && d[i + 3] === target[3];
  const stack = [[sx, sy]];
  const seen = new Uint8Array(w * h);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    const p = y * w + x;
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    if (!match(i)) continue;
    d[i] = rep[0]; d[i + 1] = rep[1]; d[i + 2] = rep[2]; d[i + 3] = rep[3];
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  pxWctx.putImageData(imgData, 0, 0);
}

function getPxCoords(ev) {
  const rect = pxCanvas.getBoundingClientRect();
  return {
    x: Math.floor(((ev.clientX - rect.left) / rect.width) * pxState.w),
    y: Math.floor(((ev.clientY - rect.top) / rect.height) * pxState.h),
  };
}

if (pxCanvas) {
  pxCanvas.addEventListener('mousedown', (ev) => {
    const { x, y } = getPxCoords(ev);
    if (x < 0 || x >= pxState.w || y < 0 || y >= pxState.h) return;
    if (pxState.tool === 'dropper') {
      const p = pxWctx.getImageData(x, y, 1, 1).data;
      if (p[3] > 0) setPxColor(rgbaToHex(p[0], p[1], p[2]));
      setPxAlpha(Math.round((p[3] / 255) * 100));
      setPxTool('pencil');
      return;
    }
    if (pxState.tool === 'magic') {
      const mode = ev.shiftKey ? 'add' : ev.altKey ? 'sub' : 'replace';
      magicSelectPx(x, y, mode);
      return;
    }
    pushPxUndo();
    if (pxState.tool === 'fill') {
      floodFillPx(x, y);
      renderPxCanvas();
      refreshPxSwatches();
      return;
    }
    pxState.drawing = true;
    pxState.strokeSeen = new Uint8Array(pxState.w * pxState.h);
    pxState.lastPt = { x, y };
    applyPxBrushAt(x, y);
    renderPxCanvas();
  });

  pxCanvas.addEventListener('mouseleave', () => {
    pxState.hoverPt = null;
    renderPxCanvas();
  });

  window.addEventListener('mousemove', (ev) => {
    if (!pxModal || pxModal.style.display === 'none') return;
    const { x, y } = getPxCoords(ev);
    const inBounds = x >= 0 && x < pxState.w && y >= 0 && y < pxState.h;
    pxState.hoverPt = inBounds ? { x, y } : null;
    const st = document.getElementById('pxCoordStatus');
    if (st && inBounds) st.textContent = `x: ${x}, y: ${y}`;
    if (!pxState.drawing) {
      renderPxCanvas();
      return;
    }
    const lp = pxState.lastPt || { x, y };
    const steps = Math.max(1, Math.abs(x - lp.x), Math.abs(y - lp.y));
    for (let s = 0; s <= steps; s++) {
      const ix = Math.round(lp.x + ((x - lp.x) * s) / steps);
      const iy = Math.round(lp.y + ((y - lp.y) * s) / steps);
      applyPxBrushAt(ix, iy);
    }
    pxState.lastPt = { x, y };
    renderPxCanvas();
  });

  window.addEventListener('mouseup', () => {
    if (pxState.drawing) {
      pxState.drawing = false;
      pxState.strokeSeen = null;
      pxState.lastPt = null;
      refreshPxSwatches();
    }
  });
}

document.getElementById('openPixelEditorBtn')?.addEventListener('click', () => openPixelEditor(false));
document.getElementById('inspectPixelEditBtn')?.addEventListener('click', () => openPixelEditor(false));
document.getElementById('tilePixelEditBtn')?.addEventListener('click', () => openPixelEditor(true));
document.getElementById('pxCloseBtn')?.addEventListener('click', () => { if (pxModal) pxModal.style.display = 'none'; });
document.getElementById('pxToolPencil')?.addEventListener('click', () => setPxTool('pencil'));
document.getElementById('pxToolEraser')?.addEventListener('click', () => setPxTool('eraser'));
document.getElementById('pxToolFill')?.addEventListener('click', () => setPxTool('fill'));
document.getElementById('pxToolDropper')?.addEventListener('click', () => setPxTool('dropper'));
document.getElementById('pxToolMagic')?.addEventListener('click', () => setPxTool('magic'));
document.getElementById('pxMagicTol')?.addEventListener('input', (e) => {
  pxState.magicTol = Math.max(0, Math.min(255, Number(e.target.value) || 0));
});
document.getElementById('pxAlphaSlider')?.addEventListener('input', (e) => setPxAlpha(e.target.value));
document.getElementById('pxAlphaInput')?.addEventListener('input', (e) => setPxAlpha(e.target.value));
document.getElementById('pxDeselectBtn')?.addEventListener('click', clearPxSelection);
document.getElementById('pxSelColorBtn')?.addEventListener('click', () => applyPxSelection({ applyColor: true }));
document.getElementById('pxSelAlphaBtn')?.addEventListener('click', () => applyPxSelection({ applyAlpha: true }));
document.getElementById('pxSelBothBtn')?.addEventListener('click', () => applyPxSelection({ applyColor: true, applyAlpha: true }));
document.getElementById('pxSelEraseBtn')?.addEventListener('click', () => applyPxSelection({ erase: true }));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pxModal && pxModal.style.display !== 'none' && pxState.selection) {
    clearPxSelection();
  }
});
document.getElementById('pxBrushSize')?.addEventListener('input', (e) => {
  pxState.size = Math.max(1, Math.min(64, Number(e.target.value) || 1));
});
document.getElementById('pxGridToggle')?.addEventListener('change', renderPxCanvas);
document.getElementById('pxGuideToggle')?.addEventListener('change', renderPxCanvas);
document.getElementById('pxBgSelect')?.addEventListener('change', (e) => {
  const wrap = document.getElementById('pxCanvasWrap');
  if (!wrap) return;
  const presets = {
    dark: 'repeating-conic-gradient(#334155 0% 25%, #1e293b 0% 50%) 50% / 16px 16px',
    light: 'repeating-conic-gradient(#e2e8f0 0% 25%, #cbd5e1 0% 50%) 50% / 16px 16px',
    magenta: '#ff00ff',
    green: '#22c55e',
    black: '#000000',
    white: '#ffffff',
  };
  wrap.style.background = presets[e.target.value] || presets.dark;
});
document.getElementById('pxColorPicker')?.addEventListener('input', (e) => setPxColor(e.target.value));
document.getElementById('pxHexInput')?.addEventListener('change', (e) => {
  if (/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) setPxColor(e.target.value.trim());
});
document.getElementById('pxUndoBtn')?.addEventListener('click', () => {
  if (!pxState.undo.length) return;
  pxState.redo.push(pxWctx.getImageData(0, 0, pxState.w, pxState.h));
  pxWctx.putImageData(pxState.undo.pop(), 0, 0);
  renderPxCanvas();
  refreshPxSwatches();
});
document.getElementById('pxRedoBtn')?.addEventListener('click', () => {
  if (!pxState.redo.length) return;
  pxState.undo.push(pxWctx.getImageData(0, 0, pxState.w, pxState.h));
  pxWctx.putImageData(pxState.redo.pop(), 0, 0);
  renderPxCanvas();
  refreshPxSwatches();
});
document.getElementById('pxFlipHBtn')?.addEventListener('click', () => {
  pushPxUndo();
  const tmp = document.createElement('canvas');
  tmp.width = pxState.w;
  tmp.height = pxState.h;
  const tctx = tmp.getContext('2d');
  tctx.translate(pxState.w, 0);
  tctx.scale(-1, 1);
  tctx.drawImage(pxWork, 0, 0);
  pxWctx.clearRect(0, 0, pxState.w, pxState.h);
  pxWctx.drawImage(tmp, 0, 0);
  renderPxCanvas();
});
document.getElementById('pxClearBtn')?.addEventListener('click', () => {
  pushPxUndo();
  pxWctx.clearRect(0, 0, pxState.w, pxState.h);
  renderPxCanvas();
  refreshPxSwatches();
});
document.getElementById('pxDownloadBtn')?.addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = `${(document.getElementById('pxTileNameInput')?.value || 'custom-tile').trim().replace(/\s+/g, '-').toLowerCase()}.png`;
  a.href = pxWork.toDataURL('image/png');
  a.click();
});
async function saveTileToKit(saveAs) {
  const kitId = getActiveKitId();
  const nameInp = document.getElementById('pxTileNameInput');
  let label = (nameInp?.value || 'Custom Tile').trim() || 'Custom Tile';
  if (saveAs) {
    const prompted = window.prompt('Save new tile copy in kit as:', label);
    if (!prompted || !prompted.trim()) return;
    label = prompted.trim();
    if (nameInp) nameInp.value = label;
  }
  const isCurb = Boolean(document.getElementById('pxFrontLayerToggle')?.checked);
  const dataUrl = pxWork.toDataURL('image/png');
  const existingSrc = !saveAs && state.selectedCustomTile?.src?.startsWith('./assets/')
    ? state.selectedCustomTile.src
    : '';
  try {
    const resp = await fetch('/__save_kit_tile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kitId, label, isCurb, dataUrl, existingSrc }),
    });
    const res = await resp.json();
    if (!resp.ok || !res.ok) throw new Error(res.error || 'Failed to save tile');
    const bustedSrc = `${res.src}?t=${Date.now()}`;
    const ct = { kit: kitId, label: res.label, src: res.src, isCurb: res.isCurb };
    if (!state.kitImages._customImgs) state.kitImages._customImgs = {};
    const img = new Image();
    img.onload = () => {
      state.kitImages._customImgs[res.src] = img;
      render();
    };
    img.src = bustedSrc;
    state.kitImages._customImgs[res.src] = img;
    if (!persistedKitTiles.some((t) => t.src.split('?')[0] === res.src)) {
      persistedKitTiles.push(ct);
    }
    state.userCustomTiles = [...state.userCustomTiles.filter((t) => t.src !== res.src), ct];
    if (!saveAs && state.pickedTileRef && state.pickedTileRef.roomId === state.roomId) {
      const grid = state.tileGrids[state.roomId];
      if (Array.isArray(grid)) {
        const target = grid.find(
          (t) =>
            t.q === state.pickedTileRef.q &&
            t.r === state.pickedTileRef.r &&
            (t.layer ?? 0) === state.pickedTileRef.layer
        );
        if (target) {
          pushGridUndo();
          target.customSrc = res.src;
          delete target.mask;
          delete target.terrainId;
          target.zLayer = res.isCurb ? 'front' : 'back';
          updateExport();
          saveOverrides();
          refreshSidebar();
        }
      }
      state.pickedTileRef = null;
    }
    state.eraserMode = false;
    state.eyedropperMode = false;
    state.selectedDoorIdx = null;
    state.selectedPosterIdx = null;
    state.selectedSeCap = null;
    state.selectedCustomTile = ct;
    if (!state.tileBrushMode) {
      document.getElementById('toggleTileBrush')?.click();
    }
    document.getElementById('toggleEraser')?.classList.remove('active');
    document.getElementById('toggleEyedropper')?.classList.remove('active');
    updateSelectedTileLabel();
    buildTilePalette();
    if (pxModal) pxModal.style.display = 'none';
  } catch (err) {
    alert(`Save to kit failed: ${err.message}`);
  }
}

document.getElementById('groupSelectedBtn')?.addEventListener('click', () => {
  const pack = getPack();
  if (!pack) return;
  const indices = new Set(state.multiSelectedFurniture);
  if (state.selected?.kind === 'furniture') indices.add(state.selected.index);
  if (indices.size < 2) {
    alert('Shift+Click 2 or more furniture pieces first to group them.');
    return;
  }
  const gid = `grp_${Date.now().toString(36).slice(-4)}`;
  for (const idx of indices) {
    const p = pack.pieces[idx];
    if (p) p.groupId = gid;
  }
  const grpToggle = document.getElementById('moveOverlapGroupToggle');
  if (grpToggle) grpToggle.checked = true;
  saveOverrides();
  refreshSidebar();
  render();
});

document.getElementById('ungroupSelectedBtn')?.addEventListener('click', () => {
  const pack = getPack();
  if (!pack) return;
  const indices = new Set(state.multiSelectedFurniture);
  if (state.selected?.kind === 'furniture') indices.add(state.selected.index);
  for (const idx of indices) {
    const p = pack.pieces[idx];
    if (p) delete p.groupId;
  }
  state.multiSelectedFurniture.clear();
  saveOverrides();
  refreshSidebar();
  render();
});

document.getElementById('furnitureGroupFilter')?.addEventListener('change', buildFurnitureCatalog);
document.getElementById('pxSaveKitBtn')?.addEventListener('click', () => saveTileToKit(false));
document.getElementById('pxSaveAsKitBtn')?.addEventListener('click', () => saveTileToKit(true));
document.getElementById('deletePaletteTileBtn')?.addEventListener('click', async () => {
  const ct = state.selectedCustomTile;
  if (!ct) return;
  if (!window.confirm(`Delete "${ct.label}" from the kit?`)) return;
  try {
    if (ct.src?.startsWith('./assets/')) {
      const resp = await fetch('/__delete_kit_tile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ src: ct.src }),
      });
      const res = await resp.json();
      if (!resp.ok || !res.ok) throw new Error(res.error || 'Delete failed');
    }
    const cleanSrc = ct.src.split('?')[0];
    persistedKitTiles = persistedKitTiles.filter((t) => t.src.split('?')[0] !== cleanSrc);
    state.userCustomTiles = state.userCustomTiles.filter((t) => t.src.split('?')[0] !== cleanSrc);
    state.selectedCustomTile = null;
    updateSelectedTileLabel();
    buildTilePalette();
  } catch (err) {
    alert(`Delete from kit failed: ${err.message}`);
  }
});
document.getElementById('pxSaveAsFurnBtn')?.addEventListener('click', () => {
  const pack = getPack();
  if (!pack || pxState.mode !== 'furniture' || !pxState.targetPiece) return;
  const piece = pxState.targetPiece;
  const base = piece.name.replace(/\s+#\d+$/, '');
  const prompted = window.prompt('Save as new furniture piece:', `${base} #${pack.pieces.length + 1}`);
  if (!prompted || !prompted.trim()) return;
  const dataUrl = pxWork.toDataURL('image/png');
  const img = new Image();
  const newPiece = {
    name: prompted.trim(),
    src: dataUrl,
    isCustom: true,
    img,
    drawX: piece.drawX,
    drawY: piece.drawY,
    drawW: piece.drawW,
    drawH: piece.drawH,
    sortY: piece.sortY,
    box: piece.box ? { ...piece.box } : undefined,
  };
  img.onload = () => {
    render();
  };
  img.src = dataUrl;
  pack.pieces.push(newPiece);
  state.selected = { kind: 'furniture', index: pack.pieces.length - 1 };
  saveOverrides();
  refreshSidebar();
  render();
  if (pxModal) pxModal.style.display = 'none';
});
document.getElementById('pxSaveUseBtn')?.addEventListener('click', () => {
  const dataUrl = pxWork.toDataURL('image/png');
  if (pxState.mode === 'furniture' && pxState.targetPiece) {
    const piece = pxState.targetPiece;
    if (!piece.isCustom) {
      if (!Array.isArray(state.removedPieces[state.roomId])) state.removedPieces[state.roomId] = [];
      if (!state.removedPieces[state.roomId].includes(piece.name)) {
        state.removedPieces[state.roomId].push(piece.name);
      }
      piece.isCustom = true;
    }
    const img = new Image();
    img.onload = () => {
      piece.img = img;
      render();
    };
    img.src = dataUrl;
    piece.img = img;
    piece.src = dataUrl;
    saveOverrides();
    refreshSidebar();
    render();
    if (pxModal) pxModal.style.display = 'none';
    return;
  }

  const label = (document.getElementById('pxTileNameInput')?.value || 'Custom Tile').trim();
  const isCurb = Boolean(document.getElementById('pxFrontLayerToggle')?.checked);
  const ct = { label, src: dataUrl, isCurb };
  if (!state.kitImages._customImgs) state.kitImages._customImgs = {};
  const img = new Image();
  img.onload = () => {
    state.kitImages._customImgs[dataUrl] = img;
    render();
  };
  img.src = dataUrl;
  state.kitImages._customImgs[dataUrl] = img;
  state.userCustomTiles.push(ct);
  state.eraserMode = false;
  state.eyedropperMode = false;
  state.selectedDoorIdx = null;
  state.selectedPosterIdx = null;
  state.selectedSeCap = null;
  state.selectedCustomTile = ct;
  if (!state.tileBrushMode) {
    document.getElementById('toggleTileBrush')?.click();
  }
  document.getElementById('toggleEraser')?.classList.remove('active');
  document.getElementById('toggleEyedropper')?.classList.remove('active');
  updateSelectedTileLabel();
  buildTilePalette();
  if (pxModal) pxModal.style.display = 'none';
});
