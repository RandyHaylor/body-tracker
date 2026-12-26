// Clears any inline scrollbarColor override the element may have, letting the
// CSS variable-based scrollbar styling apply. Used when a hidden scrollbar
// becomes needed (e.g., on hover or scroll).

export function restoreDefaultScrollbarStylingOnElement(targetElement) {
  targetElement.style.scrollbarColor = '';
}
