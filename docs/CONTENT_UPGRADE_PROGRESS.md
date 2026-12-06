# EnglishFlow content upgrade — 4 December 2026

Starting point: main 3f75efc, local 1.8.0 changes preserved. Private source snapshot: `.artifacts/upgrade-20261204/source-before.zip`. Six existing Node suites and TypeScript passed before changes.

| Flow | Evidence | Gap | Priority / acceptance |
|---|---|---|---|
| Read/listen → save | components, readers; PDF pages 1,25 | Lookup drops passage and hides additional local senses | P0: selected sense, photo and bilingual passage survive restart |
| Learn/review | shared vocabulary scheduler/study, tests | Shared engine already exists; passive foreground clock counts idle | P0: preserve due dates, one commit, stop clock after inactivity |
| Vocabulary library | catalog.json | 30 packs / 360 words; no photographic sense model | P0: reviewed photos, license manifests, A1–B2 |
| Reading | data + open-content | 22 articles | P1: 100 bilingual articles, 5 explained questions each |
| Listening | data + open-content | 38 entries, 35 short sentence recordings | P1: separate sentence practice; 60 complete lessons, measured timings |
| Grammar | data + curriculum; PDF page 55 | 60 lessons, usually 2 questions | P1: 80 lessons, 10 questions, prerequisites/errors |
| Offline | Android interceptor + service worker | Buffered media, broad precache | P0: streamed ranges; versioned hash-checked packs; bounded starter |

Baseline omissions above are code findings and visual observations, not newly reproduced runtime failures. The supplied PDF is EnglishFlow evidence, not a 4English reference. Official 4English site is a UX reference only.

Milestones A–E remain in progress. Record measured counts and test results here; do not infer completion from schema fields or downloaded but unreviewed media.

Current implementation and measured validation are recorded in [RELEASE-1.9.0-beta.4.md](RELEASE-1.9.0-beta.4.md). The additive migration, unified schedule, context persistence and atomic offline media import remain in place. No automatic scheduling of new catalog entries.

Exact content report: `docs/CONTENT_QUALITY.json`. The vocabulary quantity goals remain unmet; reading, long audio, human audio, real video, grammar and total question targets are met by the current structural checks. The user revised the photo requirement on 5 December: photos are optional for new senses. The 35 short Tatoeba recordings remain sentence practice; human and synthetic narration are separately labelled.
