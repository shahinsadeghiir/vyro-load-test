import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'https://vyro-telegram-bot.shahin-shahab-09.workers.dev').replace(/\/$/, '');
const failures = new Rate('level_failures');
const responseTime = new Trend('level_response_time', true);

const levels = [10, 25, 50, 100, 250, 500, 1000];
const scenarios = {};
const thresholds = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<3000'],
  checks: ['rate>0.99'],
};

levels.forEach((level, index) => {
  const tag = String(level);
  scenarios['users_' + tag] = {
    executor: 'ramping-vus',
    startVUs: 0,
    startTime: (index * 30) + 's',
    stages: [
      { duration: '5s', target: level },
      { duration: '20s', target: level },
      { duration: '1s', target: 0 },
    ],
    gracefulRampDown: '1s',
    tags: { level: tag },
  };
  thresholds['http_req_failed{level:' + tag + '}'] = ['rate<0.01'];
  thresholds['http_req_duration{level:' + tag + '}'] = ['p(95)<3000'];
  thresholds['checks{level:' + tag + '}'] = ['rate>0.99'];
});

export const options = {
  scenarios,
  thresholds,
  discardResponseBodies: false,
  userAgent: 'VYRO-k6-load-test/1.0',
};

export default function () {
  const res = http.get(BASE_URL + '/', {
    tags: { endpoint: 'worker-health' },
    timeout: '10s',
  });
  const ok = check(res, {
    'HTTP 200': (r) => r.status === 200,
    'health body matches': (r) => (r.body || '').includes('VYRO webhook is online.'),
  });
  failures.add(!ok);
  responseTime.add(res.timings.duration);
  sleep(1);
}
