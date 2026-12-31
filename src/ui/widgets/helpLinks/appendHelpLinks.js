// Where to read about the app and where to write (user, 2026-12-31): on the install page
// and in App settings. Old browsers must be able to read this file (see src/install/README.md).
// Signature: appendHelpLinks(parentElement)

const INFO_SITE_ADDRESS = 'https://randyhaylor.github.io/body-tracker-info/'
const EMAIL_ADDRESS = 'rhaylor@yahoo.com'

export function appendHelpLinks(parentElement) {
  const { ownerDocument } = parentElement
  const linksElement = ownerDocument.createElement('div')
  linksElement.className = 'bt-help-links'
  function appendLine(textBefore, linkText, linkAddress) {
    const lineElement = ownerDocument.createElement('p')
    const linkElement = ownerDocument.createElement('a')
    linkElement.textContent = linkText
    linkElement.href = linkAddress
    lineElement.append(textBefore, linkElement)
    linksElement.appendChild(lineElement)
    return linkElement
  }
  const infoSiteLink = appendLine('Read more on the ', 'Body Tracker website', INFO_SITE_ADDRESS)
  infoSiteLink.target = '_blank'
  infoSiteLink.rel = 'noopener noreferrer'
  appendLine('To report issues and submit suggestions, email ', EMAIL_ADDRESS, 'mailto:' + EMAIL_ADDRESS)
  parentElement.appendChild(linksElement)
}
