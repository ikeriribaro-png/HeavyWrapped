(function () {
  const dayMs = 864e5;
  const weekMs = 7 * dayMs;
  const dateMs = day => Date.parse(day + 'T00:00:00Z');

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

  function summarize(sessions, year, today) {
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
    const routines = new Map();
    let sets = 0;
    let minutes = 0;
    let volume = 0;
    let lowRepSets = 0;
    let weightedSets = 0;
    let record = null;
    for (const workout of workouts) {
      months[Number(workout.date_day.slice(5, 7)) - 1]++;
      minutes += workout.duration_min;
      const title = (workout.title || 'Entrenamiento').trim().replace(/\s+/g, ' ');
      const key = title.normalize('NFKC').toLocaleLowerCase('es');
      if (!routines.has(key)) routines.set(key, { title, sessions: 0 });
      routines.get(key).sessions++;
      const week = weeks.get(monday(workout.date_day));
      week.active = true;
      const best = new Map();
      for (const set of workout.sets) {
        if (set.set_type === 'warmup') continue;
        sets++;
        if (set.reps > 0 || set.duration_seconds > 0 || set.distance_km > 0) {
          if (set.muscle_group === 'Otro') week.unclassified = true;
          if (window.HevyCore.MUSCLE_ROLLUP_MAP[set.muscle_group] === 'Pierna') week.legs = true;
        }
        volume += Math.max(0, set.weight_kg) * Math.max(0, set.reps);
        const title = set.exercise_title;
        if (!exercises.has(title)) exercises.set(title, { title, sessions: 0, loads: new Map() });
        if (!best.has(title)) best.set(title, new Map());
        if (set.weight_kg > 0 && set.reps > 0) {
          weightedSets++;
          if (set.reps <= 5) lowRepSets++;
          if (!record || set.weight_kg > record.weight) {
            record = { title, weight: set.weight_kg, reps: set.reps };
          }
          if (set.reps <= 12) {
            const loads = best.get(title);
            loads.set(set.reps, Math.max(loads.get(set.reps) || 0, set.weight_kg));
          }
        }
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
    const median = values => [...values].sort((a, b) => a - b)[1];
    const improvements = [];
    for (const { title, loads } of ranked) {
      let best = null;
      for (const [reps, weights] of loads) {
        if (weights.length < 6) continue;
        const baseline = median(weights.slice(0, 3));
        const latest = median(weights.slice(-3));
        const percent = (latest / baseline - 1) * 100;
        if (percent > 0 && (!best || percent > best.percent)) {
          best = { title, baseline, latest, percent, reps };
        }
      }
      if (best) improvements.push(best);
    }
    improvements.sort((a, b) => b.percent - a.percent || a.title.localeCompare(b.title, 'es'));
    const routineRanking = [...routines.values()].sort((a, b) => b.sessions - a.sessions || a.title.localeCompare(b.title, 'es'));
    const favoriteRoutines = routineRanking.filter(routine => routine.sessions === routineRanking[0].sessions);

    let streak = 0;
    let currentStreak = 0;
    for (const { active } of weeks.values()) {
      currentStreak = active ? currentStreak + 1 : 0;
      streak = Math.max(streak, currentStreak);
    }
    const calendar = [...weeks.values()].map(({ date, tracked, complete, active, legs, unclassified }) => {
      const status = !tracked ? 'untracked' : !complete ? 'ongoing' : legs ? 'legs' : active ? 'skipped' : 'rest';
      return { date, status, legs, unclassified };
    });
    const legWeeks = {
      calendar,
      skipped: calendar.filter(w => w.status === 'skipped').length,
      trained: calendar.filter(w => w.status === 'skipped' || w.status === 'legs').length,
      rest: calendar.filter(w => w.status === 'rest').length,
      unclassified: calendar.filter(w => w.status === 'skipped' && w.unclassified).length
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
      year, cutoff, workouts: workouts.length, minutes, sets, volume, months,
      basics: basicProgress(workouts), ranked: ranked.slice(0, 5), improvements: improvements.slice(0, 3), favoriteRoutines, streak, legWeeks, record, personality
    };
  }

  window.HevyWrapped = { summarize, basicProgress };
})();
