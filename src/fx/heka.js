// Design units match the approved 800 x 670 Heka preview. One half of
// each of 25 orthographic poses is stored in a 5 x 5 transparent atlas.
const PI=Math.PI,tau=PI*2,ivory="#fff2cf",gold="#f4c470";
const sat=t=>Math.max(0,Math.min(1,t)),smooth=t=>sat(t)**2*(3-2*sat(t));
export function paintHeka(c,e,t,image,reduced=false){
 const sheet=image("ka"),clock=reduced?0:performance.now();
 const preview=e.demo, f=e.from, dest=e.targets[0]||f;
 const T=preview?t*6100:e.waiting?2600:e.transfer?3200+t*2500:t*2250;
 const begin=3200,impact=4660,blessed=T>=impact,burst=sat((T-impact)/990);
 const reveal=reduced?1:smooth((T-220)/1020),fade=1-smooth((T-impact)/820);
 const flight=smooth((T-begin-495)/(impact-begin-495));
function glow(x,y,r,col,opacity=1){
 c.save();c.globalAlpha*=opacity;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function circle(x,y,r,col,stroke=0){
 c.beginPath();c.arc(x,y,r,0,tau);if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function text(s,x,y,size,col=ivory){c.font='bold '+size+'px Georgia';c.textAlign='center';c.fillStyle=col;c.fillText(s,x,y)}
function star(x,y,r,a=0){
 c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#fff8bb';c.beginPath();
 for(let i=0;i<8;i++){let d=i%2?.105*r:r;c.lineTo(Math.cos(i*PI/4)*d,Math.sin(i*PI/4)*d)}
 c.fill();c.restore()
}
function orb(x,y,r,t){
 if(r<.1)return;
 c.save();c.globalCompositeOperation='lighter';
 glow(x,y,4*r,'#ec7609',.58);glow(x,y,2*r,'#ffb723',.72);
 c.translate(x,y);
 for(let j=0;j<3;j++){
 c.rotate(t*.001*(j+1)+2.1);c.beginPath();c.ellipse(0,0,r*1.25,r*(.47+j*.16),0,0,tau);c.strokeStyle='#ffdc7eaa';c.lineWidth=1.35;c.stroke()
 }
 for(let i=0;i<36;i++){
 const a=i*2.4+t*.0007,d=r*(1+((i*.37+t*.00027)%1)*1.24);
 circle(Math.sin(a)*d,Math.cos(a)*d,.65+i%3*.49,'#ffcb68')
 }
 c.restore();
 const g=c.createRadialGradient(x-.2*r,y-.3*r,0,x,y,r);
 g.addColorStop(0,'#ffffff');g.addColorStop(.52,'#fffbd0');g.addColorStop(.85,'#ffd052');g.addColorStop(1,'#ff9a15');
 circle(x,y,r,g);circle(x,y,r,ivory,1.7);star(x-r*.52,y-r*.54,r*.78,t*.0005)
}


function box(x,y,w,h,r,bg,border,n=1){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=bg;c.fill();if(border){c.lineWidth=n;c.strokeStyle=border;c.stroke()}
}
function card(img,name,x,y,power,lit){
 c.save();c.translate(x,y);
 if(lit)glow(0,0,211,'#ffbd42',lit);
 const g=c.createLinearGradient(-90,-114,90,114);
 ['#ab6d23','#ffeab2','#ae6519','#ffe697','#935320'].forEach((v,i)=>g.addColorStop(i/4,v));
 box(-97,-121,194,242,13,'#0c1018',g,3);
 box(-92,-116,184,232,9,'#111c29','#856138');
 c.save();c.clip();c.drawImage(img,-92,-116,184,184);
 const shadow=c.createLinearGradient(0,20,0,92);shadow.addColorStop(0,'#07101b00');shadow.addColorStop(.7,'#07101b');c.fillStyle=shadow;c.fillRect(-94,20,188,100);c.restore();
 text(name,0,91,23);
 circle(79,-104,26,'#060f19');circle(79,-104,24,lit?'#ffffc5':gold,2);
 text(power,79,-94,29,lit?'#aafbc6':ivory);c.restore()
}

 c.save();
 if(preview){
   const arrival=smooth((T-begin)/470);
   glow(213,260,455,"#163953",.67);glow(665,540,380,"#16354b",.45);
   const source=image("heka"),ally=image("arqueiro");
   if(source)card(source,"Heka",218,486,1,0);
   if(!arrival){box(494,365,194,242,12,"#07142288","#4d687777",2);text("?",591,502,52,"#53707d")}
   if(arrival&&ally){c.save();c.globalAlpha=arrival;card(ally,"Arqueiro Núbio",591,486+(1-arrival)*74,blessed?7:4,blessed ? .35+.65*(1-burst):0);c.restore()}
 }
 const scale=preview?1:f.w/194;
 const ox=preview?218:f.x;
 // Keep the hands inside the board even on the top row.
 const oy=preview?177:Math.max((f.top||0)+159*scale,f.y-309*scale);
 const tx=preview?591:218+(dest.x-ox)/scale,ty=preview?471:177+(dest.y-oy)/scale;
 c.translate(ox,oy);c.scale(scale,scale);c.translate(-218,-177);
 c.save();c.globalAlpha=fade*smooth(T/200);
 glow(218,216,215,"#ffb331",.14*reveal);
 if(sheet){
   const n=Math.round(reveal*24);
   c.translate(218,0);c.shadowBlur=9*scale;c.shadowColor="#e199315e";
   for(const sign of [1,-1]){
     c.save();c.scale(sign,1);
     c.drawImage(sheet,n%5*150,Math.floor(n/5)*264,150,264,0,39.6,180,316.8);c.restore();
   }
 }
 c.restore();
 if(reveal>.95&&T<begin)for(const x of [72,364])star(x,160,5+4*Math.sin(clock*.003+x),x+clock*.001);
 const R=(41+2.4*Math.sin(clock*.004))*smooth((T-1300)/711);
 const lift=preview?112:Math.min(112,(oy-(f.top||0))/scale*.48);
 const pos=p=>[218+(tx-218)*p,177+(ty-177)*p-lift*Math.sin(PI*p)];
 if(!blessed){
 if(flight>0){
 c.save();c.globalCompositeOperation='lighter';
 for(let j=65;j>0;j--){
  const p=flight-.0046*j;if(p<0)continue;
  const [x,y]=pos(p),s=1-j/66;
  glow(x,y,17*s,'#ff9318',.14);
  circle(x,y+Math.sin(p*35)*9*(1-s),4*s,'#ffdb7c');
  if(j%2===0)circle(x+Math.sin(j*15)*29*(1-s),y+Math.cos(j*7)*33*(1-s),1.65*s,'#fff8be')
 }c.restore()
 }
 orb(...pos(flight),R*(1-.31*flight),clock)
 }else if(burst<1){
 c.save();c.translate(tx,ty);c.globalCompositeOperation='lighter';c.globalAlpha=1-burst;
 const radius=1-(1-burst)**4;
 glow(0,0,224,'#ffb514',(1-burst)**2);glow(0,0,150,'#fffce0',(1-burst)**4);
 circle(0,0,173*radius,'#ffd15b',3*(1-burst));
 for(let i=0;i<86;i++){
 c.rotate(2.39996);const d=radius*(65+i*31%169);
 const h=(1-burst)*(10+i%7*6);
 c.fillStyle=i%3?'#ffc13b':'#fffbd3';c.fillRect(d-h,0,h,1.2+i%3);
 if(i%5===0)star(d,0,6*(1-burst));
 }
 c.restore();
 c.save();c.globalAlpha=Math.sin(PI*burst)**.5;
 c.shadowBlur=16;c.shadowColor='#ffc64b';text('+3',tx,ty-106-80*burst,58,'#ffea8a');c.restore()
 }

 c.restore();
}
