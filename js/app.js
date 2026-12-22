const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>[...root.querySelectorAll(s)];
const faNum = n => String(n).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);
const todayISO = () => {const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const g=Object.fromEntries(p.map(x=>[x.type,x.value]));return `${g.year}-${g.month}-${g.day}`};
const fmtDate = value => {if(!value)return "بدون تاریخ";try{return new Intl.DateTimeFormat("fa-IR",{year:"numeric",month:"long",day:"numeric"}).format(new Date(value+"T12:00:00"))}catch{return value}};
const persianFullDate = date => new Intl.DateTimeFormat("fa-IR",{timeZone:"Asia/Tehran",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(date);
const jalaliMonths=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
const jalaliWeek=["ش","ی","د","س","چ","پ","ج"];
function jalaliParts(date){
 const p=new Intl.DateTimeFormat("en-US-u-ca-persian",{timeZone:"Asia/Tehran",year:"numeric",month:"numeric",day:"numeric"}).formatToParts(date);
 const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return {year:+o.year,month:+o.month,day:+o.day};
}
function isoUTC(d){return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}`}
function jalaliMonthDates(year,month){
 const found=[];const start=Date.UTC(year+621,0,1),end=Date.UTC(year+623,0,1);
 for(let t=start;t<end;t+=86400000){const d=new Date(t),j=jalaliParts(d);if(j.year===year&&j.month===month)found.push({date:isoUTC(d),day:j.day,weekday:(d.getUTCDay()+1)%7})}
 return found;
}
function setupJalaliPicker(root){
 const wrap=$(".jalali-picker",root);if(!wrap)return;
 const display=$(".jalali-display",wrap),hidden=$('input[name="date"]',wrap),pop=$(".jalali-popover",wrap);
 const initial=hidden.value?jalaliParts(new Date(hidden.value+"T12:00:00Z")):jalaliParts(new Date());
 let view={year:initial.year,month:initial.month};
 const selected=hidden.value?jalaliParts(new Date(hidden.value+"T12:00:00Z")):null;
 if(selected)display.value=`${faNum(selected.day)} ${jalaliMonths[selected.month-1]} ${faNum(selected.year)}`;
 function draw(){
  const days=jalaliMonthDates(view.year,view.month),first=days[0]?.weekday||0;
  pop.innerHTML=`<div class="jalali-head"><button type="button" data-month="-1">‹</button><strong>${jalaliMonths[view.month-1]} ${faNum(view.year)}</strong><button type="button" data-month="1">›</button></div><div class="jalali-grid">${jalaliWeek.map(x=>`<span class="jalali-week">${x}</span>`).join("")}${Array.from({length:first},()=>'<span></span>').join("")}${days.map(d=>`<button type="button" class="jalali-day ${hidden.value===d.date?"selected":""}" data-date="${d.date}">${faNum(d.day)}</button>`).join("")}</div>`;
 }
 display.addEventListener("click",()=>{pop.hidden=!pop.hidden;draw()});
 pop.addEventListener("click",e=>{
  const m=e.target.closest("[data-month]");if(m){view.month+=Number(m.dataset.month);if(view.month<1){view.month=12;view.year--}if(view.month>12){view.month=1;view.year++}draw();return}
  const day=e.target.closest("[data-date]");if(day){hidden.value=day.dataset.date;const j=jalaliParts(new Date(day.dataset.date+"T12:00:00Z"));display.value=`${faNum(j.day)} ${jalaliMonths[j.month-1]} ${faNum(j.year)}`;pop.hidden=true}
 });
 document.addEventListener("click",e=>{if(!wrap.contains(e.target))pop.hidden=true},{once:false});
 draw();
}
function updateNotificationStatus(){
 const el=$("#notificationStatus");if(!el)return;
 el.textContent=!("Notification" in window)?"این مرورگر از اعلان پشتیبانی نمی‌کند.":Notification.permission==="granted"?"اعلان‌ها فعال هستند.":Notification.permission==="denied"?"اجازه اعلان‌ها در تنظیمات مرورگر مسدود شده است.":"برای فعال‌سازی، اجازه اعلان بده.";
}
async function enableNotifications(){
 if(!("Notification" in window)){toast("این مرورگر از اعلان پشتیبانی نمی‌کند.");return}
 try{const permission=await Notification.requestPermission();updateNotificationStatus();if(permission==="granted"){toast("اعلان‌ها فعال شدند.");checkDueReminders()}else toast("اجازه اعلان داده نشد.")}
 catch{toast("فعال‌سازی اعلان ممکن نشد.")}
}
async function checkDueReminders(){
 if(!("Notification" in window)||Notification.permission!=="granted")return;
 const data=Store.all(),sent=new Set(data.notifiedReminders||[]),today=todayISO();
 const due=data.reminders.filter(r=>r.date&&r.date<=today&&!sent.has(r.id));
 if(!due.length)return;
 let reg=null;try{reg=await navigator.serviceWorker?.ready}catch{}
 for(const r of due){
  const options={body:`یادآور ${r.category}: ${r.title}`,icon:"./assets/icons/icon-192.svg",tag:`baba-${r.id}`};
  try{if(reg?.showNotification)await reg.showNotification("یادآوری BABA OS",options);else new Notification("یادآوری BABA OS",options);sent.add(r.id)}catch{}
 }
 Store.set("notifiedReminders",[...sent]);
}

const uid=()=>`${Date.now()}-${Math.random().toString(16).slice(2)}`;
let taskFilter="all", modalType=null, toastTimer;
const titles={dashboard:"داشبورد",tasks:"مدیریت کارها",notes:"دفترچه یادداشت",homecar:"خانه و خودرو",assistant:"دستیار بابایی",memories:"دنیای بابا",settings:"تنظیمات و پشتیبان"};

// Profile photo storage (IndexedDB keeps images persistent without filling localStorage).
const PROFILE_DB="baba-os-profile-db", PROFILE_STORE="images";
function profileDb(){
  return new Promise((resolve,reject)=>{
    if(!("indexedDB" in window)){reject(new Error("IndexedDB unavailable"));return}
    const req=indexedDB.open(PROFILE_DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(PROFILE_STORE))req.result.createObjectStore(PROFILE_STORE)};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
async function saveProfilePhoto(blob){
  const db=await profileDb();
  await new Promise((resolve,reject)=>{const tx=db.transaction(PROFILE_STORE,"readwrite");tx.objectStore(PROFILE_STORE).put(blob,"avatar");tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
  db.close();
}
async function readProfilePhoto(){
  const db=await profileDb();
  const value=await new Promise((resolve,reject)=>{const req=db.transaction(PROFILE_STORE).objectStore(PROFILE_STORE).get("avatar");req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error)});
  db.close();return value;
}
async function deleteProfilePhoto(){
  const db=await profileDb();
  await new Promise((resolve,reject)=>{const tx=db.transaction(PROFILE_STORE,"readwrite");tx.objectStore(PROFILE_STORE).delete("avatar");tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
  db.close();
}
let profilePhotoUrl=null;
function renderProfileName(){
  const name=(Store.all().profileName||"بابایی").trim()||"بابایی";
  $("#sidebarProfileName").textContent=name;
  $("#welcomeHeading").innerHTML=`سلام ${esc(name)} <span>☀</span>`;
  $("#profileNameInput").value=name;
}
function setProfilePhoto(blob){
  if(profilePhotoUrl)URL.revokeObjectURL(profilePhotoUrl);
  profilePhotoUrl=blob?URL.createObjectURL(blob):null;
  const side=$("#sidebarAvatar"),preview=$("#profilePhotoPreview");
  const fallback=(Store.all().profileName||"بابایی").trim().charAt(0)||"ب";
  side.innerHTML=profilePhotoUrl?`<img src="${profilePhotoUrl}" alt="عکس پروفایل">`:fallback;
  preview.innerHTML=profilePhotoUrl?`<img src="${profilePhotoUrl}" alt="پیش‌نمایش عکس پروفایل">`:fallback;
}
async function loadProfilePhoto(){
  try{setProfilePhoto(await readProfilePhoto())}catch{setProfilePhoto(null)}
}
const tehranTimeFormatter = new Intl.DateTimeFormat("fa-IR", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
});
let tehranClockTimer = null;

function updateTehranClock(){
  const clock = $("#tehranClock");
  if (!clock) return;
  try {
    clock.textContent = tehranTimeFormatter.format(new Date());
  } catch (error) {
    console.error("خطا در به‌روزرسانی ساعت تهران:", error);
  }
}

function startTehranClock(){
  if (tehranClockTimer !== null) clearTimeout(tehranClockTimer);
  const tick = () => {
    updateTehranClock();
    const delay = 1000 - (Date.now() % 1000);
    tehranClockTimer = setTimeout(tick, delay);
  };
  tick();
}

function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function navigate(page){$$(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));$$(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#topTitle").textContent=titles[page]||"BABA OS";if(page==="assistant")renderAssistant();$("#sidebar").classList.remove("open");$("#overlay").classList.remove("show");render();window.scrollTo({top:0,behavior:"smooth"})}
function openModal(type){modalType=type;const dialog=$("#itemDialog"),fields=$("#modalFields");let title="",html="";
if(type==="task"){title="افزودن کار جدید";html=`<div class="modal-field"><label>عنوان کار</label><input name="title" required maxlength="90" placeholder="مثلاً آماده‌کردن گزارش جلسه"></div><div class="modal-field"><label>توضیحات (اختیاری)</label><textarea name="description" rows="2" placeholder="جزئیات کار..."></textarea></div><div class="modal-field"><label>تاریخ انجام</label><div class="jalali-picker"><input class="jalali-display" type="text" readonly placeholder="انتخاب تاریخ شمسی"><input name="date" type="hidden" value="${todayISO()}"><div class="jalali-popover" hidden></div></div></div><div class="modal-field"><label>دسته‌بندی</label><select name="category"><option>اداری</option><option>شخصی</option><option>خانوادگی</option></select></div><div class="modal-field"><label>اولویت</label><select name="priority"><option value="normal">معمولی</option><option value="high">مهم</option></select></div>`}
if(type==="note"){title="یادداشت جدید";html=`<div class="modal-field"><label>عنوان</label><input name="title" required maxlength="90" placeholder="عنوان یادداشت"></div><div class="modal-field"><label>متن یادداشت</label><textarea name="body" rows="5" required placeholder="یادداشتت رو اینجا بنویس..."></textarea></div><div class="modal-field"><label><input type="checkbox" name="pinned" style="width:auto"> سنجاق کردن یادداشت</label></div>`}
if(type==="reminder"){title="یادآور خانه یا خودرو";html=`<div class="modal-field"><label>عنوان یادآور</label><input name="title" required maxlength="90" placeholder="مثلاً بررسی بیمه خودرو"></div><div class="modal-field"><label>نوع</label><select name="category"><option>خانه</option><option>خودرو</option></select></div><div class="modal-field"><label>تاریخ یادآوری</label><div class="jalali-picker"><input class="jalali-display" type="text" readonly placeholder="انتخاب تاریخ شمسی"><input name="date" type="hidden" value="${todayISO()}"><div class="jalali-popover" hidden></div></div></div><div class="modal-field"><label>توضیحات (اختیاری)</label><textarea name="description" rows="2"></textarea></div>`}
$("#modalTitle").textContent=title;fields.innerHTML=html;dialog.showModal();setupJalaliPicker(fields)}
function closeModal(){if($("#itemDialog").open)$("#itemDialog").close();modalType=null}

function onSubmit(e){e.preventDefault();const form=new FormData(e.currentTarget),v=Object.fromEntries(form.entries());if(modalType==="task")Store.add("tasks",{id:uid(),title:v.title.trim(),description:v.description||"",date:v.date||"",category:v.category,priority:v.priority,done:false,created:Date.now()});if(modalType==="note")Store.add("notes",{id:uid(),title:v.title.trim(),body:v.body.trim(),pinned:form.has("pinned"),created:Date.now()});if(modalType==="reminder")Store.add("reminders",{id:uid(),title:v.title.trim(),category:v.category,date:v.date||"",description:v.description||"",done:false});closeModal();render();toast("با موفقیت ذخیره شد.")}
function renderDashboard(){
 const d=Store.all(),today=todayISO(),todayAll=d.tasks.filter(t=>t.date===today),pending=todayAll.filter(t=>!t.done),completed=todayAll.length-pending.length;
 $("#todayTasksCount").textContent=faNum(todayAll.length);
 $("#pendingText").textContent=`${faNum(completed)} انجام‌شده · ${faNum(pending.length)} باقی‌مانده`;
 $("#notesCount").textContent=faNum(d.notes.length);$("#remindersCount").textContent=faNum(d.reminders.length);
 $("#dashboardTasks").className=todayAll.length?"compact-list":"compact-list empty-state";
 $("#dashboardTasks").innerHTML=todayAll.length?todayAll.slice(0,4).map(t=>`<div class="compact-row"><div><strong class="${t.done?"done-text":""}">${esc(t.title)}</strong><small>${esc(t.category)} · ${t.priority==="high"?"مهم":"معمولی"}${t.done?" · انجام‌شده":""}</small></div><span class="priority ${t.priority==="high"?"high":""}">${t.done?"انجام شد":t.priority==="high"?"مهم":"عادی"}</span></div>`).join(""):"برای امروز کاری ثبت نشده؛ می‌تونی با خیال راحت برنامه‌ریزی کنی.";
 const notes=[...d.notes].sort((a,b)=>Number(b.pinned)-Number(a.pinned)).slice(0,3);
 $("#dashboardNotes").className=notes.length?"compact-list":"compact-list empty-state";
 $("#dashboardNotes").innerHTML=notes.length?notes.map(n=>`<div class="compact-row"><div><strong>${n.pinned?"📌 ":""}${esc(n.title)}</strong><small>${esc(n.body.slice(0,55))}</small></div></div>`).join(""):"هنوز یادداشتی ثبت نشده.";
}
function renderTasks(){const list=$("#taskList"),all=Store.all().tasks;const arr=all.filter(t=>taskFilter==="all"||(taskFilter==="open"&&!t.done)||(taskFilter==="done"&&t.done));list.className=arr.length?"item-list":"item-list empty-state";list.innerHTML=arr.length?arr.map(t=>`<div class="task-row"><input class="task-check" type="checkbox" data-task-check="${t.id}" ${t.done?"checked":""} aria-label="انجام شد"><div class="item-main"><strong class="${t.done?"done-text":""}">${esc(t.title)}</strong><small>${esc(t.category)} · ${fmtDate(t.date)}${t.description?" · "+esc(t.description):""}</small></div><span class="priority ${t.priority==="high"?"high":""}">${t.priority==="high"?"مهم":"عادی"}</span><button class="delete-btn" data-delete-task="${t.id}" aria-label="حذف">×</button></div>`).join(""):"موردی در این فیلتر وجود ندارد."}
function renderNotes(){const q=$("#noteSearch").value.trim().toLowerCase(),arr=Store.all().notes.filter(n=>(n.title+" "+n.body).toLowerCase().includes(q));const list=$("#noteList");list.className=arr.length?"notes-grid":"notes-grid empty-state";list.innerHTML=arr.length?arr.map(n=>`<article class="note-card"><button class="delete-btn" data-delete-note="${n.id}" aria-label="حذف">×</button><h3>${n.pinned?"📌 ":""}${esc(n.title)}</h3><p>${esc(n.body)}</p><small>${new Date(n.created).toLocaleDateString("fa-IR")}</small></article>`).join(""):"یادداشتی پیدا نشد."}
function renderReminders(){const arr=Store.all().reminders,list=$("#reminderList");list.className=arr.length?"item-list panel":"item-list panel empty-state";list.innerHTML=arr.length?arr.map(r=>`<div class="reminder-row"><div class="stat-icon ${r.category==="خودرو"?"blue":"gold"}">${r.category==="خودرو"?"▰":"⌂"}</div><div class="item-main"><strong>${esc(r.title)}</strong><small>${esc(r.category)} · ${fmtDate(r.date)}${r.description?" · "+esc(r.description):""}</small></div><button class="delete-btn" data-delete-reminder="${r.id}" aria-label="حذف">×</button></div>`).join(""):"یادآوری‌ای ثبت نشده."}
function render(){renderDashboard();renderTasks();renderNotes();renderReminders()}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}

let activeAssistantConversation = null;
function assistantConversations(){
  const list=Store.all().conversations;
  return Array.isArray(list)?list:[];
}
function saveAssistantConversations(list){
  Store.set("conversations",list);
}
function currentAssistantConversation(){
  return assistantConversations().find(c=>c.id===activeAssistantConversation)||null;
}
function newAssistantConversation(){
  const conversation={id:uid(),title:"گفت‌وگوی جدید",updatedAt:Date.now(),messages:[]};
  const list=assistantConversations();
  list.unshift(conversation);
  saveAssistantConversations(list);
  activeAssistantConversation=conversation.id;
  renderAssistant();
}
function assistantReply(q){
  const s=q.trim();
  if(!s)return "اول درخواستت رو بنویس تا با هم بررسیش کنیم.";
  if(/کارها|کارهای|وظیفه|انجام.?نشده|باقی.?مانده/.test(s)){
    const tasks=Store.all().tasks.filter(t=>!t.done);
    if(!tasks.length)return "فعلاً کار انجام‌نشده‌ای در فهرستت ثبت نشده. اگر کاری داری، می‌تونی از بخش مدیریت کارها اضافه‌اش کنی.";
    return "این‌ها کارهای باز ثبت‌شده در BABA OS هستند:\n"+tasks.slice(0,8).map((t,i)=>`${faNum(i+1)}. ${t.title}${t.date?" — "+fmtDate(t.date):""}`).join("\n")+"\n\nبرای تغییر وضعیت یا جزئیات هر مورد، به بخش مدیریت کارها برو.";
  }
  if(/برنامه|اولویت|امروز|فردا/.test(s)){
    const tasks=Store.all().tasks.filter(t=>!t.done);
    const today=tasks.filter(t=>t.date===todayISO());
    return "پیشنهاد برنامه‌ریزی بابایی:\n۱. ابتدا کارهای مهم و زمان‌دار رو انجام بده.\n۲. کارهای کوتاه و مشابه رو کنار هم قرار بده.\n۳. بین کارها کمی استراحت در نظر بگیر.\n\nکارهای باز ثبت‌شده: "+faNum(tasks.length)+" مورد؛ از این تعداد "+faNum(today.length)+" مورد برای امروز ثبت شده.\n\nاین پیشنهاد آفلاین و عمومی است و می‌تونی جزئیات کارها رو در بخش مدیریت کارها ببینی.";
  }
  if(/چک.?لیست|خودرو|خانه/.test(s))return "چک‌لیست پیشنهادی:\n• بررسی کارهای ضروری خانه\n• کنترل تاریخ قبض‌ها و پرداخت‌ها\n• بررسی تاریخ بیمه و سرویس دوره‌ای خودرو\n• ثبت یادآورهای مهم در بخش خانه و خودرو\n\nموارد مرتبط با ایمنی یا تعمیر تخصصی رو به فرد متخصص بسپار.";
  if(/رسمی|متن|نامه|خلاصه|نوشتن/.test(s))return "حتماً. متن یا موضوع نامه رو همین‌جا بفرست تا در این نسخه یک چارچوب و پیشنهاد عمومی برات آماده کنم. ویرایش و تولید متن پیشرفته با مدل آنلاین در مرحله اتصال هوش مصنوعی اضافه می‌شه.";
  return "پیشنهاد می‌کنم درخواستت رو به چند بخش کوچک‌تر تقسیم کنیم و نتیجه‌ای رو که می‌خوای مشخص کنیم. در نسخه فعلی می‌تونم از اطلاعات کارهای ثبت‌شده و چند راهنمای آفلاین استفاده کنم؛ قابلیت پاسخ‌گویی هوشمند آنلاین در مرحله بعد فعال می‌شه.";
}
function renderAssistant(){
  const list=assistantConversations();
  let current=list.find(c=>c.id===activeAssistantConversation);
  if(!current && list.length){current=list[0];activeAssistantConversation=current.id;}
  const history=$("#assistantHistoryList"),messages=$("#assistantMessages"),welcome=$("#assistantWelcome");
  if(!history||!messages)return;
  history.innerHTML=list.length?list.slice(0,30).map(c=>`<button type="button" class="assistant-history-item ${c.id===activeAssistantConversation?"active":""}" data-assistant-open="${esc(c.id)}"><span class="assistant-history-icon">◷</span><span class="assistant-history-copy"><b>${esc(c.title||"گفت‌وگوی بدون عنوان")}</b><small>${new Intl.DateTimeFormat("fa-IR",{month:"short",day:"numeric"}).format(new Date(c.updatedAt||Date.now()))}</small></span><span class="assistant-history-arrow">‹</span></button>`).join(""):'<div class="assistant-history-empty">هنوز گفتگویی ذخیره نشده است.<br>اولین گفت‌وگو رو شروع کن.</div>';
  if(!current||!current.messages.length){
    messages.innerHTML=`<div class="assistant-welcome" id="assistantWelcome"><div class="assistant-avatar">✦</div><h2>سلام بابایی! امروز چطور می‌تونم کمکت کنم؟</h2><p>از برنامه‌ریزی روزانه تا نوشتن متن و پیگیری کارها، درخواستت رو همین‌جا بنویس.</p><div class="assistant-suggestions"><button type="button" class="assistant-suggestion" data-prompt="کارهای امروز من رو بررسی کن و برای انجامشون یک برنامه پیشنهاد بده."><span>☀</span><b>برنامه‌ریزی روزانه</b><small>مرتب‌کردن کارهای امروز</small></button><button type="button" class="assistant-suggestion" data-prompt="برای نوشتن یک نامه اداری رسمی کمکم کن."><span>✎</span><b>نوشتن متن اداری</b><small>نامه و پیام رسمی</small></button><button type="button" class="assistant-suggestion" data-prompt="یک چک‌لیست برای رسیدگی به خانه و خودرو پیشنهاد بده."><span>⌂</span><b>خانه و خودرو</b><small>یادآوری و چک‌لیست</small></button><button type="button" class="assistant-suggestion" data-prompt="کارهای انجام‌نشده من رو فهرست کن."><span>✓</span><b>پیگیری کارها</b><small>دیدن کارهای باقی‌مانده</small></button></div></div>`;
  }else{
    messages.innerHTML=current.messages.map((m,i)=>{
      if(m.role==="user")return `<div class="assistant-message-row user"><div class="assistant-message-bubble">${esc(m.text).replace(/\n/g,"<br>")}</div><div class="assistant-message-avatar">ب</div></div>`;
      const previous=current.messages.slice(0,i).reverse().find(x=>x.role==="user");
      return `<div class="assistant-message-row bot"><div class="assistant-message-avatar bot-avatar">✦</div><div class="assistant-message-content"><div class="assistant-message-bubble">${esc(m.text).replace(/\n/g,"<br>")}</div>${previous?`<button type="button" class="assistant-add-task" data-add-assistant-task="${esc(previous.text)}">＋ افزودن موضوع گفتگو به کارها</button>`:""}</div></div>`;
    }).join("");
  }
  messages.scrollTop=messages.scrollHeight;
}
function sendAssistantMessage(){
  const input=$("#assistantInput"),text=input.value.trim();
  if(!text)return;
  let current=currentAssistantConversation();
  if(!current){newAssistantConversation();current=currentAssistantConversation();}
  const list=assistantConversations(),idx=list.findIndex(c=>c.id===current.id);
  if(idx<0)return;
  const now=Date.now();
  list[idx].messages.push({role:"user",text,createdAt:now});
  if(list[idx].messages.length===1)list[idx].title=text.length>34?text.slice(0,34)+"…":text;
  const answer=assistantReply(text);
  list[idx].messages.push({role:"assistant",text:answer,createdAt:Date.now()});
  list[idx].updatedAt=Date.now();
  list.sort((a,b)=>b.updatedAt-a.updatedAt);
  saveAssistantConversations(list);
  input.value="";
  renderAssistant();
}
function addAssistantTopicToTasks(raw){
  const title=String(raw||"").replace(/\s+/g," ").trim().slice(0,90);
  if(!title){toast("موضوعی برای افزودن پیدا نشد.");return;}
  Store.add("tasks",{id:uid(),title,description:"افزوده‌شده از گفت‌وگو با دستیار بابایی",date:todayISO(),category:"شخصی",priority:"normal",done:false,created:Date.now()});
  render();
  toast("موضوع گفتگو به کارهای امروز اضافه شد.");
}
function clearAssistantConversation(){
  const current=currentAssistantConversation();
  if(!current)return;
  if(!confirm("پیام‌های این گفتگو پاک شوند؟"))return;
  const list=assistantConversations().filter(c=>c.id!==current.id);
  saveAssistantConversations(list);
  activeAssistantConversation=list[0]?.id||null;
  renderAssistant();
  toast("گفتگو پاک شد.");
}

function bindEvents(){
$$(".nav-link[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
$("#menuToggle").addEventListener("click",()=>{$("#sidebar").classList.toggle("open");$("#overlay").classList.toggle("show")});
$("#overlay").addEventListener("click",()=>{$("#sidebar").classList.remove("open");$("#overlay").classList.remove("show")});
$("#themeToggle").addEventListener("click",()=>{document.body.classList.toggle("dark");Store.set("theme",document.body.classList.contains("dark")?"dark":"light")});
$("#addTaskBtn").addEventListener("click",()=>openModal("task"));$("#addNoteBtn").addEventListener("click",()=>openModal("note"));$("#addReminderBtn").addEventListener("click",()=>openModal("reminder"));
$("#itemForm").addEventListener("submit",onSubmit);$("#cancelModal").addEventListener("click",closeModal);$("#closeModalX").addEventListener("click",closeModal);
 $("#itemDialog").addEventListener("cancel",e=>{e.preventDefault();closeModal()});
 $("#itemDialog").addEventListener("click",e=>{if(e.target===$("#itemDialog"))closeModal()});
$$("[data-task-filter]").forEach(b=>b.addEventListener("click",()=>{taskFilter=b.dataset.taskFilter;$$("[data-task-filter]").forEach(x=>x.classList.toggle("selected",x===b));renderTasks()}));
$("#taskList").addEventListener("change",e=>{const id=e.target.dataset.taskCheck;if(id){Store.update("tasks",id,{done:e.target.checked});render();toast(e.target.checked?"آفرین! کار انجام شد.":"کار به فهرست انتظار برگشت.")}});
document.addEventListener("click",e=>{for(const [attr,section] of [["data-delete-task","tasks"],["data-delete-note","notes"],["data-delete-reminder","reminders"]]){const el=e.target.closest(`[${attr}]`);if(el&&confirm("این مورد حذف بشه؟")){Store.remove(section,el.getAttribute(attr));render();toast("مورد حذف شد.");}}});
$("#noteSearch").addEventListener("input",renderNotes);
 $("#enableNotificationsBtn").addEventListener("click",enableNotifications);
 updateNotificationStatus();
$("#assistantSend").addEventListener("click",sendAssistantMessage);
$("#assistantInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendAssistantMessage()}});
$("#assistantNewChat").addEventListener("click",newAssistantConversation);
$("#assistantNewChatWide").addEventListener("click",newAssistantConversation);
$("#assistantClearChat").addEventListener("click",clearAssistantConversation);
$("#assistantHistoryList").addEventListener("click",e=>{const item=e.target.closest("[data-assistant-open]");if(item){activeAssistantConversation=item.dataset.assistantOpen;renderAssistant()}});
$("#assistantMessages").addEventListener("click",e=>{const prompt=e.target.closest("[data-prompt]");if(prompt){$("#assistantInput").value=prompt.dataset.prompt;$("#assistantInput").focus();return}const add=e.target.closest("[data-add-assistant-task]");if(add)addAssistantTopicToTasks(add.dataset.addAssistantTask)});
$("#saveProfileBtn").addEventListener("click",()=>{const name=$("#profileNameInput").value.trim().slice(0,35)||"بابایی";Store.set("profileName",name);renderProfileName();if(!profilePhotoUrl) setProfilePhoto(null);toast("پروفایل ذخیره شد.")});
$("#profileImageInput").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;if(!file.type.startsWith("image/")){toast("لطفاً یک فایل تصویری انتخاب کن.");return}if(file.size>5*1024*1024){toast("حجم عکس باید کمتر از ۵ مگابایت باشد.");e.target.value="";return}try{await saveProfilePhoto(file);await loadProfilePhoto();toast("عکس پروفایل ذخیره شد.")}catch{toast("ذخیره عکس ممکن نشد؛ مرورگر را بررسی کن.")}e.target.value=""});
$("#removeProfileImage").addEventListener("click",async()=>{try{await deleteProfilePhoto()}catch{}setProfilePhoto(null);toast("عکس پروفایل حذف شد.")});
$("#exportBtn").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(Store.all(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="baba-os-backup.json";a.click();URL.revokeObjectURL(url);toast("نسخه پشتیبان آماده شد.")});
$("#importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!data||!Array.isArray(data.tasks)||!Array.isArray(data.notes)||!Array.isArray(data.reminders))throw Error();if(confirm("اطلاعات فعلی با نسخه پشتیبان جایگزین بشه؟")){Store.replace(data);render();toast("بازیابی با موفقیت انجام شد.")}}catch{toast("فایل پشتیبان معتبر نیست.")}e.target.value=""});
$("#memoryImage").addEventListener("change",e=>{const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024){toast("برای این نسخه، عکس کوچک‌تر از ۲ مگابایت انتخاب کن.");return}const reader=new FileReader();reader.onload=()=>{$("#memoryPreview").innerHTML=`<img src="${reader.result}" alt="عکس خاطره">`;toast("عکس برای نمایش در این نشست آماده شد.")};reader.readAsDataURL(file)});
}
function init(){const now=new Date();$("#todayLabel").textContent=persianFullDate(now);$("#welcomeDate").textContent=persianFullDate(now);if(Store.all().theme==="dark")document.body.classList.add("dark");bindEvents();renderProfileName();loadProfilePhoto();startTehranClock();document.addEventListener("visibilitychange",()=>{if(!document.hidden)updateTehranClock()});window.addEventListener("focus",updateTehranClock);setInterval(checkDueReminders,30000);updateNotificationStatus();render();renderAssistant();if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./service-worker.js").catch(()=>{});}
document.addEventListener("DOMContentLoaded",init);