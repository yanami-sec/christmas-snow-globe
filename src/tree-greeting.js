(() => {
  const writingDuration = 2.6;
  const blessingDelay = .12;
  const blessingDuration = .65;
  const clamp = x => Math.max(0, Math.min(1, x));

  function noise(n) {
    const bits = Math.imul(n + 137, 0x9e3779b1);
    return (Math.imul(bits ^ (bits >>> 15), 2246822519) >>> 0) / 4294967296;
  }

  function glow() {
    const image = document.createElement('canvas');
    image.width = image.height = 48;
    const ctx = image.getContext('2d');
    const tint = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    tint.addColorStop(0, '#fff9fb');
    tint.addColorStop(.15, '#ffe0eddf');
    tint.addColorStop(.34, '#ffa2cb6c');
    tint.addColorStop(.75, '#ed66951c');
    tint.addColorStop(1, '#ed669500');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 48, 48);
    return image;
  }

  function writingTrace(grains) {
    const start = grains.reduce((a, b) => !a || b.x < a.x ? b : a, null);
    if (!start) return [];
    const endX = grains.reduce((x, p) => Math.max(x, p.x), start.x);
    const width = Math.max(1, endX - start.x);
    const step = 4;
    const columns = Array.from({length:Math.floor(width / step) + 1}, () => []);
    for (const p of grains) columns[Math.floor((p.x - start.x) / step)].push(p);

    const trace = [{x:start.x, y:start.y, at:0}];
    let previous = start;
    for (let i = 0; i < columns.length; i++) {
      const column = columns[i];
      if (column.length === 0) continue;
      const center = start.x + (i + .5) * step;
      // Follow nearby ink at the frontier so the tip lifts over spaces and follows the curls.
      const cost = p => Math.abs(p.y - previous.y) + Math.abs(p.x - center) * .65 - p.strength;
      const next = column.reduce((a, b) => cost(a) < cost(b) ? a : b);
      trace.push({x:next.x, y:next.y, at:Math.min(1, i * step / width + step / width)});
      for (const p of column) {
        const strokeDistance = Math.abs(p.y - next.y);
        p.at = clamp(((p.x - start.x) + Math.min(19, strokeDistance) * .42) / (width + 8));
      }
      previous = next;
    }
    return trace;
  }

  window.createTreeGreeting = (section, onReady) => {
    const canvas = section.querySelector('.greeting-particles');
    const ctx = canvas.getContext('2d');
    if (!ctx) return {draw(){}, resize(){}, getWritingStart(){return null;}, getTitleGrains(){return [];}, writingDuration};
    section.dataset.particles = '';
    const ink = document.createElement('canvas');
    const inkCtx = ink.getContext('2d', {willReadFrequently:true});
    const titleLayer = document.createElement('canvas');
    const titleCtx = titleLayer.getContext('2d');
    const blessingLayer = document.createElement('canvas');
    const blessingCtx = blessingLayer.getContext('2d');
    const sprite = glow();
    const title = section.querySelector('.greeting-title').textContent;
    const blessing = section.querySelector('p')?.textContent ?? '';
    let width = 0, height = 0, ratio = 1, fontReady = false, stillPainted = false;
    let titleGrains = [], titleGlints = [], blessingGlints = [], trace = [];
    let cursor = 0;

    function rasterize() {
      // Sample a high-resolution mask so even the thinnest calligraphic strokes keep their shape.
      const quality = 2;
      const formWidth = Math.min(740, width), formHeight = Math.min(250, height);
      const offsetX = (width - formWidth) * .5, offsetY = (height - formHeight) * .49;
      ink.width = Math.ceil(formWidth * quality);
      ink.height = Math.ceil(formHeight * quality);
      inkCtx.setTransform(quality, 0, 0, quality, 0, 0);
      const titleFont = size => size + 'px "Great Vibes", "Segoe Script", cursive';
      let size = Math.min(144, formWidth * .25, formHeight * .61);
      inkCtx.font = titleFont(size);
      const maxTitle = formWidth * .89;
      const before = inkCtx.measureText(title);
      size *= Math.min(1, maxTitle / (before.actualBoundingBoxLeft + before.actualBoundingBoxRight));
      inkCtx.font = titleFont(size);
      const heading = inkCtx.measureText(title);
      const headingHeight = heading.actualBoundingBoxAscent + heading.actualBoundingBoxDescent;
      inkCtx.fillStyle = '#fff';
      const subSize = Math.min(22, Math.max(14, formWidth * .040));
      inkCtx.font = 'italic ' + subSize + 'px Georgia, serif';
      const subtitle = inkCtx.measureText(blessing);
      const gap = blessing ? Math.max(14, size * .19) : 0;
      const y = (formHeight - headingHeight - gap - subtitle.actualBoundingBoxAscent - subtitle.actualBoundingBoxDescent) * .5;
      const subY = y + headingHeight + gap;
      if (blessing) inkCtx.fillText(blessing, (formWidth - subtitle.width) / 2, subY + subtitle.actualBoundingBoxAscent);
      inkCtx.font = titleFont(size);
      const x = (formWidth - heading.actualBoundingBoxRight + heading.actualBoundingBoxLeft) * .5;
      inkCtx.fillText(title, x, y + heading.actualBoundingBoxAscent);
      const {data} = inkCtx.getImageData(0, 0, ink.width, ink.height);
      const headingGrains = [], subtitleGrains = [];
      const cell = width < 440 ? 3 : 4;
      for (let row = 0; row < ink.height; row += cell) {
        for (let column = 0; column < ink.width; column += cell) {
          const seed = row * 1313 + column;
          let px = column + Math.floor(noise(seed) * cell);
          let py = row + Math.floor(noise(seed + 83) * cell);
          let coverage = data[(py * ink.width + px) * 4 + 3] || 0;
          if (px >= ink.width || py >= ink.height || coverage < 75) {
            coverage = 0;
            for (let yy = row; yy < Math.min(row + cell, ink.height); yy++) {
              for (let xx = column; xx < Math.min(column + cell, ink.width); xx++) {
                const a = data[(yy * ink.width + xx) * 4 + 3];
                if (a > coverage) { coverage = a; px = xx; py = yy; }
              }
            }
          }
          if (coverage < 54) continue;
          const grain = noise(seed + 51);
          const subtitlePoint = blessing && py >= subY * quality - 1;
          (subtitlePoint ? subtitleGrains : headingGrains).push({
            x:offsetX + px / quality, y:offsetY + py / quality,
            size:(.72 + .79 * grain) * Math.max(.80, coverage / 255) * (subtitlePoint ? 1.07 : 1),
            strength:(.54 + grain * .45) * (subtitlePoint ? .95 : 1),
            phase:noise(seed + 12) * Math.PI * 2, bright:grain > .72
          });
        }
      }
      return {headingGrains, subtitleGrains};
    }

    function paintGrain(layer, p) {
      if (p.bright) {
        layer.globalAlpha = p.strength * .45;
        const halo = p.size * 4.4;
        layer.drawImage(sprite, p.x - halo * .5, p.y - halo * .5, halo, halo);
      }
      layer.globalAlpha = p.strength;
      layer.fillStyle = p.bright ? '#fff4fa' : '#ffbadb';
      layer.fillRect(p.x - p.size * .5, p.y - p.size * .5, p.size, p.size);
    }

    function resize() {
      if (!fontReady) return;
      const nextWidth = section.clientWidth, nextHeight = section.clientHeight;
      const nextRatio = Math.min(devicePixelRatio || 1, 1.6);
      if (!nextWidth || !nextHeight || (width === nextWidth && height === nextHeight && ratio === nextRatio)) return;
      width = nextWidth; height = nextHeight; ratio = nextRatio;
      for (const layer of [ctx, titleCtx, blessingCtx]) {
        layer.canvas.width = Math.round(width * ratio);
        layer.canvas.height = Math.round(height * ratio);
        layer.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      const {headingGrains, subtitleGrains} = rasterize();
      trace = writingTrace(headingGrains);
      titleGlints = headingGrains.filter((p, i) => p.bright && i % 5 === 0);
      blessingGlints = subtitleGrains.filter((p, i) => p.bright && i % 5 === 0);
      titleGrains = headingGrains.sort((a, b) => a.at - b.at);
      for (const p of subtitleGrains) paintGrain(blessingCtx, p);
      cursor = 0;
      stillPainted = false;
    }

    function glimmer(glints, time, progress, strength) {
      for (const p of glints) {
        if (p.at > progress) continue;
        const flash = (.5 + .5 * Math.sin(time * 1.7 + p.phase)) ** 6;
        const size = 2.8 + flash * 5.0;
        ctx.globalAlpha = (.15 + flash * .49) * strength;
        ctx.drawImage(sprite, p.x - size * .5, p.y - size * .5, size, size);
      }
    }

    function penAt(progress) {
      const index = trace.findIndex(p => p.at >= progress);
      if (index < 1) return index === 0 ? trace[0] : null;
      const a = trace[index - 1], b = trace[index];
      const t = (progress - a.at) / (b.at - a.at);
      const dx = b.x - a.x, dy = b.y - a.y;
      const lifted = dx > 10 || Math.abs(dy) > 15;
      return {x:a.x + dx * t, y:a.y + dy * t, dim:lifted ? Math.abs(2 * t - 1) : 1};
    }

    function drawPen(progress) {
      for (let i = 8; i >= 0; i--) {
        const location = penAt(progress - i * .0032);
        if (progress < i * .0032 || !location) continue;
        const fade = 1 - i / 9;
        const size = 7 + fade * 20;
        const settle = clamp((1 - progress) / .075);
        ctx.globalAlpha = (.18 + .77 * fade) * settle * (location.dim ?? 1);
        ctx.drawImage(sprite, location.x - size * .5, location.y - size * .5, size, size);
      }
    }

    function flashLastStroke(age) {
      const point = trace.at(-1);
      if (!point || age < 0 || age > .40) return;
      const pulse = Math.sin(Math.PI * age / .40);
      const size = 18 + pulse * 28;
      ctx.globalAlpha = pulse * .90;
      ctx.drawImage(sprite, point.x - size * .5, point.y - size * .5, size, size);
    }

    function draw(time, reduced, writingAge = -Infinity) {
      if (!width || (reduced && stillPainted)) return;
      stillPainted = reduced;
      ctx.clearRect(0, 0, width, height);
      let progress = reduced ? 1 : clamp(writingAge / writingDuration);
      if (!reduced && writingAge < 0) progress = -1;
      if (cursor > 0 && titleGrains[cursor - 1].at > progress) {
        titleCtx.clearRect(0, 0, width, height);
        cursor = 0;
      }
      while (cursor < titleGrains.length && titleGrains[cursor].at <= progress) {
        paintGrain(titleCtx, titleGrains[cursor++]);
      }
      if (progress < 0) return;
      ctx.globalAlpha = 1;
      ctx.drawImage(titleLayer, 0, 0, width, height);
      const blessingProgress = reduced ? 1 : clamp((writingAge - writingDuration - blessingDelay) / blessingDuration);
      const blessingAlpha = blessingProgress ** 2 * (3 - 2 * blessingProgress);
      if (blessingAlpha > 0) {
        ctx.globalAlpha = blessingAlpha;
        ctx.drawImage(blessingLayer, 0, 0, width, height);
      }
      ctx.globalCompositeOperation = 'lighter';
      glimmer(titleGlints, time, progress, 1);
      if (blessingAlpha > 0) glimmer(blessingGlints, time, 1, blessingAlpha);
      if (!reduced && progress < 1) drawPen(progress);
      if (!reduced && progress === 1) flashLastStroke(writingAge - writingDuration);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    function start() {
      fontReady = true;
      resize();
      onReady();
    }
    document.fonts.load('72px "Great Vibes"', title).then(start, start);
    return {resize, draw, getWritingStart:() => trace[0] ?? null, getTitleGrains:() => titleGrains, writingDuration};
  };
})();
