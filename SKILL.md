---
name: url-clean-reader-x402
description: Fetch a public URL and return clean markdown text (scripts/styles/tags stripped, headings as markdown), paid per request via x402 on Base. Use when an agent needs readable text from a web page.
---

# url-clean-reader-x402

Fetch a public URL and return clean markdown text (scripts/styles/tags stripped, headings as markdown #, max 20000 chars).

- Live URL: https://url-clean-reader-x402.arrheniusquark.workers.dev
- Free demo: https://url-clean-reader-x402.arrheniusquark.workers.dev/demo
- Paid endpoint: `GET /read?url=<public-url>`
- Price: 0.02 USDC/request (amount `20000`) on Base (`eip155:8453`) via x402
- Asset (USDC): `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
- payTo: `0xC52A58dd1b94c5d66347ab57760B493bE8598310`
- Discovery: `/.well-known/x402.json`, `/llms.txt`

Unpaid requests to `/read` return HTTP 402 with x402 payment requirements. Pay with an x402 client (exact scheme, Base USDC), then retry with the `X-PAYMENT` header. Response: `{url, title, markdown, chars, truncated}`.
