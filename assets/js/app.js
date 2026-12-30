(function () {
  'use strict';

  const META = window.NIKKE_META || { spine: [], excluded: [], speakerAppearances: {}, speakerFirstSeq: {}, speakerIcon: {}, speakerPortrait: {} };
  const PDATA = window.NIKKE_PERSONS || { factions: [], persons: [], speakerDefault: {}, mergeRules: [] };
  const SPINE = META.spine;
  const spineById = new Map(SPINE.map(s => [s.id, s]));
  const personsById = new Map(PDATA.persons.map(p => [p.id, p]));
  const factionsById = new Map(PDATA.factions.map(f => [f.id, f]));

  const LS_PROGRESS = 'nikke_catchup_progress_v1';
  const LS_PREFS = 'nikke_catchup_prefs_v1';

  let progress = loadJson(LS_PROGRESS, { read: {}, lastNode: 'm00' });
  let prefs = loadJson(LS_PREFS, { mode: 'full', spoiler: true, fontSize: 17, theme: 'dark' });

  let currentView = 'home';
  let currentChapter = null;
  let currentNodeId = null;
  let personsFilter = { q: '', faction: 'all', view: 'cards', showNpc: false };
  let modalHistory = [];
  let scrollRaf = null;

  function loadJson(k, def) {
    try { const v = JSON.parse(localStorage.getItem(k)); return v ? Object.assign({}, def, v) : Object.assign({}, def); } catch (e) { return Object.assign({}, def); }
  }
  function saveProgress() { try { localStorage.setItem(LS_PROGRESS, JSON.stringify(progress)); } catch (e) {} updateProgressBar(); renderSidebarList(); }
  function savePrefs() {
    try { localStorage.setItem(LS_PREFS, JSON.stringify(prefs)); } catch (e) {}
    document.documentElement.style.setProperty('--reading-font', prefs.fontSize + 'px');
    document.body.classList.toggle('theme-light', prefs.theme === 'light');
    document.body.classList.toggle('summary-mode', prefs.mode === 'summary');
    syncTopbarButtons();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function maxReadSeq() {
    let m = 0;
    for (const id of Object.keys(progress.read)) {
      const n = spineById.get(id);
      if (n && progress.read[id] && n.seq > m) m = n.seq;
    }
    return m;
  }
  function unlockedSeq() { return prefs.spoiler ? maxReadSeq() : 99999; }

  function avatarHtml(url, name, extraCls) {
    const cls = extraCls ? 'avatar ' + extraCls : 'avatar';
    if (url) return `<img src="${esc(url)}" class="${cls}" alt="" data-avname="${esc(name || '')}">`;
    return `<span class="mono-av ${extraCls || ''}">${esc((name || '?').trim().slice(0, 1))}</span>`;
  }

  // Catch image errors gracefully: swap broken avatar to monogram, hide broken decoration
  document.addEventListener('error', function (e) {
    const el = e.target;
    if (!el || el.tagName !== 'IMG') return;
    if (el.classList.contains('avatar')) {
      const sp = document.createElement('span');
      sp.className = el.className.replace('avatar', 'mono-av');
      sp.textContent = (el.getAttribute('data-avname') || '?').slice(0, 1);
      el.replaceWith(sp);
    } else {
      el.style.visibility = 'hidden';
    }
  }, true);

  const scriptCache = new Map();
  function ensureScript(src) {
    if (scriptCache.has(src)) return scriptCache.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve();
      s.onerror = () => { scriptCache.delete(src); reject(new Error('加载失败: ' + src)); };
      document.body.appendChild(s);
    });
    scriptCache.set(src, p);
    return p;
  }

  function getPersonStage(p) {
    const u = unlockedSeq();
    let st = p.stages[0];
    for (const s of p.stages) { if (s.minSeq <= u) st = s; }
    return st;
  }

  function resolvePersonIdForSpeaker(name) {
    let pid = PDATA.speakerDefault[name] || null;
    if (!pid) {
      const base = name.split(/[：:（(]/)[0].trim();
      pid = PDATA.speakerDefault[base] || null;
    }
    if (!pid) return null;
    for (const m of PDATA.mergeRules) {
      if (m.fromId === pid && unlockedSeq() >= m.minSeq) return m.toId;
    }
    return pid;
  }

  function isCardMergedAway(pid) {
    for (const m of PDATA.mergeRules) {
      if (m.fromId === pid && unlockedSeq() >= m.minSeq) return true;
    }
    return false;
  }

  function updateProgressBar() {
    const total = SPINE.length;
    const cnt = SPINE.filter(s => progress.read[s.id]).length;
    const elT = document.getElementById('progress-text');
    const elB = document.getElementById('progress-bar');
    if (elT) elT.textContent = `${cnt} / ${total}`;
    if (elB) elB.style.width = total ? ((cnt / total) * 100).toFixed(1) + '%' : '0%';
  }

  function syncTopbarButtons() {
    const mb = document.getElementById('toggle-mode');
    mb.textContent = prefs.mode === 'summary' ? '模式：只看串讲' : '模式：串讲+原台词';
    const sb = document.getElementById('toggle-spoiler');
    sb.textContent = prefs.spoiler ? '防剧透：开' : '防剧透：关';
    document.getElementById('toggle-theme').textContent = prefs.theme === 'light' ? '暗色' : '纸白';
  }

  // ---------- Sidebar ----------
  let sidebarFilter = { q: '', type: 'all' };
  const GROUP_BREAKS = [
    { atId: 'm00', text: '序章与反击小队（第0–5章）' },
    { atId: 'm06', text: '朝圣者与神罚（第6–13章）' },
    { atId: 'm14', text: '伊甸与继承者（第14–20章）' },
    { atId: 'm21', text: '克拉乌与方舟暗流（第21–30章）' },
    { atId: 'm31', text: '旧世代与利维坦（第31–36章）' },
    { atId: 'm37', text: '四兽与因子（第37–40章）' },
    { atId: 'm41', text: '女王降临与新生（第41–50章）' }
  ];

  function renderSidebarList() {
    const box = document.getElementById('spine-list');
    const q = sidebarFilter.q.trim().toLowerCase();
    let html = '';
    for (const s of SPINE) {
      const isMain = s.kind === 'main';
      if (sidebarFilter.type === 'main' && !isMain) continue;
      if (sidebarFilter.type === 'event' && isMain) continue;
      if (q && !(s.title + ' ' + s.label).toLowerCase().includes(q)) continue;
      const br = GROUP_BREAKS.find(g => g.atId === s.id);
      if (br && sidebarFilter.type === 'all' && !q) html += `<div class="spine-group-head">${esc(br.text)}</div>`;
      const tag = isMain ? `第${s.placeAfterMain}章` : (s.kind === 'eventA' ? '重点' : '补充');
      const active = (currentView === 'chapter' && currentNodeId === s.id) ? ' active' : '';
      const chk = progress.read[s.id] ? '✓' : '';
      const t = s.kind === 'main' ? s.title.replace(/^第(\d+)章\s*/, '第$1章 ') : s.title;
      html += `<div class="spine-item kind-${s.kind}${active}" data-node="${esc(s.id)}" title="${esc(s.label)} · ${esc(s.title)}">
        <span class="tag">${esc(tag)}</span><span class="si-title">${esc(t)}</span><span class="si-check">${chk}</span>
      </div>`;
    }
    box.innerHTML = html;
  }

  document.getElementById('spine-list').addEventListener('click', e => {
    const item = e.target.closest('[data-node]');
    if (item) {
      location.hash = '#chapter/' + item.getAttribute('data-node');
      document.getElementById('sidebar').classList.remove('open');
    }
  });
  document.getElementById('spine-search').addEventListener('input', e => { sidebarFilter.q = e.target.value; renderSidebarList(); });
  document.querySelectorAll('.sft').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.sft').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); sidebarFilter.type = b.getAttribute('data-sfilter'); renderSidebarList();
  }));
  document.getElementById('drawer-btn').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
  document.getElementById('btn-home').addEventListener('click', () => { location.hash = '#home'; document.getElementById('sidebar').classList.remove('open'); });
  document.getElementById('btn-persons').addEventListener('click', () => { location.hash = '#persons'; document.getElementById('sidebar').classList.remove('open'); });

  document.getElementById('toggle-mode').addEventListener('click', () => {
    prefs.mode = prefs.mode === 'summary' ? 'full' : 'summary'; savePrefs();
  });
  document.getElementById('toggle-spoiler').addEventListener('click', () => {
    prefs.spoiler = !prefs.spoiler; savePrefs();
    if (currentView === 'persons') renderPersons();
    else if (currentView === 'chapter' && currentChapter) renderChapterContent(currentChapter);
  });
  document.getElementById('font-inc').addEventListener('click', () => { prefs.fontSize = Math.min(22, prefs.fontSize + 1); savePrefs(); });
  document.getElementById('font-dec').addEventListener('click', () => { prefs.fontSize = Math.max(14, prefs.fontSize - 1); savePrefs(); });
  document.getElementById('toggle-theme').addEventListener('click', () => { prefs.theme = prefs.theme === 'light' ? 'dark' : 'light'; savePrefs(); });

  // ---------- Home ----------
  function renderHome() {
    currentView = 'home'; currentChapter = null; currentNodeId = null;
    document.getElementById('topbar-crumb').textContent = '导读 · 主线与活动穿插总表';
    document.getElementById('stage-rail').style.display = 'none';
    const readyCnt = SPINE.filter(s => s.ready).length;
    const evACnt = SPINE.filter(s => s.kind === 'eventA').length;
    const evBCnt = SPINE.filter(s => s.kind === 'eventB').length;

    const worldCards = [
      ['方舟与莱彻战争', '百年前莱彻（Rapture）这种机械生命体突然入侵地球，人类文明崩溃，残存的人类躲进地下巨型城市“方舟”。妮姬被派往地面执行夺回人类生存空间的任务。'],
      ['妮姬（NIKKE）是什么', '外表与人类少女无异、大脑为人类、躯体为机械的战斗兵器。力量与抗打击力远超人类，因此必须受人类指挥官指挥。她们会被莱彻“侵蚀”，受损或改写心智会付出沉重代价。'],
      ['指挥官与部队', '人类军官才能担任地面部队的“指挥官”，负责战术决策与妮姬们的作战指挥。你扮演的指挥官带领的小队核心成员是拉毗、阿妮斯、尼恩，早期也有一名特殊同伴。'],
      ['三大企业与中央政府', '方舟由中央政府与三大巨企维持：英格丽的“极乐净土”（军工实战）、舒恩的“米西利斯”（科研实验）、马士丁的“泰特拉”（娱乐商业与赌城）。企业内又分各种部队，安德森副司令代表军方实权派，最高AI阿尼克维护秩序。'],
      ['朝圣者（Pilgrim）与女神部队', '不被方舟管辖、在地面自由流浪的强大妮姬被称为“朝圣者”。其中“女神部队”是人类最初、最传奇的王牌部队，后因种种原因解散/失散。白雪、红莲、长发公主等名字会陆续出现。'],
      ['异端者（Heretic）与女王', '“异端者”是投敌或堕落的顶级妮姬，拥有极其恐怖的力量，如雷厉风行的“神罚”、操纵火焰的“尼希利斯塔”等。她们听从于莱彻最深处的统治者——“女王”。']
    ];

    let html = `<div class="hero home-hero"><div class="hero-body">
      <div class="kicker">NIKKE STORY DIGEST · 本地离线补课版</div>
      <h1>把跳过的主线与关键前史，一条线看懂</h1>
      <div class="hero-meta">主线第 00–50 章全收录，与主线直接接轨的关联活动、官方番外按官方推出顺序穿插在对应位置；砍掉灌水与日常单元剧，但保留因果、反转与伏笔。</div>
      <div class="stat-chips">
        <span class="badge main">主线 51 篇（00–50 章）</span>
        <span class="badge eventA">强关联大活动整场精编 ${evACnt} 部</span>
        <span class="badge eventB">补充精编活动 / 番外 ${evBCnt} 部</span>
        <span class="badge">共 ${SPINE.length} 个阅读节点 · 已生成 ${readyCnt}</span>
      </div>
      <div class="hero-actions">
        <button class="btn primary" id="h-continue">${progress.read[progress.lastNode] || progress.lastNode !== 'm00' ? '继续上次阅读' : '从第 0 章开始补课'}</button>
        <button class="btn" id="h-first">阅读总顺序第 1 篇</button>
        <button class="btn" id="h-persons">先看人物关系总览</button>
      </div>
    </div></div>

    <div class="card"><div class="kicker cyan">HOW TO READ · 使用说明</div>
      <div class="world-grid">
        <div class="world-card"><h3>1. 顺着目录从上到下读</h3><p>目录就是官方推出顺序（RELEASE），不是倒叙的故事时间线。前传大活动插在官方当年推出的位置，悬念揭示顺序与作者本意一致。</p></div>
        <div class="world-card"><h3>2. 两种阅读密度一键切换</h3><p>“串讲+原台词”读旁白串讲理清因果，再配精选原句体验名场面；“只看串讲”模式纯读旁白速通（保留立绘横廊与剧情 CG 大图），顶栏随时切换。</p></div>
        <div class="world-card"><h3>3. 立绘与头像全程跟着人走</h3><p>章首有人物确认卡（立绘+头像+身份+本章干了啥），每场景有立绘横廊、每句精选台词有头像；宽屏右侧还会跟着当前说话人切换大立绘。</p></div>
        <div class="world-card"><h3>4. 人物真身按进度解锁</h3><p>默认“防剧透：开”，玛丽安真身、拉毗与小红帽渊源等不会提前写进全局人物卡。读完一章点“标为已读”或“标为已读并下一篇”即解锁后续身份。</p></div>
      </div>
    </div>

    <div class="card"><div class="kicker">WORLD 101 · 5 分钟极简世界观（只讲开篇基础知识，不剧透后期）</div>
      <div class="world-grid">${worldCards.map(w => `<div class="world-card"><h3>${esc(w[0])}</h3><p>${esc(w[1])}</p></div>`).join('')}</div>
    </div>

    <div class="card"><div class="kicker gold">SPINE · 主线 × 活动穿插总顺序</div>
      <div class="toolbar-row" style="margin-bottom:10px">
        <button class="btn h-filter primary" data-hf="all">全部顺序</button>
        <button class="btn h-filter" data-hf="main">只看主线</button>
        <button class="btn h-filter" data-hf="event">只看插入的活动/番外</button>
      </div>
      <div id="home-spine-list">${homeSpineHtml('all')}</div>
    </div>

    <div class="card"><div class="kicker">EXCLUDED · 被排除的剧情与原因（跳过了也不影响主线理解）</div>
      <p style="font-size:13px;color:var(--text-dim);line-height:1.75;margin-top:0">以下剧情已从主线阅读流中剔除。若以后你想补某一部，也可以回原三方网站单独查看。</p>
      ${META.excluded.map(g => `<details class="excluded-group"><summary>${esc(g.group)}（${g.items.length} 类）</summary>
        <div class="chip-wrap">${g.items.map(i => `<span class="mini-chip">${esc(i)}</span>`).join('')}</div>
        <div class="excluded-why">${esc(g.why)}</div></details>`).join('')}
    </div>`;

    document.getElementById('main-content').innerHTML = html;
    document.getElementById('h-continue').addEventListener('click', () => {
      const last = progress.lastNode && spineById.has(progress.lastNode) ? progress.lastNode : 'm00';
      location.hash = '#chapter/' + last;
    });
    document.getElementById('h-first').addEventListener('click', () => { location.hash = '#chapter/' + SPINE[0].id; });
    document.getElementById('h-persons').addEventListener('click', () => { location.hash = '#persons'; });
    document.querySelectorAll('.h-filter').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.h-filter').forEach(x => x.classList.remove('primary'));
      b.classList.add('primary');
      document.getElementById('home-spine-list').innerHTML = homeSpineHtml(b.getAttribute('data-hf'));
    }));
  }

  function homeSpineHtml(filter) {
    return SPINE.filter(s => filter === 'all' || (filter === 'main' && s.kind === 'main') || (filter === 'event' && s.kind !== 'main')).map(s => {
      const cls = s.kind === 'main' ? '' : (s.kind === 'eventA' ? 'ev' : 'evb');
      const tagCls = s.kind;
      const pos = s.kind === 'main' ? `主线第 ${s.placeAfterMain} 章` : `插在第 ${s.placeAfterMain} 章之后 · ${s.label}`;
      const readyMark = s.ready ? '' : ' <span style="color:var(--text-muted);font-size:11px">（精编生成中）</span>';
      return `<div class="spine-table-item ${cls}" data-go-node="${esc(s.id)}">
        <div class="sti-seq">${s.num}</div>
        <div class="sti-main">
          <div class="sti-title"><span class="badge ${tagCls}">${esc(s.kind === 'main' ? '主线' : (s.kind === 'eventA' ? '整场精编' : '补充精编'))}</span> ${esc(s.title)} ${progress.read[s.id] ? '<span style="color:var(--green);font-size:12px">✓已读</span>' : ''}${readyMark}</div>
          <div style="font-size:11.5px;color:var(--cyan);margin-bottom:2px">${esc(pos)}</div>
          ${s.reason ? `<div class="sti-reason">${esc(s.reason)}${s.focus ? '（提取重点：' + esc(s.focus) + '）' : ''}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  }

  // Delegate dynamically replaced home list clicks
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-go-node]');
    if (el) location.hash = '#chapter/' + el.getAttribute('data-go-node');
  });

  // ---------- Chapter ----------
  async function renderChapter(id) {
    document.getElementById('stage-rail').style.display = '';
    const metaNode = spineById.get(id);
    if (!metaNode) { location.hash = '#home'; return; }
    document.getElementById('topbar-crumb').textContent = '正在加载 ' + metaNode.title + ' …';
    try {
      if (!window.NIKKE_CHAPTERS || !window.NIKKE_CHAPTERS[id]) {
        await ensureScript(`data/chapters/${id}.js`);
      }
    } catch (e) {
      document.getElementById('main-content').innerHTML = `<div class="card"><h2>这一篇尚未就绪</h2><p class="summary-text">正在分批精编中，或数据文件缺失。可以先去阅读已完成的章节。</p><button class="btn" id="back-home-btn">返回导读</button></div>`;
      document.getElementById('back-home-btn').addEventListener('click', () => { location.hash = '#home'; });
      return;
    }
    const ch = window.NIKKE_CHAPTERS[id];
    currentView = 'chapter'; currentChapter = ch; currentNodeId = id;
    progress.lastNode = id;
    try { localStorage.setItem(LS_PROGRESS, JSON.stringify(progress)); } catch (e) {}
    renderChapterContent(ch);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderChapterContent(ch) {
    const idx = SPINE.findIndex(s => s.id === ch.id);
    const prev = idx > 0 ? SPINE[idx - 1] : null;
    const next = idx < SPINE.length - 1 ? SPINE[idx + 1] : null;
    document.getElementById('topbar-crumb').textContent = `${ch.label} · ${ch.title}`;
    renderSidebarList();

    const kindLabel = ch.kind === 'main' ? ch.label : ch.label;
    const badgeCls = ch.kind;
    const posNote = ch.kind === 'main' ? `官方顺序主线第 ${ch.placeAfterMain} 章` : `穿插位置：主线第 ${ch.placeAfterMain} 章之后`;
    const readDone = !!progress.read[ch.id];
    const linesDisplay = prefs.mode === 'summary' ? ' style="display:none"' : '';

    const castHtml = (ch.castCards && ch.castCards.length) ? `<div class="card">
      <div class="kicker green">CAST · 登场人物确认（立绘 + 头像，点击看完整人物卡）</div>
      <h2>这些人都是谁？</h2>
      <p style="font-size:12px;color:var(--text-dim);margin:0 0 14px">人物真身按已读进度解锁。当前全局人物信息解锁至：${prefs.spoiler ? '已读第 ' + maxReadSeqLabel() + ' 处' : '全部解锁（防剧透已关闭）'}。读完本章点下方“标为已读”即可解锁本章揭示的身份。</p>
      <div class="cast-grid">${ch.castCards.map(c => {
        const baseName = c.name.split(/[（(]/)[0].trim();
        const firstSeq = META.speakerFirstSeq[c.name] !== undefined ? META.speakerFirstSeq[c.name] : META.speakerFirstSeq[baseName];
        const isNew = firstSeq === ch.seq;
        return `<div class="cast-card" data-cast-name="${esc(c.name)}">
          <div class="cast-portrait">${c.portrait ? `<img class="cimg" src="${esc(c.portrait)}" alt="${esc(c.name)}">` : `<div class="big-mono">${esc(c.name.slice(0, 1))}</div>`}
            ${isNew ? '<span class="badge new" style="position:absolute;top:8px;left:8px">新登场</span>' : ''}
          </div>
          <div class="cast-card-body">
            <div class="cast-head">${avatarHtml(c.avatar, c.name)}<span class="cast-name">${esc(c.name)}</span></div>
            <div class="cast-role">${esc(c.role || '')}</div>
            <div class="cast-note">${esc(c.note || '')}</div>
          </div>
        </div>`;
      }).join('')}</div>
    </div>` : '';

    const scenesHtml = ch.scenes.map((sc, si) => {
      const bgStyle = sc.bg ? `background-image:url('${esc(sc.bg)}')` : '';
      const standees = (sc.standees || []).length ? `<div class="standee-strip">${sc.standees.map(st => `<div class="standee-item" data-st-name="${esc(st.name)}" data-st-av="${esc(st.avatar || '')}" data-st-port="${esc(st.portrait || '')}" title="点击查看 ${esc(st.name)} 人物卡">
        <div class="st-img-box"><img class="st-img" src="${esc(st.portrait)}" alt="${esc(st.name)}" loading="lazy"></div>
        <div class="st-label">${st.avatar ? `<img src="${esc(st.avatar)}" alt="">` : ''}<span>${esc(st.name)}</span></div>
      </div>`).join('')}</div>` : '';

      const linesHtml = sc.lines.map(l => {
        if (l.speakerType === 'narration' || l.speaker === '旁白') {
          return `<div class="narr-line js-track" data-port="" data-av="" data-spk="旁白">${l.text}</div>`;
        }
        if (l.isCg && l.bg) {
          return `<div class="cg-frame js-track" data-port="${esc(l.portrait || '')}" data-av="${esc(l.avatar || '')}" data-spk="${esc(l.speaker)}">
            <img src="${esc(l.bg)}" alt="剧情 CG" loading="lazy">
            <div class="cg-caption"><b>${esc(l.speaker)}</b>${esc(l.text)}</div>
          </div>`;
        }
        const whoLink = `data-spk-click="${esc(l.speaker)}" data-av-click="${esc(l.avatar || '')}" data-port-click="${esc(l.portrait || '')}"`;
        return `<div class="line js-track ${l.speakerType === 'commander' ? 'commander' : ''}" data-port="${esc(l.portrait || '')}" data-av="${esc(l.avatar || '')}" data-spk="${esc(l.speaker)}">
          ${avatarHtml(l.avatar, l.speaker)}
          <div class="bubble"><span class="who" ${whoLink}>${esc(l.speaker)}</span><div class="txt">${esc(l.text)}</div></div>
        </div>`;
      }).join('');

      return `<section class="card scene-card" id="scene-${si}" data-scene="${si}">
        <div class="scene-banner"><div class="sbg" style="${bgStyle}"></div><div class="sb-shade"></div>
          <div class="scene-banner-inner"><span class="scene-num">${sc.isAfterword ? '后日谈衔接' : 'SCENE ' + String(si + 1).padStart(2, '0')}</span><span class="scene-title">${esc(sc.title)}</span></div>
        </div>
        <div class="scene-body">
          ${standees}
          <div class="summary-text js-summary-track">${String(sc.summary || '').split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div>
          <div class="lines-box">
            <div class="lines-label">精选原台词 · KEY QUOTES</div>
            ${linesHtml}
          </div>
          <button class="btn raw-toggle js-raw-btn"${linesDisplay} data-raw-scene="${si}">展开本场景完整原文（备查）</button>
          <div class="raw-box" id="raw-scene-${si}" style="display:none"></div>
        </div>
      </section>`;
    }).join('');

    const html = `<div class="hero">
        ${ch.cover ? `<div class="hero-bg" style="background-image:url('${esc(ch.cover)}')"></div>` : ''}<div class="hero-shade"></div>
        <div class="hero-body">
          <div class="hero-badges"><span class="badge ${badgeCls}">${esc(kindLabel)}</span><span class="badge">${esc(posNote)}</span>${readDone ? '<span class="badge new">已读 ✓</span>' : ''}</div>
          <h1>${esc(ch.title)}</h1>
          <div class="hero-meta">场景 ${ch.scenes.length} 组 · 原文约 ${ch.stats.rawChars} 字，精选原台词保留约 ${ch.stats.keptChars} 字（其余由旁白串讲完整承接）</div>
          ${ch.reason ? `<div class="reason-box"><b>为什么在这里读这篇？</b> ${esc(ch.reason)}${ch.focus ? `<br><b>本篇提取重点：</b> ${esc(ch.focus)}` : ''}</div>` : ''}
          <div class="hero-actions">
            <button class="btn primary" id="ch-mark-read">${readDone ? '已读 ✓（点击取消）' : '标为已读并解锁身份'}</button>
            ${next ? `<button class="btn" id="ch-top-next">读完前往下一篇 →</button>` : ''}
          </div>
        </div>
      </div>
      ${ch.intro ? `<div class="card"><div class="kicker">OVERVIEW · 本篇整体串讲</div><div class="summary-text"><p>${esc(ch.intro)}</p></div></div>` : ''}
      ${castHtml}
      ${scenesHtml}
      ${ch.afterword ? `<div class="card"><div class="kicker cyan">AFTERWORD · 后日谈说明与伏笔衔接</div><div class="summary-text">${String(ch.afterword).split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}</div>${ch.hasRawAf ? `<button class="btn raw-toggle" id="btn-af-raw">查看本篇后日谈原始记录</button><div class="raw-box" id="af-raw-box" style="display:none"></div>` : ''}</div>` : ''}
      ${ch.hooks && ch.hooks.length ? `<div class="card"><div class="kicker">THREADS · 伏笔串联与前后呼应</div><ul class="hooks-list">${ch.hooks.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
      <div class="bottom-nav">
        ${prev ? `<button class="nav-card" data-go="${esc(prev.id)}"><div class="nc-k">← 上一篇 · ${esc(prev.label)}</div><div class="nc-t">${esc(prev.title)}</div></button>` : '<div></div>'}
        ${next ? `<button class="nav-card next" data-go="${esc(next.id)}" data-mark-next="1"><div class="nc-k">标为已读并前往下一篇 → ${esc(next.label)}</div><div class="nc-t">${esc(next.title)}</div></button>` : '<div></div>'}
      </div>`;

    document.getElementById('main-content').innerHTML = html;

    document.getElementById('ch-mark-read').addEventListener('click', () => {
      if (progress.read[ch.id]) delete progress.read[ch.id];
      else progress.read[ch.id] = true;
      saveProgress();
      renderChapterContent(ch);
    });
    const topNext = document.getElementById('ch-top-next');
    if (topNext && next) topNext.addEventListener('click', () => {
      progress.read[ch.id] = true; saveProgress();
      location.hash = '#chapter/' + next.id;
    });
    document.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click', () => {
      if (el.getAttribute('data-mark-next')) { progress.read[ch.id] = true; saveProgress(); }
      location.hash = '#chapter/' + el.getAttribute('data-go');
    }));

    // Cast card & standee modal bindings via delegation below
    // Raw scene toggle
    document.querySelectorAll('.js-raw-btn').forEach(btn => btn.addEventListener('click', async () => {
      const si = Number(btn.getAttribute('data-raw-scene'));
      const box = document.getElementById('raw-scene-' + si);
      if (box.style.display !== 'none') { box.style.display = 'none'; btn.textContent = '展开本场景完整原文（备查）'; return; }
      btn.textContent = '正在加载原文…';
      try {
        if (!window.NIKKE_RAW || !window.NIKKE_RAW[ch.id]) await ensureScript(`data/raw/${ch.id}.js`);
        const rawSc = (window.NIKKE_RAW[ch.id] && window.NIKKE_RAW[ch.id].scenes[si]) || [];
        box.innerHTML = rawSc.map((r, i) => `<div class="raw-row"><b>${i + 1}. ${esc(r[0] || '旁白')}${r[3] ? ' [CG]' : ''}：</b>${esc(r[1])}</div>`).join('');
        box.style.display = '';
        btn.textContent = `收起完整原文（共 ${rawSc.length} 句）`;
      } catch (err) { box.textContent = '原文加载失败。'; box.style.display = ''; }
    }));
    const afBtn = document.getElementById('btn-af-raw');
    if (afBtn) afBtn.addEventListener('click', async () => {
      const box = document.getElementById('af-raw-box');
      if (box.style.display !== 'none') { box.style.display = 'none'; return; }
      if (!window.NIKKE_RAW || !window.NIKKE_RAW[ch.id]) await ensureScript(`data/raw/${ch.id}.js`);
      const af = (window.NIKKE_RAW[ch.id] && window.NIKKE_RAW[ch.id].af) || [];
      box.innerHTML = af.map(lines => lines.map(r => `<div class="raw-row"><b>${esc(r[0])}：</b>${esc(r[1])}</div>`).join('')).join('<hr style="border-color:var(--border)">') || '本篇无后日谈原句。';
      box.style.display = '';
    });

    // Set initial right rail standee
    const firstSt = (ch.scenes[0] && ch.scenes[0].standees[0]) || (ch.castCards[0] && { name: ch.castCards[0].name, portrait: ch.castCards[0].portrait, avatar: ch.castCards[0].avatar });
    if (firstSt) setStageRail(firstSt.portrait, firstSt.avatar, firstSt.name, ch.title);
  }

  function maxReadSeqLabel() {
    const ms = maxReadSeq();
    const s = SPINE.find(x => x.seq === ms);
    return s ? `${s.seq + 1} 篇（${s.title}）` : '起始';
  }

  function setStageRail(portrait, avatar, name, sub) {
    const wrap = document.getElementById('stage-portrait-wrap');
    const info = document.getElementById('stage-info');
    if (!wrap || !info) return;
    wrap.innerHTML = portrait ? `<img src="${esc(portrait)}" alt="${esc(name)}">` : `<div class="mono-big">${esc((name || '?').slice(0, 1))}</div>`;
    info.innerHTML = `<div class="s-name">${esc(name || '')}</div><div class="s-sub">${avatar ? `<img src="${esc(avatar)}" alt="">` : ''}<span>${esc(sub || '')}</span></div>`;
  }

  document.getElementById('stage-portrait-wrap').addEventListener('click', () => {
    const info = document.getElementById('stage-info');
    const name = info?.querySelector('.s-name')?.textContent || '';
    if (name && currentChapter) {
      const card = (currentChapter.castCards || []).find(c => c.name === name) || {};
      const line = (currentChapter.scenes || []).flatMap(s => s.lines).find(l => l.speaker === name) || {};
      openPersonBySpeaker(name, line.avatar || card.avatar, line.portrait || card.portrait, card);
    }
  });

  // Delegated clicks inside main content for cast cards / speaker names / standees
  document.getElementById('main-content').addEventListener('click', e => {
    const castEl = e.target.closest('.cast-card');
    if (castEl) {
      const name = castEl.getAttribute('data-cast-name');
      const c = currentChapter.castCards.find(x => x.name === name);
      if (c) openPersonBySpeaker(c.name, c.avatar, c.portrait, { role: c.role, note: c.note });
      return;
    }
    const stEl = e.target.closest('.standee-item');
    if (stEl) {
      openPersonBySpeaker(stEl.getAttribute('data-st-name'), stEl.getAttribute('data-st-av'), stEl.getAttribute('data-st-port'), null);
      return;
    }
    const spkEl = e.target.closest('[data-spk-click]');
    if (spkEl) {
      openPersonBySpeaker(spkEl.getAttribute('data-spk-click'), spkEl.getAttribute('data-av-click'), spkEl.getAttribute('data-port-click'), null);
    }
  });

  // Scroll tracking for right立绘 rail
  window.addEventListener('scroll', () => {
    if (currentView !== 'chapter' || !currentChapter) return;
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = null;
      const tracks = document.querySelectorAll('#main-content .js-track[data-port], #main-content .line.js-track');
      let best = null, bestDist = Infinity;
      const targetY = window.innerHeight * 0.38;
      for (const el of tracks) {
        const r = el.getBoundingClientRect();
        if (r.bottom < 70 || r.top > window.innerHeight) continue;
        const mid = r.top + Math.min(r.height, 80) / 2;
        const d = Math.abs(mid - targetY);
        if (d < bestDist) { bestDist = d; best = el; }
      }
      if (!best) return;
      const spk = best.getAttribute('data-spk');
      let port = best.getAttribute('data-port');
      let av = best.getAttribute('data-av');
      if (spk === '旁白') {
        const sc = best.closest('.scene-card');
        const stImg = sc?.querySelector('.standee-item');
        if (stImg) { port = stImg.getAttribute('data-st-port'); av = stImg.getAttribute('data-st-av'); setStageRail(port, av, stImg.getAttribute('data-st-name'), '本场景立绘'); }
        return;
      }
      if (!port) {
        const found = (currentChapter.scenes || []).flatMap(s => s.standees || []).find(s => s.name === spk);
        if (found) port = found.portrait;
      }
      setStageRail(port, av || META.speakerIcon[spk], spk, currentChapter.title);
    });
  }, { passive: true });

  // ---------- Persons page ----------
  function autoNpcEntries() {
    const list = [];
    for (const [name, nodes] of Object.entries(META.speakerAppearances || {})) {
      if (resolvePersonIdForSpeaker(name)) continue;
      if (nodes.length < 5) continue;
      if (/广播|电视|系统|通知|众人|人群|市民|观众|居民|士兵|研究员|干部|成员|声|男子|女子|男人|女人|小孩|孩子|少女|少年|老人/.test(name)) continue;
      const firstId = nodes[0];
      const firstSpine = spineById.get(firstId);
      list.push({
        id: '__npc__' + name, group: 'other', isAutoNpc: true, match: [name],
        autoName: name, autoAvatar: META.speakerIcon[name] || null, autoPortrait: META.speakerPortrait[name] || null,
        firstSeq: META.speakerFirstSeq[name] ?? 0
      });
    }
    return list.sort((a, b) => a.firstSeq - b.firstSeq);
  }

  function renderPersons() {
    currentView = 'persons'; currentChapter = null; currentNodeId = null;
    document.getElementById('topbar-crumb').textContent = '人物关系总览 · 角色速查与关系图谱';
    document.getElementById('stage-rail').style.display = 'none';
    const u = unlockedSeq();
    const visiblePersons = PDATA.persons.filter(p => !isCardMergedAway(p.id) && p.stages[0].minSeq <= u);
    const facOptions = `<option value="all">全部阵营</option>` + PDATA.factions.map(f => `<option value="${esc(f.id)}" ${personsFilter.faction === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('');

    let bodyHtml = '';
    if (personsFilter.view === 'graph') {
      bodyHtml = renderRelationGraphSvg();
    } else {
      let list = visiblePersons.filter(p => {
        if (personsFilter.faction !== 'all' && p.group !== personsFilter.faction) return false;
        const st = getPersonStage(p);
        if (personsFilter.q) {
          const q = personsFilter.q.toLowerCase();
          const hay = (st.name + ' ' + st.role + ' ' + st.org + ' ' + (p.match || []).join(' ')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      let tiles = list.map(p => {
        const st = getPersonStage(p);
        return `<div class="person-tile" data-person-id="${esc(p.id)}">
          <div class="pt-img">${st.portrait ? `<img src="${esc(st.portrait)}" alt="${esc(st.name)}" loading="lazy">` : ''}</div>
          <div class="pt-body"><div class="pt-name">${st.avatar ? `<img src="${esc(st.avatar)}" alt="">` : ''}<span>${esc(st.name)}</span></div><div class="pt-role">${esc(st.role)}</div></div>
        </div>`;
      }).join('');
      if (personsFilter.showNpc) {
        const npcs = autoNpcEntries().filter(n => {
          if (personsFilter.faction !== 'all' && personsFilter.faction !== 'other') return false;
          if (personsFilter.q && !n.autoName.includes(personsFilter.q)) return false;
          return true;
        }).slice(0, 400);
        tiles += npcs.map(n => `<div class="person-tile" data-auto-npc="${esc(n.autoName)}">
          <div class="pt-img">${n.autoPortrait ? `<img src="${esc(n.autoPortrait)}" alt="" loading="lazy">` : `<div class="big-mono" style="align-self:center;font-size:44px;font-weight:800;color:var(--text-muted)">${esc(n.autoName.slice(0, 1))}</div>`}</div>
          <div class="pt-body"><div class="pt-name">${avatarHtml(n.autoAvatar, n.autoName)}<span>${esc(n.autoName)}</span></div><div class="pt-role">其他登场人物 · 出现在 ${META.speakerAppearances[n.autoName].length} 个节点</div></div>
        </div>`).join('');
      }
      bodyHtml = `<div class="person-grid">${tiles || '<p class="summary-text">当前搜索条件下没有角色（防剧透开启时，未登场角色不会显示）。</p>'}</div>`;
    }

    const facDesc = personsFilter.faction !== 'all' && factionsById.get(personsFilter.faction) ? factionsById.get(personsFilter.faction).desc : '点击任意角色查看立绘、身份阶段、关系网与TA登场过的所有章节（可一键跳转回读）。';

    document.getElementById('main-content').innerHTML = `
      <div class="card"><div class="kicker cyan">CHARACTERS · 人物速查</div>
        <h2>人物关系总览与图鉴</h2>
        <p style="font-size:13px;color:var(--text-dim);line-height:1.75">${esc(facDesc)}</p>
        <div class="toolbar-row">
          <input type="search" id="p-search" placeholder="搜索角色名 / 身份 / 部队…" value="${esc(personsFilter.q)}">
          <select id="p-faction">${facOptions}</select>
          <button class="btn ${personsFilter.view === 'cards' ? 'primary' : ''}" id="p-view-cards">角色卡片</button>
          <button class="btn ${personsFilter.view === 'graph' ? 'primary' : ''}" id="p-view-graph">关系图谱</button>
          <button class="btn ${personsFilter.showNpc ? 'primary' : ''}" id="p-toggle-npc">${personsFilter.showNpc ? '隐藏次要角色' : '显示其他出场较多的角色'}</button>
        </div>
        ${bodyHtml}
      </div>`;

    document.getElementById('p-search').addEventListener('input', e => { personsFilter.q = e.target.value; renderPersonsBodyOnly(); });
    document.getElementById('p-faction').addEventListener('change', e => { personsFilter.faction = e.target.value; renderPersons(); });
    document.getElementById('p-view-cards').addEventListener('click', () => { personsFilter.view = 'cards'; renderPersons(); });
    document.getElementById('p-view-graph').addEventListener('click', () => { personsFilter.view = 'graph'; renderPersons(); });
    document.getElementById('p-toggle-npc').addEventListener('click', () => { personsFilter.showNpc = !personsFilter.showNpc; personsFilter.view = 'cards'; renderPersons(); });
    document.querySelectorAll('.gt-btn').forEach(b => b.addEventListener('click', () => { graphTheme = Number(b.getAttribute('data-gt')); renderPersons(); }));
    bindPersonTiles();
  }

  function renderPersonsBodyOnly() {
    const activeEl = document.getElementById('p-search');
    const pos = activeEl ? activeEl.selectionStart : null;
    const keepQ = personsFilter.q;
    renderPersons();
    const nextInput = document.getElementById('p-search');
    if (nextInput) { nextInput.focus(); nextInput.value = keepQ; try { nextInput.setSelectionRange(pos, pos); } catch (e) {} }
  }

  function bindPersonTiles() {
    document.querySelectorAll('[data-person-id]').forEach(el => el.addEventListener('click', () => openPersonById(el.getAttribute('data-person-id'))));
    document.querySelectorAll('[data-auto-npc]').forEach(el => el.addEventListener('click', () => {
      const n = el.getAttribute('data-auto-npc');
      openPersonBySpeaker(n, META.speakerIcon[n], META.speakerPortrait[n], null);
    }));
  }

  let graphTheme = 0;
  const GRAPH_THEMES = [
    { name: '主线核心与女神部队', cols: [
      { title: '主角团', ids: ['commander', 'rapi', 'anis', 'neon', 'mihara_marian', 'shifty'] },
      { title: '方舟高层与三企', ids: ['andersen', 'enikk', 'ingrid', 'syuen', 'mustang', 'burningum'] },
      { title: '朝圣者 / 女神部队', ids: ['lilith', 'snowwhite', 'scarlet', 'rapunzel', 'redhood', 'dorothy', 'crown', 'chime'] },
      { title: '伊甸 / 莱彻与异端者', ids: ['johan', 'cecil', 'chatterbox', 'nihilister', 'liberalio', 'queen_rupture', 'indivilia'] }
    ] },
    { name: '玛丽安·女王线与黑月', cols: [
      { title: '你与轮回因缘', ids: ['commander', 'mihara_marian', 'andersen', 'lilith', 'nayuta', 'rapi'] },
      { title: '四兽与伊甸园', ids: ['leviathan_beast', 'ziz', 'bahamut', 'behemoth', 'doui', 'johan'] },
      { title: '女王与异端者敌手', ids: ['queen_rupture', 'liberalio', 'mod_mirror', 'octovia', 'egyvesta', 'chatterbox'] },
      { title: '中枢与暗流', ids: ['enikk', 'burningum', 'ingrid', 'crow', 'viper', 'eh_outer'] }
    ] },
    { name: '远古故事与姜饼屋', cols: [
      { title: '二代童话核心', ids: ['cinderella', 'grabe', 'littlemermaid', 'redshoes'] },
      { title: '双子与姜饼屋一家', ids: ['hansel', 'gretel', 'bainuria', 'molly'] },
      { title: '女神部队旧友与队长', ids: ['lilith', 'dorothy', 'snowwhite', 'scarlet', 'rapunzel', 'redhood'] },
      { title: '关联女王与四兽', ids: ['leviathan_beast', 'mod_mirror', 'queen_rupture', 'chatterbox', 'cecil'] }
    ] },
    { name: '米西利斯与特种部队', cols: [
      { title: '米西利斯高层与墨提斯', ids: ['syuen', 'jien', 'laplace_m', 'maxwell_m', 'drake_m'] },
      { title: '主角团前线接口', ids: ['commander', 'rapi', 'anis', 'neon'] },
      { title: '特种部队三人组', ids: ['beast_silver', 'beast_stella', 'beast_emma'] },
      { title: '宙斯盾部队与四兽', ids: ['zeus_helen', 'zeus_master', 'zeus_anchor', 'leviathan_beast', 'behemoth'] }
    ] },
    { name: '泰特拉与偶像群星', cols: [
      { title: '泰特拉掌门与旧代', ids: ['mustang', 'hansen', 'oswald', 'pretty_pr'] },
      { title: '闪耀三星 T.T. STAR', ids: ['anis', 'mint_t', 'prika_t'] },
      { title: '经纪人、同代与宿敌', ids: ['lise_s', 'yoyou_t', 'rapi', 'neon'] },
      { title: '战友与方舟规则', ids: ['commander', 'ingrid', 'burningum', 'enikk'] }
    ] }
  ];

  function renderRelationGraphSvg() {
    const cols = GRAPH_THEMES[graphTheme].cols;
    const u = unlockedSeq();
    const nodes = [];
    cols.forEach((c, ci) => {
      c.ids.forEach((id, ri) => {
        const p = personsById.get(id);
        if (!p || isCardMergedAway(id) || p.stages[0].minSeq > u) return;
        nodes.push({ id, p, st: getPersonStage(p), x: 130 + ci * 275, y: 70 + ri * 88, col: ci });
      });
    });
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    const W = 1120, H = Math.max(700, ...cols.map(c => 120 + c.ids.length * 88));
    let edges = '', nodesSvg = '';
    const drawn = new Set();
    for (const n of nodes) {
      for (const r of n.p.relations) {
        if (r.minSeq > u) continue;
        const t = nodeMap.get(r.to);
        if (!t) continue;
        const key = [n.id, t.id].sort().join('|') + ':' + r.label;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const bend = t.x >= n.x ? 70 : -70;
        edges += `<path class="graph-edge" data-a="${esc(n.id)}" data-b="${esc(t.id)}" d="M${n.x},${n.y} C${n.x + bend},${n.y} ${t.x - bend},${t.y} ${t.x},${t.y}" fill="none" stroke="rgba(150,170,210,0.25)" stroke-width="1.6"/>`;
      }
    }
    const tabs = `<div class="toolbar-row" style="margin:2px 0 10px">${GRAPH_THEMES.map((t, i) => `<button class="btn gt-btn ${i === graphTheme ? 'primary' : ''}" data-gt="${i}">${esc(t.name)}</button>`).join('')}</div>`;
    cols.forEach((c, ci) => {
      const colNodes = nodes.filter(n => n.col === ci);
      if (colNodes.length) nodesSvg += `<text x="${130 + ci * 275}" y="24" text-anchor="middle" fill="#67d1ff" font-size="13" font-weight="700">${esc(c.title)}</text>`;
    });
    for (const n of nodes) {
      nodesSvg += `<g class="graph-node" data-gnode="${esc(n.id)}" style="cursor:pointer">
        <circle cx="${n.x}" cy="${n.y}" r="27" fill="#1c2536" stroke="#ff5468" stroke-width="1.6"/>
        ${n.st.avatar ? `<defs><clipPath id="gc-${n.id}"><circle cx="${n.x}" cy="${n.y}" r="25"/></clipPath></defs><image href="${esc(n.st.avatar)}" x="${n.x - 25}" y="${n.y - 25}" width="50" height="50" clip-path="url(#gc-${n.id})" preserveAspectRatio="xMidYMid slice"/>` : ''}
        <text x="${n.x}" y="${n.y + 42}" text-anchor="middle" fill="#e8edf5" font-size="12.5" font-weight="700">${esc(n.st.name.split('（')[0])}</text>
      </g>`;
    }
    setTimeout(() => {
      document.querySelectorAll('.graph-node').forEach(g => {
        g.addEventListener('mouseenter', () => {
          const id = g.getAttribute('data-gnode');
          document.querySelectorAll('.graph-edge').forEach(p => {
            const hit = p.getAttribute('data-a') === id || p.getAttribute('data-b') === id;
            p.setAttribute('stroke', hit ? '#ff5468' : 'rgba(150,170,210,0.12)');
            p.setAttribute('stroke-width', hit ? '2.6' : '1.2');
          });
        });
        g.addEventListener('click', () => openPersonById(g.getAttribute('data-gnode')));
      });
    }, 0);
    return `${tabs}<p style="font-size:12px;color:var(--text-dim);margin-top:0">提示：鼠标悬停在角色头像上会高亮 TA 的关系线，点击头像查看关系详情。只显示当前已读进度解锁的关系（想解锁更多关系可在人物卡弹窗内点关系人姓名跳转查看）。</p><div class="graph-wrap"><svg viewBox="0 0 ${W} ${H}">${edges}${nodesSvg}</svg></div>`;
  }

  // ---------- Person Modal ----------
  function openPersonById(pid, pushHist = false) {
    const p = personsById.get(pid);
    if (!p || isCardMergedAway(pid)) {
      const targetRule = PDATA.mergeRules.find(m => m.fromId === pid && unlockedSeq() >= m.minSeq);
      if (targetRule) return openPersonById(targetRule.toId, pushHist);
    }
    if (!p) return;
    if (pushHist) modalHistory.push(modalHistory[modalHistory.length - 1]);
    renderCuratedModal(p, null);
  }

  function openPersonBySpeaker(name, avatar, portrait, ctx) {
    const pid = resolvePersonIdForSpeaker(name);
    if (pid) {
      modalHistory = [];
      const p = personsById.get(pid);
      renderCuratedModal(p, ctx ? Object.assign({ av: avatar, port: portrait, clickedName: name }, ctx) : null);
      return;
    }
    modalHistory = [];
    renderNpcModal(name, avatar || META.speakerIcon[name] || null, portrait || META.speakerPortrait[name] || null, ctx);
  }

  function renderModalShell(inner) {
    const overlay = document.getElementById('modal-overlay');
    const box = document.getElementById('modal-box');
    box.innerHTML = `<button class="modal-close" id="modal-close-btn" title="关闭">×</button>` + inner;
    overlay.style.display = 'flex';
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  }
  function closeModal() {
    document.getElementById('modal-overlay').style.display = 'none';
    modalHistory = [];
  }
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target.id === 'modal-overlay') closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (document.getElementById('lightbox').style.display === 'flex') document.getElementById('lightbox').style.display = 'none';
      else closeModal();
    }
  });
  document.getElementById('lightbox').addEventListener('click', () => { document.getElementById('lightbox').style.display = 'none'; });
  document.addEventListener('click', e => {
    const cg = e.target.closest('.cg-frame');
    if (cg && currentView === 'chapter') {
      const img = cg.querySelector('img');
      if (img) {
        document.getElementById('lightbox-img').src = img.src;
        document.getElementById('lightbox').style.display = 'flex';
      }
    }
  });

  function bindAppearanceChips() {
    document.querySelectorAll('[data-m-jump]').forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-m-jump');
      closeModal();
      if (location.hash === '#chapter/' + id) renderChapter(id);
      else location.hash = '#chapter/' + id;
    }));
  }

  function renderCuratedModal(p, ctx, stageOverrideIdx, skipPush) {
    const st = stageOverrideIdx !== undefined ? p.stages[stageOverrideIdx] : getPersonStage(p);
    const u = unlockedSeq();
    const groupName = factionsById.get(p.group)?.name || '';
    const unlockedStages = p.stages.map((s, i) => ({ s, i })).filter(x => x.s.minSeq <= u);

    // Appearance nodes across matched speaker names + this stage primary names
    const nodeSet = new Set();
    const namesToCheck = [...(p.match || []), st.name.split(/[（(]/)[0].trim()];
    for (const nm of namesToCheck) {
      for (const nid of (META.speakerAppearances[nm] || [])) nodeSet.add(nid);
    }
    const appNodes = [...nodeSet].map(id => spineById.get(id)).filter(Boolean).sort((a, b) => a.seq - b.seq);

    const relHtml = p.relations.filter(r => r.minSeq <= u).map(r => {
      const tp = personsById.get(r.to);
      if (!tp) return '';
      const tst = getPersonStage(tp);
      return `<button class="rel-btn" data-rel-person="${esc(tp.id)}">${esc(tst.name.split('（')[0])}<span>${esc(r.label)}</span></button>`;
    }).join('');

    const ctxHtml = ctx && (ctx.role || ctx.note) ? `<div class="ctx-box"><b>本章登场确认${ctx.chapterTitle ? '（' + esc(ctx.chapterTitle) + '）' : ''}：</b>${ctx.role ? `<div style="color:var(--cyan);font-weight:600">${esc(ctx.role)}</div>` : ''}${ctx.note ? `<div>${esc(ctx.note)}</div>` : ''}</div>` : '';

    const html = `<div class="modal-grid">
      <div class="modal-left">
        <div class="ml-portrait">${st.portrait || (ctx && ctx.port) ? `<img src="${esc(st.portrait || ctx.port)}" alt="${esc(st.name)}">` : ''}</div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:10px">${avatarHtml(st.avatar || (ctx && ctx.av), st.name)}<span style="font-weight:700;font-size:13px">${esc(groupName)}</span></div>
      </div>
      <div class="modal-right">
        ${modalHistory.length ? '<button class="btn ghost" id="m-back-btn" style="padding:3px 8px;font-size:11px;margin-bottom:8px">← 返回上一角色</button>' : ''}
        <h2>${esc(st.name)}</h2>
        <div class="modal-sub">${esc(st.role)}</div>
        <div class="modal-org">所属 / 阵营：${esc(st.org)}</div>
        ${unlockedStages.length > 1 ? `<div class="chip-wrap" style="margin:6px 0 12px">${unlockedStages.map(x => `<button class="mini-chip" style="cursor:pointer;${x.i === (stageOverrideIdx !== undefined ? stageOverrideIdx : p.stages.indexOf(st)) ? 'border-color:var(--accent);color:var(--accent)' : ''}" data-stage-idx="${x.i}">阶段：${esc(x.s.name)}</button>`).join('')}</div>` : ''}
        ${ctxHtml}
        <div class="modal-bio">${esc(st.bio)}</div>
        ${st.rel ? `<div class="modal-bio" style="color:var(--text-dim);font-size:13px">与你的关系：${esc(st.rel)}</div>` : ''}
        ${relHtml ? `<div class="modal-rel-sec"><div style="font-size:12px;font-weight:700;color:var(--accent)">人物关系（已解锁部分，点击可继续查人）</div><div class="rel-row">${relHtml}</div></div>` : ''}
        ${appNodes.length ? `<div class="modal-rel-sec"><div style="font-size:12px;font-weight:700;color:var(--cyan)">TA 登场的章节（共 ${appNodes.length} 个节点，点击直达回读）</div><div class="chip-wrap">${appNodes.map(n => `<button class="mini-chip" style="cursor:pointer;color:var(--text)" data-m-jump="${esc(n.id)}">${esc(n.kind === 'main' ? n.title : n.label)}</button>`).join('')}</div></div>` : ''}
        ${prefs.spoiler ? `<p style="font-size:11.5px;color:var(--text-muted);margin-top:12px">防剧透模式开启中：人物别名、真身与关系只显示你已读进度内的信息。</p>` : ''}
      </div>
    </div>`;
    renderModalShell(html);

    document.querySelectorAll('[data-rel-person]').forEach(b => b.addEventListener('click', () => {
      modalHistory.push(p.id);
      renderCuratedModal(personsById.get(b.getAttribute('data-rel-person')), null);
    }));
    document.querySelectorAll('[data-stage-idx]').forEach(b => b.addEventListener('click', () => {
      renderCuratedModal(p, ctx, Number(b.getAttribute('data-stage-idx')), true);
    }));
    const backBtn = document.getElementById('m-back-btn');
    if (backBtn) backBtn.addEventListener('click', () => {
      const prevId = modalHistory.pop();
      if (prevId && personsById.has(prevId)) renderCuratedModal(personsById.get(prevId), null);
      else closeModal();
    });
    bindAppearanceChips();
  }

  function renderNpcModal(name, avatar, portrait, ctx) {
    const appNodes = (META.speakerAppearances[name] || []).map(id => spineById.get(id)).filter(Boolean).sort((a, b) => a.seq - b.seq);
    const firstNode = appNodes[0];
    const html = `<div class="modal-grid">
      <div class="modal-left">
        <div class="ml-portrait">${portrait ? `<img src="${esc(portrait)}" alt="${esc(name)}">` : `<div class="big-mono" style="align-self:center;font-size:80px;font-weight:800;color:var(--text-muted)">${esc(name.slice(0, 1))}</div>`}</div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:10px">${avatarHtml(avatar, name)}<span style="font-size:12px;color:var(--text-dim)">登场人物</span></div>
      </div>
      <div class="modal-right">
        <h2>${esc(name)}</h2>
        <div class="modal-sub">${firstNode ? `首次在本阅读流中开口：${esc(firstNode.title)}` : '本作主配角 / 剧情 NPC'}</div>
        ${ctx && ctx.note ? `<div class="ctx-box">${ctx.role ? `<div style="color:var(--cyan);font-weight:700">${esc(ctx.role)}</div>` : ''}<div>${esc(ctx.note)}</div></div>` : ''}
        <div class="modal-bio" style="color:var(--text-dim)">该角色的专属背景档案未单独收录（常见于特定活动的单元剧配角或剧情 NPC），下方列出了 TA 在阅读流中开口出现的全部章节，点击即可回读相关段落确认来历。</div>
        ${appNodes.length ? `<div class="modal-rel-sec"><div style="font-size:12px;font-weight:700;color:var(--cyan)">开口登场节点（${appNodes.length} 个）</div><div class="chip-wrap">${appNodes.map(n => `<button class="mini-chip" style="cursor:pointer;color:var(--text)" data-m-jump="${esc(n.id)}">${esc(n.kind === 'main' ? n.title : n.label)}</button>`).join('')}</div></div>` : ''}
      </div>
    </div>`;
    renderModalShell(html);
    bindAppearanceChips();
  }

  // ---------- Router ----------
  function route() {
    const h = location.hash || '#home';
    if (h.startsWith('#chapter/')) renderChapter(h.slice('#chapter/'.length));
    else if (h === '#persons') { renderPersons(); window.scrollTo({ top: 0 }); }
    else { renderHome(); window.scrollTo({ top: 0 }); }
  }
  window.addEventListener('hashchange', route);

  // Init
  document.documentElement.style.setProperty('--reading-font', prefs.fontSize + 'px');
  document.body.classList.toggle('theme-light', prefs.theme === 'light');
  document.body.classList.toggle('summary-mode', prefs.mode === 'summary');
  syncTopbarButtons();
  updateProgressBar();
  renderSidebarList();
  route();
})();
