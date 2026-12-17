# Phonetics

One page at `/library/phonetics/` that carries the whole Phonetics tab: the eight lessons in her order, every sound made on the page, and the front view of the lips with the puff of air for /p/ against /b/.

Plain HTML, CSS and JavaScript. No build step, no framework, no network request of its own.

Every word you hear is the browser's own English voice saying a real word or sentence. The melody lessons no longer sing a tone: the intonation lesson plays the sentence itself, once as a statement and once as a question, so the rise and the fall live inside the words. The only synthesised sound left is the short puff of air for /p/ in the lab, which is noise on purpose.

## Putting her own voice in

Any sound on the page can be a recording instead of the device voice. In `phonetics.js` there is one object to edit:

```js
var RECORDED = {};   /* e.g. { 'tune-rising': 'sounds/tune-rising.mp3' } */
```

Put the recordings in `library/sounds/`, then list each one by id. A listed id plays the file; every other id keeps using the device voice, so a recording can be added one at a time. The ids are:

`tune-falling`, `tune-rising`, `tune-fallrise`, `tune-risefall`, `tune-level` (the sentence "I'd like a cup of tea" in each shape), `pair-statement`, `pair-question` ("You're coming." / "You're coming?"), `meaning-falling`, `meaning-rising`, `meaning-fallrise`, `meaning-risefall`, `tag-falling`, `tag-rising`, `sincere`, `flat`, `vowel-i` ("see"), `vowel-u` ("two").

Paths are relative to the page, so `sounds/tune-rising.mp3` means `library/phonetics/sounds/tune-rising.mp3`. If the files sit in `library/sounds/` instead, write `../sounds/tune-rising.mp3`.

## Files

```
library/phonetics/index.html      the page and its prose
library/phonetics/phonetics.css   its styles
library/phonetics/data.js         the content the interactive parts render
library/phonetics/quizzes.js      the eight question sets, as they are on the live tab
library/phonetics/phonetics.js    the drawings, the sound engine, the quizzes
library/index.html                your live Library page, with one row added
library-index.diff                the exact difference against the live file
```

## To add it

Unzip at the root of the repo so the files land as `library/phonetics/...`, then commit and push. Nothing else changes, and the app bundle is not touched.
