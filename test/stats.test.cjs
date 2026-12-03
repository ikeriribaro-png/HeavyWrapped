const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { createContext, runInContext } = require('node:vm');

const context = createContext({ window: {} });
for (const filename of ['exercise-catalog.js', 'hevy-core.js', 'stats.js']) {
  runInContext(readFileSync(resolve(__dirname, '..', filename), 'utf8'), context, { filename });
}
const { HevyCore, HevyWrapped } = context.window;

const header = 'title,start_time,exercise_title,set_type,weight_kg,reps,duration_seconds,distance_km';
const row = (title, weight, reps, { type = 'normal', seconds = '', km = '' } = {}) =>
  ['Rutina', '2026-02-02', title, type, weight, reps, seconds, km].join(',');
const summarize = (rows, classifications) =>
  HevyWrapped.summarize(HevyCore.parseCsv([header, ...rows].join('\n')).sessions, '2026', '2026-02-09', classifications);

for (const title of ['Squat (Barbell)', 'Hack Squat (Machine)', 'Leg Press (Machine)', 'Leg Extension (Machine)', 'Romanian Deadlift (Barbell)']) {
  test(title + ' cuenta como trabajo de pierna', () => {
    const stats = summarize([row(title, 60, 8)]);
    assert.equal(stats.legWeeks.calendar.find(week => week.date === '2026-02-02').status, 'legs');
    assert.equal(stats.legWeeks.skipped, 0);
  });
}

test('la clasificación manual de cuádriceps cuenta como pierna', () => {
  const title = 'Mi ejercicio personalizado';
  assert.equal(summarize([row(title, 60, 8)]).legWeeks.pending, 1);
  assert.equal(summarize([row(title, 60, 8)], new Map([[title, 'Cuádriceps']])).legWeeks.skipped, 0);
  assert.equal(summarize([row(title, 60, 8)], new Map([[title, 'Cuádriceps']])).legWeeks.trained, 1);
});

test('una serie vacía o de calentamiento no cuenta para series, top, volumen ni pierna', () => {
  const stats = summarize([
    row('Squat (Barbell)', 40, 8, { type: 'warmup' }),
    row('Leg Press (Machine)', 60, ''),
    row('Bench Press (Barbell)', '', ''),
    row('Bicep Curl (Dumbbell)', 12, 8),
  ]);
  assert.equal(stats.sets, 1);
  assert.equal(stats.ranked.length, 1);
  assert.equal(stats.ranked[0].title, 'Bicep Curl (Dumbbell)');
  assert.equal(stats.volume, 96);
  assert.equal(stats.legWeeks.skipped, 1);
});

test('cuentan el peso corporal, la duración y la distancia', () => {
  const stats = summarize([
    row('Push Up', '', 12),
    row('Plank', '', '', { seconds: 45 }),
    row('Running', '', '', { km: 2 }),
  ]);
  assert.equal(stats.sets, 3);
  assert.equal(stats.ranked.length, 3);
  assert.equal(stats.volume, 0);
});
