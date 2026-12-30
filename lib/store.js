import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const STATE_VERSION = 1;

export function defaultState() {
  return {
    version: STATE_VERSION,
    teams: [],
    settings: { previewMinutes: null },
    dayEvents: {},
    details: {},
    lastSuccessAt: null,
  };
}

export function resolveStatePath() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  return path.join(home, 'match-center', 'state.json');
}

function normalizeLoaded(input) {
  const base = defaultState();
  if (!input || typeof input !== 'object' || Array.isArray(input)) return base;
  if (Array.isArray(input.teams)) {
    base.teams = input.teams
      .filter((team) => team && typeof team === 'object' && team.id && team.name)
      .slice(0, 12);
  }
  if (input.settings && typeof input.settings === 'object') {
    const minutes = Number(input.settings.previewMinutes);
    base.settings.previewMinutes =
      Number.isFinite(minutes) && minutes >= 1 && minutes <= 1440 ? Math.round(minutes) : null;
  }
  if (input.dayEvents && typeof input.dayEvents === 'object' && !Array.isArray(input.dayEvents)) {
    for (const [date, bucket] of Object.entries(input.dayEvents)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      if (!bucket || !Array.isArray(bucket.events)) continue;
      base.dayEvents[date] = {
        fetchedAt: Number(bucket.fetchedAt) || 0,
        events: bucket.events.filter(
          (event) => event && event.id && event.date && event.home?.id && event.away?.id,
        ),
      };
    }
  }
  if (input.details && typeof input.details === 'object' && !Array.isArray(input.details)) {
    for (const [id, record] of Object.entries(input.details)) {
      if (!record || typeof record !== 'object') continue;
      if (!record.data || typeof record.data !== 'object') continue;
      base.details[id] = { fetchedAt: Number(record.fetchedAt) || 0, data: record.data };
    }
  }
  base.lastSuccessAt = Number.isFinite(Number(input.lastSuccessAt)) ? Number(input.lastSuccessAt) : null;
  return base;
}

export async function loadState(file = resolveStatePath()) {
  let raw;
  try {
    raw = await fs.readFile(file, 'utf8');
  } catch (error) {
    // A missing or unreadable file is not a corrupt state file. Do not rename
    // it here: the path may be a directory or live on a temporarily failing
    // volume. Normal startup simply begins with an empty cache.
    return defaultState();
  }
  try {
    return normalizeLoaded(JSON.parse(raw));
  } catch {
    // Only a file that was actually read but cannot be parsed is preserved as
    // corrupt evidence and then replaced by a fresh state on the next write.
    try {
      await fs.rename(file, `${file}.corrupt-${Date.now()}`);
    } catch {
      // ignore: a read-only or concurrently removed file is not fatal here
    }
    return defaultState();
  }
}

export async function saveState(state, file = resolveStatePath()) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const serialized = JSON.stringify(state);
  const temporary = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(temporary, serialized, 'utf8');
    await fs.rename(temporary, file);
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {});
    // Windows can reject an atomic replace when another process holds the
    // destination briefly; fall back to a direct write instead of losing cache.
    await fs.writeFile(file, serialized, 'utf8');
  }
}
