// Pure reducer for the topic-creation / topic-import flow.
// Ported verbatim from v1: migrane-tracker_t_stitch/src/topics/topicFlowStateMachine.ts
//
// Signature: (currentState, event) -> newState
// - No side effects, no mutation of inputs.
// - Unknown events for a given state are no-ops: the same state object is returned by reference.
//
// Note: v1's `useTopicFlow.ts` Vue composable is intentionally NOT ported here.
// v2 will rebuild a vanilla equivalent later when the UI views need it (Phase 5).

export function createIdleState() {
  return { step: 'idle' }
}

export function transitionTopicFlow(currentState, event) {
  switch (currentState.step) {
    case 'idle':
      switch (event.type) {
        case 'CREATE_NEW_TOPIC':
          return { step: 'loadingDefaultTemplate' }
        case 'IMPORT_TOPIC':
          return { step: 'waitingForImportFile' }
        default:
          return currentState
      }

    case 'loadingDefaultTemplate':
      switch (event.type) {
        case 'DEFAULT_TEMPLATE_LOADED':
          return { step: 'validatingTemplate', sourceJson: event.json }
        default:
          return currentState
      }

    case 'waitingForImportFile':
      switch (event.type) {
        case 'IMPORT_FILE_SELECTED':
          return { step: 'validatingTemplate', sourceJson: event.json }
        default:
          return currentState
      }

    case 'validatingTemplate':
      switch (event.type) {
        case 'VALIDATION_SUCCEEDED':
          return { step: 'reviewingTopic', template: event.template }
        case 'VALIDATION_FAILED':
          return { step: 'validationFailed', errors: event.errors }
        default:
          return currentState
      }

    case 'validationFailed':
      switch (event.type) {
        case 'CANCEL':
          return { step: 'idle' }
        case 'IMPORT_TOPIC':
          return { step: 'waitingForImportFile' }
        default:
          return currentState
      }

    case 'reviewingTopic':
      switch (event.type) {
        case 'CONFIRM_TOPIC':
          return { step: 'flatteningTemplate', template: currentState.template }
        case 'CANCEL':
          return { step: 'idle' }
        default:
          return currentState
      }

    case 'flatteningTemplate':
      switch (event.type) {
        case 'FLATTENING_COMPLETED':
          return { step: 'topicReadyToSave', flattenedDefinitions: event.flattenedDefinitions }
        default:
          return currentState
      }

    case 'topicReadyToSave':
      switch (event.type) {
        case 'SAVE_COMPLETED':
          return { step: 'topicSaved', flattenedDefinitions: currentState.flattenedDefinitions }
        case 'CANCEL':
          return { step: 'idle' }
        default:
          return currentState
      }

    case 'topicSaved':
      switch (event.type) {
        case 'CANCEL':
          return { step: 'idle' }
        default:
          return currentState
      }

    default:
      return currentState
  }
}
