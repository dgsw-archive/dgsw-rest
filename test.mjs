import assert from "node:assert/strict";
import { Miniflare } from "miniflare";

const worker = new Miniflare({
  modules: true,
  scriptPath: "dist/index.js",
  modulesRules: [{ type: "Text", include: ["**/*.html"] }],
  compatibilityDate: "2026-03-17",
  compatibilityFlags: ["nodejs_compat"],
  durableObjects: { QUOTES: { className: "QuoteStore", useSQLite: true } },
  bindings: { ADMIN_TOKEN: "local-test" },
});
const request = (path, options) => worker.dispatchFetch("http://localhost" + path, options);
const headers = { Authorization: "Bearer local-test" };
const pending = async () => (await request("/admin/pending", { headers })).json();
const all = async () => (await (await request("/quote/all")).json()).result;
const submit = (quote, affiliation) => request("/quote/submit", {
  method: "POST", body: JSON.stringify({ name: "테스트", quote, affiliation, approved: true }),
  headers: { "Content-Type": "application/json" },
});
const review = (id, action) => request("/admin/" + id + "/" + action, { method: "POST", headers });

try {
  for (const path of ["/", "/admin"]) {
    const page = await (await request(path)).text();
    new Function(page.match(/<script>([\s\S]*?)<\/script>/)[1]);
  }
  const before = await all();
  assert.ok(before.quotes.every(q => typeof q.affiliation === "string"));
  assert.equal(before.quotes.find(q => q.name === "익명").affiliation, "");
  assert.equal((await request("/admin/pending")).status, 401);
  assert.equal((await submit("  ")).status, 400);
  assert.equal((await submit("승인 테스트", "가".repeat(41))).status, 400);
  assert.equal((await submit(" 승인 테스트 ", " 8기 ")).status, 201);
  assert.equal((await submit("승인 테스트")).status, 409);
  assert.equal((await submit("반려 테스트")).status, 201);
  assert.deepEqual(await all(), before);
  const [first, second] = await pending();
  assert.equal(first.affiliation, "8기");
  assert.equal(second.affiliation, "");
  assert.equal((await request("/admin/" + first.id + "/approve", { method: "POST" })).status, 401);
  assert.equal((await review(first.id, "approve")).status, 200);
  assert.equal((await review(first.id, "reject")).status, 404);
  assert.equal((await review(second.id, "reject")).status, 200);
  assert.deepEqual(await pending(), []);
  const after = await all();
  assert.equal(after.total, before.total + 1);
  assert.deepEqual(after.quotes.at(-1), { name: "테스트", affiliation: "8기", quote: "승인 테스트" });
  for (const path of ["/quote", "/quiz", "/quiz/open"]) {
    assert.ok((await (await request(path)).json()).result.quote);
  }
  console.log("Submission and moderation tests passed");
} finally {
  await worker.dispose();
}
