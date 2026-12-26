// Returns true when the element's content height exceeds its visible client
// height — i.e., a vertical scrollbar is functionally needed.

export function checkWhetherElementHasOverflowAndNeedsScrollbar(targetElement) {
  return targetElement.scrollHeight > targetElement.clientHeight;
}
