// Run with: node --test tests/
// The /admin-profiles login step must ask check_staff_login (true or false) and must NOT read the staff table
// before sign in. Table access for signed out visitors is being closed (Block 3), so a table read here would lock
// every matchmaker out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../admin-profiles.html", import.meta.url), "utf8");
const start = html.indexOf("async function doRequestOtp()");
const end = html.indexOf("\n}\n", start) + 3;
const fnText = html.slice(start, end);

test("source: login step calls the rpc and never the staff table", () => {
  assert.ok(start > 0 && fnText.includes("check_staff_login"));
  assert.ok(!/\/rest\/v1\/staff/.test(fnText), "no staff table request inside the login step");
  assert.ok(fnText.includes("Access denied. Authorized staff only."));
});

function run(email, rpcAnswer, rpcOk = true) {
  const calls = [];
  const errors = [];
  const ctx = {
    SUPABASE_URL: "https://x.test",
    SUPABASE_ANON: "anon-placeholder",
    document: {
      getElementById: (id) => ({ value: email, textContent: "", style: {}, focus() {} }),
      querySelector: () => ({ focus() {} }),
    },
    showLoginError: (m) => errors.push(m),
    initOtpInputs() {}, startResendCooldown() {},
    setTimeout: (f) => f(),
    otpEmail: "",
    fetch: async (url, opts) => {
      calls.push({ url, body: opts && opts.body });
      if (url.includes("/rpc/check_staff_login")) return { ok: rpcOk, json: async () => rpcAnswer };
      return { ok: true, json: async () => ({}) };
    },
    JSON, encodeURIComponent, Error,
  };
  vm.createContext(ctx);
  vm.runInContext(fnText + "\nthis.doRequestOtp = doRequestOtp;", ctx);
  return ctx.doRequestOtp().then(() => ({ calls, errors }));
}

test("staff test account: rpc true, then the code is sent", async () => {
  const { calls, errors } = await run("staff-test@example.test", true);
  assert.deepEqual(errors.filter(Boolean), []);
  assert.deepEqual(calls.map((c) => c.url.replace("https://x.test", "")), ["/rest/v1/rpc/check_staff_login", "/auth/v1/otp"]);
  assert.equal(JSON.parse(calls[0].body).p_email, "staff-test@example.test");
});

test("unknown email: rpc false shows Access denied and no code is sent", async () => {
  const { calls, errors } = await run("nobody@example.test", false);
  assert.ok(errors.includes("Access denied. Authorized staff only."));
  assert.deepEqual(calls.map((c) => c.url.replace("https://x.test", "")), ["/rest/v1/rpc/check_staff_login"]);
});

test("rpc error: no code is sent and no staff table request is made", async () => {
  const { calls, errors } = await run("a@example.test", null, false);
  assert.ok(errors.includes("Could not connect. Try again."));
  assert.ok(calls.every((c) => !c.url.includes("/rest/v1/staff")));
  assert.ok(calls.every((c) => !c.url.includes("/auth/v1/otp")));
});
