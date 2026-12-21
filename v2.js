'use strict';
/* V2：同意後觀看影片（只能播放／暫停，不能快轉、倒轉、重播），看完才開放問卷 */
const V2_FORM=document.body.dataset.formUrl;
const GROUP='V2';
const el=id=>document.getElementById(id);
const player=el('player');
const playBtn=el('play-toggle');
const STORE_KEY='anchor-study-'+GROUP;

/* 研究者測試用：網址加上 ?reset=lab2026 可清除這台瀏覽器的觀看紀錄 */
if(new URLSearchParams(location.search).get('reset')==='lab2026'){try{localStorage.removeItem(STORE_KEY);}catch(e){}location.replace(location.pathname);}

function loadState(){try{return JSON.parse(localStorage.getItem(STORE_KEY))||{};}catch(e){return {};}}
function saveState(){try{localStorage.setItem(STORE_KEY,JSON.stringify({pos:maxTime,watched:watched}));}catch(e){}}

const saved=loadState();
let consented=false;
let watched=saved.watched===true;
let maxTime=watched?0:(Number(saved.pos)||0);   /* 目前看到的最遠位置 */

function fmt(s){s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function render(){const d=player.duration||0;const t=Math.min(player.currentTime,d);el('video-fill').style.width=d?(t/d*100)+'%':'0%';el('video-time').textContent=d?'剩餘 '+fmt(d-t):'--:--';}
function setPlayLabel(){playBtn.textContent=player.paused?(maxTime>0.3?'▶ 繼續播放':'▶ 開始播放'):'⏸ 暫停';}

/* 看完後：移除影片，只留問卷按鈕，無法再播放 */
function retireVideo(){player.pause();player.removeAttribute('src');player.removeAttribute('poster');player.load();el('video-player-wrap').hidden=true;el('video-done').hidden=false;el('to-form').disabled=false;el('to-form').textContent='開始填寫 V2 問卷';el('video-status').textContent='影片已播放完畢，請按下方按鈕填寫問卷。';}

function resetParticipation(){consented=false;if(!watched)saveState();player.pause();player.removeAttribute('src');player.removeAttribute('poster');player.load();playBtn.disabled=true;el('google-form').removeAttribute('src');el('form-external').removeAttribute('href');el('video-content').hidden=true;el('form-content').hidden=true;el('video-locked').hidden=false;el('form-locked').hidden=false;el('to-form').disabled=true;el('to-form').textContent='觀看完畢後填寫問卷';el('step-video').removeAttribute('aria-current');el('step-form').removeAttribute('aria-current');}

el('agree').checked=false;
el('agree').addEventListener('change',()=>{el('start').disabled=!el('agree').checked;if(!el('agree').checked){resetParticipation();el('consent-status').textContent='已取消同意，影片與問卷已關閉。';}});
el('start').addEventListener('click',()=>{
  if(!el('agree').checked)return;
  consented=true;el('exit-message').hidden=true;el('video-locked').hidden=true;el('video-content').hidden=false;
  if(watched){retireVideo();}
  else{
    el('video-player-wrap').hidden=false;el('video-done').hidden=true;
    if(!player.hasAttribute('src')){playBtn.disabled=true;playBtn.textContent='載入中…';player.preload='auto';player.src='video/V2.mp4';player.poster='video/V2.jpg';player.load();}
    el('video-status').textContent=maxTime>0.3?'請按「繼續播放」，從上次的位置接著觀看 V2 影片。':'請按播放，觀看 V2 影片。';
  }
  el('consent-status').textContent='已同意參與，請往下觀看 V2 影片。';
  el('step-video').setAttribute('aria-current','step');el('watch').scrollIntoView({block:'start'});
});
el('decline').addEventListener('click',()=>{el('agree').checked=false;el('start').disabled=true;resetParticipation();el('exit-message').hidden=false;el('consent-status').textContent='已結束參與。';});
el('reconsider').addEventListener('click',()=>{el('exit-message').hidden=true;el('consent-status').textContent='';el('ethics').scrollIntoView({block:'start'});});

/* ---- 播放控制 ---- */
playBtn.addEventListener('click',()=>{if(!consented||watched)return;if(player.paused){const p=player.play();if(p&&p.catch)p.catch(()=>{});}else{player.pause();}});
player.addEventListener('loadedmetadata',()=>{if(maxTime>0&&maxTime<player.duration-0.5){player.currentTime=maxTime;}else if(maxTime>=player.duration-0.5){maxTime=0;}render();});
player.addEventListener('canplay',()=>{if(consented&&!watched){playBtn.disabled=false;setPlayLabel();}});
player.addEventListener('play',()=>{setPlayLabel();el('video-status').textContent='影片播放中，可隨時按「暫停」休息。';});
player.addEventListener('pause',()=>{setPlayLabel();if(!watched){saveState();if(consented&&player.hasAttribute('src'))el('video-status').textContent='已暫停，按「繼續播放」接著觀看。';}});

function lockExtras(){if(player.controls)player.controls=false;if(player.loop)player.loop=false;if(player.playbackRate!==1)player.playbackRate=1;if(player.defaultPlaybackRate!==1)player.defaultPlaybackRate=1;}
player.addEventListener('timeupdate',()=>{
  lockExtras();
  const t=player.currentTime;
  if(!player.seeking&&t>maxTime&&t-maxTime<3)maxTime=t;
  if(t-maxTime>3&&!watched)player.currentTime=maxTime;   /* 被跳到前面就拉回 */
  render();
  if(!watched&&Math.floor(t)%2===0)saveState();
});
/* 任何跳轉（往前或往後）都拉回目前看到的最遠位置 */
player.addEventListener('seeking',()=>{if(watched)return;if(Math.abs(player.currentTime-maxTime)>0.5)player.currentTime=maxTime;});
player.addEventListener('ratechange',lockExtras);
player.addEventListener('ended',()=>{
  if(!consented)return;
  if(player.duration-maxTime>2){player.currentTime=maxTime;return;}   /* 不是一路看到結尾 */
  watched=true;saveState();retireVideo();
});
player.addEventListener('error',()=>{if(consented&&player.hasAttribute('src'))el('video-status').textContent='影片暫時無法播放，請檢查網路或重新整理頁面；仍有問題請聯絡研究團隊。';});
player.addEventListener('contextmenu',e=>e.preventDefault());
player.addEventListener('enterpictureinpicture',()=>{if(document.exitPictureInPicture)document.exitPictureInPicture().catch(()=>{});});
if('disablePictureInPicture' in player)player.disablePictureInPicture=true;
window.addEventListener('pagehide',()=>{if(!watched)saveState();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});

el('to-form').addEventListener('click',()=>{if(!consented||!watched)return;el('video-content').hidden=false;el('form-locked').hidden=true;el('form-content').hidden=false;el('form-external').href=V2_FORM;const previewMode=new URL(V2_FORM).pathname.endsWith('/preview');el('google-form').hidden=previewMode;if(!previewMode&&!el('google-form').hasAttribute('src'))el('google-form').src=V2_FORM+'?embedded=true';el('step-video').removeAttribute('aria-current');el('step-form').setAttribute('aria-current','step');el('questionnaire').scrollIntoView({block:'start'});});
