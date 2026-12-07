(() => {
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const rand=i=>Math.abs(Math.sin(i*65.17+19.8)*47157.3)%1;
  const TAU=Math.PI*2;
  const rippleDuration=2.5;

  window.createIceLake=(dialog,scene,schedule)=>{
    const water=dialog.querySelector('.snowflake-lake');
    const ctx=water.getContext('2d');
    const mirror=document.createElement('canvas');
    const reflect=mirror.getContext('2d');
    let width=0,height=0,top=0,ratio=1,skyDepth=0,fade=0,palette=null,rim=null;
    let ripples=[],pointer=null;

    function resize(nextWidth,sceneHeight) {
      const nextHeight=water.clientHeight;
      const nextRatio=Math.min(devicePixelRatio||1,1.25,1450/Math.max(1,nextWidth));
      if(!nextWidth||!nextHeight) return;
      top=sceneHeight-nextHeight;
      skyDepth=Math.min(top,sceneHeight*.68);
      if(width===nextWidth&&height===nextHeight&&ratio===nextRatio) return;
      width=nextWidth;height=nextHeight;ratio=nextRatio;
      water.width=Math.round(width*ratio);water.height=Math.round(height*ratio);
      const sample=Math.min(1,960/width);
      mirror.width=Math.max(2,Math.round(width*sample));
      mirror.height=Math.max(2,Math.round(height*sample));
      ctx.setTransform(ratio,0,0,ratio,0,0);
      palette=ctx.createLinearGradient(0,0,0,height);
      palette.addColorStop(0,'#07132300');
      palette.addColorStop(.09,'#091b32a1');
      palette.addColorStop(.42,'#081729cc');
      palette.addColorStop(1,'#040e1be3');
      rim=ctx.createLinearGradient(0,0,width,0);
      rim.addColorStop(0,'#7bc6ff00');
      rim.addColorStop(.25,'#8ed4ff16');
      rim.addColorStop(.5,'#bbebff6b');
      rim.addColorStop(.76,'#8ed4ff16');
      rim.addColorStop(1,'#7bc6ff00');
    }

    function reflection(clock,reduced) {
      const worldRatio=scene.height/(top+height);
      reflect.setTransform(1,0,0,-1,0,mirror.height);
      reflect.drawImage(scene,0,(top-skyDepth)*worldRatio,scene.width,skyDepth*worldRatio,
        0,0,mirror.width,mirror.height);
      const step=Math.max(2,Math.ceil(height/76));
      const xRatio=mirror.width/width,yRatio=mirror.height/height;
      const columns=!reduced&&ripples.length ? (width<520?5:7) : 1;
      const cell=width/columns;
      for(let y=0;y<height;y+=step) {
        const depth=y/height;
        const dy=Math.min(step,height-y);
        const wobble=reduced?0:(.44+depth*3.7)*(Math.sin(clock*1.17+y*.11)+.39*Math.sin(clock*1.8-y*.21));
        ctx.globalAlpha=(.70-.22*depth)*(1-depth*.78)*Math.min(1,depth*21+.34);
        for(let i=0;i<columns;i++) {
          const x=i*cell;
          let dx=wobble;
          for(const ring of ripples) {
            if(reduced) break;
            const radius=Math.max(0,ring.age)*ring.speed;
            const lateral=x+cell*.5-ring.x;
            const distance=Math.hypot(lateral,(y-ring.y)*2.45);
            const edge=radius-distance;
            dx+=Math.sin(edge*.16)*Math.exp(-(edge**2)/1800)*(1-ring.age/rippleDuration)*(9+depth*7);
          }
          const offset=dx*xRatio;
          const left=clamp(x*xRatio+offset,0,mirror.width-1);
          const right=clamp((x+cell)*xRatio+offset,left+.1,mirror.width);
          ctx.drawImage(mirror,left,y*yRatio,right-left,dy*yRatio,x,y,cell+.18,dy+.16);
        }
      }
    }

    function shine(clock,reduced) {
      ctx.globalAlpha=.40;
      ctx.fillStyle=rim;
      ctx.fillRect(0,Math.max(1,height*.019),width,.9);
      const count=width < 530 ? 40 : 76;
      for(let i=0;i<count;i++) {
        const depth=.025+rand(i*7)*.92;
        const x=rand(i*7+1)*width;
        const y=depth*height+(reduced?0:Math.sin(clock*.42+i)*2);
        const size=(3+rand(i*7+3)**2*27)*(.38+depth*.85);
        const flicker=reduced?.53:.35+.65*Math.sin(clock*.87+rand(i*7+5)*TAU)**4;
        ctx.globalAlpha=(.19-.12*depth)*flicker;
        ctx.fillStyle=i%8===0 ? '#c0efff' : '#78bde6';
        ctx.fillRect(x-size/2,y,size,depth>.54?.76:.58);
      }
      for(const ring of ripples) {
        const decay=Math.max(0,1-ring.age/rippleDuration);
        if(reduced) {
          ctx.globalAlpha=decay*.23;
          ctx.fillStyle='#bdeeff';
          ctx.beginPath();
          ctx.ellipse(ring.x,ring.y,36,11,0,0,TAU);
          ctx.fill();
          continue;
        }
        for(let i=0;i<3;i++) {
          const radius=(ring.age-i*.20)*ring.speed;
          if(radius<1) continue;
          ctx.beginPath();
          ctx.ellipse(ring.x,ring.y,radius,radius*.40,0,0,TAU);
          ctx.globalAlpha=decay**1.38*(.53-i*.14);
          ctx.strokeStyle=i===0?'#b4eaff':'#7cbfe5';
          ctx.lineWidth=i===0?1.25:.75;
          ctx.stroke();
        }
      }
      ctx.globalAlpha=1;
    }

    function draw(clock,reduced,amount) {
      if(!width||!height) return;
      if(fade!==amount) {
        fade=amount;
        water.style.opacity=String(amount);
        const interactive=amount>.19;
        dialog.toggleAttribute('data-lake',interactive);
        water.tabIndex=interactive?0:-1;
        water.setAttribute('aria-hidden',String(!interactive));
      }
      if(!amount) return;
      const now=performance.now()/1000;
      for(const ring of ripples) ring.age=Math.max(0,now-ring.started);
      ripples=ripples.filter(ring=>ring.age<rippleDuration);
      ctx.clearRect(0,0,width,height);
      ctx.fillStyle=palette;
      ctx.fillRect(0,0,width,height);
      reflection(reduced?0:clock,reduced);
      shine(reduced?0:clock,reduced);
    }

    function ripple(x,y) {
      if(fade<=.19) return;
      ripples.push({x,y,age:0,started:performance.now()/1000,speed:Math.min(405,Math.max(165,width*.32))});
      if(ripples.length>3)ripples.shift();
      schedule();
    }
    water.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0||fade<=.19) return;
      pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
      if(event.isTrusted)water.setPointerCapture(event.pointerId);
    });
    water.addEventListener('pointerup',event=>{
      if(pointer?.id!==event.pointerId) return;
      const moved=Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y);
      pointer=null;
      if(moved>15) return;
      const box=water.getBoundingClientRect();
      if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom) return;
      ripple(event.clientX-box.left,event.clientY-box.top);
    });
    for(const type of ['pointercancel','lostpointercapture']) water.addEventListener(type,event=>{
      if(pointer?.id===event.pointerId)pointer=null;
    });
    water.addEventListener('keydown',event=>{
      if(event.key!=='Enter'&&event.key!==' ')return;
      event.preventDefault();
      event.stopPropagation();
      ripple(width*.5,height*.38);
    });

    return {
      resize,draw,
      reset() {
        ripples=[];
        pointer=null;
        fade=0;
        water.style.opacity='0';
        water.tabIndex=-1;
        water.setAttribute('aria-hidden','true');
        delete dialog.dataset.lake;
      },
      get waterline(){return top;},
      get active(){return ripples.length>0;}
    };
  };
})();
