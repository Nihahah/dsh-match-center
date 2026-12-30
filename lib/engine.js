import {
  ProviderError,
  fetchScoreboard,
  fetchSummary,
  localizeLeague,
  resolveSearchQuery,
  searchTeams as providerSearchTeams,
} from './espn.js';
import { loadState, resolveStatePath, saveState } from './store.js';

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MAX_TEAMS = 12;
const RETAIN_PAST_DAYS = 8;
const LAST_RESULT_DAYS = 7;
const NEAR_DAYS = 2;
const NEAR_TTL_MS = 10 * 60_000;
const FUTURE_TTL_MS = 6 * HOUR_MS;
const PAST_TTL_MS = 24 * HOUR_MS;
const PREVIEW_DETAIL_TTL_MS = 60_000;
const UPCOMING_DETAIL_TTL_MS = 6 * HOUR_MS;
const SEARCH_TTL_MS = 5 * 60_000;
const UPCOMING_GRACE_MS = 6 * HOUR_MS;
const RECENT_POST_WINDOW_MS = 12 * HOUR_MS;
const FETCH_CONCURRENCY = 3;
const DETAIL_CONCURRENCY = 2;
const INACTIVE_STATUS_RE = /POSTPONED|CANCELED|CANCELLED|SUSPENDED|ABANDONED/i;

function isInactiveStatus(status) {
  return (
    INACTIVE_STATUS_RE.test(status?.name || '') ||
    INACTIVE_STATUS_RE.test(status?.description || '')
  );
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function utcDayStart(ms) {
  const date = new Date(ms);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function dateKeyOf(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function compactDateKey(ms) {
  return dateKeyOf(ms).replaceAll('-', '');
}

function statusRank(status) {
  if (status?.state === 'post') return 3;
  if (status?.state === 'in') return 2;
  if (status?.state === 'pre') return 1;
  return 0;
}

function pickEffective(basic, detail) {
  if (!detail) {
    return {
      status: basic.status,
      home: basic.home,
      away: basic.away,
      league: basic.league,
      venue: basic.venue,
      useDetail: false,
    };
  }
  const useDetail = statusRank(detail.status) >= statusRank(basic.status);
  if (useDetail) {
    return {
      status: detail.status,
      home: {
        ...basic.home,
        ...detail.home,
        logo: detail.home.logo || basic.home.logo,
        score: detail.home.score ?? basic.home.score,
      },
      away: {
        ...basic.away,
        ...detail.away,
        logo: detail.away.logo || basic.away.logo,
        score: detail.away.score ?? basic.away.score,
      },
      league: detail.league?.slug ? detail.league : basic.league,
      venue: detail.venue || basic.venue,
      useDetail: true,
    };
  }
  return {
    status: basic.status,
    home: basic.home,
    away: basic.away,
    league: basic.league?.slug ? basic.league : detail.league,
    venue: basic.venue || detail.venue,
    useDetail: false,
  };
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

function sanitizeTeam(input) {
  if (!input || typeof input !== 'object') {
    throw new ProviderError('球队信息不完整', 'BAD_TEAM');
  }
  const id = String(input.id ?? '').trim();
  if (!/^\d{1,15}$/.test(id)) {
    throw new ProviderError('球队标识不合法', 'BAD_TEAM');
  }
  const name = String(input.name ?? '').trim().slice(0, 80);
  if (!name) {
    throw new ProviderError('球队名称缺失', 'BAD_TEAM');
  }
  const rawLogo = typeof input.logo === 'string' ? input.logo.trim() : '';
  const logo =
    /^https:\/\/a\.espncdn\.com\//.test(rawLogo) && rawLogo.length <= 500 ? rawLogo : null;
  const league = /^[a-z0-9._-]{1,60}$/i.test(String(input.league || ''))
    ? String(input.league).trim()
    : '';
  const leagueName = String(input.leagueName || localizeLeague(league)).trim().slice(0, 80);
  const shortName = String(input.shortName || input.abbreviation || name).trim().slice(0, 60);
  const abbreviation = String(input.abbreviation || '').trim().slice(0, 8);
  return { id, name, shortName, abbreviation, league, leagueName, logo };
}

/**
 * Owns followed teams, cached day scoreboards, match summaries and the
 * provider refresh policy. Every public state-changing method is serialized
 * through one promise queue, so a poll can never race an add/remove action.
 */
export class MatchCenterEngine {
  constructor({ config = {}, statePath, onLog } = {}) {
    this.config = config || {};
    this.statePath = statePath || resolveStatePath();
    this.onLog = typeof onLog === 'function' ? onLog : () => {};
    this.state = null;
    this.loaded = false;
    this.queue = Promise.resolve();
    this.syncPromise = null;
    this.errors = [];
    this.failureUntil = new Map();
    this.failureCounts = new Map();
    this.failureMessages = new Map();
    this.searchCache = new Map();
  }

  _enqueue(operation) {
    const run = this.queue.then(operation, operation);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async _ensureLoaded() {
    if (this.loaded) return;
    this.state = await loadState(this.statePath);
    this.loaded = true;
  }

  _settings() {
    const configuredMinutes = clampInt(this.config.defaultPreviewMinutes, 1, 1440, 30);
    const saved = this.state?.settings?.previewMinutes;
    return {
      previewMinutes:
        Number.isFinite(Number(saved)) && saved >= 1 && saved <= 1440
          ? Math.round(Number(saved))
          : configuredMinutes,
      liveRefreshSeconds: clampInt(this.config.liveRefreshSeconds, 10, 120, 20),
      scanDays: clampInt(this.config.scanDays, 3, 30, 14),
    };
  }

  _recordFailure(key, message) {
    const count = (this.failureCounts.get(key) || 0) + 1;
    this.failureCounts.set(key, count);
    const wait = Math.min(120_000, 10_000 * 2 ** Math.min(count - 1, 4));
    this.failureUntil.set(key, Date.now() + wait);
    this.failureMessages.set(key, message);
  }

  _clearFailure(key) {
    this.failureUntil.delete(key);
    this.failureCounts.delete(key);
    this.failureMessages.delete(key);
  }

  _trimErrors() {
    this.errors = [...new Set(this.errors.filter(Boolean))].slice(0, 8);
  }

  async search(query) {
    const text = String(query ?? '').trim();
    if (text.length < 2) {
      throw new ProviderError('请输入至少 2 个字符的球队名', 'BAD_QUERY');
    }
    if (text.length > 60) {
      throw new ProviderError('搜索内容过长', 'BAD_QUERY');
    }
    const key = resolveSearchQuery(text).toLowerCase();
    const now = Date.now();
    const cached = this.searchCache.get(key);
    if (cached && now - cached.at < SEARCH_TTL_MS) return cached.results;
    const results = await providerSearchTeams(text);
    this.searchCache.set(key, { at: now, results });
    if (this.searchCache.size > 30) {
      for (const [cacheKey, record] of this.searchCache) {
        if (now - record.at > SEARCH_TTL_MS) this.searchCache.delete(cacheKey);
      }
    }
    return results;
  }

  snapshot({ force = false } = {}) {
    return this._enqueue(() => this._snapshotInternal({ force }));
  }

  refresh() {
    return this.snapshot({ force: true });
  }

  addTeam(team) {
    return this._enqueue(async () => {
      await this._ensureLoaded();
      const sanitized = sanitizeTeam(team);
      const exists = this.state.teams.some((entry) => String(entry.id) === sanitized.id);
      const previous = this.state.teams;
      if (!exists) {
        if (this.state.teams.length >= MAX_TEAMS) {
          throw new ProviderError(`最多同时关注 ${MAX_TEAMS} 支球队`, 'TOO_MANY_TEAMS');
        }
        this.state.teams = [...this.state.teams, sanitized];
      } else {
        this.state.teams = this.state.teams.map((entry) =>
          String(entry.id) === sanitized.id ? { ...entry, ...sanitized } : entry,
        );
      }
      try {
        await this._persistState({ throwOnError: true });
      } catch (error) {
        this.state.teams = previous;
        throw error;
      }
      return this._snapshotInternal({ force: false });
    });
  }

  removeTeam(id) {
    return this._enqueue(async () => {
      await this._ensureLoaded();
      const target = String(id ?? '');
      const previous = this.state.teams;
      this.state.teams = this.state.teams.filter((team) => String(team.id) !== target);
      try {
        await this._persistState({ throwOnError: true });
      } catch (error) {
        this.state.teams = previous;
        throw error;
      }
      return this._snapshotInternal({ force: false });
    });
  }

  setPreviewMinutes(minutes) {
    const value = Number(minutes);
    if (!Number.isInteger(value) || value < 1 || value > 1440) {
      throw new ProviderError('预告提前时间需为 1–1440 之间的整数分钟', 'BAD_SETTING');
    }
    return this._enqueue(async () => {
      await this._ensureLoaded();
      const previous = this.state.settings.previewMinutes;
      this.state.settings.previewMinutes = value;
      try {
        await this._persistState({ throwOnError: true });
      } catch (error) {
        this.state.settings.previewMinutes = previous;
        throw error;
      }
      return this._snapshotInternal({ force: false });
    });
  }

  dispose() {
    // Work is request-driven; there are no timers to clear. Persisted state
    // remains on disk for the next activation.
  }

  async _persistState({ throwOnError = false } = {}) {
    try {
      await saveState(this.state, this.statePath);
      return true;
    } catch (error) {
      this.errors.push(`缓存写入失败：${error?.message || error}`);
      this._trimErrors();
      if (throwOnError) {
        throw new ProviderError(`保存失败：${error?.message || error}`, 'PERSIST');
      }
      return false;
    }
  }

  async _snapshotInternal({ force = false } = {}) {
    await this._ensureLoaded();
    try {
      await this._sync(force);
    } catch (error) {
      this.errors.push(`同步失败：${error?.message || error}`);
      this.onLog(error);
    }
    this._trimErrors();
    const now = Date.now();
    const view = this._select(now);
    const matches = view.selected.map((match) => this._present(match, view));
    const featuredId = matches.some((match) => match.id === view.recommendedId)
      ? view.recommendedId
      : null;
    return {
      serverNow: new Date(now).toISOString(),
      sport: 'soccer',
      teams: this.state.teams,
      settings: {
        previewMinutes: this._settings().previewMinutes,
        liveRefreshSeconds: this._settings().liveRefreshSeconds,
        scanDays: this._settings().scanDays,
      },
      matches,
      featuredId,
      errors: this.errors,
      lastSuccessAt: this.state.lastSuccessAt
        ? new Date(this.state.lastSuccessAt).toISOString()
        : null,
      source: 'ESPN',
    };
  }

  async _sync(force) {
    if (this.syncPromise) return this.syncPromise;
    const run = this._doSync(force);
    this.syncPromise = run;
    try {
      return await run;
    } finally {
      if (this.syncPromise === run) this.syncPromise = null;
    }
  }

  async _doSync(force) {
    await this._ensureLoaded();
    this.errors = [];
    if (!this.state.teams.length) {
      // Nothing to fetch for an empty watchlist: the first team added triggers
      // the scan, and the empty page should appear immediately.
      return;
    }

    const now = Date.now();
    const settings = this._settings();
    const today0 = utcDayStart(now);
    const fetchStart = today0 - LAST_RESULT_DAYS * DAY_MS;
    const fetchEnd = today0 + settings.scanDays * DAY_MS;
    const nearStart = today0 - NEAR_DAYS * DAY_MS;
    const nearEnd = today0 + NEAR_DAYS * DAY_MS;
    const forceEnd = today0 + DAY_MS;

    const todo = [];
    for (let day = fetchStart; day <= fetchEnd; day += DAY_MS) {
      const key = dateKeyOf(day);
      const bucket = this.state.dayEvents[key];
      const age = bucket ? now - (Number(bucket.fetchedAt) || 0) : Infinity;
      const near = day >= nearStart && day <= nearEnd;
      const ttl = near ? NEAR_TTL_MS : day < nearStart ? PAST_TTL_MS : FUTURE_TTL_MS;
      const forced = force && day >= nearStart && day <= forceEnd;
      if (forced || age >= ttl) {
        todo.push({ key, compact: compactDateKey(day) });
      }
    }

    let touched = false;
    const dayResults = await mapLimit(todo, FETCH_CONCURRENCY, async ({ key, compact }) => {
      const backoffKey = `day:${key}`;
      if (!force && (this.failureUntil.get(backoffKey) || 0) > Date.now()) {
        const message = this.failureMessages.get(backoffKey);
        if (message) this.errors.push(message);
        return false;
      }
      try {
        const events = await fetchScoreboard(compact);
        this.state.dayEvents[key] = { fetchedAt: Date.now(), events };
        this._clearFailure(backoffKey);
        touched = true;
        return true;
      } catch (error) {
        const message = `赛程更新失败（${key}）：${error?.message || error}`;
        this._recordFailure(backoffKey, message);
        this.errors.push(message);
        return false;
      }
    });
    let successes = dayResults.filter(Boolean).length;

    const retainStart = today0 - RETAIN_PAST_DAYS * DAY_MS;
    const retainEnd = today0 + (settings.scanDays + 1) * DAY_MS;
    for (const key of Object.keys(this.state.dayEvents)) {
      const day = Date.parse(`${key}T00:00:00Z`);
      if (!Number.isFinite(day) || day < retainStart || day > retainEnd) {
        delete this.state.dayEvents[key];
        touched = true;
      }
    }

    const basicById = new Map();
    for (const bucket of Object.values(this.state.dayEvents)) {
      for (const event of bucket.events || []) basicById.set(event.id, event);
    }
    const followedIds = new Set(this.state.teams.map((team) => String(team.id)));
    for (const [id, record] of Object.entries(this.state.details)) {
      const basic = basicById.get(id);
      const stale = !record || now - (Number(record.fetchedAt) || 0) > RETAIN_PAST_DAYS * DAY_MS;
      const orphaned =
        !basic ||
        (!followedIds.has(String(basic.home.id)) && !followedIds.has(String(basic.away.id)));
      if (stale || orphaned) {
        delete this.state.details[id];
        touched = true;
      }
    }

    let view = this._select(now);
    const detailSuccesses = await this._refreshDetails(view, now, force);
    successes += detailSuccesses;
    if (successes > 0) {
      this.state.lastSuccessAt = now;
      touched = true;
    }
    if (touched) {
      await this._persistState();
    }
  }

  async _refreshDetails(view, now, force) {
    const settings = this._settings();
    const previewMs = settings.previewMinutes * 60_000;
    const liveMs = settings.liveRefreshSeconds * 1000;
    const tasks = [];
    for (const match of view.selected) {
      const detail = match.detailRec?.data || null;
      const detailState = detail?.status?.state;
      const age = match.detailRec ? now - (Number(match.detailRec.fetchedAt) || 0) : Infinity;
      const kickoff = match.dateMs;
      const inactive = isInactiveStatus(match.status);
      const previewActive =
        match.status.state === 'pre' &&
        !inactive &&
        now >= kickoff - previewMs &&
        kickoff >= now - UPCOMING_GRACE_MS;
      let need = false;
      if (match.status.state === 'in') {
        need = detailState !== 'in' || age >= liveMs;
      } else if (match.status.state === 'post') {
        need = detailState !== 'post';
      } else if (match.status.state === 'pre') {
        // Next fixtures are fetched once even before the preview window so the
        // competition name and venue are real, then refreshed on the live
        // cadence once the preview window opens.
        if (inactive) {
          need = detailState !== 'pre' || age >= UPCOMING_DETAIL_TTL_MS;
        } else {
          need =
            detailState !== 'pre' ||
            age >= (previewActive ? PREVIEW_DETAIL_TTL_MS : UPCOMING_DETAIL_TTL_MS);
        }
      } else {
        need = age >= PREVIEW_DETAIL_TTL_MS && kickoff <= now + 24 * HOUR_MS;
      }
      if (force && (previewActive || match.status.state === 'in')) need = true;
      if (need) tasks.push(match);
    }
    if (!tasks.length) return 0;

    const results = await mapLimit(tasks, DETAIL_CONCURRENCY, async (match) => {
      const id = match.basic.id;
      const backoffKey = `match:${id}`;
      if (!force && (this.failureUntil.get(backoffKey) || 0) > Date.now()) {
        const message = this.failureMessages.get(backoffKey);
        if (message) this.errors.push(message);
        return false;
      }
      try {
        const data = await fetchSummary(id);
        this.state.details[id] = { fetchedAt: Date.now(), data };
        this._clearFailure(backoffKey);
        return true;
      } catch (error) {
        const message = `比赛详情更新失败（${match.home?.shortName || match.home?.name || id} vs ${match.away?.shortName || match.away?.name || id}）：${error?.message || error}`;
        this._recordFailure(backoffKey, message);
        this.errors.push(message);
        return false;
      }
    });
    return results.filter(Boolean).length;
  }

  _select(now) {
    const settings = this._settings();
    const previewMs = settings.previewMinutes * 60_000;
    const followedIds = new Set(this.state.teams.map((team) => String(team.id)));
    const byId = new Map();
    for (const bucket of Object.values(this.state.dayEvents)) {
      for (const basic of bucket.events || []) {
        if (
          !followedIds.has(String(basic.home.id)) &&
          !followedIds.has(String(basic.away.id))
        ) {
          continue;
        }
        byId.set(basic.id, basic);
      }
    }

    const matches = [];
    for (const basic of byId.values()) {
      const dateMs = Date.parse(basic.date);
      if (!Number.isFinite(dateMs)) continue;
      const detailRec = this.state.details[basic.id];
      const detail = detailRec?.data || null;
      const effective = pickEffective(basic, detail);
      matches.push({
        basic,
        detail,
        detailRec,
        dateMs,
        status: effective.status,
        home: effective.home,
        away: effective.away,
        league: effective.league,
        venue: effective.venue,
        useDetail: effective.useDetail,
      });
    }

    const selectedIds = new Set();
    for (const team of this.state.teams) {
      const mine = matches.filter(
        (match) =>
          String(match.home.id) === String(team.id) ||
          String(match.away.id) === String(team.id),
      );
      const live = mine
        .filter((match) => match.status.state === 'in')
        .sort((left, right) => left.dateMs - right.dateMs);
      const upcoming = mine
        .filter(
          (match) =>
            match.status.state !== 'post' &&
            match.status.state !== 'in' &&
            match.dateMs >= now - UPCOMING_GRACE_MS,
        )
        .sort((left, right) => left.dateMs - right.dateMs);
      const scheduled = upcoming.filter(
        (match) =>
          match.status.state === 'pre' &&
          !isInactiveStatus(match.status),
      );
      const next = live[0] || scheduled[0] || upcoming[0];
      if (next) selectedIds.add(next.basic.id);
      const finished = mine
        .filter(
          (match) =>
            match.status.state === 'post' &&
            match.dateMs >= now - LAST_RESULT_DAYS * DAY_MS,
        )
        .sort((left, right) => right.dateMs - left.dateMs);
      if (finished[0]) selectedIds.add(finished[0].basic.id);
    }

    const selected = matches.filter((match) => selectedIds.has(match.basic.id));
    for (const match of selected) {
      match.inPreviewWindow =
        match.status.state === 'pre' &&
        !isInactiveStatus(match.status) &&
        now >= match.dateMs - previewMs &&
        match.dateMs >= now - UPCOMING_GRACE_MS;
    }

    const priority = (match) => {
      if (match.status.state === 'in') return 0;
      if (match.status.state === 'pre') return match.inPreviewWindow ? 1 : 2;
      if (match.status.state === 'post') {
        return now - match.dateMs <= RECENT_POST_WINDOW_MS ? 3 : 4;
      }
      return 5;
    };
    selected.sort((left, right) => {
      const pa = priority(left);
      const pb = priority(right);
      if (pa !== pb) return pa - pb;
      if (pa === 3 || pa === 4) return right.dateMs - left.dateMs;
      return left.dateMs - right.dateMs;
    });

    const featured =
      selected.find((match) => match.status.state === 'in') ||
      selected.find((match) => match.inPreviewWindow) ||
      selected.find(
        (match) =>
          match.status.state === 'post' && now - match.dateMs <= RECENT_POST_WINDOW_MS,
      ) ||
      selected.find(
        (match) =>
          (match.status.state === 'pre' || match.status.state === 'other') &&
          match.dateMs >= now - UPCOMING_GRACE_MS,
      ) ||
      selected.find((match) => match.status.state === 'post') ||
      null;

    return { selected, recommendedId: featured?.basic.id || null };
  }

  _present(match, view) {
    const detail = match.useDetail ? match.detail : null;
    return {
      id: match.basic.id,
      date: match.basic.date,
      league: match.league,
      status: match.status,
      home: match.home,
      away: match.away,
      venue: match.venue,
      hasDetail: Boolean(detail),
      events: detail?.events || [],
      stats: detail?.stats || [],
      form: detail?.form || null,
      inPreviewWindow: Boolean(match.inPreviewWindow),
      recommended: match.basic.id === view.recommendedId,
      detailUpdatedAt: match.detailRec
        ? new Date(match.detailRec.fetchedAt).toISOString()
        : null,
    };
  }
}

export const ENGINE_DEFAULTS = {
  previewMinutes: 30,
  liveRefreshSeconds: 20,
  scanDays: 14,
};
