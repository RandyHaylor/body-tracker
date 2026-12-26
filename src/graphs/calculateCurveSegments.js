// A curve through all points, as in version 1 (Chart.js, "Curvature"): the
// closer two points are, the less the curve swings between them. Control points
// stay between the top and the bottom of the plot. curveStrength 0: straight.
//   points: [{ pointX, pointY }]
// Returns one segment for each point after the first: [{ firstControlX,
//   firstControlY, secondControlX, secondControlY, endX, endY }]

export function calculateCurveSegments(points, curveStrength, { top, bottom }) {
  const keepInside = (positionY) => Math.min(Math.max(positionY, top), bottom)
  const controlPoints = points.map((onePoint, pointIndex) => {
    const formerPoint = points[pointIndex - 1] || onePoint
    const nextPoint = points[pointIndex + 1] || onePoint
    const formerDistance = Math.hypot(onePoint.pointX - formerPoint.pointX, onePoint.pointY - formerPoint.pointY)
    const nextDistance = Math.hypot(nextPoint.pointX - onePoint.pointX, nextPoint.pointY - onePoint.pointY)
    const wholeDistance = formerDistance + nextDistance || 1
    const formerShare = curveStrength * formerDistance / wholeDistance
    const nextShare = curveStrength * nextDistance / wholeDistance
    return {
      beforeX: onePoint.pointX - formerShare * (nextPoint.pointX - formerPoint.pointX),
      beforeY: keepInside(onePoint.pointY - formerShare * (nextPoint.pointY - formerPoint.pointY)),
      afterX: onePoint.pointX + nextShare * (nextPoint.pointX - formerPoint.pointX),
      afterY: keepInside(onePoint.pointY + nextShare * (nextPoint.pointY - formerPoint.pointY))
    }
  })
  return points.slice(1).map((onePoint, formerIndex) => ({
    firstControlX: controlPoints[formerIndex].afterX,
    firstControlY: controlPoints[formerIndex].afterY,
    secondControlX: controlPoints[formerIndex + 1].beforeX,
    secondControlY: controlPoints[formerIndex + 1].beforeY,
    endX: onePoint.pointX,
    endY: onePoint.pointY
  }))
}
