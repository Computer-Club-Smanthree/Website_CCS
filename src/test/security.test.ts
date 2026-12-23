import { afterEach, describe, expect, it } from "vitest";

import { getEnv } from "@/server/env";
import { getClientIp } from "@/server/security";

describe("getClientIp", () => {
  const origTrustProxy = process.env.CCS_TRUST_PROXY;

  afterEach(() => {
    if (origTrustProxy === undefined) {
      delete process.env.CCS_TRUST_PROXY;
    } else {
      process.env.CCS_TRUST_PROXY = origTrustProxy;
    }
  });

  it("returns valid X-Real-IP when CCS_TRUST_PROXY is true", () => {
    process.env.CCS_TRUST_PROXY = "true";
    const req = new Request("http://localhost/api/auth/login", {
      headers: { "x-real-ip": "198.51.100.42" },
    });
    expect(getClientIp(req)).toBe("198.51.100.42");
  });

  it("prefers X-Real-IP over X-Forwarded-For when both are present and different", () => {
    process.env.CCS_TRUST_PROXY = "true";
    const req = new Request("http://localhost/api/auth/login", {
      headers: {
        "x-real-ip": "198.51.100.42",
        "x-forwarded-for": "203.0.113.5, 10.0.0.1",
      },
    });
    expect(getClientIp(req)).toBe("198.51.100.42");
  });

  it("returns proxy-unknown when X-Real-IP is invalid", () => {
    process.env.CCS_TRUST_PROXY = "true";
    const req = new Request("http://localhost/api/auth/login", {
      headers: {
        "x-real-ip": "spoofed-value",
        "x-forwarded-for": "203.0.113.5",
      },
    });
    expect(getClientIp(req)).toBe("proxy-unknown");
  });

  it("returns proxy-unknown when X-Real-IP is missing", () => {
    process.env.CCS_TRUST_PROXY = "true";
    const req = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "203.0.113.5" },
    });
    expect(getClientIp(req)).toBe("proxy-unknown");
  });

  it("ignores spoofed X-Forwarded-For and X-Real-IP when CCS_TRUST_PROXY is false", () => {
    process.env.CCS_TRUST_PROXY = "false";
    const req = new Request("http://localhost/api/auth/login", {
      headers: {
        "x-forwarded-for": "203.0.113.10",
        "x-real-ip": "198.51.100.20",
      },
    });
    expect(getClientIp(req)).toBe("direct-untrusted");
  });

  it("returns direct-untrusted fallback when CCS_TRUST_PROXY is unset", () => {
    delete process.env.CCS_TRUST_PROXY;
    const req = new Request("http://localhost/api/auth/login");
    expect(getClientIp(req)).toBe("direct-untrusted");
  });
});

describe("getEnv production secret validation", () => {
  const origNodeEnv = process.env.NODE_ENV;
  const origSecret = process.env.CCS_SESSION_SECRET;

  afterEach(() => {
    if (origNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = origNodeEnv;
    }
    if (origSecret === undefined) {
      delete process.env.CCS_SESSION_SECRET;
    } else {
      process.env.CCS_SESSION_SECRET = origSecret;
    }
  });

  it("rejects an empty, short, default, or placeholder secret in production", () => {
    process.env.NODE_ENV = "production";
    for (const secret of [
      "",
      "too-short",
      "dev-insecure-session-secret-change-in-prod",
      "change-me-to-a-long-random-secret-in-production",
      "replace-with-a-random-secret-at-least-32-chars",
    ]) {
      process.env.CCS_SESSION_SECRET = secret;
      expect(() => getEnv()).toThrow(/CCS_SESSION_SECRET/);
    }
  });

  it("accepts a strong random secret in production", () => {
    process.env.NODE_ENV = "production";
    process.env.CCS_SESSION_SECRET = "strong-random-secret-value-1234567890abcdef";
    expect(getEnv().sessionSecret).toBe("strong-random-secret-value-1234567890abcdef");
  });
});
