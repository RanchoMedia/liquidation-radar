import { afterEach, describe, expect, it, vi } from "vitest";

import { createId } from "@/lib/id";
import { readStorage, writeStorage } from "@/lib/storage";

afterEach(() => vi.restoreAllMocks());

describe("browser safety helpers", () => {
  it("storage helpers never throw when the browser blocks storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(readStorage("k")).toBeNull();
    expect(writeStorage("k", "v")).toBe(false);
  });

  it("createId works without crypto.randomUUID", () => {
    vi.stubGlobal("crypto", {});
    const a = createId();
    const b = createId();
    expect(a).not.toBe("");
    expect(a).not.toBe(b);
    vi.unstubAllGlobals();
  });
});
