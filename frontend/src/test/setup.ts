import { enableAutoUnmount } from "@vue/test-utils";
import { toast } from "vue-sonner";
import { afterEach, beforeEach, vi } from "vitest";

// Parts of a browser that jsdom leaves out and the component libraries use.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
window.scrollTo = () => {};
Element.prototype.hasPointerCapture ??= () => false;
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof window.matchMedia;

// Charts need a size to draw in, and measure text without a canvas if there's none.
Object.defineProperty(Element.prototype, "clientWidth", { get: () => 600 });
Object.defineProperty(Element.prototype, "clientHeight", { get: () => 200 });
HTMLCanvasElement.prototype.getContext = () => null;

beforeEach(() => {
  localStorage.clear();
  // A warning from Vue is a mistake in the app.
  vi.spyOn(console, "warn").mockImplementation((...args) => {
    throw new Error(`Unexpected warning: ${args.join(" ")}`);
  });
});

afterEach(() => {
  toast.dismiss();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

// Runs before the clean-up above, because the last one added goes first.
enableAutoUnmount(afterEach);
