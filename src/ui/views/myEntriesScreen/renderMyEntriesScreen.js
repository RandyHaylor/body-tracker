// Renders the My Entries browse screen. Mirrors v1 MyEntriesScreen.vue:
// chronological list of all user entries (descending by timestamp), a
// topic-name filter dropdown (whose options union prop topic names with
// names found on existing entries to surface orphaned entries), and a Back
// button. Tapping an entry row emits onEntryRowClicked(entry).
//
// Signature: renderMyEntriesScreen(rootElement, applicationState, eventCallbacks).
//   applicationState: { userEntries: UserEntry[], userTopics, topicNames: string[],
//                       deviceSpecificSettings?: for the temperature unit }
//   eventCallbacks:   {
//     onEntryRowClicked?: (entry) => void,
//     onCancelled?: () => void
//   }

import { buildReadableTopicColor } from '../../../options/buildReadableTopicColor.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { readTopicColorOfEntry } from '../../../topics/readTopicColorOfEntry.js'
import { readTopicEntryTimes } from '../../../topics/readTopicEntryTimes.js'
import { describeMissingEnd } from '../../formatting/describeMissingEnd.js'
import { describeAutomaticEnd } from '../../formatting/describeAutomaticEnd.js'
import { describeNumbersOfDetails } from '../../formatting/describeNumbersOfDetails.js'
import { installAutoHidingScrollbarBehaviorOnElement } from '../../scrollbar/installAutoHidingScrollbarBehaviorOnElement.js'

const HEADING_PRIMARY_TEXT = 'MY ENTRIES'
const HEADING_SUBTITLE_TEXT = '(select an entry to modify or delete it)'
const TOPIC_FILTER_LABEL_TEXT = 'TOPIC:'
const TOPIC_FILTER_ALL_VALUE = '__all__'
const TOPIC_FILTER_ALL_OPTION_TEXT = 'Show All'
const EMPTY_MESSAGE_TEXT = 'No entries yet.'
const BACK_BUTTON_LABEL_TEXT = 'Back'

export function renderMyEntriesScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-my-entries-screen-shell')

  const userEntryList = Array.isArray(applicationState?.userEntries) ? applicationState.userEntries : []
  const externalTopicNameList = Array.isArray(applicationState?.topicNames) ? applicationState.topicNames : []

  let selectedTopicFilterValue = TOPIC_FILTER_ALL_VALUE

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-my-entries-screen-container'
  rootElement.appendChild(screenContainer)

  const contentWrapper = ownerDocument.createElement('div')
  contentWrapper.className = 'bt-my-entries-screen-content-wrapper'
  screenContainer.appendChild(contentWrapper)

  const headingParagraph = ownerDocument.createElement('p')
  headingParagraph.className = 'bt-my-entries-screen-heading'
  const headingPrimarySpan = ownerDocument.createElement('span')
  headingPrimarySpan.textContent = HEADING_PRIMARY_TEXT
  headingParagraph.appendChild(headingPrimarySpan)
  headingParagraph.appendChild(ownerDocument.createElement('br'))
  const headingSubtitleSpan = ownerDocument.createElement('span')
  headingSubtitleSpan.className = 'bt-my-entries-screen-heading-subtitle'
  headingSubtitleSpan.textContent = HEADING_SUBTITLE_TEXT
  headingParagraph.appendChild(headingSubtitleSpan)
  contentWrapper.appendChild(headingParagraph)

  const topicFilterRow = ownerDocument.createElement('div')
  topicFilterRow.className = 'bt-my-entries-screen-topic-filter'
  contentWrapper.appendChild(topicFilterRow)

  const topicFilterLabel = ownerDocument.createElement('label')
  topicFilterLabel.className = 'bt-my-entries-screen-topic-filter-label'
  topicFilterLabel.textContent = TOPIC_FILTER_LABEL_TEXT
  topicFilterRow.appendChild(topicFilterLabel)

  const topicFilterSelectElement = ownerDocument.createElement('select')
  topicFilterSelectElement.className = 'bt-my-entries-screen-topic-filter-select'
  topicFilterRow.appendChild(topicFilterSelectElement)

  const topicNamesUnionSet = new Set(externalTopicNameList)
  for (const userEntry of userEntryList) {
    if (typeof userEntry.topicName === 'string') {
      topicNamesUnionSet.add(userEntry.topicName)
    }
  }
  const sortedUnionTopicNameList = [...topicNamesUnionSet].sort()

  const showAllOptionElement = ownerDocument.createElement('option')
  showAllOptionElement.value = TOPIC_FILTER_ALL_VALUE
  showAllOptionElement.textContent = TOPIC_FILTER_ALL_OPTION_TEXT
  topicFilterSelectElement.appendChild(showAllOptionElement)
  for (const topicNameValue of sortedUnionTopicNameList) {
    const optionElement = ownerDocument.createElement('option')
    optionElement.value = topicNameValue
    optionElement.textContent = topicNameValue
    topicFilterSelectElement.appendChild(optionElement)
  }
  topicFilterSelectElement.value = selectedTopicFilterValue

  const entryListContainer = ownerDocument.createElement('div')
  entryListContainer.className = 'bt-my-entries-screen-list'
  contentWrapper.appendChild(entryListContainer)

  function formatEntryDateTime(isoTimestampString) {
    const dateInstance = new Date(isoTimestampString)
    return dateInstance.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  function describeNumbersOfEntry(entryTimes, topicName) {
    const details = [...entryTimes.details].sort((leftDetail, rightDetail) => new Date(leftDetail.startedAt) - new Date(rightDetail.startedAt))
    return describeNumbersOfDetails(topicName, details, readTemperatureUnit(applicationState.deviceSpecificSettings))
  }

  function describeEnd({ endedAt, isOpen }) {
    if (isOpen) return describeMissingEnd()
    return endedAt ? ' – ' + formatEntryDateTime(endedAt) : ''
  }

  function rerenderEntryList() {
    entryListContainer.replaceChildren()
    const filteredEntryList = selectedTopicFilterValue === TOPIC_FILTER_ALL_VALUE
      ? userEntryList
      : userEntryList.filter((entry) => entry.topicName === selectedTopicFilterValue)
    const sortedEntryList = [...filteredEntryList].sort(
      (entryA, entryB) => new Date(entryB.timestamp).getTime() - new Date(entryA.timestamp).getTime()
    )
    if (sortedEntryList.length === 0) {
      const emptyMessageElement = ownerDocument.createElement('div')
      emptyMessageElement.className = 'bt-my-entries-screen-empty-message'
      emptyMessageElement.textContent = EMPTY_MESSAGE_TEXT
      entryListContainer.appendChild(emptyMessageElement)
      return
    }
    for (const userEntry of sortedEntryList) {
      const entryTimes = readTopicEntryTimes(userEntry)
      const topicColorHex = readTopicColorOfEntry(userEntry, applicationState.userTopics || [])
      const rowButtonElement = ownerDocument.createElement('button')
      rowButtonElement.type = 'button'
      rowButtonElement.className = 'bt-my-entries-screen-entry-row'
      rowButtonElement.dataset.entryTimestamp = userEntry.timestamp
      if (topicColorHex) {
        rowButtonElement.style.borderColor = topicColorHex
      }
      const dateSpan = ownerDocument.createElement('span')
      dateSpan.className = 'bt-my-entries-screen-entry-row-date'
      dateSpan.textContent = formatEntryDateTime(userEntry.timestamp) + describeEnd(entryTimes)
      rowButtonElement.appendChild(dateSpan)
      if (entryTimes.endIsAutomatic) {
        const automaticEndSpan = ownerDocument.createElement('span')
        automaticEndSpan.className = 'bt-my-entries-screen-entry-row-automatic-end'
        automaticEndSpan.textContent = describeAutomaticEnd(userEntry.autoEndMinutes)
        rowButtonElement.appendChild(automaticEndSpan)
      }
      const topicSpan = ownerDocument.createElement('span')
      topicSpan.className = 'bt-my-entries-screen-entry-row-topic'
      topicSpan.textContent = userEntry.topicName
      if (topicColorHex) {
        topicSpan.classList.add('bt-topic-colored-text')
        topicSpan.style.setProperty('--topic-color', buildReadableTopicColor(topicColorHex))
      }
      rowButtonElement.appendChild(topicSpan)
      const levelsText = describeNumbersOfEntry(entryTimes, userEntry.topicName)
      if (levelsText) {
        const levelsSpan = ownerDocument.createElement('span')
        levelsSpan.className = 'bt-my-entries-screen-entry-row-levels'
        levelsSpan.textContent = levelsText
        rowButtonElement.appendChild(levelsSpan)
      }
      rowButtonElement.addEventListener('click', () => handleEntryRowClicked(userEntry))
      entryListContainer.appendChild(rowButtonElement)
    }
  }

  function handleEntryRowClicked(userEntry) {
    if (eventCallbacks && typeof eventCallbacks.onEntryRowClicked === 'function') {
      eventCallbacks.onEntryRowClicked(userEntry)
    }
  }

  function handleTopicFilterChanged() {
    selectedTopicFilterValue = topicFilterSelectElement.value
    rerenderEntryList()
  }
  topicFilterSelectElement.addEventListener('change', handleTopicFilterChanged)

  rerenderEntryList()

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-my-entries-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const backButton = ownerDocument.createElement('button')
  backButton.type = 'button'
  backButton.className = 'bt-my-entries-screen-back-button bt-themed-back-button'
  backButton.textContent = BACK_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(backButton)

  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  backButton.addEventListener('click', handleBackButtonClick)

  let cleanupScrollbar = null
  try {
    cleanupScrollbar = installAutoHidingScrollbarBehaviorOnElement(contentWrapper)
  } catch (scrollbarInstallError) {
    void scrollbarInstallError
    cleanupScrollbar = null
  }

  return function cleanupMyEntriesScreen() {
    topicFilterSelectElement.removeEventListener('change', handleTopicFilterChanged)
    backButton.removeEventListener('click', handleBackButtonClick)
    if (typeof cleanupScrollbar === 'function') {
      try { cleanupScrollbar() } catch (scrollbarCleanupError) { void scrollbarCleanupError }
    }
    rootElement.classList.remove('bt-my-entries-screen-shell')
    rootElement.replaceChildren()
  }
}
