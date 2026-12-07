(() => {
  window.createSnowflakeVisit = (dialog, syncSky) => {
    const scene = dialog.querySelector('.snowflake-landscape');
    const greetingPanel = dialog.querySelector('.snowflake-greeting');
    const blessing = dialog.querySelector('.snowflake-blessing');
    const returnButton = dialog.querySelector('.snowflake-return');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const writing = window.createFrostWriting(dialog, schedule);
    const lake = window.createIceLake(dialog,scene,schedule);
    let renderer = null, greeting = null, frame = 0, started = 0, previous = -Infinity, paused = null;
    let yaw = 0, pitch = 0, manual = false, gesture = null, lastReveal = -1;
    const clampPitch = value => Math.max(-.50, Math.min(.42, value));

    function fit() {
      if (!dialog.open) return;
      const width = dialog.clientWidth, height = dialog.clientHeight;
      if (!width || !height) return;
      const origin = dialog.getBoundingClientRect();
      lake.resize(width,height);
      renderer.resize(width, height, blessing.getBoundingClientRect().top - origin.top, lake.waterline);
      writing.resize(width, height);
      greeting.resize();
      const title = greeting.getTitleGrains();
      const {left,top} = greetingPanel.getBoundingClientRect();
      renderer.setGreeting(title, left - origin.left, top - origin.top);
      greetingPanel.toggleAttribute('data-morph', title.length > 0);
      previous = -Infinity;
      schedule();
    }

    function schedule() {
      if (!frame && dialog.open && !document.hidden) frame = requestAnimationFrame(draw);
    }

    function paint(age, reduced) {
      renderer.draw(age, yaw, pitch, reduced);
      lake.draw(age,reduced,renderer.lakeAmount);
      if (writing.draw(reduced, renderer.flowerCenter)) {
        renderer.receiveBlessing(age);
        schedule();
      }
      greetingPanel.toggleAttribute('data-writing', !reduced && age >= renderer.greetingStart && age < renderer.greetingEnd);
      dialog.toggleAttribute('data-flower', reduced || age >= renderer.budReady);
      dialog.toggleAttribute('data-awake', renderer.awake);
      const progress = reduced && renderer.awake ? 1 : Math.max(0, Math.min(1, (age - renderer.bloomEnd) / 1.35));
      if (progress !== lastReveal) {
        lastReveal = progress;
        blessing.toggleAttribute('data-revealed', progress > 0);
        blessing.style.setProperty('--reveal', progress * progress * (3 - 2 * progress));
      }
    }

    function draw(now) {
      frame = 0;
      if (!dialog.open || document.hidden) return;
      const reduced = motion.matches;
      if (now - previous >= 32 || reduced) {
        const age = reduced ? 0 : Math.max(0, (now - started) / 1000);
        if (!manual) {
          yaw = age * .18;
          pitch = Math.sin(age * .28) * .07;
        }
        paint(age, reduced);
        previous = now;
      }
      if (!reduced || writing.active || lake.active) schedule();
    }

    function syncVisibility() {
      if (!dialog.open) return;
      const now = performance.now();
      if (document.hidden) {
        if (paused === null) paused = now;
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }
      if (paused !== null) {
        started += now - paused;
        paused = null;
      }
      schedule();
    }

    function open() {
      if (dialog.open || typeof dialog.showModal !== 'function') return;
      renderer ??= window.createSnowflakeBloom(scene, schedule);
      if (!renderer) return;
      greeting ??= window.createTreeGreeting(greetingPanel, fit);
      yaw = 0;
      pitch = 0;
      manual = false;
      started = performance.now();
      renderer.resetBlessing();
      lake.reset();
      dialog.showModal();
      lastReveal = -1;
      document.body.dataset.snowflakeWorld = '';
      fit();
      paint(0, motion.matches);
      syncSky();
    }

    function endDrag() {
      if (!gesture) return;
      const {pointer} = gesture;
      gesture = null;
      delete dialog.dataset.dragging;
      if (scene.hasPointerCapture(pointer)) scene.releasePointerCapture(pointer);
    }

    scene.addEventListener('pointerdown', event => {
      if (!renderer?.awake || gesture || !event.isPrimary || event.button !== 0) return;
      gesture = {pointer:event.pointerId,x:event.clientX,y:event.clientY};
      manual = true;
      dialog.dataset.dragging = '';
      if (event.isTrusted) scene.setPointerCapture(event.pointerId);
    });
    scene.addEventListener('pointermove', event => {
      if (gesture?.pointer !== event.pointerId) return;
      const turnWidth = Math.max(300, Math.min(860, dialog.clientWidth));
      yaw += (event.clientX - gesture.x) * Math.PI * 2 / turnWidth;
      pitch = clampPitch(pitch + (event.clientY - gesture.y) * .0048);
      gesture.x = event.clientX;
      gesture.y = event.clientY;
      schedule();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      scene.addEventListener(type, event => {
        if (gesture?.pointer === event.pointerId) endDrag();
      });
    }
    dialog.addEventListener('keydown', event => {
      if (writing.editing || !renderer?.awake) return;
      switch (event.key) {
        case 'ArrowLeft': yaw -= .19; break;
        case 'ArrowRight': yaw += .19; break;
        case 'ArrowUp': pitch = clampPitch(pitch - .10); break;
        case 'ArrowDown': pitch = clampPitch(pitch + .10); break;
        case 'Home': yaw = pitch = 0; break;
        default: return;
      }
      event.preventDefault();
      manual = true;
      schedule();
    });
    returnButton.addEventListener('click', () => dialog.close());
    // A touch drag can suppress the following tap's synthesized click.
    returnButton.addEventListener('touchend', event => {
      if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1) return;
      const {clientX, clientY} = event.changedTouches[0];
      const {left, right, top, bottom} = returnButton.getBoundingClientRect();
      if (clientX < left || clientX > right || clientY < top || clientY > bottom) return;
      event.preventDefault();
      dialog.close();
    }, {passive:false});
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      writing.reset();
      lake.reset();
      endDrag();
      cancelAnimationFrame(frame);
      frame = 0;
      paused = null;
      delete document.body.dataset.snowflakeWorld;
      syncSky();
    });
    new ResizeObserver(fit).observe(dialog);
    motion.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', syncVisibility);

    return {open, get active() { return dialog.open; }};
  };
})();
