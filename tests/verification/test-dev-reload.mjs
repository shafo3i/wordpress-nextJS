// Run against `pnpm dev`, including after restarting it with a browser tab open.
// Count document requests, not frame events (which include same-document changes).
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const url = process.env.DEV_RELOAD_TEST_URL || "http://localhost:3000";
const afterRestart = process.argv.includes("--after-restart");
assert.ok(!afterRestart || process.stdin.isTTY, "--after-restart requires an interactive terminal");
const browser = await chromium.launch({
  ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  headless: true,
});
try {
  const page = await browser.newPage();
  const documents = [];
  const restarts = [];
  const errors = [];
  page.on("request", request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents.push(request.url());
  });
  page.on("pageerror", error => errors.push(error.message));
  page.on("websocket", socket => socket.on("framereceived", ({ payload }) => {
    const message = String(payload);
    if (message.includes('"type":"restart"') || message.includes('"type":"reloadPage"')) restarts.push(message);
  }));
  const response = await page.goto(url, { timeout: 90_000, waitUntil: "load" });
  assert.equal(response?.status(), 200, "The application must respond successfully");
  if (afterRestart) {
    console.log("Browser is open. Restart pnpm dev, then send Enter to this process when it is ready.");
    await new Promise(resolve => process.stdin.once("data", resolve));
    documents.length = 0;
    restarts.length = 0;
    errors.length = 0;
    const reloaded = await page.reload({ timeout: 90_000, waitUntil: "load" });
    assert.equal(reloaded?.status(), 200, "The restarted application must respond successfully");
    process.stdin.pause();
  }
  await page.waitForTimeout(12_000);
  console.log(JSON.stringify({ url, documents: documents.length, hmrRestarts: restarts.length, errors }, null, 2));
  assert.equal(documents.length, 1, "The page unexpectedly reloaded without a source edit");
  assert.equal(restarts.length, 0, "HMR requested a restart without a source edit");
  assert.deepEqual(errors, [], "The browser reported runtime errors");
} finally {
  await browser.close();
}
