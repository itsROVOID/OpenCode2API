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

  it("skips quota-burned routes until their cooldown expires", () => {
    const p1 = target("http://p1.example:8080");
    const p2 = target("http://p2.example:8080");
    const p3 = target("http://p3.example:8080");
    const pool = new ProxyPool([], { requireProxy: true });
    pool.setDynamicTargets([p1, p2, p3]);
    const now = 1_000_000;

    pool.markQuotaBurned(p1, 60_000, now);

    assert.equal(pool.next(now)?.label, p2.label);
    assert.equal(pool.next(now)?.label, p3.label);
    assert.equal(pool.next(now)?.label, p2.label);
    assert.equal(pool.usableCount(now), 2);
    assert.equal(pool.earliestCooldownRemainingMs(now), 0);

    pool.markQuotaBurned(p2, 30_000, now);
    pool.markQuotaBurned(p3, 10_000, now);
    assert.equal(pool.usableCount(now), 0);
    assert.equal(pool.earliestCooldownRemainingMs(now), 10_000);
    assert.equal(
      pool.next(now)?.label,
      p3.label,
      "with every route cooling, retry the one closest to recovery",
    );
    assert.equal(pool.usableCount(now + 10_000), 1);
    assert.equal(pool.next(now + 10_000)?.label, p3.label);
    assert.equal(pool.earliestCooldownRemainingMs(now + 10_000), 0);
  });

  it("does not cool a direct route", () => {
    const pool = new ProxyPool(["direct", "http://p1.example:8080"]);
    pool.markQuotaBurned({ direct: true, label: "direct" }, 60_000, 1_000_000);
    assert.equal(pool.next(1_000_000)?.label, "direct");
    assert.equal(pool.next(1_000_000)?.label, "p1.example:8080");
    assert.equal(pool.next(1_000_000)?.label, "direct");
    assert.equal(pool.earliestCooldownRemainingMs(1_000_000), 0);
  });
});
