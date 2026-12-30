// 阅读主脊柱：主线 00-50 章 + 分级穿插的关联活动/番外
// 顺序依据 GameKee updateOrder（官方推出顺序）与主线人物登场证据调整；D-OUTSIDERS 依据克拉乌/毒蛇主线16章剧情插在第16章后。
export const TIER_A_EVENTS = [
  {
    id: 'ev-overzone', label: '半周年大型活动', title: 'OVER ZONE · 记忆与遗忘',
    sourceIds: ['timeline-2001', 'timeline-2002'],
    placeAfterMain: 20, order: 305,
    reason: '桃乐丝与女神部队的过去、皮娜与奥斯华；直接决定主线19–26章伊甸与桃乐丝行为动机。'
  },
  {
    id: 'ev-redash', label: '一周年大型活动', title: 'RED ASH · 不熄之红',
    sourceIds: ['timeline-2003', 'timeline-2004'],
    placeAfterMain: 26, order: 385,
    reason: '官方25–26章同期推出：小红帽、女神部队与莉莉维丝/桃乐丝往事，解释后续玛丽安、拉毗与女神部队关系。'
  },
  {
    id: 'ev-lastkingdom', label: '1.5周年大型活动', title: 'LAST KINGDOM · 最后王国',
    sourceIds: ['timeline-2009', 'timeline-2010'],
    placeAfterMain: 30, order: 495,
    reason: '皇冠、钟鸣、吉洛、茵迪维利亚与玛丽安线；皇冠/钟鸣见主线25–26章，茵迪维利亚/吉洛贯穿主线后期。'
  },
  {
    id: 'ev-oldtales', label: '二周年大型活动', title: 'OLD TALES · 远古故事',
    sourceIds: ['timeline-2012', 'timeline-2013'],
    placeAfterMain: 32, order: 555,
    reason: '灰姑娘、红舞鞋、艾比、汉塞尔与小美人鱼、奥斯华；官方位置卡在第32章与第33章灰姑娘主线爆发之间。'
  },
  {
    id: 'ev-footstep', label: '重点前传活动', title: 'FOOTSTEP, WALK, RUN · 足迹、前行、奔跑',
    sourceIds: ['timeline-2014'],
    placeAfterMain: 34, order: 590,
    reason: '拉毗与小红帽的过去、英格丽与方舟早期计划；主角拉毗身世主线。'
  },
  {
    id: 'ev-unbreakable', label: '2.5周年大型活动', title: 'UNBREAKABLE SPHERE · 不破之球',
    sourceIds: ['timeline-2018', 'timeline-2019'],
    placeAfterMain: 36, order: 675,
    reason: '米哈拉/尤妮在第23–24章后主线一度消失的后续、利维坦与小美人鱼/莫莉，直接回收主线32–36章伏笔。'
  },
  {
    id: 'ev-goddessfall', label: '三周年大型活动', title: 'GODDESS FALL · 女神陨落',
    sourceIds: ['timeline-2027', 'timeline-2028'],
    placeAfterMain: 42, order: 845,
    reason: '女王降临伊甸、玛丽安、娜由塔、莉贝雷利奥、魔镜；直接承接主线第43–46章大战。'
  },
  {
    id: 'ev-arkguardian', label: '核心前史活动', title: 'ARK GUARDIAN · 方舟守卫者',
    sourceIds: ['timeline-2029'],
    placeAfterMain: 42, order: 860,
    reason: '莉莉维丝、奥斯华、桃乐丝与女神部队建队/方舟起源补完，交代白雪公主、红莲等人的信念根源。'
  },
  {
    id: 'ev-staranis', label: '主角前史活动', title: 'STAR ANIS · 超级巨星阿妮斯',
    sourceIds: ['timeline-2037', 'timeline-2038'],
    placeAfterMain: 46, order: 925,
    reason: '阿妮斯偶像生涯前史、马士丁与汉森，及敏特/普莉卡（主线38–42章出场角色）相关背景。'
  },
  {
    id: 'ev-gingerbread', label: '旧世代主线后日谈活动', title: 'GINGERBREAD HOUSE · 姜饼屋',
    sourceIds: ['timeline-3005'],
    placeAfterMain: 48, order: 1040,
    reason: '小美人鱼与汉塞尔、葛丽特、灰姑娘在轨道电梯战后的去向，紧接第48–49章间的前史角色线。'
  },
  {
    id: 'ev-marian', label: '四周年大型活动', title: 'MARIA-n',
    sourceIds: ['timeline-2047', 'timeline-2048'],
    placeAfterMain: 50, order: 1075,
    reason: '官方与第49–50章同期推出的玛丽安全语音大型活动，完整交代玛丽安与玛丽亚博士/阿尼克的终局线。'
  }
];

export const TIER_B_EVENTS = [
  {
    id: 'evb-doutsiders', label: '补充精编·外缘区背景', title: "D-OUTSIDERS",
    sourceIds: ['album-1005101'],
    placeAfterMain: 16, order: 235, focus: '外缘区生态、毒蛇/豺狼/克拉乌的立场与性格（对应主线16、23–24、39–40章）。',
    reason: '克拉乌与毒蛇在主线16、23–24章大幅活跃，此篇交代她们在外缘区的根基与行事逻辑。'
  },
  {
    id: 'evb-newsword', label: '补充精编·红莲前史', title: 'NEW YEAR, NEW SWORD',
    sourceIds: ['timeline-2005'],
    placeAfterMain: 26, order: 400, focus: '红莲与姐姐蔷花的过去、剑术与信念来源。',
    reason: '补全女神部队核心角色红莲的人类时期与姐妹羁绊。'
  },
  {
    id: 'evb-dirtybackyard', label: '补充精编·地下与外缘区', title: 'DIRTY BACKYARD',
    sourceIds: ['timeline-2006'],
    placeAfterMain: 26, order: 410, focus: '牡丹、樱花、舒格与迷雾之穴/外缘区势力格局，聚焦与主线22–24、44章相关的主干。',
    reason: '牡丹与樱花在主线22–24章及44章大量登场，此篇补足地下世界与迷雾之穴背景。'
  },
  {
    id: 'evb-secondaffection', label: '官方番外 Side Story', title: 'SECOND AFFECTION',
    sourceIds: ['timeline-3000'],
    placeAfterMain: 28, order: 460, focus: '白雪公主、红莲、长发公主带着玛丽安行动的过程与玛丽安状态变化。',
    reason: '官方番外，卡在第28章与第29章之间，衔接玛丽安线的过渡。'
  },
  {
    id: 'evb-wordless', label: '官方番外 Side Story', title: 'WORDLESS',
    sourceIds: ['timeline-3001'],
    placeAfterMain: 30, order: 540, placeBeforeNode: 'ev-oldtales', focus: '米哈拉、尤妮、玛娜的处境与彼此关系（接续主线23–24章米哈拉/尤妮线）。',
    reason: '米哈拉与尤妮在主线23–24章后长期未交代，官方番外补她们的中间经历与玛娜的关系。'
  },
  {
    id: 'evb-wisdomspring', label: '补充精编·玛娜与智恩', title: 'WISDOM SPRING',
    sourceIds: ['timeline-2015'],
    placeAfterMain: 34, order: 610, focus: '只取玛娜、智恩与米西利斯相关的设定/人物主干，纯日常压缩带过。',
    reason: '玛娜在主线31–34章活跃，智恩在主线41–44章扮演关键角色。'
  },
  {
    id: 'evb-mudfish', label: '官方番外 Side Story', title: 'MUDFISH · 泥鳅',
    sourceIds: ['timeline-3002'],
    placeAfterMain: 36, order: 660, placeBeforeNode: 'ev-unbreakable', focus: '利维/利维坦、小美人鱼、米哈拉/尤妮与利维坦力量的来龙去脉。',
    reason: '紧接在 UNBREAKABLE SPHERE 之前的官方番外，解释利维坦与米哈拉线的关联，为周年大活动打底。'
  },
  {
    id: 'evb-edenspear', label: '官方番外 Side Story', title: 'EDEN SPEAR · 伊甸之枪',
    sourceIds: ['timeline-3003'],
    placeAfterMain: 40, order: 810, focus: '约翰、娜由塔、塞西尔、继承者与尼希利斯塔、莉贝雷利奥、玛丽安的行动。',
    reason: '官方番外，卡在第40–41章与女神陨落之间，交代伊甸阵营与莉贝雷利奥动向。'
  },
  {
    id: 'evb-enterheaven', label: '补充精编·E.H.与方舟暗线', title: 'ENTER HEAVEN',
    sourceIds: ['timeline-2035'],
    placeAfterMain: 44, order: 881, focus: 'E.H. 的身份与目的、毒蛇/克拉乌/英格丽相关段落。',
    reason: 'E.H. 在主线39–45章及49–50章频繁登场，此篇揭示她的背景与极乐净土关联。'
  },
  {
    id: 'evb-prettypstar', label: '补充精编·马士丁与奥斯华', title: 'PRETTY STAR',
    sourceIds: ['timeline-3004'],
    placeAfterMain: 44, order: 890, focus: '马士丁记忆中的过去、奥斯华与芙蕾西亚、阿妮斯明星梦与偶像生涯的关联。',
    reason: '官方番外，交代马士丁/奥斯华旧事与阿妮斯明星之路背景，为 STAR ANIS 铺垫。'
  },
  {
    id: 'evb-wavetoyou', label: '补充精编·小美人鱼与灰姑娘', title: 'WAVE TO YOU',
    sourceIds: ['timeline-2041', 'timeline-2042'],
    placeAfterMain: 46, order: 965, focus: '小美人鱼、灰姑娘、格拉维与玛律恰那互动的情感与设定主干，校园日常压缩。',
    reason: '小美人鱼与灰姑娘在主线41–50章持续登场，此篇补充她们的战后/日常情感线。'
  },
  {
    id: 'evb-projectmatis', label: '补充精编·米西利斯与墨提斯前史', title: 'PROJECT MATIS',
    sourceIds: ['timeline-2043'],
    placeAfterMain: 46, order: 980, focus: '舒恩与智恩的关系与过去、拉普拉斯/麦斯威尔/墨提斯计划起源，聚焦舒恩动机与米西利斯高层设定。',
    reason: '舒恩贯穿主线全程，智恩在主线41–44章是核心人物，此篇交代两人与墨提斯的源头。'
  },
  {
    id: 'evb-villainunion', label: '补充精编·比斯特与墨提斯', title: 'GREAT VILLAIN UNION',
    sourceIds: ['timeline-2044'],
    placeAfterMain: 48, order: 1010, focus: '席兹、利维坦、巴哈姆特、独一等比斯特/特殊个体与德雷克、麦斯威尔、灰姑娘的互动及设定信息。',
    reason: '席兹、巴哈姆特、独一在主线37–50章大量出场，此篇补充她们的个性与相互关系。'
  }
];

// 排除说明（会展示给读者，解释为什么跳过不影响主线理解）
export const EXCLUDED_GROUPS = [
  {
    group: '外部 IP 联动活动',
    items: ['BULLET X CHAINSAW（链锯人）', 'OUTER AUTOMATA（尼尔：自动人形）', 'Re:CIPE FOR YOU（Re:从零开始的异世界生活）', 'YOU CAN (NOT) EVADE / SECOND QUEST（新世纪福音战士，两次联动）', 'REBORN EVIL（生化危机）', 'MEMORIES TELLER（剑星/Stellar Blade）', 'LIE CAUSE RECOIL（莉可丽丝）', 'PERSONA ON FRONTLINE（女神异闻录）'],
    why: '跨界联动角色与主线世界观互不影响，跳过不会漏掉任何主线伏笔或人物关系。'
  },
  {
    group: '好感度 / 珍藏品 / 皮肤剧情 / 愚人节',
    items: ['好感度剧情 200 条（bond）', '珍藏品剧情（album-5 开头）', '皮肤专属剧情', '愚人节短篇与“雪地绿洲”活动房间/重复对话等 extra-* 条目', '测试与占位条目（EXTRA EVENT ANI TEST 等）'],
    why: '属于角色个人向或娱乐玩法内容。个别好感度虽补充人物性格，但不含理解主线因果必需的剧情。'
  },
  {
    group: '纯日常 / 部队单元剧活动',
    items: ['HIGHTECH TOY（墨提斯日常）', 'MIRACLE SNOW（N102/露菲圣诞篇，N102不在主线登场）', 'BRAND NEW YEAR', 'MAID IN VALENTINE / PERFECT MAID / FATAL MAID 等女仆日常', 'BOW-WOW PARADISE / NYA NYA PARADISE / LION HEART / SECRET GARDEN 等动物与园艺日常', 'CHERRY BLOSSOM / QUEEN\'S ORDER（黑道女王部队日常，主线22–23章内已有牡丹与樱花主线描写）', 'BUNNY X 777 / GOLDEN COIN RUSH / JINX PLAYER / COINS IN RUSH / COIN RUSH SHOWDOWN（金币之战赌场系列）', 'BLUEWATER ISLAND / NYA NYA 夏日 / SEA, YOU, AGAIN / BEAUTY FULL SHOT 等泳装夏日篇', 'SCHOOL OF LOCK / JUVENILE DAYS / COLORLESS / DAZZLING CUPID（学院日常）', 'A.C.P.U.! FREEZE! / A.C.P.U.! HO HO HOLD IT!（警察部队日常）', 'ALONE SURVIVOR / NEVERLAND（无极限部队生存/圣诞篇，鲁德米拉与爱丽丝在主线05–07章已有完整交代）', 'Re: 之外的 ONE MORE TIME / CLAY, MORE!（倒带部队）', 'LIFE AGAIN / ROMANTIC VALENTINE（健身/情人节日常）', 'ICE DRAGON SAGA（吉萝婷幻想RPG外传）', 'FOR REST / GLORY 之外的植物/工具部队短篇', 'GO! NINJA THIEF!（德尔塔忍者篇）', 'BLANK TICKET / TERMINUS TICKET（无限轨道列车短篇）', '2X2 LOVE（多分支恋爱冒险长篇）', 'B-SIDE IDOL / BITTER SPICE（敏特与普莉卡偶像短篇——二人主线38–42章自有完整剧情）', 'LITTLE WITCH TRICK / SKY ON THE ROCK（万圣节/单人短篇）'],
    why: '以部队搞笑日常、节日福利或特定小游戏玩法为主，与主线战争、异端者、女神部队和莱彻女王的因果链基本独立。'
  },
  {
    group: '与主线交点较小的现代支线活动',
    items: ['NO CALLER ID（第2章后的地面电话都市传说悬疑短篇，独立怪谈）', 'L.T.K -LICENSE TO KILL- / KILL THE LORD / LORD FOR JUSTICE（D 与 K 的杀手任务剧，二人主线仅14章少量出场）', 'BOOMS DAY / D.ARK HERO / BOOM! THE GHOST! / SIN EDITOR（伊莱格、特罗尼、阿尔卡娜等支线喜剧）', 'ARCANE ARCHIVE（阿尔卡娜卡牌怪盗支线）', 'NEW FLAVOR / TRUE FLAVOR（布蕾德与克劳斯特美食日常）', 'OVER THE HORIZON（索拉/西埃洛超地平线部队介绍；思凯在主线47–50章仅少量出场且有自我介绍）', 'GOOD WORLD（白鹤/莎拉等原创支线角色，未进入主线说话人列表）', 'ARK RANGER（方舟黑色游侠特摄英雄剧，与主线英雄主题平行但独立）'],
    why: '登场主力几乎不参与主线后续冲突，或主线登场时已自带身份说明，跳过不影响理解主线。'
  }
];
