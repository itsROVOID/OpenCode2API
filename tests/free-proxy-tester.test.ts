import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  testFreeProxyCandidates,
  type FreeProxyProbe,
} from "../src/proxy/free-proxy-tester.js";

const CANDIDATES = [
  "http://p1.example:8080",
  "socks5://p2.example:1080",
  "https://p3.example:443",
];

describe("free proxy candidate tester", () => {
  it("keeps only candidates whose tunnel and TLS probe succeeds", async () => {
    const seen: string[] = [];
    const probe: FreeProxyProbe = async (target) => {
      seen.push(`${target.scheme}://${target.hostname}:${target.port}`);
      if (target.hostname === "p2.example") {
        throw new Error("tunnel refused");
      }
    };
    const result = await testFreeProxyCandidates(CANDIDATES, {
      probe,
      timeoutMs: 1000,
      concurrency: 3,
      maxActive: 10,
    });
    assert.equal(result.tested, 3);
    assert.equal(result.failed, 1);
    assert.deepEqual(
      result.working.map((target) => target.label).sort(),
      ["p1.example:8080", "p3.example:443"],
    );
    assert.deepEqual(seen.sort(), [
      "http://p1.example:8080",
      "https://p3.example:443",
      "socks5://p2.example:1080",
    ]);
  });

  it("never runs more probes at once than the configured concurrency", async () => {
    let active = 0;
    let peak = 0;
    const probe: FreeProxyProbe = async () => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
    };
    const candidates = Array.from(
      { length: 12 },
      (_, index) => `http://p${index}.example:8080`,
    );
    await testFreeProxyCandidates(candidates, {
      probe,
      timeoutMs: 1000,
      concurrency: 3,
      maxActive: 12,
    });
    assert.ok(peak <= 3, `peak concurrency was ${peak}`);
  });

  it("stops launching new probes once enough proxies are working", async () => {
    let calls = 0;
    const probe: FreeProxyProbe = async () => {
      calls += 1;
    };
    const candidates = Array.from(
      { length: 20 },
      (_, index) => `http://p${index}.example:8080`,
    );
    const result = await testFreeProxyCandidates(candidates, {
      probe,
      timeoutMs: 1000,
      concurrency: 2,
      maxActive: 4,
    });
    assert.equal(result.working.length, 4);
    assert.ok(calls <= 6, `launched ${calls} probes for a max of 4 working`);
  });

  it("times out and aborts a hung probe without leaking a timer", async () => {
    const signals: AbortSignal[] = [];
    const probe: FreeProxyProbe = (_target, signal) => {
      signals.push(signal);
      return new Promise<void>(() => undefined);
    };
    const started = Date.now();
    const result = await testFreeProxyCandidates(["http://slow.example:8080"], {
      probe,
      timeoutMs: 20,
      concurrency: 1,
      maxActive: 1,
    });
    assert.equal(result.working.length, 0);
    assert.equal(result.failed, 1);
    assert.ok(Date.now() - started < 2000);
    assert.equal(signals[0]?.aborted, true);
  });

  it("skips unparsable candidates without probing them", async () => {
    let calls = 0;
    const probe: FreeProxyProbe = async () => {
      calls += 1;
    };
    const result = await testFreeProxyCandidates(
      ["not a url", "ftp://p.example:21", "http://ok.example:8080"],
      { probe, timeoutMs: 1000, concurrency: 2, maxActive: 5 },
    );
    assert.equal(calls, 1);
    assert.equal(result.tested, 1);
    assert.equal(result.working.length, 1);
  });

  it("trims the working set to maxActive even when probes finish together", async () => {
    const probe: FreeProxyProbe = async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    };
    const candidates = Array.from(
      { length: 10 },
      (_, index) => `http://p${index}.example:8080`,
    );
    const result = await testFreeProxyCandidates(candidates, {
      probe,
      timeoutMs: 1000,
      concurrency: 10,
      maxActive: 3,
    });
    assert.equal(result.working.length, 3);
  });
});
