(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,DPR=1;function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const $=id=>document.getElementById(id);const rand=(a,b)=>a+Math.random()*(b-a);const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowLeft','ArrowRight','ArrowUp'].includes(e.code))e.preventDefault()});addEventListener('keyup',e=>keys[e.code]=false);
let started=false,paused=false,last=0,time=0,camera=0,shake=0,lightPulse=0;
const biomes=[{name:'BÓVEDA NEGRA',at:0,sky:'#090d10',fog:'#5d6d73',light:.18},{name:'CAVERNAS DE HONGOS',at:180,sky:'#081013',fog:'#68ad91',light:.28},{name:'HIELARDA',at:420,sky:'#091019',fog:'#86b8c8',light:.32},{name:'COSTILLA DE LAVA',at:700,sky:'#15090a',fog:'#d05c38',light:.42},{name:'EL OJO SIN TIEMPO',at:980,sky:'#11101a',fog:'#9b79c5',light:.38},{name:'VAGIDO ABISMAL',at:1280,sky:'#09070b',fog:'#bc5d68',light:.44}];
function biomeAt(y){let b=biomes[0];for(const x of biomes)if(y>=x.at)b=x;return b}
const player={x:W*.5,y:0,vx:0,vy:0,r:14,hp:100,stamina:100,hunger:100,fac:1,stretch:0,lash:0,inv:0,fall:0,lying:true,stretchDir:{x:1,y:-1},grip:null};
let platforms=[],items=[],enemies=[],motes=[],carcasses=[],camp=[],corruption=[];
function genWorld(){platforms=[];items=[];enemies=[];motes=[];carcasses=[];camp=[];corruption=[];
  const bottom=H+420;
  platforms.push({x:W*.5-145,y:bottom-105,w:290,h:18,type:'stone'});
  platforms.push({x:W*.5-145,y:bottom-105,w:290,h:14,type:'stone'});
  platforms.push({x:W*.5+20,y:bottom-220,w:150,h:14,type:'stone'});
  for(let y=bottom-110;y>-2200;y-=70+rand(20,55)){let w=90+rand(20,150),x=rand(30,W-w-30);platforms.push({x,y,w,h:12,type:y<-1700?'ice':y<-1150?'ember':y<-700?'lava':'stone'});if(Math.random()<.25)items.push({x:x+w*.5,y:y-18,type:Math.random()<.55?'fungus':'water',got:false})}
  for(let y=bottom-240;y>-2100;y-=rand(180,300)){enemies.push({x:rand(80,W-80),y:y,baseY:y,vx:rand(-18,18),hp:45,range:110,type:Math.random()<.55?'wisp':'crawler',hurt:0})}
  for(let i=0;i<45;i++)motes.push({x:Math.random()*W,y:rand(-2200,bottom),s:rand(.15,.7),p:Math.random()*6});
  for(let i=0;i<12;i++)carcasses.push({x:rand(50,W-50),y:rand(-1800,bottom),s:rand(.7,1.4),a:rand(0,6)});
  camp.push({x:W*.5-80,y:bottom-950,w:160});
}
function reset(){genWorld();const bottom=H+420;const spawnY=bottom-119;Object.assign(player,{x:W*.5,y:spawnY,vx:0,vy:0,hp:100,stamina:100,hunger:100,stretch:0,lash:0,inv:0,fall:0,lying:true,stretchDir:{x:1,y:-1},grip:null});camera=bottom-H*.58;time=0;started=true;paused=false;$('gameOver').classList.add('hidden');$('depth').textContent='20.0';$('depth').nextElementSibling.textContent=' km';toast('LA DEIDAD TE DEVUELVE A LA VIDA');}
$('begin').onclick=()=>{$('start').classList.add('hidden');reset();};$('restart').onclick=reset;
function bindTouch(id,code){const el=$(id);el.addEventListener('pointerdown',e=>{e.preventPrevent?0:e.preventDefault();keys[code]=true});el.addEventListener('pointerup',()=>keys[code]=false);el.addEventListener('pointercancel',()=>keys[code]=false)}bindTouch('left','ArrowLeft');bindTouch('right','ArrowRight');bindTouch('jump','Space');bindTouch('stretch','KeyE');bindTouch('lash','KeyQ');bindTouch('interact','KeyF');
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').classList.remove('show'),2200)}
let stretchPressed=false,lashPressed=false,interactPressed=false;
function update(dt){if(!started||paused)return;time+=dt;const prevY=player.y;
  let ax=0;if(keys.ArrowLeft||keys.KeyA){ax-=1;player.fac=-1}if(keys.ArrowRight||keys.KeyD){ax+=1;player.fac=1}
  if(player.lying&&time>1.2){player.lying=false}
  player.vx+=ax*780*dt;player.vx*=Math.pow(.006,dt);player.vy+=980*dt;
  if((keys.Space||keys.ArrowUp)&&player.fall===0&&player.stamina>8&&!player.lying){player.vy=-390;player.stamina-=8;player.fall=1}
  if(!keys.Space&&!keys.ArrowUp&&player.vy<0)player.vy*=.985;
  if(player.stretch>0)player.stretch-=dt;if(player.lash>0)player.lash-=dt;if(player.inv>0)player.inv-=dt;
  if(keys.KeyE){
    stretchPressed=true;
    let dx=0,dy=-1;
    if(keys.ArrowLeft||keys.KeyA)dx=-1;
    if(keys.ArrowRight||keys.KeyD)dx=1;
    if(keys.ArrowDown||keys.KeyS)dy=1;
    if(keys.ArrowUp||keys.KeyW)dy=-1;
    if(dx!==0||dy===-1){const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l}
    player.stretchDir={x:dx,y:dy};player.fac=dx<0?-1:dx>0?1:player.fac;
  }else if(stretchPressed){
    stretchPressed=false;
    if(player.stamina>=12&&!player.lying){
      player.stamina-=12;player.stretch=.28;
      let dx=player.stretchDir.x,dy=player.stretchDir.y;
      player.vx+=dx*260;player.vy+=dy*260;
      for(const p of platforms){const tx=player.x+dx*90,ty=player.y+dy*90;if(tx>p.x&&tx<p.x+p.w&&ty>p.y-8&&ty<p.y+20){player.grip={x:tx,y:p.y-6,t:.55};player.vx*=.35;player.vy*=.35;break}}
    }
  }
  if(player.grip){player.grip.t-=dt;player.vy-=420*dt;if(player.grip.t<=0)player.grip=null}
  if(keys.KeyQ&&!lashPressed&&player.stamina>=12){player.lash=.22;player.stamina-=12;lashPressed=true}if(!keys.KeyQ)lashPressed=false;
  if(keys.KeyF&&!interactPressed){interact(player.x,player.y);interactPressed=true}if(!keys.KeyF)interactPressed=false;
  player.x+=player.vx*dt;player.y+=player.vy*dt;player.x=clamp(player.x,18,W-18);
  if(player.y>prevY){player.fall=1;for(const p of platforms){if(player.x>p.x-12&&player.x<p.x+p.w+12&&prevY+14<=p.y&&player.y+14>=p.y&&player.vy>0){player.y=p.y-14;player.vy=0;player.fall=0;player.lying=false}}}
  if(player.y>H+520){player.y=H+420-15;player.vy=-120;player.vx=0;player.hp=clamp(player.hp-25,1,100);player.inv=2;toast('LA DEIDAD TE SOSTIENE')}
  const biome=biomeAt(player.y);player.hunger-=dt*.65;player.stamina=clamp(player.stamina+(player.fall===0?12:5)*dt,0,100);if(biome.at>=700&&Math.random()<dt*.04)player.hp-=1;
  if(player.hunger<=0)player.hp-=dt*2.2;if(player.hp<=0){player.hp=55;player.stamina=70;player.hunger=clamp(player.hunger,30,100);player.x=W*.5;player.y=H+405;player.vx=0;player.vy=-180;player.inv=3;player.lying=true;shake=14;paused=false;$('gameOver').classList.remove('hidden');setTimeout(()=>$('gameOver').classList.add('hidden'),1800);toast('LA DEIDAD REHÚSA TU MUERTE')}
  for(const i of items){if(!i.got&&Math.hypot(player.x-i.x,player.y-i.y)<28){i.got=true;if(i.type==='fungus'){player.hunger=clamp(player.hunger+24,0,100);toast('Comiste hongos lumínicos · +22 hambre')}else{player.hp=clamp(player.hp+12,0,100);toast('Agua mineral · +12 vida')}}}
  for(const e of enemies){e.hurt=Math.max(0,e.hurt-dt);let dx=player.x-e.x,dist=Math.abs(dx);if(dist<e.range&&Math.abs(player.y-e.y)<80)e.vx+=Math.sign(dx)*e.vx*0.001+Math.sign(dx)*10*dt;e.x+=e.vx*dt;if(Math.abs(e.x-e.baseY)>e.range)e.vx*=-1;if(e.x<20||e.x>W-20)e.vx*=-1;
    if(player.lash>.12&&Math.hypot(player.x+player.fac*38-e.x,player.y-e.y)<42&&e.hurt===0){e.hp-=28;e.hurt=.3;shake=5;if(e.hp<=0)toast('Criatura derrotada · fragmento obtenido')}
    if(e.hp>0&&Math.hypot(player.x-e.x,player.y-e.y)<25&&player.inv===0){player.hp-=e.type==='wisp'?9:14;player.inv=1;player.vx+=(player.x-e.x)*8;player.vy=-210;shake=10}
  }
  for(let i=enemies.length-1;i>=0;i--)if(enemies[i].hp<=0)enemies.splice(i,1);
  const target=Math.max(0,player.y-H*.38);camera+=(target-camera)*Math.min(1,dt*5);shake*=Math.pow(.05,dt);updateHUD(biome);
}
function interact(x,y){for(const c of camp)if(Math.abs(x-c.x-c.w*.5)<130&&Math.abs(y-c.y)<70){player.hp=clamp(player.hp+30,0,100);player.hunger=clamp(player.hunger+25,0,100);toast('Campamento · descansaste y comeraste');return}for(const i of items)if(!i.got&&Math.hypot(x-i.x,y-i.y)<42){i.got=true;toast(i.type==='fungus'?'Hongos guardados':'Agua recogida')}
}
function updateHUD(b){const bottom=H+420;const ascent=Math.max(0,bottom-player.y);const metersRemaining=Math.max(0,20000-Math.round(ascent*.75));$('depth').textContent=(metersRemaining/1000).toFixed(1);$('depth').nextElementSibling.textContent=' km';$('hpBar').style.width=clamp(player.hp,0,100)+'%';$('stamBar').style.width=clamp(player.stamina,0,100)+'%';$('hungerBar').style.width=clamp(player.hunger,0,100)+'%';$('hpTxt').textContent=Math.ceil(player.hp);$('stamTxt').textContent=Math.ceil(player.stamina);$('hungerTxt').textContent=Math.ceil(player.hunger);$('biomeName').textContent=b.name;if(ascent<220){$('missionName').textContent='El despertar';$('objective').textContent='Recóbrate y busca una salida'}else if(ascent<850){$('missionName').textContent='El peso de la luz';$('objective').textContent='Encuentra el nido de hongos'}else if(ascent<1600){$('missionName').textContent='El pacto silencioso';$('objective').textContent='Escala hacia la voz divina'}else{$('missionName').textContent='Más allá del último eco';$('objective').textContent='Asciende fuera del abismo'}
  let near=false;for(const c of camp)if(Math.abs(player.x-c.x-c.w*.5)<130&&Math.abs(player.y-c.y)<70)near=true;if(near)$('prompt').textContent='[ F ] DESCANSAR EN EL CAMPAMENTO';else $('prompt').textContent='';}
function die(reason){paused=true;$('deathReason').textContent=reason;$('gameOver').classList.remove('hidden')}
function draw(){ctx.clearRect(0,0,W,H);const b=biomeAt(player.y);ctx.fillStyle=b.sky;ctx.fillRect(0,0,W,H);
  // distant shafts and abyss texture
  const grad=ctx.createRadialGradient(W*.5,H*.38,20,W*.5,H*.38,Math.max(W,H)*.75);grad.addColorStop(0,b.fog+'45');grad.addColorStop(.5,'rgba(10,12,13,.15)');grad.addColorStop(1,'rgba(2,3,5,.92)');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate((Math.random-.5)*shake,(Math.random-.5)*shake-camera); 
  // carcasses
  for(const c of carcasses){ctx.save();ctx.translate(c.x,c.y);ctx.globalAlpha=.25;ctx.fillStyle='#77705f';ctx.beginPath();ctx.ellipse(0,0,24*c.s,7*c.s,-.2,0,7);ctx.fill();ctx.globalAlpha=.14;ctx.strokeStyle='#c8b899';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-20*c.s,0);ctx.lineTo(-34*c.s,-10*c.s);ctx.moveTo(20*c.s,0);ctx.lineTo(34*c.s,10*c.s);ctx.stroke();ctx.restore()}
  // platforms
  for(const p of platforms){ctx.fillStyle=p.type==='lava'?'#4a2018':p.type==='ember'?'#38231f':p.type==='ice'?'#26363b':'#202729';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle=p.type==='lava'?'#c95c38':p.type==='ember'?'#76503a':p.type==='ice'?'#6f9197':'#3a4140';ctx.fillRect(p.x,p.y,p.w,2);ctx.globalAlpha=.12;ctx.fillRect(p.x,p.y+p.h,p.w,35);ctx.globalAlpha=1}
  // camp
  for(const c of camp){ctx.fillStyle='#4b4030';ctx.beginPath();ctx.moveTo(c.x+c.w*.5,c.y-55);ctx.lineTo(c.x,c.y);ctx.lineTo(c.x+c.w,c.y);ctx.closePath();ctx.fill();ctx.fillStyle='#b47a43';ctx.fillRect(c.x+c.w*.5-3,c.y-5,6,5);ctx.strokeStyle='#8c6947';ctx.beginPath();ctx.moveTo(c.x+c.w*.5,c.y-55);ctx.lineTo(c.x+c.w*.5,c.y);ctx.stroke()}
  // items
  for(const i of items){if(i.got)continue;if(i.type==='fungus'){ctx.fillStyle='#75d8aa';ctx.shadowColor='#75d8aa';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(i.x,i.y,5,Math.PI,0);ctx.fill();ctx.shadowBlur=0}else{ctx.strokeStyle='#78b8c3';ctx.strokeRect(i.x-4,i.y-7,8,14)}}
  // enemies
  for(const e of enemies){ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=e.hurt>.2?.5:1;if(e.type==='wisp'){ctx.fillStyle='#9e86bd';ctx.shadowColor='#9e86bd';ctx.shadowBlur=16;ctx.beginPath();ctx.arc(0,-5,10,0,7);ctx.fill();ctx.strokeStyle='#9e86bd';ctx.beginPath();ctx.moveTo(0,5);ctx.quadraticCurveTo(-8,18,3,25);ctx.stroke()}else{ctx.fillStyle='#17191a';ctx.beginPath();ctx.ellipse(0,0,16,9,0,0,7);ctx.fill();ctx.fillStyle='#c0a36a';ctx.fillRect(-4,-12,2,6);ctx.fillRect(4,-12,2,6)}ctx.restore()}
  // motes
  for(const m of motes){let y=m.y-camera*.18;if(y<-20)y+=1500;ctx.globalAlpha=.12+m.s*.18;ctx.fillStyle=b.fog;ctx.beginPath();ctx.arc((m.x+Math.sin(time+m.p)*14)%W,y,1+m.s*1.5,0,7);ctx.fill()}ctx.globalAlpha=1;
  // Nix — gato cartón-animado de silueta clara
  ctx.save();ctx.translate(player.x,player.y);ctx.scale(player.fac,1);
  if(started&&player.lying){ctx.save();ctx.translate(-1,14);ctx.rotate(.08);ctx.fillStyle='rgba(155,54,43,.78)';ctx.beginPath();ctx.ellipse(-8,0,25,5,.12,0,7);ctx.fill();ctx.fillStyle='rgba(205,82,58,.68)';ctx.beginPath();ctx.arc(-18,1,4,0,7);ctx.fill();ctx.restore();ctx.rotate(Math.PI*.46);}
  if(player.inv>0&&Math.floor(time*12)%2)ctx.globalAlpha=.35;
  const breathe=Math.sin(time*3)*1.2;
  // cola flexible
  ctx.strokeStyle='#d8d1bd';ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(-10,5);ctx.quadraticCurveTo(-29,10,-26+Math.sin(time*2)*4,-7);ctx.quadraticCurveTo(-24,-20,-13,-15);ctx.stroke();
  // patas traseras y delanteras
  ctx.strokeStyle='#aaa493';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(-7,7);ctx.lineTo(-9,15+Math.sin(time*5)*2);ctx.moveTo(7,7);ctx.lineTo(10,15-Math.sin(time*5)*2);ctx.stroke();
  ctx.fillStyle='#8f8a7d';ctx.beginPath();ctx.ellipse(-10,16,5,2,0,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(10,16,5,2,0,0,7);ctx.fill();
  // cuerpo
  ctx.shadowColor='rgba(224,215,190,.18)';ctx.shadowBlur=9;ctx.fillStyle='#c9c2ad';
  ctx.beginPath();ctx.ellipse(0,0+breathe,15,11,0,0,7);ctx.fill();ctx.shadowBlur=0;
  // rayas del cuerpo
  ctx.strokeStyle='#777467';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-8,-8);ctx.lineTo(-5,-2);ctx.moveTo(-1,-10);ctx.lineTo(1,-3);ctx.moveTo(7,-8);ctx.lineTo(5,-2);ctx.stroke();
  // cabeza redonda y orejas
  ctx.fillStyle='#d9d2be';ctx.beginPath();ctx.arc(13,-8,11,0,7);ctx.fill();
  ctx.fillStyle='#d9d2be';ctx.beginPath();ctx.moveTo(6,-15);ctx.lineTo(8,-26);ctx.lineTo(15,-18);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(15,-18);ctx.lineTo(23,-24);ctx.lineTo(23,-12);ctx.closePath();ctx.fill();
  ctx.fillStyle='#a77f79';ctx.beginPath();ctx.moveTo(9,-16);ctx.lineTo(10,-21);ctx.lineTo(14,-17);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(18,-17);ctx.lineTo(21,-20);ctx.lineTo(20,-14);ctx.closePath();ctx.fill();
  // cara
  ctx.fillStyle='#202426';ctx.beginPath();ctx.arc(17,-9,2.2,0,7);ctx.fill();ctx.fillStyle='#b9c8a5';ctx.beginPath();ctx.arc(17.5,-9.5,1.1,0,7);ctx.fill();
  ctx.fillStyle='#56524a';ctx.beginPath();ctx.ellipse(23,-5,2.4,1.7,0,0,7);ctx.fill();
  ctx.strokeStyle='#777364';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(24,-5);ctx.quadraticCurveTo(28,-3,31,-5);ctx.moveTo(24,-3);ctx.quadraticCurveTo(28,-1,31,1);ctx.stroke();
  if(player.stretch>.1){ctx.strokeStyle='#d8d1bd';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(24,-5);ctx.quadraticCurveTo(48,-15,68,-5);ctx.stroke();ctx.fillStyle='#d8d1bd';ctx.beginPath();ctx.arc(69,-5,6,0,7);ctx.fill()}
  if(player.lash>.08){ctx.strokeStyle='#e0d6b2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(player.fac*35,-20,player.fac*52,10);ctx.stroke()}ctx.restore();ctx.restore();
  // darkness vignette
  const vig=ctx.createRadialGradient(W*.5,H*.45,Math.min(W,H)*.12,W*.5,H*.45,Math.max(W,H)*.68);vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(.72,'rgba(0,0,0,.12)');vig.addColorStop(1,'rgba(0,0,0,.92)');ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);
}
function loop(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
