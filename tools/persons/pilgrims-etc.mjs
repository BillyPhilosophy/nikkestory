export const PERSONS_EXTRA = [
  {
    id: 'chatterbox', group: 'heretic', match: ['嚣嘈'], visName: '嚣嘈',
    stages: [{ at: 'm04', name: '嚣嘈', role: '莱彻领主级个体（会说话的强敌）', org: '莱彻阵营', bio: '拥有高等智能与语言能力、性格恶劣残暴的莱彻。与普通只会杀戮的机器不同，他会戏耍、嘲讽人类与妮姬，是前期最令人恨得牙痒痒的反派之一。', rel: '前期主线的主要敌人和麻烦制造者。' }],
    relations: [{ at: 'm04', to: 'modernia_enemy', label: '与异端者势力有所牵连' }]
  },
  {
    id: 'lilith', group: 'pilgrim', match: ['莉莉维丝', '莉莉丝'], visName: '莉莉维丝',
    stages: [
      { at: 'm16', name: '莉莉维丝（传说中的初代领袖）', role: '人类第一支妮姬部队的传奇领袖', org: '旧世代·女神部队', bio: '只在传说与回忆中出现的传奇名字，被后世视为女神部队的“队长/灵魂人物”。关于她的具体事迹，随着 RED ASH 与前传剧情逐渐揭晓。', rel: '女神部队众人共同追忆的对象。' },
      { at: 'ev-overzone', name: '莉莉维丝', role: '女神部队创始人与队长', org: '女神部队（旧人类联军时期）', bio: '女神部队真正的领袖与核心象征，实力与人格魅力都堪称最强。她的存在凝聚了初代女神部队，而她的命运也直接塑造了后来队员们的选择与创伤。', rel: '桃乐丝、红莲、白雪公主、长发公主、小红帽共同追随的队长。' }
    ],
    relations: [
      { at: 'ev-overzone', to: 'dorothy', label: '队长与最敬爱她的队员' },
      { at: 'ev-overzone', to: 'redhood', label: '同僚与战友' },
      { at: 'ev-overzone', to: 'scarlet', label: '同僚与战友' }
    ]
  },
  {
    id: 'snowwhite', group: 'pilgrim', match: ['白雪公主'], visName: '白雪公主',
    stages: [{ at: 'm06', name: '白雪公主', role: '地面流浪的“朝圣者”妮姬', org: '朝圣者（曾为女神部队成员）', bio: '沉默寡言、实力强悍的白发妮姬，在地面独自狩猎莱彻、坚持流浪。她是传说中“女神部队”的幸存者之一，后来与指挥官一行多次并肩作战。', rel: '在地面给予你关键援助的前辈级强者。' }],
    relations: [
      { at: 'm07', to: 'rapunzel', label: '女神部队旧友，一同流浪' },
      { at: 'm07', to: 'scarlet', label: '女神部队旧友' },
      { at: 'ev-overzone', to: 'dorothy', label: '旧日队长，关系复杂微妙' }
    ]
  },
  {
    id: 'scarlet', group: 'pilgrim', match: ['红莲'], visName: '红莲',
    stages: [{ at: 'm14', name: '红莲', role: '地面流浪的“朝圣者”剑士', org: '朝圣者（曾为女神部队成员）', bio: '以古剑为武器的强大妮姬，说话带着古风自称“吾”，性格豁达洒脱又嗜酒好战。是女神部队的幸存者之一，常与白雪公主、长发公主一同行动。', rel: '值得信赖的剑术大师前辈。' }],
    relations: [
      { at: 'evb-newsword', to: 'rose_rose', label: '血脉相连的姐妹，她的剑与过去之源' },
      { at: 'ev-overzone', to: 'dorothy', label: '昔日女神部队的代理队长，关系微妙' }
    ]
  },
  {
    id: 'rose_rose', group: 'pilgrim', match: ['蔷花'], visName: '蔷花',
    stages: [{ at: 'evb-newsword', name: '蔷花', role: '红莲的姐姐（人类/旧世代人物）', org: '旧人类联军相关背景', bio: '在 NEW YEAR, NEW SWORD 中登场的红莲之姐。红莲的剑道与性格根源与她密切相关。', rel: '红莲的姐姐。' }],
    relations: [{ at: 'evb-newsword', to: 'scarlet', label: '妹妹是红莲' }]
  },
  {
    id: 'rapunzel', group: 'pilgrim', match: ['长发公主'], visName: '长发公主',
    stages: [{ at: 'm14', name: '长发公主', role: '地面流浪的“朝圣者”修女', org: '朝圣者（曾为女神部队成员）', bio: '气质温柔又带着神秘感的修女造型妮姬，说话轻飘飘的却常有惊人洞察。女神部队的幸存者之一，在地面以自己的方式帮助弱小。', rel: '充满谜团的温柔前辈。' }],
    relations: [{ at: 'm14', to: 'snowwhite', label: '一同旅行的旧友' }]
  },
  {
    id: 'redhood', group: 'pilgrim', match: ['小红帽'], visName: '小红帽',
    stages: [
      { at: 'm24', name: '小红帽（被提及的名字）', role: '与女神部队/童话型号有关的传说人物', org: '女神部队相关', bio: '早期只出现在只言片语中的名字。随着一周年 RED ASH 等活动推进，她的真实经历与拉毗之间的联系才会完整呈现。', rel: '贯穿女神部队往事的关键名字。' },
      { at: 'ev-redash', name: '小红帽', role: '女神部队/童话型号战士（RED ASH 核心）', org: '女神部队相关（旧世代）', bio: 'RED ASH 的主角之一，豪爽叛逆、重情重义的战士。她与女神部队众人的过去、以及她和后世妮姬的传承关系，是理解拉毗与白雪公主等人的一把钥匙。', rel: '拉毗力量传承的源头人物；女神部队的亲密伙伴。' }
    ],
    relations: [
      { at: 'ev-redash', to: 'lilith', label: '并肩作战的伙伴' },
      { at: 'm32', to: 'rapi', label: '力量与精神的传承' }
    ]
  },
  {
    id: 'dorothy', group: 'pilgrim', match: ['桃乐丝'], visName: '桃乐丝',
    stages: [
      { at: 'm19', name: '桃乐丝', role: '神秘而优雅的妮姬（继承者部队相关）', org: '与伊甸/继承者势力关系密切', bio: '在主线第19章正式大量登场的金发妮姬，举止高雅、笑容温柔，却深不可测。她对女神部队、方舟和人类历史似乎抱有极为复杂的执念。', rel: '美丽而危险、难以看透的盟友/棋手。' },
      { at: 'ev-overzone', name: '桃乐丝（女神部队代理队长过去）', role: '前女神部队代理队长', org: '旧女神部队（今与伊甸渊源深）', bio: 'OVER ZONE 完整讲述了她作为女神部队代理队长的荣光、挚爱同伴皮娜之死，以及女神部队解体与被人类背弃的真相。她对“乐园”与复仇/救赎的执着都源于那段过去。', rel: '女神部队精神领袖的后继者，与拉毗一行及方舟既合作又对立。' }
    ],
    relations: [
      { at: 'ev-overzone', to: 'pinne', label: '最珍视的挚友皮娜' },
      { at: 'ev-overzone', to: 'lilith', label: '毕生敬仰与执念的根源' },
      { at: 'm20', to: 'johan', label: '伊甸的领导者，相互利用又相互牵制' }
    ]
  },
  {
    id: 'pinne', group: 'pilgrim', match: ['皮娜'], visName: '皮娜',
    stages: [{ at: 'ev-overzone', name: '皮娜', role: '女神部队时期的重要妮姬（桃乐丝挚友）', org: '旧女神部队相关', bio: 'OVER ZONE 中登场的温柔角色，是桃乐丝在女神部队时期最重要的情感支撑之一。', rel: '桃乐丝最珍视的朋友。' }],
    relations: [{ at: 'ev-overzone', to: 'dorothy', label: '挚友' }]
  },
  {
    id: 'oswald', group: 'other', match: ['奥斯华'], visName: '奥斯华',
    stages: [{ at: 'ev-overzone', name: '奥斯华', role: '旧人类联军特工/与女神部队和方舟有深交的人物', org: '旧人类联军/方舟相关', bio: '在 OVER ZONE、RED ASH、OLD TALES、ARK GUARDIAN 等前史剧情中多次出现的人类特工（地狱犬相关背景）。他见证了女神部队的兴衰与方舟的建立，立场复杂但心怀底线。', rel: '连接多个时代前史的关键人类见证者。' }],
    relations: [{ at: 'ev-overzone', to: 'lilith', label: '曾与女神部队长期协作' }]
  },
  {
    id: 'johan', group: 'eden', match: ['约翰'], visName: '约翰',
    stages: [{ at: 'm19', name: '约翰', role: '伊甸（Eden）的领导者', org: '伊甸', bio: '方舟之外的理想乡“伊甸”的最高领袖，冷峻果断、气场强大，对妮姬与人类文明有一套不同于方舟的理念。与桃乐丝关系微妙。', rel: '伊甸之主，与指挥官亦敌亦友的强大同盟者。' }],
    relations: [{ at: 'm20', to: 'cecil', label: '得力副手塞西尔' }, { at: 'm20', to: 'dorothy', label: '合作与制衡并存' }]
  },
  {
    id: 'cecil', group: 'eden', match: ['塞西尔'], visName: '塞西尔',
    stages: [{ at: 'm19', name: '塞西尔', role: '伊甸核心成员/技术与管理骨干', org: '伊甸', bio: '辅佐约翰管理伊甸的女性核心干部，干练冷静，负责大量作战与技术统筹，多次在地面与指挥官协作。', rel: '伊甸方面的主要对接人之一。' }],
    relations: [{ at: 'm19', to: 'johan', label: '辅佐约翰' }]
  },
  {
    id: 'harran', group: 'pilgrim', match: ['哈兰'], visName: '哈兰',
    stages: [{ at: 'm19', name: '哈兰', role: '继承者部队成员（伊甸的妮姬战力）', org: '伊甸·继承者部队', bio: '属于伊甸继承者部队的优雅女性妮姬（鸦羽/哥特气质），战力极高，性格带着几分戏剧化与自负。', rel: '伊甸方面的战斗主力之一。' }],
    relations: [{ at: 'm19', to: 'johan', label: '效忠伊甸与约翰' }]
  },
  {
    id: 'noah', group: 'pilgrim', match: ['诺雅'], visName: '诺雅',
    stages: [{ at: 'm19', name: '诺雅', role: '继承者部队成员', org: '伊甸·继承者部队', bio: '继承者部队中的盾卫/防御特化妮姬，性格活泼孩子气，爱逞强。', rel: '伊甸方面的年轻战力。' }],
    relations: [{ at: 'm19', to: 'isabel', label: '同属继承者部队' }]
  },
  {
    id: 'isabel', group: 'pilgrim', match: ['伊莎贝尔'], visName: '伊莎贝尔',
    stages: [{ at: 'm19', name: '伊莎贝尔', role: '继承者部队成员', org: '伊甸·继承者部队', bio: '继承者部队成员之一，对同伴归属感极强。', rel: '伊甸方面的继承者战力。' }],
    relations: [{ at: 'm19', to: 'noah', label: '同属继承者部队' }]
  },
  {
    id: 'nihilister', group: 'heretic', match: ['尼希利斯塔'], visName: '尼希利斯塔',
    stages: [{ at: 'm20', name: '尼希利斯塔', role: '异端者（火焰能力）', org: '异端者（莱彻女王麾下）', bio: '性格残忍嚣张、信奉毁灭与虚无的异端者，能够操纵火焰，曾策划对伊甸和方舟的攻击。与嚣嘈等势力有交集。', rel: '前中期主线的重要敌方强敌。' }],
    relations: [{ at: 'm20', to: 'liberalio', label: '同属异端者阵营但关系微妙' }]
  },
  {
    id: 'indivilia', group: 'heretic', match: ['茵迪维利亚'], visName: '茵迪维利亚',
    stages: [{ at: 'm33', name: '茵迪维利亚', role: '异端者', org: '异端者（莱彻女王麾下）', bio: '在主线后期逐渐活跃的强大异端者，外形与能力带有植物/魔女般的妖异感，是主线冲突中的危险敌手。', rel: '主线后期的强敌之一。' }],
    relations: [{ at: 'ev-lastkingdom', to: 'crown', label: '与皇冠等人的冲突关联' }]
  },
  {
    id: 'liberalio', group: 'heretic', match: ['莉贝雷利奥'], visName: '莉贝雷利奥',
    stages: [{ at: 'm20', name: '莉贝雷利奥', role: '异端者（特殊存在）', org: '异端者（与女王/莱彻深层计划相关）', bio: '第20章已有身影、第40–44章成为焦点的异端者。她与普通的杀戮型异端者不同，身上藏有关于莱彻女王与人类计划的重要秘密。', rel: '理解后期主线异端者内部分化的关键角色。' }],
    relations: [{ at: 'ev-goddessfall', to: 'queen_rupture', label: '与女王阵营计划深度绑定' }]
  },
  {
    id: 'queen_rupture', group: 'heretic', match: ['女王', '莱彻女王'], visName: null,
    stages: [{ at: 'm40', name: '莱彻女王（Queen）', role: '莱彻的最高统治者/幕后核心', org: '莱彻阵营', bio: '统率莱彻军团的至高存在。主线第41章以后，她本人的目的、降临与对“女神/莉莉维丝”力量的追求成为整场战争的核心矛盾。', rel: '最终级别的幕后大敌。' }],
    relations: []
  },
  {
    id: 'crown', group: 'pilgrim', match: ['皇冠'], visName: '皇冠',
    stages: [{ at: 'm25', name: '皇冠', role: '白骑士部队队长（地面王国守护者）', org: '白骑士部队（独立/地面势力）', bio: '自称守护“王国”的骑士姬，头戴王冠、性格纯粹热忱又带有骑士式的天真，守护着重要的领地与同伴（钟鸣、吉洛等）。', rel: '在第25–26章与指挥官一行结缘的重要盟友。' }],
    relations: [{ at: 'm25', to: 'chime', label: '形影不离的骑士搭档钟鸣' }]
  },
  {
    id: 'chime', group: 'pilgrim', match: ['钟鸣'], visName: '钟鸣',
    stages: [{ at: 'm25', name: '钟鸣', role: '白骑士部队成员', org: '白骑士部队', bio: '娇小可爱的骑士姬，常和皇冠一起行动，有些冒失但善良勇敢，负责后勤或辅助支援，对皇冠十分忠心。', rel: '皇冠最亲密的伙伴。' }],
    relations: [{ at: 'm25', to: 'crown', label: '皇冠的忠诚搭档' }]
  },
  {
    id: 'kilo', group: 'other', match: ['吉洛'], visName: '吉洛',
    stages: [{ at: 'ev-lastkingdom', name: '吉洛', role: '白骑士相关/外骨骼搭档（T.A.L.O.S.）', org: '与皇冠等人渊源深', bio: 'LAST KINGDOM 等剧情中的重要角色，与机械伙伴 T.A.L.O.S. 共同战斗，性格看似淡漠实则重情。在第50章等主线后期章节也会登场。', rel: '与皇冠、钟鸣羁绊很深的伙伴。' }],
    relations: [{ at: 'ev-lastkingdom', to: 'crown', label: '并肩守护伙伴' }]
  },
  {
    id: 'mihara_w', group: 'other', match: ['米哈拉'], visName: '米哈拉',
    stages: [{ at: 'm02', name: '米哈拉', role: '警备卫士部队（Wardress）队长', org: '方舟·米西利斯相关部队', bio: '冷酷严厉的黑短发教官型妮姬，与尤妮搭档执行地面押解/警备任务。性格严肃，对规矩和实力要求极高。她与尤妮的遭遇在第23–24章后成为一大悬念。', rel: '早期地面任务中严师般的同行者，她的命运牵动后续多条支线。' }],
    relations: [{ at: 'm02', to: 'yuni', label: '亦师亦友的警备搭档尤妮' }]
  },
  {
    id: 'yuni', group: 'other', match: ['尤妮'], visName: '尤妮',
    stages: [{ at: 'm02', name: '尤妮', role: '警备卫士部队（Wardress）成员', org: '方舟·米西利斯相关部队', bio: '病娇气质的紫发妮姬，把米哈拉看得比什么都重要，对指挥官有复杂而危险的亲近感。在后续主线与番外中，她与米哈拉经历了巨大的命运波折。', rel: '早期任务中的危险又令人印象深刻的同伴。' }],
    relations: [{ at: 'm02', to: 'mihara_w', label: '极度依恋米哈拉' }]
  },
  {
    id: 'crow', group: 'other', match: ['克拉乌'], visName: '克拉乌',
    stages: [
      { at: 'm16', name: '克拉乌', role: '外来者部队队长（外缘区一级犯罪背景）', org: '方舟·外来者部队（传闻为恐怖组织“步入天堂”前任领袖）', bio: '外缘区出身的冷酷危险妮姬，能言善辩、极端仇恨方舟制度（认为把十几岁孩子改成武器扔地面的市民不无辜）。脖子戴舒恩炸弹颈环被派来支援你们找解除剂；聊天中却承认跟你谈得来、第一次遇到不那么讨厌的人类。', rel: '言语刀刀见骨、思想极具煽动性的同行危险分子。' },
      { at: 'm16', name: '克拉乌（反叛枪击指挥官）', role: '外来者部队反叛领袖', org: '外缘区激进势力 / 步入天堂关联', bio: '在灯塔雪原战斗中突然反水打伤拉毗等人、挟持你后道出杀你的理由：正因为你是真心善待妮姬、足以成为“百年难遇卓越领导人”的人，你存在就会让水火不容的人类与妮姬相信存在共存之路，妨碍她挑动双方互相毁灭、推翻方舟的计划。她以跳弹方式（子弹打中铁板反弹）绕过 NIMPH“妮姬不能直接对人开枪”限制射穿你的身体，并认为自己对世界的憎恨已超越 NIMPH 洗脑。她以‘JohnD’网络账号配合步入天堂在外散播“解除剂=妮姬自由意志威胁论”扰乱米西利斯与方舟民心，第一个真正想毁灭的猎物是舒恩；内心却因没确认你死而焦虑。', rel: '理念与你针锋相对、既杀你又执着于看你最后结局的危险宿敌。' }
    ],
    relations: [{ at: 'm16', to: 'viper', label: '极欣赏其手腕的外来者同伙' }, { at: 'm16', to: 'jackal_c', label: '手下疯狗打手豺狼（常被家暴式对待却忠心）' }]
  },
  {
    id: 'viper', group: 'other', match: ['毒蛇'], visName: '毒蛇',
    stages: [
      { at: 'm16', name: '毒蛇', role: '外来者部队成员（外缘区出身）', org: '方舟·外缘区背景部队（脖子戴舒恩的炸弹颈环）', bio: '蛇系气质、妩媚狡黠的外缘区妮姬，称呼别人“亲爱的”，心机深沉、极会看人脸色和套话（偷偷看你手机舒恩消息）。脖子上戴着舒恩遥控的炸弹颈环，最初目标是配合找到解除剂换取颈环拆除。实际和克拉乌一样对现实怀有极大不满。', rel: '亦敌亦友、笑里藏刀的同行者。' },
      { at: 'evb-doutsiders', name: '毒蛇（更深层的盘算）', role: '外来者部队成员', org: '外缘区/外来者部队', bio: '外表顺从风流浪荡，实则有自己的算盘与手腕，与克拉乌、豺狼组成不可小觑的外来者三人组。具体在 D-OUTSIDERS 中的纠葛见该活动章节。', rel: '永远留有后手的暧昧危险角色。' }
    ],
    relations: [{ at: 'm16', to: 'crow', label: '外来者队长，毒蛇佩服她的手腕' }]
  },
  {
    id: 'underworld_peony', group: 'tetra', match: ['牡丹'], visName: '牡丹',
    stages: [{ at: 'm22', name: '牡丹', role: '黑道女王部队/方舟地下势力首领之一', org: '方舟·泰特拉地下势力', bio: '黑道组织的大姐头级人物，豪爽仗义、极讲江湖规矩与义气，统御外缘区或地下一方的秩序。', rel: '在地下世界极具分量的盟友或对手。' }],
    relations: [{ at: 'm22', to: 'sakura_yz', label: '地下势力重要人物，彼此熟识' }]
  },
  {
    id: 'sakura_yz', group: 'tetra', match: ['樱花'], visName: '樱花',
    stages: [{ at: 'm22', name: '樱花', role: '黑道女王部队成员（清明会相关）', org: '方舟·泰特拉地下势力', bio: '和风大和抚子气质的极道千金/首领，举止优雅温柔，但行事有着极道家族的冷酷与原则，掌管清明会相关事务。', rel: '地下世界中以礼相待、却绝不能小觑的盟友。' }],
    relations: [{ at: 'm22', to: 'underworld_peony', label: '黑道女王势力的同僚/姐妹' }]
  },
  {
    id: 'jien', group: 'missilis', match: ['智恩'], visName: '智恩',
    stages: [{ at: 'm41', name: '智恩', role: '米西利斯高层科研/核心计划人物（舒恩相关）', org: '方舟·米西利斯', bio: '在第41章后大量登场的米西利斯背景关键人物，与舒恩有着极深的过去与复杂关系，涉及米西利斯的核心实验与高层权力秘密。', rel: '理解舒恩过往与米西利斯黑幕的核心人物。' }],
    relations: [{ at: 'm41', to: 'syuen', label: '与舒恩羁绊极深的亲人/旧人' }]
  },
  {
    id: 'mana_mmr', group: 'missilis', match: ['玛娜'], visName: '玛娜',
    stages: [{ at: 'm12', name: '玛娜', role: 'M.M.R.（米西利斯研究开发部门）成员', org: '方舟·米西利斯 M.M.R.', bio: '隶属米西利斯研发部门 M.M.R. 的技术人员/研究员妮姬，艾瑟儿的同事，参与装备维护、技术支援与各类研究任务。', rel: '在后方与装备技术上支援过主角团的技术人员。' }],
    relations: [{ at: 'm12', to: 'syuen', label: '米西利斯体系内的研究员' }]
  },
  {
    id: 'cinderella', group: 'oldtales', match: ['灰姑娘'], visName: '灰姑娘',
    stages: [{ at: 'm32', name: '灰姑娘', role: '远古故事（Old Tales）童话型号', org: '远古故事 / 特殊旧世代型号', bio: '以“灰姑娘”为名的传奇旧世代妮姬型号，美貌绝伦、自称“美丽的化身”，拥有强大的战斗与特殊能力。与女神部队时代之前的远古故事密切相关。', rel: '主线32章后占据重要篇幅的旧世代核心角色。' }],
    relations: [
      { at: 'ev-oldtales', to: 'redshoes', label: '远古故事中的宿命对手/纠葛对象' },
      { at: 'ev-oldtales', to: 'grabe', label: '与格拉维有着重要羁绊' }
    ]
  },
  {
    id: 'redshoes', group: 'oldtales', match: ['红舞鞋'], visName: '红舞鞋',
    stages: [{ at: 'ev-oldtales', name: '红舞鞋', role: '远古故事（Old Tales）童话型号', org: '远古故事', bio: 'OLD TALES 中的核心人物之一，以童话“红舞鞋”命名的强大型号，与灰姑娘之间有着深刻而复杂的恩怨渊源。', rel: '理解灰姑娘与远古故事真相的关键人物。' }],
    relations: [{ at: 'ev-oldtales', to: 'cinderella', label: '宿命纠葛' }]
  },
  {
    id: 'grabe', group: 'oldtales', match: ['格拉维'], visName: '格拉维',
    stages: [{ at: 'm30', name: '格拉维', role: '神秘的古风/遗骸相关护卫角色', org: '与远古故事/灰姑娘渊源深', bio: '在主线第30章开始大量登场的角色，性格认真甚至有点古板，对远古故事和灰姑娘怀有极深的忠诚与敬意，是连接前史与现世的关键纽带。', rel: '誓死守护特定存在的忠仆/同伴。' }],
    relations: [{ at: 'ev-oldtales', to: 'cinderella', label: '最深的忠诚对象' }]
  },
  {
    id: 'littlemermaid', group: 'oldtales', match: ['小美人鱼'], visName: '小美人鱼',
    stages: [{ at: 'm41', name: '小美人鱼', role: '远古故事（Old Tales）童话型号', org: '远古故事', bio: '拥有“言灵”般特殊能力、性格纯真善良又充满想象力的童话型号，能力与水/海洋意象紧密相连。与灰姑娘、汉塞尔、葛丽特、艾比等人是同伴。', rel: '后期主线与相关活动中不可或缺的温柔战力。' }],
    relations: [{ at: 'm41', to: 'cinderella', label: '并肩作战的远古故事伙伴' }]
  },
  {
    id: 'leviathan_beast', group: 'heretic', match: ['利维坦', '利维'], visName: '利维坦',
    stages: [{ at: 'm32', name: '利维坦（利维）', role: '与“四兽”/黑水力量相关的特殊强敌', org: '特殊敌对势力（与莱彻女王计划有深层关系）', bio: '从主线第32章起持续给主角团带来巨大威胁的强大存在，操纵黑水/液体般的力量，本质与莱彻女王、异端者体系有深层关联。与她相关的前因后果在 MUDFISH 与 UNBREAKABLE SPHERE 中有重要补充。', rel: '主线中期以后最棘手的强敌之一。' }],
    relations: [{ at: 'm37', to: 'ziz', label: '同属被统称为“兽”的特殊阵营关联' }]
  },
  {
    id: 'ziz', group: 'heretic', match: ['席兹'], visName: '席兹',
    stages: [{ at: 'm37', name: '席兹', role: '四兽/比斯特（Beasts）相关存在', org: '特殊势力', bio: '主线第37章起活跃的特殊存在，拥有超越普通莱彻的战斗力与独特性格，与利维坦等“兽”系角色同属后期主线的关键群像。', rel: '后期主线的重要角色/敌手。' }],
    relations: [{ at: 'm41', to: 'bahamut', label: '与巴哈姆特等存在密切关联' }]
  },
  {
    id: 'bahamut', group: 'heretic', match: ['巴哈姆特'], visName: '巴哈姆特',
    stages: [{ at: 'm41', name: '巴哈姆特', role: '特殊强大存在（四兽/比斯特体系）', org: '特殊势力', bio: '第41章起在主线中发挥重要作用的庞大力量存在，与席兹、利维坦等人的动向密切相关。', rel: '后期战场上的重要变量。' }],
    relations: [{ at: 'm41', to: 'ziz', label: '同类存在' }]
  }
];

PERSONS_EXTRA.push({
  id: 'nayuta', group: 'pilgrim', match: ['娜由塔'], visName: '娜由塔',
  stages: [{ at: 'm39', name: '娜由塔', role: '开拓者部队成员（超然僧侣）', org: '朝圣者·开拓者部队', bio: '悠然闲适、谈吐从容的僧侣气质妮姬，隶属开拓者部队。她曾是神秘组织 D.E.E.P. 的一员，被驱逐后加入了开拓者部队。第39章后在主线与伊甸、女王相关的冲突中扮演重要角色。', rel: '实力高深莫测、立场值得依赖的朝圣者强者。' }],
  relations: [{ at: 'm39', to: 'johan', label: '与伊甸及塞西尔等人有旧交情' }, { at: 'm40', to: 'crown', label: '与皇冠等人存在交集' }]
});
