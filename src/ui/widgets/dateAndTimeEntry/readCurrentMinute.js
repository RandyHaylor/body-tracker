// Now, without the seconds, like a time that was typed.

export function readCurrentMinute() {
  const currentTime = new Date()
  currentTime.setSeconds(0, 0)
  return currentTime.toISOString()
}
