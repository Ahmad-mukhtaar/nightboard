# Nightboard

Nightboard is a split-flap focus timer and clock inspired by airport departure boards. Each task gets a gate. Select a row to put that task on the display, then start a focus session.

The app runs in the browser with no build step, account or backend. The 26-column board uses individual hinged letters. Open the sliders in the header to change the timer lengths or switch the lettering between Ivory, Amber and White.

![Focus board with individual hinged letters](docs/screenshots/focus.jpg)

![Full-screen clock board](docs/screenshots/clock.jpg)

## Live Site

[https://ahmad-mukhtaar.github.io/nightboard/](https://ahmad-mukhtaar.github.io/nightboard/)

## Community

- [Contributing guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security notes](SECURITY.md)

## Using the board

- **Focus** — Open Tasks to add up to eight tasks and see your daily totals. Select a row to focus on it, tick the checkbox to mark it done or use × to remove it. You can also start without adding a task.
- **Timing** — Choose presets or custom minutes. After a five-second countdown, four focus periods alternate with breaks. The fourth focus period leads to a long break, then setup returns. Back and Reset discard the current partial period.
- **Progress** — Each completed focus period adds minutes and a session to the local calendar day it ended. A streak counts consecutive days with completed sessions, including a streak through yesterday if today is still empty. Task completion is manual.
- **Clock** — Leave the city blank for device time. Enter a city and open the clock to request its time zone and weather. The board labels device time while waiting or if the first lookup fails.
- **Screenshots** — Open a successful Board checks run in GitHub Actions and download Nightboard-previews for desktop and mobile examples.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `F` | Toggle fullscreen |
| `M` | Toggle sound |
| `B` | Return to setup |
| `R` | Reset / refresh current board |
| `Space` | Pause / resume Pomodoro |
| `Escape` | Exit fullscreen |

Use the on-screen controls on touch devices. Space activates the focused button when navigating by keyboard.

## Local Development

Serve the repo with any static file server.

```bash
python3 -m http.server 8080
```

Then open [http://localhost:8080](http://localhost:8080).

Run tests with:

```bash
npm test
```

## GitHub Pages

This repo already includes a GitHub Pages workflow in `.github/workflows/deploy-pages.yml`.

Suggested public setup:

1. Push this code to your own GitHub repo.
2. Keep the workflow on `main`.
3. Enable GitHub Pages in the target repo.
4. Verify the deployed URL after the Pages workflow runs.

Do not publish from the original upstream unless you actually control it.

## Privacy Note

Tasks, preferences and daily totals stay in localStorage in this browser. Clearing site data removes them. A running timer ends when the page is reloaded.

Opening the clock with a city sends the typed city name from the browser to Open-Meteo's geocoding and weather APIs so it can resolve the location and fetch current conditions. No auth, account, or server-side storage is involved in this repo.

## Project Notes

- static HTML/CSS/JS only
- browser `localStorage` stores lightweight preferences such as mode, timer values, city, and goal
- weather fetches are client-side
- split-flap sound is embedded locally in the repo

## Security

See [SECURITY.md](SECURITY.md) for the lightweight public-readiness notes for this project.

## License

[MIT](LICENSE)
