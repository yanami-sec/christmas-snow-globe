(() => {
  function dropletShape() {
    const shape = new Path2D();
    shape.moveTo(32,4);
    shape.bezierCurveTo(44,8,55,19,55,34);
    shape.bezierCurveTo(55,51,46,59,32,60);
    shape.bezierCurveTo(18,59,9,50,9,34);
    shape.bezierCurveTo(9,19,20,8,32,4);
    return shape;
  }

  function waterSprite(shape) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const liquid = ctx.createLinearGradient(0,5,0,61);
    liquid.addColorStop(0,'#c9e8f2b3');
    liquid.addColorStop(.24,'#234559a6');
    liquid.addColorStop(.60,'#20384a4d');
    liquid.addColorStop(.93,'#7da9bca0');
    liquid.addColorStop(1,'#183548ca');
    ctx.fillStyle = liquid;
    ctx.fill(shape);
    ctx.strokeStyle = '#1329377c';
    ctx.lineWidth = 1.1;
    ctx.stroke(shape);
    const glimmer = ctx.createRadialGradient(23,19,0,23,19,17);
    glimmer.addColorStop(0,'#effcffed');
    glimmer.addColorStop(.29,'#cdeffbc4');
    glimmer.addColorStop(1,'#caedff00');
    ctx.fillStyle = glimmer;
    ctx.beginPath();
    ctx.ellipse(23,19,10,7,-.6,0,Math.PI*2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(32,31,19,22,0,.37,2.05);
    ctx.strokeStyle = '#e1f8ffcc';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    return canvas;
  }

  window.createGlassCondensation = scene => {
    const shape = dropletShape();
    const sprite = waterSprite(shape);
    let width = 0, height = 0, lastTick = null, seed = 62471;
    let pinned = [], flowing = [], traces = [];
    const next = () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    function falling(startY, speed) {
      const x = 8 + next() * Math.max(0,width - 16);
      return {x,y:startY,r:2.9 + next()**1.22*3.9,speed,
        sway:next()*6.28, pull:31 + next()*47, drag:25 + next()*69,
        anchorX:x,anchorY:startY,stuck:0};
    }

    function sizeTo(w,h) {
      width = w;
      height = h;
      lastTick = null;
      traces = [];
      const count = Math.min(490,Math.round(width*height/1200));
      pinned = Array.from({length:count}, () => {
        const x = next()*width, y = next()*height;
        return {x,y,r:.55 + next()**2.85*3.05,ready:0, active:true};
      });
      const runners = Math.max(8,Math.min(23,Math.round(width/60)));
      flowing = Array.from({length:runners}, (_,i) => falling(
        height * (.04 + .88*(i+next())/runners),14 + next()*44));
    }

    function tick(now) {
      const dt = lastTick === null ? 0 : Math.max(0,Math.min(.065,(now-lastTick)/1000));
      lastTick = now;
      if (!dt) return;
      for (const bead of pinned) {
        if (bead.active || bead.ready > now) continue;
        bead.x = next()*width;
        bead.y = next()*height;
        bead.r = .48 + next()**2.8*1.75;
        bead.active = true;
        bead.ready = now;
      }
      for (let i = 0; i < flowing.length; i++) {
        const drop = flowing[i];
        if (drop.stuck > now) continue;
        drop.speed = Math.min(drop.drag + drop.r*7, drop.speed + drop.pull*dt);
        drop.y += drop.speed*dt;
        drop.x += (Math.sin(drop.y*.048+drop.sway)*5.7 + Math.sin(drop.y*.117+drop.sway)*2.1)*dt;
        for (const bead of pinned) {
          if (!bead.active || Math.abs(bead.y-drop.y)>drop.r+bead.r || Math.abs(bead.x-drop.x)>drop.r+bead.r) continue;
          if (Math.hypot(drop.x-bead.x,drop.y-bead.y) > (drop.r+bead.r)*.87) continue;
          const change = bead.r**2 / (bead.r**2+drop.r**2);
          drop.x += (bead.x-drop.x)*change;
          drop.r = Math.min(9.4,Math.hypot(drop.r,bead.r));
          drop.speed *= .62;
          drop.stuck = now + 45 + next()*170;
          bead.active = false;
          bead.ready = now + 3200 + next()*3300;
          break;
        }
        if (drop.y-drop.anchorY >= 5.8) {
          traces.push({x:drop.x,y:drop.y,fromX:drop.anchorX,fromY:drop.anchorY,
            size:Math.max(1,drop.r*.44),at:now});
          drop.anchorX = drop.x;
          drop.anchorY = drop.y;
        }
        if (drop.y > height + 25) flowing[i] = falling(-12-next()*height*.14,3+next()*9);
      }
      traces = traces.filter(mark => now-mark.at < 1800);
    }

    function drawBead(ctx, bead, moving, now) {
      const {x,y,r} = bead;
      if (y < -15 || y > height + 15) return;
      const stretch = moving ? 1.07 + Math.min(.55,bead.speed*.0042) : .91;
      const diameter = r*2.8, tall = diameter*stretch;
      if (moving && x>r*3 && x<width-r*3 && y>r*3 && y<height-r*3) {
        // The little lens picks up the colors of the scene without blurring the whole pane.
        const sourceX = x / width * scene.width;
        const sourceY = y / height * scene.height;
        const sample = Math.max(7,r*4.8) * scene.width / width;
        ctx.save();
        ctx.translate(x+diameter/2,y-tall/2);
        ctx.scale(-diameter/64,tall/64);
        ctx.clip(shape);
        ctx.globalAlpha = .55;
        ctx.drawImage(scene,sourceX-sample/2,sourceY-sample/2,sample,sample,0,0,64,64);
        ctx.restore();
      }
      ctx.globalAlpha = moving || now === null ? .95 : .85*Math.min(1,.35+(now-bead.ready)/800);
      ctx.drawImage(sprite,x-diameter/2,y-tall/2,diameter,tall);
    }

    return {
      resize:sizeTo,
      draw(ctx, now, advance) {
        if (advance) tick(now);
        ctx.save();
        ctx.lineCap = 'round';
        for (const mark of traces) {
          const opacity = Math.max(0,1-(now-mark.at)/1800);
          ctx.globalAlpha = opacity*.46;
          ctx.strokeStyle = '#203f53';
          ctx.lineWidth = mark.size*1.5;
          ctx.beginPath();
          ctx.moveTo(mark.fromX,mark.fromY);
          ctx.lineTo(mark.x,mark.y);
          ctx.stroke();
          ctx.globalAlpha = opacity*.32;
          ctx.strokeStyle = '#d7eeff';
          ctx.lineWidth = Math.max(.55,mark.size*.40);
          ctx.beginPath();
          ctx.moveTo(mark.fromX-mark.size*.49,mark.fromY);
          ctx.lineTo(mark.x-mark.size*.49,mark.y);
          ctx.stroke();
        }
        for (const bead of pinned) if (bead.active) drawBead(ctx,bead,false,lastTick);
        for (const bead of flowing) drawBead(ctx,bead,true,lastTick);
        ctx.restore();
      }
    };
  };
})();
