// gameData.js — Items, jargon moves, promotion ladder, Scene 1 colliders, props, NPCs & dialogues.

export const WORLD_WIDTH = 520;
export const WORLD_HEIGHT = 360;

export const PROMOTION_RANKS = [
  { level: 1, title: 'Dreg', salary: '$0/hr (Unpaid)', xpNeeded: 0 },
  { level: 2, title: 'Day-1 Intern', salary: '$14/hr + Exposure', xpNeeded: 40 },
  { level: 3, title: 'Junior Associate', salary: '$48k + Free Seltzer', xpNeeded: 160 },
  { level: 4, title: 'Associate', salary: '$58k + Branded Backpack', xpNeeded: 310 },
  { level: 5, title: 'Senior Associate', salary: '$72k + Standing Desk', xpNeeded: 430 },
  { level: 6, title: 'Synergy Coordinator', salary: '$86k + Custom Slack Emoji', xpNeeded: 560 },
  { level: 7, title: 'Analyst', salary: '$96k + Excel Macro Pack', xpNeeded: 700 },
  { level: 8, title: 'Senior Analyst', salary: '$112k + Dual Ultrawides', xpNeeded: 850 },
  { level: 9, title: 'Middle Manager', salary: '$130k + Private Locker', xpNeeded: 1010 },
  { level: 10, title: 'Senior Manager', salary: '$148k + Reserved Parking', xpNeeded: 1180 },
  { level: 11, title: 'Director of Optics', salary: '$165k + Glass-Wall Office', xpNeeded: 1370 },
  { level: 12, title: 'VP of Buzzwords', salary: '$225k + Corporate Amex', xpNeeded: 1580 },
  { level: 13, title: 'SVP of Strategy', salary: '$340k + Company Car', xpNeeded: 1810 },
  { level: 14, title: 'CEO', salary: '$14.2M + Golden Parachute', xpNeeded: 2070 },
];

export const ITEMS = {
  access_badge: {
    id: 'access_badge',
    name: 'ACCESS BADGE',
    type: 'key',
    heal: 0,
    desc: 'OmniSynergy RFID badge. Unlocks lobby security turnstiles.',
  },
  stress_ball: {
    id: 'stress_ball',
    name: 'STRESS BALL',
    type: 'consumable',
    heal: 12,
    desc: 'Squishy foam cube. Restores +12 Sanity.',
  },
  mini_espresso: {
    id: 'mini_espresso',
    name: 'MINI ESPRESSO',
    type: 'consumable',
    heal: 18,
    desc: 'Double-shot Synergy Roast. Restores +18 Sanity.',
  },
  free_seltzer: {
    id: 'free_seltzer',
    name: 'FREE SELTZER',
    type: 'consumable',
    heal: 16,
    desc: 'Crisp breakroom sparkling water. Restores +16 Sanity.',
  },
};

export const HERO_MOVES = [
  {
    id: 'last_email',
    name: 'LAST EMAIL',
    ppMax: 15,
    power: 16,
    accuracy: 0.96,
    effect: 'damage',
    quip: '{HERO} forwards the thread: "Per my last email..."',
  },
  {
    id: 'file_ticket',
    name: 'FILE TICKET',
    ppMax: 12,
    power: 12,
    accuracy: 0.95,
    effect: 'debuff_def',
    quip: '{HERO} opens a P1 Jira ticket! {ENEMY}\'s composure drops!',
  },
  {
    id: 'take_offline',
    name: 'TAKE OFFLINE',
    ppMax: 8,
    power: 22,
    accuracy: 0.85,
    effect: 'damage',
    quip: '{HERO} suggests: "Let\'s take this offline!" Critical deflection!',
  },
  {
    id: 'circle_back',
    name: 'CIRCLE BACK',
    ppMax: 10,
    power: 10,
    heal: 8,
    accuracy: 0.95,
    effect: 'drain',
    quip: '{HERO} smiles: "Let\'s circle back in Q4!" (+8 Sanity)',
  },
];

export const ENEMY_BRENDA = {
  id: 'brenda',
  name: 'HR BRENDA',
  shortName: 'HR Brenda',
  title: 'People & Compliance Lead',
  introBanner: 'MANDATORY HR REVIEW',
  promotesFloor: true,
  canEscape: false,
  policyAction: {
    buttonLabel: 'POLICY',
    title: 'HANDBOOK SEC. 4B',
    desc: '+6 Sanity  ·  -35% dmg next hit',
    useMessage: '{HERO} cites Handbook Sec. 4B! (+6 Sanity, braces vs HR jargon!)',
  },
  maxHp: 68,
  xpReward: 55,
  moves: [
    {
      name: 'SYNERGY AUDIT',
      power: 11,
      accuracy: 0.92,
      quip: 'HR Brenda runs a surprise SYNERGY AUDIT!',
    },
    {
      name: 'UNPAID OVERTIME',
      power: 14,
      accuracy: 0.86,
      quip: 'HR Brenda schedules a 6:45 PM "optional" sync!',
    },
    {
      name: 'CULTURE FIT',
      power: 9,
      accuracy: 0.96,
      quip: 'HR Brenda questions your "culture fit"!',
    },
    {
      name: 'PIP WARNING',
      power: 16,
      accuracy: 0.78,
      quip: 'HR Brenda brandishes a Performance Improvement Plan!',
    },
  ],
};

export const ENEMY_GARY = {
  id: 'gary',
  name: 'IT GARY',
  shortName: 'IT Gary',
  title: 'IT Helpdesk Gatekeeper',
  introBanner: 'IT TICKET ESCALATION',
  canEscape: true,
  policyAction: {
    buttonLabel: 'PROTOCOL',
    title: 'SLA BYPASS SEC. 9',
    desc: '+6 Sanity  ·  -35% dmg next hit',
    useMessage: '{HERO} escalates SLA Sec. 9! (+6 Sanity, braces vs IT jargon!)',
  },
  maxHp: 64,
  xpReward: 45,
  moves: [
    {
      name: 'TICKET CLOSED',
      power: 12,
      accuracy: 0.92,
      quip: 'Gary marks your urgent issue "Won\'t Fix"!',
    },
    {
      name: 'REBOOT LOOP',
      power: 14,
      accuracy: 0.88,
      quip: 'Gary asks: "Have you tried turning it off and on again?"',
    },
    {
      name: 'MFA PROMPT',
      power: 11,
      accuracy: 0.95,
      quip: 'Gary triggers 6 consecutive 2FA push notifications!',
    },
    {
      name: 'ETHERNET WHIP',
      power: 16,
      accuracy: 0.8,
      quip: 'Gary snaps a coiled Cat6 cable across the aisle!',
    },
  ],
};

export const ENEMY_TOBY = {
  id: 'toby',
  name: 'GROWTH TOBY',
  shortName: 'Toby',
  title: 'Associate Growth Hacker',
  introBanner: 'UNSOLICITED PITCH',
  canEscape: true,
  policyAction: {
    buttonLabel: 'OPT OUT',
    title: 'UNSUBSCRIBE LINK',
    desc: '+6 Sanity  ·  -35% dmg next hit',
    useMessage: '{HERO} hits Unsubscribe! (+6 Sanity, braces vs growth hype!)',
  },
  maxHp: 70,
  xpReward: 45,
  moves: [
    {
      name: 'REPLY-ALL',
      power: 13,
      accuracy: 0.92,
      quip: 'Toby hits Reply-All to 4,200 employees with "Following up!"',
    },
    {
      name: 'CIRCLE BACK',
      power: 15,
      accuracy: 0.87,
      quip: 'Toby wants to "circle back and double-click on that!"',
    },
    {
      name: 'ORANGE MUG FLEX',
      power: 12,
      accuracy: 0.94,
      quip: 'Toby brags about his 4 AM cold-plunge routine!',
    },
    {
      name: 'GROWTH HACK',
      power: 17,
      accuracy: 0.78,
      quip: 'Toby pitches an unsolicited "viral LinkedIn funnel"!',
    },
  ],
};

export const ENEMY_CHAD = {
  id: 'chad',
  name: 'MANAGER CHAD',
  shortName: 'Chad',
  title: 'Agile Scrum Master',
  introBanner: 'MANDATORY SPRINT REVIEW',
  promotesFloor: true,
  canEscape: true,
  policyAction: {
    buttonLabel: 'CHARTER',
    title: 'AGILE CHARTER 2.1',
    desc: '+6 Sanity  ·  -35% dmg next hit',
    useMessage: '{HERO} invokes Agile Charter 2.1! (+6 Sanity, braces vs buzzwords!)',
  },
  maxHp: 84,
  xpReward: 75,
  moves: [
    {
      name: 'STANDUP AMBUSH',
      power: 14,
      accuracy: 0.92,
      quip: 'Chad drags you into a 45-minute "quick" standup!',
    },
    {
      name: 'SCOPE CREEP',
      power: 16,
      accuracy: 0.88,
      quip: 'Chad adds 12 "tiny" tickets mid-sprint!',
    },
    {
      name: 'PING AT 11PM',
      power: 13,
      accuracy: 0.95,
      quip: 'Chad sends "u up?" on Slack at 11:42 PM!',
    },
    {
      name: 'AGILE PIVOT',
      power: 20,
      accuracy: 0.76,
      quip: 'Chad pivots the entire Q3 roadmap on a whiteboard!',
    },
  ],
};

// Optional Dog Shelter Donations (100% optional, opens external charity site in Safari, zero in-game perks)
export const CHARITY_CONFIG = {
  charities: [
    {
      id: 'best_friends',
      name: 'BEST FRIENDS ANIMAL SOCIETY',
      url: 'https://bestfriends.org/donate',
    },
    {
      id: 'aspca',
      name: 'ASPCA',
      url: 'https://secure.aspca.org/donate/donate',
    },
  ],
};

export const APP_RELEASE_CONFIG = {
  version: '1.0',
  currentFinalBossId: 'chad',
  versionUrl: 'https://thedeepkrish.github.io/corporate-climb-site/version.json',
  whatsNewTitle: 'CORPORATE MEMO · V1.0',
  whatsNewMessage: 'Welcome! Climb from Dreg to Junior Associate across Floors 1–3. More floors coming soon!',
};

export const ACHIEVEMENTS = [
  { id: 'badge_checked_in', gkId: 'cc_ach_clocked_in', title: 'Clocked In', desc: 'Collected your RFID Access Badge at 1F Reception.' },
  { id: 'day1_survivor', gkId: 'cc_ach_day1_survivor', title: 'Day-1 Survivor', desc: 'Passed HR Brenda\'s Orientation Compliance Check.' },
  { id: 'overachiever', gkId: 'cc_ach_overachiever', title: 'Overachiever', desc: 'Reached MAX floor XP (+ATK bonus) before a floor boss.' },
  { id: 'dumpster_diver', gkId: 'cc_ach_dumpster_diver', title: 'Dumpster Diver', desc: 'Rescued the Stress Ball from the Breakroom trash.' },
  { id: 'prod_saboteur', gkId: 'cc_ach_prod_saboteur', title: 'Prod Saboteur', desc: 'Unplugged the Prod Server Rack to rattle IT Gary.' },
  { id: 'ticket_closed', gkId: 'cc_ach_ticket_closed', title: 'Ticket Closed', desc: 'Cleared IT Gary in the 3F Cubicle Bullpen.' },
  { id: 'inbox_zero', gkId: 'cc_ach_inbox_zero', title: 'Inbox Zero', desc: 'Deflected optional boss Growth Toby in the Bullpen maze.' },
  { id: 'junior_associate', gkId: 'cc_ach_junior_assoc', title: 'Junior Associate', desc: 'Defeated Manager Chad and completed Act I (Floors 1–3).' },
];

// Scene 1: 1F Lobby Solid Colliders (12x12 room)
export const LOBBY_COLLIDERS = [
  // Center Atrium Reception Desk (full overhanging marble countertop footprint)
  { gx: 6.22, gy: 6.34, gw: 4.35, gd: 1.4 },

  // Top-Left Waiting Lounge (inside spacious blue woven rug gx:0.85..5.05, gy:4.5..11.2)
  { gx: 1.8, gy: 4.85, gw: 3.0, gd: 1.4 }, // top couch (full visual footprint)
  { gx: 2.15, gy: 7.0, gw: 2.2, gd: 0.85 }, // coffee table
  { gx: 1.8, gy: 8.9, gw: 3.0, gd: 1.4 }, // mid couch (full visual footprint + backrest)
  { gx: 1.0, gy: 4.85, gw: 0.6, gd: 0.6 }, // floor lamp
  { gx: 0.6, gy: 1.2, gw: 0.7, gd: 0.7 }, // plant top corner
  { gx: 0.6, gy: 11.6, gw: 0.7, gd: 0.7 }, // plant left lounge

  // West Wing Water Cooler
  { gx: 2.0, gy: 13.0, gw: 0.65, gd: 0.65 },

  // Bottom-Right Oak Wood Deck: Espresso Bar & Green Rug Armchairs (all inside gx:10.7..15.85, gy:4.8..13.2)
  { gx: 11.6, gy: 5.6, gw: 3.1, gd: 1.0 }, // espresso counter
  { gx: 11.75, gy: 8.3, gw: 1.05, gd: 1.0 }, // left armchair
  { gx: 13.85, gy: 8.3, gw: 1.05, gd: 1.0 }, // right armchair
  { gx: 12.95, gy: 8.55, gw: 0.8, gd: 0.8 }, // bistro table
  { gx: 13.8, gy: 12.0, gw: 0.7, gd: 0.7 }, // plant bottom-right
  { gx: 14.6, gy: 1.2, gw: 0.7, gd: 0.7 }, // plant top-right

  // Top-Right Security Turnstiles & Full-Width Frosted Glass Barriers (seals entire 0..16 width)
  { gx: 0.2, gy: 2.4, gw: 6.2, gd: 0.8 }, // left glass barrier sealing side
  { gx: 6.4, gy: 2.4, gw: 0.5, gd: 0.8 },
  { gx: 8.0, gy: 2.4, gw: 0.5, gd: 0.8 },
  { gx: 9.6, gy: 2.4, gw: 0.5, gd: 0.8 },
  { gx: 9.95, gy: 2.4, gw: 5.85, gd: 0.8 }, // right glass barrier sealing side
];

// Conditional colliders when turnstile is locked (removed once hasBadge = true)
export const TURNSTILE_GATE_COLLIDERS = [
  { gx: 1.5, gy: 1.7, gw: 2.4, gd: 1.0 },
];

// Depth-sorted static/interactive isometric props with exact (gx, gy, gw, gd) footprints
export const LOBBY_PROPS = [
  { id: 'reception_desk', gx: 6.3, gy: 6.4, gw: 4.2, gd: 1.3 },
  { id: 'couch_top_back', gx: 1.8, gy: 4.85, gw: 3.0, gd: 0.45 },
  { id: 'couch_top_front', gx: 1.8, gy: 4.85, gw: 0.38, gd: 1.12, sortGx: 4.42, sortGy: 5.1 },
  { id: 'coffee_table', gx: 2.15, gy: 7.0, gw: 2.2, gd: 0.85 },
  { id: 'couch_mid_back', gx: 1.8, gy: 8.9, gw: 3.0, gd: 0.25, sortGy: 8.35 },
  { id: 'couch_mid_front', gx: 1.8, gy: 8.9, gw: 3.0, gd: 0.5, sortGy: 9.75 },
  { id: 'floor_lamp', gx: 1.0, gy: 4.85, gw: 0.6, gd: 0.6 },
  { id: 'potted_plant', gx: 0.6, gy: 1.2, gw: 0.7, gd: 0.7 },
  { id: 'potted_plant', gx: 0.6, gy: 11.6, gw: 0.7, gd: 0.7 },
  { id: 'potted_plant', gx: 14.6, gy: 1.2, gw: 0.7, gd: 0.7 },
  { id: 'water_cooler', gx: 2.0, gy: 13.0, gw: 0.65, gd: 0.65 },
  { id: 'turnstiles', gx: 6.4, gy: 2.45, gw: 15.5, gd: 0.6, sortGx: 0.25 },
  { id: 'espresso_counter', gx: 11.6, gy: 5.6, gw: 3.1, gd: 1.0 },
  { id: 'armchair_l_back', gx: 11.75, gy: 8.3, gw: 0.4, gd: 1.0 },
  { id: 'armchair_l_front', gx: 11.75, gy: 8.3, gw: 1.05, gd: 0.25, sortGy: 9.05 },
  { id: 'bistro_table', gx: 12.95, gy: 8.55, gw: 0.8, gd: 0.8 },
  { id: 'armchair_r_back', gx: 13.85, gy: 8.3, gw: 0.15, gd: 1.0 },
  { id: 'armchair_r_front', gx: 13.85, gy: 8.3, gw: 0.4, gd: 1.0, sortGx: 14.55, sortGy: 8.3 },
  { id: 'potted_plant', gx: 13.8, gy: 12.0, gw: 0.7, gd: 0.7 },
  { id: 'front_glass_doors', gx: 6.6, gy: 15.7, gw: 2.8, gd: 0.3 },
];

// Lobby NPCs (isometric grid coordinates)
export const INITIAL_NPCS = [
  {
    id: 'clara',
    name: 'Clara',
    role: 'Front Desk Lead',
    spriteId: 'clara',
    gx: 5.3,
    gy: 1.0,
    dir: 'SW',
    solid: false,
  },
  {
    id: 'maya',
    name: 'Maya',
    role: 'Product Designer',
    spriteId: 'maya',
    gx: 4.5,
    gy: 4.8,
    dir: 'SW',
    solid: true,
    roam: { minGx: 4.0, maxGx: 5.2, minGy: 4.2, maxGy: 5.5 },
  },
  {
    id: 'sam',
    name: 'Sam',
    role: 'Junior Dev',
    spriteId: 'sam',
    gx: 3.5,
    gy: 9.2,
    dir: 'NW',
    solid: true,
    roam: { minGx: 2.8, maxGx: 4.5, minGy: 8.5, maxGy: 9.8 },
  },
  {
    id: 'alex',
    name: 'Alex',
    role: 'Barista',
    spriteId: 'alex',
    gx: 8.6,
    gy: 4.1,
    dir: 'SW',
    solid: false,
  },
  {
    id: 'pat',
    name: 'Pat',
    role: 'Senior Consultant',
    spriteId: 'pat',
    gx: 9.2,
    gy: 8.5,
    dir: 'SW',
    solid: true,
    roam: { minGx: 8.5, maxGx: 9.8, minGy: 7.8, maxGy: 9.5 },
  },
];

// Scene 2: 2F Orientation Room data (8x7 room at 48x24 tiles)
export const ORIENTATION_COLLIDERS = [
  { gx: 2.2, gy: 2.5, gw: 3.2, gd: 1.6 }, // conference table
  { gx: 0.5, gy: 0.5, gw: 0.7, gd: 0.7 }, // plant
  { gx: 6.8, gy: 0.5, gw: 0.7, gd: 0.7 }, // plant
];

export const ORIENTATION_PROPS = [
  { id: 'conference_table', gx: 2.2, gy: 2.5, gw: 3.2, gd: 1.6 },
  { id: 'potted_plant', gx: 0.5, gy: 0.5, gw: 0.7, gd: 0.7 },
  { id: 'potted_plant', gx: 6.8, gy: 0.5, gw: 0.7, gd: 0.7 },
];

export const ORIENTATION_BRENDA = {
  id: 'brenda',
  name: 'HR Brenda',
  role: 'HR Lead',
  spriteId: 'brenda',
  gx: 1.6,
  gy: 1.2,
  dir: 'SW',
  solid: true,
  roam: { minGx: 1.2, maxGx: 2.0, minGy: 0.9, maxGy: 1.5 },
};

// Non-NPC interactable zones (isometric grid coordinates)
export const INTERACTABLES = [
  {
    id: 'reception_checkin',
    gx: 4.9,
    gy: 2.5,
    gw: 2.4,
    gd: 1.4,
    type: 'reception',
  },
  {
    id: 'espresso_serve',
    gx: 8.2,
    gy: 5.2,
    gw: 1.8,
    gd: 1.2,
    type: 'espresso',
  },
  {
    id: 'lobby_fern',
    gx: 0.7,
    gy: 7.0,
    gw: 1.0,
    gd: 1.0,
    type: 'inspect',
    speaker: 'LOBBY FERN',
    lines: [
      'A thriving potted fern. It survived three rounds of layoffs by quietly looking busy in the corner.',
    ],
  },
  {
    id: 'water_cooler',
    gx: 0.0,
    gy: 2.6,
    gw: 1.1,
    gd: 1.1,
    type: 'inspect',
    speaker: 'WATER COOLER',
    lines: [
      'Ice-cold corporate hydration. Filtered through three layers of bureaucracy.',
      'A sticky note reads: "Gossip quota: 2 rumors per refill."',
    ],
  },
  {
    id: 'lobby_chart_poster',
    gx: 0.0,
    gy: 4.0,
    gw: 1.1,
    gd: 1.3,
    type: 'inspect',
    speaker: 'GROWTH CHART POSTER',
    lines: [
      'A chart boasting: "Record Q3 Morale! Free Pizza Friday (strictly 1 slice per employee)."',
      'Someone drew a tiny tear next to the upward arrow.',
    ],
  },
  {
    id: 'coffee_table_magazines',
    gx: 2.2,
    gy: 6.1,
    gw: 1.6,
    gd: 1.2,
    type: 'inspect',
    speaker: 'LOBBY MAGAZINES',
    lines: [
      '"Forbes 30 Under 30 (Who Inherited Everything)" and "Synergy Quarterly" from 2019.',
      'Someone dog-eared the article: "Why Ping-Pong Tables Replace Cost-of-Living Raises."',
    ],
  },
  {
    id: 'lobby_window',
    gx: 0.0,
    gy: 7.9,
    gw: 1.0,
    gd: 1.8,
    type: 'inspect',
    speaker: 'LOBBY WINDOW',
    lines: [
      'Floor-to-ceiling glass overlooking three identical glass office towers.',
      'You can almost see the middle managers from rival firms waving back.',
    ],
  },
  {
    id: 'lobby_success_poster',
    gx: 0.6,
    gy: 0.0,
    gw: 1.5,
    gd: 1.0,
    type: 'inspect',
    speaker: 'SUCCESS POSTER',
    lines: [
      '"SUCCESS: Climb every mountain. Overtime is measured in passion, not hours."',
      'The sunrise looks suspiciously like a stock photo watermark.',
    ],
  },
  {
    id: 'lobby_corner_fern',
    gx: 11.0,
    gy: 0.0,
    gw: 1.0,
    gd: 1.0,
    type: 'inspect',
    speaker: 'EXECUTIVE FERN',
    lines: [
      'A VIP fern behind the security glass. Its badge clearance is higher than yours.',
    ],
  },
  {
    id: 'lobby_side_table',
    gx: 10.5,
    gy: 9.3,
    gw: 1.4,
    gd: 1.2,
    type: 'inspect',
    speaker: 'LOUNGE SIDE TABLE',
    lines: [
      'A minimalist wooden side table holding zero coasters and three invisible expectations.',
    ],
  },
  {
    id: 'front_doors',
    gx: 5.0,
    gy: 11.0,
    gw: 2.2,
    gd: 1.0,
    type: 'inspect',
    speaker: 'GLASS DOORS',
    lines: [
      'Leaving already? You haven\'t even survived Day 1 Orientation!',
    ],
  },
  {
    id: 'turnstile_check',
    gx: 1.5,
    gy: 1.8,
    gw: 2.4,
    gd: 1.3,
    type: 'turnstile',
  },
  {
    id: 'elevator_button',
    gx: 3.6,
    gy: 0.0,
    gw: 1.5,
    gd: 0.9,
    type: 'elevator',
  },
];

// Scene 3: Floor 3 Multi-Room Layout (Breakroom -> IT & Cubicle Bullpen -> Mailroom / War Room)
// Built from room-pack marching-squares kits at 48x24 isometric tiles.
export const F3_ROOMS = {
  LOBBY: {
    npcs: [
      {
        "id": "clara",
        "name": "Clara",
        "role": "Front Desk Lead",
        "spriteId": "clara",
        "gx": 6,
        "gy": 1.75,
        "dir": "SW",
        "solid": false
      },
      {
        "id": "devon",
        "name": "Devon",
        "role": "Security & Badges",
        "spriteId": "devon",
        "gx": 3.05,
        "gy": -0.1,
        "dir": "SW",
        "solid": false
      },
      {
        "id": "maya",
        "name": "Maya",
        "role": "Product Designer",
        "spriteId": "maya",
        "gx": 4.65,
        "gy": 3.6,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 4,
          "maxGx": 5.2,
          "minGy": 4.2,
          "maxGy": 5.5
        }
      },
      {
        "id": "sam",
        "name": "Sam",
        "role": "Junior Dev",
        "spriteId": "sam",
        "gx": 3.5,
        "gy": 9.2,
        "dir": "NW",
        "solid": true,
        "roam": {
          "minGx": 2.8,
          "maxGx": 4.5,
          "minGy": 8.5,
          "maxGy": 9.8
        }
      },
      {
        "id": "alex",
        "name": "Alex",
        "role": "Barista",
        "spriteId": "alex",
        "gx": 9.65,
        "gy": 4.7,
        "dir": "SW",
        "solid": false
      },
      {
        "id": "pat",
        "name": "Pat",
        "role": "Senior Consultant",
        "spriteId": "pat",
        "gx": 9.9,
        "gy": 7.65,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 8.5,
          "maxGx": 9.8,
          "minGy": 7.8,
          "maxGy": 9.5
        }
      }
    ],
    minGx: -0.5,
    minGy: -0.5,
    id: 'LOBBY',
    label: '1F: LOBBY',
    cols: 12,
    rows: 12,
    colliders: [
      {
        "gx": -0.5,
        "gy": 2.7,
        "gw": 0.7,
        "gd": 0.7
      },
      {
        "gx": -0.75,
        "gy": 1.5,
        "gw": 2.05,
        "gd": 0.5
      },
      {
        "gx": 3.8,
        "gy": 1.65,
        "gw": 8.3,
        "gd": 0.5
      },
      {
        "gx": 11.25,
        "gy": -0.75,
        "gw": 0.8,
        "gd": 0.8
      },
      {
        "gx": 0.8,
        "gy": 7.05,
        "gw": 0.5,
        "gd": 0.65
      },
      {
        "gx": 2.35,
        "gy": 5.25,
        "gw": 0.65,
        "gd": 1.55
      },
      {
        "gx": 0.6,
        "gy": 4.75,
        "gw": 0.7,
        "gd": 1.9
      },
      {
        "gx": 4.05,
        "gy": 4.95,
        "gw": 1.05,
        "gd": 2.15
      },
      {
        "gx": 8.95,
        "gy": 3.8,
        "gw": 2.15,
        "gd": 0.55
      },
      {
        "gx": 9.2,
        "gy": 5.05,
        "gw": 1.9,
        "gd": 0.7
      },
      {
        "gx": 11,
        "gy": 8.15,
        "gw": 1.1,
        "gd": 2.7
      },
      {
        "gx": 4.5,
        "gy": 1.7,
        "gw": 2.45,
        "gd": 0.85
      },
      {
        "gx": 8.75,
        "gy": 7.9,
        "gw": 0.7,
        "gd": 2.55
      },
      {
        "gx": 10.75,
        "gy": 4,
        "gw": 0.5,
        "gd": 1.05
      },
      {
        "gx": 11.9,
        "gy": -1,
        "gw": 1.05,
        "gd": 14.2
      },
      {
        "gx": -0.95,
        "gy": 11.85,
        "gw": 12.95,
        "gd": 1.2
      },
      {
        "gx": -0.65,
        "gy": -0.55,
        "gw": 0.95,
        "gd": 1.4
      },
      {
        "gx": 1.15,
        "gy": 1.35,
        "gw": 0.35,
        "gd": 1.05
      },
      {
        "gx": 2.4,
        "gy": 1.45,
        "gw": 0.2,
        "gd": 1.15
      },
      {
        "gx": 3.35,
        "gy": 1.25,
        "gw": 0.4,
        "gd": 1.25
      }
    ],
    doors: [],
    interactables: [
      {
        "id": "reception_checkin",
        "gx": 4.9,
        "gy": 2.5,
        "gw": 2.4,
        "gd": 1.4,
        "type": "reception"
      },
      {
        "id": "espresso_serve",
        "gx": 8.15,
        "gy": 2.9,
        "gw": 3.05,
        "gd": 3.25,
        "type": "espresso"
      },
      {
        "id": "lobby_fern",
        "gx": 0.7,
        "gy": 7,
        "gw": 1,
        "gd": 1,
        "type": "inspect",
        "speaker": "LOBBY FERN",
        "lines": [
          "A thriving potted fern. It survived three rounds of layoffs by quietly looking busy in the corner."
        ]
      },
      {
        "id": "water_cooler",
        "gx": -0.4,
        "gy": 2.55,
        "gw": 1.1,
        "gd": 1.1,
        "type": "inspect",
        "speaker": "WATER COOLER",
        "lines": [
          "Ice-cold corporate hydration. Filtered through three layers of bureaucracy.",
          "A sticky note reads: \"Gossip quota: 2 rumors per refill.\""
        ]
      },
      {
        "id": "lobby_chart_poster",
        "gx": -0.5,
        "gy": 4.25,
        "gw": 1.1,
        "gd": 2.1,
        "type": "inspect",
        "speaker": "GROWTH CHART POSTER",
        "lines": [
          "A chart boasting: \"Record Q3 Morale! Free Pizza Friday (strictly 1 slice per employee).\"",
          "Someone drew a tiny tear next to the upward arrow."
        ]
      },
      {
        "id": "coffee_table_magazines",
        "gx": 1.55,
        "gy": 4.5,
        "gw": 1.9,
        "gd": 2.6,
        "type": "inspect",
        "speaker": "LOBBY MAGAZINES",
        "lines": [
          "\"Forbes 30 Under 30 (Who Inherited Everything)\" and \"Synergy Quarterly\" from 2019.",
          "Someone dog-eared the article: \"Why Ping-Pong Tables Replace Cost-of-Living Raises.\""
        ]
      },
      {
        "id": "lobby_window",
        "gx": -0.5,
        "gy": 8.7,
        "gw": 0.75,
        "gd": 3,
        "type": "inspect",
        "speaker": "LOBBY WINDOW",
        "lines": [
          "Floor-to-ceiling glass overlooking three identical glass office towers.",
          "You can almost see the middle managers from rival firms waving back."
        ]
      },
      {
        "id": "lobby_success_poster",
        "gx": 0.05,
        "gy": -0.3,
        "gw": 1.5,
        "gd": 1,
        "type": "inspect",
        "speaker": "SUCCESS POSTER",
        "lines": [
          "\"SUCCESS: Climb every mountain. Overtime is measured in passion, not hours.\"",
          "The sunrise looks suspiciously like a stock photo watermark."
        ]
      },
      {
        "id": "lobby_corner_fern",
        "gx": 10.7,
        "gy": -0.55,
        "gw": 1,
        "gd": 1,
        "type": "inspect",
        "speaker": "EXECUTIVE FERN",
        "lines": [
          "A VIP fern behind the security glass. Its badge clearance is higher than yours."
        ]
      },
      {
        "id": "lobby_side_table",
        "gx": 10.3,
        "gy": 8.1,
        "gw": 1.45,
        "gd": 2.45,
        "type": "inspect",
        "speaker": "LOUNGE SIDE TABLE",
        "lines": [
          "A minimalist wooden side table holding zero coasters and three invisible expectations."
        ]
      },
      {
        "id": "front_doors",
        "gx": 4.9,
        "gy": 11.85,
        "gw": 2.1,
        "gd": 0.65,
        "type": "inspect",
        "speaker": "GLASS DOORS",
        "lines": [
          "Leaving already? You haven't even survived Day 1 Orientation!"
        ]
      },
      {
        "id": "turnstile_check",
        "gx": 1.4,
        "gy": 1.35,
        "gw": 2.2,
        "gd": 1.25,
        "type": "turnstile"
      },
      {
        "id": "elevator_button",
        "gx": 3.75,
        "gy": -0.5,
        "gw": 1.5,
        "gd": 0.9,
        "type": "elevator"
      }
    ],
  },
  ORIENTATION: {
    npcs: [],
    minGx: 0,
    minGy: 0,
    id: 'ORIENTATION',
    label: '2F: ORIENTATION',
    cols: 8,
    rows: 7,
    colliders: [
      {
        "gx": 0,
        "gy": -0.15,
        "gw": 0.7,
        "gd": 0.7
      },
      {
        "gx": 1.95,
        "gy": 1.55,
        "gw": 3.25,
        "gd": 2.15
      },
      {
        "gx": 5.5,
        "gy": -0.45,
        "gw": 1.4,
        "gd": 0.9
      },
      {
        "gx": 7.4,
        "gy": -0.25,
        "gw": 0.6,
        "gd": 0.7
      },
      {
        "gx": 7.2,
        "gy": 3.4,
        "gw": 0.6,
        "gd": 0.7
      },
      {
        "gx": 1.6,
        "gy": -0.35,
        "gw": 2.75,
        "gd": 2.2
      }
    ],
    doors: [],
    interactables: [
      {
        "id": "orientation_elevator",
        "gx": 0,
        "gy": 1.4,
        "gw": 0.4,
        "gd": 2,
        "type": "elevator",
        "speaker": "ELEVATOR"
      }
    ],
  },
  F3_BREAKROOM: {
    minGy: -0.5,
    minGx: -1,
    id: 'F3_BREAKROOM',
    label: '3F: BREAKROOM',
    cols: 7.5,
    rows: 6.5,
    colliders: [
      {
        "gx": -0.55,
        "gy": 5.45,
        "gw": 0.75,
        "gd": 1.05
      },
      {
        "gx": -0.85,
        "gy": -0.3,
        "gw": 1.45,
        "gd": 0.8
      },
      {
        "gx": 0.65,
        "gy": -0.1,
        "gw": 0.9,
        "gd": 0.45
      },
      {
        "gx": 1.75,
        "gy": -0.2,
        "gw": 2.35,
        "gd": 0.5
      },
      {
        "gx": 4.6,
        "gy": -0.25,
        "gw": 0.55,
        "gd": 0.55
      },
      {
        "gx": 6.55,
        "gy": 2.35,
        "gw": 0.75,
        "gd": 0.7
      },
      {
        "gx": 3.35,
        "gy": 5.8,
        "gw": 0.7,
        "gd": 0.7
      },
      {
        "gx": 4.4,
        "gy": 5.5,
        "gw": 1.05,
        "gd": 0.9
      },
      {
        "gx": 5.4,
        "gy": 5.85,
        "gw": 0.65,
        "gd": 0.65
      }
    ],
    props: [],
    npcs: [
      {
        "id": "nina",
        "name": "Nina",
        "role": "Breakroom Quartermaster",
        "spriteId": "nina",
        "gx": 4.1,
        "gy": 1.9,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 3.4,
          "maxGx": 4.8,
          "minGy": 1.6,
          "maxGy": 2.6
        }
      }
    ],
    interactables: [
      {
        "id": "breakroom_cooler",
        "gx": -0.6,
        "gy": -0.4,
        "gw": 1.25,
        "gd": 0.9,
        "type": "inspect",
        "speaker": "BREAKROOM FRIDGE",
        "lines": [
          "Sparkling water and seltzers stocked by Nina. Keeps 3F from mutiny."
        ]
      },
      {
        "id": "breakroom_trash",
        "gx": 0.7,
        "gy": -0.45,
        "gw": 0.8,
        "gd": 0.7,
        "type": "trash_stress_ball",
        "speaker": "RECYCLING BIN & CUPS",
        "lines": [
          "A tower of unused paper cups stands guard next to a bin labeled \"DREAMS & COMPOST\".",
          "Just shredded Q2 OKRs left in here now."
        ]
      },
      {
        "id": "breakroom_microwave",
        "gx": 1.75,
        "gy": -0.2,
        "gw": 2.35,
        "gd": 0.5,
        "type": "inspect",
        "speaker": "ESPRESSO MACHINE & MUGS",
        "lines": [
          "A laminated sign above the espresso machine reads: \"OAT MILK IS RESERVED FOR VP-LEVEL STAKEHOLDERS.\"",
          "Eight identical white mugs sit in formation. Every single one says \"SYNERGY STARTS AT 7AM.\""
        ]
      },
      {
        "id": "breakroom_watercooler",
        "gx": 4.6,
        "gy": -0.25,
        "gw": 0.55,
        "gd": 0.55,
        "pad": 0.35,
        "type": "inspect",
        "speaker": "WATER COOLER",
        "lines": [
          "The official hub for \"quick syncs\" and whispering about Q4 reorgs.",
          "The 5-gallon jug is 90% condensation and 10% office gossip."
        ]
      },
      {
        "id": "breakroom_poster",
        "gx": 5.8,
        "gy": -0.35,
        "gw": 0.45,
        "gd": 0.25,
        "pad": 0.45,
        "type": "inspect",
        "speaker": "MOTIVATIONAL POSTER",
        "lines": [
          "\"SUMMIT YOUR SYNERGY\" \u2014 printed over a stock photo of a mountain nobody here has time to climb.",
          "The frame is slightly crooked, probably from someone sighing too hard nearby."
        ]
      },
      {
        "id": "breakroom_fern",
        "gx": 6.55,
        "gy": 2.35,
        "gw": 0.75,
        "gd": 0.7,
        "type": "inspect",
        "speaker": "OFFICE FERN",
        "lines": [
          "The healthiest living thing on Floor 3, mostly because nobody asks it to join a stand-up.",
          "Its soil smells faintly like cold-brew runoff."
        ]
      },
      {
        "id": "breakroom_table",
        "gx": 3.45,
        "gy": 4.45,
        "gw": 2.9,
        "gd": 1.25,
        "type": "inspect",
        "speaker": "BREAKROOM TABLE",
        "lines": [
          "A glass vase of suspiciously perky flowers anchors the only quiet spot on Floor 3.",
          "Two wooden chairs sit angled for \"casual cross-functional alignment.\""
        ]
      },
      {
        "id": "breakroom_vending",
        "gx": -0.55,
        "gy": 5.45,
        "gw": 0.75,
        "gd": 1.05,
        "type": "inspect",
        "speaker": "SNACK VENDING MACHINE",
        "lines": [
          "Every coil is loaded with \"SYNERGY CRUNCH\" ($6.00). A sticky note says: \"PRICE ADJUSTED FOR INFLATION & MORALE.\""
        ]
      },
      {
        "id": "breakroom_elevator",
        "gx": -0.5,
        "gy": 1.8,
        "gw": 0.4,
        "gd": 2,
        "type": "elevator",
        "speaker": "ELEVATOR"
      }
    ],
    doors: [
      {
        "id": "to_bullpen",
        "label": "BULLPEN",
        "gx": 7.15,
        "gy": 2.9,
        "gw": 0.6,
        "gd": 1.75,
        "drawGx": 7.05,
        "drawGy": 1.8,
        "drawGw": 0.42,
        "drawGd": 1.6,
        "targetScene": "F3_BULLPEN",
        "spawnGx": 0.85,
        "spawnGy": 2.4,
        "spawnDir": "NE"
      }
    ],
  },

  F3_BULLPEN: {
    minGy: 0,
    minGx: 0,
    id: 'F3_BULLPEN',
    label: '3F: CUBICLE BULLPEN',
    cols: 8.5,
    rows: 15.5,
    colliders: [
      {
        "gx": 1.4,
        "gy": -0.4,
        "gw": 1.7,
        "gd": 0.9
      },
      {
        "gx": -0.2,
        "gy": 4.1,
        "gw": 0.9,
        "gd": 1.4
      },
      {
        "gx": 3.95,
        "gy": -0.2,
        "gw": 1.75,
        "gd": 1.1
      },
      {
        "gx": 3.45,
        "gy": 4.55,
        "gw": 2.05,
        "gd": 1.55
      },
      {
        "gx": 4.75,
        "gy": 2,
        "gw": 1.55,
        "gd": 0.9
      },
      {
        "gx": 7.6,
        "gy": 5.1,
        "gw": 0.7,
        "gd": 0.7
      },
      {
        "gx": 0.35,
        "gy": 7.05,
        "gw": 1.6,
        "gd": 0.8
      },
      {
        "gx": 3.55,
        "gy": 7.15,
        "gw": 0.6,
        "gd": 0.6
      },
      {
        "gx": 2.15,
        "gy": 10.4,
        "gw": 0.8,
        "gd": 0.95
      },
      {
        "gx": 1.35,
        "gy": 9.6,
        "gw": 2.4,
        "gd": 1.6
      },
      {
        "gx": 5.6,
        "gy": 9.1,
        "gw": 0.75,
        "gd": 1.4
      },
      {
        "gx": 1.2,
        "gy": 12.85,
        "gw": 1.4,
        "gd": 0.95
      },
      {
        "gx": 4.65,
        "gy": 12.85,
        "gw": 1.4,
        "gd": 1
      },
      {
        "gx": 7.45,
        "gy": 14.45,
        "gw": 0.7,
        "gd": 0.7
      },
      {
        "gx": 2.65,
        "gy": 3.75,
        "gw": 1,
        "gd": 1
      },
      {
        "gx": 4.85,
        "gy": 4.95,
        "gw": 1,
        "gd": 0.75
      },
      {
        "gx": 2.95,
        "gy": 3.65,
        "gw": 1,
        "gd": 1
      },
      {
        "gx": 2.8,
        "gy": 4.7,
        "gw": 1.1,
        "gd": 0.7
      },
      {
        "gx": 5.75,
        "gy": 9.45,
        "gw": 0.95,
        "gd": 0.65
      },
      {
        "gx": 0.8,
        "gy": 9.65,
        "gw": 0.9,
        "gd": 0.6
      },
      {
        "gx": 2.1,
        "gy": 9.15,
        "gw": 0.7,
        "gd": 0.8
      },
      {
        "gx": 0.9,
        "gy": 7.2,
        "gw": 0.55,
        "gd": 1
      },
      {
        "gx": 5.3,
        "gy": 2.25,
        "gw": 0.6,
        "gd": 1.05
      },
      {
        "gx": 5.1,
        "gy": 13.2,
        "gw": 0.55,
        "gd": 1
      },
      {
        "gx": 1.6,
        "gy": 13.1,
        "gw": 0.6,
        "gd": 1.05
      },
      {
        "gx": 3.9,
        "gy": 4.1,
        "gw": 1,
        "gd": 1
      },
      {
        "gx": 2.75,
        "gy": 10.65,
        "gw": 0.65,
        "gd": 0.95
      }
    ],
    props: [],
    npcs: [
      {
        "id": "gary",
        "name": "IT Gary",
        "role": "IT Helpdesk Gatekeeper",
        "spriteId": "gary",
        "gx": 7.1,
        "gy": 12.65,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 6.4,
          "maxGx": 7.8,
          "minGy": 11.8,
          "maxGy": 13.2
        }
      },
      {
        "id": "chloe",
        "name": "Chloe",
        "role": "UX Researcher",
        "spriteId": "chloe",
        "gx": 1.3,
        "gy": 5.95,
        "dir": "NE",
        "solid": true,
        "roam": {
          "minGx": 1.2,
          "maxGx": 2.4,
          "minGy": 5.6,
          "maxGy": 6.5
        }
      },
      {
        "id": "toby",
        "name": "Toby",
        "role": "Associate Growth Hacker",
        "spriteId": "toby",
        "gx": 7.5,
        "gy": 1.5,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 5.6,
          "maxGx": 6.8,
          "minGy": 1,
          "maxGy": 1.7
        }
      }
    ],
    interactables: [
      {
        "id": "server_rack_inspect",
        "gx": 1.65,
        "gy": 0.05,
        "gw": 1.3,
        "gd": 0.8,
        "type": "inspect",
        "speaker": "PROD SERVER RACK",
        "lines": [
          "A sticky note on the blinking rack says: \"DO NOT UNPLUG \u2014 RUNS PAYROLL + SLACK EMOJIS.\"",
          "One cable is held together with masking tape and hope."
        ]
      },
      {
        "id": "bullpen_copier",
        "gx": 0.05,
        "gy": 3.85,
        "gw": 0.9,
        "gd": 1.4,
        "type": "inspect",
        "speaker": "BULLPEN COPIER & PAPER",
        "lines": [
          "Blinking yellow: \"TRAY 2 JAMMED.\" Someone stacked reams of NDA forms beside it."
        ]
      },
      {
        "id": "wall_desk_inspect",
        "gx": 3.7,
        "gy": -0.25,
        "gw": 1.95,
        "gd": 1.4,
        "type": "inspect",
        "speaker": "HOTDESK WORKSTATION",
        "lines": [
          "Stacked with three boxes labeled \"Q4 OKR SWAG\" and a solo monitor."
        ]
      },
      {
        "id": "bullpen_poster",
        "gx": 6.85,
        "gy": 0.05,
        "gw": 0.7,
        "gd": 0.2,
        "type": "inspect",
        "speaker": "SUNNY MOUNTAIN POSTER",
        "lines": [
          "\"RISE & ALIGN\" \u2014 a cheerful sunrise over peaks nobody on Floor 3 has seen since Q1."
        ]
      },
      {
        "id": "bullpen_front_pod",
        "gx": 2.8,
        "gy": 3.9,
        "gw": 2.55,
        "gd": 2.3,
        "type": "inspect",
        "speaker": "CENTER CUBICLE POD",
        "lines": [
          "Color-coded binders labeled \"AUDIT\", \"SYNERGY\", and \"BLAME MATRIX\"."
        ]
      },
      {
        "id": "bullpen_right_pod",
        "gx": 4.3,
        "gy": 1.3,
        "gw": 2.15,
        "gd": 1.95,
        "type": "inspect",
        "speaker": "EAST CUBICLE POD",
        "lines": [
          "A desk phone sits permanently on Do Not Disturb next to a stack of compliance folders."
        ]
      },
      {
        "id": "bullpen_trash",
        "gx": 7,
        "gy": 5.35,
        "gw": 0.7,
        "gd": 0.7,
        "type": "inspect",
        "speaker": "BULLPEN RECYCLING BIN",
        "lines": [
          "Empty seltzer cans and crumpled sprint velocity charts."
        ]
      },
      {
        "id": "bullpen_west_desk",
        "gx": 0.35,
        "gy": 6.8,
        "gw": 1.45,
        "gd": 1.45,
        "type": "inspect",
        "speaker": "WEST WALL HOTDESK",
        "lines": [
          "There's no keyboard on this desk\u2014just a sticky note: \"Confiscated by IT Gary for 'urgent driver calibration.'\"",
          "Hard to hit 'Reply All' when you don't even have a spacebar."
        ]
      },
      {
        "id": "bullpen_fiddle_plant",
        "gx": 3.55,
        "gy": 7.15,
        "gw": 0.6,
        "gd": 0.6,
        "type": "inspect",
        "speaker": "OFFICE FIDDLE-LEAF FIG",
        "lines": [
          "The only living thing on Floor 3 that gets regular water and zero Slack pings."
        ]
      },
      {
        "id": "bullpen_sw_pod",
        "gx": 1.05,
        "gy": 9,
        "gw": 3,
        "gd": 2.75,
        "type": "inspect",
        "speaker": "SOUTH-WEST CUBICLE CLUSTER",
        "lines": [
          "Three-ring binders, dual phones, and a half-empty mug reading \"SURVIVED ANOTHER STANDUP.\""
        ]
      },
      {
        "id": "bullpen_east_desk",
        "gx": 5.2,
        "gy": 8.75,
        "gw": 1.3,
        "gd": 1.9,
        "type": "inspect",
        "speaker": "SOUTH-EAST WORKSTATION",
        "lines": [
          "A spreadsheet titled \"Q4_FINAL_v9_REALLYFINAL.xlsx\" is open on the monitor."
        ]
      },
      {
        "id": "bullpen_sw_corner_desk",
        "gx": 1,
        "gy": 12.45,
        "gw": 1.8,
        "gd": 1.65,
        "type": "inspect",
        "speaker": "CORNER CUBICLE",
        "lines": [
          "Someone taped a paper sign to the partition: \"DEEP WORK ZONE (DO NOT SYNC).\""
        ]
      },
      {
        "id": "bullpen_south_desk",
        "gx": 4.35,
        "gy": 12.4,
        "gw": 1.9,
        "gd": 1.85,
        "type": "inspect",
        "speaker": "SOUTH BULLPEN DESK",
        "lines": [
          "Post-it notes cover the monitor bezel with Wi-Fi passwords and lunch orders."
        ]
      },
      {
        "id": "bullpen_south_fern",
        "gx": 7.45,
        "gy": 14.45,
        "gw": 0.7,
        "gd": 0.7,
        "type": "inspect",
        "speaker": "CORNER POTTED FERN",
        "lines": [
          "Plastic or real? Nobody has dared touch it since the 2019 office remodel."
        ]
      }
    ],
    doors: [
      {
        "id": "back_breakroom",
        "label": "BREAKROOM",
        "gx": 0,
        "gy": 2.4,
        "gw": 0.3,
        "gd": 1.2,
        "drawGx": -0.2,
        "drawGy": 2.4,
        "drawGw": 0.2,
        "drawGd": 1.2,
        "targetScene": "F3_BREAKROOM",
        "spawnGx": 5.8,
        "spawnGy": 2.75,
        "spawnDir": "SW"
      },
      {
        "id": "to_mailroom",
        "label": "MAILROOM",
        "gx": 8.1,
        "gy": 3.25,
        "gw": 0.55,
        "gd": 1.55,
        "drawGx": 8.65,
        "drawGy": 3.25,
        "drawGw": 0.42,
        "drawGd": 1.6,
        "targetScene": "F3_MAILROOM",
        "spawnGx": 1.3,
        "spawnGy": 5,
        "spawnDir": "NE"
      },
      {
        "id": "to_warroom",
        "label": "WAR ROOM",
        "gx": 8.1,
        "gy": 6.25,
        "gw": 0.55,
        "gd": 1.55,
        "drawGx": 8.65,
        "drawGy": 6.2,
        "drawGw": 0.42,
        "drawGd": 1.6,
        "targetScene": "F3_WARROOM",
        "spawnGx": 1.3,
        "spawnGy": 5,
        "spawnDir": "NE"
      }
    ],
  },

  F3_MAILROOM: {
    minGy: 1.5,
    minGx: 0.5,
    id: 'F3_MAILROOM',
    label: '3F: MAILROOM & COPIER',
    cols: 8,
    rows: 9,
    colliders: [
      {
        "gx": 0.7,
        "gy": 1.2,
        "gw": 2.55,
        "gd": 1
      },
      {
        "gx": 2.75,
        "gy": 3.7,
        "gw": 2.35,
        "gd": 0.75
      },
      {
        "gx": 0.15,
        "gy": 8.65,
        "gw": 0.8,
        "gd": 0.8
      },
      {
        "gx": 7.55,
        "gy": 1.4,
        "gw": 0.65,
        "gd": 0.55
      },
      {
        "gx": 7.2,
        "gy": 6.35,
        "gw": 1.05,
        "gd": 0.85
      }
    ],
    props: [],
    npcs: [
      {
        "id": "mort",
        "name": "Mort",
        "role": "Mailroom & Printer Whisperer",
        "spriteId": "mort",
        "gx": 2.6,
        "gy": 2.6,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 4.2,
          "maxGx": 6.6,
          "minGy": 2.1,
          "maxGy": 3.4
        }
      },
      {
        "id": "kenji",
        "name": "Kenji",
        "role": "Over-Caffeinated Intern",
        "spriteId": "kenji",
        "gx": 5.5,
        "gy": 7.2,
        "dir": "NE",
        "solid": true,
        "roam": {
          "minGx": 3.6,
          "maxGx": 6.5,
          "minGy": 6.2,
          "maxGy": 8.2
        }
      }
    ],
    interactables: [
      {
        "id": "mailroom_shelving",
        "gx": 1.05,
        "gy": 1.65,
        "gw": 2.55,
        "gd": 1,
        "type": "inspect",
        "speaker": "CARDBOARD SHELVING",
        "lines": [
          "Boxes labeled \"Q1 SWAG\", \"BROKEN MUGS\", and \"DO NOT OPEN UNTIL SERIES D.\""
        ]
      },
      {
        "id": "mailroom_parcels",
        "gx": 2.3,
        "gy": 3.4,
        "gw": 3.05,
        "gd": 1.55,
        "type": "inspect",
        "speaker": "MAILROOM COUNTER",
        "lines": [
          "Stacks of branded OmniSynergy stress cubes and a box marked \"Q2 LAYOFF MERCH (UNUSED).\"",
          "A shredder nearby hums ominously."
        ]
      },
      {
        "id": "mailroom_shredder",
        "gx": 7.2,
        "gy": 1.4,
        "gw": 1.2,
        "gd": 1.25,
        "type": "inspect",
        "speaker": "INDUSTRIAL SHREDDER",
        "lines": [
          "Confetti piles up beside it. Label reads: \"FEED OLD ROADMAPS HERE.\""
        ]
      },
      {
        "id": "printer_inspect",
        "gx": 6.7,
        "gy": 6.05,
        "gw": 1.6,
        "gd": 1.45,
        "type": "inspect",
        "speaker": "3F COPIER",
        "lines": [
          "STATUS: \"PC LOAD LETTER\" \u2014 Toner at 2%, morale at 1%.",
          "Someone is printing a 400-page PDF of Slack screenshots."
        ]
      },
      {
        "id": "mailroom_poster",
        "gx": 5.1,
        "gy": 1.5,
        "gw": 0.9,
        "gd": 0.35,
        "type": "inspect",
        "speaker": "MAILROOM POSTER",
        "lines": [
          "SUNRISE OVER THE PILE: \"EVERY SHREDDED MEMO IS A FRESH START.\"",
          "Fine print: \"Priority overnight shipping applies to blame only.\""
        ]
      }
    ],
    doors: [
      {
        "id": "back_bullpen_mail",
        "label": "\u2190 BULLPEN",
        "gx": 0.4,
        "gy": 4.6,
        "gw": 0.45,
        "gd": 1.45,
        "targetScene": "F3_BULLPEN",
        "spawnGx": 7.45,
        "spawnGy": 3.25,
        "spawnDir": "SW"
      }
    ],
  },

  F3_WARROOM: {
    minGy: 3,
    minGx: -1,
    id: 'F3_WARROOM',
    label: '3F: SPRINT WAR ROOM',
    cols: 10.5,
    rows: 9.5,
    colliders: [
      {
        "gx": -1.35,
        "gy": 8.9,
        "gw": 0.9,
        "gd": 0.9
      },
      {
        "gx": 3.45,
        "gy": 2.8,
        "gw": 1.9,
        "gd": 0.7
      },
      {
        "gx": 9.85,
        "gy": 2.75,
        "gw": 1,
        "gd": 0.9
      },
      {
        "gx": 3,
        "gy": 5.5,
        "gw": 3.65,
        "gd": 1.55
      },
      {
        "gx": 5.75,
        "gy": 4.6,
        "gw": 0.6,
        "gd": 0.7
      },
      {
        "gx": 2.85,
        "gy": 4.55,
        "gw": 2.8,
        "gd": 1
      },
      {
        "gx": 3.45,
        "gy": 6.95,
        "gw": 3.05,
        "gd": 1.2
      }
    ],
    props: [],
    npcs: [
      {
        "id": "chad",
        "name": "Manager Chad",
        "role": "Agile Scrum Master",
        "spriteId": "chad",
        "gx": 8.2,
        "gy": 6.8,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 7.4,
          "maxGx": 9.2,
          "minGy": 6,
          "maxGy": 7.8
        }
      },
      {
        "id": "gus",
        "name": "Gus",
        "role": "Plant Guy",
        "spriteId": "gus",
        "gx": 8.5,
        "gy": 4.5,
        "dir": "SW",
        "solid": true,
        "roam": {
          "minGx": 7.6,
          "maxGx": 9,
          "minGy": 4,
          "maxGy": 5.4
        }
      },
      {
        "id": "bea",
        "name": "Bea",
        "role": "3F Reception & Scheduler",
        "spriteId": "bea",
        "gx": 5.1,
        "gy": 8.85,
        "dir": "NE",
        "solid": true,
        "roam": {
          "minGx": 3.2,
          "maxGx": 6.4,
          "minGy": 7.8,
          "maxGy": 8.8
        }
      }
    ],
    interactables: [
      {
        "id": "warroom_palm",
        "gx": -1.25,
        "gy": 8.6,
        "gw": 0.9,
        "gd": 0.9,
        "type": "inspect",
        "speaker": "WAR ROOM PALM",
        "lines": [
          "Even the corner palm tree has a calendar invite to the Q3 Synergy Pivot."
        ]
      },
      {
        "id": "sprint_board",
        "gx": 3.25,
        "gy": 2.85,
        "gw": 2.35,
        "gd": 0.9,
        "type": "inspect",
        "speaker": "WAR ROOM SIDE DESK",
        "lines": [
          "Binders labeled \"SPRINT 42 RETRO\", \"VELOCITY CHARTS\", and \"WHY CHAD IS ALWAYS RIGHT\"."
        ]
      },
      {
        "id": "warroom_fiddle_plant",
        "gx": 9.6,
        "gy": 2.95,
        "gw": 1,
        "gd": 0.9,
        "type": "inspect",
        "speaker": "FIDDLE-LEAF PLANT",
        "lines": [
          "Glossy broad leaves with tiny water droplets still clinging to the edges."
        ]
      },
      {
        "id": "war_room_table",
        "gx": 2.4,
        "gy": 4,
        "gw": 4.85,
        "gd": 4.5,
        "type": "inspect",
        "speaker": "WAR ROOM TABLE",
        "lines": [
          "Covered in reference manuals, ceramic mugs, and a printout titled \"Q3 SYNERGY PIVOT v19_FINAL_FINAL\"."
        ]
      },
      {
        "id": "warroom_poster",
        "gx": 6.7,
        "gy": 3,
        "gw": 0.9,
        "gd": 0.35,
        "type": "inspect",
        "speaker": "WAR ROOM POSTER",
        "lines": [
          "GRAYSCALE SUMMIT: \"SPRINT HARDER. THE GOALPOSTS ARE AT THE TOP.\"",
          "Fine print: \"Q4 Pivot scheduled right before you reach base camp.\""
        ]
      }
    ],
    doors: [
      {
        "id": "back_bullpen_war",
        "label": "\u2190 BULLPEN",
        "gx": -0.55,
        "gy": 4.7,
        "gw": 0.65,
        "gd": 1.8,
        "targetScene": "F3_BULLPEN",
        "spawnGx": 7.45,
        "spawnGy": 6.25,
        "spawnDir": "SW"
      }
    ],
  },
};
