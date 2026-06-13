var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/bundle-N2NgHi/checked-fetch.js
var urls = /* @__PURE__ */ new Set();
function checkURL(request, init) {
  const url = request instanceof URL ? request : new URL(
    (typeof request === "string" ? new Request(request, init) : request).url
  );
  if (url.port && url.port !== "443" && url.protocol === "https:") {
    if (!urls.has(url.toString())) {
      urls.add(url.toString());
      console.warn(
        `WARNING: known issue with \`fetch()\` requests to custom HTTPS ports in published Workers:
 - ${url.toString()} - the custom port will be ignored when the Worker is published using the \`wrangler deploy\` command.
`
      );
    }
  }
}
__name(checkURL, "checkURL");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    const [request, init] = argArray;
    checkURL(request, init);
    return Reflect.apply(target, thisArg, argArray);
  }
});

// .wrangler/tmp/bundle-N2NgHi/strip-cf-connecting-ip-header.js
function stripCfConnectingIPHeader(input, init) {
  const request = new Request(input, init);
  request.headers.delete("CF-Connecting-IP");
  return request;
}
__name(stripCfConnectingIPHeader, "stripCfConnectingIPHeader");
globalThis.fetch = new Proxy(globalThis.fetch, {
  apply(target, thisArg, argArray) {
    return Reflect.apply(target, thisArg, [
      stripCfConnectingIPHeader.apply(null, argArray)
    ]);
  }
});

// src/index.js
var FCM_PROJECT_ID = "school-manager-licensing";
var REMINDERS = [
  { title: "\u{1F4CB} Attendance Reminder", body: "Mark today's attendance before the day ends!" },
  { title: "\u{1F4B0} Fee Collections", body: "Update today's fee collections and payments." },
  { title: "\u{1F4DD} Exam Records", body: "Don't forget to add today's exam scores." },
  { title: "\u{1F504} Student Data", body: "Keep your student records up to date." },
  { title: "\u{1F4CA} Daily Reports", body: "Check today's summary in the Reports section." },
  { title: "\u{1F3EB} School Records", body: "A quick reminder to update your school data today." },
  { title: "\u{1F4C5} Daily Update", body: "Have you updated today's class records?" },
  { title: "\u{1F4A1} Quick Reminder", body: "Log today's expenses and income in the app." }
];
var src_default = {
  // HTTP requests
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true }, 200, cors);
    }
    if (url.pathname === "/activate" && request.method === "POST") {
      return handleActivate(request, env, cors);
    }
    if (url.pathname === "/register-token" && request.method === "POST") {
      return handleRegisterToken(request, env, cors);
    }
    return json({ error: "Not found" }, 404, cors);
  },
  // Cron triggers — fires 3x daily
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendDailyReminder(env));
  }
};
async function handleRegisterToken(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400, cors);
  }
  const { fcmToken, licenseKey } = body;
  if (!fcmToken || typeof fcmToken !== "string") {
    return json({ error: "fcmToken is required" }, 400, cors);
  }
  const storageKey = licenseKey ? `license:${licenseKey.trim().toUpperCase()}` : `anon:${fcmToken.slice(-16)}`;
  await env.FCM_TOKENS.put(storageKey, fcmToken);
  return json({ ok: true }, 200, cors);
}
__name(handleRegisterToken, "handleRegisterToken");
async function sendDailyReminder(env) {
  const msg = REMINDERS[Math.floor(Math.random() * REMINDERS.length)];
  let accessToken;
  try {
    accessToken = await getAccessToken(env.FCM_SERVICE_ACCOUNT);
  } catch (e) {
    console.error("FCM auth failed:", e.message);
    return;
  }
  const list = await env.FCM_TOKENS.list({ limit: 1e3 });
  if (!list.keys.length) {
    console.log("No FCM tokens registered yet.");
    return;
  }
  const tokenEntries = await Promise.all(
    list.keys.map(async ({ name }) => ({
      key: name,
      token: await env.FCM_TOKENS.get(name)
    }))
  );
  const tokens = tokenEntries.filter((t) => t.token);
  let sent = 0, failed = 0, removed = 0;
  const BATCH = 20;
  for (let i = 0; i < tokens.length; i += BATCH) {
    const batch = tokens.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async ({ key, token }) => {
        const result = await sendFCMMessage(accessToken, token, msg.title, msg.body);
        if (result === "ok") {
          sent++;
        } else if (result === "invalid_token") {
          await env.FCM_TOKENS.delete(key);
          removed++;
        } else {
          failed++;
        }
      })
    );
  }
  console.log(`FCM cron done \u2014 sent: ${sent}, failed: ${failed}, removed stale: ${removed}`);
}
__name(sendDailyReminder, "sendDailyReminder");
async function sendFCMMessage(accessToken, deviceToken, title, body) {
  const url = `https://fcm.googleapis.com/v1/projects/${FCM_PROJECT_ID}/messages:send`;
  const payload = {
    message: {
      token: deviceToken,
      notification: { title, body },
      android: {
        priority: "normal",
        notification: {
          sound: "default",
          click_action: "FLUTTER_NOTIFICATION_CLICK"
        }
      }
    }
  };
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    if (res.ok)
      return "ok";
    const err = await res.json().catch(() => ({}));
    if (err?.error?.code === 404 || err?.error?.status === "UNREGISTERED") {
      return "invalid_token";
    }
    return "error";
  } catch {
    return "error";
  }
}
__name(sendFCMMessage, "sendFCMMessage");
async function getAccessToken(serviceAccountJson) {
  const sa = JSON.parse(serviceAccountJson);
  const now = Math.floor(Date.now() / 1e3);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  }));
  const signingInput = `${header}.${claimSet}`;
  const pemContents = sa.private_key.replace("-----BEGIN PRIVATE KEY-----", "").replace("-----END PRIVATE KEY-----", "").replace(/\s/g, "");
  const keyBuffer = Uint8Array.from(atob(pemContents), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    keyBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${b64urlBuffer(sigBuffer)}`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    throw new Error(`OAuth2 failed: ${JSON.stringify(tokenData)}`);
  }
  return tokenData.access_token;
}
__name(getAccessToken, "getAccessToken");
async function handleActivate(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400, cors);
  }
  const { licenseKey, deviceId } = body;
  if (!licenseKey || typeof licenseKey !== "string") {
    return json({ error: "License key is required" }, 400, cors);
  }
  const key = licenseKey.trim().toUpperCase();
  const raw = await env.LICENSE_KEYS.get(key);
  if (!raw) {
    return json({ error: "Invalid license key" }, 404, cors);
  }
  let license;
  try {
    license = JSON.parse(raw);
  } catch {
    return json({ error: "Corrupted license data. Contact support." }, 500, cors);
  }
  if (license.used && license.deviceId && deviceId && license.deviceId !== deviceId) {
    return json(
      { error: "This key is already activated on another device. Contact support." },
      403,
      cors
    );
  }
  if (license.used && (!license.deviceId || license.deviceId === deviceId)) {
    const token2 = await signToken(license, key, env.JWT_SECRET);
    return json({ token: token2 }, 200, cors);
  }
  const today = /* @__PURE__ */ new Date();
  const expiry = new Date(today);
  expiry.setDate(expiry.getDate() + (license.durationDays || 365));
  const activatedAt = today.toISOString().split("T")[0];
  const expiresAtStr = expiry.toISOString().split("T")[0];
  const updated = {
    ...license,
    used: true,
    activatedAt,
    expiresAt: expiresAtStr,
    deviceId: deviceId || null
  };
  await env.LICENSE_KEYS.put(key, JSON.stringify(updated));
  const token = await signToken(updated, key, env.JWT_SECRET);
  return json({ token }, 200, cors);
}
__name(handleActivate, "handleActivate");
async function signToken(license, key, secret) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      schoolName: license.schoolName,
      licenseKey: key,
      plan: license.plan || "annual",
      activatedAt: license.activatedAt,
      expiresAt: license.expiresAt,
      exp: Math.floor(new Date(license.expiresAt).getTime() / 1e3),
      iat: Math.floor(Date.now() / 1e3)
    })
  );
  const data = `${header}.${payload}`;
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data));
  return `${data}.${b64urlBuffer(sigBuffer)}`;
}
__name(signToken, "signToken");
function b64url(str) {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(b64url, "b64url");
function b64urlBuffer(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(b64urlBuffer, "b64urlBuffer");
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...extraHeaders }
  });
}
__name(json, "json");

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-N2NgHi/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-N2NgHi/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof __Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
__name(__Facade_ScheduledController__, "__Facade_ScheduledController__");
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = (request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    };
    #dispatcher = (type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    };
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
