(function () {
  const byId = id => document.getElementById(id);
  const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
  const n = value => number.format(value);
  const dayFormat = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const landing = byId('landing');
  const experience = byId('experience');
  const story = byId('story');
  const visual = byId('visual');
  const yearSelect = byId('year');
  const file = byId('file');
  let sessions = [];
  let cutoff;
  let index = 0;
  let slides = [];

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
      bar.style.height = (count ? count / max * 100 : 2) + '%';
      row.append(bar, label);
      list.append(row);
    });
    visual.append(list);
  }

  function showWeeks(calendar) {
    const grid = element('div');
    grid.className = 'weeks';
    grid.setAttribute('aria-hidden', 'true');
    for (const week of calendar) {
      const cell = element('span');
      cell.className = week.legs ? 'legs' : week.active ? 'trained' : '';
      cell.title = 'Semana del ' + week.date + ' · ' + (week.legs ? 'Con pierna' : week.active ? 'Sin pierna' : 'Sin entrenar');
      grid.append(cell);
    }
    const legend = element('p', 'Relleno: con pierna · Borde oscuro: sin pierna · Borde tenue: sin entrenar');
    legend.className = 'legend';
    visual.append(grid, legend);
  }

  function showRanking(ranked) {
    const list = element('ol');
    list.className = 'ranking';
    for (const exercise of ranked) {
      const row = element('li');
      row.append(element('strong', exercise.title), element('span', n(exercise.sessions) + ' sesiones'));
      list.append(row);
    }
    visual.append(list);
  }

  function buildSlides(s) {
    const { improvement } = s;
    const favorite = s.ranked[0];
    const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(s.cutoff + 'T00:00:00Z'));
    const unclassified = s.unknown ? ' Hay ' + n(s.unknown) + ' series clasificadas como «Otro».' : '';
    return [
      { theme: 'lime', title: 'Tu año en series.', value: n(s.workouts), caption: 'Entrenamientos registrados hasta el ' + date + '. ' + n(Math.round(s.minutes / 60)) + ' horas en total.', draw: () => showMonths(s.months) },
      { theme: 'violet', title: 'Tu mayor progreso.', value: improvement ? '+' + n(improvement.percent) + ' %' : 'Sin marca', caption: improvement
        ? improvement.title + ' · ' + n(improvement.baseline) + ' → ' + n(improvement.latest) + ' kg de 1RM estimado. Mediana de tus primeras 3 y últimas 3 sesiones válidas.'
        : 'No hubo una subida comparable. Se necesitan al menos 6 sesiones con series de 1 a 12 repeticiones con carga.' },
      { theme: 'pink', title: '¿Y el día de pierna?', value: n(s.withoutLegs) + ' semanas', caption: 'Sin series de pierna registradas en ' + n(s.calendar.length) + ' semanas. En ' + n(s.activeWithoutLegs) + ' de ellas sí entrenaste otros grupos o ejercicios.' + unclassified, draw: () => showWeeks(s.calendar) },
      { theme: 'blue', title: 'Tu racha más larga.', value: n(s.streak) + (s.streak === 1 ? ' semana' : ' semanas'), caption: 'Semanas consecutivas con al menos un entrenamiento registrado.' },
      { theme: 'orange', title: 'Los más repetidos.', value: favorite ? n(favorite.sessions) + ' sesiones' : '', caption: favorite ? 'Ese fue el número de sesiones con ' + favorite.title + ', tu ejercicio más frecuente.' : 'No se registraron series de trabajo.', draw: () => showRanking(s.ranked) },
      { theme: 'lime', title: 'Todo suma.', value: n(s.volume) + ' kg', caption: 'Volumen registrado: peso por repeticiones. Acumulaste ' + n(s.sets) + ' series de trabajo, sin contar calentamientos.' }
    ];
  }

  function render(focus = false) {
    const slide = slides[index];
    const progress = byId('progress');
    const content = story.querySelector('.story-content');
    story.dataset.theme = slide.theme;
    byId('chapter').textContent = 'HEVY WRAPPED / ' + yearSelect.value + ' / ' + (index + 1) + ' DE ' + slides.length;
    byId('headline').textContent = slide.title;
    byId('value').textContent = slide.value;
    byId('caption').textContent = slide.caption;
    visual.replaceChildren();
    slide.draw?.();

    Array.from(progress.children).forEach((button, i) => {
      button.classList.toggle('seen', i < index);
      if (i === index) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    byId('prev').disabled = index === 0;
    byId('next').textContent = index === slides.length - 1 ? 'Volver a ver ↻' : 'Siguiente →';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      content.getAnimations().forEach(animation => animation.cancel());
      content.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 330, easing: 'ease-out' });
    }
    if (focus) story.focus({ preventScroll: true });
  }

  function go(to) {
    index = to;
    render(true);
  }

  function changeYear() {
    slides = buildSlides(window.HevyWrapped.summarize(sessions, yearSelect.value, cutoff));
    const progress = byId('progress');
    progress.replaceChildren();
    slides.forEach(({ title }, i) => {
      const button = element('button');
      button.type = 'button';
      button.setAttribute('aria-label', title);
      button.addEventListener('click', () => go(i));
      progress.append(button);
    });
    index = 0;
    render();
  }

  function open(data, demo = false) {
    cutoff = demo ? '2025-12-31' : dayFormat.format(new Date());
    sessions = data.filter(s => s.date_day <= cutoff);
    const years = [...new Set(sessions.map(s => s.date_day.slice(0, 4)))].sort().reverse();
    if (!years.length) throw new Error('El CSV no contiene entrenamientos con fechas válidas hasta hoy.');
    yearSelect.replaceChildren(...years.map(year => {
      const option = element('option', year);
      option.value = year;
      return option;
    }));
    byId('source').textContent = demo ? 'Demo · datos ficticios' : 'Tu exportación de Hevy';
    landing.hidden = true;
    experience.hidden = false;
    changeYear();
    story.focus();
  }

  function demoSessions() {
    const rows = ['title,start_time,end_time,exercise_title,set_type,weight_kg,reps'];
    const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    for (let week = 0; week < 52; week++) {
      if ([8, 9, 24, 34, 35, 44].includes(week)) continue;
      for (let offset = 0; offset < 3; offset++) {
        const date = new Date(Date.UTC(2025, 0, 1 + week * 7 + offset));
        if (date.getUTCFullYear() !== 2025) continue;
        const day = date.getUTCDate() + ' ' + months[date.getUTCMonth()] + ' 2025';
        const exercises = [week % 3 || offset < 2 ? 'Bench Press (Barbell)' : 'Squat (Barbell)', 'Lat Pulldown (Cable)'];
        if (offset === 1 && week % 4 !== 0) exercises.push('Leg Press (Machine)');
        exercises.forEach((name, i) => {
          for (let set = 0; set < 3; set++) {
            rows.push('Entrenamiento,"' + day + ', 18:00","' + day + ', 18:55",' + name + ',normal,' + (35 + i * 10 + Math.floor(week / (i + 2))) + ',8');
          }
        });
      }
    }
    return window.HevyCore.parseCsv(rows.join('\n')).sessions;
  }

  byId('import').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const selected = file.files[0];
    if (!selected) return;
    byId('status').textContent = 'Leyendo el CSV…';
    byId('import').disabled = true;
    byId('demo').disabled = true;
    try {
      const data = window.HevyCore.parseCsv(await selected.text());
      open(data.sessions);
      byId('source').textContent += data.skipped_rows ? ' · ' + n(data.skipped_rows) + ' filas omitidas por su fecha' : '';
      byId('status').textContent = '';
    } catch (error) {
      byId('status').textContent = error.message || 'No se pudo leer el CSV.';
    } finally {
      file.value = '';
      byId('import').disabled = false;
      byId('demo').disabled = false;
    }
  });
  byId('demo').addEventListener('click', () => open(demoSessions(), true));
  byId('restart').addEventListener('click', () => {
    sessions = [];
    slides = [];
    experience.hidden = true;
    landing.hidden = false;
    byId('import').focus();
  });
  yearSelect.addEventListener('change', changeYear);
  byId('prev').addEventListener('click', () => go(index - 1));
  byId('next').addEventListener('click', () => go((index + 1) % slides.length));
  story.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' && index > 0) go(index - 1);
    if (event.key === 'ArrowRight' && index < slides.length - 1) go(index + 1);
  });
})();
