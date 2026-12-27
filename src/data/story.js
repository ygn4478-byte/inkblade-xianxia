export const ACTS = [
  {
    id: 'act_1',
    index: 0,
    title: '第一幕 · 入世试剑 · 残碑墨雨',
    subtitle: '青冥山下，玄墨如雨',
    preDialogue: [
      {
        speaker: '旁白',
        seal: '序',
        text: '秋雨化墨，垂落青冥山下。往日炊烟袅袅的石碑村，此刻被一层漆黑的玄墨煞气死死笼罩。'
      },
      {
        speaker: '沈砚',
        seal: '砚',
        text: '师尊说过，灵脉断处必生心魔……只是这股墨煞，竟带着一股古老铁碑的腥冷之气。'
      },
      {
        speaker: '守碑残魂',
        seal: '碑',
        text: '来者可是青冥剑修？村中镇煞古碑已裂，煞气倒灌人间。若要拔剑，先答本座一问——'
      },
      {
        speaker: '守碑残魂',
        seal: '碑',
        text: '你是要以心血净煞护民，还是纳这满天墨煞入剑锋，以杀止杀？'
      }
    ],
    choice: {
      prompt: '残碑低鸣，墨雨倾盆。沈砚握紧青钢剑，道心微震。',
      options: [
        {
          id: 'protect_lotus',
          label: '护民净煞',
          daoDelta: 20,
          style: 'qinglian',
          buffText: '气血 +25 · 青莲减伤 12% · 护体灵光',
          summary: '以青莲剑意涤荡墨煞，护佑山下生灵'
        },
        {
          id: 'devour_ink',
          label: '以剑吞煞',
          daoDelta: -20,
          style: 'chisha',
          buffText: '攻击 +22% · 暴击 +15% · 煞锋凌厉',
          summary: '纳残碑墨煞入剑锋，以杀止杀求极道'
        }
      ]
    },
    choiceReplies: {
      protect_lotus: [
        {
          speaker: '沈砚',
          seal: '砚',
          text: '剑在手中，不为屠戮，只为护身后灯火。这满天墨煞，便由我以青莲剑意净之！'
        }
      ],
      devour_ink: [
        {
          speaker: '沈砚',
          seal: '砚',
          text: '慈悲若不能斩断灾厄，便是虚妄。既为煞气，便入我剑锋，助我斩尽眼前鬼魅！'
        }
      ]
    },
    postDialogue: [
      {
        speaker: '守碑残魂',
        seal: '碑',
        text: '玄铁碑傀既碎，这方圆十里的墨雨也该歇了……少年，你的剑骨比我想象中更为锋锐。'
      },
      {
        speaker: '旁白',
        seal: '境',
        text: '残碑化作一道清光没入沈砚眉心。丹田内灵海奔涌，一道崭新的道基悄然铸成——炼气大圆满，突破【筑基】！'
      },
      {
        speaker: '守碑残魂',
        seal: '碑',
        text: '顺着黑墨流向往东百里，便是【幽篁骨灯】所在。真正的劫数，才刚刚开始……'
      }
    ],
    nextTeaser: '已突破至【筑基】！后续阶段（Phase 2–3）将解锁【八卦镇魔阵】【九霄神雷】、多阶段 Boss 与第二至四幕完整剧情。'
  },
  {
    id: 'act_2',
    index: 1,
    title: '第二幕 · 幽篁骨灯',
    subtitle: '竹海夜燃，百鬼引路',
    stub: true
  },
  {
    id: 'act_3',
    index: 2,
    title: '第三幕 · 镜湖问心',
    subtitle: '水映前尘，心魔执剑',
    stub: true
  },
  {
    id: 'act_4',
    index: 3,
    title: '第四幕 · 绝巅斩墨',
    subtitle: '天门将开，一剑证道',
    stub: true
  }
];

export const ENDINGS = {
  qinglian: {
    id: 'qinglian',
    name: '青莲护世',
    desc: '道心澄明如莲，以无上剑意涤荡九州墨煞，化作人间守灯人。'
  },
  chisha: {
    id: 'chisha',
    name: '赤煞极道',
    desc: '以杀证道，吞尽万古凶煞，独坐绝巅俯瞰苍生。'
  },
  taixu: {
    id: 'taixu',
    name: '太虚逍遥',
    desc: '不执善恶，不陷魔障，一剑随心，踏破太虚而去。'
  }
};
