const CATEGORIES=["מבזקים","חדשות ועדכונים","העברות ושמועות","משחקים ותוצאות","הודעות חשובות"];
const $=id=>document.getElementById(id);
let sbClient=null,session=null,posts=[],giveaways=[],activeFilter="הכל",currentView="home",realtimeChannel=null;
const demoPosts=[
{id:"demo1",title:"ברוכים הבאים לבית של אוהדי מכבי חיפה!",body:"הגל הירוק הוא המקום שלכם לקבל את כל החדשות, המבזקים והעדכונים על הקבוצה שאתם אוהבים.",category:"מבזקים",pinned:true,created_at:new Date().toISOString()},
{id:"demo2",title:"כל העדכונים של מכבי חיפה במקום אחד",body:"כאן תוכלו להתעדכן בחדשות הקבוצה, באימונים, בסגל ובכל מה שקורה מאחורי הקלעים.",category:"חדשות ועדכונים",pinned:false,created_at:new Date(Date.now()-3600000).toISOString()},
{id:"demo3",title:"מתכוננים למשחק הבא",body:"כל התוצאות, מועדי המשחקים והעדכונים יופיעו כאן.",category:"משחקים ותוצאות",pinned:false,created_at:new Date(Date.now()-7200000).toISOString()}
];
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function configured(){return window.SUPABASE_URL&&window.SUPABASE_ANON_KEY&&window.supabase}
function dateText(v){return new Intl.DateTimeFormat("he-IL",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v))}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function card(p,admin=false){return `<div class="post-card" ${admin?'':`data-open="${escapeHtml(p.id)}"`}><div class="post-meta"><span class="tag">${escapeHtml(p.category)}</span><span>${dateText(p.created_at)}</span></div>${p.image_url&&!admin?`<img class="post-image" src="${escapeHtml(p.image_url)}" alt="">`:''}<h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.body.slice(0,180))}${p.body.length>180?"…":""}</p>${admin?`<div style="display:flex;gap:8px;margin-top:12px"><button class="secondary-btn" data-edit="${escapeHtml(p.id)}">עריכה</button><button class="secondary-btn" data-delete="${escapeHtml(p.id)}">מחיקה</button></div>`:''}</div>`}
function renderGiveaways(){
  const list=$("giveawaysList"); if(!list)return;
  const active=giveaways.filter(g=>!g.ends_at||new Date(g.ends_at)>new Date());
  list.innerHTML=active.length?active.map(g=>`<div class="post-card giveaway-card">${g.image_url?`<img class="post-image" src="${escapeHtml(g.image_url)}" alt="הפרס">`:''}<span class="tag">🎁 הגרלה</span><h2>${escapeHtml(g.title)}</h2><p>${escapeHtml(g.prize_description||"")}</p><p class="giveaway-deadline">⏰ ההרשמה עד: ${g.ends_at?dateText(g.ends_at):"ללא תאריך סיום"}</p><form class="entry-form" data-giveaway-entry="${escapeHtml(g.id)}"><label>שם מלא<input name="full_name" required maxlength="100" autocomplete="name" placeholder="השם המלא שלך"></label><label>מספר טלפון<input name="phone" required type="tel" inputmode="tel" maxlength="24" autocomplete="tel" placeholder="מספר טלפון"></label><button class="primary-btn full" type="submit">אני רוצה להשתתף בהגרלה</button></form></div>`).join(""):`<div class="empty-state"><div class="empty-icon">🎁</div><h2>אין כרגע הגרלות פעילות</h2><p>כדאי לחזור בקרוב, אולי הפרס הבא יהיה שלכם 💚</p></div>`;
  const manage=$("manageGiveaways"); if(manage)manage.innerHTML=giveaways.map(g=>`<div class="post-card"><h3>${escapeHtml(g.title)}</h3><p>${escapeHtml(g.prize_description||"")}</p><p>נרשמים: ${g.entry_count??"—"}</p><button class="secondary-btn" data-entries="${escapeHtml(g.id)}">צפייה בנרשמים</button> <button class="secondary-btn" data-delete-giveaway="${escapeHtml(g.id)}">מחיקת הגרלה</button></div>`).join("")||"<p>עדיין אין הגרלות.</p>";
}
function render(){
const breaking=posts.filter(p=>p.pinned||p.category==="מבזקים");
$("breakingList").innerHTML=breaking.length?breaking.slice(0,3).map(p=>card(p)).join(""):`<div class="post-card"><p>אין מבזקים חדשים כרגע.</p></div>`;
$("latestList").innerHTML=posts.slice(0,4).map(p=>card(p)).join("");
$("filters").innerHTML=["הכל",...CATEGORIES].map(c=>`<button class="filter ${activeFilter===c?'active':''}" data-filter="${c}">${c}</button>`).join("");
const filtered=activeFilter==="הכל"?posts:posts.filter(p=>p.category===activeFilter);
$("newsList").innerHTML=filtered.length?filtered.map(p=>card(p)).join(""):`<div class="empty-state"><h2>אין עדכונים בקטגוריה</h2><p>כדאי לבדוק שוב בקרוב 💚</p></div>`;
$("manageList").innerHTML=posts.map(p=>card(p,true)).join("")||"<p>עדיין אין פרסומים.</p>";renderGiveaways();
}
function showView(name){currentView=name;document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));$(name+"View").classList.add("active");document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));window.scrollTo({top:0,behavior:"smooth"})}
function openArticle(id){const p=posts.find(x=>x.id===id);if(!p)return;showView("article");$("articleContent").innerHTML=`<div class="post-meta"><span class="tag">${escapeHtml(p.category)}</span><span>${dateText(p.created_at)}</span></div><h1>${escapeHtml(p.title)}</h1>${p.image_url?`<img src="${escapeHtml(p.image_url)}" alt="">`:''}${p.video_url?`<video class="article-video" controls playsinline preload="metadata" src="${escapeHtml(p.video_url)}"></video>`:'' }<p>${escapeHtml(p.body).replace(/\n/g,"<br>")}</p>`}
async function loadPosts(){if(!sbClient){posts=demoPosts;render();return}const {data,error}=await sbClient.from("posts").select("*").order("created_at",{ascending:false});if(error){toast("לא ניתן לטעון עדכונים: "+error.message);posts=demoPosts}else posts=data||[];render()}
async function loadGiveaways(){
 if(!sbClient){giveaways=[];renderGiveaways();return}
 const {data,error}=await sbClient.from("giveaways").select("*").order("created_at",{ascending:false});
 if(error){console.warn("giveaways",error.message);giveaways=[]}else giveaways=data||[];
 if(session){for(const g of giveaways){const {count}=await sbClient.from("giveaway_entries").select("*",{count:"exact",head:true}).eq("giveaway_id",g.id);g.entry_count=count??0}}
 renderGiveaways();
}
async function submitGiveawayEntry(form){
 const fd=new FormData(form),full_name=String(fd.get("full_name")||"").trim(),phone=String(fd.get("phone")||"").trim();
 if(!full_name||!phone){toast("יש למלא שם מלא ומספר טלפון");return}
 const {error}=await sbClient.from("giveaway_entries").insert({giveaway_id:form.dataset.giveawayEntry,full_name,phone});
 if(error){toast(error.code==="23505"?"כבר נרשמתם להגרלה הזאת":"ההרשמה נכשלה: "+error.message);return}
 form.reset();toast("נרשמתם בהצלחה להגרלה! בהצלחה 💚");
}
async function createGiveaway(e){
 e.preventDefault();if(!session||!sbClient){toast("נדרשת התחברות מנהל");return}
 const title=$("giveawayTitle").value.trim(),prize_description=$("giveawayPrize").value.trim(),endValue=$("giveawayEnd").value;
 if(!endValue){toast("יש לבחור תאריך סיום");return} const ends_at=new Date(endValue).toISOString();
 let image_url=null;const file=$("giveawayImage").files[0];
 if(file){const path=`${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const up=await sbClient.storage.from("giveaway-images").upload(path,file);if(up.error){toast("העלאת התמונה נכשלה: "+up.error.message);return}image_url=sbClient.storage.from("giveaway-images").getPublicUrl(path).data.publicUrl}
 const {error}=await sbClient.from("giveaways").insert({title,prize_description,ends_at,image_url});
 if(error){toast("פרסום ההגרלה נכשל: "+error.message);return}$("giveawayForm").reset();await loadGiveaways();toast("ההגרלה פורסמה בהצלחה!");
}
async function showEntries(id){
 const {data,error}=await sbClient.from("giveaway_entries").select("full_name,phone,created_at").eq("giveaway_id",id).order("created_at",{ascending:false});
 if(error){toast("לא ניתן לטעון נרשמים: "+error.message);return}
 alert("רשימת נרשמים:\n\n"+((data||[]).map(x=>`${x.full_name} — ${x.phone}`).join("\n")||"אין נרשמים עדיין"));
}
async function deleteGiveaway(id){if(!confirm("למחוק את ההגרלה ואת ההרשמות אליה?"))return;const {error}=await sbClient.from("giveaways").delete().eq("id",id);if(error){toast("מחיקת ההגרלה נכשלה: "+error.message);return}await loadGiveaways();toast("ההגרלה נמחקה")}
function subscribe(){if(!sbClient)return;if(realtimeChannel)sbClient.removeChannel(realtimeChannel);realtimeChannel=sbClient.channel("public-posts").on("postgres_changes",{event:"*",schema:"public",table:"posts"},loadPosts).subscribe()}
async function refreshSession(){if(!sbClient)return;const {data}=await sbClient.auth.getSession();session=data.session;updateAdminUI()}
function updateAdminUI(){$("adminLogin").classList.toggle("hidden",!!session);$("adminPanel").classList.toggle("hidden",!session);if(session&&sbClient)loadGiveaways()}
async function login(){if(!sbClient){toast("יש להגדיר תחילה Supabase בקובץ config.js");return}const email=$("adminEmail").value,password=$("adminPassword").value;const {error}=await sbClient.auth.signInWithPassword({email,password});if(error){toast("ההתחברות נכשלה: "+error.message);return}await refreshSession();toast("התחברת בהצלחה");}
async function logout(){await sbClient.auth.signOut();session=null;updateAdminUI();toast("התנתקת")}
function resetForm(){$("postForm").reset();$("editId").value="";$("savePostBtn").textContent="פרסום עדכון";$("cancelEditBtn").classList.add("hidden")}
async function savePost(e){e.preventDefault();if(!session||!sbClient){toast("נדרשת התחברות מנהל");return}const id=$("editId").value,title=$("postTitle").value.trim(),body=$("postBody").value.trim(),category=$("postCategory").value,pinned=$("postPinned").checked;let image_url=null;const file=$("postImage").files[0];if(file){const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const path=`${Date.now()}-${safe}`;const up=await sbClient.storage.from("post-images").upload(path,file,{upsert:false});if(up.error){toast("העלאת התמונה נכשלה: "+up.error.message);return}image_url=sbClient.storage.from("post-images").getPublicUrl(path).data.publicUrl}
let video_url=null;const videoFile=$("postVideo").files[0];
if(videoFile){if(!videoFile.type.startsWith("video/")){toast("יש לבחור קובץ וידאו");return}if(videoFile.size>100*1024*1024){toast("הסרטון גדול מדי. גודל מרבי: 100MB");return}const safe=videoFile.name.replace(/[^a-zA-Z0-9._-]/g,"_"),path=`${Date.now()}-${safe}`;const up=await sbClient.storage.from("post-videos").upload(path,videoFile,{upsert:false});if(up.error){toast("העלאת הסרטון נכשלה: "+up.error.message);return}video_url=sbClient.storage.from("post-videos").getPublicUrl(path).data.publicUrl}
const payload={title,body,category,pinned};if(image_url)payload.image_url=image_url;if(video_url)payload.video_url=video_url;
let result;if(id){result=await sbClient.from("posts").update(payload).eq("id",id)}else result=await sbClient.from("posts").insert(payload);
if(result.error){toast("שמירת העדכון נכשלה: "+result.error.message);return}resetForm();await loadPosts();toast(id?"העדכון נשמר":"העדכון פורסם בהצלחה");}
async function editPost(id){const p=posts.find(x=>x.id===id);if(!p)return;$("editId").value=p.id;$("postTitle").value=p.title;$("postBody").value=p.body;$("postCategory").value=p.category;$("postPinned").checked=!!p.pinned;$("savePostBtn").textContent="שמירת שינויים";$("cancelEditBtn").classList.remove("hidden");$("postForm").scrollIntoView({behavior:"smooth"})}
async function deletePost(id){if(!confirm("למחוק את הפרסום לצמיתות?"))return;const {error}=await sbClient.from("posts").delete().eq("id",id);if(error){toast("המחיקה נכשלה: "+error.message);return}await loadPosts();toast("הפרסום נמחק")}
document.addEventListener("click",e=>{const nav=e.target.closest("[data-view]");if(nav)showView(nav.dataset.view);const go=e.target.closest("[data-go]");if(go){if(go.dataset.filter)activeFilter=go.dataset.filter;render();showView(go.dataset.go)}const filter=e.target.closest("[data-filter]");if(filter){activeFilter=filter.dataset.filter;render()}const open=e.target.closest("[data-open]");if(open)openArticle(open.dataset.open);const edit=e.target.closest("[data-edit]");if(edit)editPost(edit.dataset.edit);const del=e.target.closest("[data-delete]");if(del)deletePost(del.dataset.delete);const ent=e.target.closest("[data-entries]");if(ent)showEntries(ent.dataset.entries);const gd=e.target.closest("[data-delete-giveaway]");if(gd)deleteGiveaway(gd.dataset.deleteGiveaway)});
$("giveawayForm").addEventListener("submit",createGiveaway);document.addEventListener("submit",e=>{const f=e.target.closest("[data-giveaway-entry]");if(f){e.preventDefault();submitGiveawayEntry(f)}});
$("loginBtn").addEventListener("click",login);$("logoutBtn").addEventListener("click",logout);$("postForm").addEventListener("submit",savePost);$("cancelEditBtn").addEventListener("click",resetForm);$("backFromArticle").addEventListener("click",()=>showView("news"));
$("enableAlertsBtn").addEventListener("click",async()=>{if(!("Notification"in window)){toast("הדפדפן לא תומך בהתראות");return}const permission=await Notification.requestPermission();$("pushStatus").textContent=permission==="granted"?"ההרשאה להתראות אושרה. נדרש שרת Push כדי לשלוח אותן.":"לא ניתנה הרשאה להתראות."});
$("notificationsBtn").addEventListener("click",()=>showView("alerts"));
if(configured()){sbClient=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);refreshSession();sbClient.auth.onAuthStateChange((_event,s)=>{session=s;updateAdminUI()});loadPosts();loadGiveaways();subscribe()}else{posts=demoPosts;render();updateAdminUI();console.info("Demo mode: configure config.js to connect Supabase")}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
