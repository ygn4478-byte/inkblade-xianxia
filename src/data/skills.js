export const REALMS = [
  { index: 0, name: '炼气', hpBonus: 0, mpBonus: 0, atkMult: 1.0 },
  { index: 1, name: '筑基', hpBonus: 35, mpBonus: 20, atkMult: 1.18 },
  { index: 2, name: '金丹', hpBonus: 80, mpBonus: 40, atkMult: 1.42 },
  { index: 3, name: '元婴', hpBonus: 140, mpBonus: 65, atkMult: 1.72 },
  { index: 4, name: '证道', hpBonus: 220, mpBonus: 100, atkMult: 2.1 }
];

export const PLAYER_BASE = {
  hp: 140,
  mp: 100,
  startMp: 50,
  speed: 225,
  swordDamage: 18,
  swordCount: 2,
  swordInterval: 0.42,
  swordRange: 330,
  dashCooldown: 1.5,
  dashDuration: 0.25,
  dashSpeed: 580,
  critChance: 0.1,
  critMult: 1.75,
  damageReduce: 0
};

export const SKILLS = [
  {
    id: 'wanjian',
    name: '万剑',
    fullName: '万剑归宗',
    key: 'J',
    altKey: '1',
    mpCost: 35,
    cooldown: 5.5,
    color: '#E8C26A',
    unlockRealm: 0,
    phaseLocked: false,
    unlockLabel: '',
    desc: '展开剑幕，连发 18 道追踪飞剑穿透群敌'
  },
  {
    id: 'bagua',
    name: '八卦',
    fullName: '八卦镇魔阵',
    key: 'K',
    altKey: '2',
    mpCost: 40,
    cooldown: 8.0,
    color: '#4CE0C6',
    unlockRealm: 1,
    phaseLocked: true,
    unlockLabel: '筑基',
    desc: '镇压阵内妖邪并持续回血（后续阶段解锁）'
  },
  {
    id: 'shenlei',
    name: '神雷',
    fullName: '九霄神雷',
    key: 'L',
    altKey: '3',
    mpCost: 50,
    cooldown: 9.5,
    color: '#9B6BFF',
    unlockRealm: 2,
    phaseLocked: true,
    unlockLabel: '金丹',
    desc: '引落天劫雷柱重创群敌与首领（后续阶段解锁）'
  }
];

export const PERKS = [
  { id: 'lotus_ward', name: '青莲护体', desc: '减伤 +10%', stub: true },
  { id: 'ink_edge', name: '玄墨锋芒', desc: '飞剑伤害 +15%', stub: true },
  { id: 'swift_step', name: '御风瞬影', desc: '瞬步冷却 -15%', stub: true }
];

export const ENEMY_TYPES = {
  ink_imp: {
    id: 'ink_imp',
    name: '墨煞小妖',
    hp: 62,
    speed: 98,
    radius: 15,
    damage: 13,
    score: 1,
    color: '#1C2230',
    accent: '#FF4D4F'
  },
  ink_archer: {
    id: 'ink_archer',
    name: '幽墨箭魂',
    hp: 50,
    speed: 72,
    radius: 14,
    damage: 14,
    range: 240,
    fireCooldown: 2.3,
    orbSpeed: 175,
    score: 1,
    color: '#1A172B',
    accent: '#9B6BFF'
  },
  iron_stele: {
    id: 'iron_stele',
    name: '玄铁碑傀',
    isBoss: true,
    hp: 980,
    speed: 58,
    radius: 36,
    damage: 22,
    score: 5,
    color: '#1B1F2A',
    accent: '#FF4D4F'
  }
};

export const ACT_ENCOUNTERS = {
  0: [
    {
      label: '残碑煞影',
      isBoss: false,
      spawns: [
        { type: 'ink_imp', count: 4 },
        { type: 'ink_archer', count: 2 }
      ]
    },
    {
      label: '墨雨围村',
      isBoss: false,
      spawns: [
        { type: 'ink_imp', count: 5 },
        { type: 'ink_archer', count: 3 }
      ]
    },
    {
      label: 'Boss · 玄铁碑傀',
      isBoss: true,
      bossName: '玄铁碑傀',
      spawns: [{ type: 'iron_stele', count: 1 }]
    }
  ]
};
