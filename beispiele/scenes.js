/* One animation loop per page. All geometry is in CSS pixels or local drawing units. */
(() => {
 'use strict';
 const el = s => document.querySelector(s);
 const canvas = el('.living'), front = canvas.getContext('2d');
 let ctx=front;
 if(!ctx) return;
 const stage = el('.stage');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width:820px)');
 const still = new URLSearchParams(location.search).has('static');
 const {sin,cos,PI,min,max,abs,round,sqrt} = Math, TAU=2*PI;
 const clamp=x=>max(0,min(1,x)), lerp=(a,b,t)=>a+(b-a)*t;
 function smooth(t){t=clamp(t);return t*t*(3-2*t)}
 function rand(i){const v=sin(i*136.1+23.47)*23479.41;return v-Math.floor(v)}
 function grad(x,y,u,v,stops){
  const g=ctx.createLinearGradient(x,y,u,v);
  for(const [p,c] of stops)g.addColorStop(p,c);
  return g;
 }
 function glow(x,y,r,c){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function path(d,col,edge,width=1) {
  const shape=typeof d==='string'?new Path2D(d):d;
  if(col){ctx.fillStyle=col;ctx.fill(shape)}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(shape)}
 }
 function oval(x,y,rx,ry,col,edge,width=1,angle=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,TAU);
  if(col){ctx.fillStyle=col;ctx.fill()}
  if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
 }
 function line(x,y,a,b,col,width=1) {
  ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 function polygon(points,fill,edge,width=1){
  ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill()}if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke()}
 }
 function shine(x,y,r,angle){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  glow(0,0,r*1.35,'#ffd89580');ctx.scale(r,r);
  path('M-1 0Q0 -.035 0 -1.5Q.03 -.035 1 0Q.03 .035 0 1.5Q0 .035 -1 0','#fffde8');ctx.restore()
 }

 // Luma. Two blades share a physical pivot. The lower strands detach in two cuts.
 const strands=Array.from({length:390},(_,i)=>({
  x:(rand(i)-.5)*220-64,n:rand(i+211),d:rand(i+119)*125,group:i%11,
  spark:i%21===0,thick:rand(i+34)*2.3+.45
 }));
 function blade(flip,angle,flash){
  ctx.save();ctx.rotate(angle);ctx.scale(1,flip);
  const gold=grad(4,-33,34,72,[[0,'#58301e'],[.13,'#fff2c3'],[.2,'#d79854'],[.36,'#ffe2a5'],[.54,'#aa642a'],[.7,'#fff3c1'],[.88,'#9b5b28'],[1,'#e9b377']]);
  const steel=grad(-65,-25,-63,5,[[0,'#6f655e'],[.22,'#fffbd9'],[.36,'#f6dcc0'],[.53,'#a8927a'],[.76,'#665d56'],[.82,'#e8e4dc'],[1,'#ffffff']]);
  if(flip<0){
   path('M165 69 Q194 101 216 85 Q222 83 226 91 C211 111 178 107 153 85Z',gold,'#48271d',2);
  }
  path('M-241 0 C-221 -11 -78 -20 -10 -21 Q12 -23 28 -3 L52 12 L39 19 L3 7 L-29 3Z',steel,'#543833',2.4);
  path('M-236 0L-18 -6L-7 1Z','#fffbe7');
  path('M-210 -6 Q-130 -16 -22 -18',null,'#fff7dd',1.8);
  path('M0 -16 C38 -14 36 17 95 19 C115 20 134 16 153 19 L137 36 Q119 32 112 56 C90 28 56 26 17 16 L-8 9Z',gold,'#63371d',2);
  oval(147,56,51,38,null,'#3f291f',21,.33);
  oval(147,56,51,38,null,gold,17,.33);
  oval(147,56,42.5,29.5,null,'#fff1c8',1.6,.33);
  path('M101 42 C108 3 187 15 199 58M15 -8Q49 22 89 21',null,'#fff7d9',2);
  if(flash>0)shine(-174+flash*130,-9,flash*21,.4);
  ctx.restore()
 }
 function salon(t,w,h,mobile){
  const unit=mobile?min(w/740,h/1260):min(w/1310,h/850);
  const loop=t%6.8, sway=sin(t*1.15);
  ctx.save();ctx.translate(w*(mobile ? .467 : .706),h*(mobile ? .34 : .53));ctx.scale(unit,unit);
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<78;i++){
   const x=(rand(i)-.48)*1250+15*sin(.7*t+i),y=500-((rand(i+5)*1000+t*(3+11*rand(i)))%1000);
   oval(x,y,rand(i+71)*2.4+.2,1.8,'rgba(250,193,128,'+(.14+.1*sin(t+i))+')')
  }
  ctx.globalCompositeOperation='source-over';
  const p1=smooth((loop-.3)/1.07),p2=smooth((loop-1.82)/1.05),out=smooth((loop-3.5)/1.6),reset=smooth((loop-5.3)/1.5);
  const x=172-64*p1-85*p2+240*out-91*reset;
  const y=49*(1-p1)+35*out+14*reset;
  const tilt=.135*(1-p1)-.13*out+.265*reset;
  const bite=(a)=>smooth((loop-a+.32)/.32)-smooth((loop-a-.095)/.48);
  const closed=bite(1.47)+bite(3.12),spread=.324-.342*closed;
  function snip(side){ctx.save();ctx.translate(x,y);ctx.rotate(tilt);blade(side,side*spread,max(0,sin(t*2.7)));ctx.restore()}
  snip(-1);
  // Longitudinal highlights across a changing, layered wave of fibres.
  for(let layer=0;layer<11;layer++){
   const wave=sin(t*.72+layer*.4)*22, offset=-60+18*sin(layer*47)+wave;
   const dark=layer%4===0;
   const color=grad(0,-510+offset,0,300+offset,[[0,'#271218'],[.19,'#9b522a'],[.32,dark?'#532519':'#d18a4d'],[.47,'#462019'],[.56,'#9c4a24'],[.66,dark?'#a56231':'#ffb464'],[.76,'#7c3d20'],[.9,'#472322'],[1,'#ae653e']]);
   for(const strand of strands){
    if(strand.group!==layer || (ctx!==front && strand.n<.42))continue;
    const {x:a,n,d,spark,thick}=strand,cut=a> -49?1.47:3.12;
    const age=loop-cut, grow=loop<cut?1:smooth((loop-4.25)/2.12);
    const jitter=sin(layer*7.1)*34+(n-.5)*8,root=a*.75+jitter;
    const end=167+d+44*sin(a*.025+layer)+sway*10;
    const endX=a+78+jitter+wave;
    const fall=clamp(age/1.75);
    ctx.strokeStyle=spark?'#ffcd8b':color;
    ctx.globalAlpha=spark ? .68 : .34+n*.64;
    ctx.lineWidth=spark ? .8 : thick;
    ctx.beginPath();ctx.moveTo(root+137+jitter*1.75,-1300);
    ctx.bezierCurveTo(root+105,-590,root-192+wave,-563,root-70+wave,-365);
    ctx.bezierCurveTo(root+43+wave,-185,a-36+sway*17,-97,a,0);
    ctx.stroke();
    if(age>=0&&fall<1){
     ctx.save();ctx.globalAlpha*=1-fall*fall;
     ctx.translate(a+fall*(74+90*n),fall*fall*760+fall*28);ctx.rotate(fall*(.66-.58*n)*1.6);
     ctx.beginPath();ctx.moveTo(0,0);
     ctx.bezierCurveTo(32-sway*15,86,143+jitter,143,endX-a,end);ctx.stroke();
     ctx.restore()
    }
    if(grow>0){
     ctx.beginPath();ctx.moveTo(a,0);
     ctx.bezierCurveTo(a+(32-sway*15)*grow,86*grow,a+(143+jitter)*grow,143*grow,lerp(a,endX,grow),end*grow);ctx.stroke()
    }
   }
  }
  ctx.globalAlpha=1;
  snip(1);
  ctx.save();ctx.translate(x,y);ctx.rotate(tilt+spread);
  oval(0,0,23,23,grad(-13,-16,10,20,[[0,'#fff6ca'],[.3,'#b67332'],[.6,'#ffe0a2'],[1,'#622c10']]),'#321b11',2);
  oval(0,0,14,14,'#482f25','#ffe4ab',2);line(-7,6,7,-6,'#e3b781',4);
  ctx.restore();
  if(closed>.6)shine(x-177,-4,30*(closed-.6)*2.5,.4);
  ctx.restore()
 }

 // Kantwerk. Build oak panels in model space, then project all faces onto the drawing.
 const plank=el('#width');
 let chosen=0, focusUntil=0;
 function furniture(t,w,h,mobile){
  const n=Number(plank.value), panels=round(n/60), width=n*2, depth=104, height=126;
  const phase=(t+4.4)%10, k=performance.now()<focusUntil?0:smooth((phase-1)/2.3)-smooth((phase-5.3)/3.3);
  const a=.325+.065*sin(t*.58), b=.345+.06*sin(t*.58+.7);
  const project=(x,y,z)=>[x*cos(a)-z*sin(a),y*cos(b)+(x*sin(a)+z*cos(a))*sin(b)];
  const scale=mobile?min((w-10)/(width+160),(h-110)/(height+271)):min(w*.69/(width+170),h*.94/(height+275));
  const cx=w*(mobile ? .51 : .633), cy=mobile?h*.5+49:h*.505;
  ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
  const stroke=.85/scale;
  const colors=[['#edc698','#d39960','#9f5d2c','#77421f'],['#b68769','#86583e','#5c3928','#392015'],['#fff5da','#e4caa2','#b89c76','#8c7555']][chosen];
  const blue='#1b49c9',ink='#442813';
  const shadow=project(0,83,0);
  ctx.save();ctx.translate(...shadow);ctx.scale((width+75)/2,depth*.69);
  const g=ctx.createRadialGradient(0,0,.03,0,0,1.08);g.addColorStop(0,'#2d160b50');g.addColorStop(1,'#75542c00');
  ctx.fillStyle=g;ctx.fillRect(-1.1,-1.1,2.2,2.2);ctx.restore();
  function panel(x,y,z,dx,dy,dz,grain=0){
   const f=(i,j,l)=>project(x+dx*i,y+dy*j,z+dz*l);
   const p=f(0,0,1),q=f(1,0,1),r=f(1,1,1),s=f(0,1,1);
   polygon([p,q,r,s],grad(...p,...r,[[0,colors[0]],[.44,colors[1]],[1,colors[2]]]),ink,stroke);
   polygon([q,f(1,0,0),f(1,1,0),r],grad(...q,...r,[[0,colors[2]],[1,colors[3]]]),ink,stroke);
   polygon([f(0,0,0),f(1,0,0),q,p],grad(...p,...q,[[0,colors[1]],[1,colors[0]]]),ink,stroke);
   if(grain){
    ctx.save();ctx.beginPath();for(const pt of [p,q,r,s])ctx.lineTo(...pt);ctx.clip();
    for(let i=0;i<32;i++){
     const u=rand(i+grain*72), off=(rand(i+grain*61)-.5)*7;
     const A=f(u,0,1),B=f(u,1,1);
     ctx.beginPath();ctx.moveTo(...A);
     ctx.bezierCurveTo(A[0]+off+3,A[1]+35,B[0]-off-2,B[1]-26,...B);
     ctx.strokeStyle=i%2?'#49240c37':'#ffedab63';ctx.lineWidth=rand(i+73)*1.5;ctx.stroke()
    }
    ctx.restore();
    const [u,v]=f(.84,.24,1);line(u,v,u,v+24,'#312a25',3.3);line(u+.8,v,u+.8,v+24,'#cc9f67',.7)
   }
  }
  const X=-width/2,Z=-depth/2;
  if(k>.02){
   ctx.save();ctx.setLineDash([3/scale,5/scale]);ctx.globalAlpha=k*.64;
   for(const i of [X,width/2])for(const j of [Z,-Z])line(...project(i,-130,j),...project(i,97,j),blue,stroke);
   for(let i=0;i<=panels;i++)line(...project(X+i*width/panels,53,-Z),...project(X+i*width/panels,53,-Z+78*k),blue,stroke);
   ctx.restore()
  }
  for(const x of [X+17,-X-29])for(const z of [-38,26])panel(x,59,z,12,25,12);
  panel(X,-53,Z,width,106,5);
  panel(X,53,Z,width,10,depth);
  panel(X-30*k,-54,Z,9,107,depth-6);
  panel(-X-9+30*k,-54,Z,9,107,depth-6);
  const pitch=(width-12)/panels;
  for(let i=1;i<panels;i++)panel(X+3+i*pitch,-54-27*k,Z+4,6,107,depth-11);
  for(let i=0;i<panels;i++)panel(X+10+i*pitch,1-18*k,Z+4,pitch-8,5,depth-18);
  panel(X-2,-63-72*k,Z-2,width+4,10,depth+6);
  for(let i=0;i<panels;i++){
   const lift=(.68+.26*cos(i*2))*k;
   const x=X+6+i*pitch+(i-(panels-1)/2)*8*k;
   panel(x,-51-5*lift,-Z-5+86*lift,pitch-2,102,7,i+1)
  }
  // Width is always derived from the same value as the front elevation.
  const A=project(X,108,-Z+12),B=project(-X,108,-Z+12);
  line(...A,...B,blue,stroke);
  for(const [x,y] of [A,B]){
   line(x,y-11,x,y+11,blue,stroke);line(x-4,y+4,x+4,y-4,blue,stroke)
  }
  const size=(mobile?12:15)/scale;
  ctx.translate((A[0]+B[0])/2,(A[1]+B[1])/2);ctx.rotate(Math.atan2(B[1]-A[1],B[0]-A[0]));
  ctx.fillStyle='#f4f3ed';ctx.fillRect(-size*2.35,-size*.79,size*4.7,size*1.58);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px monospace';ctx.fillStyle=blue;ctx.fillText(n+' cm',0,0);
  ctx.restore()
 }

 // Oliva e Sale. Leaves, shavings and soft, moving shadows above the table.
 function trattoria(t,w,h,mobile){
  const radius=el('.dish-photo').clientWidth*.5;
  ctx.save();ctx.translate(w*.5,h*.5);
  const size=radius/300;ctx.scale(size,size);
  for(let i=0;i<23;i++){
   const leaf=i<6, p=(rand(i+5)+t*(.078+.016*rand(i)))%1;
   const a=rand(i+40)*TAU+.36*t;
   const r=leaf?lerp(470,165,p):lerp(386,98,p);
   const x=cos(a)*r+45*sin(p*6),y=sin(a)*r*.77-100*(1-p);
   ctx.save();ctx.translate(x,y);ctx.rotate(a+p*5);
   ctx.globalAlpha=clamp(min(p,1-p)*6);
   ctx.scale(1.37-p*.8,(1.37-p*.8)*(.44+.56*abs(cos(p*8+i))));
   ctx.shadowColor='#50200442';ctx.shadowBlur=6;ctx.shadowOffsetY=3+14*(1-p);
   if(leaf){
    path('M-34 0 Q-27 -25 6 -19Q27 -17 40 1Q12 24 -13 16Q-24 13 -34 0',grad(0,-18,0,20,[[0,'#246010'],[.46,'#9baf37'],[.51,'#49660c'],[1,'#457314']]));
    ctx.shadowColor='transparent';
    path('M-41 -2Q-8 4 38 1M-10 1L0 -12M8 1L18 -10M-3 2L8 13M14 2L22 9',null,'#dfe888ae',1.45)
   }else polygon([[-9,-5],[13,-3],[7,4],[-6,5]],'#fff4c2','#f6d78e',1);
   ctx.restore()
  }
  ctx.restore()
 }

 // Ritzel 17. Tooth pitch and chain travel share an angular speed.
 const teeth=44, pitch=TAU/teeth, radius=240;
 function ring(r,count,angle,fill,hole){
  const step=TAU/count;
  ctx.save();ctx.rotate(angle);
  const c=new Path2D();
  for(let i=0;i<count;i++){
   for(const [offset,height] of [[-.5,0],[-.26,1],[-.16,11],[.16,11],[.26,1],[.5,0]]){
    const phi=(i+offset)*step;
    c.lineTo(cos(phi)*(r+height),sin(phi)*(r+height))
   }
  }
  c.closePath();c.moveTo(hole,0);c.arc(0,0,hole,0,TAU);
  ctx.fillStyle=fill;ctx.fill(c,'evenodd');ctx.lineWidth=1.6;ctx.strokeStyle='#c9d0d780';ctx.stroke(c);ctx.restore()
 }
 function drive(t,w,h,mobile){
  const scale=mobile?min(w/560,h/850):min(w/1250,h/765);
  const angle=t*.61, n=angle/pitch, step=radius*pitch;
  ctx.save();ctx.translate(w*(mobile ? .414 : .25),h*(mobile ? .208 : .481));ctx.scale(scale,scale);
  ctx.rotate(-.27);
  const alloy=grad(-210,-203,180,185,[[0,'#38373d'],[.16,'#f8f5ee'],[.26,'#696a70'],[.4,'#e1e2e0'],[.56,'#62616a'],[.77,'#242630'],[.88,'#a9a9ae'],[1,'#faf6ec']]);
  const dark=grad(-242,-231,200,196,[[0,'#616065'],[.25,'#1b1b20'],[.51,'#09090c'],[.8,'#393a40'],[1,'#111016']]);
  for(let j=0;j<16;j++){
   const x=1500-((t*280+rand(j)*2200)%2200),y=rand(j+50)*880-440;
   line(x,y,x+170*rand(j+7),y,'#fa563940',1+rand(j)*3)
  }
  for(const [r,thick,c] of [[506,58,dark],[535,3,'#c7c6c080'],[475,4,alloy],[496,2,'#de3526']])oval(0,0,r,r,null,c,thick);
  ctx.save();ctx.rotate(angle);
  for(let i=0;i<32;i++){
   ctx.rotate(TAU/32);
   line(12,i%2?54:-54,476,0,i%3?'#acadb66b':'#ece9e6c4',2.4);
   line(451,0,474,0,'#dcdbe2',5);
   if(i%4===0)line(490,0,519,0,'#f44e32',6)
  }
  ctx.restore();
  ring(233,teeth,angle+pitch/2,alloy,190);
  oval(0,0,206,206,null,'#18191f',19);oval(0,0,213,213,null,'#ff5534',3);
  ctx.save();ctx.rotate(angle);
  for(let i=0;i<6;i++){
   ctx.rotate(TAU/6);
   path('M17 -46L192 -25Q194 1 198 30L23 43Z',dark,'#93939c',1);
   path('M95 -14L177 -9L177 14L95 20Z','#111116','#77777a',1);
   oval(159,0,11,11,'#1b1b1c','#aaa9ad',2);oval(159,0,4,4,null,'#ff5233',2)
  }
  ctx.restore();
  ring(136,28,angle,alloy,111);
  ring(102,22,angle,dark,82);
  oval(0,0,79,79,'#121215',alloy,9);
  for(let i=0;i<10;i++)oval(63*cos(angle+i*TAU/10),63*sin(angle+i*TAU/10),5,5,'#ff5136');
  oval(0,0,48,48,alloy,'#000',6);
  oval(0,0,33,33,'#17171b','#ff4e2f',5);
  polygon(Array.from({length:6},(_,i)=>[21*cos(angle+i*PI/3),21*sin(angle+i*PI/3)]),'#0a0a0b',alloy,3);
  // Chain runs along two tangents and wraps around the left side of the wheel.
  function point(i){
   if(i<0)return [-i*step,radius];
   if(i>teeth/2)return [(i-teeth/2)*step,-radius];
   return [-sin(i*pitch)*radius,cos(i*pitch)*radius]
  }
  const fade=mobile?900:565;
  for(let i=-38;i<=teeth/2+38;i++){
   const j=i+n%2,[x,y]=point(j),[u,v]=point(j+1);
   if(x>fade)continue;
   ctx.save();ctx.globalAlpha=clamp((fade-x)/max(100,fade-330));
   ctx.translate(x,y);ctx.rotate(Math.atan2(v-y,u-x));
   const link=grad(0,-12,0,13,[[0,'#efeeeb'],[.12,'#62646c'],[.4,i%2?'#38393f':'#a6a6aa'],[.82,'#1c1c22'],[1,'#d5d4ce']]);
   path('M0 -12C13 -9 19 -9 34 -12A12 12 0 1 1 34 12C23 9 10 9 0 12A12 12 0 1 1 0 -12',link,'#0e0e0f',1.8);
   oval(0,0,6.1,6.1,'#1a1b1e','#ece9df',1);oval(0,0,3.8,3.8,alloy);ctx.restore()
  }
  ctx.restore()
 }

 // Morgenkruste. Emission points follow the cover crop as the viewport changes.
 function fire(t,w,h){
  const scale=max(w/1672,h/941);
  ctx.save();ctx.translate((w-1672*scale)*(narrow.matches ? .67 : .6),(h-941*scale)*.5);
  ctx.scale(scale,scale);ctx.globalCompositeOperation='lighter';
  const flicker=.54+.18*sin(5*t)+.12*sin(11*t+.4)+.09*sin(17*t);
  ctx.globalAlpha=flicker;glow(1470,230,530,'#fe6a0a74');glow(790,370,370,'#ff913638');
  for(let i=0;i<11;i++){
   const x=1390+rand(i+8)*260, y=235+rand(i-5)*98, a=i+4*t, ht=55+rand(i+9)*98+21*sin(a);
   ctx.save();ctx.translate(x,y-ht*.4);ctx.rotate(.25*sin(a));ctx.scale(.45,1);
   ctx.globalAlpha=.46+.13*cos(a);glow(0,0,ht*.78,'#ff720d');
   glow(0,ht*.22,ht*.43,'#ffcb58');ctx.restore()
  }
  for(let i=0;i<85;i++){
   const f=(t/(3+4*rand(i))+rand(i+10))%1,x=475+1130*rand(i+21)+sin(4*f+i)*47-87*f;
   const y=920-955*f;
   ctx.globalAlpha=sin(f*PI)*(.34+.23*sin(t*4+i));
   const r=rand(i+26)*2.65+.5;
   oval(x,y,r,r*1.72,'#ffb354',null,0,.4);
   if(i%3===0)glow(x,y,r*5,'#ff5e20af')
  }
  // Wisps rise at slightly different speeds above the ear of the loaf.
  for(let i=0;i<16;i++){
   const p=(t*.26+rand(i+20))%1,x=865+rand(i+12)*310+cos(i+t+p*3)*38,y=347-(x-865)*.41-274*p;
   ctx.globalAlpha=.14*sin(PI*p);
   const shift=sin(i+t*1.27)*42;
   ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+66+shift,y-60,x-100+shift,y-104,x+35+shift,y-200);
   ctx.lineWidth=11+34*p;ctx.lineCap='round';
   ctx.strokeStyle=grad(x,y,x,y-200,[[0,'#fff8df00'],[.46,'#fff7e658'],[1,'#fff7df00']]);ctx.stroke()
  }
  ctx.restore()
 }

 // Second camera. Follow the subject between the interactive section and
 // the end of the page, using the same clock, wood selection and image files.
 const kind=document.body.className;
 const draw={friseur:salon,handwerker:furniture,restaurant:trattoria,fahrradwerkstatt:drive,baeckerei:fire}[kind];
 const backdrop=el('.continuation'), back=backdrop.getContext('2d');
 const plate=el('.dish-photo img'), bread=el('.firelight img'), footer=el('.close');
 const controls=[...document.querySelectorAll('.scene-switch')];
 let w=0,h=0,ratio=1,W=0,H=0,density=1,id=0,time=.001,last=0;
 let paused=false,disabled=false,inHero=true,inDetail=false,progress=0,finish=0;
 let heroEnd=0,pageEnd=0,footerHeight=0,view=0;

 function strandsBehind(t,p){
  // Fine, sweeping locks pass behind the service list.
  ctx.save();ctx.translate(W*(.56-.24*p),0);
  for(let i=0;i<78;i++){
   const k=i/78,a=.63*t+k*.96;
   ctx.beginPath();ctx.moveTo(-W*.32+k*W*.27,-8);
   ctx.bezierCurveTo(W*(-.22+.14*sin(a)),H*.43,W*(.74+.18*cos(a)),H*.29,W*(.19+k*.36),H*1.1);
   ctx.lineWidth=.85+1.6*rand(i);ctx.strokeStyle=i%4?'#efaa5d47':'#ffce94a8';ctx.stroke()
  }
  ctx.restore()
 }
 function blueprint(t,p){
  const step=clamp(W/16,27,64),shift=(t*8+p*W*.4)%step;
  for(let x=shift;x<W;x+=step)line(x,0,x,H,'#bedbff42');
  for(let y=-shift;y<H;y+=step)line(0,y,W,y,'#bedbff42');
  for(let i=0;i<2;i++){
   const x=W*(.47+.41*cos(.5*t+PI*i+p)), y=H*(.51+.36*sin(.73*t+i*PI+p));
   line(x,0,x,H,'#d7e8ff80');line(0,y,W,y,'#d7e8ff80');
   oval(x,y,9,9,null,'#d7e8ff',1.3);
   for(let j=0;j<24;j++)line(x+j*7-84,y,x+j*7-84,y-(j%5?5:12),'#d7e8ff95')
  }
 }
 function leaves(t,p){
  for(let i=0;i<16;i++){
   const k=(rand(i+9)+t*(.035+rand(i)*.041)+p*.33)%1;
   const x=W*rand(i+14)+cos(7*k+i)*W*.08,y=k*(H+140)-70;
   ctx.save();ctx.translate(x,y);ctx.rotate(i+sin(k*6)+t*.35);
   const s=(.55+rand(i+3)*.74)*clamp(W/570,.74,1.3);
   ctx.scale(s,s*(.63+.37*abs(cos(i+t))));
   path('M-34 0 Q-27 -25 6 -19Q27 -17 40 1Q12 24 -13 16Q-24 13 -34 0',grad(0,-18,0,20,[[0,'#1c510b'],[.46,'#9baf37'],[.51,'#49660c'],[1,'#457314']]));
   path('M-41 -2Q-8 4 38 1M-10 1L0 -12M8 1L18 -10M-3 2L8 13M14 2L22 9',null,'#dfe888ae',1.45);
   ctx.restore()
  }
 }
 function bakery(t,p){
  if(bread.complete&&bread.naturalWidth){
   const zoom=1.14+.06*sin(t*.4)+.09*p;
   const s=max(W/1672,H/941)*zoom,iw=1672*s,ih=941*s;
   ctx.drawImage(bread,(W-iw)*(.66+.19*p),(H-ih)*(.26+.44*p),iw,ih)
  }
  fire(t,W,H);
  for(let i=0;i<42;i++){
   const k=(rand(i+26)+t*(.06+.091*rand(i+32)))%1;
   const x=rand(i)*W+28*sin(i+6*k), y=(1-k)*H;
   glow(x,y,11,'#ff630ba8');
   oval(x,y,1+2*rand(i),4*rand(i)+1,'#ffe59c',null,0,sin(k+i))
  }
 }
 function detail(t) {
  const p=progress,m=narrow.matches;
  const x=lerp(W*(.69+.17*sin(p*TAU+.3)),W*(m ? .58 : .565),finish);
  const y=lerp(H*(.77-.54*p),max(view*.13,view-footerHeight*(m ? .87 : .56)),finish);
  const span=m?min(W*1.25,H*.77):min(W*.7,H*1.28);
  ctx.setTransform(density,0,0,density,0,0);
  ctx.clearRect(0,0,W,H);ctx.save();
  if(kind==='friseur'){
   strandsBehind(t,p);
   ctx.translate(x,y);ctx.rotate(-.53+.47*p);
   const size=span*(1-(m ? .31 : .41)*finish);
   ctx.translate(-.706*size*1.82,-.53*size*1.3);
   salon(t,size*1.82,size*1.3,false)
  }else if(kind==='handwerker'){
   blueprint(t,p);
   // Leave the actual measured front drawing clear. Follow the rule along
   // the outer edge until the assembly comes into view above the contact.
   ctx.translate(lerp(W*(.96+.06*cos(p*TAU)),x,finish),y);
   const size=span*(1-(m ? .32 : .45)*finish);
   ctx.translate(-size*.633,-size*.505*.72);
   furniture(t,size,size*.72,false)
  }else if(kind==='restaurant'){
   const size=span*(.96-(m ? .32 : .49)*finish);
   if(plate.complete&&plate.naturalWidth){
    ctx.save();ctx.translate(x,y);ctx.rotate(t*TAU/25+p*1.7);
    ctx.drawImage(plate,-size/2,-size/2,size,size);ctx.restore()
   }
   leaves(t,p)
  }else if(kind==='fahrradwerkstatt'){
   const size=span*(1.55-(m ? .47 : .74)*finish);
   ctx.translate(x,y);ctx.rotate(p*.72-.76);
   ctx.translate(-size*.25,-size*.481*.7);
   drive(t,size,size*.7,false)
  }else bakery(t,p);
  ctx.restore()
 }
 function position(){
  const y=max(0,window.scrollY);
  inHero=y<heroEnd+1;
  inDetail=y+view>heroEnd-2;
  if(!paused&&!disabled){
   progress=clamp((y+view-heroEnd)/max(1,pageEnd+view-heroEnd));
   finish=smooth(1-(pageEnd-y)/max(1,footerHeight));
  }
 }
 function paint(full=false){
  if(!w||!h||!W||!H)return;
  if(inHero||full){
   ctx=front;ctx.setTransform(ratio,0,0,ratio,0,0);
   ctx.clearRect(0,0,w,h);draw(time,w,h,narrow.matches)
  }
  if(back&&(inDetail||full)){
   ctx=back;detail(time);ctx=front
  }
 }
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  W=backdrop.clientWidth;H=backdrop.clientHeight;
  if(!w||!h||!W||!H)return;
  const dpr=window.devicePixelRatio||1;
  ratio=min(2,dpr,sqrt(2400000/(w*h)));
  density=min(1.45,dpr,sqrt(1350000/(W*H)));
  for(const [surface,x,y] of [[canvas,round(w*ratio),round(h*ratio)],[backdrop,round(W*density),round(H*density)]]){
   if(surface.width!==x)surface.width=x;
   if(surface.height!==y)surface.height=y
  }
  view=window.innerHeight;
  heroEnd=stage.getBoundingClientRect().bottom+window.scrollY;
  pageEnd=document.documentElement.scrollHeight-view;
  footerHeight=footer.offsetHeight;
  position();paint(true)
 }
 function tick(stamp){
  if(stamp-last>=1000/32){
   time+=last?min(.07,(stamp-last)/1000):0;last=stamp;paint()
  }
  id=requestAnimationFrame(tick)
 }
 function sync(){
  cancelAnimationFrame(id);last=0;
  disabled=!!(still||reduce.matches||navigator.connection?.saveData);
  const running=!paused&&!disabled&&!document.hidden;
  document.documentElement.classList.toggle('scenes-on',running);
  stage.classList.toggle('in-scene',running);
  for(const button of controls){
   button.hidden=disabled;button.classList.toggle('play',paused);
   button.title=paused?'Animation abspielen':'Animation anhalten';
   button.setAttribute('aria-label',button.title)
  }
  position();paint(true);
  if(running)id=requestAnimationFrame(tick)
 }
 for(const button of controls)button.addEventListener('click',()=>{paused=!paused;sync()});
 document.addEventListener('visibilitychange',sync);
 addEventListener('pageshow',resize);
 addEventListener('scroll',position,{passive:true});
 addEventListener('resize',resize,{passive:true});
 reduce.addEventListener('change',sync);
 for(const photo of [bread,plate])photo?.addEventListener('load',()=>paint(true));
 if(plank){
  function update(){
   chosen=[...document.querySelectorAll('.woods button')].findIndex(x=>x.getAttribute('aria-pressed')==='true');
   focusUntil=performance.now()+4000;paint(true)
  }
  el('.woods').addEventListener('click',update);
  plank.addEventListener('input',update)
 }
 sync();resize();
 if('ResizeObserver'in window){
  const observer=new ResizeObserver(resize);
  for(const item of [canvas,backdrop,stage,footer,document.body])observer.observe(item)
 }
})();
