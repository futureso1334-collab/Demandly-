import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("login uses phone and email Supabase Auth without demo credentials or role selection", () => {
  const login = read("components/login-helper.tsx");
  assert.match(login, /signInWithOtp/);
  assert.match(login, /verifyOtp/);
  assert.doesNotMatch(login, /123456|demo-session|localStorage|demandly-role|Choose your workspace/i);
});

test("server authorization derives role from authenticated profile", () => {
  const auth = read("lib/server-auth.ts");
  assert.match(auth, /auth\.getUser\(\)/);
  assert.match(auth, /from\("profiles"\)/);
  assert.match(auth, /roles\?\.includes\(profile\.role/);
});

test("sale RPC locks stock and enforces idempotency", () => {
  const sql = read("supabase/migrations/002_production_auth_sales.sql") + read("supabase/migrations/003_production_hardening.sql");
  assert.match(sql, /record_sale/);
  assert.match(sql, /for update/i);
  assert.match(sql, /sale_idempotency/);
  assert.match(sql, /Insufficient stock/i);
});

test("seed data contains no sample identities or commerce records", () => {
  const seed = read("supabase/seed.sql");
  assert.doesNotMatch(seed, /^\s*insert\s+into|^\s*demo-/im);
});

test("webhook handlers fail closed rather than reporting false payment success", () => {
  const payment = read("app/api/webhooks/payment/route.ts");
  assert.match(payment, /createHmac/);
  assert.match(payment, /timingSafeEqual/);
  assert.match(payment, /not configured|not implemented/i);
  assert.doesNotMatch(payment, /status:\s*"paid"/i);
});

test("service worker never caches API/auth requests or non-GET operations", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /event\.request\.method!=="GET"/);
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/auth\/"\)/);
});

test("source tree has no shipped demo data or in-memory sale store", () => {
  for (const file of ["lib/demo-data.ts", "lib/mock-store.ts"]) {
    assert.throws(() => read(file));
  }
});

test("platform fee must be configured before a sale can be committed", () => {
  const sql = read("supabase/migrations/003_production_hardening.sql");
  assert.match(sql, /platform_fee_percent/);
  assert.match(sql, /Platform fee rate is not configured/);
});

test("mutating same-site API requests reject cross-origin calls", () => {
  const middleware = read("middleware.ts");
  assert.match(middleware, /Cross-origin request rejected/);
  assert.match(middleware, /request\.nextUrl\.origin/);
});

test("core business tables enable row-level security", () => {
  const sql = read("supabase/migrations/001_initial_schema.sql");
  for (const table of ["profiles", "retailers", "brands", "products", "stock", "sales", "transactions", "disputes", "notifications"]) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, "i"));
  }
});


test("email callback is syntactically valid and constrains redirect targets", () => {
  const callback = read("app/api/auth/callback/route.ts");
  assert.match(callback, /if \(!error\) \{[\s\S]*const safeNext/);
  assert.match(callback, /!next\.startsWith\("\/\/"\)/);
  assert.match(callback, /new URL\(safeNext, url\.origin\)/);
});

test("retailer and brand registration accepts six decimal PIN digits", () => {
  const registration = read("app/api/register/route.ts");
  assert.match(registration, /pincode:z\.string\(\)\.regex\(\/\^\\d\{6\}\$\/\)/);
  assert.doesNotMatch(registration, /\^\\\\d\{6\}\$/);
});

test("scanner stock model includes the status field used by availability checks", () => {
  const scanner = read("components/retailer-sale.tsx");
  assert.match(scanner, /type StockRow=\{[^}]*status:string/);
  assert.match(scanner, /x\.status===\"available\"/);
});


test("admin dashboard does not turn failed analytics queries into a fake zero", () => {
  const dashboard = read("app/admin/page.tsx");
  assert.match(dashboard, /failed\?\"—\":sales\.count\?\?0/);
});


test("migrations contain no destructive table/data wipe statements", () => {
  const files = readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter(x => x.endsWith(".sql"));
  for (const file of files) {
    const sql = read(`supabase/migrations/${file}`);
    assert.doesNotMatch(sql, /^\s*(drop\s+table|truncate\s+table|delete\s+from)\b/im, file);
  }
});
