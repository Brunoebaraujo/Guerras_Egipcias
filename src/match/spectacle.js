// All geometry is expressed in card widths, including on the XR table.
const tau=2*Math.PI, clamp=x=>Math.min(1,Math.max(0,x));
const palette={
  heka:"#ffbf32", hathor:"#46ffe6", sobek:"#32e7ca", mumia:"#ffdda0",
  bennu:"#ff8031", set:"#ff5728", maat:"#e1faff", sekhmet:"#ff6024", isfet:"#b347ff"
};
export function loadArt(base){
  const images=new Map();
  function image(key){
    if(!images.has(key)){
      const img=new Image();
      images.set(key,img);
      if(key==="hands")fetch(base+"fx/heka-hands.webp.b64").then(r=>r.text()).then(s=>{
        img.src="data:image/webp;base64,"+s.trim();
      }).catch(()=>{});
      else img.src=base+"cartas/256/"+key+".webp";
    }
    const img=images.get(key);
    return img.naturalWidth ? img : null;
  }
  image("hands"); image("mumia");
  return image;
}

export function paint(c,e,t,image,reduced=false){
  if(t<0||t>=1)return;
  const {kind:k,from:f,targets}=e,w=f.w,color=palette[k],pi=Math.PI;
  const p=clamp(t*1.4), wave=Math.sin(t*pi);
  c.save();
  c.globalAlpha=Math.min(1,12*t,6*(1-t));
  c.lineCap="round";c.lineJoin="round";
  function at(a,fn,angle=0){
    c.save();c.translate(a.x,a.y);c.scale(w,w);c.rotate(angle);fn();c.restore();
  }
  function disk(r,fill,x=0,y=0){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
  }
  function glow(r,hue=color,x=0,y=0){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"#fffde9");g.addColorStop(.22,hue);g.addColorStop(1,hue+"00");
    disk(r,g,x,y);
  }
  function ring(r,hue=color,width=.022){
    c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=hue;c.lineWidth=width;c.stroke();
  }
  function line(points,hue=color,width=.03,fill=false){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    if(fill){c.fillStyle=hue;c.fill();}
    else{c.lineWidth=width;c.strokeStyle=hue;c.stroke();}
  }
  function label(s,y=0){
    c.font="bold .32px Georgia";c.textAlign="center";c.lineWidth=.065;c.strokeStyle="#180e20";
    c.strokeText(s,0,y);c.fillStyle="#fff6cf";c.fillText(s,0,y);
  }
  function dust(r,n=22){
    for(let i=0;i<n;i++){
      const a=i*2.4+t*(1+i%4),d=r*(.42+i%7/11);
      disk(.012+i%3*.008,i%3?color:"#fffbd7",d*Math.cos(a),d*Math.sin(a));
    }
  }
  function trail(a,b,q,lift,fn){
    const pos=u=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u-w*lift*Math.sin(pi*u)});
    const path=Array.from({length:14},(_,i)=>pos(clamp(q-(13-i)*.026)));
    line(path.map(v=>[v.x,v.y]),color+"88",w*.075);
    line(path.slice(5).map(v=>[v.x,v.y]),"#fff7d6",w*.019);
    at(pos(q),fn);
  }
  if(reduced){
    for(const a of [f,...targets])at(a,()=>{ring(.43);glow(.25);});
    c.restore();return;
  }
  if(k==="heka"){
    at(f,()=>{
      const hands=image("hands");
      if(hands)c.drawImage(hands,-.88,-.88*hands.height/hands.width,1.76,1.76*hands.height/hands.width);
      ring(.5*wave,"#ffdf7888");dust(.66*wave);
      if(!e.transfer)glow(.46*p);
    });
    if(e.transfer)trail(f,targets[0],p,.75,()=>{glow(.44);if(p===1)label("+3",-.32);});
  }
  if(k==="sobek"){
    at(f,()=>{c.scale(1,.46);ring(.45+t);ring(.24+t,"#c3fffb");});
    for(const a of targets){
      at(a,()=>{
        const gap=.46*(1-clamp(t*2.25));
        for(const side of [-1,1]){
          c.save();c.scale(1,side);
          const jaw=[[-.64,gap],[-.36,gap+.23],[.47,gap+.15],[.64,gap]];
          line(jaw,"#053939",0,true);line(jaw);
          for(let j=-4;j<=4;j++){
            const x=j*.124;
            line([[x-.05,gap+.07],[x,gap-.09],[x+.05,gap+.07]],"#fff4c6",0,true);
          }
          c.restore();
        }
        if(t>.39)dust((t-.39)*1.6);
      });
      if(t>.4)trail(a,f,clamp((t-.4)*2),.28,()=>{glow(.24);line([[0,-.12],[.09,0],[0,.13],[-.09,0],[0,-.12]],"#fffcd6");});
    }
    if(t>.75&&targets.length)at(f,()=>label("+"+targets.length));
  }
  if(k==="isfet"){
    const r=.26+.47*wave;
    for(const a of targets)for(let j=-1;j<=1;j++)
      trail(a,f,clamp(t*1.6-.09*(j+1)),.56*j,()=>glow(.18));
    at(f,()=>{
      glow(r*1.62);disk(r,"#0c0319");ring(r,"#f8d7ff",.033);
      for(let i=0;i<4;i++){
        c.rotate(pi/2);
        line(Array.from({length:24},(_,j)=>{
          const a=j*.06+t*6,d=r+j*.019;
          return [d*Math.cos(a),d*Math.sin(a)];
        }),i%2?color:"#eaaaff",.018);
      }
      dust(1.7-1.3*t,44);
      if(t>.64)label(String(e.value),.1);
    });
  }
  if(k==="hathor"){
    at(f,()=>ring(.4*wave));
    for(const a of targets){
      for(let i=-1;i<=1;i++)trail(f,a,clamp(t*1.56-.1*(i+1)),i*.54,()=>glow(.19));
      if(t>.7)at(a,()=>{glow(.46,"#ffbf24");ring(.25,"#fff9bb");label("+3",-.33);});
    }
  }
  if(k==="mumia"||k==="set"){
    const a=targets[0],m=k==="mumia",q=clamp((t-.1)*1.36);
    const body=()=>{
      const img=a&&image(e.sprite);
      if(img&&q<1){
        c.save();c.rotate(wave*(m?-.27:.52));c.scale(1-.36*wave,1-.36*wave);
        c.drawImage(img,-.46,-.46,.92,.92);c.restore();
      }
      if(!m)dust(.83,36);
      for(let j=0;j<5;j++){
        const y=j*.21-.45,d=m?.57:.28+(.44-y)*.42;
        line(Array.from({length:19},(_,i)=>{
          const u=i/18;
          return [(2*u-1)*d,y+.11*Math.sin(u*4+t*13+j)+u*.12];
        }),m?"#ffe4acdf":j%2?"#ffc575":"#d83716",m?.073:.028);
      }
      if(m&&a&&q===1){ring(.42+.07*Math.sin(t*55));label("×2",.07);}
    };
    if(a)trail(f,a,q,m?.42:.83,body);else at(f,body);
  }
  if(k==="bennu"){
    if(e.ash)at(f,()=>{glow(.6*wave);dust(p);});
    else for(const a of targets)trail(f,a,p,.68,()=>{
      glow(.42);
      for(const side of [-1,1])for(let j=0;j<6;j++){
        const x=side*wave*(1.3-.11*j),y=-.88+j*.22;
        line([[0,.1],[x*.58,y*.29-.18],[x,y],[x*.66,y*.58+.13]],j%2?"#ffda55":"#ff6715",0,true);
      }
      if(p===1)label("+1 ⚡",-.45);
    });
  }
  if(k==="maat"){
    for(const a of targets)at(a,()=>line([[-.45,0],[.45,0]],"#fffad7",.05*wave));
    at(f,()=>{
      c.save();c.translate(.21*Math.sin(t*tau),p-1.16);c.rotate(.45);
      for(let j=0;j<14;j++){
        const y=j*.046-.5,d=.18*Math.sin(pi*j/14);
        line([[-d,y-.14],[0,y],[d,y-.14]],color,.045);
      }
      line([[0,-.54],[0,.33]],"#ffdc94");c.restore();
      c.rotate((1-p)*.54);
      line([[-.72,0],[.72,0]],"#ffda84");
      for(const x of [-.65,.65])line([[x,0],[x-.19,.34],[x+.19,.34],[x,0]]);
    });
  }
  if(k==="sekhmet"){
    at(e.center||f,()=>{
      for(const s of [-1,1]){
        glow(.46,"#fa5213",s*.5,0);
        line([[s*.18,.05],[s*.94,-.19],[s*.64,.13]],"#ffe259",0,true);
        disk(.07,"#330f00",s*.52,0);
      }
    });
    for(const a of targets)at(a,()=>{
      for(const x of [-.22,0,.22]){
        const q=clamp((t-.16)*2.4);
        line([[x-.32,-.5],[x-.32+.64*q,q-.5],[x,-.06]],color,.052);
      }
      if(t>.45)dust(t-.3);
    });
    for(const a of e.guards||[])at(a,()=>line([[0,-.43],[.35,-.31],[.3,.17],[0,.44],[-.3,.17],[-.35,-.31],[0,-.43]],"#87faff",.05));
  }
  c.restore();
}
