# Security policy

## Reporting a problem

Email [hello@unfollowr.app](mailto:hello@unfollowr.app) with what you found and
how to reproduce it. Please do not open a public issue or pull request for a
security problem, and allow time for a fix before sharing details.

Please do not test against other people's data, and do not send load to the live
site. The app and its API both run locally (see the [README](README.md)).

## What is covered

The code on `main`, which is what runs at `www.unfollowr.app` and
`api.unfollowr.app`. The older Flask app in this repo (`app.py`, `main.py`,
`templates/`) is not deployed.

## How the app is meant to work

- Instagram exports are read in the browser. The files and the usernames in them
  are never uploaded, and there is no Instagram login.
- The server stores usage events in a Postgres database. The
  [privacy page](https://www.unfollowr.app/privacy) lists what they contain.

The threat model, and what must always hold, is in
[docs/SECURITY.md](docs/SECURITY.md).
