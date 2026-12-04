let cachedWebGLSupport = null;

/**
 * Detects whether WebGL is available and permitted in the current browser.
 * Returns false in hardened privacy modes (e.g. Tor/LibreWolf/Mullvad with webgl.disabled)
 * or browsers without GPU/WebGL support so the UI can fall back to 2D safely.
 */
export function isWebGLAvailable() {
  if (cachedWebGLSupport !== null) {
    return cachedWebGLSupport;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    cachedWebGLSupport = Boolean(gl);
  } catch (e) {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}
