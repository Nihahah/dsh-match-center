import { ProviderError } from './lib/espn.js';
import { MatchCenterEngine } from './lib/engine.js';

export const name = 'match-center';
export const API_PATH = '/match-center/api';
const VISITOR_HEADER = 'x-dsh-remote-relay-visitor';
const MAX_BODY_BYTES = 64 * 1024;

function issue(message, path) {
  return path ? { message, path: [path] } : { message };
}

/**
 * Small Standard Schema validator, so the bundle has no extra npm dependency.
 * `defaultPreviewMinutes` is the initial value; the in-page setting is stored
 * with the plugin's own state and takes precedence once the user saves it.
 */
export const Config = {
  '~standard': {
    version: 1,
    vendor: 'dsh-match-center',
    validate(input) {
      if (input === undefined || input === null) return { value: {} };
      if (typeof input !== 'object' || Array.isArray(input)) {
        return { issues: [issue('配置必须是一个对象')] };
      }
      const issues = [];
      const value = {};
      const checks = [
        ['defaultPreviewMinutes', 1, 1440, true],
        ['liveRefreshSeconds', 10, 120, false],
        ['scanDays', 3, 30, true],
      ];
      for (const [key, min, max, integer] of checks) {
        if (input[key] === undefined) continue;
        const raw = input[key];
        if (typeof raw !== 'number' || !Number.isFinite(raw)) {
          issues.push(issue(`${key} 必须是数字`, key));
          continue;
        }
        if (integer && !Number.isInteger(raw)) {
          issues.push(issue(`${key} 必须是整数`, key));
          continue;
        }
        if (raw < min || raw > max) {
          issues.push(issue(`${key} 必须在 ${min}–${max} 之间`, key));
          continue;
        }
        value[key] = raw;
      }
      return issues.length ? { issues } : { value };
    },
  },
};

async function readJsonBody(request) {
  let data = '';
  for await (const chunk of request) {
    data += chunk;
    if (data.length > MAX_BODY_BYTES) {
      throw new ProviderError('请求体过大', 'BAD_REQUEST');
    }
  }
  if (!data.trim()) return {};
  try {
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch {
    throw new ProviderError('请求体不是合法的 JSON 对象', 'BAD_REQUEST');
  }
}

/** Exported for local integration tests; the plugin registers this handler. */
export function createHandler(engine) {
  return async (request, response) => {
    const send = (statusCode, payload) => {
      try {
        response.writeHead(statusCode, {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        });
        response.end(JSON.stringify(payload));
      } catch {
        // The peer may have disconnected; nothing else to do.
      }
    };
    try {
      if (request.headers?.[VISITOR_HEADER] !== undefined) {
        send(403, { ok: false, error: '外部中转访问被拒绝', code: 'FORBIDDEN' });
        return;
      }
      const origin = request.headers?.origin;
      if (typeof origin === 'string' && origin !== '') {
        let sameOrigin = false;
        try {
          sameOrigin = new URL(origin).host === request.headers.host;
        } catch {
          sameOrigin = false;
        }
        if (!sameOrigin) {
          send(403, { ok: false, error: '跨源请求被拒绝', code: 'FORBIDDEN' });
          return;
        }
      }
      if (request.method === 'GET') {
        send(200, { ok: true, service: 'dsh-match-center', route: API_PATH });
        return;
      }
      if (request.method !== 'POST') {
        response.writeHead(405, { allow: 'POST' });
        response.end();
        return;
      }
      const body = await readJsonBody(request);
      let data;
      switch (body.action) {
        case 'snapshot':
          data = await engine.snapshot();
          break;
        case 'refresh':
          data = await engine.refresh();
          break;
        case 'search':
          data = { results: await engine.search(body.query) };
          break;
        case 'addTeam':
          data = await engine.addTeam(body.team);
          break;
        case 'removeTeam':
          data = await engine.removeTeam(body.id);
          break;
        case 'setPreviewMinutes':
          data = await engine.setPreviewMinutes(body.minutes);
          break;
        default:
          throw new ProviderError('未知操作', 'BAD_ACTION');
      }
      send(200, { ok: true, ...data });
    } catch (error) {
      send(200, {
        ok: false,
        error: error?.message || String(error),
        code: typeof error?.code === 'string' ? error.code : 'INTERNAL',
      });
    }
  };
}

export function apply(ctx, config = {}) {
  const engine = new MatchCenterEngine({ config, statePath: process.env.DSH_MATCH_CENTER_STATE });
  ctx.effect(() => () => engine.dispose(), 'match-center: lifetime');
  // Optional: headless profiles keep the module loadable without a web layer.
  ctx.inject(['webServer'], (child) => {
    child.effect(
      () =>
        child.webServer.register({
          kind: 'exact',
          path: API_PATH,
          handler: createHandler(engine),
        }),
      'match-center: http api',
    );
  });
}
