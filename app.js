/* Saints, the anglerfish, and checkmate.
   Add your own files in assets/photos, assets/music and assets/covers.
   See README.md for the exact naming convention. */
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const PAGES = ['home','about','personal','gallery','playlist','wonderland','tamagotchi'];
let pageIndex = 0;
const storage = {
  get(k, fallback){try{const v=localStorage.getItem('saints_'+k);return v===null?fallback:JSON.parse(v)}catch{return fallback}},
  set(k,v){localStorage.setItem('saints_'+k,JSON.stringify(v))}
};
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2200)}
function goPage(name){const i=PAGES.indexOf(name);if(i<0)return;pageIndex=i;$$('.page-view').forEach(p=>p.classList.toggle('active',p.id==='page-'+name));$$('.nav-button').forEach(b=>b.classList.toggle('active',b.dataset.page===name));$('#crumb').textContent=({home:'ГЛАВНАЯ',about:'О ГЕРОЯХ',personal:'ЛИЧНЫЙ ДНЕВНИК',gallery:'ФОТОГРАФИИ',playlist:'МУЗЫКА',wonderland:'СТРАНА ЧУДЕС',tamagotchi:'МОЯ РЫБКА'})[name];$('#pagePosition').textContent=String(i+1).padStart(2,'0')+' / '+String(PAGES.length).padStart(2,'0');$('#backButton').disabled=i===0;$('#forwardButton').disabled=i===PAGES.length-1;window.scrollTo({top:0,behavior:'smooth'})}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>goPage(b.dataset.page)));
$('#backButton').addEventListener('click',()=>goPage(PAGES[Math.max(0,pageIndex-1)]));
$('#forwardButton').addEventListener('click',()=>goPage(PAGES[Math.min(PAGES.length-1,pageIndex+1)]));
goPage('home');

// Local editable homepage details
$('#saveTags').onclick=()=>{storage.set('tags',$('#workTags').value);toast('Метки сохранены ♡')};
$('#workTags').value=storage.get('tags',$('#workTags').value);
const bills=storage.get('bills',[]);
function renderBills(){ $('#billTotal').textContent=bills.length;$('#billList').innerHTML='';bills.forEach((b,i)=>{const li=document.createElement('li');li.textContent=b+' ';const btn=document.createElement('button');btn.textContent='✓';btn.title='отметить как оплаченный';btn.onclick=()=>{bills.splice(i,1);storage.set('bills',bills);renderBills()};li.append(btn);$('#billList').append(li)})}
$('#addBill').onclick=()=>{const v=$('#billName').value.trim();if(!v)return;bills.push(v);storage.set('bills',bills);$('#billName').value='';renderBills()};renderBills();
let parentDate=storage.get('parentDate','');$('#parentDate').value=parentDate;
function renderCountdown(){if(!parentDate){$('#parentCountdown').textContent='—';return}const days=Math.ceil((new Date(parentDate+'T00:00:00')-new Date(new Date().toDateString()))/86400000);$('#parentCountdown').textContent=days<0?'уже приехали!':days===0?'сегодня!':days}
$('#saveParentDate').onclick=()=>{parentDate=$('#parentDate').value;storage.set('parentDate',parentDate);renderCountdown();toast('Дата сохранена!')};renderCountdown();
const schedule=storage.get('schedule',[{day:'ПН',text:'лекция · 09:00'},{day:'ВТ',text:'практика · 11:30'},{day:'ПТ',text:'попытаться быть ответственной'}]);
function renderSchedule(){$('#scheduleList').innerHTML='';schedule.forEach((x,i)=>{const row=document.createElement('div');row.className='schedule-row';row.innerHTML=`<strong>${escapeHTML(x.day)}</strong><span>${escapeHTML(x.text)}</span>`;const del=document.createElement('button');del.textContent='×';del.onclick=()=>{schedule.splice(i,1);storage.set('schedule',schedule);renderSchedule()};row.append(del);$('#scheduleList').append(row)})}
$('#addSchedule').onclick=()=>{const day=$('#scheduleDay').value.trim(),text=$('#scheduleText').value.trim();if(!day||!text)return;schedule.push({day,text});storage.set('schedule',schedule);$('#scheduleDay').value='';$('#scheduleText').value='';renderSchedule()};renderSchedule();
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

// Calendar
let calDate=new Date();let selectedDate='';
function renderCalendar(){const y=calDate.getFullYear(),m=calDate.getMonth();$('#calendarTitle').textContent=calDate.toLocaleDateString('ru-RU',{month:'long',year:'numeric'});$('#calendarDays').innerHTML='';const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate(),today=new Date();for(let i=0;i<first;i++){const blank=document.createElement('span');$('#calendarDays').append(blank)}for(let d=1;d<=days;d++){const btn=document.createElement('button');btn.className='calendar-day';btn.textContent=d;const key=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(y===today.getFullYear()&&m===today.getMonth()&&d===today.getDate())btn.classList.add('today');if(selectedDate===key)btn.classList.add('selected');btn.onclick=()=>{selectedDate=key;const notes=storage.get('calendarNotes',{});const old=notes[key]||'';const note=prompt(`Небольшая заметка на ${key}:`,old);if(note!==null){if(note.trim())notes[key]=note.trim();else delete notes[key];storage.set('calendarNotes',notes)}renderCalendar()};$('#calendarDays').append(btn)}}
$('#calPrev').onclick=()=>{calDate.setMonth(calDate.getMonth()-1);renderCalendar()};$('#calNext').onclick=()=>{calDate.setMonth(calDate.getMonth()+1);renderCalendar()};renderCalendar();

// Weather via Open-Meteo geocoding + forecast APIs
const weatherCodes={0:['☀','ясно'],1:['🌤','преимущественно ясно'],2:['⛅','переменная облачность'],3:['☁','облачно'],45:['🌫','туман'],48:['🌫','изморозь и туман'],51:['🌦','морось'],61:['🌧','дождь'],63:['🌧','умеренный дождь'],65:['🌧','сильный дождь'],71:['❄','снег'],80:['🌦','ливень'],95:['⛈','гроза']};
async function loadWeather(){const city=$('#weatherCity').value.trim()||'Петропавловск';$('#weatherDesc').textContent='ищем прогноз...';try{const g=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru&format=json`).then(r=>r.json());if(!g.results?.length)throw Error('город не найден');const place=g.results[0];const data=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`).then(r=>r.json());const code=data.current.weather_code,[icon,desc]=weatherCodes[code]||['☁','переменчиво'];$('#weatherIcon').textContent=icon;$('#weatherTemp').textContent=Math.round(data.current.temperature_2m)+'°';$('#weatherDesc').textContent=desc;$('#weatherMeta').textContent=place.name+(place.country?', '+place.country:'')+' · погода сейчас'}catch(e){$('#weatherDesc').textContent='не удалось узнать погоду';$('#weatherMeta').textContent='проверь подключение или название города'} }
$('#weatherRefresh').onclick=loadWeather;loadWeather();

// Date / mood / guest notes
const now=new Date();$('#todayDate').textContent=String(now.getDate()).padStart(2,'0');$('#todayMonth').textContent=now.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}).toUpperCase();$('#lastUpdated').textContent=now.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});
const moodOptions=['немного не в себе','солнечное','неважное','загадочное и недоступное','полное ерунды'];const oldMood=storage.get('mood','немного не в себе');const mood=moodOptions.includes(oldMood)?oldMood:'немного не в себе';$('#moodSelect').value=mood;$('#moodText').textContent=mood;$('#moodSelect').onchange=()=>{storage.set('mood',$('#moodSelect').value);$('#moodText').textContent=$('#moodSelect').value};
const guestNotes=storage.get('guestNotes',[]);function renderGuest(){ $('#guestNotes').innerHTML='';guestNotes.slice(-3).forEach(n=>{const d=document.createElement('div');d.className='guest-note';d.textContent=n;$('#guestNotes').append(d)})}
$('#saveGuestMessage').onclick=()=>{const v=$('#guestMessage').value.trim();if(!v)return;guestNotes.push(v);storage.set('guestNotes',guestNotes);$('#guestMessage').value='';renderGuest();toast('Послание сохранено ♡')};renderGuest();

// Character cards
let character='nin';let customCharacters=storage.get('characters',[]);
const characterData={nin:{name:'Нин',role:'неохотная главная героиня',emoji:'𓆝',facts:['учится в университете','сложные отношения с дедлайнами','не понимает праздника омара','вероятно, нуждается в отпуске'],note:'Немного устала, немного любопытна — и вот-вот попадёт в очень необычный день.'},eri:{name:'Эри',role:'другая точка зрения',emoji:'🪸',facts:['подробности ещё предстоит узнать','у неё своя музыкальная полка','возможно, знает больше, чем говорит'],note:'Её страница ждёт подходящего знакомства.'}};
function renderCharacters(){const list=[characterData[character],...customCharacters.filter(x=>x.group===character)];$('#characterCards').innerHTML=list.map(c=>`<article class="character-card"><div class="character-avatar">${c.emoji||'♡'}</div><div><p class="eyebrow">анкета друга / карточка персонажа</p><h3>${escapeHTML(c.name)}</h3><p><strong>${escapeHTML(c.role||'персонаж')}</strong></p>${(c.facts||[]).map(f=>`<p>♡ ${escapeHTML(f)}</p>`).join('')}</div><p class="micro">${escapeHTML(c.note||'Страница пока в разработке...')}</p></article>`).join('')}
$$('[data-character]').forEach(b=>b.onclick=()=>{character=b.dataset.character;$$('[data-character]').forEach(x=>x.classList.toggle('active',x===b));renderCharacters()});
$('#addCharacter').onclick=()=>{const name=prompt('Имя персонажа?');if(!name)return;const role=prompt('Краткое описание?')||'новое лицо в этой истории';customCharacters.push({name,role,group:character,emoji:'🐚',facts:['новая запись — подробности можно добавить позже'],note:'Новая страница в маленьком архиве Нин.'});storage.set('characters',customCharacters);renderCharacters()};renderCharacters();

// Journal notes
$('#journalNote').value=storage.get('journalNote','');$('#saveJournal').onclick=()=>{storage.set('journalNote',$('#journalNote').value);toast('Страница сохранена в блокноте ♡')};

// Gallery: two memory albums with thought-cloud captions
const galleryPhotos = {
  general: [
    {file:'general1.png', text:'Сегодня светит сразу несколько солнц: выбирай сам, каким из путей пойдёшь :-).'},
    {file:'general2.png', text:'Одно из этих окон – твоё. Ты хорошо себя чувствуешь?'},
    {file:'general3.png', text:'Чем в мире больше белых кошек с белыми цветами на спине, тем он белее и прекраснее.'},
    {file:'general4.png', text:'Почему небо голубое?'},
    {file:'general5.png', text:'Не забудь поговорить со своими цветами.'}
  ],
  personal: [
    {file:'personal1.png', text:'Я и я.'},
    {file:'personal2.png', text:'Выгляжу неплохо ???'},
    {file:'personal3.png', text:'(*^^*)'},
    {file:'personal4.png', text:'Смотрю на тебя.'},
    {file:'personal5.png', text:'Магнат мёртв.'}
  ]
};
function renderMemoryGrid(gridId, items, prefix) {
  const grid = document.getElementById(gridId);
  grid.innerHTML = '';
  items.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'memory-card';
    card.style.setProperty('--memory-tilt', `${[-1.4,1.1,-.7,1.5,-1][index]}deg`);
    const trigger = document.createElement('button');
    trigger.type = 'button'; trigger.className = 'memory-photo';
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label',`Открыть мысль к фотографии ${index+1}`);
    const img = document.createElement('img');
    img.src = `assets/gallery/${item.file}`; img.alt = `Фотография ${index+1}`;
    img.onerror = () => { img.remove(); const missing=document.createElement('span'); missing.className='photo-missing'; missing.textContent=`${prefix} ${index+1} · ${item.file}`; trigger.append(missing); };
    const number = document.createElement('span'); number.className='memory-number'; number.textContent=String(index+1).padStart(2,'0');
    trigger.append(img,number);
    const cloud = document.createElement('div'); cloud.className='thought-cloud'; cloud.hidden=true; cloud.setAttribute('role','status');
    const message=document.createElement('p'); message.textContent=item.text;
    const close=document.createElement('button'); close.type='button'; close.className='thought-close'; close.textContent='×'; close.setAttribute('aria-label','Закрыть облачко');
    close.onclick=()=>{cloud.hidden=true;trigger.setAttribute('aria-expanded','false')};
    cloud.append(close,message);
    trigger.onclick=()=>{const open=cloud.hidden; grid.querySelectorAll('.thought-cloud').forEach(x=>x.hidden=true);grid.querySelectorAll('.memory-photo').forEach(x=>x.setAttribute('aria-expanded','false'));cloud.hidden=!open;trigger.setAttribute('aria-expanded',String(open));};
    card.append(trigger,cloud); grid.append(card);
  });
}
renderMemoryGrid('generalPhotoGrid',galleryPhotos.general,'Общее');
renderMemoryGrid('personalPhotoGrid',galleryPhotos.personal,'Личное');
let personalGalleryUnlocked=false;
function selectGalleryTab(tab){
  document.querySelectorAll('[data-gallery-tab]').forEach(b=>{const active=b.dataset.galleryTab===tab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
  document.querySelectorAll('.gallery-panel').forEach(panel=>{const active=panel.id===`gallery-${tab}`;panel.hidden=!active;panel.classList.toggle('active',active)});
}
document.querySelectorAll('[data-gallery-tab]').forEach(b=>b.addEventListener('click',()=>selectGalleryTab(b.dataset.galleryTab)));
$('#galleryPasswordForm').addEventListener('submit',e=>{
  e.preventDefault(); const entered=$('#galleryPassword').value;
  if(entered==='2412'){
    personalGalleryUnlocked=true; $('#galleryLock').hidden=true; $('#personalGalleryContent').hidden=false; $('#galleryPasswordFeedback').textContent=''; $('#galleryPassword').value='';
  } else { $('#galleryPasswordFeedback').textContent='Неверный пароль. Попробуй ещё раз.'; $('#galleryPassword').select(); }
});

// Playlist: repository files named music1.mp3 / music2.mp3 and covers music1.png / music2.png
const tracks={
 nin:[
  {file:'music1.mp3',cover:'music1.png',title:'Песня для моря',artist:'Выбор Нин',lyrics:'Добавь оригинальный текст песни в app.js, когда будешь готова.',translation:'Здесь можно разместить перевод или личные заметки.'},
  {file:'music2.mp3',cover:'music2.png',title:'На повторе',artist:'Выбор Нин',lyrics:'Здесь появится текст песни.',translation:'Здесь появится перевод.'},
  {file:'music3.mp3',cover:'music3.png',title:'Долгая дорога домой',artist:'Выбор Нин',lyrics:'Здесь появится текст песни.',translation:'Здесь появится перевод.'}
 ],
 eri:[
  {file:'music4.mp3',cover:'music4.png',title:'Под другим небом',artist:'Выбор Эри',lyrics:'Здесь появится текст песни.',translation:'Здесь появится перевод.'},
  {file:'music5.mp3',cover:'music5.png',title:'Шах и мат',artist:'Выбор Эри',lyrics:'Здесь появится текст песни.',translation:'Здесь появится перевод.'}
 ]};
let shelf='nin',trackIndex=0,localAudio=[];
const audio=$('#audioPlayer');
function currentTracks(){return tracks[shelf].concat(localAudio.filter(x=>x.shelf===shelf))}
function selectTrack(i,autoplay=false){const list=currentTracks();if(!list.length)return;trackIndex=(i+list.length)%list.length;const t=list[trackIndex];$('#trackTitle').textContent=t.title;$('#trackArtist').textContent=t.artist;$('#albumArt').src=t.coverData||('assets/covers/'+t.cover);$('#albumArt').onerror=()=>{$('#albumArt').src='assets/icons/album-placeholder.svg'};audio.src=t.url||('assets/music/'+t.file);$('#lyricsHeading').textContent=t.title+' / текст';$('#lyricsText').textContent=t.lyrics;$('#translationText').textContent=t.translation;renderTrackList();if(autoplay)audio.play().then(()=>setPlaying(true)).catch(()=>toast('Сначала добавь аудиофайл в assets/music'))}
function renderTrackList(){$('#trackList').innerHTML='';currentTracks().forEach((t,i)=>{const b=document.createElement('button');b.className='track-item'+(i===trackIndex?' active':'');const im=document.createElement('img');im.className='track-thumb';im.src=t.coverData||('assets/covers/'+t.cover);im.onerror=()=>im.src='assets/icons/album-placeholder.svg';const info=document.createElement('span');info.innerHTML=`${escapeHTML(t.title)}<small>${escapeHTML(t.artist)}</small>`;const n=document.createElement('span');n.className='track-num';n.textContent=String(i+1).padStart(2,'0');b.append(im,info,n);b.onclick=()=>selectTrack(i,true);$('#trackList').append(b)})}
function setPlaying(v){$('#playPause').textContent=v?'Ⅱ':'▶';$('#disc').classList.toggle('spinning',v)}
$$('[data-shelf]').forEach(b=>b.onclick=()=>{shelf=b.dataset.shelf;trackIndex=0;$$('[data-shelf]').forEach(x=>x.classList.toggle('active',x===b));audio.pause();setPlaying(false);selectTrack(0)});
$('#playPause').onclick=()=>{if(!audio.src){selectTrack(0)}if(audio.paused)audio.play().then(()=>setPlaying(true)).catch(()=>toast('Помести соответствующий MP3-файл в assets/music'));else{audio.pause();setPlaying(false)}};
$('#prevTrack').onclick=()=>selectTrack(trackIndex-1,true);$('#nextTrack').onclick=()=>selectTrack(trackIndex+1,true);
audio.onplay=()=>setPlaying(true);audio.onpause=()=>setPlaying(false);audio.onended=()=>selectTrack(trackIndex+1,true);
function fmt(s){if(!isFinite(s))return'0:00';return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
audio.ontimeupdate=()=>{if(audio.duration){$('#progress').value=audio.currentTime/audio.duration*100;$('#currentTime').textContent=fmt(audio.currentTime);$('#duration').textContent=fmt(audio.duration)}};
$('#progress').oninput=()=>{if(audio.duration)audio.currentTime=audio.duration*$('#progress').value/100};$('#volume').oninput=()=>audio.volume=Number($('#volume').value);
$('#audioUpload').onchange=async e=>{for(const f of e.target.files){if(!f.type.startsWith('audio/'))continue;localAudio.push({file:f.name,title:f.name.replace(/\.[^.]+$/,''),artist:shelf==='nin'?'Выбор Нин':'Выбор Эри',url:URL.createObjectURL(f),shelf,cover:'',lyrics:'Добавь текст песни в app.js, чтобы сохранить композицию в постоянном плейлисте.',translation:'Добавь перевод или заметки в app.js.'})}selectTrack(0);toast('Аудио добавлено до конца этой сессии браузера');e.target.value=''};
selectTrack(0);

// Wonderland archive
const defaultEntries=[
 {title:'День омара',type:'event',desc:'Университетский праздник, который оказался гораздо важнее, чем ожидала Нин.'},
 {title:'Стеклянная дверь кабинета',type:'place',desc:'Дверь, случайно подслушанное восклицание и встреча, которая так и не состоялась.'},
 {title:'Святые угодники!',type:'term',desc:'Неожиданно запоминающееся выражение. Возможно, оно станет повторяющейся фразой.'},
 {title:'Оранжевый морской конёк',type:'term',desc:'Возможный ответ на вопрос, которого никто не задавал: где же принц?'},
 {title:'Алиса в Стране чудес',type:'art',desc:'Ориентир для сказочной логики истории, превращений и абсурдных встреч.'}
];
let entries=storage.get('wonderEntries',defaultEntries);let wonderMode='characters';
function renderWonder(){const q=$('#wonderSearch').value.toLowerCase(),cat=$('#wonderCategory').value;let list=entries.filter(e=>(cat==='all'||e.type===cat)&&(`${e.title} ${e.desc}`.toLowerCase().includes(q)));if(wonderMode==='characters')list=list.filter(e=>e.type==='person');else list=list.filter(e=>e.type!=='person');$('#wonderCards').innerHTML=list.length?list.map(e=>`<article class="wonder-card"><span class="category">${escapeHTML(e.type)}</span><h3>${escapeHTML(e.title)}</h3><p>${escapeHTML(e.desc)}</p></article>`).join(''):'<p class="micro">В этом ящике пока пусто. Подозрительно.</p>'}
$$('[data-wonder]').forEach(b=>b.onclick=()=>{wonderMode=b.dataset.wonder;$$('[data-wonder]').forEach(x=>x.classList.toggle('active',x===b));$('#wonderCategory').value=wonderMode==='characters'?'person':'all';renderWonder()});
$('#wonderSearch').oninput=renderWonder;$('#wonderCategory').onchange=renderWonder;
$('#addEntry').onclick=()=>{const title=$('#entryTitle').value.trim(),desc=$('#entryDescription').value.trim(),type=$('#entryType').value;if(!title||!desc)return toast('Добавь название и небольшое описание');entries.unshift({title,desc,type});storage.set('wonderEntries',entries);$('#entryTitle').value='';$('#entryDescription').value='';renderWonder();toast('Добавлено в архив ♡')};renderWonder();

// Tamagotchi: persistent stats, maximum 3 feedings per local calendar day
const todayKey=()=>new Date().toLocaleDateString('en-CA');
let pet=storage.get('pet',{hunger:82,happy:88,energy:91,feedDate:todayKey(),feeds:0,lastUpdate:Date.now()});
function updatePet(){const now=Date.now(),elapsed=Math.max(0,(now-(pet.lastUpdate||now))/3600000);pet.hunger=Math.max(0,pet.hunger-elapsed*3);pet.happy=Math.max(0,pet.happy-elapsed*1.2);pet.energy=Math.max(0,pet.energy-elapsed*.8);pet.lastUpdate=now;if(pet.feedDate!==todayKey()){pet.feedDate=todayKey();pet.feeds=0}storage.set('pet',pet);drawPet()}
function drawPet(){[['hunger', 'hungerBar','hungerValue'],['happy','happyBar','happyValue'],['energy','energyBar','energyValue']].forEach(([k,b,v])=>{$('#'+b).style.width=pet[k]+'%';$('#'+v).textContent=Math.round(pet[k])+'%'});const hungry=pet.hunger<35;$('#petFish').classList.toggle('hungry',hungry);$('#petMood').textContent=hungry?'Я проголодалась... покорми меня, пожалуйста ♡':'У меня прекрасный день!';$('#petMessage').textContent=hungry?'Пожалуйста... можно мне немного еды? ♡':pet.happy>75?'Пс-с... привет! Спасибо, что заглянула! ♡':'Я соскучилась. Поиграем?' ;const left=Math.max(0,3-pet.feeds);$('#feedLimit').textContent=`Сегодня осталось кормлений: ${left}`;$('#feedFish').disabled=left===0;$('#feedFish').textContent=left===0?'♡ На сегодня всё':'♡ Покормить рыбку'}
$('#feedFish').onclick=()=>{if(pet.feeds>=3)return;pet.feeds++;pet.hunger=Math.min(100,pet.hunger+28);pet.happy=Math.min(100,pet.happy+9);pet.lastUpdate=Date.now();storage.set('pet',pet);drawPet();toast('Рыбка говорит: ням-ням! ♡')};
$('#petFishButton').onclick=()=>{pet.happy=Math.min(100,pet.happy+4);storage.set('pet',pet);drawPet();$('#petMessage').textContent='Бульк! Мне нравится, когда ты со мной здороваешься. ♡'};
updatePet();setInterval(updatePet,60000);

// Simple draggable ring toss
let score=0;const ring=$('#ringPiece'),game=$('#ringGame');let dragging=false;
function moveRing(e){if(!dragging)return;const r=game.getBoundingClientRect();const x=Math.max(5,Math.min(r.width-35,e.clientX-r.left-20));const y=Math.max(45,Math.min(r.height-40,e.clientY-r.top-20));ring.style.left=x+'px';ring.style.top=y+'px';ring.style.bottom='auto'}
ring.addEventListener('pointerdown',e=>{dragging=true;ring.setPointerCapture(e.pointerId);moveRing(e)});
ring.addEventListener('pointermove',moveRing);
ring.addEventListener('pointerup',e=>{if(!dragging)return;dragging=false;const peg=$('#ringPeg').getBoundingClientRect(),rr=ring.getBoundingClientRect();const cx=rr.left+rr.width/2,cy=rr.top+rr.height/2,px=peg.left+peg.width/2,py=peg.top+peg.height/2;if(Math.hypot(cx-px,cy-py)<52){score++;$('#ringScore').textContent=score;$('#gameMessage').textContent='Идеальный всплеск!'}else $('#gameMessage').textContent='Почти получилось! Попробуй ещё раз.';ring.style.left='15%';ring.style.top='auto';ring.style.bottom='24px'});
$('#resetGame').onclick=()=>{score=0;$('#ringScore').textContent='0';$('#gameMessage').textContent='Попробуй попасть в цель!';ring.style.left='15%';ring.style.top='auto';ring.style.bottom='24px'};

// Tiny visitor counter is a local decorative counter, not a shared server counter.
let visits=storage.get('visits',1347)+1;storage.set('visits',visits);$('#visitorCounter').textContent=String(visits).padStart(6,'0');
