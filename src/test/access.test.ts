import { describe, expect, it } from "vitest";
import { addMonths, computeAccess } from "@/lib/access";

const t = "2026-12-01";
describe("computeAccess", () => {
  it("master always has access", () =>
    expect(computeAccess({ isMaster: true, status: "pending", expiresAt: null }, t)).toBe("master"));
  it("new user waits for approval", () =>
    expect(computeAccess({ isMaster: false, status: "pending", expiresAt: "2027-01-01" }, t)).toBe("pending"));
  it("blocked user has no access", () =>
    expect(computeAccess({ isMaster: false, status: "blocked", expiresAt: "2027-01-01" }, t)).toBe("blocked"));
  it("approved user past due date is expired", () =>
    expect(computeAccess({ isMaster: false, status: "approved", expiresAt: "2026-11-30" }, t)).toBe("expired"));
  it("due date itself is still valid", () =>
    expect(computeAccess({ isMaster: false, status: "approved", expiresAt: t }, t)).toBe("active"));
  it("approved without due date is expired", () =>
    expect(computeAccess({ isMaster: false, status: "approved", expiresAt: null }, t)).toBe("expired"));
  it("adds months", () => expect(addMonths("2026-12-01", 1)).toBe("2027-01-01"));
});
