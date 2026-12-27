import { LATE_ACTS, ENDINGS } from './storyLate.js';

const EARLY_ACTS = [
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
          buffText: '气血 +25 · 减伤 +12% · 青莲护体',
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
        text: '残碑化作一道清光没入沈砚眉心。丹田内灵海奔涌，一道崭新的道基悄然铸成——突破【筑基】！'
      },
      {
        speaker: '守碑残魂',
        seal: '碑',
        text: '顺着黑墨流向往东百里，便是【幽篁骨灯】所在。你那位失踪多年的师姐……恐怕已在竹海深处等着你了。'
      }
    ]
  },
  {
    id: 'act_2',
    index: 1,
    title: '第二幕 · 秘境逢魔 · 幽篁骨灯',
    subtitle: '竹海夜燃，百鬼引路',
    preDialogue: [
      {
        speaker: '旁白',
        seal: '夜',
        text: '百里幽篁深不见底，苍白骨灯在竹梢间幽幽摇曳。灯火所照之处，枯叶化蝶，隐隐传来女子凄婉的低吟。'
      },
      {
        speaker: '柳青霜',
        seal: '霜',
        text: '小师弟，好久不见……青冥山的雪，还是那样冷吗？师尊把我留在这片竹海里镇守地脉，转眼便成了魔……'
      },
      {
        speaker: '沈砚',
        seal: '砚',
        text: '青霜师姐！你的灵府已被幽篁煞丹侵蚀，快随我回山，师尊一定有法子救你！'
      },
      {
        speaker: '柳青霜',
        seal: '霜',
        text: '救我？这颗骨灯魔丹早已与我神魂相连……你要么破阵耗尽灵力渡我残魂，要么斩情夺丹，踏着我的骨灰继续往前走！'
      }
    ],
    choice: {
      prompt: '骨灯鬼火明灭不定，柳青霜半边面容已生出青黑魔纹。',
      options: [
        {
          id: 'save_sister',
          label: '破阵渡魂',
          daoDelta: 20,
          style: 'qinglian',
          buffText: '气血 +30 · 回灵 +25% · 莲灯安魂',
          summary: '宁可折损灵元，也要替师姐涤净魔障送她安息'
        },
        {
          id: 'take_core',
          label: '斩情夺丹',
          daoDelta: -20,
          style: 'chisha',
          buffText: '暴击 +14% · 吸血 +5% · 魔丹淬锋',
          summary: '斩断往日师门情分，炼化幽篁魔丹增强自身剑煞'
        }
      ]
    },
    choiceReplies: {
      save_sister: [
        {
          speaker: '沈砚',
          seal: '砚',
          text: '师姐当年护我出山，今日换我护你残魂。待我破了这骨灯魔阵，必送你清白归去！'
        }
      ],
      take_core: [
        {
          speaker: '沈砚',
          seal: '砚',
          text: '既已成魔，便再非我认识的青霜师姐。这颗魔丹留着也是祸害，不如成就我的无上剑道！'
        }
      ]
    },
    postDialogue: [
      {
        speaker: '柳青霜',
        seal: '霜',
        text: '原来……还是解脱了啊……小师弟，前面的【镜湖】会照出你心里最不敢看的东西，千万……别迷失了自己。'
      },
      {
        speaker: '旁白',
        seal: '境',
        text: '骨灯逐一熄灭，一点微光化作丹火沉入沈砚气海。灵力骤然凝实如金丸——突破【金丹】！'
      },
      {
        speaker: '旁白',
        seal: '风',
        text: '竹海尽头雾气散开，一片静得可怕的镜水古湖，正倒映着暗紫色的天穹。'
      }
    ]
  }
];

export const ACTS = [...EARLY_ACTS, ...LATE_ACTS];
export { ENDINGS };
