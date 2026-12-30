import '@testing-library/jest-dom/vitest';

// jsdom has no ResizeObserver, which the dropdowns use to position themselves
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
