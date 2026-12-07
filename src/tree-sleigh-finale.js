(() => {
  const goldenAngle=2.399963229728653;
  const gold=[0xffbc44,0xffcd58,0xffdc77,0xffeb9d,0xfff3c4,0xffd46e];
  const clamp=value=>Math.max(0,Math.min(1,value));
  const smooth=value=>{
    const t=clamp(value);
    return t*t*(3-2*t);
  };

  window.createTreeSleighFinale=(garlandAt,crownY,climbTime,compact)=>{
    const departure=.969;
    const launchAt=climbTime*departure;
    const hitAt=climbTime+.05;
    const flightTime=hitAt-launchAt;
    const start=garlandAt(departure);
    const along=garlandAt(departure+.012);
    const dx=along[0]-start[0],dy=along[1]-start[1],dz=along[2]-start[2];
    const norm=Math.hypot(dx,dy,dz)||1;
    const control=[
      start,
      [start[0]+.30*dx/norm,start[1]+.13+.14*dy/norm,start[2]+.30*dz/norm],
      [start[0]*.28-.16*dz/norm,crownY+.28,.12+start[2]*.20+.15*dx/norm],
      [0,crownY,.12]
    ];
    const pointOnArc=[0,0,0];
    const trailCount=compact?15:21;
    const particles=[];
    const data={flash:0,particles};
    const buffer=Array.from({length:trailCount+1},()=>({kind:3}));

    function arcAt(t){
      const v=1-t;
      const a=v*v*v,b=3*v*v*t,c=3*v*t*t,d=t*t*t;
      for(let i=0;i<pointOnArc.length;i++){
        pointOnArc[i]=control[0][i]*a+control[1][i]*b+control[2][i]*c+control[3][i]*d;
      }
    }
    function add(x,y,z,size,color,alpha,spark){
      const point=buffer[particles.length];
      if(!point||alpha<.016)return;
      point.x=x;point.y=y;point.z=z;point.size=size;
      point.color=color;point.alpha=alpha;point.spark=spark;
      particles.push(point);
    }

    function flight(phase){
      const time=phase-launchAt;
      const t=clamp(time/flightTime);
      const enter=smooth(time/.17);
      const p=t*t*(1.74-.74*t);
      arcAt(p);
      add(pointOnArc[0],pointOnArc[1],pointOnArc[2],.087+.032*t,0xfff5cc,enter,true);
      for(let i=0;i<trailCount;i++){
        const lag=(i+1)*.014;
        const v=(time-lag)/flightTime;
        if(v<=0)break;
        arcAt(v*v*(1.74-.74*v));
        const end=1-i/trailCount;
        const spiral=phase*4+i*goldenAngle;
        const width=.024+(1-end)*.046;
        add(pointOnArc[0]+Math.cos(spiral)*width,pointOnArc[1]+Math.sin(spiral)*width*.55,
          pointOnArc[2]+Math.sin(spiral)*width,.017+end*.037,gold[i%gold.length],
          enter*end*end*.86,i%7===2);
      }
    }

    return (sleighTime,visible,reduce)=>{
      data.flash=0;particles.length=0;
      if(!visible||reduce||!Number.isFinite(sleighTime)||sleighTime<launchAt)return data;
      if(sleighTime<hitAt){
        flight(sleighTime);
      }else{
        data.flash=1-smooth((sleighTime-hitAt)/.70);
      }
      return data;
    };
  };
})();
