// Keeps the whole app on the device, so it opens and works without a connection,
// installed or not. The app never changes on its own: a new version is only
// reported to the page, and downloaded once the user has agreed to it.
//
// This file must stay the same from version to version, because browsers replace
// a changed service worker without asking. What a version consists of is in
// app-version.json (made by tools/buildWebVersion.js):
//   { version, files: [[path from here, SHA-256 of the content in base64]] }
// Every version is stored complete, each file checked against its hash, or not
// used at all. Stored are only the app's own files: never user data, never
// anything from Google.
//
// The page sends { request: 'checkForUpdate' }, answered with { newVersion }
// (null: none, or no connection), and { request: 'installUpdate', version },
// answered with { isInstalled }. See src/pwa/offerAppUpdateWhenAvailable.js.

const VERSION_CACHE_NAME = 'body-tracker-version'
const FILES_CACHE_NAME_START = 'body-tracker-files-'
const DOWNLOADS_AT_ONCE = 8
const DOWNLOAD_ATTEMPTS = 3

const buildFileAddress = (filePath) => new URL(filePath, self.location.href).href
const APP_FOLDER_ADDRESS = buildFileAddress('./')
const VERSION_FILE_ADDRESS = buildFileAddress('./app-version.json')
const ADDRESSES_LEFT_TO_THE_BROWSER = [VERSION_FILE_ADDRESS, buildFileAddress('./service-worker.js')]

// The version the user has, read once per start of this worker.
let usedVersionPromise = null

async function readUsedVersion() {
  const versionCache = await caches.open(VERSION_CACHE_NAME)
  const storedVersion = await versionCache.match(VERSION_FILE_ADDRESS)
  return storedVersion ? storedVersion.json() : null
}

function getUsedVersion() {
  if (!usedVersionPromise) usedVersionPromise = readUsedVersion()
  return usedVersionPromise
}

async function calculateContentHash(response) {
  const hashBytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()))
  return btoa(String.fromCharCode(...hashBytes))
}

async function downloadFile(fileAddress, fetchOptions) {
  for (let attemptNumber = 1; ; attemptNumber++) {
    try {
      const response = await fetch(fileAddress, { cache: 'no-store', ...fetchOptions })
      if (response.ok) return response
      throw new Error(fileAddress + ' answered ' + response.status)
    } catch (downloadError) {
      if (attemptNumber === DOWNLOAD_ATTEMPTS) throw downloadError
      await new Promise((resolve) => setTimeout(resolve, attemptNumber * 1000))
    }
  }
}

async function storeFile([filePath, contentHash], newCache, usedCache) {
  const fileAddress = buildFileAddress(filePath)
  // Most files stay the same between versions.
  const storedFile = usedCache && await usedCache.match(fileAddress)
  const isUnchanged = storedFile && await calculateContentHash(storedFile.clone()) === contentHash
  await newCache.put(fileAddress, isUnchanged ? storedFile : await downloadFile(fileAddress, { integrity: 'sha256-' + contentHash }))
}

// Downloads a version completely, then uses it from the next opening on.
async function useVersion(newVersion) {
  const usedVersion = await getUsedVersion()
  const usedCache = usedVersion && await caches.open(FILES_CACHE_NAME_START + usedVersion.version)
  const newCacheName = FILES_CACHE_NAME_START + newVersion.version
  try {
    const newCache = await caches.open(newCacheName)
    for (let firstIndex = 0; firstIndex < newVersion.files.length; firstIndex += DOWNLOADS_AT_ONCE) {
      await Promise.all(newVersion.files.slice(firstIndex, firstIndex + DOWNLOADS_AT_ONCE).map((oneFile) => storeFile(oneFile, newCache, usedCache)))
    }
  } catch (storageError) {
    await caches.delete(newCacheName)
    throw storageError
  }
  const versionCache = await caches.open(VERSION_CACHE_NAME)
  await versionCache.put(VERSION_FILE_ADDRESS, new Response(JSON.stringify(newVersion)))
  usedVersionPromise = null
  const cacheNames = await caches.keys()
  await Promise.all(cacheNames
    .filter((oneName) => oneName.startsWith(FILES_CACHE_NAME_START) && oneName !== newCacheName)
    .map((oneName) => caches.delete(oneName)))
}

async function storeAppOnFirstVisit() {
  if (await getUsedVersion()) return
  await useVersion(await (await downloadFile(VERSION_FILE_ADDRESS)).json())
}

async function answerRequest({ request, version }) {
  if (request === 'checkForUpdate') {
    try {
      const response = await fetch(VERSION_FILE_ADDRESS, { cache: 'no-store' })
      const publishedVersion = await response.json()
      const usedVersion = await getUsedVersion()
      const isNew = response.ok && usedVersion !== null && publishedVersion.version !== usedVersion.version
      return { newVersion: isNew ? publishedVersion.version : null }
    } catch (checkError) {
      return { newVersion: null }
    }
  }
  try {
    const publishedVersion = await (await downloadFile(VERSION_FILE_ADDRESS)).json()
    if (publishedVersion.version !== version) return { isInstalled: false }
    await useVersion(publishedVersion)
    return { isInstalled: true }
  } catch (updateError) {
    console.warn('The update did not work:', updateError)
    return { isInstalled: false }
  }
}

async function readAppFile(fileAddress, request) {
  const usedVersion = await getUsedVersion()
  const filesCache = usedVersion && await caches.open(FILES_CACHE_NAME_START + usedVersion.version)
  return (filesCache && await filesCache.match(fileAddress)) || fetch(request)
}

self.addEventListener('install', (event) => event.waitUntil(storeAppOnFirstVisit()))
self.addEventListener('message', (event) => {
  event.waitUntil(answerRequest(event.data).then((answer) => event.ports[0].postMessage(answer)))
})
self.addEventListener('fetch', (event) => {
  const fileAddress = event.request.url.split(/[?#]/)[0]
  if (event.request.method !== 'GET' || !fileAddress.startsWith(APP_FOLDER_ADDRESS)) return
  if (ADDRESSES_LEFT_TO_THE_BROWSER.includes(fileAddress)) return
  event.respondWith(readAppFile(fileAddress, event.request))
})
