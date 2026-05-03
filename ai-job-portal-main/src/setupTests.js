import { TextDecoder, TextEncoder } from "util";

global.IS_REACT_ACT_ENVIRONMENT = true;

if (!global.TextEncoder) {
  global.TextEncoder = TextEncoder;
}

if (!global.TextDecoder) {
  global.TextDecoder = TextDecoder;
}

if (!global.ResizeObserver) {
  global.ResizeObserver = class ResizeObserver {
    observe() {}

    unobserve() {}

    disconnect() {}
  };
}

Object.defineProperty(HTMLElement.prototype, "clientWidth", {
  configurable: true,
  get() {
    return 1200;
  },
});

Object.defineProperty(HTMLElement.prototype, "clientHeight", {
  configurable: true,
  get() {
    return 720;
  },
});

const originalConsoleWarn = console.warn;

beforeAll(() => {
  jest.spyOn(console, "warn").mockImplementation((message, ...args) => {
    if (
      typeof message === "string" &&
      message.includes("The width(0) and height(0) of chart should be greater than 0")
    ) {
      return;
    }

    originalConsoleWarn(message, ...args);
  });
});

afterAll(() => {
  console.warn.mockRestore();
});
