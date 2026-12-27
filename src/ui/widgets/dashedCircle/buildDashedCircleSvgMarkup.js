// A circle of whole dashes, all alike. A dashed CSS border would leave an odd
// gap where it closes. Its size and color come from CSS (stroke).
//   diameter, lineWidth: in the same unit, pixels at normal size

const DASH_SHARE = 0.57

export function buildDashedCircleSvgMarkup({ diameter, lineWidth, dashCount }) {
  const center = diameter / 2
  return '<svg viewBox="0 0 ' + diameter + ' ' + diameter + '" aria-hidden="true">'
    + '<circle cx="' + center + '" cy="' + center + '" r="' + (diameter - lineWidth) / 2 + '" fill="none" stroke-width="' + lineWidth + '"'
    + ' pathLength="' + dashCount + '" stroke-dasharray="' + DASH_SHARE + ' ' + (1 - DASH_SHARE) + '" stroke-dashoffset="' + DASH_SHARE / 2 + '"'
    + ' transform="rotate(-90 ' + center + ' ' + center + ')"/></svg>'
}
