// Sistrum coordinates follow the approved 720 x 820 drawing. The path
// uses only resolved board positions and finishes at the actual beneficiary.
const PI=Math.PI, tau=2*PI, sin=Math.sin,cos=Math.cos;
const sat=x=>Math.max(0,Math.min(1,x)), smooth=x=>sat(x)**2*(3-2*sat(x));
const ivory='#fff1cd',gold='#e7ac53',pink='#ff67bc',light='#fff1f8';

let layer;
const particles=[];
export function paintHathor(main,event,progress,image,reduced){
 const ms=progress*2400;
 const T=reduced?7740:ms<470?ms*1400/470:ms<1710?1400+(ms-470)*4580/1240:5980+(ms-1710)*1760/690;
 const preview=event.demo;
 const size=preview?1:event.from.w/194;
 const target=event.targets[0];
 const point=p=>[p.x/size,p.y/size];
 const [sx,sy]=point(event.from);
 const [tx,ty]=preview?[508,604]:point(target);
 const ceiling=(event.from.top||0)/size+132;
 const via=event.via||[];
 const keys=preview?[[0,206,273],[1.25,206,162],[2.78,504,246],[4.31,223,481],[5.98,508,554]]:
   [[0,sx,sy-42],[1.25,sx,Math.max(ceiling,sy-153)],
     ...via.map((p,i)=>[1.25+(i+1)*4.73/(via.length+1),p.x/size,Math.max(ceiling,p.y/size-69-54*i)]),
     [5.98,tx,ty-50]];
 function pos(t){
 let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++;
 const a=keys[Math.max(0,i-1)],b=keys[i],d=keys[i+1],e=keys[Math.min(keys.length-1,i+2)],u=sat((t-b[0])/(d[0]-b[0]));
 return [1,2].map(j=>b[j]+.5*u*(d[j]-a[j]+u*(2*a[j]-5*b[j]+4*d[j]-e[j]+u*(3*(b[j]-d[j])+e[j]-a[j]))))
}

 let c=main;
 if(!layer){layer=document.createElement("canvas");layer.width=440;layer.height=640;}
function glow(x,y,r,col,opacity=1){
 c.save();c.globalAlpha*=opacity;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function circle(x,y,r,col,stroke=0){
 c.beginPath();c.arc(x,y,r,0,tau);if(stroke){c.lineWidth=stroke;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function text(s,x,y,size,col=ivory){c.font='bold '+size+'px Georgia';c.textAlign='center';c.fillStyle=col;c.fillText(s,x,y)}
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
 text(power,79,-94,29,lit?'#ffadd6':ivory);c.restore()
}

function path(d,fill,stroke,width=1){
 const p=new Path2D(d);
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function metal(w){
 const g=c.createLinearGradient(-w,0,w,0);
 ['#87315e','#ff9fc2','#fff3c9','#e35091','#a31968','#ff9acd','#fff6de'].forEach((v,i)=>g.addColorStop(i/6,v));
 return g
}
function instrument(t){
 c=layer.getContext('2d');c.setTransform(2,0,0,2,220,320);c.clearRect(-110,-160,220,320);
 c.lineCap='round';c.lineJoin='round';
 const arch="M-27 23 C-40 -12 -68 -69 -43 -110 C-24 -141 24 -141 43 -110 C68 -69 40 -12 27 23";
 c.shadowColor='#ff2798';c.shadowBlur=21;
 path(arch,null,'#ea317d',14);c.shadowBlur=0;
 path(arch,null,metal(55),11);path(arch,null,'#ffd3f0',2);
 for(let i=0;i<3;i++){
   let y=-87+34*i,w=[64,65,55][i];
   box(-w,y-2,2*w,4,2,metal(w),'#ffd18e');
   for(let s of [-1,1]){circle(s*w,y,4,'#ffc184');circle(s*w,y,2,light)}
   for(let j=-2;j<=2;j++){
     let x=j*14+sin(t*.022+i)*5;
     c.save();c.translate(x,y);c.rotate(.14*sin(t*.024+i+j));
     box(-3.5,-10,7,20,3,metal(4),'#ffd4af');c.restore()
   }
 }
 path("M-13 49 Q-6 96 -13 126 Q0 142 13 126 Q6 96 13 49Z",metal(13),ivory,1.5);
 for(let y of [62,67,115,122,127])box(-14,y-2,28,5,2,metal(14),'#ffc294');
 for(let s of [-1,1]){
   c.save();c.scale(s,1);
   path("M13 18 Q41 -4 51 9 Q48 23 22 25Z",metal(51),'#ffcc98',2);
   path("M15 17 Q29 15 30 41 Q40 67 18 59 Q9 55 19 46 Q25 53 18 54 Q30 54 21 39Z",'#992056','#ffcf99',2);
   for(let j=0;j<5;j++)path("M23 "+(22+j*5)+"l7 -2",null,'#ffbd9c',1.7);
   c.restore()
 }
 path("M-20 18 Q-20 52 0 55 Q20 52 20 18 Q0 0 -20 18",metal(35),'#ffe3ac',1.6);
 for(let s of [-1,1]){
  c.save();c.scale(s,1);
  path("M3 29 Q10 25 17 28 Q10 36 3 29",'#43102b');path("M4 24 Q10 20 16 24",null,'#551333',1.7);
  path("M2 31 L3 38 0 39",null,'#ffdaab',1.4);c.restore()
 }
 path("M-6 44 Q0 41 6 44 Q0 49 -6 44",'#951245');
 path("M-24 19 Q-3 3 24 19",null,'#642148',7);path("M-24 16 Q0 4 24 16",null,'#ffdc9b',2);
 for(let s of [-1,1]){
  c.save();c.scale(s,1);path("M3 11 Q23 -3 15 -22 Q39 0 12 13Z",metal(24),'#ffe7b5');c.restore()
 }
 circle(0,-2,12,'#fd559c');circle(0,-2,12,'#fff1ba',2);glow(-3,-6,10,light);circle(0,15,4,'#69dcea');
 c=main
}
function note(x,y,z,angle,pair){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z);c.shadowColor='#ff2295';c.shadowBlur=13;
 const g=c.createLinearGradient(0,-19,0,13);g.addColorStop(0,light);g.addColorStop(1,'#ff6cbd');
 path(pair?'M0 9V-14L18 -19V4H15V-10L3 -7V9Z':'M0 9V-18Q5 -10 12 -8Q17 -3 12 1Q12 -4 3 -6V9Z',g);
 for(const [u,v] of pair?[[-4,9],[11,4]]:[[-4,9]]){c.beginPath();c.ellipse(u,v,7.8,5.4,-.38,0,tau);c.fillStyle='#ffb4d3';c.fill()}
 c.restore()
}

 const t=T/1000,[x,y]=pos(t),m=smooth(t/.65),d=sat((t-5.98)/1.25),hit=t>6.27;
 const glowHit=hit?1-smooth((t-6.42)/1.2):0;
 c.save();c.scale(size,size);
 if(preview){
 const art=["hathor","servo","mumia","arqueiro"].map(image);
 c.fillStyle='#060a13';c.fillRect(0,0,720,820);
 glow(360,340,590,'#21243d');glow(266,221,390,'#541438',.46);
 for(let j=0;j<122;j++)circle(j*143.36%720,820-((j*332.49+t*(6+j%6))%820),.55+j%3*.35,'#ffe1ad39');
 for(let [cx,cy] of [[206,315],[508,315],[206,604],[508,604]]){
 circle(cx,cy,140,'#d0a26131',1);
 for(let i=0;i<36;i++){let a=i*tau/36;circle(cx+139*cos(a),cy+139*sin(a),i%3?1:2,'#cc9c5866')}
 }
 if(art[0])card(art[0],"Hathor",206,315,3,0);
 if(art[1])card(art[1],"Servo",508,315,1,0);
 if(art[2])card(art[2],"Múmia",206,604,1,0);
 if(glowHit)glow(508,604,199,'#ff298c',glowHit);
 if(art[3])card(art[3],"Arqueiro Núbio",508,604,hit?7:4,0);
 if(glowHit){c.save();c.globalAlpha=glowHit;c.shadowBlur=35;c.shadowColor='#ff0078';box(409,481,198,246,14,'#ff59bc26','#ffaddc',5);c.restore()}

 }else if(glowHit){
   c.save();c.globalAlpha=glowHit;c.shadowBlur=20*size;c.shadowColor="#ff0078";
   box(tx-99,ty-135,198,270,14,"#ff59bc26","#ffaddc",5);c.restore();
 }
 if(!reduced){
 const tilt=.15*sin(t*2.1)+.036*sin(t*8);
 const scale=m*(1-.35*smooth((t-1.4)/.75));
 if(t>1.4&&t<6.85){
  c.save();c.globalCompositeOperation='lighter';
  for(let k=-1;k<=1;k++){
   c.beginPath();
   for(let i=0;i<=48;i++){const a=i/48,[X,Y]=pos(Math.max(1.4,t-a*.88));c.lineTo(X+sin(i*.11+t*3)*a*24,Y+a*(k*12+cos(t*5+i*.13)*19))}
   c.strokeStyle='#ff579d75';c.lineWidth=1.9;c.globalAlpha=1-smooth((t-5.98)/.87);c.stroke()
  }
  c.restore()
 }
 c.save();c.globalAlpha=m*(1-smooth(d/.8));glow(x,y,190*scale+1,'#ff1985',.73);
 for(let i=0;i<6;i++){
  const a=t*.82+i*tau/6,r=scale*(105+sin(t*4+i)*17);
  note(x+r*cos(a),y+r*1.17*sin(a),(.9+.24*cos(a))*m,sin(a)*.45,i%2)
 }
 c.restore();
 for(let j=0;j<34;j++){
   const u=(j*.657+t*1.18)%1,ang=j*2.4,[X,Y]=pos(t-u*.95);
   c.save();c.globalAlpha=(1-u)*m*(1-smooth(d*1.3));
   const dx=X+u*cos(ang)*116,dy=Y+u*sin(ang)*98;
   if(j%9===0)note(dx,dy,.5,cos(ang)*.56,true);else circle(dx,dy,1+j%3,pink);c.restore()
 }
 if(d===0||!particles.length)instrument(T*.42);
 if(d===0){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);c.globalAlpha=m;
  c.drawImage(layer,-110,-160,220,320);c.restore()
 }else{
  if(!particles.length){
   const pixels=layer.getContext('2d').getImageData(0,0,440,640).data;
   for(let a=0;a<640;a+=7)for(let b=0;b<440;b+=7)if(pixels[(a*440+b)*4+3]>75)particles.push([(b-220)/2,(a-320)/2])
  }
  c.save();c.globalCompositeOperation='lighter';
  glow(x,y,145,'#fe2498',sin(PI*d)**2*.69);
  particles.forEach(([u,v],j)=>{
    const r=(j*0.618033)%1,theta=j*2.395+2*d;
    const n=sat((d-.23*r-.12*(v/320+.5))/.65),w=smooth(n);
    const X=x+u*scale*(1-w)+cos(theta)*w*(35+r*100),Y=y+v*scale*(1-w)+sin(theta)*w*(48+r*90)+w*34;
    c.globalAlpha=1-n*n;circle(X,Y,1.35+n*.6,j%6?'#ff419f':'#ffe8fb')
  });
  c.restore();
  if(hit&&d<1){c.save();c.globalAlpha=smooth((d-.22)*7)*(1-smooth((d-.72)*4));c.shadowColor='#fc1987';c.shadowBlur=25;text('+3',x,y-69-85*d,61,'#fff1fa');c.restore()}
 }

 }
 c.restore();
}
