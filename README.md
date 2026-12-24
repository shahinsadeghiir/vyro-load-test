# VYRO load testing

This repository contains two independent tests.

## Production health test

The first workflow checks the public production Worker's health endpoint with k6 at staged concurrency levels (10 through 1,000 virtual users). It does not exercise Telegram message handling or external integrations.

## Integrated isolated staging test

The second workflow was used once against a temporary isolated Cloudflare Worker named `vyro-loadtest-staging`, not the production Telegram webhook. That temporary Worker was deleted after the test to prevent public access to its test endpoint.

At the same time it runs:
- 1,000 virtual users, one request each, exercising KV read, JSON parsing, text counting, Base64 encode/decode, URL encode/decode, and SHA-256.
- At most 10 real Workers AI inference requests to the same model configured for VYRO AI.
- No Telegram messages are sent.
- No PDF.co, InterAPI, Supadata, or third-party video-download API is called.
- The KV fixture is seeded once; test requests only read it, avoiding a large number of KV writes.

This is an isolated capacity test of the shared Cloudflare Workers runtime, KV read path, local utility computations, and Workers AI. It is not a full end-to-end Telegram bot test. PDF conversions, voice transcription, YouTube, and social-video operations need representative input files/URLs and may consume third-party credits, so they are intentionally not called.

## Reports

Both workflows upload a JSON k6 summary artifact in their GitHub Actions run.
