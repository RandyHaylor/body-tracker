// When something of a topic was last changed that its entries follow: a name, or the
// end limit. undefined if never. Entries note it as namesFrom.

export function readNamesTime({ fieldsChanged = {} }) {
  return Object.entries(fieldsChanged)
    .filter(([settingName]) => settingName.endsWith(' name') || settingName === 'topic autoEndMinutes')
    .map(([, changedTime]) => changedTime).sort().at(-1)
}
