// Mirrors v1 src/composables/makeUnneededScrollbarInvisible.ts.
// If the element has no overflow: keep the scrollbar permanently transparent.
// If the element has overflow: keep the scrollbar transparent by default but
// reveal it on mouseenter and on scroll, hide it again on mouseleave.
// Re-evaluates on window resize. Returns a cleanup function that removes all
// listeners.

import { applyTransparentScrollbarStylingToElement } from './applyTransparentScrollbarStylingToElement.js';
import { restoreDefaultScrollbarStylingOnElement } from './restoreDefaultScrollbarStylingOnElement.js';
import { checkWhetherElementHasOverflowAndNeedsScrollbar } from './checkWhetherElementHasOverflowAndNeedsScrollbar.js';

export function installAutoHidingScrollbarBehaviorOnElement(targetElement) {
  function handleMouseEnterShowScrollbarIfOverflowing() {
    if (checkWhetherElementHasOverflowAndNeedsScrollbar(targetElement)) {
      restoreDefaultScrollbarStylingOnElement(targetElement);
    }
  }
  function handleMouseLeaveHideScrollbarIfOverflowing() {
    if (checkWhetherElementHasOverflowAndNeedsScrollbar(targetElement)) {
      applyTransparentScrollbarStylingToElement(targetElement);
    }
  }
  function handleScrollShowScrollbarIfOverflowing() {
    if (checkWhetherElementHasOverflowAndNeedsScrollbar(targetElement)) {
      restoreDefaultScrollbarStylingOnElement(targetElement);
    }
  }

  function reEvaluateOverflowAndAttachOrDetachListeners() {
    targetElement.removeEventListener('mouseenter', handleMouseEnterShowScrollbarIfOverflowing);
    targetElement.removeEventListener('mouseleave', handleMouseLeaveHideScrollbarIfOverflowing);
    targetElement.removeEventListener('scroll', handleScrollShowScrollbarIfOverflowing);
    applyTransparentScrollbarStylingToElement(targetElement);
    if (checkWhetherElementHasOverflowAndNeedsScrollbar(targetElement)) {
      targetElement.addEventListener('mouseenter', handleMouseEnterShowScrollbarIfOverflowing);
      targetElement.addEventListener('mouseleave', handleMouseLeaveHideScrollbarIfOverflowing);
      targetElement.addEventListener('scroll', handleScrollShowScrollbarIfOverflowing);
    }
  }

  reEvaluateOverflowAndAttachOrDetachListeners();
  globalThis.addEventListener('resize', reEvaluateOverflowAndAttachOrDetachListeners);

  return function uninstallAutoHidingScrollbarBehaviorOnElement() {
    targetElement.removeEventListener('mouseenter', handleMouseEnterShowScrollbarIfOverflowing);
    targetElement.removeEventListener('mouseleave', handleMouseLeaveHideScrollbarIfOverflowing);
    targetElement.removeEventListener('scroll', handleScrollShowScrollbarIfOverflowing);
    globalThis.removeEventListener('resize', reEvaluateOverflowAndAttachOrDetachListeners);
  };
}
