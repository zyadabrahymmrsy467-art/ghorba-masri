# language-content.json — تعلّم اللغة

The language section reads this file at runtime (`?v=GM_BUILD`, no-cache).
Adding a language, a level or a unit means adding data here, with no code change.

## Shape (as delivered by the research pass)

```json
{
  "version": 1,
  "languages": [
    {
      "code": "it",
      "name_ar": "الإيطالي",
      "country": "IT",
      "levels": [
        {
          "id": "a1",
          "title_ar": "المستوى الأول (A1): البداية",
          "units": [
            {
              "id": "it-a1-01",
              "title_ar": "أهلاً وتعريف بنفسك",
              "icon": "👋",
              "vocab": [{"t": "ciao", "ar": "مرحبا / سلام (للصحاب)", "p": "تشاو"}],
              "sentences": [{"t": "Mi chiamo Ahmed e sono egiziano.", "ar": "اسمي أحمد وأنا مصري."}],
              "exercises": [{"q_ar": "ازاي تقول شكراً بالإيطالي؟", "options": ["grazie", "prego", "scusi", "ciao"], "answer": 0}]
            }
          ]
        }
      ],
      "phrasebook": [{"t": "Non capisco", "ar": "مش فاهم", "p": "نون كابيسكو"}]
    }
  ]
}
```

## Rules the renderer relies on

- `languages[].code` is `it` or `de`. The section opens on the language whose `country` matches the profile country (Italy → it, Germany → de) and offers a switcher.
- The speech tag is derived from the code (`it-IT`, `de-DE`); a `speech` field overrides it.
- `levels[].id` (`a1`, `a2`) is the badge on the level header; `title_ar` is the line beside it.
- `units[].id` must be unique and stable: progress is stored in `localStorage` (`gm_lang_progress_v1`) under that id. Renaming an id resets that unit's progress.
- Vocab `t` is the target-language word, `ar` the meaning, `p` the Arabic-script pronunciation (shadda for double consonants, no stress marks — rendered as-is under the flipped card).
- `exercises[].answer` is the index of the correct option; a string that matches one option is also accepted. Exercises with fewer than two options, or vocab without `t`, are skipped rather than rendered broken.
- `phrasebook` sits inside each language and is filtered by it; a top-level `phrasebook` with a `lang` field is also accepted.
- Accepted aliases, in case a future pass renames fields: `t`/`target`/`text`/`word`, `p`/`roman`/`pron_ar`, `q_ar`/`q`/`prompt`/`question_ar`, `ar`/`meaning_ar`/`translation_ar`, `code`/`id` on levels.
- Target-language text is rendered left-to-right; Arabic stays RTL and is skipped by the English word layer.
