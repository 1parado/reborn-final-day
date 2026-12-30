/* 重生：期末前一天 —— 数值与文案配置 */
window.GAME_DATA = (function () {
  'use strict';

  const MAX = 10;
  const PASS = 6;

  /* 图片走 jsDelivr；CDN 报错或长时间无响应时回退到仓库内的相对路径 */
  const ASSET_BASE = 'https://cdn.jsdelivr.net/gh/1parado/reborn-final-day@main/';
  const asset = function (p) { return ASSET_BASE + p; };
  const fallback = function (img) {
    if (img.src.indexOf(ASSET_BASE) === 0) img.src = img.src.slice(ASSET_BASE.length);
  };
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') fallback(e.target);
  }, true);
  const pending = new WeakMap();
  setInterval(function () {
    const imgs = document.images, now = Date.now();
    for (let i = 0; i < imgs.length; i++) {
      if (imgs[i].complete) continue;
      if (!pending.has(imgs[i])) { pending.set(imgs[i], now); continue; }
      if (now - pending.get(imgs[i]) >= 6000) fallback(imgs[i]);
    }
  }, 2000);

  const SLOTS = [
    {
      id: 's1', time: '07:00', name: '早起', scene: 'assets/scene/s1.webp',
      desc: '闹钟响了。距离考试还有 22 小时，枕头在挽留你。',
      options: [
        { t: '早起背题', type: 'study', score: 1, energy: -1, fb: '冷水洗脸，翻开高数。字都认识，合起来不认识。', face: 'normal' },
        { t: '赖床回笼觉', type: 'rest', energy: 1, fb: '再睡五分钟。……睁眼已经是半小时后。', face: 'sleepy' },
        { t: '定三个闹钟，起来押题', type: 'study', need: 1, score: 2, energy: -1, fb: '上一世的记忆在发光：这题，上次考过！', face: 'happy' }
      ]
    },
    {
      id: 's2', time: '08:00', name: '上午课', scene: 'assets/scene/s2.webp',
      desc: '早八高数课。老师在讲台上输出，同学在座位上输入。',
      options: [
        { t: '认真听讲', type: 'study', score: 1, energy: -1, fb: '居然听懂了三个字，可喜可贺。', face: 'normal' },
        { t: '上课打游戏', type: 'play', score: -1, mood: 1, fb: '低头开黑，抬头心虚。刺激是刺激，就是有点贵。', face: 'slacking' },
        { t: '坐后排打瞌睡', type: 'rest', energy: 1, mood: -1, fb: '睡得很香，就是梦里也在被点名。', face: 'sleepy' }
      ]
    },
    {
      id: 's3', time: '12:00', name: '午休', scene: 'assets/scene/s3.webp',
      desc: '食堂人山人海。吃饱了才有力气学习，这话没毛病。',
      options: [
        { t: '小睡 20 分钟', type: 'rest', energy: 3, fb: '20 分钟精准睡眠，醒来像重启成功。', face: 'happy' },
        { t: '刷短视频', type: 'play', score: -1, mood: 1, fb: '只刷五分钟……抬头，半小时没了。', face: 'slacking' },
        { t: '边吃边背重点', type: 'study', score: 1, energy: -1, fb: '饭在嘴里，题在眼里，消化不良。', face: 'normal' }
      ]
    },
    {
      id: 's4', time: '14:00', name: '下午自习', scene: 'assets/scene/s4.webp',
      desc: '图书馆座无虚席。空气里都是别人卷的味道。',
      options: [
        { t: '自习刷题', type: 'study', score: 1, energy: -1, fb: '刷了 20 道，对了一半。另一半就当练手速。', face: 'normal' },
        { t: '和室友开黑', type: 'play', score: -1, mood: 1, fb: '赢了游戏，输了进度。队友说下把赢回来。', face: 'slacking' },
        { t: '借学霸的笔记', type: 'study', need: 2, score: 2, energy: -1, fb: '学霸的笔记像开了天眼，重点全在红圈里。', face: 'happy' }
      ]
    },
    {
      id: 's5', time: '17:00', name: '傍晚', scene: 'assets/scene/s5.webp',
      desc: '下课铃响。夕阳把操场染成了橘子汽水味。',
      options: [
        { t: '问老师题', type: 'study', score: 1, energy: -1, mood: 1, fb: '老师说你思路很清奇——清奇地错。', face: 'normal' },
        { t: '操场散步', type: 'rest', energy: 1, mood: 1, fb: '绕操场走了两圈，烦恼没少，腿先累了。', face: 'happy' },
        { t: '和同学吐槽考试', type: 'rest', mood: 2, fb: '骂完考试神清气爽，复习进度毫发无伤。', face: 'slacking' }
      ]
    },
    {
      id: 's6', time: '19:00', name: '晚自习', scene: 'assets/scene/s6.webp',
      desc: '晚自习的教室，只有翻书声和你的心跳。',
      options: [
        { t: '整理错题', type: 'study', score: 1, energy: -1, fb: '错题本越写越厚，安全感越写越薄。', face: 'normal' },
        { t: '继续打游戏', type: 'play', score: -1, mood: 1, fb: '再输一把就学。……已经输了四把。', face: 'slacking' },
        { t: '蒙重点', type: 'gamble', energy: -1, fbHit: '蒙对了！这就是学霸的直觉（并不）。', fbMiss: '押题押到大题第一问，答案只有一个字：略。', face: 'normal' }
      ]
    },
    {
      id: 's7', time: '22:00', name: '深夜', scene: 'assets/scene/s7.webp',
      desc: '夜深了。台灯是房间里唯一的光，也是你的同伙。',
      options: [
        { t: '熬夜突击', type: 'study', score: 1, energy: -2, mood: -1, fb: '咖啡续命，脑子已经不续了。', face: 'sleepy' },
        { t: '早睡保精力', type: 'rest', energy: 2, mood: 1, fb: '关灯，闭眼。明天还要考试，不能先猝死。', face: 'happy' },
        { t: '吃夜宵顺便刷手机', type: 'play', score: -1, energy: 1, mood: 2, fb: '泡面加肠，深夜食堂。热量是能量，没毛病。', face: 'slacking' }
      ]
    },
    {
      id: 's8', time: '23:30', name: '睡前', scene: 'assets/scene/s8.webp',
      desc: '最后半小时。明天上午九点，开考。',
      options: [
        { t: '睡前过一遍笔记', type: 'study', score: 1, energy: -1, mood: -1, fb: '睡前看一遍，梦里全忘光，但求心安。', face: 'anxious' },
        { t: '倒头就睡', type: 'rest', energy: 1, fb: '沾枕头就着，一夜无梦。', face: 'sleepy' },
        { t: '听歌放空', type: 'rest', mood: 2, fb: '戴上耳机，什么都不想。这二十分钟属于自己。', face: 'happy' }
      ]
    }
  ];

  /* kind: good 好事件 / bad 坏事件 / mixed 有好有坏。cond(S) 返回 false 时本局不出现。 */
  const EVENTS = [
    {
      id: 'rollcall', kind: 'mixed', title: '老师抽查', face: 'shocked',
      text: '老师突然点名：「这位同学，这道题怎么做？」',
      choices: [{
        t: '站起来回答',
        roll: function () {
          return Math.random() < 0.5
            ? { score: 1, fb: '你一顿输出，居然全对。全班鼓掌三秒。', face: 'happy' }
            : { score: -1, fb: '你站起来，大脑一片空白，只憋出一句：「我……我选 C。」', face: 'shocked' };
        }
      }]
    },
    {
      id: 'invite', kind: 'mixed', title: '室友开黑邀请', face: 'normal',
      text: '室友探头：「兄弟，来一把？就一把。」',
      choices: [
        { t: '拒绝', mood: -1, fb: '你忍痛拒绝了。室友叹气：「你变了。」', face: 'anxious' },
        { t: '接受', score: -1, mood: 1, fb: '「就一把。」……结果打到熄灯。', face: 'slacking' }
      ]
    },
    {
      id: 'push', kind: 'mixed', title: '手机推送', face: 'normal',
      text: '手机弹出一条推送：「你关注的主播开播了。」',
      choices: [
        { t: '刷十分钟', score: -1, mood: 1, fb: '只刷五分钟……抬头，半小时没了。', face: 'slacking' },
        { t: '放下手机', mood: -1, fb: '你忍住了，但心一直在痒。', face: 'anxious' }
      ]
    },
    {
      id: 'blackout', kind: 'mixed', title: '宿舍停电', face: 'shocked',
      text: '宿舍突然停电，整层楼一片漆黑。',
      cond: function (S) { return S.slot >= 5; },
      choices: [
        { t: '打着手电继续学', score: 1, energy: -1, fb: '手机手电筒的微光里，你学得格外认真。', face: 'normal' },
        { t: '趁机休息', energy: 1, fb: '停电是老天爷让你休息，不算偷懒。', face: 'slacking' }
      ]
    },
    {
      id: 'slump', kind: 'mixed', title: '摆烂冲动', face: 'anxious',
      text: '学不进去了。脑子里有个声音说：「算了，摆吧。」',
      cond: function (S) { return S.mood <= 3; },
      choices: [
        { t: '摆烂', score: -1, mood: 2, fb: '摆烂一时爽，一直摆一直爽。', face: 'slacking' },
        { t: '硬撑', energy: -1, mood: -1, fb: '你咬着牙继续。效率感人，姿态感人。', face: 'anxious' }
      ]
    },
    {
      id: 'takeaway', kind: 'good', title: '外卖到了', face: 'happy',
      text: '外卖到了。',
      choices: [{ t: '知道了', energy: 1, fb: '吃饱才有力气学。', face: 'happy' }]
    },
    {
      id: 'tutor', kind: 'good', title: '学霸讲题', face: 'happy',
      text: '学霸路过，顺手给你讲了一道大题。',
      choices: [{ t: '知道了', score: 1, fb: '原来这道题只要三步。你之前写了三十步。', face: 'happy' }]
    },
    {
      id: 'mom', kind: 'good', title: '妈妈的电话', face: 'happy',
      text: '妈妈打来电话：「考完试回家吃饭，给你炖汤。」',
      choices: [{ t: '知道了', mood: 2, fb: '你嘴上说「知道了」，眼眶有点热。', face: 'happy' }]
    },
    {
      id: 'auntie', kind: 'good', title: '食堂阿姨', face: 'happy',
      text: '今天食堂阿姨的手没抖。',
      choices: [{ t: '知道了', energy: 1, fb: '一勺红烧肉，稳稳落在你碗里。', face: 'happy' }]
    },
    {
      id: 'song', kind: 'good', title: '耳机里的燃曲', face: 'happy',
      text: '耳机里随机到一首燃曲。',
      choices: [{ t: '知道了', mood: 1, fb: '你觉得自己又行了，虽然只是三分钟热度。', face: 'happy' }]
    },
    {
      id: 'snack', kind: 'good', title: '室友的零食', face: 'happy',
      text: '室友分了你半包薯片。',
      choices: [{ t: '知道了', energy: 1, mood: 1, fb: '薯片是咸的，友谊是甜的。', face: 'happy' }]
    },
    {
      id: 'insomnia', kind: 'bad', title: '失眠', face: 'sleepy',
      text: '凌晨两点，你还在数羊。',
      cond: function (S) { return S.slot >= 4; },
      choices: [{ t: '知道了', energy: -1, fb: '羊越数越多，觉越数越少。', face: 'sleepy' }]
    },
    {
      id: 'anxiety', kind: 'bad', title: '考前焦虑', face: 'anxious',
      text: '你想起上次那张成绩单，手心开始出汗。',
      choices: [{ t: '知道了', mood: -1, fb: '心跳：每分钟 120 次。复习效率：0。', face: 'anxious' }]
    }
  ];

  const ENDINGS = {
    fail: {
      title: '又挂了', stamp: '不及格', face: 'crying', scene: 'assets/scene/s8.webp',
      comment: '该生对本课程的记忆，仍停留在「下学期一定好好学」。',
      text: '查分页面又白了一次。你盯着那个数字，忽然笑出声：原来上一次不是意外。但这一回，你记住了所有的坑。'
    },
    pass: {
      title: '低空飘过', stamp: '及格', face: 'happy', scene: 'assets/scene/s1.webp',
      comment: '低空飘过。建议保持，多一分浪费。',
      text: '你把成绩单截图发了朋友圈，配文只有三个字：尽力了。评论区一排「恭喜」，你终于睡了个好觉。'
    },
    good: {
      title: '这次终于没挂', stamp: '良好', face: 'happy', scene: 'assets/scene/title.webp',
      comment: '这次终于没挂，望戒骄戒躁。',
      text: '查完成绩你长舒一口气，甚至有点想笑。原来认真一天，真的能救回来。'
    },
    ace: {
      title: '奖学金预告', stamp: '满分', face: 'happy', scene: 'assets/scene/s9.webp',
      comment: '满分。奖学金答辩定于下周三，请准备 5 分钟 PPT。',
      text: '满分。导员在群里 @ 了你：「奖学金答辩，下周三，记得做 PPT。」你盯着屏幕，开始怀疑这到底是不是重生。'
    }
  };

  const PERKS = [
    { need: 1, text: '解锁「定三个闹钟」选项（+2 复习分）' },
    { need: 1, text: '选项上显示数值变化' },
    { need: 2, text: '解锁「借学霸的笔记」选项（+2 复习分）' },
    { need: 3, text: '开局自带 1 分复习分' }
  ];

  const INTRO = [
    { text: '查分页面加载了 3 秒。<br>高等数学：<b>58</b> 分。', btn: '……' },
    { text: '差 2 分。<br>室友拍了拍你的肩：「没事，补考见。」', btn: '……' },
    { text: '你闭上眼，脑子里只有一个念头——<br><b>如果能重来一天……</b>', btn: '重生' }
  ];

  const ADS = [
    '校园打印店：期末复习资料 8 折。',
    '图书馆占座小程序：帮你找到最后一个空位。',
    '食堂新品：枸杞拿铁，提神又养生。',
    '校园二手书：你的下一本教材，可能在隔壁班。'
  ];

  return {
    MAX: MAX, PASS: PASS, asset: asset,
    START: { energy: 7, mood: 6 },
    SLOTS: SLOTS, EVENTS: EVENTS, ENDINGS: ENDINGS, PERKS: PERKS, INTRO: INTRO, ADS: ADS
  };
})();
