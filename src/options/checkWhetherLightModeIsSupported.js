// Older browsers do not know light-dark(). There the app stays dark.

export function checkWhetherLightModeIsSupported() {
  return Boolean(globalThis.CSS && globalThis.CSS.supports && globalThis.CSS.supports('color', 'light-dark(#000, #fff)'))
}
