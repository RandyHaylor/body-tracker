// Renders the idle stage of CreateImportTopicScreen: large buttons for
// "Create New Topic", "Add from a Default Template" and "Import Topic".

const CREATE_NEW_TOPIC_BUTTON_LABEL_TEXT = 'Create New Topic'
const DEFAULT_TEMPLATE_BUTTON_LABEL_TEXT = 'Add from a Default Template'
const IMPORT_TOPIC_BUTTON_LABEL_TEXT = 'Import Topic'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const TRACK_CYCLE_BUTTON_LABEL_TEXT = 'Track a Cycle'
const TRACK_TEMPERATURE_BUTTON_LABEL_TEXT = 'Track Temperature'

export function buildIdleStageContent(ownerDocument, stageEventHandlers, { cycleCanBeAdded, temperatureCanBeAdded }) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-idle-container'

  const createNewTopicButton = ownerDocument.createElement('button')
  createNewTopicButton.type = 'button'
  createNewTopicButton.className = 'bt-create-import-topic-screen-create-new-topic-button'
  createNewTopicButton.textContent = CREATE_NEW_TOPIC_BUTTON_LABEL_TEXT
  createNewTopicButton.addEventListener('click', stageEventHandlers.onCreateNewTopicButtonClicked)
  stageContainer.appendChild(createNewTopicButton)

  const defaultTemplateButton = ownerDocument.createElement('button')
  defaultTemplateButton.type = 'button'
  defaultTemplateButton.className = 'bt-create-import-topic-screen-default-template-button'
  defaultTemplateButton.textContent = DEFAULT_TEMPLATE_BUTTON_LABEL_TEXT
  defaultTemplateButton.addEventListener('click', stageEventHandlers.onDefaultTemplateButtonClicked)
  stageContainer.appendChild(defaultTemplateButton)

  const importTopicButton = ownerDocument.createElement('button')
  importTopicButton.type = 'button'
  importTopicButton.className = 'bt-create-import-topic-screen-import-topic-button'
  importTopicButton.textContent = IMPORT_TOPIC_BUTTON_LABEL_TEXT
  importTopicButton.addEventListener('click', stageEventHandlers.onImportTopicButtonClicked)
  stageContainer.appendChild(importTopicButton)

  // Cycle slice 1 (decided 2026-12-24): a third option creates a cycle from
  // the Menstrual Cycle preset. Not offered when a cycle is already tracked.
  const trackCycleButton = ownerDocument.createElement('button')
  trackCycleButton.type = 'button'
  trackCycleButton.className = 'bt-create-import-topic-screen-track-cycle-button'
  trackCycleButton.textContent = TRACK_CYCLE_BUTTON_LABEL_TEXT
  trackCycleButton.addEventListener('click', stageEventHandlers.onTrackCycleButtonClicked)
  if (cycleCanBeAdded) stageContainer.appendChild(trackCycleButton)

  // Temperature is a ready-made topic: nothing to set up first.
  if (temperatureCanBeAdded) {
    const trackTemperatureButton = ownerDocument.createElement('button')
    trackTemperatureButton.type = 'button'
    trackTemperatureButton.className = 'bt-create-import-topic-screen-track-cycle-button'
    trackTemperatureButton.textContent = TRACK_TEMPERATURE_BUTTON_LABEL_TEXT
    trackTemperatureButton.addEventListener('click', stageEventHandlers.onTrackTemperatureButtonClicked)
    stageContainer.appendChild(trackTemperatureButton)
  }

  // v2 addition: without this the idle stage is a dead end (the import
  // stage's Back returns here, and nothing here left the screen).
  const backButton = ownerDocument.createElement('button')
  backButton.type = 'button'
  backButton.className = 'bt-create-import-topic-screen-idle-back-button bt-themed-back-button'
  backButton.textContent = BACK_BUTTON_LABEL_TEXT
  backButton.addEventListener('click', stageEventHandlers.onBackRequested)
  const actionBar = ownerDocument.createElement('div')
  actionBar.className = 'bt-create-import-topic-screen-action-bar bt-fixed-bottom-action-bar'
  actionBar.appendChild(backButton)

  return { stageContainer, actionBar }
}
