// pixelArt.js — Modular 64x64 8-dir sprite-pack generator/loader and Corporate Climb UI panels.

export const DIRS_8 = ['S', 'SW', 'W', 'NW', 'N', 'NE', 'E', 'SE'];

export const DIR_VECTORS = {
  S: { x: 0, y: 1 },
  SW: { x: -Math.SQRT1_2, y: Math.SQRT1_2 },
  W: { x: -1, y: 0 },
  NW: { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
  N: { x: 0, y: -1 },
  NE: { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
  E: { x: 1, y: 0 },
  SE: { x: Math.SQRT1_2, y: Math.SQRT1_2 },
};

export function vectorToDir8(dx, dy, fallback = 'S') {
  if (dx === 0 && dy === 0) return fallback;
  const angle = Math.atan2(dy, dx); // -PI..PI, 0 is East, PI/2 is South
  const octant = Math.round((8 * angle) / (2 * Math.PI) + 8) % 8;
  // octant 0=E, 1=SE, 2=S, 3=SW, 4=W, 5=NW, 6=N, 7=NE
  const map = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return map[octant];
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

// 2x2 logical pixel helper inside a 64x64 frame (32x32 art grid -> crisp 64x64)
function px(ctx, gx, gy, color, gw = 1, gh = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(gx * 2, gy * 2, gw * 2, gh * 2);
}

/**
 * Character visual palettes.
 * Each character gets 8-direction idle + 8-frame directional walk animations (64x64 frames).
 */
export const CHARACTER_STYLES = {
  Hero: {
    skin: '#f0c49a',
    skinShade: '#d4a074',
    hair: '#4a3222',
    hairHi: '#6b4932',
    jacket: '#9b8a3f', // olive-gold open blazer
    jacketShade: '#76682c',
    shirt: '#f3f5f8', // white tee
    lanyard: '#d93838', // red ID lanyard
    pants: '#22314f', // navy slacks
    pantsShade: '#172238',
    shoes: '#784828', // brown sneakers
    shoesSole: '#e8e4dc',
    accent: 'lanyard',
  },
  clara: {
    skin: '#f4ccb0',
    skinShade: '#d8a686',
    hair: '#2b1f24',
    hairHi: '#4a373f',
    jacket: '#2c7a7b', // teal blazer
    jacketShade: '#1f595a',
    shirt: '#ffffff',
    lanyard: '#3b82f6',
    pants: '#202634',
    pantsShade: '#141822',
    shoes: '#1a1d24',
    shoesSole: '#3a404d',
    accent: 'glasses',
  },
  maya: {
    skin: '#e8b896',
    skinShade: '#c99370',
    hair: '#5c2c38',
    hairHi: '#854252',
    jacket: '#7c65a8', // lavender cardigan
    jacketShade: '#5d4982',
    shirt: '#f8f4ec',
    lanyard: '#d93838',
    pants: '#2b303d',
    pantsShade: '#1c2029',
    shoes: '#4a3c52',
    shoesSole: '#d4ced9',
    accent: 'headphones',
  },
  sam: {
    skin: '#f2c8a6',
    skinShade: '#d1a07a',
    hair: '#8f6239',
    hairHi: '#b88252',
    jacket: '#4c7a67', // mint-slate hoodie/blazer
    jacketShade: '#355749',
    shirt: '#e3ece8',
    lanyard: '#e07a38',
    pants: '#343b4a',
    pantsShade: '#222733',
    shoes: '#525866',
    shoesSole: '#dce0e8',
    accent: 'tired',
  },
  alex: {
    skin: '#d99e75',
    skinShade: '#b57b54',
    hair: '#222026',
    hairHi: '#3d3a45',
    jacket: '#27593d', // barista green apron
    jacketShade: '#1a3d29',
    shirt: '#22252b',
    lanyard: '#e6b84c',
    pants: '#262b33',
    pantsShade: '#181b21',
    shoes: '#1f1b18',
    shoesSole: '#8a8278',
    accent: 'apron',
  },
  pat: {
    skin: '#f0c09d',
    skinShade: '#cc9874',
    hair: '#b88c52',
    hairHi: '#d9ad70',
    jacket: '#8f3b49', // burgundy sweater
    jacketShade: '#692833',
    shirt: '#f5efe6',
    lanyard: '#3b82f6',
    pants: '#8c7a5b', // khaki chinos
    pantsShade: '#6b5c42',
    shoes: '#5c3c28',
    shoesSole: '#d9d2c5',
    accent: 'none',
  },
  brenda: {
    skin: '#f2cab0',
    skinShade: '#d1a084',
    hair: '#d9d2c5', // silver-blonde bob
    hairHi: '#f5f0e6',
    jacket: '#a82436', // crimson HR power suit
    jacketShade: '#7a1725',
    shirt: '#ffffff',
    lanyard: '#f2c94c', // gold executive badge
    pants: '#2b1922',
    pantsShade: '#1a0e14',
    shoes: '#1a1418',
    shoesSole: '#a82436',
    accent: 'clipboard',
  },
  gary: {
    skin: '#cfa17c',
    skinShade: '#a67b58',
    hair: '#2b2420',
    hairHi: '#423832',
    jacket: '#2553a8', // oversized cobalt-blue polo
    jacketShade: '#193b7a',
    shirt: '#1d448a',
    lanyard: '#e6b84c',
    pants: '#9c8a6b', // khaki cargo pants
    pantsShade: '#78684e',
    shoes: '#6b7280', // worn grey sneakers
    shoesSole: '#cbd5e1',
    accent: 'none',
  },
  toby: {
    skin: '#f2c8a8',
    skinShade: '#cf9f7c',
    hair: '#d9b56c', // slicked-back sandy-blond
    hairHi: '#f0d38c',
    jacket: '#7c8594', // heather-grey quarter-zip
    jacketShade: '#5b6370',
    shirt: '#93c5fd', // light blue collared shirt
    lanyard: '#f97316',
    pants: '#374151', // slim charcoal chinos
    pantsShade: '#1f2937',
    shoes: '#f8fafc', // white leather sneakers
    shoesSole: '#cbd5e1',
    accent: 'none',
  },
  chad: {
    skin: '#c89b72', // olive skin
    skinShade: '#9e744e',
    hair: '#362419', // spiky dark-brown hair
    hairHi: '#543a29',
    jacket: '#2c5b63', // puffy slate-teal vest
    jacketShade: '#1c3e45',
    shirt: '#141820', // crisp black tee
    lanyard: '#ec4899', // neon-pink sticky notes / badge
    pants: '#1e2c4f', // dark indigo jeans
    pantsShade: '#121b33',
    shoes: '#d93838', // bright-red running shoes
    shoesSole: '#f8fafc',
    accent: 'clipboard',
  },
  nina: {
    skin: '#8f5938', // warm brown skin
    skinShade: '#693d22',
    hair: '#1a1620', // curly black puff
    hairHi: '#30293b',
    jacket: '#d9a426', // mustard-yellow knit cardigan
    jacketShade: '#a67a14',
    shirt: '#f5efe6', // cream blouse
    lanyard: '#94a3b8',
    pants: '#4a5c3a', // olive-green trousers
    pantsShade: '#334027',
    shoes: '#b08968', // tan loafers
    shoesSole: '#7f5539',
    accent: 'none',
  },
  mort: {
    skin: '#ebbfa0',
    skinShade: '#c49678',
    hair: '#b8c0cc', // silver-grey buzzcut
    hairHi: '#e2e8f0',
    jacket: '#5f82a8', // rolled-up light-denim work shirt
    jacketShade: '#436080',
    shirt: '#785032', // brown utility apron
    lanyard: '#94a3b8',
    pants: '#28303d', // dark work pants
    pantsShade: '#181e26',
    shoes: '#141820', // black boots
    shoesSole: '#334155',
    accent: 'none',
  },
  chloe: {
    skin: '#f5d5c6', // pale skin
    skinShade: '#d4ab99',
    hair: '#5c2824', // dark-auburn loose bun
    hairHi: '#803c36',
    jacket: '#8b7ec8', // oversized lavender hoodie
    jacketShade: '#6659a1',
    shirt: '#a89ce0',
    lanyard: '#22c55e',
    pants: '#181a20', // black leggings
    pantsShade: '#0d0f14',
    shoes: '#334155', // scuffed canvas high-tops
    shoesSole: '#e2e8f0',
    accent: 'none',
  },
  kenji: {
    skin: '#efd0b4', // light-warm skin
    skinShade: '#c9a484',
    hair: '#181820', // tousled black hair
    hairHi: '#2f2f3d',
    jacket: '#7ec4f2', // sky-blue button-down
    jacketShade: '#5499c7',
    shirt: '#1e3a8a', // crooked navy tie
    lanyard: '#22c55e',
    pants: '#475569', // dark grey slacks
    pantsShade: '#334155',
    shoes: '#111827', // black dress shoes
    shoesSole: '#1f2937',
    accent: 'none',
  },
  gus: {
    skin: '#c98e62', // sun-tanned skin
    skinShade: '#9e6840',
    hair: '#c9a66b', // sun-bleached brown / straw hat tone
    hairHi: '#e8c889',
    jacket: '#2c6b43', // forest-green canvas overalls
    jacketShade: '#1d4a2d',
    shirt: '#f8fafc', // white tee
    lanyard: '#d97706',
    pants: '#235736',
    pantsShade: '#163b24',
    shoes: '#6b4226', // muddy brown work boots
    shoesSole: '#422614',
    accent: 'none',
  },
  bea: {
    skin: '#6e3f28', // deep brown skin
    skinShade: '#4f2a18',
    hair: '#17141c', // sleek braided updo
    hairHi: '#2d2736',
    jacket: '#b8707d', // dusty-rose tailored blazer
    jacketShade: '#8c4e59',
    shirt: '#141820', // black turtleneck
    lanyard: '#e6b84c',
    pants: '#334155', // charcoal slacks
    pantsShade: '#1e293b',
    shoes: '#111827', // black flats
    shoesSole: '#1f2937',
    accent: 'none',
  },
};

/**
 * Draws a single 64x64 character frame onto a fresh canvas.
 * @param {object} style - palette from CHARACTER_STYLES
 * @param {string} dir - one of DIRS_8
 * @param {number} frameIdx - 0..7 walk frame, or -1 for idle, or -2 for sitting
 */
function renderCharacterFrame(style, dir, frameIdx) {
  const { canvas, ctx } = makeCanvas(64, 64);

  const isWalk = frameIdx >= 0;
  const isSit = frameIdx === -2;
  // 8-frame walk cycle: bobbing and alternating leg/arm stride
  const phase = isWalk ? (frameIdx / 8) * Math.PI * 2 : 0;
  const stride = isWalk ? Math.sin(phase) : 0; // -1..1
  const bob = isWalk ? (Math.abs(Math.cos(phase)) > 0.7 ? -1 : 0) : 0;

  // Facing helpers
  const facingN = dir === 'N' || dir === 'NW' || dir === 'NE';
  const facingS = dir === 'S' || dir === 'SW' || dir === 'SE';
  const facingW = dir === 'W' || dir === 'NW' || dir === 'SW';
  const facingE = dir === 'E' || dir === 'NE' || dir === 'SE';
  const isSide = dir === 'E' || dir === 'W';
  const isDiag = dir === 'SW' || dir === 'SE' || dir === 'NW' || dir === 'NE';
  const flipX = facingW ? -1 : 1;

  // Snug elliptical ground shadow at feet (centered at x=32, y=54)
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 22, 0.36)';
  ctx.beginPath();
  ctx.ellipse(32, isSit ? 52 : 54, isSide ? 11 : 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Work in 32x32 logical grid (each unit = 2x2 px)
  // Center X = 16, Feet Y = 26..27
  const cx = 16;
  const yOff = (isSit ? 2 : 0) + bob;

  // --- LEGS & SHOES ---
  if (isSit) {
    // Seated legs tucked forward
    px(ctx, cx - 3, 22 + yOff, style.pants, 6, 3);
    px(ctx, cx - 3, 25 + yOff, style.shoes, 2, 2);
    px(ctx, cx + 1, 25 + yOff, style.shoes, 2, 2);
    px(ctx, cx - 3, 26 + yOff, style.shoesSole, 2, 1);
    px(ctx, cx + 1, 26 + yOff, style.shoesSole, 2, 1);
  } else if (isSide) {
    const legA = Math.round(stride * 2);
    const legB = -legA;
    // Back leg
    px(ctx, cx - 1 + legB, 21 + yOff, style.pantsShade, 2, 4);
    px(ctx, cx - 1 + legB + (facingE ? 0 : -1), 25 + yOff, style.shoes, 3, 2);
    px(ctx, cx - 1 + legB + (facingE ? 0 : -1), 26 + yOff, style.shoesSole, 3, 1);
    // Front leg
    px(ctx, cx - 1 + legA, 21 + yOff, style.pants, 2, 4);
    px(ctx, cx - 1 + legA + (facingE ? 0 : -1), 25 + yOff, style.shoes, 3, 2);
    px(ctx, cx - 1 + legA + (facingE ? 0 : -1), 26 + yOff, style.shoesSole, 3, 1);
  } else {
    const leftLift = stride > 0.35 ? -1 : 0;
    const rightLift = stride < -0.35 ? -1 : 0;
    const diagShift = isDiag ? flipX : 0;
    // Left leg
    px(ctx, cx - 3 + diagShift, 21 + yOff + leftLift, style.pants, 2, 4);
    px(ctx, cx - 3 + diagShift, 25 + yOff + leftLift, style.shoes, 2, 2);
    px(ctx, cx - 3 + diagShift, 26 + yOff + leftLift, style.shoesSole, 2, 1);
    // Right leg
    px(ctx, cx + 1 + diagShift, 21 + yOff + rightLift, style.pantsShade, 2, 4);
    px(ctx, cx + 1 + diagShift, 25 + yOff + rightLift, style.shoes, 2, 2);
    px(ctx, cx + 1 + diagShift, 26 + yOff + rightLift, style.shoesSole, 2, 1);
  }

  // --- TORSO (Blazer / Shirt / Lanyard) ---
  const torsoW = isSide ? 6 : 8;
  const torsoX = cx - Math.floor(torsoW / 2);
  const torsoY = 14 + yOff;

  // Base jacket
  px(ctx, torsoX, torsoY, style.jacket, torsoW, 7);
  // Subtle jacket shading
  px(ctx, torsoX + torsoW - 1, torsoY, style.jacketShade, 1, 7);

  if (!facingN) {
    // Open blazer showing white tee / shirt in front
    if (isSide) {
      const shirtX = facingE ? torsoX + 4 : torsoX;
      px(ctx, shirtX, torsoY + 1, style.shirt, 2, 5);
      if (style.accent === 'lanyard') {
        px(ctx, shirtX, torsoY + 1, style.lanyard, 1, 4);
        px(ctx, shirtX, torsoY + 5, '#ffffff', 1, 1);
      }
    } else {
      const shift = isDiag ? flipX : 0;
      px(ctx, cx - 1 + shift, torsoY + 1, style.shirt, 2, 6);
      // Lanyard or tie or apron
      if (style.accent === 'lanyard') {
        px(ctx, cx - 1 + shift, torsoY + 1, style.lanyard, 1, 3);
        px(ctx, cx + shift, torsoY + 1, style.lanyard, 1, 3);
        px(ctx, cx - 1 + shift, torsoY + 4, '#ffffff', 2, 2); // ID badge
        px(ctx, cx - 1 + shift, torsoY + 4, style.lanyard, 2, 1);
      } else if (style.accent === 'tie') {
        px(ctx, cx + shift, torsoY + 1, '#b83232', 1, 5);
      } else if (style.accent === 'apron') {
        px(ctx, torsoX + 1, torsoY + 2, style.jacket, torsoW - 2, 5);
        px(ctx, torsoX + 2, torsoY + 1, '#e6b84c', 1, 1);
      }
    }
  }

  // --- ARMS ---
  const armSwing = isSit ? 0 : Math.round(stride * 1.5);
  if (isSide) {
    px(ctx, cx - 1 + armSwing, torsoY + 1, style.jacketShade, 2, 5);
    px(ctx, cx - 1 + armSwing, torsoY + 6, style.skin, 2, 1);
  } else {
    // Left arm
    px(ctx, torsoX - 1, torsoY + 1 - armSwing, style.jacket, 1, 5);
    px(ctx, torsoX - 1, torsoY + 6 - armSwing, style.skin, 1, 1);
    // Right arm
    px(ctx, torsoX + torsoW, torsoY + 1 + armSwing, style.jacketShade, 1, 5);
    px(ctx, torsoX + torsoW, torsoY + 6 + armSwing, style.skin, 1, 1);
    // Brenda's clipboard
    if (style.accent === 'clipboard' && !facingN) {
      px(ctx, torsoX + torsoW, torsoY + 4 + armSwing, '#5c4028', 2, 3);
      px(ctx, torsoX + torsoW, torsoY + 4 + armSwing, '#f5f5f5', 1, 2);
    }
  }

  // --- HEAD & HAIR ---
  const headW = isSide ? 7 : 8;
  const headX = cx - Math.floor(headW / 2);
  const headY = 6 + yOff;

  // Face / skin
  px(ctx, headX, headY + 1, style.skin, headW, 7);
  px(ctx, headX, headY + 7, style.skinShade, headW, 1);

  // Hair cap
  px(ctx, headX - 1, headY, headW + 2, 3);
  px(ctx, headX, headY - 1, style.hair, headW, 2);
  px(ctx, headX - 1, headY, style.hair, headW + 2, 3);
  px(ctx, headX + 1, headY, style.hairHi, headW - 2, 1);

  if (facingN) {
    // Back of head covered in hair
    px(ctx, headX, headY + 1, style.hair, headW, 6);
    px(ctx, headX + 1, headY + 1, style.hairHi, headW - 2, 2);
  } else if (isSide) {
    const backX = facingE ? headX : headX + headW - 2;
    px(ctx, backX, headY + 2, style.hair, 2, 4);
    const eyeX = facingE ? headX + headW - 2 : headX + 1;
    px(ctx, eyeX, headY + 4, '#1b1f29', 1, 2);
    if (style.accent === 'glasses') {
      px(ctx, eyeX - (facingE ? 1 : 0), headY + 4, '#d9b44a', 2, 1);
    }
  } else {
    // Front / Diagonal face
    const eyeShift = isDiag ? flipX : 0;
    // Sideburns
    px(ctx, headX, headY + 2, style.hair, 1, 3);
    px(ctx, headX + headW - 1, headY + 2, style.hair, 1, 3);
    // Eyes
    px(ctx, cx - 2 + eyeShift, headY + 4, '#1b1f29', 1, 2);
    px(ctx, cx + 1 + eyeShift, headY + 4, '#1b1f29', 1, 2);
    if (style.accent === 'glasses') {
      px(ctx, cx - 3 + eyeShift, headY + 4, '#e6c35c', 3, 1);
      px(ctx, cx + 1 + eyeShift, headY + 4, '#e6c35c', 3, 1);
    }
    if (style.accent === 'tired') {
      px(ctx, cx - 2 + eyeShift, headY + 6, '#8b7a99', 1, 1);
      px(ctx, cx + 1 + eyeShift, headY + 6, '#8b7a99', 1, 1);
    }
  }

  if (style.accent === 'headphones') {
    px(ctx, headX - 1, headY + 3, '#2b303d', 1, 3);
    px(ctx, headX + headW, headY + 3, '#2b303d', 1, 3);
  }

  return canvas;
}

/**
 * SpritePackManager: Supports loading modular 64x64 folder-based sprite packs from
 * `www/assets/sprites/<Folder>/` (or 576x576 sprite sheets), falling back seamlessly
 * to procedural 64x64 packs.
 */
export class SpritePackManager {
  constructor() {
    this.packs = new Map();
  }

  buildAll() {
    for (const [id, style] of Object.entries(CHARACTER_STYLES)) {
      const idle = {};
      const walk = {};
      for (const dir of DIRS_8) {
        idle[dir] = renderCharacterFrame(style, dir, -1);
        walk[dir] = [];
        for (let f = 0; f < 8; f++) {
          walk[dir].push(renderCharacterFrame(style, dir, f));
        }
      }
      const sit = renderCharacterFrame(style, 'S', -2);
      this.packs.set(id, { idle, walk, sit });
    }
  }

  async _loadImage(url, retries = 2) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const img = new Image();
        img.src = attempt === 0 ? url : `${url}?r=${attempt}`;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
        return img;
      } catch (err) {
        if (attempt === retries) throw err;
        await new Promise((r) => setTimeout(r, 40 * (attempt + 1)));
      }
    }
  }

  _withShadow(img) {
    const w = img.width || 64;
    const h = img.height || 64;
    const { canvas, ctx } = makeCanvas(w, h);
    ctx.fillStyle = 'rgba(10, 14, 22, 0.34)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2 + 23, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, 0, 0);
    return canvas;
  }

  /**
   * Loads a character pack using its `metadata.json` (e.g. `www/assets/Hero_v2/metadata.json`).
   * Automatically handles `Idle/rotations/*`, `Idle/animations/Walking` or `walking`,
   * and optional alternate states (e.g. `Holding_a_coffee_mug`).
   */
  async tryLoadMetadataPack(id, folderPath, preferredState = null) {
    try {
      const res = await fetch(`${folderPath}/metadata.json`);
      if (!res.ok) return false;
      const meta = await res.json();
      const states = meta?.states;
      if (!Array.isArray(states) || states.length === 0) return false;

      let targetState = states[0];
      if (preferredState) {
        const needle = preferredState.toLowerCase();
        const found = states.find(
          (s) =>
            s?.folder?.toLowerCase() === needle ||
            s?.character?.name?.toLowerCase() === needle
        );
        if (found) targetState = found;
      }

      const rotations = targetState?.frames?.rotations;
      const targetAnims = targetState?.frames?.animations || {};
      const baseAnims = states[0]?.frames?.animations || {};
      if (!rotations) return false;

      const slugMap = {
        S: 'south',
        SW: 'south-west',
        W: 'west',
        NW: 'north-west',
        N: 'north',
        NE: 'north-east',
        E: 'east',
        SE: 'south-east',
      };

      const existing = this.packs.get(id);
      const idle = existing ? { ...existing.idle } : {};
      const walk = {};
      for (const d of DIRS_8) walk[d] = existing ? [...existing.walk[d]] : new Array(8).fill(null);

      // Find walking & running animations regardless of capitalization
      const findAnim = (anims, names) => {
        const k = Object.keys(anims).find((key) => names.includes(key.toLowerCase()));
        return k ? anims[k] : null;
      };
      const walkAnim = findAnim(targetAnims, ['walking', 'walk']) || findAnim(baseAnims, ['walking', 'walk']);
      const runAnim = findAnim(targetAnims, ['running', 'run']) || findAnim(baseAnims, ['running', 'run']);
      const run = runAnim ? {} : null;
      if (run) {
        for (const d of DIRS_8) run[d] = new Array(8).fill(null);
      }

      // Find optional idle animation on targetState (e.g., "Holding_coffee"), ignoring locomotion animations
      const isLocomotion = (key) => {
        const k = key.toLowerCase();
        return k === 'walking' || k === 'walk' || k === 'running' || k === 'run';
      };
      const idleAnimKey = Object.keys(targetAnims).find((key) => !isLocomotion(key));
      const idleAnimSrc = idleAnimKey ? targetAnims[idleAnimKey] : null;
      const idleAnim = idleAnimSrc ? {} : null;

      await Promise.all(
        DIRS_8.map(async (dir) => {
          const slug = slugMap[dir];
          if (rotations[slug]) {
            try {
              const img = await this._loadImage(`${folderPath}/${rotations[slug]}`);
              idle[dir] = this._withShadow(img);
            } catch {}
          }
          const frames = walkAnim?.[slug];
          if (Array.isArray(frames) && frames.length > 0) {
            await Promise.all(
              frames.slice(0, 8).map(async (relPath, idx) => {
                try {
                  const img = await this._loadImage(`${folderPath}/${relPath}`);
                  walk[dir][idx] = this._withShadow(img);
                } catch {}
              })
            );
          }
          const rFrames = runAnim?.[slug];
          if (run && Array.isArray(rFrames) && rFrames.length > 0) {
            await Promise.all(
              rFrames.slice(0, 8).map(async (relPath, idx) => {
                try {
                  const img = await this._loadImage(`${folderPath}/${relPath}`);
                  run[dir][idx] = this._withShadow(img);
                } catch {}
              })
            );
          }
          const iFrames = idleAnimSrc?.[slug];
          if (idleAnim && Array.isArray(iFrames) && iFrames.length > 0) {
            idleAnim[dir] = new Array(iFrames.length);
            await Promise.all(
              iFrames.map(async (relPath, idx) => {
                try {
                  const img = await this._loadImage(`${folderPath}/${relPath}`);
                  idleAnim[dir][idx] = this._withShadow(img);
                } catch {}
              })
            );
            idleAnim[dir] = idleAnim[dir].filter(Boolean);
          }
        })
      );

      // Load optional sitting state (e.g. "sitting_on_chair") across all 8 directions
      const sitState = states.find(
        (s) =>
          s?.folder?.toLowerCase().includes('sit') ||
          s?.character?.name?.toLowerCase().includes('sit')
      );
      let sitByDir = null;
      if (sitState?.frames?.rotations) {
        sitByDir = {};
        await Promise.all(
          DIRS_8.map(async (dir) => {
            const slug = slugMap[dir];
            const rel = sitState.frames.rotations[slug];
            if (rel) {
              try {
                const img = await this._loadImage(`${folderPath}/${rel}`);
                const { canvas: sc, ctx: sctx } = makeCanvas(img.width || 64, img.height || 64);
                sctx.drawImage(img, 0, 0);
                sitByDir[dir] = sc;
              } catch {}
            }
          })
        );
      }

      // Fallback seated frame by slightly lowering the south idle sprite
      const { canvas: sitCanvas, ctx: sitCtx } = makeCanvas(64, 64);
      if (idle.S) sitCtx.drawImage(idle.S, 0, 4);
      this.packs.set(id, { idle, walk, run, sit: sitCanvas, sitByDir, idleAnim });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Loads a modular folder pack from `www/assets/sprites/<folderName>/`.
   * Supports PixelLab-style (`rotations/<dirName>.png` + `animations/walk/<dirName>/frame_000.png`)
   * or `idle/<dir>.png` + `walk/<dir>/0.png`.
   */
  async tryLoadFolderPack(id, folderPath) {
    const dirSlug = {
      S: 'south',
      SW: 'south-west',
      W: 'west',
      NW: 'north-west',
      N: 'north',
      NE: 'north-east',
      E: 'east',
      SE: 'south-east',
    };
    const existing = this.packs.get(id);
    if (!existing) return false;

    let loadedAny = false;
    const idle = { ...existing.idle };
    const walk = {};
    for (const d of DIRS_8) walk[d] = [...existing.walk[d]];

    await Promise.all(
      DIRS_8.map(async (dir) => {
        const slug = dirSlug[dir];
        for (const candidate of [
          `${folderPath}/rotations/${slug}.png`,
          `${folderPath}/idle/${dir}.png`,
          `${folderPath}/${dir}.png`,
        ]) {
          try {
            const img = await this._loadImage(candidate);
            idle[dir] = this._withShadow(img);
            loadedAny = true;
            break;
          } catch {}
        }

        for (let f = 0; f < 8; f++) {
          const pad3 = String(f).padStart(3, '0');
          for (const candidate of [
            `${folderPath}/animations/walk/${slug}/frame_${pad3}.png`,
            `${folderPath}/animations/walking/${slug}/frame_${pad3}.png`,
            `${folderPath}/walk/${dir}/${f}.png`,
          ]) {
            try {
              const img = await this._loadImage(candidate);
              walk[dir][f] = this._withShadow(img);
              loadedAny = true;
              break;
            } catch {}
          }
        }
      })
    );

    if (loadedAny) {
      this.packs.set(id, { idle, walk, sit: existing.sit });
    }
    return loadedAny;
  }

  /**
   * Optional hook to load an external 64x64 sprite-sheet PNG (8 rows = DIRS_8, 9 cols = idle + 8 walk).
   */
  async tryLoadExternalPack(id, url) {
    try {
      const img = await this._loadImage(url);
      const idle = {};
      const walk = {};
      DIRS_8.forEach((dir, row) => {
        const { canvas: ic, ctx: ictx } = makeCanvas(64, 64);
        ictx.drawImage(img, 0, row * 64, 64, 64, 0, 0, 64, 64);
        idle[dir] = ic;
        walk[dir] = [];
        for (let col = 1; col <= 8; col++) {
          const { canvas: wc, ctx: wctx } = makeCanvas(64, 64);
          wctx.drawImage(img, col * 64, row * 64, 64, 64, 0, 0, 64, 64);
          walk[dir].push(wc);
        }
      });
      const existing = this.packs.get(id);
      this.packs.set(id, { idle, walk, sit: existing ? existing.sit : idle.S });
      return true;
    } catch {
      return false;
    }
  }

  getFrame(id, dir, isMoving, walkTick, isSitting = false, idleTick = 0, isRunning = false) {
    const pack = this.packs.get(id);
    if (!pack) return null;
    const safeDir = DIRS_8.includes(dir) ? dir : 'S';
    if (isSitting) return pack.sitByDir?.[safeDir] || pack.sit;
    if (!isMoving) {
      const animFrames = pack.idleAnim?.[safeDir];
      if (animFrames && animFrames.length > 0) {
        return animFrames[Math.floor(idleTick) % animFrames.length];
      }
      return pack.idle[safeDir];
    }
    const frameIdx = Math.floor(walkTick) % 8;
    if (isRunning && pack.run?.[safeDir]?.[frameIdx]) {
      return pack.run[safeDir][frameIdx];
    }
    return pack.walk[safeDir][frameIdx];
  }
}

// ============================================================================
// CORPORATE CLIMB UI CARDS & STATUS METERS
// ============================================================================

export function drawCorporatePanel(ctx, x, y, w, h, variant = 'slate') {
  const xi = Math.round(x);
  const yi = Math.round(y);
  const wi = Math.round(w);
  const hi = Math.round(h);

  const palettes = {
    slate: {
      bg: 'rgba(19, 26, 38, 0.94)',
      border: '#3e516b',
      accent: '#e6b84c',
      inner: 'rgba(255, 255, 255, 0.05)',
    },
    light: {
      bg: 'rgba(243, 245, 249, 0.97)',
      border: '#2c3a4f',
      accent: '#2c7a7b',
      inner: 'rgba(44, 122, 123, 0.08)',
    },
    alert: {
      bg: 'rgba(28, 22, 32, 0.95)',
      border: '#8f303e',
      accent: '#e04848',
      inner: 'rgba(224, 72, 72, 0.08)',
    },
  };
  const p = palettes[variant] || palettes.slate;

  ctx.save();
  // Subtle drop shadow
  ctx.fillStyle = 'rgba(6, 10, 16, 0.42)';
  ctx.beginPath();
  ctx.roundRect(xi + 2, yi + 3, wi, hi, 5);
  ctx.fill();

  // Main card body
  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.roundRect(xi, yi, wi, hi, 5);
  ctx.fill();

  // Crisp 1px border
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();
}

export function drawStatusMeter(ctx, x, y, w, current, max, accent = 'auto') {
  const ratio = Math.max(0, Math.min(1, current / Math.max(1, max)));
  ctx.fillStyle = '#121822';
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = '#263245';
  ctx.fillRect(x + 1, y + 1, w - 2, 4);

  let barColor = accent;
  if (accent === 'auto') {
    barColor = '#2dd4bf';
    if (ratio <= 0.25) barColor = '#ef4444';
    else if (ratio <= 0.5) barColor = '#f59e0b';
  }

  const fillW = Math.round((w - 2) * ratio);
  if (fillW > 0) {
    ctx.fillStyle = barColor;
    ctx.fillRect(x + 1, y + 1, fillW, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + 1, y + 1, fillW, 1);
  }
}

export function drawMenuCursor(ctx, x, y, timeMs) {
  const pulse = Math.floor(timeMs / 240) % 2;
  const cx = Math.round(x + pulse);
  const cy = Math.round(y);
  ctx.fillStyle = '#e6b84c';
  ctx.beginPath();
  ctx.moveTo(cx + 3, cy);
  ctx.lineTo(cx + 6, cy + 3);
  ctx.lineTo(cx + 3, cy + 6);
  ctx.lineTo(cx, cy + 3);
  ctx.closePath();
  ctx.fill();
}

export function drawExclamationBubble(ctx, x, y) {
  const bx = Math.round(x - 8);
  const by = Math.round(y - 16);
  ctx.fillStyle = '#1c2430';
  ctx.fillRect(bx, by, 16, 15);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + 1, by + 1, 14, 13);
  ctx.fillStyle = '#d93838';
  ctx.fillRect(bx + 7, by + 3, 2, 6);
  ctx.fillRect(bx + 7, by + 10, 2, 2);
}

export function drawItemIcon(ctx, itemId, x, y) {
  const xi = Math.round(x);
  const yi = Math.round(y);
  ctx.save();
  if (itemId === 'stress_ball') {
    // Squishy coral-orange foam stress ball with highlight & smile
    ctx.fillStyle = '#141b24';
    ctx.beginPath();
    ctx.arc(xi + 6, yi + 6, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(xi + 6, yi + 6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(xi + 4.5, yi + 4.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141b24';
    ctx.fillRect(xi + 4, yi + 5, 1.2, 1.2);
    ctx.fillRect(xi + 7, yi + 5, 1.2, 1.2);
    ctx.fillRect(xi + 4.5, yi + 7.5, 3, 1);
  } else if (itemId === 'mini_espresso') {
    // White demitasse espresso cup + saucer + crema + steam
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(xi + 1, yi + 9, 10, 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(xi + 2, yi + 4, 7, 5);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(xi + 9.5, yi + 6.5, 1.6, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(xi + 3, yi + 4, 5, 1.5);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillRect(xi + 4, yi + 1, 1, 2);
    ctx.fillRect(xi + 7, yi + 0.5, 1, 2.2);
  } else if (itemId === 'free_seltzer') {
    // Silver sparkling-seltzer can with teal stripe
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(xi + 3, yi + 1, 6, 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(xi + 4, yi + 2, 2, 8);
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(xi + 3, yi + 5, 6, 2.5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(xi + 4, yi + 0.5, 4, 1);
  } else if (itemId === 'access_badge') {
    // RFID employee badge with red lanyard clip & photo square
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(xi + 4, yi, 4, 2);
    ctx.fillStyle = '#e6b84c';
    ctx.fillRect(xi + 5, yi + 2, 2, 1.5);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(xi + 2, yi + 3.5, 8, 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(xi + 2, yi + 3.5, 8, 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(xi + 3.5, yi + 6.5, 2.5, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(xi + 7, yi + 6.5, 2, 1);
    ctx.fillRect(xi + 7, yi + 8.5, 2, 1);
  }
  ctx.restore();
}

// ============================================================================
// SCENE 1: OMNISYNERGY HQ CORPORATE LOBBY (520 x 360)
// ============================================================================

export function buildLobbyBackdrop(worldW = 520, worldH = 360) {
  const { canvas, ctx } = makeCanvas(worldW, worldH);

  // 1. Foreshortened 3/4 Marble Corporate Tile Floor (22x14 tiles create low-angle depth)
  ctx.fillStyle = '#d4d9e2';
  ctx.fillRect(0, 0, worldW, worldH);
  const tileW = 22;
  const tileH = 14;
  for (let row = 0, ty = 48; ty < worldH; row++, ty += tileH) {
    for (let col = 0, tx = 0; tx < worldW; col++, tx += tileW) {
      const alt = (row + col) % 2 === 0;
      ctx.fillStyle = alt ? '#e2e6ee' : '#cfd5e0';
      ctx.fillRect(tx, ty, tileW, tileH);
      // Subtle specular top bevel & grout
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(tx + 1, ty + 1, tileW - 2, 1);
      ctx.fillStyle = 'rgba(110, 124, 148, 0.22)';
      ctx.fillRect(tx, ty, tileW, 1);
      ctx.fillRect(tx, ty, 1, tileH);
    }
  }

  // Soft daylight spill from front glass doors
  const sunGrad = ctx.createLinearGradient(260, 340, 260, 220);
  sunGrad.addColorStop(0, 'rgba(255, 248, 220, 0.28)');
  sunGrad.addColorStop(1, 'rgba(255, 248, 220, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(190, 220, 140, 120);

  // 2. Top Wall (3/4 architectural depth: crown molding, recessed panels, baseboard + floor AO)
  ctx.fillStyle = '#1b2433';
  ctx.fillRect(0, 0, worldW, 4); // crown molding
  ctx.fillStyle = '#28354a';
  ctx.fillRect(0, 4, worldW, 34); // main wall
  // Architectural wall pillars/panels
  for (let px = 16; px < worldW - 120; px += 64) {
    ctx.fillStyle = '#202b3d';
    ctx.fillRect(px, 6, 48, 30);
    ctx.fillStyle = '#2e3d54';
    ctx.fillRect(px + 2, 8, 44, 26);
  }
  // Baseboard trim + floor ambient occlusion shadow
  ctx.fillStyle = '#3b4c69';
  ctx.fillRect(0, 38, worldW, 9);
  ctx.fillStyle = '#141b26';
  ctx.fillRect(0, 47, worldW, 2);
  ctx.fillStyle = 'rgba(16, 22, 34, 0.18)';
  ctx.fillRect(8, 49, worldW - 16, 6);

  // Motivational posters on top wall with drop shadow
  const posters = [
    { x: 64 },
    { x: 140 },
    { x: 312 },
  ];
  for (const p of posters) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(p.x + 2, 14, 34, 22);
    ctx.fillStyle = '#141b26';
    ctx.fillRect(p.x, 12, 34, 22);
    ctx.fillStyle = '#f2ede0';
    ctx.fillRect(p.x + 2, 14, 30, 18);
    ctx.fillStyle = '#3b6ea5';
    ctx.fillRect(p.x + 4, 16, 26, 8);
    ctx.fillStyle = '#d93838';
    ctx.fillRect(p.x + 6, 26, 22, 2);
  }

  // 3. Top-Left Waiting Lounge Area Rug (with drop shadow & stitched border)
  ctx.fillStyle = 'rgba(16, 22, 34, 0.16)';
  ctx.fillRect(20, 62, 158, 134);
  ctx.fillStyle = '#1c2636';
  ctx.fillRect(20, 56, 156, 138);
  ctx.fillStyle = '#475b78';
  ctx.fillRect(22, 58, 152, 134);
  ctx.fillStyle = '#587091';
  ctx.fillRect(26, 62, 144, 126);
  ctx.fillStyle = '#6882a6';
  ctx.fillRect(30, 66, 136, 118);

  // 4. Center Runner Rug (from Double Glass Front Doors to Reception Desk)
  ctx.fillStyle = '#1c1419';
  ctx.fillRect(231, 161, 58, 175);
  ctx.fillStyle = '#7a2634';
  ctx.fillRect(232, 162, 56, 174);
  ctx.fillStyle = '#993243';
  ctx.fillRect(236, 164, 48, 170);
  ctx.fillStyle = '#d4a84f';
  ctx.fillRect(237, 164, 2, 170);
  ctx.fillRect(281, 164, 2, 170);

  // 5. Bottom-Right Espresso Bar Zone Raised Wood Deck (staggered planks + 3D front lip)
  ctx.fillStyle = 'rgba(16, 22, 34, 0.22)';
  ctx.fillRect(342, 206, 162, 130);
  ctx.fillStyle = '#1c1512';
  ctx.fillRect(343, 203, 160, 131);
  for (let row = 0, y = 204; y < 330; row++, y += 7) {
    ctx.fillStyle = row % 2 === 0 ? '#966b47' : '#855c3b';
    ctx.fillRect(344, y, 158, 6);
    ctx.fillStyle = '#69462b';
    ctx.fillRect(344, y + 6, 158, 1);
    const offset = (row % 2) * 24;
    for (let sx = 344 + offset; sx < 500; sx += 48) {
      ctx.fillRect(sx, y, 1, 6);
    }
  }
  // 3D front step edge of wood deck
  ctx.fillStyle = '#4a311e';
  ctx.fillRect(344, 329, 158, 4);
  // Rug under espresso armchairs
  ctx.fillStyle = '#24332d';
  ctx.fillRect(350, 260, 138, 66);
  ctx.fillStyle = '#3b5249';
  ctx.fillRect(352, 262, 134, 62);
  ctx.fillStyle = '#4b695d';
  ctx.fillRect(356, 266, 126, 54);

  // 6. Executive Elevator (Top-Right, recessed 3/4 metallic alcove)
  ctx.fillStyle = '#141923';
  ctx.fillRect(404, 6, 68, 43);
  ctx.fillStyle = '#495569';
  ctx.fillRect(406, 8, 64, 40);
  ctx.fillStyle = '#9aa6b8';
  ctx.fillRect(410, 12, 27, 36);
  ctx.fillRect(439, 12, 27, 36);
  ctx.fillStyle = '#bcc7d6';
  ctx.fillRect(412, 14, 10, 32);
  ctx.fillRect(441, 14, 10, 32);
  // Call button panel
  ctx.fillStyle = '#141921';
  ctx.fillRect(474, 24, 6, 12);
  ctx.fillStyle = '#e6b84c';
  ctx.fillRect(476, 27, 2, 2);
  // Elevator floor sign
  ctx.fillStyle = '#141921';
  ctx.fillRect(426, 2, 24, 8);
  ctx.fillStyle = '#e6b84c';
  ctx.fillRect(434, 4, 8, 4);

  // 7. Bottom Wall + Double Glass Front Doors
  ctx.fillStyle = '#1b2433';
  ctx.fillRect(0, 336, 224, 24);
  ctx.fillRect(296, 336, worldW - 296, 24);
  ctx.fillStyle = '#2c3a4f';
  ctx.fillRect(0, 338, 224, 6);
  ctx.fillRect(296, 338, worldW - 296, 6);
  // Glass front doors
  ctx.fillStyle = '#1c2536';
  ctx.fillRect(224, 334, 72, 26);
  ctx.fillStyle = '#8cc4e8';
  ctx.fillRect(228, 338, 30, 18);
  ctx.fillRect(262, 338, 30, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillRect(231, 340, 6, 14);
  ctx.fillRect(265, 340, 6, 14);
  // Door handles
  ctx.fillStyle = '#e6b84c';
  ctx.fillRect(254, 344, 2, 6);
  ctx.fillRect(264, 344, 2, 6);

  // Side walls with 3/4 bevel & floor AO
  ctx.fillStyle = '#18202e';
  ctx.fillRect(0, 48, 8, worldH - 48);
  ctx.fillRect(worldW - 8, 48, 8, worldH - 48);
  ctx.fillStyle = '#2d3b52';
  ctx.fillRect(8, 48, 2, worldH - 60);
  ctx.fillRect(worldW - 10, 48, 2, worldH - 60);
  ctx.fillStyle = 'rgba(16, 22, 34, 0.14)';
  ctx.fillRect(10, 48, 4, worldH - 62);
  ctx.fillRect(worldW - 14, 48, 4, worldH - 62);

  return canvas;
}

/**
 * Returns Y-sorted prop renderables for Scene 1 so Hero & NPCs walk cleanly
 * in front of or behind furniture, lamps, and potted plant canopies!
 */
export function drawProp(ctx, prop, state, timeMs) {
  const { id, x, y } = prop;

  switch (id) {
    case 'reception_desk': {
      // Detailed mahogany & brushed-steel corporate reception desk (x:196, y:120, w:128, h:42)
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(x + 2, y + 40, 124, 6);
      // Dark pixel outline
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x - 1, y + 5, 130, 37);
      // Mahogany front panel with vertical wood slats
      ctx.fillStyle = '#472c1e';
      ctx.fillRect(x, y + 13, 128, 28);
      ctx.fillStyle = '#5e3b28';
      ctx.fillRect(x + 2, y + 15, 124, 22);
      ctx.fillStyle = '#754b34';
      ctx.fillRect(x + 2, y + 15, 124, 3);
      for (let sx = x + 10; sx < x + 122; sx += 12) {
        ctx.fillStyle = '#472c1e';
        ctx.fillRect(sx, y + 18, 1, 18);
      }
      // Marble/steel countertop with bevel
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x - 3, y + 4, 134, 10);
      ctx.fillStyle = '#eef2f7';
      ctx.fillRect(x - 2, y + 5, 132, 3);
      ctx.fillStyle = '#cfd7e3';
      ctx.fillRect(x - 2, y + 8, 132, 3);
      ctx.fillStyle = '#9aa6b8';
      ctx.fillRect(x - 2, y + 11, 132, 2);
      // "OMNISYNERGY" Brass Sign Plate with gold trim
      ctx.fillStyle = '#141923';
      ctx.fillRect(x + 23, y + 19, 82, 16);
      ctx.fillStyle = '#c4963b';
      ctx.fillRect(x + 24, y + 20, 80, 14);
      ctx.fillStyle = '#1c2430';
      ctx.fillRect(x + 25, y + 21, 78, 12);
      ctx.fillStyle = '#f2c95c';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('OMNISYNERGY', x + 64, y + 30);
      // Dual Monitors (left & right) with dark outline & stand
      const glow = Math.floor(timeMs / 600) % 2 === 0 ? '#5cb3e8' : '#7ac7f5';
      for (const mx of [x + 12, x + 94]) {
        ctx.fillStyle = '#181e29';
        ctx.fillRect(mx, y - 8, 22, 14);
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(mx + 1, y - 7, 20, 12);
        ctx.fillStyle = glow;
        ctx.fillRect(mx + 2, y - 6, 18, 9);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(mx + 3, y - 5, 6, 2);
        ctx.fillStyle = '#181e29';
        ctx.fillRect(mx + 9, y + 6, 4, 3);
        ctx.fillRect(mx + 6, y + 8, 10, 2);
      }
      break;
    }

    case 'couch_top_back': {
      // Plush 2-seat corporate couch facing south (x:32, y:62, w:80, h:36)
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + 2, y + 34, 76, 6);
      // Outer dark pixel outline
      ctx.fillStyle = '#17202e';
      ctx.fillRect(x, y, 80, 35);
      // Backrest (top 15px)
      ctx.fillStyle = '#2b4566';
      ctx.fillRect(x + 1, y + 1, 78, 15);
      ctx.fillStyle = '#3d618f';
      ctx.fillRect(x + 4, y + 2, 72, 11);
      ctx.fillStyle = '#537eb5';
      ctx.fillRect(x + 6, y + 3, 68, 3); // top highlight
      // Backrest center seam
      ctx.fillStyle = '#263c59';
      ctx.fillRect(x + 39, y + 3, 2, 11);
      // Plush seat cushions
      ctx.fillStyle = '#35557d';
      ctx.fillRect(x + 7, y + 16, 66, 15);
      ctx.fillStyle = '#4e78ad';
      ctx.fillRect(x + 8, y + 16, 31, 13);
      ctx.fillRect(x + 41, y + 16, 31, 13);
      ctx.fillStyle = '#6893c9';
      ctx.fillRect(x + 10, y + 17, 27, 3);
      ctx.fillRect(x + 43, y + 17, 27, 3);
      // Front apron + wooden legs
      ctx.fillStyle = '#243a57';
      ctx.fillRect(x + 8, y + 29, 64, 5);
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(x + 4, y + 34, 5, 3);
      ctx.fillRect(x + 71, y + 34, 5, 3);
      break;
    }

    case 'couch_top_front': {
      // Side armrests only (flanks seated hero cleanly without cutting across shoes)
      ctx.fillStyle = '#17202e';
      ctx.fillRect(x, y + 8, 9, 27);
      ctx.fillRect(x + 71, y + 8, 9, 27);
      ctx.fillStyle = '#2b4566';
      ctx.fillRect(x + 1, y + 9, 7, 25);
      ctx.fillRect(x + 72, y + 9, 7, 25);
      ctx.fillStyle = '#4a72a6';
      ctx.fillRect(x + 2, y + 10, 5, 19);
      ctx.fillRect(x + 73, y + 10, 5, 19);
      break;
    }

    case 'couch_mid_back': {
      // Middle lounge couch facing north (x:32, y:150, w:80, h:36) — seat cushion layer
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(x + 2, y + 34, 76, 6);
      ctx.fillStyle = '#17202e';
      ctx.fillRect(x, y, 80, 22);
      ctx.fillStyle = '#35557d';
      ctx.fillRect(x + 7, y + 2, 66, 17);
      ctx.fillStyle = '#4e78ad';
      ctx.fillRect(x + 8, y + 3, 31, 14);
      ctx.fillRect(x + 41, y + 3, 31, 14);
      ctx.fillStyle = '#6893c9';
      ctx.fillRect(x + 10, y + 4, 27, 3);
      ctx.fillRect(x + 43, y + 4, 27, 3);
      break;
    }

    case 'couch_mid_front': {
      // Front backrest + side armrests (overlaps seated hero facing north)
      ctx.fillStyle = '#17202e';
      ctx.fillRect(x, y + 17, 80, 18);
      ctx.fillRect(x, y + 2, 9, 32);
      ctx.fillRect(x + 71, y + 2, 9, 32);
      // Backrest face
      ctx.fillStyle = '#2b4566';
      ctx.fillRect(x + 1, y + 18, 78, 16);
      ctx.fillStyle = '#3d618f';
      ctx.fillRect(x + 7, y + 19, 66, 12);
      ctx.fillStyle = '#537eb5';
      ctx.fillRect(x + 8, y + 19, 64, 3);
      // Armrest tops
      ctx.fillStyle = '#4a72a6';
      ctx.fillRect(x + 2, y + 4, 5, 24);
      ctx.fillRect(x + 73, y + 4, 5, 24);
      // Wooden legs
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(x + 4, y + 34, 5, 3);
      ctx.fillRect(x + 71, y + 34, 5, 3);
      break;
    }

    case 'coffee_table': {
      // Detailed wood & glass coffee table (x:44, y:114, w:56, h:24)
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 2, y + 22, 52, 5);
      ctx.fillStyle = '#1c1512';
      ctx.fillRect(x, y, 56, 23);
      ctx.fillStyle = '#5c3b24';
      ctx.fillRect(x + 1, y + 1, 54, 17);
      ctx.fillStyle = '#8a5b3b';
      ctx.fillRect(x + 2, y + 2, 52, 13);
      ctx.fillStyle = '#a36e49';
      ctx.fillRect(x + 3, y + 3, 50, 3);
      // Table front edge & legs
      ctx.fillStyle = '#472c1b';
      ctx.fillRect(x + 2, y + 17, 52, 4);
      ctx.fillStyle = '#331f12';
      ctx.fillRect(x + 3, y + 21, 5, 3);
      ctx.fillRect(x + 48, y + 21, 5, 3);
      // Magazines & coffee mug
      ctx.fillStyle = '#1c1512';
      ctx.fillRect(x + 8, y + 5, 14, 10);
      ctx.fillStyle = '#f5f2e9';
      ctx.fillRect(x + 9, y + 6, 12, 8);
      ctx.fillStyle = '#d93838';
      ctx.fillRect(x + 10, y + 7, 10, 2);
      ctx.fillStyle = '#1c1512';
      ctx.fillRect(x + 27, y + 6, 14, 9);
      ctx.fillStyle = '#4b86b4';
      ctx.fillRect(x + 28, y + 7, 12, 7);
      break;
    }

    case 'floor_lamp': {
      // Tall outlined floor lamp with warm shade canopy
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.beginPath();
      ctx.ellipse(x + 10, y + 34, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Base & brass pole
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 4, y + 30, 12, 6);
      ctx.fillStyle = '#3c4657';
      ctx.fillRect(x + 5, y + 31, 10, 4);
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 8, y + 6, 4, 25);
      ctx.fillStyle = '#d4ad4e';
      ctx.fillRect(x + 9, y + 6, 2, 24);
      // Lamp shade canopy
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 1, y - 8, 18, 15);
      ctx.fillStyle = '#e0c67e';
      ctx.fillRect(x + 2, y - 7, 16, 13);
      ctx.fillStyle = '#fff3cc';
      ctx.fillRect(x + 4, y - 5, 12, 9);
      ctx.fillStyle = 'rgba(255, 228, 145, 0.16)';
      ctx.beginPath();
      ctx.arc(x + 10, y, 18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'potted_plant': {
      // Detailed dark-outlined terracotta pot + layered ficus leaves
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.beginPath();
      ctx.ellipse(x + 12, y + 32, 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pot
      ctx.fillStyle = '#1c1817';
      ctx.fillRect(x + 4, y + 17, 16, 15);
      ctx.fillStyle = '#8f4730';
      ctx.fillRect(x + 5, y + 21, 14, 10);
      ctx.fillStyle = '#b55d40';
      ctx.fillRect(x + 4, y + 18, 16, 4);
      ctx.fillStyle = '#d17354';
      ctx.fillRect(x + 5, y + 19, 6, 2);
      // Trunk
      ctx.fillStyle = '#1c1817';
      ctx.fillRect(x + 10, y + 10, 4, 9);
      ctx.fillStyle = '#69442c';
      ctx.fillRect(x + 11, y + 10, 2, 8);
      // Leafy canopy with dark outline
      ctx.fillStyle = '#14261c';
      ctx.fillRect(x + 2, y - 5, 20, 17);
      ctx.fillRect(x + 4, y - 9, 16, 20);
      ctx.fillStyle = '#245c39';
      ctx.fillRect(x + 3, y - 4, 18, 15);
      ctx.fillStyle = '#348251';
      ctx.fillRect(x + 5, y - 8, 14, 14);
      ctx.fillStyle = '#52ad72';
      ctx.fillRect(x + 6, y - 6, 7, 7);
      ctx.fillRect(x + 12, y - 2, 5, 5);
      break;
    }

    case 'turnstiles': {
      // Security Turnstiles (x:368, y:92, w:124, h:20)
      const unlocked = Boolean(state.flags.hasBadge);
      const ledColor = unlocked ? '#38d96b' : '#e04242';
      // 3 turnstile pedestals
      for (const px of [x, x + 52, x + 104]) {
        ctx.fillStyle = '#2b3442';
        ctx.fillRect(px, y, 20, 20);
        ctx.fillStyle = '#8b99ab';
        ctx.fillRect(px + 2, y + 2, 16, 14);
        ctx.fillStyle = ledColor;
        ctx.fillRect(px + 8, y + 5, 4, 4);
      }
      // Glass/barrier arms (closed if locked, retracted if unlocked)
      if (!unlocked) {
        ctx.fillStyle = 'rgba(224, 66, 66, 0.55)';
        ctx.fillRect(x + 20, y + 7, 32, 5);
        ctx.fillRect(x + 72, y + 7, 32, 5);
      } else {
        ctx.fillStyle = 'rgba(56, 217, 107, 0.35)';
        ctx.fillRect(x + 20, y + 7, 6, 5);
        ctx.fillRect(x + 46, y + 7, 6, 5);
        ctx.fillRect(x + 72, y + 7, 6, 5);
        ctx.fillRect(x + 98, y + 7, 6, 5);
      }
      break;
    }

    case 'espresso_counter': {
      // Espresso bar counter (x:396, y:226, w:98, h:30)
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 2, y + 28, 94, 5);
      ctx.fillStyle = '#382419';
      ctx.fillRect(x, y + 8, 98, 22);
      ctx.fillStyle = '#573927';
      ctx.fillRect(x + 2, y + 10, 94, 16);
      // Marble counter top
      ctx.fillStyle = '#e8e4da';
      ctx.fillRect(x - 2, y + 4, 102, 7);
      // Chrome Espresso Machine
      ctx.fillStyle = '#727e8f';
      ctx.fillRect(x + 12, y - 10, 26, 16);
      ctx.fillStyle = '#b4c0d1';
      ctx.fillRect(x + 14, y - 8, 22, 8);
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(x + 18, y + 1, 14, 5);
      // Cups stack
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 48, y - 2, 6, 7);
      ctx.fillRect(x + 56, y, 6, 5);
      // Pastry case
      ctx.fillStyle = 'rgba(160, 210, 235, 0.55)';
      ctx.fillRect(x + 68, y - 6, 22, 11);
      ctx.fillStyle = '#d49a4c';
      ctx.fillRect(x + 71, y - 1, 6, 4);
      ctx.fillRect(x + 80, y - 1, 6, 4);
      break;
    }

    case 'armchair_l_back': {
      // Plush East-facing armchair (36x34) — backrest on left, cushion, top armrest
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(x + 2, y + 32, 32, 5);
      ctx.fillStyle = '#1c1416';
      ctx.fillRect(x, y, 36, 33);
      ctx.fillStyle = '#6e342d';
      ctx.fillRect(x + 1, y + 1, 34, 31);
      ctx.fillStyle = '#994c42';
      ctx.fillRect(x + 2, y + 2, 11, 26); // left backrest
      ctx.fillStyle = '#b85f54';
      ctx.fillRect(x + 3, y + 3, 8, 5); // backrest highlight
      ctx.fillRect(x + 13, y + 7, 20, 19); // seat cushion
      ctx.fillStyle = '#cf7468';
      ctx.fillRect(x + 14, y + 8, 17, 4); // cushion highlight
      ctx.fillStyle = '#5c2a24';
      ctx.fillRect(x + 2, y + 1, 32, 6); // top armrest
      ctx.fillStyle = '#823f37';
      ctx.fillRect(x + 3, y + 2, 30, 3);
      break;
    }

    case 'armchair_l_front': {
      // Front bottom armrest + wooden legs (overlaps seated hero's lower legs)
      ctx.fillStyle = '#1c1416';
      ctx.fillRect(x + 1, y + 25, 34, 8);
      ctx.fillStyle = '#5c2a24';
      ctx.fillRect(x + 2, y + 26, 32, 6);
      ctx.fillStyle = '#823f37';
      ctx.fillRect(x + 3, y + 26, 30, 3);
      ctx.fillStyle = '#472a18';
      ctx.fillRect(x + 3, y + 33, 4, 3);
      ctx.fillRect(x + 29, y + 33, 4, 3);
      break;
    }

    case 'armchair_r_back': {
      // Plush West-facing armchair (36x34) — backrest on right, cushion, top armrest
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(x + 2, y + 32, 32, 5);
      ctx.fillStyle = '#1c1416';
      ctx.fillRect(x, y, 36, 33);
      ctx.fillStyle = '#6e342d';
      ctx.fillRect(x + 1, y + 1, 34, 31);
      ctx.fillStyle = '#994c42';
      ctx.fillRect(x + 23, y + 2, 11, 26); // right backrest
      ctx.fillStyle = '#b85f54';
      ctx.fillRect(x + 25, y + 3, 8, 5);
      ctx.fillRect(x + 3, y + 7, 20, 19); // seat cushion
      ctx.fillStyle = '#cf7468';
      ctx.fillRect(x + 5, y + 8, 17, 4);
      ctx.fillStyle = '#5c2a24';
      ctx.fillRect(x + 2, y + 1, 32, 6); // top armrest
      ctx.fillStyle = '#823f37';
      ctx.fillRect(x + 3, y + 2, 30, 3);
      break;
    }

    case 'armchair_r_front': {
      // Front bottom armrest + wooden legs
      ctx.fillStyle = '#1c1416';
      ctx.fillRect(x + 1, y + 25, 34, 8);
      ctx.fillStyle = '#5c2a24';
      ctx.fillRect(x + 2, y + 26, 32, 6);
      ctx.fillStyle = '#823f37';
      ctx.fillRect(x + 3, y + 26, 30, 3);
      ctx.fillStyle = '#472a18';
      ctx.fillRect(x + 3, y + 33, 4, 3);
      ctx.fillRect(x + 29, y + 33, 4, 3);
      break;
    }

    case 'bistro_table': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(x + 13, y + 23, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 10, y + 10, 6, 13);
      ctx.fillStyle = '#3d4759';
      ctx.fillRect(x + 11, y + 10, 4, 12);
      ctx.fillStyle = '#181e29';
      ctx.beginPath();
      ctx.ellipse(x + 13, y + 8, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8e2d5';
      ctx.beginPath();
      ctx.ellipse(x + 13, y + 8, 12.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Espresso cup & saucer on table
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 10, y + 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 11, y + 4, 4, 4);
      break;
    }

    case 'water_cooler': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 1, y + 30, 20, 5);
      // Body outline
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 1, y + 6, 20, 25);
      ctx.fillStyle = '#cfd6e0';
      ctx.fillRect(x + 2, y + 7, 18, 23);
      ctx.fillStyle = '#eef2f7';
      ctx.fillRect(x + 3, y + 8, 6, 21);
      // Spigots
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(x + 6, y + 14, 3, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 13, y + 14, 3, 3);
      // Water jug
      ctx.fillStyle = '#181e29';
      ctx.fillRect(x + 3, y - 10, 16, 17);
      ctx.fillStyle = '#5faee3';
      ctx.fillRect(x + 4, y - 9, 14, 15);
      ctx.fillStyle = '#99d3f7';
      ctx.fillRect(x + 5, y - 8, 5, 13);
      break;
    }
  }
}
