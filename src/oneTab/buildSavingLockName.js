// Each tab in use has a saving lock of its own. With one for all tabs, a tab that
// is asleep could still be given it and would block the others.

export function buildSavingLockName(token) {
  return 'body-tracker saving ' + token
}
