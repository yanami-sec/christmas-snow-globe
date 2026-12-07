(() => {
  const TAU=2*Math.PI;
  const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
  const themes=[
    {
      stars:['#808b9b','#aabcc4','#b9cbd0','#d6e2e1','#dfc89c','#e1e5e5'],
      fog:'#384441',
      desktop:[[-.16,.81],[.32,.78],[.06,.21],[.44,-.11]],
      mobile:[[-.14,.77],[.28,.61],[-.06,.17],[.50,-.08]]
    },
    {
      stars:['#688193','#84a1b2','#81afbb','#a6cad2','#b2ccd8','#d9e3e5'],
      fog:'#354655',
      desktop:[[.61,1.14],[1.13,.84],[.76,.48],[1.13,.10]],
      mobile:[[.63,1.10],[1.02,.85],[.78,.52],[1.10,.22]]
    }
  ];
  function randomFrom(seed){
    return ()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
  }

  function glowSprite(color){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d');
    const glow=ctx.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,color);
    glow.addColorStop(.35,color+'83');
    glow.addColorStop(.70,color+'28');
    glow.addColorStop(1,color+'00');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,64,64);
    return canvas;
  }

  function snowCrystal(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=48;
    const ctx=canvas.getContext('2d');
    ctx.translate(24,24);
    ctx.strokeStyle='#ffedf6';
    ctx.lineWidth=1.85;
    ctx.lineCap='round';
    ctx.beginPath();
    for(let arm=0;arm<6;arm++){
      ctx.moveTo(0,0);ctx.lineTo(0,-19);
      for(const joint of [9,14]){
        ctx.moveTo(-4,-joint-3);ctx.lineTo(0,-joint);ctx.lineTo(4,-joint-3);
      }
      ctx.rotate(TAU/6);
    }
    ctx.stroke();
    return canvas;
  }

  function ribbonPoint(path,t,lane,spread,out){
    const [a,b,c,d]=path;
    const v=1-t, vv=v*v, tt=t*t;
    const x=a[0]*vv*v+3*b[0]*vv*t+3*c[0]*v*tt+d[0]*tt*t;
    const y=a[1]*vv*v+3*b[1]*vv*t+3*c[1]*v*tt+d[1]*tt*t;
    const dx=(b[0]-a[0])*vv+2*(c[0]-b[0])*v*t+(d[0]-c[0])*tt;
    const dy=(b[1]-a[1])*vv+2*(c[1]-b[1])*v*t+(d[1]-c[1])*tt;
    const length=Math.hypot(dx,dy)||1;
    const drift=lane*spread;
    out.x=x-dy/length*drift;
    out.y=y+dx/length*drift;
  }

  window.createParticleGalaxy=(host,treeRadius,zoom,roseTheme=false,visitSnowflake)=>{
    const sky=document.createElement('canvas');
    const current=document.createElement('canvas');
    host.append(sky,current);
    const base=sky.getContext('2d'), live=current.getContext('2d');
    if(!base||!live)return {resize(){},draw(){}};
    const palettes=roseTheme?[]:themes.map(theme=>({
      ...theme,fogSprite:glowSprite(theme.fog),halos:theme.stars.map(glowSprite)
    }));
    const motes=[],wideGlints=[],flakes=[];
    const sparkHalo=glowSprite(roseTheme?'#e6d7d1':'#d2e3ed'),sweepFog=glowSprite(roseTheme?'#ab7c83':'#8bacc4');
    const roseGlint=roseTheme?glowSprite('#ffc2dc'):null;
    const snowSprites=roseTheme?[glowSprite('#ffedf6'),snowCrystal()]:[];
    const sweepColors=roseTheme?['#a2868b','#bc9ca1','#d5b8b8','#e3d4cf','#f5e9db']:
      ['#92abc1','#adbdcb','#cbdde5','#e7eef3','#f5efe1'];
    const fieldStars=roseTheme?['#ef9fbb','#c6aabd']:['#a6c6ef','#c9dcff'];
    const randomSweep=randomFrom(921716);
    const sweepGrains=Array.from({length:1120},(_,i)=>({
      lag:randomSweep(),
      lane:(randomSweep()+randomSweep()+randomSweep()-1.5)*(i%5===0?.39:i%4===0?2.1:1.13),
      slip:(randomSweep()-.5)*.19,wisp:i%3,
      seed:randomSweep(),light:.19+randomSweep()*.75,
      size:.46+randomSweep()*1.27,glint:i%57===0,color:sweepColors[i%sweepColors.length]
    }));
    const point={x:0,y:0};
    let width=0,height=0,spread=0,last=-Infinity,treeCenterX=0,snowText=null;
    let sweepPath=[],sweepScale=0,shadow=new Float32Array(0),portrait=false;
    let paintedAt=0,snowTime=0,snowReduced=false,snowPhase=-1,snowScroll=0;
    let caught=null,holdCanvas=null,holdContext=null,holdFrame=0;
    const holdExtent=128,tapTime=280,openTime=670,releaseTime=460;

    function resize(nextWidth,nextHeight,treeLayout,greetingBounds){
      if(greetingBounds){
        snowText={
          x:greetingBounds.left+greetingBounds.width*.5,
          y:greetingBounds.top+greetingBounds.height*.5,
          rx:Math.max(1,greetingBounds.width*.47),
          ry:Math.max(1,Math.min(113,greetingBounds.height*.42))
        };
      }
      if(nextWidth<1||nextHeight<1||nextWidth===width&&nextHeight===height)return;
      clearHold();
      width=nextWidth;height=nextHeight;
      const short=Math.min(width,height),compact=width/height<.80;
      spread=short*(compact?.112:.109);
      portrait=compact;
      sweepScale=short*(compact?.145:.121);
      sweepPath=(compact?[[-.10,.66],[.25,.63],[.72,.41],[1.10,.30]]:
        [[-.08,.70],[.24,.64],[.72,.41],[1.09,.27]]).map(([x,y])=>[x*width,y*height]);
      const unit=treeLayout?.unit??height*.141*zoom/Math.max(1,.626*height/width);
      treeCenterX=treeLayout?.cx??width*.5;
      const treeCenterY=treeLayout?.cy??height*.5;
      shadow=new Float32Array(height+1);
      for(let y=0;y<height;y++){
        const level=2.79+(treeCenterY-y)/unit;
        if(level>.26&&level<5.20)shadow[y]=treeRadius(level)*unit;
      }
      const scale=Math.min(devicePixelRatio||1,1.25,1920/Math.max(width,height));
      sky.width=Math.max(1,Math.round(width*scale));
      sky.height=Math.max(1,Math.round(height*scale));
      base.setTransform(sky.width/width,0,0,sky.height/height,0,0);
      const liveScale=Math.min(1,1250/Math.max(width,height));
      current.width=Math.max(1,Math.round(width*liveScale));
      current.height=Math.max(1,Math.round(height*liveScale));
      live.setTransform(current.width/width,0,0,current.height/height,0,0);
      motes.length=wideGlints.length=flakes.length=0;last=-Infinity;
      const random=randomFrom(764791);

      // The distant field stays sparse behind the foreground tree.
      const count=roseTheme?Math.min(1000,Math.round(width*height/1600)):compact?330:690;
      for(let i=0;i<count;i++){
        const x=random()*width,y=random()*height,bright=random();
        if(roseTheme){
          const size=.42+bright**4*1.7;
          base.fillStyle=fieldStars[i%7===0?0:1];
          base.globalAlpha=.18+random()*.28;
          base.fillRect(x,y,size,size);
          if(i%8===0)wideGlints.push({x,y,phase:i*2.39,size:4+size*4});
          continue;
        }
        const size=.33+bright*bright*1.10;
        base.fillStyle=fieldStars[i%5===0?0:1];
        base.globalAlpha=.15+bright*.40;
        base.fillRect(x,y,size,size);
      }
      if(roseTheme){
        const scatter=randomFrom(388159);
        const flakeCount=Math.min(550,Math.max(110,Math.round(width*height/(compact?2400:2700))));
        for(let i=0;i<flakeCount;i++){
          const depth=scatter();
          const crystal=i%8===0;
          flakes.push({
            x:scatter()*width,offset:scatter()*(height+32),phase:scatter()*TAU,
            drift:4+depth*12,speed:22+depth*52,opacity:.29+depth*.37,
            size:crystal?6+depth*9.5:1.6+depth*3.9,
            sprite:snowSprites[crystal?1:0]
          });
        }
      }
      for(const theme of palettes){
        const path=(compact?theme.mobile:theme.desktop).map(([x,y])=>[x*width,y*height]);
        base.globalCompositeOperation='lighter';
        // Draw a soft, irregular bed from diffuse particles under the sharp stars.
        for(let i=0;i<48;i++){
          const t=(i+random())/48;
          ribbonPoint(path,t,(random()-.5)*2.3,spread,point);
          const size=short*(.075+random()*.23);
          base.globalAlpha=.025+random()*.12;
          base.drawImage(theme.fogSprite,point.x-size/2,point.y-size/2,size,size);
        }
        const density=compact?1770:3250;
        for(let i=0;i<density;i++){
          const t=random();
          const filament=Math.sin(t*13+.7)*.34+(i%3-1)*.43;
          const cloud=(random()+random()+random()-1.5)*(i%7===0?2.44:1.07);
          const variation=.58+.36*Math.sin(t*12+1.5)**2;
          ribbonPoint(path,t,(filament+cloud)*variation,spread,point);
          const strength=random(), color=Math.floor(random()*theme.stars.length);
          const light=.56+.44*Math.sin(t*17+1.3)**2;
          const size=.45+strength*strength*(compact?1.24:1.56);
          base.globalAlpha=(.11+strength*.46)*light;
          base.fillStyle=theme.stars[color];
          base.fillRect(point.x,point.y,size,size);
          if(strength>.973){
            const halo=size*(5+random()*4);
            base.globalAlpha=.27+random()*.29;
            base.drawImage(theme.halos[color],point.x-halo/2,point.y-halo/2,halo,halo);
          }
        }
        for(let i=0;i<(compact?24:46);i++){
          const color=i%theme.stars.length;
          motes.push({path,phase:random(),lane:(random()-.5)*1.7,
            rate:.010+random()*.019,flicker:random()*TAU,size:2.8+random()*5,
            hue:theme.stars[color],halo:theme.halos[color],cross:i%9===0});
        }
      }
      base.globalAlpha=1;
      base.globalCompositeOperation='source-over';
      live.globalCompositeOperation='lighter';
    }

    function visibleBehindTree(x,y){
      const half=shadow[Math.round(y)]||0;
      if(!half)return 1;
      const edge=smooth((Math.abs(x-treeCenterX)-half+sweepScale*.15)/(sweepScale*.61));
      return .018+.982*edge;
    }

    function sweep(phase){
      const front=-.10+1.61*phase*(.82+phase*(.48-.30*phase));
      const glow=smooth(phase/.19)*(1-smooth((phase-.73)/.27));
      const length=portrait?.68:.50;
      // Cache the star field below this pass and draw only the travelling dust.
      for(let i=0;i<16;i++){
        const lag=i/16, t=front-lag*length;
        if(t<0||t>1)continue;
        const along=smooth(t/.12)*(1-smooth((t-.88)/.12));
        ribbonPoint(sweepPath,t,.19*Math.sin(t*13.2+phase*2),sweepScale,point);
        const visible=visibleBehindTree(point.x,point.y);
        const size=sweepScale*(1.0+lag*.15);
        live.globalAlpha=glow*along*visible*(.105-.064*lag);
        live.drawImage(sweepFog,point.x-size/2,point.y-size/2,size,size);
      }
      const count=portrait?680:sweepGrains.length;
      for(let i=0;i<count;i++){
        const grain=sweepGrains[i],t=front-grain.lag*length+grain.slip*(phase+.28);
        if(t<0||t>1)continue;
        const along=smooth(t/.10)*(1-smooth((t-.90)/.10));
        const lane=grain.lane*(.62+.35*grain.lag)+
          (grain.wisp-1)*.32+.26*Math.sin(t*13.2+phase*2.1+grain.wisp*1.4);
        ribbonPoint(sweepPath,t,lane,sweepScale,point);
        const visible=visibleBehindTree(point.x,point.y);
        const twinkle=.69+.31*Math.sin(phase*16+grain.seed*32)**2;
        const taper=smooth((1-grain.lag)/(portrait?.25:.36));
        const strength=glow*along*visible*taper*twinkle*grain.light;
        live.fillStyle=grain.color;
        live.globalAlpha=strength;
        live.fillRect(point.x-grain.size/2,point.y-grain.size/2,grain.size,grain.size);
        if(grain.glint){
          const halo=grain.size*6.6;
          live.globalAlpha=strength*.64;
          live.drawImage(sparkHalo,point.x-halo/2,point.y-halo/2,halo,halo);
        }
      }
    }

    function drawSnow(time,scrollTop){
      const period=height+32;
      for(const flake of flakes){
        const x=flake.x+Math.sin(time*.63+flake.phase)*flake.drift;
        const y=((flake.offset+time*flake.speed)%period+period)%period-16;
        flake.screenX=x;flake.screenY=y;
        if(caught?.flake===flake)continue;
        let opacity=flake.opacity;
        if(snowText){
          const dx=(x-snowText.x)/snowText.rx;
          const dy=(y-snowText.y+scrollTop)/snowText.ry;
          opacity*=.38+.62*smooth((dx*dx+dy*dy-.45)/.65);
        }
        const half=flake.size*.5;
        live.globalAlpha=opacity;
        live.drawImage(flake.sprite,x-half,y-half,flake.size,flake.size);
      }
    }

    function draw(now,time,reduced,phase,scrollTop=0){
      const sweeping=!reduced&&phase>=0&&phase<1;
      const frameInterval=roseTheme?32:84;
      if(width===0||reduced&&last===Infinity||!sweeping&&!reduced&&now-last<frameInterval&&last!==Infinity)return;
      last=reduced?Infinity:now;
      paintedAt=now;snowTime=time;snowReduced=reduced;snowPhase=phase;snowScroll=scrollTop;
      live.clearRect(0,0,width,height);
      for(const glint of wideGlints){
        const flash=(.5+.5*Math.sin(time*.96+glint.phase))**5;
        if(flash<.04)continue;
        const {size}=glint;
        const x=glint.x+Math.cos(time*.38+glint.phase)*3.1;
        const y=glint.y+Math.sin(time*.29+glint.phase)*4.2;
        live.globalAlpha=flash*.55;
        live.drawImage(roseGlint,x-size*.5,y-size*.5,size,size);
      }
      for(const mote of motes){
        const t=(mote.phase+time*mote.rate)%1;
        const edge=Math.min(1,t*15,(1-t)*15);
        const twinkle=.56+.44*Math.sin(time*1.42+mote.flicker)**2;
        const size=mote.size*(.76+twinkle*.24);
        ribbonPoint(mote.path,t,mote.lane+.15*Math.sin(t*19+mote.flicker),spread,point);
        live.globalAlpha=edge*twinkle*.65;
        live.drawImage(mote.halo,point.x-size/2,point.y-size/2,size,size);
        if(mote.cross){
          live.fillStyle=mote.hue;
          live.fillRect(point.x-size*.47,point.y-.30,size*.94,.60);
          live.fillRect(point.x-.30,point.y-size*.47,.60,size*.94);
        }
      }
      if(sweeping)sweep(phase);
      if(flakes.length)drawSnow(time,scrollTop);
      live.globalAlpha=1;
    }

    function refreshSnow(){
      last=-Infinity;
      draw(paintedAt,snowTime,snowReduced,snowPhase,snowScroll);
    }

    function clearHold(){
      if(holdFrame)cancelAnimationFrame(holdFrame);
      holdFrame=0;
      const pointer=caught?.pointer;
      caught=null;
      if(pointer!==null&&pointer!==undefined&&document.body.hasPointerCapture(pointer)){
        document.body.releasePointerCapture(pointer);
      }
      holdCanvas?.remove();
    }

    function settleFlake(x,y){
      const {flake}=caught;
      flake.x=x-Math.sin(snowTime*.63+flake.phase)*flake.drift;
      flake.offset=y+16-snowTime*flake.speed;
      clearHold();
      refreshSnow();
    }

    function holdBloom(now){
      const delay=visitSnowflake?tapTime:0;
      const elapsed=now-caught.started-delay;
      return snowReduced?Number(elapsed>=0):smooth(elapsed/(openTime-delay));
    }

    function paintHeld(now){
      holdFrame=0;
      if(!caught)return;
      const {flake}=caught;
      const bloom=holdBloom(now);
      const letGo=caught.release;
      const age=letGo?Math.max(0,now-letGo.time):0;
      const reveal=letGo?letGo.bloom*(1-smooth(age/releaseTime)):bloom;
      const length=flake.size*.395+reveal*(caught.touch?35:39);
      const margin=Math.min(length+6,width*.5,height*.5);
      const x=letGo?letGo.x+Math.sin(age*.004)*3:Math.max(margin,Math.min(width-margin,caught.x));
      const y=letGo?letGo.y+flake.speed*age*.001:Math.max(margin,Math.min(height-margin,caught.y-(caught.touch?14*bloom:0)));
      if(letGo&&age>=releaseTime){
        settleFlake(x,y);
        return;
      }
      caught.visibleX=x;caught.visibleY=y;
      const ctx=holdContext;
      const center=holdExtent*.5;
      holdCanvas.style.transform='translate3d('+(x-center)+'px,'+(y-center)+'px,0)';
      ctx.clearRect(0,0,holdExtent,holdExtent);
      if(reveal>.005){
        const radius=length+16;
        ctx.globalAlpha=reveal*.39;
        ctx.drawImage(snowSprites[0],center-radius,center-radius,radius*2,radius*2);
      }
      ctx.save();
      ctx.translate(center,center);
      ctx.rotate(reveal*.18);
      ctx.globalAlpha=flake.opacity+(1-flake.opacity)*reveal;
      ctx.strokeStyle='#ffedf6';
      ctx.lineWidth=flake.size*.041+reveal*.54;
      ctx.lineCap='round';
      ctx.lineJoin='round';
      ctx.shadowColor='#ff98c3';
      ctx.shadowBlur=reveal*6;
      ctx.beginPath();
      for(let arm=0;arm<6;arm++){
        ctx.moveTo(0,0);ctx.lineTo(0,-length);
        for(const joint of [.46,.72]){
          const branch=length*(.20+.04*reveal);
          ctx.moveTo(-branch,-length*joint-branch*.70);
          ctx.lineTo(0,-length*joint);
          ctx.lineTo(branch,-length*joint-branch*.70);
        }
        if(reveal>.10){
          const core=length*.21;
          ctx.moveTo(0,-core);
          ctx.lineTo(core*Math.sin(TAU/6),-core*Math.cos(TAU/6));
        }
        ctx.rotate(TAU/6);
      }
      ctx.stroke();
      ctx.restore();
      if((letGo&&!snowReduced)||(!letGo&&bloom<1))scheduleHold();
    }

    function scheduleHold(){
      if(!holdFrame)holdFrame=requestAnimationFrame(paintHeld);
    }

    function beginHold(event){
      if(caught||!event.isPrimary||event.button!==0||
        event.target.closest?.('dialog,button,a,input,textarea,select,[contenteditable]'))return;
      let hit=null,nearest=Infinity;
      for(const flake of flakes){
        if(flake.sprite!==snowSprites[1])continue;
        const distance=Math.hypot(flake.screenX-event.clientX,flake.screenY-event.clientY);
        const reach=event.pointerType==='touch'?Math.max(15,flake.size*.7+6):flake.size*.5+5;
        if(distance<reach&&distance<nearest){nearest=distance;hit=flake;}
      }
      if(!hit)return;
      if(!holdCanvas){
        holdCanvas=document.createElement('canvas');
        holdCanvas.className='held-snowflake';
        holdCanvas.setAttribute('aria-hidden','true');
        const ratio=Math.min(devicePixelRatio||1,2);
        holdCanvas.width=holdCanvas.height=Math.round(holdExtent*ratio);
        holdCanvas.style.cssText='position:fixed;inset:0 auto auto 0;width:'+holdExtent+
          'px;height:'+holdExtent+'px;pointer-events:none;z-index:3';
        holdContext=holdCanvas.getContext('2d');
        if(!holdContext)return;
        holdContext.setTransform(ratio,0,0,ratio,0,0);
      }
      if(!holdContext)return;
      event.preventDefault();
      event.stopPropagation();
      caught={flake:hit,pointer:event.pointerId,x:event.clientX,y:event.clientY,
        visibleX:hit.screenX,visibleY:hit.screenY,started:performance.now(),
        touch:event.pointerType==='touch',travel:0,release:null};
      document.body.append(holdCanvas);
      if(event.isTrusted)document.body.setPointerCapture(event.pointerId);
      refreshSnow();
      if(snowReduced)paintHeld(performance.now());
      else scheduleHold();
    }

    function moveHold(event){
      if(caught?.pointer!==event.pointerId)return;
      event.stopPropagation();
      caught.travel+=Math.hypot(event.clientX-caught.x,event.clientY-caught.y);
      caught.x=event.clientX;caught.y=event.clientY;
      if(snowReduced)paintHeld(performance.now());
      else scheduleHold();
    }

    function releaseHold(event){
      if(caught?.pointer!==event.pointerId)return;
      event.stopPropagation();
      const time=performance.now();
      const bloom=holdBloom(time);
      const x=caught.visibleX,y=caught.visibleY;
      if(visitSnowflake&&event.type==='pointerup'&&time-caught.started<tapTime&&caught.travel<10){
        clearHold();
        refreshSnow();
        visitSnowflake();
        return;
      }
      caught.pointer=null;
      if(snowReduced){
        settleFlake(x,y);
        return;
      }
      caught.release={x,y,time,bloom};
      scheduleHold();
    }

    if(roseTheme){
      document.addEventListener('pointerdown',beginHold,true);
      document.addEventListener('pointermove',moveHold,true);
      for(const event of ['pointerup','pointercancel','lostpointercapture']){
        document.addEventListener(event,releaseHold,true);
      }
      window.addEventListener('blur',()=>{
        if(caught)settleFlake(caught.visibleX,caught.visibleY);
      });
    }
    return {resize,draw};
  };
})();
