(() => {
  const TAU=2*Math.PI;
  const goldenAngle=2.399963229728653;
  const gold=[0xffebad,0xffd37b,0xfff6da,0xffbe58];
  const frost=[0xeaf9ff,0xc6eaff,0xfff6de,0xa8d5fa];
  const paper=[
    [0xff7195,0xde4f80,0xff97a4,0xffc0be],
    [0x60c0ef,0x709cf4,0x9bddfc,0xc1efff],
    [0x70e4a9,0x50cda0,0x9bf6be,0xc3f9c9],
    [0xc08df3,0xa679e9,0xdbb5fd,0xf3d3ff]
  ];
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const smooth=n=>{const t=clamp(n);return t*t*(3-2*t);};

  function parcel(colors,index,compact){
    const shape=[];
    const halfWidth=(compact?.137:.165)*(1+(index%3)*.045);
    const halfHeight=(compact?.116:.136)*(1+(index%2)*.085);
    const halfDepth=(compact?.109:.132)*(1+(index%2)*.07);
    function grain(x,y,z,size,color,alpha,spark=false){
      shape.push({x:x*halfWidth,y:y*halfHeight,z:z*halfDepth,size,color,alpha,spark});
    }
    for(let axis=0;axis<3;axis++){
      for(const side of [-1,1]){
        for(const u of [-.53,.53]){
          for(const v of [-.53,.53]){
            const p=[0,0,0];
            p[axis]=side*.98;
            p[(axis+1)%3]=u;
            p[(axis+2)%3]=v;
            grain(...p,.034,colors[(axis+(u>0?1:0)+(side>0?1:0))%3],.87);
          }
        }
      }
    }
    // Bright corners and a line under the lid keep the box readable while it turns.
    for(const x of [-.97,.97])for(const y of [-.96,.96])for(const z of [-.96,.96]){
      grain(x,y,z,.035,colors[y>0?3:1],.91);
    }
    for(const a of [-.62,.62]){
      grain(a,.74,-1,.028,colors[3],.80);
      grain(a,.74,1,.028,colors[3],.80);
    }
    // Both ribbons wrap four faces and cross under the gold bow.
    for(const t of [-.96,-.51,0,.51,.96]){
      grain(t,1.04,0,.044,gold[t===0?2:0],.97);
      if(t!==0)grain(0,1.045,t,.042,gold[0],.96);
    }
    for(const side of [-1,1]){
      for(const y of [-.76,-.22,.32,.86]){
        grain(side*1.02,y,0,.040,gold[1],.96);
        grain(0,y,side*1.024,.040,gold[0],.95);
      }
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        grain(side*(.29+.28*Math.cos(a)),1.27+.19*Math.sin(a),side*.18+.10*Math.sin(a),
          .033,i%3===0?gold[2]:gold[1],.96);
      }
      grain(side*.28,1.067,-side*.37,.031,gold[1],.89);
    }
    grain(0,1.19,0,.054,gold[2],1,true);
    return {shape,height:halfHeight};
  }

  window.createTreeSleighGifts=(compact,modelSize,climbTime)=>{
    const plans=compact?[
      [.80,-1.24,.52,0,1.89],[1.65,.06,1.12,3,2.03],[3.35,1.22,.62,1,2.05]
    ]:[
      [.80,-3.19,.52,0,1.89],[1.65,-1.24,1.36,3,2.06],
      [2.50,1.18,1.46,2,2.08],[3.35,3.18,.59,1,2.02]
    ];
    const gifts=plans.map(([delay,x,z,tint,flight],index)=>({
      delay,landX:x,landZ:z,flight,...parcel(paper[tint],index,compact),
      side:index%2?1:-1,index,
      fx:Array.from({length:compact?12:17},(_,i)=>{
        const a=i*goldenAngle+(index+.3)*.78;
        return {x:Math.cos(a),z:Math.sin(a),radius:.17+.46*((i*7)%17)/17,
          lift:.045+.19*((i*3)%17)/17,spark:i%5===0};
      }),
      fired:false,born:Infinity
    }));
    const particles=[];
    const buffer=Array.from({length:compact?250:340},()=>({kind:4}));
    const position={x:0,y:0,z:0};
    let previousTime=-Infinity;

    function add(x,y,z,size,color,alpha,spark){
      const point=buffer[particles.length];
      if(!point||alpha<.014)return;
      point.x=x;point.y=y;point.z=z;point.size=size;
      point.color=color;point.alpha=alpha;point.spark=spark;
      particles.push(point);
    }

    function launch(gift,sleigh,time){
      const scale=sleigh.scale*modelSize;
      const hSin=Math.sin(sleigh.heading),hCos=Math.cos(sleigh.heading);
      const pSin=Math.sin(sleigh.pitch),pCos=Math.cos(sleigh.pitch);
      const forward=(.125*pCos-.341*pSin)*scale;
      const across=gift.side*.101*scale;
      gift.fromX=sleigh.x+forward*hCos-across*hSin;
      gift.fromY=sleigh.y+(.125*pSin+.341*pCos)*scale;
      gift.fromZ=sleigh.z+forward*hSin+across*hCos;
      const carry=compact?.16:.32;
      const vx=Number.isFinite(sleigh.vx)?sleigh.vx:0;
      const vz=Number.isFinite(sleigh.vz)?sleigh.vz:0;
      gift.bendX=clamp(vx*.085-gift.side*hSin*.21,-carry,carry);
      gift.bendZ=clamp(vz*.085+gift.side*hCos*.24,-.28,.28);
      gift.loft=clamp((5.91-gift.fromY)*1.8,.17,.63);
      gift.yaw=-sleigh.heading+gift.side*.23;
      gift.landY=Math.max(.139,gift.height+.014);
      gift.strength=clamp(sleigh.opacity,.30,1);
      gift.born=time;
    }

    function path(gift,t){
      const push=4*t*(1-t);
      position.x=gift.fromX+(gift.landX-gift.fromX)*t+gift.bendX*push;
      position.y=gift.fromY+(gift.landY-gift.fromY)*t*t+gift.loft*push;
      position.z=gift.fromZ+(gift.landZ-gift.fromZ)*t+gift.bendZ*push;
    }

    function drawGift(gift,age){
      const t=clamp(age/gift.flight);
      const rest=Math.max(0,age-gift.flight);
      const alpha=gift.strength*smooth(age/.105)*(1-smooth((rest-.34)/.40));
      if(alpha<.014)return;
      path(gift,t);
      const turn=t*(1.23-.23*t);
      const pitch=TAU*turn*gift.side;
      const roll=TAU*t*(1.11-.11*t)+.25*Math.sin(t*TAU)*gift.side;
      const yaw=gift.yaw+TAU*t*(.68+.065*gift.index)*gift.side;
      const sa=Math.sin(pitch),ca=Math.cos(pitch),sb=Math.sin(roll),cb=Math.cos(roll);
      const sc=Math.sin(yaw),cc=Math.cos(yaw);
      const bounce=rest<.28?.081*Math.sin(rest/.28*Math.PI)*(1-rest/.28):0;
      for(const p of gift.shape){
        const y=p.y*ca-p.z*sa;
        const z=p.y*sa+p.z*ca;
        const x=p.x*cb-y*sb;
        const shade=.86+.14*Math.sin(age*5+p.x*17+p.z*24);
        add(position.x+x*cc+z*sc,position.y+p.x*sb+y*cb+bounce,
          position.z+z*cc-x*sc,p.size,p.color,alpha*p.alpha*shade,p.spark);
      }
    }

    function drawTrail(gift,age){
      if(age>=gift.flight+.19)return;
      const count=compact?5:7;
      for(let i=0;i<count;i++){
        const past=age-.037-(i*.045);
        if(past<=0||past>=gift.flight)continue;
        path(gift,past/gift.flight);
        const drift=.034+i*.018;
        const angle=age*7+i*goldenAngle;
        const fall=smooth(past/.09)*(1-i/(count+.15));
        add(position.x+Math.cos(angle)*drift,position.y-.035+i*.029,
          position.z+Math.sin(angle)*drift,i===0?.054:.026+i*.0015,
          i%3===0?gold[2]:gold[1],gift.strength*fall*.78,i%3===0);
      }
    }

    function drawLanding(gift,age){
      const landed=age-gift.flight;
      if(landed<=0||landed>=.48)return;
      const t=landed/.48,spread=t*(2-t);
      const opacity=smooth(t/.10)*(1-smooth((t-.22)/.78))*.92;
      for(const [i,p] of gift.fx.entries()){
        const radius=.044+p.radius*spread;
        add(gift.landX+p.x*radius,.027+p.lift*Math.sin(Math.PI*t),
          gift.landZ+p.z*radius,p.spark?.057:.037+i*.001,
          frost[i%frost.length],opacity*gift.strength,p.spark);
      }
    }

    return (time,sleigh,visible,reduce)=>{
      particles.length=0;
      if(!Number.isFinite(time)||time<0)return particles;
      const flightAge=time-climbTime;
      const gap=time-previousTime;
      const interrupted=Number.isFinite(previousTime)&&(gap<0||gap>.29);
      previousTime=time;
      if(interrupted||!visible||reduce){
        for(const gift of gifts){
          gift.born=Infinity;
          gift.fired=flightAge>=gift.delay;
        }
      }
      if(!visible||reduce||interrupted)return particles;

      for(const gift of gifts){
        if(!gift.fired&&flightAge>=gift.delay-1e-8){
          gift.fired=true;
          if(flightAge-gift.delay<.19&&sleigh?.airborne&&sleigh.opacity>.11){
            launch(gift,sleigh,time);
          }
        }
        if(time>=gift.born)drawGift(gift,time-gift.born);
      }
      // Draw parcels before secondary sparks in case the frame hits its cap.
      for(const gift of gifts){
        if(time<gift.born)continue;
        const age=time-gift.born;
        drawTrail(gift,age);
        drawLanding(gift,age);
      }
      return particles;
    };
  };
})();
