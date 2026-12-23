import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  parseProxyUrl,
  ProxyPool,
  proxyEntriesFromConfig,
  readProxyFile,
} from "../src/proxy/proxy-pool.js";

describe("proxy URL parsing", () => {
  it("parses http, https, socks5 and socks5h proxies with defaults and credentials", () => {
    const http = parseProxyUrl("http://user:p%40ss@proxy.example:8080");
    assert.equal(http?.scheme, "http");
    assert.equal(http?.hostname, "proxy.example");
    assert.equal(http?.port, 8080);
    assert.equal(http?.username, "user");
    assert.equal(http?.password, "p@ss");
    assert.equal(http?.label, "proxy.example:8080");

    assert.equal(parseProxyUrl("https://proxy.example")?.port, 443);
    assert.equal(parseProxyUrl("http://proxy.example")?.port, 80);
    assert.equal(parseProxyUrl("socks5://proxy.example")?.port, 1080);
    assert.equal(parseProxyUrl("socks5h://proxy.example:9050")?.port, 9050);
  });

  it("returns undefined for direct entries and rejects invalid or unsupported proxies", () => {
    assert.equal(parseProxyUrl(""), undefined);
    assert.equal(parseProxyUrl("direct"), undefined);
    assert.throws(() => parseProxyUrl("ftp://proxy.example:21"), /unsupported proxy scheme/i);
    assert.throws(() => parseProxyUrl("not a url"), /invalid proxy URL/i);
    assert.throws(() => parseProxyUrl("http://"), /invalid proxy URL/i);
    assert.throws(
      () => parseProxyUrl("http://user:supersecret@proxy.example:bad"),
      (error: unknown) =>
        error instanceof Error &&
        /invalid proxy URL/i.test(error.message) &&
        !error.message.includes("supersecret"),
    );
  });
});

describe("proxy file and pool", () => {
  it("reads proxy entries from files while ignoring comments and blank lines", () => {
    const dir = mkdtempSync(join(tmpdir(), "o2a-proxyfile-"));
    try {
      const file = join(dir, "proxies.txt");
      writeFileSync(
        file,
        "# rotating proxies\n\nhttp://p1.example:8080\n socks5h://u:p@p2.example:1080 \n",
        "utf8",
      );
      assert.deepEqual(readProxyFile(file), [
        "http://p1.example:8080",
        "socks5h://u:p@p2.example:1080",
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("merges inline proxies with proxy file entries and fails on an unreadable file", () => {
    const dir = mkdtempSync(join(tmpdir(), "o2a-proxyfile-"));
    try {
      const file = join(dir, "proxies.txt");
      writeFileSync(file, "http://p2.example:8080\n", "utf8");
      assert.deepEqual(
        proxyEntriesFromConfig(["http://p1.example:8080"], file),
        ["http://p1.example:8080", "http://p2.example:8080"],
      );
      assert.deepEqual(proxyEntriesFromConfig(["direct"], ""), ["direct"]);
      assert.throws(
        () => proxyEntriesFromConfig([], join(dir, "missing.txt")),
        /ENOENT/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rotates proxies round-robin and supports explicit direct entries", () => {
    const pool = new ProxyPool([
      "http://p1.example:8080",
      "direct",
      "socks5h://p2.example:1080",
    ]);
    const labels = [pool.next(), pool.next(), pool.next(), pool.next()].map(
      (target) => target?.label,
    );
    assert.deepEqual(labels, [
      "p1.example:8080",
      "direct",
      "p2.example:1080",
      "p1.example:8080",
    ]);
    assert.equal(pool.allowsDirect(), true);
    assert.equal(pool.size, 2);
  });

  it("treats an empty pool as direct-only and proxy-only pools as fail-closed", () => {
    const empty = new ProxyPool([]);
    assert.equal(empty.next(), undefined);
    assert.equal(empty.allowsDirect(), true);

    const proxiesOnly = new ProxyPool(["http://p1.example:8080"]);
    assert.equal(proxiesOnly.allowsDirect(), false);
    assert.equal(proxiesOnly.size, 1);

    assert.throws(() => new ProxyPool(["ftp://bad.example"]), /unsupported proxy scheme/i);
  });
});
