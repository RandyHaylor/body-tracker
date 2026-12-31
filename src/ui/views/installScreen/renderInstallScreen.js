// What a browser tab shows instead of the app: how to install it. Old browsers must be
// able to read this file (see src/install/README.md).
//   pageState: { pageAddress, installGuide: from findInstallGuide,
//                problemName: null | 'browserIsTooOld' | 'iphoneIsTooOld' | 'ipadIsTooOld' | 'loadingFailed',
//                isInstallable, isInstalled }
//   pageCallbacks: { onInstallRequested(), onTryAgainRequested() }

import { installPageTexts } from '../../../install/installPageTexts.js'
import { appendHelpLinks } from '../../widgets/helpLinks/appendHelpLinks.js'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

// The buttons as the browsers draw them, on a 24 x 24 grid.
const ICON_PATHS = {
  share: 'M12 15V3M8 6.5 12 2.5l4 4M8.5 10H6v11h12V10h-2.5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  menu: 'M12 5h.01M12 12h.01M12 19h.01',
  install: 'M20 12v6H4V5h8M9 21h6M17 3v7M14 7.5l3 3 3-3'
}

const PROBLEM_TEXTS = {
  browserIsTooOld: { title: installPageTexts.browserIsTooOldTitle, text: installPageTexts.browserIsTooOld },
  iphoneIsTooOld: { title: installPageTexts.iphoneIsTooOldTitle, text: installPageTexts.appleDeviceIsTooOld },
  ipadIsTooOld: { title: installPageTexts.ipadIsTooOldTitle, text: installPageTexts.appleDeviceIsTooOld },
  loadingFailed: { title: installPageTexts.loadingFailedTitle, text: installPageTexts.loadingFailed }
}

export function renderInstallScreen(rootElement, pageState, pageCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { pageAddress, installGuide, problemName, isInstallable, isInstalled } = pageState

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendIcon(parentElement, iconName) {
    const iconElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'svg')
    iconElement.setAttribute('class', 'bt-install-screen-icon bt-install-screen-icon--' + iconName)
    iconElement.setAttribute('viewBox', '0 0 24 24')
    iconElement.setAttribute('aria-hidden', 'true')
    const pathElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'path')
    pathElement.setAttribute('d', ICON_PATHS[iconName])
    iconElement.appendChild(pathElement)
    parentElement.appendChild(iconElement)
  }

  const formerScreen = rootElement.querySelector('.bt-install-screen')
  const formerScrollTop = formerScreen ? formerScreen.scrollTop : 0
  const screenElement = ownerDocument.createElement('main')
  screenElement.className = 'bt-install-screen'

  function appendCopyButton(parentElement) {
    const copyButton = appendElement(parentElement, 'button', 'bt-install-screen-button bt-install-screen-button--main', installPageTexts.copyButton)
    const copyNote = appendElement(parentElement, 'p', 'bt-install-screen-note', '')
    copyNote.setAttribute('role', 'status')
    copyButton.addEventListener('click', function copyAddress() {
      const { clipboard } = ownerDocument.defaultView.navigator
      const copying = clipboard ? clipboard.writeText(pageAddress) : Promise.reject(new Error('no clipboard'))
      copying.then(() => { copyNote.textContent = installPageTexts.copied }, () => { copyNote.textContent = installPageTexts.copyFailed })
    })
  }

  function appendAddress() {
    const addressElement = appendElement(screenElement, 'section', 'bt-install-screen-box')
    appendElement(addressElement, 'p', 'bt-install-screen-address', pageAddress.replace(/^https?:\/\//, '').replace(/\/$/, ''))
  }

  function appendSteps({ steps, hint }) {
    appendElement(screenElement, 'h2', 'bt-install-screen-heading', installPageTexts.stepsHeading)
    if (installGuide.isUntried) appendElement(screenElement, 'p', 'bt-install-screen-text', installPageTexts.untriedNote)
    const listElement = appendElement(screenElement, 'ol', 'bt-install-screen-steps')
    for (const oneStep of steps) {
      const stepElement = appendElement(listElement, 'li', 'bt-install-screen-step')
      const stepText = appendElement(stepElement, 'span', '')
      for (const onePart of oneStep.split(/(\{\w+\})/)) {
        if (/^\{\w+\}$/.test(onePart)) appendIcon(stepText, onePart.slice(1, -1))
        else stepText.appendChild(ownerDocument.createTextNode(onePart))
      }
    }
    if (hint) appendElement(screenElement, 'p', 'bt-install-screen-note', hint)
  }

  function appendMessage({ title, text }) {
    appendElement(screenElement, 'h2', 'bt-install-screen-heading', title(installGuide.browserToUse))
    appendElement(screenElement, 'p', 'bt-install-screen-text', text(installGuide.browserToUse))
    appendAddress()
    appendCopyButton(screenElement)
  }

  // Comes and goes. Nothing else that can be tapped is below it, so nothing moves
  // away from under a finger.
  function appendInstallButton() {
    const installElement = appendElement(screenElement, 'div', 'bt-install-screen-install')
    installElement.setAttribute('role', 'status')
    if (!isInstallable) return
    appendElement(installElement, 'p', 'bt-install-screen-text', installPageTexts.installButtonHint)
    appendElement(installElement, 'button', 'bt-install-screen-button bt-install-screen-button--main', installPageTexts.installButton)
      .addEventListener('click', () => pageCallbacks.onInstallRequested())
  }

  if (problemName) {
    const { title, text } = PROBLEM_TEXTS[problemName]
    appendElement(screenElement, 'h1', 'bt-install-screen-title', title)
    appendElement(screenElement, 'p', 'bt-install-screen-text', text)
    if (problemName === 'loadingFailed') {
      appendElement(screenElement, 'button', 'bt-install-screen-button bt-install-screen-button--main', installPageTexts.tryAgainButton)
        .addEventListener('click', () => pageCallbacks.onTryAgainRequested())
    }
  } else if (isInstalled) {
    appendElement(screenElement, 'h1', 'bt-install-screen-title', installPageTexts.installedTitle)
    appendElement(screenElement, 'p', 'bt-install-screen-text', installPageTexts.installedNote).setAttribute('role', 'status')
  } else {
    appendElement(screenElement, 'h1', 'bt-install-screen-title', installPageTexts.title)
    if (installGuide.stepsName) {
      appendSteps(installPageTexts.stepsByName[installGuide.stepsName])
      appendInstallButton()
    } else appendMessage(installPageTexts.messagesByName[installGuide.messageName])
    appendElement(screenElement, 'p', 'bt-install-screen-note', installPageTexts.alreadyInstalled)
  }

  appendHelpLinks(screenElement)

  // A question of the app, such as about an update, stays.
  if (formerScreen) formerScreen.remove()
  rootElement.insertBefore(screenElement, rootElement.firstChild)
  screenElement.scrollTop = formerScrollTop
}
