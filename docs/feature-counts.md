# Tracker feature counts

GoatCounter still measures visits. Optional PostHog events measure four button clicks on the live Retail tracker. Repeat clicks count separately. The dashboard measures use of the controls and cannot measure unique visitors, successful renders or retention.

| Control | Event |
| --- | --- |
| Compare all | `wow_compare_all_open` |
| Compare side by side | `wow_compare_open` |
| Ladder | `wow_ladder_open` |
| PTR tab | `wow_forecast_select` |

## Enable and verify

1. In PostHog, enable IP anonymization for the project. Confirm the region and project token. Only the public project token beginning with `phc_` belongs in a browser build.
2. Set the repository Actions variables `WOW_POSTHOG_HOST` and `WOW_POSTHOG_PROJECT_TOKEN` to the ingestion origin and public project token. Allowed origins are `https://us.i.posthog.com` and `https://eu.i.posthog.com`. Leave off trailing slashes. Never supply personal keys.
3. After review and merge, let the normal Pages workflow build and verify the release. It checks committed output before adding the optional listener and computing the final deployment hashes. Building without both settings produces the original output.
4. Check the footer on the deployed tracker. A click on each control should create one corresponding event. Use total events in PostHog. The listener respects Global Privacy Control and Do Not Track. Automated browsers, local copies, other origins and synthetic clicks do not count.
5. To disable, remove either variable and rebuild Pages. Previously opened tabs keep the prior build until reloaded.

The build hashes the existing inline script after adding the listener. Only the configured capture endpoint is added to the connection policy. PostHog receives browser requests directly, so it handles network addresses in transit. The request omits cookies, referrers, shared links, search terms, watchlists and spec selections. Each event uses a new random ID, with profile creation and geo enrichment disabled. No retries, browser storage, session recording or analytics runtime are added.

Test with `node --test test/feature-counts.test.mjs`. The suite uses synthetic credentials and a mocked network. Inspect the deployment verification as a separate release check.
