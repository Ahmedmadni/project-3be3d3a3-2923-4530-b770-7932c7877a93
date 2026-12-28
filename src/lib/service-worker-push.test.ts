import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const worker = readFileSync(
  new URL("../../public/sw.js", import.meta.url),
  "utf8",
);

describe("service worker push privacy", () => {
  it("handles push and notification click events", () => {
    expect(worker).toContain('addEventListener("push"');
    expect(worker).toContain('addEventListener("notificationclick"');
    expect(worker).toContain('openWindow("/journal")');
  });

  it("ignores incoming push payload content and displays a generic reminder", () => {
    expect(worker).toContain("Deliberately ignore push payload content");
    expect(worker).toContain("لديك تذكير صحي مسجل");
    expect(worker).not.toContain("event.data.json");
    expect(worker).not.toContain("medicationName");
    expect(worker).not.toContain("doseText");
  });

  it("continues to keep navigation and health API data out of the cache", () => {
    expect(worker).toContain('request.mode === "navigate"');
    expect(worker).toContain('url.pathname.startsWith("/api/")');
    expect(worker).toContain('url.pathname.includes("supabase")');
  });
});

type WindowMock = {
  navigate?: (path: string) => Promise<WindowMock | null>;
  focus: () => Promise<unknown>;
};

function clickHarness(windows: WindowMock[], openWindow = vi.fn(async () => ({})), listError = false) {
  const handlers = new Map<string, (event: { notification: { close: () => void }; waitUntil: (promise: Promise<unknown>) => void }) => void>();
  const matchAll = vi.fn(async () => {
    if (listError) throw new Error("synthetic window enumeration failure");
    return windows;
  });
  const close = vi.fn();
  runInNewContext(worker, {
    self: {
      addEventListener: (name: string, handler: (event: { notification: { close: () => void }; waitUntil: (promise: Promise<unknown>) => void }) => void) => handlers.set(name, handler),
      clients: { matchAll, openWindow },
    },
  });
  let completion: Promise<unknown> | undefined;
  handlers.get("notificationclick")?.({
    notification: { close },
    waitUntil: (promise) => { completion = promise; },
  });
  return { completion, close, openWindow, matchAll };
}

describe("notification click recovery (synthetic windows only)", () => {
  it("focuses the actual returned journal window, not a stale source window", async () => {
    const destination = { focus: vi.fn(async () => {}) };
    const original = { navigate: vi.fn(async () => destination), focus: vi.fn(async () => {}) };
    const event = clickHarness([original]);
    await event.completion;
    expect(event.close).toHaveBeenCalledOnce();
    expect(original.navigate).toHaveBeenCalledWith("/journal");
    expect(destination.focus).toHaveBeenCalledOnce();
    expect(original.focus).not.toHaveBeenCalled();
    expect(event.openWindow).not.toHaveBeenCalled();
  });
  it("tries a second live app window after the first rejects navigation", async () => {
    const first = { navigate: vi.fn(async () => { throw new Error("window closed"); }), focus: vi.fn(async () => {}) };
    const destination = { focus: vi.fn(async () => {}) };
    const second = { navigate: vi.fn(async () => destination), focus: vi.fn(async () => {}) };
    const event = clickHarness([first, second]);
    await expect(event.completion).resolves.toBeUndefined();
    expect(second.navigate).toHaveBeenCalledWith("/journal");
    expect(destination.focus).toHaveBeenCalledOnce();
    expect(event.openWindow).not.toHaveBeenCalled();
  });
  it("opens the journal when navigation rejects or yields null", async () => {
    const first = { navigate: vi.fn(async () => { throw new Error("window closed"); }), focus: vi.fn(async () => {}) };
    for (const windows of [[first], [{ navigate: vi.fn(async () => null), focus: vi.fn(async () => {}) }]]) {
      const event = clickHarness(windows);
      await expect(event.completion).resolves.toBeUndefined();
      expect(event.openWindow).toHaveBeenCalledExactlyOnceWith("/journal");
    }
  });
  it("opens the journal when existing windows cannot be enumerated", async () => {
    const event = clickHarness([], undefined, true);
    await expect(event.completion).resolves.toBeUndefined();
    expect(event.openWindow).toHaveBeenCalledExactlyOnceWith("/journal");
  });
  it("falls back to focusing an existing app window if a new window is blocked", async () => {
    const fallback = { navigate: vi.fn(async () => null), focus: vi.fn(async () => {}) };
    const open = vi.fn(async () => { throw new Error("window creation blocked"); });
    const event = clickHarness([fallback], open);
    await expect(event.completion).resolves.toBeUndefined();
    expect(open).toHaveBeenCalledExactlyOnceWith("/journal");
    expect(fallback.focus).toHaveBeenCalledOnce();
  });
});
