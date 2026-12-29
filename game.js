const T=THREE,$=id=>document.getElementById(id),{cos,sin,PI,abs,min,max,hypot}=Math,tau=2*PI
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.1,650),renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()
scene.background=new T.Color(0x91d9ff);scene.fog=new T.FogExp2(0xffe2c6,.0047)
scene.add(new T.HemisphereLight(0xfffaff,0xe4b49c,1.85))
const sun=new T.DirectionalLight(0xffebcf,2.15);sun.position.set(-6,9,4);scene.add(sun)
const cube=new T.BoxGeometry(),materials={}
function mesh(g,c,x,y,z,p=scene){
 const o=new T.Mesh(g,materials[c]??=new T.MeshStandardMaterial({color:c,roughness:.68}))
 o.position.set(x,y,z);p.add(o);return o
}
function box(x,y,z,w,h,d,c,p){
 const o=mesh(cube,c,x,y,z,p);o.scale.set(w,h,d);return o
}
const black=0x151c29,white=0xfff7de,lime=0xd4ff33,red=0xff3e12
box(0,-.15,0,1100,.2,1100,0xd69961)
const radius=t=>112+25*cos(3*t)-12*cos(2*t)
function point(t,r=0){let a=radius(t)+r;return [a*cos(t),-a*sin(t)]}
let seed=42
function rand(){return (seed=seed*16807%2147483647)/2147483647}
for(let i=0;i<110;i++){
 let a=i*2.4,r=205+rand()*140,h=22+rand()*95
 mesh(new T.CylinderGeometry(13,55,h,6),[0xb75c44,0xd37850,0x995040][i%3],r*cos(a),h/2-3,r*sin(a))
}
function ribbon(lo,hi,y,c,period=1,offset=0){
 let v=[]
 for(let i=offset;i<480;i+=period){
 let a=i*tau/480,b=(i+1)*tau/480
 for(let [t,r] of [[a,lo],[a,hi],[b,hi],[a,lo],[b,hi],[b,lo]]){
 let [x,z]=point(t,r);v.push(x,y,z)
 }}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();mesh(g,c,0,0,0)
}
ribbon(-12,12,0,0x3e4550);ribbon(-.09,.09,.012,white,4)
for(let k of [-1,1]){
 let a=k*11
 ribbon(a-.7,a+.7,.01,white);ribbon(a-.7,a+.7,.02,red,2)
 for(let i=0;i<48;i++){
 let t=i*tau/48,[x,z]=point(t,k*14)
 box(x,.56,z,.22,1.2,.22,black);box(x,1,z,.25,.32,.25,lime)
 if(i%3===1){
 let [u,v]=point(t,k*23)
 box(u,2,v,.55,4,.55,0x694031)
 for(let j=0;j<2;j++)mesh(new T.ConeGeometry(2.4-j*.6,5,7),j?0x46816b:0x235755,u,4+j*2,v)
 }
 }}
for(let i=0;i<18;i++){
 let x=rand()*76-38,z=rand()*80-40,h=4+rand()*10
 box(x,h/2,z,10,h,12,0x637487);box(x,h,z,11,.5,13,0xff7732)
}
const start=radius(0)
for(let x of [start-11,start+11])box(x,4,0,.6,8,.6,black)
box(start,7,0,23,2,.5,black)
for(let i=-10;i<=10;i++){
 box(start+i,.025,0,1,.02,1,i%2?white:black)
 box(start+i,7,.26,.55,1,.03,lime).rotation.z=-.35
}
const rampX=start-6
box(rampX,1.19,-22,5,.15,12.25,0xf98421).rotation.x=.201
for(let i=0;i<4;i++)box(rampX,.36+i*.51,-17.4-i*2.5,4,.07,.35,white).rotation.x=.201
const car=new T.Group(),body=new T.Group();scene.add(car);car.add(body)
function part(...a){return box(...a,body)}
part(0,.63,0,2,.64,4.4,red)
part(0,.33,0,2.06,.16,4.52,black)
part(0,1.18,.05,1.77,.61,2.45,0x193247)
part(0,1.51,.05,1.8,.1,2.37,red)
for(let s of [-1,1]){
 part(s*.86,1.2,1.19,.13,.6,.14,red)
 part(s*.92,1.1,-.84,.4,.18,.28,black)
 part(s*.68,.77,2.22,.6,.18,.05,0xff1832)
 part(s*.72,.45,2.22,.32,.15,.13,black)
 part(s*.74,1.07,1.93,.08,.34,.13,black)
 part(s*.22,1.57,.05,.24,.02,2.36,black)
 for(let z of [-1.42,1.42]){
 let wheel=mesh(new T.CylinderGeometry(.41,.41,.36,16),0x10121a,s*.93,.41,z,car)
 wheel.rotation.z=PI/2
 mesh(new T.CylinderGeometry(.24,.24,.38,12),0xbfc6cd,s*.93,.41,z,car).rotation.z=PI/2
 }}
part(0,1.24,1.93,2.24,.1,.43,black);part(0,.68,2.23,.54,.21,.02,white)
const shadow=box(0,.035,0,2.28,.01,4.75,0x272631)
let valid=true,keys={},view=0,x,z,y,vy,v,side,angle,look,turn,progress,elapsed,n,notice,best=Infinity
try{best=+localStorage.apexBest||Infinity}catch{}
function tell(s){$('msg').textContent=s;notice=2}
function reset(){
 valid=true;x=start;y=z=vy=v=side=angle=look=turn=progress=elapsed=0;n=1
 $('lap').textContent='TUR 01';$('msg').textContent=''
}
reset()
for(let id of ['left','right','gas','brake','slide']){
 let b=$(id)
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[id]=true;b.classList.add('on')}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{keys[id]=false;b.classList.remove('on')}
}
$('reset').onclick=reset;$('cam').onclick=()=>view=(view+1)%3
const map={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',KeyW:'gas',KeyS:'brake',KeyA:'left',KeyD:'right',Space:'slide'}
onkeydown=onkeyup=e=>{
 keys[map[e.code]]=e.type==='keydown'
 if(e.type==='keydown'&&!e.repeat){if(e.code==='KeyR')reset();if(e.code==='KeyC')$('cam').click()}
}
onblur=()=>{keys={};document.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))}
oncontextmenu=e=>e.preventDefault()
function step(dt){
 let t=Math.atan2(-z,x),off=abs(hypot(x,z)-radius(t))>12,drift=keys.slide,ground=y<.04||vy===0
 let throttle=keys.gas?1:0,brake=keys.brake?1:0
 turn+=((+!!keys.left-!!keys.right)-turn)*min(1,dt*7)
 let acc=throttle*(v<0?24:12)-brake*(v>0?26:7)
 if(ground){
 v+=dt*acc
 v*=Math.exp(-dt*(.06+.0026*abs(v)+(off?.49:0)+(drift?.37:0)+abs(turn)*.12))
 v=max(-13,min(v,65))
 if(abs(v)<.2&&!throttle&&!brake)v=0
 let yaw=turn*min(1,abs(v)/9)*Math.sign(v)*(drift?2.05:1.46)/(1+abs(v)*.018)
 angle+=dt*yaw
 side+=(yaw*v-side*(drift?2.1:off?4:9))*dt
 }
 x+=(-sin(angle)*v+cos(angle)*side)*dt;z+=(-cos(angle)*v-sin(angle)*side)*dt
 let ramp=abs(x-rampX)<2.5&&z<-16&&z>=-28?(-z-16)*.204:0
 vy-=19*dt;y+=vy*dt
 if(y<=ramp){y=ramp;vy=ramp?max(0,(cos(angle)*v+sin(angle)*side)*.204):0}
 if(hypot(x,z)>195){reset();return}
 look+=(angle-look)*dt*5
 body.rotation.z+=(turn*min(.09,abs(v)*.003)-body.rotation.z)*dt*6
 body.rotation.x+=((y>0?max(-.25,min(.22,vy*.032)):acc*.002)-body.rotation.x)*dt*9
 if(elapsed||abs(v)>.1)elapsed+=dt
 let a=(Math.atan2(-z,x)+tau)%tau
 if(!valid&&!off&&a<.05){valid=true;elapsed=0}
 if(valid&&!off&&a>=progress&&a-progress<.16)progress=a
 if(progress>tau-.09&&a<.09&&!off){
 best=min(best,elapsed);try{localStorage.apexBest=best}catch{}
 tell(elapsed.toFixed(2)+' sn • Rekor '+best.toFixed(2))
 $('lap').textContent='TUR '+String(++n).padStart(2,'0');elapsed=progress=0
 }
 if(off&&valid){valid=false;progress=0;tell('Tur iptal • Başlangıca dön')}
 if(!valid)elapsed=0
 if((notice-=dt)<0)$('msg').textContent=''
}
let prev=performance.now()
function frame(now){
 let dt=min(.1,(now-prev)/1000);prev=now
 while(dt>0){let d=min(dt,.01);step(d);dt-=d}
 car.position.set(x,y,z);shadow.position.set(x,.035,z);shadow.rotation.y=car.rotation.y=angle
 let dist=[7.7,11,1.1][view],h=[3.65,6,2.05][view]
 camera.position.set(x+sin(look)*dist,y+h,z+cos(look)*dist)
 camera.lookAt(x-sin(look)*6,y+[.85,.5,1.35][view],z-cos(look)*6)
 camera.fov=61+abs(v)*.23+(camera.aspect<1?14:0);camera.updateProjectionMatrix()
 $('time').textContent=elapsed.toFixed(2)
 $('speed').textContent=Math.round(hypot(v,side)*3.6)
 $('gear').textContent=(v<0?'R':min(6,1+Math.floor(v/10)))+' • KM/H'
 renderer.render(scene,camera);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
