// Top-level multi-stage view for creating a new topic from scratch or
// importing one from pasted JSON, and for changing an existing one. Drives the topic-flow state machine via
// transitionTopicFlow. Mirrors v1: migrane-tracker_t_stitch/src/components/
// CreateImportTopic.vue.
//
// Signature: renderCreateImportTopicScreen(rootElement, applicationState, eventCallbacks)
// applicationState: { userTopics: TrackedPropertyDefinition[], userEntries: UserEntry[],
//                     cycleCanBeAdded, temperatureCanBeAdded: boolean, whether to
//                     offer "Track a Cycle" and "Track Temperature",
//                     startsWithImport?: opens the import page directly,
//                     startsWithDefaultTemplates?: opens the default templates directly,
//                     preselectedDefaultTemplateName?: opens the review of that one,
//                     cancelLeadsHome?: false during the tutorial,
//                     editedTopicId?: changes that topic. The overview then follows
//                     the first screen, and leads to each detail and back }
// eventCallbacks: {
//   onTopicSaveCompleted(flattenedTopicDefinitionList),
//   onTopicEditCompleted(editedTopic), see applyTopicChangesToUserData,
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
import { listMissingTopicDetails } from '../../../topics/listMissingTopicDetails.js'
import { listTopicChangeEffects } from '../../../topics/listTopicChangeEffects.js'
import { readEditableTopic } from '../../../topics/readEditableTopic.js'
import { describeTopicChangeEffects } from '../../formatting/describeTopicChangeEffects.js'
import { describeTopicDetailProblem } from '../../formatting/describeTopicDetailProblem.js'
import { createTemperatureTopicTemplate } from '../../../temperature/createTemperatureTopicTemplate.js'
import { buildDefaultTemplatesStageContent } from './buildDefaultTemplatesStageContent.js'
import { buildIdleStageContent } from './buildIdleStageContent.js'
import { buildImportStageContent } from './buildImportStageContent.js'
import { buildValidationFailedStageContent } from './buildValidationFailedStageContent.js'
import { buildReviewParentStageContent } from './buildReviewParentStageContent.js'
import { buildReviewDetailStageContent } from './buildReviewDetailStageContent.js'
import { buildSummaryStageContent } from './buildSummaryStageContent.js'
import { loadAllDefaultTopicTemplates } from '../../../constants/topicTemplateAccessor/loadAllDefaultTopicTemplates.js'
import { loadDefaultEmptyTopicTemplate } from '../../../constants/topicTemplateAccessor/loadDefaultEmptyTopicTemplate.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderErrorBubbleOverlay } from '../../widgets/errorBubbleOverlay/renderErrorBubbleOverlay.js'
import { renderColorPickerOverlay } from '../../widgets/colorPickerOverlay/renderColorPickerOverlay.js'
import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'

const SAVE_QUESTION_TEXT = 'Are you sure you want to save this topic with the current settings?'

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

  // Shown over the idle step until one is chosen.
  let isChoosingDefaultTemplate = Boolean(applicationState && applicationState.startsWithDefaultTemplates)

  // The same transitions as an import, straight to the review.
  function startWithTemplate(template) {
    currentTemplateBeingReviewed = template
    currentReviewingChildIndex = null
    isShowingFinalSummaryStage = false
    for (const flowEvent of [
      { type: 'IMPORT_TOPIC' },
      { type: 'IMPORT_FILE_SELECTED', json: JSON.stringify(template) },
      { type: 'VALIDATION_SUCCEEDED', template }
    ]) currentFlowState = transitionTopicFlow(currentFlowState, flowEvent)
  }

  // v1 App.vue:390-407 newFlow.importKnownTemplate(JSON.parse(migraineJson)):
  // the tutorial goes straight to the review of a default template.
  if (applicationState && applicationState.preselectedDefaultTemplateName) {
    const preselectedTemplate = loadAllDefaultTopicTemplates()
      .find((oneTemplate) => oneTemplate.templateName === applicationState.preselectedDefaultTemplateName)
    if (preselectedTemplate) startWithTemplate(preselectedTemplate.template)
  }

  const editedTopicId = applicationState && applicationState.editedTopicId
  const formerTopic = editedTopicId ? readEditableTopic(editedTopicId, applicationState.userTopics) : null
  if (formerTopic) startWithTemplate(structuredClone(formerTopic))

  if (applicationState && applicationState.startsWithImport) {
    currentFlowState = transitionTopicFlow(currentFlowState, { type: 'IMPORT_TOPIC' })
  }

  function askThenContinue(confirmationOptions, continueAfterYes) {
    const removeQuestion = renderConfirmationOverlay(rootElement, confirmationOptions, {
      onConfirmed() {
        removeQuestion()
        continueAfterYes()
      },
      onCancelled() { removeQuestion() }
    })
  }

  function showError(errorMessage) {
    const removeError = renderErrorBubbleOverlay(rootElement, { errorMessage }, { onDismissed() { removeError() } })
  }

  function applyEditedDetail(childTemplate, detailEditPayload) {
    childTemplate.name = detailEditPayload.editedDetailName.trim()
    childTemplate.enabledFields.numeric.enabled = detailEditPayload.editedNumericEnabled
    childTemplate.enabledFields.text.enabled = detailEditPayload.editedTextEnabled
    childTemplate.enabledFields.numeric.defaultValue = detailEditPayload.editedNumericDefaultValue
    childTemplate.enabledFields.text.defaultValue = detailEditPayload.editedTextDefaultValue
  }

  function applyEditedTopic(topicEditPayload) {
    currentTemplateBeingReviewed.name = topicEditPayload.editedTopicName.trim()
    currentTemplateBeingReviewed.eventWithDuration = topicEditPayload.editedEventWithDurationFlag
    currentTemplateBeingReviewed.autoEndMinutes = topicEditPayload.editedAutoEndMinutes
  }

  const listOtherTopicNames = () => ((applicationState && applicationState.userTopics) || [])
    .filter((oneTopic) => oneTopic.depth === 0 && oneTopic.id !== editedTopicId).map((oneTopic) => oneTopic.name)

  function describeTopicNameProblem() {
    const topicName = currentTemplateBeingReviewed.name
    if (!topicName) return 'Enter a name.'
    if (formerTopic && listOtherTopicNames().includes(topicName)) return `There is already a topic called ${topicName}.`
    return null
  }

  function describeDetailProblem(detailIndex) {
    const allDetails = currentTemplateBeingReviewed.children
    return describeTopicDetailProblem(allDetails[detailIndex], allDetails.filter((oneDetail, otherIndex) => otherIndex !== detailIndex))
  }

  // Leaving a topic that exists loses nothing that was logged, only the changes.
  function askThenLeaveChanges() {
    if (JSON.stringify(currentTemplateBeingReviewed) === JSON.stringify(formerTopic)) eventCallbacks.onCancelled()
    else askThenContinue({ message: 'Are you sure you want to cancel? Your changes to this topic will be lost.' }, () => eventCallbacks.onCancelled())
  }

  function askThenSaveChanges() {
    const effectsQuestion = describeTopicChangeEffects(
      listTopicChangeEffects(applicationState, editedTopicId, currentTemplateBeingReviewed, new Date().toISOString())
    )
    askThenContinue(
      effectsQuestion ? { message: effectsQuestion } : { message: SAVE_QUESTION_TEXT, positive: true },
      () => eventCallbacks.onTopicEditCompleted(currentTemplateBeingReviewed)
    )
  }

  const listMissingDetails = () => listMissingTopicDetails(applicationState.userEntries || [], formerTopic.name, currentTemplateBeingReviewed)

  // Once something was restored, the section keeps its height until the overview
  // is left. Otherwise "Cancel Changes" would move up, under the finger.
  let restoreSectionHeight = 0

  // One removed just now comes back as it was, not as its entries describe it.
  function restoreDetail(missingDetail) {
    const removedDetail = formerTopic.children.find((oneDetail) => oneDetail.formerName === missingDetail.formerName)
    currentTemplateBeingReviewed.children.push(structuredClone(removedDetail || missingDetail))
    restoreSectionHeight = scrollableContentRegionElement.querySelector('.bt-create-import-topic-screen-restore').getBoundingClientRect().height
    const { scrollTop } = scrollableContentRegionElement
    rerenderForCurrentState()
    scrollableContentRegionElement.scrollTop = scrollTop
  }

  function showOverview() {
    currentReviewingChildIndex = null
    isShowingFinalSummaryStage = true
    restoreSectionHeight = 0
    rerenderForCurrentState()
    scrollableContentRegionElement.scrollTop = 0
  }

  function describeRemovalQuestion({ name, formerName }) {
    if (!formerTopic) return "Are you sure you want to remove this detail from the topic you're creating?"
    const entryCount = (applicationState.userEntries || []).filter((oneEntry) => oneEntry.topicName === formerTopic.name
      && (oneEntry.details || []).some((oneDetail) => oneDetail.detailName === formerName)).length
    return `Remove ${name} from this topic?` + (entryCount === 0 ? '' : ' It stays in the '
      + (entryCount === 1 ? '1 entry that has it.' : entryCount + ' entries that have it.') + ' You can bring it back under Restore missing.')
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

    if (isChoosingDefaultTemplate) {
      screenContainer.appendChild(buildDefaultTemplatesStageContent(ownerDocument, loadAllDefaultTopicTemplates(), {
        onTemplateChosen(template) {
          isChoosingDefaultTemplate = false
          startWithTemplate(template)
          rerenderForCurrentState()
        },
        onBackRequested() {
          if (applicationState && applicationState.startsWithDefaultTemplates) {
            eventCallbacks.onCancelled()
            return
          }
          isChoosingDefaultTemplate = false
          rerenderForCurrentState()
        }
      }))
    } else if (currentFlowState.step === 'idle') {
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
        onDefaultTemplateButtonClicked() {
          isChoosingDefaultTemplate = true
          rerenderForCurrentState()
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
      const importStageBundle = buildImportStageContent(ownerDocument, {
        onSubmitImportRequested(effectiveJsonString) {
          dispatchFlowEvent({ type: 'IMPORT_FILE_SELECTED', json: effectiveJsonString })
          const validationResultForPastedJson = attemptToParseJsonStringAndValidate(effectiveJsonString)
          if (validationResultForPastedJson.valid) {
            const parsedTemplate = JSON.parse(effectiveJsonString)
            currentTemplateBeingReviewed = parsedTemplate
            currentReviewingChildIndex = null
            isShowingFinalSummaryStage = false
            dispatchFlowEvent({ type: 'VALIDATION_SUCCEEDED', template: parsedTemplate })
          } else {
            dispatchFlowEvent({ type: 'VALIDATION_FAILED', errors: validationResultForPastedJson.errors })
          }
        },
        onBackRequested() {
          if (applicationState && applicationState.startsWithImport) {
            if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') eventCallbacks.onCancelled()
            return
          }
          currentFlowState = createIdleState()
          rerenderForCurrentState()
        }
      })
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
            currentReviewingChildIndex = childCount > 0 && !formerTopic ? childCount - 1 : null
            rerenderForCurrentState()
          },
          onSaveRequested() {
            // Back keeps what was entered without checking it.
            const problemIndex = (currentTemplateBeingReviewed.children || []).findIndex((oneDetail, detailIndex) => describeDetailProblem(detailIndex))
            if (problemIndex !== -1) {
              currentReviewingChildIndex = problemIndex
              isShowingFinalSummaryStage = false
              rerenderForCurrentState()
              showError(describeDetailProblem(problemIndex))
              return
            }
            if (formerTopic) {
              askThenSaveChanges()
              return
            }
            const topicName = currentTemplateBeingReviewed.name
            if (listOtherTopicNames().includes(topicName)) {
              showError(`Cannot create Topic with duplicate name "${topicName}"`)
              return
            }
            askThenContinue({ message: SAVE_QUESTION_TEXT, positive: true }, performFlatteningAndCompleteSave)
          },
          onDetailRequested(detailIndex) {
            currentReviewingChildIndex = detailIndex
            isShowingFinalSummaryStage = false
            rerenderForCurrentState()
            scrollableContentRegionElement.scrollTop = 0
          },
          onRestoreRequested: restoreDetail,
          onAddDetailRequested() {
            currentTemplateBeingReviewed.children = (currentTemplateBeingReviewed.children || []).concat([{
              name: 'New Detail',
              enabledFields: { numeric: { enabled: false, defaultValue: 5 }, text: { enabled: false, defaultValue: '' } }
            }])
            currentReviewingChildIndex = currentTemplateBeingReviewed.children.length - 1
            isShowingFinalSummaryStage = false
            rerenderForCurrentState()
          },
          onCancelRequested() {
            if (formerTopic) {
              askThenLeaveChanges()
              return
            }
            askThenContinue({ message: 'Are you sure you want to cancel adding this topic? All progress will be lost.' }, function cancelTopic() {
              dispatchFlowEvent({ type: 'CANCEL' })
              if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
                eventCallbacks.onCancelled()
              }
            })
          }
        }, formerTopic ? { missingDetails: listMissingDetails(), restoreSectionHeight } : undefined)
        screenContainer.appendChild(summaryBundle.stageContainer)
      } else if (currentReviewingChildIndex === null) {
        const reviewParentBundle = buildReviewParentStageContent(
          ownerDocument,
          currentTemplateBeingReviewed,
          {
            onCancelRequested(reviewEditPayload) {
              if (formerTopic) {
                applyEditedTopic(reviewEditPayload)
                askThenLeaveChanges()
                return
              }
              dispatchFlowEvent({ type: 'CANCEL' })
              if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
                eventCallbacks.onCancelled()
              }
            },
            onColorButtonClicked(reviewEditPayload) {
              applyEditedTopic(reviewEditPayload)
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
              applyEditedTopic(reviewEditPayload)
              const topicNameProblem = describeTopicNameProblem()
              if (topicNameProblem) {
                showError(topicNameProblem)
                return
              }
              const childCount = (currentTemplateBeingReviewed.children || []).length
              if (childCount > 0 && !formerTopic) {
                currentReviewingChildIndex = 0
              } else {
                showOverview()
                return
              }
              rerenderForCurrentState()
            }
          },
          {
            isEditing: Boolean(formerTopic),
            explainsTopics: !formerTopic && (!applicationState || (applicationState.userEntries || []).length === 0),
            cancelLeadsHome: Boolean(applicationState && applicationState.cancelLeadsHome)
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
          totalDetailCount: childTemplateList.length,
          isEditing: Boolean(formerTopic)
        }, {
          onBackRequested(detailEditPayload) {
            applyEditedDetail(currentChildTemplate, detailEditPayload)
            if (formerTopic) {
              showOverview()
              return
            }
            if (currentReviewingChildIndex === 0) {
              currentReviewingChildIndex = null
            } else {
              currentReviewingChildIndex = currentReviewingChildIndex - 1
            }
            rerenderForCurrentState()
          },
          onNextRequested(detailEditPayload) {
            applyEditedDetail(currentChildTemplate, detailEditPayload)
            const detailProblem = describeDetailProblem(currentReviewingChildIndex)
            if (detailProblem) {
              showError(detailProblem)
              return
            }
            const nextChildIndex = currentReviewingChildIndex + 1
            if (nextChildIndex >= childTemplateList.length || formerTopic) {
              showOverview()
              return
            }
            currentReviewingChildIndex = nextChildIndex
            rerenderForCurrentState()
          },
          onRemoveDetailRequested() {
            if (childTemplateList.length <= 1) return
            askThenContinue({ message: describeRemovalQuestion(currentChildTemplate) }, function removeDetail() {
              childTemplateList.splice(currentReviewingChildIndex, 1)
              if (currentReviewingChildIndex >= childTemplateList.length || formerTopic) showOverview()
              else rerenderForCurrentState()
            })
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
