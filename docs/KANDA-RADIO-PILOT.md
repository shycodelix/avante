# Kanda original radio pilot (R-491)

Seoul Signal FM is a fictional, lighthearted in-world radio concept. This is **one original instrumental test fixture, not a released soundtrack, vocal performance, streamed song, consumer feature or completed catalog**. The player remains silent until a separate R-492 claim implements and verifies the opt-in player; talk programming and voting are separate future tasks. No changes to Kanda runtime, authoritative physics, HUD or existing radios.

## Roster and credit contract

The small `registry/kanda-radio.json` catalog gives five headliner acts (PARKING LOT UNIT, CHECKOUT CLUB, AFTERHOURS HOA, RUSH HOUR UNION, FRONT OF LINE) and six supporting concepts (NEIGHBORHOOD STATIC, FROSTED RECEIPT, SUNSET TRANSFER, CACHE MISS, PAPER MOON TAXI, CLOCK OUT CREW). All are independently authored **fictional working concepts**, not assertions about real artists. CLOCK OUT CREW is the latest three-member original performance unit of fictional NEIGHBORHOOD STATIC, with “Lunch Break World Tour” as its concept, not a separate produced track. PLU permanent subgroups and solo stage personas have explicit roster versions and overlapping membership; PLU ALL ACCESS is a distinct temporary project concept. CHECKOUT CLUB's concept units and annual FULL CART album use snapshots. SCAN THE LINE is a future fictional local poll concept only, without real votes, network, payment or UI here; the PLU annual album is separate. Special cross-act project snapshots preserve members' original home affiliation. Fictional year 2027 and all lineup details are illustrative authored choices, not a release schedule, real performers or a mapping of anyone else's roster. Artist, member, lineup, release and track IDs are distinct; a track inherits exactly its credited release's lineup, never a guessed lineup. One original pilot and fourteen concept-only track records; the three other locally delivered instrumental demos and all vocal/lyric drafts remain outside this fixture.

Organizational and genre-wide satire inspiration only: the user's One More Lawn dashboard-radio concept and user-requested idol-group/unit/solo/collaboration concepts. No real song, recognizable melody/hook, score, lyric, sample, brand, artist voice, instrument recording, protected assets or input audio was accessed, copied or reconstructed. No models, weights, downloaded samples, vocal synthesis, third-party generator, or paid credits. Music motifs, chords, arrangements, keyboard/pluck tones, synthesized percussion and scanner-like parking beep effects are original numerical oscillator/filter/noise synthesis. The supplied working name and title had a preliminary exact-name web search with no relevant artist hit found (irrelevant parking-zoning and B2 vinyl-track-position results); this is not an exhaustive collision, trademark or legal clearance. All other names remain unreviewed concepts. Korean/English lyric drafts are unsung and not published; an independent competent Korean-language idiom/humor review is required before publishing any lyrics or vocal version.

## Original B2 Superstar fixture

- Fictional act PARKING LOT UNIT; 126 BPM, 16 bars, F#m9–Amaj9/E–Dmaj9–C#7(b9), original syncopated notes, synthesized kick/clap/hat/bass/electric keys and parking-sensor tones, intro, verse, build, drop and final tail. Source is `scripts/kanda-radio/synthesize_b2.py`, fixed numeric seed 20261225, no input file or network access; writes an original WAV. Then encode that WAV with local FFmpeg.
- Generator SHA256 `d612d5da3fd915188f9b77b13a756c589b8fc603bb8dcd231ce5f13b788aa906`. WAV source/master SHA256 `a1f2921a5a52e522d1193d229c26f3757a8825b3fd9ceb3f10c88bf132237bd9` (reproducible, not duplicated in repository). Non-runtime MP3 fixture `tests/fixtures/kanda-radio/b2-superstar.mp3`, SHA256 `2c8ec9a477fde8dfc3d2e797a52ef8c4f0dbab71ccf4f21b6a73f63e50d20bd0`, Git blob `20d1d68b36eb7c2044882750f4df80f4f9f21f3a`. No asset under public/ or consumer code.
- Two separate isolated exports in the same local environment produced byte-identical source, WAV and MP3 matching the initial user-delivered instrumental; no across-platform byte identity promise. Actual `ffprobe` codec MP3/stereo/44,100 Hz, 32.208980 s encoded duration, 1,031,689 bytes. Actual complete FFmpeg decode 1,418,970 stereo frames, 32.176190 s, 11,351,760 float32 bytes; 0 clipped samples, peak sample 0.887908, -13.0 LUFS, -1.0 dBTP. Initial PCM master peak -1.1 dBFS, 16-bit stereo, zero clipping. Actual file decoded without errors. Last 10 ms silent and start/end boundary step approximately -63.64 dBFS; not a gapless/seamless loop. The intro, verse, build and chorus are composed section markers, not auditory review. No available listening surface or formal listening test; a positive user acknowledgement is not proof of listening QC.
- Browser 48k resampling would use approximately 12.36 MB for the same float32 stereo PCM; the validator bounds artifact transfer and complete native decode separately. R-492 must also bound actual AudioContext sample rate/buffer and release transient memory, never infer browser/device playback from this local proof.

### Reproduce without network or model

Use the pinned local environment. Render in two independent scratch directories (not the source tree or public assets).

```sh
mkdir -p /tmp/kanda-radio-a
cp scripts/kanda-radio/synthesize_b2.py /tmp/kanda-radio-a/
cd /tmp/kanda-radio-a
python3 synthesize_b2.py
ffmpeg -hide_banner -loglevel error -y -i Parking-Lot-Unit_B2-Superstar_instrumental.wav \
  -c:a libmp3lame -b:a 256k -metadata 'title=B2 Superstar (Instrumental demo)' \
  -metadata 'artist=PARKING LOT UNIT (fictional)' -metadata 'album=Kanda Afterlight radio demo' \
  Parking-Lot-Unit_B2-Superstar_instrumental.mp3
sha256sum synthesize_b2.py *.wav *.mp3
```

Repeat in a second scratch directory and compare all hashes with this manifest; compare actual bytes, not just the filename. The original composition script has no external inputs. Use only already available free tools; no package/model download or required paid service.

| Tool observed in original environment | License basis (local authoring only) |
|---|---|
| Python 3.12.16 | PSF license, installed stdlib LICENSE.txt SHA256 3b2f81fe21d181c499c59a256c8e1968455d6689d269aa85373bfb6af41da3bf |
| NumPy 2.3.5 | BSD-3-Clause, installed wheel LICENSE.txt SHA256 2046a3130e50b11c01659b3a0d963e6ae0b7436ff8e89cbcfd9e87bc6112d595 |
| SciPy 1.17.0 | BSD-3-Clause, installed wheel LICENSE.txt SHA256 4daf14e37432e7026165979ecb7a39930707a3e89bef4876cfaf9dad36ed364a |
| FFmpeg and ffprobe 7.1.6-0+deb13u1 | Debian GPL-2.0-or-later build, actual `--enable-gpl` and `ffmpeg -L`; installed copyright SHA256 28700587b4c278cd4e24adf4174a6fbe2510f27af962966d9ff15144b0b9ddbb |
| libmp3lame 3.100 | actual runtime version, LGPL-2-or-later encoder; installed Debian copyright SHA256 f0e4c5098ffedad31473eec38810c26409223858fb8d63dd7685bf225f96bc5d |

## Rights and release hold

Adam explicitly commissioned original fictional Kanda music and authorized project development/repository work. This original instrumental was generated directly for that purpose and delivered as a local demo. The fixture and its source are retained only as original project test evidence, with no third-party audio, samples, trained music/vocal weights, voice/performer identity or borrowed parts. The tools' software licenses do not license a composition, confer music clearance, or authorize a public dedication. No external tools or binaries are distributed here; no asserted CC0/other public music license or guarantee against legal/automated copyright claims. The catalog explicitly records project-authorized fixture use, no consumer release, public license unspecified, stream-safe false and no vocals. The final music release, public/monetized-stream permission, name collision and actual listening review remain separate. If a future playable candidate needs an approved public asset license, choose an authorized rights basis first; the existing `licenses.json` allowlist, `scripts/notices.mjs` and `scripts/check-licences.mjs --media` govern shipped public asset entries. Do not make a fake permitted-license entry just to pass the gate. The current non-runtime test fixture is not a shipped asset or new software dependency. Any sung lyric, speech or voice version requires further performer/model/weights and redistribution/stream-use proof.

Validate with `node --test scripts/test-kanda-radio.mjs` (roster, credit, bounds, rights and source/content hashes), then `node scripts/check-kanda-radio.mjs --decode` (actual offline ffprobe and complete decode, forced MP3 demux and file-only input protocol; hash-matched local concat descriptor is refused before probing nested content). These checks validate declared provenance and actual file bytes, not legal clearance, listening quality, or device runtime. Ava's scoped lesson k-0040 exposes the same limits and evidence. No consumer integration, posting, stream certification or speed target.
