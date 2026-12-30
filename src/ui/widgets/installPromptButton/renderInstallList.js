// The splash screen's message about installing: what is better in the installed
// app, each point with an icon, and on iPhones and iPads the steps to install it.
//
// Every point must be true where it is shown:
//   - Safari can delete the data of a website that was not used for 7 days, and
//     not that of an app on the Home Screen: https://webkit.org/blog/10218/
//     So that point is only for iPhones and iPads.
//   - Working offline is not a point here: the app does that in the browser too.

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const ICON_PATHS = {
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5',
  lock: 'M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  phone: 'M7.5 2h9a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM10.5 18.5h3',
  save: 'M12 3v12M7 10.5l5 5 5-5M4 20.5h16',
  share: 'M12 15V2.5M8 6.5l4-4 4 4M8 10H6a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18 10h-2',
  add: 'M7 3.5h10a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5zM12 8v8M8 12h8'
}
const OPENING_POINT = { icon: 'shield', title: 'Safer to open', text: 'The icon always opens the real app. There is no web address to mistype.' }
const KEPT_DATA_POINT = { icon: 'lock', title: 'Keeps your data', text: 'Safari can delete a website’s data after a week without use. That does not apply to installed apps.' }
const FULL_SCREEN_POINT = { icon: 'phone', title: 'Full screen', text: 'It opens like any other app, without the browser’s bars.' }
const INSTALL_STEPS = [
  { icon: 'save', title: 'Used it in this browser before?', text: 'First save a data file or turn on Google Drive sync, both in the app menu. The installed app can start empty.' },
  { icon: 'share', title: 'Tap Share', text: 'In Safari’s bar, or behind its ••• button.' },
  { icon: 'add', title: 'Tap “Add to Home Screen”', text: 'Scroll down if you don’t see it.' },
  { icon: 'app', title: 'Open Body Tracker', text: 'From its new icon on your Home Screen.' }
]

export function renderInstallList(rootElement, { isInstalledByHand }) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendIcon(parentElement, iconName) {
    if (iconName === 'app') {
      const appIconLink = ownerDocument.querySelector('link[rel="apple-touch-icon"]')
      const imageElement = appendElement(parentElement, 'img', 'bt-install-list-app-icon')
      imageElement.alt = ''
      if (appIconLink) imageElement.src = appIconLink.href
      return
    }
    const iconElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'svg')
    iconElement.setAttribute('viewBox', '0 0 24 24')
    iconElement.setAttribute('aria-hidden', 'true')
    const pathElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'path')
    pathElement.setAttribute('d', ICON_PATHS[iconName])
    iconElement.appendChild(pathElement)
    parentElement.appendChild(iconElement)
  }

  function appendList(headingText, listItems) {
    const sectionElement = appendElement(rootElement, 'section', 'bt-install-list')
    appendElement(sectionElement, 'h2', 'bt-install-list-heading', headingText)
    const listElement = appendElement(sectionElement, 'ul', 'bt-install-list-items')
    for (const { icon, title, text } of listItems) {
      const itemElement = appendElement(listElement, 'li', 'bt-install-list-item')
      appendIcon(appendElement(itemElement, 'span', 'bt-install-list-icon'), icon)
      const wordsElement = appendElement(itemElement, 'div', 'bt-install-list-words')
      appendElement(wordsElement, 'div', 'bt-install-list-title', title)
      appendElement(wordsElement, 'div', 'bt-install-list-text', text)
    }
  }

  appendList('Better and more secure when installed', isInstalledByHand
    ? [OPENING_POINT, KEPT_DATA_POINT, FULL_SCREEN_POINT]
    : [OPENING_POINT, FULL_SCREEN_POINT])
  if (isInstalledByHand) appendList('How to install', INSTALL_STEPS)
}
