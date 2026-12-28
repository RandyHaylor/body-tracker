// An error for the log: what the app's own code for it means, or else its kind, and
// the line of the app where it happened, such as 'TypeError, renderHomeScreen.js
// line 40'. Only one place: the log is read on a phone. Never the error's
// text: a browser may quote the data it was working on, for example
//   Unexpected token 'H', "{"name": Headache"... is not valid JSON

import LOG_WORDS from './logWords.json' with { type: 'json' }

const PLACE_IN_APP_PATTERN = /\/src\/(?:[\w-]+\/)*([\w-]+\.js)(?:\?[^:)\s]*)?:(\d+)/

// Some browsers begin the stack with the text of the error.
function readStackWithoutText({ stack, message }) {
  if (typeof stack !== 'string') return ''
  return message ? stack.replaceAll(String(message), '') : stack
}

export function describeErrorForLog(thrownError) {
  if (!(thrownError instanceof Error) && typeof thrownError?.name !== 'string') return 'unknown problem'
  const kind = LOG_WORDS.errorNames.includes(thrownError.name) ? thrownError.name : 'unknown problem'
  const meaning = Object.hasOwn(LOG_WORDS.errorCodes, thrownError.code) ? LOG_WORDS.errorCodes[thrownError.code] : kind
  const [, fileName, lineNumber] = readStackWithoutText(thrownError).match(PLACE_IN_APP_PATTERN) || []
  return meaning + (fileName ? ', ' + fileName + ' line ' + lineNumber : '')
}
