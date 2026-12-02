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
    ctx.fillRect(0, 0, width, 880);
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
    ctx.moveTo(820, 630);
    ctx.lineTo(950, 655);
    ctx.lineTo(973, 778);
    ctx.lineTo(850, 756);
    ctx.lineTo(824, 814);
    ctx.lineTo(805, 748);
    ctx.lineTo(743, 724);
    ctx.lineTo(805, 704);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(90, 746, 550, 7);

    fitText(ctx, demo ? 'HEVY WRAPPED / DEMO' : 'HEVY WRAPPED', 88, 247, 880, 39, ink);
    fitText(ctx, stats.year, 82, 570, 900, 289, ink);
    fitText(ctx, 'MI AÑO EN SERIES', 94, 695, 880, 64, ink);

    fitText(ctx, 'MI PERSONALIDAD', 92, 994, 880, 32, '#d8c8f1');
    fitText(ctx, stats.personality[0], 88, 1100, 904, 86, accent);
    const tiles = [[number.format(stats.workouts), 'ENTRENAMIENTOS'], [number.format(stats.sets), 'SERIES DE TRABAJO'], [number.format(stats.streak), 'SEMANAS DE RACHA']];
    tiles.forEach(([value, name], i) => {
      const x = 89 + i * 311;
      ctx.fillStyle = '#302348';
      ctx.beginPath();
      ctx.roundRect(x, 1182, 281, 236, 28);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.fillRect(x + 24, 1216, 43, 5);
      fitText(ctx, value, x + 24, 1297, 234, 73, '#fff8ee');
      fitText(ctx, name, x + 24, 1369, 234, 25, '#d8c8f1');
    });
    const highlight = stats.improvement;
    if (highlight) {
      fitText(ctx, 'MI MAYOR PROGRESO  /  +' + number.format(highlight.percent) + ' %', 92, 1520, 900, 34, accent);
      fitText(ctx, highlight.title, 92, 1586, 880, 47, '#fff8ee');
    } else if (stats.ranked.length) {
      fitText(ctx, 'MI EJERCICIO MÁS REPETIDO', 92, 1520, 900, 34, accent);
      fitText(ctx, stats.ranked[0].title, 92, 1586, 880, 47, '#fff8ee');
    }
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Tarjeta de ' + stats.year + ' · ' + stats.personality[0] + ' · ' + stats.workouts + ' entrenamientos · ' + stats.sets + ' series · ' + stats.streak + ' semanas de racha');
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
