# Security Policy

## Supported versions

YouTube Plus is a client-side userscript distributed through its userscript
manager, which updates it from `main`. Only the latest release is supported.

| Version | Supported |
|---|---|
| Latest release (`0.2.x` on `main`) | Yes |
| Older releases | No |

## External requests

Dislikes is disabled by default. When enabled, it sends the active YouTube
video ID to `https://returnyoutubedislikeapi.com/votes` in an anonymous GET
request. The request carries no cookies or YouTube credentials. Results are
cached in memory for the current browser session. The Comments feature processes
content YouTube has already loaded and stores its optional cache locally.
The browser may load author avatar images from YouTube's image hosts
`yt3.ggpht.com` and `yt3.googleusercontent.com` without a referrer.

Translation is enabled by default and sends only the text being translated —
a comment or the video description — to the selected provider:

- Google Translate (`translate.googleapis.com`) — no account or key; the
  default provider.
- DeepL (`api-free.deepl.com` or `api.deepl.com`), Microsoft Translator
  (`api.cognitive.microsofttranslator.com`), OpenAI (`api.openai.com`) and
  Yandex Translate (`translate.api.cloud.yandex.net`) — only with the user's
  own API key, which is stored in this browser and sent only to that provider.
- LibreTranslate (`libretranslate.com` by default, or any server URL the user
  enters) — with an optional API key.

Requests carry no cookies, YouTube credentials or browsing history. Translations
are cached locally for 24 hours by default and can be cleared from the settings
or turned off by setting the cache lifetime to 0.

The group feed is disabled by default. When enabled and the user clicks Load, it
requests `https://www.youtube.com/feeds/videos.xml?channel_id=…` and, only for a
channel stored by handle, the public `https://www.youtube.com/@handle` page to
resolve its id. Both are anonymous GET requests with no cookies; they carry only
public channel ids or handles. Results are cached locally for the configured
TTL and never enter the settings backup.

Channel activity is off by default and runs only when the user turns it on and
opens `youtube.com/feed/channels`. It uses the same public RSS URLs, anonymous
requests and local caches, and adds no host, grant or endpoint. The derived
statuses stay in the page's session memory. Unsubscribing is performed only
through the card's own YouTube menu after a confirmation; the script never
calls an internal endpoint.

New-upload notifications are off by default and reuse the same anonymous RSS
requests and caches. Enabling them adds the `GM_notification` grant, which the
userscript manager asks the user to allow; the script sends nothing to any
other service, and the stored state contains only video ids and timestamps.
Checks run only while a YouTube tab is open and visible.

## Reporting a vulnerability

Please report suspected vulnerabilities **privately**. Do not open a public
issue, pull request or discussion with exploit details.

Preferred channel: GitHub private vulnerability reporting —
[Security → Report a vulnerability](https://github.com/NemoKing1210/youtube-plus/security/advisories/new).
If the form is unavailable, open a short public issue asking for a private
channel without disclosing the details.

Include in the report:

- the affected script version (the `@version` in the installed userscript) and
  the userscript manager;
- browser and operating system;
- a minimal reproduction: steps, page, settings involved and the expected vs
  actual result;
- impact and a harmless proof of concept;
- whether the issue is already public or was reported elsewhere.

We aim to acknowledge a report within 7 days and to give an initial assessment
within 30 days. These are best-effort targets for a volunteer project. We will
keep you informed while a fix is prepared and ask for a reasonable window
(typically 90 days) before public disclosure. Reporters are credited in the
advisory unless they prefer to remain anonymous.

This project has no bug bounty.

## Scope

In scope:

- escaping the generated stylesheet or settings UI through custom selectors,
  imported settings or a crafted backup (`{`, `}`, `;`, `@`, comments, etc.);
- script injection (XSS) in the settings dialog, guide row, toasts or other
  UI;
- prototype pollution or unsafe deserialization in settings import;
- leaking browsing data, credentials or settings to a third party, or adding
  network requests without an explicit feature and disclosure;
- tampering with the committed build artifacts or the CI/release path.

Out of scope:

- vulnerabilities in YouTube or Google products (report them to Google);
- bugs that only hide or show interface elements without a security impact;
- issues that require a malicious userscript manager, a compromised browser
  or an already-installed malicious extension;
- risks from pasting attacker-supplied code into DevTools or the settings
  yourself (self-XSS);
- unsupported browsers and outdated userscript managers.

## Safe research

Test only against your own account and data. Do not access other people's
accounts, run denial-of-service tests against YouTube, or publish details
before a fix is available.
