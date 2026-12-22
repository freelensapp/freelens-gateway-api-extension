import { describe, expect, test } from "vitest";
import {
  formatCondition,
  formatFraction,
  formatSelector,
  formatValueMatch,
  getSessionCookie,
  getSessionName,
  getSessionPersistenceType,
} from "./types";

describe("formatCondition", () => {
  test("shows the type and the status", () => {
    expect(formatCondition({ type: "Accepted", status: "True" })).toBe("Accepted: True");
  });

  test("adds the reason when there is one", () => {
    expect(formatCondition({ type: "Accepted", status: "False", reason: "Invalid" })).toBe("Accepted: False (Invalid)");
  });
});

describe("formatValueMatch", () => {
  test("shows the name, the value and the type", () => {
    expect(formatValueMatch({ type: "RegularExpression", name: "x-version", value: "v[0-9]+" })).toBe(
      "x-version=v[0-9]+ (RegularExpression)",
    );
  });

  test("takes Exact when the type is not set", () => {
    expect(formatValueMatch({ name: "x-env", value: "canary" })).toBe("x-env=canary (Exact)");
  });
});

describe("formatFraction", () => {
  test("shows a fraction of a hundred, the default denominator, as a percentage", () => {
    expect(formatFraction({ numerator: 5 })).toBe("5%");
    expect(formatFraction({ numerator: 0, denominator: 100 })).toBe("0%");
    expect(formatFraction({ numerator: 100, denominator: 100 })).toBe("100%");
  });

  test("adds the fraction of any other denominator", () => {
    expect(formatFraction({ numerator: 1, denominator: 1000 })).toBe("0.1% (1/1000)");
    expect(formatFraction({ numerator: 1, denominator: 3 })).toBe("33.3333% (1/3)");
  });

  test("does not round a small fraction to zero", () => {
    expect(formatFraction({ numerator: 1, denominator: 2_000_000_000 })).toBe("0.00000005% (1/2000000000)");
  });
});

describe("formatSelector", () => {
  test("shows every label", () => {
    expect(formatSelector({ matchLabels: { app: "web", tier: "backend" } })).toBe("app=web, tier=backend");
  });

  test("shows a dash without labels", () => {
    expect(formatSelector({ matchLabels: {} })).toBe("-");
    expect(formatSelector({})).toBe("-");
    expect(formatSelector(undefined)).toBe("-");
  });
});

describe("the session persistence", () => {
  const cookie = { name: "session", path: "/app", lifetimeType: "Permanent" } as const;
  const cookieConfig = { lifetimeType: "Permanent" } as const;

  test("has the cookie of v1.7, with its name", () => {
    expect(getSessionCookie({ type: "Cookie", cookie })).toEqual(cookie);
    expect(getSessionName({ type: "Cookie", cookie })).toBe("session");
    expect(getSessionName({ type: "Cookie", cookie: {} })).toBeUndefined();
  });

  test("has the header name of v1.7", () => {
    expect(getSessionCookie({ type: "Header", header: { name: "X-Session" } })).toBeUndefined();
    expect(getSessionName({ type: "Header", header: { name: "X-Session" } })).toBe("X-Session");
  });

  test("has the cookie and the session name of v1.6, which are set apart", () => {
    expect(getSessionCookie({ cookieConfig })).toEqual(cookieConfig);
    expect(getSessionName({ cookieConfig })).toBeUndefined();
    expect(getSessionCookie({ sessionName: "session" })).toBeUndefined();
    expect(getSessionName({ sessionName: "session" })).toBe("session");
  });

  test("has no cookie and no name when none is set", () => {
    expect(getSessionCookie({})).toBeUndefined();
    expect(getSessionName({})).toBeUndefined();
  });

  test("is of the type Cookie unless it says otherwise", () => {
    expect(getSessionPersistenceType({})).toBe("Cookie");
    expect(getSessionPersistenceType({ type: "Header" })).toBe("Header");
  });
});
