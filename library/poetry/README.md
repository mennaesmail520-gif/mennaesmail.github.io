# Adding a poet

The Poetry section of the Language Library holds six poems inside the page
itself. A seventh, or a twentieth, can be added without touching the page or
rebuilding anything: put it in `poems.json` in this folder.

The file is a list. Each entry is one poem, and it appears after the six
already on the page, in the order it is written here.

```json
{
  "poems": [
    {
      "id": "donne-10",
      "poet": "John Donne",
      "dates": "1572–1631",
      "title": "Holy Sonnet 10: Death be not proud",
      "form": "Sonnet · 1633 · ABBAABBA CDDCEE",
      "note": "Two or three sentences on the poet and this poem.",
      "text": "Death be not proud, though some have called thee\nMighty and dreadful, for, thou art not soe,\n\nAnd better than thy stroake; why swell'st thou then?\nOne short sleepe past, wee wake eternally,",
      "gloss": [
        ["soe", "So. The old spelling is kept in the 1633 text."],
        ["stroake", "Stroke, blow."]
      ],
      "questions": [
        ["What does the poem do to death's reputation?", "It strips it: death is neither mighty nor dreadful, but a servant of fate, chance, kings and desperate men."]
      ]
    }
  ]
}
```

How the fields are read:

- `text` — the poem, exactly as written. One line of the poem per line. A blank
  line starts a new stanza. No HTML, no indentation, no paraphrase.
- `gloss` — the words a reader may not know: `[word, meaning]`, as many as the
  poem needs.
- `questions` — `[question, answer]`. The answer is hidden behind a button on
  the page and printed with the questions.
- `form` — the shape of the poem and its date, as it appears under the poet's
  name. Optional, but the shelf looks wrong without it.
- `id` — a short unique name. It becomes the anchor for that poem.
- `note` — a short note on the poet and the poem. Optional.

Everything here is served from this folder, so the file has to keep its name
and stay where it is. A poem added here shows up on the next load of the page,
with nothing else to do.

Text must be public domain, or the poet's own, or sent with permission. Do not
add a poem in a modern translation or a modern edition whose text is still in
copyright.
