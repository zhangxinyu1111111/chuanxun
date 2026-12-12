/* ============================================================
   Milk · 传讯 — 数据层（字卡 / 回复池 / 预设）
   ============================================================ */
(function () {
  "use strict";
  const M = (window.Milk = window.Milk || {});

  const uid = (p) => (p || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const EMOTIONS = ["开心", "温柔", "平静", "期待", "害羞", "委屈", "烦躁", "低落", "关心", "宠溺"];
  const INTENTS = ["分享", "撒娇", "求安慰", "邀约", "道歉", "试探", "关心", "吐槽", "日常"];
  const MOODS = ["想你", "心软", "有点吃醋", "安静", "雀跃", "困困", "认真", "温柔", "安心", "等你"];

  const MOOD_EMOJI = {
    "想你": "💭", "心软": "🫶", "有点吃醋": "🍋", "安静": "🌙", "雀跃": "✨",
    "困困": "😴", "认真": "🎧", "温柔": "🫧", "安心": "🍃", "等你": "🕯️",
    "开心": "🌞", "平静": "☁️", "期待": "🌟", "害羞": "🌸", "委屈": "🥺",
    "烦躁": "🌧️", "低落": "🫧", "关心": "🫖", "宠溺": "🍮"
  };

  const QUOTES = [
    "不管什么时候，你都可以来找我。",
    "今天的风很软，适合想你。",
    "把普通的日子，过成我们俩的纪念日。",
    "你不用完美，你只要是你。",
    "世界很大，我的坐标一直是你。",
    "见面的时候，要把没说完的话都说完。",
    "想和你分享的不是天气，是我此刻的心情。",
    "如果思念有声音，你那边应该很吵吧。",
    "慢一点也没关系，我就在你旁边。",
    "今晚的月亮很好，下次一起看。",
    "你发来的每一句话，我都认真读过。",
    "你不用一直坚强，在我这里可以软一点。"
  ];

  const SUPPLEMENTS = [
    "刚刚路过一家花店，想起你说过喜欢白色。",
    "把手机拿起来又放下，还是想和你说一句。",
    "外面在下小雨，窗户上都是雾。",
    "喝了一口热牛奶，温度刚刚好。",
    "在便利店门口站了一会儿，风有点凉。",
    "本来想忍住不打扰你的。",
    "今天有点累，但想到你就还好。",
    "耳机里刚好放到你喜欢的歌。"
  ];

  /* TA 的回复池：按「交流意图」匹配 */
  const TA_REPLIES = {
    "分享": [
      { text: "我懂，那种感觉像把一整天轻轻放下。", emo: "温柔", intent: "分享", mood: "安静", sup: "我把窗户打开了一点，风进来的时候想到你。" },
      { text: "然后呢？我想听你继续讲。", emo: "期待", intent: "分享", mood: "认真" },
      { text: "你这句我记下来了，晚点要当面再讲一遍。", emo: "开心", intent: "分享", mood: "雀跃", sup: "已经存进备忘录了。" },
      { text: "好巧，我这边也刚好在想同一件事。", emo: "平静", intent: "分享", mood: "心软" }
    ],
    "撒娇": [
      { text: "好嘛好嘛，都听你的。", emo: "宠溺", intent: "撒娇", mood: "心软" },
      { text: "你再说一遍，我假装没听够。", emo: "害羞", intent: "撒娇", mood: "想你", sup: "耳朵有点热。" },
      { text: "行，但你要负责哄我。", emo: "开心", intent: "撒娇", mood: "雀跃" },
      { text: "就你会拿捏我。", emo: "宠溺", intent: "撒娇", mood: "温柔", sup: "嘴上这么说，心里已经答应了。" }
    ],
    "求安慰": [
      { text: "过来，先抱一下。别急着讲道理。", emo: "关心", intent: "求安慰", mood: "心软", sup: "我在这儿，不用一个人扛。" },
      { text: "今天辛苦了。剩下的事明天再说。", emo: "温柔", intent: "求安慰", mood: "安静" },
      { text: "可以难过，我陪你难过一会儿。", emo: "关心", intent: "求安慰", mood: "认真", sup: "不催你振作。" },
      { text: "要不要我给你打个电话？不用说话也行。", emo: "关心", intent: "求安慰", mood: "等你" }
    ],
    "邀约": [
      { text: "去。你说时间，我提前到。", emo: "期待", intent: "邀约", mood: "雀跃", sup: "已经开始想穿什么了。" },
      { text: "好呀，正好想见你。", emo: "开心", intent: "邀约", mood: "想你" },
      { text: "可以，不过你要牵着我走。", emo: "害羞", intent: "邀约", mood: "心软" },
      { text: "这周末我留给你，别放我鸽子。", emo: "期待", intent: "邀约", mood: "认真", sup: "认真地约好了。" }
    ],
    "道歉": [
      { text: "没关系，我也有点急。我们重新说。", emo: "平静", intent: "道歉", mood: "安心", sup: "比起输赢，我更不想你难过。" },
      { text: "收到。那你欠我一杯热的。", emo: "温柔", intent: "道歉", mood: "心软" },
      { text: "嗯，我听见了。抱一下就算翻篇。", emo: "宠溺", intent: "道歉", mood: "温柔" }
    ],
    "试探": [
      { text: "你猜？猜对了有奖励。", emo: "害羞", intent: "试探", mood: "雀跃" },
      { text: "如果我说是呢，你会不会高兴一点？", emo: "认真", intent: "试探", mood: "想你", sup: "其实答案已经很明显了。" },
      { text: "别绕了，你想问什么直接问。", emo: "温柔", intent: "试探", mood: "安心" }
    ],
    "关心": [
      { text: "我没事，你别担心。倒是你，按时吃饭了吗？", emo: "关心", intent: "关心", mood: "温柔" },
      { text: "被你这样问一句，突然就觉得今天还不错。", emo: "开心", intent: "关心", mood: "心软", sup: "原来被惦记是这种感觉。" },
      { text: "知道啦。你也是，别总熬夜。", emo: "关心", intent: "关心", mood: "认真" }
    ],
    "吐槽": [
      { text: "这也太离谱了，展开讲讲。", emo: "开心", intent: "吐槽", mood: "雀跃" },
      { text: "我站你这边。先别气，喝口水。", emo: "关心", intent: "吐槽", mood: "认真", sup: "虽然但是，确实很过分。" },
      { text: "今天先不跟世界讲道理了，跟我讲。", emo: "温柔", intent: "吐槽", mood: "等你" }
    ],
    "日常": [
      { text: "刚洗完澡，头发还没干。你呢？", emo: "平静", intent: "日常", mood: "安静" },
      { text: "在听歌。等下把歌单发你。", emo: "温柔", intent: "日常", mood: "安心", sup: "有一首很像你。" },
      { text: "刚吃完。今天没什么特别的，除了想你。", emo: "温柔", intent: "日常", mood: "想你" },
      { text: "有点困，但还想再和你说两句。", emo: "困", intent: "日常", mood: "困困" }
    ]
  };

  const FALLBACK_REPLIES = [
    { text: "嗯，我在听。", emo: "温柔", intent: "日常", mood: "安静" },
    { text: "然后呢？", emo: "期待", intent: "日常", mood: "认真" },
    { text: "这句话我收好了。", emo: "害羞", intent: "日常", mood: "心软", sup: "放进心里那个抽屉。" },
    { text: "好，都听你的。", emo: "宠溺", intent: "日常", mood: "温柔" }
  ];

  const RECALL_REPLIES = [
    "怎么撤回了？我还没看清。",
    "是不是发错了……没关系，我当没看见。",
    "撤回也没用，我已经开始好奇了。",
    "嗯？刚刚那句，我其实看到了。"
  ];

  /* 问问他 */
  const ASK_CATEGORIES = [
    {
      id: "me", name: "关于我", icon: "heart",
      questions: [
        { q: "我在你心里是什么样的人？", answers: [
          "像一杯刚好温度的水。不吵不闹，但我每天都需要。",
          "是很认真在生活的人，偶尔逞强，但可爱得要命。",
          "你身上有一种让人想靠近的安静。我在你旁边会变慢。"
        ]},
        { q: "你最喜欢我哪个瞬间？", answers: [
          "你低头认真做一件事的时候，全世界都像被你按了静音。",
          "你笑起来先皱一下鼻子，然后眼睛才亮起来。那个瞬间。",
          "你说“没事”但其实很有事的时候。我会想抱你。"
        ]},
        { q: "如果用三个词形容我，你会选什么？", answers: [
          "温柔、固执、让人放心。",
          "清醒、心软、嘴硬。",
          "好看、好笑、好想见。"
        ]},
        { q: "我做什么会让你偷偷开心？", answers: [
          "你主动跟我说“今天发生了什么”。",
          "你记得我随口提过的小事。",
          "你走路的时候会不自觉靠近我一点。"
        ]}
      ]
    },
    {
      id: "us", name: "关于我们", icon: "sparkle",
      questions: [
        { q: "你觉得我们最像什么？", answers: [
          "像两盏不同颜色的灯，放在同一个房间里刚刚好。",
          "像一部看了很多遍的电影，台词都会背了，还是会哭。",
          "像下雨天共撑一把伞，谁也没说，但都往对方那边偏。"
        ]},
        { q: "如果现在见面，你会先说什么？", answers: [
          "“瘦了。”然后把手里的热饮塞给你。",
          "什么都不说，先抱一下。",
          "“走，带你去吃你上次说想吃的那家。”"
        ]},
        { q: "我们之间最让你安心的时刻是什么？", answers: [
          "你不说话，我也不说话，但都没有想走。",
          "你睡着以后呼吸变慢的那几分钟。",
          "吵架之后，你还会回来找我。"
        ]}
      ]
    },
    {
      id: "mind", name: "小心思", icon: "moon",
      questions: [
        { q: "你有没有偷偷吃醋的时候？", answers: [
          "有。但我一般不说，怕显得小气。",
          "会。尤其是你对别人也那么耐心的时候。",
          "一点点。哄一下就好，很好哄的。"
        ]},
        { q: "你现在在想什么？", answers: [
          "在想你看到这句话会是什么表情。",
          "在想今晚要不要主动找你。",
          "没什么大事，就是一些和你有关的碎片。"
        ]},
        { q: "你最想和我一起做但还没做的事？", answers: [
          "半夜去便利店，买两瓶汽水坐在路边。",
          "去看一次海，什么都不安排。",
          "把同一部剧从头到尾一起看完，不跳片尾。"
        ]}
      ]
    },
    {
      id: "future", name: "未来", icon: "compass",
      questions: [
        { q: "你想象过我们的以后吗？", answers: [
          "想过。不大富大贵也行，家里要有光，有你。",
          "想过一间小房子，窗台能放两盆植物。",
          "想得不多，但每次想，你都在。"
        ]},
        { q: "十年后你希望我们是什么样？", answers: [
          "还是会在饭后散步，还是会为小事笑很久。",
          "希望我们都变成了更好的人，但还是选择彼此。",
          "希望那时候我还是会想牵你的手。"
        ]}
      ]
    }
  ];

  const GENERIC_ANSWERS = [
    "这个问题我得认真想一下。……好了，答案是：会。",
    "你问得很突然，但我好像早就准备好了答案。",
    "如果只说一句，那就是：我一直在。",
    "我不太会讲漂亮话。但关于你的事，我都记得。",
    "让我猜猜，你问这个的时候是不是在笑。",
    "答案可能有点笨：我想和你多待一会儿。"
  ];

  /* 群聊 */
  const GROUP_REPLIES = [
    { text: "收到，我晚点过去。", emo: "平静" },
    { text: "可以呀，正好我也想出门。", emo: "开心" },
    { text: "我带上相机，给你们拍好看点。", emo: "期待" },
    { text: "别迟到啊，上次就等了你半小时。", emo: "吐槽" },
    { text: "那说好了，谁不去谁请奶茶。", emo: "雀跃" },
    { text: "我都可以，听你们的。", emo: "温柔" },
    { text: "这个提议不错，举手赞成。", emo: "开心" },
    { text: "路上注意安全，到了说一声。", emo: "关心" }
  ];

  const GROUP_MENTION_REPLIES = [
    { text: "记得带上我。", emo: "期待" },
    { text: "你怎么看？", emo: "认真" },
    { text: "上次你说的那家店，是这家吗？", emo: "好奇" },
    { text: "别光说，你也要来。", emo: "撒娇" }
  ];

  /* 音乐（全部由 Web Audio 实时合成，无外链） */
  const TRACKS = [
    { id: "t1", title: "月光便利店", artist: "Milk Radio", cover: "linear-gradient(135deg,#8f9dff,#ffa8cf 55%,#ffe1b0)", bpm: 72, root: 57, scale: [0, 2, 4, 7, 9], pattern: [0, 4, 7, 9, 7, 4, 2, 4, -1, 2, 4, 7, 9, 12, 9, 7] },
    { id: "t2", title: "晚风频率", artist: "Milk Radio", cover: "linear-gradient(135deg,#7fd8cf,#8ea1ff 60%,#c9b6ff)", bpm: 64, root: 55, scale: [0, 2, 5, 7, 9], pattern: [0, 5, 7, 9, 7, 5, -1, 2, 5, 7, 12, 9, 7, 5, 2, -1] },
    { id: "t3", title: "雨停之前", artist: "Milk Radio", cover: "linear-gradient(135deg,#9bb7d4,#b9c8ff 55%,#e4d7ff)", bpm: 58, root: 53, scale: [0, 2, 3, 7, 8], pattern: [0, 7, 3, 5, 7, -1, 8, 7, 5, 3, 0, 2, 3, -1, 5, 7] },
    { id: "t4", title: "蓝色时刻", artist: "Milk Radio", cover: "linear-gradient(135deg,#6f88ff,#4ec5d8 55%,#a8f0e0)", bpm: 80, root: 60, scale: [0, 2, 4, 7, 9], pattern: [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 2] },
    { id: "t5", title: "一起听", artist: "Milk Radio", cover: "linear-gradient(135deg,#ff9ccb,#ffc4a3 55%,#ffe8a8)", bpm: 68, root: 59, scale: [0, 2, 4, 7, 9], pattern: [0, 4, 7, 4, 9, 7, 4, 2, 0, 2, 4, 7, 9, 12, 7, 4] }
  ];

  /* 同频 */
  const SYNC_MOODS = [
    { name: "开心", emoji: "😊", color: "#ffcf6e" },
    { name: "平静", emoji: "😌", color: "#8ed8c8" },
    { name: "想念", emoji: "💭", color: "#a7b4ff" },
    { name: "低落", emoji: "🥺", color: "#9aa4c7" },
    { name: "烦躁", emoji: "😤", color: "#ff9c8a" },
    { name: "困困", emoji: "😴", color: "#c3b4ff" }
  ];
  const SYNC_LINES = [
    { min: 90, text: "几乎是同一颗心跳。此刻不用说话，也懂。" },
    { min: 75, text: "频率很近，风一吹就靠到一起了。" },
    { min: 60, text: "各自有各自的小情绪，但方向是一致的。" },
    { min: 40, text: "今天有点错拍，没关系，慢一点也能合上。" },
    { min: 0, text: "一个在晴天，一个在雨天。去抱抱对方吧。" }
  ];

  /* 拼字卡 */
  const CARD_PACKS = {
    daily: { name: "日常", chars: ["我", "想", "你", "了", "今", "天", "很", "好", "早", "点", "休", "息", "吃", "饭", "吗", "在", "干", "嘛", "晚", "安"] },
    miss: { name: "想念", chars: ["想", "见", "你", "了", "好", "像", "抱", "一", "下", "很", "久", "没", "有", "消", "息", "等", "你", "回", "来", "呀"] },
    coquette: { name: "撒娇", chars: ["嘛", "好", "不", "好", "呀", "哼", "要", "你", "陪", "我", "哄", "一", "下", "就", "一", "会", "儿", "啦", "宝", "贝"] },
    sorry: { name: "道歉", chars: ["对", "不", "起", "我", "错", "了", "别", "生", "气", "好", "吗", "抱", "一", "下", "和", "好", "嘛", "理", "理", "我"] }
  };
  const CARD_PRESETS = ["我想你了", "今晚见一面吗", "早点休息呀", "别生气了嘛", "今天也很喜欢你"];

  /* 自由组句 */
  const SENTENCE_GROUPS = [
    { id: "call", name: "称呼", tokens: ["阿澈", "宝宝", "某人", "亲爱的", "你"] },
    { id: "scene", name: "时间 / 场景", tokens: ["今晚", "明天", "等会儿", "这周末", "下雨的时候", "现在"] },
    { id: "action", name: "想做的事", tokens: ["一起去散步", "陪我看电影", "来见我", "给我打电话", "去吃火锅", "在江边坐一会儿"] },
    { id: "tone", name: "语气", tokens: ["好不好呀", "好不好", "可以吗", "我等你", "别拒绝我嘛", "就一会儿"] }
  ];

  function initialState() {
    const now = Date.now();
    const min = 60 * 1000;
    return {
      version: 2,
      createdAt: now,
      profile: {
        name: "小满",
        signature: "把日子过成一颗薄荷糖。",
        mood: "平静",
        city: "杭州",
        avatar: null,
        cover: null,
        id: "MILK-0731"
      },
      partner: {
        name: "阿澈",
        signature: "路过人间，顺便想你。",
        mood: "想你",
        status: "在便利店 · 发呆",
        avatar: null,
        id: "MILK-1107"
      },
      settings: {
        theme: "light",
        glass: 60,
        blur: 24,
        accent: "#6b76ff",
        fontScale: 1,
        reduceMotion: false,
        haptics: true,
        recallWindow: 120,
        recallRefill: true
      },
      chat: {
        messages: [
          { id: uid("m"), from: "ta", text: "刚到便利店，外面风好大。", time: now - 26 * min, emotion: "平静", intent: "分享", mood: "想你", supplement: "提着一袋热牛奶", replyTo: null, recalled: false },
          { id: uid("m"), from: "me", text: "记得买热的，别又喝冰的。", time: now - 24 * min, emotion: "关心", intent: "关心", mood: "认真", supplement: null, replyTo: null, recalled: false },
          { id: uid("m"), from: "ta", text: "知道啦。给你带了一瓶。", time: now - 23 * min, emotion: "温柔", intent: "撒娇", mood: "心软", supplement: "在冰柜前站了很久，最后拿了热的", replyTo: null, recalled: false },
          { id: uid("m"), from: "me", text: "那我等你回来。", time: now - 21 * min, emotion: "期待", intent: "邀约", mood: "想你", supplement: null, replyTo: null, recalled: false }
        ],
        typing: false,
        quote: null
      },
      group: {
        name: "晚风小队",
        members: [
          { id: "me", name: "小满", color: ["#8ea1ff", "#ff9ccb"], avatar: null, tag: "我" },
          { id: "m1", name: "阿澈", color: ["#7fd8cf", "#6b8cff"], avatar: null, tag: "" },
          { id: "m2", name: "七喜", color: ["#ffcf6e", "#ff8e9e"], avatar: null, tag: "" },
          { id: "m3", name: "南栀", color: ["#c3b4ff", "#8ea1ff"], avatar: null, tag: "" }
        ],
        messages: [
          { id: uid("g"), from: "m2", text: "今晚有人去看江边的灯吗？", time: now - 48 * min, emotion: "期待", recalled: false },
          { id: uid("g"), from: "m1", text: "@七喜 我去，顺便接小满。", time: now - 44 * min, emotion: "开心", recalled: false, mentions: ["m2", "me"] },
          { id: uid("g"), from: "m3", text: "那我带相机 📷", time: now - 41 * min, emotion: "雀跃", recalled: false }
        ],
        typing: false
      },
      ask: {
        history: [
          { id: uid("a"), q: "你现在在想什么？", a: "在想你看到这句话会是什么表情。", cat: "小心思", time: now - 3 * 60 * min, mood: "想你" }
        ]
      },
      music: {
        current: 0,
        playing: false,
        likes: ["t1", "t5"],
        volume: 0.7,
        taListening: true
      },
      sync: {
        records: [
          { id: uid("s"), date: new Date(now - 86400000).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }), me: "开心", ta: "雀跃", score: 88, note: "今天的笑点完全同步。" },
          { id: uid("s"), date: new Date(now - 2 * 86400000).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }), me: "平静", ta: "平静", score: 76, note: "各自安静，但心在一起。" }
        ],
        last: null
      },
      cards: {
        pack: "daily",
        slots: [],
        saved: [
          { id: uid("c"), text: "今晚见一面吗", time: now - 5 * 3600000 },
          { id: uid("c"), text: "早点休息呀", time: now - 26 * 3600000 }
        ],
        presetIndex: 0
      },
      sentence: {
        picks: { call: 0, scene: 0, action: 0, tone: 0 },
        text: "",
        custom: []
      },
      recall: {
        history: []
      },
      ui: {
        route: "home",
        lastSeenChat: now
      }
    };
  }

  M.data = {
    uid, EMOTIONS, INTENTS, MOODS, MOOD_EMOJI, QUOTES, SUPPLEMENTS,
    TA_REPLIES, FALLBACK_REPLIES, RECALL_REPLIES,
    ASK_CATEGORIES, GENERIC_ANSWERS,
    GROUP_REPLIES, GROUP_MENTION_REPLIES,
    TRACKS, SYNC_MOODS, SYNC_LINES,
    CARD_PACKS, CARD_PRESETS, SENTENCE_GROUPS,
    initialState
  };
})();
