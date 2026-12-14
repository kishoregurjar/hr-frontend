const MEDIAPIPE_NOISE_PATTERNS = [
  "Created TensorFlow Lite",
  "XNNPACK delegate",
  "INFO: Created",
  "GL_INVALID_ENUM",
];

let activeRefCount = 0;
let originalConsoleError = null;

function isMediaPipeNoise(args) {
  const firstArg = args?.[0] ? String(args[0]) : "";
  return MEDIAPIPE_NOISE_PATTERNS.some((pattern) => firstArg.includes(pattern));
}

/**
 * Reference-counted console.error filter for MediaPipe/TFLite WASM info logs.
 * Prevents Next.js Dev Overlay popups on harmless C++ stderr messages while
 * restoring the original console.error cleanly when all proctoring views unmount.
 */
export function acquireMediaPipeLogFilter() {
  if (typeof window === "undefined") {
    return () => {};
  }

  if (activeRefCount === 0) {
    originalConsoleError = console.error;
    console.error = function (...args) {
      if (isMediaPipeNoise(args)) {
        return;
      }
      return originalConsoleError.apply(console, args);
    };
  }

  activeRefCount += 1;
  let released = false;

  return () => {
    if (released) return;
    released = true;
    activeRefCount = Math.max(0, activeRefCount - 1);
    if (activeRefCount === 0 && originalConsoleError) {
      console.error = originalConsoleError;
      originalConsoleError = null;
    }
  };
}
