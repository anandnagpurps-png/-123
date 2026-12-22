const KEY='atlas-progress-v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function initAtlasPlus(){
 const panel=document.getElementById('atlas-progress-panel'),mapStatus=document.getElementById('map-status');
 if(!panel)return;
 const state=read();state.visited=Array.isArray(state.visited)?state.visited:[];state.quizWins=Number(state.quizWins)||0;state.best=Number(state.best)||0;save(state);
 const render=()=>{const visited=Math.min(15,state.visited.length),pct=Math.round(visited/15*100);const badges=[['🌱','Первое знакомство',visited>=1],['🍃','Исследователь',visited>=5],['🌳','Знаток экотропы',visited>=15],['🧠','Первая викторина',state.quizWins>=1],['🏅','Отличный результат',state.best>=80]];panel.innerHTML='<div class="atlas-progress-head"><div><span class="atlas-kicker">ТВОИ ОТКРЫТИЯ</span><h2>Прогресс исследователя</h2><p>Изучай растения и собирай достижения.</p></div><strong>'+pct+'%</strong></div><div class="atlas-progress-track"><span style="width:'+pct+'%"></span></div><div class="atlas-progress-meta"><span>'+visited+' из 15 растений изучено</span><span>Викторин завершено: '+state.quizWins+'</span></div><div class="atlas-achievements">'+badges.map(b=>'<div class="atlas-achievement '+(b[2]?'unlocked':'')+'"><span>'+b[0]+'</span><b>'+esc(b[1])+'</b><small>'+(b[2]?'Получено':'Ещё впереди')+'</small></div>').join('')+'</div>';};
 render();
 document.addEventListener('click',e=>{const card=e.target.closest('.plant-card');if(card){const id=card.id.replace('plant-card-','');if(id&&!state.visited.includes(id)){state.visited.push(id);save(state);render();}}});
 const quizRoot=document.getElementById('quiz-container');
 if(quizRoot)new MutationObserver(()=>{const result=quizRoot.querySelector('.results');if(result&&!result.dataset.progressSaved){result.dataset.progressSaved='1';const m=result.textContent.match(/(\d+)\s*%/);state.quizWins++;state.best=Math.max(state.best,m?Number(m[1]):0);save(state);render();}}).observe(quizRoot,{childList:true,subtree:true});
 document.getElementById('map-fit-btn')?.addEventListener('click',()=>{if(window.atlasMap){window.atlasMap.setView([50.5640,36.5485],18);if(mapStatus)mapStatus.textContent='Показан весь маршрут';}});
 document.getElementById('map-locate-btn')?.addEventListener('click',()=>{if(!navigator.geolocation){if(mapStatus)mapStatus.textContent='Геолокация недоступна';return;}if(mapStatus)mapStatus.textContent='Определяем местоположение…';navigator.geolocation.getCurrentPosition(pos=>{if(window.atlasMap)window.atlasMap.setView([pos.coords.latitude,pos.coords.longitude],19);if(mapStatus)mapStatus.textContent='Местоположение показано на карте';},()=>{if(mapStatus)mapStatus.textContent='Не удалось определить местоположение. Проверь разрешение геолокации.';},{enableHighAccuracy:true,timeout:10000});});
 const updateOnline=()=>{if(mapStatus)mapStatus.textContent=navigator.onLine?'Онлайн · просмотренные участки карты сохраняются':'Офлайн · доступны сохранённые данные и просмотренные участки карты';};
 window.addEventListener('online',updateOnline);window.addEventListener('offline',updateOnline);updateOnline();
 if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
