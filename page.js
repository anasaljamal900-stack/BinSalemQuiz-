module.exports=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bin Salem Quiz</title>
<style>body{font-family:Tahoma;background:#f0f4ff;padding:14px}.card{background:#fff;border-radius:16px;padding:18px;max-width:640px;margin:auto}
h1,h2{color:#2b4acb;text-align:center}input,select{width:100%;padding:11px;margin:5px 0;border:1px solid #ccd;border-radius:10px;box-sizing:border-box}
button{background:#2b4acb;color:#fff;border:0;padding:12px;border-radius:10px;width:100%;margin:5px 0;font-size:15px}
.green{background:#1da851}.orange{background:#f08c00}.red{background:#d33}.opt{background:#eef2ff;color:#123;text-align:right}
.pin{font-size:40px;text-align:center;font-weight:bold;color:#2b4acb;letter-spacing:5px}.msg{text-align:center;font-size:17px}
table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #eee;text-align:right;font-size:14px}
.small{width:auto;padding:6px 12px;font-size:13px}img.qr{display:block;margin:10px auto}</style></head>
<body><div class="card" id="app"></div><script>
let tok=localStorage.t||'',role=localStorage.r||'',myname=localStorage.n||'',pin='',pid='',tm=null,ans=-1;
let pinParam=new URLSearchParams(location.search).get('pin')||'';
const GR=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع'];
const SUB=['قرآن كريم','تربية إسلامية','لغة عربية','لغة إنجليزية','رياضيات','علوم','اجتماعيات','حاسوب'];
const app=document.getElementById('app');
function gradeOpts(sel){return GR.map((g,i)=>'<option value='+(i+1)+(sel==i+1?' selected':'')+'>الصف '+g+'</option>').join('');}
function subOpts(sel){return SUB.map(s=>'<option'+(sel==s?' selected':'')+'>'+s+'</option>').join('');}
async function api(p,m,d){let r=await fetch(p,{method:m||'GET',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tok},body:d?JSON.stringify(d):undefined});return r.json();}
function login(){app.innerHTML='<h1>🏆 Bin Salem Quiz</h1><p class=msg>'+(pinParam?'امسحت رمز مسابقة، سجّل دخولك للانضمام':'تسجيل الدخول')+'</p><input id=u placeholder="رمز الطالب أو admin"><input id=p type=password placeholder="كلمة المرور"><button onclick=doLogin()>دخول</button>';}
async function doLogin(){let r=await api('/api/login','POST',{u:u.value.trim(),p:p.value});if(r.error)return alert(r.error);
tok=r.token;role=r.role;myname=r.name;localStorage.t=tok;localStorage.r=role;localStorage.n=myname;
role=='admin'?admin():student();}
async function admin(){let d=await api('/api/data');if(d.error)return login();
let st=d.students.map(s=>'<tr><td>'+s.name+'</td><td>'+s.code+'</td><td>'+GR[s.grade-1]+'</td><td><button class="red small" onclick="delStudent(\\''+s.code+'\\')">حذف</button></td></tr>').join('');
let qq=d.questions.map((q,i)=>'<tr><td>'+q.t+'</td><td>'+GR[q.grade-1]+'</td><td>'+q.subject+'</td><td><button class="red small" onclick=delQ('+q.id+')>حذف</button></td></tr>').join('');
app.innerHTML='<h1>لوحة التحكم</h1><h2>الطلاب ('+d.students.length+')</h2><table><tr><th>الاسم</th><th>الرمز</th><th>الصف</th><th></th></tr>'+st+'</table>'
+'<input id=sn placeholder="اسم الطالب"><input id=sc placeholder="رمز الطالب (مثال: 1001)"><input id=sp placeholder="كلمة مرور الطالب"><select id=sg>'+gradeOpts(1)+'</select><button onclick=addStudent()>إضافة طالب</button>'
+'<h2>بنك الأسئلة ('+d.questions.length+')</h2><table><tr><th>السؤال</th><th>الصف</th><th>المادة</th><th></th></tr>'+qq+'</table>'
+'<select id=qg>'+gradeOpts(1)+'</select><select id=qsub>'+subOpts()+'</select><input id=qt placeholder="نص السؤال">'
+'<input id=o0 placeholder="الخيار الأول"><input id=o1 placeholder="الخيار الثاني"><input id=o2 placeholder="الخيار الثالث"><input id=o3 placeholder="الخيار الرابع">'
+'<select id=qc><option value=0>الصح: الأول</option><option value=1>الصح: الثاني</option><option value=2>الصح: الثالث</option><option value=3>الصح: الرابع</option></select><button onclick=addQ()>إضافة سؤال</button>'
+'<h2>إنشاء مسابقة مباشرة</h2><select id=cg>'+gradeOpts(1)+'</select><select id=csub>'+subOpts()+'</select><input id=title value="مسابقة اليوم">'
+'<button class=green onclick=create()>إنشاء المسابقة وإظهار QR</button><button class=orange onclick=out()>خروج</button>';}
async function addStudent(){let r=await api('/api/students','POST',{name:sn.value.trim(),code:sc.value.trim(),pass:sp.value,grade:+sg.value});if(r.error)return alert(r.error);admin();}
async function delStudent(code){if(!confirm('حذف هذا الطالب؟'))return;await api('/api/students/del','POST',{code:code});admin();}
async function addQ(){let r=await api('/api/qs','POST',{grade:+qg.value,subject:qsub.value,t:qt.value,o:[o0.value,o1.value,o2.value,o3.value],c:+qc.value});if(r.error)return alert(r.error);admin();}
async function delQ(id){if(!confirm('حذف هذا السؤال؟'))return;await api('/api/qs/del','POST',{id:id});admin();}
async function create(){let r=await api('/api/create','POST',{grade:+cg.value,subject:csub.value,title:title.value});if(r.error)return alert(r.error);pin=r.pin;host();}
function board(pl){return '<h2>🏆 الترتيب</h2><table>'+pl.slice().sort((a,b)=>b.score-a.score).map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+x.name+'</td><td>'+x.score+'</td></tr>').join('')+'</table>';}
function host(){clearInterval(tm);let link=location.origin+'/?pin='+pin;
let qr='https://api.qrserver.com/v1/create-qr-code/?size=220x220&data='+encodeURIComponent(link);
let draw=async()=>{let s=await api('/api/z/'+pin+'/state');let h='<h1>'+s.title+'</h1><p class=msg>الصف '+GR[s.grade-1]+' - '+s.subject+'</p>';
if(s.st=='lobby')h+='<p class=msg>امسح الرمز للدخول</p><img class=qr src="'+qr+'"><div class=pin>'+pin+'</div>';
h+='<p class=msg>المنضمون: '+s.players.length+'</p>';
if(s.st=='lobby')h+='<button class=green onclick="act(\\'start\\')">بدء المسابقة</button>';
if(s.st=='q')h+='<h2>السؤال '+(s.i+1)+' من '+s.total+'</h2><p class=msg>'+s.q.t+'</p><p class=msg>أجاب '+s.done+' من '+s.players.length+'</p><button onclick="act(\\'next\\')">'+(s.i+1<s.total?'التالي':'إنهاء وعرض الترتيب')+'</button>';
if(s.st=='end')h+=board(s.players)+'<button onclick=admin()>عودة للوحة التحكم</button>';app.innerHTML=h;};draw();tm=setInterval(draw,2000);}
async function act(a){await api('/api/z/'+pin+'/'+a,'POST',{});host();}
function student(){app.innerHTML='<h1>أهلًا '+myname+'</h1>'+(pinParam
?'<p class=msg>مسابقة رقم '+pinParam+'</p><button class=green onclick="join(\\''+pinParam+'\\')">انضمام للمسابقة</button>'
:'<input id=pn placeholder="رمز المسابقة" inputmode=numeric><button class=green onclick=join(pn.value.trim())>انضمام</button>')
+'<button class=orange onclick=out()>خروج</button>';}
async function join(p){pin=p;let r=await api('/api/z/'+pin+'/join','POST',{});if(r.error)return alert(r.error);pid=r.pid;ans=-1;play();}
function play(){clearInterval(tm);let draw=async()=>{let s=await api('/api/z/'+pin+'/state');if(s.error){clearInterval(tm);return student();}
if(s.st=='lobby')app.innerHTML='<h1>'+s.title+'</h1><p class=msg>⏳ بانتظار البدء... المنضمون: '+s.players.length+'</p>';
else if(s.st=='q'){if(ans==s.i)return;app.innerHTML='<h2>السؤال '+(s.i+1)+' من '+s.total+'</h2><p class=msg>'+s.q.t+'</p>'+s.q.o.map((o,i)=>'<button class=opt onclick="answer('+i+','+s.i+')">'+o+'</button>').join('');}
else{clearInterval(tm);app.innerHTML=board(s.players)+'<button onclick=student()>عودة</button>';}};draw();tm=setInterval(draw,1500);}
async function answer(i,idx){ans=idx;let r=await api('/api/z/'+pin+'/answer','POST',{pid:pid,choice:i});app.innerHTML='<p class=msg>'+(r.ok?'🎉 صحيحة! +1000':'❌ خاطئة')+'<br>بانتظار التالي...</p>';}
function out(){localStorage.clear();tok='';clearInterval(tm);login();}
tok&&role=='admin'?admin():tok?student():login();
</script></body></html>`;
