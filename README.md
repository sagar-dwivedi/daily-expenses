<p align="center">
  <img src="docs/banner.png" alt="Spend: a quick, private expense log that works offline">
</p>

<h1 align="center">Spend</h1>

<p align="center">
  An Android app for logging daily expenses in a few taps, with or without a connection.
</p>

<p align="center">
  <a href="https://github.com/sagar-dwivedi/daily-expenses/actions/workflows/check.yml"><img src="https://github.com/sagar-dwivedi/daily-expenses/actions/workflows/check.yml/badge.svg?branch=main" alt="Check status"></a>
  <img src="https://img.shields.io/badge/platform-Android-0062CC" alt="Platform: Android">
  <img src="https://img.shields.io/badge/Expo_SDK-58-0062CC" alt="Expo SDK 58">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0062CC" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#development">Development</a>
</p>

| Today                                                                                                | History                                                                                                      | Spending                                                                                                      | Learn                                                                           |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| <img src="docs/today.png" alt="Today: the day's total, a form to add an expense, and four expenses"> | <img src="docs/history.png" alt="History: expenses grouped by day, with a total for each day and the month"> | <img src="docs/spending.png" alt="Spending: a bar chart of the last 30 days and a comparison with last week"> | <img src="docs/learn.png" alt="Learn: a list of lessons grouped into sections"> |

_The expenses shown are made up._

## Features

- **Quick to log.** Type an amount, add a note if you want one, and you're done. Swipe a row to delete it or move it to yesterday, with Undo.
- **Every expense in one place.** History groups them by month and day, with totals.
- **See where you stand.** Charts for the last 30 days, 12 weeks or 12 months, with averages and a comparison with the same point last week.
- **Works offline.** Everything is saved on the phone first. Signing in is optional and adds a backup.
- **Light and dark mode.** The app follows the system setting.
- **Something to read.** The Learn tab has short lessons on how hedge funds and asset managers work.

## Privacy

- Expenses are stored on the phone in SQLite. They leave it only if you sign in, and then only to your own account's backup.
- In the backup, row-level security limits each account to its own rows.
- Builds report errors and performance through Expo Observe. The backup events it logs hold only counts and timings, not amounts or notes.

To report a security problem, see [SECURITY.md](SECURITY.md).

## Run it

You need [Bun](https://bun.sh) and an Android phone or emulator.

```bash
git clone https://github.com/sagar-dwivedi/daily-expenses.git
cd daily-expenses
bun install
bun start
```

### Turn on backup (optional)

1. Create a [Supabase](https://supabase.com) project.
2. Run the files in [`supabase/migrations`](supabase/migrations) in order, in its SQL editor.
3. Copy `.env.example` to `.env.local` and fill in the project's URL and publishable key. Never use the secret key: anything in the app can be read by whoever has it.

## Development

| Command                 | What it does                                          |
| ----------------------- | ----------------------------------------------------- |
| `bun start`             | Starts the development server                         |
| `bun run check`         | Checks types, formatting, lint and tests              |
| `bun run build:android` | Runs the checks, then builds an APK on Expo's servers |

Building needs an Expo account with access to the project in `app.json`. GitHub runs the checks and a test bundle on every pull request.

| Folder                        | What it holds                                 |
| ----------------------------- | --------------------------------------------- |
| `src/app`                     | Screens, using Expo Router                    |
| `src/components`, `src/hooks` | Shared interface code                         |
| `src/db`                      | Local database, sign-in and backup            |
| `src/learn`                   | Lessons and their screens                     |
| `src/utils`                   | Dates, money and spending calculations        |
| `supabase/migrations`         | The backup database's schema and access rules |

**Built with** Expo, React Native, Expo Router, Reanimated, SQLite and Supabase.

## License

[MIT](LICENSE)
