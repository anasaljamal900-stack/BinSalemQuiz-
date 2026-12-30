module.exports=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bin Salem Quiz</title>
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#46178f">
<link rel="icon" href="/icon-192.png">
<link rel="apple-touch-icon" href="/icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"><\/script>
<style>body{font-family:sans-serif;background:#46178f;color:#fff;margin:0;padding:16px;text-align:center}
.box{background:#fff;color:#222;border-radius:14px;padding:18px;max-width:560px;margin:14px auto;text-align:right}
input,select,button,textarea{width:100%;padding:13px;margin:6px 0;font-size:17px;border-radius:9px;box-sizing:border-box;font-family:sans-serif}
button{background:#26890c;color:#fff;border:0;font-weight:bold;cursor:pointer}
.dark{background:#333}.red{background:#e21b3c}.blue{background:#1368ce}.gray{background:#888}
.role{display:flex;gap:8px}.role button{background:#ddd;color:#333}.role button.on{background:#1368ce;color:#fff}
.opt{color:#fff;text-align:right}.o0{background:#e21b3c}.o1{background:#1368ce}.o2{background:#d89e00}.o3{background:#26890c}
.row{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #eee;padding:8px 0;gap:6px;flex-wrap:wrap}
.row button{width:auto;padding:7px 12px;font-size:14px;margin:2px}
.chk{display:inline-block;background:#eee;border-radius:20px;padding:8px 14px;margin:4px;cursor:pointer}
.chk input{width:auto;margin:0 0 0 6px}
.timer{font-size:34px;font-weight:bold;color:#e21b3c;text-align:center}
.ans{background:#f4f4ff;border-radius:10px;padding:10px;margin:8px 0}
#qr{display:flex;justify-content:center;margin:12px}
table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px;text-align:center}
@media print{body{background:#fff}.noprint{display:none}}</style></head>
<body><h1>🏆 Bin Salem Quiz</h1><div id="app"></div>
<script>
let app=document.getElementById('app'),tok=localStorage.tok||'',role=localStorage.role||'',
myName=localStorage.myName||'',D=null,tm=null,pin='',pid='',answered=-1,loginRole='admin',
hostPlayers=[],autoMoved=-1,allSubjects=[],installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
async function installApp(){if(installPrompt){installPrompt.prompt();
let r=await installPrompt.userChoice;
if(r.outcome=='accepted')alert('تم تثبيت التطبيق، بتلقاه في شاشة جوالك الرئيسية');
installPrompt=null;}
else alert('إذا ما ظهر التثبيت: افتح قائمة النقاط الثلاث في المتصفح واختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية');}
const grades=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع'];
const subjects=['رياضيات','لغة عربية','قرآن كريم','علوم','لغة إنجليزية','اجتماعيات'];
const roleNames=['مدير','مدرس','طالب'],roleKeys=['admin','teacher','student'];
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
async function api(p,m,b){let r=await fetch(p,{method:m||'GET',
headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},
body:b?JSON.stringify(b):undefined});let d=await r.json().catch(()=>({}));
if(!r.ok)throw new Error(d.error||'حدث خطأ');return d;}
function gradeOpts(sel){return grades.map((g,i)=>'<option value="'+(i+1)+'"'+(sel==i+1?' selected':'')+'>الصف '+g+'</option>').join('');}
function subjOpts(list){return (list||subjects).map(s=>'<option>'+s+'</option>').join('');}
function fmtDate(d){return d?new Date(d).toLocaleString('ar'):'بدون موعد محدد';}
function setRole(i){loginRole=roleKeys[i];loginView();}
function loginView(){clearInterval(tm);
app.innerHTML='<div class="box"><h2>تسجيل الدخول</h2><div class="role">'+
roleNames.map((n,i)=>'<button class="'+(loginRole==roleKeys[i]?'on':'')+'" onclick="setRole('+i+')">'+n+'</button>').join('')+
'</div><input id="u" placeholder="الرمز"><input id="p" type="password" placeholder="كلمة المرور">'+
'<button onclick="doLogin()">دخول</button>'+
'<button class="blue" onclick="installApp()">📲 تثبيت التطبيق على الجوال</button></div>';}
async function doLogin(){try{let d=await api('/api/login','POST',
{u:u.value.trim(),p:p.value,role:loginRole});
tok=d.token;role=d.role;myName=d.name;
localStorage.tok=tok;localStorage.role=role;localStorage.myName=myName;
let q=new URLSearchParams(location.search).get('pin');
if(role=='student'){studentHome();if(q){document.getElementById('pin').value=q;join();}}
else staff();}catch(e){alert(e.message);}}
function logout(){tok='';role='';localStorage.clear();history.replaceState({},'',location.pathname);loginView();}
async function staff(){clearInterval(tm);
try{D=await api('/api/data');}catch(e){return loginView();}
allSubjects=D.subjects||subjects;
let mySubs=D.mySubjects||allSubjects;
let h='<div class="box"><h2>'+(role=='admin'?'لوحة المدير':'لوحة المدرس')+' - '+esc(myName)+'</h2>'+
(role=='teacher'?'<p>موادي: '+esc(mySubs.join('، '))+'</p>':'')+
'<button class="red" onclick="logout()">خروج</button></div>';
if(role=='admin'){
h+='<div class="box"><h3>المواد الدراسية ('+allSubjects.length+')</h3>'+
allSubjects.map((s,i)=>'<div class="row"><span>'+(i+1)+'. '+esc(s)+'</span>'+
'<button class="red" onclick="delSubject('+i+')">حذف</button></div>').join('')+
'<input id="newsub" placeholder="اسم مادة جديدة، مثال: حاسوب">'+
'<button onclick="addSubject()">إضافة مادة</button></div>';
h+='<div class="box"><h3>المدرسون والمدرسات ('+D.teachers.length+')</h3>'+
D.teachers.map((t,i)=>'<div class="row"><span><b>'+(i+1)+'.</b> '+(t.gender=='أنثى'?'مدرسة':'مدرس')+': '+esc(t.name)+' - '+esc(t.code)+'<br>'+esc((t.subjects||[]).join('، '))+(t.locked?' 🔒 محظور':(t.fails?' - محاولات خاطئة: '+t.fails+' من 12':''))+'</span><span>'+
(t.locked?'<button class="dark" onclick="unlock(1,'+i+')">فك الحظر</button> ':'')+
'<button class="gray" onclick="card(1,'+i+')">بطاقة</button> '+
'<button class="blue" onclick="editTeacher('+i+')">تعديل</button> '+
'<button class="red" onclick="delTeacher('+i+')">حذف</button></span></div>').join('')+
'<input id="tn" placeholder="اسم المدرس أو المدرسة"><input id="tc" placeholder="الرمز">'+
'<input id="tp" placeholder="كلمة المرور"><p>اختر المواد التي يدرّسها:</p>'+
allSubjects.map((s,i)=>'<label class="chk"><input type="checkbox" class="tsubj" value="'+i+'">'+esc(s)+'</label>').join('')+
'<select id="tg"><option>ذكر</option><option>أنثى</option></select>'+
'<button onclick="addTeacher()">إضافة مدرس / مدرسة</button></div>';}
h+='<div class="box"><h3>الطلاب ('+D.students.length+')</h3>'+
D.students.map((s,i)=>'<div class="row"><span><b>'+(i+1)+'.</b> '+esc(s.name)+' - '+esc(s.code)+' - الصف '+grades[s.grade-1]+(s.locked?' 🔒 محظور':(s.fails?' - محاولات خاطئة: '+s.fails+' من 12':''))+'</span><span>'+
(s.locked&&role=='admin'?'<button class="dark" onclick="unlock(0,'+i+')">فك الحظر</button> ':'')+
'<button class="gray" onclick="card(0,'+i+')">بطاقة</button> '+
'<button class="blue" onclick="editStudent('+i+')">تعديل</button> '+
(role=='admin'?'<button class="red" onclick="delStudent('+i+')">حذف</button>':'')+'</span></div>').join('')+
'<input id="sn" placeholder="اسم الطالب"><input id="sc" placeholder="رمز الطالب">'+
'<input id="sp" placeholder="كلمة مرور الطالب"><select id="sg">'+gradeOpts(1)+'</select>'+
'<button onclick="addStudent()">إضافة طالب</button>'+
'<p>استيراد من إكسل: أعمدة الاسم، الرمز، كلمة المرور، الصف</p>'+
'<input type="file" accept=".xlsx,.xls,.csv" onchange="importExcel(this)"></div>';
h+='<div class="box"><h3>الأسئلة ('+D.questions.length+')</h3>'+
D.questions.map((q,i)=>'<div class="row"><span>الصف '+grades[q.grade-1]+' - '+esc(q.subject)+': '+esc(q.t)+'</span><span>'+
'<button class="blue" onclick="editQ('+i+')">تعديل</button> '+
'<button class="red" onclick="delQ('+q.id+')">حذف</button></span></div>').join('')+
'<select id="qg">'+gradeOpts(1)+'</select><select id="qs2">'+subjOpts(mySubs)+'</select>'+
'<input id="qt" placeholder="نص السؤال">'+
['أدخل الخيار الأول','أدخل الخيار الثاني','أدخل الخيار الثالث','أدخل الخيار الرابع']
.map((x,i)=>'<input id="qo'+i+'" placeholder="'+x+'">').join('')+
'<select id="qc">'+[0,1,2,3].map(i=>'<option value="'+i+'">أدخل الإجابة الصحيحة: الخيار '+(i+1)+'</option>').join('')+'</select>'+
'<button onclick="addQ()">حفظ السؤال</button></div>';
h+='<div class="box"><h3>📚 الواجبات المنزلية ('+(D.homeworks||[]).length+')</h3>'+
(D.homeworks||[]).map((hw,i)=>{
let codes=Object.keys(hw.answers||{});
return '<div class="ans"><b>'+esc(hw.title)+'</b> - '+esc(hw.subject)+' - الصف '+grades[hw.grade-1]+
'<br>المدرس: '+esc(hw.teacherName)+'<br>موعد التسليم: '+fmtDate(hw.deadline)+
'<br>السؤال: '+esc(hw.question)+'<br>الإجابات المستلمة: '+codes.length+
codes.map((code,j)=>{let a=hw.answers[code];
return '<div class="row"><span>'+(j+1)+'. '+esc(a.name)+' ('+esc(code)+')<br>'+esc(a.text)+
'<br><small>'+esc(a.at)+'</small>'+
(a.score!==null&&a.score!==undefined&&a.score!==''?'<br><b>الدرجة: '+esc(a.score)+'</b>'+(a.feedback?' - '+esc(a.feedback):''):'<br>لم تُصحّح بعد')+
'</span><button class="blue" onclick="gradeAnswer('+i+','+j+')">تصحيح ووضع درجة</button></div>';}).join('')+
'<button class="red" onclick="delHomework('+i+')">حذف الواجب</button></div>';}).join('')+
'<input id="htitle" placeholder="عنوان الواجب">'+
'<select id="hsubj">'+subjOpts(mySubs)+'</select><select id="hgrade">'+gradeOpts(1)+'</select>'+
'<textarea id="hq" rows="3" placeholder="نص سؤال الواجب"></textarea>'+
'<p>موعد التسليم (اتركه فارغًا للإجابة في أي وقت):</p>'+
'<input id="hdead" type="datetime-local">'+
'<button onclick="addHomework()">نشر الواجب للطلاب</button></div>';
h+='<div class="box"><h3>إنشاء مسابقة</h3><input id="ct" placeholder="عنوان المسابقة">'+
'<select id="cg">'+gradeOpts(1)+'</select><select id="cs">'+subjOpts(mySubs)+'</select>'+
'<p>زمن كل سؤال:</p><select id="ctime">'+
'<option value="0">بدون مؤقّت</option><option value="10">10 ثوانٍ</option>'+
'<option value="20" selected>20 ثانية</option><option value="30">30 ثانية</option>'+
'<option value="60">60 ثانية</option></select>'+
'<button class="dark" onclick="createQuiz()">إنشاء المسابقة وإظهار QR</button></div>';
h+='<div class="box"><h3>النتائج المحفوظة ('+D.results.length+')</h3>'+
(D.results.length?D.results.map((r,i)=>'<div class="row"><span>'+esc(r.title)+' - الصف '+grades[r.grade-1]+' - '+esc(r.subject)+'<br>'+esc(r.date)+'</span>'+
'<button class="blue" onclick="showResult('+i+')">عرض / PDF</button></div>').join(''):'لا توجد نتائج بعد')+'</div>';
app.innerHTML=h;}
async function addSubject(){try{await api('/api/subjects','POST',{name:newsub.value});
alert('تمت إضافة المادة');staff();}catch(e){alert(e.message);}}
async function delSubject(i){if(confirm('حذف مادة '+allSubjects[i]+'؟')){
try{await api('/api/subjects/del','POST',{name:allSubjects[i]});staff();}
catch(e){alert(e.message);}}}
async function addTeacher(){let subs=[...document.querySelectorAll('.tsubj:checked')]
.map(x=>allSubjects[+x.value]);
try{await api('/api/teachers','POST',
{name:tn.value,code:tc.value.trim(),pass:tp.value,subjects:subs,gender:tg.value});staff();}
catch(e){alert(e.message);}}
async function editTeacher(i){let t=D.teachers[i];
let name=prompt('اسم المدرس أو المدرسة',t.name);if(name===null)return;
let code=prompt('الرمز',t.code);if(code===null)return;
let subs=prompt('المواد، افصل بينها بفاصلة',(t.subjects||[]).join('، '));if(subs===null)return;
let gender=prompt('الجنس: ذكر أو أنثى',t.gender);if(gender===null)return;
let pass=prompt('كلمة مرور جديدة، أو اتركها فارغة للإبقاء على الحالية','');if(pass===null)return;
try{await api('/api/teachers/edit','POST',{oldCode:t.code,name:name,code:code.trim(),
subjects:subs.split(/[،,]/).map(x=>x.trim()).filter(x=>x),gender:gender,pass:pass});
alert('تم حفظ التعديل');staff();}catch(e){alert(e.message);}}
async function delTeacher(i){if(confirm('حذف هذا الحساب؟')){
await api('/api/teachers/del','POST',{code:D.teachers[i].code});staff();}}
async function addStudent(){try{await api('/api/students','POST',
{name:sn.value,code:sc.value.trim(),pass:sp.value,grade:sg.value});staff();}catch(e){alert(e.message);}}
async function editStudent(i){let s=D.students[i];
let name=prompt('اسم الطالب',s.name);if(name===null)return;
let code=prompt('رمز الطالب',s.code);if(code===null)return;
let grade=prompt('الصف من 1 إلى 9',s.grade);if(grade===null)return;
let pass=prompt('كلمة مرور جديدة، أو اتركها فارغة للإبقاء على الحالية','');if(pass===null)return;
try{await api('/api/students/edit','POST',{oldCode:s.code,name:name,code:code.trim(),grade:grade,pass:pass});
alert('تم حفظ التعديل');staff();}catch(e){alert(e.message);}}
async function delStudent(i){if(confirm('حذف هذا الطالب؟')){
await api('/api/students/del','POST',{code:D.students[i].code});staff();}}
async function unlock(type,i){if(confirm('فك الحظر عن هذا الحساب؟')){
try{let p=type?D.teachers[i]:D.students[i];
await api('/api/unlock','POST',{type:type?'teacher':'student',code:p.code});
alert('تم فك الحظر');staff();}catch(e){alert(e.message);}}}
function importExcel(inp){let f=inp.files[0];if(!f)return;
let rd=new FileReader();
rd.onload=async e=>{try{let wb=XLSX.read(new Uint8Array(e.target.result),{type:'array'});
let rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
let list=rows.map(r=>{let g=String(r['الصف']||r.grade||'1');
let gi=grades.findIndex(x=>g.includes(x))+1;
return{name:r['الاسم']||r.name||'',code:r['الرمز']||r.code||'',
pass:r['كلمة المرور']||r.pass||r.password||'',grade:parseInt(g)||gi||1};});
let d=await api('/api/students/import','POST',{list:list});
alert('تمت إضافة '+d.added+' طالبًا، وتم تخطي '+d.skipped);staff();
}catch(err){alert('تعذر قراءة الملف: '+err.message);}};
rd.readAsArrayBuffer(f);}
async function addQ(){try{await api('/api/qs','POST',{grade:qg.value,subject:qs2.value,t:qt.value,
o:[qo0.value,qo1.value,qo2.value,qo3.value],c:qc.value});staff();}catch(e){alert(e.message);}}
async function editQ(i){let q=D.questions[i];
let t=prompt('أدخل نص السؤال',q.t);if(t===null)return;
let labels=['أدخل الخيار الأول','أدخل الخيار الثاني','أدخل الخيار الثالث','أدخل الخيار الرابع'];
let o=[];for(let k=0;k<4;k++){let v=prompt(labels[k],q.o[k]);if(v===null)return;o.push(v);}
let c=prompt('أدخل الإجابة الصحيحة (رقم الخيار من 1 إلى 4)',q.c+1);if(c===null)return;
let grade=prompt('الصف من 1 إلى 9',q.grade);if(grade===null)return;
let subject=prompt('المادة',q.subject);if(subject===null)return;
try{await api('/api/qs/edit','POST',{id:q.id,t:t,o:o,c:+c-1,grade:grade,subject:subject});
alert('تم حفظ التعديل');staff();}catch(e){alert(e.message);}}
async function delQ(id){if(confirm('حذف هذا السؤال؟')){await api('/api/qs/del','POST',{id:id});staff();}}
async function addHomework(){try{await api('/api/homework','POST',
{title:htitle.value,subject:hsubj.value,grade:hgrade.value,question:hq.value,deadline:hdead.value});
alert('تم نشر الواجب');staff();}catch(e){alert(e.message);}}
async function delHomework(i){if(confirm('حذف هذا الواجب وإجاباته؟')){
await api('/api/homework/del','POST',{id:D.homeworks[i].id});staff();}}
async function gradeAnswer(i,j){let hw=D.homeworks[i];
let code=Object.keys(hw.answers)[j],a=hw.answers[code];
let score=prompt('درجة الطالب '+a.name+'، مثال: 9 من 10',a.score||'');if(score===null)return;
let feedback=prompt('ملاحظة للطالب (اختياري)',a.feedback||'');if(feedback===null)return;
try{await api('/api/homework/grade','POST',{id:hw.id,code:code,score:score,feedback:feedback});
alert('تم إرسال الدرجة للطالب');staff();}catch(e){alert(e.message);}}
let cardType=0,cardIndex=0;
function cardHTML(type,p){return '<div style="width:340px;max-width:92vw;margin:10px auto;background:linear-gradient(135deg,#46178f,#1368ce);color:#fff;border-radius:16px;padding:16px;text-align:center;page-break-inside:avoid">'+
'<div style="font-weight:bold">🏆 Bin Salem Quiz</div>'+
(p.photo?'<img src="'+p.photo+'" style="width:90px;height:90px;border-radius:50%;object-fit:cover;border:3px solid #fff;margin:10px">'
:'<div style="font-size:64px;margin:6px">👤</div>')+
'<h2 style="margin:4px">'+esc(p.name)+'</h2>'+
'<div>'+(type?(p.gender=='أنثى'?'مدرسة':'مدرس')+' - '+esc((p.subjects||[]).join('، ')):'طالب - الصف '+grades[p.grade-1])+'</div>'+
'<div style="background:#fff;color:#222;border-radius:10px;padding:8px;margin-top:10px">الرمز: <b>'+esc(p.code)+'</b><br>كلمة المرور: <b>'+esc(p.pass)+'</b></div></div>';}
function card(type,i){cardType=type;cardIndex=i;
let p=type?D.teachers[i]:D.students[i];
app.innerHTML=cardHTML(type,p)+
'<div class="box noprint"><p>إضافة أو تغيير الصورة الشخصية:</p>'+
'<input type="file" accept="image/*" onchange="uploadPhoto(this)">'+
'<button class="blue" onclick="window.print()">طباعة البطاقة</button>'+
'<button class="dark" onclick="allCards()">طباعة كل بطاقات '+(type?'المدرسين والمدرسات':'الطلاب')+'</button>'+
'<button class="gray" onclick="staff()">عودة للوحة التحكم</button></div>';}
function allCards(){let list=cardType?D.teachers:D.students;
app.innerHTML=list.map(p=>cardHTML(cardType,p)).join('')+
'<div class="box noprint"><button class="blue" onclick="window.print()">طباعة الكل</button>'+
'<button class="gray" onclick="staff()">عودة للوحة التحكم</button></div>';}
function uploadPhoto(inp){let f=inp.files[0];if(!f)return;
let img=new Image();img.onload=async()=>{let c=document.createElement('canvas');
let s=Math.min(1,240/img.width);c.width=img.width*s;c.height=img.height*s;
c.getContext('2d').drawImage(img,0,0,c.width,c.height);
let p=cardType?D.teachers[cardIndex]:D.students[cardIndex];
try{let ph=c.toDataURL('image/jpeg',0.8);
await api('/api/photo','POST',{type:cardType?'teacher':'student',code:p.code,photo:ph});
p.photo=ph;card(cardType,cardIndex);}catch(e){alert(e.message);}};
img.src=URL.createObjectURL(f);}
function showResult(i){let r=D.results[i];
app.innerHTML='<div class="box"><h2>'+esc(r.title)+'</h2>'+
'<p>الصف '+grades[r.grade-1]+' - '+esc(r.subject)+'<br>'+esc(r.date)+'</p>'+
'<table><tr><th>الترتيب</th><th>الطالب</th><th>الرمز</th><th>النقاط</th></tr>'+
r.players.map((p,k)=>'<tr><td>'+(k+1)+'</td><td>'+esc(p.name)+'</td><td>'+esc(p.code)+'</td><td>'+p.score+'</td></tr>').join('')+
'</table><button class="noprint blue" onclick="window.print()">طباعة / حفظ PDF</button>'+
'<button class="noprint gray" onclick="staff()">عودة للوحة التحكم</button></div>';}
async function createQuiz(){try{let d=await api('/api/create','POST',
{title:ct.value,grade:cg.value,subject:cs.value,time:ctime.value});
pin=d.pin;autoMoved=-1;host();}catch(e){alert(e.message);}}
function board(pl){return pl.slice().sort((a,b)=>b.score-a.score)
.map((p,i)=>'<div class="row"><span>'+(i+1)+'. '+esc(p.name)+'</span><b>'+p.score+'</b></div>').join('');}
function playerRows(){return hostPlayers.map((p,i)=>'<div class="row"><span>'+esc(p.name)+
' - '+p.score+'</span><button class="red" onclick="kickPlayer('+i+')">طرد</button></div>').join('');}
async function kickPlayer(i){let p=hostPlayers[i];
if(confirm('طرد الطالب '+p.name+' من المسابقة؟')){
try{await api('/api/z/'+pin+'/kick','POST',{code:p.code});hostDraw();}
catch(e){alert(e.message);}}}
function host(){clearInterval(tm);hostDraw();tm=setInterval(hostDraw,1000);}
async function hostDraw(){try{let s=await api('/api/z/'+pin+'/state');
hostPlayers=s.players;let h='<div class="box">';
if(s.st=='lobby'){h+='<h2>'+esc(s.title)+'</h2><p>رمز المسابقة:</p><h1>'+pin+'</h1><div id="qr"></div>'+
'<p>المنضمون: '+s.players.length+(s.time?' - زمن السؤال: '+s.time+' ثانية':'')+'</p>'+playerRows()+
'<button onclick="act(1)">بدء المسابقة</button>';}
else if(s.st=='q'){
if(s.time&&s.remain<=0&&autoMoved!=s.i){autoMoved=s.i;act(0);return;}
h+='<p>السؤال '+(s.i+1)+' من '+s.total+' - أجاب '+s.done+' من '+s.players.length+'</p>'+
(s.time?'<div class="timer">⏱ '+s.remain+'</div>':'')+
'<h2>'+esc(s.q.t)+'</h2>'+s.q.o.map((o,i)=>'<button class="opt o'+i+'">'+esc(o)+'</button>').join('')+
playerRows()+
'<button class="dark" onclick="act(0)">'+(s.i+1<s.total?'السؤال التالي':'إنهاء وعرض الترتيب')+'</button>';}
else h+='<h2>🏆 الترتيب النهائي</h2>'+board(s.players)+
'<button onclick="clearInterval(tm);staff()">عودة للوحة التحكم</button>';
app.innerHTML=h+'</div>';
if(s.st=='lobby')new QRCode(document.getElementById('qr'),
{text:location.origin+'/?pin='+pin,width:200,height:200});
}catch(e){clearInterval(tm);alert(e.message);staff();}}
async function act(n){await api('/api/z/'+pin+'/'+(n?'start':'next'),'POST',{});hostDraw();}
async function studentHome(){clearInterval(tm);
let h='<div class="box"><h2>أهلًا '+esc(myName)+'</h2>'+
'<input id="pin" inputmode="numeric" placeholder="رمز المسابقة">'+
'<button onclick="join()">انضمام للمسابقة</button>'+
'<button class="red" onclick="logout()">خروج</button></div>';
try{let d=await api('/api/myhomework');
h+='<div class="box"><h3>📚 واجباتي المنزلية ('+d.homeworks.length+')</h3>'+
(d.homeworks.length?d.homeworks.map(hw=>{
let graded=hw.mine&&hw.mine.score!==null&&hw.mine.score!==undefined&&hw.mine.score!=='';
return '<div class="ans"><b>'+esc(hw.title)+'</b> - '+esc(hw.subject)+
'<br>المدرس: '+esc(hw.teacherName)+'<br>موعد التسليم: '+fmtDate(hw.deadline)+
'<br>السؤال: '+esc(hw.question)+
(graded?'<br><b>الدرجة: '+esc(hw.mine.score)+'</b>'+(hw.mine.feedback?'<br>ملاحظة المدرس: '+esc(hw.mine.feedback):'')
:'<textarea id="hwans'+hw.id+'" rows="3" placeholder="اكتب إجابتك هنا">'+
(hw.mine?esc(hw.mine.text):'')+'</textarea>'+
'<button onclick="submitHomework('+hw.id+')">'+(hw.mine?'تعديل الإجابة وإعادة الإرسال':'إرسال الإجابة')+'</button>'+
(hw.mine?'<p>تم إرسال إجابتك، بانتظار تصحيح المدرس</p>':''))+
'</div>';}).join(''):'لا توجد واجبات لصفك بعد')+'</div>';
}catch(e){}
app.innerHTML=h;}
async function submitHomework(id){
try{let txt=document.getElementById('hwans'+id).value;
await api('/api/homework/answer','POST',{id:id,text:txt});
alert('تم إرسال إجابتك للمدرس');studentHome();}
catch(e){alert(e.message);}}
async function join(){pin=document.getElementById('pin').value.trim();
try{let d=await api('/api/z/'+pin+'/join','POST',{});pid=d.pid;answered=-1;
clearInterval(tm);draw();tm=setInterval(draw,1000);}catch(e){alert(e.message);}}
async function draw(){try{let s=await api('/api/z/'+pin+'/state?pid='+pid);
let h='<div class="box">';
if(s.kicked){clearInterval(tm);
h+='<h2>🚫 تم طردك من هذه المسابقة</h2>'+
'<button onclick="studentHome()">عودة</button>';}
else if(s.st=='lobby')h+='<h2>'+esc(s.title)+'</h2><p>بانتظار البدء... المنضمون: '+s.players.length+'</p>';
else if(s.st=='q'){
if(answered==s.i)h+='<h2>تم استلام إجابتك ✅</h2><p>بانتظار السؤال التالي...</p>';
else if(s.time&&s.remain<=0)h+='<h2>⏰ انتهى الوقت</h2><p>بانتظار السؤال التالي...</p>';
else h+='<p>السؤال '+(s.i+1)+' من '+s.total+'</p>'+
(s.time?'<div class="timer">⏱ '+s.remain+'</div>':'')+
'<h2>'+esc(s.q.t)+'</h2>'+
s.q.o.map((o,i)=>'<button class="opt o'+i+'" onclick="answer('+i+','+s.i+')">'+esc(o)+'</button>').join('');}
else{clearInterval(tm);h+='<h2>🏆 الترتيب النهائي</h2>'+board(s.players)+
'<button onclick="studentHome()">عودة</button>';}
app.innerHTML=h+'</div>';}catch(e){clearInterval(tm);alert(e.message);studentHome();}}
async function answer(i,qi){try{let d=await api('/api/z/'+pin+'/answer','POST',{pid:pid,choice:i});
answered=qi;alert(d.ok?'إجابة صحيحة 🎉 +'+d.pts:'إجابة خاطئة');draw();}
catch(e){alert(e.message);draw();}}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js');
if(tok&&role=='student')studentHome();
else if(tok&&(role=='admin'||role=='teacher'))staff();
else loginView();
<\/script></body></html>`;
