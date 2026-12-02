(function () {
  const width = 1080;
  const height = 1920;
  const firstRankY = 1275;
  const rankStride = 87;
  const ink = '#0a1610';
  const accent = '#defe80';
  const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

  function fitText(ctx, text, x, y, maxWidth, size, color, weight = 800, family = 'system-ui, sans-serif') {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px ' + family;
    ctx.fillText(text, x, y, maxWidth);
  }

  function poster(stats, demo) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const white = '#f3f8e9';
    const soft = '#b7c8b9';
    const display = '"Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, 0, width, 750);
    gradient.addColorStop(0, '#d7fe88');
    gradient.addColorStop(.55, '#b8e271');
    gradient.addColorStop(1, '#82af68');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, 735);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, 735);
    ctx.clip();
    ctx.strokeStyle = '#22462a35';
    ctx.lineWidth = 6;
    for (let ring = 0; ring < 8; ring++) {
      ctx.beginPath();
      ctx.ellipse(975, 340, 92 + ring * 52, 180 + ring * 47, -.58, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#213a2c';
    ctx.lineWidth = 2;
    ctx.strokeRect(54, 166, 972, 509);
    fitText(ctx, demo ? 'HEVY WRAPPED / DEMO' : 'HEVY WRAPPED', 88, 247, 880, 34, ink);
    fitText(ctx, stats.year, 82, 551, 900, 326, ink, 800, display);
    fitText(ctx, 'MI AÑO EN SERIES', 94, 634, 880, 57, ink, 800, display);

    fitText(ctx, 'MI PERSONALIDAD', 92, 813, 880, 30, soft);
    fitText(ctx, stats.personality[0].toLocaleUpperCase('es'), 88, 913, 904, 91, accent, 800, display);
    const tiles = [[number.format(stats.workouts), 'ENTRENAMIENTOS'], [number.format(stats.sets), 'SERIES DE TRABAJO'], [number.format(stats.streak), 'SEMANAS DE RACHA']];
    tiles.forEach(([value, name], i) => {
      const x = 89 + i * 311;
      ctx.fillStyle = '#17291e';
      ctx.beginPath();
      ctx.roundRect(x, 958, 281, 155, 16);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(x + 24, 978, 40, 4);
      fitText(ctx, value, x + 24, 1054, 234, 73, white, 800, display);
      fitText(ctx, name, x + 24, 1093, 234, 23, soft);
    });
    fitText(ctx, stats.ranked.length ? 'MIS ' + stats.ranked.length + ' EJERCICIOS MÁS HECHOS' : 'MIS EJERCICIOS MÁS HECHOS', 92, 1203, 900, 34, accent);
    if (!stats.ranked.length) fitText(ctx, 'Sin series de trabajo registradas', 92, 1272, 900, 37, white);
    stats.ranked.forEach(({ title, sessions }, i) => {
      const y = firstRankY + i * rankStride;
      ctx.fillStyle = '#344d3c';
      ctx.fillRect(92, y + 23, 896, 2);
      fitText(ctx, String(i + 1).padStart(2, '0'), 92, y, 80, 36, accent);
      fitText(ctx, title, 182, y, 640, 42, white);
      fitText(ctx, number.format(sessions), 855, y, 131, 39, soft);
    });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Tarjeta de ' + stats.year + ' · ' + stats.personality[0] + ' · ' + stats.workouts + ' entrenamientos · ' + stats.sets + ' series · ' + stats.streak + ' semanas de racha' + (stats.ranked.length ? ' · Ejercicios: ' + stats.ranked.map(({ title, sessions }) => title + ', ' + sessions + ' sesiones').join('; ') : ''));
    return canvas;
  }

  // Mask ranking rows in the preview only. Downloads use the complete original canvas.
  function preview(canvas, count) {
    const wrapper = document.createElement('div');
    wrapper.className = 'poster-preview';
    wrapper.append(canvas);
    for (let i = 0; i < count; i++) {
      const cover = document.createElement('span');
      cover.className = 'poster-rank-cover';
      cover.setAttribute('aria-hidden', 'true');
      cover.style.top = (firstRankY + i * rankStride - 47) / height * 100 + '%';
      cover.style.height = rankStride / height * 100 + '%';
      cover.style.background = ink;
      cover.style.animationDelay = 180 + (count - 1 - i) * 460 + 'ms';
      wrapper.append(cover);
    }
    return wrapper;
  }

  function encode(canvas, type) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('No se pudo generar el archivo.')), type, .94);
    });
  }

  async function pdf(canvas) {
    const jpeg = await encode(canvas, 'image/jpeg');
    const parts = [];
    const offsets = [0];
    let length = 0;
    const encoder = new TextEncoder();
    function append(value) {
      const part = typeof value === 'string' ? encoder.encode(value) : value;
      parts.push(part);
      length += part.byteLength ?? part.size;
    }
    function object(header, stream) {
      offsets.push(length);
      append((offsets.length - 1) + ' 0 obj\n' + header);
      if (stream) {
        append('\nstream\n');
        append(stream);
        append('\nendstream');
      }
      append('\nendobj\n');
    }
    append('%PDF-1.4\n');
    object('<< /Type /Catalog /Pages 2 0 R >>');
    object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    object('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 540 960] /Resources << /XObject << /Poster 4 0 R >> >> /Contents 5 0 R >>');
    object('<< /Type /XObject /Subtype /Image /Width 1080 /Height 1920 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.size + ' >>', jpeg);
    const draw = 'q\n540 0 0 960 0 0 cm\n/Poster Do\nQ';
    object('<< /Length ' + draw.length + ' >>', draw);
    const xref = length;
    append('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
    offsets.slice(1).forEach(offset => append(String(offset).padStart(10, '0') + ' 00000 n \n'));
    append('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  window.WrappedShare = { poster, preview, encode, pdf, download };
})();
