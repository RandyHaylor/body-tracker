// Routing dispatcher. Given a screen name, mounts the corresponding
// view into the application shell's main region and supplies event
// callbacks that re-route by calling `transitionToScreen`. Unknown or
// not-yet-implemented target screens render a small placeholder div.
//
// All view render functions are injected so the module is unit-testable
// without pulling in real DOM-heavy view code. The caller (bootApplication)
// supplies the real renderers.

import newUserTutorial from '../../tutorials/newUser.tutorial.json' with { type: 'json' }
import { filterRootTopicsFromUserTopicList } from '../../topics/filterRootTopicsFromUserTopicList.js'
import { loginWithPasscodeAndLoadDecryptedUserData } from '../../persistence/loginWithPasscodeAndLoadDecryptedUserData.js'
import { createCsvArchiveFile } from '../../csv/createCsvArchiveFile.js'
import { createDefaultDeviceSpecificUserSettings } from '../../persistence/createDefaultDeviceSpecificUserSettings.js'
import { createEncryptedUserDataFile } from '../../persistence/createEncryptedUserDataFile.js'
import { openEncryptedRecord } from '../../persistence/openEncryptedRecord.js'
import { replaceStoredUserDataWithEncryptedRecord } from '../../persistence/replaceStoredUserDataWithEncryptedRecord.js'
import { saveDeviceSpecificUserSettings } from '../../persistence/saveDeviceSpecificUserSettings.js'
import { recordCorrectPasscodeAttemptToResetWipeCounter } from '../../security/recordWrongPasscodeAttemptAndCheckForWipeThreshold.js'
import { getDeviceSpecificUserSettings } from '../../persistence/getDeviceSpecificUserSettings.js'
import { loadDecryptedUserDataFromIndexedDbWithPasscode } from '../../persistence/loadDecryptedUserDataFromIndexedDbWithPasscode.js'
import { saveDecryptedUserDataToIndexedDbWithPasscode } from '../../persistence/saveDecryptedUserDataToIndexedDbWithPasscode.js'
import { checkWhetherPasscodesAreEqual } from '../../security/checkWhetherPasscodesAreEqual.js'
import { getEncryptedUserDataSessionPasscode } from '../../persistence/getEncryptedUserDataSessionPasscode.js'
import { readSessionPasscodeState } from '../../persistence/encryptedUserDataSessionPasscodeState.js'
import { endUserSession } from '../endUserSession.js'
import { disableGoogleDriveSync } from '../../persistence/disableGoogleDriveSync.js'
import { runUserDataStorageTaskExclusively } from '../../persistence/runUserDataStorageTaskExclusively.js'
import { askAboutDriveData } from '../askAboutDriveData.js'
import { askSyncQuestion } from '../askSyncQuestion.js'
import { importFromGoogleDrive } from '../importFromGoogleDrive.js'
import { offerStoredDataAsFile } from '../offerStoredDataAsFile.js'
import { restoreDriveBackup } from '../restoreDriveBackup.js'
import { syncWithGoogleDriveInBackground } from '../syncWithGoogleDriveInBackground.js'
import { forgetActiveDriveFile } from '../../deviceSwitching/forgetActiveDriveFile.js'
import { listDriveBackups } from '../../deviceSwitching/listDriveBackups.js'
import { changeValuesInOneTransaction } from '../../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { applyAppearance } from '../../options/applyAppearance.js'
import { readAppSettings } from '../../options/readAppSettings.js'
import { writeAppSettingsIntoDeviceSettings } from '../../options/writeAppSettingsIntoDeviceSettings.js'
import { changePasscode } from '../../persistence/changePasscode.js'
import { readDriveSyncState } from '../../persistence/readDriveSyncState.js'
import { checkGoogleDriveSignIn } from '../checkGoogleDriveSignIn.js'
import { renewGoogleSignInDuringTap } from '../renewGoogleSignInDuringTap.js'
import { setGoogleDriveBackupStatus } from '../../googleDrive/googleDriveBackupStatusState.js'
import { signInWithGoogleForEnablingDriveSyncContext } from '../../auth/signInWithGoogleForEnablingDriveSyncContext.js'
import { renderSignInAgainOverlay } from '../../ui/widgets/signInAgainOverlay/renderSignInAgainOverlay.js'
import { formatMergeReport } from '../../ui/formatting/formatMergeReport.js'
import { renderOpenEntriesPopOver } from '../../ui/widgets/openEntriesPopOver/renderOpenEntriesPopOver.js'
import { renderInfoMessageOverlay } from '../../ui/widgets/infoMessageOverlay/renderInfoMessageOverlay.js'
import { renderConfirmationOverlay } from '../../ui/widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderErrorBubbleOverlay } from '../../ui/widgets/errorBubbleOverlay/renderErrorBubbleOverlay.js'
import { createMenstrualCycleFromPreset } from '../../cycles/createMenstrualCycleFromPreset.js'
import { buildCycleEntryFromPickedReading } from '../../cycles/buildCycleEntryFromPickedReading.js'
import { estimateMenstrualCycleStatusForDate } from '../../cycles/estimateMenstrualCycleStatusForDate.js'
import { mergeUserData } from '../../merge/mergeUserData.js'
import { noteChangesInUserData } from '../../merge/noteChangesInUserData.js'
import { askOpenMergeQuestions } from '../askOpenMergeQuestions.js'
import { answerCloseStarts } from '../../cycles/answerCloseStarts.js'
import notHavingPeriods from '../../policy/notHavingPeriods.json' with { type: 'json' }
import { answerMissedPeriods } from '../../cycles/answerMissedPeriods.js'
import { attachRecordedBreaks } from '../../cycles/attachRecordedBreaks.js'
import { changeNotHavingPeriods } from '../../cycles/changeNotHavingPeriods.js'
import { findRecordedBreakOnDate } from '../../cycles/findRecordedBreakOnDate.js'
import { applyLoggedFlowToPeriods } from '../../cycles/applyLoggedFlowToPeriods.js'
import { confirmBleedingAsPeriod } from '../../cycles/confirmBleedingAsPeriod.js'
import { addTopicToUserData } from '../../topics/addTopicToUserData.js'
import { applyTopicChangesToUserData } from '../../topics/applyTopicChangesToUserData.js'
import { listMissingTopics } from '../../topics/listMissingTopics.js'
import { restoreTopicInUserData } from '../../topics/restoreTopicInUserData.js'
import { listOpenEntriesOfTopic } from '../../topics/listOpenEntriesOfTopic.js'
import { readTemperatureUnit } from '../../temperature/readTemperatureUnit.js'
import { offerFileForDownload } from '../../report/offerFileForDownload.js'
import { markFlowAsNotPartOfPeriod } from '../../cycles/markFlowAsNotPartOfPeriod.js'
import { markPeriodAsOutlier } from '../../cycles/markPeriodAsOutlier.js'
import { removeCycleFromUserData } from '../../cycles/removeCycleFromUserData.js'
import { enterPeriodStartsFromSetup } from '../../cycles/enterPeriodStartsFromSetup.js'
import { fillGapsBesideNewStarts } from '../../cycles/fillGapsBesideNewStarts.js'
import { findCloseStartsToAskAbout } from '../../cycles/findCloseStartsToAskAbout.js'
import { listFlowDatesFromCycleEntries } from '../../cycles/listFlowDatesFromCycleEntries.js'
import { listUnusualCyclesToAskAbout } from '../../cycles/listUnusualCyclesToAskAbout.js'
import { listCyclePhases } from '../../cycles/listCyclePhases.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { logProblem } from '../../logging/logProblem.js'
import { logStep } from '../../logging/logStep.js'

const NOT_SAVED_MESSAGE_TEXT = 'Not saved. Your phone could not store this change. Tap here, then try again.'
const DISABLE_DRIVE_SYNC_QUESTION_TEXT = 'Are you sure? Your data will no longer be reliably stored. You must manually export your data going forward or risk losing it.'

function showThatChangeIsNotSaved(context) {
  const removeErrorOverlay = renderErrorBubbleOverlay(
    context.mountElement,
    { errorMessage: NOT_SAVED_MESSAGE_TEXT },
    { onDismissed() { removeErrorOverlay() } }
  )
}

// Asks first: without sync, only manual exports are left as a backup.
function askThenDisableGoogleDriveSync(context, continueWhenDisabled) {
  const removeQuestion = renderConfirmationOverlay(context.mountElement, { message: DISABLE_DRIVE_SYNC_QUESTION_TEXT }, {
    async onConfirmed() {
      removeQuestion()
      try {
        await disableGoogleDriveSync()
        await reloadDeviceSpecificSettingsIntoApplicationState(context.applicationState)
      } catch (saveError) {
        logProblem('Turning off Google Drive sync failed', saveError)
        showThatChangeIsNotSaved(context)
        return
      }
      continueWhenDisabled()
    },
    onCancelled() { removeQuestion() }
  })
}

// The one way screens change user data: apply the change, save it encrypted
// under the session passcode, and only then go on. buildPartialUpdate gets the
// latest user data and returns the fields to replace. What changed is noted with
// it (see noteChangesInUserData). After a save, a sync
// with Google Drive starts in the background. If the save fails, nothing changes in
// memory, the user stays on the screen and is told. The tap that saves also renews
// Google's sign-in if it has run out.
function saveUserDataChangeThenContinue(context, buildPartialUpdate, continueAfterSave, continueAfterFailure) {
  return saveUserDataThenContinue(context, (latestUserData) => noteChangesInUserData(
    latestUserData, { ...latestUserData, ...buildPartialUpdate(latestUserData) },
    { currentTime: new Date().toISOString(), generateIdentifier: () => globalThis.crypto.randomUUID() }
  ), continueAfterSave, continueAfterFailure)
}

// The same for user data that is complete already: after a merge, with the change
// times of both sides.
async function saveUserDataThenContinue(context, buildUserData, continueAfterSave, continueAfterFailure = () => {}) {
  const applicationState = context.applicationState
  if (!applicationState || !applicationState.userData) {
    continueAfterSave()
    return
  }
  let sessionEndedMeanwhile = false
  try {
    const savingChange = runUserDataStorageTaskExclusively(async function saveChangedUserData() {
      const sessionPasscode = getEncryptedUserDataSessionPasscode()
      const updatedUserData = buildUserData(applicationState.userData)
      await saveDecryptedUserDataToIndexedDbWithPasscode(updatedUserData, sessionPasscode)
      // Logged out or wiped during the save: keep decrypted data out of memory.
      sessionEndedMeanwhile = readSessionPasscodeState() !== sessionPasscode
      if (!sessionEndedMeanwhile) populateApplicationStateWithDecryptedUserData(applicationState, updatedUserData)
    })
    renewGoogleSignInThenSync(context)
    await savingChange
  } catch (saveError) {
    logProblem('The change was not saved', saveError)
    continueAfterFailure()
    showThatChangeIsNotSaved(context)
    return
  }
  if (sessionEndedMeanwhile) {
    logStep('Saved, but logged out meanwhile')
    return
  }
  startSyncInBackground(context)
  continueAfterSave()
}

// changedCycleFields: the fields to replace, or a function that gets the latest
// cycle and user data and returns them. cycleEntries among them are the user
// data's: a change to a period can also change a mark on its flow.
function saveCycleChangeThenContinue(context, cycleIdentifier, changedCycleFields, continueAfterSave) {
  return saveUserDataChangeThenContinue(context, (latestUserData) => {
    const changedUserData = {}
    changedUserData.userCycles = readArrayOrEmpty(latestUserData.userCycles).map((oneUserCycle) => {
      if (oneUserCycle.id !== cycleIdentifier) return oneUserCycle
      const { cycleEntries, ...fieldsToReplace } = typeof changedCycleFields === 'function'
        ? changedCycleFields(attachRecordedBreaks(oneUserCycle, latestUserData.cycleEntries), latestUserData)
        : changedCycleFields
      if (cycleEntries) changedUserData.cycleEntries = cycleEntries
      return { ...oneUserCycle, ...fieldsToReplace }
    })
    return changedUserData
  }, continueAfterSave)
}

// The estimates are saved already, so only another answer than "keep" is.
function askAboutMissedPeriodsOrContinue(context, cycleIdentifier, missedPeriods, continueAfterwards) {
  if (!missedPeriods) {
    continueAfterwards()
    return
  }
  const removeQuestion = context.renderFunctions.renderMissedPeriodsQuestion(context.mountElement, { missedPeriods }, {
    onAnswered(answers) {
      function closeQuestionThenContinue() {
        removeQuestion()
        continueAfterwards()
      }
      if (answers.every((oneAnswer) => oneAnswer.answer === 'keep')) {
        closeQuestionThenContinue()
        return
      }
      saveCycleChangeThenContinue(context, cycleIdentifier, (latestCycle, { cycleEntries }) => (
        answerMissedPeriods(latestCycle, answers, readArrayOrEmpty(cycleEntries))
      ), closeQuestionThenContinue)
    }
  })
}

// Start dates too close together that the user has not answered yet, one group after
// the other. They are saved already.
function askAboutCloseStartsOrContinue(context, cycleIdentifier, continueAfterwards) {
  const latestCycle = findUserCycle(context, cycleIdentifier)
  const closeStarts = latestCycle ? findCloseStartsToAskAbout(latestCycle) : null
  if (!closeStarts) {
    continueAfterwards()
    return
  }
  const removeQuestion = context.renderFunctions.renderCloseStartDatesQuestion(context.mountElement, {
    closeStarts, flowDates: listFlowDatesFromCycleEntries(readCycleEntriesFromApplicationState(context.applicationState), cycleIdentifier)
  }, {
    onAnswered(answers) {
      saveCycleChangeThenContinue(context, cycleIdentifier, (cycleToChange, { cycleEntries }) => (
        answerCloseStarts(cycleToChange, answers, readArrayOrEmpty(cycleEntries))
      ), function askAboutNextGroup() {
        removeQuestion()
        askAboutCloseStartsOrContinue(context, cycleIdentifier, continueAfterwards)
      })
    }
  })
}

// Whether the length of a cycle was unusual, one cycle after the other.
function askAboutUnusualCyclesOrContinue(context, cycleIdentifier, [cycleToAskAbout, ...otherCycles], continueAfterwards) {
  if (!cycleToAskAbout) {
    continueAfterwards()
    return
  }
  const removeQuestion = context.renderFunctions.renderUnusualCycleQuestion(context.mountElement, { cycleToAskAbout }, {
    onAnswered(isUnusual) {
      function askAboutNextCycle() {
        removeQuestion()
        askAboutUnusualCyclesOrContinue(context, cycleIdentifier, otherCycles, continueAfterwards)
      }
      if (!isUnusual) {
        askAboutNextCycle()
        return
      }
      saveCycleChangeThenContinue(context, cycleIdentifier, (latestCycle) => ({
        periods: markPeriodAsOutlier(latestCycle.periods, cycleToAskAbout.periodStartDate, true)
      }), askAboutNextCycle)
    }
  })
}

// After the user entered start dates, which are saved as entered: asks about those
// too close together, then about periods that may be missing, then about cycles of an
// unusual length (user, 2026-12-27).
//   cycleBefore: the cycle before they were entered
function askAboutEnteredStartsThenContinue(context, cycleIdentifier, cycleBefore, continueAfterwards) {
  askAboutCloseStartsOrContinue(context, cycleIdentifier, function fillGaps() {
    let missedPeriodsToAskAbout = []
    saveCycleChangeThenContinue(context, cycleIdentifier, (latestCycle) => {
      const { missedPeriods, ...changedFields } = fillGapsBesideNewStarts(cycleBefore, latestCycle)
      missedPeriodsToAskAbout = missedPeriods
      return changedFields
    }, askAboutNextGap)

    function askAboutNextGap() {
      const [missedPeriods, ...otherGaps] = missedPeriodsToAskAbout
      if (missedPeriods) {
        missedPeriodsToAskAbout = otherGaps
        askAboutMissedPeriodsOrContinue(context, cycleIdentifier, missedPeriods, askAboutNextGap)
        return
      }
      // A real date entered for an estimate can be too close to another one as well.
      askAboutCloseStartsOrContinue(context, cycleIdentifier, function askAboutLengths() {
        const latestCycle = findUserCycle(context, cycleIdentifier)
        askAboutUnusualCyclesOrContinue(
          context, cycleIdentifier, latestCycle ? listUnusualCyclesToAskAbout(cycleBefore, latestCycle) : [], continueAfterwards
        )
      })
    }
  })
}

// Saves changed readings together with what they mean for the cycle's periods.
// Flow that may be a period but does not fit the pattern is saved first; then
// the user is asked about it, and after a Yes about what follows from it (see
// askAboutEnteredStartsThenContinue). After a period was added without asking, the
// user may be asked about estimated ones before it, or whether the cycle leading up
// to it was unusual.
function saveCycleEntriesThenContinue(context, cycleIdentifier, { changeCycleEntries, savedFlowEntry, markWasTakenOff }, continueAfterSave) {
  let bleedingToAskAbout = null
  let cycleToAskAbout = null
  let missedPeriodsToAskAbout = null
  let isNotHavingPeriods = false
  let periodsAfterSave = []
  return saveUserDataChangeThenContinue(context, (latestUserData) => {
    let cycleEntries = changeCycleEntries(readArrayOrEmpty(latestUserData.cycleEntries))
    const userCycles = readArrayOrEmpty(latestUserData.userCycles).map((oneUserCycle) => {
      if (oneUserCycle.id !== cycleIdentifier) return oneUserCycle
      const flowResult = applyLoggedFlowToPeriods(oneUserCycle, cycleEntries, savedFlowEntry, { markWasTakenOff })
      cycleEntries = flowResult.cycleEntries
      bleedingToAskAbout = flowResult.bleedingToAskAbout
      cycleToAskAbout = flowResult.cycleToAskAbout
      missedPeriodsToAskAbout = flowResult.missedPeriodsToAskAbout
      periodsAfterSave = flowResult.periods
      const coveringBreak = bleedingToAskAbout && findRecordedBreakOnDate(attachRecordedBreaks(oneUserCycle, cycleEntries), bleedingToAskAbout.startDate)
      isNotHavingPeriods = Boolean(coveringBreak) && coveringBreak.endDate === null
      return { ...oneUserCycle, periods: flowResult.periods, breaks: flowResult.breaks }
    })
    return { cycleEntries, userCycles }
  }, function askOrContinue() {
    if (!bleedingToAskAbout) {
      askAboutAddedPeriod()
      return
    }
    const removeWizard = context.renderFunctions.renderPeriodQuestionWizard(context.mountElement, {
      bleeding: bleedingToAskAbout, periods: periodsAfterSave, isNotHavingPeriods
    }, {
      onPeriodConfirmed(startDate) {
        const cycleBefore = findUserCycle(context, cycleIdentifier)
        saveAnswer((latestCycle, { cycleEntries }) => (
          confirmBleedingAsPeriod(latestCycle, bleedingToAskAbout, startDate, readArrayOrEmpty(cycleEntries))
        ), () => askAboutEnteredStartsThenContinue(context, cycleIdentifier, cycleBefore, continueAfterSave))
      },
      onPeriodDenied() {
        saveAnswer((latestCycle, { cycleEntries }) => ({
          cycleEntries: markFlowAsNotPartOfPeriod(cycleEntries, cycleIdentifier, bleedingToAskAbout, true)
        }), continueAfterSave)
      }
    })
    function saveAnswer(buildCycleFields, continueAfterAnswer) {
      saveCycleChangeThenContinue(context, cycleIdentifier, buildCycleFields, function closeWizardThenContinue() {
        removeWizard()
        continueAfterAnswer()
      })
    }
  })

  function askAboutAddedPeriod() {
    askAboutMissedPeriodsOrContinue(context, cycleIdentifier, missedPeriodsToAskAbout, () => (
      askAboutCloseStartsOrContinue(context, cycleIdentifier, () => (
        askAboutUnusualCyclesOrContinue(context, cycleIdentifier, cycleToAskAbout ? [cycleToAskAbout] : [], continueAfterSave)
      ))
    ))
  }
}

// The tutorial asks about Drive sync, so home does not ask again.
async function rememberThatDriveQuestionIsAsked() {
  await saveDeviceSpecificUserSettings({
    ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()), newUserVisitedHome: true
  })
}

function findMenstrualCycle(cycles) {
  return readArrayOrEmpty(cycles).find((oneCycle) => oneCycle.createdFromPreset === 'Menstrual Cycle')
}

// Only one Menstrual Cycle for now: an existing one is used again, also one
// that was removed with its data kept. Calls
// continueAfterAdding(cycleId, { wasRestored }).
function addMenstrualCycleThenContinue(context, continueAfterAdding) {
  const { userCycles, removedCycles } = context.applicationState.userData || {}
  const existingCycle = findMenstrualCycle(userCycles)
  if (existingCycle) {
    continueAfterAdding(existingCycle.id, { wasRestored: false })
    return
  }
  const removedCycle = findMenstrualCycle(removedCycles)
  if (removedCycle) {
    saveUserDataChangeThenContinue(context, (latestUserData) => ({
      userCycles: readArrayOrEmpty(latestUserData.userCycles).concat([removedCycle]),
      removedCycles: readArrayOrEmpty(latestUserData.removedCycles).filter((oneCycle) => oneCycle.id !== removedCycle.id)
    }), () => continueAfterAdding(removedCycle.id, { wasRestored: true }))
    return
  }
  const createdCycle = createMenstrualCycleFromPreset({
    generateIdentifier: () => globalThis.crypto.randomUUID(),
    createdAtIsoTimestamp: new Date().toISOString()
  })
  saveUserDataChangeThenContinue(context, (latestUserData) => ({
    userCycles: readArrayOrEmpty(latestUserData.userCycles).concat([createdCycle])
  }), () => continueAfterAdding(createdCycle.id, { wasRestored: false }))
}

// A cycle that comes back with its kept data is already set up.
function trackCycleThenSetUp(context) {
  addMenstrualCycleThenContinue(context, function setUpUnlessRestored(cycleId, { wasRestored }) {
    if (wasRestored) context.transitionToScreen('home', {})
    else context.transitionToScreen('cycleTour', { cycleId })
  })
}

// What was deleted on one device and changed on another, then start dates of periods
// too close together. Home is shown anew after an answer, as it can change what is there.
function askWhatMergeLeftOpen(context) {
  const { applicationState } = context
  const thisVisit = {}
  applicationState.homeVisit = thisVisit
  const checkWhetherHomeIsOpen = () => applicationState.homeVisit === thisVisit && applicationState.currentScreenName === 'home'
  const showHomeAnew = () => { if (checkWhetherHomeIsOpen()) context.transitionToScreen('home', {}) }
  askOpenMergeQuestions(context, {
    checkWhetherHomeIsOpen,
    saveAnswer: (...saveArguments) => saveUserDataChangeThenContinue(context, ...saveArguments)
  }, function askAboutCloseStarts({ isAnythingSaved }) {
    if (isAnythingSaved) {
      showHomeAnew()
      return
    }
    const cycleToAskAbout = readUserCyclesFromApplicationState(applicationState).find(findCloseStartsToAskAbout)
    if (cycleToAskAbout) askAboutCloseStartsOrContinue(context, cycleToAskAbout.id, showHomeAnew)
  })
}

// Changes from Google Drive are in memory before any other save can start: otherwise
// that save would overwrite them.
function buildDriveDataReceiver(context) {
  return async function receiveDriveData(storedUserData) {
    const { applicationState } = context
    // Logged out meanwhile.
    if (!applicationState.userData) return
    populateApplicationStateWithDecryptedUserData(applicationState, storedUserData)
    await reloadDeviceSpecificSettingsIntoApplicationState(applicationState)
  }
}

// Silent if the data is the same (user, 2026-12-27). What the user has to decide is
// asked on Home, also later: the status there leads to it.
function startSyncInBackground(context) {
  const { applicationState } = context
  const receiveDriveData = buildDriveDataReceiver(context)
  return syncWithGoogleDriveInBackground(applicationState, {
    async onDataStored(storedUserData) {
      await receiveDriveData(storedUserData)
      // Home would otherwise keep showing the data from before the merge.
      if (applicationState.userData && applicationState.currentScreenName === 'home') context.transitionToScreen('home', {})
    },
    onQuestionWaiting() {
      if (applicationState.currentScreenName === 'home' && !applicationState.driveQuestionIsPutOff) context.transitionToScreen('home', {})
    }
  })
}

// The question stays open behind the status until it is answered.
async function askAboutDriveDataOnHome(context, checkWhetherScreenIsOpen) {
  const { applicationState } = context
  const answer = await askAboutDriveData(context, applicationState.driveComparison, {
    checkWhetherScreenIsOpen, onDataStored: buildDriveDataReceiver(context)
  })
  if (answer === 'notNow') {
    applicationState.driveQuestionIsPutOff = true
    // What else there is to ask comes now.
    context.transitionToScreen('home', {})
    return
  }
  applicationState.driveComparison = null
  startSyncInBackground(context)
  if (checkWhetherScreenIsOpen()) context.transitionToScreen('home', {})
}

function showDriveStatusQuestion(context, backupStatus, checkWhetherScreenIsOpen) {
  if (backupStatus === 'question_waiting') {
    if (context.applicationState.driveComparison) askAboutDriveDataOnHome(context, checkWhetherScreenIsOpen)
    else syncNow(context)
    return
  }
  const questionName = backupStatus === 'storage_full' ? 'driveIsFull' : 'driveFileOfOtherVersion'
  // Afterwards it looks again: there may be room by now, or the app was updated.
  askSyncQuestion(context, { questionName }, { checkWhetherScreenIsOpen }).then(() => startSyncInBackground(context))
}

// After the next unlock or login, also those answered with "Decide later".
function askMergeQuestionsAgain(applicationState) {
  if (!applicationState) return
  applicationState.mergeQuestionsPutOff = []
  applicationState.driveQuestionIsPutOff = false
  applicationState.driveSignInIsPutOff = false
}

// Within a tap that needs a sync. Without it, or if it does not work, everything goes on
// as usual: the sync that follows then finds out that a sign-in is needed.
function renewGoogleSignInThenSync(context, { userAsksForSync = false } = {}) {
  renewGoogleSignInDuringTap(context.applicationState, {
    userAsksForSync, onSignedIn() { if (context.applicationState.userData) startSyncInBackground(context) }
  })
}

// Asked for on Home. Sync stays on, whatever comes of it.
function syncNow(context) {
  if (!context.applicationState.userData) return
  setGoogleDriveBackupStatus('checking')
  startSyncInBackground(context)
}

function signInToGoogleAgainThenSync(context) {
  renderSignInAgainOverlay(context.mountElement, {
    requestSignIn: () => signInWithGoogleForEnablingDriveSyncContext({ isSigningInAgain: true })
  }, {
    async onSignedIn() {
      context.applicationState.driveSignInIsPutOff = false
      await reloadDeviceSpecificSettingsIntoApplicationState(context.applicationState)
      syncNow(context)
    }
  })
}

// The data of a file takes the place of the stored data, and its passcode opens
// the app from then on. Rejects, with nothing changed, when that does not work.
// With sync on, the file on Drive is replaced too, and kept as a copy, but only in the
// version that this device has seen. Before, the latest changes go up, so that they are
// in that copy.
async function replaceDataWithFileThenGoHome(context, encryptedRecord, passcode) {
  if (context.applicationState.userData) await startSyncInBackground(context)
  const { version } = await readDriveSyncState()
  const loadedUserData = await replaceStoredUserDataWithEncryptedRecord(encryptedRecord, passcode, {
    driveSyncState: { recordOnDrive: null, replacementAgreed: version ? { version, keepsCopy: true } : null }
  })
  recordCorrectPasscodeAttemptToResetWipeCounter()
  await reloadDeviceSpecificSettingsIntoApplicationState(context.applicationState)
  populateApplicationStateWithDecryptedUserData(context.applicationState, loadedUserData)
  startSyncInBackground(context)
  context.transitionToScreen('home', {})
}

// Data from before a restore can bring back what was deleted since, so a file is
// offered first. Resolves to whether to go on.
async function askBeforeMergingFormerData(context, fileUserData) {
  const deviceData = context.applicationState.userData
  const isFormerData = readArrayOrEmpty(deviceData.formerDataIds).includes(fileUserData.dataId)
    || readArrayOrEmpty(fileUserData.formerDataIds).includes(deviceData.dataId)
  if (!isFormerData) return true
  const { answer } = await askSyncQuestion(context, { questionName: 'mergeFormerData' }, {
    checkWhetherScreenIsOpen: () => context.applicationState.currentScreenName === 'importUserDataFile',
    async doAnswer({ answer: chosenAnswer }) { if (chosenAnswer === 'saveBackup') await offerStoredDataAsFile(context) }
  })
  return answer !== 'cancel'
}

async function mergeFileDataThenGoHome(context, fileUserData) {
  if (!await askBeforeMergingFormerData(context, fileUserData)) return undefined
  let mergeReport = null
  return saveUserDataThenContinue(context, (latestUserData) => {
    const mergeResult = mergeUserData(latestUserData, fileUserData)
    mergeReport = mergeResult.report
    return mergeResult.mergedData
  }, () => context.transitionToScreen('home', { mergeReport }))
}

function readArrayOrEmpty(maybeArray) {
  return Array.isArray(maybeArray) ? maybeArray : []
}

function readTodayLocalCalendarDate() {
  return convertIsoTimestampToLocalCalendarDateString(new Date().toISOString())
}

function readUserCyclesFromApplicationState(applicationState) {
  const storedUserCycles = applicationState && applicationState.userData && applicationState.userData.userCycles
  return readArrayOrEmpty(storedUserCycles).map((oneUserCycle) => attachRecordedBreaks(oneUserCycle, readCycleEntriesFromApplicationState(applicationState)))
}

function findUserCycle(context, cycleIdentifier) {
  return readUserCyclesFromApplicationState(context.applicationState).find((oneUserCycle) => oneUserCycle.id === cycleIdentifier)
}

function readCycleEntriesFromApplicationState(applicationState) {
  const storedCycleEntries = applicationState && applicationState.userData && applicationState.userData.cycleEntries
  return Array.isArray(storedCycleEntries) ? storedCycleEntries : []
}

function buildCycleWidgetsForTodayFromApplicationState(applicationState) {
  const allCycleEntries = readCycleEntriesFromApplicationState(applicationState)
  return readUserCyclesFromApplicationState(applicationState).map((oneUserCycle) => ({
    cycle: oneUserCycle,
    cycleStatus: estimateMenstrualCycleStatusForDate(allCycleEntries, oneUserCycle, readTodayLocalCalendarDate())
  }))
}

function populateApplicationStateWithDecryptedUserData(applicationState, decryptedUserData) {
  if (!applicationState || !decryptedUserData) return
  applicationState.userData = decryptedUserData
  applicationState.rootTopics = filterRootTopicsFromUserTopicList(decryptedUserData.userTopics)
}

// Home and the app menu read the Drive sync state from memory.
async function reloadDeviceSpecificSettingsIntoApplicationState(applicationState) {
  applicationState.deviceSpecificSettings = await getDeviceSpecificUserSettings()
}

// Temperature unit, light or dark, and colors come with the data. The device keeps a
// copy, which the login screen and all others read.
async function takeOverTravelingSettings(applicationState) {
  try {
    if (Object.keys(readAppSettings(applicationState.userData?.appSettings)).length === 0) return
    const { userData } = applicationState
    await changeValuesInOneTransaction([{
      key: 'device-specific-user-settings', buildValue: (storedSettings) => writeAppSettingsIntoDeviceSettings(storedSettings, userData)
    }])
    await reloadDeviceSpecificSettingsIntoApplicationState(applicationState)
    applyAppearance(document, applicationState.deviceSpecificSettings)
  } catch (saveError) {
    logProblem('The settings that came with the data were not stored', saveError)
  }
}

// After the passcode opened the data.
async function openHomeWithData(context, decryptedUserData) {
  populateApplicationStateWithDecryptedUserData(context.applicationState, decryptedUserData)
  renewGoogleSignInThenSync(context)
  await takeOverTravelingSettings(context.applicationState)
  context.applicationState.lastDriveSyncTimestamp = (await readDriveSyncState()).lastSyncTimestamp
  startSyncInBackground(context)
  context.transitionToScreen('home', { decryptedUserData })
}

// Removes a root topic and its detail definitions (childPropertyIds).
// Entries are kept: reports list every symptom in the data, including
// symptoms whose topic was removed.
function filterOutTopicAndItsDetails(userTopics, rootTopicIdentifierToRemove) {
  const rootTopicToRemove = userTopics.find((oneTopic) => oneTopic && oneTopic.id === rootTopicIdentifierToRemove)
  const identifiersToRemove = new Set([rootTopicIdentifierToRemove].concat(
    readArrayOrEmpty(rootTopicToRemove && rootTopicToRemove.childPropertyIds)
  ))
  return userTopics.filter((oneTopic) => !(oneTopic && identifiersToRemove.has(oneTopic.id)))
}

// The entries of a topic without an end, over home; false if there are none.
// After one is hidden or deleted, home opens again with what is left.
function showOpenEntriesOfTopic(context, topic) {
  const { userData, deviceSpecificSettings } = context.applicationState
  const openEntries = listOpenEntriesOfTopic(readArrayOrEmpty(userData && userData.userEntries), topic.id)
  if (openEntries.length === 0) return false
  function changeEntriesThenShowRest(changeEntries) {
    saveUserDataChangeThenContinue(
      context, (latestUserData) => ({ userEntries: changeEntries(readArrayOrEmpty(latestUserData.userEntries)) }),
      () => context.transitionToScreen('home', { topicWithOpenEntries: topic })
    )
  }
  renderOpenEntriesPopOver(context.mountElement, { topic, openEntries, temperatureUnit: readTemperatureUnit(deviceSpecificSettings) }, {
    onNewRequested() { context.transitionToScreen('entryCreation', { topic }) },
    onEntryRequested(entry) { context.transitionToScreen('entryEditOverlay', { entry, returnTo: { screenName: 'home', transitionParameters: {} } }) },
    onHideRequested(entry) {
      changeEntriesThenShowRest((latestEntries) => latestEntries
        .map((oneEntry) => (oneEntry.id === entry.id ? { ...oneEntry, isHiddenFromOpenList: true } : oneEntry)))
    },
    onDeleteRequested(entry) { changeEntriesThenShowRest((latestEntries) => latestEntries.filter((oneEntry) => oneEntry.id !== entry.id)) }
  })
  return true
}

function buildEntryCreationApplicationStateForTopic(applicationState, selectedTopicForEntry) {
  const allUserTopicsArray = (applicationState && applicationState.userData && Array.isArray(applicationState.userData.userTopics))
    ? applicationState.userData.userTopics
    : []
  const allUserEntriesArray = (applicationState && applicationState.userData && Array.isArray(applicationState.userData.userEntries))
    ? applicationState.userData.userEntries
    : []
  const childDetailDefinitionsForTopic = []
  if (selectedTopicForEntry && Array.isArray(selectedTopicForEntry.childPropertyIds)) {
    for (const oneChildPropertyId of selectedTopicForEntry.childPropertyIds) {
      const matchingChildTopic = allUserTopicsArray.find(function findById(oneTopic) {
        return oneTopic && oneTopic.id === oneChildPropertyId
      })
      if (matchingChildTopic) childDetailDefinitionsForTopic.push(matchingChildTopic)
    }
  }
  return Object.assign({}, applicationState, {
    topic: selectedTopicForEntry,
    details: childDetailDefinitionsForTopic,
    userEntries: allUserEntriesArray
  })
}

function mountPlaceholder(mountElement, placeholderClassName, placeholderText) {
  const placeholderElement = mountElement.ownerDocument.createElement('div')
  placeholderElement.className = placeholderClassName
  placeholderElement.textContent = placeholderText
  mountElement.appendChild(placeholderElement)
}

const SCREEN_DISPATCH_TABLE = {
  intro: function dispatchIntro(context) {
    context.renderFunctions.renderIntroScreen(context.mountElement, context.applicationState, {
      onUserChoseExistingUserPath() { context.transitionToScreen('login', {}) },
      onUserChoseNewUserPath() { context.transitionToScreen('passcodeCreation', {}) },
      onUserChoseNewUserPathAfterAcknowledgingExistingDataLoss() {
        context.transitionToScreen('deleteLocalFiles', { postDeletionContext: 'createNewUser' })
      }
    })
  },
  passcodeCreation: function dispatchPasscodeCreation(context) {
    context.renderFunctions.renderPasscodeCreationScreen(context.mountElement, context.applicationState, {
      onPasscodeCreationCompleted(freshlyCreatedUserData) {
        populateApplicationStateWithDecryptedUserData(context.applicationState, freshlyCreatedUserData)
        // v1 App.vue:445-450: brand-new users (no topics yet) go through
        // the welcome tutorial first; users who already have topics (e.g.
        // imported data) skip straight to home.
        const userHasNoTopicsYet = !freshlyCreatedUserData
          || !Array.isArray(freshlyCreatedUserData.userTopics)
          || freshlyCreatedUserData.userTopics.length === 0
        if (userHasNoTopicsYet) {
          context.transitionToScreen('tutorial', {})
        } else {
          context.transitionToScreen('home', {})
        }
      },
      onUserRequestedBack() { context.transitionToScreen('login', {}) }
    })
  },
  // Steps and texts: src/tutorials/newUser.tutorial.json. stepId: where to go
  // on after setting up a cycle or a topic.
  tutorial: function dispatchTutorial(context) {
    rememberThatDriveQuestionIsAsked()
    const tutorialActions = {
      trackCycle() {
        addMenstrualCycleThenContinue(context, (cycleId) => context.transitionToScreen('cycleTour', {
          cycleId, returnTo: { screenName: 'tutorial', transitionParameters: { stepId: 'firstTopic' } }
        }))
      },
      setUpFirstTopic() {
        context.transitionToScreen('createImportTopic', {
          preselectedDefaultTemplateName: 'Migraine',
          postCompletionTransitionTarget: 'tutorial',
          postCompletionTransitionParameters: { stepId: 'driveSync' }
        })
      },
      enableDriveSync() { context.transitionToScreen('enableGoogleDriveSync', {}) },
      finish() { context.transitionToScreen('home', {}) }
    }
    context.renderFunctions.renderTutorialScreen(context.mountElement, {
      tutorial: newUserTutorial, startStepId: context.transitionParameters.stepId
    }, {
      onActionRequested(action) { tutorialActions[action]() }
    })
  },
  login: function dispatchLogin(context) {
    askMergeQuestionsAgain(context.applicationState)
    context.renderFunctions.renderLoginScreen(context.mountElement, context.applicationState, {
      onLoginCompleted(decryptedUserData) {
        return openHomeWithData(context, decryptedUserData)
      },
      onAllAttemptsExhaustedAndDataWiped() {
        endUserSession(context.applicationState, { storedDataWasWiped: true })
        context.transitionToScreen('intro', {})
      },
      onUserChoseCreateNewLocalUser() { context.transitionToScreen('passcodeCreation', {}) },
      onUserChoseCreateNewLocalUserAfterAcknowledgingExistingDataLoss() {
        context.transitionToScreen('deleteLocalFiles', { postDeletionContext: 'createNewUser' })
      },
      onUserChoseImportFromEncryptedFile() { context.transitionToScreen('importEncryptedFile', {}) },
      onUserChoseImportFromEncryptedFileAfterAcknowledgingExistingDataLoss() {
        // The former data stays until the file has been opened.
        context.transitionToScreen('importEncryptedFile', {})
      },
      onUserChoseImportFromGoogleDrive() { context.transitionToScreen('connectViaGoogleDrive', {}) },
      onUserChoseImportFromGoogleDriveAfterAcknowledgingExistingDataLoss() {
        context.transitionToScreen('deleteLocalFiles', { postDeletionContext: 'importFromGoogleDrive' })
      },
      onUserChoseDeleteLocalFiles() { context.transitionToScreen('deleteLocalFiles', {}) },
      onUserRequestedBack() { context.transitionToScreen('intro', {}) }
    })
  },
  importEncryptedFile: function dispatchImportEncryptedFile(context) {
    context.renderFunctions.renderImportEncryptedFileFromLocalFileSystemScreen(context.mountElement, context.applicationState, {
      onLoadRequested: (encryptedRecord, passcode) => replaceDataWithFileThenGoHome(context, encryptedRecord, passcode),
      onUserRequestedBack() { context.transitionToScreen('login', {}) }
    })
  },
  // The same screen from the menu. A name of its own: here the app is unlocked,
  // so it locks when left alone. The file is only opened; the user then chooses.
  importUserDataFile: function dispatchImportUserDataFile(context) {
    context.renderFunctions.renderImportEncryptedFileFromLocalFileSystemScreen(context.mountElement, context.applicationState, {
      async onLoadRequested(encryptedRecord, passcode) {
        const fileUserData = await openEncryptedRecord(encryptedRecord, passcode)
        return {
          passcodeIsDifferent: !checkWhetherPasscodesAreEqual(passcode, getEncryptedUserDataSessionPasscode()),
          merge: () => mergeFileDataThenGoHome(context, fileUserData),
          replace: () => replaceDataWithFileThenGoHome(context, encryptedRecord, passcode)
        }
      },
      onUserRequestedBack() { context.transitionToScreen('appMenu', {}) }
    })
  },
  lock: function dispatchLock(context) {
    askMergeQuestionsAgain(context.applicationState)
    context.renderFunctions.renderLockScreen(context.mountElement, context.applicationState, {
      onUnlockSucceeded() {
        renewGoogleSignInThenSync(context)
        startSyncInBackground(context)
        const { returnTo = { screenName: 'home', transitionParameters: {} } } = context.transitionParameters
        context.transitionToScreen(returnTo.screenName, returnTo.transitionParameters)
      },
      onAllAttemptsExhaustedAndDataWiped() {
        endUserSession(context.applicationState, { storedDataWasWiped: true })
        context.transitionToScreen('intro', {})
      }
    })
  },
  welcomeBack: function dispatchWelcomeBack(context) {
    askMergeQuestionsAgain(context.applicationState)
    context.renderFunctions.renderWelcomeBackScreen(context.mountElement, context.applicationState, {
      onContinueRequested() { context.transitionToScreen('login', {}) },
      onUserRequestedBack() { context.transitionToScreen('intro', {}) },
      // v1 parity: WelcomeBack is the post-import passcode prompt. Submitted
      // passcode is the imported file's passcode -- on success we populate
      // applicationState and route to home. A wrong one can be tried again on the
      // same screen. It does not count toward erasing the data: whoever gets here
      // has the file from Google Drive anyway.
      async onUserSubmittedPasscode(typedPasscode) {
        try {
          const decryptedUserData = await loginWithPasscodeAndLoadDecryptedUserData(typedPasscode)
          if (!decryptedUserData) {
            context.transitionToScreen('login', {})
            return
          }
          await openHomeWithData(context, decryptedUserData)
        } catch (decryptionError) {
          if (decryptionError.code === 'WRONG_PIN') return { passcodeIsWrong: true }
          if (decryptionError.code === 'KEY_NOT_CALCULATED') return { keyWasNotCalculated: true }
          context.transitionToScreen('login', {})
        }
      }
    })
  },
  connectViaGoogleDrive: function dispatchConnectViaGoogleDrive(context) {
    let openScreen = null
    const importData = (chosenBackup) => importFromGoogleDrive(openScreen, chosenBackup, async function askForItsPasscode() {
      await reloadDeviceSpecificSettingsIntoApplicationState(context.applicationState)
      context.transitionToScreen('welcomeBack', {})
    })
    context.renderFunctions.renderConnectViaGoogleDriveScreen(context.mountElement, context.applicationState, {
      onSignedIn(shownScreen) {
        openScreen = shownScreen
        importData()
      },
      onBackupChosen(chosenBackup) { importData(chosenBackup) },
      onCancelled() { context.transitionToScreen('intro', {}) }
    })
  },
  // returnTo: as for exportDataHelp; else home.
  enableGoogleDriveSync: function dispatchEnableGoogleDriveSync(context) {
    const { applicationState } = context
    const { returnTo = { screenName: 'home', transitionParameters: {} } } = context.transitionParameters
    const leaveScreen = () => context.transitionToScreen(returnTo.screenName, returnTo.transitionParameters)
    const thisVisit = {}
    applicationState.driveSyncVisit = thisVisit
    const checkWhetherScreenIsOpen = () => applicationState.driveSyncVisit === thisVisit && applicationState.currentScreenName === 'enableGoogleDriveSync'
    let syncIsOn = false

    async function switchSync(isOn) {
      await saveDeviceSpecificUserSettings({ ...await getDeviceSpecificUserSettings(), googleDriveSyncEnabled: isOn })
      await reloadDeviceSpecificSettingsIntoApplicationState(applicationState)
    }
    async function turnOnSync(showStatus) {
      await forgetActiveDriveFile()
      await switchSync(true)
      let syncResult = await startSyncInBackground(context)
      while (syncResult.status === 'question_waiting') {
        const answer = await askAboutDriveData(context, syncResult.comparison, {
          isTurningOn: true, checkWhetherScreenIsOpen, onDataStored: buildDriveDataReceiver(context)
        })
        if (answer === 'notNow') {
          await disableGoogleDriveSync()
          await reloadDeviceSpecificSettingsIntoApplicationState(applicationState)
          if (checkWhetherScreenIsOpen()) leaveScreen()
          return
        }
        showStatus('saving')
        syncResult = await startSyncInBackground(context)
      }
      if (syncResult.status === 'ok') {
        syncIsOn = true
        showStatus('syncIsOn')
        return
      }
      await switchSync(false)
      const explainedStatuses = { storage_full: 'driveIsFull', file_of_other_version: 'driveFileOfOtherVersion' }
      if (explainedStatuses[syncResult.status]) await askSyncQuestion(context, { questionName: explainedStatuses[syncResult.status] }, { checkWhetherScreenIsOpen })
      showStatus('failed')
    }

    context.renderFunctions.renderEnableGoogleDriveSyncScreen(context.mountElement, applicationState, {
      onSignedIn({ showStatus }) {
        turnOnSync(showStatus).catch(function reportFailure(turnOnError) {
          logProblem('Turning on Google Drive sync failed', turnOnError)
          showStatus('failed')
        })
      },
      async onCancelled() {
        // The access that Google just gave isn't needed if sync did not start.
        if (!syncIsOn && !applicationState.deviceSpecificSettings?.googleDriveSyncEnabled) await disableGoogleDriveSync()
        leaveScreen()
      }
    })
  },
  backups: function dispatchBackups(context) {
    const { applicationState } = context
    const thisVisit = {}
    applicationState.backupsVisit = thisVisit
    const checkWhetherScreenIsOpen = () => applicationState.backupsVisit === thisVisit && applicationState.currentScreenName === 'backups'
    context.renderFunctions.renderBackupsScreen(context.mountElement, applicationState, {
      loadBackups: async () => listDriveBackups((await getDeviceSpecificUserSettings()).googleDriveAutoSyncAccessToken),
      async onRestoreRequested(backup) {
        const isRestored = await restoreDriveBackup(context, backup, { checkWhetherScreenIsOpen, onDataStored: buildDriveDataReceiver(context) })
        if (isRestored) startSyncInBackground(context)
        if (checkWhetherScreenIsOpen()) context.transitionToScreen(isRestored ? 'home' : 'backups', {})
      },
      onCancelled() { context.transitionToScreen('appMenu', {}) }
    })
  },
  changePasscode: function dispatchChangePasscode(context) {
    context.renderFunctions.renderChangePasscodeScreen(context.mountElement, { currentPasscodeIsAsked: true }, {
      async onPasscodeChangeRequested({ currentPasscode, newPasscode }) {
        try {
          const { status } = await changePasscode(currentPasscode, newPasscode)
          if (status === 'wrongPasscode') return 'wrongPasscode'
        } catch (changeError) {
          logProblem('The passcode could not be changed', changeError)
          return 'failed'
        }
        renewGoogleSignInThenSync(context)
        startSyncInBackground(context)
        context.transitionToScreen('home', {})
        return undefined
      },
      onCancelled() { context.transitionToScreen('appMenu', {}) }
    })
  },
  deleteLocalFiles: function dispatchDeleteLocalFiles(context) {
    // Context-aware post-deletion routing (mirrors v1 App.vue:150-165
    // handleOverwriteConfirmed). transitionParameters.postDeletionContext
    // tells us where to chain after the wipe finishes:
    //   'createNewUser'        -> passcodeCreation
    //   'importFromGoogleDrive'-> connectViaGoogleDrive
    //   (anything else / null) -> intro
    const postDeletionContextValue = context.transitionParameters
      ? context.transitionParameters.postDeletionContext
      : null
    context.renderFunctions.renderDeleteLocalFilesScreen(context.mountElement, context.applicationState, {
      onDeletionCompleted() {
        endUserSession(context.applicationState, { storedDataWasWiped: true })
        if (postDeletionContextValue === 'createNewUser') {
          context.transitionToScreen('passcodeCreation', {})
          return
        }
        if (postDeletionContextValue === 'importFromGoogleDrive') {
          context.transitionToScreen('connectViaGoogleDrive', {})
          return
        }
        context.transitionToScreen('intro', {})
      },
      onCancelled() {
        // Cancel from a chained-context-driven entry returns to login (the
        // hub the user came from). Cancel from the menu-bar entry returns
        // to the menu the user came from.
        if (postDeletionContextValue) {
          context.transitionToScreen('login', {})
          return
        }
        context.transitionToScreen('appMenu', {})
      }
    })
  },
  appMenu: function dispatchAppMenu(context) {
    context.renderFunctions.renderAppMenuScreen(context.mountElement, {
      ...context.applicationState, menuWasJustOpened: Boolean(context.transitionParameters.menuWasJustOpened),
      cycleIsTracked: readUserCyclesFromApplicationState(context.applicationState).length > 0
    }, {
      onUserChoseNewTopic() { context.transitionToScreen('createImportTopic', {}) },
      onUserChoseTopicSettings() { context.transitionToScreen('topicSettings', {}) },
      onUserChoseImportTopic() { context.transitionToScreen('createImportTopic', { startsWithImport: true }) },
      onUserChoseExportTopicTemplate() { context.transitionToScreen('exportTopicTemplate', {}) },
      onUserChoseRemoveTopics() { context.transitionToScreen('removeTopics', {}) },
      onUserChoseTrackCycle() { trackCycleThenSetUp(context) },
      onUserChoseRemoveCycle() {
        const trackedCycle = findMenstrualCycle(context.applicationState.userData.userCycles)
        const removeQuestion = context.renderFunctions.renderRemoveCycleQuestion(context.mountElement, {
          onRemovalConfirmed({ clearsData }) {
            saveUserDataChangeThenContinue(
              context,
              (latestUserData) => removeCycleFromUserData(latestUserData, trackedCycle.id, clearsData),
              () => context.transitionToScreen('home', {})
            )
          },
          onCancelled() { removeQuestion() }
        })
      },
      onUserChoseMyEntries() { context.transitionToScreen('myEntries', {}) },
      onUserChoseReports() { context.transitionToScreen('reports', {}) },
      onUserChoseExportCsv() { context.transitionToScreen('exportDataHelp', {}) },
      onUserChoseExportUserDataFile() { context.transitionToScreen('exportDataHelp', {}) },
      onUserChoseImportUserDataFile() { context.transitionToScreen('importUserDataFile', {}) },
      onUserChoseEnableGoogleDriveSync() { context.transitionToScreen('enableGoogleDriveSync', {}) },
      onUserChoseBackups() { context.transitionToScreen('backups', {}) },
      onUserChoseChangePasscode() { context.transitionToScreen('changePasscode', {}) },
      onUserChoseDisableGoogleDriveSync() {
        askThenDisableGoogleDriveSync(context, () => context.transitionToScreen('home', {}))
      },
      onUserChoseOptions() { context.transitionToScreen('appOptions', {}) },
      onUserChoseLogout() {
        endUserSession(context.applicationState)
        context.transitionToScreen('login', {})
      },
      onUserChosePrivacyPolicy() { context.transitionToScreen('privacyPolicy', {}) },
      onUserRequestedClose() { context.transitionToScreen('home', { menuWasJustClosed: true }) }
    })
  },
  // Those that travel go into the user data, with a copy on this device: the colors are
  // needed before login. The others are only kept on this device.
  appOptions: function dispatchAppOptions(context) {
    context.renderFunctions.renderAppOptionsScreen(context.mountElement, context.applicationState, {
      async onOptionChangeRequested(changedSettings) {
        logStep('A setting was changed', { 'setting': Object.keys(changedSettings)[0] })
        await saveDeviceSpecificUserSettings({
          ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()), ...changedSettings
        })
        await reloadDeviceSpecificSettingsIntoApplicationState(context.applicationState)
        // Opening a screen applies the colors and the lock time.
        const showOptionsAnew = () => context.transitionToScreen('appOptions', {})
        const travelingSettings = readAppSettings(changedSettings)
        if (Object.keys(travelingSettings).length === 0) showOptionsAnew()
        else saveUserDataChangeThenContinue(context, (latestUserData) => ({ appSettings: { ...latestUserData.appSettings, ...travelingSettings } }), showOptionsAnew)
      },
      onBackRequested() { context.transitionToScreen('appMenu', {}) }
    })
  },
  privacyPolicy: function dispatchPrivacyPolicy(context) {
    context.renderFunctions.renderPrivacyPolicyScreen(context.mountElement, context.applicationState, {
      onUserRequestedBack() { context.transitionToScreen('appMenu', {}) }
    })
  },
  // Changing a topic, on the screens that create one. restored: see the screen.
  topicSettings: function dispatchTopicSettings(context) {
    const { userTopics, userEntries } = context.applicationState.userData || {}
    context.renderFunctions.renderTopicSettingsScreen(context.mountElement, {
      userTopics: readArrayOrEmpty(userTopics),
      missingTopics: listMissingTopics(readArrayOrEmpty(userEntries), userTopics),
      restored: context.transitionParameters.restored
    }, {
      onRestoreRequested(topicId, shownPlace) {
        saveUserDataChangeThenContinue(
          context, (latestUserData) => restoreTopicInUserData(latestUserData, topicId),
          () => context.transitionToScreen('topicSettings', { restored: { topicId, ...shownPlace } })
        )
      },
      onTopicChosen(editedTopicId) {
        context.transitionToScreen('createImportTopic', { editedTopicId, postCompletionTransitionTarget: 'topicSettings' })
      },
      onBackRequested() { context.transitionToScreen('appMenu', {}) }
    })
  },
  removeTopics: function dispatchRemoveTopics(context) {
    // The screen reads these two directly; they live under userData.
    const removeTopicsScreenState = Object.assign({}, context.applicationState, {
      userTopics: (context.applicationState.userData && context.applicationState.userData.userTopics) || [],
      userEntries: readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userEntries)
    })
    context.renderFunctions.renderRemoveTopicsScreen(context.mountElement, removeTopicsScreenState, {
      onTopicRemovalRequested(rootTopicIdentifierToRemove) {
        saveUserDataChangeThenContinue(context, (latestUserData) => ({
          userTopics: filterOutTopicAndItsDetails(readArrayOrEmpty(latestUserData.userTopics), rootTopicIdentifierToRemove)
        }), function reshowRemoveTopicsAfterSave() {
          context.transitionToScreen('removeTopics', {})
        })
      },
      onDone() { context.transitionToScreen('appMenu', {}) },
      // The screen's Back fires onAllRemovalsCompleted (not onDone).
      onAllRemovalsCompleted() { context.transitionToScreen('appMenu', {}) },
      onCreateTopicRequested() { context.transitionToScreen('createImportTopic', {}) },
      onExportTopicRequested() { context.transitionToScreen('exportTopicTemplate', {}) }
    })
  },
  createImportTopic: function dispatchCreateImportTopic(context) {
    // Merge transitionParameters into the applicationState handed to the
    // screen so it can read preselectedDefaultTemplateName /
    // postCompletionTransitionTarget without us breaking the existing
    // (rootElement, applicationState, eventCallbacks) render-function shape.
    const transitionParametersForCreateImportTopic = context.transitionParameters || {}
    const enrichedApplicationStateForCreateImportTopic = Object.assign(
      {},
      context.applicationState,
      {
        userTopics: readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userTopics),
        userEntries: readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userEntries),
        cancelLeadsHome: !transitionParametersForCreateImportTopic.postCompletionTransitionTarget,
        startsWithImport: Boolean(transitionParametersForCreateImportTopic.startsWithImport),
        startsWithDefaultTemplates: Boolean(transitionParametersForCreateImportTopic.startsWithDefaultTemplates),
        preselectedDefaultTemplateName: transitionParametersForCreateImportTopic.preselectedDefaultTemplateName || null,
        editedTopicId: transitionParametersForCreateImportTopic.editedTopicId,
        // A person has one menstrual cycle, the only type for now.
        cycleCanBeAdded: readUserCyclesFromApplicationState(context.applicationState).length === 0,
        temperatureCanBeAdded: !readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userTopics)
          .some((oneTopic) => oneTopic.enabledFields?.numeric?.isTemperature)
      }
    )
    const postCompletionTransitionTargetScreenName =
      transitionParametersForCreateImportTopic.postCompletionTransitionTarget || 'home'
    const postCompletionTransitionParameters = transitionParametersForCreateImportTopic.postCompletionTransitionParameters || {}
    context.renderFunctions.renderCreateImportTopicScreen(
      context.mountElement,
      enrichedApplicationStateForCreateImportTopic,
      {
        // The screen emits onTopicSaveCompleted(flattenedTopicDefinitionList).
        // Append the flattened defs to applicationState.userData.userTopics,
        // re-derive rootTopics so HomeScreen renders them, and persist to IDB
        // under the current session passcode (mirrors v1 handleTopicSaved /
        // handleUserDataChanged in App.vue).
        onTopicSaveCompleted(flattenedTopicDefinitionList) {
          saveUserDataChangeThenContinue(context, (latestUserData) => (
            addTopicToUserData(latestUserData, readArrayOrEmpty(flattenedTopicDefinitionList))
          ), function transitionAfterSave() {
            context.transitionToScreen(postCompletionTransitionTargetScreenName, postCompletionTransitionParameters)
          })
        },
        onTopicEditCompleted(editedTopic) {
          saveUserDataChangeThenContinue(context, (latestUserData) => applyTopicChangesToUserData(
            latestUserData, transitionParametersForCreateImportTopic.editedTopicId, editedTopic,
            { currentTime: new Date().toISOString(), generateIdentifier: () => globalThis.crypto.randomUUID() }
          ), () => context.transitionToScreen(postCompletionTransitionTargetScreenName, postCompletionTransitionParameters))
        },
        onCancelled() { context.transitionToScreen(postCompletionTransitionTargetScreenName, postCompletionTransitionParameters) },
        // Home shows the cycle with a Set up button.
        onTrackCycleRequested() {
          addMenstrualCycleThenContinue(context, () => context.transitionToScreen('home', {}))
        }
      }
    )
  },
  cycleSymptomEntry: function dispatchCycleSymptomEntry(context) {
    // entryId: edit that reading. startOnDate: a past day to add for.
    // overviewDate: opened from the cycle overview, so return to that day
    // there, also if symptoms were saved for another day; otherwise return home.
    const { cycleId: requestedCycleIdentifier, entryId: editedEntryIdentifier, startOnDate, overviewDate } = context.transitionParameters
    const requestedCycle = readUserCyclesFromApplicationState(context.applicationState)
      .find((oneUserCycle) => oneUserCycle.id === requestedCycleIdentifier)
    const allCycleEntries = readCycleEntriesFromApplicationState(context.applicationState)
    function leaveScreen(shownDate) {
      if (overviewDate === undefined) context.transitionToScreen('home', {})
      else context.transitionToScreen('cycleOverview', { cycleId: requestedCycleIdentifier, shownDate })
    }
    context.renderFunctions.renderCycleSymptomEntryScreen(context.mountElement, {
      cycle: requestedCycle,
      startOnDate,
      editedEntry: editedEntryIdentifier
        ? allCycleEntries.find((oneCycleEntry) => oneCycleEntry.id === editedEntryIdentifier)
        : null
    }, {
      // One cycleEntries record per picked reading; each names its cycle.
      onSaveRequested(pickedReadings) {
        const savedAtIsoTimestamp = new Date().toISOString()
        const builtCycleEntries = pickedReadings.map((onePickedReading) => buildCycleEntryFromPickedReading({
          generateIdentifier: () => editedEntryIdentifier || globalThis.crypto.randomUUID(),
          cycleIdentifier: requestedCycleIdentifier,
          readingItem: onePickedReading.item,
          readingValue: onePickedReading.value,
          readingTiming: onePickedReading.timing,
          whenIsoTimestamp: onePickedReading.when || savedAtIsoTimestamp,
          untilIsoTimestamp: onePickedReading.until,
          isNotPartOfPeriod: onePickedReading.isNotPartOfPeriod,
          recordedAtIsoTimestamp: savedAtIsoTimestamp
        }))
        const formerEntry = allCycleEntries.find((oneCycleEntry) => oneCycleEntry.id === editedEntryIdentifier)
        saveCycleEntriesThenContinue(context, requestedCycleIdentifier, {
          markWasTakenOff: Boolean(formerEntry && formerEntry.isNotPartOfPeriod && !builtCycleEntries[0].isNotPartOfPeriod),
          savedFlowEntry: builtCycleEntries.find((oneCycleEntry) => oneCycleEntry.item === 'flow') || null,
          changeCycleEntries: (latestCycleEntries) => (editedEntryIdentifier
            ? latestCycleEntries.map((oneCycleEntry) => (oneCycleEntry.id === editedEntryIdentifier
              ? { ...builtCycleEntries[0], recordedAt: oneCycleEntry.recordedAt, changed: oneCycleEntry.changed }
              : oneCycleEntry))
            : latestCycleEntries.concat(builtCycleEntries))
        }, function leaveAfterCycleEntriesSaved() {
          leaveScreen(overviewDate)
        })
      },
      onDeleteRequested() {
        saveCycleEntriesThenContinue(context, requestedCycleIdentifier, {
          savedFlowEntry: null,
          changeCycleEntries: (latestCycleEntries) => latestCycleEntries
            .filter((oneCycleEntry) => oneCycleEntry.id !== editedEntryIdentifier)
        }, function leaveAfterCycleEntryDeleted() {
          leaveScreen(overviewDate)
        })
      },
      onCancelled() { leaveScreen(overviewDate) },
      onNotHavingPeriodsRequested() {
        context.transitionToScreen('notHavingPeriods', { cycleId: requestedCycleIdentifier, startOnDate, overviewDate })
      }
    })
  },
  // entryId: change that one. overviewDate and shownTabName: opened from the cycle
  // overview, so return there; else home.
  notHavingPeriods: function dispatchNotHavingPeriods(context) {
    const { cycleId, entryId, startOnDate, endBeforeDate, overviewDate, shownTabName } = context.transitionParameters
    const records = readCycleEntriesFromApplicationState(context.applicationState)
      .filter((oneEntry) => oneEntry.cycleId === cycleId && oneEntry.item === notHavingPeriods.item)
    function leaveScreen() {
      if (overviewDate === undefined) context.transitionToScreen('home', {})
      else context.transitionToScreen('cycleOverview', { cycleId, shownDate: overviewDate, shownTabName })
    }
    function saveChangedEntries(changeEntries) {
      saveCycleChangeThenContinue(context, cycleId, (latestCycle, latestUserData) => {
        const cycleEntries = readArrayOrEmpty(latestUserData.cycleEntries)
        return changeNotHavingPeriods(latestCycle, cycleEntries, changeEntries(cycleEntries))
      }, leaveScreen)
    }
    context.renderFunctions.renderNotHavingPeriodsScreen(context.mountElement, {
      editedEntry: records.find((oneEntry) => oneEntry.id === entryId),
      otherRecords: records.filter((oneEntry) => oneEntry.id !== entryId),
      startOnDate, endBeforeDate
    }, {
      onSaveRequested(chosenTimes) {
        const savedAt = new Date().toISOString()
        saveChangedEntries((cycleEntries) => (entryId
          ? cycleEntries.map((oneEntry) => {
              if (oneEntry.id !== entryId) return oneEntry
              const { enteredUntil, ...otherFields } = oneEntry
              return { ...otherFields, ...chosenTimes }
            })
          : cycleEntries.concat([{
              id: globalThis.crypto.randomUUID(), cycleId, item: notHavingPeriods.item, timing: 'range', ...chosenTimes, recordedAt: savedAt
            }])))
      },
      onDeleteRequested() { saveChangedEntries((cycleEntries) => cycleEntries.filter((oneEntry) => oneEntry.id !== entryId)) },
      onCancelled: leaveScreen
    })
  },
  cycleOverview: function dispatchCycleOverview(context) {
    const { cycleId: requestedCycleIdentifier, shownTabName, shownDate, openedRoundStartDate, shownPhaseType, scrollPosition } = context.transitionParameters
    const requestedCycle = readUserCyclesFromApplicationState(context.applicationState)
      .find((oneUserCycle) => oneUserCycle.id === requestedCycleIdentifier)
    const allCycleEntries = readCycleEntriesFromApplicationState(context.applicationState)
    const todayDate = readTodayLocalCalendarDate()
    function reshowOverview(dateToShow, roundStartDateToOpen, tabNameToShow) {
      context.transitionToScreen('cycleOverview', {
        cycleId: requestedCycleIdentifier, shownDate: dateToShow, openedRoundStartDate: roundStartDateToOpen, shownTabName: tabNameToShow
      })
    }
    context.renderFunctions.renderCycleOverviewScreen(context.mountElement, {
      cycle: requestedCycle,
      cyclePhases: listCyclePhases(allCycleEntries, requestedCycle, todayDate),
      cycleStatus: estimateMenstrualCycleStatusForDate(allCycleEntries, requestedCycle, todayDate),
      cycleEntries: allCycleEntries,
      userEntries: readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userEntries),
      deviceSpecificSettings: context.applicationState.deviceSpecificSettings,
      userTopics: readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userTopics),
      todayDate,
      shownTabName,
      shownDate,
      openedRoundStartDate,
      shownPhaseType,
      scrollPosition
    }, {
      // Which topics someone has says something about their health, so the choice
      // is kept with the cycle, encrypted, and not in the device settings.
      onHiddenTopicsChangeRequested(hiddenOverviewTopicIds, shownPlace) {
        saveCycleChangeThenContinue(context, requestedCycleIdentifier, { hiddenOverviewTopicIds }, function reshowOverviewAtSamePlace() {
          context.transitionToScreen('cycleOverview', { cycleId: requestedCycleIdentifier, ...shownPlace })
        })
      },
      onCycleChangeRequested(changedCycleFields, ...placeToShow) {
        saveCycleChangeThenContinue(context, requestedCycleIdentifier, changedCycleFields, () => reshowOverview(...placeToShow))
      },
      onPeriodEntered(changedCycleFields, ...placeToShow) {
        const cycleBefore = findUserCycle(context, requestedCycleIdentifier)
        saveCycleChangeThenContinue(context, requestedCycleIdentifier, changedCycleFields, () => (
          askAboutEnteredStartsThenContinue(context, requestedCycleIdentifier, cycleBefore, () => reshowOverview(...placeToShow))
        ))
      },
      // Today means now; a past day the user picked means that day.
      onAddSymptomsRequested(calendarDate) {
        context.transitionToScreen('cycleSymptomEntry', {
          cycleId: requestedCycleIdentifier,
          startOnDate: calendarDate < todayDate ? calendarDate : null,
          overviewDate: calendarDate
        })
      },
      onNotHavingPeriodsRequested(suggestedDates, calendarDate, tabNameToShow) {
        context.transitionToScreen('notHavingPeriods', {
          cycleId: requestedCycleIdentifier, ...suggestedDates, overviewDate: calendarDate, shownTabName: tabNameToShow
        })
      },
      onReadingRequested(cycleEntry, calendarDate) {
        context.transitionToScreen(cycleEntry.item === notHavingPeriods.item ? 'notHavingPeriods' : 'cycleSymptomEntry', {
          cycleId: requestedCycleIdentifier, entryId: cycleEntry.id, overviewDate: calendarDate
        })
      },
      onGeneralEntryRequested(userEntry, calendarDate) {
        context.transitionToScreen('entryEditOverlay', {
          entry: userEntry,
          returnTo: {
            screenName: 'cycleOverview',
            transitionParameters: { cycleId: requestedCycleIdentifier, shownDate: calendarDate }
          }
        })
      },
      onSettingsRequested() {
        context.transitionToScreen('cycleSettings', { cycleId: requestedCycleIdentifier, openedFromOverview: true })
      },
      onReportsRequested() {
        context.transitionToScreen('reports', { returnTo: { screenName: 'cycleOverview', transitionParameters: { cycleId: requestedCycleIdentifier } } })
      },
      onBackRequested() { context.transitionToScreen('home', {}) }
    })
  },
  // For the whole app, with or without a cycle. returnTo: { screenName,
  // transitionParameters } of the screen it was opened from; else home.
  reports: function dispatchReports(context) {
    const { returnTo = { screenName: 'home', transitionParameters: {} } } = context.transitionParameters
    const userData = context.applicationState.userData || {}
    const trackedCycle = readUserCyclesFromApplicationState(context.applicationState)[0] || null
    const cycleEntries = readArrayOrEmpty(userData.cycleEntries)
    const todayDate = readTodayLocalCalendarDate()
    context.renderFunctions.renderReportsScreen(context.mountElement, {
      cycle: trackedCycle,
      cyclePhases: trackedCycle ? listCyclePhases(cycleEntries, trackedCycle, todayDate) : [],
      cycleEntries,
      userEntries: readArrayOrEmpty(userData.userEntries),
      deviceSpecificSettings: context.applicationState.deviceSpecificSettings,
      todayDate,
      reportKeysLeftOut: readArrayOrEmpty(userData.reportKeysLeftOut)
    }, {
      // They name topics, so they are kept with the data, encrypted, and not in the
      // device settings.
      onReportChoicesUsed(reportKeysLeftOut) {
        const { userData: latestUserData } = context.applicationState
        if (!latestUserData || JSON.stringify(readArrayOrEmpty(latestUserData.reportKeysLeftOut)) === JSON.stringify(reportKeysLeftOut)) return
        saveUserDataChangeThenContinue(context, () => ({ reportKeysLeftOut }), () => {})
      },
      onFileReady(createdFile) { offerFileForDownload(context.mountElement.ownerDocument, createdFile) },
      checkWhetherIsAppPasscode: (password) => checkWhetherPasscodesAreEqual(password, getEncryptedUserDataSessionPasscode()),
      onBackRequested() { context.transitionToScreen(returnTo.screenName, returnTo.transitionParameters) }
    })
  },
  // Before the first setup of a cycle. returnTo: see cycleSetup.
  cycleTour: function dispatchCycleTour(context) {
    const { cycleId, returnTo } = context.transitionParameters
    context.renderFunctions.renderCycleTourScreen(context.mountElement, {}, {
      onFinished() { context.transitionToScreen('cycleSetup', { cycleId, returnTo }) }
    })
  },
  cycleSetup: function dispatchCycleSetup(context) {
    // settingsParameters: opened from the settings screen, so return there.
    // returnTo: { screenName, transitionParameters } to go on with; else home.
    const { cycleId: requestedCycleIdentifier, settingsParameters, returnTo } = context.transitionParameters
    function leaveScreen() {
      if (settingsParameters) context.transitionToScreen('cycleSettings', settingsParameters)
      else if (returnTo) context.transitionToScreen(returnTo.screenName, returnTo.transitionParameters)
      else context.transitionToScreen('home', {})
    }
    const requestedCycle = readUserCyclesFromApplicationState(context.applicationState)
      .find((oneUserCycle) => oneUserCycle.id === requestedCycleIdentifier)
    const lastPeriod = readArrayOrEmpty(requestedCycle && requestedCycle.periods).at(-1)
    context.renderFunctions.renderCycleSetupScreen(context.mountElement, {
      cycle: requestedCycle,
      lastPeriodStartDate: lastPeriod ? lastPeriod.startDate : null,
      todayDate: readTodayLocalCalendarDate()
    }, {
      onSaveRequested({ lastPeriodStartDate, earlierPeriodStartDates = [], setupAnswers, timingMode, acceptedCycleLengths }) {
        let cycleBefore = null
        saveCycleChangeThenContinue(context, requestedCycleIdentifier, (latestCycle, { cycleEntries }) => {
          cycleBefore = latestCycle
          const answeredFields = { setupAnswers, timingMode, ...(acceptedCycleLengths ? { acceptedCycleLengths } : {}) }
          const startDates = earlierPeriodStartDates.concat(lastPeriodStartDate || [])
          return { ...answeredFields, ...enterPeriodStartsFromSetup({ ...latestCycle, ...answeredFields }, startDates, cycleEntries) }
        }, () => askAboutEnteredStartsThenContinue(context, requestedCycleIdentifier, cycleBefore, leaveScreen))
      },
      onCancelled: leaveScreen
    })
  },
  cycleSettings: function dispatchCycleSettings(context) {
    const settingsParameters = context.transitionParameters
    const { cycleId: requestedCycleIdentifier, openedFromOverview } = settingsParameters
    context.renderFunctions.renderCycleSettingsScreen(context.mountElement, {
      cycle: readUserCyclesFromApplicationState(context.applicationState)
        .find((oneUserCycle) => oneUserCycle.id === requestedCycleIdentifier),
      todayDate: readTodayLocalCalendarDate(),
      scrollPosition: settingsParameters.scrollPosition
    }, {
      onCycleChangeRequested(changedCycleFields, scrollPosition) {
        saveCycleChangeThenContinue(context, requestedCycleIdentifier, changedCycleFields, function reshowSettings() {
          context.transitionToScreen('cycleSettings', { ...settingsParameters, scrollPosition })
        })
      },
      onEnterCycleInfoRequested() {
        context.transitionToScreen('cycleSetup', { cycleId: requestedCycleIdentifier, settingsParameters })
      },
      onBackRequested() {
        if (openedFromOverview) context.transitionToScreen('cycleOverview', { cycleId: requestedCycleIdentifier })
        else context.transitionToScreen('home', {})
      }
    })
  },
  exportTopicTemplate: function dispatchExportTopicTemplate(context) {
    // The screen reads applicationState.userTopics; topics live under userData.
    context.renderFunctions.renderExportTopicTemplateScreen(context.mountElement, {
      userTopics: readArrayOrEmpty(context.applicationState.userData && context.applicationState.userData.userTopics)
    }, {
      onCancelled() { context.transitionToScreen('home', {}) }
    })
  },
  // returnTo: { screenName, transitionParameters } of the screen it was opened
  // from; else the menu.
  exportDataHelp: function dispatchExportDataHelp(context) {
    const { returnTo = { screenName: 'appMenu', transitionParameters: {} } } = context.transitionParameters
    // exportTimestampName: tells the unsaved data warning what is saved.
    async function offerExportedFile(createdFile, exportTimestampName) {
      if (!createdFile) throw new Error('there is no stored data to export')
      offerFileForDownload(context.mountElement.ownerDocument, createdFile)
      await saveDeviceSpecificUserSettings({
        ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()),
        [exportTimestampName]: new Date().toISOString()
      })
      await reloadDeviceSpecificSettingsIntoApplicationState(context.applicationState)
    }
    context.renderFunctions.renderExportDataHelpScreen(context.mountElement, context.applicationState, {
      async onUserDataFileRequested() {
        await offerExportedFile(await createEncryptedUserDataFile(), 'lastLocalFileExportTimestamp')
      },
      async onCsvArchiveRequested(password) {
        await offerExportedFile(await createCsvArchiveFile(context.applicationState.userData, password, readTodayLocalCalendarDate()), 'lastCsvExportTimestamp')
      },
      checkWhetherIsAppPasscode: (password) => checkWhetherPasscodesAreEqual(password, getEncryptedUserDataSessionPasscode()),
      onUserChoseEnableGoogleDriveSync() {
        context.transitionToScreen('enableGoogleDriveSync', {
          returnTo: { screenName: 'exportDataHelp', transitionParameters: context.transitionParameters }
        })
      },
      onUserChoseDisableGoogleDriveSync() {
        askThenDisableGoogleDriveSync(context, () => context.transitionToScreen('exportDataHelp', context.transitionParameters))
      },
      onDone() { context.transitionToScreen(returnTo.screenName, returnTo.transitionParameters) }
    })
  },
  home: function dispatchHome(context) {
    checkGoogleDriveSignIn({ onlyIfAnswerIsOld: true })
    const homeScreenState = Object.assign({}, context.applicationState, {
      cycleWidgets: buildCycleWidgetsForTodayFromApplicationState(context.applicationState),
      menuWasJustClosed: Boolean(context.transitionParameters.menuWasJustClosed)
    })
    // Read again after every sync.
    Object.defineProperty(homeScreenState, 'lastDriveSyncTimestamp', { get: () => context.applicationState.lastDriveSyncTimestamp })
    const thisDriveVisit = {}
    context.applicationState.driveQuestionVisit = thisDriveVisit
    const checkWhetherHomeIsOpen = () => context.applicationState.driveQuestionVisit === thisDriveVisit && context.applicationState.currentScreenName === 'home'
    context.renderFunctions.renderHomeScreen(context.mountElement, homeScreenState, {
      onCycleSettingsRequested(requestedCycle) {
        context.transitionToScreen('cycleSettings', { cycleId: requestedCycle.id })
      },
      onCycleOverviewRequested(requestedCycle) {
        context.transitionToScreen('cycleOverview', { cycleId: requestedCycle.id })
      },
      onCycleCalendarRequested(requestedCycle) {
        context.transitionToScreen('cycleOverview', { cycleId: requestedCycle.id, shownTabName: 'Calendar' })
      },
      onCycleSetupRequested(requestedCycle) {
        context.transitionToScreen('cycleTour', { cycleId: requestedCycle && requestedCycle.id })
      },
      onNewSymptomsRequested(requestedCycle) {
        context.transitionToScreen('cycleSymptomEntry', { cycleId: requestedCycle && requestedCycle.id })
      },
      onTopicBubbleTapped(topic) {
        if (!showOpenEntriesOfTopic(context, topic)) context.transitionToScreen('entryCreation', { topic })
      },
      onNewTopicRequested() { context.transitionToScreen('createImportTopic', {}) },
      onDefaultTemplatesRequested() { context.transitionToScreen('createImportTopic', { startsWithDefaultTemplates: true }) },
      onTrackCycleRequested() { trackCycleThenSetUp(context) },
      onAppMenuOpenRequested() { context.transitionToScreen('appMenu', { menuWasJustOpened: true }) },
      onUserChoseToConfigureGoogleDriveBackup() { context.transitionToScreen('enableGoogleDriveSync', {}) },
      onGoogleSignInRequested() { signInToGoogleAgainThenSync(context) },
      onSyncRequested() {
        renewGoogleSignInThenSync(context, { userAsksForSync: true })
        syncNow(context)
      },
      onBackupProblemTapped(backupStatus) { showDriveStatusQuestion(context, backupStatus, checkWhetherHomeIsOpen) },
      onDataStatusTapped() {
        context.transitionToScreen('exportDataHelp', { returnTo: { screenName: 'home', transitionParameters: {} } })
      }
    })
    const { mergeReport, topicWithOpenEntries } = context.transitionParameters
    if (topicWithOpenEntries) {
      showOpenEntriesOfTopic(context, topicWithOpenEntries)
      return
    }
    // First of all: the answer can change all the data.
    if (context.applicationState.driveComparison && !context.applicationState.driveQuestionIsPutOff) {
      askAboutDriveDataOnHome(context, checkWhetherHomeIsOpen)
      return
    }
    if (mergeReport) {
      // Shown once, not again when home comes back after unlocking.
      delete context.transitionParameters.mergeReport
      renderInfoMessageOverlay(context.mountElement, { title: 'Data Merged', message: formatMergeReport(mergeReport) }, {
        onClosed() { askWhatMergeLeftOpen(context) }
      })
      return
    }
    askWhatMergeLeftOpen(context)
  },
  entryCreation: function dispatchEntryCreation(context) {
    // Enrich applicationState with the topic + derived details + userEntries
    // so the screen can render. Without this enrichment the screen receives
    // applicationState.topic === undefined and the form goes blank.
    const selectedTopicForEntryCreation = context.transitionParameters
      ? context.transitionParameters.topic
      : null
    const enrichedApplicationStateForEntryCreation = buildEntryCreationApplicationStateForTopic(
      context.applicationState,
      selectedTopicForEntryCreation
    )
    context.renderFunctions.renderEntryCreationScreen(context.mountElement, enrichedApplicationStateForEntryCreation, {
      // v1 handleEntrySaved: append the new entry to userData.userEntries,
      // persist to IDB, then back up to Drive if sync is on.
      onEntrySaveCompleted(builtUserEntry) {
        saveUserDataChangeThenContinue(context, (latestUserData) => ({
          // Editing and deleting go by id, so every entry gets one here.
          userEntries: readArrayOrEmpty(latestUserData.userEntries)
            .concat(builtUserEntry ? [{ id: globalThis.crypto.randomUUID(), ...builtUserEntry }] : [])
        }), function transitionAfterSave() {
          context.transitionToScreen('home', {})
        })
      },
      onCancelled() { context.transitionToScreen('home', {}) }
    })
  },
  myEntries: function dispatchMyEntries(context) {
    // Pass the live userEntries into applicationState so the list renders
    // the latest data after save/edit/delete round-trips.
    const enrichedApplicationStateForMyEntries = Object.assign({}, context.applicationState, {
      userEntries: (context.applicationState && context.applicationState.userData && Array.isArray(context.applicationState.userData.userEntries))
        ? context.applicationState.userData.userEntries
        : [],
      userTopics: (context.applicationState && context.applicationState.userData && Array.isArray(context.applicationState.userData.userTopics))
        ? context.applicationState.userData.userTopics
        : []
    })
    context.renderFunctions.renderMyEntriesScreen(context.mountElement, enrichedApplicationStateForMyEntries, {
      onEntryRowClicked(entry) { context.transitionToScreen('entryEditOverlay', { entry }) },
      onCancelled() { context.transitionToScreen('home', {}) }
    })
  },
  entryEditOverlay: function dispatchEntryEditOverlay(context) {
    // returnTo: the screen that opened this one, if not My Entries.
    const returnTarget = context.transitionParameters.returnTo || { screenName: 'myEntries', transitionParameters: {} }
    function leaveScreen() { context.transitionToScreen(returnTarget.screenName, returnTarget.transitionParameters) }
    // Forward the entry param into applicationState so the overlay form
    // pre-fills with its values.
    const entryToEdit = context.transitionParameters ? context.transitionParameters.entry : null
    const enrichedApplicationStateForEntryEdit = Object.assign({}, context.applicationState, {
      entry: entryToEdit,
      userEntries: readArrayOrEmpty(context.applicationState && context.applicationState.userData && context.applicationState.userData.userEntries),
      userTopics: (context.applicationState && context.applicationState.userData && Array.isArray(context.applicationState.userData.userTopics))
        ? context.applicationState.userData.userTopics
        : []
    })
    context.renderFunctions.renderEntryEditOverlay(context.mountElement, enrichedApplicationStateForEntryEdit, {
      onEntryEditCompleted(updatedEntry) {
        saveUserDataChangeThenContinue(context, function putEntryBack(latestUserData) {
          const latestEntries = readArrayOrEmpty(latestUserData.userEntries)
          const isSameEntry = (oneExistingEntry) => Boolean(updatedEntry?.id) && oneExistingEntry?.id === updatedEntry.id
          // A sync removed it while it was open here. Then Home asks whether to keep it.
          if (updatedEntry?.id && !latestEntries.some(isSameEntry)) return { userEntries: [...latestEntries, updatedEntry] }
          return { userEntries: latestEntries.map((oneExistingEntry) => (isSameEntry(oneExistingEntry) ? updatedEntry : oneExistingEntry)) }
        }, function transitionAfterSave() {
          leaveScreen()
        })
      },
      onEntryDeleted(deletedEntry) {
        const deletedEntryIdentifier = deletedEntry && deletedEntry.id ? deletedEntry.id : null
        if (!deletedEntryIdentifier) {
          leaveScreen()
          return
        }
        saveUserDataChangeThenContinue(context, (latestUserData) => ({
          userEntries: readArrayOrEmpty(latestUserData.userEntries).filter((oneExistingEntry) => (
            !(oneExistingEntry && oneExistingEntry.id === deletedEntryIdentifier)
          ))
        }), function transitionAfterSave() {
          leaveScreen()
        })
      },
      onCancelled() { leaveScreen() }
    })
  }
}

export function routeToNamedScreen(routingContext) {
  const screenName = routingContext.screenName
  const applicationShellHandle = routingContext.applicationShellHandle
  const dispatchHandler = SCREEN_DISPATCH_TABLE[screenName]
  if (routingContext.applicationState) routingContext.applicationState.currentScreenName = screenName

  applicationShellHandle.replaceCurrentScreenInMainRegionWith(function mountChosenScreen(mountElement) {
    if (typeof dispatchHandler !== 'function') {
      mountPlaceholder(mountElement, 'bt-unknown-screen-placeholder', 'Screen "' + screenName + '" not implemented')
      return
    }
    dispatchHandler({
      mountElement: mountElement,
      applicationState: routingContext.applicationState,
      transitionToScreen: routingContext.transitionToScreen,
      renderFunctions: routingContext.renderFunctions,
      transitionParameters: routingContext.transitionParameters || {}
    })
  })
}
