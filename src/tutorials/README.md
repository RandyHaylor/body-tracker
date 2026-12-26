# Tutorials

All tutorial texts and their order are in the JSON files here. To change what users see, edit the JSON; no code changes needed. `tests/tutorials/` checks that every link and selector works.

## Flow: `newUser.tutorial.json`

Shown by `src/ui/views/tutorialScreen/`. Steps run in order.

| Field | Meaning |
|---|---|
| `id` | Unique name. `goTo` and the app refer to it |
| `kind` | `bubble` (tap to go on) or `question` |
| `text` | The message. For a question: the smaller text below the title |
| `title` | Question only. `{cycle}` is drawn with the moon as its C |
| `points` | Question only, optional. Short reasons, shown as a list |
| `choices` | Question only. `label`, and either `goTo` (a step `id`) or `action` |

Actions are what the app does next, in the `tutorial` part of `routeToNamedScreen.js`: `trackCycle`, `setUpFirstTopic`, `enableDriveSync`, `finish`.

## Tour: `cycleTour.tutorial.json`

Tips that point at parts of a screen, one at a time. Shown by `src/ui/widgets/guidedTour/`, which works on any screen.

| Field | Meaning |
|---|---|
| `id` | Unique name |
| `element` | CSS selector of what the tip is about. All matches are highlighted together. Leave it out for a tip about the whole screen |
| `title`, `text` | The tip. `{source:phases}` right after a cycle fact becomes a source number; the ids are the `explanations` in `src/policy/menstrualCycle.policy.json` |

`finishButtonText` is the last button. `example` is the made-up cycle shown behind the tips.

## A new tour

Add a JSON file with `steps`, and call `renderGuidedTour(rootElement, { steps, finishButtonText }, { onFinished })` on the screen it explains.
