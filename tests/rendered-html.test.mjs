import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${Math.random()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
}

test("server-renders the BloodGrid operational shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>BloodGrid \| Jharkhand Network Control System<\/title>/i);
  assert.match(html, /BloodGrid/);
  assert.match(html, /Operations/);
  assert.match(html, /OFFLINE DEMO/);
  assert.match(html, /SIMULATION/);
  assert.match(html, /Jharkhand network map/i);
  assert.doesNotMatch(html, /Your site is taking shape/i);
});

test("the local build has no Google Maps or external font dependency", async () => {
  const [app, css, pkg] = await Promise.all([
    readFile(new URL("../app/raktgrid-app.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(app, /maps\.google|google\.maps|mapboxgl|accessToken/i);
  assert.doesNotMatch(css, /fonts\.googleapis|@font-face\s*\{[^}]*https?:/i);
  assert.match(pkg, /"name": "bloodgrid-local"/);
  assert.match(app, /No Google Maps dependency/);
  assert.match(app, /No patient name, phone, diagnosis, ABHA/);
});
