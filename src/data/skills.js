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
    desc: '背后展开剑阵，连发 20 道追踪飞剑穿透群敌'
  },
  {
    id: 'bagua',
    name: '八卦',
    fullName: '八卦镇魔阵',
    key: 'K',
    altKey: '2',
    mpCost: 40,
    cooldown: 7.5,
    color: '#4CE0C6',
    unlockRealm: 0,
    phaseLocked: false,
    unlockLabel: '',
    desc: '展开 5 秒八卦阵，减速敌弹 55% 并持续镇魔回血'
  },
  {
    id: 'shenlei',
    name: '神雷',
    fullName: '九霄神雷',
    key: 'L',
    altKey: '3',
    mpCost: 45,
    cooldown: 8.5,
    color: '#9B6BFF',
    unlockRealm: 0,
    phaseLocked: false,
    unlockLabel: '',
    desc: '连落 6 道天劫雷柱，眩晕群敌并造成 2.5 倍破盾'
  }
];

export const PERKS = [
  {
    id: 'extra_swords',
    name: '万象剑匣',
    school: 'sword',
    schoolLabel: '御剑',
    color: '#E8C26A',
    desc: '环身飞剑 +2',
    effects: { swordCountAdd: 2 }
  },
  {
    id: 'pierce_blade',
    name: '贯虹剑魄',
    school: 'sword',
    schoolLabel: '御剑',
    color: '#E8C26A',
    desc: '飞剑穿透 + 伤害 +25%',
    effects: { pierceBlade: true, swordDamageMult: 1.25 }
  },
  {
    id: 'combo_frenzy',
    name: '叠浪剑意',
    school: 'sword',
    schoolLabel: '御剑',
    color: '#E8C26A',
    desc: '连斩倍率上限提升至 +60%',
    effects: { comboFrenzy: true, comboMaxBonus: 0.6 }
  },
  {
    id: 'wanjian_return',
    name: '归鞘回锋',
    school: 'art',
    schoolLabel: '神通',
    color: '#4CE0C6',
    desc: '万剑归宗 +8 剑且折返二次穿透',
    effects: { wanjianReturn: true }
  },
  {
    id: 'bagua_thunder',
    name: '青莲引雷',
    school: 'art',
    schoolLabel: '神通',
    color: '#4CE0C6',
    desc: '八卦阵内定期降下青莲引雷',
    effects: { baguaThunder: true }
  },
  {
    id: 'shenlei_chain',
    name: '紫霄连劫',
    school: 'art',
    schoolLabel: '神通',
    color: '#4CE0C6',
    desc: '九霄神雷 +3 道天雷且破盾 +50%',
    effects: { shenleiChain: true, shieldBreakBonus: 0.5 }
  },
  {
    id: 'spirit_surge',
    name: '潮汐灵脉',
    school: 'art',
    schoolLabel: '神通',
    color: '#4CE0C6',
    desc: '回灵速度 +50% · 技能冷却 -20%',
    effects: { mpRegenMult: 1.5, cdMult: 0.8 }
  },
  {
    id: 'timestop_echo',
    name: '太虚凝渊',
    school: 'shadow',
    schoolLabel: '煞意',
    color: '#B388FF',
    desc: '剑意时停延长至 1.8s · 释放全屏剑气波',
    effects: { timestopEcho: true }
  },
  {
    id: 'dash_inkbomb',
    name: '幽墨留印',
    school: 'shadow',
    schoolLabel: '煞意',
    color: '#FF6B6B',
    desc: '瞬步起点留墨印延迟爆裂',
    effects: { dashInkbomb: true }
  },
  {
    id: 'blood_blade',
    name: '赤煞饮血',
    school: 'shadow',
    schoolLabel: '煞意',
    color: '#FF4D4F',
    desc: '暴击 +18% · 造成伤害吸血 6%',
    effects: { critChanceAdd: 0.18, lifeSteal: 0.06 }
  },
  {
    id: 'jade_body',
    name: '玄玉道体',
    school: 'sword',
    schoolLabel: '御剑',
    color: '#4CE0C6',
    desc: '气血上限 +45 · 减伤 +15% · 每幕回满',
    effects: { maxHpAdd: 45, damageReduceAdd: 0.15, fullHealAct: true }
  },
  {
    id: 'swift_step',
    name: '御风瞬影',
    school: 'shadow',
    schoolLabel: '煞意',
    color: '#9B6BFF',
    desc: '瞬步冷却 -35% · 移速 +18%',
    effects: { dashCdMult: 0.65, speedMult: 1.18 }
  }
];

export const ENEMY_TYPES = {
  ink_imp: {
    id: 'ink_imp', name: '墨煞小妖', hp: 62, speed: 98, radius: 15, damage: 13, score: 1, color: '#1C2230', accent: '#FF4D4F'
  },
  ink_archer: {
    id: 'ink_archer', name: '幽墨箭魂', hp: 50, speed: 72, radius: 14, damage: 14, range: 240, fireCooldown: 2.3, orbSpeed: 175, score: 1, color: '#1A172B', accent: '#9B6BFF'
  },
  bamboo_wisp: {
    id: 'bamboo_wisp', name: '幽篁妖灵', hp: 68, speed: 122, radius: 14, damage: 15, dashCooldown: 2.8, score: 1, color: '#142624', accent: '#4CE0C6'
  },
  bone_lantern: {
    id: 'bone_lantern', name: '骨灯鬼火', hp: 82, speed: 62, radius: 16, damage: 15, range: 230, fireCooldown: 2.5, orbSpeed: 160, score: 2, color: '#21262D', accent: '#5FE8D4'
  },
  mirror_blade: {
    id: 'mirror_blade', name: '镜影剑奴', hp: 105, speed: 112, radius: 15, damage: 18, dashCooldown: 2.5, score: 2, color: '#1E1833', accent: '#B388FF'
  },
  thunder_guard: {
    id: 'thunder_guard', name: '巡天雷卫', hp: 145, speed: 76, radius: 18, damage: 20, range: 245, fireCooldown: 2.4, orbSpeed: 205, score: 3, color: '#211F36', accent: '#E8C26A'
  },
  iron_stele: {
    id: 'iron_stele', name: '玄铁碑傀', isBoss: true, maxPhases: 2, phaseThresholds: [0.5],
    hp: 980, speed: 58, radius: 36, damage: 22, score: 5, color: '#1B1F2A', accent: '#FF4D4F'
  },
  willow_demon: {
    id: 'willow_demon', name: '幽篁魔姬 · 柳青霜', isBoss: true, maxPhases: 2, phaseThresholds: [0.5],
    hp: 1380, speed: 72, radius: 34, damage: 22, score: 6, color: '#182428', accent: '#4CE0C6'
  },
  heart_demon: {
    id: 'heart_demon', name: '无相心魔 · 墨影', isBoss: true, maxPhases: 2, phaseThresholds: [0.5],
    hp: 1650, speed: 92, radius: 32, damage: 24, score: 7, color: '#1D1430', accent: '#B388FF'
  },
  heaven_arbiter: {
    id: 'heaven_arbiter', name: '监天玄尊', isBoss: true, maxPhases: 3, phaseThresholds: [0.66, 0.33], shieldAmount: 520,
    hp: 2250, speed: 66, radius: 38, damage: 26, score: 10, color: '#231D38', accent: '#E8C26A'
  }
};

export const ACT_ENCOUNTERS = {
  0: [
    { label: '残碑煞影', isBoss: false, spawns: [{ type: 'ink_imp', count: 4 }, { type: 'ink_archer', count: 2 }] },
    { label: '墨雨围村', isBoss: false, spawns: [{ type: 'ink_imp', count: 5 }, { type: 'ink_archer', count: 3 }] },
    { label: 'Boss · 玄铁碑傀', isBoss: true, bossName: '玄铁碑傀', spawns: [{ type: 'iron_stele', count: 1 }] }
  ],
  1: [
    { label: '竹影鬼灯', isBoss: false, spawns: [{ type: 'bamboo_wisp', count: 4 }, { type: 'bone_lantern', count: 2 }] },
    { label: '幽篁合围', isBoss: false, spawns: [{ type: 'bamboo_wisp', count: 4 }, { type: 'ink_imp', count: 3 }, { type: 'bone_lantern', count: 2 }] },
    { label: 'Boss · 柳青霜', isBoss: true, bossName: '幽篁魔姬 · 柳青霜', spawns: [{ type: 'willow_demon', count: 1 }] }
  ],
  2: [
    { label: '镜水照影', isBoss: false, spawns: [{ type: 'mirror_blade', count: 4 }, { type: 'ink_archer', count: 3 }] },
    { label: 'Boss · 无相心魔', isBoss: true, bossName: '无相心魔 · 墨影', spawns: [{ type: 'heart_demon', count: 1 }] }
  ],
  3: [
    { label: '九霄雷阵', isBoss: false, spawns: [{ type: 'thunder_guard', count: 3 }, { type: 'bone_lantern', count: 2 }] },
    { label: 'Boss · 监天玄尊', isBoss: true, bossName: '监天玄尊', spawns: [{ type: 'heaven_arbiter', count: 1 }] }
  ]
};
