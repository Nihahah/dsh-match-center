window.__ModuleLoader__.load({
  id: 'dsh-match-center',
  factory(require) {
    const React = require('react');
    const { useEffect, useMemo, useRef, useState } = React;
    const h = React.createElement;
    const NS = 'match-center';
    const API = '/match-center/api';
    const PANEL_KEY = 'match-center';
    const PANEL_ORDER = 12;

    let T = (key) => key;
    let activeLocale = 'zh';

    function tr(key, params) {
      let text = T(key);
      if (typeof text !== 'string') text = key;
      if (params) {
        for (const [name, value] of Object.entries(params)) {
          text = text.replaceAll(`{${name}}`, String(value));
        }
      }
      return text;
    }

    const MAX_TEAMS = 12;

    const EN_LEAGUE_NAMES = {
      'eng.1': 'Premier League',
      'eng.2': 'Championship',
      'eng.fa': 'FA Cup',
      'eng.league_cup': 'EFL Cup',
      'esp.1': 'LaLiga',
      'esp.2': 'Segunda División',
      'esp.copa_del_rey': 'Copa del Rey',
      'ita.1': 'Serie A',
      'ita.2': 'Serie B',
      'ita.coppa_italia': 'Coppa Italia',
      'ger.1': 'Bundesliga',
      'ger.2': '2. Bundesliga',
      'ger.dfb_pokal': 'DFB-Pokal',
      'fra.1': 'Ligue 1',
      'fra.2': 'Ligue 2',
      'fra.coupe_de_france': 'Coupe de France',
      'uefa.champions': 'UEFA Champions League',
      'uefa.europa': 'UEFA Europa League',
      'uefa.europa.conf': 'UEFA Conference League',
      'uefa.super_cup': 'UEFA Super Cup',
      'uefa.nations': 'UEFA Nations League',
      'uefa.euro': 'UEFA Euro',
      'fifa.world': 'FIFA World Cup',
      'fifa.worldq.uefa': 'World Cup Qualifiers (UEFA)',
      'fifa.worldq.conmebol': 'World Cup Qualifiers (CONMEBOL)',
      'fifa.worldq.concacaf': 'World Cup Qualifiers (CONCACAF)',
      'fifa.worldq.afc': 'World Cup Qualifiers (AFC)',
      'concacaf.champions': 'CONCACAF Champions Cup',
      'concacaf.gold': 'CONCACAF Gold Cup',
      'conmebol.libertadores': 'Copa Libertadores',
      'conmebol.sudamericana': 'Copa Sudamericana',
      'conmebol.america': 'Copa América',
      'usa.1': 'MLS',
      'usa.open': 'U.S. Open Cup',
      'mex.1': 'Liga MX',
      'por.1': 'Primeira Liga',
      'ned.1': 'Eredivisie',
      'sco.1': 'Scottish Premiership',
      'bel.1': 'Belgian Pro League',
      'tur.1': 'Süper Lig',
      'gre.1': 'Super League Greece',
      'jpn.1': 'J1 League',
      'jpn.2': 'J2 League',
      'kor.1': 'K League 1',
      'ksa.1': 'Saudi Pro League',
      'aus.1': 'A-League',
      'arg.1': 'Primera División (Argentina)',
      'bra.1': 'Brasileirão',
      'caf.champions': 'CAF Champions League',
      'club.friendly': 'Club Friendly',
      'friendly': 'International Friendly',
    };

    function localeTag() {
      if (!activeLocale || activeLocale === 'zh') return 'zh-CN';
      if (activeLocale === 'pt') return 'pt-BR';
      return activeLocale;
    }

    function leagueText(slug, fallback) {
      if (activeLocale !== 'zh' && slug && EN_LEAGUE_NAMES[slug]) return EN_LEAGUE_NAMES[slug];
      return fallback || tr('football');
    }

    function statusIsInactive(status) {
      const text = `${status?.name || ''} ${status?.description || ''}`;
      return /POSTPONED|CANCELED|CANCELLED|SUSPENDED|ABANDONED/i.test(text);
    }

    function looksLikePenalties(status) {
      const text = `${status?.name || ''} ${status?.description || ''} ${status?.detail || ''} ${status?.shortDetail || ''}`.toLowerCase();
      return text.includes('pen') || text.includes('shootout');
    }

    function scoreNumber(value) {
      if (value === null || value === undefined || value === '') return null;
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    }

    const zh = {
      title: '赛事中心',
      panelLabel: '赛事',
      subtitle: '你关注的球队 · 实时比分',
      addTeam: '添加球队',
      removeTeam: '取消关注',
      searchPlaceholder: '输入球队名，如 Arsenal',
      searchHint: '支持英文队名；常见球队也能输入中文，如 阿森纳、皇马、巴萨。',
      searching: '搜索中…',
      noResults: '没有找到球队，换个英文名试试',
      searchError: '搜索失败，请稍后重试',
      follow: '关注',
      following: '已关注',
      adding: '添加中…',
      addedTeam: '已关注 {name}',
      removedTeam: '已取消关注 {name}',
      settings: '设置',
      settingsTitle: '赛前预告提前量',
      settingsHint: '在开赛前多少分钟进入赛前预告。默认 30 分钟。',
      minutes: '分钟',
      save: '保存',
      saving: '保存中…',
      settingsSaved: '设置已保存',
      settingsRange: '请输入 1–1440 之间的整数',
      close: '关闭',
      refresh: '刷新',
      refreshing: '刷新中…',
      updatedJustNow: '刚刚更新',
      updatedMinutesAgo: '{n} 分钟前更新',
      updatedHoursAgo: '{n} 小时前更新',
      updatedNever: '尚未更新',
      live: '直播中',
      halftime: '中场',
      pre: '未开赛',
      post: '完场',
      postponed: '延期',
      canceled: '已取消',
      suspended: '暂停',
      abandoned: '中止',
      inactiveNote: '该场比赛已延期、取消或暂停，等待赛程更新。',
      scoreUnavailable: '比分暂不可用，稍后会自动更新。',
      penaltyResult: '点球大战结束',
      teamCount: '已关注 {n}/{max}',
      limitReached: '已达上限',
      waitingKickoff: '等待开球',
      kickoffIn: '距开球',
      beginsIn: '距开赛',
      preview: '赛前预告',
      nextMatch: '下一场比赛',
      previewStarts: '开球前 {n} 分钟进入赛前预告',
      kickoff: '开球',
      venue: '场地',
      today: '今天',
      tomorrow: '明天',
      yesterday: '昨天',
      football: '足球',
      versus: '对',
      dayUnit: '天',
      noTeamsTitle: '关注一支球队，开始看比赛',
      noTeamsBody: '添加球队后，这里会显示下一场比赛、赛前预告、实时比分和完场总结。',
      noMatchesTitle: '近期没有关注的比赛',
      noMatchesBody: '未来 {n} 天内没有关注球队的赛程。可以稍后刷新，或添加其他球队。',
      loading: '正在同步赛程…',
      loadingHint: '首次同步需要几秒钟',
      errorTitle: '数据暂时无法更新',
      retry: '重试',
      errorBanner: '部分数据可能已过期，正在显示上次结果。',
      lastSuccess: '上次成功更新：{time}',
      allMatches: '全部比赛',
      summary: '赛况总结',
      matchEvents: '关键事件',
      stats: '数据对比',
      recentForm: '近五场战绩',
      noEvents: '暂无进球或红黄牌',
      noForm: '暂无近五场数据',
      noDetail: '详细数据更新中…',
      fullTimeSentence: '全场战罢，{home} {hs}-{as} {away}，{result}。',
      draw: '双方战平',
      winner: '{team}获胜',
      assist: '助攻',
      goal: '进球',
      penalty: '点球',
      ownGoal: '乌龙球',
      yellow: '黄牌',
      red: '红牌',
      var: 'VAR',
      winShort: '胜',
      drawShort: '平',
      lossShort: '负',
      homeShort: '主',
      awayShort: '客',
      source: '数据来源：ESPN 公开接口 · 时间按本机时区显示',
      networkError: '网络请求失败',
      requestFailed: '请求失败',
      statusOther: '状态更新中',
      statPossession: '控球率',
      statShots: '射门',
      statShotsOnTarget: '射正',
      statCorners: '角球',
      statFouls: '犯规',
      statPassAccuracy: '传球成功率',
    };

    const en = {
      title: 'Match center',
      panelLabel: 'Matches',
      subtitle: 'Teams you follow · live scores',
      addTeam: 'Add team',
      removeTeam: 'Unfollow',
      searchPlaceholder: 'Search a team, e.g. Arsenal',
      searchHint: 'English names work best; common clubs also accept Chinese names such as 阿森纳, 皇马, 巴萨.',
      searching: 'Searching…',
      noResults: 'No team found. Try the English name',
      searchError: 'Search failed. Please try again',
      follow: 'Follow',
      following: 'Following',
      adding: 'Adding…',
      addedTeam: 'Following {name}',
      removedTeam: 'Unfollowed {name}',
      settings: 'Settings',
      settingsTitle: 'Preview lead time',
      settingsHint: 'How many minutes before kickoff the pre-match preview appears. Default 30.',
      minutes: 'minutes',
      save: 'Save',
      saving: 'Saving…',
      settingsSaved: 'Settings saved',
      settingsRange: 'Enter a whole number from 1 to 1440',
      close: 'Close',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      updatedJustNow: 'Updated just now',
      updatedMinutesAgo: 'Updated {n} min ago',
      updatedHoursAgo: 'Updated {n} h ago',
      updatedNever: 'Not updated yet',
      live: 'Live',
      halftime: 'Half-time',
      pre: 'Scheduled',
      post: 'Full time',
      postponed: 'Postponed',
      canceled: 'Cancelled',
      suspended: 'Suspended',
      abandoned: 'Abandoned',
      inactiveNote: 'This fixture is postponed, cancelled or suspended. Waiting for an update.',
      scoreUnavailable: 'Score unavailable. It will update automatically.',
      penaltyResult: 'decided on penalties',
      teamCount: '{n}/{max} followed',
      limitReached: 'Limit reached',
      waitingKickoff: 'Waiting for kickoff',
      kickoffIn: 'Kickoff in',
      beginsIn: 'Starts in',
      preview: 'Pre-match',
      nextMatch: 'Next match',
      previewStarts: 'Pre-match preview starts {n} minutes before kickoff',
      kickoff: 'Kickoff',
      venue: 'Venue',
      today: 'Today',
      tomorrow: 'Tomorrow',
      yesterday: 'Yesterday',
      football: 'Football',
      versus: 'vs',
      dayUnit: 'd',
      noTeamsTitle: 'Follow a team to get started',
      noTeamsBody: 'Add a team to see its next match, pre-match preview, live score and full-time summary here.',
      noMatchesTitle: 'No followed matches recently',
      noMatchesBody: 'No fixtures are available for your teams in the next {n} days. Refresh later or add another team.',
      loading: 'Syncing fixtures…',
      loadingHint: 'The first sync takes a few seconds',
      errorTitle: 'Data is temporarily unavailable',
      retry: 'Retry',
      errorBanner: 'Some data may be stale; showing the last successful result.',
      lastSuccess: 'Last successful update: {time}',
      allMatches: 'All matches',
      summary: 'Match summary',
      matchEvents: 'Key events',
      stats: 'Match stats',
      recentForm: 'Last five',
      noEvents: 'No goals or cards yet',
      noForm: 'No recent form available',
      noDetail: 'Detailed data is updating…',
      fullTimeSentence: 'Full time: {home} {hs}-{as} {away}, {result}.',
      draw: 'the points are shared',
      winner: '{team} win',
      assist: 'assist',
      goal: 'Goal',
      penalty: 'Penalty',
      ownGoal: 'Own goal',
      yellow: 'Yellow card',
      red: 'Red card',
      var: 'VAR',
      winShort: 'W',
      drawShort: 'D',
      lossShort: 'L',
      homeShort: 'H',
      awayShort: 'A',
      source: 'Data: ESPN public API · times shown in your local timezone',
      networkError: 'Network request failed',
      requestFailed: 'Request failed',
      statusOther: 'Status updating',
      statPossession: 'Possession',
      statShots: 'Shots',
      statShotsOnTarget: 'On target',
      statCorners: 'Corners',
      statFouls: 'Fouls',
      statPassAccuracy: 'Pass accuracy',
    };

    const CSS = `
.mc-page{height:100%;min-height:0;display:flex;flex-direction:column;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);}
.mc-page *{box-sizing:border-box;}
.mc-page button{font:inherit;font-family:inherit;}
.mc-head{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 24px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);}
.mc-head-left{display:flex;align-items:center;gap:10px;min-width:0;}
.mc-brand{width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);}
.mc-head-text{min-width:0;}
.mc-head-title{margin:0;font-size:16px;font-weight:600;line-height:22px;letter-spacing:.01em;color:var(--dsw-alias-label-primary);}
.mc-head-sub{margin-top:1px;font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.mc-head-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto;}
.mc-updated{font-size:12px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;}
.mc-body{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:16px 24px 28px;}
.mc-inner{width:100%;max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:12px;}
.mc-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:30px;padding:0 11px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:1;cursor:pointer;transition:background .15s ease,border-color .15s ease,opacity .15s ease;flex:0 0 auto;}
.mc-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2);}
.mc-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
.mc-btn:disabled{opacity:.55;cursor:default;}
.mc-btn--primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);}
.mc-btn--primary:hover:not(:disabled){background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);opacity:.9;}
.mc-btn--small{height:26px;padding:0 10px;font-size:12px;border-radius:7px;}
.mc-btn--ghost{background:transparent;}
.mc-spinner{display:inline-block;width:20px;height:20px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);animation:mc-spin .85s linear infinite;flex:0 0 auto;}
.mc-spinner--sm{width:12px;height:12px;border-width:1.5px;}
.mc-teambar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;}
.mc-chip{display:inline-flex;align-items:center;gap:6px;max-width:240px;height:32px;padding:0 4px 0 9px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:12.5px;line-height:1;}
.mc-chip-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mc-chip-remove{width:22px;height:22px;border-radius:999px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;flex:0 0 auto;}
.mc-chip-remove:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}
.mc-chip-remove:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
.mc-add{display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 12px;border-radius:999px;border:1px dashed var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12.5px;cursor:pointer;}
.mc-add:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary);}
.mc-add:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
.mc-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:14px;padding:16px;}
.mc-card-title{margin:0 0 10px;font-size:12.5px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);}
.mc-stage{display:flex;flex-direction:column;gap:10px;}
.mc-stage-top{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:24px;}
.mc-stage-label{display:flex;align-items:center;gap:8px;min-width:0;font-size:12px;color:var(--dsw-alias-label-secondary);}
.mc-stage-badges{display:flex;align-items:center;gap:6px;flex:0 0 auto;}
.mc-mini-tag{font-size:11.5px;line-height:1;color:var(--dsw-alias-label-secondary);padding:0 2px;}
.mc-pill{display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:11.5px;font-weight:600;line-height:1;white-space:nowrap;color:var(--dsw-alias-label-secondary);}
.mc-pill--live{color:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);}
.mc-pill--warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary);}
.mc-pill--muted{color:var(--dsw-alias-label-secondary);}
.mc-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-brand-primary);animation:mc-pulse 1.6s ease-in-out infinite;flex:0 0 auto;}
.mc-hero{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:16px;padding:20px 20px 14px;}
.mc-hero--live{border-color:var(--dsw-alias-brand-primary);}
.mc-hero--preview{border-color:var(--dsw-alias-border-l2);}
.mc-teams-row{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:16px;padding:8px 0 14px;}
.mc-team{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;}
.mc-team-name{font-size:13.5px;font-weight:600;line-height:1.35;text-align:center;max-width:100%;overflow-wrap:anywhere;}
.mc-hero-center{min-width:88px;display:flex;align-items:center;justify-content:center;text-align:center;}
.mc-score{font-size:38px;line-height:1;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap;}
.mc-score-sep{margin:0 5px;font-weight:400;color:var(--dsw-alias-label-secondary);}
.mc-vs{font-size:21px;line-height:1;font-weight:600;letter-spacing:.09em;color:var(--dsw-alias-label-secondary);}
.mc-meta-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}
.mc-meta-item{display:inline-flex;align-items:baseline;gap:6px;min-width:0;}
.mc-meta-label{color:var(--dsw-alias-label-secondary);flex:0 0 auto;}
.mc-meta-value{color:var(--dsw-alias-label-primary);min-width:0;overflow-wrap:anywhere;}
.mc-countdown-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding:10px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);}
.mc-countdown-copy{min-width:0;}
.mc-countdown-label{font-size:12px;color:var(--dsw-alias-label-secondary);}
.mc-countdown-note{margin-top:2px;font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);}
.mc-countdown{font-size:18px;line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;flex:0 0 auto;}
.mc-preview-note{margin-top:2px;padding:0 2px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}
.mc-detail-stack{display:flex;flex-direction:column;gap:10px;}
.mc-muted{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);}
.mc-pending{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);padding:12px 14px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);border:1px dashed var(--dsw-alias-border-l2);}
.mc-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
.mc-form-team{font-size:12.5px;font-weight:600;line-height:1.4;margin-bottom:7px;overflow-wrap:anywhere;}
.mc-form-pills{display:flex;align-items:center;gap:4px;}
.mc-form-pill{width:24px;height:24px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:600;line-height:1;flex:0 0 auto;}
.mc-form-pill--win{background:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-bg-base);}
.mc-form-pill--draw{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);}
.mc-form-pill--loss{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-bg-base);}
.mc-timeline{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;}
.mc-event{display:grid;grid-template-columns:46px 20px minmax(0,1fr);align-items:flex-start;gap:8px;padding:8px 0;border-bottom:1px solid var(--dsw-alias-border-l1);}
.mc-event:last-child{border-bottom:0;padding-bottom:2px;}
.mc-event:first-child{padding-top:2px;}
.mc-event-min{font-size:12px;line-height:1.45;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);white-space:nowrap;padding-top:1px;}
.mc-event-glyph{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding-top:1px;flex:0 0 auto;}
.mc-card-glyph{display:inline-block;width:9px;height:12px;border-radius:2px;}
.mc-card-glyph--yellow{background:var(--dsw-alias-state-warn-primary);}
.mc-card-glyph--red{background:var(--dsw-alias-state-error-primary);}
.mc-var-glyph{font-size:8px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);}
.mc-event-main{font-size:12.5px;font-weight:550;line-height:1.45;overflow-wrap:anywhere;}
.mc-event-sub{font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
.mc-stat-teams{display:flex;justify-content:space-between;gap:8px;margin-bottom:10px;font-size:11.5px;color:var(--dsw-alias-label-secondary);}
.mc-stat-teams span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mc-stat-row + .mc-stat-row{margin-top:11px;}
.mc-stat-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:12px;line-height:1.4;}
.mc-stat-value{font-variant-numeric:tabular-nums;font-weight:550;min-width:42px;}
.mc-stat-value--away{text-align:right;}
.mc-stat-label{color:var(--dsw-alias-label-secondary);text-align:center;flex:1 1 auto;}
.mc-stat-bars{display:flex;gap:2px;height:5px;margin-top:5px;border-radius:999px;overflow:hidden;background:var(--dsw-alias-bg-layer-2);}
.mc-stat-bar{display:block;height:100%;border-radius:999px;}
.mc-stat-bar--home{background:var(--dsw-alias-brand-primary);}
.mc-stat-bar--away{background:var(--dsw-alias-state-idle-primary);}
.mc-stat-bars--stacked{display:flex;flex-direction:column;gap:3px;height:auto;border-radius:0;overflow:visible;background:transparent;}
.mc-stat-track{display:block;height:5px;border-radius:999px;overflow:hidden;background:var(--dsw-alias-bg-layer-2);}
.mc-stat-track .mc-stat-bar{height:100%;}
.mc-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}
.mc-summary-lead{margin:0;font-size:14px;line-height:1.65;font-weight:500;}
.mc-scorers{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:7px;}
.mc-scorers li{display:flex;align-items:baseline;gap:10px;font-size:12.5px;line-height:1.45;}
.mc-scorer-min{flex:0 0 auto;min-width:36px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);}
.mc-list-title{margin:4px 0 8px;padding:0 2px;font-size:12px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-secondary);}
.mc-match-list{display:flex;flex-direction:column;gap:6px;}
.mc-match-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:inherit;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease;}
.mc-match-row:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);}
.mc-match-row:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
.mc-match-row.is-selected{border-color:var(--dsw-alias-brand-primary);}
.mc-row-main{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:4px;}
.mc-row-teams{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;}
.mc-row-team{display:flex;align-items:center;gap:6px;min-width:0;font-size:12.5px;font-weight:550;}
.mc-row-team--away{justify-content:flex-end;}
.mc-row-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mc-row-score{font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--dsw-alias-label-primary);}
.mc-row-meta{font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mc-row-side{flex:0 0 auto;}
.mc-search-card{padding:14px 16px 16px;}
.mc-search-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;}
.mc-search-card-head-left{display:flex;align-items:baseline;gap:8px;min-width:0;flex-wrap:wrap;}
.mc-search-card-title{margin:0;font-size:13px;font-weight:600;}
.mc-search-box{display:flex;align-items:center;gap:8px;height:36px;padding:0 10px;border-radius:9px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);}
.mc-search-box:focus-within{border-color:var(--dsw-alias-brand-primary);}
.mc-search-icon{display:inline-flex;align-items:center;color:var(--dsw-alias-label-secondary);flex:0 0 auto;}
.mc-input{flex:1 1 auto;min-width:0;height:32px;border:0;outline:0;background:transparent;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.4;padding:0;}
.mc-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.8;}
.mc-search-hint{margin-top:7px;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);}
.mc-search-status{display:flex;align-items:center;gap:8px;margin-top:9px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}
.mc-inline-error{margin-top:9px;font-size:12px;line-height:1.5;color:var(--dsw-alias-state-error-primary);}
.mc-search-results{display:flex;flex-direction:column;gap:2px;margin-top:8px;max-height:260px;overflow-y:auto;}
.mc-search-result{display:flex;align-items:center;gap:10px;padding:6px 6px;border-radius:8px;}
.mc-search-result:hover{background:var(--dsw-alias-bg-layer-2);}
.mc-search-result-main{flex:1 1 auto;min-width:0;}
.mc-result-name{font-size:12.5px;font-weight:550;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mc-result-league{font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.mc-settings{padding:14px 16px 16px;}
.mc-settings-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
.mc-settings-title{margin:0;font-size:13px;font-weight:600;line-height:1.4;}
.mc-settings-desc{margin:4px 0 0;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);}
.mc-settings-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px;}
.mc-number{width:84px;height:32px;padding:0 9px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:13px;outline:0;}
.mc-number:focus{border-color:var(--dsw-alias-brand-primary);}
.mc-empty{padding:34px 22px 28px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;}
.mc-empty-icon{display:inline-flex;color:var(--dsw-alias-brand-primary);margin-bottom:4px;}
.mc-empty-title{margin:0;font-size:17px;line-height:1.4;font-weight:600;}
.mc-empty-body{margin:0;max-width:480px;font-size:13px;line-height:1.65;color:var(--dsw-alias-label-secondary);}
.mc-empty .mc-search{width:100%;max-width:520px;margin-top:14px;text-align:left;}
.mc-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:66px 20px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.5;text-align:center;}
.mc-loading-hint{font-size:12px;}
.mc-error{padding:32px 22px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;}
.mc-error-title{margin:0;font-size:15px;font-weight:600;}
.mc-error-message{margin:0;max-width:460px;font-size:12.5px;line-height:1.6;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
.mc-banner{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:9px 12px;border-radius:9px;border:1px solid var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-1);font-size:12px;line-height:1.5;}
.mc-banner-text{min-width:0;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;}
.mc-banner-sub{margin-top:2px;color:var(--dsw-alias-label-secondary);font-size:11.5px;}
.mc-toast{align-self:center;font-size:12.5px;line-height:1.5;padding:8px 13px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);}
.mc-footer{padding:6px 2px 0;font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);text-align:center;}
.mc-logo{display:block;object-fit:contain;flex:0 0 auto;}
.mc-logo-fallback{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-weight:600;flex:0 0 auto;line-height:1;overflow:hidden;}
@keyframes mc-spin{to{transform:rotate(360deg);}}
@keyframes mc-pulse{0%,100%{opacity:1;}50%{opacity:.35;}}
@media (max-width:720px){
  .mc-head{padding:12px 16px 10px;}
  .mc-body{padding:12px 16px 24px;}
  .mc-head-sub{display:none;}
  .mc-brand{width:30px;height:30px;}
  .mc-updated{display:none;}
  .mc-hero{padding:16px 12px 12px;}
  .mc-teams-row{gap:8px;}
  .mc-team-name{font-size:12.5px;}
  .mc-score{font-size:32px;}
  .mc-form-grid{grid-template-columns:1fr;gap:12px;}
  .mc-card{padding:14px;}
  .mc-row-side .mc-pill{font-size:11px;padding:0 6px;}
}
@media (max-width:520px){
  .mc-btn-label{display:none;}
  .mc-btn{padding:0 9px;}
  .mc-head-actions{gap:6px;}
  .mc-match-row{gap:8px;padding:9px 10px;}
  .mc-row-team{font-size:12px;gap:4px;}
  .mc-row-team .mc-logo{display:none;}
}
@media (prefers-reduced-motion:reduce){
  .mc-spinner,.mc-dot{animation:none;}
}
`;

    function injectStyles() {
      if (typeof document === 'undefined' || !document.head) return () => {};
      const style = document.createElement('style');
      style.setAttribute('data-dsh-match-center', '');
      style.textContent = CSS;
      document.head.appendChild(style);
      return () => {
        try {
          style.remove();
        } catch {
          // ignore cleanup failure during navigation
        }
      };
    }

    async function callApi(payload, signal) {
      let response;
      try {
        response = await fetch(API, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          cache: 'no-store',
          signal,
        });
      } catch (error) {
        if (error?.name === 'AbortError') throw error;
        throw new Error(tr('networkError'));
      }
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      if (!response.ok) {
        throw new Error(data?.error || `HTTP ${response.status}`);
      }
      if (!data || !data.ok) {
        throw new Error(data?.error || tr('requestFailed'));
      }
      return data;
    }

    function pad2(value) {
      return value < 10 ? `0${value}` : `${value}`;
    }

    function localDayStart(ms) {
      const date = new Date(ms);
      return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    }

    function dayDiff(iso, nowMs) {
      const target = Date.parse(iso);
      if (!Number.isFinite(target)) return 0;
      return Math.round((localDayStart(target) - localDayStart(nowMs)) / 86_400_000);
    }

    function formatKickoff(iso, nowMs) {
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '—';
      const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
      const diff = dayDiff(iso, nowMs);
      if (diff === 0) return `${tr('today')} ${time}`;
      if (diff === 1) return `${tr('tomorrow')} ${time}`;
      if (diff === -1) return `${tr('yesterday')} ${time}`;
      const day = new Intl.DateTimeFormat(localeTag(), {
        month: 'short',
        day: 'numeric',
        weekday: 'short',
      }).format(date);
      return `${day} ${time}`;
    }

    function formatCountdown(remainingMs) {
      const total = Math.max(0, Math.floor(remainingMs / 1000));
      const days = Math.floor(total / 86_400);
      const hours = Math.floor((total % 86_400) / 3_600);
      const minutes = Math.floor((total % 3_600) / 60);
      const seconds = total % 60;
      if (days > 0) return `${days}${tr('dayUnit')} ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
      return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    }

    function relativeUpdated(iso, nowMs) {
      if (!iso) return tr('updatedNever');
      const time = Date.parse(iso);
      if (!Number.isFinite(time)) return tr('updatedNever');
      const diff = Math.max(0, nowMs - time);
      if (diff < 60_000) return tr('updatedJustNow');
      if (diff < 3_600_000) return tr('updatedMinutesAgo', { n: Math.floor(diff / 60_000) });
      if (diff < 86_400_000) return tr('updatedHoursAgo', { n: Math.floor(diff / 3_600_000) });
      return formatKickoff(iso, nowMs);
    }

    function statusMeta(status) {
      const state = status?.state || 'other';
      const text = `${status?.name || ''} ${status?.description || ''}`.toLowerCase();
      if (state === 'post') return { kind: 'post', label: tr('post') };
      if (state === 'in') {
        if (text.includes('halftime') || text.includes('half time') || text.includes('half-time')) {
          return { kind: 'live', label: tr('halftime') };
        }
        return { kind: 'live', label: tr('live') };
      }
      if (state === 'pre') {
        if (text.includes('postponed')) return { kind: 'warn', label: tr('postponed') };
        if (text.includes('canceled') || text.includes('cancelled')) {
          return { kind: 'muted', label: tr('canceled') };
        }
        if (text.includes('suspended')) return { kind: 'warn', label: tr('suspended') };
        if (text.includes('abandoned')) return { kind: 'warn', label: tr('abandoned') };
        return { kind: 'pre', label: tr('pre') };
      }
      return { kind: 'muted', label: status?.description || status?.shortDetail || tr('statusOther') };
    }

    function matchMode(match, nowMs, previewMinutes) {
      const state = match?.status?.state;
      if (state === 'in') return 'live';
      if (state === 'post') return 'summary';
      if (state === 'pre') {
        if (statusIsInactive(match.status)) return 'inactive';
        const kickoff = Date.parse(match.date);
        if (Number.isFinite(kickoff) && nowMs >= kickoff - previewMinutes * 60_000) return 'preview';
        return 'next';
      }
      return 'other';
    }

    function teamName(team) {
      return team?.shortName || team?.name || '—';
    }

    function statLabel(key) {
      switch (key) {
        case 'possession':
          return tr('statPossession');
        case 'shots':
          return tr('statShots');
        case 'shotsOnTarget':
          return tr('statShotsOnTarget');
        case 'corners':
          return tr('statCorners');
        case 'fouls':
          return tr('statFouls');
        case 'passAccuracy':
          return tr('statPassAccuracy');
        default:
          return key;
      }
    }

    function statValueText(stat, value) {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
      const number = Number(value);
      const rounded = Number.isInteger(number)
        ? String(number)
        : String(Math.round(number * 10) / 10);
      return stat.unit === 'percent' ? `${rounded}%` : rounded;
    }

    function statShare(stat) {
      const home = scoreNumber(stat.home);
      const away = scoreNumber(stat.away);
      if (home === null || away === null) return null;
      const total = home + away;
      if (total <= 0) return null;
      const homeShare = Math.min(100, Math.max(0, Math.round((home / total) * 100)));
      return { home: homeShare, away: 100 - homeShare };
    }

    function percentWidth(value) {
      const number = Number(value);
      if (!Number.isFinite(number)) return 0;
      return Math.min(100, Math.max(0, number));
    }

    function formText(item) {
      const result = String(item.result || '').toUpperCase();
      const letter =
        result === 'W'
          ? tr('winShort')
          : result === 'D'
            ? tr('drawShort')
            : result === 'L'
              ? tr('lossShort')
              : '–';
      return {
        letter,
        kind: result === 'W' ? 'win' : result === 'D' ? 'draw' : result === 'L' ? 'loss' : 'draw',
      };
    }

    function summarySentence(match) {
      const home = match.home;
      const away = match.away;
      const hs = scoreNumber(home?.score);
      const as = scoreNumber(away?.score);
      if (hs === null || as === null) return tr('scoreUnavailable');
      const result =
        hs === as
          ? looksLikePenalties(match.status)
            ? tr('penaltyResult')
            : tr('draw')
          : tr('winner', { team: hs > as ? teamName(home) : teamName(away) });
      return tr('fullTimeSentence', {
        home: teamName(home),
        hs,
        as,
        away: teamName(away),
        result,
      });
    }

    function IconBase({ size = 16, children }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: 'false',
        },
        children,
      );
    }

    function RefreshGlyph({ size = 16 }) {
      return h(IconBase, { size }, [
        h('path', { key: 'a', d: 'M20 11a8 8 0 0 0-14.6-4.2L4 8', }),
        h('path', { key: 'b', d: 'M4 4v4h4' }),
        h('path', { key: 'c', d: 'M4 13a8 8 0 0 0 14.6 4.2L20 16' }),
        h('path', { key: 'd', d: 'M20 20v-4h-4' }),
      ]);
    }

    function GearGlyph({ size = 16 }) {
      const spokes = [];
      for (let index = 0; index < 8; index += 1) {
        const angle = (index * Math.PI) / 4;
        const inner = 6.8;
        const outer = 9;
        spokes.push(
          h('path', {
            key: `spoke-${index}`,
            d: `M${(12 + Math.cos(angle) * inner).toFixed(2)} ${(12 + Math.sin(angle) * inner).toFixed(2)}L${(12 + Math.cos(angle) * outer).toFixed(2)} ${(12 + Math.sin(angle) * outer).toFixed(2)}`,
          }),
        );
      }
      return h(IconBase, { size }, [
        h('circle', { key: 'ring', cx: 12, cy: 12, r: 5.4 }),
        h('circle', { key: 'hole', cx: 12, cy: 12, r: 2 }),
        ...spokes,
      ]);
    }

    function PlusGlyph({ size = 14 }) {
      return h(IconBase, { size }, [
        h('path', { key: 'a', d: 'M12 5v14' }),
        h('path', { key: 'b', d: 'M5 12h14' }),
      ]);
    }

    function CloseGlyph({ size = 12 }) {
      return h(IconBase, { size }, [
        h('path', { key: 'a', d: 'M6 6l12 12' }),
        h('path', { key: 'b', d: 'M18 6L6 18' }),
      ]);
    }

    function SearchGlyph({ size = 15 }) {
      return h(IconBase, { size }, [
        h('circle', { key: 'c', cx: 10.8, cy: 10.8, r: 6.3 }),
        h('path', { key: 'l', d: 'M15.5 15.5L21 21' }),
      ]);
    }

    function BallGlyph({ size = 20 }) {
      const seam = {
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      };
      return h(
        'svg',
        {
          viewBox: '0 0 36 36',
          width: size,
          height: size,
          'aria-hidden': true,
          focusable: 'false',
        },
        [
          h('circle', { key: 'outline', cx: 18, cy: 18, r: 13, ...seam }),
          h('path', {
            key: 'pentagon',
            d: 'M18 11.6 23.45 15.55 21.37 21.95 14.63 21.95 12.55 15.55 18 11.6Z',
            fill: 'currentColor',
          }),
          h('path', { key: 's0', d: 'M18 11.6V5.2', ...seam }),
          h('path', { key: 's1', d: 'M23.45 15.55L29.6 13.6', ...seam }),
          h('path', { key: 's2', d: 'M21.37 21.95L25.3 27.2', ...seam }),
          h('path', { key: 's3', d: 'M14.63 21.95L10.7 27.2', ...seam }),
          h('path', { key: 's4', d: 'M12.55 15.55L6.4 13.6', ...seam }),
        ],
      );
    }

    function Logo({ team, size = 24 }) {
      const [failed, setFailed] = useState(false);
      useEffect(() => {
        setFailed(false);
      }, [team?.logo]);
      if (team?.logo && !failed) {
        return h('img', {
          className: 'mc-logo',
          src: team.logo,
          alt: '',
          width: size,
          height: size,
          loading: 'lazy',
          referrerPolicy: 'no-referrer',
          style: { width: size, height: size },
          onError: () => setFailed(true),
        });
      }
      const initials =
        String(team?.abbreviation || team?.shortName || team?.name || '?')
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 3)
          .toUpperCase() || '?';
      return h(
        'span',
        {
          className: 'mc-logo mc-logo-fallback',
          style: { width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) },
          'aria-hidden': true,
        },
        initials,
      );
    }

    function StatusPill({ status }) {
      const meta = statusMeta(status);
      const showClock = status?.state === 'in' && status?.displayClock;
      return h(
        'span',
        { className: `mc-pill mc-pill--${meta.kind}` },
        meta.kind === 'live' ? h('span', { className: 'mc-dot', 'aria-hidden': true }) : null,
        h('span', null, `${meta.label}${showClock ? ` ${status.displayClock}` : ''}`),
      );
    }

    function TeamAvatar({ team, size }) {
      return h(Logo, { team, size });
    }

    function TeamSearch({ followed, onAdded, atLimit = false }) {
      const [query, setQuery] = useState('');
      const [results, setResults] = useState([]);
      const [status, setStatus] = useState('idle');
      const [addingId, setAddingId] = useState(null);
      const [addError, setAddError] = useState('');

      useEffect(() => {
        const text = query.trim();
        if (text.length < 2) {
          setResults([]);
          setStatus('idle');
          return undefined;
        }
        setResults([]);
        setStatus('loading');
        setAddError('');
        const controller = new AbortController();
        const timer = setTimeout(async () => {
          try {
            const data = await callApi({ action: 'search', query: text }, controller.signal);
            if (controller.signal.aborted) return;
            setResults(Array.isArray(data.results) ? data.results : []);
            setStatus('done');
          } catch (error) {
            if (controller.signal.aborted) return;
            setStatus('error');
          }
        }, 320);
        return () => {
          clearTimeout(timer);
          controller.abort();
        };
      }, [query]);

      async function add(team) {
        if (addingId) return;
        setAddingId(team.id);
        setAddError('');
        try {
          const data = await callApi({ action: 'addTeam', team });
          onAdded(data, team);
          setQuery('');
          setResults([]);
          setStatus('idle');
        } catch (error) {
          setAddError(error?.message || tr('networkError'));
        } finally {
          setAddingId(null);
        }
      }

      return h(
        'div',
        { className: 'mc-search' },
        h(
          'div',
          { className: 'mc-search-box' },
          h('span', { className: 'mc-search-icon' }, h(SearchGlyph, { size: 15 })),
          h('input', {
            className: 'mc-input',
            type: 'search',
            value: query,
            placeholder: tr('searchPlaceholder'),
            'aria-label': tr('searchPlaceholder'),
            autoFocus: true,
            spellCheck: false,
            autoComplete: 'off',
            onChange: (event) => setQuery(event.target.value),
          }),
        ),
        h('div', { className: 'mc-search-hint' }, tr('searchHint')),
        addError ? h('div', { className: 'mc-inline-error', role: 'alert' }, addError) : null,
        status === 'loading'
          ? h(
              'div',
              { className: 'mc-search-status', role: 'status' },
              h('span', { className: 'mc-spinner mc-spinner--sm', 'aria-hidden': true }),
              tr('searching'),
            )
          : null,
        status === 'error'
          ? h('div', { className: 'mc-inline-error', role: 'alert' }, tr('searchError'))
          : null,
        status === 'done' && results.length === 0
          ? h('div', { className: 'mc-search-status' }, tr('noResults'))
          : null,
        results.length > 0
          ? h(
              'div',
              { className: 'mc-search-results' },
              results.map((team) => {
                const isFollowed = followed.has(String(team.id));
                const busy = addingId === team.id;
                const capped = atLimit && !isFollowed;
                const disabled = isFollowed || addingId !== null || capped;
                return h(
                  'div',
                  { className: 'mc-search-result', key: `${team.id}:${team.league || ''}` },
                  h(Logo, { team, size: 26 }),
                  h(
                    'div',
                    { className: 'mc-search-result-main' },
                    h('div', { className: 'mc-result-name', title: team.name }, team.name),
                  h(
                    'div',
                    {
                      className: 'mc-result-league',
                      title: leagueText(team.league, team.leagueName),
                    },
                    leagueText(team.league, team.leagueName),
                  ),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: `mc-btn mc-btn--small${isFollowed ? '' : ' mc-btn--primary'}`,
                      disabled,
                      'aria-label': `${isFollowed ? tr('following') : capped ? tr('limitReached') : tr('follow')} ${team.name}`,
                      onClick: () => add(team),
                    },
                    isFollowed
                      ? tr('following')
                      : busy
                        ? tr('adding')
                        : capped
                          ? tr('limitReached')
                          : tr('follow'),
                  ),
                );
              }),
            )
          : null,
      );
    }

    function TeamBar({ teams, onRemove, onOpenAdd, busyTeam, addOpen = false, addButtonRef }) {
      return h(
        'div',
        { className: 'mc-teambar' },
        teams.map((team) =>
          h(
            'span',
            { className: 'mc-chip', key: team.id, title: team.name },
            h(Logo, { team, size: 18 }),
            h('span', { className: 'mc-chip-name' }, team.name),
            h(
              'button',
              {
                type: 'button',
                className: 'mc-chip-remove',
                'aria-label': `${tr('removeTeam')} ${team.name}`,
                title: `${tr('removeTeam')} ${team.name}`,
                disabled: busyTeam === team.id,
                onClick: () => onRemove(team),
              },
              h(CloseGlyph, { size: 11 }),
            ),
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'mc-add',
            ref: addButtonRef,
            'aria-expanded': addOpen,
            'aria-controls': 'mc-add-panel',
            onClick: onOpenAdd,
          },
          h(PlusGlyph, { size: 13 }),
          tr('addTeam'),
        ),
      );
    }

    function SettingsPanel({ settings, onSave, onClose, saving, error }) {
      const [value, setValue] = useState(String(settings?.previewMinutes ?? 30));
      useEffect(() => {
        setValue(String(settings?.previewMinutes ?? 30));
      }, [settings?.previewMinutes]);

      function submit() {
        onSave(value);
      }

      return h(
        'div',
        {
          className: 'mc-card mc-settings',
          id: 'mc-settings-panel',
          onKeyDown: (event) => {
            if (event.key === 'Escape') onClose();
          },
        },
        h(
          'div',
          { className: 'mc-settings-head' },
          h(
            'div',
            null,
            h('h2', { className: 'mc-settings-title' }, tr('settingsTitle')),
            h('p', { className: 'mc-settings-desc' }, tr('settingsHint')),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'mc-chip-remove',
              'aria-label': tr('close'),
              title: tr('close'),
              onClick: onClose,
            },
            h(CloseGlyph, { size: 12 }),
          ),
        ),
        h(
          'div',
          { className: 'mc-settings-row' },
          h('input', {
            className: 'mc-number',
            type: 'number',
            min: 1,
            max: 1440,
            step: 1,
            inputMode: 'numeric',
            value,
            autoFocus: true,
            'aria-label': tr('settingsTitle'),
            onChange: (event) => setValue(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') submit();
            },
          }),
          h('span', { className: 'mc-muted' }, tr('minutes')),
          h(
            'button',
            {
              type: 'button',
              className: 'mc-btn mc-btn--primary',
              disabled: saving,
              onClick: submit,
            },
            saving ? h('span', { className: 'mc-spinner mc-spinner--sm' }) : null,
            saving ? tr('saving') : tr('save'),
          ),
        ),
        error ? h('div', { className: 'mc-inline-error', role: 'alert' }, error) : null,
      );
    }

    function FormTeam({ team, items, nowMs }) {
      return h(
        'div',
        { className: 'mc-form-team-wrap' },
        h('div', { className: 'mc-form-team', title: team?.name || '' }, teamName(team)),
        items && items.length
          ? h(
              'div',
              { className: 'mc-form-pills' },
              items.map((item) => {
                const info = formText(item);
                const side = item.homeAway === 'away' ? tr('awayShort') : tr('homeShort');
                const title = `${item.date ? formatKickoff(item.date, nowMs) : ''} · ${side} ${item.score} ${item.opponent}`;
                return h(
                  'span',
                  {
                    key: item.id || `${item.date}-${item.opponent}`,
                    className: `mc-form-pill mc-form-pill--${info.kind}`,
                    title,
                    'aria-label': title,
                    role: 'img',
                    tabIndex: 0,
                  },
                  info.letter,
                );
              }),
            )
          : h('div', { className: 'mc-muted' }, tr('noForm')),
      );
    }

    function PreviewExtra({ match, nowMs }) {
      return h(
        'div',
        { className: 'mc-card' },
        h('h2', { className: 'mc-card-title' }, tr('recentForm')),
        match.form
          ? h(
              'div',
              { className: 'mc-form-grid' },
              h(FormTeam, { team: match.home, items: match.form.home, nowMs }),
              h(FormTeam, { team: match.away, items: match.form.away, nowMs }),
            )
          : h('div', { className: 'mc-muted' }, match.hasDetail ? tr('noForm') : tr('noDetail')),
      );
    }

    function EventGlyph({ kind }) {
      if (kind === 'yellow') return h('span', { className: 'mc-card-glyph mc-card-glyph--yellow', 'aria-hidden': true });
      if (kind === 'red') return h('span', { className: 'mc-card-glyph mc-card-glyph--red', 'aria-hidden': true });
      if (kind === 'var') return h('span', { className: 'mc-var-glyph', 'aria-hidden': true }, 'VAR');
      return h(BallGlyph, { size: 17 });
    }

    function EventsCard({ match }) {
      const events = Array.isArray(match.events) ? match.events : [];
      return h(
        'div',
        { className: 'mc-card' },
        h('h2', { className: 'mc-card-title' }, tr('matchEvents')),
        events.length === 0
          ? h('div', { className: 'mc-muted' }, tr('noEvents'))
          : h(
              'ul',
              { className: 'mc-timeline' },
              events.map((event) =>
                h(
                  'li',
                  { className: 'mc-event', key: event.id },
                  h('span', { className: 'mc-event-min' }, event.minute || '—'),
                  h('span', { className: 'mc-event-glyph' }, h(EventGlyph, { kind: event.kind })),
                  h(
                    'div',
                    { className: 'mc-event-body' },
                    h(
                      'div',
                      { className: 'mc-event-main' },
                      `${tr(event.kind)}${event.player ? ` · ${event.player}` : ''}`,
                    ),
                    event.teamName || event.assist
                      ? h(
                          'div',
                          { className: 'mc-event-sub' },
                          [
                            event.teamName,
                            event.assist ? `${tr('assist')} ${event.assist}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · '),
                        )
                      : null,
                  ),
                ),
              ),
            ),
      );
    }

    function StatsCard({ match }) {
      const stats = Array.isArray(match.stats) ? match.stats : [];
      if (!stats.length) return null;
      return h(
        'div',
        { className: 'mc-card' },
        h('h2', { className: 'mc-card-title' }, tr('stats')),
        h(
          'div',
          { className: 'mc-stat-teams' },
          h('span', null, teamName(match.home)),
          h('span', null, tr('versus')),
          h('span', null, teamName(match.away)),
        ),
        stats.map((stat) => {
          const isAccuracy = stat.key === 'passAccuracy';
          const share = isAccuracy ? null : statShare(stat);
          const bothKnown =
            scoreNumber(stat.home) !== null && scoreNumber(stat.away) !== null;
          return h(
            'div',
            { className: 'mc-stat-row', key: stat.key },
            h(
              'div',
              { className: 'mc-stat-top' },
              h('span', { className: 'mc-stat-value' }, statValueText(stat, stat.home)),
              h('span', { className: 'mc-stat-label' }, statLabel(stat.key)),
              h(
                'span',
                { className: 'mc-stat-value mc-stat-value--away' },
                statValueText(stat, stat.away),
              ),
            ),
            isAccuracy && bothKnown
              ? h(
                  'div',
                  { className: 'mc-stat-bars mc-stat-bars--stacked', 'aria-hidden': true },
                  h(
                    'span',
                    { className: 'mc-stat-track' },
                    h('span', {
                      className: 'mc-stat-bar mc-stat-bar--home',
                      style: { width: `${percentWidth(stat.home)}%` },
                    }),
                  ),
                  h(
                    'span',
                    { className: 'mc-stat-track' },
                    h('span', {
                      className: 'mc-stat-bar mc-stat-bar--away',
                      style: { width: `${percentWidth(stat.away)}%` },
                    }),
                  ),
                )
              : share
                ? h(
                    'div',
                    { className: 'mc-stat-bars', 'aria-hidden': true },
                    h('span', {
                      className: 'mc-stat-bar mc-stat-bar--home',
                      style: { width: `${share.home}%` },
                    }),
                    h('span', {
                      className: 'mc-stat-bar mc-stat-bar--away',
                      style: { width: `${share.away}%` },
                    }),
                  )
                : null,
          );
        }),
      );
    }

    function SummaryCard({ match }) {
      const goals = (match.events || []).filter((event) =>
        ['goal', 'penalty', 'ownGoal'].includes(event.kind),
      );
      return h(
        'div',
        { className: 'mc-card' },
        h('h2', { className: 'mc-card-title' }, tr('summary')),
        h('p', { className: 'mc-summary-lead' }, summarySentence(match)),
        goals.length
          ? h(
              'ul',
              { className: 'mc-scorers' },
              goals.map((event) =>
                h(
                  'li',
                  { key: event.id },
                  h('span', { className: 'mc-scorer-min' }, event.minute || '—'),
                  h(
                    'span',
                    null,
                    `${tr(event.kind)}${event.player ? ` · ${event.player}` : ''}${event.teamName ? ` · ${event.teamName}` : ''}`,
                  ),
                ),
              ),
            )
          : null,
      );
    }

    function MatchHero({ match, nowMs, previewMinutes }) {
      const mode = matchMode(match, nowMs, previewMinutes);
      const kickoff = Date.parse(match.date);
      const remaining = kickoff - nowMs;
      const league = leagueText(match.league?.slug, match.league?.name);
      const countdownLabel =
        remaining <= 0 ? tr('waitingKickoff') : mode === 'preview' ? tr('kickoffIn') : tr('beginsIn');
      const countdownValue = remaining > 0 ? formatCountdown(remaining) : '—';
      const score =
        match.status?.state === 'pre'
          ? null
          : [match.home?.score ?? '—', match.away?.score ?? '—'];

      return h(
        'section',
        { className: 'mc-stage', 'aria-label': `${teamName(match.home)} ${tr('versus')} ${teamName(match.away)}` },
        h(
          'div',
          { className: 'mc-stage-top' },
          h('div', { className: 'mc-stage-label' }, h('span', { className: 'mc-league' }, league)),
          h(
            'div',
            { className: 'mc-stage-badges' },
            mode === 'preview' ? h('span', { className: 'mc-mini-tag' }, tr('preview')) : null,
            mode === 'next' ? h('span', { className: 'mc-mini-tag' }, tr('nextMatch')) : null,
            h(StatusPill, { status: match.status }),
          ),
        ),
        h(
          'div',
          { className: `mc-hero mc-hero--${mode}` },
          h(
            'div',
            { className: 'mc-teams-row' },
            h(
              'div',
              { className: 'mc-team' },
              h(TeamAvatar, { team: match.home, size: 58 }),
              h('div', { className: 'mc-team-name', title: match.home?.name || '' }, teamName(match.home)),
            ),
            h(
              'div',
              { className: 'mc-hero-center' },
              score
                ? h(
                    'div',
                    { className: 'mc-score', 'aria-label': `${score[0]} ${tr('versus')} ${score[1]}` },
                    score[0],
                    h('span', { className: 'mc-score-sep' }, '–'),
                    score[1],
                  )
                : h('div', { className: 'mc-vs' }, 'VS'),
            ),
            h(
              'div',
              { className: 'mc-team' },
              h(TeamAvatar, { team: match.away, size: 58 }),
              h('div', { className: 'mc-team-name', title: match.away?.name || '' }, teamName(match.away)),
            ),
          ),
          h(
            'div',
            { className: 'mc-meta-row' },
            h(
              'span',
              { className: 'mc-meta-item' },
              h('span', { className: 'mc-meta-label' }, tr('kickoff')),
              h('span', { className: 'mc-meta-value' }, formatKickoff(match.date, nowMs)),
            ),
            match.venue
              ? h(
                  'span',
                  { className: 'mc-meta-item' },
                  h('span', { className: 'mc-meta-label' }, tr('venue')),
                  h('span', { className: 'mc-meta-value' }, match.venue),
                )
              : null,
          ),
          mode === 'preview' || mode === 'next'
            ? h(
                'div',
                { className: 'mc-countdown-row' },
                h(
                  'div',
                  { className: 'mc-countdown-copy' },
                  h('div', { className: 'mc-countdown-label' }, countdownLabel),
                  mode === 'next'
                    ? h('div', { className: 'mc-countdown-note' }, tr('previewStarts', { n: previewMinutes }))
                    : null,
                ),
                h('div', { className: 'mc-countdown' }, countdownValue),
              )
            : null,
        ),
        mode === 'preview'
          ? h(PreviewExtra, { match, nowMs })
          : mode === 'live'
            ? match.hasDetail
              ? h(
                  'div',
                  { className: 'mc-detail-stack' },
                  h(EventsCard, { match }),
                  h(StatsCard, { match }),
                )
              : h('div', { className: 'mc-pending' }, tr('noDetail'))
            : mode === 'summary'
              ? h(
                  'div',
                  { className: 'mc-detail-stack' },
                  h(SummaryCard, { match }),
                  match.hasDetail ? h(EventsCard, { match }) : h('div', { className: 'mc-pending' }, tr('noDetail')),
                  h(StatsCard, { match }),
                )
              : mode === 'next'
                ? null
                : h(
                    'div',
                    { className: 'mc-preview-note' },
                    mode === 'inactive' ? tr('inactiveNote') : tr('statusOther'),
                  ),
      );
    }

    function MatchList({ matches, selectedId, onSelect, nowMs }) {
      if (matches.length <= 1) return null;
      return h(
        'section',
        { className: 'mc-all', 'aria-label': tr('allMatches') },
        h('h2', { className: 'mc-list-title' }, tr('allMatches')),
        h(
          'div',
          { className: 'mc-match-list' },
          matches.map((match) => {
            const isPre = match.status?.state === 'pre';
            const score = isPre
              ? 'VS'
              : `${match.home?.score ?? '—'} : ${match.away?.score ?? '—'}`;
            return h(
              'button',
              {
                type: 'button',
                key: match.id,
                className: `mc-match-row${match.id === selectedId ? ' is-selected' : ''}`,
                'aria-pressed': match.id === selectedId,
                onClick: () => onSelect(match.id),
              },
              h(
                'div',
                { className: 'mc-row-main' },
                h(
                  'div',
                  { className: 'mc-row-teams' },
                  h(
                    'span',
                    { className: 'mc-row-team' },
                    h(Logo, { team: match.home, size: 18 }),
                    h('span', { className: 'mc-row-name' }, teamName(match.home)),
                  ),
                  h('span', { className: 'mc-row-score' }, score),
                  h(
                    'span',
                    { className: 'mc-row-team mc-row-team--away' },
                    h('span', { className: 'mc-row-name' }, teamName(match.away)),
                    h(Logo, { team: match.away, size: 18 }),
                  ),
                ),
                h(
                  'div',
                  { className: 'mc-row-meta' },
                  `${leagueText(match.league?.slug, match.league?.name)} · ${formatKickoff(match.date, nowMs)}`,
                ),
              ),
              h('div', { className: 'mc-row-side' }, h(StatusPill, { status: match.status })),
            );
          }),
        ),
      );
    }

    function LoadingState() {
      return h(
        'div',
        { className: 'mc-loading', role: 'status' },
        h('span', { className: 'mc-spinner', 'aria-hidden': true }),
        h('div', null, tr('loading')),
        h('div', { className: 'mc-loading-hint' }, tr('loadingHint')),
      );
    }

    function ErrorState({ message, onRetry, retrying, snapshot, nowMs }) {
      const success = snapshot?.lastSuccessAt
        ? ` ${tr('lastSuccess', { time: formatKickoff(snapshot.lastSuccessAt, nowMs) })}`
        : '';
      return h(
        'div',
        { className: 'mc-card mc-error' },
        h('h2', { className: 'mc-error-title' }, tr('errorTitle')),
        h('p', { className: 'mc-error-message' }, `${message || ''}${success}`.trim()),
        h(
          'button',
          { type: 'button', className: 'mc-btn mc-btn--primary', onClick: onRetry, disabled: retrying },
          retrying ? h('span', { className: 'mc-spinner mc-spinner--sm' }) : null,
          retrying ? tr('refreshing') : tr('retry'),
        ),
      );
    }

    function Banner({ messages, onRetry, retrying, snapshot, nowMs }) {
      const first = messages[0] || '';
      const more = messages.length > 1 ? ` (+${messages.length - 1})` : '';
      const success = snapshot?.lastSuccessAt
        ? tr('lastSuccess', { time: formatKickoff(snapshot.lastSuccessAt, nowMs) })
        : '';
      return h(
        'div',
        { className: 'mc-banner', role: 'status' },
        h(
          'div',
          { className: 'mc-banner-text' },
          h('div', null, tr('errorBanner')),
          first || success
            ? h('div', { className: 'mc-banner-sub' }, `${first}${more}${first && success ? ' · ' : ''}${success}`)
            : null,
        ),
        h(
          'button',
          { type: 'button', className: 'mc-btn mc-btn--small', onClick: onRetry, disabled: retrying },
          retrying ? h('span', { className: 'mc-spinner mc-spinner--sm' }) : null,
          tr('refresh'),
        ),
      );
    }

    function EmptyTeams({ onAdded }) {
      return h(
        'div',
        { className: 'mc-card mc-empty' },
        h('div', { className: 'mc-empty-icon' }, h(BallGlyph, { size: 42 })),
        h('h2', { className: 'mc-empty-title' }, tr('noTeamsTitle')),
        h('p', { className: 'mc-empty-body' }, tr('noTeamsBody')),
        h(TeamSearch, { followed: new Set(), onAdded }),
      );
    }

    function NoMatches({ scanDays, onRefresh, refreshing }) {
      return h(
        'div',
        { className: 'mc-card mc-error' },
        h('h2', { className: 'mc-error-title' }, tr('noMatchesTitle')),
        h('p', { className: 'mc-error-message' }, tr('noMatchesBody', { n: scanDays })),
        h(
          'button',
          { type: 'button', className: 'mc-btn', onClick: onRefresh, disabled: refreshing },
          refreshing ? h('span', { className: 'mc-spinner mc-spinner--sm' }) : null,
          refreshing ? tr('refreshing') : tr('refresh'),
        ),
      );
    }

    function MatchCenterPage() {
      const [snapshot, setSnapshot] = useState(null);
      const [pollError, setPollError] = useState('');
      const [refreshing, setRefreshing] = useState(false);
      const [selectedId, setSelectedId] = useState(null);
      const [addOpen, setAddOpen] = useState(false);
      const [settingsOpen, setSettingsOpen] = useState(false);
      const [savingSettings, setSavingSettings] = useState(false);
      const [settingsError, setSettingsError] = useState('');
      const [busyTeam, setBusyTeam] = useState(null);
      const [toast, setToast] = useState('');
      const [clock, setClock] = useState(Date.now());
      const [offset, setOffset] = useState(0);
      const snapshotRef = useRef(null);
      const offsetRef = useRef(0);
      const manualRef = useRef(false);
      const toastTimer = useRef(null);
      const addButtonRef = useRef(null);
      const settingsButtonRef = useRef(null);
      const bodyRef = useRef(null);

      function closeAddPanel() {
        setAddOpen(false);
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => {
            const target = addButtonRef.current;
            if (target) target.focus();
          });
        }
      }

      function closeSettingsPanel() {
        setSettingsOpen(false);
        setSettingsError('');
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => {
            const target = settingsButtonRef.current;
            if (target) target.focus();
          });
        }
      }

      const showToast = (message) => {
        setToast(message);
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(''), 3200);
      };

      function applySnapshot(data) {
        if (!data || typeof data !== 'object') return;
        snapshotRef.current = data;
        setSnapshot(data);
        setPollError('');
        const nextOffset = Date.parse(data.serverNow) - Date.now();
        if (Number.isFinite(nextOffset)) {
          offsetRef.current = nextOffset;
          setOffset(nextOffset);
        }
      }

      useEffect(() => {
        const timer = setInterval(() => setClock(Date.now()), 1000);
        return () => clearInterval(timer);
      }, []);

      useEffect(() => {
        return () => {
          if (toastTimer.current) clearTimeout(toastTimer.current);
        };
      }, []);

      useEffect(() => {
        let stopped = false;
        let timer = null;
        let busy = false;
        const delayFor = (snap) => {
          if (!snap) return 15_000;
          const settings = snap.settings || {};
          const previewMs = (Number(settings.previewMinutes) || 30) * 60_000;
          const liveMs = Math.max(10_000, Math.min(30_000, (Number(settings.liveRefreshSeconds) || 20) * 1000));
          const matches = Array.isArray(snap.matches) ? snap.matches : [];
          const now = Date.now() + offsetRef.current;
          const hasLive = matches.some((match) => match.status?.state === 'in');
          if (hasLive) return liveMs;
          const previewSoon = matches.some((match) => {
            if (match.status?.state !== 'pre' || statusIsInactive(match.status)) return false;
            const kickoff = Date.parse(match.date);
            return Number.isFinite(kickoff) && kickoff > now && kickoff - now <= previewMs + 90_000;
          });
          const previewActive = matches.some((match) => {
            if (match.status?.state !== 'pre' || statusIsInactive(match.status)) return false;
            const kickoff = Date.parse(match.date);
            return Number.isFinite(kickoff) && kickoff - now <= previewMs;
          });
          return previewSoon || previewActive ? 30_000 : 60_000;
        };
        const tick = async () => {
          if (stopped || busy || (typeof document !== 'undefined' && document.hidden)) return;
          busy = true;
          try {
            const data = await callApi({ action: 'snapshot' });
            if (stopped) return;
            applySnapshot(data);
          } catch (error) {
            if (stopped) return;
            setPollError(error?.message || tr('networkError'));
          } finally {
            busy = false;
          }
          if (stopped) return;
          if (typeof document !== 'undefined' && document.hidden) return;
          timer = setTimeout(tick, delayFor(snapshotRef.current));
        };
        const onVisibility = () => {
          if (typeof document === 'undefined') return;
          if (document.hidden) {
            clearTimeout(timer);
          } else {
            clearTimeout(timer);
            tick();
          }
        };
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
        tick();
        return () => {
          stopped = true;
          clearTimeout(timer);
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
        };
      }, []);

      useEffect(() => {
        if (!snapshot) return;
        const matches = Array.isArray(snapshot.matches) ? snapshot.matches : [];
        const ids = new Set(matches.map((match) => match.id));
        if (manualRef.current && selectedId && ids.has(selectedId)) return;
        manualRef.current = false;
        const nextId = snapshot.featuredId || matches[0]?.id || null;
        if (nextId !== selectedId) setSelectedId(nextId);
      }, [snapshot, selectedId]);

      const nowMs = clock + offset;
      const teams = Array.isArray(snapshot?.teams) ? snapshot.teams : [];
      const matches = Array.isArray(snapshot?.matches) ? snapshot.matches : [];
      const selected =
        matches.find((match) => match.id === selectedId) ||
        matches.find((match) => match.id === snapshot?.featuredId) ||
        matches[0] ||
        null;
      const settings = snapshot?.settings || { previewMinutes: 30, liveRefreshSeconds: 20 };
      const previewMinutes = Number(settings.previewMinutes) || 30;
      const scanDays = Number(settings.scanDays) || 14;
      const followedIds = useMemo(() => new Set(teams.map((team) => String(team.id))), [teams]);
      const updatedText = relativeUpdated(snapshot?.lastSuccessAt, nowMs);
      const liveText = selected
        ? [
            teamName(selected.home),
            selected.status?.state !== 'pre' ? selected.home?.score ?? '' : '',
            tr('versus'),
            selected.status?.state !== 'pre' ? selected.away?.score ?? '' : '',
            teamName(selected.away),
            statusMeta(selected.status).label,
            selected.status?.state === 'in' ? selected.status?.displayClock || '' : '',
          ]
            .filter(Boolean)
            .join(' ')
        : '';

      async function doRefresh() {
        if (refreshing) return;
        setRefreshing(true);
        try {
          const data = await callApi({ action: 'refresh' });
          applySnapshot(data);
        } catch (error) {
          setPollError(error?.message || tr('networkError'));
        } finally {
          setRefreshing(false);
        }
      }

      function handleAdded(data, team) {
        applySnapshot(data);
        closeAddPanel();
        showToast(tr('addedTeam', { name: team.name }));
      }

      async function handleRemove(team) {
        if (busyTeam) return;
        setBusyTeam(team.id);
        try {
          const data = await callApi({ action: 'removeTeam', id: team.id });
          applySnapshot(data);
          showToast(tr('removedTeam', { name: team.name }));
        } catch (error) {
          showToast(error?.message || tr('networkError'));
        } finally {
          setBusyTeam(null);
        }
      }

      function handleSelect(id) {
        manualRef.current = true;
        setSelectedId(id);
        const body = bodyRef.current;
        if (body) {
          const reduceMotion =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => {
              try {
                body.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
              } catch {
                body.scrollTop = 0;
              }
            });
          } else {
            body.scrollTop = 0;
          }
        }
      }

      async function handleSaveSettings(value) {
        const minutes = Number(value);
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
          setSettingsError(tr('settingsRange'));
          return;
        }
        setSavingSettings(true);
        setSettingsError('');
        try {
          const data = await callApi({ action: 'setPreviewMinutes', minutes });
          applySnapshot(data);
          closeSettingsPanel();
          showToast(tr('settingsSaved'));
        } catch (error) {
          setSettingsError(error?.message || tr('networkError'));
        } finally {
          setSavingSettings(false);
        }
      }

      const messages = [];
      if (pollError) messages.push(pollError);
      if (Array.isArray(snapshot?.errors)) {
        for (const message of snapshot.errors) {
          if (message && !messages.includes(message)) messages.push(message);
        }
      }

      const content = [];
      if (snapshot && teams.length > 0) {
        content.push(
          h(TeamBar, {
            key: 'team-bar',
            teams,
            busyTeam,
            addOpen,
            addButtonRef,
            onRemove: handleRemove,
            onOpenAdd: () => {
              if (addOpen) closeAddPanel();
              else setAddOpen(true);
            },
          }),
        );
        if (addOpen) {
          content.push(
            h(
              'div',
              {
                className: 'mc-card mc-search-card',
                key: 'add-panel',
                id: 'mc-add-panel',
                onKeyDown: (event) => {
                  if (event.key === 'Escape') closeAddPanel();
                },
              },
              h(
                'div',
                { className: 'mc-search-card-head' },
                h(
                  'div',
                  { className: 'mc-search-card-head-left' },
                  h('h2', { className: 'mc-search-card-title' }, tr('addTeam')),
                  h(
                    'span',
                    { className: 'mc-muted' },
                    tr('teamCount', { n: teams.length, max: MAX_TEAMS }),
                  ),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'mc-chip-remove',
                    'aria-label': tr('close'),
                    title: tr('close'),
                    onClick: closeAddPanel,
                  },
                  h(CloseGlyph, { size: 12 }),
                ),
              ),
              h(TeamSearch, {
                followed: followedIds,
                onAdded: handleAdded,
                atLimit: teams.length >= MAX_TEAMS,
              }),
            ),
          );
        }
      }

      if (snapshot && settingsOpen) {
        content.push(
          h(SettingsPanel, {
            key: 'settings',
            settings,
            saving: savingSettings,
            error: settingsError,
            onSave: handleSaveSettings,
            onClose: closeSettingsPanel,
          }),
        );
      }

      if (toast) content.push(h('div', { className: 'mc-toast', key: 'toast', role: 'status' }, toast));

      if (snapshot && messages.length > 0 && matches.length > 0) {
        content.push(
          h(Banner, {
            key: 'banner',
            messages,
            snapshot,
            nowMs,
            onRetry: doRefresh,
            retrying: refreshing,
          }),
        );
      }

      if (!snapshot) {
        content.push(
          pollError
            ? h(ErrorState, {
                key: 'error',
                message: pollError,
                onRetry: doRefresh,
                retrying: refreshing,
                snapshot: null,
                nowMs,
              })
            : h(LoadingState, { key: 'loading' }),
        );
      } else if (teams.length === 0) {
        content.push(h(EmptyTeams, { key: 'empty-teams', onAdded: handleAdded }));
      } else if (messages.length > 0 && matches.length === 0) {
        content.push(
          h(ErrorState, {
            key: 'error',
            message: messages[0],
            onRetry: doRefresh,
            retrying: refreshing,
            snapshot,
            nowMs,
          }),
        );
      } else if (matches.length === 0) {
        content.push(
          h(NoMatches, {
            key: 'no-matches',
            scanDays,
            onRefresh: doRefresh,
            refreshing,
          }),
        );
      } else if (selected) {
        content.push(
          h(MatchHero, {
            key: `hero-${selected.id}`,
            match: selected,
            nowMs,
            previewMinutes,
          }),
        );
        content.push(
          h(MatchList, {
            key: 'match-list',
            matches,
            selectedId: selected.id,
            onSelect: handleSelect,
            nowMs,
          }),
        );
      }

      content.push(
        h('div', { className: 'mc-footer', key: 'footer' }, `${tr('source')} · ${updatedText}`),
      );

      return h(
        'div',
        { className: 'mc-page' },
        h(
          'span',
          { className: 'mc-sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' },
          liveText,
        ),
        h(
          'header',
          { className: 'mc-head' },
          h(
            'div',
            { className: 'mc-head-left' },
            h('span', { className: 'mc-brand' }, h(BallGlyph, { size: 22 })),
            h(
              'div',
              { className: 'mc-head-text' },
              h('h1', { className: 'mc-head-title' }, tr('title')),
              h('div', { className: 'mc-head-sub' }, tr('subtitle')),
            ),
          ),
          h(
            'div',
            { className: 'mc-head-actions' },
            h('span', { className: 'mc-updated' }, updatedText),
            h(
              'button',
              {
                type: 'button',
                className: 'mc-btn',
                onClick: doRefresh,
                disabled: refreshing,
                'aria-label': tr('refresh'),
                title: tr('refresh'),
              },
              refreshing
                ? h('span', { className: 'mc-spinner mc-spinner--sm', 'aria-hidden': true })
                : h(RefreshGlyph, { size: 14 }),
              h('span', { className: 'mc-btn-label' }, refreshing ? tr('refreshing') : tr('refresh')),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'mc-btn',
                ref: settingsButtonRef,
                onClick: () => {
                  if (settingsOpen) closeSettingsPanel();
                  else {
                    setSettingsOpen(true);
                    setSettingsError('');
                  }
                },
                'aria-expanded': settingsOpen,
                'aria-controls': 'mc-settings-panel',
                'aria-label': tr('settings'),
                title: tr('settings'),
              },
              h(GearGlyph, { size: 14 }),
              h('span', { className: 'mc-btn-label' }, tr('settings')),
            ),
          ),
        ),
        h(
          'div',
          { className: 'mc-body', ref: bodyRef },
          h('div', { className: 'mc-inner' }, content),
        ),
      );
    }

    function MatchCenterGlyph(props) {
      return h(BallGlyph, { size: props?.size || 20 });
    }

    return {
      name: NS,
      inject: ['slots', 'locale'],
      apply(ctx) {
        T = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-match-center: locale');
        const readLocale = () => {
          try {
            const snap =
              typeof ctx.locale.getSnapshot === 'function'
                ? ctx.locale.getSnapshot()
                : ctx.locale.getLocale?.();
            if (snap && typeof snap.active === 'string') activeLocale = snap.active;
          } catch {
            // Keep the last known locale; dictionary lookup still has English fallback.
          }
        };
        readLocale();
        ctx.effect(() => {
          if (typeof ctx.locale.subscribe !== 'function') return undefined;
          const dispose = ctx.locale.subscribe(readLocale);
          return () => {
            if (typeof dispose === 'function') dispose();
          };
        }, 'dsh-match-center: locale watch');
        ctx.effect(() => injectStyles(), 'dsh-match-center: styles');
        ctx.slots.inject('main', () =>
          ctx.slots.register(
            { name: 'main', key: PANEL_KEY, locale: NS },
            MatchCenterPage,
          ),
        );
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_KEY,
              order: PANEL_ORDER,
              label: () => T('panelLabel'),
              locale: NS,
            },
            MatchCenterGlyph,
          ),
        );
      },
    };
  },
});
