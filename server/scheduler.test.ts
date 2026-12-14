import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Filament, Job, Settings } from '../shared/types.ts';
import { computeSchedule } from './scheduler.ts';

const H = 3_600_000;
const at = (h: number, m = 0) => new Date(2026, 11, 14, h, m).getTime();
const hour = (ts: number) => {
  const d = new Date(ts);
  return d.getHours() + d.getMinutes() / 60;
};

const settings = (over: Partial<Settings> = {}): Settings => ({
  feederMode: 'single',
  multiColorMode: 'overwrite',
  loaded: [null, null, null, null],
  sleepFrom: '00:00',
  sleepTo: '08:00',
  gapMin: 15,
  idleToleranceMin: 60,
  ...over,
});

let seq = 0;
const job = (durationMin: number, ...filaments: Filament[]): Job => ({
  id: ++seq,
  url: '',
  designId: null,
  instanceId: null,
  modelName: `job${seq}`,
  variantName: '',
  plate: 1,
  plateTotal: 1,
  cover: null,
  durationMin,
  filaments,
  status: 'queued',
  startedAt: null,
  createdAt: seq,
});
const red = { material: 'PLA', color: 'red' };
const blue = { material: 'PLA', color: 'blue' };
const petgRed = { material: 'PETG', color: 'red' };

test('groups same filament to minimise swaps, 15 min gap', () => {
  const jobs = [job(60, red), job(60, blue), job(60, red)];
  const q = computeSchedule(jobs, settings({ loaded: [red, null, null, null] }), at(10));
  assert.deepEqual(q.jobs.map((j) => j.filaments[0].color), ['red', 'red', 'blue']);
  assert.equal(q.swaps.length, 1);
  assert.equal(q.jobs[1].plannedStart - q.jobs[0].plannedEnd, 15 * 60_000);
});

test('material change is a swap', () => {
  const q = computeSchedule([job(30, petgRed)], settings({ loaded: [red, null, null, null] }), at(10));
  assert.equal(q.swaps.length, 1);
});

test('never ends in the night, never starts in the night', () => {
  // 6 h print at 20:00 would end 02:00 → must be delayed to end at >= 07:00 or wait.
  const q = computeSchedule([job(360, red)], settings(), at(20));
  const j = q.jobs[0];
  assert.ok(hour(j.plannedStart) >= 8 || hour(j.plannedStart) < 24);
  assert.ok(hour(j.plannedEnd) >= 7 && hour(j.plannedEnd) <= 24, `ends at ${hour(j.plannedEnd)}`);
  // start at 03:00 → pushed to wake-up
  const q2 = computeSchedule([job(30, red)], settings(), at(3));
  assert.equal(hour(q2.jobs[0].plannedStart), 8);
  assert.equal(q2.waitUntil, q2.jobs[0].plannedStart);
});

test('long print takes the overnight slot', () => {
  const jobs = [job(600, red), job(60, red), job(60, red)];
  const q = computeSchedule(jobs, settings({ loaded: [red, null, null, null] }), at(19));
  const long = q.jobs.find((j) => j.durationMin === 600)!;
  assert.ok(long.overnight);
  assert.ok(long.plannedEnd >= at(7) + 24 * H);
  assert.equal(q.jobs[q.jobs.length - 1].id, long.id);
});

test('multi-slot feeder avoids swaps; multi-colour on single spool swaps during print in the daytime', () => {
  const multi = settings({ feederMode: 'multi', loaded: [red, blue, null, null] });
  const q = computeSchedule([job(60, red), job(60, blue), job(60, red, blue)], multi, at(10));
  assert.equal(q.swaps.length, 0);

  const q2 = computeSchedule([job(300, red, blue)], settings({ loaded: [red, null, null, null] }), at(21));
  const j = q2.jobs[0];
  assert.ok(j.swapDuringPrint);
  assert.equal(hour(j.plannedStart), 8); // whole print must be outside sleep hours
  assert.equal(q2.swaps.filter((s) => s.during).length, 1);
});

test('running print pushes the queue behind it', () => {
  const running = { ...job(120, red), status: 'printing' as const, startedAt: at(10) };
  const q = computeSchedule([running, job(30, red)], settings({ loaded: [red, null, null, null] }), at(11));
  assert.equal(q.printing?.endsAt, at(12));
  assert.equal(q.jobs[0].plannedStart, at(12, 15));
});

test('more than 8 jobs still schedules quickly and legally', () => {
  const jobs = Array.from({ length: 14 }, (_, i) => job(45 + i * 20, i % 2 ? red : blue));
  const t = Date.now();
  const q = computeSchedule(jobs, settings(), at(9));
  assert.equal(q.jobs.length, 14);
  assert.ok(Date.now() - t < 2000);
  assert.ok(q.swaps.length <= 2);
  for (const j of q.jobs) {
    const s = hour(j.plannedStart);
    const e = hour(j.plannedEnd);
    assert.ok(s >= 8, `start ${s}`);
    assert.ok(e >= 7 || e === 0, `end ${e}`);
  }
});
