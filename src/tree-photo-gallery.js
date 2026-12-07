(() => {
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const ease=value=>{const t=clamp(value,0,1);return t*t*(3-2*t);};
  const lerp=(a,b,t)=>a+(b-a)*t;

  window.createTreePhotoGallery=(stage,schedule)=>{
    const data=document.getElementById('tree-photo-data');
    const collection=stage.querySelector('.tree-photo-gallery');
    const viewer=stage.querySelector('.tree-photo-viewer');
    const full=viewer.querySelector('img');
    const close=viewer.querySelector('button');
    let preparing=null,available=false,requested=false;
    let previous=null,orbit=0,entrance=0,hover=null,pressed=null;
    const cards=[];

    function populate(){
      const photos=JSON.parse(data.textContent);
      const decodes=[];
      for(const [index,source] of photos.entries()){
        const card=document.createElement('button'), image=new Image();
        card.className='tree-photo-card';
        card.type='button';
        card.setAttribute('aria-label','查看第 '+(index+1)+' 张照片');
        image.alt='';
        image.decoding='async';
        image.src=source;
        decodes.push(image.decode());
        card.append(image);
        card.addEventListener('click',()=>{
          if(viewer.open)return;
          hover=null;pressed=null;
          full.src=source;
          full.alt='第 '+(index+1)+' 张照片';
          viewer.showModal();
        });
        card.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')hover=card;});
        card.addEventListener('pointerleave',()=>{if(hover===card)hover=null;});
        card.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse')pressed=event.pointerId;});
        for(const type of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(type,event=>{
          if(pressed===event.pointerId)pressed=null;
        });
        cards.push(card);
        collection.append(card);
      }
      return Promise.allSettled(decodes);
    }

    function prepare(){
      preparing??=populate().then(()=>{
        available=true;
        if(requested)schedule();
      });
    }

    close.addEventListener('click',()=>viewer.close());
    viewer.addEventListener('click',event=>{if(event.target===viewer)viewer.close();});
    viewer.addEventListener('close',()=>full.removeAttribute('src'));
    return {
      prepare,
      show(){
        requested=true;
        previous=null;orbit=entrance=0;
        prepare();
      },
      draw(layout,now,reduced,interactive){
        if(!requested||!available||!layout)return;
        const dt=previous===null?0:clamp((now-previous)/1000,0,.075);
        previous=now;
        entrance+=dt;
        if(!reduced&&!hover&&pressed===null&&!viewer.open)orbit+=dt;
        const {cx,cy,radius,width}=layout;
        const cardWidth=clamp(radius*.466,64,126);
        const horizontal=Math.min(radius*1.11,width*.5-cardWidth*.59-7);
        cards.forEach((card,i)=>{
          const band=i%2===0?-1:1;
          const t=Math.floor(i/2)*Math.PI/2 + (band===1?Math.PI/3:0) + orbit*(band===1?.38:.44);
          const depth=Math.sin(t);
          const near=(depth+1)/2;
          const spread=reduced?1:ease((entrance-i*.029)/.54);
          const x=cx+Math.cos(t)*horizontal*lerp(.59,1,spread);
          const y=cy+(band*radius*.409+depth*radius*.254)*lerp(.65,1,spread)+(x-cx)*.137;
          const scale=(.80+.27*near)*(.77+.23*spread);
          const roll=(Math.cos(t)*.085+band*.052)*spread;
          card.style.width=cardWidth+'px';
          card.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%) rotate('+roll.toFixed(4)+'rad) scale('+scale.toFixed(3)+')';
          card.style.opacity=(spread*(.64+.36*near)).toFixed(3);
          card.style.zIndex=String(Math.round(10+near*75));
        });
        collection.inert=!interactive;
        collection.hidden=false;
      },
      hide(){
        requested=false;
        hover=null;pressed=null;
        if(viewer.open)viewer.close();
        collection.hidden=true;
      }
    };
  };
})();
