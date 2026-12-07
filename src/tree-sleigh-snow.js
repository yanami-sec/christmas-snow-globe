(() => {
  const samples=520;
  const ice=[0xfafcff,0xe2f6ff,0xc1e8ff,0xa9d9f4];
  const silver=[0xf6fcff,0xdcedff,0xc8eaff,0xe7f8ff];
  const smooth=value=>{
    const t=Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  };

  window.createTreeSleighSnow=(garlandAt,compact,modelSize)=>{
    const bandLimit=compact?38:54;
    const traceLimit=compact?56:88;
    const sprayLimit=compact?99:124;
    const runnerLimit=compact?26:34;
    const spacing=compact?.043:.034;
    const band=[],trail=[],motes=[],runnerMotes=[],points=[];
    const buffer=Array.from({length:bandLimit+traceLimit+sprayLimit+runnerLimit},()=>({}));
    const landings=[Array(4).fill(false),Array(4).fill(false)];
    const legs=window.particleSleighLegs;
    let seed=923773,previousTime=-Infinity,nextRunner=-Infinity,runnerStep=0;
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
    const tint=()=>ice[Math.floor(random()*ice.length)];

    // Sample a narrow, stationary snowbank on the curve. Only the short
    // stretch around the sleigh and deer needs to be drawn each frame.
    const distances=new Float64Array(samples+1);
    let from=garlandAt(0),next=0;
    for(let i=1;i<=samples;i++){
      const to=garlandAt(i/samples);
      const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
      const length=Math.hypot(dx,dy,dz),flat=Math.hypot(dx,dz)||1;
      const walked=distances[i-1];
      distances[i]=walked+length;
      while(length>0&&next<=distances[i]){
        const t=(next-walked)/length;
        const progress=(i-1+t)/samples;
        const across=(random()<.5?-1:1)*(.032+Math.sqrt(random())*.198)*(1-.24*progress);
        const x=from[0]+dx*t,y=from[1]+dy*t,z=from[2]+dz*t;
        const nx=-dz/flat,nz=dx/flat;
        band.push({
          x:x+nx*across,y:y+.008+random()*.027,z:z+nz*across,
          size:.017+random()*.027,color:tint(),
          alpha:.26+random()*.32,spark:band.length%11===3
        });
        trail.push({
          x,y,z,nx,nz,halfWidth:.135*modelSize*(1-.27*progress),shade:random()
        });
        next+=spacing;
      }
      from=to;
    }

    function distanceAt(progress){
      const sample=Math.max(0,Math.min(samples,progress*samples));
      const index=Math.min(samples-1,Math.floor(sample));
      return distances[index]+(distances[index+1]-distances[index])*(sample-index);
    }

    function add(x,y,z,size,color,alpha,spark,kind=0){
      const point=buffer[points.length];
      if(!point||alpha<.013)return;
      point.x=x;point.y=y;point.z=z;point.size=size;
      point.color=color;point.alpha=alpha;point.spark=spark;point.kind=kind;
      points.push(point);
    }

    function drawTrace(sleigh){
      const distance=distanceAt(sleigh.progress);
      const end=distance-.06*sleigh.scale;
      const start=distance-(compact?1.19:1.46)*( .86+.14*sleigh.scale);
      const first=Math.max(0,Math.ceil(start/spacing));
      const last=Math.min(trail.length-1,Math.floor(end/spacing));
      const stride=Math.max(1,Math.ceil((last-first+1)*2/traceLimit));
      for(let i=first;i<=last;i+=stride){
        const point=trail[i];
        const melt=smooth((i*spacing-start)/.57);
        for(const side of [-1,1]){
          const offset=side*(point.halfWidth+.012*(point.shade-.5));
          const spark=(i+(side===1?0:3))%9===0;
          add(point.x+point.nx*offset,point.y+.024+point.shade*.013,point.z+point.nz*offset,
            (spark?.066:.042)+point.shade*.014,silver[(i+(side===1?1:3))%silver.length],
            sleigh.opacity*melt*(.55+point.shade*.34),spark,2);
        }
      }
    }

    function emit(member,localX,height,side,time,hoof,count){
      const {heading,pitch,scale,opacity}=member;
      const modelScale=scale*modelSize;
      const forward=Math.cos(heading),right=Math.sin(heading);
      const along=(localX*Math.cos(pitch)-height*Math.sin(pitch))*modelScale;
      const across=side*(hoof?.056:.135)*modelScale;
      const x=member.x+along*forward-across*right;
      const y=member.y+(localX*Math.sin(pitch)+height*Math.cos(pitch))*modelScale+.018;
      const z=member.z+along*right+across*forward;
      const pool=hoof?motes:runnerMotes;
      const limit=hoof?sprayLimit:runnerLimit;
      for(let i=0;i<count&&pool.length<limit;i++){
        const back=hoof?.30+random()*.66:.30+random()*.39;
        const wide=side*(hoof?.14+random()*.58:.09+random()*.31);
        const spark=hoof?i%4===0:i===0&&runnerStep%4===0;
        pool.push({
          x:x+(random()-.5)*.048,y,z:z+(random()-.5)*.048,
          vx:-back*forward-wide*right,vy:hoof?.37+random()*.47:.21+random()*.24,
          vz:-back*right+wide*forward,born:time,
          lifetime:hoof?.49+random()*.19:.37+random()*.18,
          size:hoof?(spark?.077+random()*.038:.043+random()*.037):.034+random()*.033,
          color:spark?0xfafdff:tint(),alpha:opacity*(hoof?.74+random()*.24:.62+random()*.25),
          gravity:hoof?.94:.64,spark
        });
      }
    }

    function drawMotes(pool,time){
      let active=0;
      for(const mote of pool){
        const age=time-mote.born;
        if(age<0||age>=mote.lifetime)continue;
        const fade=1-age/mote.lifetime;
        const glint=mote.spark?1+.19*Math.exp(-age*15):1;
        add(mote.x+mote.vx*age,mote.y+mote.vy*age-mote.gravity*age*age,mote.z+mote.vz*age,
          mote.size*glint*(.76+.24*fade),mote.color,
          mote.alpha*(.42*fade+.58*fade*fade),mote.spark,1);
        pool[active++]=mote;
      }
      pool.length=active;
    }

    return (time,team,reduce)=>{
      points.length=0;
      let low=Infinity,high=-Infinity,opacity=0;
      for(const member of team){
        if(member.airborne||member.opacity<.025||!Number.isFinite(member.progress))continue;
        const distance=distanceAt(member.progress);
        low=Math.min(low,distance);high=Math.max(high,distance);
        opacity=Math.max(opacity,member.opacity);
      }
      const gap=time-previousTime;
      previousTime=time;
      if(reduce||opacity===0||gap>.25||gap<0){
        motes.length=0;
        runnerMotes.length=0;
        nextRunner=-Infinity;
        for(const legs of landings)legs.fill(false);
      }
      if(opacity===0)return points;

      const start=low-.33,end=high+.19;
      const first=Math.max(0,Math.ceil(start/spacing));
      const last=Math.min(band.length-1,Math.floor(end/spacing));
      const stride=Math.max(1,Math.ceil((last-first+1)/bandLimit));
      for(let i=first;i<=last;i+=stride){
        const point=band[i],distance=i*spacing;
        const fade=smooth((distance-start)/.22)*smooth((end-distance)/.16);
        add(point.x,point.y,point.z,point.size,point.color,point.alpha*fade*opacity,point.spark);
      }
      if(reduce)return points;

      // Reuse existing particle positions in world space, so snow flies off
      // the hooves rather than moving along with the sleigh between frames.
      const sleigh=team[0];
      if(sleigh?.opacity>.025&&!sleigh.airborne&&Number.isFinite(sleigh.progress))drawTrace(sleigh);
      drawMotes(motes,time);
      drawMotes(runnerMotes,time);
      if(sleigh?.opacity>.10&&!sleigh.airborne&&time>=nextRunner){
        nextRunner=time+(compact?.090:.073);
        runnerStep++;
        for(const side of [-1,1]){
          emit(sleigh,-.282,.006,side,time,false,compact?1:2);
          if(runnerStep%2===0)emit(sleigh,.298,.010,side,time,false,1);
        }
      }
      for(let i=0;i<landings.length;i++){
        const member=team[i+1],airborne=landings[i];
        if(!member?.run||member.airborne||member.opacity<.10){
          airborne.fill(false);
          continue;
        }
        for(let leg=0;leg<airborne.length;leg++){
          const height=member.run.lift+member.run.offsets[leg][3];
          if(height>.039)airborne[leg]=true;
          if(airborne[leg]&&height<.014){
            airborne[leg]=false;
            const foot=legs[leg].hoof[0]+member.run.offsets[leg][2];
            emit(member,foot,height,leg%2===0?-1:1,time,true,compact?11:14);
          }
        }
      }
      return points;
    };
  };
})();
