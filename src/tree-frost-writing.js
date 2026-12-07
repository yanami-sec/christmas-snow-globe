(() => {
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => {
    const fraction = clamp(value);
    return fraction * fraction * (3 - 2 * fraction);
  };
  const mix = (from, to, fraction) => from + (to - from) * fraction;
  function random(i) {
    let bits = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
    bits = Math.imul(bits ^ (bits >>> 13), 0xc2b2ae35);
    return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
  }

  function frostFern() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#b5e5ff';
    ctx.shadowColor = '#b8edff';
    ctx.shadowBlur = 3.5;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(32,57);ctx.quadraticCurveTo(30,38,33,7);
    for (const side of [-1,1]) {
      for (let i=0;i<4;i++) {
        const y = 46-i*8, end = 52-i*2;
        ctx.moveTo(32,y);
        ctx.quadraticCurveTo(32+side*(end-32)*.58,y-9,32+side*(end-32),y-14);
        ctx.moveTo(32+side*(end-32)*.54,y-7);
        ctx.lineTo(32+side*(end-32)*.66,y-16);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e5faff';
    for (let i=0;i<27;i++) {
      const x = 17+random(i*7+32)*30, y = 15+random(i*7+13)*38;
      ctx.globalAlpha = .26 + random(i*7+44)*.67;
      const grain = .55 + random(i*7+42)*1.1;
      ctx.fillRect(x,y,grain,grain);
    }
    return canvas;
  }

  window.createFrostWriting = (world, schedule) => {
    const editor = world.querySelector('.frost-writing');
    const scene = world.querySelector('.snowflake-landscape');
    const condensation = window.createGlassCondensation(scene);
    const crystals = frostFern();
    const surface = editor.querySelector('.frost-paper canvas');
    const flight = world.querySelector('.frost-flight');
    const ink = surface.getContext('2d');
    const sky = flight.getContext('2d');
    const fog = document.createElement('canvas');
    const haze = fog.getContext('2d');
    const mask = document.createElement('canvas');
    const wipe = mask.getContext('2d');
    const open = world.querySelector('.frost-open');
    const clear = editor.querySelector('.frost-clear');
    const send = editor.querySelector('.frost-send');
    let strokes = [], pointer = null, current = null, delivery = null;
    let paperW = 0, paperH = 0, width = 0, height = 0, ratio = 1;
    let refreshGlass = false;
    let track = null, dirty = true;
    let rime = [];

    function pathFor(lines, convert) {
      const path = new Path2D();
      for (const line of lines) {
        const [firstX, firstY] = convert(line[0]);
        path.moveTo(firstX, firstY);
        if (line.length === 1) path.lineTo(firstX + .03, firstY);
        for (let i = 1; i < line.length; i++) path.lineTo(...convert(line[i]));
      }
      return path;
    }

    function updateWipe() {
      dirty = false;
      track = strokes.length ? pathFor(strokes, point => [point.x*paperW,point.y*paperH]) : null;
      wipe.clearRect(0,0,paperW,paperH);
      if (!track) return;
      const brush = paperW < 600 ? 22 : 25;
      wipe.lineCap = wipe.lineJoin = 'round';
      for (const [width,opacity] of [[brush+3,.26],[brush-1,.67],[brush-5,.97]]) {
        wipe.lineWidth = width;
        wipe.globalAlpha = opacity;
        wipe.stroke(track);
      }
      wipe.globalAlpha = 1;
    }

    function paintRime(now, reduced) {
      const lip = paperW < 600 ? 10 : 11.5;
      ink.save();
      for (const stroke of rime) {
        const age = (now-stroke.at)/1000;
        for (const bud of stroke.buds) {
          const growth = reduced ? 1 : ease((age-.13-bud.delay)/.68);
          if (!growth) continue;
          const spread = Math.sin(growth*Math.PI);
          const x = bud.x*paperW + Math.cos(bud.angle)*lip;
          const y = bud.y*paperH + Math.sin(bud.angle)*lip;
          const size = bud.size * (.36 + growth*.64);
          ink.save();
          ink.translate(x,y);
          ink.rotate(bud.angle + Math.PI/2 + bud.lean);
          ink.globalAlpha = (.53 + spread*.44)*Math.min(1,growth*2.8);
          ink.drawImage(crystals,-size/2,-size*.87,size,size);
          if (bud.spark && spread>.08) {
            ink.globalAlpha = spread*.84;
            ink.strokeStyle = '#e5faff';
            ink.lineWidth = .7;
            ink.beginPath();
            ink.moveTo(-2.15,-size*.52);ink.lineTo(2.15,-size*.52);
            ink.moveTo(0,-size*.52-2.7);ink.lineTo(0,-size*.52+2.7);
            ink.stroke();
          }
          ink.restore();
        }
      }
      ink.restore();
    }

    function frostStroke(points) {
      const segments = points.slice(1).map((end,i) => {
        const start = points[i];
        const dx = (end.x-start.x)*paperW, dy = (end.y-start.y)*paperH;
        return {start,end,l:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)+Math.PI/2};
      });
      const length = segments.reduce((sum,segment)=>sum+segment.l,0);
      const buds = [];
      const style = rime.length*157;
      const add = (x,y,angle,position,side) => {
        const id = style+buds.length*11;
        buds.push({x,y,angle:angle+(side<0?Math.PI:0),size:9+random(id+15)**.72*15,
          delay:position*.55+random(id+19)*.15,lean:(random(id+40)-.5)*.74,spark:random(id+2)>.63});
      };
      if (length < 4) {
        for (let i=0;i<6;i++) add(points[0].x,points[0].y,i*Math.PI/3,0,1);
      } else {
        const step = Math.max(8,length/120);
        let traveled = 0, next = 0, side = 1;
        for (const {start,end,l,angle} of segments) {
          for (;l && next <= traveled+l;next+=step) {
            const t = (next-traveled)/l;
            add(mix(start.x,end.x,t),mix(start.y,end.y,t),angle,next/length,side);
            side *= -1;
          }
          traveled+=l;
        }
      }
      rime.push({buds,at:performance.now()});
    }

    function repaint(now = performance.now(), advance = false, reduced = false) {
      if (dirty) updateWipe();
      ink.clearRect(0,0,paperW,paperH);
      ink.drawImage(fog,0,0,paperW,paperH);
      condensation.draw(ink,now,advance);
      if (!track) return;
      ink.lineCap = ink.lineJoin = 'round';
      ink.strokeStyle = '#d9f1ff50';
      ink.lineWidth = paperW < 600 ? 28 : 31;
      ink.stroke(track);
      ink.globalCompositeOperation = 'destination-out';
      ink.drawImage(mask,0,0,paperW,paperH);
      ink.globalCompositeOperation = 'source-over';
      paintRime(now,reduced);
    }

    function paintGlass(w,h) {
      haze.clearRect(0,0,w,h);
      // The blur is painted into the fog layer, so a wipe exposes the live scene underneath.
      haze.save();
      haze.filter = 'blur(17px)';
      haze.globalAlpha = .90;
      haze.drawImage(scene,-24,-24,w+48,h+48);
      haze.restore();
      const light = haze.createLinearGradient(0,0,w*.65,h);
      light.addColorStop(0,'#a3bfcb68');
      light.addColorStop(.42,'#809eae4f');
      light.addColorStop(1,'#4d73886e');
      haze.fillStyle = light;
      haze.fillRect(0,0,w,h);
      for (let i = 0; i < 29; i++) {
        const x = random(i*9+10)*w, y = random(i*9+11)*h;
        const radius = (Math.min(w,h) * (.11 + random(i*9+12) * .36));
        const cloud = haze.createRadialGradient(x,y,0,x,y,radius);
        cloud.addColorStop(0,i % 3 === 0 ? '#d5e7ed29' : '#abc9d41d');
        cloud.addColorStop(.43,'#a9c5d313');
        cloud.addColorStop(1,'#a9c5d300');
        haze.fillStyle = cloud;
        haze.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
      const grain = Math.min(6900, Math.round(w*h/175));
      for (let i = 0; i < grain; i++) {
        const x = random(i*3+230)*w, y = random(i*3+231)*h;
        const size = .46 + random(i*3+232)*.80;
        haze.fillStyle = i % 3 === 0 ? '#f3fbff18' : '#18354c15';
        haze.fillRect(x,y,size,size);
      }
    }

    function resizePaper(force = false) {
      if (!editor.open) return;
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h || (!force && w === paperW && h === paperH)) return;
      paperW = w; paperH = h;
      const dpr = Math.min(devicePixelRatio || 1, 1.5, 1920 / Math.max(w,h));
      surface.width = fog.width = mask.width = Math.round(w * dpr);
      surface.height = fog.height = mask.height = Math.round(h * dpr);
      ink.setTransform(dpr,0,0,dpr,0,0);
      haze.setTransform(dpr,0,0,dpr,0,0);
      wipe.setTransform(dpr,0,0,dpr,0,0);
      condensation.resize(w,h);
      dirty = true;
      paintGlass(w,h);
      repaint();
      if (!force) {
        refreshGlass = true;
        schedule();
      }
    }

    function updateActions() {
      clear.disabled = send.disabled = strokes.length === 0;
    }

    function resetPaper() {
      strokes = [];
      rime = [];
      dirty = true;
      pointer = current = null;
      updateActions();
      if (editor.open) repaint();
    }

    function addPoint(event, box) {
      const x = clamp((event.clientX - box.left) / box.width);
      const y = clamp((event.clientY - box.top) / box.height);
      const last = current.at(-1);
      if (!last || Math.hypot((x-last.x)*paperW,(y-last.y)*paperH) >= 1.25) {
        current.push({x,y});
        dirty = true;
      }
    }

    surface.addEventListener('pointerdown', event => {
      if (pointer !== null || !event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      pointer = event.pointerId;
      current = [];
      strokes.push(current);
      addPoint(event, surface.getBoundingClientRect());
      if (event.isTrusted) surface.setPointerCapture(pointer);
      updateActions();
      repaint();
    });
    surface.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      const box = surface.getBoundingClientRect();
      const events = event.getCoalescedEvents?.();
      for (const point of events?.length ? events : [event]) addPoint(point, box);
      repaint();
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      surface.addEventListener(type, event => {
        if (event.pointerId !== pointer) return;
        if (event.type === 'pointerup') {
          addPoint(event, surface.getBoundingClientRect());
          frostStroke(current);
          repaint();
          schedule();
        }
        pointer = current = null;
      });
    }

    function freezeInk() {
      const area = surface.getBoundingClientRect(), bounds = world.getBoundingClientRect();
      let minX = paperW, minY = paperH, maxX = 0, maxY = 0;
      for (const stroke of strokes) {
        for (const point of stroke) {
          minX = Math.min(minX,point.x * paperW); maxX = Math.max(maxX,point.x * paperW);
          minY = Math.min(minY,point.y * paperH); maxY = Math.max(maxY,point.y * paperH);
        }
      }
      const cx = (minX+maxX)*.5, cy = (minY+maxY)*.5;
      const w = Math.ceil(maxX-minX+36), h = Math.ceil(maxY-minY+36);
      const image = document.createElement('canvas');
      image.width = w * 2; image.height = h * 2;
      const frost = image.getContext('2d');
      frost.setTransform(2,0,0,2,w,h);
      const convert = point => [point.x * paperW - cx,point.y * paperH - cy];
      const curve = pathFor(strokes,convert);
      frost.lineJoin = frost.lineCap = 'round';
      frost.shadowColor = '#8ed8ff';
      frost.shadowBlur = 15;
      frost.strokeStyle = '#9dd5ffb8';
      frost.lineWidth = 6.2;
      frost.stroke(curve);
      frost.shadowBlur = 0;
      frost.strokeStyle = '#edfbff';
      frost.lineWidth = 2.8;
      frost.stroke(curve);
      const flakes = [];
      for (const stroke of strokes) {
        const [x,y] = convert(stroke[0]);
        flakes.push({x,y});
        let until = 4;
        for (let i = 1; i < stroke.length; i++) {
          const [ax,ay] = convert(stroke[i-1]);
          const [bx,by] = convert(stroke[i]);
          const distance = Math.hypot(bx-ax,by-ay);
          for (; until < distance; until += 4) flakes.push({x:mix(ax,bx,until/distance),y:mix(ay,by,until/distance)});
          until -= distance;
        }
      }
      return {image,w,h,flakes,x:(area.left-bounds.left+cx)/width,y:(area.top-bounds.top+cy)/height,at:performance.now()};
    }

    function finish() {
      if (!delivery) return;
      sky.clearRect(0,0,width,height);
      delivery = null;
      delete world.dataset.sending;
    }

    function draw(reduced, flowerCenter) {
      if (editor.open) {
        if (refreshGlass) {
          refreshGlass = false;
          paintGlass(paperW,paperH);
        }
        repaint(performance.now(),!reduced,reduced);
      }
      if (!delivery) return;
      const {image,w,h,flakes,at} = delivery;
      const time = (performance.now() - at) / 1000;
      const arrived = !delivery.arrived && time >= (reduced ? 1.6 : 4.34);
      if (arrived) delivery.arrived = true;
      if (time >= (reduced ? 2.2 : 5.05)) {finish();return arrived;}
      sky.clearRect(0,0,width,height);
      const ascent = reduced ? 1 : ease(time / 1.6);
      const drift = Math.sin(Math.PI * ascent);
      const x = mix(delivery.x*width,width*.5,ascent) + drift * width * .105;
      const y = mix(delivery.y*height,height*.17,ascent) - drift * height * .085;
      const scale = mix(1,Math.min(1.45,width*.73/w,height*.24/h),ascent);
      const snowfall = reduced ? 0 : clamp((time-3.2)/1.65);
      sky.save();
      sky.translate(x,y);
      sky.rotate(drift * .105);
      sky.globalAlpha = 1 - ease(snowfall * 2.2);
      sky.drawImage(image,-w*scale/2,-h*scale/2,w*scale,h*scale);
      sky.restore();
      if (snowfall <= 0) return arrived;
      const flowerX = flowerCenter.x ?? width*.5, flowerY = flowerCenter.y ?? height*.42;
      for (let i = 0; i < flakes.length; i++) {
        const point = flakes[i];
        const fall = ease((snowfall - random(i)*.26)/.74);
        const px = mix(x + point.x*scale,flowerX,fall) + Math.sin(i*1.9+fall*3)*Math.sin(Math.PI*fall)*(7+random(i+3)*35);
        const py = mix(y + point.y*scale,flowerY,fall) + Math.sin(Math.PI*fall)*height*.023;
        const size = 1.05 + random(i+5)*2;
        sky.globalAlpha = Math.sin(Math.PI*snowfall) * (.44 + random(i+8)*.55) * (1 - fall*.60);
        sky.fillStyle = i%5 === 0 ? '#fff5f9' : '#c3eaff';
        sky.fillRect(px-size/2,py-size/2,size,size);
      }
      sky.globalAlpha = 1;
      return arrived;
    }

    open.addEventListener('click', () => {
      if (delivery || editor.open) return;
      resetPaper();
      editor.showModal();
      resizePaper(true);
    });
    function onEditorAction(button, action) {
      button.addEventListener('click', action);
      // A touch drag can suppress the next tap's synthesized click.
      button.addEventListener('touchend', event => {
        if (button.disabled || !event.cancelable || event.touches.length || event.changedTouches.length !== 1) return;
        const {clientX,clientY} = event.changedTouches[0];
        const {left,right,top,bottom} = button.getBoundingClientRect();
        if (clientX < left || clientX > right || clientY < top || clientY > bottom) return;
        event.preventDefault();
        action();
      }, {passive:false});
    }

    onEditorAction(editor.querySelector('.frost-close'), () => editor.close());
    onEditorAction(clear, resetPaper);
    onEditorAction(send, () => {
      if (!strokes.length || delivery) return;
      delivery = freezeInk();
      world.dataset.sending = '';
      editor.close();
      schedule();
    });
    editor.addEventListener('close', () => {
      if (editor.open) return;
      refreshGlass = false;
      resetPaper();
    });
    new ResizeObserver(() => resizePaper()).observe(surface);

    return {
      resize(w,h) {
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        if (width !== w || height !== h || ratio !== dpr) {
          width = w; height = h; ratio = dpr;
          flight.width = Math.round(width*ratio); flight.height = Math.round(height*ratio);
          sky.setTransform(ratio,0,0,ratio,0,0);
        }
      },
      draw,
      reset() {
        if (editor.open) editor.close();
        finish();
      },
      get editing() {return editor.open;},
      get active() {return delivery !== null;}
    };
  };
})();
