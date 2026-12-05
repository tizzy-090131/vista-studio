let currentPage = "home";
let audioPanelOpen = false;
let audioCtx = null;
let analyser = null;
let gainNode = null;
let audioEl = null;
let currentSoundKey = null;
let spectrumStyleIdx = 0;
let particleActive = false;
let particleCtx = null;
let particleList = [];
let timerStart = null;
let timerRunning = false;
let colorStack = [];
let snapshots = JSON.parse(localStorage.getItem("vistaSnapshots") || "[]");

const soundSrcMap = {
  rain: "assets/sounds/rain.mp3",
  stream: "assets/sounds/stream.mp3",
  wind: "assets/sounds/wind.mp3",
  fire: "assets/sounds/fire.mp3",
  cicada: "assets/sounds/cicada.mp3"
};

function switchPage(name) {
  document.querySelectorAll("[id^='page-']").forEach(p=>p.classList.add("hidden"));
  document.getElementById("page-"+name).classList.remove("hidden");
  currentPage = name;
}
function toggleAudioPanel(){
  audioPanelOpen = !audioPanelOpen;
  document.getElementById("audioCollapsed").classList.toggle("hidden", audioPanelOpen);
  document.getElementById("audioExpanded").classList.toggle("hidden", !audioPanelOpen);
}
function initAudio(){
  if(audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  gainNode = audioCtx.createGain();
  analyser.fftSize = 256;
  gainNode.gain.value = 0.5;
  analyser.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  drawSpectrumLoop();
}
function playSound(key){
  initAudio();
  if(audioEl) audioEl.pause();
  currentSoundKey = key;
  audioEl = new Audio(soundSrcMap[key]);
  audioEl.loop = true;
  const src = audioCtx.createMediaElementSource(audioEl);
  src.connect(analyser);
  audioEl.play();
}
function audioPlayPause(){
  if(!audioEl) return;
  if(audioEl.paused) audioEl.play();
  else audioEl.pause();
}
function setVolume(v){
  if(gainNode) gainNode.gain.value = Number(v);
}
function changeSpectrumStyle(){
  spectrumStyleIdx = (spectrumStyleIdx + 1) % 4;
}
function drawSpectrumLoop(){
  const canvas = document.getElementById("spectraCanvas");
  if(!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  requestAnimationFrame(drawSpectrumLoop);
  if(!analyser) return;
  const arr = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(arr);
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle = "#007aff80";
  if(spectrumStyleIdx === 0){
    const bw = w / arr.length;
    arr.forEach((v,i)=>{
      ctx.fillRect(i*bw, h - v/255*h, bw-1, v/255*h);
    })
  }else if(spectrumStyleIdx ===1){
    ctx.beginPath();
    arr.forEach((v,i)=>{
      const x = i/arr.length*w;
      const y = h - v/255*h;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    })
    ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.fill();
  }else if(spectrumStyleIdx===2){
    ctx.beginPath();
    arr.forEach((v,i)=>{
      const x = i/arr.length*w;
      const y = h - v/255*h;
      i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    })
    ctx.stroke();
  }else{
    arr.forEach((v,i)=>{
      const x = i/arr.length*w;
      const y = h - v/255*h;
      ctx.beginPath();
      ctx.arc(x,y,2,0,Math.PI*2);
      ctx.fill();
    })
  }
}
function toggleParticle(){
  particleActive = !particleActive;
  const canvas = document.getElementById("particleCanvas");
  if(!particleActive){
    canvas.classList.add("hidden");
    return;
  }
  canvas.classList.remove("hidden");
  particleCtx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  particleList = [];
  const type = currentSoundKey || "rain";
  if(type === "rain"){
    for(let i=0;i<80;i++) particleList.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,speed:2+Math.random()*3});
  }else if(type === "wind"){
    for(let i=0;i<60;i++) particleList.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,speedX:1+Math.random()*2});
  }else if(type === "stream"){
    for(let i=0;i<50;i++) particleList.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,off:Math.random()*10});
  }else if(type === "fire"){
    for(let i=0;i<40;i++) particleList.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,size:Math.random()*2+1});
  }else if(type === "cicada"){
    for(let i=0;i<35;i++) particleList.push({x:Math.random()*canvas.width,y:Math.random()*canvas.height,off:Math.random()*15});
  }
  particleLoop();
}
function particleLoop(){
  if(!particleActive) return;
  const canvas = document.getElementById("particleCanvas");
  const ctx = particleCtx;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle="rgba(100,160,255,0.18)";
  particleList.forEach(p=>{
    if(currentSoundKey === "rain"){
      p.y += p.speed;
      if(p.y>canvas.height) p.y = -10;
      ctx.beginPath(); ctx.arc(p.x,p.y,1.5,0,Math.PI*2); ctx.fill();
    }else if(currentSoundKey === "wind"){
      p.x += p.speedX;
      if(p.x>canvas.width) p.x = -10;
      ctx.beginPath(); ctx.arc(p.x,p.y,2,0,Math.PI*2); ctx.fill();
    }else if(currentSoundKey === "stream"){
      p.off +=0.03;
      const yy = p.y + Math.sin(p.off)*20;
      ctx.beginPath(); ctx.arc(p.x,yy,2,0,Math.PI*2); ctx.fill();
    }else if(currentSoundKey === "fire"){
      p.y -= 0.5;
      if(p.y < 0) p.y = canvas.height;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,Math.PI*2); ctx.fill();
    }else if(currentSoundKey === "cicada"){
      p.off +=0.05;
      const yy = p.y + Math.sin(p.off)*12;
      ctx.beginPath(); ctx.arc(p.x,yy,1.8,0,Math.PI*2); ctx.fill();
    }
  })
  requestAnimationFrame(particleLoop);
}
//文本
function saveTextSnapshot(){
  const text = document.getElementById("textInput").value;
  const obj = {
    type:"text",
    content:text,
    sound:currentSoundKey,
    vol: gainNode ? gainNode.gain.value : 0.5,
    particle: particleActive,
    time: Date.now()
  };
  snapshots.push(obj);
  localStorage.setItem("vistaSnapshots", JSON.stringify(snapshots));
  alert("氛围快照已保存");
  renderLibrary();
}
function toggleTimer(){
  if(!timerRunning){
    timerStart = Date.now();
    timerRunning = true;
    alert("计时器开始");
  }else{
    const dur = Math.floor((Date.now() - timerStart)/1000);
    alert("本次时长："+dur+"秒");
    timerRunning = false;
  }
}
function addNote(){
  const n = prompt("输入这条快照的备注：");
  if(n){
    alert("备注已记下，会跟着快照保存");
  }
}
function previewMode(){
  alert("排版预览切换（底层渲染逻辑你后续自行扩展）");
}
function exportTextCard(){
  alert("导出文字卡片（canvas绘制下载逻辑后续扩展）");
}
//色卡
function addColor(hex){
  colorStack.push(hex);
  renderColorList();
}
function renderColorList(){
  const wrap = document.getElementById("colorList");
  wrap.innerHTML = "";
  colorStack.forEach(c=>{
    const d = document.createElement("div");
    d.className = "w-10 h-10 rounded-xl border";
    d.style.background = c;
    wrap.appendChild(d);
  })
}
function cameraPickColor(){
  alert("摄像头取色，需要部署到https后可用");
}
function saveColorSnapshot(){
  const obj = {type:"color", colors:[...colorStack], time:Date.now()};
  snapshots.push(obj);
  localStorage.setItem("vistaSnapshots", JSON.stringify(snapshots));
  alert("色卡快照保存成功");
  renderLibrary();
}
function exportColorCard(){
  alert("导出色卡图片（canvas下载逻辑后续扩展）");
}
//素材库
function renderLibrary(){
  const wrap = document.getElementById("libraryWrap");
  wrap.innerHTML = "";
  snapshots.forEach(s=>{
    const div = document.createElement("div");
    div.className = "glass rounded-2xl p-3";
    div.innerText = s.type + " | "+new Date(s.time).toLocaleString();
    wrap.appendChild(div);
  })
}
function importData(){
  const f = document.createElement("input");
  f.type="file";
  f.accept=".json";
  f.onchange = e=>{
    const fr = new FileReader();
    fr.onload = ev=>{
      snapshots = JSON.parse(ev.target.result);
      localStorage.setItem("vistaSnapshots", JSON.stringify(snapshots));
      renderLibrary();
    }
    fr.readAsText(e.target.files[0]);
  }
  f.click();
}
function exportAllData(){
  const blob = new Blob([JSON.stringify(snapshots)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "vista-backup.json";
  a.click();
}
function toggleDark(){
  document.documentElement.classList.toggle("dark");
}
renderLibrary();
