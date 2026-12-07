(() => {
  const T=window.THREE, stage=document.getElementById('scene');
  const button=document.getElementById('replay'), status=document.getElementById('status');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const preview=stage.hasAttribute('data-preview');
  const compact=preview||matchMedia('(max-width: 700px)').matches;
  const defaultZoom=compact?.85:.79;
  const query=new URLSearchParams(location.search);
  const theme=query.get('theme')??stage.dataset.defaultTheme;
  const stardust=query.get('scene')==='stardust'||theme==='rose';
  const roseTheme=stardust&&theme==='rose';
  const villageEnabled=stardust&&(roseTheme||query.get('village')==='1');
  const minPitch=stardust?-.15:-.22,maxPitch=stardust?.28:.39;
  function measureStardust(){
    const width=stage.clientWidth,height=stage.clientHeight;
    const cx=width/2,cy=height/2;
    const radius=Math.max(1,Math.min(width*.444,(button.offsetTop-cy-10)/1.26));
    const unit=radius*.223;
    const zoom=unit*Math.max(1,.626*height/Math.max(1,width))/(.141*Math.max(1,height));
    return {width,height,cx,cy,radius,unit,zoom};
  }
  if(stardust)stage.dataset.scene='stardust';
  if(roseTheme){
    document.body.dataset.layout='christmas-greeting';
    stage.dataset.theme='rose';
    document.title='玫瑰雪夜 · 星光圣诞树';
    document.querySelector('meta[name="theme-color"]').content='#000000';
    stage.setAttribute('aria-label','粉色圣诞树在星尘球里缓缓转动。拖动可调整角度，散开后可以看照片，轻点雪花可进入冰晶世界。');
  }else if(villageEnabled){
    stage.dataset.village='polar-night';
    stage.setAttribute('aria-label','极光下的平安夜。雪山和小镇环绕着星尘球，雪橇升空时一道星光从小屋飞向极光。拖动可调整角度，点击树或按空格可让粒子散开再聚。');
  }
  let shellLayout=stardust?measureStardust():null;
  const sleighModelSize=compact?.72:.77;
  const TAU=2*Math.PI;
  const crownY=5.51;
  const impactAt=.92;
  const spiralStart=roseTheme?.18:impactAt+.10;
  const spiralDuration=4.85, spiralTip=1.13, tailLength=.17;
  const revealDirection=roseTheme?1:-1;
  const spiralFoot=roseTheme?-.13:0;
  const revealEnd=roseTheme?spiralTip:-tailLength;
  const spiralEnd=spiralStart+spiralDuration;
  const climaxAt=spiralEnd+.13, revealDuration=climaxAt+.78;
  const greetingDeparture=revealDuration+.36,greetingFlightTime=1.55;
  const greetingReplyDelay=.22,greetingReplyTime=1.30;
  const firstFireworkAt=revealDuration+.10;
  const galaxySweepAt=firstFireworkAt+window.treeFireworksDuration+.17;
  const galaxySweepDuration=3.10;
  const clamps=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=n=>{const t=clamps(n);return t*t*(3-2*t);};
  let seed=74081;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const skirt={base:.45,top:1.52,flare:compact?.17:.30};
  const radiusAt=y=>.08+2.14*Math.pow(clamps(1-y/5.25),.88);
  const branchRadiusAt=y=>radiusAt(y)*(1+skirt.flare*(1-smooth((y-skirt.base)/(skirt.top-skirt.base))));
  const lanterns=[
    [.68,3.54],[2.06,3.70],[3.47,3.43],[5.02,3.64],
    [1.35,2.81],[2.48,2.60],[3.93,2.85],[5.48,2.65],
    [.81,1.93],[2.03,1.99],[3.22,2.06],[4.66,1.95]
  ].map(([angle,y])=>{
    const radius=radiusAt(y)*.99;
    return {x:radius*Math.cos(angle),y,z:radius*Math.sin(angle)};
  });
  const colors=roseTheme?{
    frost:[0xbf4872,0xdb638c,0xf97aa5,0xff9db7,0xffb8be,0xffdbd5],
    pine:[0x702340,0x933152,0xb84365,0xe55e81],
    lilac:[0xe0538c,0xf783ab,0xffc7d4],
    gold:[0xeea093,0xffbcaa,0xffcebc,0xffdfd0,0xfff0e5],
    garland:[0xf27182,0xff8797,0xffa1a8,0xffbaba,0xffd9c5],
    rose:[0xc72660,0xea4b78,0xff85a3],
    silver:[0xe4aec6,0xf1c6d7,0xffe2e6,0xfff2ee],
    mist:[0x865c75,0xa9748f,0xba8a9f,0xd9b1bd],
    sparkle:[0xf392b6,0xffb3bf,0xffd4c7,0xffe7e1],
    orbit:[0x98466c,0xb35c81,0xd57998,0xe58eae,0xfdaabd,0xffc8d3]
  }:{
    frost:[0x5997e4,0x7bb3f6,0x9ccafa,0xb4dafb,0xcdeaff,0xecf7ff],
    pine:[0x549682,0x6eb19a,0x90ceb5,0xade2c9],
    lilac:[0xad93e5,0xc3a9f6,0xddc9fb],
    gold:[0xf2b76f,0xffc680,0xffd69e,0xffe6b6,0xfff1d6],
    garland:[0xffa959,0xffba70,0xffca84,0xffdb98,0xffecc3],
    rose:[0xf6548e,0xff7ba8,0xffaac6],
    silver:[0xa3c9ff,0xc0deff,0xdbeaff,0xf1faff],
    mist:[0x7a9ddf,0xa2b7ef,0xa7a3e0,0xc9d6ff],
    sparkle:[0xb6dfff,0xdff4ff,0xd9c8ff,0xffdfa7],
    orbit:[0x669efa,0x70b3f6,0xa2d3ff,0xa7e7fa,0x92d7ff,0xd3e9ff]
  };
  const tone=(classic,rose)=>roseTheme?rose:classic;
  const particleLight=tone(1,1.17);
  const toRGB=c=>[c>>16&255,c>>8&255,c&255].map(x=>x/255);
  const pick=list=>list[Math.floor(random()*list.length)];
  const garlandData={turns:5.55,base:.50,rise:4.65};
  const orbitTilt={x:.27,z:-.18};
  function garlandAt(value,lane=0){
    const {turns,base,rise}=garlandData;
    const a=value*TAU*turns-.62;
    const y=base+value*rise+Math.sin(a*2+.58)*(.075-.031*value)+lane*.026;
    const r=radiusAt(y)*(.993+lane*.018)+.038*Math.sin(a*7+.35);
    return [r*Math.cos(a),y,r*Math.sin(a)];
  }
  const cometLane=.78;
  const cometTop=[0,crownY,.12];
  const cometFoot=[0,.43,.12];
  const lowerJoin=garlandAt(0,cometLane),upperJoin=garlandAt(1,cometLane);
  const impactPoint=roseTheme?cometFoot:cometTop;

  function cometAt(track){
    if(roseTheme&&track<0){
      const fromFoot=clamps((track-spiralFoot)/-spiralFoot);
      return cometFoot.map((value,axis)=>mix(value,lowerJoin[axis],fromFoot));
    }
    if(track<=1)return garlandAt(Math.max(track,0),cometLane);
    const fromTip=clamps((spiralTip-track)/(spiralTip-1));
    return cometTop.map((value,axis)=>mix(value,upperJoin[axis],fromTip));
  }

  function revealTrack(x,y,z){
    const height=(y-garlandData.base)/garlandData.rise;
    const angle=Math.atan2(z,x);
    // Let each branch light up on the side the comet is passing.
    const phase=(angle+.62)/TAU-height*garlandData.turns;
    return clamps(height+(phase-Math.round(phase))*.96/garlandData.turns,0,1.05);
  }

  function createParticles(){
    const particles=[];
    function point(x,y,z,size,opacity,color,kind=0,track=0,shape=0){
      const f=random(), orbit=random()*TAU;
      const range=3.1+random()*2.5;
      const source=[Math.cos(orbit)*range,.2+random()*5.72,Math.sin(orbit)*range];
      let warmth=0,lampHeight=0;
      // Nearby branches keep a little of the lantern's color after the wave.
      if(kind===0){
        let nearest=.51;
        for(const lamp of lanterns){
          const distance=(x-lamp.x)**2+(y-lamp.y)**2+(z-lamp.z)**2;
          if(distance>=nearest)continue;
          nearest=distance;
          lampHeight=revealTrack(lamp.x,lamp.y,lamp.z);
        }
        warmth=(1-nearest/.51)**2;
      }
      if(kind===0||kind===3||kind===6)track=revealTrack(x,y,z);
      particles.push({x,y,z,size,opacity,color,kind,track,shape,f,source,warmth,lampHeight});
    }

    // Each layer is a skirt of overlapping branches, including an inner layer
    // of particles so the tree keeps depth when it is turned sideways.
    for(let tier=0;tier<13;tier++){
      const y0=.45+tier*.376;
      const tierRadius=branchRadiusAt(y0);
      const count=Math.round((compact?650:1140)*(.22+.78*clamps(radiusAt(y0)/2.05)));
      const armCount=Math.max(6,12-Math.round(tier*.45));
      for(let i=0;i<count;i++){
        const arm=Math.floor(random()*armCount), spread=(random()+random()-1)*.85;
        const a=(arm+spread)*TAU/armCount+tier*.71;
        const skin=random();
        const f=skin<.59?.57+.43*Math.sqrt(random()):.14+.76*random();
        const jag=.93+.08*Math.cos((a-tier*.71)*armCount)+.033*Math.sin(a*7+tier*2);
        const r=tierRadius*f*jag*(.96+random()*.095);
        const y=y0+(1-f)*.36-(.045+.055*Math.sin(a*armCount))*f+(random()+random()-1)*.47;
        const jewel=random()<.022, rare=random()<.075;
        const pineShade=f<.58||Math.cos(a*3-tier*.53)>.29;
        const palette=jewel?colors.lilac:pineShade?colors.pine:
          f>.81?colors.frost.slice(2):colors.frost.slice(0,5);
        const col=pick(palette);
        const size=jewel?.050+random()*.034:rare?.037+random()*.029:.020+random()*.023;
        point(Math.cos(a)*r,y,Math.sin(a)*r,size,.55+random()*.35,col,0,0,jewel||rare&&random()<.18?1:0);
      }
      for(let i=0;i<(compact?117:192);i++){
        const arm=Math.floor(random()*armCount), offset=(random()+random()-1)*.74;
        const a=(arm+offset)*TAU/armCount+tier*.71;
        const r=tierRadius*(.91+.10*random())*(.92+.081*Math.cos((a-tier*.71)*armCount));
        const y=y0-.061+.057*Math.cos(a*armCount)+(.5-random())*.095;
        const beam=i%14===0;
        const rimPalette=Math.cos(a*3-tier*.53)>.55?colors.pine:colors.frost.slice(2,5);
        point(Math.cos(a)*r,y,Math.sin(a)*r,beam?.056+random()*.023:.023+random()*.023,
          .42+random()*.37,pick(rimPalette),0,0,beam?1:0);
      }
    }
    // Fine grains fill the volume continuously between the branch layers.
    for(let i=0;i<(compact?1850:4350);i++){
      const y=.48+4.68*(1-(1-random())**.70), a=random()*TAU;
      const radius=branchRadiusAt(y)*(.30+.69*Math.sqrt(random()))*(.92+.08*Math.cos(a*8+y*2));
      const tint=i%8===0?colors.gold:i%3===0?colors.pine:colors.frost;
      point(Math.cos(a)*radius,y,Math.sin(a)*radius,.025+random()*.020,.48+random()*.34,pick(tint));
    }

    // A light strand is a narrow ribbon of many small grains, with a few bright
    // clusters on it. Its brightness flows in the direction of the star.
    const strandSamples=compact?1080:1560;
    for(let i=0;i<strandSamples;i++){
      const p=i/(strandSamples-1);
      const lane=i%5===0?-1:0;
      const [x,y,z]=garlandAt(p,lane);
      const grain=i%8===0;
      point(x+(random()-.5)*.020,y+(random()-.5)*.028,z+(random()-.5)*.020,
        grain?.054+random()*.035:.033+random()*.018,.73+random()*.25,pick(colors.garland),1,p,grain?1:0);
    }
    for(let i=0;i<(compact?67:108);i++){
      const p=(i+.3)/(compact?67:108);
      const [x,y,z]=garlandAt(p,.8);
      point(x,y,z,.055+random()*.039,.76+random()*.23,tone(0xffdf9e,0xffcdc0),1,p,i%7===0?1:0);
    }

    // Larger ornaments are separate light shapes, anchored to the 3D tree so
    // they move with its rotation, entrance and scatter all the way through.
    const ornamentLevels=[{y:.75,n:10},{y:1.32,n:9},{y:1.91,n:9},{y:2.52,n:8},
      {y:3.13,n:8},{y:3.70,n:6},{y:4.27,n:5},{y:4.75,n:4}];
    ornamentLevels.forEach(({y,n},layer)=>{
      for(let i=0;i<n;i++){
        const a=(i+.27)*TAU/n+layer*1.31+(random()-.5)*.21;
        const level=y+(random()-.5)*.20;
        const radius=radiusAt(level)*(1.01+random()*.072);
        const type=(layer+i*3)%7;
        const snow=type===3||type===5;
        const star=type===1||type===6;
        const shape=snow?4:star?3:2;
        const color=snow?pick(colors.silver):star?pick(colors.gold):type===0||type===2?pick(colors.rose):tone(0xffc88c,0xe8828f);
        const size=(.188+random()*.074)*(1-layer*.032);
        const x=radius*Math.cos(a),z=radius*Math.sin(a);
        point(x,level,z,size,.99,color,6,0,shape);
        if(shape===2){
          point(x,level+size*.295,z,.032,.84,tone(0xffe6b4,0xffe1d1),6,0,0);
        }
      }
    });

    const starOutline=Array.from({length:10},(_,i)=>{
      const angle=Math.PI/2+i*TAU/10, radius=i%2?.205:.515;
      return [Math.cos(angle)*radius,Math.sin(angle)*radius];
    });
    const bevelDepth=y=>.047+.177*clamps(1-Math.abs(y)/.45);
    for(let i=0;i<starOutline.length;i++){
      const [ax,ay]=starOutline[i], [bx,by]=starOutline[(i+1)%starOutline.length];
      for(let j=0;j<35;j++){
        const t=j/35, spark=j%9===0;
        const scatter=random()-.5;
        const face=j%2===0?1:-1;
        const y=mix(ay,by,t);
        const depth=stardust?face*bevelDepth(y)+scatter*.047:scatter*.035;
        point(mix(ax,bx,t),crownY+y,.12+depth,
          .027+random()*.021,.75+random()*.24,pick(colors.gold),2,0,spark?1:0);
      }
      for(let j=0;j<(compact?18:26);j++){
        const spread=Math.sqrt(random()), t=random();
        const scatter=random()-.5;
        const face=j%2===0?1:-1;
        const y=mix(ay,by,t)*spread;
        // Two tapered faces meet at the star outline and rise toward the central ridge.
        const depth=stardust?face*(bevelDepth(y)+.165*(1-spread))+scatter*.078:scatter*.08;
        point(mix(ax,bx,t)*spread,crownY+y,.12+depth,
          .018+random()*.030,.43+random()*.47,pick(colors.gold),2);
      }
    }
    point(0,crownY,.14,stardust?1.30:.78,stardust?.44:.26,tone(0xffce81,0xffabbd),2);
    point(0,crownY,.16,stardust?.30:.21,stardust?.92:.74,tone(0xfff6d6,0xffe6d6),2);

    // Distant stars drift slowly behind the falling flakes.
    for(let i=0;i<(compact?274:494);i++){
      const a=random()*TAU,r=2.45+random()**1.2*3.20;
      const twinkle=i%13===0;
      point(Math.cos(a)*r,.30+random()*6.25,Math.sin(a)*r,twinkle?.057+random()*.055:.012+random()*.029,
        twinkle?.39+random()*.30:.16+random()*.41,i%10===0?tone(0xffcc95,0xf1b8b7):pick(colors.mist),4,0,twinkle?1:0);
    }
    for(let i=0;i<(compact?23:37);i++){
      const y=.63+random()*4.97, a=i*2.399+.38;
      const r=radiusAt(y)+.52+random()*1.13;
      const star=i%4===1;
      point(Math.cos(a)*r,y,Math.sin(a)*r,.083+random()*.063,.42+random()*.37,
        star?pick(colors.gold):pick(colors.silver),4,0,star?3:4);
    }
    // Keep the larger glints close to the branches so the sparkle reads as
    // part of the tree, with room for the smaller snow beyond it.
    for(let i=0;i<(compact?95:166);i++){
      const y=.40+Math.pow(random(),1.18)*5.18;
      const angle=i*2.399963+(random()-.5)*.32;
      const r=radiusAt(y)+.14+random()*.65;
      const glint=i%3===0;
      point(r*Math.cos(angle),y,r*Math.sin(angle),glint?.070+random()*.050:.041+random()*.034,
        .50+random()*.37,pick(colors.sparkle),3,0,glint?1:0);
    }
    const cometTints=roseTheme?[0xfc7299,0xffe3d4,0xffadcb,0xff87a4,0xffbdbc]:
      [0xffa350,0xfff3c2,0xb5dfff,0xffab57,0xffdfaa];
    for(let i=0;i<78;i++){
      const t=Math.max(0,(i-2)/75);
      const size=i===0?.78:i===1?.37:i===2?.24:.021+.157*(1-t)**2;
      const color=cometTints[i===0?0:i<3?1:i%5===0?2:i%3===0?3:4];
      point(0,0,0,size,i===0?.63:1,color,5,t,i===2||i>2&&i%11===0?1:0);
    }
    // The rose scene draws its snow across the shared sky instead.
    if(!roseTheme){
      for(let i=0;i<(compact?180:326);i++){
        const x=random(),y=random(),depth=random();
        const crystal=i%8===0,near=depth>.76;
        const size=crystal?.062+depth*.084:near?.039+random()*.037:.016+random()*.027;
        point(x,y,depth,size,.45+depth*.30,pick(colors.silver),7,0,crystal?4:0);
      }
    }
    // Stagger the lanterns so more come into view as the tree turns.
    for(const {x,y,z} of lanterns){
      point(x,y,z,y>3.2?.314:.35,.99,tone(0xffce87,0xffaab1),6,0,5);
    }
    // Each turn of the gold garland has a separate ring just outside the branches.
    const orbitRows=Math.ceil(garlandData.turns);
    for(let row=0;row<orbitRows;row++){
      const level=garlandData.base+garlandData.rise*(row+.53)/garlandData.turns;
      const orbitRadius=Math.min(compact?2.02:2.66,radiusAt(level)+(compact?.39:.59));
      const count=Math.round(compact?56+orbitRadius*43:96+orbitRadius*65);
      const grainScale=.76+orbitRadius*.12;
      for(let i=0;i<count;i++){
        const phase=(i+random())/count, a=phase*TAU;
        const stray=i%4===0, glint=i%17===0;
        const grain=(random()+random()-1)*(stray?.37:.11)*grainScale;
        const radius=orbitRadius+grain;
        const x=radius*Math.cos(a), z=radius*Math.sin(a);
        const y=level+x*orbitTilt.x+z*orbitTilt.z+(random()-.5)*(stray?.20:.066);
        const size=(glint?.090+random()*.046:(stray?.030:.042)+random()*.036)*grainScale;
        point(x,y,z,size,(stray?.24:.72)+random()*.27,pick(colors.orbit),8,row+phase,glint?1:0);
      }
    }
    // Let fine grains taper outward and down from the lowest branch tips.
    for(let i=0;i<(compact?370:750);i++){
      const branchY=.31+random()*.62, angle=random()*TAU;
      const spread=i%3===0?random():0;
      const edge=spread>0?.92+.12*Math.sqrt(random()):.79+.24*Math.sqrt(random());
      const y=branchY-spread*(.28+.12*Math.cos(angle*5+branchY));
      const reach=spread*(compact?.34:.52)*(.80+.20*Math.sin(angle*7));
      const radius=branchRadiusAt(branchY)*edge*(.95+.05*Math.cos(angle*12+branchY*8))+reach;
      const tint=i%4===0?colors.pine:colors.frost;
      point(Math.cos(angle)*radius,y,Math.sin(angle)*radius,.021+random()*.022,
        (.43+random()*.37)*(1-.25*smooth((edge-.94)/.09))*(1-.67*spread),pick(tint));
    }
    return particles;
  }

  function followOrnaments(points){
    const anchors=points.filter(p=>p.kind===6&&p.shape>=2);
    const lights=Array.from({length:3},()=>({x:0,y:0,z:0,strength:0}));
    const hits=[];
    return (sleigh,reduce)=>{
      hits.length=0;
      if(!reduce&&!sleigh.airborne&&sleigh.opacity>.025){
        for(const point of anchors){
          const distance=Math.hypot(point.x-sleigh.x,point.y-sleigh.y-.17,point.z-sleigh.z);
          if(distance<.72)hits.push({point,distance});
        }
        hits.sort((a,b)=>a.distance-b.distance);
      }
      for(let i=0;i<lights.length;i++){
        const light=lights[i],hit=hits[i];
        light.strength=0;
        if(!hit)continue;
        const {point,distance}=hit;
        // Ease out near a tie, so the edge of the light never jumps to the next ornament.
        const priority=hits[3]?smooth((hits[3].distance-distance)/.103):1;
        light.x=point.x;light.y=point.y;light.z=point.z;
        light.strength=sleigh.opacity*priority*(1-smooth((distance-.12)/.60));
      }
      return lights;
    };
  }

  const vertexShader=`
    attribute vec3 aSource;
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aKind;
    attribute float aTrack;
    attribute float aSeed;
    attribute float aShape;
    attribute vec2 aLamp;
    uniform float uTime;
    uniform float uBurst;
    uniform float uScale;
    uniform float uSnowScale;
    uniform float uTrail;
    uniform float uTrailAlpha;
    uniform float uMotion;
    uniform float uDrawing;
    uniform float uIgnition;
    uniform float uCrown;
    uniform float uCrownFlash;
    uniform vec2 uCrownFacing;
    uniform float uOrbit;
    uniform float uStarlight;
    uniform float uGreetingReply;
    uniform vec4 uPassingLights[3];
    varying vec3 vTint;
    varying float vAlpha;
    varying float vShape;
    varying float vOrnament;
    varying float vRoll;

    vec2 rotate(vec2 v,float a){
      float s=sin(a),c=cos(a);
      return mat2(c,s,-s,c)*v;
    }
    float glowBand(float offset,float width){
      float distance=offset/width;
      return exp(-distance*distance);
    }
    vec3 comet(float track){
      ${roseTheme?`if(track<0.)return mix(vec3(${cometFoot.join(',')}),vec3(${lowerJoin.join(',')}),clamp((track-(${spiralFoot}))/${-spiralFoot},0.,1.));`:''}
      if(track>1.){
        float fromTip=clamp((${spiralTip}-track)/${spiralTip-1},0.,1.);
        return mix(vec3(0.,${crownY},.12),vec3(${upperJoin.join(',')}),fromTip);
      }
      float t=max(track,0.);
      float a=t*${TAU*garlandData.turns}-.62;
      float y=${garlandData.base.toFixed(2)}+t*${garlandData.rise}+sin(a*2.+.58)*(.075-.031*t)+${cometLane*.026};
      float r=(.08+2.14*pow(clamp(1.-y/5.25,0.,1.),.88))*${.993+cometLane*.018}+.038*sin(a*7.+.35);
      return vec3(r*cos(a),y,r*sin(a));
    }
    void main(){
      float seed=aSeed;
      float twinkle=mix(.93,.62+.38*pow(.5+.5*sin(uTime*(.7+seed*2.1)+seed*71.),2.),uMotion);
      float opacity=aAlpha, diameter=aSize;
      vec3 q=position;
      vec3 tint=aColor;
      bool orbit=aKind>7.5;
      if(aKind>6.5&&!orbit){
        float speed=.043+q.z*.053+seed*.025;
        float progress=fract(q.y+uTime*speed*uMotion);
        float side=q.x+.027*sin(uTime*(.65+q.z*.36)+seed*45.)*uMotion;
        gl_Position=vec4(side*2.-1.,1.13-progress*2.26,0.,1.);
        gl_PointSize=clamp(diameter*uSnowScale,1.,44.);
        vAlpha=opacity*smoothstep(.026,.12,progress)*(1.-smoothstep(.86,.98,progress));
        vTint=tint;
        vShape=aShape;
        vOrnament=0.;
        vRoll=0.;
        return;
      }
      bool ornament=aKind>5.5&&aKind<6.5;
      bool garland=aKind>.5&&aKind<1.5;
      float passing=0.,roll=0.;
      if(aKind<2.5||ornament){
        bool crown=aKind>1.5&&aKind<2.5;
        if(crown){
          vec2 offset=q.xz-vec2(0.,.12);
          q.xz=vec2(0.,.12)+mat2(uCrownFacing.x,uCrownFacing.y,-uCrownFacing.y,uCrownFacing.x)*offset;
        }
        float distance=(uTrail-aTrack)*${revealDirection.toFixed(1)};
        q.xz=rotate(q.xz,sin(uTime*.86+seed*34.)*.011*uMotion);
        q.y+=sin(uTime*1.33+seed*43.)*.023*uMotion;
        float side=seed>.5?1.:-1.;
        q.xz=rotate(q.xz,uBurst*side*(.30+seed*.41));
        q.xz=q.xz*(1.+uBurst*(.52+seed*.91))+normalize(aSource.xz)*uBurst*(.52+seed*.65);
        q.y+=uBurst*((position.y-2.73)*(.16+seed*.30)+sin(seed*47.)*1.15);
        opacity*=.97+uBurst*.03;
        diameter*=1.+uBurst*.22;
        if(garland){
          float travel=fract(uTime*.22-aTrack+1.);
          float pulse=exp(-pow(min(travel,1.-travel)/.067,2.))*uMotion;
          float reached=smoothstep(-.018,.025,distance);
          float flare=glowBand(distance,.042)*uDrawing;
          opacity*=reached*(1.16+pulse*.14+flare*1.15);
          diameter*=1.17+flare*.98+pulse*.24*reached;
          tint=mix(tint,vec3(${tone('1.,.86,.62','1.,.76,.78')}),flare*.51);
        }
        if(aKind<.5){
          float reveal=distance+(seed-.5)*.057;
          float wave=glowBand(reveal-.054,.041)*.32*uDrawing;
          float lanternGlow=aLamp.x*smoothstep(-.025,.045,(uTrail-aLamp.y)*${revealDirection.toFixed(1)})*.51;
          opacity*=smoothstep(-.028,.042,reveal)*(1.+wave*.40);
          tint=mix(tint,vec3(${tone('1.,.78,.48','1.,.47,.61')}),min(.72,wave+lanternGlow));
          diameter*=1.+wave*.36+lanternGlow*.34;
          if(uStarlight>.001){
            float edge=smoothstep(.42,1.08,length(position.xz));
            float light=uStarlight*edge*glowBand(position.y-2.71,.65);
            tint=mix(tint,vec3(${tone('.83,.92,1.','1.,.80,.86')}),light*.32);
            opacity*=1.+light*.27;
            diameter*=1.+light*.14;
          }
        }
        if(ornament){
          float kindle=glowBand(distance-.045,.055)*uDrawing;
          opacity*=smoothstep(-.022,.038,distance)*(1.+kindle*.37);
          diameter*=1.+kindle*.18;
        }
        if(crown){
          opacity*=uCrown*(1.+uCrownFlash*.64);
          diameter*=.90+.14*sin(uTime*2.4+seed)+uCrownFlash*(aSize>.14?.72:.40);
        }
        if(!crown&&uIgnition>-.26&&uIgnition<1.25){
          float ignition=glowBand(uIgnition-aTrack,.126);
          opacity*=1.+ignition*.12;
          diameter*=1.+ignition*(ornament?.09:.15);
          tint=mix(tint,vec3(${tone('1.,.90,.68','1.,.81,.79')}),ignition*.14);
        }
      }else if(aKind<4.5){
        q.xz=rotate(q.xz,uTime*.069*uMotion);
        q.y+=.23*sin(uTime*.52+seed*28.)*uMotion;
        if(aKind<3.5)opacity*=smoothstep(-.01,.065,(uTrail-aTrack)*${revealDirection.toFixed(1)});
      }else if(orbit){
        float row=floor(aTrack);
        q.xz=rotate(q.xz,uTime*(.14+row*.015+seed*.045)*uMotion);
        q.y+=dot(q.xz-position.xz,vec2(${orbitTilt.x},${orbitTilt.z}));
        float glimmer=.5+.5*sin(fract(aTrack)*18.849556-uTime*.81+row*.77);
        float reached=(uTrail-(row+.53)/${garlandData.turns})*${revealDirection.toFixed(1)};
        float lit=max(uOrbit,smoothstep(-.018,.075,reached));
        opacity*=lit*(.81+.28*glimmer*glimmer)*(1.-.46*uBurst);
      }else{
        float place=uTrail-aTrack*${tailLength}*${revealDirection.toFixed(1)};
        q=comet(min(place,${spiralTip}));
        opacity*=pow(1.-aTrack,1.45)*uTrailAlpha*smoothstep(${spiralFoot-.02},${spiralFoot+.024},place)*
          (1.-smoothstep(${spiralTip+.001},${spiralTip+.018},place));
        q.y+=sin(seed*41.)*.14*aTrack;
        q.xz*=1.+sin(seed*62.)*.10*aTrack;
        twinkle=1.;
      }
      vec4 mv=modelViewMatrix*vec4(q,1.);
      float reply=0.;
      if(ornament){
        for(int i=0;i<3;i++){
          vec4 lamp=uPassingLights[i];
          float matchLamp=1.-smoothstep(.08,.108,length(position-lamp.xyz));
          passing=max(passing,matchLamp*lamp.w);
        }
        tint=mix(tint,vec3(${tone('1.,.83,.57','1.,.72,.76')}),passing*.29);
        diameter*=1.+passing*.15;
        opacity*=1.+passing*.28;
        if(aShape>4.5)roll=passing*.22*sin(uTime*6.6+seed*6.);
        if(uGreetingReply>=0.){
          float onset=.5-clamp(mv.x/4.8,-.40,.40)+(seed-.5)*.085;
          reply=glowBand(uGreetingReply-onset,.10);
          tint=mix(tint,vec3(1.,.94,.98),reply*.52);
          diameter*=1.+reply*.31;
          opacity*=1.+reply*.47;
        }
      }
      if(ornament||garland||orbit){
        vec4 axis=modelViewMatrix*vec4(0.,q.y,0.,1.);
        float facing=smoothstep(-.34,.32,mv.z-axis.z);
        if(orbit)opacity*=mix(.22,1.,facing);
        else opacity*=garland?mix(.67,1.,facing):mix(.26,1.12,facing);
        if(ornament)diameter*=.93+.13*facing;
      }
      if((aKind<.5||aKind>2.5&&aKind<4.5)&&aShape>.5&&aShape<1.5){
        float blink=pow(.5+.5*sin(uTime*(1.7+seed*2.4)+seed*73.),5.)*uMotion;
        opacity*=.69+blink*.54;
        diameter*=1.+blink*.19;
      }
      float depth=clamp(11./max(1.,-mv.z),.56,1.65);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(diameter*uScale*(.84+.28*twinkle)*depth*${tone('1.','1.045')},1.,104.);
      vAlpha=clamp(opacity*(.62+.38*twinkle)*${tone('1.',String(particleLight))},0.,1.);
      vTint=tint;
      vShape=aShape;
      vOrnament=ornament?1.+passing+reply*.64:0.;
      vRoll=roll;
    }
  `;
  const fragmentShader=`
    varying vec3 vTint;
    varying float vAlpha;
    varying float vShape;
    varying float vOrnament;
    varying float vRoll;
    const float PI=3.14159265;
    float softLine(float position,float width){
      return 1.-smoothstep(width,width+.036,abs(position));
    }
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      if(abs(vRoll)>.002){
        vec2 hook=vec2(0.,-.69);
        float cs=cos(vRoll),sn=sin(vRoll);
        p=hook+mat2(cs,-sn,sn,cs)*(p-hook);
      }
      float radius=length(p);
      float halo=pow(max(0.,1.-radius),2.08);
      float core=1.-smoothstep(.065,.50,radius);
      float opacity=halo*.64+core*.70;
      vec3 color=mix(vTint,vec3(${tone('1.,.98,.89','1.,.89,.90')}),core*${tone('.23','.11')});
      if(vShape>4.5){
        float body=(1.-smoothstep(.32,.36,abs(p.x)))*(1.-smoothstep(.40,.44,abs(p.y-.03)));
        float glass=(1.-smoothstep(.24,.29,abs(p.x)))*(1.-smoothstep(.30,.35,abs(p.y-.03)));
        float roof=softLine(p.y+.63-.67*abs(p.x),.044)*(1.-smoothstep(.34,.40,abs(p.x)));
        float handle=softLine(length((p-vec2(0.,-.69))*vec2(1.,.88))-.132,.026)*
          (1.-smoothstep(-.60,-.55,p.y));
        float base=softLine(p.y-.47,.045)*(1.-smoothstep(.34,.40,abs(p.x)));
        vec2 flame=(p-vec2(0.,.11))*vec2(7.,3.8);
        float light=exp(-dot(flame,flame));
        float brass=max(body-glass,max(roof,max(handle,base)));
        float mullion=glass*softLine(p.x,.022)*.39;
        opacity=max(halo*.84,max(brass*.82,glass*.38+light*.60+mullion));
        color=mix(vTint,vec3(${tone('1.,.97,.83','1.,.94,.89')}),clamp(light*.86+(roof+base)*.18,0.,1.));
      }else if(vShape>3.5){
        float angle=atan(-p.y,p.x)+PI*.50;
        float sector=mod(angle+PI/6.,PI/3.)-PI/6.;
        vec2 arm=vec2(cos(sector),abs(sin(sector)))*radius;
        float spine=softLine(arm.y,.033)*(1.-smoothstep(.78,.85,arm.x));
        float fork=softLine(arm.y-(arm.x-.35)*.68,.024)*smoothstep(.34,.39,arm.x)*(1.-smoothstep(.54,.59,arm.x));
        float tip=softLine(arm.y-(arm.x-.55)*.64,.022)*smoothstep(.54,.59,arm.x)*(1.-smoothstep(.70,.75,arm.x));
        float crystal=max(spine,max(fork,tip));
        opacity=max(halo*.22,crystal*.96);
        color=mix(vTint,vec3(.91,.99,1.),crystal*.28);
      }else if(vShape>2.5){
        float angle=atan(p.x,-p.y);
        float stepAngle=PI/5.;
        float side=abs(mod(angle+stepAngle,stepAngle*2.)-stepAngle);
        float edge=.77*.35*sin(stepAngle)/(.35*sin(stepAngle-side)+.77*sin(side));
        float star=1.-smoothstep(edge-.02,edge+.048,radius);
        opacity=max(halo*.33,star*.93);
        color=mix(vTint,vec3(${tone('1.,.96,.76','1.,.92,.89')}),(.19+core*.44)*star);
      }else if(vShape>1.5){
        float globe=1.-smoothstep(.562,.613,radius);
        float rim=exp(-pow((radius-.546)/.055,2.))*globe;
        vec2 upper=p-vec2(-.21,-.23),lower=p-vec2(.28,.30);
        float shine=exp(-dot(upper,upper)*33.);
        float reflected=exp(-dot(lower,lower)*18.);
        color=mix(vTint*.63,vTint,.48+rim*.25);
        color=mix(color,vec3(${tone('1.,.94,.82','1.,.93,.91')}),shine*.74+reflected*.10);
        opacity=halo*.30+globe*(.71+rim*.20+shine*.20);
      }else if(vShape>.5){
        vec2 a=abs(p);
        float rays=exp(-a.x*25.-a.y*3.25)+exp(-a.y*25.-a.x*3.25);
        opacity=max(opacity*.86,rays*.67*(1.-smoothstep(.64,.98,radius)));
      }
      if(vOrnament>.5&&vShape>1.5){
        float passing=max(0.,vOrnament-1.);
        opacity+=(.19+passing*.30)*(1.-smoothstep(.24,.96,radius));
        color=mix(color,vec3(${tone('1.,.86,.63','1.,.74,.78')}),passing*.20);
      }
      if(radius>1.||vAlpha*opacity<.018)discard;
      gl_FragColor=vec4(color,clamp(opacity,0.,1.)*vAlpha);
    }
  `;

  function createWebGL(canvas,points){
    // The stardust scene uses soft-edged point sprites, so it can skip multisampling.
    const options={alpha:true,antialias:!stardust};
    const context=canvas.getContext('webgl2',options)||canvas.getContext('webgl',options);
    if(!context)throw new Error('WebGL unavailable');
    const renderer=new T.WebGLRenderer({canvas,context,...options});
    const dpr=Math.min(devicePixelRatio||1,stardust?1.4:compact?1.65:1.55);
    renderer.setPixelRatio(dpr);renderer.setClearColor(0,0);
    const geometry=new T.BufferGeometry();
    const vector=(name,get)=>{
      const data=new Float32Array(points.length*3);
      points.forEach((p,i)=>data.set(get(p),i*3));
      geometry.setAttribute(name,new T.BufferAttribute(data,3));
    };
    vector('position',p=>[p.x,p.y,p.z]);vector('aSource',p=>p.source);vector('aColor',p=>toRGB(p.color));
    geometry.setAttribute('aLamp',new T.Float32BufferAttribute(points.flatMap(p=>[p.warmth,p.lampHeight]),2));
    for(const [name,prop] of [['aSize','size'],['aAlpha','opacity'],['aKind','kind'],['aTrack','track'],['aSeed','f'],['aShape','shape']]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(points.map(p=>p[prop]),1));
    }
    const uniforms={
      uTime:{value:0},uBurst:{value:0},uScale:{value:1},uSnowScale:{value:1},
      uTrail:{value:spiralTip},uTrailAlpha:{value:0},uMotion:{value:1},
      uDrawing:{value:0},uIgnition:{value:-1},uCrown:{value:0},uCrownFlash:{value:0},uOrbit:{value:0},uGreetingReply:{value:-1},
      uStarlight:{value:0},
      uCrownFacing:{value:new T.Vector2(1,0)},
      uPassingLights:{value:Array.from({length:3},()=>new T.Vector4())}
    };
    const material=new T.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,transparent:true,
      depthWrite:false,depthTest:false,blending:T.AdditiveBlending
    });
    const particleMesh=new T.Points(geometry,material);
    particleMesh.frustumCulled=false;
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,60);
    const group=new T.Group();
    group.add(particleMesh);
    scene.add(group);
    const drawSleigh=window.treeSleighRenderer.webgl(T,group,sleighModels,uniforms.uScale,sleighModelSize);
    const box={width:1,height:1,distance:11.05};
    const projectedPoint=new T.Vector3();
    function project(x,y,z,out){
      projectedPoint.set(x,y,z).applyMatrix4(group.matrixWorld).project(camera);
      out.x=(projectedPoint.x*.5+.5)*box.width;
      out.y=(.5-projectedPoint.y*.5)*box.height;
    }
    function resize(){
      box.width=stage.clientWidth;box.height=Math.max(stage.clientHeight,1);
      camera.aspect=box.width/box.height;
      box.distance=11.05*Math.max(1,.626/camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(box.width,box.height,false);
      const pixelScale=Math.min(box.width*(compact?.319:.245),box.height*.177)*dpr;
      uniforms.uSnowScale.value=pixelScale*(stardust?.55:1);
      uniforms.uScale.value=shellLayout?shellLayout.unit*dpr*1.24:pixelScale*defaultZoom;
    }
    return {mode:'webgl',project,resize,draw(p){
      uniforms.uTime.value=p.time;
      uniforms.uBurst.value=p.burst;
      uniforms.uTrail.value=p.trail;
      uniforms.uTrailAlpha.value=p.trailAlpha;
      uniforms.uMotion.value=p.reduce?0:1;
      uniforms.uDrawing.value=p.drawing?1:0;
      uniforms.uIgnition.value=p.ignition;
      uniforms.uCrown.value=p.crown;
      uniforms.uCrownFlash.value=p.crownFlash;
      uniforms.uCrownFacing.value.set(p.crownCos,p.crownSin);
      uniforms.uOrbit.value=p.orbit;
      uniforms.uStarlight.value=p.starlight;
      uniforms.uGreetingReply.value=p.greetingReply;
      p.passingLights.forEach(({x,y,z,strength},i)=>uniforms.uPassingLights.value[i].set(x,y,z,strength));
      group.rotation.y=p.yaw;
      drawSleigh(p.team,p.time,p.snow);
      if(camera.zoom!==p.zoom){
        camera.zoom=p.zoom;
        camera.updateProjectionMatrix();
      }
      camera.position.set(0,2.79+box.distance*Math.sin(p.pitch),box.distance*Math.cos(p.pitch));
      camera.lookAt(0,2.79,0);
      renderer.render(scene,camera);
      introOptics.draw(p,project);
    }};
  }

  function createCanvas(canvas,points){
    const ctx=canvas.getContext('2d');
    const stride=preview?4:3;
    // Keep the closely spaced lights readable at the preview's lower density.
    const subset=points.filter((p,i)=>p.kind===1?p.size>.054||i%3!==0:
      p.kind===2||p.kind>=5||p.shape>=2||p.kind===4&&p.size>.052||i%stride===0);
    const tiles=new Map();
    const dpr=Math.min(devicePixelRatio||1,preview?1:1.55);
    let width=0,height=0,unit=0,sin=0,cos=1,pitchSin=0,pitchCos=1;
    const projected={};
    function project(x,y,z,out){
      const xx=x*cos+z*sin,zz=z*cos-x*sin;
      const perspective=11/Math.max(6,11-zz);
      out.x=width*.5+xx*unit*perspective;
      out.y=height*.5-((y-2.79)*pitchCos-zz*pitchSin)*unit*perspective;
      out.depth=zz*pitchCos;
      out.scale=perspective;
      return out;
    }
    function tile(color,shape,ornament=false,tinted=false){
      const glow=ornament&&shape>=2;
      const key=color+':'+shape+':'+glow+':'+tinted;
      const cached=tiles.get(key);
      if(cached)return cached;
      const sprite=document.createElement('canvas');sprite.width=sprite.height=32;
      const brush=sprite.getContext('2d');
      const hex='#'+color.toString(16).padStart(6,'0');
      const g=brush.createRadialGradient(16,16,0,16,16,16);
      g.addColorStop(0,shape<2?(tinted?hex:tone('#fff8dc','#fff1e9')):hex+(glow?'80':'55'));
      g.addColorStop(.21,hex+(shape<2?'ef':glow?'68':'40'));
      g.addColorStop(.54,hex+(shape<2?'65':glow?'3c':'22'));
      g.addColorStop(1,hex+'00');
      brush.fillStyle=g;brush.fillRect(0,0,32,32);
      brush.translate(16,16);
      if(shape===1){
        brush.fillStyle=hex+'aa';
        brush.fillRect(-.5,-12,1,24);brush.fillRect(-12,-.5,24,1);
      }else if(shape===2){
        const globe=brush.createRadialGradient(-3.4,-3.7,.4,0,0,9.6);
        globe.addColorStop(0,'#fff3e1');globe.addColorStop(.40,hex);
        globe.addColorStop(.83,hex+'ca');globe.addColorStop(1,hex+'fa');
        brush.fillStyle=globe;
        brush.beginPath();brush.arc(0,0,9.5,0,TAU);brush.fill();
      }else if(shape===3){
        brush.beginPath();
        for(let i=0;i<10;i++){
          const angle=i*TAU/10-Math.PI/2,radius=i%2?5.6:12.3;
          const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
          if(i===0)brush.moveTo(x,y);
          else brush.lineTo(x,y);
        }
        brush.closePath();
        brush.fillStyle=hex;brush.fill();
      }else if(shape===4){
        brush.strokeStyle=hex;brush.lineWidth=glow?1.65:1.35;brush.lineCap='round';
        brush.beginPath();
        for(let i=0;i<6;i++){
          brush.moveTo(0,0);brush.lineTo(0,-13);
          for(const distance of [5.6,8.9]){
            brush.moveTo(-2.5,-distance-2.7);brush.lineTo(0,-distance);
            brush.lineTo(2.5,-distance-2.7);
          }
          brush.rotate(TAU/6);
        }
        brush.stroke();
      }else if(shape===5){
        const glass=brush.createRadialGradient(0,1.8,.5,0,1.8,7.8);
        glass.addColorStop(0,'#fff8dc');
        glass.addColorStop(.38,hex);
        glass.addColorStop(1,hex+'4d');
        brush.fillStyle=glass;brush.fillRect(-5.1,-6,10.2,12.4);
        brush.strokeStyle=hex;brush.lineWidth=1.2;brush.lineJoin='round';
        brush.strokeRect(-5.1,-6,10.2,12.4);
        brush.beginPath();
        brush.moveTo(-6,-6);brush.lineTo(0,-10);brush.lineTo(6,-6);
        brush.moveTo(-6,7.5);brush.lineTo(6,7.5);
        brush.moveTo(0,-5.6);brush.lineTo(0,6.4);
        brush.stroke();
        brush.beginPath();brush.arc(0,-11.3,1.7,0,TAU);brush.stroke();
      }
      tiles.set(key,sprite);return sprite;
    }
    for(const p of subset){
      const tinted=p.kind===8||roseTheme&&(p.kind===0||p.kind===1);
      p.sprite=tile(p.color,p.shape,p.kind===6,tinted);
    }
    const warmSprites=Array.from({length:6},(_,shape)=>tile(tone(0xffca90,0xff93a8),shape));
    const passingHalo=tile(tone(0xffc88e,0xffb4bb),0);
    const replyHalo=roseTheme?tile(0xffe0f0,0,false,true):null;
    const drawSleigh=window.treeSleighRenderer.canvas(ctx,sleighModels,
      (color,shape=0,tinted=false)=>tile(color,shape,false,tinted),sleighModelSize);
    const c=.626;
    return {mode:'canvas',project,resize(){
      width=stage.clientWidth;height=Math.max(1,stage.clientHeight);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    },draw(frame){
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
      ctx.globalCompositeOperation='lighter';
      unit=height*.141*frame.zoom/(Math.max(1,c*height/width));
      const snowScale=Math.min(width*(compact?.319:.245),height*.177)*(stardust?.55:1);
      sin=Math.sin(frame.yaw);cos=Math.cos(frame.yaw);
      pitchSin=Math.sin(frame.pitch);pitchCos=Math.cos(frame.pitch);
      const driftSin=Math.sin(frame.time*.069),driftCos=Math.cos(frame.time*.069);
      for(const p of subset){
        let x=p.x,y=p.y,z=p.z,alpha=p.opacity,scale=1,warm=0;
        if(p.kind===7){
          const speed=.043+z*.053+p.f*.025;
          const progress=(y+frame.time*speed)%1;
          const side=x+(frame.reduce?0:.027*Math.sin(frame.time*(.65+z*.36)+p.f*45));
          const size=Math.max(1,p.size*snowScale);
          ctx.globalAlpha=alpha*smooth((progress-.026)/.094)*(1-smooth((progress-.86)/.12));
          ctx.drawImage(p.sprite,side*width-size/2,(progress*1.13-.065)*height-size/2,size,size);
          continue;
        }
        if(p.kind<=2||p.kind===6){
          const distance=(frame.trail-p.track)*revealDirection;
          if(p.kind===2){
            x=p.x*frame.crownCos-(p.z-.12)*frame.crownSin;
            z=.12+p.x*frame.crownSin+(p.z-.12)*frame.crownCos;
          }
          x+=frame.burst*p.source[0]*.40;
          y+=frame.burst*Math.sin(p.f*45)*1.10;
          z+=frame.burst*p.source[2]*.40;
          if(p.kind===0){
            const reveal=distance+(p.f-.5)*.057;
            const wave=frame.drawing?Math.exp(-(((reveal-.054)/.041)**2))*.32:0;
            const cast=p.warmth*smooth(((frame.trail-p.lampHeight)*revealDirection+.025)/.070)*.51;
            alpha*=smooth((reveal+.028)/.070)*(1+wave*.40);
            warm=wave+cast;
            scale+=wave*.36+cast*.34;
            if(frame.starlight>.001){
              const edge=smooth((Math.hypot(p.x,p.z)-.42)/.66);
              const light=frame.starlight*edge*Math.exp(-(((p.y-2.71)/.65)**2));
              alpha*=1+light*.27;
              scale*=1+light*.14;
            }
          }else if(p.kind===1){
            const reached=smooth((distance+.018)/.043);
            const flare=frame.drawing?Math.exp(-((distance/.042)**2)):0;
            alpha*=reached*(1.26+flare*1.15);
            scale=1.42+flare*.98;
          }else if(p.kind===2){
            alpha*=frame.crown*(1+frame.crownFlash*.64);
            scale+=frame.crownFlash*(p.size>.14?.72:.40);
          }else{
            const kindle=frame.drawing?Math.exp(-(((distance-.045)/.055)**2)):0;
            alpha*=smooth((distance+.022)/.060)*(1+kindle*.37);
            scale+=kindle*.18;
          }
          if(p.kind!==2&&frame.ignition>-.26&&frame.ignition<1.25){
            const ignition=Math.exp(-(((frame.ignition-p.track)/.126)**2));
            alpha*=1+ignition*.12;
            scale*=1+ignition*(p.kind===6?.09:.15);
            warm+=ignition*.22;
          }
        }else if(p.kind===5){
          const t=frame.trail-p.track*tailLength*revealDirection;
          if(frame.trailAlpha<.01||t<spiralFoot-.02||t>spiralTip+.018)continue;
          [x,y,z]=cometAt(Math.min(t,spiralTip));
          const spread=1+Math.sin(p.f*62)*.10*p.track;
          x*=spread;z*=spread;
          y+=Math.sin(p.f*41)*.14*p.track;
          alpha*=frame.trailAlpha*(1-p.track)**1.45*
            smooth((t-spiralFoot+.02)/.044)*(1-smooth((t-spiralTip-.001)/.017));
        }else if(p.kind===8){
          const row=Math.floor(p.track);
          const reached=(frame.trail-(row+.53)/garlandData.turns)*revealDirection;
          const lit=Math.max(frame.orbit,smooth((reached+.018)/.093));
          if(lit===0)continue;
          const angle=frame.time*(.14+row*.015+p.f*.045);
          const cos=Math.cos(angle),sin=Math.sin(angle);
          x=p.x*cos-p.z*sin;
          z=p.x*sin+p.z*cos;
          y+=(x-p.x)*orbitTilt.x+(z-p.z)*orbitTilt.z;
          const glimmer=.5+.5*Math.sin((p.track-row)*TAU*3-frame.time*.81+row*.77);
          alpha*=lit*(.81+.28*glimmer**2)*(1-.46*frame.burst);
        }else{
          if(p.kind===3)alpha*=smooth(((frame.trail-p.track)*revealDirection+.01)/.075);
          if(!frame.reduce){
            x=p.x*driftCos-p.z*driftSin;
            z=p.x*driftSin+p.z*driftCos;
            y+=.23*Math.sin(frame.time*.52+p.f*28);
          }
        }
        if(alpha<.009)continue;
        if(!frame.reduce&&(p.kind===0||p.kind===3||p.kind===4)&&p.shape===1){
          const blink=(.5+.5*Math.sin(frame.time*(1.7+p.f*2.4)+p.f*73))**5;
          alpha*=.69+blink*.54;
          scale+=blink*.19;
        }
        project(x,y,z,projected);
        const ornament=p.kind===6;
        let passing=0,reply=0;
        if(ornament){
          for(const light of frame.passingLights){
            if(!light.strength)continue;
            const distance=Math.hypot(p.x-light.x,p.y-light.y,p.z-light.z);
            passing=Math.max(passing,(1-smooth((distance-.08)/.028))*light.strength);
          }
          scale*=1+passing*.15;
          alpha*=1+passing*.28;
          if(frame.greetingReply>=0){
            const lateral=x*cos+z*sin;
            const onset=.5-clamps(lateral/4.8,-.40,.40)+(p.f-.5)*.085;
            reply=Math.exp(-(((frame.greetingReply-onset)/.10)**2));
            scale*=1+reply*.31;
            alpha*=1+reply*.47;
          }
        }
        if(p.kind===8){
          alpha*=mix(.22,1,smooth((projected.depth+.34)/.66));
        }else if(ornament||p.kind===1){
          const facing=smooth((projected.depth+.34)/.66);
          alpha*=ornament?mix(.26,1.12,facing):mix(.68,1,facing);
          if(ornament)scale*=.93+.13*facing;
        }
        const size=Math.max(1.4,p.size*unit*projected.scale*1.25*scale);
        const sx=projected.x,sy=projected.y;
        const shimmer=Math.sin(frame.time*(frame.reduce?0:1.8)+p.f*40);
        ctx.globalAlpha=clamps(alpha*particleLight*(ornament||p.kind===1?.89+.09*shimmer:.74+.22*shimmer));
        if(ornament&&p.shape===5&&passing>.01){
          const hook=size*.345;
          ctx.save();ctx.translate(sx,sy-hook);
          ctx.rotate(passing*.22*Math.sin(frame.time*6.6+p.f*6));
          ctx.drawImage(p.sprite,-size/2,hook-size/2,size,size);
          ctx.restore();
        }else{
          ctx.drawImage(p.sprite,sx-size/2,sy-size/2,size,size);
        }
        if(passing>.025&&p.shape>=2){
          const halo=size*1.45;
          ctx.globalAlpha*=passing*.46;
          ctx.drawImage(passingHalo,sx-halo/2,sy-halo/2,halo,halo);
        }
        if(reply>.015){
          const halo=size*1.65;
          const priorAlpha=ctx.globalAlpha;
          ctx.globalAlpha=clamps(alpha)*reply*.61;
          ctx.drawImage(replyHalo,sx-halo/2,sy-halo/2,halo,halo);
          ctx.globalAlpha=priorAlpha;
        }
        if(warm>.11){
          ctx.globalAlpha*=warm*.72;
          ctx.drawImage(warmSprites[p.shape],sx-size/2,sy-size/2,size,size);
        }
      }
      drawSleigh(frame.team,frame.time,project,unit,frame.snow);
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      introOptics.draw(frame,project);
    }};
  }

  const particles=createParticles();
  const hitParticles=particles.filter((p,i)=>p.kind===6||(p.kind===0||p.kind===1)&&i%4===0);
  const sleighModels=window.createParticleSleighModels();
  const updateSleigh=window.createTreeSleigh(garlandAt,compact);
  const updateSleighSnow=window.createTreeSleighSnow(garlandAt,compact,sleighModelSize);
  const {climbTime,flightTime}=window.treeSleighTiming;
  const flightEnd=climbTime+flightTime;
  const updateFinale=window.createTreeSleighFinale(garlandAt,crownY,climbTime,compact);
  const introEffects=roseTheme?null:window.createTreeIntroEffects(impactPoint,compact,{impactAt});
  const introOptics=window.createTreeIntroOptics(stage,{
    meteors:introEffects,impactAt,impactPoint,crownY,cometAt,
    spiralFoot,spiralTip,revealDirection,
    firstBurst:firstFireworkAt,roseTheme
  });
  const updateGifts=window.createTreeSleighGifts(compact,sleighModelSize,climbTime);
  const ornamentLights=followOrnaments(particles);
  const setting=window.renderWinterSetting(stage,defaultZoom,villageEnabled,roseTheme);
  const sky=roseTheme?document.createElement('div'):stage.querySelector('.galaxy-sky');
  if(roseTheme){
    sky.className='christmas-sky';
    sky.setAttribute('aria-hidden','true');
    document.body.prepend(sky);
  }
  const snowflakeVisit=roseTheme?window.createSnowflakeVisit(document.getElementById('snowflake-world'),syncPlayback):null;
  if(snowflakeVisit)stage.querySelector('.snowflake-entry').addEventListener('click',snowflakeVisit.open);
  const galaxy=window.createParticleGalaxy(sky,branchRadiusAt,defaultZoom,roseTheme,snowflakeVisit?.open);
  const aurora=villageEnabled&&!roseTheme?window.createVillageAurora(sky):null;
  const shell=stardust?window.createTreeStardustShell(stage,roseTheme):null;
  const greetingPanel=roseTheme?document.querySelector('.christmas-greeting'):null;
  const greeting=greetingPanel?window.createTreeGreeting(greetingPanel,scheduleFrame):null;
  const greetingFlight=greeting?window.createGreetingFlight(greetingFlightTime):null;
  const greetingOrigin={x:0,y:0};
  const photoGallery=roseTheme?window.createTreePhotoGallery(stage,scheduleFrame):null;
  if(photoGallery)button.textContent='散开看照片';
  let canvas=document.createElement('canvas'),renderer;
  canvas.setAttribute('aria-hidden','true');
  function fallback(){
    const replacement=document.createElement('canvas');
    replacement.setAttribute('aria-hidden','true');
    canvas.replaceWith(replacement);canvas=replacement;
    renderer=createCanvas(replacement,particles);
    renderer.resize();stage.dataset.renderer=renderer.mode;
  }
  stage.prepend(canvas);
  if(preview){
    renderer=createCanvas(canvas,particles);
    renderer.resize();stage.dataset.renderer=renderer.mode;
  }else{
    try{
      renderer=createWebGL(canvas,particles);
      renderer.resize();stage.dataset.renderer=renderer.mode;
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback();scheduleFrame();},{once:true});
    }catch{fallback();}
  }
  const layoutObserver=new ResizeObserver(()=>{
    if(shell){
      shellLayout=measureStardust();
      shell.resize(shellLayout);
    }
    renderer.resize();
    const village=setting.resize(shellLayout);
    const greetingBounds=greetingPanel?.getBoundingClientRect();
    if(greetingBounds)greetingBounds.y+=document.body.scrollTop;
    galaxy.resize(sky.clientWidth,sky.clientHeight,shellLayout,greetingBounds);
    aurora?.resize(stage.clientWidth,stage.clientHeight);
    introOptics.resize(village);
    greeting?.resize();
    scheduleFrame();
  });
  layoutObserver.observe(stage);
  if(roseTheme)layoutObserver.observe(sky);

  const openAtFlight=villageEnabled&&query.get('moment')==='flight';
  const climbOffset=openAtFlight?climbTime-1.25:0;
  const started=performance.now()-(openAtFlight?revealDuration+climbOffset:0)*1000;
  let yaw=.30+climbOffset*TAU/46,targetYaw=yaw,pitch=.067,targetPitch=pitch,gesture=null;
  let spinSpeed=0,resumeSpinAt=0;
  const frameInterval=1000/(preview?20:30)-1;
  let state='lighting',burstAt=-Infinity,sleighAt=Infinity,previous=-Infinity;
  let frameRequest=0,onScreen=true;
  let pausedAt=null,pausedDuration=0;
  function sceneTime(wallTime=performance.now()){
    return (pausedAt??wallTime)-pausedDuration;
  }
  stage.dataset.state=state;
  function changeState(next){
    if(next===state)return;
    state=next;stage.dataset.state=next;
    button.disabled=next!=='ready'&&next!=='photos';
    if(photoGallery){
      if(next==='scattering')photoGallery.show();
      if(next==='ready'||next==='gathering')photoGallery.hide();
      button.textContent=next==='photos'?'聚成圣诞树':next==='gathering'?'正在聚拢…':'散开看照片';
    }
    status.textContent=next==='ready'?'圣诞树已点亮':next==='photos'?'照片已展开':'星光正在移动';
  }
  function burst(){
    if(state!=='ready'&&state!=='photos')return;
    burstAt=sceneTime();changeState(state==='photos'?'gathering':'scattering');scheduleFrame();
  }
  function touchesTree(event){
    const rect=stage.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    const padding=Math.max(event.pointerType==='touch'?16:9,Math.min(rect.width,rect.height)*.015);
    const center={},tip={};
    renderer.project(0,crownY,.12,center);
    renderer.project(0,crownY+.515,.12,tip);
    const starRadius=Math.abs(tip.y-center.y);
    if(Math.hypot(center.x-x,center.y-y)<=starRadius+padding)return true;
    // Follow the projected branches as the camera tilts, including the flared base.
    return hitParticles.some(p=>{
      renderer.project(p.x,p.y,p.z,center);
      const radius=padding+(p.kind===6?p.size*starRadius:0);
      return (center.x-x)**2+(center.y-y)**2<=radius*radius;
    });
  }
  button.addEventListener('click',event=>{event.stopPropagation();burst();});
  if(photoGallery)button.addEventListener('touchend',event=>{
    if(button.disabled||!event.cancelable||event.touches.length||event.changedTouches.length!==1)return;
    const {clientX,clientY}=event.changedTouches[0];
    const {left,right,top,bottom}=button.getBoundingClientRect();
    if(clientX<left||clientX>right||clientY<top||clientY>bottom)return;
    event.preventDefault();
    burst();
  },{passive:false});
  stage.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button,dialog,.tree-photo-gallery')||state==='photos'||gesture)return;
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove',event=>{
    if(gesture?.id!==event.pointerId)return;
    const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
    gesture.distance+=Math.hypot(dx,dy);
    if(gesture.distance>6){
      stage.dataset.dragging='';
      targetYaw+=dx*TAU/Math.max(350,Math.min(stage.clientWidth,920));
      targetPitch=clamps(targetPitch+dy*.0023,minPitch,maxPitch);
      scheduleFrame();
    }
    gesture.x=event.clientX;gesture.y=event.clientY;
  });
  function release(event){
    if(gesture?.id!==event.pointerId)return;
    if(event.type==='pointerup'&&gesture.distance<=6&&state==='ready'&&touchesTree(event))burst();
    if(gesture.distance>6)resumeSpinAt=sceneTime()+1250;
    gesture=null;delete stage.dataset.dragging;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,release);
  stage.addEventListener('keydown',event=>{
    if(![' ','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(event.key)||event.target.closest('button,dialog'))return;
    event.preventDefault();
    if(event.key===' '||event.key==='Enter'){burst();return;}
    resumeSpinAt=sceneTime()+1250;
    if(event.key==='ArrowLeft')targetYaw-=.25;
    if(event.key==='ArrowRight')targetYaw+=.25;
    if(event.key==='ArrowUp')targetPitch=clamps(targetPitch-.10,minPitch,maxPitch);
    if(event.key==='ArrowDown')targetPitch=clamps(targetPitch+.10,minPitch,maxPitch);
    if(event.key==='Home'){targetYaw=yaw+Math.atan2(Math.sin(.30-yaw),Math.cos(.30-yaw));targetPitch=.067;}
    scheduleFrame();
  });
  function scheduleFrame(){
    if(!frameRequest&&onScreen&&!document.hidden&&!snowflakeVisit?.active)frameRequest=requestAnimationFrame(frame);
  }
  function syncPlayback(){
    const wallTime=performance.now();
    if(!onScreen||document.hidden||snowflakeVisit?.active){
      if(pausedAt===null)pausedAt=wallTime;
      cancelAnimationFrame(frameRequest);
      frameRequest=0;
      return;
    }
    if(pausedAt!==null){
      pausedDuration+=wallTime-pausedAt;
      pausedAt=null;
    }
    scheduleFrame();
  }
  document.addEventListener('visibilitychange',syncPlayback);
  motion.addEventListener('change',scheduleFrame);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      onScreen=entry.isIntersecting;
      syncPlayback();
    }).observe(stage);
  }

  function sendGreeting(age){
    if(!greetingFlight)return;
    if(age<0||age>=greetingFlight.end){
      greetingFlight.clear();
      return;
    }
    const ink=greeting.getWritingStart?.();
    if(!ink)return;
    const sceneRect=stage.getBoundingClientRect(),textRect=greetingPanel.getBoundingClientRect();
    renderer.project(0,crownY,.14,greetingOrigin);
    greetingOrigin.x+=sceneRect.left;
    greetingOrigin.y+=sceneRect.top;
    greetingFlight.draw(age,greetingOrigin,{x:textRect.left+ink.x,y:textRect.top+ink.y},
      sky.clientWidth,sky.clientHeight);
  }

  function frame(wallTime){
    frameRequest=0;
    if(!onScreen||document.hidden||snowflakeVisit?.active)return;
    const now=sceneTime(wallTime);
    if(now-previous<frameInterval){scheduleFrame();return;}
    const reduce=motion.matches, elapsed=(now-started)/1000, dt=Math.min(.07,(now-previous)/1000);
    previous=now;
    const burstAge=Math.max(0,(now-burstAt)/1000);
    const burstDuration=reduce?.29:2.03;
    const activeBurst=state==='scattering'&&burstAge<burstDuration;
    const spreadTime=reduce?.06:.84,gatherTime=reduce?.06:1.30,albumSpread=1.24;
    let breakout=0;
    if(photoGallery){
      if(state==='scattering')breakout=albumSpread*smooth(burstAge/spreadTime);
      else if(state==='photos')breakout=albumSpread;
      else if(state==='gathering')breakout=albumSpread*(1-smooth(burstAge/gatherTime));
      if(state==='scattering'&&burstAge>=spreadTime)changeState('photos');
    }else if(activeBurst){
      breakout=reduce?.13*Math.sin(burstAge/.29*Math.PI):
        burstAge<.68?smooth(burstAge/.68):1-smooth((burstAge-.68)/1.35);
    }
    const lit=state==='lighting'&&(reduce||elapsed>=revealDuration);
    const regrouped=photoGallery?state==='gathering'&&burstAge>=gatherTime:state==='scattering'&&!activeBurst;
    if(lit||regrouped){
      sleighAt=lit?now-climbOffset*1000:now;
      changeState('ready');
      if(lit&&photoGallery)window.requestIdleCallback?.(photoGallery.prepare,{timeout:1200});
    }
    const drawing=state==='lighting';
    const progress=clamps((elapsed-spiralStart)/spiralDuration);
    const travel=progress*(.64+progress*(.87-.51*progress));
    const trail=drawing?mix(roseTheme?spiralFoot:spiralTip,revealEnd,travel):revealEnd;
    const lightAt=roseTheme?spiralStart:impactAt;
    const trailAlpha=drawing?smooth((elapsed-lightAt+.04)/.20)*(1-smooth((elapsed-spiralEnd+.31)/.38)):0;
    const crownAt=roseTheme?spiralEnd-.025:impactAt;
    const crown=drawing?smooth((elapsed-crownAt)/.19):1;
    const orbit=drawing?smooth((elapsed-climaxAt+.25)/.82):1;
    const ignition=drawing?(elapsed-climaxAt)/.31:-1;
    const meteorImpact=drawing&&introEffects;
    const impact=meteorImpact?Math.exp(-(((elapsed-impactAt)/.157)**2)):0;
    const introZoom=meteorImpact?1-.054*(1-smooth((elapsed-.12)/1.42))+.070*impact:1;
    const zoom=(shellLayout?.zoom??defaultZoom)*introZoom;
    const sleighTime=Math.max(0,(now-sleighAt)/1000);
    const ready=state==='ready';
    const finale=updateFinale(sleighTime,ready,reduce);
    const endingFlash=1.32*Math.exp(-(((elapsed-climaxAt-.34)/.165)**2));
    const greetingAge=elapsed-greetingDeparture;
    const writingAge=greetingAge-greetingFlightTime;
    const replyAge=writingAge-(greeting?.writingDuration??0)-greetingReplyDelay;
    const greetingReply=greeting&&ready&&!reduce&&replyAge>=0&&replyAge<greetingReplyTime?replyAge/greetingReplyTime:-1;
    const sendFlash=greeting&&!reduce?.86*Math.exp(-(((greetingAge-.035)/.135)**2)):0;
    const crownFlash=drawing?endingFlash+impact*1.24:finale.flash+sendFlash;

    const spinning=ready&&!reduce&&!gesture&&now>=resumeSpinAt;
    spinSpeed=spinning?mix(spinSpeed,TAU/46,1-Math.exp(-2.7*dt)):0;
    targetYaw+=spinSpeed*dt;
    const angle=reduce?1:1-Math.exp(-12*dt);
    yaw=mix(yaw,targetYaw,angle);
    pitch=mix(pitch,targetPitch,angle);
    const team=updateSleigh(sleighTime,reduce,ready&&(reduce||sleighTime<flightEnd));
    const snow=updateSleighSnow(elapsed,team,reduce);
    const presents=updateGifts(sleighTime,team[0],ready,reduce);
    const passingLights=ornamentLights(team[0],reduce);
    const intro=introEffects?.draw(elapsed,reduce);
    const flakes=intro?.length||finale.particles.length||presents.length?snow.concat(intro??[],finale.particles,presents):snow;
    const sweepPhase=(elapsed-galaxySweepAt)/galaxySweepDuration;
    const starlight=reduce?0:smooth((sweepPhase-.34)/.18)*(1-smooth((sweepPhase-.63)/.25));
    galaxy.draw(now,reduce?0:elapsed,reduce,sweepPhase,greetingPanel?document.body.scrollTop:0);
    const flightAge=ready?sleighTime-climbTime:-Infinity;
    setting.drawVillage?.(elapsed,flightAge,reduce);
    aurora?.draw(elapsed,flightAge,reduce);
    shell?.draw(reduce?0:elapsed,reduce);
    greeting?.draw(reduce?0:elapsed,reduce,writingAge);
    // The faceted stardust crown turns with the tree. The flat crown faces the viewer.
    const crownTurn=stardust?0:yaw-.24*Math.sin(yaw);
    renderer.draw({time:reduce?0:elapsed,burst:breakout,trail,trailAlpha,crown,crownFlash,orbit,ignition,zoom,starlight,greetingReply,
      yaw,pitch,crownCos:Math.cos(crownTurn),crownSin:Math.sin(crownTurn),reduce,drawing,team,snow:flakes,passingLights,flightAge});
    const photosOpen=state==='photos';
    if(photosOpen||(!reduce&&state==='scattering'&&burstAge>=spreadTime*.65)){
      photoGallery?.draw(shellLayout,now,reduce,photosOpen);
    }
    sendGreeting(reduce?Infinity:greetingAge);
    if(!reduce||state==='lighting'||state==='scattering'||state==='gathering')scheduleFrame();
  }
  syncPlayback();
})();
