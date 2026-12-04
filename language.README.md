# language-content.json — تعلّم اللغة

The language-learning section reads this file at runtime (`?v=GM_BUILD`, no-cache).
Adding a language or a unit means adding data here, with no code change.

## Shape

```json
{
  "version": 1,
  "reviewed": "2026-12",
  "sample": false,
  "courses": [
    {
      "code": "IT",
      "name_ar": "الإيطالي",
      "country_ar": "إيطاليا",
      "speech": "it-IT",
      "levels": [
        {
          "code": "A1",
          "title_ar": "المستوى الأول A1",
          "units": [
            {
              "id": "it-a1-u1",
              "title_ar": "التحيات والتعريف بنفسك",
              "goal_ar": "تسلّم على الناس وتقول اسمك.",
              "vocab": [{"target": "ciao", "ar": "أهلاً", "roman": "تشاو"}],
              "sentences": [{"target": "Ciao, mi chiamo Ahmed.", "ar": "أهلاً، اسمي أحمد."}],
              "exercises": [{"type": "choice", "q": "إزاي تقول شكرًا؟", "options": ["grazie", "scusi", "ciao"], "answer": 0, "explain_ar": "grazie = شكرًا."}]
            }
          ]
        }
      ]
    }
  ],
  "phrasebook": [{"target": "Aiuto!", "ar": "مساعدة!", "category_ar": "طوارئ", "lang": "IT"}]
}
```

## Rules the renderer relies on

- `courses[].code` is `IT` or `DE`; the section opens on the course matching the profile country (Italy → IT, Germany → DE) and offers a switcher.
- `speech` is the BCP-47 tag used for `speechSynthesis` (`it-IT`, `de-DE`). If missing it is derived from `code`.
- `units[].id` must be unique and stable: progress is stored in `localStorage` under that id. Renaming an id resets that unit's progress.
- `exercises[].answer` is the index of the correct option; a string matching one of the options is also accepted.
- Exercises with fewer than two options, or vocab without `target`, are skipped rather than rendered broken.
- `phrasebook[].lang` filters phrases to the selected course. Entries without it show under every course.
- `sample: true` shows a small "sample content" note in the app; set it to false (or drop it) for the real course.
- `roman` is optional transliteration shown after a card is flipped.
- Target-language text is rendered left-to-right; Arabic stays RTL and is skipped by the English word layer.
