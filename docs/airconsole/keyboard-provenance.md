# AirConsole keyboard delivery

Verified by read-only HTTPS requests on 4 December 2026. No browser validation was performed.

The [AirConsole checklist](https://developers.airconsole.com/airconsole-checklist) links the [official AirConsole keyboard project](https://github.com/AirConsole/airconsole-keyboard) for text input. Its [example](https://github.com/AirConsole/airconsole-keyboard/blob/286dd190c2550975cf4fc68141a8153b5cbe4032/example/keyboard.html) loads the project's JS and CSS by relative paths. The project has no published semantic version; the selected commit is `286dd190c2550975cf4fc68141a8153b5cbe4032`.

The candidate loads that exact official component through jsDelivr, an independent third-party CDN. This is not a claim that AirConsole operates or endorses the CDN. It avoids adding a local copy of the library source. The repository is archived and currently contains no LICENSE or README; GitHub reports `license: null`. No MIT or other license designation is inferred.

Base URL: `https://cdn.jsdelivr.net/gh/AirConsole/airconsole-keyboard@286dd190c2550975cf4fc68141a8153b5cbe4032/`

| Relative resource | HTTP/MIME | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `airconsole-keyboard.js` | 200 / application/javascript | 19,414 | `cc18d679996a9aa4ff7b0b9a79c85354ca1ead0bee72c6b9d2f5105d83ded3d6` |
| `airconsole-keyboard.css` | 200 / text/css | 2,183 | `2fed4487af06d7a7ff1972b17a9765464ce6e5c547cc53428a4ad2202b38dcdf` |
| `images/keyboard-back.png` | 200 / image/png | 671 | `e2b5fedc47720e36471f0e828730e7937bd70a13a4ed2ef487a363bc53c11fdd` |
| `images/keyboard-shift.png` | 200 / image/png | 508 | `eec679dd2c7d161be97cc56e01b317b7b6b642cbc4007c7c5eb56964bc2f20a6` |

Every CDN response matched the SHA-256 and byte length of the corresponding raw file at the pinned official repository commit. The two images are relative dependencies of the CSS. The JS contains no CSS-style URL dependencies. Neither resource verification nor static API inspection proves phone compatibility.

Subresource integrity values for the two top-level resources, used with `crossorigin="anonymous"`:

- JS: `sha384-mPcsr83Evq8oovuQRd1J9cLISkIgZ2+mWOVu4IJsgaH4BocTfZ+0oASohO2q24c9`
- CSS: `sha384-7Uqup9FjnrWMs5LITXCuGsbSEEXSAEz7YGN6+TYE+Zj7SURY7T48O0uSgtx1dfbF`

The keyboard exposes `AirConsoleKeyboard`, independently of the [AirConsole SDK 1.11.0](https://www.airconsole.com/api/airconsole-1.11.0.js). Exact API compatibility was inspected from the pinned source: constructor with custom `layouts`; `bind`, `show`, `hide`, `setValue`; and text-bearing `onDone`/`onChange` callbacks. A layout-switch key uses a numeric `layout` property. Strings and key labels are interpreted as HTML, so supplied text must be escaped and only plain callback text may enter the host command protocol. The game must preserve its own localized alphabet and validation rules. Do not claim the keyboard itself has version 1.11.0.

Before claiming provider-ready phone input, verify the emitted controller references these exact resources and integrity values, reports resource-load failure, and completes the actual phone journeys. These checks remain separate from the HTTP evidence above.
