# Research Projects

The Research Projects tab reads `projects.json` from this folder. Add a paper by
putting the file in `files/` and one entry in `projects.json`. Nothing is rebuilt.

    {
      "projects": [
        {
          "id": "hassan-2026-diglossia",
          "title": "Diglossia in the classroom: what students actually speak",
          "author": "Nour Hassan",
          "affiliation": "Al-Alsun, Kafrelsheikh",
          "year": "2026",
          "kind": "PDF",
          "file": "/library/research/files/hassan-2026-diglossia.pdf",
          "abstract": "Two or three sentences, the student's own words.",
          "tags": ["sociolinguistics", "education"]
        }
      ]
    }

`id` is any short unique text. `file` is the path from the site root. `kind` is
shown on the card (PDF, Word). `affiliation`, `year`, `abstract` and `tags` can
be left out. Keep the commas between entries and no comma after the last one.
