(() => {
  const width=350,height=204;
  const TAU=2*Math.PI;
  const smooth=value=>{
    const t=Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  };

  function paintVeil(canvas,{phase,mirror,low,high}){
    const ctx=canvas.getContext('2d');
    if(!ctx)return false;
    const image=ctx.createImageData(width,height);
    const {data}=image;
    for(let x=0;x<width;x++){
      const u=mirror?1-x/(width-1):x/(width-1);
      const fold=Math.sin(u*TAU*1.15+phase);
      const drift=Math.sin(u*TAU*2.3-.57+phase);
      const base=.69-.18*u+.073*fold+.035*drift;
      const edge=smooth(u/.19)*smooth((1-u)/.26);
      for(let y=0;y<height;y++){
        const v=y/(height-1);
        const column=u+.039*(v-base);
        const pleats=.61+.14*Math.sin(column*81+fold*3.1)+.09*Math.sin(column*153+phase);
        const d=v-base;
        const sailDistance=(d+.098)/.165;
        const rimDistance=d/.029;
        const tailDistance=(d-.060-drift*.045)/.073;
        const sail=Math.exp(-sailDistance*sailDistance);
        const rim=Math.exp(-rimDistance*rimDistance);
        const tail=Math.exp(-tailDistance*tailDistance);
        const floor=1-smooth((v-.76)/.24);
        const a=edge*smooth(v/.18)*floor*(sail*pleats*.26+rim*.055+tail*.037);
        const blend=smooth((-d+.012)/.30);
        const index=(y*width+x)*4;
        for(let c=0;c<3;c++)data[index+c]=low[c]+(high[c]-low[c])*blend;
        data[index+3]=255*a;
      }
    }
    ctx.putImageData(image,0,0);
    return true;
  }

  window.attachTreeAurora=stage=>{
    const canopy=document.createElement('div');
    canopy.setAttribute('aria-hidden','true');
    Object.assign(canopy.style,{position:'absolute',inset:'0',overflow:'hidden',zIndex:'0',pointerEvents:'none'});
    stage.prepend(canopy);
    const veils=[
      {
        phase:.48,mirror:false,low:[123,239,215],high:[129,181,244],
        side:'left',top:'11%',width:'clamp(170px, 48%, 680px)',duration:23800,
        frames:[
          {transform:'translate3d(0, 0, 0) rotate(-5deg)',opacity:.82},
          {transform:'translate3d(3%, -6%, 0) rotate(-2deg) scale(1.04)',opacity:1},
          {transform:'translate3d(-2%, 3%, 0) rotate(-7deg) scale(.98)',opacity:.68}
        ]
      },
      {
        phase:2.6,mirror:true,low:[153,211,255],high:[193,149,239],
        side:'right',top:'5%',width:'clamp(160px, 43%, 620px)',duration:27100,
        frames:[
          {transform:'translate3d(0, 0, 0) rotate(5deg)',opacity:.75},
          {transform:'translate3d(-3%, -5%, 0) rotate(2deg) scale(1.05)',opacity:.95},
          {transform:'translate3d(2%, 4%, 0) rotate(7deg) scale(.99)',opacity:.63}
        ]
      }
    ];
    const animations=[];
    for(const veil of veils){
      const canvas=document.createElement('canvas');
      canvas.width=width;
      canvas.height=height;
      if(!paintVeil(canvas,veil))continue;
      Object.assign(canvas.style,{
        position:'absolute',top:veil.top,right:'auto',bottom:'auto',left:'auto',[veil.side]:'-6%',
        width:veil.width,height:'auto',transform:veil.frames[0].transform,opacity:String(veil.frames[0].opacity)
      });
      canopy.appendChild(canvas);
      if(typeof canvas.animate==='function'){
        const animation=canvas.animate([...veil.frames,veil.frames[0]],{
          duration:veil.duration,iterations:Infinity,easing:'ease-in-out'
        });
        animation.pause();
        animations.push(animation);
      }
    }
    if(!animations.length)return;

    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView=!('IntersectionObserver' in window);
    function updateMotion(){
      const moving=inView&&!document.hidden&&!motion.matches;
      for(const animation of animations){
        if(moving)animation.play();
        else animation.pause();
        if(motion.matches)animation.currentTime=0;
      }
    }
    if(!inView){
      new window.IntersectionObserver(([entry])=>{
        inView=entry.isIntersecting;
        updateMotion();
      }).observe(stage);
    }
    motion.addEventListener?.('change',updateMotion);
    document.addEventListener('visibilitychange',updateMotion);
    updateMotion();
  };

  // Each cubic describes the lower, luminous edge of a folded sheet of airglow.
  // Several runs double back in perspective, exposing the brighter innermost folds.
  const westFold=[
    [-.12,.53],[-.01,.55],[.025,.335],[.125,.301],
    [.209,.272],[.286,.356],[.201,.345],
    [.102,.332],[.224,.187],[.368,.150],
    [.493,.118],[.544,.132],[.597,.073],
    [.632,.036],[.685,-.012],[.771,-.025]
  ];
  const eastFold=[
    [.471,.185],[.628,.185],[.661,.072],[.821,.096],
    [.938,.114],[.980,.249],[.913,.257],
    [.865,.265],[.954,.149],[1.046,.158],
    [1.096,.168],[1.120,.192],[1.154,.220]
  ];
  const flightFold=[
    [.425,.154],[.496,.101],[.567,.194],[.623,.184],
    [.704,.170],[.690,.093],[.770,.096],
    [.873,.100],[.864,.287],[.956,.326],
    [1.040,.365],[1.024,.236],[.941,.254],
    [.873,.270],[.975,.406],[1.106,.418]
  ];

  function foldPoint(curve,t){
    const spans=(curve.length-1)/3,segment=Math.min(spans-1,Math.floor(t*spans));
    const h=t*spans-segment,k=1-h,offset=segment*3;
    const a=curve[offset],b=curve[offset+1],c=curve[offset+2],d=curve[offset+3];
    return [k*k*k*a[0]+3*k*k*h*b[0]+3*k*h*h*c[0]+h*h*h*d[0],
      k*k*k*a[1]+3*k*k*h*b[1]+3*k*h*h*c[1]+h*h*h*d[1]];
  }

  // An individual magnetic ray grades from the high blue atmosphere to a thin
  // luminous mint lower edge. Feathering both axes also softens distant rays.
  function rayStamp(warm){
    const c=document.createElement('canvas');c.width=26;c.height=150;
    const ctx=c.getContext('2d');
    const image=ctx.createImageData(c.width,c.height),pixels=image.data;
    for(let y=0;y<c.height;y++){
      const v=y/(c.height-1),rim=Math.exp(-(((v-.867)/.035)**2));
      const body=smooth(v/.56)*smooth((1-v)/.17)*(.08+.63*v*v)+rim*.49;
      const mint=smooth((v-.38)/.54);
      for(let x=0;x<c.width;x++){
        const u=((x+.5)/c.width-.50)*2;
        const a=Math.exp(-u*u*4.2)*(1-u*u)*body;
        const i=(y*c.width+x)*4;
        pixels[i]=Math.round((warm?68:39)+(warm?110:63)*mint+rim*24);
        pixels[i+1]=Math.round(118+121*mint+rim*12);
        pixels[i+2]=Math.round((warm?181:211)+(warm?8:-30)*mint+rim*19);
        pixels[i+3]=Math.round(a*255);
      }
    }
    ctx.putImageData(image,0,0);return c;
  }

  function paintSheet(canvas,curve,sheet,portrait,cool,pearl,fire){
    const ctx=canvas.getContext('2d'),flare=fire.getContext('2d');
    const w=canvas.width,h=canvas.height;
    const count=Math.round(Math.min(1660,Math.max(790,w*1.15)));
    const shift=sheet?2.25:.39;
    // Broad scattered skylight extends below the sharply defined base of the rays.
    const haze=ctx.createRadialGradient(0,0,0,0,0,1);
    haze.addColorStop(0,sheet?'rgba(71,151,159,.038)':'rgba(39,150,141,.049)');
    haze.addColorStop(.56,'rgba(44,111,146,.020)');
    haze.addColorStop(1,'rgba(35,88,138,0)');
    for(let i=0;i<92;i++){
      const t=i/91,[u,v]=foldPoint(curve,t);
      const y=portrait?.096+v*.76:v;
      const sides=smooth((Math.abs(u-.5)-.04)/.34);
      ctx.globalAlpha=(sheet?smooth(t/.20):1-smooth((t-.83)/.17))*(.23+.77*sides);
      ctx.setTransform(w*(portrait?.135:.063),0,0,h*(portrait?.070:.105),u*w,(y-.018)*h);
      ctx.fillStyle=haze;ctx.fillRect(-1,-1,2,2);
    }
    for(let i=0;i<=count;i++){
      const t=i/count,[u,v]=foldPoint(curve,t);
      const pleat=Math.sin(36*t+1.3*Math.sin(13*t+shift)+shift);
      const grain=.5+.5*Math.sin(141*t+2.8*Math.sin(37*t+shift)+1.3*Math.sin(78*t));
      const filament=(.5+.5*Math.sin(454*t+6.2*Math.sin(54*t+shift)))**4;
      // Keep the negative space behind the gold crown; large folded fans flank it.
      const side=smooth((Math.abs(u-.5)-.043)/.35);
      const envelope=sheet?smooth(t/.21):1-smooth((t-.81)/.19);
      const wave=(pleat*.0045+.0026*Math.sin(t*87+shift))*(.36+.64*side);
      const x=u*w;
      const y=(portrait?.096+v*.76+wave*.76:v+wave)*h;
      const length=h*(portrait?.168:.245)*(.50+.53*side)*(.91+.15*pleat+.12*grain);
      const lean=(u*.92-.42)*Math.min(h,w)*.126+.012*h*Math.sin(t*8+shift);
      const strength=envelope*(.34+.66*side)*(.72+.24*grain+.17*pleat);
      const primary=sheet?pearl:cool;
      // Shear each sprite about the emitting edge; upper rays fan subtly outwards.
      ctx.setTransform(1,0,-lean/length,1,x+lean*.87,y-length*.87);
      const width=(w/count)*(15+6*grain+5*pleat);
      ctx.globalAlpha=.135*strength;
      ctx.drawImage(primary,-width/2,0,width,length);
      if(filament>.08){
        const fine=(w/count)*(2.1+filament*3.6);
        ctx.globalAlpha=(.095+.22*filament)*strength;
        ctx.drawImage(primary,-fine/2,-length*.13,fine,length*1.15);
      }
      if(i%2===0){
        // Liftoff reveals this extra, pearly layer inside the folds.
        flare.setTransform(1,0,-lean/length,1,x+lean*.87,y-length*.87);
        const fine=(w/count)*(4+9*filament);
        flare.globalAlpha=(.12+.34*filament)*strength;
        flare.drawImage(pearl,-fine/2,-length*.11,fine,length*1.125);
      }
    }
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  }

  function paintFlightFold(canvas,stageHeight,portrait,cool,pearl){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=stageHeight;
    const count=Math.max(620,Math.round(w*1.32));
    for(let i=0;i<=count;i++){
      const t=i/count,[u,v]=foldPoint(flightFold,t);
      const fold=Math.sin(t*31+2.1*Math.sin(t*13));
      const thread=(.5+.5*Math.sin(t*288+3.1*Math.sin(t*61)))**3;
      const depth=smooth(t/.24),opening=smooth(t/.09);
      const hem=v+(.0046*fold+.002*Math.sin(t*73))*(.30+.70*depth);
      const y=h*(portrait?.012+hem*.96:hem);
      const length=h*(portrait?.204:.295)*(.46+.73*depth)*(.91+.14*fold+.10*thread);
      const lean=w*((u-.425)*.119-.021)+Math.sin(t*11)*h*.023;
      ctx.setTransform(1,0,-lean/length,1,u*w+lean*.867,y-length*.867);
      const band=(w/count)*(18+6*fold);
      ctx.globalAlpha=opening*(.16+.10*thread);
      ctx.drawImage(cool,-band/2,0,band,length);
      ctx.globalAlpha=opening*(.19+.41*thread);
      const ray=(w/count)*(2.5+6.3*thread);
      ctx.drawImage(pearl,-ray/2,-length*.075,ray,length*1.085);
      // Short, fine streamers trace the emitting hem in ice-white, below the tall green folds.
      const emb=(w/count)*(4+6*thread),glint=Math.max(0,Math.sin(t*26+fold*.7));
      ctx.globalAlpha=opening*(.075+.30*glint)*(.48+.52*thread);
      ctx.drawImage(pearl,-emb/2,length*.809,emb,length*.068);
    }
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
    // A lifted fold can bring the source image's top edge into view.
    const feather=ctx.createLinearGradient(0,0,0,h*.076);
    feather.addColorStop(0,'transparent');feather.addColorStop(1,'white');
    ctx.save();ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=feather;ctx.fillRect(0,0,w,canvas.height);ctx.restore();
  }

  // Reveal and unfurl a single cached sheet from the wish-star outward. Vertical
  // texture slices carry different phases so the hem travels like a physical fold.
  function flybyCurtain(host){
    const texture=document.createElement('canvas'),display=document.createElement('canvas');
    display.className='aurora-flight';display.setAttribute('aria-hidden','true');
    Object.assign(display.style,{inset:'0 auto auto 0',width:'100%',height:'58%',opacity:'1',display:'none'});
    host.append(display);
    const ctx=display.getContext('2d');
    let h=0,visible=false,lastFrame=-1;
    return {
      resize(width,height,portrait,cool,pearl){
        const scale=Math.min(1,930/width,850/height);
        h=height*scale;
        texture.width=display.width=Math.ceil(width*scale);
        texture.height=display.height=Math.ceil(h*.58);
        paintFlightFold(texture,h,portrait,cool,pearl);
        lastFrame=-1;
      },
      draw(age,reduce){
        const time=reduce?4.2:age;
        if(time<=0||time>=10.1){
          if(visible){display.style.display='none';visible=false;lastFrame=-1;}
          return;
        }
        const frame=Math.floor(time*22);
        if(frame===lastFrame)return;
        lastFrame=frame;
        if(!visible){display.style.display='block';visible=true;}
        const width=texture.width,height=texture.height;
        const head=.418+.799*smooth(time/4.3);
        const fade=smooth(time/.48)*(1-smooth((time-6.1)/4))*(reduce?.62:1);
        const strip=Math.max(3,Math.round(width/200));
        ctx.clearRect(0,0,width,height);
        for(let x=Math.floor(width*.36);x<width;x+=strip){
          const u=(x+strip*.5)/width,behind=head-u;
          const light=smooth((behind+.038)/.107)*fade;
          if(light<=.002)continue;
          const local=Math.max(0,behind);
          const surge=Math.exp(-((local-.085)**2)/.018);
          const drift=Math.sin(u*14.8-time*1.68)+.33*Math.sin(u*30.6-time*2.16);
          const wave=drift*.022*smooth((u-.42)/.33);
          const scaleY=.60+.49*smooth(local/.32)+.18*surge+.065*drift;
          const dy=h*(.15*(1-scaleY)+wave+surge*.015);
          const sw=Math.min(strip,width-x);
          ctx.globalAlpha=light*(.81+.19*surge);
          ctx.drawImage(texture,x,0,sw,height,x,dy,sw,height*scaleY);
        }
        ctx.globalAlpha=1;
      }
    };
  }

  window.createVillageAurora=host=>{
    const root=document.createElement('div');
    root.className='village-aurora';root.setAttribute('aria-hidden','true');
    Object.assign(root.style,{position:'absolute',inset:'0',overflow:'hidden',pointerEvents:'none'});
    host.prepend(root);
    const layers=Array.from({length:3},()=>{
      const canvas=document.createElement('canvas');
      canvas.className='aurora-curtain';
      Object.assign(canvas.style,{width:'104%',height:'104%',left:'-2%',top:'-2%',insetInlineEnd:'auto',
        bottom:'auto',transformOrigin:'50% 15%'});
      root.append(canvas);return canvas;
    });
    const cool=rayStamp(false),pearl=rayStamp(true);
    const flyby=flybyCurtain(root);
    let lastTick=-1,lastEnergy=-1,lastWidth=0,lastHeight=0;
    function resize(width,height){
      if(width===lastWidth&&height===lastHeight||width<1||height<1)return;
      lastWidth=width;lastHeight=height;
      const scale=Math.min(1.12,1250/width,950/height);
      for(const c of layers){c.width=Math.round(width*scale);c.height=Math.round(height*scale);}
      const portrait=width/height<.86;
      paintSheet(layers[0],westFold,0,portrait,cool,pearl,layers[2]);
      paintSheet(layers[1],eastFold,1,portrait,cool,pearl,layers[2]);
      flyby.resize(width,height,portrait,cool,pearl);
      lastTick=lastEnergy=-1;
    }
    function draw(elapsed,flightAge,reduce){
      const t=reduce?0:elapsed;
      const bloom=reduce?.34:smooth((flightAge+.05)/1.45)*(1-smooth((flightAge-5.4)/4.5));
      const tick=Math.floor(t*24),energy=Math.round(bloom*100);
      if(tick===lastTick&&energy===lastEnergy)return;
      lastTick=tick;lastEnergy=energy;
      // The wish-star reaches the head of this fold just over two seconds after takeoff.
      flyby.draw(flightAge-2.05,reduce);
      for(let i=0;i<layers.length;i++){
        const phase=t*(i===1?.15:.193)+i*2.38;
        const dx=Math.sin(phase)*.80,dy=Math.cos(phase*.72)*.64;
        const lift=bloom*(i===1?2.5:1.3);
        const stretch=bloom*(i===1?.22:.07);
        layers[i].style.transform='translate3d('+dx.toFixed(3)+'%,'+(dy-lift).toFixed(3)+'%,0) scaleY('+(1+stretch+.018*Math.sin(phase*.81)).toFixed(4)+')';
        const strength=i===2?.11+.80*bloom:(i===1?.70:.82)+.047*Math.sin(phase)+.13*bloom;
        layers[i].style.opacity=strength.toFixed(3);
      }
    }
    return {resize,draw};
  };
})();
