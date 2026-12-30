module.exports=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bin Salem Quiz</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"><\/script>
<style>body{font-family:sans-serif;background:#46178f;color:#fff;margin:0;padding:16px;text-align:center}
.box{background:#fff;color:#222;border-radius:14px;padding:18px;max-width:560px;margin:14px auto;text-align:right}
input,select,button{width:100%;padding:13px;margin:6px 0;font-size:17px;border-radius:9px;box-sizing:border-box}
button{background:#26890c;color:#fff;border:0;font-weight:bold;cursor:pointer}
.dark{background:#333}.red{background:#e21b3c}.blue{background:#1368ce}.gray{background:#888}
.role{display:flex;gap:8px}.role button{background:#ddd;color:#333}.role button.on{background:#1368ce;color:#fff}
.opt{color:#fff;text-align:right}.o0{background:#e21b3c}.o1{background:#1368ce}.o2{background:#d89e00}.o3{background:#26890c}
.row{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #eee;padding:8px 0;gap:6px;flex-wrap:wrap}
.row button{width:auto;padding:7px 12px;font-size:14px;margin:2px}
#qr{display:flex;justify-content:center;margin:12px}
table{width:100%;border-collapse:collapse}td,th{border:1px solid #ccc;padding:8px;text-align:center}
@media print{body{background:#fff}.noprint{display:none}}</style></head>
<body><h1>🏆 Bin Salem Quiz</h1><div id="app"></div>
<script>
let app=document.getElementById('app'),tok=localStorage.tok||'',role=localStorage.role||'',
myName=localStorage.myName||'',D=null,tm=null,pin='',pid='',answered=-1,loginRole='admin';
const grades=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع'];
const subjects=['رياضيات','لغة عربية','قرآن كريم','علوم','لغة إنجليزية','اجتماعيات'];
const roleNames=['مدير','مدرس','طالب'],roleKeys=['admin','teacher','student'];
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
async function api(p,m,b){let r=await fetch(p,{method:m||'GET',
headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},
body:b?JSON.stringify(b):undefined});let d=await r.json().catch(()=>({}));
if(!r.ok)throw new Error(d.error||'حدث خطأ');return d;}
function gradeOpts(sel){return grades.map((g,i)=>'<option value="'+(i+1)+'"'+(sel==i+1?' selected':'')+'>الصف '+g+'</option>').join('');}
function subjOpts(sel){return subjects.map(s=>'<option'+(sel==s?' selected':'')+'>'+s+'</option>').join('');}
function setRole(i){loginRole=roleKeys[i];loginView();}
function loginView(){clearInterval(tm);
app.innerHTML='<div class="box"><h2>تسجيل الدخول</h2><div class="role">'+
roleNames.map((n,i)=>'<button class="'+(loginRole==roleKeys[i]?'on':'')+'" onclick="setRole('+i+')">'+n+'</button>').join('')+
'</div><input id="u" placeholder="الرمز"><input id="p" type="password" placeholder="كلمة المرور">'+
'<button onclick="doLogin()">دخول</button></div>';}
async function doLogin(){try{let d=await api('/api/login','POST',
{u:u.value.trim(),p:p.value,role:loginRole});
tok=d.token;role=d.role;myName=d.name;
localStorage.tok=tok;localStorage.role=role;localStorage.myName=myName;
let q=new URLSearchParams(location.search).get('pin');
if(role=='student'){studentHome();if(q){document.getElementById('pin').value=q;join();}}
else staff();}catch(e){alert(e.message);}}
function logout(){tok='';role='';localStorage.clear();history.replaceState({},'',location.pathname);loginView();}
async function staff(){clearInterval(tm);
try{D=await
