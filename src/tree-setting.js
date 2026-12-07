(() => {
  const TAU=2*Math.PI;

  function glow(ctx,x,y,rx,ry,color){
    ctx.save();
    ctx.translate(x,y);ctx.scale(rx,ry);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=gradient;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  function seededRandom(seed){
    let state=seed;
    return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  }

  function snowGround(ctx,center,ground,unit,width){
    const spread=Math.min(width*.54,8.7*unit);
    glow(ctx,center,ground+unit*.25,spread,unit*1.27,'#a1baf021');
    glow(ctx,center-spread*.29,ground+unit*.35,spread*.58,unit*.56,'#a5c5fa11');
    glow(ctx,center+spread*.28,ground+unit*.41,spread*.62,unit*.50,'#d9e7ff19');

    const rand=seededRandom(1127);
    for(let i=0;i<Math.min(1930,width*1.85);i++){
      const angle=rand()*TAU;
      const distance=rand()**(i%4===0?.85:.50);
      const across=Math.cos(angle)*distance;
      const depth=Math.sin(angle)*distance;
      const x=center+across*spread;
      const y=ground+unit*(.23+depth*(depth<0?.89:1.34)+(rand()-.5)*.25);
      const glint=i%23===0;
      const radius=(glint?.90:.24)+rand()*.70+(depth+1)*.24;
      ctx.fillStyle=i%6===0?'#a6c6ef':glint?'#f8fbff':'#deebf9';
      ctx.globalAlpha=(glint?.39:.14+rand()*.41)*(1-distance*.89);
      ctx.beginPath();ctx.ellipse(x,y,radius*1.21,radius*.73,0,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  function snowReflection(ctx,{cx,cy,radius},roseTheme=false){
    const y=cy+radius*1.21, rand=seededRandom(56129);
    ctx.save();
    glow(ctx,cx,y,radius*.65,radius*.085,roseTheme?'#f28caf3c':'#f6cc9030');
    for(let i=0;i<220;i++){
      const depth=rand(), across=(rand()*2-1);
      const x=cx+radius*across*(.49-depth*.16);
      const top=y+radius*(depth*.155-.032+across*across*.019);
      ctx.fillStyle=roseTheme?'#efbfce':'#ffdfa6';
      ctx.globalAlpha=(1-depth)*(1-across*across)*(.11+rand()*.17);
      ctx.fillRect(x,top,.6+rand()*radius*.014,.45+rand()*.53);
    }
    ctx.restore();
  }

  // Keep the untouched snow and masonry so each light only redraws its own patch.
  function savePatch(ctx,x,y,width,height,dpr){
    const left=Math.max(0,Math.floor(x*dpr)),top=Math.max(0,Math.floor(y*dpr));
    const w=Math.min(ctx.canvas.width,Math.ceil((x+width)*dpr))-left;
    const h=Math.min(ctx.canvas.height,Math.ceil((y+height)*dpr))-top;
    if(w<1||h<1)return ()=>{};
    const tile=document.createElement('canvas');
    tile.width=w;tile.height=h;
    tile.getContext('2d').drawImage(ctx.canvas,left,top,w,h,0,0,w,h);
    return ()=>{
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(left,top,w,h);ctx.drawImage(tile,left,top);ctx.restore();
    };
  }

  function animateVillageLights(ctx,{lamp,attic},dpr){
    const {x,y,size}=lamp, rand=seededRandom(94211);
    const flakes=Array.from({length:22},()=>({
      offset:rand(),lane:rand()*2-1,speed:.17+rand()*.18,radius:.45+rand()*.83,phase:TAU*rand()
    }));
    const restoreLamp=savePatch(ctx,x-size*.56-3,y-3,size*1.12+6,size+6,dpr);
    const {x:ax,y:ay,width:w,height:h}=attic;
    const restoreAttic=savePatch(ctx,ax-w*1.7-2,ay-h-2,w*4.4+4,h*3+4,dpr);
    let lastTick=-1,lastLight=-1;
    return (time,flightAge,reduce)=>{
      const t=reduce?0:time, tick=Math.floor(t*18);
      if(tick!==lastTick){
        lastTick=tick;restoreLamp();ctx.save();ctx.fillStyle='#ffedcb';
        for(const flake of flakes){
          const depth=(flake.offset+t*flake.speed)%1;
          const px=x+size*(flake.lane*(.065+.38*depth)+.036*Math.sin(t*1.3+flake.phase));
          const py=y+size*(.04+.91*depth);
          ctx.globalAlpha=Math.sin(Math.PI*depth)*(.78-.34*Math.abs(flake.lane));
          ctx.beginPath();ctx.arc(px,py,flake.radius*Math.min(1.15,size/75),0,TAU);ctx.fill();
        }
        ctx.restore();
      }
      const fraction=reduce?1:Math.max(0,Math.min(1,(flightAge-1.2)/1.25));
      const light=Math.round(50*fraction*fraction*(3-2*fraction));
      if(light===lastLight)return;
      lastLight=light;restoreAttic();
      if(!light)return;
      ctx.save();ctx.globalAlpha=light/50;
      glow(ctx,ax+w/2,ay+h/2,w*2.1,h*1.46,'#ffc17465');
      ctx.fillStyle='#f8c178';
      ctx.fillRect(ax+w*.07,ay+h*.07,w*.36,h*.84);
      ctx.fillRect(ax+w*.56,ay+h*.07,w*.36,h*.84);
      ctx.restore();
    };
  }

  window.renderWinterSetting=(stage,zoom,villageEnabled,roseTheme=false)=>{
    const canvas=document.createElement('canvas');
    canvas.className='winter-setting';canvas.setAttribute('aria-hidden','true');
    stage.prepend(canvas);
    const ctx=canvas.getContext('2d');
    const setting={resize,drawVillage:null};
    function resize(shellLayout){
      const width=stage.clientWidth,height=stage.clientHeight;
      if(!ctx||width<1||height<1)return;
      const dpr=Math.min(devicePixelRatio||1,1.75);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      if(shellLayout){
        const {cx,cy,radius,unit}=shellLayout;
        if(roseTheme){
          snowReflection(ctx,shellLayout,true);
          return {wishOrigin:{x:cx-radius*.735,y:cy+radius*.678}};
        }
        const village=villageEnabled?window.paintTreeVillage(ctx,shellLayout):null;
        if(village)snowReflection(ctx,shellLayout);
        ctx.save();
        ctx.translate(cx,cy+unit*2.85);
        ctx.scale(1,.48);
        snowGround(ctx,0,0,unit,radius*1.35);
        ctx.restore();
        if(village)setting.drawVillage=animateVillageLights(ctx,village,dpr);
        return village;
      }
      const unit=height*.140*zoom/(Math.max(1,.626*height/width)), center=width/2;
      const ground=height/2+unit*2.74;
      snowGround(ctx,center,ground,unit,width);
    }
    return setting;
  };
})();
