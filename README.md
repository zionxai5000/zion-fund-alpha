# Zion Fund Alpha

A private paper book for one person, Alex. Strategy code proposes trades. Alex signs them on the phone. The runner is the only thing that can send an order, and in this build that order can only go to Alpaca's paper endpoint, on the free IEX feed. Live trading is a function that always refuses. The app has no control that turns it on.

There is no Alpaca account wired up here. With the keys left blank, everything runs as a mock: signals from public prices, a local ledger, and a sample book on the phone.

## Run the tests

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
pytest
```

The tests cover Strategy A and Strategy B signals, the risk limits, and the approval transitions (`pending → approved → consumed`, including a single winner when two approvals race).

## Run the backtest

```bash
python -m zionx backtest --start 2006-01-01 --cost-bps 10
```

This downloads daily bars from Yahoo Finance (no key), caches them under `data/cache/`, and writes `reports/backtest.md` and `reports/backtest.json`. The published run, generated from those files, is included in the repo. Re-run it rather than editing the numbers.

The last run used overlapping sessions from 2007-05-30 (when BIL starts) through 2026-11-27. Both strategies can first trade on 2008-06-02, so the comparison is 18.49 years. Cost is 10 bps per side, with a 5 bps sensitivity in the same report.

| Book | Total return | CAGR | Max drawdown | Sharpe (rf = 0) |
| --- | ---: | ---: | ---: | ---: |
| Strategy A | 392.4% | 9.0% | −27.3% | 0.78 |
| Strategy B | 279.5% | 7.5% | −27.9% | 0.59 |
| SPY buy-and-hold | 633.6% | 11.4% | −50.7% | 0.65 |

At 5 bps per side, A is 406.2%, B is 300.3%, and SPY is 634.0%. Over this window SPY made more money. Strategy A gave back less in the worst decline. That is a description of this run, not a forecast.

Latest completed month-end in that file, 2026-10-30: SPY closed at 755.72, the 200-day average was 728.85, so Strategy A holds SPY. November was not a finished month in the download (the file ends 2026-11-27).

## Run the phone app on the web

```bash
cd mobile
npm install
npm run web
```

A committed practice-only export is in `web-preview/`. Serve it with `python3 -m http.server 43125` from that folder. It has no broker and no keys. Live trading is locked off. The dev server (`npm run web`) is the same book while you are changing it.

On a phone, the same project runs in Expo Go (`npx expo start` in `mobile/`). A standalone App Store build needs an Apple Developer account. Expo Go does not.

## Permanent practice link

The bookmark is a GitHub Pages site of this practice book. A push to `main` on that GitHub repository runs `.github/workflows/pages.yml`, which stamps `Last updated`, exports the web app, and publishes it again at the same URL. The job refuses the upload if the bundle contains a broker key, a Supabase service key, or `LIVE_TRADING_ENABLED = True`. Every page has a `noindex` meta tag, and `robots.txt` disallows crawlers.

Origin does not run that workflow, and it does not host a static site. Vercel’s Origin connection is not on a no-card plan. Quick tunnels expire. This machine can read the GitHub account `zionxai5000` and cannot create or push a repository.

### One-time setup

This has not been published. Origin cannot run the workflow, and this machine can read `zionxai5000` on GitHub but cannot create a repository or push.

Pick one. Both are $0 and neither asks for a card.

**A. Public GitHub repository.** Create [github.com/new](https://github.com/new) under `zionxai5000`, name `zion-fund-alpha`, public, with no README, license, or gitignore. Push this `main` branch: `git remote add pages git@github.com:zionxai5000/zion-fund-alpha.git` then `git push -u pages main`. Actions runs **Practice site**. The URL is `https://zionxai5000.github.io/zion-fund-alpha/` and it does not change. Free Pages does not publish from a private repository, so the strategy source would be public. `noindex` only covers the website.

**B. Private source, public site.** Create the same repository as **private**, then connect it to Cloudflare Pages (free): build command `python3 scripts/stamp_practice_site.py && cd mobile && npm ci && npx expo export --platform web --output-dir dist && cd .. && python3 scripts/finalize_web_export.py mobile/dist`, output directory `mobile/dist`, production branch `main`, and leave `EXPO_BASE_URL` empty. The site is `https://zion-fund-alpha.pages.dev` (Cloudflare may add a short suffix). Pushes to that private `main` rebuild it. The GitHub Pages workflow stays unused on that path, because Pages will not build a private repository for free.

If the GitHub repository name is not `zion-fund-alpha`, the Pages workflow still sets the base path from the repository name. A repository named `something.github.io` is served at the domain root. Leave `EXPO_BASE_URL` empty for Cloudflare, because that host serves the site at the domain root.

### Redeploy

Push to `main` on the GitHub repository from the setup above. That is the trigger, whether GitHub Actions or Cloudflare Pages is the host. A push that only reaches Origin does not rebuild the phone link. The phone can keep the same bookmark.

To check the export on this machine before a push:

```bash
python3 scripts/stamp_practice_site.py
cd mobile && npm ci && EXPO_NO_TELEMETRY=1 npx expo export --platform web --output-dir dist
cd .. && python3 scripts/finalize_web_export.py mobile/dist
```

`mobile/dist/build.txt` is the stamp. `mobile/dist` is gitignored. Do not copy `.env` into `mobile/`.

## Plug in Alpaca paper later

1. Open a paper account at [Alpaca](https://app.alpaca.markets). Do not generate a live key for this repo.
2. Copy `.env.example` to `.env`.
3. Set `ALPACA_API_KEY` and `ALPACA_API_SECRET` to the paper key and secret.
4. Set `ZIONX_MODE=paper`.

The client is constructed with `paper=True`, which points at `https://paper-api.alpaca.markets`. Quotes use `DataFeed.IEX`. If the keys are missing, `ZIONX_MODE=paper` drops back to mock instead of failing the scheduled job. `ZIONX_MODE=live` exits without sending anything. Setting `LIVE_TRADING_ENABLED` in the environment does nothing: the flag is a constant in `src/zionx/config.py`.

Orders are day limits priced from the quote: buys at or below the ask, sells at or above the bid. Market orders and market-on-open are rejected.

## Supabase

`supabase/migrations/20261129000000_init.sql` is the free-tier schema: proposals, approval submissions, positions, fills, equity curve, audit log, risk state, device keys, push tokens. Row level security lets the signed-in phone read the book and insert a signature. It does not let the phone set a proposal to approved or consumed. The runner does that with the service role, after the signature verifies.

Apply the file in the Supabase SQL editor. Then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on the runner only. Leave them blank and the runner keeps the local sqlite ledger (`ZIONX_DB`, default `data/zionx.sqlite`).

Register the phone's public key (Settings shows the prefix) with:

```bash
python -m zionx device register "<public key base64>" --label iphone
```

The private key stays on the device.

## Scheduled runner

`.github/workflows/paper-strategy.yml` runs on weekdays at 15:15 UTC (after the cash open, both winter and summer) and 21:30 UTC (after the close). The morning run verifies signatures and can execute approved tickets. The evening run reconciles and, on a completed month-end, files a Strategy A proposal. It does not submit that proposal. Secrets to add when you have them:

- `ALPACA_API_KEY`
- `ALPACA_API_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DEVICE_PUBLIC_KEY`
- `EXPO_PUSH_TOKEN`

Until those exist, the workflow stays in mock.

Locally:

```bash
python -m zionx run --phase close
python -m zionx run --phase verify
python -m zionx run --phase execute
```

## What the rules do

Strategy A, the book that can actually trade: at a month-end close, hold SPY when its split-adjusted close is above the 200-day average, otherwise BIL. The order is planned for the next session's close, as a limit, and only after a signature.

Strategy B is a comparison, not a second live book: dual momentum, top two of SPY, QQQ, IWM, EFA, TLT, and GLD whose 12-month total return beats BIL. An empty slot stays in BIL. SPY buy-and-hold uses the same total-return series and the same per-side cost.

Risk, enforced before any submit:

- −2% on the day or −4% on the week blocks new buys. Risk-reducing sells still pass.
- −10% from the peak suspends the book and will only allow a flatten into BIL or SGOV, which still needs a signature.
- 6 orders in a session, then stop.
- A quote older than 15 minutes, or from anything other than IEX in paper mode, blocks the batch.
- Three rejected orders halt the runner.
- No add to a risky ETF below its average cost. No short, margin, leverage, options, or crypto. The universe is those eight ETFs.
- Client order ids are derived from the proposal, so a retry does not create a second fill.
- A nightly mismatch between the ledger and the broker halts. It does not "fix" itself with a trade.

A ticket expires at the earlier of the next regular-session close and 24 hours. A Friday evening ticket therefore dies on Saturday, and Monday files a new one if the target still differs. The model is not an actor that can approve or consume.

## Earlier labs stay out

None of the previous trading-lab code is in this repository, and nothing here imports it. `src/zionx/broker.py` is an alpaca-py client written for this book: paper host only, `DataFeed.IEX` on quotes and on the daily bars used for a paper signal, day limits with `extended_hours` off, and a refusal if the account or its configuration allows margin, shorting, or options. The July lab's 3% / 15% / 5% caps are not used. Strategy A still holds one ETF at 100%, which is the spec. The public backtest is a separate study. It is not the feed the paper book trades from. The risk caps are the ones in the spec and are not loosened: −2% on the day, −4% on the week, −10% from the peak, 6 orders, a 15-minute stale quote, a halt after 3 rejects, and no averaging down.

## Choices made where the build notes were silent

- The signal uses the split-adjusted close. Profit and the SPY benchmark use dividend-adjusted closes, so dividends are in every book.
- A tie with the 200-day average stays in BIL. Strategy B ties break by symbol.
- The primary cost is 10 bps per side, the top of the 5–10 bps band. Selling one ETF and buying another pays both sides.
- BIL is the defensive sleeve in the backtest because SGOV does not have a 15-year history. SGOV is on the allowlist for a later paper book.
- The flatten at −10% does not skip the signature. The suspension is immediate; the trade is not.
- Early closes (the day after Thanksgiving, and the like) are treated as full sessions. A missed fill counts as a reject.

## Still yours to decide

- Alpaca paper keys. Nothing here can place a paper order until those exist.
- Whether to use an Apple Developer account. The web build and Expo Go do not need one. An App Store install does, and that fee is outside the free-tier budget.
- How long the paper book should run before any conversation about live trading. This repo cannot promote itself. Live stays compiled off.
- Supabase project and the Expo push token, when you want the phone to read the real ledger instead of the sample.
