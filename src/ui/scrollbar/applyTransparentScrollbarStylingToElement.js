// Sets the element's scrollbarColor to render the scrollbar as fully transparent.
// Used by installAutoHidingScrollbarBehaviorOnElement when the element has no
// overflow and so does not need a visible scrollbar.

export function applyTransparentScrollbarStylingToElement(targetElement) {
  targetElement.style.scrollbarColor = 'transparent transparent';
}
