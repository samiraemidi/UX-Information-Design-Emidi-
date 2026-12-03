
'use strict';
const $ = id => document.getElementById(id);
// MODIFICA QUI — nome, categoria, colore del pallino e progetti.
// Ogni pagina ha titolo, descrizione, anno, ruolo, immagine facoltativa e testo alternativo.
// Esempio di immagine: immagine: "immagini/manifesto.jpg", alt: "Il manifesto stampato".
const progetto = (titolo, descrizione) => ({titolo, descrizione, anno:"2026", ruolo:"Samira", immagine:"", alt:"", demo:true});
const strumenti = [
 {id:"piano",nome:"Pianoforte",categoria:"Arte",colore:"#ac5346",pagine:[
 progetto("Luce di quinta","Studio a china delle ombre che le quinte proiettano sul palco vuoto."),
 progetto("Intervalli","Una serie di incisioni misura il silenzio tra un segno e il successivo.")]},
 {id:"cello",nome:"Violoncello",categoria:"Identità visiva",colore:"#66816b",pagine:[
 progetto("Corda tesa","Un marchio per un laboratorio di liuteria, costruito sulla curva delle fasce."),
 progetto("Casa delle prove","Un sistema di segni per orientarsi tra le sale di una scuola di musica.")]},
 {id:"guitar",nome:"Chitarra",categoria:"Editoriale",colore:"#ad812f",pagine:[
 progetto("A margine","Un libro d’artista in cui le annotazioni a matita attraversano la piega."),
 progetto("Sei corde","Sei fascicoli cuciti a vista raccolgono altrettante conversazioni.")]},
 {id:"oboe",nome:"Oboe",categoria:"Product",colore:"#53778f",pagine:[
 progetto("Ancia","Una lampada da lettura con due sottili lamelle orientabili."),
 progetto("Appoggio","Un sostegno pieghevole in multistrato, dal primo modello al prototipo.")]},
 {id:"trumpet",nome:"Tromba",categoria:"Advertising",colore:"#986a91",pagine:[
 progetto("Fatti sentire","Una campagna di affissioni per portare un festival di quartiere fuori dal teatro."),
 progetto("Prima fila","Un invito alla stagione concertistica attraverso manifesti tipografici.")]},
];
// MODIFICA QUI — registrazione, crediti e volume.
// Per un file locale imposta tracce: ["assets/audio/beethoven-7.mp3"].
const archivio="lp_beethoven-symphony-no-7-a-major-opus-92_leopold-stokowski-symphony-of-the-air";
const baseAudio="https://archive.org/download/"+archivio+"/disc1/";
const musica={
 tracce:["01.01. First Movement: Poco sostenuto - Vivace.mp3",
         "01.02. Second Movement: Allegretto.mp3",
         "02.01. Third Movement: Presto.mp3",
         "02.02. Fourth Movement: Allegro Con Brio.mp3"].map(file=>baseAudio+encodeURIComponent(file)),
 crediti:"Symphony of the Air · Direzione di Leopold Stokowski",
 fonte:"https://archive.org/details/"+archivio, volume:.55
};
// Motore WebGL locale. Tutti gli oggetti sono mesh di triangoli con profondità e normali.
const canvas=$("world"), stage=$("stage");
const gl=canvas.getContext("webgl",{antialias:true,alpha:false});
let mode="intro",selected=0,page=0,flight=0,movingCamera=false;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const mesh=[], outlines=[], banners=[],dots=[],obstacles=[];
let origin=[0,0,0],angle=0;
function world(p){const c=Math.cos(angle),s=Math.sin(angle);return add(origin,[c*p[0]+s*p[2],p[1],-s*p[0]+c*p[2]])}
function tri(a,b,c,tone){
 const n=unit(cross(sub(b,a),sub(c,a)));
 for(const p of [a,b,c])mesh.push(...p,...n,tone);
}
function face(points,tone,outline=false){
 const p=points.map(world);
 for(let j=1;j+1<p.length;j++)tri(p[0],p[j],p[j+1],tone);
 if(outline)for(let j=0;j<p.length;j++)outlines.push(...p[j],...p[(j+1)%p.length]);
}
function line(a,b){outlines.push(...world(a),...world(b))}
function box(x,y,z,w,h,d,t=.85){
 const p=[];for(const k of [-1,1])for(const j of [-1,1])for(const i of [-1,1])p.push([x+i*w/2,y+j*h/2,z+k*d/2]);
 for(const ids of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])face(ids.map(i=>p[i]),t,true);
}
function rod(a,b,r1,r2=r1,t=.22,sides=10){
 const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
 const ring=(p,r)=>Array.from({length:sides},(_,i)=>add(p,add(mul(u,Math.cos(i*2*Math.PI/sides)*r),mul(v,Math.sin(i*2*Math.PI/sides)*r))));
 const lo=ring(a,r1),hi=ring(b,r2);
 face(lo,t);face(hi,t);for(let i=0;i<sides;i++){let j=(i+1)%sides;face([lo[i],lo[j],hi[j],hi[i]],t)}
}
function tube(points,r,t){for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,r,t)}
// Solidi di rivoluzione sezionati. Le curve esterne formano la cassa armonica.
function body(profile,depth,t=.65){
 const rings=profile.map(([y,r])=>Array.from({length:32},(_,i)=>[r*Math.cos(i*Math.PI/16),y,depth*Math.sin(i*Math.PI/16)*Math.min(1,r/.12)]));
 for(let k=1;k<rings.length;k++)for(let i=0;i<32;i++){const j=(i+1)%32;face([rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]],t)}
 for(const i of [0,16])for(let k=1;k<rings.length;k++)line(rings[k-1][i],rings[k][i]);
}
function piano(){
 const plan=[[-1,-.85],[-.87,-1.1],[-.39,-1.3],[.03,-1.28],[.34,-1.1],[.38,-.66],[.49,-.29],[.73,-.18],[.9,.02],[.9,.67],[-1,.67]];
 const level=(y,lid=false)=>plan.map(([x,z])=>[x,y+(lid?(.72-z)*.38:0),z]);
 const lower=level(.83),upper=level(1.08),lid=level(1.14,true);
 for(let i=0;i<plan.length;i++){let j=(i+1)%plan.length;face([lower[i],lower[j],upper[j],upper[i]],.14,true);
 const center=[-.35,1.08,-.02];face([center,upper[i],upper[j]],.48);face([[-.35,1.14+(.72+.02)*.38,-.02],lid[i],lid[j]],.24);line(lid[i],lid[j])}
 rod([.62,1,.2],[.54,1.68,-.73],.018);
 for(const [x,z] of [[-.84,.45],[.73,.45],[-.39,-1.1]])rod([x,.05,z],[x,.86,z],.045,.083);
 box(-.05,.87,.8,1.91,.12,.36,.13);
 for(let i=0;i<35;i++){let x=-.955+i*.0535;box(x,.955,.79,.052,.045,.29,.98);
 if(![2,6].includes(i%7))box(x+.024,.992,.725,.03,.045,.15,.1)}
 box(-.04,.55,1.25,.8,.12,.31,.23);for(let x of [-.34,.27])for(let z of [1.15,1.36])rod([x,0,z],[x,.5,z],.025);
}
function strings(guitar){
 const h=guitar?.82:1, base=guitar?.15:.22;
 const curve=[[0,.01],[.035,.17],[.12,.27],[.25,.32],[.4,.28],[.5,.17],[.60,.15],[.7,.23],[.82,.24],[.92,.15],[.96,.05]].map(([y,r])=>[base+y*h,r*h]);
 const d=guitar?.102:.145;body(curve,d,guitar?.8:.54);
 const top=base+.96*h,end=top+.53*h;
 box(0,(top+end)/2,.045,.08*h,end-top,.08,.18);box(0,end+.09,.045,.126,.18,.09,.45);
 for(let i=0;i<3;i++)rod([-.085,end+.025+i*.05,.04],[.085,end+.025+i*.05,.04],.014);
 if(guitar){rod([0,.66,.101],[0,.66,.106],.075,.075,.085,24);for(let i=0;i<11;i++)line([-.039,top+i*.04,.089],[.039,top+i*.04,.089])}
 else{rod([0,0,0],[0,base+.03,0],.012);for(let side of [-1,1])tube([[.13*side,.60,.137],[.16*side,.64,.13],[.136*side,.70,.127],[.16*side,.74,.12]],.011,.12)}
 box(0,base+.28*h,d,.16,.035,.05,.2);
 for(let i=0;i<(guitar?6:4);i++){const x=(i-(guitar?2.5:1.5))*.011;line([x,base+.28*h,d+.028],[x,end+.12,.091])}
}
function oboe(){
 const rings=[[.16,.127],[.22,.12],[.34,.065],[1.15,.035],[1.52,.03],[1.61,.018],[1.72,.006]];
 for(let i=1;i<rings.length;i++)rod([0,rings[i-1][0],0],[0,rings[i][0],0],rings[i-1][1],rings[i][1],i>4?.7:.16,16);
 rod([.045,.4,.035],[.034,1.44,.027],.009,.009,.78);
 for(let i=0;i<12;i++){let x=(i%2?1:-1)*.027,y=.46+i*.072;rod([x,y,.028],[x,y,.071],.019,.021,.88)}
 rod([0,0,0],[0,.15,0],.11,.02,.23);
}
function trumpet(){
 const y=.97;const pts=[[-.57,y,0],[-.37,y,0],[-.30,y-.04,.04],[-.31,y-.18,.08],[-.23,y-.23,.08],[.15,y-.23,.08],[.21,y-.18,.055],[.20,y-.09,.03],[.15,y-.055,0],[-.18,y-.055,-.04],[-.24,y+.02,-.08],[-.18,y+.10,-.08],[.18,y+.10,-.08]];
 tube(pts,.037,.55);
 rod([-.61,y,0],pts[0],.067,.028,.74);
 for(let i=0;i<3;i++){let x=-.14+i*.10;rod([x,y-.17,.05],[x,y+.17,.05],.036,.028,.55);rod([x,y+.17,.05],[x,y+.21,.05],.014);rod([x,y+.21,.05],[x,y+.23,.05],.044,.044,.82)}
 const rings=[[.17,.036],[.34,.049],[.49,.085],[.58,.15],[.64,.225]];
 for(let i=1;i<rings.length;i++)rod([rings[i-1][0],y+.1,-.08],[rings[i][0],y+.1,-.08],rings[i-1][1],rings[i][1],.69,24);
 rod([.64,y+.1,-.08],[.645,y+.1,-.08],.203,.203,.17,32);
 rod([0,0,0],[0,.76,0],.022);rod([0,.028,0],[0,.042,0],.21,.20,.38);
}
function stand(){
 rod([0,.04,0],[0,1,0],.018,.024,.22);
 for(let i=0;i<3;i++){let a=i*2.094;rod([0,.25,0],[.27*Math.cos(a),.01,.27*Math.sin(a)],.015)}
 const pt=(x,y,z=0)=>[x,1.14+y,.015-y*.36+z];
 const sheet=(x0,x1,t,z)=>face([pt(x0,-.16,z),pt(x1,-.16,z),pt(x1,.19,z),pt(x0,.19,z)],t,true);
 sheet(-.27,.27,.17,0);sheet(-.25,0,.97,.012);sheet(0,.25,.97,.012);
 for(let side of [-1,1])for(let row=0;row<2;row++){
  const left=side<0?-.23:.018;
  for(let j=0;j<5;j++){let y=.092-row*.126-j*.011;line(pt(left,y,.017),pt(left+.20,y,.017))}
  for(let j=0;j<5;j++){let x=left+.025+j*.035,y=.073-row*.126+(j%3)*.01;rod(pt(x,y,.019),pt(x+.004,y+.027,.019),.0025);rod(pt(x-.005,y,.018),pt(x+.004,y,.018),.006,.006,.1)}
 }
 return world(pt(.18,.14,.025));
}
// MODIFICA QUI — coordinate X, Z e orientamento degli strumenti, in metri e radianti.
const stations=[[-3.65,-1.5,.27],[-1.8,-2.75,.1],[.16,-3.25,-.1],[2.03,-2.57,-.18],[3.75,-1.38,-.53]];
function build(){
 box(0,-.10,0,19,.2,23,1.12);
 for(let x=-9;x<=9;x+=.48)line([x,.003,-11.4],[x,.003,11.4]);
 for(let i=0;i<39;i++)for(let j=0;j<5;j++){let x=-9+i*.48,z=-10+j*4.5+(i%3)*.53;line([x,.005,z],[x+.48,.005,z])}
 box(0,3.5,-8.35,19,7,.18,.89);
 for(const sign of [-1,1]){
  box(sign*9,3.5,0,.15,7,20,1.18);
  for(let z=-7;z<=9;z+=2.3){box(sign*8.83,2.4,z,.14,4.55,1.86,.76);box(sign*8.8,2.4,z,.16,4.35,1.62,1.2)}
 }
 for(let i=-4;i<=4;i++){
  const x=i*1.87;box(x,2.86,-8.15,1.72,5.12,.14,1.17);
  for(let j=0;j<2;j++)box(x-.64+j*1.28,2.86,-8.04,.018,4.85,.024,.98)
 }
 for(let z=-7;z<=10;z+=3){box(0,5.95,z,18.1,.23,.22,.46)}
 for(let i=0;i<5;i++){
  const [x,z,a]=stations[i];origin=[x,0,z];angle=a;
  object(i,[piano,()=>strings(false),()=>strings(true),oboe,trumpet][i]);
  obstacles.push({x,z,r:i===0?1.12:.39});
  origin=[x+(i===0?.83:.38),0,z+(i===0?1.65:.82)];angle=a*.7;
  obstacles.push({x:origin[0],z:origin[2],r:.32});object("stand"+i,()=>banners.push(stand()));
 }
 origin=[0,0,0];angle=0;
 object("podium",()=>box(0,.055,2.45,1.55,.11,1.18,.72));
 object("board",()=>{
  box(0,board.y,board.z-.065,board.w+.14,board.h+.14,.10,.34);
  box(0,board.y,board.z-.014,board.w,board.h,.028,1.18);
  box(0,board.y-board.h/2-.04,board.z+.03,board.w+.2,.06,.16,.54);
  rod([.62,board.y-board.h/2+.011,board.z+.063],[.99,board.y-board.h/2+.011,board.z+.063],.017,.017,.3);
 });
}
const initProgram=()=>{
 const vertex='attribute vec3 p;attribute vec3 n;attribute float tone;uniform vec3 eye,right,up,forward;uniform vec2 lens;uniform vec3 pivot;uniform float sway;uniform mediump float linePass;varying mediump float shade;void main(){vec3 p1=p-pivot;float c=cos(sway),s=sin(sway);vec3 d=pivot+vec3(c*p1.x-s*p1.y,s*p1.x+c*p1.y,p1.z)-eye;float z=dot(d,forward);gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,1.003*z-.10015-linePass*.0006,z);shade=tone*(.62+.38*abs(dot(n,normalize(vec3(-.45,.85,.32)))));}';
 const fragment='precision mediump float;varying mediump float shade;uniform mediump float linePass;uniform vec3 paper,ink;void main(){vec2 q=gl_FragCoord.xy;float a=step(.83,fract((q.x+q.y*.72)/5.8));float b=step(.9,fract((q.y-q.x*.31)/7.));float hatch=a*clamp((.72-shade)*1.8,0.,1.)+b*clamp((.49-shade)*2.,0.,1.);float val=clamp(.16+shade*.90-hatch*.38,0.,1.);gl_FragColor=vec4(mix(ink,paper,mix(val,.22,linePass)),1.);}';
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 return program;
};
let program,surface,edges,loc={},attr={};
const rgb=name=>{const hex=getComputedStyle(document.documentElement).getPropertyValue(name).trim();return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)};
const paper=rgb("--carta"),ink=rgb("--inchiostro");
function buffer(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return b}
function prepare(){
 build();if(!gl)return;
 program=initProgram();for(const n of ["p","n","tone"])attr[n]=gl.getAttribLocation(program,n);
 for(const n of ["eye","right","up","forward","lens","paper","ink","linePass","pivot","sway"])loc[n]=gl.getUniformLocation(program,n);
 surface=buffer(mesh);edges=buffer(outlines);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(...paper,1);
}
const homeView=()=>({x:0,y:1.74,z:Math.min(9.2,Math.max(6.15,5.8*stage.clientHeight/(stage.clientWidth||1))),yaw:0,pitch:-.14});
let camera={x:0,y:1.74,z:6,yaw:0,pitch:-.14},previous={...camera};
function basis(){
 const {yaw,pitch}=camera;const right=[Math.cos(yaw),0,Math.sin(yaw)];
 const forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)];
 return {right,forward,up:cross(right,forward),eye:[camera.x,camera.y,camera.z]};
}
function draw(){
 if(mode==="intro")return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const density=Math.min(1.6,devicePixelRatio||1);
 if(canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density)){canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)}
 const {eye,right,up,forward}=basis();
 const fx=Math.min(1.35,1.9*h/w),fy=fx*w/h;
 if(program){
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const [key,v] of Object.entries({eye,right,up,forward,paper,ink}))gl.uniform3fv(loc[key],v);
  gl.uniform2f(loc.lens,fx,fy);
  gl.bindBuffer(gl.ARRAY_BUFFER,surface);
  for(const [n,size,off] of [["p",3,0],["n",3,12],["tone",1,24]]){gl.enableVertexAttribArray(attr[n]);gl.vertexAttribPointer(attr[n],size,gl.FLOAT,false,28,off)}
  gl.uniform1f(loc.linePass,0);renderGroups(false);
  gl.bindBuffer(gl.ARRAY_BUFFER,edges);gl.vertexAttribPointer(attr.p,3,gl.FLOAT,false,0,0);
  gl.disableVertexAttribArray(attr.n);gl.disableVertexAttribArray(attr.tone);gl.uniform1f(loc.linePass,1);renderGroups(true);drawSketch();
 }
 for(let i=0;i<dots.length;i++){
  const d=sub(banners[i],eye),z=dot(d,forward),x=(1+dot(d,right)*fx/z)*w/2,y=(1-dot(d,up)*fy/z)*h/2;
  const target=dots[i];target.hidden=!program||mode!=="room"||z<.10||x<12||x>w-12||y<10||y>h-12||camera.z<banners[i][2]-.13;
  target.style.left=x+"px";target.style.top=y+"px";
 }
}
function fly(to,done){
 const ticket=++flight,from={...camera},start=performance.now();movingCamera=true;
 const delta=Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw));
 function frame(now){
  if(ticket!==flight)return;
  const t=reduced.matches||!program?1:Math.min(1,(now-start)/850),e=t*t*(3-2*t);
  for(const k of ["x","y","z","pitch"])camera[k]=from[k]+(to[k]-from[k])*e;
  camera.yaw=from.yaw+delta*e;draw();
  if(t<1)requestAnimationFrame(frame);else{movingCamera=false;done?.()}
 }
 requestAnimationFrame(frame);
}
function addControls(){
 strumenti.forEach((s,i)=>{
  const b=document.createElement("button");b.className="dot";b.style.setProperty("--dot",s.colore);
  const label=s.nome+" · "+s.categoria;b.setAttribute("aria-label","Apri "+label);
  const tip=document.createElement("span");tip.textContent=label;b.append(tip);b.onpointerenter=()=>{hideGuideTarget();say("Lo spartito di "+s.nome.toLowerCase()+" raccoglie i progetti di "+s.categoria+".")};b.onclick=()=>{hideGuideTarget();openBook(i)};stage.append(b);dots.push(b);
  const row=document.createElement("button");row.textContent=label;row.onclick=()=>{$("index").close();openBook(i)};$("entries").append(row);
 });
}
function showHall(){
 $("intro").hidden=true;$("hall").hidden=false;document.body.classList.remove("loading");mode="room";
 camera=homeView();draw();stage.focus();say(program?"Cammina con le frecce. Trascina per guardarti attorno e tocca uno strumento per sentirlo.":"Apri la nota per raggiungere gli spartiti dall’indice.",7000);
}
$("enter").onclick=showHall;
$("guideButton").onclick=()=>{$("explore").hidden=mode!=="room";$("help").showModal()};
$("boardShortcut").onclick=()=>{$("help").close();openBoard()};

$("listBtn").onclick=()=>{$("help").close();$("index").showModal()};
$("reset").onclick=()=>{$("help").close();fly(homeView())};
new ResizeObserver(draw).observe(stage);
const keys=new Set(),padKeys=new Set();
const actions={KeyW:"forward",ArrowUp:"forward",KeyS:"back",ArrowDown:"back",KeyA:"left",KeyD:"right",ArrowLeft:"rotateLeft",ArrowRight:"rotateRight"};
function roaming(){return mode==="room"&&!document.querySelector("dialog[open]")&&!movingCamera}
window.addEventListener("keydown",e=>{if(roaming()&&actions[e.code]&&!e.target.closest("input")){keys.add(actions[e.code]);e.preventDefault()}});
window.addEventListener("keyup",e=>keys.delete(actions[e.code]));
function stopKeys(){keys.clear();padKeys.clear()}
window.addEventListener("blur",stopKeys);document.addEventListener("visibilitychange",stopKeys);
for(const b of document.querySelectorAll("[data-move]")){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);padKeys.add(b.dataset.move)};
 b.onlostpointercapture=()=>padKeys.delete(b.dataset.move);
 b.onclick=e=>{if(e.detail===0&&roaming()){walk(.18,new Set([b.dataset.move]));draw()}};
}
function free(x,z){return Math.abs(x)<8.45&&z>-7.45&&z<10.6&&!obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.15)}
function walk(dt,held){
 hideGuideTarget();
 const step=2.7*dt;camera.yaw+=((+held.has("rotateRight"))-(+held.has("rotateLeft")))*dt*1.55;
 const f=(+held.has("forward"))-(+held.has("back")),s=(+held.has("right"))-(+held.has("left")),scale=step/Math.max(1,Math.hypot(f,s));
 const x=camera.x+(f*Math.sin(camera.yaw)+s*Math.cos(camera.yaw))*scale;
 const z=camera.z+(-f*Math.cos(camera.yaw)+s*Math.sin(camera.yaw))*scale;
 if(free(x,camera.z))camera.x=x;if(free(camera.x,z))camera.z=z;
}
let last=0;
function tick(now){if((keys.size||padKeys.size)&&roaming()){walk(Math.min((now-last)/1000,.05),new Set([...keys,...padKeys]));draw()}musicFrame(now);last=now;requestAnimationFrame(tick)}
function openBook(i){
 if(mode!=="room")return;
 stopKeys();previous={...camera};mode="zoom";selected=i;page=0;$("explore").inert=true;
 const [x,y,z]=banners[i],a=stations[i][2]*.7;
 fly({x:x+Math.sin(a)*.72,y:y+.24,z:z+Math.cos(a)*.72,yaw:-a,pitch:-.32},()=>{mode="book";showPage();$("book").showModal()});
}
function showPage(){
 const s=strumenti[selected],p=s.pagine[page];
 $("instrument").textContent=s.nome;$("category").textContent=s.categoria;
 $("meta").textContent=p?[p.demo?"Progetto dimostrativo":"",p.anno,p.ruolo].filter(Boolean).join(" · "):"";
 $("projectTitle").textContent=p?.titolo||"Nuovi progetti in arrivo";
 $("description").textContent=p?.descrizione||"";
 $("projectImage").hidden=!p?.immagine;
 if(p?.immagine){$("projectImage").src=p.immagine;$("projectImage").alt=p.alt||p.titolo}
 $("pageNumber").textContent=s.pagine.length?(page+1)+" di "+s.pagine.length:"";
 $("prev").disabled=page===0;$("next").disabled=page>=s.pagine.length-1;
}
function turn(step){
 const n=page+step;if(n<0||n>=strumenti[selected].pagine.length)return;
 page=n;showPage();
}
$("prev").onclick=()=>turn(-1);$("next").onclick=()=>turn(1);
$("closeBook").onclick=()=>$("book").close();
$("book").onclose=()=>{
 mode="return";fly(previous,()=>{mode="room";$("explore").inert=false;draw();dots[selected].focus()});
};
let startTouch;
$("book").addEventListener("touchstart",e=>startTouch=e.changedTouches[0].clientX,{passive:true});
$("book").addEventListener("touchend",e=>{
 const delta=e.changedTouches[0].clientX-startTouch;if(Math.abs(delta)>60)turn(delta<0?1:-1);
},{passive:true});
// La registrazione parte solo quando viene scelto il podio.
const player=new Audio();player.preload="none";let movimento=0;player.src=musica.tracce[0];
let ctx,master,enabled=true;
const ringing=new Set();
const fileNote=["piano","cello","guitar","oboe","trumpet"].map(id=>"audio/"+id+".wav");
$("volume").value=musica.volume;
function setupSound(){
 if(ctx)return;
 const AudioEngine=window.AudioContext||window.webkitAudioContext;if(!AudioEngine)return;
 ctx=new AudioEngine();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 master.gain.value=enabled?Number($("volume").value):0;
}
function updateSound(){
 for(const a of ringing){a.muted=!enabled;a.volume=Number($("volume").value)}
 const level=Number($("volume").value);
 player.muted=!enabled;player.volume=level;
 if(ctx){
  master.gain.setTargetAtTime(enabled?level:0,ctx.currentTime,.055);
 }
 $("audioSwitch").textContent=enabled?"Disattiva audio":"Attiva audio";
 $("audioSwitch").setAttribute("aria-pressed",String(enabled));
 $("play").textContent=!player.paused?"Pausa":!enabled?"Attiva audio e dirigi":player.currentTime&&!player.ended?"Riprendi":"Dirigi l’orchestra";
 $("baton").classList.toggle("conducting",!player.paused&&enabled);
}
function enableSound(on){
 if(on){setupSound();ctx?.resume().catch(()=>{})}
 enabled=on;updateSound();
}
$("audioSwitch").onclick=()=>enableSound(!enabled);
$("volume").oninput=updateSound;
function addLink(text,url){
 const a=document.createElement("a");a.href=url;a.textContent=text;a.target="_blank";a.rel="noopener";
 $("trackCredit").append(a);
}
addLink(musica.crediti,musica.fonte);
player.addEventListener("playing",()=>{$("trackCredit").hidden=localExcerpt});

$("conduct").onclick=()=>{
 if(mode!=="room")return;
 previous={...camera};mode="podium";$("explore").hidden=true;hideGuideTarget();
 $("podium").hidden=false;$("baton").style.display="block";
 $("status").textContent="In attesa del tuo attacco.";updateSound();$("play").focus();
 stopKeys();$("pad").hidden=true;fly({x:0,y:1.89,z:2.7,yaw:0,pitch:-.16});perform();
};
let localExcerpt=false,watchdog=0,attempt=0;
function resetTrack(){
 clearTimeout(watchdog);attempt++;localExcerpt=false;movimento=0;player.src=musica.tracce[0];
}
async function startTrack(){
 clearTimeout(watchdog);const token=++attempt;
 const fallback=async()=>{
  if(token!==attempt||mode!=="podium"||localExcerpt)return;
  ++attempt;clearTimeout(watchdog);localExcerpt=true;player.src="audio/allegretto-studio.mp3";
  try{await player.play()}catch{$("status").textContent="Tocca Riprendi per ascoltare lo studio locale."}
 };
 if(!localExcerpt)watchdog=setTimeout(fallback,5200);
 try{await player.play()}catch(error){if(token===attempt&&error.name!=="AbortError")await fallback()}
}
async function perform(restart=false){
 if(mode!=="podium")return;
 if(!restart&&!player.paused){player.pause();return}
 if(!enabled)enableSound(true);
 if(restart||player.ended){
  resetTrack();player.currentTime=0;
 }
 $("status").textContent="Preparazione dell’orchestra…";
 await startTrack();
 updateSound();
}
$("play").onclick=()=>perform();$("restart").onclick=()=>perform(true);
player.onplaying=()=>{clearTimeout(watchdog);performing=true;$("status").textContent=localExcerpt?"Studio locale · apertura dell’Allegretto, riduzione per ensemble":"In esecuzione · Movimento "+(movimento+1)+" di "+musica.tracce.length;updateSound()};
player.onpause=()=>{performing=false;draw();if(mode==="podium")$("status").textContent="In pausa.";updateSound()};
player.onended=()=>{performing=false;draw();
 if(mode!=="podium")return;
 if(!localExcerpt&&movimento+1<musica.tracce.length){
  player.src=musica.tracce[++movimento];
  startTrack();
 }else{$("status").textContent="Fine dell’esecuzione.";updateSound()}
};
$("leave").onclick=()=>{
 mode="room";performing=false;player.pause();resetTrack();
 $("pad").hidden=false;$("podium").hidden=true;$("explore").hidden=false;
 $("baton").style.display="none";stage.focus();fly(previous);
};
document.addEventListener("keydown",e=>{
 if($("help").open||$("index").open)return;
 if(mode==="board"&&e.key==="Escape")$("endBoard").click();
 if(roaming()&&e.shiftKey&&e.code==="KeyD"){e.preventDefault();$("conduct").click()}
 if(roaming()&&e.code==="KeyL")openBoard();
 if($("book").open&&["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();turn(e.key==="ArrowRight"?1:-1)}
 if(mode==="podium"&&e.key==="Escape")$("leave").click();
});
// Gruppi di triangoli usati per il tocco e per muovere solo gli strumenti.
const objects=[];
function object(id,model){
 const first=mesh.length/7,edge=outlines.length/3;
 model();
 const end=mesh.length/7,edgeEnd=outlines.length/3,min=[Infinity,Infinity,Infinity],max=min.map(v=>-v);
 for(let i=first;i<end;i++)for(let j=0;j<3;j++){
  const v=mesh[i*7+j];min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);
 }
 objects.push({id,first,end,edge,edgeEnd,min,max});
}
function renderGroups(lines){
 const kind=lines?gl.LINES:gl.TRIANGLES,total=lines?outlines.length/3:mesh.length/7;
 const start=lines?"edge":"first",end=lines?"edgeEnd":"end";
 let cursor=0;
 gl.uniform1f(loc.sway,0);
 if(!performing||reduced.matches){gl.drawArrays(kind,0,total);return}
 for(const o of objects.filter(item=>Number.isInteger(item.id))){
  if(o[start]>cursor)gl.drawArrays(kind,cursor,o[start]-cursor);
  const t=player.currentTime,amp=.045*Math.sin(t*3.3+o.id*1.4);
  gl.uniform3fv(loc.pivot,[stations[o.id][0],0,stations[o.id][1]]);
  gl.uniform1f(loc.sway,amp);gl.drawArrays(kind,o[start],o[end]-o[start]);
  gl.uniform1f(loc.sway,0);cursor=o[end];
 }
 if(total>cursor)gl.drawArrays(kind,cursor,total-cursor);
}
function lens(){
 const w=canvas.clientWidth,h=canvas.clientHeight,fx=Math.min(1.35,1.9*h/w);
 return {w,h,fx,fy:fx*w/h};
}
function pointerRay(e){
 const r=canvas.getBoundingClientRect(),{fx,fy}=lens(),{eye,right,up,forward}=basis();
 const dx=((e.clientX-r.left)/r.width*2-1)/fx,dy=(1-(e.clientY-r.top)/r.height*2)/fy;
 return {eye,dir:unit(add(forward,add(mul(right,dx),mul(up,dy))))};
}
function boundsHit(eye,dir,o){
 let near=0,far=Infinity;
 for(let k=0;k<3;k++){
  if(Math.abs(dir[k])<1e-8){if(eye[k]<o.min[k]||eye[k]>o.max[k])return false;continue}
  const a=(o.min[k]-eye[k])/dir[k],b=(o.max[k]-eye[k])/dir[k];
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
 }
 return far>=near;
}
function pick(e){
 if(!program)return null;
 const {eye,dir}=pointerRay(e);let hit=null,best=Infinity;
 for(const o of objects){
  if(!boundsHit(eye,dir,o))continue;
  for(let i=o.first*7;i<o.end*7;i+=21){
   const a=mesh.slice(i,i+3),u=sub(mesh.slice(i+7,i+10),a),v=sub(mesh.slice(i+14,i+17),a);
   const h=cross(dir,v),det=dot(u,h);if(Math.abs(det)<1e-9)continue;
   const s=sub(eye,a),k=dot(s,h)/det;if(k<0||k>1)continue;
   const q=cross(s,u),j=dot(dir,q)/det;if(j<0||k+j>1)continue;
   const t=dot(v,q)/det;if(t>.045&&t<best){best=t;hit=o.id}
  }
 }
 return hit;
}
function screenPoint(p){
 const {w,h,fx,fy}=lens(),{eye,right,up,forward}=basis(),d=sub(p,eye),z=dot(d,forward);
 return {x:(1+dot(d,right)*fx/z)*w/2,y:(1-dot(d,up)*fy/z)*h/2,z};
}
// MODIFICA QUI — testi della nota guida e tempi dei fumetti.
let tipTimer,hovered=null;
function say(message,ms=5100){
 clearTimeout(tipTimer);$("speech").textContent=message;$("speech").hidden=false;
 if(ms)tipTimer=setTimeout(()=>$("speech").hidden=true,ms);
}
function guide(id){
 if(id===hovered)return;
 hovered=id;$("dirigiTag").hidden=id!=="podium";canvas.style.cursor=id===null?"grab":"pointer";
 if(typeof id==="number")say("È "+strumenti[id].nome.toLowerCase()+". Tocca lo strumento per sentirlo, oppure il pallino per aprire "+strumenti[id].categoria+".");
 if(id==="board")say("Sulla lavagna puoi lasciare un disegno a matita. Tocca il foglio per avvicinarti.");
 if(id==="podium")say("Il podio è tuo. Toccalo per dare l’attacco a Beethoven.");
}
function hideGuideTarget(){hovered=null;$("dirigiTag").hidden=true;canvas.style.cursor="grab"}
let gesture=null,stroke=null;
canvas.onpointerdown=e=>{
 if(mode==="board"&&!movingCamera){
  const p=boardPoint(e);if(!p)return;
  stroke=[p];strokes.push(stroke);canvas.setPointerCapture(e.pointerId);return;
 }
 if(!roaming()||!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);gesture={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,drag:false};
};
canvas.onpointermove=e=>{
 if(mode==="board"){
  if(stroke){const p=boardPoint(e);if(p&&Math.hypot(p[0]-stroke.at(-1)[0],p[1]-stroke.at(-1)[1])>.008){stroke.push(p);refreshSketch()}}
  return;
 }
 if(!roaming())return;
 if(gesture){
  const g=gesture;g.drag||=Math.hypot(e.clientX-g.x,e.clientY-g.y)>5;
  if(g.drag){hideGuideTarget();camera.yaw+=(e.clientX-g.lastX)*.005;camera.pitch=clamp(camera.pitch-(e.clientY-g.lastY)*.004,-1.15,1.05);draw()}
  g.lastX=e.clientX;g.lastY=e.clientY;
 }else if(e.pointerType!=="touch"){
  const id=pick(e);guide(typeof id==="string"&&id.startsWith("stand")?null:id);
  $("dirigiTag").style.left=e.clientX+"px";$("dirigiTag").style.top=e.clientY+"px";
 }
};
canvas.onpointerleave=()=>{if(!gesture)hideGuideTarget()};
canvas.onpointerup=e=>{
 if(mode==="board"){finishStroke();return}
 if(!gesture)return;const tap=!gesture.drag;gesture=null;if(!tap||!roaming())return;
 const id=pick(e);
 if(typeof id==="number"){instrumentNote(id);guide(id)}
 if(id==="podium")$("conduct").click();
 if(id==="board")openBoard();
};
canvas.onlostpointercapture=()=>{gesture=null;finishStroke()};
function finishStroke(){
 if(!stroke)return;
 if(stroke.length===1)stroke.push([stroke[0][0]+.011,stroke[0][1]+.003]);
 stroke=null;refreshSketch();saveSketch();
}
// Lavagna: coordinate del piano reale sul muro e tratti conservati sul dispositivo.
const board={x:0,y:2.65,z:-7.81,w:4.7,h:2.3};
let strokes=[],sketchBuffer=null,sketchCount=0;
function loadSketch(){
 try{const data=JSON.parse(localStorage.getItem("samira-lavagna-1")||"[]");
 if(Array.isArray(data))strokes=data.filter(s=>Array.isArray(s)&&s.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))}catch{}
}
function saveSketch(){try{localStorage.setItem("samira-lavagna-1",JSON.stringify(strokes))}catch{}}
function boardPoint(e){
 const {dir,eye}=pointerRay(e);if(Math.abs(dir[2])<.001)return null;
 const t=(board.z-eye[2])/dir[2];if(t<0)return null;
 const p=add(eye,mul(dir,t));
 if(!stroke&&(Math.abs(p[0])>board.w/2||Math.abs(p[1]-board.y)>board.h/2))return null;
 return [clamp(p[0],-board.w/2+.04,board.w/2-.04),clamp(p[1],board.y-board.h/2+.04,board.y+board.h/2-.04)];
}
function refreshSketch(){
 if(!program)return;
 const data=[];
 for(const s of strokes)for(let i=1;i<s.length;i++){
  const a=s[i-1],b=s[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
  const x=-dy/len*.007,y=dx/len*.007;
  for(const [p,k] of [[a,1],[a,-1],[b,1],[b,1],[a,-1],[b,-1]])data.push(p[0]+k*x,p[1]+k*y,board.z+.012);
 }
 sketchBuffer??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sketchBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);sketchCount=data.length/3;draw();
}
function drawSketch(){
 if(!sketchCount)return;
 gl.bindBuffer(gl.ARRAY_BUFFER,sketchBuffer);gl.vertexAttribPointer(attr.p,3,gl.FLOAT,false,0,0);
 gl.uniform1f(loc.linePass,1);gl.drawArrays(gl.TRIANGLES,0,sketchCount);
}
function openBoard(){
 if(mode!=="room"||!program)return;
 previous={...camera};mode="board";stopKeys();hideGuideTarget();$("pad").hidden=true;$("boardTools").hidden=false;
 stage.classList.add("pencil");const {fx,fy}=lens(),distance=Math.max(board.w*fx*.57,board.h*fy*.73);
 fly({x:0,y:board.y,z:board.z+distance,yaw:0,pitch:0});
 say("Traccia un segno con il mouse o con il dito. La tua matita resta sulla lavagna.");$("endBoard").focus();
}
$("undo").onclick=()=>{strokes.pop();refreshSketch();saveSketch()};
$("endBoard").onclick=()=>{
 finishStroke();mode="return";stage.classList.remove("pencil");$("boardTools").hidden=true;
 fly(previous,()=>{mode="room";$("pad").hidden=false;stage.focus();draw()});
};
// Suoni sintetizzati al tocco. Nessun generatore rimane acceso in sala.
const voices=[
 {hz:329.63,attack:.008,duration:1.25,partials:[1,.48,.18,.09,.035]},
 {hz:146.83,attack:.12,duration:1.05,partials:[1,.58,.32,.19,.12,.055]},
 {hz:246.94,attack:.007,duration:.98,partials:[1,.31,.23,.075,.045]},
 {hz:392,attack:.075,duration:.83,partials:[.62,1,.49,.21,.12,.05]},
 {hz:293.66,attack:.07,duration:.89,partials:[1,.82,.48,.31,.12,.085]}
];
function instrumentNote(id){
 if(!enabled){say("L’audio è disattivato. Tocca la nota in basso a destra per riattivarlo.");return}
 const a=new Audio(fileNote[id]);a.volume=Number($("volume").value);ringing.add(a);
 a.onended=()=>ringing.delete(a);
 a.play().catch(()=>{ringing.delete(a);if(enabled)synthNote(id)});
}
function synthNote(id){
 setupSound();if(!ctx)return;ctx.resume().catch(()=>{});
 const v=voices[id],now=ctx.currentTime;
 v.partials.forEach((amp,k)=>{
  const osc=ctx.createOscillator(),env=ctx.createGain(),end=now+v.duration/(1+k*.08);
  osc.frequency.setValueAtTime(v.hz*(k+1),now);env.gain.setValueAtTime(.00005,now);
  env.gain.exponentialRampToValueAtTime(.105*amp,now+v.attack);
  env.gain.exponentialRampToValueAtTime(.00005,end);
  osc.connect(env).connect(master);osc.start(now);osc.stop(end+.015);
  osc.onended=()=>{osc.disconnect();env.disconnect()};
 });
}
let performing=false,nextBubble=0,bubbleIndex=0;
function musicFrame(now){
 if(!performing||mode!=="podium")return;
 if(now>=nextBubble&&!reduced.matches){
  const i=bubbleIndex++%5,[x,z]=stations[i],p=screenPoint([x,1.45+(i%2)*.2,z]);
  if(p.z>0){const b=document.createElement("i");b.className="musicBubble";b.textContent=i%2?"♫":"♪";b.setAttribute("aria-hidden","true");
   b.style.left=p.x+"px";b.style.top=p.y+"px";b.style.setProperty("--drift",(i%2?22:-25)+"px");stage.append(b);b.onanimationend=()=>b.remove()}
  nextBubble=now+240;
 }
 draw();
}

updateSound();
async function loadRoom(){
 const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 await paint();$("progress").value=1;
 try{prepare()}catch(error){console.error(error);program=null}
 loadSketch();refreshSketch();addControls();$("progress").value=2;await paint();
 if(!program){$("boardShortcut").disabled=true;$("pad").hidden=true}
 $("progress").value=3;
 // MODIFICA QUI — tempi di lettura: 9 secondi di attesa e 3,5 secondi per la frase finale.
 setTimeout(()=>{
  if(mode!=="intro")return;
  $("loadingText").textContent="gli strumenti sono pronto";$("enter").disabled=false;
  setTimeout(()=>{if(mode==="intro")showHall()},3500);
 },9000);
 requestAnimationFrame(tick);
}
loadRoom();
