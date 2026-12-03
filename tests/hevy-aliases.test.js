const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('lee los nombres nuevos de Hevy en ambos idiomas sin confundir variantes', () => {
  const ctx=vm.createContext({window:{}});
  for(const name of ['exercise-catalog.js','hevy-core.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),ctx);
  }
  const {parseCsv,canonicalExercise} = ctx.window.HevyCore;
  const aliases = [
    ["Curl por detrás de la espalda (Polea)", "Behind the Back Curl (Cable)"],
    ["Elevación de Gemelos a Una Pierna (Macuerna)", "Single Leg Standing Calf Raise (Dumbbell)"],
    ["Press de Banca Inclinado (Máquina Smith)", "Incline Bench Press (Smith Machine)"],
    ["Extensiones a Una Pierna", "Single Leg Extensions"],
    ["Remo Sentado con Agarre en V (Cable)", "Seated Cable Row - V Grip (Cable)"],
    ["Elevación Lateral Sentado (Mancuerna)", "Seated Lateral Raise (Dumbbell)"],
    ["Curls de Piernas de Pie", "Standing Leg Curls"],
  ];
  const csv = language => 'title,start_time,exercise_title,set_index,weight_kg,reps\n' +
    aliases.map((pair,i)=>['Synthetic','2026-01-03T08:00:00',pair[language],i,40,8].join(',')).join('\n');
  for(const [es,en] of aliases) assert.equal(canonicalExercise(es),en);
  assert.equal(canonicalExercise('Seated Cable Row - Bar Wide Grip'),'Seated Cable Row - Bar Wide Grip');
  assert.equal(canonicalExercise('Leg Extension (Machine)'),'Leg Extension (Machine)');
  const shaped = language => Array.from(parseCsv(csv(language)).sessions[0].sets,
    ({exercise_title,muscle_group})=>[canonicalExercise(exercise_title),muscle_group]);
  assert.deepEqual(shaped(0),shaped(1));
});
