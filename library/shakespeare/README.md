# Adding a word

The glossary on this page is read from `glossary.json` in this folder. A word
added here appears in the list the next time the page is opened; nothing is
rebuilt and nothing else needs touching.

The file is a list of entries, in alphabetical order:

```json
{
  "words": [
    {
      "w": "hath",
      "m": "has",
      "n": "Third person singular: he hath.",
      "q": "How now? What hath befall’n?",
      "c": "Hamlet, Act IV, Scene iii"
    }
  ]
}
```

- `w` — the word as Shakespeare writes it. It is also the sort key: the page
  files it under its first letter, ignoring a leading apostrophe, so `’tis`
  sits under T.
- `m` — the modern English for it, in a few words.
- `n` — a note on the grammar or the usage. Optional; leave it out when the
  meaning is all that needs saying.
- `q` — one line from the plays or the poems, exactly as written.
- `c` — where the line comes from: the play, the act and the scene, or the
  sonnet number.

Two rules for the quotations, because a wrong one is worse than none:

1. The line must be real, and it must contain the word.
2. It must be given with its play and act and scene, so a reader can find it.

The list is loaded when the page opens. If the file is missing or renamed, the
page says so and shows nothing, so keep the name and the folder.
