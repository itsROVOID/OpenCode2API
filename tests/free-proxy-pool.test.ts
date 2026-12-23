import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ProxyPool,
  parseProxyUrl,
  type ProxyTarget,
} from "../src/proxy/proxy-pool.js";

function target(raw: string): ProxyTarget {
  const parsed = parseProxyUrl(raw);
  assert.ok(parsed !== undefined, `expected ${raw} to parse`);
  return parsed;
}

describe("dynamic proxy pool", () => {
  it("rotates static and dynamic targets together", () => {
    const pool = new ProxyPool(["http://static.example:8080"]);
    pool.setDynamicTargets([
      target("socks5://free1.example:1080"),
      target("http://free2.example:8080"),
    ]);
    assert.equal(pool.size, 3);
    assert.deepEqual(
      [pool.next(), pool.next(), pool.next(), pool.next()].map(
        (route) => route?.label,
      ),
      [
        "static.example:8080",
        "free1.example:1080",
        "free2.example:8080",
        "static.example:8080",
      ],
    );
  });

  it("atomically replaces and clears dynamic targets", () => {
    const pool = new ProxyPool([]);
    pool.setDynamicTargets([target("http://a.example:8080")]);
    assert.equal(pool.size, 1);
    assert.equal(pool.allowsDirect(), false);
    assert.equal(pool.next()?.label, "a.example:8080");

    pool.setDynamicTargets([target("http://b.example:8080")]);
    assert.equal(pool.size, 1);
    assert.equal(pool.next()?.label, "b.example:8080");

    pool.setDynamicTargets([]);
    assert.equal(pool.size, 0);
    assert.equal(pool.allowsDirect(), true);
    assert.equal(pool.next(), undefined);
  });

  it("fails closed when proxy egress is required and no route exists", () => {
    const empty = new ProxyPool([], { requireProxy: true });
    assert.equal(empty.allowsDirect(), false);
    assert.equal(empty.next(), undefined);
    assert.match(empty.unavailableReason() ?? "", /no working proxy/i);

    const directOnly = new ProxyPool(["direct"], { requireProxy: true });
    assert.equal(directOnly.allowsDirect(), false);
    assert.equal(directOnly.size, 0);
    assert.equal(directOnly.next(), undefined);
    assert.match(directOnly.unavailableReason() ?? "", /no working proxy/i);
  });

  it("uses static proxies while free proxies are enabled and clears the error", () => {
    const pool = new ProxyPool(["direct", "http://static.example:8080"], {
      requireProxy: true,
    });
    assert.equal(pool.allowsDirect(), false);
    assert.equal(pool.size, 1);
    assert.equal(pool.unavailableReason(), undefined);
    assert.equal(pool.next()?.label, "static.example:8080");
  });

  it("clears the fail-closed error once a dynamic target is available", () => {
    const pool = new ProxyPool([], { requireProxy: true });
    assert.match(pool.unavailableReason() ?? "", /no working proxy/i);
    pool.setDynamicTargets([target("http://free.example:8080")]);
    assert.equal(pool.unavailableReason(), undefined);
    assert.equal(pool.next()?.label, "free.example:8080");
  });
});
