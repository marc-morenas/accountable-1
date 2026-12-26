# Status

The MVP in `docs/plan.md` is built, all 8 phases. All tests pass: 337 backend, 143 frontend and 36 end-to-end (25 December 2026, on Linux). It hasn't been run on a Mac or Windows yet.

## Run it

You need Node 24 or later, [uv](https://docs.astral.sh/uv/) and, for the end-to-end tests, Google Chrome.

| Command | What it does |
|---|---|
| `npm install` | Installs the frontend. The first `npm run dev` installs the backend |
| `npm run dev` | Starts the app at http://localhost:5173. The first start creates the database with sample data |
| `npm run seed` | **Erases everything**, then loads the sample data again. The app can stay open |
| `npm test` | Runs every check and test, on a separate database and ports, in about 2 minutes |

After the first install and start, no internet connection is needed.

**Your data** is in one file, `backend/data/accountable.db`. There are no backups: copy that file, with the app stopped, to keep one.

### From another computer or a phone

1. Connect it to the same home network.
2. Open the `Network:` address that `npm run dev` prints, such as `http://192.168.1.20:5173`.
3. If it doesn't open, allow incoming connections for Node when the computer asks, or in its firewall settings. Guest Wi-Fi often blocks devices from seeing each other.

**There is no password.** Anyone on the network can open the app, choose any member, and change or delete everything. Don't use it on a shared or public network.

## Decisions made while building

- **Drag and drop:** `@dnd-kit/vue` works for the mouse and touch. Its arrow keys were unpredictable, so the keyboard moves are our own: Space picks a card up, arrows move it, Space drops it and Escape puts it back.
- **Contrast:** three colors in the spec miss its own 4.5:1 rule for small text. Muted text is Midnight at 72%, not 65%. Small text and labels use a darker Raspberry (`#C9254D`) and Cerulean (`#0D7394`).
- **Chart colors:** Sea Green, Marigold and Sea Mist are below 3:1 on white. The brand colors stay, and every bar shows its number, with a table for screen readers.
- **Fonts** are bundled with the app, not loaded from Google.
- **Concerns in `docs/spec.md`** marked *Proposed* are built as proposed, and the gaps in `docs/plan.md` use the answers it gives.
- **Deleting a member** also deletes open follow-ups about that member. Finished ones they had show "Former member".
- **Ticking** a chore that isn't due is refused. Ticking one that's already done changes nothing.

## Checked by hand

Done in Chrome, from a clean copy of the files:

- Install and start with the steps above.
- With the network turned off: every section opens, fonts load, nothing is requested from outside, and the console is clean.
- The network address serves the app, and the backend can't be reached directly from it.
- Screens compared with mockup A, at 1440, 960 and 390 pixels wide.

Not done:

- Opening it from a second computer or a real phone.
- Running it on Mac or Windows.

## Done before the build

- `docs/intent.md`, `docs/spec.md`, `docs/plan.md` and the mockups in `docs/mockups/`. Mockup A was chosen.
- Decisions: no financial information on the dashboard, two dates on projects, and Vue with Vite for the frontend.

## Next

- Run it on the Mac, then open it from a second computer and a phone.
- Add database migrations before the first change to the tables once the family uses it.
