import { recordPlantVisit, recordDailyTask, localDay } from './points.js';

const STORAGE = {
  favorites: 'atlas-favorites-v1',
  journal: 'atlas-field-journal-v1',
  profiles: 'atlas-profiles-v1',
  activeProfile: 'atlas-active-profile-v1',
  progress: 'atlas-progress-v1',
  profile: 'atlas-researcher-profile-v1',
  history: 'atlas-quiz-history-v1'
};
const read = (key, fallback) => { try { const v=JSON.parse(localStorage.getItem(key)||'null'); return v ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => localDay();
const plantText = p => [p.name,p.category,p.short,p.details,p.habitat,p.ecological_role,p.edible,p.danger].join(' ').toLowerCase();

export async function initAtlasFeatures() {
  const view = document.getElementById('view-encyclopedia');
  if (!view) return;
  const container = document.getElementById('encyclopedia-grid');
  const search = document.getElementById('encyclopedia-search');
  const category = document.getElementById('encyclopedia-category');
  const favoritesOnly = document.getElementById('encyclopedia-favorites');
  const compareOutput = document.getElementById('plant-compare-output');
  const detail = document.getElementById('plant-detail-dialog');
  const photoInput = document.getElementById('plant-photo-input');
  const photoPreview = document.getElementById('plant-photo-preview');
  const photoKeywords = document.getElementById('plant-photo-keywords');
  const photoCategory = document.getElementById('plant-photo-category');
  const photoResults = document.getElementById('plant-photo-results');
  let plants = {};
  try {
    const response = await fetch('data/plants.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    plants = await response.json();
  } catch (error) {
    container.textContent = 'Не удалось загрузить энциклопедию. Проверь файл data/plants.json.';
    console.error(error);
    return;
  }
  const entries = Object.values(plants).filter(p => p && p.id && p.name);
  let favorites = read(STORAGE.favorites, []);
  let compared = [];
  const categories = [...new Set(entries.map(p => p.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
  category.innerHTML = '<option value="">Все группы</option>' + categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('');
  photoCategory.innerHTML = '<option value="">Любая группа</option>' + categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join('');

  const markVisited = id => {
    const progress = read(STORAGE.progress, {visited:[],quizWins:0,best:0});
    progress.visited = Array.isArray(progress.visited) ? progress.visited : [];
    if (!progress.visited.includes(id)) {
      progress.visited.push(id);
      write(STORAGE.progress, progress);
    }
    recordPlantVisit(id);
    const journal = read(STORAGE.journal, {dailyDate:'',dailyDone:false,streak:0,lastVisit:''});
    if (journal.dailyDate === today() && journal.dailyPlant === id && !journal.dailyDone) {
      journal.dailyDone = true;
      journal.streak = journal.lastVisit === localDay(new Date(Date.now()-86400000)) ? (journal.streak||0)+1 : 1;
      journal.lastVisit = today();
      write(STORAGE.journal, journal);
      recordDailyTask(today(), id);
      renderDaily();
    }
  };

  function renderCards() {
    const q = search.value.trim().toLowerCase();
    const group = category.value;
    const favOnly = favoritesOnly.checked;
    const filtered = entries.filter(p => (!group || p.category === group) && (!favOnly || favorites.includes(p.id)) && (!q || plantText(p).includes(q)));
    container.innerHTML = filtered.length ? filtered.map(p => {
      const isFav = favorites.includes(p.id);
      const isCompared = compared.includes(p.id);
      return '<article class="encyclopedia-card" data-plant="'+esc(p.id)+'"><img src="'+esc(p.image||'')+'" alt="'+esc(p.name)+'" loading="lazy" onerror="this.hidden=true"><div class="encyclopedia-card-body"><span class="encyclopedia-tag">'+esc(p.category||'Растение')+'</span><h3>'+esc(p.name)+'</h3><p>'+esc(p.short||p.details||'Описание пока не добавлено.')+'</p><div class="encyclopedia-actions"><button type="button" data-action="detail" data-id="'+esc(p.id)+'">Подробнее</button><button type="button" class="icon-action '+(isFav?'is-favorite':'')+'" data-action="favorite" data-id="'+esc(p.id)+'" aria-label="'+(isFav?'Убрать из избранного':'В избранное')+'">'+(isFav?'♥':'♡')+'</button><label class="compare-check"><input type="checkbox" data-action="compare" data-id="'+esc(p.id)+'" '+(isCompared?'checked':'')+'> Сравнить</label></div></div></article>';
    }).join('') : '<p class="feature-empty">Ничего не найдено. Измени запрос или фильтр.</p>';
    renderCompare();
  }

  function renderCompare() {
    if (!compared.length) { compareOutput.innerHTML = '<p class="feature-empty">Выбери до трёх растений для сравнения.</p>'; return; }
    const fields = [['Название','name'],['Группа','category'],['Описание','short'],['Место произрастания','habitat'],['Экологическая роль','ecological_role'],['Особенности','details']];
    compareOutput.innerHTML = '<div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>Характеристика</th>'+compared.map(id=>'<th>'+esc(plants[id].name)+'</th>').join('')+'</tr></thead><tbody>'+fields.map(([label,key])=>'<tr><th>'+label+'</th>'+compared.map(id=>'<td>'+esc(plants[id][key]||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><button type="button" class="feature-secondary" id="clear-compare">Очистить сравнение</button>';
    document.getElementById('clear-compare')?.addEventListener('click',()=>{compared=[];renderCards();});
  }

  function openDetail(id) {
    const p = plants[id];
    if (!p) return;
    document.getElementById('plant-detail-content').innerHTML = '<div class="plant-detail-layout"><img src="'+esc(p.image||'')+'" alt="'+esc(p.name)+'" onerror="this.hidden=true"><div><span class="encyclopedia-tag">'+esc(p.category||'Растение')+'</span><h2>'+esc(p.name)+'</h2><p>'+esc(p.details||p.short||'')+'</p><dl><dt>Где растёт</dt><dd>'+esc(p.habitat||'Не указано')+'</dd><dt>Экологическая роль</dt><dd>'+esc(p.ecological_role||'Не указана')+'</dd><dt>Пищевые свойства</dt><dd>'+esc(p.edible||'Не указаны')+'</dd><dt>Предостережения</dt><dd>'+esc(p.danger||'Не указаны')+'</dd></dl></div></div>';
    detail.showModal();
    markVisited(id);
  }

  document.addEventListener('open-plant-card', event => {
    const id = event.detail?.plantId;
    if (!id || !plants[id]) return;
    search.value = '';
    category.value = '';
    favoritesOnly.checked = false;
    renderCards();
    openDetail(id);
  });

  container.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button || button.dataset.action === 'compare') return;
    const id = button.dataset.id;
    if (button.dataset.action === 'detail') openDetail(id);
    if (button.dataset.action === 'favorite') {
      favorites = favorites.includes(id) ? favorites.filter(x=>x!==id) : [...favorites,id];
      write(STORAGE.favorites,favorites);
      renderCards();
    }
  });
  container.addEventListener('change', event => {
    const input = event.target.closest('[data-action="compare"]');
    if (!input) return;
    const id = input.dataset.id;
    if (input.checked && !compared.includes(id)) {
      if (compared.length >= 3) { input.checked=false; alert('Можно сравнить не более трёх растений.'); return; }
      compared.push(id);
    } else compared=compared.filter(x=>x!==id);
    renderCompare();
  });
  [search,category,favoritesOnly].forEach(el=>el.addEventListener(el===search?'input':'change',renderCards));
  document.getElementById('plant-detail-close')?.addEventListener('click',()=>detail.close());
  detail.addEventListener('click',e=>{if(e.target===detail)detail.close();});

  // Daily field task: one stable plant per calendar day.
  function getDaily() {
    const journal=read(STORAGE.journal,{});
    if(journal.dailyDate!==today()) {
      const dayNumber=Math.floor(Date.now()/86400000);
      journal.dailyDate=today();
      journal.dailyPlant=entries[dayNumber%entries.length]?.id;
      journal.dailyDone=false;
      write(STORAGE.journal,journal);
    }
    return journal;
  }
  function renderDaily() {
    const journal=getDaily(), plant=plants[journal.dailyPlant];
    const node=document.getElementById('daily-field-task');
    if(node&&plant) node.innerHTML='<div><span class="feature-kicker">ЗАДАНИЕ ДНЯ</span><h3>'+(journal.dailyDone?'Задание выполнено!':'Найди растение дня')+'</h3><p>'+(journal.dailyDone?'Отличная работа. Серия дней: '+(journal.streak||1):'Открой карточку «'+esc(plant.name)+'» в энциклопедии, чтобы отметить открытие.')+'</p></div><button type="button" id="daily-task-open">'+(journal.dailyDone?'Посмотреть растение':'Открыть растение')+'</button>';
    document.getElementById('daily-task-open')?.addEventListener('click',()=>openDetail(journal.dailyPlant));
  }
  renderDaily();

  // Photo-assisted field guide. It does not claim AI identification.
  photoInput.addEventListener('change',()=>{
    const file=photoInput.files?.[0];
    if(!file)return;
    if(!file.type.startsWith('image/')){photoPreview.textContent='Выбери файл изображения.';return;}
    if(file.size>8*1024*1024){photoPreview.textContent='Размер фотографии должен быть не более 8 МБ.';photoInput.value='';return;}
    const reader=new FileReader();
    reader.onload=()=>{photoPreview.innerHTML='<img src="'+reader.result+'" alt="Выбранная фотография растения">';};
    reader.readAsDataURL(file);
  });
  document.getElementById('plant-photo-find')?.addEventListener('click',()=>{
    const q=photoKeywords.value.trim().toLowerCase(), group=photoCategory.value;
    const matches=entries.filter(p=>(!group||p.category===group)&&(!q||plantText(p).includes(q))).slice(0,6);
    photoResults.innerHTML=matches.length?'<h4>Подходящие карточки атласа</h4>'+matches.map(p=>'<button type="button" class="photo-match" data-photo-id="'+esc(p.id)+'"><img src="'+esc(p.image||'')+'" alt=""><span><b>'+esc(p.name)+'</b><small>'+esc(p.short||'')+'</small></span></button>').join(''):'<p class="feature-empty">Совпадений нет. Попробуй другие признаки или группу.</p>';
  });
  photoResults.addEventListener('click',e=>{const b=e.target.closest('[data-photo-id]');if(b)openDetail(b.dataset.photoId);});

  // Backup / restore of the app's local research data.
  document.getElementById('backup-export')?.addEventListener('click',()=>{
    const payload={format:'atlas-plants-backup',version:1,createdAt:new Date().toISOString(),data:{}};
    Object.values(STORAGE).forEach(key=>{const value=localStorage.getItem(key);if(value!==null)payload.data[key]=value;});
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='atlas-plants-backup-'+today()+'.json';a.click();URL.revokeObjectURL(url);
  });
  const restoreInput=document.getElementById('backup-import');
  document.getElementById('backup-restore')?.addEventListener('click',()=>restoreInput.click());
  restoreInput?.addEventListener('change',async()=>{
    const file=restoreInput.files?.[0];if(!file)return;
    try{
      const payload=JSON.parse(await file.text());
      if(payload.format!=='atlas-plants-backup'||payload.version!==1||!payload.data||typeof payload.data!=='object')throw new Error('Неверный формат резервной копии.');
      Object.entries(payload.data).forEach(([key,value])=>{if(Object.values(STORAGE).includes(key)&&typeof value==='string')localStorage.setItem(key,value);});
      alert('Резервная копия восстановлена. Приложение перезапустит интерфейс.');
      location.reload();
    }catch(error){alert('Не удалось восстановить копию: '+error.message);}
    finally{restoreInput.value='';}
  });

  // Lightweight profile snapshots allow multiple learners on one computer.
  const profileSelect=document.getElementById('saved-profile-select');
  const profileName=document.getElementById('saved-profile-name');
  function profileKeys(){return [STORAGE.progress,STORAGE.profile,STORAGE.history,STORAGE.favorites,STORAGE.journal];}
  function snapshot(){const data={};profileKeys().forEach(k=>{const v=localStorage.getItem(k);if(v!==null)data[k]=v;});return data;}
  function profiles(){return read(STORAGE.profiles,{});}
  function renderProfiles(){
    const all=profiles(),active=read(STORAGE.activeProfile,'Основной');
    profileSelect.innerHTML=Object.keys(all).map(n=>'<option value="'+esc(n)+'" '+(n===active?'selected':'')+'>'+esc(n)+'</option>').join('')||'<option value="Основной">Основной</option>';
  }
  if(!Object.keys(profiles()).length){const p={};p['Основной']=snapshot();write(STORAGE.profiles,p);write(STORAGE.activeProfile,'Основной');}
  renderProfiles();
  document.getElementById('saved-profile-save')?.addEventListener('click',()=>{
    const name=profileName.value.trim().slice(0,32);if(!name){alert('Введи название профиля.');return;}
    const all=profiles();all[name]=snapshot();write(STORAGE.profiles,all);write(STORAGE.activeProfile,name);renderProfiles();profileName.value='';alert('Профиль сохранён.');
  });
  document.getElementById('saved-profile-load')?.addEventListener('click',()=>{
    const name=profileSelect.value,all=profiles();if(!all[name])return;
    profileKeys().forEach(k=>localStorage.removeItem(k));
    Object.entries(all[name]).forEach(([k,v])=>localStorage.setItem(k,v));
    write(STORAGE.activeProfile,name);location.reload();
  });
  document.getElementById('saved-profile-delete')?.addEventListener('click',()=>{
    const name=profileSelect.value;if(name==='Основной'){alert('Основной профиль нельзя удалить.');return;}
    const all=profiles();delete all[name];write(STORAGE.profiles,all);renderProfiles();
  });

  renderCards();
}
