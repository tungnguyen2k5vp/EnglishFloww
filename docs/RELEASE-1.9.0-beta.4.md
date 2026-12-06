# EnglishFlow 1.9.0-beta.4 — 5 December 2026

The user's updated priority is a usable offline app, with TOEIC/IELTS vocabulary by level. Bulk photo collection has stopped. Existing reviewed photographs remain available; learners may add or replace a word's photograph from its dictionary entry.

## Shipped behavior

- TOEIC and IELTS each have nine packs: three A2 foundation, three B1 intermediate and three B2 advanced packs. Each pack contains 50 memberships, with Vietnamese meanings, sourced IPA, English definitions, bilingual examples and collocations. Levels are editorial estimates, without an exam score guarantee.
- Both tracks have visible shortcuts on the vocabulary screen. The shared mobile/desktop catalog supports search, exam/topic/personal filters, level grouping, full previews and explicit pack import. Practice can use the chosen exam and level. Adding a pack does not create learned cards or reschedule existing cards.
- The shared scheduler retains selected senses, personal edits, images and source passages. Back navigation, drafts, retries, one schedule commit, interrupted sessions and backup/restore remain supported.
- The player adds A–B repeat and optional transcript following, which yields after manual scrolling. Safe sentence contractions are accepted in sentence entry; word spelling remains strict. Grammar exposes prerequisites, common errors and a filter for weak lessons based on the most recent attempt.
- Media packs have versioned filenames, published manifest fingerprints, per-file hashes and atomic installation. The Android APK contains the starter; optional photos/audio/video are imported separately. Android file selection starts in Download for media packs.

## Measured library

| Item | Actual |
|---|---:|
| All catalog packs | 60 |
| Packs containing at least 50 curated senses | 30 |
| TOEIC / IELTS packs | 9 / 9 |
| All memberships / unique catalog senses | 1,860 / 1,589 |
| Curated senses / reviewed photographed senses | 1,386 / 498 |
| Bilingual readings meeting structural requirements | 100 |
| Long listening lessons | 60 |
| Human / synthetic long audio | 20 / 40 |
| Real filmed videos / legacy video | 20 / 1 |
| Grammar lessons with ten questions | 80 |
| Distinct lesson / contextual vocabulary questions | 1,429 / 1,386 |
| Distinct questions combined | 2,815 |

The original vocabulary goals of 3,000 memberships and 2,500 unique senses have not been reached. The 30 smaller legacy packs are counted separately from the 30 complete 50-item packs. The 35 short Tatoeba recordings remain sentence practice and are not counted as long listening lessons. Machine-readable results: `CONTENT_QUALITY.json`.

## Sources, migration and limitations

The authored TOEIC/IELTS prose is EnglishFlow material, not copied exam papers. IPA is enriched from the pinned local dictionary; source labels disclose its upstream generated IPA. Photos carry individual Wikimedia source/license/hash and visual-review notes. Literary recordings are LibriVox/James Baldwin with separately attributed English texts and EnglishFlow translations. VOA clips retain the original filmed lessons; selected clips exclude identified third-party songs or unrelated inserted pictures. Their source pages and transformations are in the photo/audio manifests.

Paragraph timing for human recordings and videos is based on ASR estimates and text comparison, without a claim of manual acoustic alignment. Synthetic boundaries are measured from PCM frames. Native pronunciation and local writing checks are retained; their results are learning feedback rather than certified IELTS scores. Optional AI/cloud services are still unconfigured, as requested earlier.

State/storage keys remain unchanged. New collection exam/stage fields are optional and validated. Catalog import merges membership without resetting schedules, notes or personal overrides. Private phone backups and test fixtures live in ignored `.artifacts`; do not publish them.

## Validation

- `npm test`: all six existing Node suites pass, including shared scheduler, migration, dictionary and assessment checks.
- `npm run test:content`: sense references, grammar, media paths/hashes, question IDs, pack boundaries and additive imports pass.
- `scripts/content-e2e.mjs`: read → sense → passage → learn/retry/restart, real audio, atomic/corrupt/cancelled pack import and personal image export pass.
- `scripts/exam-catalog-e2e.mjs`: both 9×50 exam tracks, all levels, full previews, import, Back/filter restoration and practice pass on mobile and desktop.
- `scripts/practice-player-e2e.mjs`: ten contextual answers, schedule preservation, actual A–B looping, 360/390/430 bounds and desktop pass.
- `scripts/offline-content-e2e.mjs`: production service-worker starter, reading/photos/MP3, exact HTTP 206 ranges and offline file import pass.
- `scripts/physical-content.mjs` and `scripts/physical-exam-catalog.mjs`: pass on realme RMX3085 / Android 13, including hardware Back, keyboard, drafts, unchanged existing learner cards/collections and kill/reopen. Original raw state and draft are restored in `finally`.
- `scripts/physical-media-packs.mjs`: all nine optional packs installed through Android SAF; imported human audio and filmed H.264/AAC video decode/seek locally and pause on Home. Original learner state/draft restored. Results and exact filenames: `test-results/content/physical/media-pack-results.json`.
- Rendered mobile/desktop, dark and enlarged-text exam views inspected. Impeccable's rendered 390×844 catalog scan returned `[]`. No full TalkBack certification or additional-device matrix is claimed.

Build and install:

```powershell
npm run build:content
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-android.ps1 -JavaHome 'C:/Program Files/Java/jdk-19' -AndroidHome 'C:/Users/Admin/AppData/Local/Android/Sdk'
& 'C:/Users/Admin/AppData/Local/Android/Sdk/platform-tools/adb.exe' -s YOUR_DEVICE_SERIAL install -r releases/EnglishFlow-Android-1.9.0-beta.4.apk
```

Native test reports and screenshots are under `test-results/content/physical`; browser reports and screenshots are under `test-results/content`. The universal APK is about 302 MiB, mainly due to the retained offline acoustic model and native runtimes. Optional media is verified absent from the APK ZIP. Native file-provider reads are materialized once for packs up to 80 MB to avoid reopening the content URI for each file; larger packs retain bounded file slices. Release hash and final counts: `releases/verification-1.9.0-beta.4.json`.

All installation and native checks completed before ADB subsequently reported `unauthorized`. Only the final convenience step of leaving the device on the TOEIC catalog was unavailable. Open Vocabulary → TOEIC or IELTS in the installed app.

Impeccable found setup issues in your project. Run `/impeccable doctor` to see them. Fixing them lets Impeccable catch design problems as you build.
