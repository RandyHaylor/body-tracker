// Privacy Policy screen. Mirrors the v1 public/privacy.html content
// (verbatim text, ported into a v2 view). See also
// body-tracker/public/privacy.html which
// hosts the same content as a static page (parity with v1).

const SCREEN_TITLE_TEXT = 'Privacy Policy for Body Tracker'
const LAST_UPDATED_TEXT = 'Last Updated: February 11, 2026'
const BACK_BUTTON_LABEL_TEXT = 'Back'

const SECTIONS = [
  {
    heading: 'Overview',
    paragraphs: [
      'Body Tracker ("the App") is a client-side Progressive Web Application (PWA) that operates entirely within your web browser. This privacy policy describes how your data is handled.'
    ]
  },
  {
    heading: 'Data Collection and Storage',
    paragraphs: [
      'We do not collect, store, or have access to your data.',
      'All data you enter into the App is:'
    ],
    bullets: [
      'Encrypted locally on your device using AES-256-GCM encryption',
      "Stored in your device's local IndexedDB cache",
      'Optionally synced to your personal Google Drive account under your control'
    ],
    trailingParagraph: 'Your encryption password never leaves your device. We have no means to decrypt, access, view, or retrieve your data.'
  },
  {
    heading: 'Third-Party Services — Google Drive (Optional)',
    paragraphs: ['If you choose to enable Google Drive sync:'],
    bullets: [
      "Authentication is handled directly between your browser and Google's servers",
      'Encrypted data files are stored in your personal Google Drive account',
      'We never receive, access, or store your Google credentials or access tokens',
      "Google may collect data according to their own Privacy Policy: https://policies.google.com/privacy"
    ],
    trailingParagraph: "You maintain full control over files stored in your Google Drive and may revoke the App's access at any time through your Google Account settings."
  },
  {
    heading: 'No Server-Side Processing',
    paragraphs: ['The App operates as a static website with no backend servers. We do not:'],
    bullets: [
      'Transmit your data to any servers we control',
      'Log your usage or behavior',
      'Track your identity or device',
      'Install cookies for tracking purposes',
      'Share your data with third parties'
    ]
  },
  {
    heading: 'Data Security',
    paragraphs: ['Your data security depends on:'],
    bullets: [
      'The strength of your chosen encryption password',
      'The security of your device',
      'The security of your Google account (if using Drive sync)'
    ],
    trailingParagraph: 'We recommend using a strong, unique password and securing your device and Google account with appropriate measures.'
  },
  {
    heading: 'Changes to This Policy',
    paragraphs: ['We may update this privacy policy from time to time. Changes will be posted at this URL with an updated "Last Updated" date.']
  },
  {
    heading: 'Contact',
    paragraphs: ['If you have questions about this privacy policy, please contact: webmaster@trackmybody.org']
  },
  {
    heading: 'Your Rights',
    paragraphs: ['Because we do not collect or store your data, we cannot:'],
    bullets: [
      'Provide copies of your data (you already have full access)',
      'Delete your data from our systems (it never reaches our systems)',
      'Correct your data (you have direct control over all data in the App)'
    ],
    trailingParagraph: 'Your data is entirely under your control at all times.'
  }
]

export function renderPrivacyPolicyScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-privacy-policy-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-privacy-policy-screen-container'
  rootElement.appendChild(screenContainer)

  const titleHeading = ownerDocument.createElement('h1')
  titleHeading.className = 'bt-privacy-policy-screen-title'
  titleHeading.textContent = SCREEN_TITLE_TEXT
  screenContainer.appendChild(titleHeading)

  const lastUpdatedParagraph = ownerDocument.createElement('p')
  lastUpdatedParagraph.className = 'bt-privacy-policy-screen-last-updated'
  lastUpdatedParagraph.textContent = LAST_UPDATED_TEXT
  screenContainer.appendChild(lastUpdatedParagraph)

  for (const section of SECTIONS) {
    const sectionHeading = ownerDocument.createElement('h2')
    sectionHeading.className = 'bt-privacy-policy-screen-section-heading'
    sectionHeading.textContent = section.heading
    screenContainer.appendChild(sectionHeading)
    if (section.paragraphs) {
      for (const paragraphText of section.paragraphs) {
        const paragraph = ownerDocument.createElement('p')
        paragraph.className = 'bt-privacy-policy-screen-paragraph'
        paragraph.textContent = paragraphText
        screenContainer.appendChild(paragraph)
      }
    }
    if (section.bullets) {
      const list = ownerDocument.createElement('ul')
      list.className = 'bt-privacy-policy-screen-bullet-list'
      for (const bulletText of section.bullets) {
        const item = ownerDocument.createElement('li')
        item.textContent = bulletText
        list.appendChild(item)
      }
      screenContainer.appendChild(list)
    }
    if (section.trailingParagraph) {
      const trailing = ownerDocument.createElement('p')
      trailing.className = 'bt-privacy-policy-screen-paragraph'
      trailing.textContent = section.trailingParagraph
      screenContainer.appendChild(trailing)
    }
  }

  const fixedActionBarRegionElement = ownerDocument.createElement('div')
  fixedActionBarRegionElement.className = 'bt-privacy-policy-screen-fixed-action-bar-region bt-fixed-bottom-action-bar'
  rootElement.appendChild(fixedActionBarRegionElement)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-privacy-policy-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  fixedActionBarRegionElement.appendChild(backButtonElement)

  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onUserRequestedBack === 'function') {
      eventCallbacks.onUserRequestedBack()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)

  return function cleanupPrivacyPolicyScreen() {
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    rootElement.classList.remove('bt-privacy-policy-screen-shell')
    rootElement.replaceChildren()
  }
}
