// Every text of the install page. In steps, {share} and the like is a drawing of the
// button that is named after it (renderInstallScreen.js).
// Steps from the makers of the browsers, December 2026:
//   Safari  https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios
//   Chrome  https://support.google.com/chrome/answer/9658361

const ADD_ON_APPLE_DEVICE_STEPS = [
  'Leave "Open as Web App" on, if you see it.',
  'Tap "Add". Then open Body Tracker from your Home Screen.'
]

export const installPageTexts = {
  title: 'Install Body Tracker',
  stepsHeading: 'How to install it',
  untriedNote: 'This should work on your device, but we haven\'t tried it yet.',
  stepsByName: {
    iphoneSafari: {
      steps: [
        'Tap {share} Share. If you don\'t see it, tap {more} More first.',
        'Scroll down and tap "Add to Home Screen". If it isn\'t there, tap "Edit Actions" at the bottom and add it.',
        ...ADD_ON_APPLE_DEVICE_STEPS
      ],
      hint: 'Can\'t find it? Maybe this page opened inside another app. Open it in Safari.'
    },
    iphoneChrome: {
      steps: ['Tap {share} Share, beside the address.', 'Scroll down and tap "Add to Home Screen".', ...ADD_ON_APPLE_DEVICE_STEPS],
      hint: 'Can\'t find it? Open this page in Safari.'
    },
    iphoneOther: {
      steps: ['Tap {share} Share. It is beside the address or in the menu.', 'Scroll down and tap "Add to Home Screen".', ...ADD_ON_APPLE_DEVICE_STEPS],
      hint: 'Can\'t find it? Open this page in Safari.'
    },
    androidChrome: {
      steps: [
        'Tap {menu} More, beside the address.',
        'Tap "Install and create shortcut" or "Add to Home screen".',
        'Tap "Install", and follow the steps on the screen.',
        'Open Body Tracker from your Home screen or your apps.'
      ],
      hint: 'Can\'t find it? Maybe this page opened inside another app. Open it in Chrome.'
    },
    computerChrome: {
      steps: [
        'Click {install} Install, at the right end of the address bar. If it isn\'t there, click {menu} More, then "Cast, save, and share", then "Install page as app".',
        'Click "Install".',
        'Body Tracker opens in its own window. Next time, open it from your apps.'
      ]
    }
  },
  installButton: 'Install App',
  installButtonHint: 'Or install it with this button:',
  alreadyInstalled: 'Already installed? Open Body Tracker from your Home Screen or your apps. If its icon brings you to this page, remove it and install the app again.',
  installedTitle: 'Body Tracker is installed.',
  installedNote: 'Open it from your Home screen or your apps. You can close this page.',

  messagesByName: {
    insideAnotherApp: {
      title: (browserToUse) => 'Open this address in ' + browserToUse,
      text: (browserToUse) => 'Copy the address and open it in ' + browserToUse + '. The steps to install Body Tracker are there.'
    },
    needsChrome: {
      title: () => 'Open this address in Chrome',
      text: () => 'Body Tracker is installed with Chrome. On an iPhone or iPad, any browser will do. Copy the address and open it in Chrome.'
    }
  },
  copyButton: 'Copy address',
  copied: 'Copied.',
  copyFailed: 'Copying didn\'t work. Press and hold the address above to copy it.',

  iphoneIsTooOldTitle: 'Your iPhone needs an update first.',
  ipadIsTooOldTitle: 'Your iPad needs an update first.',
  appleDeviceIsTooOld: 'Body Tracker needs version 17.2 or later. To update, open Settings, then General, then Software Update.',
  browserIsTooOldTitle: 'This browser is too old for Body Tracker.',
  browserIsTooOld: 'Update it, then open this page again.',
  loadingFailedTitle: 'Body Tracker could not be loaded.',
  loadingFailed: 'Check your internet connection.',
  tryAgainButton: 'Try again'
}
