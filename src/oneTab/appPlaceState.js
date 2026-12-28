// Only one tab of the app is used at a time (user, 2026-12-27). Each tab reads the
// stored data once, so a second one would overwrite what the first one saved.
// Three things make sure of it:
//   - The place: a lock of the browser that the tab in use holds while it is open
//     (claimAppPlace.js).
//   - The saving lock, held during every save (runUserDataStorageTaskExclusively.js).
//     A tab that takes the place first waits for it.
//   - The token: names the tab in use, in the stored data. Code of a tab that lost
//     its lock runs on, maybe much later if the tab was asleep. So every write
//     compares its token with the stored one (changeValuesInOneTransaction.js).
//
//   token:            this tab's; undefined until it gets the place
//   onPlaceLost():    called when another tab took the place; maybe more than once
//   changeWasRefused: a change of the user's data came too late to be stored

export const appPlaceState = { token: undefined, onPlaceLost: null, changeWasRefused: false }
