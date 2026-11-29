# Android listing assets

Prepared on 29 November 2026. These exports have been inspected locally; none has been uploaded to Play Console.

| Export | Dimensions / format | Suggested alt text |
| --- | --- | --- |
| [App icon](icon-512.png) | 512×512 RGBA PNG; 152,141 bytes | Riddle Quest's smiling R mascot |
| [Feature graphic](feature-graphic-1024x500.png) | 1024×500 RGB PNG | Riddle Quest title beside its smiling R mascot on a plum background |
| [Classic gameplay](offline-classic-1080x2115.png) | 1080×2115 RGB PNG | Classic riddle with answer boxes, letter keyboard, hints and skip controls |
| [Offline menu](offline-menu-1080x2115.png) | 1080×2115 RGB PNG | Offline game modes, saved Classic progress and app settings |

The icon reuses the [existing brand source](../../../facebook/assets/icon-1024.png). The [feature source](feature-graphic-source.png) was generated with the built-in image tool using the [recorded prompt](feature-graphic-prompt.txt). Its initial output was 1774×887 rather than the requested dimensions. After the owner approved local image resizing and exports, the icon was resized and the feature source was proportionally fitted to the required canvas. Originals remain unchanged.

The two phone images are genuine captures of the installed verification APK, SHA-256 `304e5da26710dad64c8229932a42b8f09d9d9b8170ae1dab718db446d1bbb68e`. They show offline play, not successful hosted account acceptance. Exports retain the observed app viewport (y=81 through 2196) and remove only the OS status/navigation bars; app pixels are unaltered. The [raw evidence](../../evidence/2026-11-29-device/) and [device receipt](../../evidence/android-final-device-2026-11-29.json) preserve the full captures.

The [export manifest](exports.json) records operations, dimensions and checksums. The icon and feature graphic match their required dimensions. Both screenshot sides fall within 320–3840 pixels and their long-to-short ratio is below 2. These are the baseline file checks from [Google's preview-asset requirements](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en), not confirmation of store acceptance. Additional 9:16 gameplay captures would be needed for Google's recommended three-image game-promotion presentation.
