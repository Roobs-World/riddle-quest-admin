# GamePush initial review preparation — 4 December 2026

Status: **prepared, unsubmitted**. The observed account is **Guest**; authenticated developer access and a GamePush game record have not been established. The game ID is unknown. No agreement has been accepted, review request sent, artifact uploaded, paid service enabled or public release verified in this preparation.

This handoff prepares a request for an initial assessment. It is not approval of GamePush integration, a distribution instruction or acceptance of the separate distribution offer. Recheck the existing account and projects before creating anything, and update this record if the portal state changes.

## Concrete next step

The official [distribution instructions](https://docs.gamepush.com/docs/distribution/) allow a playable link in the review comment before SDK integration. The documented route is [Google sign-in](https://gamepush.com/auth/) → Add Game → Distribution. The form asks whether the game has purchases, whether it is translated, destination selections and a comment. Destination selections may be left blank for discussion.

Use the existing public [itch.io release](https://roobsworld.itch.io/riddle-quest) for this assessment. Describe the submitted local edition accurately: 180 Classic riddles, 16 locales; its Daily mode rotates the same catalogue. Do not represent the paid Jest edition's purchases or online services as features of this preview. The [release tracker](../common/releases/deployment-progress.json) records the existing itch.io release, and the [business plan's product section](../common/funding/business-plan-2026-12-04.md) identifies the catalogue's scope.

Proposed comment, ready to paste:

> Riddle Quest is a browser riddle game by ROOBS WORLD LIMITED. Its self-contained edition includes 180 riddles across 16 locales, with a Daily rotation drawn from that catalogue. Playable review: https://roobsworld.itch.io/riddle-quest. Please assess additional distribution opportunities only. We already have direct releases and pending applications elsewhere, and some destinations have declined the game. Please confirm the proposed destination list with us before any placement, excluding those existing releases, applications and declines. This is an initial review request; a GamePush-integrated build and distribution agreement have not been supplied or accepted.

Before sending, check for an existing request and the current form's actual terms. Submit once only if the action remains an initial assessment under the owner's release instructions. If it requires the separate offer, retain the draft at that contract decision. Record the resulting game/request ID and observed status; a received request is neither approval nor publication.

## Account terms and player data

The initial Google login presents three documents: [Terms of Service](https://gamepush.com/service/terms-of-service/), [Privacy Policy](https://gamepush.com/service/privacy-policy/) and [Personal Data Processing](https://gamepush.com/service/developer-players-privacy-policy/).

The release operator's 4 December browser inspection found that Google authentication itself accepts the personal-data agreement, including a guarantee of user consent before transferring player data. This is an account-level obligation, separate from the distribution offer. Do not treat login as approval to transfer existing players, saves or identifiers, or to deploy the GamePush SDK. No such transfer is part of the URL assessment. The personal-data page returned a loading shell during the independent HTTP recheck; its acceptance wording is therefore recorded from that browser observation.

## Separate commercial offer

The [current public offer](https://gamepush.com/service/distribution-agreement/), effective **1 November 2026**, specifies a separate acceptance button at [the account's offer page](https://gamepush.com/panel/service/distribution-agreement-fzco-ae). It remains **unaccepted**.

- Sections 2.2–2.6 grant worldwide, non-exclusive distribution, modification and promotional rights, including sublicensing and platform advertising. Non-exclusivity does not make this a narrow preview permission.
- Section 5.1 deducts 30% of revenue generally, or 20% for partner platforms. Section 5.5 sets a $100 minimum payout. No upfront review fee was found.
- Section 5.2 allows payment within **90 business days** after the reporting period. Use this current contract term, not the general documentation's approximately 30-day description.
- Section 6.2 requires 90 calendar days' notice for developer termination; existing end-user rights can extend the term. New-platform publication must stop after that notice.

The [service terms](https://gamepush.com/service/terms-of-service/) distinguish distribution hosting, included in distribution terms, from independently used GamePush hosting, which is metered. The Release plan has a free allowance and charges for excess usage. This assessment uses an existing external playable link: it requires no paid plan, GamePush hosting traffic, player-data migration or production SDK calls.

## Destination boundary and release work

Consult the current tracker before agreeing destinations. Preserve direct releases and all existing pending submissions/applications; do not use syndication to retry an unchanged declined build. These exclusions include GamePix, Jest, standalone web, itch.io, the Playgama candidate/sandbox, PlayKovo, Coolmath, Kongregate and GameDistribution applications, Addicting Games, CrazyGames, Armor Games and GameFlare, plus the other pending targets recorded there. The comment asks for an agreed target list rather than authorizing the provider's entire network.

If the initial assessment succeeds, agreement review, destination selection, the target's official API integration, exact artifact preparation, hosted acceptance and publication evidence remain separate work. A neutral candidate or the linked public preview does not establish GamePush SDK compliance.
