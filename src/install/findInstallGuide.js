// Which steps or which message someone gets on the install page. Needed (user,
// 2026-12-31): the installed app on iPhones and iPads, from any browser there, and
// the one installed with Chrome everywhere else. iPad and Mac were not tried.
//   browserFacts: { userAgent, maxTouchPoints, brandNames: from userAgentData }
// Returns { stepsName or messageName and browserToUse (see installPageTexts.js),
//           isUntried }.

// Browsers inside other apps. They can't install anything.
const APP_BROWSER_PATTERN = /; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|Pinterest|LinkedInApp|GSA\//
const OTHER_CHROMIUM_PATTERN = /Edg|OPR|OPT|Samsung|Vivaldi|YaBrowser|UCBrowser|MiuiBrowser|HuaweiBrowser|DuckDuckGo|Ddg|Brave|Opera|Firefox/
const OTHER_IPHONE_BROWSER_PATTERN = /FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|Ddg\/|YaBrowser|Brave/

function findGuideOnAppleDevice(userAgent, isIphone) {
  const isInsideAnotherApp = APP_BROWSER_PATTERN.test(userAgent) || !/Safari\//.test(userAgent)
  if (isInsideAnotherApp) return { messageName: 'insideAnotherApp', browserToUse: 'Safari' }
  if (/CriOS/.test(userAgent)) return { stepsName: 'iphoneChrome', isUntried: !isIphone }
  if (OTHER_IPHONE_BROWSER_PATTERN.test(userAgent)) return { stepsName: 'iphoneOther', isUntried: !isIphone }
  return { stepsName: 'iphoneSafari', isUntried: !isIphone }
}

export function findInstallGuide({ userAgent, maxTouchPoints, brandNames }) {
  const complete = (guide) => Object.assign({ isUntried: false }, guide)
  const isIphone = /iPhone|iPod/.test(userAgent)
  // iPads present themselves as Macs, but no Mac has a touch screen.
  const isIpad = /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  if (isIphone || isIpad) return complete(findGuideOnAppleDevice(userAgent, isIphone))

  const isAndroid = /Android/.test(userAgent)
  if (isAndroid && APP_BROWSER_PATTERN.test(userAgent)) return complete({ messageName: 'insideAnotherApp', browserToUse: 'Chrome' })
  const isChrome = /Chrome\//.test(userAgent) && !OTHER_CHROMIUM_PATTERN.test(userAgent + ' ' + brandNames.join(' '))
  if (!isChrome) return complete({ messageName: 'needsChrome', browserToUse: 'Chrome' })
  if (isAndroid) return complete({ stepsName: 'androidChrome' })
  return complete({ stepsName: 'computerChrome', isUntried: !/Windows|Linux/.test(userAgent) })
}
