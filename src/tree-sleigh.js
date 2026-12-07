(() => {
  const climbTime=16,flightTime=5.4;
  window.treeSleighTiming={climbTime,flightTime};
  const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
  const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
  const hindStride=[
    [0,.068,.069],[.12,.094,.028],[.17,.075,0],[.27,-.002,0],[.39,-.096,0],
    [.49,-.111,.042],[.66,-.046,.106],[.85,.053,.089],[1,.068,.069]
  ];
  const foreStride=[
    [0,-.066,.069],[.18,-.053,.107],[.36,.061,.096],[.46,.106,.043],[.52,.089,0],
    [.64,.003,0],[.79,-.089,0],[.90,-.104,.041],[1,-.066,.069]
  ];
  const bodyLift=[
    [0,.015],[.14,-.026],[.26,-.031],[.38,-.025],[.447,.020],[.54,-.028],
    [.68,-.033],[.79,-.022],[.90,.026],[1,.015]
  ];

  function strideSegment(keys,cycle){
    let index=0;
    while(cycle>keys[index+1][0])index++;
    return index;
  }
  function interpolation(from,to,cycle){
    return smooth((cycle-from[0])/(to[0]-from[0]));
  }
  const between=(a,b,t)=>a+(b-a)*t;

  window.createSleighGallop=()=>{
    const legs=window.particleSleighLegs.map(leg=>({
      ...leg,
      upper:Math.hypot(leg.knee[0]-leg.hip[0],leg.knee[1]-leg.hip[1]),
      lower:Math.hypot(leg.hoof[0]-leg.knee[0],leg.hoof[1]-leg.knee[1])
    }));
    const pose={lift:0,offsets:legs.map(()=>[0,0,0,0])};
    return (timeInCycles,moving)=>{
      if(!moving){
        pose.lift=0;
        for(const offsets of pose.offsets)offsets.fill(0);
        return pose;
      }
      const cycle=timeInCycles-Math.floor(timeInCycles);
      const rise=strideSegment(bodyLift,cycle);
      const liftFrom=bodyLift[rise],liftTo=bodyLift[rise+1];
      pose.lift=between(liftFrom[1],liftTo[1],interpolation(liftFrom,liftTo,cycle));

      legs.forEach(({hip,knee,hoof,fore,phase,upper,lower},leg)=>{
        const progress=(cycle+phase)%1;
        const stride=fore?foreStride:hindStride;
        const index=strideSegment(stride,progress);
        const from=stride[index],to=stride[index+1];
        const easing=interpolation(from,to,progress);
        const dx=hoof[0]+between(from[1],to[1],easing)-hip[0];
        const dy=between(from[2],to[2],easing)-hip[1]-pose.lift;
        const goal=Math.hypot(dx,dy);
        const reach=clamp(goal,Math.abs(upper-lower)+.003,upper+lower-.001);
        const ux=dx/goal,uy=dy/goal;
        // Solve the knee from the two limb lengths. Forelegs and hocks fold in opposite directions.
        const axis=(upper*upper-lower*lower+reach*reach)/(2*reach);
        const bend=Math.sqrt(Math.max(0,upper*upper-axis*axis))*(fore?1:-1);
        const offsets=pose.offsets[leg];
        offsets[0]=hip[0]+ux*axis-uy*bend-knee[0];
        offsets[1]=hip[1]+uy*axis+ux*bend-knee[1];
        offsets[2]=hip[0]+ux*reach-hoof[0];
        offsets[3]=hip[1]+uy*reach-hoof[1];
      });
      return pose;
    };
  };

  function distancesAlong(sample,steps){
    const distances=new Float64Array(steps+1);
    let last=sample(0);
    for(let i=1;i<=steps;i++){
      const point=sample(i/steps);
      distances[i]=distances[i-1]+Math.hypot(point[0]-last[0],point[1]-last[1],point[2]-last[2]);
      last=point;
    }
    return distances;
  }

  function distanceAt(distances,progress){
    const steps=distances.length-1;
    const p=clamp(progress)*steps,index=Math.min(steps-1,Math.floor(p));
    return between(distances[index],distances[index+1],p-index);
  }

  function progressAt(distances,distance){
    let start=0,end=distances.length-1;
    while(end-start>1){
      const middle=(start+end)>>1;
      if(distances[middle]>distance)end=middle;
      else start=middle;
    }
    return (start+(distance-distances[start])/(distances[end]-distances[start]))/(distances.length-1);
  }

  function createSkyRoute(garlandAt,compact){
    const crest=garlandAt(1),approach=garlandAt(.988);
    const launch=crest.map((value,i)=>(value-approach[i])/(climbTime*.012));
    const width=compact?1.66:3.53;
    // Turn in depth on the left, then cross the sky at a slight climb. Each
    // waypoint gives the arriving and departing spans the same velocity.
    const knots=[
      [0,crest,launch],
      [.43,[-.34,5.45,.004],[-.72,.31,-.36]],
      [1.57,[-width,5.42,-.36],[0,-.07,1.58]],
      [2.26,[-width*.80,5.25,.32],[width*.54,-.09,.49]],
      [3.38,[width*.036,5.30,.49],[width*.93,.12,-.17]],
      [4.57,[width*.94,5.45,.04],[width*.42,.10,-.57]],
      [flightTime,[width*1.075,5.52,-.56],[width*.12,.05,-.73]]
    ];
    return age=>{
      let i=0;
      while(i<knots.length-2&&age>knots[i+1][0])i++;
      const [start,from,forward]=knots[i],[end,to,arrive]=knots[i+1];
      const span=end-start;
      const t=clamp((age-start)/span),t2=t*t,t3=t2*t;
      const position=[],velocity=[];
      for(let axis=0;axis<3;axis++){
        const slope0=forward[axis]*span,slope1=arrive[axis]*span;
        position[axis]=(2*t3-3*t2+1)*from[axis]+(t3-2*t2+t)*slope0+
          (-2*t3+3*t2)*to[axis]+(t3-t2)*slope1;
        velocity[axis]=((6*t2-6*t)*from[axis]+(3*t2-4*t+1)*slope0+
          (-6*t2+6*t)*to[axis]+(3*t2-2*t)*slope1)/span;
      }
      return {position,velocity};
    };
  }

  window.createTreeSleigh=(garlandAt,compact=false)=>{
    const team=[
      {part:'sleigh',lead:0,lane:0},
      {part:'deer',lead:.62,lane:1,step:.082,gallop:window.createSleighGallop()},
      {part:'lead-deer',lead:.62,lane:-1,step:0,gallop:window.createSleighGallop()}
    ];
    const strand=distancesAlong(garlandAt,440),skyAt=createSkyRoute(garlandAt,compact);
    const sky=distancesAlong(t=>skyAt(t*flightTime).position,240);
    const strandLength=strand[strand.length-1],skyLength=sky[sky.length-1];
    const routeLength=strandLength+skyLength;

    return function update(time,reduce,visible){
      const age=reduce?0:time;
      const sleighProgress=reduce?.063:clamp(age/climbTime);
      const sleighDistance=age<climbTime?distanceAt(strand,sleighProgress):
        strandLength+distanceAt(sky,(age-climbTime)/flightTime);
      for(const member of team){
        const distance=sleighDistance+member.lead*(1-.37*sleighProgress);
        if(!visible||age>=climbTime+flightTime||distance>=routeLength){
          member.opacity=0;
          member.airborne=false;
          continue;
        }
        const airborne=distance>=strandLength;
        const t=airborne?1:progressAt(strand,distance);
        member.progress=t;
        member.airborne=airborne;
        let dx,dy,dz,fade=1;
        if(airborne){
          const along=distance-strandLength;
          const skyAge=progressAt(sky,along)*flightTime;
          const {position,velocity}=skyAt(skyAge);
          [member.x,member.y,member.z]=position;
          [dx,dy,dz]=velocity;
          fade=1-smooth((skyAge-4.64)/.76);
          member.vx=dx;member.vz=dz;
          // Anticipate the next bend without rounding off the visible route.
          const ahead=skyAt(progressAt(sky,Math.min(skyLength,along+.24))*flightTime).position;
          const behind=skyAt(progressAt(sky,Math.max(0,along-.24))*flightTime).position;
          const guideX=ahead[0]-behind[0],guideZ=ahead[2]-behind[2];
          const gain=Math.hypot(dx,dz)/(Math.hypot(guideX,guideZ)||1);
          const steer=smooth((skyAge-.05)/.34);
          dx=between(dx,guideX*gain,steer);
          dz=between(dz,guideZ*gain,steer);
        }else{
          [member.x,member.y,member.z]=garlandAt(t);
          // The longer tangent smooths the strand's short decorative ripples.
          const ahead=garlandAt(clamp(t+.012));
          const behind=garlandAt(clamp(t-.012));
          dx=ahead[0]-behind[0];dy=ahead[1]-behind[1];dz=ahead[2]-behind[2];
          member.vx=0;member.vz=0;
        }
        member.heading=Math.atan2(dz,dx);
        member.pitch=clamp(Math.atan2(dy,Math.hypot(dx,dz)),-.12,.16);
        member.scale=1-.27*t;
        member.opacity=reduce?1:smooth(age/1.05)*fade;
        if(member.gallop){
          const lateral=member.lane*Math.min(.181*member.scale,Math.hypot(member.x,member.z)*.65);
          member.x-=Math.sin(member.heading)*lateral;
          member.z+=Math.cos(member.heading)*lateral;
          member.run=member.gallop(age*1.71+member.step,!reduce);
        }
      }
      return team;
    };
  };
})();
