# The log

What the app did, step by step, and what went wrong: for testing on phones, where
there are no developer tools. It opens with "Log" in the debug bar at the
top, which App settings can show (off at first). The log is written either way.

**Only what is known to be harmless gets in.** The log opens without the passcode.

- **Steps:** `logStep('Uploading the backup', { 'size in KB': 12 })`. The text is
  written out in the code, never put together from data. Facts are numbers, yes or
  no, or words listed in `logWords.json`. Anything else becomes "(left out)".
- **Problems:** `logProblem('The upload failed', error)`. Written are the kind of
  error and its place in the code, never its text.
- **Never:** passcodes, passwords, typed text, names or values of topics, symptoms or
  cycles, dates of periods, tokens, account names, file names.
- **No `console` in the app's code.** These two functions write there too.
  `tests/logging/onlyHarmlessTextsInTheLog.test.js` checks that, and that the texts
  are fixed.

**Only in memory:** the latest 1000 lines, gone when the app is closed. Deleting all
data empties it. While the app is locked or logged out, it shows only the lines
written since then.
