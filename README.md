# Bayfield Hall events site

A plain website with no build step. Vercel publishes it again every time something changes on GitHub.

## Changing events

Edit `events.csv` (on github.com, open it and click the pencil). One event per line:

| Column | What to put |
|---|---|
| Series | `Frost Week` for the featured week, anything else for other events |
| Date | `2027-01-04` style. Leave blank if not set |
| Day | Day name, e.g. `Monday` |
| Title | Event name |
| Start / End | `4:00 PM` style. Leave blank for "Time TBA" |
| Location | Where it is. Blank shows "Location TBA" |
| Type | Optional note (not shown) |
| Description | Shown when someone opens the event |
| Status | Short tag like `Tentative location`. Optional |
| Signup | A link (`https://...`) adds a Sign up button. Optional |

Wrap any value that contains a comma in "double quotes". Save (commit) and the site updates in about a minute.

`events-backup.js` is a saved copy that shows if `events.csv` can't load. It's fine if it gets out of date.

## Other settings

`config.js` holds the headline, intro text, featured week name and start date, the draft notice (set `notice: ""` to remove it), and the Instagram and Links URLs.

## Snowball fight leaderboard

Scores are saved by `api/scores.js` into an Upstash Redis store connected in Vercel (project → Storage). Names show as first name and last initial. A player's best score is kept.

- **Remove a name:** Vercel → Storage → open the store → Data Browser. Delete the person from the `lb` key (and `names`).
- **Start a fresh season:** delete the `lb` and `names` keys.
- If no store is connected, the game still works and the leaderboard says it isn't set up.
