(() => {
  const TAU = Math.PI * 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (from, to, t) => from + (to - from) * t;
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  function randomFrom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function canvasOf(width, height = width) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function glowSprite(tone = 'ice') {
    const sprite = canvasOf(64);
    const ctx = sprite.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, '#ffffff');
    const colors = {
      ice:['#e4f7ffe0','#a5dbff66','#78bfff17','#78bfff00'],
      rose:['#ffe7f1e0','#ffc1e288','#df93d626','#df93d600'],
      gold:['#fff2d6ed','#ffcf8988','#ffc08023','#ffc08000']
    };
    for (const [i, stop] of [.12,.28,.61,1].entries()) gradient.addColorStop(stop,colors[tone][i]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    return sprite;
  }

  function ornamentSprite(colors) {
    const sprite = canvasOf(56);
    const ctx = sprite.getContext('2d');
    const glaze = ctx.createRadialGradient(21,20,1,29,31,22);
    for (const [i,stop] of [0,.26,.68,1].entries()) glaze.addColorStop(stop,colors[i]);
    ctx.beginPath();
    ctx.arc(28,30,18.8,0,TAU);
    ctx.fillStyle = glaze;
    ctx.fill();
    ctx.strokeStyle = '#f3faff9d';
    ctx.lineWidth = .74;
    ctx.stroke();
    ctx.fillStyle = '#fbf3ddb0';
    ctx.fillRect(25.2,8.1,5.6,4.8);
    ctx.strokeStyle = '#fffcf6c8';
    ctx.beginPath();ctx.arc(28,8.6,2.85,Math.PI,TAU);ctx.stroke();
    const noise = randomFrom(8373);
    for (let i=0;i<62;i++) {
      const a=noise()*TAU, r=Math.sqrt(noise())*17;
      ctx.globalAlpha=.22+noise()*.63;
      const size=.37+noise()**2*1.05;
      ctx.fillRect(28+Math.cos(a)*r,30+Math.sin(a)*r,size,size);
    }
    return sprite;
  }

  function driftingCrystal(glow) {
    const canvas = canvasOf(512);
    const ctx = canvas.getContext('2d');
    const rng = randomFrom(74573);
    const unit = 239;
    const tints = ['#77bbeb', '#a1d8fc', '#cbebff', '#f5fcff'];
    ctx.translate(256, 256);

    function grain(x, y, strength, bright = false) {
      const tint = rng();
      const radius = .48 + rng() ** 1.4 * 1.06 + (bright ? .82 : 0);
      ctx.globalAlpha = strength * (bright ? .90 + tint * .10 : .59 + tint * .41);
      ctx.fillStyle = tints[Math.min(3, Math.floor(tint * 4) + Number(bright))];
      ctx.beginPath();
      ctx.arc(x * unit, y * unit, radius, 0, TAU);
      ctx.fill();
      if (bright && rng() > .57) {
        ctx.globalAlpha = strength * .38;
        const extent = radius * 6.6;
        ctx.drawImage(glow, x * unit - extent / 2, y * unit - extent / 2, extent, extent);
      }
    }

    // Separate luminous grains trace the spines, their shoulders, and each narrow fork.
    function stream(xa, ya, xb, yb, width, strength, rate) {
      const dx = xb - xa, dy = yb - ya, length = Math.hypot(dx, dy);
      const nx = -dy / length, ny = dx / length;
      const count = Math.max(3, Math.ceil(length * unit * rate));
      for (let i = 0; i < count; i++) {
        const t = (i + rng()) / count;
        const drift = (rng() + rng() - 1) * width * (.94 - .52 * t);
        grain(xa + dx * t + nx * drift, ya + dy * t + ny * drift,
          strength * (.48 + .52 * rng()), i % 7 === 2);
      }
    }

    const secondary = [
      [.23, .17, .74], [.35, .24, .90], [.48, .27, .87],
      [.60, .23, .84], [.71, .18, .81], [.81, .115, .76]
    ];
    const rotate = (x, y, cs, sn) => [x * cs - y * sn, x * sn + y * cs];
    for (let arm = 0; arm < 6; arm++) {
      const a = arm * TAU / 6;
      const cs = Math.cos(a), sn = Math.sin(a);
      function branch(x1, y1, x2, y2, spread, strength, rate = .93) {
        const [ax, ay] = rotate(x1, y1, cs, sn);
        const [bx, by] = rotate(x2, y2, cs, sn);
        stream(ax, ay, bx, by, spread, strength, rate);
      }
      branch(.075, 0, .982, 0, .027, .96, 1.24);
      for (const side of [-1, 1]) {
        branch(.105, side * .024, .935, side * .013, .014, .68, .60);
        for (const [start, length, angle] of secondary) {
          const endX = start + length * Math.cos(angle);
          const endY = side * length * Math.sin(angle);
          branch(start, side * .014, endX, endY, .021, .96, .98);
          for (const fork of [.34, .59]) {
            const x = mix(start, endX, fork);
            const y = mix(side * .014, endY, fork);
            const shoot = length * (fork > .5 ? .28 : .39);
            branch(x, y, x + shoot * .38, y + side * shoot, .012, .84, .80);
          }
        }
        branch(.82, 0, .91, side * .045, .012, .89, .96);
        branch(.91, side * .045, .98, 0, .012, .92, .92);
      }
      for (const ring of [.062, .135, .211]) {
        const next = a + TAU / 6;
        stream(cs * ring, sn * ring, Math.cos(next) * ring, Math.sin(next) * ring,
          .012, ring === .135 ? .93 : .65, .94);
      }
    }
    for (let i = 0; i < 93; i++) {
      const a = rng() * TAU, r = rng() ** 1.4 * .156;
      grain(Math.cos(a) * r, Math.sin(a) * r, .56 + rng() * .34, i % 11 === 0);
    }
    ctx.globalAlpha = 1;
    return canvas;
  }

  const petalOutline = [
    [0,.033], [.18,.134], [.37,.290], [.54,.371], [.68,.364],
    [.82,.283], [.93,.158], [1,.018]
  ];
  const frost = ['#7da9ec','#9fcef9','#bdeaff','#dcf5ff','#faeeff','#f7fdff'];
  const treeTints = ['#8bbfeb','#a6d9fb','#c8efff','#f0fcff','#ffd9ee','#fff2d1'];
  const treeFoldStart = 2.39;
  const greetingFull = 4.55;
  const greetingRelease = 5.70;
  const budStart = 7.32;

  function petalWidth(t) {
    const index = petalOutline.findIndex(point => point[0] >= t);
    if (index <= 0) return petalOutline[0][1];
    const a = petalOutline[index - 1], b = petalOutline[index];
    return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
  }

  const petalLayers = [
      {count:8,reach:1.15,width:.88,arch:.23,height:-.10,delay:0,density:1},
      {count:7,reach:.91,width:.70,arch:.32,height:-.004,delay:.57,density:.73},
      {count:6,reach:.67,width:.54,arch:.40,height:.065,delay:1.17,density:.55},
      {count:4,reach:.45,width:.43,arch:.50,height:.10,delay:1.78,density:.46}
  ];
  const frostPink = ['#ab9de7','#d7b1ed','#edc1f4','#ffd7ef','#ffe7f6','#fff5fb'];

  function icePetals(rng) {
    const petals = [];
    for (const [layer, shape] of petalLayers.entries()) {
      for (let i = 0; i < shape.count; i++) {
        const bearing = (i + .37 * layer) * TAU / shape.count + (rng() - .5) * .085;
        const reach = shape.reach * (.93 + rng() * .14);
        const arch = shape.arch * (.92 + rng() * .16);
        const elevation = shape.height;
        const direction = Math.cos(bearing), side = Math.sin(bearing);
        const p = {
          bearing, direction, side, reach, layer, elevation, open:0, depth:0,
          delay: shape.delay + i * .11 + rng() * .09,
          span: 2.57 + rng() * .49,
          grains:[]
        };

        function grain(t, u, opacity, type) {
          t = clamp(t);
          u = Math.max(-1, Math.min(1, u));
          const width = petalWidth(t) * shape.width * (1 + .035 * Math.sin(t * 17 + bearing));
          const asymmetry = .038 * Math.sin(Math.PI * t) * (i % 2 ? -1 : 1);
          const v = width * u + asymmetry;
          const r = .09 + reach * t - .083 * u * u * t;
          const bowl = elevation - .10 * Math.sin(Math.PI * t) + arch * t ** 3.3 +
            .154 * u * u * Math.sin(Math.PI * t) + .06 * u * t * t;
          const bend = p.bearing + .46 * t;
          const closedR = (.085 - layer * .012) + (.128 - .013 * layer) * Math.sin(Math.PI * t) + .018 * u;
          const closedV = v * (.45 + .12 * t);
          const closedY = -.37 + (.88 - layer * .056) * t + .052 * u * u + .04 * Math.sin(bearing);
          const tint = type === 0 ? Math.min(4, Math.floor(rng() * 3.9)) :
            type === 1 ? 3 + Math.floor(rng() * 3) : rng() > .48 ? 5 : 3;
          p.grains.push({
            x:direction * r - side * v, y:bowl, z:side * r + direction * v,
            closedX:Math.cos(bend) * closedR - Math.sin(bend) * closedV,
            closedY, closedZ:Math.sin(bend) * closedR + Math.cos(bend) * closedV,
            flap:.27 * Math.sin(t * Math.PI / 2),
            tint, opacity, reach:r,
            size:(.58 + rng() ** 1.45 * 1.22 + (type === 2 ? .32 : 0)),
            phase:rng() * TAU,
            sparkle:type > 0 && rng() > (type === 2 ? .93 : .97)
          });
        }

        const interiorCount = Math.round(223 * shape.density);
        for (let j = 0; j < interiorCount; j++) {
          const t = .05 + rng() ** .81 * .94;
          const u = (rng() * 2 - 1) * .96;
          const face = .28 + rng() * .34 + .085 * Math.sin(t * 5 + u * 2.6 + bearing);
          grain(t, u, face, 0);
        }

        function vein(t0, u0, t1, u1, count, opacity, type = 1) {
          for (let j = 0; j < count; j++) {
            const k = (j + rng()) / count;
            const drift = (rng() - .5) * .065;
            grain(mix(t0, t1, k) + (rng() - .5) * .011, mix(u0, u1, k) + drift,
              opacity * (.46 + rng() * .53), type);
          }
        }

        for (const side of [-1, 1]) {
          const rim = Math.round(88 * shape.density);
          for (let j = 0; j < rim; j++) {
            grain(.035 + (j + rng()) / rim * .965, side * (.94 + rng() * .075), .62 + rng() * .37, 2);
          }
          if (!layer) {
            for (let j = 0; j < 28; j++) {
              grain(.12 + (j + rng()) / 28 * .86, side * (.88 - rng() * .055), .25 + rng() * .45, 1);
            }
          }
          const rows = layer ? 3 : 5;
          for (let j = 0; j < rows; j++) {
            const head = .20 + j * .113, tip = head + .22 - j * .016;
            vein(head, .02 * side, tip, .89 * side, layer ? 10 : 15, .91);
            for (const fork of [.35, .60]) {
              const stemT = mix(head, tip, fork), stemU = mix(.02, .89, fork);
              vein(stemT, stemU * side, stemT + .095, Math.min(.97, stemU + .28) * side,
                layer ? 4 : 6, .73);
            }
          }
        }
        vein(.075, -.01, .98, .015, layer ? 29 : 57, .96, 2);
        petals.push(p);
      }
    }
    return petals;
  }

  const treeEnvelope = h => 1.06 * (1 - h) ** .84 + .018;
  const branchRadius = (h, angle) => treeEnvelope(h) *
    (.78 + .22 * (1 - (h * 6 % 1)) ** 1.85) * (.96 + .06 * Math.cos(angle * 7 + h * 11));

  function seedTree(petals) {
    const rng = randomFrom(61913);
    const star = Array.from({length:10}, (_, i) => {
      const angle = i * TAU / 10;
      const r = i % 2 ? .088 : .225;
      return {x:Math.sin(angle) * r,y:1.46 + Math.cos(angle) * r};
    });
    const ornaments = Array.from({length:26}, (_, i) => ({
      h:.065 + i / 27 * .84, angle:i * 2.39996323, tint:i % 4 === 1 ? 4 : 5
    }));
    for (const petal of petals) {
      for (const grain of petal.grains) {
        const kind = rng();
        let h = rng() ** 1.25, angle = rng() * TAU;
        let radius = branchRadius(h,angle) * (.28 + .74 * rng() ** .59);
        let tint = Math.floor(rng() * 4), accent = 0;
        if (kind > .51 && kind <= .80) {
          const tier = Math.floor(h * 6), base = tier/6 + .014;
          const fanCount = Math.max(5,12-tier);
          const fan = Math.floor(rng()*fanCount);
          const spread = rng() ** .56;
          const fanAngle = (fan+.41*tier)*TAU/fanCount;
          angle = fanAngle + (rng()-.5)*(.36-.25*spread);
          h = base + .115*(1-spread) + (rng()-.46)*.023;
          radius = branchRadius(base,fanAngle) * (.39 + .67*spread);
          tint = spread>.68 ? 2+Math.floor(rng()*2) : 1+Math.floor(rng()*2);
          accent = .20 + .22 * spread;
        } else if (kind > .80 && kind < .935) {
          angle = h * TAU * 4.6;
          radius = treeEnvelope(h) * (.995 + rng() * .057);
          h += (rng() - .5) * .016;
          tint = rng() < .41 ? 5 : 3;
          accent = .73;
        } else if (kind >= .935 && kind < .975) {
          const ornament = ornaments[Math.floor(rng() * ornaments.length)];
          h = ornament.h + (rng() - .5) * .036;
          angle = ornament.angle + (rng() - .5) * (.10 + ornament.h * .24);
          radius = branchRadius(ornament.h,ornament.angle) + .065 + (rng() - .5) * .078;
          tint = ornament.tint;
          accent = .69;
        }
        let x = Math.cos(angle) * radius, y = -1.42 + h * 2.71, z = Math.sin(angle) * radius;
        if (kind >= .975) {
          const edge = Math.floor(rng() * 10);
          const a = star[edge], b = star[(edge + 1) % star.length], t = rng();
          const fill = rng() < .22 ? rng() ** .6 : 1;
          x = mix(a.x,b.x,t) * fill + (rng() - .5) * .032;
          y = 1.46 + (mix(a.y,b.y,t) - 1.46) * fill + (rng() - .5) * .032;
          z = (rng() - .5) * .07;
          tint = rng() < .65 ? 5 : 3;
          accent = .94;
        }
        const drift = .21 + rng() ** 1.74 * .88;
        grain.tree = {x,y,z,tint,accent,dx:Math.cos(angle + .84) * drift,
          dy:(rng() - .5) * 1.25,dz:Math.sin(angle + .84) * drift,
          delay:rng() * .48, fold:rng() * .24};
      }
    }
    return ornaments;
  }

  function iceCore(rng) {
    const grains = [];
    const vertices = [];
    for (let edge = 0; edge < 6; edge++) {
      const turn = edge * TAU / 6 + TAU / 12;
      vertices.push([Math.cos(turn), Math.sin(turn)]);
    }
    for (const [radius, y, count] of [[.102,.255,98],[.142,.207,118],[.181,.137,123]]) {
      for (let i = 0; i < count; i++) {
        const edge = i % 6, a = vertices[edge], b = vertices[(edge + 1) % 6];
        const t = rng();
        grains.push({
          x:mix(a[0], b[0], t) * radius + (rng() - .5) * .010,
          y:y + (rng() - .5) * .014,
          z:mix(a[1], b[1], t) * radius + (rng() - .5) * .010,
          size:.7 + rng() * 1.1, opacity:.5 + rng() * .46, tint:rng() > .56 ? 5 : 3
        });
      }
    }
    for (let i = 0; i < 143; i++) {
      const turn = rng() * TAU, radius = rng() ** 2 * .135;
      grains.push({x:Math.cos(turn) * radius, y:.13 + rng() * .17,
        z:Math.sin(turn) * radius, size:.6 + rng() * 1.3, opacity:.37 + rng() * .62,
        tint:rng() > .58 ? 5 : 4});
    }
    return grains;
  }

  function iceStem(rng) {
    const grains = [];
    function center(t) {
      return {
        x:.38 * Math.sin(t * Math.PI * 1.12) - .23 * t,
        y:-.12 - 2.47 * t,
        z:.17 * Math.sin(t * Math.PI) + .20 * t
      };
    }
    function grain(x, y, z, at, rim) {
      const fleck = rng();
      grains.push({
        x, y, z, at,
        size:.83 + rng() ** 1.2 * 1.61,
        opacity:rim ? .77 + fleck * .23 : .30 + fleck * .45,
        tint:rim ? (fleck > .70 ? 5 : 3) : (fleck > .75 ? 3 : 2)
      });
    }
    for (let i = 0; i < 645; i++) {
      const t = (i + rng()) / 645;
      const p = center(t);
      const angle = i * 2.39996323;
      const radius = (.038 - t * .024) * (.63 + rng() * .37);
      grain(p.x + Math.cos(angle) * radius, p.y, p.z + Math.sin(angle) * radius, t * .87, i % 5 < 2);
    }
    for (const [node, bearing, length] of [[.46, 2.52, .70], [.72, .34, .62]]) {
      const join = center(node);
      const direction = Math.cos(bearing), side = Math.sin(bearing);
      function leaf(t, u, rim) {
        const span = .171 * Math.sin(Math.PI * t) ** 1.23 * u;
        const reach = length * t;
        const rise = length * (.43 * t + .19 * t ** 3) + Math.sin(Math.PI * t) * (.067 + u * u * .078);
        grain(join.x + reach * direction - span * side, join.y + rise,
          join.z + reach * side + span * direction, node * .87 + .13 + .34 * t, rim);
      }
      for (let i = 0; i < 108; i++) {
        const t = (i + rng()) / 108;
        leaf(t, -.97, true);
        leaf(t, .97, true);
        if (i % 2 === 0) leaf(t, 0, true);
        leaf(t, rng() * 1.8 - .9, false);
      }
      for (const root of [.24, .40, .56, .70]) {
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 13; i++) {
            const t = (i + rng()) / 13;
            leaf(root + t * .19, sign * t * .82, i % 3 === 0);
          }
        }
      }
    }
    return grains;
  }

  function heartSprite(seed, colors, glow) {
    const canvas = canvasOf(96);
    const ctx = canvas.getContext('2d');
    const rng = randomFrom(seed);
    for (let i = 0; i < 270; i++) {
      const angle = (i + rng()) * TAU / 270;
      const fill = i % 3 === 0;
      const r = fill ? .32 + rng() * .62 : .96 + rng() * .07;
      const c = Math.cos(angle), s = Math.sin(angle);
      const x = 48 + 2.48 * (16 * s ** 3) * r;
      const y = 42 - 2.57 * (13 * c - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle)) * r;
      const size = (fill ? .75 : 1) + (rng() ** 2) * 2.2;
      ctx.globalAlpha = (fill ? .24 : .65) + rng() * .32;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x - size * .5, y - size * .5, size, size);
      if (!fill && i % 13 === 0) {
        ctx.globalAlpha = .40;
        ctx.drawImage(glow, x - size * 2.5, y - size * 2.5, size * 5, size * 5);
      }
    }
    return canvas;
  }

  function haloSnowflake(glow) {
    const canvas = canvasOf(48), ctx = canvas.getContext('2d');
    ctx.drawImage(glow, 0, 0, 48, 48);
    ctx.translate(24, 24);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e1f4ff';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.moveTo(0, 1); ctx.lineTo(0, 20);
      for (const y of [8, 13]) {
        ctx.moveTo(-4, y + 4); ctx.lineTo(0, y); ctx.lineTo(4, y + 4);
      }
      ctx.rotate(TAU / 6);
    }
    ctx.stroke();
    return canvas;
  }

  window.createSnowflakeBloom = (canvas, onReady) => {
    const ctx = canvas.getContext('2d', {alpha:false});
    if (!ctx) return null;
    const backdrop = canvasOf(1);
    const sky = backdrop.getContext('2d');
    const glint = glowSprite();
    const roseGlint = glowSprite('rose');
    const lanternGlint = glowSprite('gold');
    const crystal = driftingCrystal(glint);
    const rng = randomFrom(2410836);
    const petals = icePetals(rng);
    const bloomDuration = Math.max(...petals.map(petal => petal.delay + petal.span));
    const ornaments = seedTree(petals);
    const baubles = [
      ornamentSprite(['#fffdf1','#f6dda8e8','#ad753ea1','#59473099']),
      ornamentSprite(['#fff5fb','#fac5dde8','#a656829e','#552f5b8f']),
      ornamentSprite(['#effeff','#b1e6fbed','#4d8aafa1','#3a5773a2'])
    ];
    const bulbs = Array.from({length:94}, (_,i) => {
      const h = .045 + i/101*.90;
      const angle = h*TAU*4.6;
      const radius = treeEnvelope(h)*1.045;
      return {x:Math.cos(angle)*radius,y:-1.42+2.71*h,z:Math.sin(angle)*radius};
    });
    const grains = petals.flatMap(petal => petal.grains);
    let lettering = [], titleSource, titleX, titleY;
    const core = iceCore(rng);
    const stem = iceStem(randomFrom(983581));
    const snowCrystal = haloSnowflake(glint);
    const haloSeed = randomFrom(849101);
    const rings = [
      {r:1, y:.42, zTilt:.30, xTilt:-.17, speed:.11, light:.93, tint:'#c6ecff'},
      {r:.86, y:.05, zTilt:-.17, xTilt:.29, speed:-.082, light:.74, tint:'#c7caff'},
      {r:.72, y:-.83, zTilt:-.23, xTilt:-.11, speed:.094, light:.80, tint:'#acf5ef'}
    ];
    const halo = Array.from({length:840}, (_, i) => ({
      ring:rings[i % rings.length],
      angle:i * 2.39996323 + haloSeed() * .025,
      spread:(haloSeed() + haloSeed() - 1) * (i % 4 === 0 ? .068 : .028), phase:haloSeed() * TAU,
      size:.58 + haloSeed() ** 2 * 1.68, bright:.45 + haloSeed() * .55,
      life:2.6 + haloSeed() * 2.4, offset:haloSeed(), breeze:haloSeed() - .5
    }));
    const mist = canvasOf(96);
    const mistCtx = mist.getContext('2d');
    const fog = mistCtx.createRadialGradient(48,48,0,48,48,48);
    fog.addColorStop(0,'#a3d9ff85');
    fog.addColorStop(.42,'#80bdff3c');
    fog.addColorStop(.76,'#72afff0d');
    fog.addColorStop(1,'#72afff00');
    mistCtx.fillStyle = fog;
    mistCtx.fillRect(0,0,96,96);
    const wisps = Array.from({length:28}, () => ({
      phase:haloSeed() * TAU, radius:.44 + haloSeed() * .91,
      height:-.88 + haloSeed() * 1.02, width:.38 + haloSeed() * .45,
      speed:.085 + haloSeed() * .14, strength:.13 + haloSeed() * .23
    }));
    const heartGlints = [
      heartSprite(3054, ['#ff9bca','#ffcfeb','#f3aaca'], glint),
      heartSprite(35461, ['#ddc2fa','#d3ecff','#fff7fd'], glint)
    ];
    const driftSeed = randomFrom(216229);
    const hearts = Array.from({length:19}, (_, i) => ({
      x:.025 + driftSeed() * .95, y:driftSeed(), depth:driftSeed(), phase:driftSeed() * TAU,
      drift:.008 + driftSeed() * .043, sprite:heartGlints[i % 2]
    }));
    const drifting = Array.from({length:243}, (_, i) => ({
      x:rng(), y:rng(), depth:rng(), phase:rng() * TAU, bright:rng(),
      size:i < 9 ? 16 + rng() * 27 : 1.3 + rng() ** 2 * 5.5
    }));
    const pollen = Array.from({length:158}, () => ({
      phase:rng() * TAU, r:.22 + rng() * 1.48, y:(rng() - .5) * .72,
      life:.77 + rng() * 1.43, birth:.32 + rng() * 2.9,
      size:.61 + rng() ** 2 * 1.67, alpha:.37 + rng() * .59
    }));
    const sorted = petals.slice();
    let width = 0, height = 0, ratio = 1, cx = 0, cy = 0, scale = 1, maxScale = 1;
    let stemFloor = 0, waterline = 0, lakeAmount = 0;
    let haloRadius = 1;
    let cs = 1, sn = 0, incline = 1, lean = 0;
    const screen = {x:0, y:0, distance:0, magnification:1};
    const flowerCenter = {x:null,y:null};
    let bloomAt = null, replyAt = null;
    const iceButterflies = window.createIceButterflies(ctx, project, screen, glint, mist, onReady);

    function setGreeting(title, left, top) {
      if (titleSource === title && titleX === left && titleY === top) return;
      titleSource = title; titleX = left; titleY = top;
      for (const grain of grains) grain.letter = null;
      const count = Math.min(grains.length, title.length);
      lettering = [];
      for (let i = 0; i < count; i++) {
        const glyph = title[Math.floor(i * title.length / count)];
        const point = {...glyph, x:glyph.x + left, y:glyph.y + top};
        lettering.push(point);
        grains[Math.floor((i + .5) * grains.length / count)].letter = point;
      }
    }

    function resize(nextWidth, nextHeight, captionTop = nextHeight * .87, lakeTop = nextHeight*.70) {
      if (nextWidth < 1 || nextHeight < 1) return;
      stemFloor = captionTop - Math.max(8, nextHeight * .015);
      waterline = lakeTop;
      const nextRatio = Math.min(devicePixelRatio || 1, 1.5, 1920 / Math.max(nextWidth, nextHeight));
      if (width === nextWidth && height === nextHeight && ratio === nextRatio) return;
      width = nextWidth; height = nextHeight; ratio = nextRatio;
      cx = width * .5; cy = height * .415;
      maxScale = Math.min(width * .356, height * .324, 448);
      haloRadius = Math.min(1.39, width * .386 / maxScale);
      canvas.width = backdrop.width = Math.round(width * ratio);
      canvas.height = backdrop.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      sky.setTransform(ratio, 0, 0, ratio, 0, 0);
      const midnight = sky.createRadialGradient(cx, cy, maxScale * .12, cx, cy, Math.max(width, height) * .65);
      midnight.addColorStop(0, '#142644');
      midnight.addColorStop(.32, '#0c1a30');
      midnight.addColorStop(.65, '#060c19');
      midnight.addColorStop(1, '#02040b');
      sky.fillStyle = midnight;
      sky.fillRect(0, 0, width, height);

      const atmosphere = randomFrom(8713929);
      const count = Math.min(1240, Math.round(width * height / 960));
      for (let i = 0; i < count; i++) {
        const x = atmosphere() * width, y = atmosphere() * height;
        const point = .51 + atmosphere() ** 3 * 1.20;
        sky.globalAlpha = .20 + atmosphere() * .42;
        sky.fillStyle = i % 13 === 0 ? '#b6aafa' : '#b2d4fa';
        sky.fillRect(x, y, point, point);
      }
      sky.globalAlpha = 1;
    }

    function project(x, y, z) {
      const across = x * cs + z * sn;
      const depth = z * cs - x * sn;
      const distance = depth * incline + y * lean;
      const magnification = 5 / (5 - distance);
      screen.x = cx + across * scale * magnification;
      screen.y = cy + (depth * lean - y * incline) * scale * magnification;
      screen.distance = distance;
      screen.magnification = magnification;
    }

    function sparkle(x, y, size, alpha, sprite = glint) {
      if (alpha < .018) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(sprite, x - size * .5, y - size * .5, size, size);
    }

    function treeLights(clock) {
      const bright = smooth((clock-.72)/.59) * (1-smooth((clock-treeFoldStart)/.72));
      if (!bright) return;
      for (const [i, bulb] of bulbs.entries()) {
        project(bulb.x,bulb.y,bulb.z);
        const near = smooth((screen.distance+.6)/1.05);
        const glitter = .47 + .53*Math.sin(clock*2.05-i*.59)**6;
        const size = clamp(scale*.047,5.5,14)*screen.magnification;
        sparkle(screen.x,screen.y,size,bright*glitter*(.29+near*.79),i%5===1?glint:lanternGlint);
      }
      for (const [i, ornament] of ornaments.entries()) {
        const {h,angle,tint} = ornament;
        const r = branchRadius(h,angle)+.063;
        project(Math.cos(angle)*r,-1.42+h*2.71,Math.sin(angle)*r);
        const depth = smooth((screen.distance+.77)/1.05);
        const size = clamp(scale*(.066-.024*h),7,19)*screen.magnification*(i%4===0?1.27:1);
        ctx.globalAlpha = bright*(.24+.76*depth);
        ctx.drawImage(baubles[tint===4?1:(i%4===0?2:0)],screen.x-size/2,screen.y-size/2,size,size);
        sparkle(screen.x-size*.14,screen.y-size*.12,size*.95,bright*depth*.53,lanternGlint);
      }
      project(0,1.46,0);
      const flicker = .84 + Math.sin(clock*2.7)*.13;
      sparkle(screen.x,screen.y,scale*.55,bright*flicker*.78,lanternGlint);
      sparkle(screen.x,screen.y,scale*.19,bright*.92,lanternGlint);
    }

    function floatSnow(clock) {
      const sparse = width < 500;
      const count = sparse ? 154 : drifting.length;
      for (let i = 0; i < count; i++) {
        const flake = drifting[i];
        const flow = (flake.y + clock * (.02 + .031 * flake.depth)) % 1;
        const x = (flake.x + Math.sin(clock * .25 + flake.phase) * .019) * width;
        const y = (flow * 1.09 - .045) * height;
        const glimmer = .70 + .30 * Math.sin(flake.phase + clock * (1.2 + flake.depth)) ** 2;
        const alpha = (.21 + .55 * flake.bright) * glimmer * smooth(flow / .08) * (1 - smooth((flow - .94) / .06));
        if (flake.size > 12) {
          const size = width < 500 ? flake.size * .65 : flake.size;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(flake.phase + clock * .12);
          ctx.globalAlpha = alpha * .61;
          ctx.drawImage(crystal, -size * .5, -size * .5, size, size);
          ctx.restore();
        } else {
          sparkle(x, y, flake.size, alpha);
          if (i % 7 === 0) {
            const flicker = (.5 + .5 * Math.sin(clock * 1.15 + flake.phase)) ** 3;
            ctx.globalAlpha = alpha * flicker * .67;
            ctx.fillStyle = i % 3 === 0 ? '#f8d3ec' : '#d4edff';
            const length = 2 + flake.depth * 2;
            ctx.fillRect(x - length, y, length * 2, .65);
            ctx.fillRect(x, y - length, .65, length * 2);
          }
        }
      }
    }

    function floatHearts(clock) {
      const small = width < 500;
      const count = small ? 12 : hearts.length;
      for (let i = 0; i < count; i++) {
        const heart = hearts[i];
        const flow = (heart.y + clock * (.021 + heart.depth * .015)) % 1;
        const x = (heart.x + Math.sin(clock * .32 + heart.phase) * heart.drift) * width;
        const y = (1.07 - flow * 1.14) * height;
        const nearFlower = Math.hypot((x - cx) / (scale * 1.26), (y - cy) / (scale * .87));
        const clarity = .53 + .47 * smooth((nearFlower - .72) / .35);
        const fade = smooth(flow / .09) * (1 - smooth((flow - .89) / .11));
        const size = (small ? 14 : 16) + heart.depth * (small ? 16 : 24);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(clock * .48 + heart.phase) * .25);
        ctx.globalAlpha = fade * clarity * (.62 + heart.depth * .38);
        ctx.drawImage(heart.sprite, -size * .5, -size * .5, size, size);
        ctx.restore();
      }
    }

    // The inclined orbit and its falling snow use the flower's camera and world axes.
    function projectHalo(grain, releaseTime, travel = 0) {
      const ring = grain.ring;
      const angle = grain.angle + releaseTime * ring.speed;
      const radius = haloRadius * ring.r * (1 + grain.spread);
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      const y = ring.y + ring.zTilt * z + ring.xTilt * x +
        radius * (Math.sin(grain.angle * 3 + releaseTime * .30) * .013 + grain.spread * .26);
      const age = travel / grain.life;
      const sway = travel ? Math.sin(grain.phase + travel * 1.6) - Math.sin(grain.phase) : 0;
      project(x + radius * (.049 * sway + grain.breeze * .18 * age),
        y - (1.47 + grain.offset * .79) * age * (.72 + age * .28), z * .91);
    }

    function iceMist(clock, front) {
      const fade = smooth((clock - .14) / 2.15);
      if (!fade) return;
      for (const wisp of wisps) {
        const angle = wisp.phase + clock * wisp.speed;
        const y = wisp.height + Math.sin(clock * .48 + wisp.phase) * .18;
        project(Math.cos(angle) * wisp.radius, y, Math.sin(angle) * wisp.radius);
        if ((screen.distance >= 0) !== front) continue;
        const w = scale * wisp.width * screen.magnification;
        const h = w * (.25 + .12 * Math.sin(angle * 2));
        ctx.save();
        ctx.translate(screen.x, screen.y);
        ctx.rotate(.19 * Math.sin(angle + wisp.phase));
        ctx.globalAlpha = fade * wisp.strength * (front ? .66 : 1);
        ctx.drawImage(mist, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    }

    function snowHalo(clock, front) {
      const fade = smooth((clock - .36) / 1.35);
      if (!fade) return;
      const count = width < 500 ? 540 : halo.length;
      for (let i = 0; i < count; i++) {
        const grain = halo[i];
        projectHalo(grain, clock);
        if ((screen.distance >= 0) === front) {
          const {x, y, magnification} = screen;
          const flicker = .70 + .30 * Math.sin(grain.phase + clock * 1.32);
          const sweep = (.5 + .5 * Math.cos(grain.angle - clock * .47 + grain.ring.y)) ** 4;
          const size = grain.size * magnification * (1 + .23 * sweep);
          ctx.globalAlpha = Math.min(1, fade * grain.ring.light * grain.bright * flicker * (front ? .92 : .68) * (1 + .44 * sweep));
          ctx.fillStyle = i % 31 === 0 ? '#f7d8ef' : grain.ring.tint;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
          if (i % 13 === 0) sparkle(x, y, 5 + size * 3.4, fade * flicker * (front ? .73 : .47));
        }
        if (i % 4 !== 0) continue;
        const age = (clock / grain.life + grain.offset) % 1;
        const travel = age * grain.life;
        const released = clock - travel;
        if (released < .44) continue;
        projectHalo(grain, released, travel);
        if ((screen.distance >= 0) !== front) continue;
        const {x, y} = screen;
        const alpha = fade * smooth((released - .44) / .65) * smooth(age / .064) *
          (1 - smooth((age - .70) / .30)) * grain.bright * (front ? .88 : .58);
        if (i % 16 === 0) {
          const size = (width < 500 ? 8 : 10) + grain.size * (front ? 4.7 : 3);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(grain.phase + travel * grain.breeze * 1.55);
          ctx.globalAlpha = alpha;
          ctx.drawImage(snowCrystal, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          sparkle(x, y, 3.4 + grain.size * (front ? 2.8 : 1.8), alpha);
        }
      }
    }

    function stamp(point, strength, tint = frost[point.tint], sizeBoost = 1) {
      const density = Math.max(.36, Math.min(1.2, .84 + screen.distance * .28));
      const size = Math.max(.55, point.size * sizeBoost * Math.min(1.19, .66 + scale * .00130) * screen.magnification);
      ctx.globalAlpha = Math.min(1, point.opacity * density * strength);
      ctx.fillStyle = tint;
      ctx.fillRect(screen.x - size * .5, screen.y - size * .5, size, size);
    }

    function letterGrain(letter, x, y, clock, alpha) {
      const size = letter.size * 1.17;
      ctx.globalAlpha = letter.strength * alpha;
      ctx.fillStyle = letter.bright ? '#f4fcff' : '#b9dfff';
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
      if (letter.bright && letter.phase < 1.4) {
        const gleam = (.5 + .5 * Math.sin(clock * 1.7 + letter.phase * 6)) ** 4;
        sparkle(x, y, 4 + gleam * 5, alpha * (.17 + gleam * .56));
      }
    }

    function draw(time, yaw = 0, pitch = 0, reduced = false) {
      if (!width || !height) return;
      const clock = reduced ? 0 : Math.max(0, time);
      const awake = bloomAt !== null;
      const fullyOpen = reduced && awake;
      const bloomAge = awake ? clock - bloomAt : -1;
      const stemAge = clock - budStart;
      lakeAmount = reduced ? Number(awake) : smooth((bloomAge - bloomDuration - .18)/1.62);
      const replyAge = reduced || replyAt === null ? -1 : clock - replyAt;
      const pulse = replyAge >= 0 && replyAge < 2.08;
      const pulseRadius = replyAge * .78;
      const treePhase = !reduced && clock < greetingFull;
      const collecting = !reduced && clock >= greetingRelease && clock < budStart;
      const treeView = treePhase ? 1 - smooth((clock - treeFoldStart) / 1.50) : 0;
      const azimuth = yaw + .24;
      const tilt = Math.max(.22, Math.min(1.20, .78 + pitch - .43 * treeView));
      cs = Math.cos(azimuth); sn = Math.sin(azimuth);
      incline = Math.cos(tilt); lean = Math.sin(tilt);
      const sideView = smooth((.82 - tilt) / .51);
      cy = height * (.415 - .058 * sideView);
      scale = Math.min(maxScale, height * (.324 - .074 * sideView));
      // Reserve room for the high side of the rim over a full orbit, so yaw never changes the framing.
      const reach = haloRadius * 1.062, rise = .43 + reach * .43;
      const headroom = (reach * lean + rise * incline) * 5 / (5 + reach * incline - rise * lean);
      const margin = height * .035;
      cy = Math.max(cy, Math.min(height * (.50 - .14 * sideView), scale * headroom + margin));
      scale = Math.min(scale, (cy - margin) / headroom);
      cy = mix(cy, height * .493, treeView);
      scale *= 1 - .16 * treeView;
      const stemDrop = (2.59 * incline + .46 * lean) * 5 / (5 + 2.59 * lean - .46 * incline);
      cy -= height*.043*lakeAmount;
      const softFloor = mix(stemFloor,waterline-height*.009,lakeAmount);
      const room = Math.max(scale*.46,Math.min((softFloor-cy)/stemDrop,(cy-margin)/headroom));
      scale = mix(scale, Math.min(scale, room), reduced ? 1 : smooth(stemAge / 2.8));
      ctx.globalAlpha = 1;
      ctx.drawImage(backdrop, 0, 0, width, height);
      floatSnow(clock);
      floatHearts(clock);
      if (!reduced && clock >= greetingFull && clock < greetingRelease) {
        for (const letter of lettering) letterGrain(letter, letter.x, letter.y, clock, 1);
        ctx.globalAlpha = 1;
        return;
      }
      const haloClock = fullyOpen ? 8 : bloomAge - .65;
      const mistClock = fullyOpen ? 8 : bloomAge;
      const flightClock = fullyOpen ? 0 : bloomAge - bloomDuration + .9;
      iceMist(mistClock, false);
      snowHalo(haloClock, false);
      iceButterflies(flightClock, scale, width, false, reduced);

      const growth = reduced ? 1.5 : (stemAge - .23) / 2.95;
      const collar = reduced ? 0 : -.25 * (1 - smooth((stemAge - .20) / 2.7));
      for (const ice of stem) {
        const formed = smooth((growth - ice.at) / .10);
        if (formed <= 0) continue;
        project(ice.x, ice.y + collar * (1 - clamp((-ice.y - .12) / 2.47)), ice.z);
        stamp(ice, formed * 1.24, undefined, 1.05);
      }

      for (const petal of petals) {
        const bloom = fullyOpen ? 1 : smooth((bloomAge - petal.delay) / petal.span);
        petal.open = bloom;
        petal.depth = (petal.side * cs - petal.direction * sn) * petal.reach * .58 * bloom + petal.elevation * .69;
      }
      sorted.sort((a, b) => a.depth - b.depth);
      const settle = reduced ? 0 : .025 * Math.sin(clock * 1.16) * smooth((bloomAge - 4.5) / .9);
      for (const petal of sorted) {
        const bloom = petal.open;
        const flex = Math.sin(Math.PI * bloom);
        const tide = settle * Math.sin(petal.bearing * 2 + clock * .56);
        const brightness = .74 + bloom * .48;
        for (const ice of petal.grains) {
          const letter = ice.letter;
          if (treePhase) {
            const tree = ice.tree;
            const gather = 1 - smooth((clock + .28 - tree.delay) / 1.34);
            const fold = smooth((clock - treeFoldStart - tree.fold - (letter?.at ?? .22) * .52) / 1.29);
            const swirl = .31 * Math.sin(Math.PI * fold);
            const loose = letter ? 0 : fold;
            project(
              (tree.x + tree.dx * gather) * (1 - .51 * loose) - tree.z * swirl,
              tree.y * (1 - .48 * loose) + tree.dy * gather,
              (tree.z + tree.dz * gather) * (1 - .51 * loose) + tree.x * swirl
            );
            const unfurl = Math.sin(Math.PI * fold);
            if (letter && fold > 0) {
              screen.x = mix(screen.x, letter.x, fold);
              screen.y = mix(screen.y, letter.y, fold) + unfurl * Math.sin(ice.phase) * scale * .17;
              letterGrain(letter, screen.x, screen.y, clock, fold);
            }
            const twinkle = .84 + .16 * Math.sin(clock * 2.5 + ice.phase);
            stamp(ice, (1.16 + tree.accent) * twinkle * (1 - .49 * gather) * (1 - fold),
              treeTints[tree.tint], 1.06 + tree.accent * .57 * (1 - fold));
            if (ice.sparkle) sparkle(screen.x, screen.y, 6 + tree.accent * 6 + ice.size * 3,
              (.24 + tree.accent * .63) * twinkle * (1 - .7 * gather) * (1 - fold));
            continue;
          }
          const wave = pulse ? smooth(1 - Math.abs(ice.reach - pulseRadius)/.35) : 0;
          const openOut = 1 + .078*wave;
          project(mix(ice.closedX, ice.x, bloom)*openOut,
            mix(ice.closedY, ice.y, bloom) + ice.flap * (flex + tide) - .13*wave*ice.reach,
            mix(ice.closedZ, ice.z, bloom)*openOut);
          if (collecting) {
            const seal = smooth((clock - greetingRelease - (letter?.at ?? .8) * .32) / 1.25);
            if (letter) {
              const curl = Math.sin(Math.PI * seal);
              screen.x = mix(letter.x, screen.x, seal) + curl * Math.cos(ice.phase) * scale * .11;
              screen.y = mix(letter.y, screen.y, seal) + curl * Math.sin(ice.phase) * scale * .24;
              letterGrain(letter, screen.x, screen.y, clock, 1 - seal);
            }
            stamp(ice, brightness * (letter ? seal : smooth((seal - .37) / .63)));
            continue;
          }
          stamp(ice, brightness * (1 + wave*.52), wave>.18 ? frostPink[ice.tint] : frost[ice.tint],
            1 + bloom * .11 + wave*.22);
          if (!ice.sparkle) continue;
          const flicker = (.5 + .5 * Math.sin(clock * 2.08 + ice.phase)) ** 7;
          sparkle(screen.x, screen.y, 5 + ice.size * (2.5 + 4.2 * flicker),
            brightness * (.20 + .64 * flicker + wave*.43), wave>.27 ? roseGlint : glint);
        }
      }

      const budGlow = reduced ? .23 : .23 * smooth(stemAge/.85);
      const lumen = fullyOpen ? 1 : budGlow + (1-budGlow)*smooth((bloomAge - .54)/4.05);
      if (lumen > 0) {
        for (const point of core) {
          project(point.x, point.y - (1 - lumen) * .11, point.z);
          stamp(point, lumen * 1.25, undefined, 1.12);
        }
        project(0, .225, 0);
        flowerCenter.x = screen.x; flowerCenter.y = screen.y;
        const radiance = reduced ? .80 : .82 + Math.sin(clock * 1.73) * .10;
        sparkle(screen.x, screen.y, scale * .46, radiance * lumen);
        sparkle(screen.x, screen.y, scale * .208, .73 * lumen);
        if (pulse) {
          const burst = smooth(replyAge/.13) * (1-smooth((replyAge-.25)/.82));
          sparkle(screen.x,screen.y,scale*.79,burst*.94,roseGlint);
          sparkle(screen.x,screen.y,scale*.36,burst*.84,roseGlint);
        }
      }

      if (treePhase) treeLights(clock);

      if (!reduced && bloomAge > 0 && bloomAge < 4.6) {
        for (const grain of pollen) {
          const age = (bloomAge - grain.birth) / grain.life;
          if (age <= 0 || age >= 1) continue;
          const bearing = grain.phase + age * .63;
          const reach = grain.r * (.35 + .74 * age);
          project(Math.cos(bearing) * reach, grain.y + age * .36, Math.sin(bearing) * reach);
          sparkle(screen.x, screen.y, grain.size * (1.4 + .82 * screen.magnification),
            .71 * grain.alpha * Math.sin(Math.PI * age) ** 1.55);
        }
      }
      iceMist(mistClock, true);
      snowHalo(haloClock, true);
      iceButterflies(flightClock, scale, width, true, reduced);
      ctx.globalAlpha = 1;
    }

    return {
      resize, draw, setGreeting, flowerCenter,
      greetingStart:treeFoldStart, greetingEnd:greetingRelease, budReady:budStart,
      get awake() {return bloomAt !== null;},
      get bloomEnd() {return bloomAt === null ? Infinity : bloomAt + bloomDuration;},
      get lakeAmount() {return lakeAmount;},
      receiveBlessing(age) {
        if (bloomAt === null) {
          bloomAt = Math.max(age,budStart);
          replyAt = bloomAt;
        } else {
          replyAt = Math.max(age,bloomAt);
        }
      },
      resetBlessing() {
        bloomAt = replyAt = null;
        flowerCenter.x = flowerCenter.y = null;
      }
    };
  };
})();
