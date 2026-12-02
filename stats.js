(function () {
  const dayMs = 864e5;
  const weekMs = 7 * dayMs;
  const dateMs = day => Date.parse(day + 'T00:00:00Z');

  function monday(day) {
    const time = dateMs(day);
    return time - ((new Date(time).getUTCDay() + 6) % 7) * dayMs;
  }

  function summarize(sessions, year, today) {
    const start = year + '-01-01';
    const end = year + '-12-31';
    const cutoff = today < end ? today : end;
    const workouts = sessions.filter(s => s.date_day >= start && s.date_day <= cutoff)
      .sort((a, b) => a.timestamp - b.timestamp);
    if (!workouts.length) return null;

    const weeks = new Map();
    const first = monday(start);
    for (let week = first; week <= monday(cutoff); week += weekMs) {
      weeks.set(week, { date: new Date(week).toISOString().slice(0, 10), active: false, legs: false });
    }

    const months = Array(12).fill(0);
    const exercises = new Map();
    let sets = 0;
    let minutes = 0;
    let volume = 0;
    let unknown = 0;
    for (const workout of workouts) {
      months[Number(workout.date_day.slice(5, 7)) - 1]++;
      minutes += workout.duration_min;
      const week = weeks.get(monday(workout.date_day));
      week.active = true;
      const best = new Map();
      for (const set of workout.sets) {
        if (set.set_type === 'warmup') continue;
        sets++;
        if (set.muscle_group === 'Otro') unknown++;
        if (window.HevyCore.MUSCLE_ROLLUP_MAP[set.muscle_group] === 'Pierna') week.legs = true;
        volume += Math.max(0, set.weight_kg) * Math.max(0, set.reps);
        const title = set.exercise_title;
        if (!exercises.has(title)) exercises.set(title, { title, sessions: 0, scores: [] });
        const score = set.reps <= 12 ? set.estimated_1rm : 0;
        best.set(title, Math.max(best.get(title) || 0, score));
      }
      for (const [title, score] of best) {
        const exercise = exercises.get(title);
        exercise.sessions++;
        if (score > 0) exercise.scores.push(score);
      }
    }

    const ranked = [...exercises.values()].sort((a, b) => b.sessions - a.sessions || a.title.localeCompare(b.title, 'es'));
    const medianOfThree = scores => [...scores].sort((a, b) => a - b)[1];
    let improvement = null;
    for (const { title, scores } of ranked) {
      if (scores.length < 6) continue;
      const baseline = medianOfThree(scores.slice(0, 3));
      const latest = medianOfThree(scores.slice(-3));
      const percent = (latest / baseline - 1) * 100;
      if (percent > 0 && (!improvement || percent > improvement.percent)) {
        improvement = { title, baseline, latest, percent };
      }
    }

    let streak = 0;
    let currentStreak = 0;
    for (const { active } of weeks.values()) {
      currentStreak = active ? currentStreak + 1 : 0;
      streak = Math.max(streak, currentStreak);
    }
    const calendar = [...weeks.values()];
    return {
      year, cutoff, workouts: workouts.length, minutes, sets, volume, unknown, months,
      ranked: ranked.slice(0, 3), improvement, streak, calendar,
      withoutLegs: calendar.filter(w => !w.legs).length,
      activeWithoutLegs: calendar.filter(w => w.active && !w.legs).length
    };
  }

  window.HevyWrapped = { summarize };
})();
