(function () {
  const dayMs = 864e5;
  const weekMs = 7 * dayMs;
  const dateMs = day => Date.parse(day + 'T00:00:00Z');

  const legMuscles = new Set(['Gemelos', 'Isquiotibiales', 'Glúteos', 'Abductores', 'Aductores']);
  const quadExtension = 'Leg Extension (Machine)';
  const legExtensions = new Set([quadExtension, 'Single Leg Extensions']);

  // Published Strength Level community references in kg, captured 2026-12-02.
  // Titles use the Hevy catalog; each slug links to the corresponding reference.
  const strengthReferences = new Map([
    ['Bench Press (Barbell)', ['bench-press', 96, 51]],
    ['Squat (Barbell)', ['squat', 131, 76]],
    ['Deadlift (Barbell)', ['deadlift', 154, 91]],
    ['Overhead Press (Barbell)', ['overhead-press', 62, 33]],
    ['Bent Over Row (Barbell)', ['bent-over-row', 87, 44]],
    ['Front Squat', ['front-squat', 105, 63]],
    ['Romanian Deadlift (Barbell)', ['romanian-deadlift', 122, 68]],
    ['Incline Bench Press (Barbell)', ['incline-bench-press', 86, 43]],
    ['Sumo Deadlift', ['sumo-deadlift', 168, 95]],
    ['Bicep Curl (Barbell)', ['barbell-curl', 45, 24]]
  ]);

  function median(values) {
    const ordered = [...values].sort((a, b) => a - b);
    const middle = Math.floor(ordered.length / 2);
    return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
  }

  function compareStrength(marks, cohort) {
    let best = null;
    for (const [title, lift] of marks) {
      const [slug, men, women] = strengthReferences.get(title);
      const reference = cohort === 'men' ? men : women;
      const percent = (lift.estimate / reference - 1) * 100;
      if (!best || percent > best.percent) {
        best = { ...lift, slug, reference, percent };
      }
    }
    return best;
  }

  function monday(day) {
    const time = dateMs(day);
    return time - ((new Date(time).getUTCDay() + 6) % 7) * dayMs;
  }

  function basicProgress(workouts) {
    const basics = new Map([
      ['Bench Press (Barbell)', { label: 'Press de banca', sessions: [] }],
      ['Squat (Barbell)', { label: 'Sentadilla', sessions: [] }],
      ['Deadlift (Barbell)', { label: 'Peso muerto', sessions: [] }]
    ]);
    for (const workout of workouts) {
      const byLift = new Map();
      for (const set of workout.sets) {
        if (set.set_type === 'warmup' || !(set.weight_kg > 0) || !(set.reps > 0)) continue;
        const lift = basics.get(window.HevyCore.canonicalExercise(set.exercise_title));
        if (!lift) continue;
        if (!byLift.has(lift)) byLift.set(lift, new Map());
        const loads = byLift.get(lift);
        loads.set(set.reps, Math.max(loads.get(set.reps) || 0, set.weight_kg));
      }
      for (const [lift, loads] of byLift) lift.sessions.push(loads);
    }
    return [...basics.values()].filter(lift => lift.sessions.length).map(({ label, sessions }) => {
      const history = new Map();
      let record = { weight: 0 };
      for (const loads of sessions) {
        for (const [reps, weight] of loads) {
          if (!history.has(reps)) history.set(reps, []);
          history.get(reps).push(weight);
          if (weight > record.weight) record = { weight, reps };
        }
      }
      const [reps, weights] = [...history].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])[0];
      return { label, reps, weights, record };
    });
  }

  function summarize(sessions, year, today, classifications = new Map()) {
    const start = year + '-01-01';
    const end = year + '-12-31';
    const cutoff = today < end ? today : end;
    const workouts = sessions.filter(s => s.date_day >= start && s.date_day <= cutoff)
      .sort((a, b) => a.timestamp - b.timestamp);
    if (!workouts.length) return null;

    const weeks = new Map();
    const firstTrackedWeek = monday(sessions.some(workout => workout.date_day <= start) ? start : workouts[0].date_day);
    const yearEnd = dateMs(end) + dayMs;
    const todayStart = dateMs(today);
    for (let week = monday(start); week <= monday(cutoff); week += weekMs) {
      weeks.set(week, {
        date: new Date(week).toISOString().slice(0, 10),
        tracked: week >= firstTrackedWeek,
        complete: Math.min(week + weekMs, yearEnd) <= todayStart,
        active: false, legs: false, unclassified: false
      });
    }

    const months = Array(12).fill(0);
    const exercises = new Map();
    const unresolved = new Set();
    const routines = new Map();
    const referenceMarks = new Map();
    let sets = 0;
    let minutes = 0;
    let timedWorkouts = 0;
    let volume = 0;
    let lowRepSets = 0;
    let weightedSets = 0;
    let record = null;
    for (const workout of workouts) {
      months[Number(workout.date_day.slice(5, 7)) - 1]++;
      if (workout.duration_min > 0) {
        minutes += workout.duration_min;
        timedWorkouts++;
      }
      const muscleSets = new Map();
      const week = weeks.get(monday(workout.date_day));
      week.active = true;
      const best = new Map();
      for (const set of workout.sets) {
        if (set.set_type === 'warmup') continue;
        const title = set.exercise_title;
        const canonical = window.HevyCore.canonicalExercise(title);
        const manual = classifications.get(title);
        const muscle = manual === quadExtension ? 'Cuádriceps' : manual || set.muscle_group;
        if (window.HevyCore.hasRecordedWork(set)) {
          const group = window.HevyCore.MUSCLE_ROLLUP_MAP[muscle];
          if (group !== 'Otro' || !manual) muscleSets.set(group, (muscleSets.get(group) || 0) + 1);
          if (muscle === 'Otro' && !manual) {
            week.unclassified = true;
            unresolved.add(title);
          }
          if (legMuscles.has(muscle) || legExtensions.has(canonical) || manual === quadExtension) week.legs = true;
        }
        sets++;
        volume += Math.max(0, set.weight_kg) * Math.max(0, set.reps);
        const exerciseKey = canonical || title;
        if (!exercises.has(exerciseKey)) exercises.set(exerciseKey, { title, muscle, sessions: 0, loads: new Map() });
        if (!best.has(exerciseKey)) best.set(exerciseKey, new Map());
        if (set.weight_kg > 0 && set.reps > 0) {
          weightedSets++;
          if (set.reps <= 5) lowRepSets++;
          if (!record || set.weight_kg > record.weight) {
            record = { title, weight: set.weight_kg, reps: set.reps };
          }
          if (set.reps <= 10) {
            if (strengthReferences.has(canonical) && set.estimated_1rm > (referenceMarks.get(canonical)?.estimate || 0)) {
              referenceMarks.set(canonical, { title, estimate: set.estimated_1rm, weight: set.weight_kg, reps: set.reps });
            }
          }
          if (set.reps <= 12) {
            const loads = best.get(exerciseKey);
            loads.set(set.reps, Math.max(loads.get(set.reps) || 0, set.weight_kg));
          }
        }
      }
      const category = window.HevyCore.classifyRoutine(muscleSets);
      const title = (workout.title || 'Entrenamiento').trim().replace(/\s+/g, ' ');
      const key = JSON.stringify([title.normalize('NFKC').toLocaleLowerCase('es'), category]);
      if (!routines.has(key)) routines.set(key, { title, category, sessions: 0, muscles: new Map() });
      const routine = routines.get(key);
      routine.sessions++;
      for (const [group, count] of muscleSets) {
        if (group !== 'Otro') routine.muscles.set(group, (routine.muscles.get(group) || 0) + count);
      }
      for (const [title, loads] of best) {
        const exercise = exercises.get(title);
        exercise.sessions++;
        for (const [reps, load] of loads) {
          if (!exercise.loads.has(reps)) exercise.loads.set(reps, []);
          exercise.loads.get(reps).push(load);
        }
      }
    }

    const ranked = [...exercises.values()].sort((a, b) => b.sessions - a.sessions || a.title.localeCompare(b.title, 'es'));
    const improvements = [];
    const groupChanges = new Map();
    for (const { title, muscle, loads } of ranked) {
      let best = null;
      let mostRecorded = null;
      for (const [reps, weights] of loads) {
        if (weights.length < 6) continue;
        const baseline = median(weights.slice(0, 3));
        const latest = median(weights.slice(-3));
        const percent = (latest / baseline - 1) * 100;
        if (percent > 0 && (!best || percent > best.percent)) {
          best = { title, baseline, latest, percent, reps };
        }
        if (!mostRecorded || weights.length > mostRecorded.count ||
          (weights.length === mostRecorded.count && reps < mostRecorded.reps)) {
          mostRecorded = { group: window.HevyCore.MUSCLE_ROLLUP_MAP[muscle], percent, count: weights.length, reps };
        }
      }
      if (best) improvements.push(best);
      if (mostRecorded?.group && !['Otro', 'Cardio', 'Cuerpo completo'].includes(mostRecorded.group)) {
        const { group, percent } = mostRecorded;
        if (!groupChanges.has(group)) groupChanges.set(group, []);
        groupChanges.get(group).push(percent);
      }
    }
    const bestGroup = [...groupChanges].map(([group, values]) => ({ group, percent: median(values), count: values.length }))
      .filter(item => item.percent > 0)
      .sort((a, b) => b.percent - a.percent || b.count - a.count || a.group.localeCompare(b.group, 'es'))[0] || null;
    improvements.sort((a, b) => b.percent - a.percent || a.title.localeCompare(b.title, 'es'));
    const routineRanking = [...routines.values()].sort((a, b) => b.sessions - a.sessions || a.title.localeCompare(b.title, 'es'));
    const favoriteRoutines = routineRanking.filter(routine => routine.sessions === routineRanking[0].sessions)
      .map(({ muscles, ...routine }) => ({
        ...routine,
        muscles: [...muscles].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).slice(0, 3).map(([group]) => group)
      }));

    let streak = 0;
    let currentStreak = 0;
    for (const { active } of weeks.values()) {
      currentStreak = active ? currentStreak + 1 : 0;
      streak = Math.max(streak, currentStreak);
    }
    const calendar = [...weeks.values()].map(({ date, tracked, complete, active, legs, unclassified }) => {
      const status = !tracked ? 'untracked' : !complete ? 'ongoing' : legs ? 'legs' : unclassified ? 'unknown' : active ? 'skipped' : 'rest';
      return { date, status, legs, unclassified };
    });
    const legWeeks = {
      calendar,
      skipped: calendar.filter(w => w.status === 'skipped').length,
      trained: calendar.filter(w => w.status === 'skipped' || w.status === 'legs').length,
      rest: calendar.filter(w => w.status === 'rest').length,
      pending: calendar.filter(w => w.status === 'unknown').length,
      unresolved: [...unresolved].sort((a, b) => a.localeCompare(b, 'es'))
    };
    let personality = ['En exploración', 'Cada entrenamiento cuenta. Este es el comienzo de tu historia.'];
    if (workouts.length >= 5) {
      if (weightedSets >= 20 && lowRepSets / weightedSets >= .5) {
        personality = ['Alma de powerlifter', 'Al menos la mitad de tus series con carga fueron de cinco repeticiones o menos.'];
      } else if (sets / workouts.length >= 18) {
        personality = ['Realeza del volumen', 'Promediaste al menos 18 series de trabajo por entrenamiento.'];
      } else if (streak >= 8) {
        personality = ['Máquina de constancia', 'Encadenaste ocho semanas o más entrenando.'];
      } else if (ranked.length >= 15) {
        personality = ['Mente exploradora', 'Probaste al menos 15 ejercicios distintos durante el año.'];
      } else {
        personality = ['Fiel a los básicos', 'Volviste a tus ejercicios de confianza a lo largo del año.'];
      }
    }
    return {
      year, cutoff, workouts: workouts.length, minutes, timedWorkouts, sets, volume, months,
      basics: basicProgress(workouts), ranked: ranked.slice(0, 5), improvements: improvements.slice(0, 3), favoriteRoutines, streak, legWeeks, record, personality, bestGroup,
      strengthComparison: {
        count: referenceMarks.size,
        men: compareStrength(referenceMarks, 'men'),
        women: compareStrength(referenceMarks, 'women')
      }
    };
  }

  window.HevyWrapped = { summarize, basicProgress, quadExtension };
})();
