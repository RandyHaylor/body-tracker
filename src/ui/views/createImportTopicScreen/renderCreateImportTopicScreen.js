// Top-level multi-stage view for creating a new topic from scratch or
// importing one from pasted JSON. Drives the topic-flow state machine via
// transitionTopicFlow. Mirrors v1: migrane-tracker_t_stitch/src/components/
// CreateImportTopic.vue.
//
// Signature: renderCreateImportTopicScreen(rootElement, applicationState, eventCallbacks)
// applicationState: { userTopics: TrackedPropertyDefinition[], userEntries: UserEntry[],
//                     cycleCanBeAdded, temperatureCanBeAdded: boolean, whether to
//                     offer "Track a Cycle" and "Track Temperature" }
// eventCallbacks: {
//   onTopicSaveCompleted(flattenedTopicDefinitionList),
//   onCancelled()
// }
// Returns a cleanup function.
//
// Within the `reviewingTopic` flow step this view layers a UI sub-stage tracker
// (reviewingChildIndex / isShowingTopicSummary) on top of the shared topic-flow
// reducer, mirroring v1's pattern of nesting the per-detail and summary screens
// inside a single reducer state.

import { transitionTopicFlow, createIdleState } from '../../../topics/transitionTopicFlow.js'
import { validateTopicTemplateAgainstEventConfigDefinitionSchema } from '../../../topics/validateTopicTemplateAgainstEventConfigDefinitionSchema.js'
import { flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList } from '../../../topics/flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList.js'
import { generateRandomPropertyIdentifierForTrackedProperty } from '../../../topics/generateRandomPropertyIdentifierForTrackedProperty.js'
import { createTemperatureTopicTemplate } from '../../../temperature/createTemperatureTopicTemplate.js'
import { buildIdleStageContent } from './buildIdleStageContent.js'
import { buildImportStageContent } from './buildImportStageContent.js'
import { buildValidationFailedStageContent } from './buildValidationFailedStageContent.js'
import { buildReviewParentStageContent } from './buildReviewParentStageContent.js'
import { buildReviewDetailStageContent } from './buildReviewDetailStageContent.js'
import { buildSummaryStageContent } from './buildSummaryStageContent.js'
import { loadAllAvailableExampleTopicTemplates } from '../../../constants/topicTemplateAccessor/loadAllAvailableExampleTopicTemplates.js'
import { loadDefaultEmptyTopicTemplate } from '../../../constants/topicTemplateAccessor/loadDefaultEmptyTopicTemplate.js'
import { renderColorPickerOverlay } from '../../widgets/colorPickerOverlay/renderColorPickerOverlay.js'
import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'

function attemptToParseJsonStringAndValidate(sourceJsonText) {
  let parsedValue
  try {
    parsedValue = JSON.parse(sourceJsonText)
  } catch (parseFailureCause) {
    return { valid: false, errors: ['/: invalid JSON: ' + parseFailureCause.message] }
  }
  return validateTopicTemplateAgainstEventConfigDefinitionSchema(parsedValue)
}

export function renderCreateImportTopicScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.classList.add('bt-create-import-topic-screen-shell')

  // Three-region split-layout (mirrors the keyboard-aware shell pattern
  // used by passcodeCreation/loginScreen): a scrollable content region
  // takes the available height; the secure on-screen keyboard host sits
  // in document flow below it (never overlaps content). Stage content is
  // re-rendered into the scrollable-content-region across step transitions
  // while the keyboard host stays mounted.
  const scrollableContentRegionElement = ownerDocument.createElement('div')
  scrollableContentRegionElement.className = 'bt-create-import-topic-screen-scrollable-content-region'
  rootElement.appendChild(scrollableContentRegionElement)

  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-create-import-topic-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)

  let currentFlowState = createIdleState()
  let currentTemplateBeingReviewed = null
  let currentReviewingChildIndex = null
  let isShowingFinalSummaryStage = false
  let preloadedJsonForImportField = null

  // v1 App.vue:390-407 newFlow.importKnownTemplate(JSON.parse(migraineJson))
  // for the post-tutorial path. v2 router passes the example template name
  // through applicationState.preImportedExampleTemplateName; if present we
  // auto-advance directly into the review-stage with that template loaded
  // so the user lands on the per-detail-review screen instead of the
  // idle/import-paste step.
  const exampleTopicTemplateNameToPreImport =
    applicationState && applicationState.preImportedExampleTemplateName
      ? applicationState.preImportedExampleTemplateName
      : null
  if (exampleTopicTemplateNameToPreImport) {
    const allAvailableExampleTemplatesForPreImport = loadAllAvailableExampleTopicTemplates()
    const matchingPreImportEntry = allAvailableExampleTemplatesForPreImport.find(
      function findMatchByName(oneAvailableExample) {
        return oneAvailableExample.exampleTopicTemplateName === exampleTopicTemplateNameToPreImport
      }
    )
    if (matchingPreImportEntry) {
      const preImportedTemplateObject = matchingPreImportEntry.exampleTopicTemplate
      const preImportedTemplateValidationResult = validateTopicTemplateAgainstEventConfigDefinitionSchema(preImportedTemplateObject)
      if (preImportedTemplateValidationResult.valid) {
        currentTemplateBeingReviewed = preImportedTemplateObject
        currentReviewingChildIndex = null
        isShowingFinalSummaryStage = false
        // Walk the flow state machine through the same transitions a manual
        // import would: IMPORT_TOPIC -> IMPORT_FILE_SELECTED -> VALIDATION_SUCCEEDED.
        currentFlowState = transitionTopicFlow(currentFlowState, { type: 'IMPORT_TOPIC' })
        currentFlowState = transitionTopicFlow(currentFlowState, {
          type: 'IMPORT_FILE_SELECTED',
          json: JSON.stringify(preImportedTemplateObject)
        })
        currentFlowState = transitionTopicFlow(currentFlowState, {
          type: 'VALIDATION_SUCCEEDED',
          template: preImportedTemplateObject
        })
      }
    }
  }

  function dispatchFlowEvent(flowEvent) {
    currentFlowState = transitionTopicFlow(currentFlowState, flowEvent)
    rerenderForCurrentState()
  }

  function performFlatteningAndCompleteSave() {
    const flattenedTopicDefinitionList = flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList(
      currentTemplateBeingReviewed,
      generateRandomPropertyIdentifierForTrackedProperty
    )
    dispatchFlowEvent({ type: 'CONFIRM_TOPIC' })
    dispatchFlowEvent({ type: 'FLATTENING_COMPLETED', flattenedDefinitions: flattenedTopicDefinitionList })
    dispatchFlowEvent({ type: 'SAVE_COMPLETED' })
    if (eventCallbacks && typeof eventCallbacks.onTopicSaveCompleted === 'function') {
      eventCallbacks.onTopicSaveCompleted(flattenedTopicDefinitionList)
    }
  }

  function rerenderForCurrentState() {
    // Clear only the scrollable-content-region; the sibling keyboard host
    // stays mounted so secure fields in the new stage stay wired up.
    scrollableContentRegionElement.replaceChildren()

    const screenContainer = ownerDocument.createElement('div')
    screenContainer.className = 'bt-create-import-topic-screen-container'

    if (currentFlowState.step === 'idle') {
      const idleStageElement = buildIdleStageContent(ownerDocument, {
        onBackRequested() {
          if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
            eventCallbacks.onCancelled()
          }
        },
        onTrackCycleButtonClicked() {
          if (eventCallbacks && typeof eventCallbacks.onTrackCycleRequested === 'function') {
            eventCallbacks.onTrackCycleRequested()
          }
        },
        onTrackTemperatureButtonClicked() {
          if (eventCallbacks && typeof eventCallbacks.onTopicSaveCompleted === 'function') {
            eventCallbacks.onTopicSaveCompleted(flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList(
              createTemperatureTopicTemplate(), generateRandomPropertyIdentifierForTrackedProperty
            ))
          }
        },
        onCreateNewTopicButtonClicked() {
          dispatchFlowEvent({ type: 'CREATE_NEW_TOPIC' })
          const defaultTemplateForNewTopic = loadDefaultEmptyTopicTemplate()
          dispatchFlowEvent({ type: 'DEFAULT_TEMPLATE_LOADED', json: defaultTemplateForNewTopic })
          const defaultValidationResult = validateTopicTemplateAgainstEventConfigDefinitionSchema(defaultTemplateForNewTopic)
          if (defaultValidationResult.valid) {
            currentTemplateBeingReviewed = defaultTemplateForNewTopic
            currentReviewingChildIndex = null
            isShowingFinalSummaryStage = false
            dispatchFlowEvent({ type: 'VALIDATION_SUCCEEDED', template: defaultTemplateForNewTopic })
          } else {
            dispatchFlowEvent({ type: 'VALIDATION_FAILED', errors: defaultValidationResult.errors })
          }
        },
        onImportTopicButtonClicked() {
          dispatchFlowEvent({ type: 'IMPORT_TOPIC' })
        }
      }, {
        cycleCanBeAdded: Boolean(applicationState && applicationState.cycleCanBeAdded),
        temperatureCanBeAdded: Boolean(applicationState && applicationState.temperatureCanBeAdded)
      })
      screenContainer.appendChild(idleStageElement)
    } else if (currentFlowState.step === 'waitingForImportFile') {
      const availableExampleTemplates = loadAllAvailableExampleTopicTemplates()
      const importStageBundle = buildImportStageContent(ownerDocument, {
        onSubmitImportRequested(pastedJsonString) {
          const effectiveJsonString = pastedJsonString || preloadedJsonForImportField || ''
          dispatchFlowEvent({ type: 'IMPORT_FILE_SELECTED', json: effectiveJsonString })
          const validationResultForPastedJson = attemptToParseJsonStringAndValidate(effectiveJsonString)
          if (validationResultForPastedJson.valid) {
            const parsedTemplate = JSON.parse(effectiveJsonString)
            currentTemplateBeingReviewed = parsedTemplate
            currentReviewingChildIndex = null
            isShowingFinalSummaryStage = false
            preloadedJsonForImportField = null
            dispatchFlowEvent({ type: 'VALIDATION_SUCCEEDED', template: parsedTemplate })
          } else {
            dispatchFlowEvent({ type: 'VALIDATION_FAILED', errors: validationResultForPastedJson.errors })
          }
        },
        onBackRequested() {
          currentFlowState = createIdleState()
          preloadedJsonForImportField = null
          rerenderForCurrentState()
        },
        onExampleTemplateSelected(serializedExampleJsonText) {
          preloadedJsonForImportField = serializedExampleJsonText
          for (const oneCharacter of serializedExampleJsonText) {
            importStageBundle.importJsonField.fieldRegistration.appendCharacter(oneCharacter)
          }
        }
      }, availableExampleTemplates)
      screenContainer.appendChild(importStageBundle.stageContainer)
    } else if (currentFlowState.step === 'validationFailed') {
      const validationFailedElement = buildValidationFailedStageContent(
        ownerDocument,
        currentFlowState.errors,
        {
          onCancelRequested() {
            dispatchFlowEvent({ type: 'CANCEL' })
            if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
              eventCallbacks.onCancelled()
            }
          },
          onTryAgainRequested() {
            dispatchFlowEvent({ type: 'IMPORT_TOPIC' })
          }
        }
      )
      screenContainer.appendChild(validationFailedElement)
    } else if (currentFlowState.step === 'reviewingTopic') {
      if (isShowingFinalSummaryStage) {
        const summaryBundle = buildSummaryStageContent(ownerDocument, currentTemplateBeingReviewed, {
          onBackRequested() {
            isShowingFinalSummaryStage = false
            const childCount = (currentTemplateBeingReviewed.children || []).length
            currentReviewingChildIndex = childCount > 0 ? childCount - 1 : null
            rerenderForCurrentState()
          },
          onSaveRequested() {
            performFlatteningAndCompleteSave()
          },
          onCancelRequested() {
            dispatchFlowEvent({ type: 'CANCEL' })
            if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
              eventCallbacks.onCancelled()
            }
          }
        })
        screenContainer.appendChild(summaryBundle.stageContainer)
      } else if (currentReviewingChildIndex === null) {
        const reviewParentBundle = buildReviewParentStageContent(
          ownerDocument,
          currentTemplateBeingReviewed,
          {
            onCancelRequested() {
              dispatchFlowEvent({ type: 'CANCEL' })
              if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
                eventCallbacks.onCancelled()
              }
            },
            onColorButtonClicked() {
              const colorPickerHostElement = ownerDocument.createElement('div')
              colorPickerHostElement.className = 'bt-create-import-topic-screen-color-picker-host'
              rootElement.appendChild(colorPickerHostElement)
              const cleanupColorPickerOverlay = renderColorPickerOverlay(
                colorPickerHostElement,
                {},
                {
                  onColorSelected(selectedTopicColor) {
                    currentTemplateBeingReviewed.color = selectedTopicColor
                    cleanupColorPickerOverlay()
                    if (colorPickerHostElement.parentNode) {
                      colorPickerHostElement.parentNode.removeChild(colorPickerHostElement)
                    }
                    rerenderForCurrentState()
                  },
                  onCancelled() {
                    cleanupColorPickerOverlay()
                    if (colorPickerHostElement.parentNode) {
                      colorPickerHostElement.parentNode.removeChild(colorPickerHostElement)
                    }
                  }
                }
              )
            },
            onNextRequested(reviewEditPayload) {
              currentTemplateBeingReviewed.name = reviewEditPayload.editedTopicName
              currentTemplateBeingReviewed.eventWithDuration = reviewEditPayload.editedEventWithDurationFlag
              const childCount = (currentTemplateBeingReviewed.children || []).length
              if (childCount > 0) {
                currentReviewingChildIndex = 0
              } else {
                isShowingFinalSummaryStage = true
              }
              rerenderForCurrentState()
            }
          }
        )
        screenContainer.appendChild(reviewParentBundle.stageContainer)
      } else {
        const childTemplateList = currentTemplateBeingReviewed.children || []
        const currentChildTemplate = childTemplateList[currentReviewingChildIndex]
        const reviewDetailBundle = buildReviewDetailStageContent(ownerDocument, {
          parentTopicName: currentTemplateBeingReviewed.name,
          currentDetail: currentChildTemplate,
          isOnlyDetail: childTemplateList.length === 1,
          detailDisplayIndex: currentReviewingChildIndex + 1,
          totalDetailCount: childTemplateList.length
        }, {
          onBackRequested() {
            if (currentReviewingChildIndex === 0) {
              currentReviewingChildIndex = null
            } else {
              currentReviewingChildIndex = currentReviewingChildIndex - 1
            }
            rerenderForCurrentState()
          },
          onNextRequested(detailEditPayload) {
            currentChildTemplate.name = detailEditPayload.editedDetailName
            currentChildTemplate.enabledFields.numeric.enabled = detailEditPayload.editedNumericEnabled
            currentChildTemplate.enabledFields.text.enabled = detailEditPayload.editedTextEnabled
            currentChildTemplate.enabledFields.numeric.defaultValue = detailEditPayload.editedNumericDefaultValue
            currentChildTemplate.enabledFields.text.defaultValue = detailEditPayload.editedTextDefaultValue
            const nextChildIndex = currentReviewingChildIndex + 1
            if (nextChildIndex < childTemplateList.length) {
              currentReviewingChildIndex = nextChildIndex
            } else {
              currentReviewingChildIndex = null
              isShowingFinalSummaryStage = true
            }
            rerenderForCurrentState()
          },
          onRemoveDetailRequested() {
            if (childTemplateList.length <= 1) return
            childTemplateList.splice(currentReviewingChildIndex, 1)
            if (currentReviewingChildIndex >= childTemplateList.length) {
              currentReviewingChildIndex = childTemplateList.length - 1
            }
            rerenderForCurrentState()
          }
        })
        screenContainer.appendChild(reviewDetailBundle.stageContainer)
      }
    } else {
      // Transient pass-through stages (loadingDefaultTemplate, validatingTemplate,
      // flatteningTemplate, topicReadyToSave, topicSaved) render a brief notice.
      const transientNotice = ownerDocument.createElement('p')
      transientNotice.className = 'bt-create-import-topic-screen-transient-notice'
      transientNotice.textContent = 'Processing...'
      screenContainer.appendChild(transientNotice)
    }

    scrollableContentRegionElement.appendChild(screenContainer)
  }

  rerenderForCurrentState()

  return function cleanupCreateImportTopicScreen() {
    if (keyboardInstance && typeof keyboardInstance.destroy === 'function') {
      keyboardInstance.destroy()
    }
    rootElement.classList.remove('bt-create-import-topic-screen-shell')
    rootElement.replaceChildren()
  }
}
