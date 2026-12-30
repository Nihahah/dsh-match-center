/**
 * ESPN public soccer data adapter.
 *
 * Everything this file returns is normalized for the MatchCenter UI. ESPN is
 * an undocumented, public read-only source: failures are reported as
 * ProviderError and callers keep serving the last successful snapshot.
 */

export const ESPN_API = 'https://site.web.api.espn.com/apis';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) MatchCenter/1.0 Chrome/131 Safari/537.36';

/** Competition slugs that ESPN uses for the leagues most people follow. */
const LEAGUE_NAMES = {
  'eng.1': '英超',
  'eng.2': '英冠',
  'eng.fa': '足总杯',
  'eng.league_cup': '联赛杯',
  'esp.1': '西甲',
  'esp.2': '西乙',
  'esp.copa_del_rey': '国王杯',
  'ita.1': '意甲',
  'ita.2': '意乙',
  'ita.coppa_italia': '意大利杯',
  'ger.1': '德甲',
  'ger.2': '德乙',
  'ger.dfb_pokal': '德国杯',
  'fra.1': '法甲',
  'fra.2': '法乙',
  'fra.coupe_de_france': '法国杯',
  'uefa.champions': '欧冠',
  'uefa.europa': '欧联',
  'uefa.europa.conf': '欧协联',
  'uefa.super_cup': '欧洲超级杯',
  'uefa.nations': '欧国联',
  'uefa.euro': '欧洲杯',
  'fifa.world': '世界杯',
  'fifa.worldq.uefa': '世预赛',
  'fifa.worldq.conmebol': '世预赛',
  'fifa.worldq.concacaf': '世预赛',
  'fifa.worldq.afc': '世预赛',
  'fifa.confederations': '联合会杯',
  'concacaf.champions': '中北美冠军杯',
  'concacaf.gold': '金杯赛',
  'conmebol.libertadores': '解放者杯',
  'conmebol.sudamericana': '南美杯',
  'conmebol.america': '美洲杯',
  'usa.1': '美职联',
  'usa.open': '美国公开赛',
  'mex.1': '墨超',
  'por.1': '葡超',
  'ned.1': '荷甲',
  'sco.1': '苏超',
  'bel.1': '比甲',
  'tur.1': '土超',
  'gre.1': '希超',
  'jpn.1': 'J1 联赛',
  'jpn.2': 'J2 联赛',
  'kor.1': 'K 联赛',
  'ksa.1': '沙特联',
  'aus.1': '澳超',
  'arg.1': '阿甲',
  'bra.1': '巴甲',
  'caf.champions': '非冠',
  'club.friendly': '俱乐部友谊赛',
  'friendly': '国际友谊赛',
};

/** Friendly Chinese aliases -> the English query ESPN's search expects. */
export const TEAM_QUERY_ALIASES = {
  阿森纳: 'Arsenal',
  曼联: 'Manchester United',
  曼彻斯特联: 'Manchester United',
  曼城: 'Manchester City',
  曼彻斯特城: 'Manchester City',
  利物浦: 'Liverpool',
  切尔西: 'Chelsea',
  热刺: 'Tottenham Hotspur',
  托特纳姆热刺: 'Tottenham Hotspur',
  纽卡斯尔: 'Newcastle United',
  纽卡斯尔联: 'Newcastle United',
  皇马: 'Real Madrid',
  皇家马德里: 'Real Madrid',
  巴萨: 'Barcelona',
  巴塞罗那: 'Barcelona',
  马竞: 'Atletico Madrid',
  马德里竞技: 'Atletico Madrid',
  拜仁: 'Bayern Munich',
  拜仁慕尼黑: 'Bayern Munich',
  多特: 'Borussia Dortmund',
  多特蒙德: 'Borussia Dortmund',
  国米: 'Inter Milan',
  国际米兰: 'Inter Milan',
  米兰: 'AC Milan',
  尤文: 'Juventus',
  尤文图斯: 'Juventus',
  那不勒斯: 'Napoli',
  罗马: 'Roma',
  巴黎: 'Paris Saint-Germain',
  巴黎圣日耳曼: 'Paris Saint-Germain',
  马赛: 'Marseille',
  本菲卡: 'Benfica',
  波尔图: 'Porto',
  阿贾克斯: 'Ajax',
  埃因霍温: 'PSV Eindhoven',
  费耶诺德: 'Feyenoord',
  凯尔特人: 'Celtic',
  流浪者: 'Rangers',
  迈阿密国际: 'Inter Miami',
  洛杉矶: 'LA Galaxy',
};

export class ProviderError extends Error {
  constructor(message, code = 'UPSTREAM') {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
  }
}

export function localizeLeague(slug, fallback = '') {
  if (!slug) return fallback || '足球';
  return LEAGUE_NAMES[slug] || fallback || slug;
}

export function resolveSearchQuery(query) {
  const trimmed = String(query || '').trim();
  return TEAM_QUERY_ALIASES[trimmed] || trimmed;
}

export async function espnJson(url, { timeoutMs = 10000 } = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: { accept: 'application/json', 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const reason = error?.name === 'TimeoutError' ? '请求超时' : '网络不可用';
    throw new ProviderError(`ESPN ${reason}`, 'NETWORK');
  }
  if (!response.ok) {
    throw new ProviderError(`ESPN 返回 HTTP ${response.status}`, 'HTTP');
  }
  try {
    return await response.json();
  } catch {
    throw new ProviderError('ESPN 返回了无法解析的数据', 'BAD_JSON');
  }
}

/** Search soccer teams. The returned team can be passed to `addTeam`. */
export async function searchTeams(query) {
  const resolved = resolveSearchQuery(query);
  const url = new URL(`${ESPN_API}/search/v2`);
  url.searchParams.set('query', resolved);
  url.searchParams.set('limit', '20');
  url.searchParams.set('sport', 'soccer');
  url.searchParams.set('region', 'us');
  url.searchParams.set('lang', 'en');
  const json = await espnJson(url.href);
  const out = [];
  const seen = new Set();
  for (const group of json.results || []) {
    if (group?.type !== 'team') continue;
    for (const team of group.contents || []) {
      if (team?.type !== 'team' || (team.sport && team.sport !== 'soccer')) continue;
      const uid = String(team.uid || '');
      const match = /~t:(\d+)/.exec(uid);
      const id = match?.[1] || (typeof team.id === 'string' && /^\d+$/.test(team.id) ? team.id : '');
      if (!id) continue;
      const key = `${id}:${team.defaultLeagueSlug || ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const league = String(team.defaultLeagueSlug || '');
      out.push({
        id,
        name: String(team.displayName || team.name || id),
        league,
        leagueName: String(localizeLeague(league, team.subtitle || '') || team.subtitle || ''),
        logo: team.image?.default || team.image?.defaultDark || null,
      });
      if (out.length >= 12) return out;
    }
  }
  return out;
}

/** Fetch every soccer fixture ESPN knows about for one UTC date. */
export async function fetchScoreboard(dateKey) {
  const url = `${ESPN_API}/site/v2/sports/soccer/all/scoreboard?dates=${encodeURIComponent(dateKey)}`;
  const json = await espnJson(url);
  return (json.events || []).map(normalizeScoreboardEvent).filter(Boolean);
}

/** Fetch one match, including key events and match statistics. */
export async function fetchSummary(eventId) {
  const url = `${ESPN_API}/site/v2/sports/soccer/all/summary?event=${encodeURIComponent(String(eventId))}&enable=commentary`;
  const json = await espnJson(url);
  return normalizeSummary(json);
}

export function normalizeStatus(raw) {
  const type = raw?.type || {};
  const rawState = type.state;
  const state = rawState === 'pre' || rawState === 'in' || rawState === 'post' ? rawState : 'other';
  return {
    state,
    name: String(type.name || ''),
    description: String(type.description || ''),
    detail: String(type.detail || ''),
    shortDetail: String(type.shortDetail || ''),
    displayClock: String(raw?.displayClock || ''),
    clock: typeof raw?.clock === 'number' ? raw.clock : null,
    period: typeof raw?.period === 'number' ? raw.period : null,
    completed: type.completed === true,
  };
}

function normalizeCompetitor(competitor) {
  if (!competitor) return null;
  const team = competitor.team || {};
  const logos = Array.isArray(team.logos) ? team.logos : [];
  const logo =
    (typeof team.logo === 'string' && team.logo) ||
    logos.find((entry) => Array.isArray(entry?.rel) && entry.rel.includes('default'))?.href ||
    logos[0]?.href ||
    null;
  return {
    id: String(team.id ?? competitor.id ?? ''),
    name: String(team.displayName || team.name || ''),
    shortName: String(team.shortDisplayName || team.abbreviation || team.name || team.displayName || ''),
    abbreviation: String(team.abbreviation || ''),
    logo,
    score:
      competitor.score === undefined || competitor.score === null ? null : String(competitor.score),
    winner: competitor.winner === true,
    homeAway: String(competitor.homeAway || ''),
    form: typeof competitor.form === 'string' ? competitor.form : null,
  };
}

function leagueFromLinks(links) {
  if (Array.isArray(links)) {
    for (const link of links) {
      const href = link?.href;
      if (typeof href !== 'string') continue;
      const match = /\/league\/([A-Za-z0-9._-]+)/.exec(href);
      if (match) {
        return { slug: match[1], name: localizeLeague(match[1]) };
      }
    }
  }
  return { slug: '', name: '' };
}

export function normalizeScoreboardEvent(event) {
  const competition = event?.competitions?.[0] || {};
  const competitors = Array.isArray(competition.competitors) ? competition.competitors : [];
  const home = normalizeCompetitor(competitors.find((competitor) => competitor.homeAway === 'home'));
  const away = normalizeCompetitor(competitors.find((competitor) => competitor.homeAway === 'away'));
  if (!event?.id || !home?.id || !away?.id) return null;
  const date = competition.date || event.date;
  if (!date) return null;
  let league = leagueFromLinks(event.links);
  if (!league.slug) league = leagueFromLinks(competition.links);
  return {
    id: String(event.id),
    date,
    league,
    status: normalizeStatus(competition.status || event.status),
    home,
    away,
    venue: competition.venue?.fullName || event.venue?.fullName || null,
  };
}

const STAT_DEFINITIONS = [
  ['possession', 'possessionPct', 'percent'],
  ['shots', 'totalShots', 'number'],
  ['shotsOnTarget', 'shotsOnTarget', 'number'],
  ['corners', 'wonCorners', 'number'],
  ['fouls', 'foulsCommitted', 'number'],
  ['passAccuracy', 'passPct', 'percent'],
];

function statValue(team, name) {
  const stat = (team?.statistics || []).find((entry) => entry?.name === name);
  if (!stat) return null;
  const value = Number(stat.displayValue);
  if (!Number.isFinite(value)) return null;
  if (name === 'passPct' && value <= 1) return Math.round(value * 1000) / 10;
  return Math.round(value * 10) / 10;
}

function normalizeStats(boxscore, homeId, awayId) {
  const teams = Array.isArray(boxscore?.teams) ? boxscore.teams : [];
  const homeTeam = teams.find((team) => String(team?.team?.id) === String(homeId));
  const awayTeam = teams.find((team) => String(team?.team?.id) === String(awayId));
  if (!homeTeam || !awayTeam) return [];
  if (!(homeTeam.statistics || []).some((entry) => entry?.name === 'possessionPct')) return [];
  return STAT_DEFINITIONS.map(([key, name, unit]) => ({
    key,
    unit,
    home: statValue(homeTeam, name),
    away: statValue(awayTeam, name),
  })).filter((entry) => entry.home !== null || entry.away !== null);
}

function normalizeKeyEvents(keyEvents, home, away) {
  if (!Array.isArray(keyEvents)) return [];
  const events = [];
  for (const event of keyEvents) {
    const rawType = String(event?.type?.type || '').toLowerCase();
    if (!rawType || /start-delay|end-delay/.test(rawType)) continue;
    let kind = null;
    if (event.scoringPlay) {
      if (event.ownGoal || rawType.includes('own-goal')) kind = 'ownGoal';
      else if (event.penaltyKick || rawType.includes('penalty')) kind = 'penalty';
      else kind = 'goal';
    } else if (rawType.includes('yellow')) kind = 'yellow';
    else if (rawType.includes('red')) kind = 'red';
    else if (rawType.includes('var')) kind = 'var';
    else continue;
    const teamId = String(event.team?.id || '');
    const players = (event.participants || [])
      .map((participant) => participant?.athlete?.displayName)
      .filter(Boolean);
    const teamName =
      teamId === home.id
        ? home.name
        : teamId === away.id
          ? away.name
          : String(event.team?.displayName || '');
    events.push({
      id: String(event.id || `${kind}-${events.length}`),
      kind,
      minute: String(event.clock?.displayValue || ''),
      clockSeconds: typeof event.clock?.value === 'number' ? event.clock.value : null,
      period: typeof event.period?.number === 'number' ? event.period.number : null,
      teamId,
      teamName,
      player: String(players[0] || ''),
      assist: String(players[1] || ''),
      text: String(event.text || ''),
      shortText: String(event.shortText || ''),
    });
  }
  events.sort(
    (left, right) =>
      (left.period ?? 0) - (right.period ?? 0) ||
      (left.clockSeconds ?? 0) - (right.clockSeconds ?? 0),
  );
  return events;
}

function normalizeLastFive(groups, homeId, awayId) {
  if (!Array.isArray(groups)) return null;
  const out = { home: [], away: [] };
  let found = false;
  for (const group of groups) {
    const teamId = String(group?.team?.id || '');
    const side = teamId === String(homeId) ? 'home' : teamId === String(awayId) ? 'away' : null;
    if (!side) continue;
    found = true;
    out[side] = (group.events || [])
      .slice(0, 5)
      .map((event) => ({
        id: String(event?.id || ''),
        date: event?.gameDate || null,
        result: String(event?.gameResult || ''),
        score: String(event?.score || ''),
        opponent: String(event?.opponent?.displayName || ''),
        homeAway: event?.atVs === '@' ? 'away' : 'home',
        competition: String(event?.leagueAbbreviation || event?.competitionName || ''),
      }))
      .sort((left, right) => Date.parse(right.date || 0) - Date.parse(left.date || 0));
  }
  return found ? out : null;
}

/** Normalize the summary response into the shape the UI consumes. */
export function normalizeSummary(json) {
  const header = json?.header || {};
  const competition = header.competitions?.[0] || {};
  const competitors = Array.isArray(competition.competitors) ? competition.competitors : [];
  const home = normalizeCompetitor(competitors.find((competitor) => competitor.homeAway === 'home'));
  const away = normalizeCompetitor(competitors.find((competitor) => competitor.homeAway === 'away'));
  if (!home?.id || !away?.id) {
    throw new ProviderError('ESPN 比赛详情缺少球队数据', 'BAD_SUMMARY');
  }
  const status = normalizeStatus(competition.status || header.status);
  const leagueHeader = header.league || {};
  const league = {
    slug: String(leagueHeader.slug || ''),
    name: localizeLeague(leagueHeader.slug || '', String(leagueHeader.name || '')),
  };
  return {
    id: String(header.id || competition.id || ''),
    date: competition.date || header.date || null,
    league,
    status,
    home,
    away,
    venue: json?.gameInfo?.venue?.fullName || competition.venue?.fullName || null,
    attendance:
      typeof json?.gameInfo?.attendance === 'number' && json.gameInfo.attendance > 0
        ? json.gameInfo.attendance
        : null,
    broadcasts: [
      ...new Set(
        (competition.broadcasts || [])
          .map((broadcast) => broadcast?.media?.shortName)
          .filter(Boolean),
      ),
    ].slice(0, 3),
    events: normalizeKeyEvents(json?.keyEvents, home, away),
    stats: status.state === 'pre' ? [] : normalizeStats(json?.boxscore, home.id, away.id),
    form: normalizeLastFive(json?.lastFiveGames, home.id, away.id),
  };
}
