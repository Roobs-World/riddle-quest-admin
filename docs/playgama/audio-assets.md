# Playgama bundled audio

Prepared on 30 November 2026 for the corrected Playgama QA candidate. This records source, licensing, encoding and source-level implementation evidence. It is not provider approval or a claim of completed device playback QA.

## Sources and licenses

The background track is **Cozy Puzzle In-Game 1** by **MintoDog**, obtained from the [creator's OpenGameArt upload](https://opengameart.org/content/cozy-puzzle-in-game-1). The creator identifies the track as loopable puzzle-game music and licenses it under CC0. The [original MP3](https://opengameart.org/sites/default/files/cozy_puzzle_in-game_1_bpm118.mp3) is retained byte-for-byte as `cozy-puzzle.mp3`.

The three effects come from **Interface Sounds (1.0)** by **Kenney**, downloaded through the free download flow on the [official asset page](https://kenney.nl/assets/interface-sounds). The archive includes `License.txt`, identifying the work as CC0 and allowing commercial use. The selected source files are `Audio/click_001.ogg`, `Audio/confirmation_001.ogg` and `Audio/error_001.ogg`.

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) permits copying, modification and commercial distribution without requesting permission. Attribution is not a condition, but creator names and source links are retained; these credits do not imply endorsement. Source pages and license information were checked on 30 November 2026. No purchase was made.

All delivered files are recorded music or effects produced by their credited creators. No oscillator, procedural-tone generator or synthesized game-code audio is used. The effects were converted to MP3 with FFmpeg 8.0.1, preserving the creator's sound while supporting browsers without Ogg playback:

```sh
ffmpeg -i <source.ogg> -map_metadata -1 -codec:a libmp3lame -q:a 3 <effect.mp3>
```

## Delivery inventory

Assets live in [`platforms/web/playgama/src/audio/assets`](../../platforms/web/playgama/src/audio/assets). All four files decode as MP3 at 44.1 kHz according to FFprobe. The total compressed audio payload is **5,218,566 bytes**. Music uses `preload="none"` until a player gesture.

| Delivered file | Use | Duration | Channels | Bytes |
| --- | --- | ---: | ---: | ---: |
| `cozy-puzzle.mp3` | Quiet, looping gameplay music | 130.169501 s | 2 | 5,209,989 |
| `action.mp3` | Enabled game-button actions and skip | 0.097120 s | 1 | 1,608 |
| `win.mp3` | Completed winning round | 0.289841 s | 1 | 3,482 |
| `loss.mp3` | Completed losing round | 0.161655 s | 2 | 3,487 |

Delivered SHA-256 values:

```text
534ce0956812e31814605b33216fabfa82ea5ef39375197573806659ab6fec21  cozy-puzzle.mp3
7db367f716ef9fc9def34695ca55bdd6815d316864a789a3daf84e01325788cb  action.mp3
074a20aa67bf1b7d7d0eac8c282e2521f857c0e4dc5b6248da75e9c4277e667d  win.mp3
b070d29f6f16c7b878b1426faa985eebc4b872a4a498f307a31683e74b37cde6  loss.mp3
```

Original downloaded Kenney archive and source SHA-256 values:

```text
f2193d072726d6758a5f7871b2dcc54dcce0d5c35c6f0a62f92549b327c81232  interface-sounds.zip
ccfb7fa0cccdd9faec0eb16033c732b1e308d139d80f799161495d58f7adcdb9  Audio/click_001.ogg
063564703b6094d70718a3e787a55cc9141611e4ecd6b6637f8828f79b4a8c3a  Audio/confirmation_001.ogg
46e67425d16339772e8d328fb36a49426c9467418686e11beeb71ff84b0f6433  Audio/error_001.ogg
f7966c773bbed0eca6a9c75081c44a178b38eae112724dbb5fdfbd4192d118a9  License.txt
```

The original Kenney license remains in `assets/KENNEY-LICENSE.txt`. `assets/AUDIO-NOTICES.txt` combines music provenance, conversion details and the Kenney license for inclusion in the provider artifact's existing `third-party-licenses.txt`.

## Runtime integration

[`createPlaygamaAudio`](../../platforms/web/playgama/src/audio/PlaygamaAudio.ts) owns only bundled media playback. The Playgama session owns Bridge storage and SDK event subscriptions. Initialize the controller after Bridge is ready, apply its initial audio-enabled state, and keep user mute enabled until Bridge preference loading completes. Pass `setMuted(value, false)` when applying a persisted preference to avoid writing the same value back through the subscription.

Music runs during active gameplay. UI and completion effects also work when gameplay has stopped. Trusted pointer and keyboard gestures prime the media elements for browser playback policy; failed playback is retried on a later gesture. Menu interaction can prime music, but music remains paused until gameplay starts. The controller stops all media when muted, platform audio is disabled, the SDK is paused, the document is hidden or the page is being left. The host must map ad/pause events to `setPaused` or platform audio state. A delayed successful play promise cannot restart audio after a pause; resume resynchronizes a stale successful music start without looping on rejected playback.

[`PlaygamaAudioToggle`](../../platforms/web/playgama/src/audio/PlaygamaAudioToggle.tsx) supplies a keyboard-accessible, translated mute/unmute action with an SVG speaker icon. Its labels cover the game's 16 supported locales. The controller does not read or write browser storage. Disposal removes event listeners, stops playback and releases media sources.

## Verification boundary

Completed here: official creator/license inspection, original-source hashing, compressed-file metadata inspection, and source review of mute, visibility, pause/resume and asynchronous playback handling. No automated tests or browser harnesses were run under the repository's explicit-request policy. Integrated build checks and provider/device playback QA are recorded by the release coordinator. Remaining runtime acceptance includes first-gesture sound, music looping, action/result feedback, mute persistence, platform audio changes, ad interruption, hidden-tab silence and mobile-browser resume behavior.
