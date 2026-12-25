# Ritova Tutor

Investor brief and interactive teaching demo for Ritova Tutor, an exam-preparation
tutor planned for an 18-month pilot in India.

**Live site:** https://gokul-ritova.github.io/ritova-tutor/

## Contents

| Path | Purpose |
| --- | --- |
| `docs/` | The static site published with GitHub Pages |
| `docs/media/` | Narration audio, captions and transcripts |
| `docs/THIRD_PARTY_NOTICES.md` | Third-party attributions |

The site is plain HTML, CSS and JavaScript modules with no build step, external
requests on load, analytics or cookies.

## Local preview

Modules and JSON require an HTTP server; opening `index.html` directly is not supported.

```sh
python -m http.server 8000 --directory docs
```

Then open <http://127.0.0.1:8000/>.

## Publishing

GitHub Pages serves the `docs/` folder of the `main` branch. Changes pushed to `main`
are live within a few minutes.
