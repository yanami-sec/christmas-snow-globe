(() => {
  const circle=Math.PI*2;
  const iceShell={
    shell:['#859cac','#b3c7cf','#cfdee4','#dde9eb','#f5f5ec'],
    orbit:['#c39866','#d9b583','#f0d4a6','#f8e7c5','#fff5da'],
    glint:['#fffdf5','#f0faff','#d4f0ffce','#c0dfe563','#a5cce61a','#a5cce600'],
    flare:['#fffdf5','#fff7e4','#ffe8bfe6','#ffd99866','#ffce7b19','#ffc26c00']
  };
  const roseQuartz={
    shell:['#9d858a','#bd9ca1','#dec3bf','#e8d5d0','#fff1e9'],
    orbit:['#935869','#b67580','#dc9a9b','#efbcaf','#ffe4d5'],
    glint:['#fff8f1','#f9e8e4','#eed5d5d1','#d7b4b768','#bd95991b','#bd959900'],
    flare:['#fff7ef','#ffeadf','#efc5bbe8','#e4a7a263','#c584911a','#c5849100']
  };
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const shellTurnRate=.145;

  function seeded(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  }

  function bloom(colors){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d');
    const paint=ctx.createRadialGradient(32,32,0,32,32,32);
    [0,.10,.21,.38,.62,1].forEach((position,i)=>paint.addColorStop(position,colors[i]));
    ctx.fillStyle=paint;ctx.fillRect(0,0,64,64);
    return canvas;
  }

  function grain(ctx,x,y,size,color,alpha){
    ctx.globalAlpha=alpha;
    ctx.fillStyle=color;
    ctx.fillRect(x-size*.5,y-size*.5,size,size);
  }

  function shine(ctx,sprite,x,y,diameter,alpha){
    ctx.globalAlpha=alpha;
    ctx.drawImage(sprite,x-diameter*.5,y-diameter*.5,diameter,diameter);
  }

  // Azimuth runs around the orb. The part with positive sine passes in front.
  function orbit(angle,r,out){
    const x=Math.cos(angle)*.994, y=Math.sin(angle)*.363;
    out.x=r*(x*.996+y*.088);
    out.y=r*(y*.996-x*.088-.014);
  }

  function foot(angle,r,strand,out){
    const drift=Math.sin(3*angle+strand*1.7)*.012+Math.cos(5*angle-strand)*.006;
    const spread=.706+strand*.012+drift;
    out.x=r*Math.cos(angle)*spread;
    out.y=r*(1.094+Math.sin(angle)*(.127+strand*.007)+
      .018*Math.sin(angle*2.0+strand*2.1)+drift*.27);
  }

  window.createTreeStardustShell=(stage,roseTheme=false)=>{
    function layer(name){
      const canvas=document.createElement('canvas');
      canvas.className='stardust-shell-'+name;
      canvas.setAttribute('aria-hidden','true');
      canvas.style.pointerEvents='none';
      stage.append(canvas);
      return canvas.getContext('2d');
    }
    const back=layer('back'),rim=layer('rim'),front=layer('front');
    if(!back||!rim||!front)return {resize(){},draw(){}};
    const palette=roseTheme?roseQuartz:iceShell;
    const silver=palette.shell,gold=palette.orbit;
    const iceBloom=bloom(palette.glint),amberBloom=bloom(palette.flare);
    // Leave two broad specular arcs on the rose shell while the rest recedes.
    function rimLight(angle){
      if(!roseTheme)return 1;
      const reflection=Math.cos(angle+2.16);
      return .46+.54*reflection**8;
    }
    const stars=[],surface=[],ringDust=[],baseDust=[];
    const head={},sample={};
    const frontBounds={};
    let radius=0,pixel=1,stillPainted=false,frontColor;

    function drawGrain(x,y,size,color,alpha,glowing){
      if(color!==frontColor){
        front.fillStyle=color;
        frontColor=color;
      }
      front.globalAlpha=roseTheme?Math.min(1,alpha*1.14):alpha;
      front.fillRect(x-size*.5,y-size*.5,size,size);
      if(glowing)shine(front,amberBloom,x,y,size*5,alpha*.73);
    }

    function resize({width,height,cx,cy,radius:nextRadius}){
      radius=nextRadius;
      if(!(radius>0))return;
      const left=Math.max(0,Math.floor(cx-radius*1.15)),top=Math.max(0,Math.floor(cy-radius*1.10));
      const w=Math.min(width,Math.ceil(cx+radius*1.15))-left;
      const h=Math.min(height,Math.ceil(cy+radius*1.30))-top;
      if(w<=0||h<=0)return;
      Object.assign(frontBounds,{x:left-cx,y:top-cy,w,h});
      const dpr=Math.min(window.devicePixelRatio||1,1.65);
      for(const ctx of [back,rim,front]){
        const {canvas}=ctx;
        const scale=ctx===front?Math.min(dpr,1.35):dpr;
        Object.assign(canvas.style,{inset:'auto',left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
        canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
        ctx.setTransform(canvas.width/w,0,0,canvas.height/h,
          (cx-left)*canvas.width/w,(cy-top)*canvas.height/h);
        ctx.globalCompositeOperation='lighter';
      }
      rim.canvas.style.transformOrigin=(cx-left)+'px '+(cy-top)+'px';
      stars.length=surface.length=0;
      frontColor=undefined;
      stillPainted=false;
      const r=radius,rng=seeded(2190497),scatter=()=>rng()+rng()+rng()-1.5;
      pixel=clamp(r/255,.70,1.55);
      const amount=clamp(r/265,.65,1.6);
      function dust(x,y,size,palette,alpha,ctx=back){
        grain(ctx,x,y,size*pixel,palette[Math.floor(rng()*palette.length)],alpha);
      }
      function rimFlare(x,y,size,warm,intensity,animate){
        const sprite=warm?amberBloom:iceBloom,diameter=size*pixel;
        shine(rim,sprite,x,y,diameter,intensity);
        if(animate)stars.push({x,y,diameter,sprite,phase:rng()*circle,rate:.6+rng()*1.1});
      }

      // Project grains onto a sphere so the centre thins naturally toward the tree.
      for(let i=0;i<2400*amount;i++){
        const z=2*rng()-1,angle=circle*rng(),distance=r*Math.sqrt(1-z*z);
        const bright=rng();
        dust(Math.cos(angle)*distance,Math.sin(angle)*distance,.32+bright*.65,silver,
          (.12+.42*(1-Math.abs(z)))*(.48+.52*bright));
      }
      // Fluctuating density and a narrow luminous core give the rim a granular edge.
      for(let i=0;i<4650*amount;i++){
        const angle=rng()*circle;
        const cluster=.53+.22*Math.cos(angle*9+.7)+.17*Math.sin(angle*21)+.08*Math.sin(angle*41+.9);
        const wing=rng()<.22;
        const distance=r*(.998+scatter()*(wing?.032:.009)+.0018*Math.sin(angle*31));
        const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance;
        const bright=rng()**2;
        dust(x,y,.37+bright*1.13,silver,((wing?.35:.58)*(.44+.56*cluster)+bright*.29)*rimLight(angle),rim);
      }
      for(let i=0;i<650*amount;i++){
        const angle=(i%2?Math.PI:0)+scatter()*1.18;
        const distance=r*(.979+scatter()*.062);
        const bright=rng()**3;
        dust(Math.cos(angle)*distance,Math.sin(angle)*distance,
          .4+bright*1.03,silver,(.13+.47*bright)*rimLight(angle),rim);
      }
      for(let i=0;i<198*amount;i++){
        const angle=(i+.88*rng())/(198*amount)*circle;
        const distance=r*(.997+scatter()*.014);
        const x=Math.cos(angle)*distance,y=Math.sin(angle)*distance;
        const size=3.7+14*rng()**2.7;
        const light=rimLight(angle);
        rimFlare(x,y,size,rng()<.13,(.41+rng()*.47)*light,i%8===0);
        if(size>9.5)shine(rim,iceBloom,x,y,size*pixel*3.0,.26*light);
      }

      // Nearly edge-on meridians leave faint, interrupted paths through the shell.
      for(const [narrow,tilt,opacity] of [[.746,-.102,.40],[.847,.142,.21]]){
        for(let i=0;i<980*amount;i++){
          const a=rng()*circle, cos=Math.cos(a),sin=Math.sin(a);
          const gap=.49+.51*Math.cos(a*3+.4)**2;
          const u=cos*narrow,v=sin*.995;
          dust(r*(u*Math.cos(tilt)-v*Math.sin(tilt))+scatter()*pixel,
            r*(u*Math.sin(tilt)+v*Math.cos(tilt))+scatter()*pixel,
            .40+rng()*.52,roseTheme?gold:silver,(.20+.77*rng())*gap*opacity,rim);
        }
      }

      back.globalAlpha=1;

      const motionRandom=seeded(591087);
      for(let i=0;i<175*amount;i++){
        const latitude=(motionRandom()*2-1)*.92;
        surface.push({
          latitude:latitude*r,
          width:Math.sqrt(1-latitude*latitude)*r,
          phase:motionRandom()*circle,
          size:pixel*(.8+motionRandom()**2*3.4),
          brightness:.25+motionRandom()*.65
        });
      }
      const ringRandom=seeded(819047);
      function makeDust(particles,count){
        particles.length=0;
        for(let i=0;i<count;i++){
          const bright=ringRandom()**2,strand=i%3;
          const fringe=i%6===0;
          const spread=fringe?.107:.052;
          particles.push({
            angle:ringRandom()*circle,
            phase:ringRandom()*circle,
            speed:.12+strand*.055+ringRandom()*.13,
            offset:(ringRandom()+ringRandom()-1)*spread,
            size:pixel*(.84+bright*1.75),
            brightness:(.40+bright*.57)*(fringe?.68:1),
            palette:1+Math.floor(ringRandom()*(gold.length-1)),
            glowing:i%11===0,
            strand
          });
        }
        // Additive blending allows the grains to share one fill color per group.
        particles.sort((a,b)=>a.palette-b.palette);
      }
      makeDust(ringDust,Math.round(1240*amount));
      makeDust(baseDust,Math.round(890*amount));
    }

    const satellites=[
      {a:2.43,size:12.0},{a:2.77,size:21.0},{a:2.98,size:11.0},
      {a:3.12,size:16.5},{a:3.48,size:23.0},{a:3.87,size:14.0}
    ];
    const tailRandom=seeded(584719);
    const tailDust=satellites.map(()=>Array.from({length:53},(_,i)=>({
      lag:tailRandom(),
      lifetime:.56+tailRandom()*1.15,
      offset:(tailRandom()+tailRandom()-1)*.17,
      size:.88+tailRandom()**2*2.2,
      color:gold[Math.floor(tailRandom()*gold.length)],
      glowing:i%4===0
    })));

    function drawRingDust(time){
      for(const dust of ringDust){
        const a=dust.angle+time*dust.speed;
        const depth=(1+Math.sin(a))*.5;
        const clusters=.50+.50*(.5+.5*Math.sin(a*5-time*.74+dust.strand*.7))**2;
        const flicker=.72+.28*Math.sin(time*2.25+dust.phase)**2;
        const drift=radius*dust.offset*(.87+.29*Math.sin(time*1.15+dust.phase));
        orbit(a,radius+drift,sample);
        const lane=(dust.strand-1)*radius*.020;
        drawGrain(sample.x,sample.y+drift*.54+lane,dust.size*(.96+depth*.30),
          gold[dust.palette],dust.brightness*flicker*clusters*(.47+.53*depth),dust.glowing);
      }
      for(const dust of baseDust){
        const a=dust.angle-time*dust.speed*.46;
        foot(a,radius,dust.strand,sample);
        const flicker=.65+.35*Math.sin(time*1.8+dust.phase)**2;
        const drift=dust.offset*radius,cluster=.67+.33*Math.sin(a*3+time*.62)**2;
        const size=dust.glowing?Math.max(1.8,dust.size*1.5):dust.size*1.12;
        drawGrain(sample.x+drift*Math.cos(a),sample.y+drift*.52,size,gold[dust.palette],
          dust.brightness*flicker*cluster*(.77+.20*Math.sin(a)),dust.glowing);
      }
    }

    function draw(time,reduced){
      if(radius<=0||(reduced&&stillPainted))return;
      const angle=(reduced?0:time*shellTurnRate)%circle;
      rim.canvas.style.transform='rotate('+angle+'rad)';
      const {x,y,w,h}=frontBounds;
      front.clearRect(x,y,w,h);
      stillPainted=reduced;
      const t=reduced?7:time;
      const cos=Math.cos(angle),sin=Math.sin(angle);
      for(const star of stars){
        const pulse=(.5+.5*Math.sin(t*star.rate+star.phase))**5;
        const diameter=star.diameter*(1.02+pulse*.26);
        if(pulse<.035)continue;
        const x=star.x*cos-star.y*sin;
        const y=star.x*sin+star.y*cos;
        shine(front,star.sprite,x,y,diameter,pulse*.73);
      }
      for(const mote of surface){
        const longitude=mote.phase+t*.34;
        const depth=Math.cos(longitude);
        const x=mote.width*Math.sin(longitude);
        const y=mote.latitude*.978-mote.width*depth*.208;
        const gain=mote.brightness*(.15+.75*Math.max(0,depth));
        const size=mote.size*(.85+.26*depth);
        if(gain<.12)continue;
        shine(front,iceBloom,x,y,size,gain);
      }
      drawRingDust(t);
      for(const [i,star] of satellites.entries()){
        const a=star.a+(t-7)*(.079+i*.0008);
        orbit(a,radius,head);
        const side=Math.abs(Math.cos(a)),depth=(1+Math.sin(a))*.5;
        const gain=.08+.92*Math.max(depth**2,side**3);
        const diameter=star.size*pixel*(1.15+.08*Math.sin(t*1.25+i));
        const tail=.38+.29*(star.size/23);
        for(const dust of tailDust[i]){
          const age=(dust.lag+t/dust.lifetime)%1;
          const aDust=a-age*tail;
          orbit(aDust,radius,sample);
          const drift=radius*dust.offset*age;
          const alpha=gain*(1-age)**.92*Math.min(1,age*15);
          drawGrain(sample.x+drift*Math.cos(aDust),sample.y+drift*.66,
            dust.size*pixel*(1-.37*age),dust.color,alpha,dust.glowing);
        }
        const halo=diameter*2;
        shine(front,amberBloom,head.x,head.y,halo,gain*.29);
        shine(front,amberBloom,head.x,head.y,diameter,gain*.97);
      }
      front.globalAlpha=1;
    }
    return {resize,draw};
  };
})();
