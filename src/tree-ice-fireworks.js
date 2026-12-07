(() => {
  const TAU=Math.PI*2;
  const lifetime=2.2;
  const spacing=.52;
  const launchTime=.61;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>{const v=clamp(t);return v*v*(3-2*v);};
  const colors={
    ice:{edge:'#76bcf28a',glow:'#b5e5fbac',core:'#f0fbff',dust:['#88c7f4','#b5dfff','#daeefa','#f6fdff']},
    gold:{edge:'#d28c4585',glow:'#ffd490aa',core:'#fff3d1',dust:['#e2a75c','#f0bf79','#ffdf9b','#fff3cb']}
  };

  function makeGlow(color){
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=64;
    const ctx=sprite.getContext('2d');
    const glow=ctx.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,color.core);
    glow.addColorStop(.18,color.glow);
    glow.addColorStop(.42,color.edge);
    glow.addColorStop(1,'#ffffff00');
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,64,64);
    return sprite;
  }

  function createBurst(crystal,seed){
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
    const arms=[];
    function arm(x,y,angle,length,delay,core){
      const cos=Math.cos(angle),sin=Math.sin(angle);
      arms.push({x,y,dx:cos*length,dy:sin*length,cos,sin,delay,core,
        bend:(random()-.5)*(crystal?.065:.42),phase:random()*TAU});
    }
    if(crystal){
      for(let i=0;i<6;i++){
        const angle=i*TAU/6-Math.PI*.43, cos=Math.cos(angle),sin=Math.sin(angle);
        arm(0,0,angle,.91+random()*.10,0,true);
        for(const [level,len] of [[.37,.29],[.60,.23],[.76,.16]]){
          for(const side of [-1,1]){
            arm(cos*level,sin*level,angle+side*.77,len,.07+level*.15,false);
          }
        }
      }
    }else{
      for(let i=0;i<14;i++){
        const angle=i*TAU/14+.04;
        arm(0,0,angle,.86+random()*.16,0,true);
        for(const side of [-1,1])arm(0,0,angle+side*.13,.68+random()*.28,.035+random()*.055,false);
      }
    }
    const dust=Array.from({length:crystal?320:390},(_,i)=>{
      const a=random()*TAU, radius=.19+random()**.65*.99;
      return {
        x:Math.cos(a)*radius,y:Math.sin(a)*radius,size:.0028+random()*.008,
        drag:1.4+random()*2.7,fall:.11+random()*.19,phase:random()*TAU,
        shade:i%4,fade:.38+random()*.62,delay:random()*.11
      };
    });
    return {arms,dust};
  }

  window.treeFireworksDuration=spacing+lifetime;
  window.createTreeFireworks=(ctx,firstBurst,roseTheme=false)=>{
    const palette=roseTheme?{
      ice:{edge:'#e4a2b784',glow:'#ffd2dfab',core:'#fff3f4',dust:['#ce92a9','#ebb2c4','#ffd1da','#ffeff0']},
      gold:{edge:'#c7608585',glow:'#ffadc8aa',core:'#ffe3e8',dust:['#c96283','#ed88a8','#ffa7c1','#ffd7df']}
    }:colors;
    const show=[
      {starts:firstBurst,shape:createBurst(true,92153),palette:palette.ice,glow:makeGlow(palette.ice)},
      {starts:firstBurst+spacing,shape:createBurst(false,39571),palette:palette.gold,glow:makeGlow(palette.gold)}
    ];
    const start=firstBurst-launchTime,end=show[1].starts+lifetime;
    const point={x:0,y:0};

    function launch(age,x,y,r,flare,direction){
      const t=clamp(1+age/launchTime);
      const straight=t=>t*(.63+.37*t);
      const travel=r*2.06;
      const headX=x+Math.sin(t*Math.PI)*r*.22*direction,headY=y+travel*(1-straight(t));
      ctx.beginPath();
      ctx.moveTo(headX,headY);
      const linger=Math.max(0,t-.26);
      for(let i=1;i<=8;i++){
        const u=t-(t-linger)*i/8;
        ctx.lineTo(x+Math.sin(u*Math.PI)*r*.22*direction,y+travel*(1-straight(u)));
      }
      const fade=smooth(t/.16);
      ctx.lineCap='round';
      ctx.strokeStyle=flare.palette.glow;
      ctx.globalAlpha=fade*.30;
      ctx.lineWidth=Math.max(1.8,r*.026);
      ctx.stroke();
      ctx.strokeStyle=flare.palette.core;
      ctx.globalAlpha=fade*.70;
      ctx.lineWidth=Math.max(.7,r*.008);
      ctx.stroke();
      const size=r*.21;
      ctx.globalAlpha=fade*.88;
      ctx.drawImage(flare.glow,headX-size/2,headY-size/2,size,size);
    }

    function sample(ray,t,open,fall){
      const turn=t*t*ray.bend;
      point.x=ray.x*open+ray.dx*t-ray.sin*turn;
      point.y=ray.y*open+ray.dy*t+ray.cos*turn+fall*(.31+.69*t);
    }

    function bloom(age,x,y,r,flare){
      const fade=1-smooth((age-1.03)/(lifetime-1.03));
      const open=1-Math.exp(-age*4.1), fall=Math.max(0,age-.24)**2*.16;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(r,r);
      const flash=.14+open*.49;
      ctx.globalAlpha=(1-smooth(age/.25))*.92;
      ctx.drawImage(flare.glow,-flash/2,-flash/2,flash,flash);
      for(const ray of flare.shape.arms){
        const elapsed=age-ray.delay;
        if(elapsed<=0)continue;
        const head=1-Math.exp(-elapsed*4.4);
        const intensity=fade*smooth(elapsed/.12)*(.67+.33*Math.sin(age*6+ray.phase)**2);
        const tail=Math.max(0,head-(ray.core?.75:.55));
        ctx.beginPath();
        for(let i=0;i<=7;i++){
          sample(ray,tail+(head-tail)*i/7,open,fall);
          if(i===0)ctx.moveTo(point.x,point.y);
          else ctx.lineTo(point.x,point.y);
        }
        ctx.lineCap='round';
        ctx.strokeStyle=flare.palette.glow;
        ctx.lineWidth=ray.core?.017:.012;
        ctx.globalAlpha=intensity*(ray.core?.53:.28);
        ctx.stroke();
        ctx.strokeStyle=flare.palette.core;
        ctx.lineWidth=ray.core?.0068:.0045;
        ctx.globalAlpha=intensity*(ray.core?.52:.34);
        ctx.stroke();

        // Gaps in the glitter make each arm read as a trail of hot grains.
        const knots=ray.core?15:9;
        for(let i=0;i<knots;i++){
          const t=(i+.45)/knots;
          sample(ray,tail+(head-tail)*t,open,fall);
          const shimmer=.5+.5*Math.sin(age*15+i*7.3+ray.phase);
          const size=(.005+.007*t)*(.78+.44*shimmer);
          const scatter=Math.sin(i*11.83+ray.phase)*.011*t;
          ctx.fillStyle=flare.palette.dust[i%4];
          ctx.globalAlpha=intensity*(.31+.63*shimmer);
          ctx.fillRect(point.x-ray.sin*scatter-size/2,point.y+ray.cos*scatter-size/2,size,size);
        }
        sample(ray,head,open,fall);
        const size=ray.core?.128:.075;
        ctx.globalAlpha=intensity*(ray.core?.94:.71);
        ctx.drawImage(flare.glow,point.x-size/2,point.y-size/2,size,size);
      }
      for(const dust of flare.shape.dust){
        const elapsed=age-dust.delay;
        if(elapsed<=0)continue;
        const drift=1-Math.exp(-elapsed*dust.drag);
        const y=dust.y*drift+elapsed*elapsed*dust.fall;
        const flicker=.57+.43*Math.sin(elapsed*12+dust.phase)**2;
        ctx.globalAlpha=fade*flicker*dust.fade*smooth(elapsed/.17);
        ctx.fillStyle=flare.palette.dust[dust.shade];
        ctx.fillRect(dust.x*drift,y,dust.size,dust.size*(1+.60*drift));
      }
      ctx.restore();
    }

    function draw(time,width,height){
      const portrait=width/height<.76,short=Math.min(width,height);
      show.forEach((flare,i)=>{
        const age=time-flare.starts;
        if(age< -launchTime||age>=lifetime)return;
        const x=width*(i===0?(portrait?.23:.232):(portrait?.775:.787));
        const y=height*(i===0?(portrait?.183:.320):(portrait?.130:.244));
        const radius=short*(i===0?(portrait?.155:.175):(portrait?.143:.167));
        if(age<0)launch(age,x,y,radius,flare,i===0?1:-1);
        else bloom(age,x,y,radius,flare);
      });
    }
    return {start,end,draw};
  };
})();
