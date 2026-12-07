(() => {
  const TAU=2*Math.PI;
  const goldenAngle=2.399963229728653;
  const meteorStart=.12;
  const amber=[0xfff8dd,0xffeab4,0xffd68d,0xffbd67,0xffedbd];
  const ice=[0xecfbff,0xc3f3ff,0xaedcff,0xbbdbff,0xdcefff];
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=value=>{
    const t=clamp(value);
    return t*t*(3-2*t);
  };

  window.createTreeIntroEffects=(impactPoint,compact,{impactAt:impactTime=.92}={})=>{
    const limit=compact?350:570;
    const particles=[];
    const buffer=Array.from({length:limit},()=>({}));
    const head={x:0,y:0,z:0};
    const originX=compact?2.94:4.75;
    const [,impactY,impactZ]=impactPoint;
    const controls=[
      [originX,impactY-(compact?1.42:1.61),-.46],
      [originX*.84,impactY-1.34,-.31],
      [originX*.26,impactY-.18,.18],
      impactPoint
    ];
    let seed=941723;
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
    const select=palette=>palette[Math.floor(random()*palette.length)];
    const shockGrains=compact?38:62;
    const shockRing=Array.from({length:shockGrains},(_,i)=>{
      const a=TAU*i/shockGrains;
      return [Math.cos(a),Math.sin(a),i%7===0];
    });

    const tails=Array.from({length:compact?119:194},(_,i)=>{
      const side=i%3===0;
      const lag=.003+Math.pow(random(),1.23)*(side?.34:.28);
      const bias=lag/.34;
      const a=i*goldenAngle+random()*.26;
      const width=(side?.065:.016)+(side?.194:.092)*bias;
      return {
        lag,normal:Math.cos(a)*width,depth:Math.sin(a)*width,phase:random()*TAU,
        color:side?select(ice):select(amber),alpha:.49+random()*.49,
        size:side?.024+random()*.055:.062+random()*.069,
        spark:i%12===2,kind:side?1:3
      };
    });
    const impact=Array.from({length:compact?114:181},(_,i)=>{
      const a=i*goldenAngle+random()*.46;
      const iceChip=i%4===2, spark=i%7===0;
      const speed=.40+Math.pow(random(),.70)*(compact?2.47:3.65);
      return {
        dx:Math.cos(a)*speed,dz:Math.sin(a)*speed*.69,
        dy:-1.42+random()*2.52,delay:random()*.043,
        life:.29+random()*.25,size:spark?.075+random()*.046:.030+random()*.041,
        color:iceChip?select(ice):select(amber),alpha:.66+random()*.33,
        spark,kind:iceChip?1:3
      };
    });
    function add(x,y,z,size,color,alpha,spark,kind){
      const point=buffer[particles.length];
      if(!point||alpha<.015)return;
      point.x=x;point.y=y;point.z=z;point.size=size;point.color=color;
      point.alpha=alpha;point.spark=spark;point.kind=kind;
      particles.push(point);
    }

    function sampleMeteor(time,direction,out){
      const u=clamp((time-meteorStart)/(impactTime-meteorStart));
      const t=u*(.71+.29*u),v=1-t;
      const a=v*v*v,b=3*v*v*t,c=3*v*t*t,d=t*t*t;
      const [start,first,last,end]=controls;
      out.x=direction*(start[0]*a+first[0]*b+last[0]*c+end[0]*d);
      out.y=start[1]*a+first[1]*b+last[1]*c+end[1]*d;
      out.z=start[2]*a+first[2]*b+last[2]*c+end[2]*d;
    }

    function meteors(time){
      if(time<meteorStart||time>impactTime+.143)return;
      const enter=smooth((time-meteorStart)/.11);
      const resolve=1-smooth((time-impactTime)/.143);
      if(time<impactTime){
        for(const direction of [-1,1]){
          sampleMeteor(time,direction,head);
          add(head.x,head.y,head.z,.20,0xffd590,enter*.28,false,3);
          add(head.x,head.y,head.z+.017,.11,0xfff9eb,enter*.73,false,3);
        }
      }
      for(const mote of tails){
        const stamp=time-mote.lag;
        if(stamp<meteorStart||stamp>=impactTime)continue;
        const life=1-mote.lag/.36;
        const shimmer=.88+.12*Math.sin(time*31+mote.phase);
        const size=mote.size*(.78+.22*life),alpha=mote.alpha*shimmer*enter*resolve*life*life;
        for(const direction of [-1,1]){
          sampleMeteor(stamp,direction,head);
          add(head.x+direction*mote.normal*.31,head.y+mote.normal*.95,head.z+mote.depth,
            size,mote.color,alpha,mote.spark,mote.kind);
        }
      }
    }

    function scatter(age){
      if(age<0||age>.59)return;
      if(age<.145){
        const pulse=1-smooth(age/.145);
        add(0,impactY,impactZ+.02,.41,0xffe5a4,pulse*.79,false,3);
        add(0,impactY,impactZ+.06,.28,0xfff8dd,pulse*.98,true,3);
      }
      for(const mote of impact){
        const elapsed=age-mote.delay;
        if(elapsed<=0||elapsed>=mote.life)continue;
        const t=elapsed/mote.life;
        const reach=elapsed*(1-.22*t);
        const opacity=mote.alpha*smooth(t/.12)*(1-smooth((t-.32)/.68));
        add(mote.dx*reach,impactY+mote.dy*elapsed-1.60*elapsed*elapsed,
          impactZ+mote.dz*reach,mote.size*(1-.24*t),mote.color,opacity,mote.spark,mote.kind);
      }
    }

    function impactWave(age){
      if(age<=0||age>=.49)return;
      const t=age/.49;
      const radius=.13+1.20*(1-(1-t)**2);
      const strength=smooth(t/.11)*(1-smooth((t-.20)/.80));
      for(const [x,z,spark] of shockRing){
        const opacity=strength*(spark?.93:.57);
        add(x*radius,impactY+z*radius*.23-age*.28,impactZ+z*radius,
          spark?.102:.061,spark?0xfff1cc:0xffc965,opacity,spark,3);
      }
    }

    function draw(elapsed,reduce){
      particles.length=0;
      if(reduce||!Number.isFinite(elapsed)||elapsed<meteorStart||elapsed>impactTime+.59)return particles;
      const sinceImpact=elapsed-impactTime;
      impactWave(sinceImpact);
      meteors(elapsed);
      scatter(sinceImpact);
      return particles;
    }
    return {draw,sampleMeteor,meteorStart};
  };
})();
