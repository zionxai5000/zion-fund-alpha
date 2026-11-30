# Walk-forward backtest

Generated 2026-11-29T01:06:40.485421+00:00.

Yahoo Finance chart API v8. close is split-adjusted. adj_close is total return.

Data 2007-05-30 to 2026-11-27 (4907 overlapping sessions).
Evaluation 2008-06-02 to 2026-11-27 (18.49 years).
Cost 10.0 bps per side, charged on the weight traded.

Month-end close. Hold SPY when the split-adjusted close is above its 200-day average, else BIL. Trade the next session's close.
Month-end dual momentum. Top 2 of SPY QQQ IWM EFA TLT GLD with a 12-month total return above BIL. Unfilled halves stay in BIL.
SPY buy-and-hold from the same entry date, same total-return series, same per-side cost on the entry.

Parameters were fixed before the run. Nothing was searched for on this window.

| Book | Total return | CAGR | Max drawdown | Volatility | Sharpe rf=0 | Sharpe vs BIL | Rebalances | Time in risky |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 392.4% | 9.0% | -27.3% | 12.5% | 0.78 | 0.67 | 28 | 78% |
| B | 279.5% | 7.5% | -27.9% | 15.1% | 0.59 | 0.51 | 99 | 95% |
| SPY | 633.6% | 11.4% | -50.7% | 19.7% | 0.65 | 0.58 | 1 | 100% |

Same window at 5 bps per side:

| Book | Total return | CAGR | Max drawdown |
| --- | ---: | ---: | ---: |
| A | 406.2% | 9.2% | -26.9% |
| B | 300.3% | 7.8% | -27.4% |
| SPY | 634.0% | 11.4% | -50.7% |

## Yearly total return

| Year | A | B | SPY |
| ---: | ---: | ---: | ---: |
| 2008 | 0.7% | 5.5% | -33.8% |
| 2009 | 22.0% | 4.6% | 26.4% |
| 2010 | 6.4% | 8.8% | 15.1% |
| 2011 | -3.2% | -3.5% | 1.9% |
| 2012 | 9.6% | 5.3% | 16.0% |
| 2013 | 32.3% | 27.3% | 32.3% |
| 2014 | 13.5% | 13.9% | 13.5% |
| 2015 | -8.6% | -4.1% | 1.2% |
| 2016 | 7.8% | -10.4% | 12.0% |
| 2017 | 21.7% | 18.7% | 21.7% |
| 2018 | 4.0% | -6.5% | -4.6% |
| 2019 | 8.0% | 4.7% | 31.2% |
| 2020 | 18.7% | 23.2% | 18.3% |
| 2021 | 28.7% | 14.9% | 28.7% |
| 2022 | -21.7% | -16.6% | -18.2% |
| 2023 | 7.6% | 1.8% | 26.2% |
| 2024 | 24.9% | 23.8% | 24.9% |
| 2025 | 11.7% | 38.8% | 17.7% |
| 2026 | -2.2% | 4.2% | 7.6% |

Latest completed month-end (2026-10-30): SPY closed at 755.72, the 200-day average was 728.85, so Strategy A holds SPY.

2008 starts on the June entry date, and 2026 runs through the last session in the file. These are historical simulations on public prices, not a paper-trading result and not a forecast.
