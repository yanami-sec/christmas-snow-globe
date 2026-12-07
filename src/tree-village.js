(() => {
  function polygon(ctx,points,fill){
    ctx.beginPath();
    ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
  }

  function line(ctx,points,color,width){
    ctx.beginPath();
    ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }

  function glow(ctx,x,y,rx,ry,color){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(rx,ry);
    const fade=ctx.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,color);
    fade.addColorStop(1,color.slice(0,7)+'00');
    ctx.fillStyle=fade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  function randomFrom(seed){
    return ()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
  }

  // Height of each alpine ridge, measured up from the village snow line.
  const ridges=[
    [[0,.78],[.04,.67],[.105,.88],[.15,.70],[.19,1.00],[.24,.71],[.31,.55],[.36,.65],[.42,.39],[.53,.29],[.66,.40],[.70,.62],[.75,.56],[.82,.82],[.86,.73],[.93,1.04],[1,.80]],
    [[0,.55],[.052,.69],[.093,1.01],[.123,.79],[.16,.65],[.196,.70],[.27,.46],[.33,.51],[.41,.30],[.52,.17],[.61,.25],[.68,.32],[.73,.53],[.78,.46],[.86,.79],[.90,.72],[.95,.88],[1,.68]]
  ];

  function alpineRidge(ctx,width,floor,relief,layer){
    const cols=Math.max(2,Math.min(900,Math.round(width))),levels=96;
    const texture=document.createElement('canvas');
    texture.width=cols;texture.height=Math.max(2,Math.min(275,Math.ceil(relief*1.13)));
    const paint=texture.getContext('2d'),image=paint.createImageData(cols,texture.height);
    const noise=new Float32Array(1024),random=randomFrom(8104+layer*380);
    for(let i=0;i<noise.length;i++)noise[i]=random();
    const clamp=t=>Math.max(0,Math.min(1,t));
    function rockNoise(x,z){
      const a=Math.floor(x),b=Math.floor(z),i=a+97*b;
      const fx=x-a,fz=z-b,s=fx*fx*(3-2*fx),t=fz*fz*(3-2*fz);
      return (noise[i&1023]*(1-s)+noise[(i+1)&1023]*s)*(1-t)
         +(noise[(i+97)&1023]*(1-s)+noise[(i+98)&1023]*s)*t;
    }
    const anchors=ridges[layer],crest=new Float32Array(cols),surface=new Float32Array((levels+1)*cols);
    let segment=1;
    for(let x=0;x<cols;x++){
      const u=x/(cols-1);
      while(u>anchors[segment][0]&&segment<anchors.length-1)segment++;
      const [l,a]=anchors[segment-1],[r,b]=anchors[segment];
      crest[x]=a+(b-a)*(u-l)/(r-l)+.035*(rockNoise(u*57,.6)-.5)+.010*(rockNoise(u*217,1.3)-.5);
    }
    // A height field comes forward from the skyline. Its normals share the same
    // gullies and ridgelines as the silhouette, even deep in the shaded faces.
    for(let x=0;x<cols;x++){
      const u=x/(cols-1),drift=.045+.071*Math.sin(u*14+layer*2);
      for(let row=0;row<=levels;row++){
        const z=row/levels;
        const sample=clamp(u+z*(drift+.051*(rockNoise(u*9,z*2.7)-.5)))*(cols-1);
        const k=Math.floor(sample),w=sample-k;
        const spine=crest[k]*(1-w)+crest[Math.min(cols-1,k+1)]*w;
        const gully=1-Math.abs(2*rockNoise(u*28+z*2,z*4+layer*9)-1);
        const scree=rockNoise(u*83+gully*1.2,z*10)*.018+rockNoise(u*201,z*25)*.006;
        surface[row*cols+x]=(spine+(gully*.12+scree-.071)*Math.min(z*9,1))*(1-z);
      }
    }
    const rows=texture.height,highest=1.13,px=width/(cols-1),data=image.data;
    const red=layer?21:32,green=layer?39:53,blue=layer?51:66;
    for(let x=0;x<cols;x++){
      let priorY=Math.min(rows-1,Math.floor((1-surface[x]/highest)*rows));
      for(let row=1;row<=levels;row++){
        const i=row*cols+x,h=surface[i],y=Math.min(rows-1,Math.floor((1-h/highest)*rows));
        const nx=(surface[row*cols+Math.max(0,x-1)]-surface[row*cols+Math.min(cols-1,x+1)])*relief/(2*px);
        const nz=(surface[i-cols]-surface[i])*levels*.78;
        const exposure=clamp((-.78*nx+.54+.13*nz)/Math.hypot(nx,1,nz));
        const foot=clamp(h*1.65),stone=(.11+.89*foot)*exposure;
        const snow=clamp((h-.36+.28*(exposure-.42))*2.5)*(.13+.87*exposure);
        const light=stone*27+snow*(layer?48:36);
        const r=red+light,g=green+light*.96,b=blue+light*.88;
        const first=Math.max(0,Math.min(priorY,y)),last=Math.max(priorY,y);
        for(let py=first;py<=last;py++){
          const j=4*(py*cols+x);
          data[j]=r;data[j+1]=g;data[j+2]=b;data[j+3]=255;
        }
        priorY=y;
      }
    }
    paint.putImageData(image,0,0);
    ctx.drawImage(texture,0,floor-relief*highest,width,relief*highest);
  }

  function fir(ctx,x,base,h,rand,close){
    const width=h*(.16+.037*rand()),lean=(rand()-.5)*h*.058;
    const silhouette=close?'#10232c':'#233944';
    const tipX=x+lean;
    ctx.fillStyle=silhouette;ctx.fillRect(x-h*.014,base-h*.24,h*.027,h*.24);
    for(let j=0;j<8;j++){
      const t=(j+1)/8,top=base-h*(1-t*.72),spread=width*t**.85;
      const stem=tipX-lean*t,brow=top+h*(.09+t*.06),left=spread*(.88+rand()*.24),right=spread*(.88+rand()*.24);
      polygon(ctx,[stem,top-h*.09,stem+right*.40,brow-h*.055,stem+right,brow+h*.028,
        stem+right*.64,brow+.002*h,stem+right*.70,brow+h*.038,stem,brow+h*.013,
        stem-left*.57,brow+h*.041,stem-left*.52,brow+h*.013,stem-left,brow+h*.027,stem-left*.37,brow-h*.052],silhouette);
      line(ctx,[stem-left*.83,brow+h*.012,stem-left*.48,brow-h*.018,stem-left*.30,brow-h*.023],
        close?'#839fa754':'#829ba84c',Math.max(.55,h*.013));
    }
  }

  function forest(ctx,width,floor,radius){
    const rand=randomFrom(64817),count=Math.max(65,Math.round(width/5.5));
    const treeline=u=>floor-radius*(.13+Math.abs(u-.5)*.20+.048*Math.sin(u*17.3+.8));
    const woods=ctx.createLinearGradient(0,floor-radius*.32,0,floor);
    woods.addColorStop(0,'#223943');woods.addColorStop(1,'#233944');
    ctx.beginPath();ctx.moveTo(0,floor+radius*.26);
    for(let i=0;i<=count;i++)ctx.lineTo(i/count*width,treeline(i/count));
    ctx.lineTo(width,floor+radius*.26);ctx.closePath();ctx.fillStyle=woods;ctx.fill();
    for(let i=0;i<count;i++){
      const u=(i+rand()*.8)/count,shoulder=Math.abs(u-.5)*2;
      const cluster=.5+.5*Math.sin(u*43+.9*Math.cos(u*71));
      const base=treeline(u)+1;
      const h=radius*(.027+shoulder*.082)*(.46+.54*cluster)*(.6+rand()*.70);
      fir(ctx,width*u,base,h,rand,false);
    }
  }

  function nearbyFirs(ctx,width,floor,radius,narrow){
    const rand=randomFrom(41845);
    // Larger groups give the distant forest an uneven silhouette around the settlement.
    const groves=narrow?[[-.006,.072],[.22,.031],[.78,.033],[1.013,.070]]:
      [[.006,.105],[.105,.062],[.224,.064],[.78,.054],[.905,.088],[.995,.10]];
    for(const [u,size] of groves){
      for(let i=0;i<6;i++){
        const dx=(rand()-.5)*radius*.19;
        const x=u*width+dx,y=floor-radius*(.01+rand()*.04);
        const h=size*radius*(.85+rand()*1.8);
        glow(ctx,x+h*.05,y,h*.3,h*.035,'#132631a0');
        fir(ctx,x,y,h,rand,true);
      }
    }
  }

  function snowbank(ctx,width,height,horizon,depth,radius,seed){
    const rnd=randomFrom(seed);
    const ice=ctx.createLinearGradient(0,horizon-depth,0,horizon+depth*1.5);
    ice.addColorStop(0,'#6c8e972f');ice.addColorStop(.40,'#39596759');ice.addColorStop(1,'#13232f08');
    ctx.beginPath();ctx.moveTo(-2,height+1);
    for(let i=0;i<=150;i++){
      const u=i/150;
      const swell=.32*Math.sin(u*11+seed)+.42*Math.sin(u*5.6+seed*.1)+.075*Math.sin(u*23);
      ctx.lineTo(width*u,horizon+depth*swell+(rnd()-.5)*radius*.002);
    }
    ctx.lineTo(width+2,height+1);ctx.closePath();ctx.fillStyle=ice;ctx.fill();
  }

  function frozenBrook(ctx,width,height,horizon,radius,lampX){
    const rand=randomFrom(75218),depth=Math.max(1,height-horizon);
    function edges(t){
      const center=lampX+width*(.045*Math.sin(5.8*t-.9)+.093*t*t-.041*t);
      const half=width*(.003+.095*t**1.42);
      return [center-half*(.89+.13*Math.cos(9*t)),center+half];
    }
    const extent=92,left=[],right=[];
    for(let j=0;j<=extent;j++){
      const t=j/extent,[l,r]=edges(t),y=horizon+depth*t;
      left.push(l+Math.sin(j*1.6)*t*1.3,y);
      right.unshift(r+Math.cos(j*1.2)*t*1.3,y);
    }
    const ice=ctx.createLinearGradient(0,horizon,0,height);
    ice.addColorStop(0,'#708c9266');ice.addColorStop(.23,'#3b596596');
    ice.addColorStop(.61,'#25414eef');ice.addColorStop(1,'#172f3af7');
    const creekPath=new Path2D(),outline=[...left,...right];
    let minX=Infinity,maxX=-Infinity;
    creekPath.moveTo(outline[0],outline[1]);
    for(let i=0;i<outline.length;i+=2){
      const x=outline[i];
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);
      creekPath.lineTo(x,outline[i+1]);
    }
    creekPath.closePath();ctx.fillStyle=ice;ctx.fill(creekPath);
    line(ctx,left,'#8ca9b33e',Math.min(2.4,radius*.008));
    line(ctx,right,'#adc7cd26',Math.min(1.8,radius*.006));
    for(let j=0;j<350;j++){
      const t=rand(),[l,r]=edges(t),x=l+rand()*(r-l),y=horizon+t*depth;
      const length=(.008+rand()*.18)*(r-l),warm=Math.abs(x-lampX)<width*(.003+.016*t)&&t<.6;
      ctx.globalAlpha=warm?(1-t)*(.10+rand()*.35):.05+.14*rand();
      line(ctx,[x,y,Math.min(r,x+length),y-rand()*.50],warm?'#ffca8b':'#9dbdc5',.50+rand()*.75);
    }
    ctx.globalAlpha=1;
    return {creekPath,creekBounds:{left:Math.max(0,minX),top:horizon,right:Math.min(width,maxX),bottom:height}};
  }

  function pane(ctx,x,y,w,h,lit){
    ctx.fillStyle='#151d28';
    ctx.fillRect(x-1.2,y-1.1,w+2.4,h+2.4);
    if(lit){
      glow(ctx,x+w*.5,y+h*.5,w*1.8,h*1.25,'#e1a15f44');
      const light=ctx.createLinearGradient(x,y,x+.3*w,y+h);
      light.addColorStop(0,'#ffe5ab');
      light.addColorStop(.55,'#ebba77');
      light.addColorStop(1,'#c5854f');
      ctx.fillStyle=light;
    }else{
      ctx.fillStyle='#243546';
    }
    ctx.fillRect(x,y,w,h);
    ctx.fillStyle=lit?'#795941':'#182431';
    ctx.fillRect(x+w*.48,y,.8,h);
    ctx.fillRect(x,y+h*.42,w,.8);
    line(ctx,[x-1.5,y+h+1.2,x+w+1.5,y+h+1.2],'#81909b',1.1);
  }

  // Coordinates are local to the front gable; snow follows the pitch of each roof.
  function cottage(ctx,x,y,scale,mirror,atticDark,seed,addition){
    const rnd=randomFrom(seed);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale*mirror,scale);
    ctx.lineJoin='round';
    glow(ctx,1,2,52,7,'#0b111db0');
    for(const wx of [-29,-2]){
      glow(ctx,wx-3,4.6,14,4.5,'#ffd5963e');
      for(let glint=0;glint<13;glint++){
        const sx=wx-8+(glint*7%17)*.7,sy=2+(glint*11%14)*.51;
        line(ctx,[sx,sy,sx+1.8,sy-.08],'#ffc98835',.61);
      }
    }
    if(addition==='woodshed'){
      polygon(ctx,[35,-31,60,-17,60,-5,35,-1],'#242d36');
      line(ctx,[59,-18,59,-5],'#53606a',1.8);
      for(let log=0;log<6;log++){
        const lx=44+(log%3)*4.4,ly=-8-Math.floor(log/3)*3.4-(log%3)*.4;
        ctx.fillStyle=log%2===0?'#796956':'#62574e';
        ctx.beginPath();ctx.ellipse(lx,ly,2.3,1.7,-.2,0,Math.PI*2);ctx.fill();
      }
      polygon(ctx,[35,-34,47,-37,66,-22,58,-18,33,-29],'#637788');
      line(ctx,[34,-30,58,-18,65,-21],'#afbfca',2);
    }
    polygon(ctx,[-38,0,-38,-34,-17,-60,9,-35,9,1],'#34333a');
    polygon(ctx,[9,-35,42,-43,42,-5,9,1],'#232a34');
    for(let row=0;row<6;row++){
      const dy=-29+row*5.25;
      line(ctx,[-37,dy,8,dy+.4],'#a8805e29',.75);
      line(ctx,[10,dy,41,dy-5.6],'#52606a43',.72);
    }
    pane(ctx,-33,-25,9,12,true);
    pane(ctx,-6,-25,9,12,rnd()>.15);
    pane(ctx,-20,-44,6,7,!atticDark);
    polygon(ctx,[-19,0,-19,-22,-11,-22,-11,0],'#171d24');
    polygon(ctx,[-18,-21,-13,-21,-13,-13,-18,-13],'#856849');
    ctx.fillStyle='#ae8a5e';
    ctx.fillRect(-13.4,-9.8,1,1);
    polygon(ctx,[17,-27,25,-29,25,-17,17,-15],'#b3895a');
    line(ctx,[21,-28,21,-16],'#584434',.9);
    line(ctx,[17,-22,25,-24],'#584434',1);
    polygon(ctx,[-44,-32,-17,-65,18,-74,48,-44,9,-33,-17,-59],'#333d48');
    const roofLight=ctx.createLinearGradient(0,-74,0,-33);
    roofLight.addColorStop(0,'#8295a5');
    roofLight.addColorStop(.58,'#617585');
    roofLight.addColorStop(1,'#465b70');
    polygon(ctx,[-17,-65,17,-74,47,-45,39,-42,29,-41,21,-38,10,-36],roofLight);
    for(let i=0;i<28;i++){
      const a=rnd(), b=.12+rnd()*.72;
      const sx=-17+34*a+27*b,sy=-65-9*a+29*b;
      line(ctx,[sx,sy,sx+1.4+rnd()*3,sy+1+rnd()*2],'#d4e0e72d',.65);
    }
    line(ctx,[-44,-32,-17,-64,10,-35,21,-38,29,-39.5,38,-42.2,47,-44],
      '#b2c4cf',2.3);
    line(ctx,[-16,-65,1,-69.1,18,-74],'#b4c4cf',1.4);
    if(addition==='dormer'){
      polygon(ctx,[15,-51,15,-60,20,-66,26,-61,26,-53],'#404651');
      polygon(ctx,[13,-59,20,-68,28,-62,34,-63,26,-70,20,-69],'#627485');
      line(ctx,[13,-59,20,-67.5,27,-61.5,33,-63],'#adbdc9',1.5);
      pane(ctx,18,-59,4.5,5,true);
    }
    polygon(ctx,[11,-62,11,-79,17,-80.5,20,-79,20,-64],'#3b3d42');
    polygon(ctx,[10,-79,17,-81,21,-79.5,16,-77.8],'#a8bbc8');
    // A few soft glints sit along the snow lip and lower sill.
    line(ctx,[-36,.3,-23,-.3,-15,.3,-10,-.4,5,1,14,-.5],'#8092a06b',1.5);
    ctx.restore();
    return {x:x+(mirror>0?-20:14)*scale,y:y-44*scale,width:6*scale,height:7*scale};
  }

  function drawLamp(ctx,x,base,height){
    const u=height/108,litY=base-height*.84;
    ctx.save();
    ctx.translate(x,base);
    ctx.scale(u,u);
    // Overlapping pools of light widen into the snow without a visible cone edge.
    for(let band=0;band<13;band++){
      const depth=band/12;
      const opacity=Math.round(23*(1-depth*.82)).toString(16).padStart(2,'0');
      glow(ctx,0,-88+depth*84,5+depth*38,13+depth*13,'#f4c283'+opacity);
    }
    glow(ctx,0,1,43,6,'#e9be7a34');
    glow(ctx,0,-91,26,29,'#f6c28142');
    polygon(ctx,[-5,0,-5,-3,-3,-6,-2,-76,2,-76,3,-6,5,-3,5,0],'#16202c');
    line(ctx,[-1.2,-75,-1.7,-8],'#78818c',.9);
    polygon(ctx,[-7,-82,-10,-100,-9,-102,9,-102,10,-100,7,-82,2,-78,-2,-78],'#242c36');
    const light=ctx.createLinearGradient(0,-99,0,-81);
    light.addColorStop(0,'#ffe6ae'); light.addColorStop(.55,'#f8ce88');light.addColorStop(1,'#b08754');
    polygon(ctx,[-7.6,-99,7.6,-99,5.2,-84,-5.2,-84],light);
    glow(ctx,0,-92,5.5,7.5,'#fff4cae6');
    line(ctx,[3.4,-100,2.1,-83],'#64584a',1.3);
    polygon(ctx,[-11,-100,-10,-103,-3,-107,0,-109,2,-108,9,-104,11,-101],'#293747');
    line(ctx,[-10,-103,-2,-107.4,1,-108.3,7,-105],'#abbecb',1.5);
    line(ctx,[-5,-81,4,-81],'#786e59',1);
    line(ctx,[-8,0,7,0],'#85929a',1.5);
    ctx.restore();
    return {x,y:litY,size:height*.86};
  }

  window.paintTreeVillage=(ctx,{width,height,cx,cy,radius})=>{
    const narrow=width/height<.83;
    const rnd=randomFrom(918205);
    const floor=cy+radius*(narrow?1.12:.91);
    const side=Math.max(1,cx-radius);
    const scale=narrow?Math.max(.43,Math.min(.79,width/548)):Math.min(1.55,side/185,radius/208);
    const lampX=narrow?width*.915:width-side*.54;
    const lampHeight=narrow?Math.min(83,radius*.43):Math.min(170,radius*.62);
    ctx.save();
    ctx.lineCap='round';
    const relief=radius*(narrow?.64:1.00);
    alpineRidge(ctx,width,floor,relief*1.05,0);
    alpineRidge(ctx,width,floor,relief*.85,1);
    forest(ctx,width,floor,radius);
    const blue=ctx.createLinearGradient(0,floor-radius*.23,0,height);
    blue.addColorStop(0,'#385463');
    blue.addColorStop(.28,'#283c4a');
    blue.addColorStop(1,'#0d1925');
    ctx.beginPath();
    ctx.moveTo(0,height);
    for(let i=0;i<=120;i++){
      const t=i/120;
      const ridge=floor+radius*(-.11+.068*Math.sin(t*9.1-.7)+.028*Math.sin(t*17.3+1.2))-.8*rnd();
      ctx.lineTo(t*width,ridge);
    }
    ctx.lineTo(width,height);ctx.closePath();ctx.fillStyle=blue;ctx.fill();
    snowbank(ctx,width,height,floor+radius*.092,radius*.17,radius,558);
    snowbank(ctx,width,height,floor+radius*.43,radius*.17,radius,102);
    const brook=frozenBrook(ctx,width,height,floor+radius*.075,radius,lampX);
    nearbyFirs(ctx,width,floor,radius,narrow);
    // Snowbanks merge into darker open ground in the foreground.
    for(let i=0;i<38;i++){
      const x=rnd()*width,y=floor+radius*(.13+rnd()*.70),length=radius*(.035+rnd()*.22);
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+length*.44,y-1.5-rnd()*1.9,x+length,y-.7);
      ctx.strokeStyle=i%3===0?'#91acc71d':'#a9bdd413';ctx.lineWidth=.4+rnd()*.8;ctx.stroke();
    }
    let attic;
    if(narrow){
      cottage(ctx,width*.055,floor-radius*.064,scale*.61,-1,false,61,'dormer');
      cottage(ctx,width*.803,floor-radius*.073,scale*.73,-1,false,154,'woodshed');
      attic=cottage(ctx,width*.141,floor+radius*.018,scale,1,true,200);
    }else{
      cottage(ctx,side*.84,floor-radius*.063,scale*.65,-1,false,154,'woodshed');
      cottage(ctx,side*.22,floor-radius*.024,scale*.76,-1,false,61,'dormer');
      attic=cottage(ctx,side*.51,floor+radius*.051,scale,1,true,200);
    }
    const lamp=drawLamp(ctx,lampX,floor+radius*.10,lampHeight);
    ctx.restore();
    return {lamp,attic,...brook};
  };
})();
