(() => {
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };

  function lightSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const ctx = sprite.getContext('2d');
    const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, '#ffffff');
    light.addColorStop(.13, '#fff3f6f5');
    light.addColorStop(.26, '#ffcbdfb2');
    light.addColorStop(.57, '#fc83b13c');
    light.addColorStop(1, '#fc83b100');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 64, 64);
    return sprite;
  }

  window.createGreetingFlight = duration => {
    const wake = .60;
    const canvas = document.createElement('canvas');
    canvas.className = 'greeting-flight';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return {draw(){}, clear(){}, end:duration};
    const sprite = lightSprite();
    let seed = 538617, width = 0, height = 0;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const dust = Array.from({length:132}, (_, i) => ({
      born:(i + random()) * duration / 132,
      drift:(random() - .5) * 56, fall:6 + random() * 36,
      life:.25 + random() * .35, size:1.15 + random() ** 2 * 3.5,
      strength:.38 + random() * .54
    }));
    const head = {x:0,y:0}, tail = {x:0,y:0}, point = {x:0,y:0};

    function draw(age, origin, destination, nextWidth, nextHeight) {
      if (nextWidth !== width || nextHeight !== height) {
        width = nextWidth; height = nextHeight;
        const ratio = Math.min(devicePixelRatio || 1, 1.4, 1650 / Math.max(width, height));
        canvas.width = Math.ceil(width * ratio);
        canvas.height = Math.ceil(height * ratio);
        ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      }
      if (!canvas.isConnected) document.body.append(canvas);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      const dx = destination.x - origin.x, dy = destination.y - origin.y;
      const bend = Math.min(104, Math.max(22, Math.hypot(dx, dy) * .17));
      const descending = dy > Math.abs(dx) * 1.2;
      const firstX = origin.x + dx * .26 + (descending ? bend : 0);
      const firstY = origin.y + dy * .06 - bend;
      const lastX = destination.x - dx * .30 - (descending ? bend * .42 : 0);
      const lastY = destination.y - dy * .22 - bend * .56;

      function sample(seconds, out) {
        const fraction = clamp(seconds / duration);
        const t = fraction + .12 * Math.sin(Math.PI * fraction), v = 1 - t;
        out.x = v ** 3 * origin.x + 3 * v * v * t * firstX + 3 * v * t * t * lastX + t ** 3 * destination.x;
        out.y = v ** 3 * origin.y + 3 * v * v * t * firstY + 3 * v * t * t * lastY + t ** 3 * destination.y;
      }

      for (const grain of dust) {
        const since = age - grain.born;
        if (since < 0 || since >= grain.life) continue;
        sample(grain.born, point);
        const fade = (1 - since / grain.life) ** 1.4;
        const size = grain.size * (1 + since * .7);
        ctx.globalAlpha = grain.strength * fade;
        ctx.drawImage(sprite, point.x + since * grain.drift - size * .5,
          point.y + since * grain.fall - size * .5, size, size);
      }

      const opacity = (1 - smooth((age - duration + .03) / .18)) * smooth(age / .11);
      if (opacity > .005) {
        const after = Math.min(age, duration), before = Math.max(0, age - .37);
        sample(after, head);
        sample(before, tail);
        if (Math.hypot(head.x - tail.x, head.y - tail.y) > 1) {
          const gradient = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
          gradient.addColorStop(0, '#e483ab00');
          gradient.addColorStop(.45, '#ff9ec06b');
          gradient.addColorStop(.84, '#ffdcebd9');
          gradient.addColorStop(1, '#fff9fc');
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y);
          for (let i = 1; i <= 22; i++) {
            sample(before + (after - before) * i / 22, point);
            ctx.lineTo(point.x, point.y);
          }
          ctx.lineJoin = ctx.lineCap = 'round';
          ctx.strokeStyle = gradient;
          ctx.globalAlpha = opacity * .17;
          ctx.lineWidth = 8;
          ctx.stroke();
          ctx.globalAlpha = opacity * .40;
          ctx.lineWidth = 3.1;
          ctx.stroke();
          ctx.globalAlpha = opacity;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        const size = width < 600 ? 28 : 36;
        ctx.globalAlpha = opacity;
        ctx.drawImage(sprite, head.x - size * .5, head.y - size * .5, size, size);
      }
      ctx.globalAlpha = 1;
    }

    function clear() {
      if (!canvas.isConnected) return;
      canvas.remove();
      canvas.width = canvas.height = 1;
      width = height = 0;
    }

    return {draw, clear, end:duration + wake};
  };
})();
