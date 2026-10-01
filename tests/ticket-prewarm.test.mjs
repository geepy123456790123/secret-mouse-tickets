import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const compiled = await build({ entryPoints: ['worker/warm-ticket-quotes.ts'], bundle: true, write: false, platform: 'node', format: 'esm' });
const { warmTicketQuotes } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`);

test('prewarming targets recent exact combinations without creating or updating leads', async () => {
  const jobs = [];
  const row = { first_park_date: '2026-10-14', theme_park_days: 3, guests_10_plus: 2, guests_3_to_9: 1, event_page_url: 'https://example.com/event', ticket_booking_url: 'https://example.com/tickets' };
  const env = {
    DB: { prepare(sql) {
      assert.match(sql, /^SELECT/);
      assert.match(sql, /LIMIT 3/);
      assert.match(sql, /-6 hours/);
      assert.match(sql, /e.event_start_date > date\('now'\)/);
      return { all: async () => ({ results: [row] }) };
    } },
    TICKET_QUOTES: { createBatch: async batch => jobs.push(...batch) },
  };
  await warmTicketQuotes(env, 2400000);
  assert.deepEqual(jobs, [{ id: 'warm-2-0', params: {
    leadId: 'warm-2-0', prewarm: true,
    input: { startDate: row.first_park_date, ticketDays: 3, adults: 2, children: 1 },
    offer: { eventPageUrl: row.event_page_url, ticketBookingUrl: row.ticket_booking_url },
  } }]);
});

test('prewarming does not launch browsers when no recent combinations qualify', async () => {
  await warmTicketQuotes({ DB: { prepare: () => ({ all: async () => ({ results: [] }) }) },
    TICKET_QUOTES: { createBatch: async () => assert.fail('Unexpected browser job') } }, 2400000);
});
