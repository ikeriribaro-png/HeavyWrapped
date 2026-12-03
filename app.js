(function () {
  const byId = id => document.getElementById(id);
  const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
  const n = value => number.format(value);
  const dayFormat = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const landing = byId('landing');
  const experience = byId('experience');
  const story = byId('story');
  const storyFrame = story.parentElement;
  const storyContent = story.querySelector('.story-content');
  const visual = byId('visual');
  const revealedSlides = new WeakSet();
  let revealTimer;
  const motionMeter = byId('motion-meter');
  const motionFill = motionMeter.firstElementChild;
  let meterAnimation;
  const yearSelect = byId('year');
  const file = byId('file');
  const sessionsByYear = new Map();
  let cutoff;
  let index = 0;
  let slides = [];
  let strengthCohort;

  const basicYears = new Map();
  const classificationsByYear = new Map();
  const answers = new Map();
  const correctAnswers = new Set();

  function element(tag, value) {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function showMonths(months) {
    const list = element('ul');
    list.className = 'months';
    list.setAttribute('aria-label', 'Entrenamientos por mes');
    const max = Math.max(...months, 1);
    months.forEach((count, i) => {
      const row = element('li');
      const bar = element('i');
      const label = element('span', monthNames[i]);
      row.setAttribute('aria-label', monthNames[i] + ': ' + count);
      row.title = monthNames[i] + ': ' + count;
      bar.setAttribute('aria-hidden', 'true');
      label.setAttribute('aria-hidden', 'true');
      bar.style.setProperty('--delay', 100 + i * 36 + 'ms');
      bar.style.height = (count ? count / max * 100 : 2) + '%';
      row.append(bar, label);
      list.append(row);
    });
    visual.append(list);
  }

  function showWeeks({ calendar, rest, pending, unresolved }) {
    const labels = {
      legs: 'Con pierna', skipped: 'Entrenaste sin pierna', unknown: 'Por clasificar', rest: 'Sin entrenamientos',
      ongoing: 'En curso', untracked: 'Antes del primer registro'
    };
    const grid = element('div');
    grid.className = 'weeks';
    grid.setAttribute('aria-hidden', 'true');
    for (const [i, week] of calendar.entries()) {
      const cell = element('span');
      cell.style.setProperty('--delay', 75 + i * 9 + 'ms');
      cell.className = week.status;
      const date = week.date.split('-').reverse().join('/');
      cell.title = 'Semana del ' + date + ' · ' + labels[week.status] +
        (week.status === 'ongoing' && week.legs ? ' · Pierna ya registrada' : '');
      grid.append(cell);
    }
    const legend = element('ul');
    legend.className = 'week-legend';
    for (const status of Object.keys(labels)) {
      if (!calendar.some(week => week.status === status)) continue;
      const item = element('li', labels[status]);
      item.dataset.status = status;
      legend.append(item);
    }
    const rule = element('p', 'Cuenta la extensión de cuádriceps y el trabajo principal de gemelos, isquiotibiales, glúteos, abductores o aductores.');
    rule.className = 'legend';
    visual.append(grid, legend, rule);
    if (rest) {
      const details = rest === 1 ? 'Quedó fuera 1 semana sin entrenamientos.' : 'Quedaron fuera ' + n(rest) + ' semanas sin entrenamientos.';
      const note = element('p', details);
      note.className = 'legend';
      visual.append(note);
    }
    if (pending) {
      const note = element('p', pending === 1
        ? '1 semana queda pendiente hasta identificar sus ejercicios.'
        : n(pending) + ' semanas quedan pendientes hasta identificar sus ejercicios.');
      note.className = 'legend';
      visual.append(note);
    }
    if (unresolved.length) showExerciseReview(unresolved);
  }

  function showExerciseReview(titles) {
    const details = element('details');
    details.className = 'exercise-review';
    details.append(element('summary', 'Clasificar ejercicios (' + n(titles.length) + ')'));
    const form = element('form');
    const groups = Object.keys(window.HevyCore.MUSCLE_ROLLUP_MAP);
    const fields = new Map();
    for (const title of titles) {
      const label = element('label');
      const select = element('select');
      select.setAttribute('aria-label', title);
      for (const group of ['', ...groups]) {
        const label = group === 'Otro' ? 'Otro, sin trabajo de pierna' : group || 'Elegir músculo principal';
        const option = element('option', label);
        option.value = group;
        select.append(option);
      }
      fields.set(title, select);
      label.append(element('span', title), select);
      form.append(label);
    }
    const save = element('button', 'Actualizar resultados');
    save.type = 'submit';
    save.className = 'primary';
    form.append(save);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (![...fields.values()].some(select => select.value)) return;
      const year = yearSelect.value;
      if (!classificationsByYear.has(year)) classificationsByYear.set(year, new Map());
      const corrections = classificationsByYear.get(year);
      for (const [title, select] of fields) if (select.value) corrections.set(title, select.value);
      changeYear('leg-calendar');
      story.focus();
    });
    details.append(form);
    visual.append(details);
  }

  function showRanking(ranked) {
    const list = element('ol');
    list.className = 'ranking';
    for (const [i, exercise] of ranked.entries()) {
      const row = element('li');
      row.style.setProperty('--delay', 180 + (ranked.length - 1 - i) * 460 + 'ms');
      row.style.setProperty('--fill', exercise.sessions / ranked[0].sessions * 100 + '%');
      row.append(element('b', String(i + 1).padStart(2, '0')), element('strong', exercise.title), element('span', n(exercise.sessions) + ' sesiones'));
      list.append(row);
    }
    visual.append(list);
  }

  function showQuiz(key, options, correct, explanation) {
    const choices = element('div');
    choices.className = 'choices';
    const feedback = element('p');
    feedback.className = 'feedback';
    feedback.setAttribute('role', 'status');
    function update() {
      if (!answers.has(key)) return;
      const selected = answers.get(key);
      Array.from(choices.children).forEach((button, i) => {
        button.setAttribute('aria-disabled', 'true');
        if (options[i] === correct) button.dataset.result = 'correct';
        else if (options[i] === selected) button.dataset.result = 'incorrect';
      });
      feedback.textContent = (selected === correct ? '¡Acertaste! ' : 'Casi. ') + explanation;
      revealValue({ value: correct });
    }
    options.forEach(option => {
      const button = element('button', option);
      button.type = 'button';
      button.addEventListener('click', () => {
        if (answers.has(key)) return;
        answers.set(key, option);
        if (option === correct) correctAnswers.add(key);
        update();
        playMeter(0, 1, remainingMotion());
      });
      choices.append(button);
    });
    visual.append(choices, feedback);
    update();
  }

  function showProgressRanking(improvements) {
    const list = element('ol');
    list.className = 'lift-list progress-ranking';
    improvements.forEach(({ title, baseline, latest, reps, percent }, i) => {
      const row = element('li');
      row.style.setProperty('--delay', 180 + (improvements.length - 1 - i) * 460 + 'ms');
      const heading = element('div');
      heading.className = 'progress-ranking-heading';
      heading.append(element('b', String(i + 1).padStart(2, '0')), element('span', title), element('b', '+' + n(percent) + ' %'));
      row.append(heading, element('strong', n(baseline) + ' → ' + n(latest) + ' kg'), element('small', 'A ' + reps + ' reps'));
      list.append(row);
    });
    visual.append(list);
  }

  function showStrengthComparison(comparison) {
    const choices = element('div');
    choices.className = 'reference-choices';
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Referencia de Strength Level');
    const result = element('div');
    result.setAttribute('aria-live', 'polite');

    function update() {
      for (const button of choices.children) {
        button.setAttribute('aria-pressed', String(button.dataset.cohort === strengthCohort));
      }
      result.replaceChildren();
      const lift = comparison[strengthCohort];
      if (!lift) return;
      const panel = element('div');
      panel.className = 'reference-result';
      const title = element('h2', lift.title);
      const ratio = Math.round(lift.percent * 10) / 10;
      let description = 'Al nivel de la referencia';
      if (ratio > 0) description = n(ratio) + ' % por encima';
      if (ratio < 0) description = n(-ratio) + ' % por debajo';
      const difference = element('strong', description);
      const details = element('dl');
      for (const [label, weight] of [['Tu 1RM estimado', lift.estimate], ['Referencia', lift.reference]]) {
        const metric = element('div');
        metric.append(element('dt', label), element('dd', n(weight) + ' kg'));
        details.append(metric);
      }
      const note = element('p', 'A partir de ' + n(lift.weight) + ' kg × ' + lift.reps + ' reps.');
      const source = element('a', 'Fuente: Strength Level ↗');
      source.href = 'https://strengthlevel.com/strength-standards/' + lift.slug + '/kg';
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      panel.append(title, difference, details, note, source);
      result.append(panel);
    }

    for (const [cohort, label] of [['men', 'Hombres'], ['women', 'Mujeres']]) {
      const button = element('button', label);
      button.type = 'button';
      button.dataset.cohort = cohort;
      button.addEventListener('click', () => {
        strengthCohort = cohort;
        update();
      });
      choices.append(button);
    }
    visual.append(choices, result);
    update();
  }

  function weekOptions(answer, max) {
    const options = [answer];
    const step = Math.max(1, Math.round(max * .15));
    for (const guess of [answer - step, answer + step, 0, max, Math.floor(max / 2)]) {
      if (options.length === 3) break;
      if (guess >= 0 && guess <= max && !options.includes(guess)) options.push(guess);
    }
    return options.sort((a, b) => a - b).map(value => n(value) + (value === 1 ? ' semana' : ' semanas'));
  }

  function liftIllustration(kind) {
    const poses = {
      bench: { base: 'M12 43 H48 M17 43 V54 M42 43 V54', body: 'M22 39 H44 L53 53 H60 M32 39 V18', head: [17, 36], bar: [32, 18] },
      squat: { base: 'M13 54 H67', body: 'M39 19 L40 35 L36 45 L40 52 H49 M38 25 L44 24 L46 19', head: [39, 12], bar: [39, 21] },
      deadlift: { base: 'M13 54 H67', body: 'M45 25 L31 37 L42 44 L42 52 H52 M45 27 L49 35 L50 49', head: [49, 18], bar: [50, 49] }
    };
    const pose = poses[kind];
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 80 60');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'lift-illustration');
    svg.setAttribute('data-ambient-motion', '');
    function shape(tag, attrs, parent = svg) {
      const node = document.createElementNS(svgNS, tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      parent.append(node);
      return node;
    }
    shape('path', { d: pose.base, class: 'lift-ground' });
    shape('path', { d: pose.body, class: 'lift-body' });
    shape('circle', { cx: pose.head[0], cy: pose.head[1], r: 4, class: 'lift-head' });
    const mount = shape('g', { transform: 'translate(' + pose.bar.join(' ') + ')' });
    const bar = shape('g', { class: 'lift-bar' }, mount);
    shape('path', { d: 'M-17 0 H17 M-12 -6 V6 M12 -6 V6 M-8 -4 V4 M8 -4 V4' }, bar);
    return svg;
  }

  function loadBars(before, after) {
    const chart = element('div');
    chart.className = 'lift-load-bars';
    chart.setAttribute('aria-label', 'Cargas comparables');
    const scale = Math.max(before, after);
    for (const [label, load] of [['Antes', before], ['Ahora', after]]) {
      const row = element('div');
      const track = element('div');
      const fill = element('i');
      fill.style.setProperty('--load-share', load / scale * 100 + '%');
      track.append(fill);
      row.append(element('span', label), element('strong', n(load) + ' kg'), track);
      chart.append(row);
    }
    return chart;
  }

  function showBasic(kind, lift, otherYear) {
    const stage = element('div');
    stage.className = 'lift-stage';
    stage.dataset.lift = kind;
    const scene = element('div');
    scene.className = 'lift-scene';
    scene.append(liftIllustration(kind));
    stage.append(scene);
    if (lift?.weights.length > 1) {
      const before = lift.weights[0];
      const after = lift.weights.at(-1);
      const delta = after - before;
      stage.append(loadBars(before, after));
      const result = element('p', (delta > 0 ? '+' : '') + n(delta) + ' kg');
      result.className = 'lift-result';
      stage.append(result);
    } else if (lift) {
      const result = element('p', n(lift.record.weight) + ' kg');
      result.className = 'lift-result';
      stage.append(result);
    } else if (otherYear) {
      const button = element('button', 'Ver en ' + otherYear);
      button.type = 'button';
      button.className = 'primary';
      button.addEventListener('click', () => {
        yearSelect.value = otherYear;
        changeYear();
        jumpTo(kind);
      });
      stage.append(button);
    }
    visual.append(stage);
  }

  function showShare(stats) {
    const { poster, preview, encode, pdf, download } = window.WrappedShare;
    const canvas = poster(stats, byId('source').textContent.startsWith('Demo'));
    visual.append(preview(canvas, stats.ranked.length));
    const actions = byId('share-actions');
    const status = byId('share-status');
    const filename = 'Hevy-Wrapped-' + stats.year;

    function action(label, run) {
      const button = element('button', label);
      button.type = 'button';
      button.className = actions.children.length ? 'secondary' : 'primary';
      button.addEventListener('click', async () => {
        status.textContent = '';
        button.disabled = true;
        try {
          await run();
        } catch (error) {
          if (error.name !== 'AbortError') status.textContent = 'No se pudo completar. Prueba a descargar el archivo.';
        } finally {
          button.disabled = false;
        }
      });
      actions.append(button);
    }

    action('Descargar PNG', async () => download(await encode(canvas, 'image/png'), filename + '.png'));
    action('Descargar PDF', async () => download(await pdf(canvas), filename + '.pdf'));
    if (navigator.share && navigator.canShare) {
      encode(canvas, 'image/png').then(blob => {
        if (!canvas.isConnected) return;
        const files = [new File([blob], filename + '.png', { type: blob.type })];
        if (navigator.canShare({ files })) action('Compartir', () => navigator.share({ files }));
      }).catch(() => {});
    }
  }

  function timeStory({ minutes, timedWorkouts, workouts }) {
    const slide = { theme: 'orange', composition: 'clock', title: 'Tu año en minutos.', motion: 'tick', value: '', caption: '' };
    if (!timedWorkouts) {
      slide.caption = 'El CSV no trae horarios suficientes para calcular cuánto tiempo entrenaste.';
      return slide;
    }

    const unit = minutes === 1 ? ' minuto' : ' minutos';
    const missing = workouts - timedWorkouts;
    let punchline;
    if (minutes < 600) punchline = '¿Has ido al gym? Igual fuiste cuando estaba cerrado.';
    else if (minutes < 2000) punchline = 'Entraste, hiciste tus series y te fuiste. Ni tiempo para el cotilleo.';
    else if (minutes < 5000) punchline = '¿Mucha cháchara? El gym es para entrenar, no para socializar.';
    else if (minutes < 10000) punchline = 'Tu playlist ya necesita una segunda temporada.';
    else if (minutes < 20000) punchline = 'A este paso te dan las llaves del gym. Al salir, apaga la luz.';
    else punchline = '¿Entrenas ahí o ya pagas alquiler?';

    return {
      ...slide, question: '¿Cuánto tiempo pasaste en el gym?', value: n(minutes) + unit, count: minutes, unit,
      caption: 'Espero que sea más que el tiempo que has pasado escuchando música.',
      draw: () => {
        const joke = element('p', punchline);
        joke.className = 'training-time-punchline';
        visual.append(joke);
        if (missing > 0) {
          const note = element('p', missing === 1 ? 'Total parcial. Falta la duración de una sesión.' :
            'Total parcial. Faltan las duraciones de ' + n(missing) + ' sesiones.');
          note.className = 'legend';
          visual.append(note);
        }
      }
    };
  }

  function buildSlides(s) {
    const { improvements, record, ranked, favoriteRoutines, bestGroup, strengthComparison } = s;
    const favorite = ranked[0];
    const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(s.cutoff + 'T00:00:00Z'));
    const slides = [
      { theme: 'violet', composition: 'cover', title: 'El año que levantaste.', value: s.year, caption: 'Tu historia de entrenamiento, hasta el ' + date + '.' },
      { theme: 'lime', composition: 'attendance', title: 'Volviste por más.', question: '¿Cuántas veces fuiste a entrenar?', value: n(s.workouts), count: s.workouts, caption: 'Entrenamientos registrados.', draw: () => showMonths(s.months) },
      timeStory(s),
      { theme: 'blue', composition: 'progress', title: 'Tus mayores progresos.', motion: 'climb', question: improvements.length ? '¿En qué ejercicio subiste más peso?' : '', value: '', caption: improvements.length
        ? 'Tus mayores subidas porcentuales de carga. Cada fila compara las primeras tres y las últimas tres sesiones a las mismas repeticiones.'
        : 'No encontramos una subida comparable. Se necesitan seis sesiones del mismo ejercicio con el mismo número de repeticiones (entre 1 y 12).',
      draw: improvements.length ? () => showProgressRanking(improvements) : undefined }
    ];
    if (bestGroup) {
      slides.push({
        theme: 'lime', composition: 'muscle', title: 'El grupo que más progresó.', motion: 'climb', question: '¿Qué grupo muscular mejoró más?', value: bestGroup.group,
        caption: 'Cambio mediano de carga en ' + n(bestGroup.count) + (bestGroup.count === 1 ? ' ejercicio comparable de ese grupo.' : ' ejercicios comparables de ese grupo.'),
        draw: () => {
          const gain = element('p', '+' + n(bestGroup.percent) + ' %');
          gain.className = 'group-gain';
          visual.append(gain);
        }
      });
    }
    for (const [title, id, theme] of [
      ['Press de banca', 'bench', 'blue'],
      ['Sentadilla', 'squat', 'violet'],
      ['Peso muerto', 'deadlift', 'lime']
    ]) {
      const lift = s.basics.find(item => item.label === title);
      const otherYear = basicYears.get(title)?.find(year => year !== s.year);
      if (!lift && !otherYear) continue;
      const caption = lift?.weights.length > 1
        ? 'Primera y última sesión a ' + lift.reps + ' repeticiones.'
        : lift ? 'Mejor carga a ' + lift.record.reps + ' reps. Faltan sesiones comparables.' : 'Sin series con carga este año.';
      slides.push({ theme, id, basic: true, composition: id, title, value: '', caption, draw: () => showBasic(id, lift, otherYear) });
    }
    slides.push({
      theme: 'blue', composition: 'reference', title: 'Tu mejor marca frente a la media.', value: '',
      caption: strengthComparison.count
        ? 'Elige una referencia de Strength Level. Comparamos tu 1RM estimado del año con el nivel intermedio de su comunidad.'
        : 'No hay series de 1 a 10 repeticiones con carga en ejercicios con una referencia comparable.',
      draw: strengthComparison.count ? () => showStrengthComparison(strengthComparison) : undefined
    });
    const contenders = ranked.filter(exercise => !favorite || exercise.sessions < favorite.sessions).slice(0, 2);
    if (contenders.length) {
      const names = [favorite.title, ...contenders.map(exercise => exercise.title)].sort((a, b) => a.localeCompare(b, 'es'));
      slides.push({ theme: 'pink', composition: 'favorite-cue', title: 'Hay un ejercicio al que siempre volvías.', cue: true, motion: 'whisper', value: '', caption: '' });
      slides.push({ theme: 'pink', composition: 'favorite-quiz', title: '¿Cuál fue tu favorito?', value: '', caption: 'Adivina qué ejercicio apareció en más entrenamientos.', draw: () => showQuiz('favorito', names, favorite.title, 'Lo hiciste en ' + n(favorite.sessions) + ' sesiones.') });
    }
    slides.push({ theme: 'orange', composition: 'ranking', title: 'Tus más repetidos.', value: ranked.length ? 'Top ' + ranked.length : '', caption: ranked.length ? 'Las sesiones en las que apareció cada ejercicio.' : 'No se registraron series de trabajo.', draw: () => showRanking(ranked) });
    const favoriteRoutine = favoriteRoutines[0];
    const tied = favoriteRoutines.length - 1;
    const muscles = favoriteRoutine.muscles.join(', ');
    slides.push({
      theme: 'violet', composition: 'routine', title: 'Tu rutina más repetida.', value: favoriteRoutine.title,
      caption: n(favoriteRoutine.sessions) + (favoriteRoutine.sessions === 1 ? ' sesión' : ' sesiones') +
        ' · ' + favoriteRoutine.category + '.' + (muscles ? ' Grupos más entrenados: ' + muscles + '.' : '') +
        (tied ? ' Empatada con ' + n(tied) + (tied === 1 ? ' rutina más.' : ' rutinas más.') : '')
    });
    const legWeeks = s.legWeeks;
    const skipped = n(legWeeks.skipped) + (legWeeks.skipped === 1 ? ' semana' : ' semanas');
    const legCaption = 'De las ' + n(legWeeks.trained) + ' semanas cerradas con entrenamientos y resultado conocido.';
    if (legWeeks.trained && !legWeeks.pending) {
      slides.push({ theme: 'pink', composition: 'leg-cue', title: 'Ahora toca ser sincero.', cue: true, motion: 'impact', value: '', caption: '' });
      slides.push({
        theme: 'pink', composition: 'leg-quiz', title: '¿Cuántas semanas saltaste pierna?', value: '',
        caption: 'Piensa en las semanas de lunes a domingo en las que entrenaste. ¿En cuántas faltó una serie de trabajo de pierna? La semana en curso queda fuera.',
        draw: () => showQuiz('pierna', weekOptions(legWeeks.skipped, legWeeks.trained), skipped, legCaption)
      });
    }
    slides.push(
      { theme: 'violet', id: 'leg-calendar', composition: 'leg-calendar', title: 'Tu calendario de pierna.',
        value: legWeeks.pending ? n(legWeeks.pending) + ' por revisar' : legWeeks.trained ? skipped : '',
        caption: legWeeks.pending
          ? 'Recuento provisional: ' + n(legWeeks.trained - legWeeks.skipped) + ' con pierna y ' + n(legWeeks.skipped) + ' sin pierna confirmadas.'
          : legWeeks.trained ? 'Entrenaste sin registrar pierna. ' + legCaption
          : 'Todavía no hay semanas cerradas con entrenamientos.',
        draw: () => showWeeks(legWeeks) },
      { theme: 'lime', composition: 'streak', title: 'Entraste en racha.', question: '¿Cuántas semanas entrenaste seguidas?', value: n(s.streak) + (s.streak === 1 ? ' semana' : ' semanas'), caption: 'Tu mayor racha de semanas consecutivas con entrenamientos registrados.' }
    );
    if (record) slides.push({ theme: 'blue', composition: 'record', title: 'Tu carga más alta.', motion: 'impact', question: '¿Cuál fue tu serie más pesada?', value: n(record.weight) + ' kg', count: record.weight, unit: ' kg', caption: record.title + ' · ' + n(record.reps) + ' repeticiones en tu serie más pesada.' });
    slides.push(
      { theme: 'orange', composition: 'volume', title: 'Kilo a kilo.', motion: 'sweep', question: '¿Cuánto levantaste si sumas todas tus repes?', value: n(s.volume) + ' kg', count: s.volume, unit: ' kg', caption: 'Volumen acumulado (peso × repeticiones) de tus ' + n(s.sets) + ' series de trabajo.' },
      { theme: 'pink', composition: 'persona', title: 'Tu personalidad de gimnasio.', motion: 'stamp', question: '¿Qué tipo de persona eres en el gym?', value: s.personality[0], caption: s.personality[1] },
      { theme: 'violet', id: 'share', title: 'Tu resumen para compartir', value: '', caption: '', share: true, draw: () => showShare(s) }
    );
    return slides;
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function fitHeadline(headline) {
    headline.style.removeProperty('font-size');
    if (headline.hidden || !headline.clientWidth) return;
    const available = headline.clientWidth - 2;
    const longest = Math.max(0, ...Array.from(headline.querySelectorAll('.story-ink'), word => word.scrollWidth));
    if (longest > available) {
      const size = parseFloat(getComputedStyle(headline).fontSize);
      headline.style.fontSize = (size * available / longest).toFixed(2) + 'px';
    }
  }

  function fitVolumeValue() {
    const value = byId('value');
    const measure = value.querySelector('.volume-measure');
    if (!measure || value.clientWidth < 4) return;
    value.style.removeProperty('font-size');
    const available = value.clientWidth - 3;
    let size = parseFloat(getComputedStyle(value).fontSize);
    // Recheck because font substitution, fractional metrics and grid sizing can change the first ratio.
    for (let pass = 0; pass < 3 && measure.offsetWidth > available; pass++) {
      size = size * available / measure.offsetWidth;
      value.style.fontSize = size.toFixed(2) + 'px';
    }
  }

  if (typeof ResizeObserver === 'function') {
    // Observe the grid rather than its result so font changes cannot create a size loop.
    const volumeObserver = new ResizeObserver(() => {
      if (!experience.hidden) fitVolumeValue();
    });
    volumeObserver.observe(story);
  }

  window.addEventListener('resize', () => {
    if (!experience.hidden) {
      fitHeadline(byId('headline'));
      fitVolumeValue();
    }
  });

  function revealHeadline(headline, title, phase, motion, cue) {
    headline.replaceChildren();
    const words = [];
    const step = ({ tick: 23, climb: 32, impact: 14, sweep: 30, stamp: 22, whisper: 37 })[motion] ?? 26;
    const lineStep = phase === 'question' ? 105 : 82;
    for (const fragment of title.split(/(\s+)/)) {
      if (!fragment) continue;
      if (/^\s+$/.test(fragment)) {
        headline.append(fragment);
        continue;
      }
      const word = element('span');
      word.className = 'story-word';
      const ink = element('span', fragment);
      ink.className = 'story-ink';
      word.append(ink);
      headline.append(word);
      words.push(word);
    }

    fitHeadline(headline);
    if (document.fonts?.status === 'loading') {
      document.fonts.ready.then(() => {
        if (!experience.hidden) fitHeadline(headline);
      });
    }

    // Read the natural wrapping first. Words in the same line move as one phrase.
    const rows = words.map(word => word.offsetTop);
    let line = 0;
    let column = 0;
    let delay = 0;
    words.forEach((word, i) => {
      if (i && rows[i] !== rows[i - 1]) {
        line++;
        column = 0;
      }
      delay = Math.min(line, 5) * lineStep + Math.min(column++, 3) * step;
      word.style.setProperty('--word-delay', delay + 'ms');
    });
    if (cue) {
      // Let the last line settle before revealing the instruction.
      story.style.setProperty('--swipe-cue-delay', (870 + delay) + 'ms');
    }
  }

  function revealValue(slide) {
    const value = byId('value');
    value.replaceChildren();
    value.style.removeProperty('font-size');
    const numeric = slide.count !== undefined;
    value.toggleAttribute('data-numeric', numeric);
    value.toggleAttribute('data-long', slide.value.length > 10 && !numeric);
    if (!slide.value) return;

    if (!numeric) {
      const phrase = element('span', slide.value);
      phrase.className = 'story-stat';
      value.append(phrase);
      return;
    }

    const readout = element('span', slide.value);
    readout.className = 'sr-only';
    const display = element('span');
    display.className = 'story-stat story-stat-number';
    display.setAttribute('aria-hidden', 'true');
    const timing = ({ tick: [215, 850], impact: [150, 490], sweep: [205, 710] })[slide.motion] || [185, 660];
    const counter = element('span', reducedMotion.matches ? n(slide.count) : '0');
    counter.className = 'story-digits';
    display.append(counter);
    if (slide.unit) {
      const unit = element('span', slide.unit.trim());
      unit.className = 'story-unit';
      unit.style.setProperty('--unit-delay', (timing[0] + timing[1] * .64) + 'ms');
      display.append(unit);
    }
    value.append(readout, display);
    if (slide.composition === 'volume') {
      // Fit to the widest formatted value before the count-up begins.
      const measure = element('span', n(slide.count));
      measure.className = 'volume-measure';
      measure.setAttribute('aria-hidden', 'true');
      value.append(measure);
      fitVolumeValue();
      const refit = () => { if (measure.isConnected) fitVolumeValue(); };
      requestAnimationFrame(refit);
      document.fonts?.ready.then(refit);
    }
    if (reducedMotion.matches) return;
    const start = performance.now() + timing[0];
    function frame(time) {
      if (!counter.isConnected) return;
      const progress = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (time - start) / timing[1]));
      const amount = slide.count * (1 - (1 - progress) ** 3);
      const label = progress === 1 ? n(slide.count) : n(Math.round(amount));
      if (counter.textContent !== label) counter.textContent = label;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return timing[0] + timing[1];
  }

  function remainingMotion(minimum = 0) {
    return storyContent.getAnimations({ subtree: true }).reduce((longest, animation) => {
      const effect = animation.effect;
      // The meter describes the reveal, not the movement that keeps decorating an open story.
      if (animation.playState === 'finished' || effect?.target?.closest?.('[data-ambient-motion]')) return longest;
      const end = effect?.getComputedTiming().endTime;
      const elapsed = Number(animation.currentTime) || 0;
      return Number.isFinite(end) ? Math.max(longest, end - elapsed) : longest;
    }, minimum);
  }

  function meterPosition() {
    const transform = getComputedStyle(motionFill).transform;
    return transform === 'none' ? 0 : Math.min(1, Math.max(0, new DOMMatrixReadOnly(transform).a));
  }

  function playMeter(from, to, duration) {
    meterAnimation?.cancel();
    const immediate = reducedMotion.matches || duration <= 0;
    motionFill.style.transform = 'scaleX(' + (immediate ? 1 : from) + ')';
    motionMeter.dataset.state = immediate ? 'ready' : 'running';
    if (immediate) return;
    const animation = motionFill.animate([
      { transform: 'scaleX(' + from + ')' },
      { transform: 'scaleX(' + to + ')' }
    ], { duration, easing: 'linear', fill: 'both' });
    meterAnimation = animation;
    animation.onfinish = () => {
      if (meterAnimation !== animation) return;
      motionFill.style.transform = 'scaleX(' + to + ')';
      motionMeter.dataset.state = to === 1 ? 'ready' : 'running';
      meterAnimation = null;
      animation.cancel();
    };
  }

  function freezeQuestion() {
    const headline = byId('headline');
    const before = headline.getBoundingClientRect();
    const frame = story.getBoundingClientRect();
    const style = getComputedStyle(headline);
    const copy = headline.cloneNode(true);
    copy.removeAttribute('id');
    copy.className = 'headline-afterimage';
    copy.setAttribute('aria-hidden', 'true');
    Object.assign(copy.style, {
      top: before.top - frame.top - story.clientTop + 'px',
      left: before.left - frame.left - story.clientLeft + 'px',
      width: headline.offsetWidth + 'px',
      maxWidth: 'none',
      fontSize: style.fontSize,
      color: style.color,
      textAlign: style.textAlign
    });
    story.append(copy);
    const out = copy.animate([
      { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' },
      { opacity: .43, offset: .47, transform: 'translate3d(0,-6px,0) scale(.996)' },
      { opacity: 0, transform: 'translate3d(0,-18px,0) scale(.98)' }
    ], { duration: 390, easing: 'cubic-bezier(.26,.65,.25,1)', fill: 'both' });
    out.onfinish = () => copy.remove();
  }

  function showResult(slide, announce = false) {
    const handoff = announce && !reducedMotion.matches;
    const progress = handoff ? meterPosition() : 0;
    if (handoff) freezeQuestion();
    story.toggleAttribute('data-handoff', handoff);
    if (slide.question) {
      story.dataset.reveal = 'answer';
      fitHeadline(byId('headline'));
    }
    const valueTime = revealValue(slide) || 0;
    const caption = byId('caption');
    if (slide.caption) caption.append(element('span', slide.caption));
    visual.hidden = false;
    slide.draw?.();
    playMeter(progress, 1, remainingMotion(valueTime));
    if (announce) byId('reveal-status').textContent = slide.value || 'Resultado disponible.';
  }

  function finishReveal() {
    clearTimeout(revealTimer);
    const slide = slides[index];
    if (!slide?.question || story.dataset.reveal !== 'question') return;
    revealedSlides.add(slide);
    showResult(slide, true);
  }

  reducedMotion.addEventListener('change', event => {
    if (event.matches) {
      story.querySelector('.headline-afterimage')?.remove();
      finishReveal();
      playMeter(1, 1, 0);
    }
  });

  function render(focus = false) {
    clearTimeout(revealTimer);
    story.querySelector('.headline-afterimage')?.remove();
    story.removeAttribute('data-handoff');
    const slide = slides[index];
    const progress = byId('progress');
    story.dataset.theme = slide.theme;
    if (slide.composition) storyContent.dataset.composition = slide.composition;
    else delete storyContent.dataset.composition;
    const waiting = slide.question && !reducedMotion.matches && !revealedSlides.has(slide);
    const phase = slide.cue || waiting ? 'question' : slide.question ? 'answer' : null;
    const motion = slide.motion || (slide.basic ? 'climb' : slide.id === 'leg-calendar' ? 'sweep' : 'rise');
    if (phase) story.dataset.reveal = phase;
    else delete story.dataset.reveal;
    story.dataset.motion = motion;
    story.toggleAttribute('data-swipe-cue', Boolean(slide.cue));
    story.dataset.chapter = index % 3;
    story.dataset.layout = slide.basic ? 'basic' : slide.id || (slide.draw ? 'data' : 'hero');
    for (const id of ['basics', 'share']) {
      const button = byId('jump-' + id);
      button.setAttribute('aria-pressed', String(id === 'basics' ? Boolean(slide.basic) : slide.id === id));
    }
    story.classList.toggle('share-story', Boolean(slide.share));
    const title = slide.question || slide.title;
    story.setAttribute('aria-label', title);
    if (slide.share) story.removeAttribute('aria-labelledby');
    else story.setAttribute('aria-labelledby', 'headline');
    byId('share-panel').hidden = !slide.share;
    byId('share-actions').replaceChildren();
    byId('share-status').textContent = '';
    if (slide.share && answers.size) {
      byId('share-status').textContent = 'Quiz · ' + correctAnswers.size + ' de ' + answers.size + ' acertadas';
    }
    byId('chapter').textContent = 'HEVY WRAPPED / ' + yearSelect.value + ' / ' + (index + 1) + ' DE ' + slides.length;
    const headline = byId('headline');
    headline.hidden = Boolean(slide.share);
    if (slide.share) headline.textContent = slide.title;
    else revealHeadline(headline, title, phase, motion, slide.cue);
    byId('reveal-status').textContent = '';
    byId('value').replaceChildren();
    byId('caption').replaceChildren();
    visual.replaceChildren();
    visual.hidden = true;
    if (waiting) {
      const hold = Math.max(1470, remainingMotion() + 430);
      playMeter(0, hold / (hold + 1000), hold);
      revealTimer = setTimeout(finishReveal, hold);
    } else showResult(slide);

    Array.from(progress.children).forEach((button, i) => {
      button.classList.toggle('seen', i < index);
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    byId('prev').disabled = index === 0;
    byId('next').textContent = index === slides.length - 1 ? 'Volver a ver ↻' : 'Siguiente →';
    if (focus) story.focus({ preventScroll: true });
  }

  function clearTransition() {
    story.querySelectorAll('.story-content-ghost, .headline-afterimage').forEach(node => node.remove());
    storyContent.getAnimations().forEach(animation => animation.cancel());
  }

  function captureContent() {
    const currentStyle = getComputedStyle(storyContent);
    const opacity = Number(currentStyle.opacity);
    const bounds = storyContent.getBoundingClientRect();
    if (opacity < .12) return { bounds };
    const scene = story.getBoundingClientRect();
    const ghost = storyContent.cloneNode(true);
    ghost.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    ghost.classList.add('story-content-ghost');
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.top = bounds.top - scene.top - story.clientTop + 'px';
    ghost.style.left = bounds.left - scene.left - story.clientLeft + 'px';
    ghost.style.width = bounds.width + 'px';
    for (const property of ['--accent', '--soft', '--surface', '--shadow']) {
      ghost.style.setProperty(property, currentStyle.getPropertyValue(property));
    }
    const value = ghost.querySelector('.value');
    value.style.fontSize = getComputedStyle(byId('value')).fontSize;
    const ghostHeadline = ghost.querySelector('h1');
    const headlineStyle = getComputedStyle(byId('headline'));
    ghostHeadline.style.fontSize = headlineStyle.fontSize;
    ghostHeadline.style.maxWidth = headlineStyle.maxWidth;
    ghostHeadline.style.color = headlineStyle.color;
    ghostHeadline.style.transform = headlineStyle.transform;
    const cueStyle = getComputedStyle(storyContent.querySelector('.story-swipe-cue'));
    const ghostCue = ghost.querySelector('.story-swipe-cue');
    ghostCue.style.display = cueStyle.display;
    ghostCue.style.opacity = cueStyle.opacity;
    const animatedText = '.story-ink, .story-stat, .story-unit, .caption > span';
    const layers = Array.from(storyContent.querySelectorAll(animatedText), node => {
      const style = getComputedStyle(node);
      return [style.opacity, style.transform];
    });
    ghost.querySelectorAll(animatedText).forEach((node, i) => {
      [node.style.opacity, node.style.transform] = layers[i];
    });
    const canvas = storyContent.querySelector('canvas');
    if (canvas) ghost.querySelector('canvas').getContext('2d').drawImage(canvas, 0, 0);
    story.append(ghost);
    return { bounds, ghost, opacity };
  }

  function go(to) {
    if (to === index) return;
    const motion = !reducedMotion.matches;
    const direction = Math.sign(to - index);
    const paired = Math.abs(to - index) === 1 && slides[Math.min(to, index)].cue;
    story.querySelectorAll('.story-content-ghost').forEach(node => node.remove());
    const previous = motion ? captureContent() : undefined;
    storyContent.getAnimations().forEach(animation => animation.cancel());

    index = to;
    render(true);
    window.scrollTo(0, 0);
    experience.scrollTop = 0;
    if (!previous) return;

    if (paired) {
      const easing = 'cubic-bezier(.22,.74,.24,1)';
      if (previous.ghost) {
        const swipeOut = previous.ghost.animate([
          { opacity: previous.opacity, transform: 'translate3d(0,0,0) scale(1)' },
          { opacity: 0, transform: 'translate3d(' + -direction * 20 + '%,0,0) scale(.96)' }
        ], { duration: 360, easing, fill: 'both' });
        swipeOut.onfinish = () => previous.ghost.remove();
      }
      storyContent.animate([
        { opacity: 0, transform: 'translate3d(' + direction * 24 + '%,0,0) scale(.96)' },
        { opacity: .8, offset: .48 },
        { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }
      ], { duration: 540, delay: 95, easing, fill: 'backwards' });
      return;
    }

    const current = storyContent.getBoundingClientRect();
    const offset = Math.max(-55, Math.min(55, previous.bounds.top - current.top));
    const easing = 'cubic-bezier(.27,.7,.25,1)';
    if (previous.ghost) {
      const dissolve = previous.ghost.animate([
        { opacity: previous.opacity, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(' + -offset * .45 + 'px)' }
      ], { duration: 310, easing, fill: 'both' });
      dissolve.onfinish = () => previous.ghost.remove();
    }
    storyContent.animate([
      { opacity: .14, transform: 'translateY(' + offset + 'px)' },
      { opacity: .65, offset: .38 },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 460, easing, fill: 'backwards' });
  }

  function jumpTo(id) {
    const target = slides.findIndex(slide => id === 'basics' ? slide.basic : slide.id === id);
    if (target >= 0) go(target);
  }

  byId('jump-basics').addEventListener('click', () => jumpTo('basics'));
  byId('jump-share').addEventListener('click', () => jumpTo('share'));

  function changeYear(target = null) {
    clearTransition();
    answers.clear();
    correctAnswers.clear();
    const year = yearSelect.value;
    slides = buildSlides(window.HevyWrapped.summarize(sessionsByYear.get(year), year, cutoff, classificationsByYear.get(year)));
    byId('jump-basics').hidden = !slides.some(slide => slide.basic);
    const progress = byId('progress');
    progress.replaceChildren();
    slides.forEach(({ title }, i) => {
      const button = element('button');
      button.type = 'button';
      button.setAttribute('aria-label', title);
      button.addEventListener('click', () => go(i));
      progress.append(button);
    });
    index = Math.max(0, slides.findIndex(slide => slide.id === target));
    render();
  }

  function open(data, demo = false) {
    cutoff = demo ? '2025-12-31' : dayFormat.format(new Date());
    sessionsByYear.clear();
    for (const session of data) {
      if (session.date_day > cutoff) continue;
      const year = session.date_day.slice(0, 4);
      if (!sessionsByYear.has(year)) sessionsByYear.set(year, []);
      sessionsByYear.get(year).push(session);
    }
    const years = [...sessionsByYear.keys()].sort().reverse();
    if (!years.length) throw new Error('El CSV no contiene entrenamientos con fechas válidas hasta hoy.');
    basicYears.clear();
    classificationsByYear.clear();
    for (const year of years) {
      const workouts = sessionsByYear.get(year);
      for (const { label } of window.HevyWrapped.basicProgress(workouts)) {
        if (!basicYears.has(label)) basicYears.set(label, []);
        basicYears.get(label).push(year);
      }
    }
    yearSelect.replaceChildren(...years.map(year => {
      const option = element('option', year);
      option.value = year;
      return option;
    }));
    strengthCohort = undefined;
    byId('source').textContent = demo ? 'Demo · datos ficticios' : 'Tu exportación de Hevy';
    landing.hidden = true;
    experience.hidden = false;
    changeYear();
    if (matchMedia('(max-width: 720px), (pointer: coarse) and (max-width: 950px)').matches) enterFullscreen();
    else story.focus();
  }

  function demoSessions() {
    const rows = ['title,start_time,end_time,exercise_title,set_type,weight_kg,reps'];
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    for (let week = 0; week < 52; week++) {
      if ([8, 9, 24, 34, 35, 44].includes(week)) continue;
      for (let offset = 0; offset < 3; offset++) {
        const date = new Date(Date.UTC(2025, 0, 1 + week * 7 + offset));
        if (date.getUTCFullYear() !== 2025) continue;
        const routine = offset === 2 ? 'Cuerpo completo' : 'Fuerza y volumen';
        const day = date.getUTCDate() + ' ' + months[date.getUTCMonth()] + ' 2025';
        const exercises = [week % 3 || offset < 2 ? 'Bench Press (Barbell)' : 'Squat (Barbell)', 'Lat Pulldown (Cable)'];
        if (offset === 0) exercises.push('Cable Fly Crossovers');
        if (offset === 2) exercises.push(week % 2 ? 'Deadlift (Barbell)' : 'Bicep Curl (Dumbbell)');
        if (offset === 1 && week % 4 !== 0) exercises.push('Leg Press (Machine)');
        exercises.forEach((name, i) => {
          for (let set = 0; set < 3; set++) {
            rows.push(routine + ',"' + day + ', 18:00","' + day + ', 18:55",' + name + ',normal,' + (35 + i * 10 + Math.floor(week / (i + 2))) + ',8');
          }
        });
      }
    }
    return window.HevyCore.parseCsv(rows.join('\n')).sessions;
  }

  // A direct tap on the real file input avoids a scripted click in in-app browsers.
  // Let HevyCore validate the file: document providers may label a CSV as generic/plain.
  async function readCsvFile(selected) {
    if (typeof selected.text === 'function') {
      try { return await selected.text(); } catch (_) { /* try the older reader below */ }
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result));
      const failed = () => reject(new Error('No se pudo leer este archivo. Guárdalo en Descargas y vuelve a elegirlo.'));
      reader.addEventListener('error', failed);
      reader.addEventListener('abort', failed);
      reader.readAsText(selected);
    });
  }

  const inInstagram = /Instagram/i.test(navigator.userAgent);
  if (inInstagram) {
    const link = byId('import-link');
    const status = byId('copy-import-status');
    byId('instagram-import').hidden = false;
    link.value = new URL('./', document.baseURI).href;
    byId('copy-import-link').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(link.value);
        status.textContent = 'Enlace copiado. Pégalo en tu navegador.';
      } catch (_) {
        link.hidden = false;
        link.focus();
        link.select();
        status.textContent = 'Mantén pulsado el enlace para copiarlo y ábrelo en tu navegador.';
      }
    });
  }

  file.addEventListener('change', async () => {
    const selected = file.files[0];
    if (!selected) return;
    byId('status').textContent = 'Leyendo el CSV…';
    file.disabled = true;
    byId('demo').disabled = true;
    try {
      const data = window.HevyCore.parseCsv(await readCsvFile(selected));
      open(data.sessions);
      byId('source').textContent += data.skipped_rows ? ' · ' + n(data.skipped_rows) + ' filas omitidas por su fecha' : '';
      byId('status').textContent = '';
    } catch (error) {
      byId('status').textContent = (error.message || 'No se pudo leer el CSV.') +
        (inInstagram ? ' Si el archivo es correcto, prueba desde el navegador.' : '');
    } finally {
      file.value = '';
      file.disabled = false;
      byId('demo').disabled = false;
    }
  });
  byId('demo').addEventListener('click', () => open(demoSessions(), true));
  const fullscreenButton = byId('fullscreen');

  const closeFullscreenButton = byId('close-fullscreen');

  function updateFullscreen() {
    const active = document.fullscreenElement === experience || experience.classList.contains('expanded');
    fullscreenButton.setAttribute('aria-pressed', String(active));
    closeFullscreenButton.hidden = !active;
    if (active) story.focus({ preventScroll: true });
    else if (document.activeElement === closeFullscreenButton || document.activeElement === story) fullscreenButton.focus();
  }

  async function exitFullscreen() {
    experience.classList.remove('expanded');
    if (document.fullscreenElement === experience) await document.exitFullscreen();
    updateFullscreen();
  }

  async function enterFullscreen() {
    if (document.fullscreenEnabled && navigator.userActivation?.isActive !== false) {
      try {
        await experience.requestFullscreen();
      } catch {
        experience.classList.add('expanded');
      }
    } else {
      experience.classList.add('expanded');
    }
    experience.scrollTop = 0;
    updateFullscreen();
  }

  fullscreenButton.addEventListener('click', enterFullscreen);
  closeFullscreenButton.addEventListener('click', exitFullscreen);
  document.addEventListener('fullscreenchange', updateFullscreen);
  experience.addEventListener('keydown', event => {
    if (event.key === 'Escape' && experience.classList.contains('expanded')) exitFullscreen();
  });

  byId('restart').addEventListener('click', async () => {
    clearTimeout(revealTimer);
    meterAnimation?.cancel();
    delete story.dataset.reveal;
    clearTransition();
    await exitFullscreen();
    sessionsByYear.clear();
    classificationsByYear.clear();
    slides = [];
    experience.hidden = true;
    landing.hidden = false;
    file.focus();
  });
  yearSelect.addEventListener('change', () => changeYear());
  byId('prev').addEventListener('click', () => go(index - 1));
  byId('next').addEventListener('click', () => go((index + 1) % slides.length));
  function moveStory(direction) {
    const next = index + direction;
    if (next >= 0 && next < slides.length) go(next);
  }

  const interactive = 'button, a, input, select, textarea, summary, [role="button"]';
  let touchStart;
  let lastSwipe = -Infinity;
  let cueDrag;
  storyFrame.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 ||
        !slides[index]?.cue || event.target.closest(interactive)) return;
    cueDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, slide: slides[index] };
  });
  window.addEventListener('pointerup', event => {
    if (cueDrag?.id !== event.pointerId) return;
    const start = cueDrag;
    cueDrag = null;
    const left = start.x - event.clientX;
    if (slides[index] !== start.slide || left < 55 || left < Math.abs(event.clientY - start.y) * 1.5) return;
    lastSwipe = performance.now();
    moveStory(1);
  });
  window.addEventListener('pointercancel', () => { cueDrag = null; });
  window.addEventListener('blur', () => { cueDrag = null; });
  storyFrame.addEventListener('touchstart', event => {
    if (event.touches.length !== 1 || event.target.closest(interactive)) {
      touchStart = null;
      return;
    }
    touchStart = [event.changedTouches[0].clientX, event.changedTouches[0].clientY];
  }, { passive: true });
  storyFrame.addEventListener('touchend', event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart[0];
    const dy = event.changedTouches[0].clientY - touchStart[1];
    touchStart = null;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    lastSwipe = performance.now();
    moveStory(dx < 0 ? 1 : -1);
  }, { passive: true });
  storyFrame.addEventListener('touchcancel', () => { touchStart = null; });
  storyFrame.addEventListener('click', event => {
    if (fullscreenButton.getAttribute('aria-pressed') !== 'true' || event.target.closest(interactive) ||
        performance.now() - lastSwipe < 350 || window.getSelection()?.toString()) return;
    const bounds = storyFrame.getBoundingClientRect();
    const position = (event.clientX - bounds.left) / bounds.width;
    if (position < .38) moveStory(-1);
    else if (position > .62) moveStory(1);
  });
  story.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') moveStory(-1);
    if (event.key === 'ArrowRight') moveStory(1);
  });
})();
