// Wing and hinge rendering adapted from Gravity Heart by yanami-sec (MIT).
(() => {
  const TAU = Math.PI * 2;
  const edge = 192;
  const cell = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = edge;
    return canvas;
  };
  const clamp = value => Math.max(0, Math.min(1, value));

  function frostWing(source) {
    const ink = cell();
    const ctx = ink.getContext('2d');
    const {data} = source.getContext('2d').getImageData(0, 0, edge, edge);
    const membrane = ctx.createImageData(edge, edge);
    const luminance = (x,y) => {
      const i = (y * edge + x) * 4;
      return (data[i] * .2126 + data[i+1] * .7152 + data[i+2] * .0722) / 255;
    };
    const alpha = (x,y) => data[(y * edge + x) * 4 + 3] / 255;
    for (let y = 2; y < edge-2; y++) {
      for (let x = 2; x < edge-2; x++) {
        const a = alpha(x,y);
        if (a < .02) continue;
        const i = (y * edge + x) * 4;
        const shine = clamp(luminance(x,y) * 1.75);
        const edgeLight = a - Math.min(a,alpha(x-2,y),alpha(x+2,y),alpha(x,y-2),alpha(x,y+2));
        const neighbors = (luminance(x-2,y) + luminance(x+2,y) + luminance(x,y-2) + luminance(x,y+2)) / 4;
        const vein = clamp((neighbors - luminance(x,y)) * 4);
        const light = clamp(edgeLight + vein * .65);
        membrane.data[i] = 172 + 66 * light;
        membrane.data[i+1] = 224 + 19 * light;
        membrane.data[i+2] = 255;
        membrane.data[i+3] = 255 * clamp(a * (.09 + shine * .19 + vein * .31) + edgeLight * .63);
      }
    }
    ctx.putImageData(membrane,0,0);
    ctx.fillStyle = '#e2faff';
    for (let y = 19; y < 174; y += 3) {
      for (let x = 7; x < 185; x += 3) {
        const seed = (Math.imul(x + 71,39107) ^ Math.imul(y + 27,588347)) >>> 0;
        const grain = (seed % 109) / 109;
        if (grain > .48 || alpha(x,y) < .60 || luminance(x,y) < .10) continue;
        const size = grain < .075 ? 2.05 : 1.15;
        ctx.globalAlpha = grain < .075 ? .92 : .56;
        ctx.fillRect(x - size / 2,y - size / 2,size,size);
      }
    }
    return ink;
  }

  function wingFrames(image) {
    const source = cell();
    const src = source.getContext('2d',{willReadFrequently:true});
    src.imageSmoothingQuality = 'high';
    src.drawImage(image,0,0,edge,edge);
    const wing = frostWing(source);
    const anatomy = cell();
    const body = anatomy.getContext('2d');
    // Only the wings fold. The body and antennae stay on the same axis.
    body.beginPath();
    body.moveTo(62,22); body.lineTo(130,22); body.lineTo(103,79);
    body.lineTo(101,110); body.lineTo(98,138); body.lineTo(95,150);
    body.lineTo(91,139); body.lineTo(88,109); body.lineTo(88,80); body.closePath();
    body.clip();
    body.drawImage(source,0,0);
    body.globalCompositeOperation = 'source-in';
    body.fillStyle = '#dff7ffe0';
    body.fillRect(0,0,edge,edge);
    return Array.from({length:24}, (_, index) => {
      const phase = index * TAU / 24;
      const frame = cell();
      const ctx = frame.getContext('2d');
      for (const side of [-1,1]) {
        const wingPhase = phase + side * .075 * Math.sin(phase);
        const spread = .14 + .86 * (.5 + .5 * Math.cos(wingPhase));
        ctx.save();
        ctx.translate(95,94);
        ctx.transform(spread,side * .105 * Math.sin(wingPhase),0,.97 + .03 * spread,0,0);
        ctx.beginPath();
        ctx.moveTo(0,-3); ctx.lineTo(side * 39,-52); ctx.lineTo(side * 82,-81);
        ctx.lineTo(side * 100,-85); ctx.lineTo(side * 100,88); ctx.lineTo(0,88);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(wing,-95,-94);
        ctx.restore();
      }
      ctx.drawImage(anatomy,0,0);
      return frame;
    });
  }

  window.createIceButterflies = (ctx, project, screen, glow, mist, onReady) => {
    const texture = document.getElementById('ice-butterfly-texture');
    let frames = [];
    if (texture) {
      const image = new Image();
      image.onload = () => {
        frames = wingFrames(image);
        onReady?.();
      };
      image.src = texture.textContent.trim();
    }

    const flock = [
      {phase:.16, speed:.51, radius:1.22, height:.52, size:1, delay:0},
      {phase:1.73, speed:.43, radius:1.08, height:.31, size:.77, delay:.27},
      {phase:3.40, speed:.48, radius:1.24, height:.53, size:.88, delay:.52},
      {phase:4.91, speed:.46, radius:1.12, height:.24, size:.71, delay:.79},
      {phase:5.87, speed:.41, radius:1.32, height:.34, size:.80, delay:1.08}
    ];

    function flight(butterfly, time, radiusLimit) {
      const {phase, speed} = butterfly;
      const angle = phase + time * speed + .19 * Math.sin(time * .69 + phase);
      const radius = Math.min(radiusLimit, butterfly.radius) *
        (.91 + .09 * Math.sin(time * .61 + phase));
      const lift = butterfly.height + .19 * Math.sin(time * .98 + phase) + .08 * Math.sin(time * 2.22 + phase);
      project(Math.cos(angle) * radius,lift,Math.sin(angle) * radius);
    }

    function drawButterfly(butterfly, time, scale, radiusLimit, front, reduced) {
      if (time < 0 && !reduced) return;
      const visibility = reduced ? 1 : clamp(time);
      const clock = reduced ? .85 : time;
      flight(butterfly, clock, radiusLimit);
      const {x,y,distance,magnification} = screen;
      if ((distance >= 0) !== front) return;
      const size = Math.max(42,Math.min(91,scale * .32)) * magnification * butterfly.size;
      const strength = visibility * (front ? 1 : .88);
      if (!reduced) {
        for (let i = 8; i > 0; i--) {
          const age = i * .135;
          if (clock < age) continue;
          flight(butterfly, clock - age, radiusLimit);
          const w = size * (.35 + age * .91);
          const h = w * .40;
          ctx.globalAlpha = strength * (1 - age / 1.15) * .58;
          ctx.drawImage(mist,screen.x - w / 2,screen.y - h / 2,w,h);
          const fleck = 3.2 + Math.sin(i * 2.4) * 1.1;
          ctx.drawImage(glow,screen.x - fleck / 2 + Math.sin(age * 17) * 5,screen.y - fleck / 2 + 4 * age,fleck,fleck);
        }
      }
      flight(butterfly, clock + .045, radiusLimit);
      const course = Math.atan2(screen.x - x, y - screen.y);
      const bank = Math.sin(clock * 1.17 + butterfly.phase) * .22;
      const flutter = clock * ((3.3 + butterfly.speed) * TAU) + butterfly.phase;
      const glide = clamp((Math.sin(clock * 1.47 + butterfly.phase) - .72) / .28);
      const bend = Math.atan2(Math.sin(flutter),Math.cos(flutter)) * (1 - glide * .90);
      const index = Math.round(bend / TAU * frames.length);
      const frame = reduced ? 2 : (index + frames.length) % frames.length;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(course + bank);
      ctx.globalAlpha = strength * .39;
      ctx.drawImage(glow,-size * .58,-size * .58,size * 1.16,size * 1.16);
      ctx.globalAlpha = strength;
      ctx.drawImage(frames[frame],-size / 2,-size / 2,size,size);
      ctx.restore();
    }

    return (time, scale, width, front, reduced) => {
      if (!frames.length || time < 0) return;
      const count = width < 500 ? 4 : flock.length;
      const radiusLimit = Math.max(.55,(width * .5 - 28) / (scale * 1.18));
      for (let i = 0; i < count; i++) {
        const butterfly = flock[i];
        drawButterfly(butterfly, time - butterfly.delay, scale, radiusLimit, front, reduced);
      }
    };
  };
})();
