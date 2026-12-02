(function () {
  const width = 1080;
  const height = 1920;
  const accent = '#e9ff60';
  const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

  function fitText(ctx, text, x, y, maxWidth, size, color, weight = 900) {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
    ctx.fillText(text, x, y, maxWidth);
  }

  function poster(stats, demo) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const ink = '#130e23';
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, 0, width, 1050);
    gradient.addColorStop(0, '#fccbff');
    gradient.addColorStop(.52, '#bc97ff');
    gradient.addColorStop(1, '#885fff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, 712);
    ctx.save();
    ctx.strokeStyle = '#21144b45';
    ctx.lineWidth = 34;
    for (let ring = 0; ring < 6; ring++) {
      ctx.beginPath();
      ctx.ellipse(995, 510, 160 + ring * 75, 96 + ring * 50, -.53, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(820, 516);
    ctx.lineTo(950, 541);
    ctx.lineTo(973, 664);
    ctx.lineTo(850, 642);
    ctx.lineTo(824, 700);
    ctx.lineTo(805, 634);
    ctx.lineTo(743, 610);
    ctx.lineTo(805, 590);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(90, 664, 550, 7);

    fitText(ctx, demo ? 'HEVY WRAPPED / DEMO' : 'HEVY WRAPPED', 88, 247, 880, 39, ink);
    fitText(ctx, stats.year, 82, 525, 900, 289, ink);
    fitText(ctx, 'MI AÑO EN SERIES', 94, 625, 880, 64, ink);

    fitText(ctx, 'MI PERSONALIDAD', 92, 805, 880, 32, '#d8c8f1');
    fitText(ctx, stats.personality[0], 88, 905, 904, 86, accent);
    const tiles = [[number.format(stats.workouts), 'ENTRENAMIENTOS'], [number.format(stats.sets), 'SERIES DE TRABAJO'], [number.format(stats.streak), 'SEMANAS DE RACHA']];
    tiles.forEach(([value, name], i) => {
      const x = 89 + i * 311;
      ctx.fillStyle = '#302348';
      ctx.beginPath();
      ctx.roundRect(x, 961, 281, 155, 28);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(x + 24, 979, 43, 5);
      fitText(ctx, value, x + 24, 1054, 234, 63, '#fff8ee');
      fitText(ctx, name, x + 24, 1093, 234, 25, '#d8c8f1');
    });
    fitText(ctx, stats.ranked.length ? 'MIS ' + stats.ranked.length + ' EJERCICIOS MÁS HECHOS' : 'MIS EJERCICIOS MÁS HECHOS', 92, 1203, 900, 34, accent);
    if (!stats.ranked.length) fitText(ctx, 'Sin series de trabajo registradas', 92, 1272, 900, 37, '#fff8ee');
    stats.ranked.forEach(({ title, sessions }, i) => {
      const y = 1275 + i * 87;
      ctx.fillStyle = '#58476d';
      ctx.fillRect(92, y + 23, 896, 2);
      fitText(ctx, String(i + 1).padStart(2, '0'), 92, y, 80, 36, accent);
      fitText(ctx, title, 182, y, 640, 42, '#fff8ee');
      fitText(ctx, number.format(sessions), 855, y, 131, 39, '#d8c8f1');
    });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Tarjeta de ' + stats.year + ' · ' + stats.personality[0] + ' · ' + stats.workouts + ' entrenamientos · ' + stats.sets + ' series · ' + stats.streak + ' semanas de racha' + (stats.ranked.length ? ' · Ejercicios: ' + stats.ranked.map(({ title, sessions }) => title + ', ' + sessions + ' sesiones').join('; ') : ''));
    return canvas;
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

  window.WrappedShare = { poster, encode, pdf, download };
})();
