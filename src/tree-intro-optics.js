(() => {
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};

  function makeGlow(ice=false,roseTheme=false){
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=144;
    const ctx=sprite.getContext('2d');
    const glow=ctx.createRadialGradient(72,72,0,72,72,72);
    glow.addColorStop(0,roseTheme?'#fff4f5':ice?'#f1fff5':'#fff7d9');
    glow.addColorStop(.10,roseTheme?'#ffc4d9d0':ice?'#bdffedcc':'#ffe2a5c2');
    glow.addColorStop(.32,roseTheme?'#e87ca56b':ice?'#80ead06c':'#f9a04665');
    glow.addColorStop(.63,roseTheme?'#ca467b22':ice?'#42baad21':'#ef78361e');
    glow.addColorStop(1,ice?'#56b4b100':'#e66b2300');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,144,144);
    return sprite;
  }

  // The wish rises from the actual upstairs window. Sample the curled path once
  // so both its tapered tail and the lingering sparks travel the same curve.
  function windowTrail(ctx,origin,width,height,gold,ice,roseTheme){
    const {x,y}=origin;
    const s=Math.min(width,height),horizon=y-height*.10;
    const bendX=Math.max(width*.062,x-width*.038);
    const curves=[
      [[x,y],[x+width*.034,y-height*.014],[bendX+width*.073,horizon+height*.074],[bendX,horizon]],
      [[bendX,horizon],[bendX-width*.14,horizon-height*.14],[width*.18,height*.19],
        [width*.425,height*(width/height<.86?.160:.154)]]
    ];
    const trail=[];
    for(const [a,b,c,d] of curves){
      for(let i=0;i<=96;i++){
        if(i===0&&trail.length)continue;
        const t=i/96,k=1-t;
        trail.push({x:k*k*k*a[0]+3*k*k*t*b[0]+3*k*t*t*c[0]+t*t*t*d[0],
          y:k*k*k*a[1]+3*k*k*t*b[1]+3*k*t*t*c[1]+t*t*t*d[1]});
      }
    }
    const dust=Array.from({length:137},(_,i)=>({
      phase:(i*.61803399)%1,side:Math.sin(i*73.713),wave:i*2.39996,size:.35+1.2*((i*.754878)%1)**3
    }));
    return age=>{
      const t=clamp((age+.4)/3.30);
      const head=(t*(.8+.2*t))*1.27, last=trail.length-1;
      const power=smooth((age+.4)/.40)*(1-smooth((age-2.32)/.67));
      if(power<=.002)return;
      const cold=smooth((head-.54)/.38);
      const sprite=cold>.56?ice:gold;
      const sample=pos=>trail[Math.round(clamp(pos)*last)];
      // Draw short sections: the oldest filament thins into free-floating dust.
      for(let j=23;j>=0;j--){
        const older=head-(j+1)*.011,newer=head-j*.011;
        if(newer<=0||older>=1)continue;
        const a=sample(older),b=sample(newer),fade=1-j/24;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.lineCap='round';ctx.strokeStyle=roseTheme?'#ffc2d6':newer>.74?'#b0f7dc':'#ffd18b';
        ctx.lineWidth=Math.max(.6,s*.0024*fade);ctx.globalAlpha=power*fade*fade*.86;ctx.stroke();
      }
      for(const speck of dust){
        const back=speck.phase,along=head-.34*back;
        if(along<0||along>1)continue;
        const p=sample(along),spread=s*(.0017+.020*back*back);
        ctx.globalAlpha=power*(1-back)*(.52+.4*Math.sin(age*4+speck.wave)**2);
        ctx.fillStyle=roseTheme?'#ffe0e9':along>.74?'#d1ffed':'#ffe0a1';
        ctx.fillRect(p.x+spread*speck.side,p.y+spread*Math.sin(speck.wave+age*.7)+back*back*s*.015,
          speck.size,speck.size);
      }
      if(head>=1)return;
      const p=sample(head),size=s*(.042+.012*Math.sin(t*Math.PI));
      ctx.globalAlpha=power*(1-smooth((head-.94)/.06));
      ctx.drawImage(sprite,p.x-size/2,p.y-size/2,size,size);
      ctx.drawImage(sprite,p.x-size*.56,p.y-size*.035,size*1.12,size*.07);
    };
  }

  function reflectedCurtain(ctx,{creekPath,creekBounds},viewWidth,viewHeight){
    const left=Math.max(0,Math.floor(creekBounds.left)),top=Math.max(0,Math.floor(creekBounds.top));
    const w=Math.min(viewWidth,Math.ceil(creekBounds.right))-left;
    const h=Math.min(viewHeight,Math.ceil(creekBounds.bottom))-top;
    if(w<1||h<1)return null;
    const image=document.createElement('canvas');
    image.width=w;image.height=h;
    const ice=image.getContext('2d');
    ice.translate(-left,-top);ice.clip(creekPath);ice.translate(left,top);
    const wash=ice.createLinearGradient(0,0,w,h*.23);
    wash.addColorStop(0,'#5fb89e1c');wash.addColorStop(.55,'#61d9bd49');wash.addColorStop(1,'#69b7e93b');
    ice.fillStyle=wash;ice.fillRect(0,0,w,h);
    // Wind-etched horizontal facets break up the reflection more towards the viewer.
    let seed=16768;
    const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let row=0;row<h;row+=1.4){
      const depth=row/h,turn=.55+.22*Math.sin(4.6*depth-.65);
      for(let k=0;k<9;k++){
        const x=noise(),length=(.009+.075*noise())*(.4+depth);
        const gleam=Math.exp(-((x-turn)**2)/.044);
        ice.globalAlpha=(.06+.51*gleam*noise())*(.5+.5*depth);
        ice.fillStyle=k%4===0?'#e0f5ce':'#8beaef';
        ice.fillRect(w*x,row+noise(),Math.max(1,length*w),.5+depth*.75);
      }
    }
    return age=>{
      for(let i=0;i<16;i++){
        const y=Math.floor(h*i/16),section=Math.floor(h*(i+1)/16)-y;
        const delay=i/16*.88;
        const power=smooth((age-2.4-delay)/1.55)*(1-smooth((age-6.65-delay)/2.15));
        if(section&&power>.001){
          ctx.globalAlpha=power;
          ctx.drawImage(image,0,y,w,section,left,top+y,w,section);
        }
      }
    };
  }

  function makeCrownLight(stage,halo){
    const glare=document.createElement('canvas');
    glare.className='crown-light';
    glare.setAttribute('aria-hidden','true');
    glare.width=glare.height=256;
    const light=glare.getContext('2d');
    light.translate(128,128);
    light.globalCompositeOperation='lighter';
    light.globalAlpha=.60;
    light.drawImage(halo,-127,-127,254,254);
    light.globalAlpha=.90;
    light.drawImage(halo,-51,-51,102,102);
    for(const [angle,reach,thickness,alpha] of [[-.16,125,4.8,.77],[1.42,88,3.9,.66],[-.96,68,2.6,.39],[.63,59,2.2,.29]]){
      light.save();
      light.rotate(angle);
      const ray=light.createLinearGradient(-reach,0,reach,0);
      ray.addColorStop(0,'#ffa0cb00');
      ray.addColorStop(.26,'#ffaac655');
      ray.addColorStop(.46,'#ffdcedd8');
      ray.addColorStop(.50,'#fffaf6');
      ray.addColorStop(.54,'#ffdcedd8');
      ray.addColorStop(.74,'#ffaac655');
      ray.addColorStop(1,'#ffa0cb00');
      light.fillStyle=ray;
      light.globalAlpha=alpha;
      light.beginPath();
      light.moveTo(-reach,0);
      light.quadraticCurveTo(-13,-thickness*.38,0,-thickness);
      light.quadraticCurveTo(13,-thickness*.38,reach,0);
      light.quadraticCurveTo(13,thickness*.38,0,thickness);
      light.quadraticCurveTo(-13,thickness*.38,-reach,0);
      light.fill();
      light.restore();
    }
    const core=light.createRadialGradient(0,0,0,0,0,17);
    core.addColorStop(0,'#ffffff');
    core.addColorStop(.26,'#fffaf8');
    core.addColorStop(.56,'#ffd9e9aa');
    core.addColorStop(1,'#ffc6df00');
    light.globalAlpha=1;
    light.fillStyle=core;
    light.fillRect(-17,-17,34,34);
    stage.append(glare);
    return glare;
  }

  window.createTreeIntroOptics=(stage,{
    meteors,impactAt,impactPoint,crownY,cometAt,spiralFoot,spiralTip,revealDirection,firstBurst,roseTheme=false
  })=>{
    const canvas=document.createElement('canvas');
    canvas.className='intro-optics';
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx)return {resize(){},draw(){}};
    stage.append(canvas);
    const halo=makeGlow(false,roseTheme);
    const crownLight=roseTheme?makeCrownLight(stage,halo):null;
    const crownTip={x:0,y:0};
    const fireworks=roseTheme?null:window.createTreeFireworks(ctx,firstBurst);
    const points=Array.from({length:24},()=>({x:0,y:0}));
    const normals=points.map(()=>({x:0,y:0}));
    const world={x:0,y:0,z:0};
    const center={x:0,y:0};
    let width=0,height=0,short=0,painted=false,wish=null,reflection=null,iceHalo;

    function resize(village){
      width=stage.clientWidth;height=stage.clientHeight;
      if(!width||!height)return;
      short=Math.min(width,height);
      const attic=village?.attic;
      const origin=village?.wishOrigin??(attic&&{x:attic.x+attic.width/2,y:attic.y+attic.height/2});
      wish=origin?windowTrail(ctx,origin,width,height,halo,iceHalo??=makeGlow(true,roseTheme),roseTheme):null;
      reflection=village?.creekPath?reflectedCurtain(ctx,village,width,height):null;
      const resolution=Math.min(1.25,devicePixelRatio||1,1440/Math.max(width,height));
      canvas.width=Math.max(1,Math.round(width*resolution));
      canvas.height=Math.max(1,Math.round(height*resolution));
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      ctx.globalCompositeOperation='lighter';
      painted=false;
    }

    function bloom(x,y,w,h,strength){
      ctx.globalAlpha=strength;
      ctx.drawImage(halo,x-w/2,y-h/2,w,h);
    }

    function ribbon(count,thickness,bright,edge,opacity){
      const head=points[0], tail=points[count-1];
      if(Math.hypot(head.x-tail.x,head.y-tail.y)<1)return;
      const color=ctx.createLinearGradient(head.x,head.y,tail.x,tail.y);
      color.addColorStop(0,bright);
      color.addColorStop(.35,edge);
      color.addColorStop(1,'#ff983400');
      ctx.globalAlpha=opacity;
      ctx.fillStyle=color;
      ctx.beginPath();
      for(let i=0;i<count;i++){
        const width=thickness*(1-i/(count-1))**1.13;
        const p=points[i],n=normals[i];
        if(i===0)ctx.moveTo(p.x+n.x*width,p.y+n.y*width);
        else ctx.lineTo(p.x+n.x*width,p.y+n.y*width);
      }
      for(let i=count-1;i>=0;i--){
        const width=thickness*(1-i/(count-1))**1.13;
        const p=points[i],n=normals[i];
        ctx.lineTo(p.x-n.x*width,p.y-n.y*width);
      }
      ctx.closePath();
      ctx.fill();
    }

    function tail(count,strength,size){
      if(strength<.012)return;
      for(let i=0;i<count;i++){
        const a=points[Math.max(0,i-1)],b=points[Math.min(count-1,i+1)];
        const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
        normals[i].x=-dy/length;
        normals[i].y=dx/length;
      }
      const {x,y}=points[0], scale=short*size;
      bloom(x,y,scale*.15,scale*.15,strength*.69);
      ribbon(count,scale*.020,roseTheme?'#ffafc998':'#ffb96798',roseTheme?'#de558757':'#e65b2957',strength*.57);
      ribbon(count,scale*.010,roseTheme?'#ffe7edef':'#fff3b7ef',roseTheme?'#ff9ebb77':'#ffab5677',strength*.88);
      ribbon(count,Math.max(.6,scale*.0045),'#ffffff',roseTheme?'#ffd4dec7':'#ffdf9fc7',strength);
      bloom(x,y,scale*.052,scale*.041,strength*.94);
    }

    function approach(time,project){
      const {meteorStart,sampleMeteor}=meteors;
      const headTime=Math.min(time,impactAt);
      const charge=.68+.32*smooth((headTime-meteorStart)/(impactAt-meteorStart));
      const strength=charge*smooth((time-meteorStart)/.11)*(1-smooth((time-impactAt)/.16));
      const span=Math.min(.31,headTime-meteorStart);
      for(const direction of [-1,1]){
        for(let i=0;i<points.length;i++){
          sampleMeteor(headTime-span*i/(points.length-1),direction,world);
          project(world.x,world.y,world.z,points[i]);
        }
        tail(points.length,strength,.80);
      }
    }

    function collision(age,project){
      project(...impactPoint,center);
      const {x,y}=center;
      const core=Math.exp(-((age-.065)**2)/.011);
      const size=short;
      bloom(x,y,size*(.21+age*.60),size*(.21+age*.60),core*.92);
      bloom(x,y,size*(.64+age*.95),size*.024,core*.68);
      bloom(x,y,size*.031,size*.33,core*.31);
      const ring=smooth(age/.065)*(1-smooth((age-.12)/.37));
      if(ring<.015)return;
      const radius=size*(.016+.190*(1-(1-clamp(age/.57))**2));
      for(const echo of [0,1]){
        ctx.beginPath();
        ctx.ellipse(x,y+age*short*.017,radius*(echo?.74:1),radius*(echo?.46:.38),-.17,0,Math.PI*2);
        ctx.lineWidth=Math.max(.6,short*(echo?.0015:.0025));
        ctx.strokeStyle=echo?'#ffd69b':'#ffb658';
        ctx.globalAlpha=ring*(echo?.41:.72);
        ctx.stroke();
      }
    }

    function drawnTrack(frame,project){
      const front=clamp(frame.trail), strength=1-frame.orbit;
      const origin=revealDirection>0?0:1;
      const length=Math.abs(front-origin);
      if(length<=.001||strength<=.02)return;
      const steps=Math.max(2,Math.ceil(length*112));
      ctx.beginPath();
      for(let i=0;i<=steps;i++){
        const [x,y,z]=cometAt(origin+(front-origin)*i/steps);
        project(x,y,z,center);
        if(i===0)ctx.moveTo(center.x,center.y);
        else ctx.lineTo(center.x,center.y);
      }
      ctx.lineJoin='round';
      ctx.lineCap='round';
      ctx.lineWidth=Math.max(1.5,short*.0062);
      ctx.strokeStyle=roseTheme?'#e787a7':'#77bef0';
      ctx.globalAlpha=strength*.21;
      ctx.stroke();
      ctx.lineWidth=Math.max(.65,short*.0017);
      ctx.strokeStyle=roseTheme?'#ffe0e9':'#ddf3ff';
      ctx.globalAlpha=strength*.53;
      ctx.stroke();
    }

    function spiral(frame,project){
      const start=frame.trail;
      if(start<spiralFoot||start>spiralTip)return;
      const behind=revealDirection>0?start-spiralFoot:spiralTip-start;
      const reach=Math.min(behind,.138);
      const count=17;
      for(let i=0;i<count;i++){
        const [x,y,z]=cometAt(start-revealDirection*reach*i/(count-1));
        project(x,y,z,points[i]);
      }
      tail(count,frame.trailAlpha*.94,.54);
    }

    function draw(frame,project){
      if(!short)return;
      const time=frame.time;
      if(crownLight){
        const gathered=1-smooth((frame.burst-.025)/.30);
        const strength=frame.crown*gathered;
        crownLight.style.opacity=clamp(strength*(.86+.13*frame.crownFlash));
        if(strength>.005){
          project(0,crownY,.14,center);
          project(0,crownY+.515,.14,crownTip);
          const beat=frame.reduce?1:1+.045*Math.sin(time*2.1);
          const diameter=Math.max(short*.23,Math.abs(crownTip.y-center.y)*8.8)*beat*(1+.12*clamp(frame.crownFlash));
          crownLight.style.transform='translate3d('+(center.x-96).toFixed(2)+'px,'+
            (center.y-96).toFixed(2)+'px,0) scale('+(diameter/192).toFixed(3)+')';
        }
      }
      const opening=frame.drawing&&!frame.reduce&&(frame.orbit<.98||meteors&&time<impactAt+.54);
      const celebrating=fireworks&&!frame.reduce&&time>=fireworks.start&&time<fireworks.end;
      const sending=wish&&!frame.reduce&&frame.flightAge>-.4&&frame.flightAge<2.99;
      const reflecting=reflection&&!frame.reduce&&frame.flightAge>2.4&&frame.flightAge<9.68;
      const active=opening||celebrating||sending||reflecting;
      if(!active&&!painted)return;
      ctx.clearRect(0,0,width,height);
      painted=active;
      if(!active)return;
      if(opening){
        if(meteors){
          if(time>=meteors.meteorStart&&time<impactAt+.16)approach(time,project);
          if(time>=impactAt&&time<impactAt+.54)collision(time-impactAt,project);
        }
        if(!meteors||time>=impactAt+.12){
          drawnTrack(frame,project);
          spiral(frame,project);
        }
      }
      if(celebrating)fireworks.draw(time,width,height);
      if(sending)wish(frame.flightAge);
      if(reflecting)reflection(frame.flightAge);
      ctx.globalAlpha=1;
    }

    return {resize,draw};
  };
})();
