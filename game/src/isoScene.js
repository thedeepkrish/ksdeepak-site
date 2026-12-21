// isoScene.js — Spacious 22x12 2:1 Isometric OmniSynergy HQ Lobby (900x510)
// with generated architectural backdrop and rounded, non-blocky pixel-art isometric props.
import { EDITOR_SAVED_OVERRIDES, EDITOR_CUSTOM_MAPS } from './editorSavedRooms.js?v=43';

export const ISO_COLS = 16;
export const ISO_ROWS = 16;
export const ISO_TW = 48;
export const ISO_TH = 24;
export const F3_TW = 64;
export const F3_TH = 32;
export const ISO_ORIGIN_X = 520;
export const ISO_ORIGIN_Y = 128;
export const ISO_WORLD_W = 1040;
export const ISO_WORLD_H = 620;

export function isoToScreenFloat(gx, gy, tw = ISO_TW, th = ISO_TH) {
  return {
    x: ISO_ORIGIN_X + (gx - gy) * (tw / 2),
    y: ISO_ORIGIN_Y + (gx + gy) * (th / 2),
  };
}

export function isoToScreen(gx, gy, tw = ISO_TW, th = ISO_TH) {
  return {
    x: Math.round(ISO_ORIGIN_X + (gx - gy) * (tw / 2)),
    y: Math.round(ISO_ORIGIN_Y + (gx + gy) * (th / 2)),
  };
}

export function screenToIso(sx, sy, tw = ISO_TW, th = ISO_TH) {
  const dx = (sx - ISO_ORIGIN_X) / (tw / 2);
  const dy = (sy - ISO_ORIGIN_Y) / (th / 2);
  return {
    gx: (dx + dy) / 2,
    gy: (dy - dx) / 2,
  };
}

function drawPoly(ctx, pts, fill, stroke = null) {
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0].x), Math.round(pts[0].y));
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(Math.round(pts[i].x), Math.round(pts[i].y));
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawIsoDiamond(ctx, gx, gy, gw, gd, fill, stroke = null, zOff = 0) {
  const p0 = isoToScreen(gx, gy);
  const p1 = isoToScreen(gx + gw, gy);
  const p2 = isoToScreen(gx + gw, gy + gd);
  const p3 = isoToScreen(gx, gy + gd);
  drawPoly(
    ctx,
    [
      { x: p0.x, y: p0.y - zOff },
      { x: p1.x, y: p1.y - zOff },
      { x: p2.x, y: p2.y - zOff },
      { x: p3.x, y: p3.y - zOff },
    ],
    fill,
    stroke
  );
}

function drawIsoBox(ctx, gx, gy, gw, gd, h, topFill, leftFill, rightFill, zBase = 0) {
  const p0 = isoToScreen(gx, gy);
  const p1 = isoToScreen(gx + gw, gy);
  const p2 = isoToScreen(gx + gw, gy + gd);
  const p3 = isoToScreen(gx, gy + gd);
  const zTop = zBase + h;
  const stroke = '#161c26';
  // Left (SW) face: p3 -> p2
  drawPoly(
    ctx,
    [
      { x: p3.x, y: p3.y - zBase },
      { x: p2.x, y: p2.y - zBase },
      { x: p2.x, y: p2.y - zTop },
      { x: p3.x, y: p3.y - zTop },
    ],
    leftFill,
    stroke
  );
  // Right (SE) face: p2 -> p1
  drawPoly(
    ctx,
    [
      { x: p2.x, y: p2.y - zBase },
      { x: p1.x, y: p1.y - zBase },
      { x: p1.x, y: p1.y - zTop },
      { x: p2.x, y: p2.y - zTop },
    ],
    rightFill,
    stroke
  );
  // Top face
  drawPoly(
    ctx,
    [
      { x: p0.x, y: p0.y - zTop },
      { x: p1.x, y: p1.y - zTop },
      { x: p2.x, y: p2.y - zTop },
      { x: p3.x, y: p3.y - zTop },
    ],
    topFill,
    stroke
  );
}

export async function loadIsoLobbyBackdrop() {
  return buildIsoLobbyBackdrop();
}

function drawNwElevator(ctx, gy0, gy1) {
  const ea = isoToScreen(0, gy0);
  const eb = isoToScreen(0, gy1);
  const mid = (gy0 + gy1) * 0.5;
  const pad = 0.08;
  const gap = 0.025;

  // Metallic outer frame
  drawPoly(
    ctx,
    [ea, eb, { x: eb.x, y: eb.y - 52 }, { x: ea.x, y: ea.y - 52 }],
    '#475569',
    '#141923'
  );

  // Left & Right brushed-steel door leaves strictly parallel to the outer frame
  const la = isoToScreen(0, gy0 + pad);
  const lb = isoToScreen(0, mid - gap);
  drawPoly(
    ctx,
    [la, lb, { x: lb.x, y: lb.y - 47 }, { x: la.x, y: la.y - 47 }],
    '#9aa6b8',
    '#1c2430'
  );

  const ra = isoToScreen(0, mid + gap);
  const rb = isoToScreen(0, gy1 - pad);
  drawPoly(
    ctx,
    [ra, rb, { x: rb.x, y: rb.y - 47 }, { x: ra.x, y: ra.y - 47 }],
    '#b5c2d4',
    '#1c2430'
  );

  // Call button panel beside elevator
  ctx.fillStyle = '#141921';
  ctx.fillRect(eb.x - 8, eb.y - 26, 5, 10);
  ctx.fillStyle = '#38d96b';
  ctx.fillRect(eb.x - 6, eb.y - 22, 2, 2);
}

export function buildOrientationBackdrop() {
  const w = ISO_WORLD_W;
  const h = ISO_WORLD_H;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, w, h);

  const pt = (gx, gy) => isoToScreen(gx, gy);

  // 8x7 Conference Room Carpet Floor (matching 48x24 tile size of 1st floor!)
  for (let gx = 0; gx < 8; gx++) {
    for (let gy = 0; gy < 7; gy++) {
      const p0 = pt(gx, gy);
      const p1 = pt(gx + 1, gy);
      const p2 = pt(gx + 1, gy + 1);
      const p3 = pt(gx, gy + 1);
      drawPoly(ctx, [p0, p1, p2, p3], (gx + gy) % 2 === 0 ? '#3d4c63' : '#354357', 'rgba(20,28,40,0.35)');
    }
  }

  // Walls (NW & NE) — 68px tall to tower cleanly above 64x64 characters
  const wallH = 68;
  for (let gy = 0; gy < 7; gy++) {
    const a = pt(0, gy);
    const b = pt(0, gy + 1);
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - wallH }, { x: a.x, y: a.y - wallH }], '#263347', '#161c26');
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - 14 }, { x: a.x, y: a.y - 14 }], '#5c3c28', '#161c26');
  }
  for (let gx = 0; gx < 8; gx++) {
    const a = pt(gx, 0);
    const b = pt(gx + 1, 0);
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - wallH }, { x: a.x, y: a.y - wallH }], '#304059', '#161c26');
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - 14 }, { x: a.x, y: a.y - 14 }], '#6e4930', '#161c26');
  }

  // Whiteboard on NE Wall
  const wa = pt(2.5, 0);
  const wb = pt(5.5, 0);
  drawPoly(
    ctx,
    [
      { x: wa.x, y: wa.y - 22 },
      { x: wb.x, y: wb.y - 22 },
      { x: wb.x, y: wb.y - 54 },
      { x: wa.x, y: wa.y - 54 },
    ],
    '#f4f6f9',
    '#161c26'
  );

  // Brushed-steel double-leaf Elevator on NW Wall (gy: 4.5..6.0)
  drawNwElevator(ctx, 4.5, 6.0);

  return c;
}

function drawNwDoorway(ctx, gy0, gy1, accent = '#38bdf8', tw = ISO_TW, th = ISO_TH) {
  const pt = (gx, gy) => isoToScreen(gx, gy, tw, th);
  const a = pt(0, gy0);
  const b = pt(0, gy1);
  const pad0 = pt(0, gy0 + 0.14);
  const pad1 = pt(0, gy1 - 0.14);

  // Outer doorframe
  drawPoly(
    ctx,
    [a, b, { x: b.x, y: b.y - 50 }, { x: a.x, y: a.y - 50 }],
    '#1e293b',
    '#0f172a'
  );
  // Recessed corridor opening
  drawPoly(
    ctx,
    [pad0, pad1, { x: pad1.x, y: pad1.y - 46 }, { x: pad0.x, y: pad0.y - 46 }],
    '#0b1220',
    '#0f172a'
  );
  // Subtle EXIT header bar
  const mid = pt(0, (gy0 + gy1) * 0.5);
  ctx.fillStyle = accent;
  ctx.fillRect(mid.x - 6, mid.y - 56, 12, 4);
}

function drawDoorMat(ctx, gx, gy, gw, gd, accent = 'rgba(56, 189, 248, 0.45)') {
  drawIsoDiamond(ctx, gx, gy, gw, gd, 'rgba(15, 23, 42, 0.65)', accent);
  drawIsoDiamond(ctx, gx + 0.12, gy + 0.15, gw - 0.24, gd - 0.3, 'rgba(56, 189, 248, 0.14)');
}

function createRoomBackdropBase(cols, rows, tileFillFn) {
  const w = ISO_WORLD_W;
  const h = ISO_WORLD_H;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, w, h);

  const pt = (gx, gy) => isoToScreen(gx, gy);
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      const p0 = pt(gx, gy);
      const p1 = pt(gx + 1, gy);
      const p2 = pt(gx + 1, gy + 1);
      const p3 = pt(gx, gy + 1);
      drawPoly(ctx, [p0, p1, p2, p3], tileFillFn(gx, gy), 'rgba(18,26,38,0.4)');
    }
  }

  const wallH = 68;
  for (let gy = 0; gy < rows; gy++) {
    const a = pt(0, gy);
    const b = pt(0, gy + 1);
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - wallH }, { x: a.x, y: a.y - wallH }], '#243142', '#141a24');
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - 12 }, { x: a.x, y: a.y - 12 }], '#3f4f66', '#141a24');
  }
  for (let gx = 0; gx < cols; gx++) {
    const a = pt(gx, 0);
    const b = pt(gx + 1, 0);
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - wallH }, { x: a.x, y: a.y - wallH }], '#2d3c52', '#141a24');
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - 12 }, { x: a.x, y: a.y - 12 }], '#4c5e78', '#141a24');
  }

  return { canvas: c, ctx, pt };
}

function drawSkylineWindow(ctx, pt, gx0, gx1) {
  const wa0 = pt(gx0, 0);
  const wa1 = pt(gx1, 0);
  const wm = pt((gx0 + gx1) * 0.5, 0);
  drawPoly(
    ctx,
    [
      { x: wa0.x, y: wa0.y - 20 },
      { x: wa1.x, y: wa1.y - 20 },
      { x: wa1.x, y: wa1.y - 56 },
      { x: wa0.x, y: wa0.y - 56 },
    ],
    '#3b6387',
    '#141a24'
  );
  const span = gx1 - gx0;
  for (let i = 0; i < 4; i++) {
    const gxT = gx0 + 0.25 + (i / 4) * (span - 0.6);
    const th = 16 + ((i * 7) % 12);
    const t0 = pt(gxT, 0);
    const t1 = pt(gxT + 0.32, 0);
    drawPoly(
      ctx,
      [
        { x: t0.x, y: t0.y - 21 },
        { x: t1.x, y: t1.y - 21 },
        { x: t1.x, y: t1.y - 21 - th },
        { x: t0.x, y: t0.y - 21 - th },
      ],
      'rgba(18, 28, 44, 0.6)'
    );
  }
  drawPoly(
    ctx,
    [
      { x: wa0.x + 8, y: wa0.y - 24 },
      { x: wa0.x + 18, y: wa0.y - 20 },
      { x: wa0.x + 28, y: wa0.y - 50 },
      { x: wa0.x + 18, y: wa0.y - 54 },
    ],
    'rgba(226, 240, 255, 0.18)'
  );
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(wm.x, wm.y - 20);
  ctx.lineTo(wm.x, wm.y - 56);
  ctx.stroke();
}

function drawKanbanBoard(ctx, pt, gx0, gx1) {
  const sa = pt(gx0, 0);
  const sb = pt(gx1, 0);
  drawPoly(
    ctx,
    [
      { x: sa.x, y: sa.y - 22 },
      { x: sb.x, y: sb.y - 22 },
      { x: sb.x, y: sb.y - 54 },
      { x: sa.x, y: sa.y - 54 },
    ],
    '#eef2f6',
    '#334155'
  );
  const step = (gx1 - gx0) / 3;
  for (const colGx of [gx0 + step, gx0 + step * 2]) {
    const cp = pt(colGx, 0);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y - 23);
    ctx.lineTo(cp.x, cp.y - 53);
    ctx.stroke();
  }
  const colors = ['#f59e0b', '#ef4444', '#3b82f6', '#2dd4bf', '#f59e0b', '#ef4444'];
  for (let i = 0; i < 6; i++) {
    const t = gx0 + 0.28 + (i % 3) * step * 0.92;
    const sp = pt(t, 0);
    const rowOff = i < 3 ? 45 : 34;
    const sx = sp.x - 4;
    const sy = sp.y - rowOff;
    drawPoly(
      ctx,
      [
        { x: sx, y: sy },
        { x: sx + 8, y: sy + 4 },
        { x: sx + 8, y: sy + 10 },
        { x: sx, y: sy + 6 },
      ],
      colors[i]
    );
  }
}

export function buildF3RoomBackdrops() {
  // 1. F3_BREAKROOM (8x7) — drawn procedurally using staff-breakroom.png as visual reference
  const breakroom = createRoomBackdropBase(8, 7, (gx, gy) =>
    (gx + gy) % 2 === 0 ? '#a47344' : '#996a3c'
  );
  {
    const { ctx, pt } = breakroom;
    // Subtle wood-plank lines parallel to NE axis
    ctx.strokeStyle = 'rgba(72, 42, 18, 0.28)';
    ctx.lineWidth = 1;
    for (let gy = 0.5; gy < 7; gy += 0.5) {
      const a = pt(0, gy);
      const b = pt(8, gy);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Brushed-steel top cap on NW & NE walls (wallH = 68)
    for (let gy = 0; gy < 7; gy++) {
      const a = pt(0, gy);
      const b = pt(0, gy + 1);
      drawPoly(
        ctx,
        [
          { x: a.x, y: a.y - 68 },
          { x: b.x, y: b.y - 68 },
          { x: b.x - 6, y: b.y - 71 },
          { x: a.x - 6, y: a.y - 71 },
        ],
        '#94a3b8',
        '#141a24'
      );
    }
    for (let gx = 0; gx < 8; gx++) {
      const a = pt(gx, 0);
      const b = pt(gx + 1, 0);
      drawPoly(
        ctx,
        [
          { x: a.x, y: a.y - 68 },
          { x: b.x, y: b.y - 68 },
          { x: b.x + 6, y: b.y - 71 },
          { x: a.x + 6, y: a.y - 71 },
        ],
        '#cbd5e1',
        '#141a24'
      );
    }

    // Low cutaway stone curbs on SW (gy = 7) and SE (gx = 8, open doorway gy = 2.5..4.5)
    const drawCurb = (gx0, gy0, gx1, gy1, faceColor, topColor) => {
      const a = pt(gx0, gy0);
      const b = pt(gx1, gy1);
      drawPoly(
        ctx,
        [a, b, { x: b.x, y: b.y - 11 }, { x: a.x, y: a.y - 11 }],
        faceColor,
        '#141a24'
      );
      drawPoly(
        ctx,
        [
          { x: a.x, y: a.y - 11 },
          { x: b.x, y: b.y - 11 },
          { x: b.x + (gy0 === gy1 ? -5 : 5), y: b.y - 14 },
          { x: a.x + (gy0 === gy1 ? -5 : 5), y: a.y - 14 },
        ],
        topColor,
        '#141a24'
      );
    };
    drawCurb(0, 7, 8, 7, '#475569', '#94a3b8');
    drawCurb(8, 0, 8, 2.5, '#334155', '#94a3b8');
    drawCurb(8, 4.5, 8, 7, '#334155', '#94a3b8');

    // Framed mountain poster on NE Wall (gx: 5.5..6.5)
    const pa = pt(5.5, 0);
    const pb = pt(6.5, 0);
    drawPoly(
      ctx,
      [
        { x: pa.x, y: pa.y - 20 },
        { x: pb.x, y: pb.y - 20 },
        { x: pb.x, y: pb.y - 46 },
        { x: pa.x, y: pa.y - 46 },
      ],
      '#38bdf8',
      '#e6b84c'
    );
    const pm = pt(6.0, 0);
    drawPoly(
      ctx,
      [
        { x: pa.x + 2, y: pa.y - 22 },
        { x: pb.x - 2, y: pb.y - 22 },
        { x: pm.x, y: pm.y - 40 },
      ],
      '#475569'
    );
    drawPoly(
      ctx,
      [
        { x: pm.x - 4, y: pm.y - 34 },
        { x: pm.x + 4, y: pm.y - 34 },
        { x: pm.x, y: pm.y - 40 },
      ],
      '#f8fafc'
    );

    drawNwElevator(ctx, 2.2, 3.7);
  }

  // 2. F3_BULLPEN (12x10)
  const bullpen = createRoomBackdropBase(12, 10, (gx, gy) =>
    (gx + gy) % 2 === 0 ? '#2f4354' : '#293b4a'
  );
  drawIsoDiamond(bullpen.ctx, 1.6, 3.6, 8.8, 2.6, 'rgba(20, 30, 44, 0.52)', 'rgba(56, 189, 248, 0.22)');
  drawIsoDiamond(bullpen.ctx, 4.2, 6.5, 3.6, 2.2, 'rgba(22, 28, 40, 0.55)', 'rgba(230, 184, 76, 0.2)');
  drawSkylineWindow(bullpen.ctx, bullpen.pt, 4.0, 7.8);
  const pa = bullpen.pt(0, 1.6);
  const pb = bullpen.pt(0, 2.7);
  drawPoly(
    bullpen.ctx,
    [
      { x: pa.x, y: pa.y - 24 },
      { x: pb.x, y: pb.y - 24 },
      { x: pb.x, y: pb.y - 46 },
      { x: pa.x, y: pa.y - 46 },
    ],
    '#1e293b',
    '#e6b84c'
  );
  const pm = bullpen.pt(0, 2.15);
  bullpen.ctx.fillStyle = '#e6b84c';
  bullpen.ctx.beginPath();
  bullpen.ctx.arc(pm.x, pm.y - 36, 4, 0, Math.PI * 2);
  bullpen.ctx.fill();
  drawNwDoorway(bullpen.ctx, 4.1, 5.9, '#f59e0b');
  drawDoorMat(bullpen.ctx, 0.0, 4.1, 0.8, 1.8, 'rgba(245, 158, 11, 0.45)');
  drawDoorMat(bullpen.ctx, 11.2, 2.2, 0.8, 1.8, 'rgba(45, 212, 191, 0.55)');
  drawDoorMat(bullpen.ctx, 11.2, 6.6, 0.8, 1.8, 'rgba(230, 184, 76, 0.55)');

  // 3. F3_MAILROOM (8x8)
  const mailroom = createRoomBackdropBase(8, 8, (gx, gy) =>
    (gx + gy) % 2 === 0 ? '#3a4252' : '#323947'
  );
  drawIsoDiamond(mailroom.ctx, 2.0, 2.2, 4.0, 3.6, 'rgba(24, 30, 42, 0.45)', 'rgba(230, 184, 76, 0.35)');
  drawNwDoorway(mailroom.ctx, 3.1, 4.9, '#38bdf8');
  drawDoorMat(mailroom.ctx, 0.0, 3.1, 0.8, 1.8, 'rgba(56, 189, 248, 0.5)');

  // 4. F3_WARROOM (9x8)
  const warroom = createRoomBackdropBase(9, 8, (gx, gy) =>
    (gx + gy) % 2 === 0 ? '#364b5e' : '#2f4254'
  );
  drawIsoDiamond(warroom.ctx, 2.0, 2.0, 5.0, 4.0, 'rgba(30, 58, 72, 0.55)', 'rgba(45, 212, 191, 0.25)');
  drawSkylineWindow(warroom.ctx, warroom.pt, 1.2, 4.4);
  drawKanbanBoard(warroom.ctx, warroom.pt, 5.2, 8.0);
  drawNwDoorway(warroom.ctx, 3.1, 4.9, '#2dd4bf');
  drawDoorMat(warroom.ctx, 0.0, 3.1, 0.8, 1.8, 'rgba(45, 212, 191, 0.5)');

  return {
    F3_BREAKROOM: breakroom.canvas,
    F3_BULLPEN: bullpen.canvas,
    F3_MAILROOM: mailroom.canvas,
    F3_WARROOM: warroom.canvas,
  };
}

const F3_PACK_ORIGIN_X = 228;
const F3_PACK_ORIGIN_Y = 118;
export const F3_PACK_SCALE = 1.0; // Native 1:1 64x32 pack resolution (zero downscale pixelation)

export const F3_ROOM_PACKS = {
  F3_BREAKROOM: {
    base: './assets/rooms/staff-breakroom-room-pack',
    noFurniture: 'staff-breakroom-no-furniture.png',
    curbCols: 7,
    curbRows: 6,
    curbOpenings: [{ side: 'E', from: 2, to: 4 }],
    extraPieces: [
      {
        name: 'water cooler',
        src: './assets/props/water_cooler/water_cooler/rotations/water_cooler.png',
        gx: 5.0,
        gy: 0.45,
        footOffsetY: 3,
        box: { gx0: 4.72, gy0: 0.15, gx1: 5.28, gy1: 0.7 },
      },
    ],
    boxes: {
      'furniture/03-refrigerator.png': { gx0: 0.35, gy0: 0.05, gx1: 1.35, gy1: 0.8 },
      'furniture/01-trash-bin.png': { gx0: 1.35, gy0: 0.05, gx1: 2.0, gy1: 0.5 },
      'furniture/02-stack-of-cups.png': { gx0: 1.95, gy0: 0.05, gx1: 2.25, gy1: 0.5 },
      'furniture/04-counter-with-coffee-machine-and-mugs.png': { gx0: 2.25, gy0: 0.05, gx1: 4.6, gy1: 0.53 },
      'furniture/05-vending-machine.png': { gx0: 0.05, gy0: 4.35, gx1: 0.78, gy1: 5.4 },
      'furniture/06-potted-fern.png': { gx0: 6.0, gy0: 1.45, gx1: 6.75, gy1: 2.15 },
      'furniture/07-chair-by-left-side-of-table.png': { gx0: 3.45, gy0: 4.9, gx1: 4.15, gy1: 5.6 },
      'furniture/08-round-table-with-vase.png': { gx0: 4.4, gy0: 4.55, gx1: 5.45, gy1: 5.45 },
      'furniture/09-chair-in-front-of-table.png': { gx0: 5.65, gy0: 4.95, gx1: 6.3, gy1: 5.6 },
    },
  },
  F3_BULLPEN: {
    base: './assets/rooms/cubicle-bullpen-room-pack',
    noFurniture: 'cubicle-bullpen-no-furniture.png',
    curbCols: 7,
    curbRows: 6,
    curbOpenings: [
      { side: 'E', from: 0, to: 2 },
      { side: 'E', from: 3, to: 5 },
    ],
    boxes: {
      'furniture/01-server-rack-tall.png': { gx0: 0.25, gy0: 0.05, gx1: 1.0, gy1: 0.85 },
      'furniture/03-server-rack-wide.png': { gx0: 1.0, gy0: 0.05, gx1: 1.8, gy1: 0.85 },
      'furniture/02-brown-chair-back-left.png': { gx0: 1.15, gy0: 1.55, gx1: 1.65, gy1: 2.05 },
      'furniture/04-back-desk-left.png': { gx0: 1.65, gy0: 1.5, gx1: 2.35, gy1: 2.45 },
      'furniture/05-cubicle-partition-middle.png': { gx0: 2.35, gy0: 1.4, gx1: 2.55, gy1: 2.65 },
      'furniture/07-back-desk-right.png': { gx0: 2.55, gy0: 1.5, gx1: 3.3, gy1: 2.45 },
      'furniture/08-black-office-chair-back.png': { gx0: 3.25, gy0: 1.75, gx1: 3.8, gy1: 2.3 },
      'furniture/09-wall-side-desk.png': { gx0: 3.95, gy0: 0.05, gx1: 5.35, gy1: 0.95 },
      'furniture/06-paper-stack.png': { gx0: 0.15, gy0: 3.85, gx1: 0.75, gy1: 4.35 },
      'furniture/10-copier-machine.png': { gx0: 0.05, gy0: 4.35, gx1: 0.95, gy1: 5.25 },
      'furniture/11-brown-chair-front-left.png': { gx0: 1.75, gy0: 4.1, gx1: 2.25, gy1: 4.6 },
      'furniture/16-front-left-desk.png': { gx0: 2.25, gy0: 3.95, gx1: 2.95, gy1: 4.95 },
      'furniture/15-cubicle-partition-front-left.png': { gx0: 2.95, gy0: 3.85, gx1: 3.15, gy1: 5.15 },
      'furniture/18-front-desk-with-books.png': { gx0: 3.15, gy0: 3.95, gx1: 3.95, gy1: 4.95 },
      'furniture/19-front-left-black-chair.png': { gx0: 3.9, gy0: 4.25, gx1: 4.45, gy1: 4.8 },
      'furniture/12-right-desk-chair.png': { gx0: 4.75, gy0: 2.55, gx1: 5.25, gy1: 3.1 },
      'furniture/13-right-desk.png': { gx0: 5.15, gy0: 2.2, gx1: 5.95, gy1: 3.15 },
      'furniture/14-cubicle-partition-right.png': { gx0: 5.9, gy0: 2.05, gx1: 6.1, gy1: 3.25 },
      'furniture/17-metal-tray.png': { gx0: 5.85, gy0: 2.4, gx1: 6.4, gy1: 2.95 },
      'furniture/20-recycling-trash-can.png': { gx0: 5.45, gy0: 5.05, gx1: 6.15, gy1: 5.75 },
    },
  },
  F3_MAILROOM: {
    base: './assets/rooms/mailroom-room-pack',
    tiles: 'kit/mailroom-tiles.png',
    cols: 12,
    rows: 10,
    openings: [{ side: 'W', from: 4, to: 6 }],
    shifts: {
      '01-shelving-rack-with-cardboard-boxes.png': [2.2, 0],
      '02-potted-plant.png': [0, 3.6],
      '04-wooden-counter-with-scale-mugs-and-calculator.png': [2.5, 2.0],
      '03-shredded-paper-pile.png': [4.2, 0.8],
      '05-paper-shredder.png': [4.2, 0.8],
      '06-loose-papers-by-printer.png': [4.2, 3.2],
      '07-office-printer.png': [4.2, 3.2],
    },
  },
  F3_WARROOM: {
    base: './assets/rooms/war-room-room-pack',
    tiles: 'kit/war-room-tiles.png',
    cols: 13,
    rows: 10,
    openings: [{ side: 'W', from: 4, to: 6 }],
    shifts: {
      '01-sideboard-with-binders-and-desk-lamp.png': [3.0, 0],
      '04-potted-palm-plant-left.png': [0, 3.6],
      '05-potted-fiddle-leaf-plant-right.png': [5.4, 0],
      '02-chair-behind-table-near-sideboard.png': [3.0, 2.0],
      '03-chair-at-back-right-of-table.png': [3.0, 2.0],
      '06-chair-at-right-end-of-table.png': [3.0, 2.0],
      '07-chair-at-front-left-of-table.png': [3.0, 2.0],
      '08-chair-at-front-middle-of-table.png': [3.0, 2.0],
      '09-conference-table-with-books-vase-and-cups.png': [3.0, 2.0],
      '10-chair-at-front-right-of-table.png': [3.0, 2.0],
    },
  },
  LOBBY: {
    base: './assets/rooms/lobby-room-pack',
    tiles: 'kit/lobby-tiles.png',
    cols: 12,
    rows: 12,
    openings: [{ side: 'S', from: 5, to: 7 }],
    shifts: {},
  },
  ORIENTATION: {
    base: './assets/rooms/orientation-room-room-pack',
    tiles: 'kit/orientation-room-tiles.png',
    cols: 8,
    rows: 7,
    openings: [],
    shifts: {},
  },
};

export const F3_KIT_CATALOG = {
  breakroom: {
    label: 'Breakroom Kit',
    tiles: './assets/rooms/staff-breakroom-room-pack/kit/staff-breakroom-tiles.png',
    doorTiles: './assets/rooms/staff-breakroom-room-pack/kit/staff-breakroom-door-tiles.png',
    kitImg: './assets/rooms/staff-breakroom-room-pack/kit/staff-breakroom-kit.png',
  },
  bullpen: {
    label: 'Bullpen Kit',
    tiles: './assets/rooms/cubicle-bullpen-room-pack/kit/cubicle-bullpen-tiles.png',
    doorTiles: './assets/rooms/cubicle-bullpen-room-pack/kit/cubicle-bullpen-door-tiles.png',
    kitImg: './assets/rooms/cubicle-bullpen-room-pack/kit/cubicle-bullpen-kit.png',
  },
  mailroom: {
    label: 'Mailroom Kit',
    tiles: './assets/rooms/mailroom-room-pack/kit/mailroom-tiles.png',
    doorTiles: './assets/rooms/mailroom-room-pack/kit/mailroom-door-tiles.png',
    kitImg: './assets/rooms/mailroom-room-pack/kit/mailroom-kit.png',
  },
  warroom: {
    label: 'War Room Kit',
    tiles: './assets/rooms/war-room-room-pack/kit/war-room-tiles.png',
    doorTiles: './assets/rooms/war-room-room-pack/kit/war-room-door-tiles.png',
    kitImg: './assets/rooms/war-room-room-pack/kit/war-room-kit.png',
  },
  lobby: {
    label: 'Lobby Kit',
    tiles: './assets/rooms/lobby-room-pack/kit/lobby-tiles.png',
    doorTiles: './assets/rooms/lobby-room-pack/kit/lobby-door-tiles.png',
    kitImg: './assets/rooms/lobby-room-pack/kit/lobby-kit.png',
  },
  orientation: {
    label: 'Orientation Kit',
    tiles: './assets/rooms/orientation-room-room-pack/kit/orientation-room-tiles.png',
    doorTiles: './assets/rooms/orientation-room-room-pack/kit/orientation-room-door-tiles.png',
    kitImg: './assets/rooms/orientation-room-room-pack/kit/orientation-room-kit.png',
  },
};

export const F3_FURNITURE_CATALOG = [
  // Breakroom
  { name: 'water cooler', kit: 'breakroom', src: './assets/props/water_cooler/water_cooler/rotations/water_cooler.png' },
  { name: 'trash bin', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/01-trash-bin.png' },
  { name: 'stack of cups', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/02-stack-of-cups.png' },
  { name: 'refrigerator', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/03-refrigerator.png' },
  { name: 'coffee counter', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/04-counter-with-coffee-machine-and-mugs.png' },
  { name: 'vending machine', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/05-vending-machine.png' },
  { name: 'potted fern', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/06-potted-fern.png' },
  { name: 'cafe chair L', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/07-chair-by-left-side-of-table.png' },
  { name: 'cafe table', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/08-round-table-with-vase.png' },
  { name: 'cafe chair R', kit: 'breakroom', src: './assets/rooms/staff-breakroom-room-pack/furniture/09-chair-in-front-of-table.png' },
  // Bullpen
  { name: 'server rack tall', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/01-server-rack-tall.png' },
  { name: 'brown chair back left', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/02-brown-chair-back-left.png' },
  { name: 'server rack wide', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/03-server-rack-wide.png' },
  { name: 'back desk left', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/04-back-desk-left.png' },
  { name: 'cubicle partition middle', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/05-cubicle-partition-middle.png' },
  { name: 'paper stack', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/06-paper-stack.png' },
  { name: 'back desk right', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/07-back-desk-right.png' },
  { name: 'black office chair back', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/08-black-office-chair-back.png' },
  { name: 'wall side desk', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/09-wall-side-desk.png' },
  { name: 'copier machine', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/10-copier-machine.png' },
  { name: 'brown chair front left', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/11-brown-chair-front-left.png' },
  { name: 'right desk chair', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/12-right-desk-chair.png' },
  { name: 'right desk', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/13-right-desk.png' },
  { name: 'cubicle partition right', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/14-cubicle-partition-right.png' },
  { name: 'cubicle partition front left', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/15-cubicle-partition-front-left.png' },
  { name: 'front left desk', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/16-front-left-desk.png' },
  { name: 'metal tray', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/17-metal-tray.png' },
  { name: 'front desk with books', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/18-front-desk-with-books.png' },
  { name: 'front left black chair', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/19-front-left-black-chair.png' },
  { name: 'recycling can', kit: 'bullpen', src: './assets/rooms/cubicle-bullpen-room-pack/furniture/20-recycling-trash-can.png' },
  // Mailroom
  { name: 'mailroom shelving', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/01-shelving-rack-with-cardboard-boxes.png' },
  { name: 'potted plant', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/02-potted-plant.png' },
  { name: 'shredded paper pile', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/03-shredded-paper-pile.png' },
  { name: 'mailroom counter', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/04-wooden-counter-with-scale-mugs-and-calculator.png' },
  { name: 'paper shredder', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/05-paper-shredder.png' },
  { name: 'loose papers', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/06-loose-papers-by-printer.png' },
  { name: 'office printer', kit: 'mailroom', src: './assets/rooms/mailroom-room-pack/furniture/07-office-printer.png' },
  // War Room
  { name: 'warroom sideboard', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/01-sideboard-with-binders-and-desk-lamp.png' },
  { name: 'warroom chair back', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/02-chair-behind-table-near-sideboard.png' },
  { name: 'warroom chair back R', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/03-chair-at-back-right-of-table.png' },
  { name: 'potted palm', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/04-potted-palm-plant-left.png' },
  { name: 'fiddle leaf plant', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/05-potted-fiddle-leaf-plant-right.png' },
  { name: 'warroom chair right end', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/06-chair-at-right-end-of-table.png' },
  { name: 'warroom chair front L', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/07-chair-at-front-left-of-table.png' },
  { name: 'warroom chair front mid', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/08-chair-at-front-middle-of-table.png' },
  { name: 'conference table', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/09-conference-table-with-books-vase-and-cups.png' },
  { name: 'warroom chair front R', kit: 'warroom', src: './assets/rooms/war-room-room-pack/furniture/10-chair-at-front-right-of-table.png' },
  // Lobby
  { name: 'lobby turnstile gates', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/01-turnstile-gates.png' },
  { name: 'lobby potted fern', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/02-potted-fern-plant.png' },
  { name: 'lobby grey sofa', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/03-grey-sofa.png' },
  { name: 'lobby reception desk', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/04-reception-desk.png' },
  { name: 'lobby armchair right', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/05-black-armchair-right.png' },
  { name: 'lobby side table', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/06-wooden-side-table.png' },
  { name: 'lobby armchair front', kit: 'lobby', src: './assets/rooms/lobby-room-pack/furniture/07-black-armchair-front.png' },
  // Orientation
  { name: 'orientation brass fern', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/01-brass-pot-with-fern.png' },
  { name: 'orientation back chair L', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/02-back-chair-left.png' },
  { name: 'orientation back chair mid', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/03-back-chair-middle.png' },
  { name: 'orientation left chair', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/04-chair-at-table-s-left-end.png' },
  { name: 'orientation back chair R', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/05-back-chair-right.png' },
  { name: 'orientation front chair mid', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/06-chair-at-table-s-front-side-middle.png' },
  { name: 'orientation front chair R', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/07-chair-at-table-s-front-corner.png' },
  { name: 'orientation glass table', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/08-glass-side-table.png' },
  { name: 'orientation potted palm', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/09-potted-palm.png' },
  { name: 'orientation conference table', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/10-conference-table.png' },
  { name: 'orientation lectern', kit: 'orientation', src: './assets/rooms/orientation-room-room-pack/furniture/11-lectern-with-laptop.png' },
  // Standalone Furniture & Plants
  { name: 'left office chair', kit: 'bullpen', src: './assets/props/Left_office_chair/rotations/Left_office_chair.png' },
  { name: 'potted fern 2', kit: 'lobby', src: './assets/props/Potted_fern/rotations/Potted_fern.png' },
  { name: 'potted rubber plant', kit: 'lobby', src: './assets/props/Potted_rubber_plant/rotations/Potted_rubber_plant.png' },
  { name: 'water cooler 2', kit: 'breakroom', src: './assets/props/Water_cooler_2/rotations/Water_cooler.png' },
  // Blue Carpet (6 original untouched sprites) -> moved to customKitTiles.js as 2x2 tiles
  // Barista Station (8 directions)
  ...[
    ['S', 'south'],
    ['SE', 'south-east'],
    ['E', 'east'],
    ['NE', 'north-east'],
    ['N', 'north'],
    ['NW', 'north-west'],
    ['W', 'west'],
    ['SW', 'south-west'],
  ].map(([dir, file]) => ({
    name: `barista station ${dir}`,
    kit: 'lobby',
    src: `./assets/props/barrista_station_in_a_corporat/barrista_station_in_a_corporat/rotations/${file}.png`,
  })),
  // Welcome Reception Desk (8 directions)
  ...[
    ['S', 'south'],
    ['SE', 'south-east'],
    ['E', 'east'],
    ['NE', 'north-east'],
    ['N', 'north'],
    ['NW', 'north-west'],
    ['W', 'west'],
    ['SW', 'south-west'],
  ].map(([dir, file]) => ({
    name: `welcome reception desk ${dir}`,
    kit: 'lobby',
    src: `./assets/props/corporate_welcome_reception_de/corporate_welcome_reception_de/rotations/${file}.png`,
  })),
  // Low Table & 3-Seater Sofa (8 directions)
  ...[
    ['S', 'south'],
    ['SE', 'south-east'],
    ['E', 'east'],
    ['NE', 'north-east'],
    ['N', 'north'],
    ['NW', 'north-west'],
    ['W', 'west'],
    ['SW', 'south-west'],
  ].map(([dir, file]) => ({
    name: `low table sofa ${dir}`,
    kit: 'lobby',
    src: `./assets/props/low_table_in_front_of_a_three/low_table_in_front_of_a_three/rotations/${file}.png`,
  })),
  // Two Black Single Couches Side by Side (8 directions)
  ...[
    ['S', 'south'],
    ['SE', 'south-east'],
    ['E', 'east'],
    ['NE', 'north-east'],
    ['N', 'north'],
    ['NW', 'north-west'],
    ['W', 'west'],
    ['SW', 'south-west'],
  ].map(([dir, file]) => ({
    name: `two black single couches ${dir}`,
    kit: 'lobby',
    src: `./assets/props/two_black_single_couch_side_by/two_black_single_couch_side_by/rotations/${file}.png`,
  })),
  // Wall Props
  { name: 'mountain poster', kit: 'breakroom', src: './assets/props/posters/mountain-poster.png' },
  { name: 'sunrise poster', kit: 'bullpen', src: './assets/props/posters/sunrise-poster.png' },
  { name: 'mailroom poster', kit: 'mailroom', src: './assets/props/posters/mailroom-poster.png' },
  { name: 'warroom poster', kit: 'warroom', src: './assets/props/posters/warroom-poster.png' },
  { name: 'espresso sign', kit: 'breakroom', posterIdx: 1 },
  // Inspirational Posters & Corporate Windows (8 directions each)
  ...[
    ['S', 'south'],
    ['SE', 'south-east'],
    ['E', 'east'],
    ['NE', 'north-east'],
    ['N', 'north'],
    ['NW', 'north-west'],
    ['W', 'west'],
    ['SW', 'south-west'],
  ].flatMap(([dir, file]) => [
    {
      name: `inspirational poster ${dir}`,
      kit: 'lobby',
      src: `./assets/props/Corporate_inspirational_poster/Corporate_inspirational_poster/rotations/${file}.png`,
    },
    {
      name: `poster blank ${dir}`,
      kit: 'lobby',
      src: `./assets/props/corporate_posters_without_word/corporate_posters_without_word/rotations/${file}.png`,
    },
    {
      name: `corp window ${dir}`,
      kit: 'lobby',
      src: `./assets/props/windows_looking_out_into_corpo/windows_looking_out_into_corpo/rotations/${file}.png`,
    },
  ]),
  // Office Desks with Chairs (8-direction spritesheet)
  ...[
    'S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW',
  ].map((dir, frameIdx) => ({
    name: `office desk ${dir}`,
    kit: 'bullpen',
    sheet: './assets/props/Office_desks_with_chairs_in_di-spritesheet/Office_desks_with_chairs_in_di.png?v=3',
    frameIdx,
    cellW: 170,
    cellH: 170,
    scale: 0.55,
  })),
  // Server Rack (solo & with desk, 8 directions each)
  ...[
    ['S', 'south'],
    ['SE', 'south-east'],
    ['E', 'east'],
    ['NE', 'north-east'],
    ['N', 'north'],
    ['NW', 'north-west'],
    ['W', 'west'],
    ['SW', 'south-west'],
  ].flatMap(([dir, file]) => [
    {
      name: `server rack solo ${dir}`,
      kit: 'bullpen',
      sheet: `./assets/props/server_rack/without_the_desk_on/rotations/${file}.png`,
      frameIdx: 0,
      cellW: 151,
      cellH: 151,
      scale: 0.72,
    },
    {
      name: `server rack + desk ${dir}`,
      kit: 'bullpen',
      sheet: `./assets/props/server_rack/server_rack/rotations/${file}.png`,
      frameIdx: 0,
      cellW: 151,
      cellH: 151,
      scale: 0.72,
    },
  ]),
];

const _sheetFrameCache = {};
export async function getSpritesheetFrameSrc(src, frameIdx, cellW = 170, cellH = 170, scale = 0.55) {
  const key = `${src}#${frameIdx}@${scale}`;
  if (_sheetFrameCache[key]) return _sheetFrameCache[key];
  const img = await loadImage(src);
  const tmp = document.createElement('canvas');
  tmp.width = cellW;
  tmp.height = cellH;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, frameIdx * cellW, 0, cellW, cellH, 0, 0, cellW, cellH);
  const d = tctx.getImageData(0, 0, cellW, cellH).data;
  let minX = cellW, minY = cellH, maxX = -1, maxY = -1;
  for (let y = 0; y < cellH; y++) {
    for (let x = 0; x < cellW; x++) {
      if (d[(y * cellW + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return src;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(cw * scale));
  out.height = Math.max(1, Math.round(ch * scale));
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = false;
  octx.drawImage(tmp, minX, minY, cw, ch, 0, 0, out.width, out.height);
  _sheetFrameCache[key] = out.toDataURL('image/png');
  return _sheetFrameCache[key];
}

export const F3_EXTRACTED_POSTERS = {};
const _posterSpriteSrcCache = {};
export function extractOriginalPosterFromCanvas(backdropCanvas, _kitImg = null, gx0 = 6.125, gx1 = 6.875) {
  const pa = isoToScreen(gx0, 0, F3_TW, F3_TH);
  const pb = isoToScreen(gx1, 0, F3_TW, F3_TH);
  const sx = Math.floor(pa.x);
  const sy = Math.floor(pa.y - 82);
  const ex = Math.ceil(pb.x);
  const ey = Math.ceil(pb.y - 24);
  const w = Math.max(1, ex - sx);
  const h = Math.max(1, ey - sy);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pa.x - sx, pa.y - 81 - sy);
  ctx.lineTo(pb.x - sx, pb.y - 81 - sy);
  ctx.lineTo(pb.x - sx, pb.y - 25 - sy);
  ctx.lineTo(pa.x - sx, pa.y - 25 - sy);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(backdropCanvas, sx, sy, w, h, 0, 0, w, h);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const tight = document.createElement('canvas');
  tight.width = cw;
  tight.height = ch;
  tight.getContext('2d').drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
  return { src: tight.toDataURL('image/png'), drawX: sx + minX, drawY: sy + minY, drawW: cw, drawH: ch };
}

export const F3_EXTRACTED_CABLES = {};
export function extractWallCablesFromCanvas(backdropCanvas) {
  if (!backdropCanvas) return null;
  const p0 = isoToScreen(0.85, 0, F3_TW, F3_TH);
  const p1 = isoToScreen(2.72, 0, F3_TW, F3_TH);
  const sx = Math.floor(p0.x);
  const sy = Math.floor(p0.y - 96);
  const ex = Math.ceil(p1.x);
  const ey = Math.ceil(p1.y - 8);
  const w = Math.max(1, ex - sx);
  const h = Math.max(1, ey - sy);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const clipRect = (gxA, gxB, zTop, zBot) => {
    const a = isoToScreen(gxA, 0, F3_TW, F3_TH);
    const b = isoToScreen(gxB, 0, F3_TW, F3_TH);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x - sx, a.y - zTop - sy);
    ctx.lineTo(b.x - sx, b.y - zTop - sy);
    ctx.lineTo(b.x - sx, b.y - zBot - sy);
    ctx.lineTo(a.x - sx, a.y - zBot - sy);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(backdropCanvas, sx, sy, w, h, 0, 0, w, h);
    ctx.restore();
  };
  // Left vent/cable conduit behind tall server rack + right cable conduit & bend behind wide server rack
  clipRect(0.85, 1.25, 94, 72);
  clipRect(2.26, 2.72, 96, 8);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], b = d[i + 2];
    const keep = r < 45 || r > 105 || b - r > 28;
    if (!keep) d[i + 3] = 0;
  }
  ctx.putImageData(imgData, 0, 0);

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const tight = document.createElement('canvas');
  tight.width = cw;
  tight.height = ch;
  tight.getContext('2d').drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
  return { src: tight.toDataURL('image/png'), drawX: sx + minX, drawY: sy + minY, drawW: cw, drawH: ch };
}

export function getPosterSpriteSrc(posterIdx = 0) {
  if (_posterSpriteSrcCache[posterIdx]) return _posterSpriteSrcCache[posterIdx];
  const full = buildPosterTileCanvas(posterIdx);
  const c = document.createElement('canvas');
  if (posterIdx === 1) {
    c.width = 16;
    c.height = 20;
    c.getContext('2d').drawImage(full, 8, 60, 16, 20, 0, 0, 16, 20);
  } else if (posterIdx === 2) {
    c.width = 48;
    c.height = 52;
    c.getContext('2d').drawImage(full, 4, 48, 48, 52, 0, 0, 48, 52);
  } else {
    c.width = 22;
    c.height = 46;
    c.getContext('2d').drawImage(full, 5, 62, 22, 46, 0, 0, 22, 46);
  }
  _posterSpriteSrcCache[posterIdx] = c.toDataURL('image/png');
  return _posterSpriteSrcCache[posterIdx];
}

const _seCurbCapCache = { sw: new WeakMap(), ne: new WeakMap() };
export function buildSeCurbCapCanvas(tilesImg, side = 'sw', kitPreviewImg = null) {
  const srcImg = kitPreviewImg || tilesImg;
  if (!srcImg || Array.isArray(srcImg)) return null;
  const key = side === 'ne' ? 'ne' : 'sw';
  if (_seCurbCapCache[key].has(srcImg)) return _seCurbCapCache[key].get(srcImg);
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (kitPreviewImg) {
    // Slice the untouched closed-edge SE curb tile directly from *-kit.png
    const ox = key === 'ne' ? 526 : 448;
    const oy = key === 'ne' ? 207 : 245;
    const minLx = key === 'ne' ? 23 : 22;
    const maxLx = key === 'ne' ? 64 : 56;
    const minLy = key === 'ne' ? 86 : 96;
    ctx.drawImage(kitPreviewImg, ox, oy, 64, 128, 0, 0, 64, 128);
    const imgData = ctx.getImageData(0, 0, 64, 128);
    const d = imgData.data;
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 64; x++) {
        const i = (y * 64 + x) * 4;
        if (x < minLx || x >= maxLx || y < minLy) {
          d[i + 3] = 0;
          continue;
        }
        if (d[i] > d[i + 1] + 16) {
          d[i + 3] = 0;
        }
      }
    }
    // Flood-fill pure black exterior background from bottom/right edges so interior dark outline pixels stay intact
    const visited = new Uint8Array(64 * 128);
    const queue = [];
    const tryPushBg = (x, y) => {
      if (x < 0 || x >= 64 || y < 0 || y >= 128) return;
      const idx = y * 64 + x;
      if (visited[idx]) return;
      const i = idx * 4;
      if (d[i + 3] === 0 || (d[i] <= 2 && d[i + 1] <= 2 && d[i + 2] <= 2)) {
        visited[idx] = 1;
        d[i + 3] = 0;
        queue.push(idx);
      }
    };
    for (let x = 0; x < 64; x++) tryPushBg(x, 127);
    for (let y = 110; y < 128; y++) tryPushBg(maxLx - 1, y);
    while (queue.length) {
      const cur = queue.pop();
      const cx = cur % 64;
      const cy = (cur - cx) / 64;
      tryPushBg(cx - 1, cy);
      tryPushBg(cx + 1, cy);
      tryPushBg(cx, cy - 1);
      tryPushBg(cx, cy + 1);
    }
    ctx.putImageData(imgData, 0, 0);
  } else {
    const sx = (10 % 4) * 64;
    const sy = Math.floor(10 / 4) * 128;
    ctx.drawImage(tilesImg, sx, sy, 64, 128, 0, 0, 64, 128);
  }
  _seCurbCapCache[key].set(srcImg, c);
  return c;
}

export function generateRoomTileGrid(cols, rows, kitId = 'bullpen', openings = [], minGx = 0, minGy = 0) {
  const tiles = [];
  const isFloor = (vq, vr) => vq >= minGx && vq <= cols && vr >= minGy && vr <= rows;
  const getEastOpeningMask = (q, r) => {
    if (q !== cols) return null;
    for (const op of openings) {
      if (op.side !== 'E') continue;
      if (r === op.from) return 10;
      if (r > op.from && r < op.to) return 0;
    }
    return null;
  };
  for (let s = minGx + minGy - 2; s <= cols + rows; s++) {
    for (let q = minGx - 1; q <= cols; q++) {
      const r = s - q;
      if (r < minGy - 1 || r > rows) continue;
      const eastMask = getEastOpeningMask(q, r);
      let mask;
      if (eastMask !== null) {
        mask = eastMask;
      } else {
        const nw = isFloor(q, r) ? 8 : 0;
        const ne = isFloor(q + 1, r) ? 4 : 0;
        const sw = isFloor(q, r + 1) ? 2 : 0;
        const se = isFloor(q + 1, r + 1) ? 1 : 0;
        mask = nw | ne | sw | se;
      }
      if (mask === 0) continue;
      let seCap = null;
      if (q === cols && mask === 10) {
        if (openings.some((op) => op.side === 'E' && r === op.from)) seCap = 'ne';
        else if (openings.some((op) => op.side === 'E' && r === op.to)) seCap = 'sw';
      }
      const isCurb = [10, 12, 14].includes(mask) || (q >= cols && mask === 8);
      tiles.push({
        q,
        r,
        layer: 0,
        kit: kitId,
        mask,
        ...(seCap ? { seCap } : {}),
        zLayer: isCurb ? 'front' : 'back',
      });
    }
  }
  return tiles;
}

export function getTileGridBox(t) {
  if (t.box) return t.box;
  if (t.mask === 12) return { gx0: t.q, gy0: t.r - 0.35, gx1: t.q + 1, gy1: t.r + 0.65 };
  if (t.mask === 10) return { gx0: t.q - 0.35, gy0: t.r, gx1: t.q + 0.65, gy1: t.r + 1 };
  if (t.mask === 8 || t.mask === 14) return { gx0: t.q - 0.35, gy0: t.r - 0.35, gx1: t.q + 0.65, gy1: t.r + 0.65 };
  return { gx0: t.q, gy0: t.r, gx1: t.q + 1, gy1: t.r + 1 };
}

export function getTileDefaultSortY(t) {
  const b = getTileGridBox(t);
  return Math.round(isoToScreenFloat(b.gx1, b.gy1, F3_TW, F3_TH).y);
}

const _posterTileCache = {};
export function buildPosterTileCanvas(posterIdx = 0) {
  if (_posterTileCache[posterIdx]) return _posterTileCache[posterIdx];
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.save();
  if (posterIdx === 1) {
    // Laminated sign
    ctx.transform(1, 0.5, 0, 1, 8, 60);
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 16, 12);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(1, 1, 14, 10);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(2, 2, 12, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(3, 3, 10, 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(3, 6, 10, 1);
    ctx.fillRect(3, 8, 8, 1);
  } else if (posterIdx === 2) {
    // Framed War Room Kanban Board (zero wall background)
    ctx.transform(1, 0.5, 0, 1, 4, 48);
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 48, 28);
    ctx.fillStyle = '#475569';
    ctx.fillRect(1, 1, 46, 26);
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(3, 3, 42, 22);
    // Column dividers
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(16, 4, 1, 20);
    ctx.fillRect(30, 4, 1, 20);
    // Sticky notes
    const notes = [
      [5, 6, '#f59e0b'], [10, 8, '#ef4444'], [5, 14, '#3b82f6'],
      [19, 6, '#2dd4bf'], [24, 9, '#f59e0b'], [19, 15, '#ef4444'],
      [33, 7, '#22c55e'], [38, 11, '#3b82f6'],
    ];
    for (const [nx, ny, col] of notes) {
      ctx.fillStyle = col;
      ctx.fillRect(nx, ny, 4, 4);
    }
  } else if (posterIdx === 3) {
    // Framed Mailroom Parcel Poster (zero wall background)
    ctx.transform(1, 0.5, 0, 1, 5, 62);
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 22, 34);
    ctx.fillStyle = '#c89b3c';
    ctx.fillRect(1, 1, 20, 32);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(3, 3, 16, 28);
    // Red header bar
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(4, 5, 14, 4);
    // Cardboard parcel icon
    ctx.fillStyle = '#d97706';
    ctx.fillRect(6, 12, 10, 9);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(10, 12, 2, 9);
    // Caption lines
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(5, 24, 12, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(6, 27, 10, 1);
  } else {
    // Framed mountain poster
    ctx.transform(1, 0.5, 0, 1, 5, 62);
    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, 22, 34);
    ctx.fillStyle = '#c89b3c';
    ctx.fillRect(1, 1, 20, 32);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(3, 3, 16, 22);
    // Mountain peak
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(3, 25);
    ctx.lineTo(11, 9);
    ctx.lineTo(19, 25);
    ctx.closePath();
    ctx.fill();
    // Snow cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(8, 15);
    ctx.lineTo(11, 9);
    ctx.lineTo(14, 15);
    ctx.lineTo(11, 13);
    ctx.closePath();
    ctx.fill();
    // Caption area
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(3, 25, 16, 6);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(5, 27, 12, 2);
  }
  ctx.restore();
  _posterTileCache[posterIdx] = c;
  return c;
}

const _openDoorFrameCache = { 2: new WeakMap(), 3: new WeakMap() };
export function buildOpenDoorFrameCanvas(doorImg, doorIdx = 3) {
  if (!doorImg) return null;
  const idx = doorIdx === 2 ? 2 : 3;
  if (_openDoorFrameCache[idx].has(doorImg)) return _openDoorFrameCache[idx].get(doorImg);

  // Build NW open door frame (55x136, trimmed 24px on left)
  const nw = document.createElement('canvas');
  nw.width = 55;
  nw.height = 136;
  const nctx = nw.getContext('2d');
  nctx.drawImage(doorImg, 79 + 24, 0, 55, 136, 0, 0, 55, 136);
  const imgData = nctx.getImageData(0, 0, 55, 136);
  const d = imgData.data;

  // Replace inner metal door panels (local x = 7..39) with open doorway interior + 3D reveal + oak threshold
  for (let lx = 7; lx <= 39; lx++) {
    const topY = Math.round(63 - 0.5 * (lx - 7));
    const botY = Math.round(127 - 0.5 * (lx - 7));
    for (let y = topY; y <= botY; y++) {
      if (y < 0 || y >= 136) continue;
      const i = (y * 55 + lx) * 4;
      if (y >= botY - 3) {
        d[i] = 123; d[i + 1] = 80; d[i + 2] = 43; d[i + 3] = 255;
      } else if (lx >= 36) {
        d[i] = 42; d[i + 1] = 49; d[i + 2] = 64; d[i + 3] = 255;
      } else {
        d[i] = 23; d[i + 1] = 28; d[i + 2] = 38; d[i + 3] = 255;
      }
    }
  }
  // Patch over the elevator call button on the right (local x = 47..54, y = 64..92) using adjacent dark wall color
  for (let y = 64; y <= 92; y++) {
    for (let lx = 47; lx < 55; lx++) {
      const i = (y * 55 + lx) * 4;
      if (d[i + 3] === 0) continue;
      d[i] = 44; d[i + 1] = 52; d[i + 2] = 66; d[i + 3] = 255;
    }
  }
  nctx.putImageData(imgData, 0, 0);

  if (idx === 3) {
    _openDoorFrameCache[3].set(doorImg, nw);
    return nw;
  }
  // Mirror horizontally for NE open door frame (doorIdx === 2)
  const ne = document.createElement('canvas');
  ne.width = 55;
  ne.height = 136;
  const ectx = ne.getContext('2d');
  ectx.translate(55, 0);
  ectx.scale(-1, 1);
  ectx.drawImage(nw, 0, 0);
  _openDoorFrameCache[2].set(doorImg, ne);
  return ne;
}

export function renderTileGridToPack(tileGrid, kitAssets, pack) {
  const bctx = pack.backdropCanvas.getContext('2d');
  bctx.fillStyle = '#0d131d';
  bctx.fillRect(0, 0, pack.backdropCanvas.width, pack.backdropCanvas.height);
  pack.pieces = pack.pieces.filter((p) => !p.name.startsWith('curb_') && !p.name.startsWith('tile_grid_'));

  const ordered = tileGrid.slice().sort((a, b) => (a.layer - b.layer) || ((a.q + a.r) - (b.q + b.r)) || (a.q - b.q));
  ordered.forEach((t, idx) => {
    const customImg = t.customCanvas || (t.customSrc && kitAssets._customImgs?.[t.customSrc]);
    const asset = kitAssets[t.kit];
    if (!customImg && !asset && t.posterIdx === undefined) return;
    const bot = isoToScreen(t.q + 1, t.r + 1, F3_TW, F3_TH);
    const drawX = bot.x - 32;
    const drawY = bot.y - 128;

    const drawTileTo = (ctx) => {
      if (customImg) {
        ctx.drawImage(customImg, 0, 0);
      } else if (t.terrainId && Array.isArray(asset)) {
        const img = asset[t.terrainId];
        if (img) ctx.drawImage(img, 0, 0, 64, 128, 0, 0, 64, 128);
      } else if (asset && !Array.isArray(asset)) {
        if (t.seCap) {
          const cap = buildSeCurbCapCanvas(asset, t.seCap === 'ne' ? 'ne' : 'sw', kitAssets[`${t.kit}_kit`] || null);
          if (cap) ctx.drawImage(cap, 0, 0);
        } else {
          const sx = (t.mask % 4) * 64;
          const sy = Math.floor(t.mask / 4) * 128;
          ctx.drawImage(asset, sx, sy, 64, 128, 0, 0, 64, 128);
        }
      }
    };

    if (customImg) {
      const h = customImg.height || 146;
      const is2x2 = customImg.width === 128;
      const cDrawX = is2x2 ? bot.x - 64 : drawX;
      const cDrawY = is2x2 ? bot.y - 32 : drawY;
      if (t.zLayer === 'front' || typeof t.sortY === 'number') {
        const c = document.createElement('canvas');
        c.width = customImg.width || 64;
        c.height = h;
        c.getContext('2d').drawImage(customImg, 0, 0);
        pack.pieces.push({
          name: `tile_grid_${idx}`,
          img: c,
          drawX: cDrawX,
          drawY: cDrawY,
          drawW: c.width,
          drawH: c.height,
          sortY: typeof t.sortY === 'number' ? t.sortY : getTileDefaultSortY(t),
          box: getTileGridBox(t),
          tileRef: t,
        });
      } else {
        bctx.drawImage(customImg, cDrawX, cDrawY);
      }
    } else if (t.posterIdx !== undefined) {
      bctx.drawImage(buildPosterTileCanvas(t.posterIdx), drawX, drawY);
    } else if (t.doorIdx !== undefined) {
      const doorImg = kitAssets[`${t.kit}_doors`];
      if (doorImg) {
        if (t.doorIdx === 2 || t.doorIdx === 3) {
          const frame = buildOpenDoorFrameCanvas(doorImg, t.doorIdx);
          if (frame) {
            const dx = drawX + (t.doorIdx === 3 ? 41 : -8);
            const dy = drawY - 24;
            bctx.drawImage(frame, dx, dy);
          }
        } else {
          const trimL = t.doorIdx === 1 ? 24 : 0;
          const sx = t.doorIdx * 79 + trimL;
          const sw = 79 - trimL;
          const dx = drawX + (t.doorIdx === 1 ? 17 + trimL : -32);
          const dy = drawY - 24;
          bctx.drawImage(doorImg, sx, 0, sw, 136, dx, dy, sw, 136);
        }
      }
    } else if (t.zLayer === 'front' || typeof t.sortY === 'number' || [8, 10, 12, 14].includes(t.mask)) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 128;
      const cctx = c.getContext('2d');
      drawTileTo(cctx);
      if (!t.seCap && asset && !Array.isArray(asset)) {
        // Put wood-floor portion on backdropCanvas (below characters) and keep only the grey curb in front
        bctx.drawImage(c, drawX, drawY);
        const imgData = cctx.getImageData(0, 0, 64, 128);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 0 && d[i] > d[i + 1] + 16) d[i + 3] = 0;
        }
        cctx.putImageData(imgData, 0, 0);
      }
      pack.pieces.push({
        name: `tile_grid_${idx}`,
        img: c,
        drawX,
        drawY,
        drawW: 64,
        drawH: 128,
        sortY: typeof t.sortY === 'number' ? t.sortY : getTileDefaultSortY(t),
        box: getTileGridBox(t),
        tileRef: t,
      });
    } else if (t.terrainId && Array.isArray(asset)) {
      const img = asset[t.terrainId];
      if (img) bctx.drawImage(img, drawX, drawY);
    } else if (asset && !Array.isArray(asset)) {
      if (t.seCap) {
        const cap = buildSeCurbCapCanvas(asset, t.seCap === 'ne' ? 'ne' : 'sw', kitAssets[`${t.kit}_kit`] || null);
        if (cap) bctx.drawImage(cap, drawX, drawY);
      } else {
        const sx = (t.mask % 4) * 64;
        const sy = Math.floor(t.mask / 4) * 128;
        bctx.drawImage(asset, sx, sy, 64, 128, drawX, drawY, 64, 128);
      }
    }
  });
  pack.pieces.sort((a, b) => a.sortY - b.sortY);
}

export function buildBlankRoomCanvas() {
  const c = document.createElement('canvas');
  c.width = ISO_WORLD_W;
  c.height = ISO_WORLD_H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);
  return c;
}

export function buildKitRoomCanvas(tilesImg, cfg, doorTilesImg = null) {
  const { cols, rows, openings = [], elevatorGy, kitElevatorR } = cfg;
  const c = document.createElement('canvas');
  c.width = ISO_WORLD_W;
  c.height = ISO_WORLD_H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d131d';
  ctx.fillRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);

  // Solid wood-tone undercoat across the floor diamond prevents any 1px sub-pixel gaps
  const f0 = isoToScreen(0, 0, F3_TW, F3_TH);
  const f1 = isoToScreen(cols, 0, F3_TW, F3_TH);
  const f2 = isoToScreen(cols, rows, F3_TW, F3_TH);
  const f3 = isoToScreen(0, rows, F3_TW, F3_TH);
  drawPoly(ctx, [f0, f1, f2, f3], '#8c5d34');

  const isFloor = (vq, vr) => vq >= 0 && vq <= cols && vr >= 0 && vr <= rows;
  const getEastOpeningMask = (q, r) => {
    if (q !== cols) return null;
    for (const op of openings) {
      if (op.side !== 'E') continue;
      if (r === op.from) return 10; // SE curb with NE cap at start of doorway
      if (r > op.from && r < op.to) return 0; // Open doorway flush with floor edge
    }
    return null;
  };

  const dw = Math.round(64 * F3_PACK_SCALE); // 64
  const dh = Math.round(128 * F3_PACK_SCALE); // 128

  // Draw marching-squares isometric tiles back-to-front by (q + r) then q
  for (let s = -2; s <= cols + rows; s++) {
    for (let q = -1; q <= cols; q++) {
      const r = s - q;
      if (r < -1 || r > rows) continue;
      const eastMask = getEastOpeningMask(q, r);
      let mask;
      if (eastMask !== null) {
        mask = eastMask;
      } else {
        const nw = isFloor(q, r) ? 8 : 0;
        const ne = isFloor(q + 1, r) ? 4 : 0;
        const sw = isFloor(q, r + 1) ? 2 : 0;
        const se = isFloor(q + 1, r + 1) ? 1 : 0;
        mask = nw | ne | sw | se;
      }
      if (mask === 0) continue;

      let seCap = null;
      if (q === cols && mask === 10) {
        if (openings.some((op) => op.side === 'E' && r === op.from)) seCap = 'ne';
        else if (openings.some((op) => op.side === 'E' && r === op.to)) seCap = 'sw';
      }
      const bot = isoToScreen(q + 1, r + 1, F3_TW, F3_TH);
      if (seCap) {
        const cap = buildSeCurbCapCanvas(tilesImg, seCap);
        if (cap) ctx.drawImage(cap, bot.x - Math.round(dw / 2), bot.y - dh, dw, dh);
      } else {
        const sx = (mask % 4) * 64;
        const sy = Math.floor(mask / 4) * 128;
        ctx.drawImage(tilesImg, sx, sy, 64, 128, bot.x - Math.round(dw / 2), bot.y - dh, dw, dh);
      }
    }
  }

  for (const op of openings) {
    if (op.side === 'W') {
      drawNwDoorway(ctx, op.from, op.to, '#38bdf8', F3_TW, F3_TH);
    }
  }

  if (doorTilesImg && typeof kitElevatorR === 'number') {
    const bot = isoToScreen(0, kitElevatorR + 2, F3_TW, F3_TH); // tile [-1, 1] from (0, kitElevatorR)
    const tileX = bot.x - Math.round(dw / 2);
    const tileY = bot.y - dh;
    ctx.drawImage(
      doorTilesImg,
      79 + 24,
      0,
      79 - 24,
      136,
      tileX + Math.round((17 + 24) * F3_PACK_SCALE),
      tileY + Math.round(-24 * F3_PACK_SCALE),
      Math.round((79 - 24) * F3_PACK_SCALE),
      Math.round(136 * F3_PACK_SCALE)
    );
  } else if (elevatorGy) {
    drawNwElevator(ctx, elevatorGy[0], elevatorGy[1]);
  }

  return c;
}

let assetRev = Date.now();
export function bumpAssetRev() {
  assetRev = Date.now();
}

function loadImage(src, retries = 2) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (retries > 0) {
        setTimeout(() => loadImage(src, retries - 1).then(resolve, reject), 120);
      } else {
        reject(new Error(`Failed to load ${src}`));
      }
    };
    const url = !src.startsWith('data:') && !src.includes('v=')
      ? `${src}${src.includes('?') ? '&' : '?'}v=${assetRev}`
      : src;
    img.src = url;
  });
}

export async function loadF3RoomAssets({ applyOverrides = true } = {}) {
  const roomDrawX = ISO_ORIGIN_X - F3_PACK_ORIGIN_X * F3_PACK_SCALE;
  const roomDrawY = ISO_ORIGIN_Y - F3_PACK_ORIGIN_Y * F3_PACK_SCALE;
  const result = {};

  for (const [roomId, cfg] of Object.entries(F3_ROOM_PACKS)) {
    try {
      let backdropCanvas;
      let bgImg = null;
      if (cfg.noFurniture) {
        bgImg = await loadImage(`${cfg.base}/${cfg.noFurniture}`);
        backdropCanvas = document.createElement('canvas');
        backdropCanvas.width = ISO_WORLD_W;
        backdropCanvas.height = ISO_WORLD_H;
        const bctx = backdropCanvas.getContext('2d');
        bctx.imageSmoothingEnabled = false;
        bctx.fillStyle = '#0d131d';
        bctx.fillRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);
        if (cfg.expandBreadth) {
          const { splitGy, addRows } = cfg.expandBreadth;
          const ox = Math.round(roomDrawX);
          const oy = Math.round(roomDrawY);
          const bw = Math.round(bgImg.width * F3_PACK_SCALE);
          const bh = Math.round(bgImg.height * F3_PACK_SCALE);
          const clipPoly = (pts, dx, dy) => {
            bctx.save();
            bctx.beginPath();
            pts.forEach((pt, idx) => {
              if (idx === 0) bctx.moveTo(pt.x + dx, pt.y + dy);
              else bctx.lineTo(pt.x + dx, pt.y + dy);
            });
            bctx.closePath();
            bctx.clip();
            bctx.drawImage(bgImg, ox + dx, oy + dy, bw, bh);
            bctx.restore();
          };

          // 1. North/NE half (stationary, everything above gy = splitGy)
          const sLeft = isoToScreen(0, splitGy, F3_TW, F3_TH);
          const sRight = isoToScreen(8.5, splitGy, F3_TW, F3_TH);
          clipPoly(
            [
              { x: 0, y: 0 },
              { x: ISO_WORLD_W, y: 0 },
              { x: ISO_WORLD_W, y: sRight.y + 40 },
              sRight,
              sLeft,
              { x: sLeft.x, y: sLeft.y - 68 },
              { x: sLeft.x - 18, y: sLeft.y - 110 },
              { x: 0, y: sLeft.y - 110 },
            ],
            0,
            0
          );

          // 2. South/SW half (shifted +addRows in gy)
          clipPoly(
            [
              { x: 0, y: sLeft.y - 110 },
              { x: sLeft.x - 18, y: sLeft.y - 110 },
              { x: sLeft.x, y: sLeft.y - 68 },
              sLeft,
              sRight,
              { x: ISO_WORLD_W, y: sRight.y + 40 },
              { x: ISO_WORLD_W, y: ISO_WORLD_H },
              { x: 0, y: ISO_WORLD_H },
            ],
            -addRows * 32,
            addRows * 16
          );

          // 3. Middle expansion oak floor strips (pure floor diamond gy 3..4, gx 0..7)
          const f0 = isoToScreen(0, splitGy - 1, F3_TW, F3_TH);
          const f1 = isoToScreen(7, splitGy - 1, F3_TW, F3_TH);
          const f2 = isoToScreen(7, splitGy, F3_TW, F3_TH);
          const f3 = isoToScreen(0, splitGy, F3_TW, F3_TH);
          for (let step = 1; step <= addRows; step++) {
            clipPoly([f0, f1, f2, f3], -step * 32, step * 16);
          }

          // 4. Middle expansion clean NW wall + stone cap using native kit tile mask=5 (bot at gx=0.5)
          const kitTiles = await loadImage(`${cfg.base}/kit/cubicle-bullpen-tiles.png`);
          for (let r = 4; r <= 7; r++) {
            const mask = 5;
            const sx = (mask % 4) * 64;
            const sy = Math.floor(mask / 4) * 128;
            const bot = isoToScreen(0.5, r + 1, F3_TW, F3_TH);
            bctx.drawImage(kitTiles, sx, sy, 64, 128, bot.x - 32, bot.y - 128, 64, 128);
          }

          // 5. Fill oak floor under SE doorway thresholds & r=2 sliver, then stamp continuous SE stone curb (r = 2..6)
          const o0 = isoToScreen(5.0, 3.0, F3_TW, F3_TH);
          const o1 = isoToScreen(6.25, 3.0, F3_TW, F3_TH);
          const o2 = isoToScreen(6.25, 4.0, F3_TW, F3_TH);
          const o3 = isoToScreen(5.0, 4.0, F3_TW, F3_TH);
          clipPoly([o0, o1, o2, o3], 32, -16); // gx=6.0..7.25, gy=2..3 (clears r=2 sliver & MAILROOM corner)
          clipPoly([o0, o1, o2, o3], -80, 72); // gx=6.0..7.25, gy=6.5..7.5 (fills WAR ROOM threshold corner)
          for (let r = 2; r <= 6; r++) {
            const mask = 10;
            const sx = (mask % 4) * 64;
            const sy = Math.floor(mask / 4) * 128;
            const bot = isoToScreen(7.5, r + 1, F3_TW, F3_TH);
            bctx.drawImage(kitTiles, sx, sy, 64, 128, bot.x - 32, bot.y - 128, 64, 128);
          }
        } else {
          bctx.drawImage(
            bgImg,
            Math.round(roomDrawX),
            Math.round(roomDrawY),
            Math.round(bgImg.width * F3_PACK_SCALE),
            Math.round(bgImg.height * F3_PACK_SCALE)
          );
        }
        if (roomId === 'F3_BREAKROOM' || roomId === 'F3_BULLPEN') {
          const kUrl = F3_KIT_CATALOG[roomId === 'F3_BREAKROOM' ? 'breakroom' : 'bullpen'].tiles;
          const kImg = await loadImage(kUrl).catch(() => null);
          const ext = extractOriginalPosterFromCanvas(backdropCanvas, kImg);
          if (ext) {
            F3_EXTRACTED_POSTERS[roomId] = ext;
            if (!_posterSpriteSrcCache[0]) _posterSpriteSrcCache[0] = ext.src;
          }
          if (roomId === 'F3_BULLPEN') {
            const cables = extractWallCablesFromCanvas(backdropCanvas);
            if (cables) F3_EXTRACTED_CABLES[roomId] = cables;
          }
        }
        if (roomId === 'F3_BREAKROOM') {
          // Laminated sign mounted on the NE wall directly above the espresso machine, parallel to the wall angle
          const wallPt = isoToScreen(2.25, 0, F3_TW, F3_TH);
          bctx.save();
          bctx.transform(1, 0.5, 0, 1, wallPt.x, wallPt.y - 68);
          bctx.fillStyle = '#181c24';
          bctx.fillRect(0, 0, 16, 12);
          bctx.fillStyle = '#cbd5e1'; // laminate border
          bctx.fillRect(1, 1, 14, 10);
          bctx.fillStyle = '#fef3c7'; // paper sheet
          bctx.fillRect(2, 2, 12, 8);
          bctx.fillStyle = '#dc2626'; // red header stripe
          bctx.fillRect(3, 3, 10, 2);
          bctx.fillStyle = '#334155'; // text lines
          bctx.fillRect(3, 6, 10, 1);
          bctx.fillRect(3, 8, 8, 1);
          bctx.restore();
        }
        if (roomId === 'F3_BULLPEN') {
          // Keep the outer silver door frame, replace BOTH elevator doors with an open corridor doorway
          const bl = isoToScreen(0, 3.6, F3_TW, F3_TH);
          const br = isoToScreen(0, 2.4, F3_TW, F3_TH);
          const tl = { x: bl.x, y: bl.y - 64 };
          const tr = { x: br.x, y: br.y - 64 };
          drawPoly(bctx, [bl, br, tr, tl], '#171c26');

          // 3D inner right-side doorway reveal
          const rInB = { x: br.x - 4, y: br.y + 2 };
          const rInT = { x: tr.x - 4, y: tr.y + 2 };
          drawPoly(bctx, [rInB, br, tr, rInT], '#2a3140');

          // Warm wood floor threshold strip inside the doorway
          const thBL = { x: bl.x, y: bl.y - 4 };
          const thBR = { x: br.x, y: br.y - 4 };
          drawPoly(bctx, [bl, br, thBR, thBL], '#7b502b');

          // Seamless patch over the elevator call button using adjacent NE-up wall texture (+14px, -7px)
          const btnBL = isoToScreen(0, 2.18, F3_TW, F3_TH);
          const btnBR = isoToScreen(0, 1.88, F3_TW, F3_TH);
          bctx.save();
          bctx.beginPath();
          bctx.moveTo(btnBL.x, btnBL.y - 12);
          bctx.lineTo(btnBR.x, btnBR.y - 12);
          bctx.lineTo(btnBR.x, btnBR.y - 40);
          bctx.lineTo(btnBL.x, btnBL.y - 40);
          bctx.closePath();
          bctx.clip();
          bctx.drawImage(
            backdropCanvas,
            btnBL.x + 14,
            btnBR.y - 47,
            btnBR.x - btnBL.x + 8,
            38,
            btnBL.x,
            btnBR.y - 40,
            btnBR.x - btnBL.x + 8,
            38
          );
          bctx.restore();
        }
      } else {
        const [tilesImg, doorTilesImg] = await Promise.all([
          loadImage(`${cfg.base}/${cfg.tiles}`),
          cfg.doorTiles ? loadImage(`${cfg.base}/${cfg.doorTiles}`) : Promise.resolve(null),
        ]);
        backdropCanvas = buildKitRoomCanvas(tilesImg, cfg, doorTilesImg);
      }

      const furnitureData = await fetch(`${cfg.base}/furniture.json`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load ${cfg.base}/furniture.json`);
        return r.json();
      });
      const furnitureMap = Object.fromEntries(
        (furnitureData.pieces || []).map((p) => [p.file, p])
      );

      let pieces;
      if (cfg.customPieces) {
        pieces = await Promise.all(
          cfg.customPieces.map(async (cp) => {
            const base = cp.srcBase || cfg.base;
            const img = await loadImage(`${base}/${cp.file}`);
            const drawW = Math.round(img.width * F3_PACK_SCALE);
            const drawH = Math.round(img.height * F3_PACK_SCALE);
            if (typeof cp.gx === 'number' && typeof cp.gy === 'number') {
              const pt = isoToScreenFloat(cp.gx, cp.gy);
              return {
                name: cp.file,
                img,
                drawX: Math.round(pt.x - drawW / 2),
                drawY: Math.round(pt.y - drawH + 4),
                drawW,
                drawH,
                sortY: pt.y,
              };
            }
            const meta = furnitureMap[cp.file] || { x: 0, y: 0, foot: 0 };
            const [dGx, dGy] = cp.shift || [0, 0];
            const shiftX = (dGx - dGy) * (F3_TW * 0.5);
            const shiftY = (dGx + dGy) * (F3_TH * 0.5);
            return {
              name: meta.name || cp.file,
              img,
              drawX: Math.round(roomDrawX + meta.x * F3_PACK_SCALE + shiftX),
              drawY: Math.round(roomDrawY + meta.y * F3_PACK_SCALE + shiftY),
              drawW,
              drawH,
              sortY: roomDrawY + meta.foot * F3_PACK_SCALE + shiftY,
            };
          })
        );
      } else {
        pieces = await Promise.all(
          (furnitureData.pieces || []).map(async (p) => {
            const img = await loadImage(`${cfg.base}/${p.file}`);
            const fileName = p.file.split('/').pop();
            const [dGx, dGy] = cfg.shifts?.[fileName] || [0, 0];
            const shiftX = (dGx - dGy) * (F3_TW * 0.5);
            const shiftY = (dGx + dGy) * (F3_TH * 0.5);
            const box = cfg.boxes?.[p.file] || null;
            return {
              name: p.name,
              img,
              drawX: Math.round(roomDrawX + p.x * F3_PACK_SCALE + shiftX),
              drawY: Math.round(roomDrawY + p.y * F3_PACK_SCALE + shiftY),
              drawW: Math.round(img.width * F3_PACK_SCALE),
              drawH: Math.round(img.height * F3_PACK_SCALE),
              sortY: roomDrawY + p.foot * F3_PACK_SCALE + shiftY,
              box,
            };
          })
        );
      }
      if (Array.isArray(cfg.extraPieces)) {
        const extras = await Promise.all(
          cfg.extraPieces.map(async (ep) => {
            const img = await loadImage(ep.src);
            const pt = isoToScreenFloat(ep.gx, ep.gy, F3_TW, F3_TH);
            const drawW = Math.round(img.width * F3_PACK_SCALE);
            const drawH = Math.round(img.height * F3_PACK_SCALE);
            return {
              name: ep.name,
              img,
              drawX: Math.round(pt.x - drawW / 2),
              drawY: Math.round(pt.y - drawH + (ep.footOffsetY || 0)),
              drawW,
              drawH,
              sortY: pt.y,
              box: ep.box || null,
            };
          })
        );
        pieces.push(...extras);
      }
      pieces.sort((a, b) => a.sortY - b.sortY);

      // Optional foreground curb edge pieces extracted 1:1 from backdropCanvas (same visual, sorted above hero)
      if (cfg.curbCols && backdropCanvas) {
        const cols = cfg.curbCols;
        const rows = cfg.curbRows || 6;
        const isOpenE = (r) =>
          (cfg.curbOpenings || []).some((op) => op.side === 'E' && r >= op.from && r < op.to);

        const curbCanvas = document.createElement('canvas');
        curbCanvas.width = backdropCanvas.width;
        curbCanvas.height = backdropCanvas.height;
        const cctx = curbCanvas.getContext('2d');
        cctx.drawImage(backdropCanvas, 0, 0);
        const cData = cctx.getImageData(0, 0, curbCanvas.width, curbCanvas.height);
        const px = cData.data;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] === 0) continue;
          const r = px[i];
          const g = px[i + 1];
          const b = px[i + 2];
          // Strip backdrop (#0d131d) & warm wood floor pixels; keep cool grey stone curb & dark outlines
          if ((r === 13 && g === 19 && b === 29) || (r - b > 14 && g > b)) {
            px[i + 3] = 0;
          }
        }
        cctx.putImageData(cData, 0, 0);

        const addCurbSlice = (name, polyPts, box) => {
          const xs = polyPts.map((p) => p.x);
          const ys = polyPts.map((p) => p.y);
          const sx = Math.max(0, Math.floor(Math.min(...xs)) - 2);
          const sy = Math.max(0, Math.floor(Math.min(...ys)) - 2);
          const ex = Math.min(curbCanvas.width, Math.ceil(Math.max(...xs)) + 2);
          const ey = Math.min(curbCanvas.height, Math.ceil(Math.max(...ys)) + 2);
          const sw = ex - sx;
          const sh = ey - sy;
          if (sw <= 0 || sh <= 0) return;

          const slice = document.createElement('canvas');
          slice.width = sw;
          slice.height = sh;
          const sctx = slice.getContext('2d');
          sctx.beginPath();
          polyPts.forEach((p, idx) => {
            const lx = p.x - sx;
            const ly = p.y - sy;
            if (idx === 0) sctx.moveTo(lx, ly);
            else sctx.lineTo(lx, ly);
          });
          sctx.closePath();
          sctx.clip();
          sctx.drawImage(curbCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

          pieces.push({
            name,
            img: slice,
            drawX: sx,
            drawY: sy,
            drawW: sw,
            drawH: sh,
            sortY: Math.max(...polyPts.map((p) => p.y)),
            box,
          });
        };

        // SW foreground curb slices
        for (let q = 0; q < cols; q++) {
          const p0 = isoToScreen(q, rows - 0.65, F3_TW, F3_TH);
          const p1 = isoToScreen(q + 1, rows - 0.65, F3_TW, F3_TH);
          const p2 = isoToScreen(q + 1, rows + 0.6, F3_TW, F3_TH);
          const p3 = isoToScreen(q, rows + 0.6, F3_TW, F3_TH);
          addCurbSlice(`curb_sw_${q}`, [p0, p1, p2, p3], {
            gx0: q,
            gy0: rows - 0.3,
            gx1: q + 1,
            gy1: rows + 0.05,
          });
        }

        // SE foreground curb slices (skip doorway)
        for (let r = 0; r < rows; r++) {
          if (isOpenE(r)) continue;
          const p0 = isoToScreen(cols - 0.65, r, F3_TW, F3_TH);
          const p1 = isoToScreen(cols + 0.6, r, F3_TW, F3_TH);
          const p2 = isoToScreen(cols + 0.6, r + 1, F3_TW, F3_TH);
          const p3 = isoToScreen(cols - 0.65, r + 1, F3_TW, F3_TH);
          addCurbSlice(`curb_se_${r}`, [p0, p1, p2, p3], {
            gx0: cols - 0.3,
            gy0: r,
            gx1: cols + 0.05,
            gy1: r + 1,
          });
        }

        // Bottom corner curb slice
        const c0 = isoToScreen(cols - 0.65, rows - 0.65, F3_TW, F3_TH);
        const c1 = isoToScreen(cols + 0.6, rows - 0.65, F3_TW, F3_TH);
        const c2 = isoToScreen(cols + 0.6, rows + 0.6, F3_TW, F3_TH);
        const c3 = isoToScreen(cols - 0.65, rows + 0.6, F3_TW, F3_TH);
        addCurbSlice('curb_corner', [c0, c1, c2, c3], {
          gx0: cols - 0.3,
          gy0: rows - 0.3,
          gx1: cols + 0.05,
          gy1: rows + 0.05,
        });
      }

      result[roomId] = { backdropCanvas, pieces };
    } catch (err) {
      console.warn(`Room pack load failed for ${roomId}:`, err);
    }
  }

  // Load any user-created custom maps from saved files + localStorage
  try {
    const rawCustom = localStorage.getItem('cc_custom_maps');
    const customMaps = { ...EDITOR_CUSTOM_MAPS, ...(rawCustom ? JSON.parse(rawCustom) : {}) };
    for (const [roomId, cm] of Object.entries(customMaps)) {
        if (!cm || result[roomId]) continue;
        let backdropCanvas;
        if (cm.fromScratch === 'kit') {
          const kitSrc = F3_KIT_CATALOG[cm.kitId || 'bullpen']?.tiles || F3_KIT_CATALOG.bullpen.tiles;
          const kitImg = await loadImage(kitSrc);
          backdropCanvas = buildKitRoomCanvas(kitImg, { cols: cm.cols || 7, rows: cm.rows || 6, openings: [] });
        } else {
          backdropCanvas = buildBlankRoomCanvas();
        }
        result[roomId] = { backdropCanvas, pieces: [] };
      }
  } catch (err) {
    console.warn('Failed to load cc_custom_maps:', err);
  }

  // Apply any visual wall/floor/furniture overrides from saved files + localStorage
  if (applyOverrides) try {
    const raw = localStorage.getItem('cc_editor_overrides');
    const overrides = { ...EDITOR_SAVED_OVERRIDES, ...(raw ? JSON.parse(raw) : {}) };
    if (Object.keys(overrides).length > 0) {
      for (const [roomId, ov] of Object.entries(overrides)) {
        const pack = result[roomId];
        const cfg = F3_ROOM_PACKS[roomId];
        if (!pack) continue;
        const kitSrc =
          (ov.kitId && F3_KIT_CATALOG[ov.kitId]?.tiles) ||
          (cfg ? `${cfg.base}/${cfg.tiles || (roomId === 'F3_BREAKROOM' ? 'kit/staff-breakroom-tiles.png' : 'kit/cubicle-bullpen-tiles.png')}` : F3_KIT_CATALOG.bullpen.tiles);

        if (ov.fromScratch === 'blank') {
          pack.backdropCanvas = buildBlankRoomCanvas();
          pack.pieces = [];
        } else if (ov.fromScratch === 'kit') {
          const kitImg = await loadImage(kitSrc);
          pack.backdropCanvas = buildKitRoomCanvas(kitImg, { cols: ov.cols ?? cfg?.cols ?? 7, rows: ov.rows ?? cfg?.rows ?? 6, openings: [] });
          pack.pieces = [];
        }

        if (Array.isArray(ov.removedPieces) && ov.removedPieces.length > 0) {
          const rem = new Set(ov.removedPieces);
          pack.pieces = pack.pieces.filter((p) => !rem.has(p.name));
        }

        if (Array.isArray(ov.addedFurniture) && ov.addedFurniture.length > 0) {
          for (const af of ov.addedFurniture) {
            try {
              const img = await loadImage(af.src);
              const drawW = af.drawW || Math.round(img.width * F3_PACK_SCALE);
              const drawH = af.drawH || Math.round(img.height * F3_PACK_SCALE);
              pack.pieces.push({
                name: af.name,
                src: af.src,
                isCustom: true,
                img,
                drawX: af.drawX,
                drawY: af.drawY,
                drawW,
                drawH,
                sortY: af.sortY ?? af.drawY + drawH,
                box: af.box || { gx0: 2, gy0: 2, gx1: 3, gy1: 3 },
              });
            } catch (e) {
              console.warn('Failed to load custom furniture', af.src, e);
            }
          }
        }

        if (Array.isArray(ov.tileGrid)) {
          const neededKits = new Set(ov.tileGrid.map((t) => t.kit || 'bullpen'));
          const kitAssets = { _customImgs: {} };
          for (const t of ov.tileGrid) {
            if (t.customSrc && !kitAssets._customImgs[t.customSrc]) {
              kitAssets._customImgs[t.customSrc] = await loadImage(t.customSrc).catch(() => null);
            }
          }
          for (const k of neededKits) {
            const kcfg = F3_KIT_CATALOG[k];
            if (!kcfg) continue;
            if (kcfg.dir && kcfg.count) {
              const arr = [null];
              for (let ti = 1; ti <= kcfg.count; ti++) {
                arr.push(await loadImage(`${kcfg.dir}/terrain-${ti}.png`).catch(() => null));
              }
              kitAssets[k] = arr;
            } else if (kcfg.tiles) {
              kitAssets[k] = await loadImage(kcfg.tiles);
              if (kcfg.doorTiles) {
                kitAssets[`${k}_doors`] = await loadImage(kcfg.doorTiles).catch(() => null);
              }
              if (kcfg.kitImg) {
                kitAssets[`${k}_kit`] = await loadImage(kcfg.kitImg).catch(() => null);
              }
            }
          }
          renderTileGridToPack(ov.tileGrid, kitAssets, pack);
        }

        if (Array.isArray(ov.tileEdits) && ov.tileEdits.length > 0) {
          const kitImg = await loadImage(kitSrc);
          const bctx = pack.backdropCanvas.getContext('2d');
          const tilePrismPts = (q, r, w = 1, d = 1, topPad = 96, botPad = 18) => {
            const p0 = isoToScreenFloat(q, r, F3_TW, F3_TH);
            const p1 = isoToScreenFloat(q + w, r, F3_TW, F3_TH);
            const p2 = isoToScreenFloat(q + w, r + d, F3_TW, F3_TH);
            const p3 = isoToScreenFloat(q, r + d, F3_TW, F3_TH);
            if (topPad === 0 && botPad === 0) return [p0, p1, p2, p3];
            return [
              { x: p0.x, y: p0.y - topPad },
              { x: p1.x, y: p1.y - topPad },
              { x: p1.x, y: p1.y + botPad },
              { x: p2.x, y: p2.y + botPad },
              { x: p3.x, y: p3.y + botPad },
              { x: p3.x, y: p3.y - topPad },
            ];
          };
          const tilePatchBounds = (q, r, w = 1, d = 1) => {
            const p0 = isoToScreenFloat(q, r, F3_TW, F3_TH);
            const p1 = isoToScreenFloat(q + w, r, F3_TW, F3_TH);
            const p2 = isoToScreenFloat(q + w, r + d, F3_TW, F3_TH);
            const p3 = isoToScreenFloat(q, r + d, F3_TW, F3_TH);
            const ox = Math.floor(p3.x);
            const oy = Math.floor(p0.y - 96);
            return {
              ox,
              oy,
              width: Math.max(1, Math.ceil(p1.x) - ox),
              height: Math.max(1, Math.ceil(p2.y + 18) - oy),
            };
          };
          for (let idx = 0; idx < ov.tileEdits.length; idx++) {
            const te = ov.tileEdits[idx];
            const eraseQ = te.type === 'move' ? te.fromQ : te.erase ? te.q : null;
            const eraseR = te.type === 'move' ? te.fromR : te.erase ? te.r : null;
            const w = te.type === 'move' ? (te.w ?? 1) : 1;
            const d = te.type === 'move' ? (te.d ?? 1) : 1;
            const isFront = te.zLayer === 'front' || typeof te.sortY === 'number';
            if (te.type === 'move') {
              const { ox, oy, width, height } = tilePatchBounds(te.fromQ, te.fromR, w, d);
              const { ox: tox, oy: toy } = tilePatchBounds(te.toQ, te.toR, w, d);
              const patch = document.createElement('canvas');
              patch.width = width;
              patch.height = height;
              const pctx = patch.getContext('2d');
              const pts = tilePrismPts(te.fromQ, te.fromR, w, d);
              pctx.save();
              pctx.beginPath();
              pts.forEach((pt, pidx) => {
                if (pidx === 0) pctx.moveTo(pt.x - ox, pt.y - oy);
                else pctx.lineTo(pt.x - ox, pt.y - oy);
              });
              pctx.closePath();
              pctx.clip();
              pctx.drawImage(pack.backdropCanvas, ox, oy, width, height, 0, 0, width, height);
              for (const piece of pack.pieces) {
                if (!piece.name.startsWith('curb_')) continue;
                pctx.drawImage(piece.img, piece.drawX - ox, piece.drawY - oy, piece.drawW, piece.drawH);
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
              drawPoly(bctx, pts, '#0d131d');
              if (isFront) {
                const defaultSortY = getTileDefaultSortY({ ...te, q: te.toQ, r: te.toR });
                const box = te.box || { gx0: te.toQ, gy0: te.toR, gx1: te.toQ + w, gy1: te.toR + d };
                pack.pieces.push({
                  name: `tile_edit_${idx}`,
                  img: patch,
                  drawX: tox,
                  drawY: toy,
                  drawW: width,
                  drawH: height,
                  sortY: typeof te.sortY === 'number' ? te.sortY : defaultSortY,
                  box,
                });
              } else if (te.posterIdx !== undefined) {
              const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
              bctx.drawImage(buildPosterTileCanvas(te.posterIdx), bot.x - 32, bot.y - 128);
            } else if (te.doorIdx !== undefined) {
              const kcfg = F3_KIT_CATALOG[te.kit || 'breakroom'];
              const dImg = kcfg?.doorTiles ? await loadImage(kcfg.doorTiles).catch(() => null) : null;
              if (dImg) {
                const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
                if (te.doorIdx === 2 || te.doorIdx === 3) {
                  const frame = buildOpenDoorFrameCanvas(dImg, te.doorIdx);
                  if (frame) bctx.drawImage(frame, bot.x - 32 + (te.doorIdx === 3 ? 41 : -8), bot.y - 128 - 24);
                } else {
                  const trimL = te.doorIdx === 1 ? 24 : 0;
                  const sx = te.doorIdx * 79 + trimL;
                  const sw = 79 - trimL;
                  const dx = bot.x - 32 + (te.doorIdx === 1 ? 17 + trimL : -32);
                  const dy = bot.y - 128 - 24;
                  bctx.drawImage(dImg, sx, 0, sw, 136, dx, dy, sw, 136);
                }
              }
            } else {
                bctx.drawImage(patch, tox, toy);
              }
            } else if (te.erase) {
              drawPoly(bctx, tilePrismPts(te.q, te.r, 1, 1, te.topPad ?? 0, te.botPad ?? 0), '#0d131d');
            } else if (te.posterIdx !== undefined) {
              const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
              bctx.drawImage(buildPosterTileCanvas(te.posterIdx), bot.x - 32, bot.y - 128);
            } else if (te.doorIdx !== undefined) {
              const kcfg = F3_KIT_CATALOG[te.kit || 'breakroom'];
              const dImg = kcfg?.doorTiles ? await loadImage(kcfg.doorTiles).catch(() => null) : null;
              if (dImg) {
                const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
                if (te.doorIdx === 2 || te.doorIdx === 3) {
                  const frame = buildOpenDoorFrameCanvas(dImg, te.doorIdx);
                  if (frame) bctx.drawImage(frame, bot.x - 32 + (te.doorIdx === 3 ? 41 : -8), bot.y - 128 - 24);
                } else {
                  const trimL = te.doorIdx === 1 ? 24 : 0;
                  const sx = te.doorIdx * 79 + trimL;
                  const sw = 79 - trimL;
                  const dx = bot.x - 32 + (te.doorIdx === 1 ? 17 + trimL : -32);
                  const dy = bot.y - 128 - 24;
                  bctx.drawImage(dImg, sx, 0, sw, 136, dx, dy, sw, 136);
                }
              }
            } else {
              const sx = (te.mask % 4) * 64;
              const sy = Math.floor(te.mask / 4) * 128;
              const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
              if (isFront) {
                const tileCanvas = document.createElement('canvas');
                tileCanvas.width = 64;
                tileCanvas.height = 128;
                const tctx = tileCanvas.getContext('2d');
                tctx.drawImage(kitImg, sx, sy, 64, 128, 0, 0, 64, 128);
                bctx.drawImage(tileCanvas, bot.x - 32, bot.y - 128);
                const imgData = tctx.getImageData(0, 0, 64, 128);
                const d = imgData.data;
                for (let i = 0; i < d.length; i += 4) {
                  if (d[i + 3] > 0 && d[i] > d[i + 1] + 16) d[i + 3] = 0;
                }
                tctx.putImageData(imgData, 0, 0);
                const defaultSortY = getTileDefaultSortY(te);
                const box = te.box || (
                  te.mask === 12
                    ? { gx0: te.q, gy0: te.r + 0.65, gx1: te.q + 1, gy1: te.r + 1.05 }
                    : te.mask === 10
                    ? { gx0: te.q + 0.65, gy0: te.r, gx1: te.q + 1.05, gy1: te.r + 1 }
                    : te.mask === 14
                    ? { gx0: te.q, gy0: te.r, gx1: te.q + 1.05, gy1: te.r + 1.05 }
                    : { gx0: te.q, gy0: te.r, gx1: te.q + 1, gy1: te.r + 1 }
                );
                pack.pieces.push({
                  name: `tile_edit_${idx}`,
                  img: tileCanvas,
                  drawX: bot.x - 32,
                  drawY: bot.y - 128,
                  drawW: 64,
                  drawH: 128,
                  sortY: typeof te.sortY === 'number' ? te.sortY : defaultSortY,
                  box,
                });
              } else if (te.posterIdx !== undefined) {
              const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
              bctx.drawImage(buildPosterTileCanvas(te.posterIdx), bot.x - 32, bot.y - 128);
            } else if (te.doorIdx !== undefined) {
              const kcfg = F3_KIT_CATALOG[te.kit || 'breakroom'];
              const dImg = kcfg?.doorTiles ? await loadImage(kcfg.doorTiles).catch(() => null) : null;
              if (dImg) {
                const bot = isoToScreen(te.q + 1, te.r + 1, F3_TW, F3_TH);
                if (te.doorIdx === 2 || te.doorIdx === 3) {
                  const frame = buildOpenDoorFrameCanvas(dImg, te.doorIdx);
                  if (frame) bctx.drawImage(frame, bot.x - 32 + (te.doorIdx === 3 ? 41 : -8), bot.y - 128 - 24);
                } else {
                  const trimL = te.doorIdx === 1 ? 24 : 0;
                  const sx = te.doorIdx * 79 + trimL;
                  const sw = 79 - trimL;
                  const dx = bot.x - 32 + (te.doorIdx === 1 ? 17 + trimL : -32);
                  const dy = bot.y - 128 - 24;
                  bctx.drawImage(dImg, sx, 0, sw, 136, dx, dy, sw, 136);
                }
              }
            } else {
                bctx.drawImage(kitImg, sx, sy, 64, 128, bot.x - 32, bot.y - 128, 64, 128);
              }
            }
            if (eraseQ !== null) {
              const pts = tilePrismPts(eraseQ, eraseR, w, d, te.type === 'move' ? 96 : (te.topPad ?? 0), te.type === 'move' ? 18 : (te.botPad ?? 0));
              for (const piece of pack.pieces) {
                if (!piece.name.startsWith('curb_')) continue;
                const pctx = piece.img.getContext('2d');
                pctx.save();
                pctx.globalCompositeOperation = 'destination-out';
                pctx.beginPath();
                pts.forEach((pt, pidx) => {
                  if (pidx === 0) pctx.moveTo(pt.x - piece.drawX, pt.y - piece.drawY);
                  else pctx.lineTo(pt.x - piece.drawX, pt.y - piece.drawY);
                });
                pctx.closePath();
                pctx.fill();
                pctx.restore();
              }
            }
          }
          pack.pieces.sort((a, b) => a.sortY - b.sortY);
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
              if (fp.groupId) p.groupId = fp.groupId;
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
          pack.pieces.sort((a, b) => a.sortY - b.sortY);
        }
      }
    }
  } catch (err) {
    console.warn('Failed to apply cc_editor_overrides:', err);
  }

  return result;
}

export function buildIsoLobbyBackdrop() {
  const c = document.createElement('canvas');
  c.width = ISO_WORLD_W;
  c.height = ISO_WORLD_H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#0e131b';
  ctx.fillRect(0, 0, ISO_WORLD_W, ISO_WORLD_H);

  const pt = (gx, gy) => isoToScreen(gx, gy);

  // 1. Cutaway Architectural Slab Base (SE & SW front edges, 16px thick)
  const slabH = 16;
  const sw0 = pt(0, ISO_ROWS);
  const sw1 = pt(ISO_COLS, ISO_ROWS);
  const se1 = pt(ISO_COLS, 0);
  drawPoly(
    ctx,
    [sw0, sw1, { x: sw1.x, y: sw1.y + slabH }, { x: sw0.x, y: sw0.y + slabH }],
    '#5e6775',
    '#161c26'
  );
  drawPoly(
    ctx,
    [sw1, se1, { x: se1.x, y: se1.y + slabH }, { x: sw1.x, y: sw1.y + slabH }],
    '#464e5b',
    '#161c26'
  );

  // 2. Honed Warm Terrazzo Floor (13x13 uniform 48x24 isometric slabs, subtle grout seams)
  for (let gx = 0; gx < ISO_COLS; gx++) {
    for (let gy = 0; gy < ISO_ROWS; gy++) {
      const shade = (gx + gy) % 2 === 0 ? '#e6dfd3' : '#dfd7c9';
      drawIsoDiamond(ctx, gx, gy, 1, 1, shade, 'rgba(130, 118, 102, 0.28)');
      // Subtle terrazzo stone flecks
      const center = pt(gx + 0.5, gy + 0.5);
      ctx.fillStyle = 'rgba(155, 144, 128, 0.35)';
      ctx.fillRect(center.x - 7, center.y - 1, 2, 1);
      ctx.fillRect(center.x + 5, center.y + 2, 2, 1);
      ctx.fillStyle = 'rgba(255, 252, 245, 0.45)';
      ctx.fillRect(center.x + 1, center.y - 3, 2, 1);
    }
  }

  // Brushed Brass Perimeter Trim along SW & SE floor edges
  const drawBrassEdge = (a, b) => {
    ctx.strokeStyle = '#c49b45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#6e521b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 2);
    ctx.lineTo(b.x, b.y + 2);
    ctx.stroke();
  };
  drawBrassEdge(sw0, sw1);
  drawBrassEdge(sw1, se1);

  // 3. Left Waiting Lounge Woven Slate-Blue Rug (generous margin around couches & coffee table)
  drawIsoDiamond(ctx, 0.85, 4.5, 4.2, 6.7, '#3f516b', '#202b3b');
  drawIsoDiamond(ctx, 1.05, 4.7, 3.8, 6.3, '#4c607d', 'rgba(165, 188, 219, 0.35)');

  // 4. VIP Crimson Runner Carpet (gx: 7.0..9.0, gy: 0.15..15.85)
  drawIsoDiamond(ctx, 7.0, 0.15, 2.0, 15.7, '#87222b', '#471015');
  drawIsoDiamond(ctx, 7.18, 0.25, 1.64, 15.5, '#9e2b35', '#d4a84f');

  // 5. Raised Oak Wood Coffee Lounge Platform (gx: 10.7..15.85, gy: 4.8..13.2, zOff = 4)
  const deckX0 = 10.7;
  const deckY0 = 4.8;
  const deckW = 5.15;
  const deckD = 8.4;
  const deckH = 4;
  const d0 = pt(deckX0, deckY0);
  const d1 = pt(deckX0 + deckW, deckY0);
  const d2 = pt(deckX0 + deckW, deckY0 + deckD);
  const d3 = pt(deckX0, deckY0 + deckD);

  // Platform SW (d3->d2), SE (d1->d2), and NW-left (d0->d3) step risers
  drawPoly(
    ctx,
    [d0, d3, { x: d3.x, y: d3.y - deckH }, { x: d0.x, y: d0.y - deckH }],
    '#73492b',
    '#1c130c'
  );
  drawPoly(
    ctx,
    [d3, d2, { x: d2.x, y: d2.y - deckH }, { x: d3.x, y: d3.y - deckH }],
    '#73492b',
    '#1c130c'
  );
  drawPoly(
    ctx,
    [d1, d2, { x: d2.x, y: d2.y - deckH }, { x: d1.x, y: d1.y - deckH }],
    '#5e3b22',
    '#1c130c'
  );
  // Platform top oak surface
  drawIsoDiamond(ctx, deckX0, deckY0, deckW, deckD, '#9e6d43', '#3b2413', deckH);
  // Isometric oak plank lines running along gy
  ctx.strokeStyle = 'rgba(72, 42, 20, 0.38)';
  ctx.lineWidth = 1;
  for (let px = deckX0 + 0.55; px < deckX0 + deckW - 0.2; px += 0.55) {
    const pa = pt(px, deckY0);
    const pb = pt(px, deckY0 + deckD);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y - deckH);
    ctx.lineTo(pb.x, pb.y - deckH);
    ctx.stroke();
  }
  // Forest-green lounge rug inside the wooden platform (generous wooden border)
  drawIsoDiamond(ctx, 11.2, 5.3, 4.1, 6.3, '#345240', '#1d3025', deckH);
  drawIsoDiamond(ctx, 11.35, 5.45, 3.8, 6.0, '#40634e', 'rgba(180, 215, 190, 0.28)', deckH);

  // 6. Architectural Walls (NW & NE, 74px tall)
  const wallH = 74;
  // NW Wall (gx = 0, gy = 0..13)
  for (let gy = 0; gy < ISO_ROWS; gy++) {
    const a = pt(0, gy);
    const b = pt(0, gy + 1);
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - wallH }, { x: a.x, y: a.y - wallH }], '#273447', '#161c26');
    // Walnut wainscoting
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - 20 }, { x: a.x, y: a.y - 20 }], '#6b462b', '#161c26');
    drawPoly(ctx, [
      { x: a.x, y: a.y - 20 },
      { x: b.x, y: b.y - 20 },
      { x: b.x, y: b.y - 22 },
      { x: a.x, y: a.y - 22 },
    ], '#8c5d3a', '#161c26');
  }
  // NE Wall (gy = 0, gx = 0..13)
  for (let gx = 0; gx < ISO_COLS; gx++) {
    const a = pt(gx, 0);
    const b = pt(gx + 1, 0);
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - wallH }, { x: a.x, y: a.y - wallH }], '#324259', '#161c26');
    // Walnut wainscoting
    drawPoly(ctx, [a, b, { x: b.x, y: b.y - 20 }, { x: a.x, y: a.y - 20 }], '#7d5233', '#161c26');
    drawPoly(ctx, [
      { x: a.x, y: a.y - 20 },
      { x: b.x, y: b.y - 20 },
      { x: b.x, y: b.y - 22 },
      { x: a.x, y: a.y - 22 },
    ], '#9e6a44', '#161c26');
  }

  // Top wall cap trim
  const nw0 = pt(0, 0);
  const nwEnd = pt(0, ISO_ROWS);
  const neEnd = pt(ISO_COLS, 0);
  ctx.strokeStyle = '#637591';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(nwEnd.x, nwEnd.y - wallH);
  ctx.lineTo(nw0.x, nw0.y - wallH);
  ctx.lineTo(neEnd.x, neEnd.y - wallH);
  ctx.stroke();

  // 7. Panoramic Floor-to-Ceiling Windows on NW Wall (gy: 3.0..8.0)
  for (const [wy0, wy1] of [[3.2, 4.7], [4.9, 6.4], [6.6, 8.1]]) {
    const wa = pt(0, wy0);
    const wb = pt(0, wy1);
    drawPoly(
      ctx,
      [
        { x: wa.x, y: wa.y - 12 },
        { x: wb.x, y: wb.y - 12 },
        { x: wb.x, y: wb.y - 64 },
        { x: wa.x, y: wa.y - 64 },
      ],
      '#9bc9e8',
      '#243042'
    );
    // Sunlit window highlight streak
    drawPoly(
      ctx,
      [
        { x: wa.x + 2, y: wa.y - 18 },
        { x: wb.x - 4, y: wb.y - 18 },
        { x: wb.x - 4, y: wb.y - 58 },
        { x: wa.x + 2, y: wa.y - 58 },
      ],
      'rgba(225, 245, 255, 0.35)'
    );
  }
  // Soft sunlight beams onto the waiting lounge
  const s0 = pt(0, 3.2);
  const s1 = pt(0, 8.1);
  const s2 = pt(2.6, 8.1);
  const s3 = pt(2.6, 3.2);
  drawPoly(ctx, [s0, s1, s2, s3], 'rgba(255, 244, 204, 0.14)');

  // Framed Geometric Corporate Art Prints on NW Wall (parallelograms matching wall slope)
  for (const [ay0, ay1, accent] of [[1.2, 2.4, '#e6b84c'], [10.6, 11.8, '#5a9fd4']]) {
    const aa = pt(0, ay0);
    const ab = pt(0, ay1);
    drawPoly(
      ctx,
      [
        { x: aa.x, y: aa.y - 28 },
        { x: ab.x, y: ab.y - 28 },
        { x: ab.x, y: ab.y - 54 },
        { x: aa.x, y: aa.y - 54 },
      ],
      '#eef2f7',
      '#1d2430'
    );
    const ia = pt(0, ay0 + 0.25);
    const ib = pt(0, ay1 - 0.25);
    drawPoly(
      ctx,
      [
        { x: ia.x, y: ia.y - 34 },
        { x: ib.x, y: ib.y - 34 },
        { x: ib.x, y: ib.y - 48 },
        { x: ia.x, y: ia.y - 48 },
      ],
      accent
    );
  }

  // 8. Steel Architectural Pilasters along NE & NW Walls
  const drawPilaster = (gx, gy) => {
    const p = pt(gx, gy);
    ctx.fillStyle = '#47556b';
    ctx.fillRect(p.x - 3, p.y - wallH, 6, wallH);
    ctx.strokeStyle = '#161c26';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x - 3, p.y - wallH, 6, wallH);
  };
  drawPilaster(0, 0);
  drawPilaster(5.5, 0);
  drawPilaster(10.5, 0);
  drawPilaster(0, 9.5);

  // 9. Brushed-Steel Elevator Doors on NE Wall (gx: 7.25..8.75)
  const elA = pt(7.25, 0);
  const elB = pt(8.75, 0);
  const elM = pt(8.0, 0);
  // Outer steel frame
  drawPoly(
    ctx,
    [
      elA,
      elB,
      { x: elB.x, y: elB.y - 52 },
      { x: elA.x, y: elA.y - 52 },
    ],
    '#7c8a9e',
    '#161c26'
  );
  // Left & Right sliding doors
  drawPoly(
    ctx,
    [
      { x: elA.x + 2, y: elA.y + 1 },
      elM,
      { x: elM.x, y: elM.y - 47 },
      { x: elA.x + 2, y: elA.y - 47 },
    ],
    '#b8c4d4',
    '#343f4f'
  );
  drawPoly(
    ctx,
    [
      elM,
      { x: elB.x - 2, y: elB.y - 1 },
      { x: elB.x - 2, y: elB.y - 47 },
      { x: elM.x, y: elM.y - 47 },
    ],
    '#a3b1c4',
    '#343f4f'
  );
  // Brass header plaque above doors (exact 2:1 wall slope)
  const plA = pt(7.4, 0);
  const plB = pt(8.6, 0);
  drawPoly(
    ctx,
    [
      { x: plA.x, y: plA.y - 54 },
      { x: plB.x, y: plB.y - 54 },
      { x: plB.x, y: plB.y - 63 },
      { x: plA.x, y: plA.y - 63 },
    ],
    '#232c3b',
    '#d4a84f'
  );
  // Call button panel to the right of elevator
  const cb = pt(9.0, 0);
  ctx.fillStyle = '#384354';
  ctx.fillRect(cb.x - 3, cb.y - 28, 6, 12);
  ctx.fillStyle = '#e6b84c';
  ctx.fillRect(cb.x - 1, cb.y - 25, 2, 2);
  ctx.fillStyle = '#8fa0b5';
  ctx.fillRect(cb.x - 1, cb.y - 21, 2, 2);

  // Subtle brass "OMNISYNERGY" sign on NE wall left of elevator
  const sgA = pt(2.4, 0);
  const sgB = pt(4.8, 0);
  drawPoly(
    ctx,
    [
      { x: sgA.x, y: sgA.y - 34 },
      { x: sgB.x, y: sgB.y - 34 },
      { x: sgB.x, y: sgB.y - 50 },
      { x: sgA.x, y: sgA.y - 50 },
    ],
    '#1e2736',
    '#c49b45'
  );

  return c;
}

function drawIsoShadow(ctx, gx, gy, rx, ry, zOff = 0) {
  const p = isoToScreen(gx, gy);
  ctx.fillStyle = 'rgba(12, 18, 28, 0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - zOff, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLeg(ctx, gx, gy, h = 4, zBase = 0) {
  const p = isoToScreen(gx, gy);
  ctx.fillStyle = '#161c26';
  ctx.fillRect(p.x - 2, p.y - zBase - h, 4, h + 1);
  ctx.fillStyle = '#6b4428';
  ctx.fillRect(p.x - 1, p.y - zBase - h, 2, h);
}

// Rounded, puffy isometric cushion/pillow (uses rounded polygon corners + curved top highlight)
function drawPlushForm(ctx, gx, gy, gw, gd, h, colors, zBase = 0) {
  const b0 = isoToScreen(gx, gy);
  const b1 = isoToScreen(gx + gw, gy);
  const b2 = isoToScreen(gx + gw, gy + gd);
  const b3 = isoToScreen(gx, gy + gd);
  const outline = colors.outline || '#161c26';

  ctx.lineJoin = 'round';
  // Left face
  ctx.beginPath();
  ctx.moveTo(b3.x, b3.y - zBase - 2);
  ctx.lineTo(b2.x, b2.y - zBase);
  ctx.lineTo(b2.x, b2.y - zBase - h + 2);
  ctx.quadraticCurveTo(b2.x - 2, b2.y - zBase - h - 2, (b2.x + b3.x) / 2, (b2.y + b3.y) / 2 - zBase - h - 1);
  ctx.lineTo(b3.x, b3.y - zBase - h + 2);
  ctx.closePath();
  ctx.fillStyle = colors.left;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Right face
  ctx.beginPath();
  ctx.moveTo(b2.x, b2.y - zBase);
  ctx.lineTo(b1.x, b1.y - zBase - 2);
  ctx.lineTo(b1.x, b1.y - zBase - h + 2);
  ctx.quadraticCurveTo((b1.x + b2.x) / 2, (b1.y + b2.y) / 2 - zBase - h - 2, b2.x, b2.y - zBase - h + 2);
  ctx.closePath();
  ctx.fillStyle = colors.right;
  ctx.fill();
  ctx.stroke();

  // Puffy rounded top
  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y - zBase - h + 1);
  ctx.quadraticCurveTo((b0.x + b1.x) / 2, (b0.y + b1.y) / 2 - zBase - h - 2, b1.x, b1.y - zBase - h + 1);
  ctx.quadraticCurveTo((b1.x + b2.x) / 2, (b1.y + b2.y) / 2 - zBase - h - 2, b2.x, b2.y - zBase - h + 1);
  ctx.quadraticCurveTo((b2.x + b3.x) / 2, (b2.y + b3.y) / 2 - zBase - h - 2, b3.x, b3.y - zBase - h + 1);
  ctx.quadraticCurveTo((b3.x + b0.x) / 2, (b3.y + b0.y) / 2 - zBase - h - 2, b0.x, b0.y - zBase - h + 1);
  ctx.closePath();
  ctx.fillStyle = colors.top;
  ctx.fill();
  ctx.stroke();

  // Soft pillow highlight (clipped cleanly inside top face so it never overlaps outline)
  if (colors.hi) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(b0.x, b0.y - zBase - h + 2);
    ctx.lineTo(b1.x - 1, b1.y - zBase - h + 2);
    ctx.lineTo(b2.x, b2.y - zBase - h + 1);
    ctx.lineTo(b3.x + 1, b3.y - zBase - h + 2);
    ctx.closePath();
    ctx.clip();

    const cx = (b0.x + b2.x) / 2;
    const cy = (b0.y + b2.y) / 2 - zBase - h;
    ctx.fillStyle = colors.hi;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(3, gw * 5), Math.max(1.5, gd * 2.5), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.lineJoin = 'miter';
}

export function drawIsoProp(ctx, prop, state, timeMs) {
  const { id, gx, gy, gw = 1, gd = 1 } = prop;

  switch (id) {
    case 'reception_desk': {
      drawIsoShadow(ctx, gx + 2.1, gy + 0.7, 82, 24);
      // Curved-corner walnut desk body
      drawPlushForm(ctx, gx, gy, 4.2, 1.3, 16, {
        top: '#6e452e',
        left: '#5c3824',
        right: '#45291a',
      }, 2);
      // Wood slats on SW face
      for (let s = 0.45; s < 3.9; s += 0.55) {
        const a = isoToScreen(gx + s, gy + 1.3);
        ctx.fillStyle = '#382014';
        ctx.fillRect(a.x, a.y - 16, 1, 12);
      }
      // Overhanging beveled Carrara marble countertop
      drawPlushForm(ctx, gx - 0.08, gy - 0.06, 4.36, 1.42, 3, {
        top: '#f0f4f8',
        left: '#d5dde8',
        right: '#b4c0d1',
      }, 17);
      // OMNISYNERGY brass marquee on front face
      const pL = isoToScreen(gx + 0.8, gy + 1.31);
      const pR = isoToScreen(gx + 3.4, gy + 1.31);
      drawPoly(
        ctx,
        [
          { x: pL.x, y: pL.y - 5 },
          { x: pR.x, y: pR.y - 5 },
          { x: pR.x, y: pR.y - 13 },
          { x: pL.x, y: pL.y - 13 },
        ],
        '#1b2330',
        '#d4a84f'
      );

      // Monitors facing INWARD toward Clara (visitors see the sleek dark back casing!)
      for (const mx of [gx + 0.85, gx + 2.95]) {
        const mp = isoToScreen(mx, gy + 0.45);
        // Brushed aluminum stand
        ctx.fillStyle = '#64748b';
        ctx.fillRect(mp.x - 2, mp.y - 23, 4, 4);
        ctx.fillRect(mp.x - 5, mp.y - 20, 10, 2);
        // Back of monitor casing facing SW (toward camera)
        drawPoly(
          ctx,
          [
            { x: mp.x - 10, y: mp.y - 24 },
            { x: mp.x + 8, y: mp.y - 16 },
            { x: mp.x + 8, y: mp.y - 29 },
            { x: mp.x - 10, y: mp.y - 37 },
          ],
          '#263040',
          '#11161f'
        );
        // Subtle metallic emblem on back of monitor
        ctx.fillStyle = '#64748b';
        ctx.fillRect(mp.x - 2, mp.y - 28, 3, 3);
      }

      // Brass reception bell
      const bp = isoToScreen(gx + 2.0, gy + 0.9);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.ellipse(bp.x, bp.y - 20, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2c95c';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y - 21, 3.2, Math.PI, 0);
      ctx.fill();
      break;
    }

    case 'couch_top_back': {
      drawIsoShadow(ctx, gx + 1.5, gy + 0.75, 58, 22);
      drawLeg(ctx, gx + 0.2, gy + 0.2, 4);
      drawLeg(ctx, gx + 2.8, gy + 0.2, 4);
      drawLeg(ctx, gx + 0.2, gy + 1.25, 4);
      drawLeg(ctx, gx + 2.8, gy + 1.25, 4);
      drawPlushForm(ctx, gx + 0.1, gy, 1.4, 0.5, 17, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#3f6394',
        right: '#2d476b',
      }, 4);
      drawPlushForm(ctx, gx + 1.5, gy, 1.4, 0.5, 17, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#3f6394',
        right: '#2d476b',
      }, 4);
      drawPlushForm(ctx, gx + 0.15, gy + 0.5, 1.35, 0.85, 8, {
        top: '#6895cf',
        hi: '#7faae3',
        left: '#43699c',
        right: '#304c73',
      }, 4);
      drawPlushForm(ctx, gx + 1.5, gy + 0.5, 1.35, 0.85, 8, {
        top: '#6895cf',
        hi: '#7faae3',
        left: '#43699c',
        right: '#304c73',
      }, 4);
      drawPlushForm(ctx, gx + 2.3, gy + 0.55, 0.45, 0.4, 6, {
        top: '#e6b84c',
        hi: '#f5cf6e',
        left: '#c49635',
        right: '#9c7322',
      }, 12);
      // Back-left armrest (drawn behind seated hero)
      drawPlushForm(ctx, gx, gy + 0.25, 0.38, 1.12, 13, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#385885',
        right: '#263e5e',
      }, 4);
      break;
    }

    case 'couch_top_front': {
      // Front-right armrest (drawn in front of seated hero)
      drawPlushForm(ctx, gx + 2.62, gy + 0.25, 0.38, 1.12, 13, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#385885',
        right: '#263e5e',
      }, 4);
      break;
    }

    case 'couch_mid_back': {
      drawIsoShadow(ctx, gx + 1.5, gy + 0.75, 58, 22);
      drawLeg(ctx, gx + 0.2, gy + 0.2, 4);
      drawLeg(ctx, gx + 2.8, gy + 0.2, 4);
      // Back-left armrest + left & right seat cushions (drawn behind seated hero)
      drawPlushForm(ctx, gx, gy + 0.05, 0.38, 1.05, 13, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#385885',
        right: '#263e5e',
      }, 4);
      drawPlushForm(ctx, gx + 0.15, gy, 1.35, 0.85, 8, {
        top: '#6895cf',
        hi: '#7faae3',
        left: '#43699c',
        right: '#304c73',
      }, 4);
      drawPlushForm(ctx, gx + 1.5, gy, 1.35, 0.85, 8, {
        top: '#6895cf',
        hi: '#7faae3',
        left: '#43699c',
        right: '#304c73',
      }, 4);
      break;
    }

    case 'couch_mid_front': {
      drawLeg(ctx, gx + 0.2, gy + 1.25, 4);
      drawLeg(ctx, gx + 2.8, gy + 1.25, 4);
      // Front tufted backrest + front-right armrest (above seated hero)
      drawPlushForm(ctx, gx + 0.05, gy + 0.85, 1.45, 0.5, 17, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#3f6394',
        right: '#2d476b',
      }, 4);
      drawPlushForm(ctx, gx + 1.5, gy + 0.85, 1.45, 0.5, 17, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#3f6394',
        right: '#2d476b',
      }, 4);
      drawPlushForm(ctx, gx + 2.62, gy + 0.05, 0.38, 1.05, 13, {
        top: '#5c89c4',
        hi: '#74a0db',
        left: '#385885',
        right: '#263e5e',
      }, 4);
      break;
    }

    case 'coffee_table': {
      drawIsoShadow(ctx, gx + 1.1, gy + 0.6, 38, 16);
      drawLeg(ctx, gx + 0.2, gy + 0.2, 6);
      drawLeg(ctx, gx + 2.0, gy + 0.2, 6);
      drawLeg(ctx, gx + 0.2, gy + 1.0, 6);
      drawLeg(ctx, gx + 2.0, gy + 1.0, 6);
      drawPlushForm(ctx, gx, gy, 2.2, 1.2, 3, {
        top: '#a6714b',
        left: '#734b2f',
        right: '#543520',
      }, 6);
      drawIsoDiamond(ctx, gx + 0.25, gy + 0.2, 1.7, 0.8, 'rgba(186, 224, 245, 0.55)', '#543520', 9);
      drawIsoDiamond(ctx, gx + 0.35, gy + 0.3, 0.55, 0.45, '#f5f2e9', '#1c1512', 9);
      drawIsoDiamond(ctx, gx + 1.15, gy + 0.4, 0.5, 0.45, '#4b86b4', '#1c1512', 9);
      const mp = isoToScreen(gx + 1.65, gy + 0.65);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.ellipse(mp.x, mp.y - 11, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(mp.x, mp.y - 12, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'floor_lamp': {
      const p = isoToScreen(gx + 0.35, gy + 0.35);
      drawIsoShadow(ctx, gx + 0.35, gy + 0.35, 11, 5);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 1, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 2, 7.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#161c26';
      ctx.fillRect(p.x - 2, p.y - 40, 4, 38);
      ctx.fillStyle = '#d4ad4e';
      ctx.fillRect(p.x - 1, p.y - 40, 2, 37);
      drawPoly(
        ctx,
        [
          { x: p.x - 10, y: p.y - 36 },
          { x: p.x + 10, y: p.y - 36 },
          { x: p.x + 7, y: p.y - 50 },
          { x: p.x - 7, y: p.y - 50 },
        ],
        '#f5e4b0',
        '#161c26'
      );
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(p.x - 4, p.y - 48, 5, 10);
      ctx.fillStyle = 'rgba(255, 228, 145, 0.2)';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 42, 22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'potted_plant': {
      const p = isoToScreen(gx + 0.4, gy + 0.4);
      drawIsoShadow(ctx, gx + 0.4, gy + 0.4, 13, 6);
      drawPoly(
        ctx,
        [
          { x: p.x - 7, y: p.y },
          { x: p.x + 7, y: p.y },
          { x: p.x + 10, y: p.y - 12 },
          { x: p.x - 10, y: p.y - 12 },
        ],
        '#9c4d33',
        '#161c26'
      );
      ctx.fillStyle = '#bd6244';
      ctx.fillRect(p.x - 7, p.y - 10, 5, 8);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 12, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c46a4b';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 13, 9.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#472d1e';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 13, 7, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#161c26';
      ctx.fillRect(p.x - 2, p.y - 25, 4, 13);
      ctx.fillStyle = '#6b442c';
      ctx.fillRect(p.x - 1, p.y - 25, 2, 12);
      const clusters = [
        { dx: -7, dy: -26, r: 7, c: '#1f5232' },
        { dx: 7, dy: -26, r: 7, c: '#1f5232' },
        { dx: 0, dy: -23, r: 8, c: '#27663e' },
        { dx: -6, dy: -32, r: 7, c: '#2f7a4b' },
        { dx: 6, dy: -32, r: 7, c: '#2f7a4b' },
        { dx: 0, dy: -36, r: 8, c: '#3d965d' },
        { dx: -3, dy: -37, r: 4.5, c: '#5ec281' },
        { dx: 4, dy: -31, r: 3.5, c: '#5ec281' },
      ];
      ctx.fillStyle = '#13241a';
      for (const cl of clusters) {
        ctx.beginPath();
        ctx.arc(p.x + cl.dx, p.y + cl.dy, cl.r + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const cl of clusters) {
        ctx.fillStyle = cl.c;
        ctx.beginPath();
        ctx.arc(p.x + cl.dx, p.y + cl.dy, cl.r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'turnstiles': {
      // Full-width frosted-glass security partitions sealing both sides + 2 capsule turnstile lanes
      const unlocked = Boolean(state.flags.hasBadge);
      const led = unlocked ? '#38d96b' : '#e04242';

      // Left frosted-glass barrier (gx: 7.4..10.2) & Right frosted-glass barrier (gx: 14.3..16.8)
      const drawGlassPanel = (x1, x2) => {
        const a = isoToScreen(x1, gy + 0.35);
        const b = isoToScreen(x2, gy + 0.35);
        drawPoly(
          ctx,
          [a, b, { x: b.x, y: b.y - 18 }, { x: a.x, y: a.y - 18 }],
          'rgba(148, 197, 232, 0.38)',
          '#475569'
        );
        // Chrome top rail
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 18);
        ctx.lineTo(b.x, b.y - 18);
        ctx.stroke();
        ctx.lineWidth = 1;
      };
      drawGlassPanel(0.25, 6.35);
      drawGlassPanel(9.95, 15.75);

      // 3 Sleek Rounded Capsule Turnstile Pedestals
      for (const tx of [6.4, 8.0, 9.6]) {
        const tp = isoToScreen(tx + 0.28, gy + 0.35);
        drawIsoShadow(ctx, tx + 0.28, gy + 0.35, 13, 6);
        // Rounded capsule body
        ctx.fillStyle = '#161c26';
        ctx.beginPath();
        ctx.roundRect(tp.x - 8, tp.y - 20, 16, 20, 6);
        ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.roundRect(tp.x - 7, tp.y - 19, 14, 18, 5);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(tp.x, tp.y - 16, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // RFID glowing pad
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(tp.x - 4, tp.y - 17, 8, 3);
        ctx.fillStyle = led;
        ctx.fillRect(tp.x - 3, tp.y - 17, 6, 2);
      }

      // Red translucent security wing gates when locked
      if (!unlocked) {
        for (const [x1, x2] of [
          [6.7, 7.95],
          [8.3, 9.55],
        ]) {
          const a = isoToScreen(x1, gy + 0.35);
          const b = isoToScreen(x2, gy + 0.35);
          drawPoly(
            ctx,
            [
              { x: a.x, y: a.y - 6 },
              { x: b.x, y: b.y - 6 },
              { x: b.x, y: b.y - 14 },
              { x: a.x, y: a.y - 14 },
            ],
            'rgba(239, 68, 68, 0.55)',
            '#991b1b'
          );
        }
      }
      break;
    }

    case 'espresso_counter': {
      drawIsoShadow(ctx, gx + 1.55, gy + 0.55, 60, 18, 4);
      drawPlushForm(ctx, gx, gy, 3.1, 1.0, 15, {
        top: '#6e452e',
        left: '#5c3824',
        right: '#422718',
      }, 4);
      drawPlushForm(ctx, gx - 0.05, gy - 0.04, 3.2, 1.08, 3, {
        top: '#efeae0',
        left: '#d9d2c5',
        right: '#b8b0a2',
      }, 19);

      // Curved Chrome Italian Espresso Machine (rounded dome silhouette!)
      const em = isoToScreen(gx + 0.85, gy + 0.5);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.roundRect(em.x - 14, em.y - 38, 28, 17, [8, 8, 2, 2]);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(em.x - 13, em.y - 37, 26, 15, [7, 7, 1, 1]);
      ctx.fill();
      // Stainless steel base & drip tray
      ctx.fillStyle = '#475569';
      ctx.fillRect(em.x - 12, em.y - 26, 24, 4);
      // Group heads, portafilters, & pressure gauge
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(em.x - 6, em.y - 31, 2.5, 0, Math.PI * 2);
      ctx.arc(em.x + 6, em.y - 31, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(em.x, em.y - 33, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Ceramic cups
      ctx.fillRect(em.x - 8, em.y - 26, 4, 3);
      ctx.fillRect(em.x + 4, em.y - 26, 4, 3);

      // Curved-Glass Pastry Dome Case
      const pc = isoToScreen(gx + 2.3, gy + 0.5);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.roundRect(pc.x - 12, pc.y - 33, 24, 12, [7, 7, 2, 2]);
      ctx.fill();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.beginPath();
      ctx.roundRect(pc.x - 11, pc.y - 32, 22, 10, [6, 6, 1, 1]);
      ctx.fill();
      // Golden croissants
      ctx.fillStyle = '#d98a36';
      ctx.beginPath();
      ctx.ellipse(pc.x - 5, pc.y - 25, 4, 2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(pc.x + 5, pc.y - 25, 4, 2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'armchair_l_back': {
      drawIsoShadow(ctx, gx + 0.65, gy + 0.6, 26, 11, 4);
      drawLeg(ctx, gx + 0.2, gy + 0.2, 4, 4);
      drawLeg(ctx, gx + 1.1, gy + 0.2, 4, 4);
      drawPlushForm(ctx, gx, gy, 0.42, 1.2, 17, {
        top: '#b85f54',
        hi: '#cf7468',
        left: '#8f473e',
        right: '#69312a',
      }, 8);
      drawPlushForm(ctx, gx + 0.42, gy + 0.05, 0.85, 1.1, 8, {
        top: '#cf7468',
        hi: '#e0897d',
        left: '#8f473e',
        right: '#69312a',
      }, 8);
      break;
    }

    case 'armchair_l_front': {
      drawLeg(ctx, gx + 0.2, gy + 1.05, 4, 4);
      drawLeg(ctx, gx + 1.1, gy + 1.05, 4, 4);
      drawPlushForm(ctx, gx + 0.15, gy + 0.9, 1.08, 0.28, 12, {
        top: '#a34f45',
        hi: '#bd6257',
        left: '#78362e',
        right: '#54241e',
      }, 8);
      break;
    }

    case 'armchair_r_back': {
      drawIsoShadow(ctx, gx + 0.65, gy + 0.6, 26, 11, 4);
      drawLeg(ctx, gx + 0.2, gy + 0.2, 4, 4);
      drawLeg(ctx, gx + 1.1, gy + 0.2, 4, 4);
      // NW-facing seat cushion (drawn behind seated hero)
      drawPlushForm(ctx, gx + 0.03, gy + 0.05, 0.85, 1.1, 8, {
        top: '#cf7468',
        hi: '#e0897d',
        left: '#8f473e',
        right: '#69312a',
      }, 8);
      break;
    }

    case 'armchair_r_front': {
      drawLeg(ctx, gx + 0.2, gy + 1.05, 4, 4);
      drawLeg(ctx, gx + 1.1, gy + 1.05, 4, 4);
      // NW-facing front armrest + tall backrest (Z-sorted ABOVE seated hero!)
      drawPlushForm(ctx, gx + 0.08, gy + 0.9, 1.08, 0.28, 12, {
        top: '#a34f45',
        hi: '#bd6257',
        left: '#78362e',
        right: '#54241e',
      }, 8);
      drawPlushForm(ctx, gx + 0.88, gy, 0.42, 1.2, 17, {
        top: '#b85f54',
        hi: '#cf7468',
        left: '#8f473e',
        right: '#69312a',
      }, 8);
      break;
    }

    case 'front_glass_doors': {
      // Single standalone isometric double glass entrance doors at threshold
      const hero = state.hero;
      const heroBehind = hero.gy <= gy + 0.05 && hero.gx >= gx - 0.8 && hero.gx <= gx + 4.2;
      const a = isoToScreen(gx, gy + 0.15);
      const b = isoToScreen(gx + 3.4, gy + 0.15);
      const m = isoToScreen(gx + 1.7, gy + 0.15);
      const doorH = 56;

      ctx.save();
      ctx.globalAlpha = heroBehind ? 0.36 : 1.0;

      // Outer brushed-steel frame
      drawPoly(
        ctx,
        [a, b, { x: b.x, y: b.y - doorH }, { x: a.x, y: a.y - doorH }],
        'rgba(165, 210, 240, 0.36)',
        '#1e293b'
      );
      // Inner steel frame bevel
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x + 2, a.y - 1);
      ctx.lineTo(a.x + 2, a.y - doorH + 2);
      ctx.lineTo(b.x - 2, b.y - doorH + 2);
      ctx.lineTo(b.x - 2, b.y - 1);
      ctx.stroke();

      // Center mullion & brushed-steel handles
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x, m.y - doorH);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(m.x - 5, m.y - 24, 2, 7);
      ctx.fillRect(m.x + 3, m.y - 24, 2, 7);
      ctx.lineWidth = 1;

      ctx.restore();
      break;
    }

    case 'bistro_table': {
      const p = isoToScreen(gx + 0.5, gy + 0.5);
      drawIsoShadow(ctx, gx + 0.5, gy + 0.5, 14, 7, 4);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 5, 9, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.fillRect(p.x - 2, p.y - 19, 4, 14);
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 19, 16, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4ccb8';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 20, 14.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5f0e4';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 21, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#161c26';
      ctx.fillRect(p.x - 6, p.y - 25, 5, 4);
      ctx.fillRect(p.x + 2, p.y - 23, 5, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p.x - 5, p.y - 24, 3, 2);
      ctx.fillRect(p.x + 3, p.y - 22, 3, 2);
      break;
    }

    case 'conference_table': {
      drawIsoShadow(ctx, gx + 2.0, gy + 1.0, 66, 24);
      drawLeg(ctx, gx + 0.4, gy + 0.3, 14);
      drawLeg(ctx, gx + 3.6, gy + 0.3, 14);
      drawLeg(ctx, gx + 0.4, gy + 1.7, 14);
      drawLeg(ctx, gx + 3.6, gy + 1.7, 14);
      drawPlushForm(ctx, gx, gy, 4.0, 2.0, 4, {
        top: '#855336',
        left: '#5c3824',
        right: '#422718',
      }, 14);
      // Subtle neutral notepad & water glass (not a bright misleading red folder)
      drawIsoDiamond(ctx, gx + 2.1, gy + 0.65, 0.55, 0.45, '#e8e4da', '#475569', 18);
      break;
    }

    case 'water_cooler': {
      // Cylindrical rounded water dispenser + dome 5-gallon jug (NOT a box!)
      const p = isoToScreen(gx + 0.4, gy + 0.4);
      drawIsoShadow(ctx, gx + 0.4, gy + 0.4, 13, 6);
      // Rounded cylinder body
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.roundRect(p.x - 9, p.y - 21, 18, 21, [4, 4, 6, 6]);
      ctx.fill();
      ctx.fillStyle = '#dce3ed';
      ctx.beginPath();
      ctx.roundRect(p.x - 8, p.y - 20, 16, 19, [3, 3, 5, 5]);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(p.x - 6, p.y - 19, 5, 16);
      // Recessed tap alcove
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(p.x - 5, p.y - 17, 10, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(p.x - 4, p.y - 17, 2, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.x + 2, p.y - 17, 2, 2);
      // Rounded 5-gallon water bottle
      ctx.fillStyle = '#161c26';
      ctx.beginPath();
      ctx.roundRect(p.x - 7, p.y - 36, 14, 15, [6, 6, 2, 2]);
      ctx.fill();
      ctx.fillStyle = '#4c9ed9';
      ctx.beginPath();
      ctx.roundRect(p.x - 6, p.y - 35, 12, 13, [5, 5, 1, 1]);
      ctx.fill();
      ctx.fillStyle = '#9cd6fa';
      ctx.fillRect(p.x - 4, p.y - 33, 4, 9);
      break;
    }

    case 'cubicle_desk': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 34, 17);
      // Desk legs + warm oak tabletop with beveled overhang
      drawLeg(ctx, gx + 0.2, gy + gd - 0.2, 13, 0);
      drawLeg(ctx, gx + gw - 0.2, gy + gd - 0.2, 13, 0);
      drawLeg(ctx, gx + gw - 0.2, gy + 0.2, 13, 0);
      drawPlushForm(ctx, gx + 0.05, gy + 0.05, gw - 0.1, gd - 0.1, 3, {
        top: '#c9a173',
        left: '#8f653c',
        right: '#6e4928',
      }, 12);

      // Fabric acoustic cubicle partitions along NW & NE edges + brushed aluminum trim
      drawIsoBox(ctx, gx, gy, gw, 0.14, 30, '#94a3b8', '#4b5c73', '#364457');
      drawIsoBox(ctx, gx, gy, 0.14, gd, 30, '#94a3b8', '#4b5c73', '#364457');

      // Keyboard mat & keyboard (isometric diamond)
      drawIsoDiamond(ctx, gx + 0.55, gy + 0.58, 0.55, 0.26, '#1e293b', '#0f172a', 15);
      drawIsoDiamond(ctx, gx + 0.6, gy + 0.62, 0.42, 0.16, '#94a3b8', null, 15.5);

      // Isometric angled widescreen monitor (aligned parallel to NE edge)
      const m0 = isoToScreen(gx + 0.55, gy + 0.28);
      const m1 = isoToScreen(gx + 1.25, gy + 0.28);
      drawPoly(
        ctx,
        [
          { x: m0.x, y: m0.y - 18 },
          { x: m1.x, y: m1.y - 18 },
          { x: m1.x, y: m1.y - 31 },
          { x: m0.x, y: m0.y - 31 },
        ],
        '#141a24',
        '#090d14'
      );
      drawPoly(
        ctx,
        [
          { x: m0.x + 2, y: m0.y - 19 },
          { x: m1.x - 2, y: m1.y - 19 },
          { x: m1.x - 2, y: m1.y - 29 },
          { x: m0.x + 2, y: m0.y - 29 },
        ],
        '#38bdf8'
      );
      // Monitor stand
      const ms = isoToScreen(gx + 0.9, gy + 0.28);
      ctx.fillStyle = '#475569';
      ctx.fillRect(ms.x - 2, ms.y - 18, 4, 3);

      // Coffee mug & sticky note on desk
      drawIsoDiamond(ctx, gx + 1.38, gy + 0.62, 0.16, 0.16, '#f59e0b', null, 15.5);
      const mug = isoToScreen(gx + 0.35, gy + 0.72);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(mug.x - 2, mug.y - 20, 4, 5);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(mug.x - 1, mug.y - 20, 2, 1);

      // Ergonomic rolling chair in front of desk
      const chX = gx + 0.72;
      const chY = gy + gd - 0.15;
      drawLeg(ctx, chX + 0.22, chY + 0.15, 6, 0);
      drawPlushForm(ctx, chX, chY, 0.45, 0.42, 4, {
        top: '#334155',
        left: '#1e293b',
        right: '#0f172a',
      }, 6);
      drawPlushForm(ctx, chX + 0.04, chY + 0.32, 0.37, 0.1, 11, {
        top: '#475569',
        left: '#334155',
        right: '#1e293b',
      }, 10);
      break;
    }

    case 'printer_station': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 24, 12);
      // Base paper cabinet + drawer seams
      drawPlushForm(ctx, gx, gy, gw, gd, 14, {
        top: '#cbd5e1',
        left: '#64748b',
        right: '#475569',
      }, 0);
      // Copier upper deck + output paper tray
      drawPlushForm(ctx, gx + 0.06, gy + 0.06, gw - 0.12, gd - 0.12, 9, {
        top: '#f1f5f9',
        left: '#cbd5e1',
        right: '#94a3b8',
      }, 14);
      // Scanner lid
      drawPlushForm(ctx, gx + 0.1, gy + 0.1, gw - 0.2, gd - 0.2, 3, {
        top: '#f8fafc',
        left: '#e2e8f0',
        right: '#cbd5e1',
      }, 23);
      // Paper stack sticking out of front tray + blinking error LED
      drawIsoDiamond(ctx, gx + 0.25, gy + gd - 0.18, 0.45, 0.22, '#ffffff', '#94a3b8', 16);
      const pp = isoToScreen(gx + gw * 0.65, gy + gd * 0.88);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(pp.x - 5, pp.y - 23, 8, 5);
      ctx.fillStyle = (Math.floor(timeMs / 450) % 2 === 0) ? '#ef4444' : '#f59e0b';
      ctx.fillRect(pp.x - 3, pp.y - 22, 3, 2);
      break;
    }

    case 'server_rack': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 22, 11);
      drawIsoBox(ctx, gx, gy, gw, gd, 38, '#334155', '#1e293b', '#0f172a');
      // Blinking server blade LEDs on SW face
      for (let r = 0; r < 4; r++) {
        const lp = isoToScreen(gx + 0.25 + r * 0.2, gy + gd);
        ctx.fillStyle = (Math.floor(timeMs / 280 + r) % 2 === 0) ? '#22c55e' : '#38bdf8';
        ctx.fillRect(lp.x - 1, lp.y - 12 - r * 7, 3, 2);
      }
      break;
    }

    case 'vending_machine': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 24, 12);
      drawIsoBox(ctx, gx, gy, gw, gd, 40, '#475569', '#1e293b', '#334155');
      // Snack window on SE face (gx + gw)
      const w0 = isoToScreen(gx + gw, gy + 0.18);
      const w1 = isoToScreen(gx + gw, gy + gd - 0.38);
      drawPoly(
        ctx,
        [
          { x: w0.x, y: w0.y - 12 },
          { x: w1.x, y: w1.y - 12 },
          { x: w1.x, y: w1.y - 34 },
          { x: w0.x, y: w0.y - 34 },
        ],
        '#0f172a',
        '#64748b'
      );
      // Colorful snack rows inside window
      const snackColors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'];
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const sp = isoToScreen(gx + gw, gy + 0.3 + col * 0.24);
          ctx.fillStyle = snackColors[(row + col) % snackColors.length];
          ctx.fillRect(sp.x - 2, sp.y - 17 - row * 6, 4, 4);
        }
      }
      // Keypad LED + bottom dispense slot
      const kp = isoToScreen(gx + gw, gy + gd - 0.18);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(kp.x - 1, kp.y - 24, 2, 3);
      break;
    }

    case 'fridge': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 22, 11);
      drawIsoBox(ctx, gx, gy, gw, gd, 40, '#e2e8f0', '#cbd5e1', '#94a3b8');
      // Freezer/fridge horizontal door seam on SW face (gy + gd)
      const s0 = isoToScreen(gx + 0.04, gy + gd);
      const s1 = isoToScreen(gx + gw - 0.04, gy + gd);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y - 24);
      ctx.lineTo(s1.x, s1.y - 24);
      ctx.stroke();
      // Handles
      const hPos = isoToScreen(gx + gw * 0.78, gy + gd);
      ctx.fillStyle = '#475569';
      ctx.fillRect(hPos.x - 1, hPos.y - 34, 2, 7);
      ctx.fillRect(hPos.x - 1, hPos.y - 21, 2, 10);
      break;
    }

    case 'trash_bin': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 13, 6);
      drawIsoBox(ctx, gx, gy, gw, gd, 18, '#cbd5e1', '#94a3b8', '#64748b');
      drawIsoDiamond(ctx, gx + 0.1, gy + 0.1, gw - 0.2, gd - 0.2, '#1e293b', null, 18);
      break;
    }

    case 'espresso_counter': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 34, 17);
      drawPlushForm(ctx, gx, gy, gw, gd, 16, {
        top: '#c9a173',
        left: '#8f653c',
        right: '#6e4928',
      }, 0);
      // Espresso machine on left side of counter
      drawIsoBox(ctx, gx + 0.15, gy + 0.15, 0.55, 0.5, 13, '#e2e8f0', '#94a3b8', '#64748b', 16);
      drawIsoBox(ctx, gx + 0.2, gy + 0.45, 0.45, 0.18, 4, '#334155', '#1e293b', '#0f172a', 23);
      // White mugs arranged on right side of counter
      for (let i = 0; i < 4; i++) {
        const mp = isoToScreen(gx + 0.95 + (i % 2) * 0.35, gy + 0.32 + Math.floor(i / 2) * 0.26);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(mp.x - 2, mp.y - 21, 4, 4);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(mp.x - 2, mp.y - 17, 4, 1);
      }
      break;
    }

    case 'cafe_table': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 22, 11);
      // Pedestal leg
      drawLeg(ctx, gx + gw * 0.5, gy + gd * 0.5, 13, 0);
      // Round wooden tabletop
      const tp = isoToScreen(gx + gw * 0.5, gy + gd * 0.5);
      ctx.fillStyle = '#5c3c1e';
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y - 12, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b98b5c';
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y - 14, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3b2410';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Glass flower vase on center
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(tp.x - 2, tp.y - 21, 4, 6);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(tp.x - 3, tp.y - 24, 6, 3);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(tp.x - 2, tp.y - 26, 2, 2);
      ctx.fillRect(tp.x + 1, tp.y - 25, 2, 2);
      break;
    }

    case 'wood_chair': {
      drawIsoShadow(ctx, gx + gw * 0.5, gy + gd * 0.5, 12, 6);
      drawLeg(ctx, gx + 0.15, gy + 0.15, 7, 0);
      drawLeg(ctx, gx + gw - 0.15, gy + 0.15, 7, 0);
      drawLeg(ctx, gx + 0.15, gy + gd - 0.15, 7, 0);
      drawLeg(ctx, gx + gw - 0.15, gy + gd - 0.15, 7, 0);
      drawPlushForm(ctx, gx + 0.06, gy + 0.06, gw - 0.12, gd - 0.12, 3, {
        top: '#b98b5c',
        left: '#8f653c',
        right: '#6e4928',
      }, 7);
      if (prop.facing === 'NW') {
        drawIsoBox(ctx, gx + gw - 0.16, gy + 0.08, 0.1, gd - 0.16, 11, '#b98b5c', '#8f653c', '#6e4928', 10);
      } else {
        drawIsoBox(ctx, gx + 0.06, gy + 0.08, 0.1, gd - 0.16, 11, '#b98b5c', '#8f653c', '#6e4928', 10);
      }
      break;
    }
  }
}
