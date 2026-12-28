// Boot entry. Mounts the three-region application shell, then routes the
// main region using the router defined in src/app/applicationStateAndRouting/.
// On boot we check whether local encrypted data is present: if not, we
// route to the IntroScreen; if present, we route to the LoginScreen.
// Subsequent transitions are driven by event callbacks each screen
// invokes — the router translates those into named-screen transitions
// and re-mounts the right view.
//
// Before all that, the app makes sure that it is the only tab in use, and that the
// browser can do the encryption.
//
// The global menu's "Delete Local Files" wipe re-routes back to the
// initial-decision flow so a wipe consistently lands the user at intro.
// Service worker registration and the secure-keyboard tap-outside hook
// are preserved.

import { renderApplicationShellWithThreeRegions } from '../ui/applicationShell/renderApplicationShellWithThreeRegions.js'
import { renderIntroScreen } from '../ui/views/introScreen/renderIntroScreen.js'
import { renderPasscodeCreationScreen } from '../ui/views/passcodeCreationScreen/renderPasscodeCreationScreen.js'
import { renderLoginScreen } from '../ui/views/loginScreen/renderLoginScreen.js'
import { renderLockScreen } from '../ui/views/lockScreen/renderLockScreen.js'
import { renderWelcomeBackScreen } from '../ui/views/welcomeBackScreen/renderWelcomeBackScreen.js'
import { renderConnectViaGoogleDriveScreen } from '../ui/views/connectViaGoogleDriveScreen/renderConnectViaGoogleDriveScreen.js'
import { renderEnableGoogleDriveSyncScreen } from '../ui/views/enableGoogleDriveSyncScreen/renderEnableGoogleDriveSyncScreen.js'
import { renderBackupsScreen } from '../ui/views/backupsScreen/renderBackupsScreen.js'
import { renderChangePasscodeScreen } from '../ui/views/changePasscodeScreen/renderChangePasscodeScreen.js'
import { renderSyncQuestion } from '../ui/widgets/syncQuestion/renderSyncQuestion.js'
import { renderDeleteLocalFilesScreen } from '../ui/views/deleteLocalFilesScreen/renderDeleteLocalFilesScreen.js'
import { renderAppMenuScreen } from '../ui/views/appMenuScreen/renderAppMenuScreen.js'
import { renderAppOptionsScreen } from '../ui/views/appOptionsScreen/renderAppOptionsScreen.js'
import { renderTopicSettingsScreen } from '../ui/views/topicSettingsScreen/renderTopicSettingsScreen.js'
import { renderRemoveTopicsScreen } from '../ui/views/removeTopicsScreen/renderRemoveTopicsScreen.js'
import { renderCreateImportTopicScreen } from '../ui/views/createImportTopicScreen/renderCreateImportTopicScreen.js'
import { renderExportTopicTemplateScreen } from '../ui/views/exportTopicTemplateScreen/renderExportTopicTemplateScreen.js'
import { renderExportDataHelpScreen } from '../ui/views/exportDataHelpScreen/renderExportDataHelpScreen.js'
import { renderHomeScreen } from '../ui/views/homeScreen/renderHomeScreen.js'
import { renderEntryCreationScreen } from '../ui/views/entryCreationScreen/renderEntryCreationScreen.js'
import { renderMyEntriesScreen } from '../ui/views/myEntriesScreen/renderMyEntriesScreen.js'
import { renderEncryptionNotPossibleScreen } from '../ui/views/encryptionNotPossibleScreen/renderEncryptionNotPossibleScreen.js'
import { renderEntryEditOverlay } from '../ui/views/entryEditOverlay/renderEntryEditOverlay.js'
import { renderImportEncryptedFileFromLocalFileSystemScreen } from '../ui/views/importEncryptedFileScreen/renderImportEncryptedFileFromLocalFileSystemScreen.js'
import { renderPrivacyPolicyScreen } from '../ui/views/privacyPolicyScreen/renderPrivacyPolicyScreen.js'
import { renderTutorialScreen } from '../ui/views/tutorialScreen/renderTutorialScreen.js'
import { renderNotHavingPeriodsScreen } from '../ui/views/notHavingPeriodsScreen/renderNotHavingPeriodsScreen.js'
import { renderCycleSymptomEntryScreen } from '../ui/views/cycleSymptomEntryScreen/renderCycleSymptomEntryScreen.js'
import { renderCycleTourScreen } from '../ui/views/cycleTourScreen/renderCycleTourScreen.js'
import { renderCycleSetupScreen } from '../ui/views/cycleSetupScreen/renderCycleSetupScreen.js'
import { renderCycleOverviewScreen } from '../ui/views/cycleOverviewScreen/renderCycleOverviewScreen.js'
import { renderReportsScreen } from '../ui/views/reportsScreen/renderReportsScreen.js'
import { renderDeletedRecordQuestion } from '../ui/widgets/deletedRecordQuestion/renderDeletedRecordQuestion.js'
import { renderRemovedCycleQuestion } from '../ui/widgets/removedCycleQuestion/renderRemovedCycleQuestion.js'
import { renderCloseStartDatesQuestion } from '../ui/widgets/closeStartDatesQuestion/renderCloseStartDatesQuestion.js'
import { renderMissedPeriodsQuestion } from '../ui/widgets/missedPeriodsQuestion/renderMissedPeriodsQuestion.js'
import { renderPeriodQuestionWizard } from '../ui/widgets/periodQuestionWizard/renderPeriodQuestionWizard.js'
import { renderUnusualCycleQuestion } from '../ui/widgets/unusualCycleQuestion/renderUnusualCycleQuestion.js'
import { renderRemoveCycleQuestion } from '../ui/widgets/removeCycleQuestion/renderRemoveCycleQuestion.js'
import { renderCycleSettingsScreen } from '../ui/views/cycleSettingsScreen/renderCycleSettingsScreen.js'
import { createApplicationRoutingState } from './applicationStateAndRouting/createApplicationRoutingState.js'
import { decideInitialScreenBasedOnLocalDataPresence } from './applicationStateAndRouting/decideInitialScreenBasedOnLocalDataPresence.js'
import { endUserSession } from './endUserSession.js'
import { routeToNamedScreen } from './applicationStateAndRouting/routeToNamedScreen.js'
import { loadGoogleSignInScript } from '../auth/loadGoogleSignInScript.js'
import { checkWhetherKeyCanBeCalculated } from '../encryption/checkWhetherKeyCanBeCalculated.js'
import { checkWhetherThisTabMayRunApp } from '../oneTab/checkWhetherThisTabMayRunApp.js'
import { applyAppearance } from '../options/applyAppearance.js'
import { readLockTimeoutMs } from '../options/readLockTimeoutMs.js'
import { setWhetherAppIsUnlockedForLog } from '../logging/applicationLogEntryStoreState.js'
import { checkWhetherEncryptedUserDataSessionIsLoggedIn } from '../persistence/checkWhetherEncryptedUserDataSessionIsLoggedIn.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { detectStandaloneDisplayMode } from '../pwa/detectStandaloneDisplayMode.js'
import { offerAppUpdateWhenAvailable } from '../pwa/offerAppUpdateWhenAvailable.js'
import { registerServiceWorkerOnWindowLoad } from '../pwa/registerServiceWorkerOnWindowLoad.js'
import { applySecureKeyboardSettings } from '../secureInput/secureKeyboardSettingsState.js'
import { closeSecureKeyboardOnTapOutsideKeyboardAndSecureFields } from '../secureInput/closeSecureKeyboardOnTapOutside.js'
import { startTrackingUserActivityForInactivityLock } from '../security/startTrackingUserActivityForInactivityLock.js'
import { logStep } from '../logging/logStep.js'

const SCREEN_RENDER_FUNCTIONS = {
  renderIntroScreen: renderIntroScreen,
  renderPasscodeCreationScreen: renderPasscodeCreationScreen,
  renderLoginScreen: renderLoginScreen,
  renderLockScreen: renderLockScreen,
  renderWelcomeBackScreen: renderWelcomeBackScreen,
  renderConnectViaGoogleDriveScreen: renderConnectViaGoogleDriveScreen,
  renderEnableGoogleDriveSyncScreen: renderEnableGoogleDriveSyncScreen,
  renderBackupsScreen: renderBackupsScreen,
  renderChangePasscodeScreen: renderChangePasscodeScreen,
  renderSyncQuestion: renderSyncQuestion,
  renderDeleteLocalFilesScreen: renderDeleteLocalFilesScreen,
  renderAppMenuScreen: renderAppMenuScreen,
  renderAppOptionsScreen: renderAppOptionsScreen,
  renderTopicSettingsScreen: renderTopicSettingsScreen,
  renderRemoveTopicsScreen: renderRemoveTopicsScreen,
  renderCreateImportTopicScreen: renderCreateImportTopicScreen,
  renderExportTopicTemplateScreen: renderExportTopicTemplateScreen,
  renderExportDataHelpScreen: renderExportDataHelpScreen,
  renderHomeScreen: renderHomeScreen,
  renderEntryCreationScreen: renderEntryCreationScreen,
  renderMyEntriesScreen: renderMyEntriesScreen,
  renderEntryEditOverlay: renderEntryEditOverlay,
  renderImportEncryptedFileFromLocalFileSystemScreen: renderImportEncryptedFileFromLocalFileSystemScreen,
  renderPrivacyPolicyScreen: renderPrivacyPolicyScreen,
  renderTutorialScreen: renderTutorialScreen,
  renderCycleSymptomEntryScreen: renderCycleSymptomEntryScreen,
  renderCycleTourScreen: renderCycleTourScreen,
  renderCycleSetupScreen: renderCycleSetupScreen,
  renderCycleOverviewScreen: renderCycleOverviewScreen,
  renderReportsScreen: renderReportsScreen,
  renderCycleSettingsScreen: renderCycleSettingsScreen,
  renderCloseStartDatesQuestion: renderCloseStartDatesQuestion,
  renderDeletedRecordQuestion: renderDeletedRecordQuestion,
  renderRemovedCycleQuestion: renderRemovedCycleQuestion,
  renderMissedPeriodsQuestion: renderMissedPeriodsQuestion,
  renderNotHavingPeriodsScreen: renderNotHavingPeriodsScreen,
  renderPeriodQuestionWizard: renderPeriodQuestionWizard,
  renderUnusualCycleQuestion: renderUnusualCycleQuestion,
  renderRemoveCycleQuestion: renderRemoveCycleQuestion
}

export async function bootApplication() {
  const rootElement = document.body
  const applicationState = {}
  logStep('The app starts', { 'installed': detectStandaloneDisplayMode(), 'internet': navigator.onLine })
  if (!await checkWhetherThisTabMayRunApp(rootElement, { dropSession: () => endUserSession(applicationState) })) return
  const [deviceSpecificSettings, encryptionIsPossible] = await Promise.all([getDeviceSpecificUserSettings(), checkWhetherKeyCanBeCalculated()])
  if (!encryptionIsPossible) {
    applyAppearance(document, deviceSpecificSettings)
    renderEncryptionNotPossibleScreen(rootElement, { onTryAgainRequested: () => location.reload() })
    return
  }
  applySecureKeyboardSettings(deviceSpecificSettings)
  applicationState.deviceSpecificSettings = deviceSpecificSettings
  logStep('The settings of this device are read', { 'found': Boolean(deviceSpecificSettings), 'Drive sync': Boolean(deviceSpecificSettings?.googleDriveSyncEnabled) })

  const routingState = createApplicationRoutingState()

  const applicationShellHandle = renderApplicationShellWithThreeRegions({
    hostElement: rootElement,
    onAfterDeleteLocalFiles: function onAfterDeleteLocalFilesCallback() {
      endUserSession(applicationState, { storedDataWasWiped: true })
      routingState.transitionToScreen('intro', { reason: 'globalMenuWipe' })
    }
  })

  // v1 App.vue:78 + 553-573: inactivity timer that locks the app, after the
  // time chosen in App settings.
  // Only run while the user is on an authenticated screen — never on
  // intro, login, passcodeCreation, lockScreen, welcomeBack (where there is
  // no session yet to lock back to). Re-armed on every screen transition.
  const SCREEN_NAMES_THAT_REQUIRE_INACTIVITY_LOCK_TRACKING = new Set([
    'home', 'appMenu', 'entryCreation', 'myEntries', 'entryEditOverlay',
    'createImportTopic', 'topicSettings', 'removeTopics', 'exportTopicTemplate', 'exportDataHelp',
    'enableGoogleDriveSync', 'connectViaGoogleDrive', 'backups', 'changePasscode',
    'tutorial', 'privacyPolicy', 'deleteLocalFiles', 'cycleSymptomEntry', 'notHavingPeriods', 'cycleTour', 'cycleSetup',
    'cycleOverview', 'cycleSettings', 'appOptions', 'reports', 'importUserDataFile'
  ])
  // The first two sign in to Google, and the third had passcodes typed into it, so
  // unlocking does not reopen them.
  const SCREEN_NAMES_NOT_REOPENED_AFTER_UNLOCKING = new Set(['enableGoogleDriveSync', 'connectViaGoogleDrive', 'changePasscode'])
  let screenToReturnToAfterUnlocking = null
  let stopInactivityLockTrackingFunction = null
  let trackedLockTimeoutMs = null
  function ensureInactivityLockTrackingMatchesScreen(currentScreenName) {
    const shouldBeTracking = SCREEN_NAMES_THAT_REQUIRE_INACTIVITY_LOCK_TRACKING.has(currentScreenName)
    const lockTimeoutMs = readLockTimeoutMs(applicationState.deviceSpecificSettings)
    if (stopInactivityLockTrackingFunction && lockTimeoutMs !== trackedLockTimeoutMs) {
      stopInactivityLockTrackingFunction()
      stopInactivityLockTrackingFunction = null
    }
    if (shouldBeTracking && !stopInactivityLockTrackingFunction) {
      trackedLockTimeoutMs = lockTimeoutMs
      stopInactivityLockTrackingFunction = startTrackingUserActivityForInactivityLock(
        function onInactivityTimeoutExpiredLockApp() {
          logStep('Not used for a while, so the app locks')
          routingState.transitionToScreen('lock', { reason: 'inactivity', returnTo: screenToReturnToAfterUnlocking })
        },
        { timeoutDurationMs: lockTimeoutMs }
      )
    } else if (!shouldBeTracking && stopInactivityLockTrackingFunction) {
      stopInactivityLockTrackingFunction()
      stopInactivityLockTrackingFunction = null
    }
  }

  routingState.subscribeToScreenTransitions(function onScreenTransition(screenName, transitionParameters) {
    if (screenName !== 'lock') {
      screenToReturnToAfterUnlocking = SCREEN_NAMES_NOT_REOPENED_AFTER_UNLOCKING.has(screenName)
        ? { screenName: 'home', transitionParameters: {} }
        : { screenName, transitionParameters }
    }
    ensureInactivityLockTrackingMatchesScreen(screenName)
    setWhetherAppIsUnlockedForLog(screenName !== 'lock' && checkWhetherEncryptedUserDataSessionIsLoggedIn())
    logStep('Screen opened', { 'screen': screenName })
    applyAppearance(document, applicationState.deviceSpecificSettings)
    routeToNamedScreen({
      screenName: screenName,
      transitionParameters: transitionParameters,
      applicationShellHandle: applicationShellHandle,
      applicationState: applicationState,
      transitionToScreen: routingState.transitionToScreen,
      renderFunctions: SCREEN_RENDER_FUNCTIONS
    })
  })

  const initialScreenName = await decideInitialScreenBasedOnLocalDataPresence()
  logStep('Looked for data on this device', { 'found': initialScreenName === 'login' })
  routingState.transitionToScreen(initialScreenName, { reason: 'boot' })

  closeSecureKeyboardOnTapOutsideKeyboardAndSecureFields(document)

  // Only with sync on, so signing in again is quick. If it can't load now, the
  // Drive screens load it.
  if (deviceSpecificSettings && deviceSpecificSettings.googleDriveSyncEnabled) loadGoogleSignInScript().catch(() => {})

  registerServiceWorkerOnWindowLoad()
  offerAppUpdateWhenAvailable(rootElement, () => location.reload())
}

if (typeof document !== 'undefined') {
  bootApplication()
}
