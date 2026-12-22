# GpcTrace GitHub Action & MCP Server

Fail CI/CD builds when third-party tracking pixels, beacons, or non-essential cookies fire before consent, under **Global Privacy Control (`Sec-GPC: 1`)**, or after clicking a consent banner's **"Reject All"** button.

Powered by [`gpctrace`](https://www.npmjs.com/package/gpctrace) (real headless Chromium across 3 isolated browser states) and [GpcTrace](https://gpctrace.com).

## Usage in GitHub Actions

```yaml
name: Privacy & GPC Leak Check

on:
  pull_request:
  workflow_dispatch:

jobs:
  gpctrace:
    runs-on: ubuntu-latest
    steps:
      - name: Check staging URL for GPC & pixel leaks
        uses: juanrokhuder/gpctrace-action@v1
        with:
          url: https://staging.example.com
          fail-on: high
```

### Inputs

| Input | Default | Description |
| --- | --- | --- |
| `url` | *(required)* | Target URL to scan |
| `fail-on` | `medium` | Fail the job when a finding reaches this severity (`none`, `low`, `medium`, `high`, `critical`) |
| `timeout-ms` | `30000` | Page load timeout in milliseconds |
| `fail-on-inconclusive` | `false` | Fail when a state cannot be evaluated |
| `allow-localhost` | `false` | Permit localhost targets for a local preview server in CI |
| `version` | `0.1.1` | Version of the `gpctrace` npm package to run |

### Outputs

| Output | Description |
| --- | --- |
| `status` | `clean`, `leaks_detected`, `inconclusive`, or `error` |
| `severity` | Highest observed severity (`none`, `low`, `medium`, `high`, `critical`) |
| `leak-count` | Total observed tracker requests, cookies, and storage keys across all three states |
| `observation-score` | Numeric technical telemetry score (`0–100`) |

## CLI & MCP Server (Claude Code, Cursor, Windsurf)

Run locally without installing:

```bash
npx gpctrace check https://example.com
```

Add as an MCP server in Claude Code / Cursor:

```json
{
  "mcpServers": {
    "gpctrace": {
      "command": "npx",
      "args": ["-y", "gpctrace", "mcp"]
    }
  }
}
```

## Daily Cloud Monitoring & White-Label Evidence PDFs

Need daily automated drift monitoring across 5–100 client domains, Slack/Email regression alerts, copy-paste GTM/Shopify fix guides, and white-label dated Evidence PDFs? See **[gpctrace.com/pricing](https://gpctrace.com/pricing)**.

*Technical browser telemetry only, not legal advice or compliance certification. Operated by Khuder Digital FZE LLC.*
