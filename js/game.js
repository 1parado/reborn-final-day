(function () {
  'use strict';

  const D = window.GAME_DATA;
  const A = window.GAME_AUDIO;
  const SAVE_KEY = 'reborn-final-day-save-v1';

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  const icon = function (n) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"></use></svg>'; };
  const face = function (n) { return D.asset('assets/char/' + n + '.webp'); };
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const screen = $('#screen');
  const modalRoot = $('#modal-root');
  const fxLayer = $('#fx-layer');
  const soundBtn = $('#btn-sound');
  const hintBtn = $('#btn-hint');

  const TYPE_LABEL = { study: '学习', rest: '休息', play: '摸鱼', gamble: '押题' };
  const SHORT = { score: '分', energy: '精', mood: '心' };
  const FULL = { score: '复习分', energy: '精力', mood: '心态' };
  const KEYS = ['score', 'energy', 'mood'];

  let save = loadSave();
  let S = null;
  let busy = false;

  function loadSave() {
    const base = { regret: 0, cycle: 0, endings: {}, muted: false, lastScore: null };
    try { return Object.assign(base, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }
    catch (e) { return base; }
  }

  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* 无痕模式等场景下忽略 */ }
  }

  function newRun() {
    S = {
      score: save.regret >= 3 ? 1 : 0,
      energy: D.START.energy,
      mood: D.START.mood,
      slot: 0,
      turn: 0,
      sleepy: false,
      hint: save.regret >= 1,
      ended: false,
      reviveUsed: false,
      eventsSeen: 0,
      usedEvents: [],
      snapshot: null
    };
  }

  function syncSound() {
    A.setMuted(save.muted);
    soundBtn.innerHTML = icon(save.muted ? 'mute' : 'sound');
    soundBtn.setAttribute('aria-pressed', String(!save.muted));
    soundBtn.title = save.muted ? '打开声音' : '关闭声音';
  }

  function syncTopbar() {
    hintBtn.hidden = !(S && !S.hint && !S.ended);
  }

  function stars(n) {
    let h = '';
    for (let i = 1; i <= 3; i++) h += '<svg class="ic star' + (i <= n ? ' on' : '') + '" aria-hidden="true"><use href="#i-star"></use></svg>';
    return h;
  }

  function cycleCard(noTitle) {
    const perks = D.PERKS.map(function (p) {
      const on = save.regret >= p.need;
      return '<li class="' + (on ? 'on' : '') + '">' + icon(on ? 'check' : 'lock') + '<span>' + p.text + '</span></li>';
    }).join('');
    const last = save.lastScore == null ? '' : '<p class="cycle-last">上一世期末：<b>' + save.lastScore * 10 + '</b> 分</p>';
    const title = noTitle ? '' : '<span>第 ' + (save.cycle + 1) + ' 周目</span>';
    return '<div class="cycle-card"><div class="cycle-head">' + title +
      '<span class="stars" aria-label="悔悟值 ' + save.regret + ' / 3">' + stars(save.regret) + '</span></div>' +
      last + '<ul class="perks">' + perks + '</ul></div>';
  }

  /* ---------- 标题页 ---------- */

  function renderTitle() {
    S = null;
    const has = save.cycle > 0;
    const gallery = ['fail', 'pass', 'good', 'ace'].map(function (k) {
      const e = D.ENDINGS[k], on = !!save.endings[k];
      return '<div class="gal' + (on ? ' on' : '') + '">' + (on ? e.title : '未解锁') + '</div>';
    }).join('');
    const reset = has
      ? '<button class="link-btn" id="btn-reset">重置存档</button>'
      : '';
    screen.innerHTML =
      '<section class="title">' +
        '<div class="hero">' +
          '<img class="hero-bg" src="' + D.asset('assets/scene/title.webp') + '" alt="清晨的校园">' +
          '<h1 class="logo"><span class="logo-main">重生</span><span class="logo-sub">期末前一天</span></h1>' +
          '<img class="hero-face" src="' + face(has ? 'normal' : 'anxious') + '" alt="主角">' +
        '</div>' +
        '<p class="pitch">你挂科了，然后重生到了考试前一天。<br>8 个时段，复习分 <b>6 分</b>及格，<b>10 分</b>是传说。</p>' +
        (has ? cycleCard() : '') +
        '<button class="btn btn-primary" id="btn-start">' + (has ? '开始第 ' + (save.cycle + 1) + ' 周目' : '开始复习') + icon('arrow') + '</button>' +
        '<div class="gallery" aria-label="结局图鉴">' + gallery + '</div>' +
        '<ul class="tips">' +
          '<li><b>学习</b>涨复习分，但耗精力</li>' +
          '<li>精力降到 3 会<b>犯困</b>，学习收益减半</li>' +
          '<li><b>摸鱼</b>掉复习分，但能回心态</li>' +
          '<li>挂科会攒<b>悔悟值</b>，解锁二周目的新选项</li>' +
        '</ul>' +
        reset +
      '</section>';

    $('#btn-start').addEventListener('click', function () {
      A.unlock();
      A.sfx('click');
      A.bgmStart();
      newRun();
      if (save.cycle === 0) renderIntro(); else renderNgIntro();
    });

    const resetBtn = $('#btn-reset');
    if (resetBtn) {
      let armed = false;
      resetBtn.addEventListener('click', function () {
        if (!armed) { armed = true; resetBtn.textContent = '再点一次，确认清空进度'; return; }
        const muted = save.muted;
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ }
        save = loadSave();
        save.muted = muted;
        persist();
        renderTitle();
      });
    }
    syncTopbar();
    screen.scrollTop = 0;
  }

  /* ---------- 开场：挂科通知 ---------- */

  function renderIntro() {
    let step = 0;
    const faces = ['shocked', 'crying', 'crying'];
    const draw = function () {
      const b = D.INTRO[step], last = step === D.INTRO.length - 1;
      screen.innerHTML =
        '<section class="intro">' +
          '<div class="ir">' +
            '<div class="ir-title">期末考试成绩单</div>' +
            '<div class="ir-row"><span>科目</span><b>高等数学</b></div>' +
            '<div class="ir-score"><b>58</b><small>分</small></div>' +
            '<div class="ir-stamp' + (step ? ' static' : '') + '">不及格</div>' +
          '</div>' +
          '<img class="intro-face" src="' + face(faces[step]) + '" alt="主角">' +
          '<p class="intro-text">' + b.text + '</p>' +
          '<button class="btn btn-primary" id="btn-intro">' + b.btn + (last ? '' : icon('arrow')) + '</button>' +
        '</section>';
      if (step === 0) A.sfx('stamp');
      $('#btn-intro').addEventListener('click', function () {
        if (!last) { step++; A.sfx('click'); draw(); return; }
        rebirth(function () { renderSlot(); toast('第 1 周目 · 07:00 起床'); });
      });
    };
    draw();
  }

  function renderNgIntro() {
    const last = save.lastScore == null ? '' : '上一世你考了 <b>' + save.lastScore * 10 + '</b> 分。<br>';
    screen.innerHTML =
      '<section class="intro ng">' +
        '<span class="ng-badge">第 ' + (save.cycle + 1) + ' 周目</span>' +
        '<img class="intro-face" src="' + face('anxious') + '" alt="主角">' +
        '<p class="intro-text">你又睁开了眼。还是 7:00，还是那张床。<br>' + last + '这一次，你记得所有的坑。</p>' +
        cycleCard(true) +
        '<button class="btn btn-primary" id="btn-go">开始' + icon('arrow') + '</button>' +
      '</section>';
    $('#btn-go').addEventListener('click', function () {
      const n = save.cycle + 1;
      rebirth(function () { renderSlot(); toast('第 ' + n + ' 周目 · 07:00 起床'); });
    });
  }

  function rebirth(cb) {
    const f = $('#flash');
    f.classList.remove('go');
    void f.offsetWidth;
    f.classList.add('go');
    A.sfx('rebirth');
    setTimeout(cb, reduced ? 0 : 620);
  }

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    ($('.scene') || $('#app')).appendChild(el);
    setTimeout(function () { el.remove(); }, 2000);
  }

  /* ---------- 主玩法 ---------- */

  function idleFace() {
    if (S.energy <= 3) return 'sleepy';
    if (S.mood <= 3) return 'anxious';
    if (S.score >= D.PASS) return 'happy';
    return 'normal';
  }

  function segs(v, mark) {
    let h = '';
    for (let i = 1; i <= D.MAX; i++) h += '<i class="' + (i <= v ? 'on' : '') + (i === mark ? ' mark' : '') + '"></i>';
    return '<div class="segs">' + h + '</div>';
  }

  function statsHtml() {
    const slot = D.SLOTS[S.slot];
    return '' +
      '<div class="stat stat-score" id="stat-score" title="及格线 ' + D.PASS + ' 分">' +
        '<div class="stat-top">' + icon('book') + '<span>复习分</span></div>' +
        '<div class="stat-val"><b>' + S.score + '</b><small>/' + D.MAX + '</small></div>' + segs(S.score, D.PASS) +
      '</div>' +
      '<div class="stat stat-energy' + (S.energy <= 3 ? ' low' : '') + '" id="stat-energy">' +
        '<div class="stat-top">' + icon('bolt') + '<span>精力</span></div>' +
        '<div class="stat-val"><b>' + S.energy + '</b><small>/' + D.MAX + '</small></div>' + segs(S.energy) +
      '</div>' +
      '<div class="stat stat-mood' + (S.mood <= 3 ? ' low' : '') + '" id="stat-mood">' +
        '<div class="stat-top">' + icon('heart') + '<span>心态</span></div>' +
        '<div class="stat-val"><b>' + S.mood + '</b><small>/' + D.MAX + '</small></div>' + segs(S.mood) +
      '</div>' +
      '<div class="stat stat-time">' +
        '<div class="stat-top">' + icon('clock') + '<span>时段</span></div>' +
        '<div class="stat-val"><b>' + (S.slot + 1) + '</b><small>/' + D.SLOTS.length + '</small></div>' +
        '<div class="time-name">' + slot.time + ' ' + slot.name + '</div>' +
      '</div>';
  }

  function flagsHtml() {
    let h = '';
    if (S.slot === 0 && save.regret >= 1) h += '<span class="flag flag-tip">上一世你挂在这里：别再睡过头</span>';
    if (S.sleepy) h += '<span class="flag flag-sleepy">' + icon('moon') + '犯困：学习收益减半</span>';
    if (S.mood <= 3) h += '<span class="flag flag-anxious">心态告急：容易摆烂</span>';
    if (S.slot >= 5 && S.score < D.PASS) h += '<span class="flag flag-warn">考前焦虑：每时段心态 -1</span>';
    return h;
  }

  function numsHtml(o) {
    if (o.type === 'gamble') {
      return '<span class="nums"><span class="num up">+2分</span><span class="num down">-1分</span><span class="num">各一半</span><span class="num down">-1精</span></span>';
    }
    let h = '';
    KEYS.forEach(function (k) {
      const v = o[k];
      if (v) h += '<span class="num ' + (v > 0 ? 'up' : 'down') + '">' + (v > 0 ? '+' : '') + v + SHORT[k] + '</span>';
    });
    return h ? '<span class="nums">' + h + '</span>' : '';
  }

  function optHtml(o, i) {
    if ((o.need || 0) > save.regret) {
      return '<button class="opt locked" disabled>' + icon('lock') +
        '<span class="opt-text">' + o.t + '</span><span class="opt-lock">悔悟 ' + o.need + ' 解锁</span></button>';
    }
    return '<button class="opt type-' + o.type + '" data-i="' + i + '">' +
      '<span class="tag">' + TYPE_LABEL[o.type] + '</span>' +
      '<span class="opt-text">' + o.t + '</span>' +
      (S.hint ? numsHtml(o) : '') + '</button>';
  }

  function renderSlot() {
    const slot = D.SLOTS[S.slot];
    busy = false;
    screen.innerHTML =
      '<section class="game">' +
        '<div class="stats" id="stats">' + statsHtml() + '</div>' +
        '<div class="flags" id="flags">' + flagsHtml() + '</div>' +
        '<div class="scene">' +
          '<img class="scene-bg" src="' + D.asset(slot.scene) + '" alt="' + slot.name + '场景">' +
          '<span class="tape"></span>' +
          '<span class="slot-tag">' + slot.time + ' · ' + slot.name + '</span>' +
          '<div class="face" id="face"><img src="' + face(idleFace()) + '" alt="主角"></div>' +
          '<div class="bubble" id="bubble" hidden></div>' +
        '</div>' +
        '<p class="desc">' + slot.desc + '</p>' +
        '<div class="options" id="options">' + slot.options.map(optHtml).join('') + '</div>' +
      '</section>';
    $('#options').addEventListener('click', onOptionClick);
    syncTopbar();
    screen.scrollTop = 0;
  }

  function applyDelta(d) {
    const before = { score: S.score, energy: S.energy, mood: S.mood };
    S.score = clamp(S.score + (d.score || 0), 0, D.MAX);
    S.energy = clamp(S.energy + (d.energy || 0), 0, D.MAX);
    S.mood = clamp(S.mood + (d.mood || 0), 0, D.MAX);
    return { score: S.score - before.score, energy: S.energy - before.energy, mood: S.mood - before.mood };
  }

  function refreshSleepy(notes) {
    const was = S.sleepy;
    S.sleepy = S.energy <= 3;
    if (S.sleepy && !was) notes.push('犯困了：精力太低，学习收益减半');
    if (!S.sleepy && was) notes.push('清醒了：学习恢复正常');
  }

  function resolveOption(opt) {
    const d = { score: opt.score || 0, energy: opt.energy || 0, mood: opt.mood || 0 };
    const notes = [];
    let fb = opt.fb, face = opt.face;
    if (opt.type === 'gamble') {
      const hit = Math.random() < 0.5;
      d.score = hit ? 2 : -1;
      fb = hit ? opt.fbHit : opt.fbMiss;
      face = hit ? 'happy' : 'shocked';
      notes.push(hit ? '押题命中：复习分 +2' : '押题翻车：复习分 -1');
    }
    if (opt.type === 'study' && S.sleepy && d.score > 0) {
      d.score = Math.floor(d.score / 2);
      notes.push('犯困中：学习收益减半');
    }
    const a = applyDelta(d);
    if (S.slot >= 5 && S.score < D.PASS) {
      a.mood += applyDelta({ mood: -1 }).mood;
      notes.push('考前焦虑：还没到及格线，心态 -1');
    }
    refreshSleepy(notes);
    return { deltas: a, notes: notes, fb: fb, face: face };
  }

  function onOptionClick(e) {
    const btn = e.target.closest('.opt');
    if (!btn || btn.disabled || busy) return;
    busy = true;
    const opt = D.SLOTS[S.slot].options[+btn.dataset.i];
    S.snapshot = {
      score: S.score, energy: S.energy, mood: S.mood, slot: S.slot, sleepy: S.sleepy,
      usedEvents: S.usedEvents.slice(), eventsSeen: S.eventsSeen
    };
    const from = btn.getBoundingClientRect();
    const r = resolveOption(opt);
    const turn = S.turn;
    A.sfx(r.deltas.score > 0 ? 'good' : r.deltas.score < 0 ? 'bad' : 'click');
    flyDeltas(r.deltas, from);
    setFace(r.face);
    showBubble(r.fb);
    renderResult(r);
    setTimeout(function () { if (S && S.turn === turn) refreshStats(r.deltas); }, reduced ? 0 : 560);
  }

  function deltaChips(a) {
    return KEYS.map(function (k) {
      const v = a[k];
      return '<span class="chip ' + (v > 0 ? 'up' : v < 0 ? 'down' : 'zero') + '">' + FULL[k] + ' ' + (v > 0 ? '+' + v : v) + '</span>';
    }).join('');
  }

  function notesHtml(notes) {
    return notes.length ? '<ul class="result-notes"><li>' + notes.join('</li><li>') + '</li></ul>' : '';
  }

  function renderResult(r) {
    const last = S.slot === D.SLOTS.length - 1;
    $('#options').innerHTML =
      '<div class="result">' +
        '<div class="result-chips">' + deltaChips(r.deltas) + '</div>' +
        notesHtml(r.notes) +
        '<button class="btn btn-primary" id="btn-next">' + (last ? '看成绩' : '下一时段') + icon('arrow') + '</button>' +
      '</div>';
    $('#btn-next').addEventListener('click', function () {
      A.sfx('click');
      const ev = pickEvent();
      if (ev) openEvent(ev, advance); else advance();
    });
  }

  function refreshStats(deltas) {
    const st = $('#stats');
    if (!st) return;
    st.innerHTML = statsHtml();
    $('#flags').innerHTML = flagsHtml();
    KEYS.forEach(function (k) {
      if (deltas[k]) { const el = $('#stat-' + k); if (el) el.classList.add('pulse'); }
    });
  }

  function setFace(name) {
    const f = $('#face');
    if (!f) return;
    f.querySelector('img').src = face(name);
    f.classList.remove('bounce');
    void f.offsetWidth;
    f.classList.add('bounce');
  }

  function showBubble(text) {
    const b = $('#bubble');
    if (!b) return;
    b.textContent = text;
    b.hidden = false;
  }

  function flyDeltas(deltas, from) {
    if (reduced) return;
    KEYS.forEach(function (k, i) {
      const v = deltas[k];
      const to = $('#stat-' + k);
      if (!v || !to) return;
      const toRect = to.getBoundingClientRect();
      if (!toRect.width) return;
      const el = document.createElement('span');
      el.className = 'fly ' + (v > 0 ? 'up' : 'down');
      el.textContent = FULL[k] + ' ' + (v > 0 ? '+' + v : v);
      fxLayer.appendChild(el);
      const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2;
      const x1 = toRect.left + toRect.width / 2, y1 = toRect.top + toRect.height / 2;
      const at = function (x, y, s) { return 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale(' + s + ')'; };
      const anim = el.animate([
        { transform: at(x0, y0, 0.6), opacity: 0 },
        { transform: at(x0, y0 - 48, 1.15), opacity: 1, offset: 0.3 },
        { transform: at(x1, y1 + 6, 1), opacity: 1, offset: 0.85 },
        { transform: at(x1, y1, 0.7), opacity: 0 }
      ], { duration: 900, delay: i * 130, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'backwards' });
      anim.onfinish = function () { el.remove(); };
    });
  }

  /* ---------- 随机事件 ---------- */

  function pickEvent() {
    if (S.slot >= D.SLOTS.length - 1) return null;
    const low = S.energy <= 3 || S.mood <= 3;
    const forced = S.slot === 3 && S.eventsSeen === 0;
    if (!forced && Math.random() > (low ? 0.5 : 0.2)) return null;
    let pool = D.EVENTS.filter(function (e) {
      return S.usedEvents.indexOf(e.id) < 0 && (!e.cond || e.cond(S));
    });
    if (!forced) pool = pool.filter(function (e) { return low ? e.kind !== 'good' : e.kind === 'good'; });
    if (!pool.length) return null;
    const ev = pick(pool);
    S.usedEvents.push(ev.id);
    S.eventsSeen++;
    return ev;
  }

  function openEvent(ev, done) {
    A.sfx('event');
    modalRoot.innerHTML =
      '<div class="backdrop">' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="ev-title">' +
          '<img class="modal-face" id="modal-face" src="' + face(ev.face || 'shocked') + '" alt="">' +
          '<span class="modal-tag">随机事件</span>' +
          '<h3 id="ev-title">' + ev.title + '</h3>' +
          '<p class="modal-text" id="modal-text">' + ev.text + '</p>' +
          '<div class="modal-actions" id="modal-actions"></div>' +
        '</div>' +
      '</div>';
    const actions = $('#modal-actions');
    actions.innerHTML = ev.choices.map(function (c, i) {
      return '<button class="opt type-event" data-i="' + i + '"><span class="opt-text">' + c.t + '</span>' +
        (S.hint ? numsHtml(c) : '') + '</button>';
    }).join('');
    actions.addEventListener('click', function (e) {
      const btn = e.target.closest('.opt');
      if (!btn) return;
      const c = ev.choices[+btn.dataset.i];
      const o = c.roll ? c.roll() : c;
      const a = applyDelta(o);
      const notes = [];
      refreshSleepy(notes);
      A.sfx(a.score > 0 ? 'good' : a.score < 0 ? 'bad' : 'click');
      $('#modal-face').src = face(o.face || idleFace());
      $('#modal-text').textContent = o.fb;
      actions.innerHTML = '<div class="result-chips">' + deltaChips(a) + '</div>' + notesHtml(notes) +
        '<button class="btn btn-primary" id="ev-next">继续' + icon('arrow') + '</button>';
      $('#ev-next').addEventListener('click', function () {
        modalRoot.innerHTML = '';
        done();
      });
    });
  }

  function advance() {
    if (S.slot >= D.SLOTS.length - 1) { renderEnding(); return; }
    S.slot++;
    S.turn++;
    renderSlot();
  }

  /* ---------- 结算 ---------- */

  function renderEnding() {
    const kind = S.score >= 10 ? 'ace' : S.score >= 8 ? 'good' : S.score >= 6 ? 'pass' : 'fail';
    const e = D.ENDINGS[kind], fail = kind === 'fail';
    S.ended = true;
    const before = { cycle: save.cycle, regret: save.regret, lastScore: save.lastScore };
    save.endings[kind] = true;
    save.cycle += 1;
    save.lastScore = S.score;
    if (fail) save.regret = Math.min(3, save.regret + 1);
    persist();
    A.sfx(fail ? 'fail' : kind === 'ace' ? 'ace' : 'pass');

    const canRevive = fail && !S.reviveUsed && !!S.snapshot;
    let regretLine = '';
    if (fail) {
      const perk = D.PERKS.filter(function (p) { return p.need === save.regret; })[0];
      const text = before.regret >= 3 ? '悔悟值已满：带着全部记忆重生。'
        : perk ? perk.text : '';
      regretLine = '<p class="end-regret">' + icon('star') + '悔悟值 ' + before.regret + ' → ' + save.regret + '。' + text + '</p>';
    }
    screen.innerHTML =
      '<section class="ending">' +
        '<div class="end-hero">' +
          '<img class="bg" src="' + D.asset(e.scene) + '" alt="">' +
          '<div class="face"><img src="' + face(e.face) + '" alt="主角"></div>' +
        '</div>' +
        '<div class="report">' +
          '<div class="report-title">期末考试成绩单</div>' +
          '<div class="report-row"><span>姓名</span><b>你</b></div>' +
          '<div class="report-row"><span>科目</span><b>高等数学</b></div>' +
          '<div class="report-row report-score"><span>成绩</span><b>' + S.score * 10 + '</b><small>分</small></div>' +
          '<div class="report-row"><span>评语</span><p>' + e.comment + '</p></div>' +
          '<div class="stamp' + (fail ? ' fail' : '') + '">' + e.stamp + '</div>' +
        '</div>' +
        '<h2 class="end-title">' + e.title + '</h2>' +
        '<p class="end-text">' + e.text + '</p>' +
        regretLine +
        '<div class="end-actions">' +
          (canRevive ? '<button class="btn btn-ad" id="btn-revive">' + icon('tv') + '看 5 秒广告：时光倒流回 23:30</button>' : '') +
          '<button class="btn btn-primary" id="btn-again">' +
            (fail ? '带着悔悟重生 · 第 ' : '再考一次 · 第 ') + (save.cycle + 1) + ' 周目</button>' +
          '<button class="btn" id="btn-home">回标题</button>' +
        '</div>' +
      '</section>';

    const rv = $('#btn-revive');
    if (rv) {
      rv.addEventListener('click', function () {
        watchAd('时光倒流', function () {
          save.cycle = before.cycle;
          save.regret = before.regret;
          save.lastScore = before.lastScore;
          persist();
          Object.assign(S, S.snapshot, { reviveUsed: true, ended: false, turn: S.turn + 1 });
          A.sfx('rebirth');
          renderSlot();
          toast('时光倒流：回到 23:30');
        });
      });
    }
    $('#btn-again').addEventListener('click', function () {
      A.sfx('click');
      newRun();
      renderNgIntro();
    });
    $('#btn-home').addEventListener('click', function () {
      A.sfx('click');
      renderTitle();
    });
    syncTopbar();
    screen.scrollTop = 0;
  }

  /* ---------- 模拟广告 ---------- */

  function watchAd(reward, cb) {
    A.sfx('click');
    let t = 5;
    modalRoot.innerHTML =
      '<div class="backdrop">' +
        '<div class="modal ad" role="dialog" aria-modal="true">' +
          '<span class="modal-tag">模拟广告</span>' +
          '<h3>' + pick(D.ADS) + '</h3>' +
          '<p class="ad-note">演示用的虚构广告，5 秒后可领取奖励。</p>' +
          '<div class="ad-progress"><i id="ad-bar"></i></div>' +
          '<button class="btn btn-primary" id="ad-btn" disabled>' + t + ' 秒后可领取</button>' +
        '</div>' +
      '</div>';
    const bar = $('#ad-bar'), btn = $('#ad-btn');
    requestAnimationFrame(function () {
      bar.style.transition = 'width 5s linear';
      bar.style.width = '100%';
    });
    const timer = setInterval(function () {
      t--;
      if (t > 0) { btn.textContent = t + ' 秒后可领取'; return; }
      clearInterval(timer);
      btn.disabled = false;
      btn.textContent = '领取奖励：' + reward;
    }, 1000);
    btn.addEventListener('click', function () {
      clearInterval(timer);
      modalRoot.innerHTML = '';
      cb();
    });
  }

  /* ---------- 启动 ---------- */

  soundBtn.addEventListener('click', function () {
    save.muted = !save.muted;
    persist();
    syncSound();
    A.unlock();
    A.sfx('click');
  });

  hintBtn.addEventListener('click', function () {
    if (!S || S.hint) return;
    watchAd('数值提示', function () {
      S.hint = true;
      syncTopbar();
      if (!busy && $('#options')) renderSlot();
    });
  });

  syncSound();
  renderTitle();
})();
