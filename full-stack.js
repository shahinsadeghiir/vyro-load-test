import http from 'k6/http';
import { check } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE = (__ENV.STAGING_URL || 'https://vyro-loadtest-staging.shahin-shahab-09.workers.dev').replace(/\/$/, '');
const combinedLatency = new Trend('combined_latency', true);
const aiLatency = new Trend('ai_latency', true);
const combinedFailures = new Rate('combined_failures');
const aiFailures = new Rate('ai_failures');

export const options = {
  scenarios: {
    combined_1000: {
      executor: 'per-vu-iterations',
      vus: 1000,
      iterations: 1,
      maxDuration: '2m',
      exec: 'combined',
      tags: { test: 'combined' },
    },
    ai_10: {
      executor: 'per-vu-iterations',
      vus: 10,
      iterations: 1,
      maxDuration: '2m',
      exec: 'ai',
      startTime: '0s',
      tags: { test: 'ai' },
    },
  },
  thresholds: {
    'http_req_failed': ['rate<0.02'],
    'combined_latency': ['p(95)<5000'],
    'combined_failures': ['rate<0.01'],
    'ai_failures': ['rate<0.20'],
  },
  userAgent: 'VYRO-integrated-load-test/1.0',
};

export function combined() {
  const res = http.post(BASE + '/', JSON.stringify({ action: 'combined' }), {
    headers: { 'Content-Type': 'application/json' },
    timeout: '30s',
    tags: { endpoint: 'kv-and-local-tools' },
  });
  let data = {};
  try { data = res.json(); } catch (_) {}
  const ok = check(res, {
    'combined HTTP 200': r => r.status === 200,
    'KV + local tools passed': () => data.ok === true,
  });
  combinedFailures.add(!ok);
  combinedLatency.add(res.timings.duration);
}

export function ai() {
  const res = http.post(BASE + '/', JSON.stringify({ action: 'ai' }), {
    headers: { 'Content-Type': 'application/json' },
    timeout: '90s',
    tags: { endpoint: 'workers-ai-real-inference' },
  });
  let data = {};
  try { data = res.json(); } catch (_) {}
  const ok = check(res, {
    'AI HTTP 200': r => r.status === 200,
    'AI generated expected response': () => data.ok === true,
  });
  aiFailures.add(!ok);
  aiLatency.add(res.timings.duration);
}

// Integrated staging test run enabled after workers.dev routing was activated.
