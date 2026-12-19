const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const killsEl = document.getElementById("kills");
const healthEl = document.getElementById("health");
const overlay = document.getElementById("overlay");
const overlayTitle = overlay.querySelector("h2");
const overlayText = overlay.querySelector("p");
const startBtn = document.getElementById("startBtn");

const W=800,H=600, TARGET=10;
let player, bullets, enemies, score, level, kills, spawnCounter, shootCooldown;
let state="ready", keys={}, lastTime=0, stars=[];

function resetPlayer(){ player={x:W/2-21,y:H-90,w:42,h:42,health:5,speed:5}; }
function initGame(){resetPlayer();bullets=[];enemies=[];score=0;level=1;kills=0;spawnCounter=0;shootCooldown=0;state="playing";overlay.classList.add("hidden");updateHud();}
function updateHud(){scoreEl.textContent=score;levelEl.textContent=level;killsEl.textContent=`${kills} / ${TARGET}`;healthEl.textContent=Array.from({length:5},(_,i)=>i<player.health?"♥":"♡").join(" ");}
function showOverlay(title,message,button){overlayTitle.textContent=title;overlayText.textContent=message;startBtn.textContent=button;overlay.classList.remove("hidden");}
function nextLevel(){level++;kills=0;spawnCounter=0;shootCooldown=0;bullets=[];enemies=[];resetPlayer();state="playing";overlay.classList.add("hidden");updateHud();}
function gameOver(){state="over";showOverlay("GAME OVER",`Final score: ${score}. Press the button to restart from Level 1.`,"PLAY AGAIN");}
function rectHit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function spawnEnemy(){const speed=Math.min(2+Math.floor(level/2),7);enemies.push({x:Math.random()*(W-34),y:-40,size:34,speed});}
function update(dt){
 const step=dt/16.67;
 if(keys.ArrowLeft||keys.a||keys.A)player.x-=player.speed*step;
 if(keys.ArrowRight||keys.d||keys.D)player.x+=player.speed*step;
 if(keys.ArrowUp||keys.w||keys.W)player.y-=player.speed*step;
 if(keys.ArrowDown||keys.s||keys.S)player.y+=player.speed*step;
 player.x=Math.max(0,Math.min(W-player.w,player.x));player.y=Math.max(65,Math.min(H-player.h,player.y));
 if(shootCooldown>0)shootCooldown-=step;
 if((keys[" "]||keys.Space)&&shootCooldown<=0){bullets.push({x:player.x+player.w/2-3,y:player.y-12,w:6,h:16});shootCooldown=14;}
 spawnCounter+=step;const delay=Math.max(22,75-level*7);
 if(spawnCounter>=delay){spawnCounter=0;spawnEnemy();}
 bullets.forEach(b=>b.y-=9*step);enemies.forEach(e=>e.y+=e.speed*step);
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];if(b.y < -20){bullets.splice(i,1);continue;}
  let hit=false;for(let j=enemies.length-1;j>=0;j--){const e=enemies[j];if(rectHit(b,{x:e.x+2,y:e.y+2,w:e.size-4,h:e.size-4})){enemies.splice(j,1);bullets.splice(i,1);score+=10;kills++;hit=true;break;}}
  if(kills>=TARGET){state="level";bullets=[];enemies=[];showOverlay(`LEVEL ${level} COMPLETED!`,"Your health will be restored to 5 hearts on the next level.",`START LEVEL ${level+1}`);break;}
 }
 if(state!=="playing")return;
 for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.y>H||rectHit({x:e.x+2,y:e.y+2,w:e.size-4,h:e.size-4},{x:player.x+5,y:player.y+5,w:player.w-10,h:player.h-10})){enemies.splice(i,1);player.health--;if(player.health<=0){gameOver();break;}}}
 updateHud();
}
function draw(){
 ctx.fillStyle="#05081c";ctx.fillRect(0,0,W,H);
 const t=performance.now()/80;for(let i=0;i<75;i++){let x=(i*137)%W,y=(i*83+t)%H;ctx.fillStyle=i%5===0?"#8edcff":"#dceaff";ctx.fillRect(x,y,2,2);}
 // Player ship
 ctx.fillStyle="#32beff";ctx.beginPath();ctx.moveTo(player.x+21,player.y);ctx.lineTo(player.x,player.y+42);ctx.lineTo(player.x+42,player.y+34);ctx.closePath();ctx.fill();
 ctx.fillStyle="#fff";ctx.beginPath();ctx.ellipse(player.x+21,player.y+21,5,8,0,0,Math.PI*2);ctx.fill();
 bullets.forEach(b=>{ctx.fillStyle="#ffeb50";ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,4);ctx.fill();});
 enemies.forEach(e=>{ctx.fillStyle="#ff4b5f";ctx.beginPath();ctx.arc(e.x+17,e.y+17,17,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(e.x+11,e.y+14,3,0,Math.PI*2);ctx.arc(e.x+24,e.y+14,3,0,Math.PI*2);ctx.fill();ctx.fillStyle="#101522";ctx.fillRect(e.x+11,e.y+14,2,2);ctx.fillRect(e.x+24,e.y+14,2,2);});
}
function loop(now){const dt=Math.min(now-lastTime||16,40);lastTime=now;if(state==="playing")update(dt);draw();requestAnimationFrame(loop);}
startBtn.addEventListener("click",()=>{if(state==="level")nextLevel();else initGame();canvas.focus();});
window.addEventListener("keydown",e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();keys[e.key]=true;if(e.key.toLowerCase()==="p"&&state==="playing"){state="paused";showOverlay("PAUSED","Press the button to resume your mission.","RESUME");}else if(state==="paused"&&e.key==="Enter"){state="playing";overlay.classList.add("hidden");}else if(e.key==="Enter"&&state==="level")nextLevel();else if(e.key==="Enter"&&state==="over")initGame();});
window.addEventListener("keyup",e=>{keys[e.key]=false;});
resetPlayer();stars=[];updateHud();requestAnimationFrame(loop);
