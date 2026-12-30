const http = require('http');
const crypto = require('crypto');
const PORT = process.env.PORT || 3000;

const users = {
  admin: { password: 'admin123', role: 'admin', name: 'المدير' },
  student: { password: '1234', role: 'student', name: 'طالب' }
};
const sessions = {};
let questions = [
  { id: 1, text: 'ما عاصمة اليمن؟', options: ['عدن', 'صنعاء', 'تعز', 'الحديدة'], correct: 1 },
  { id: 2, text: 'كم ناتج 7 × 8؟', options: ['54', '56', '64', '48'], correct: 1 },
  { id: 3, text: 'ما أكبر كوكب في المجموعة الشمسية؟', options: ['زحل', 'الأرض', 'المشتري', 'المريخ'], correct: 2 }
];
let nextQid = 4;
const quizzes = {};

function send(res, code, data, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8' });
  res.end(type ? data : JSON.stringify(data));
}
function body(req) {
  return new Promise(resolve => {
    let d = '';
    req.on('data', c => d += c);
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
  });
}
function auth(req) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  return sessions[t] || null;
}

const page = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>مسابقات بن سالم</title>
<style>
body{font-family:Tahoma,Arial,sans-serif;background:#f0f4ff;margin:0;padding:16px;color:#1a2340}
.card{background:#fff;border-radius:16px;padding:20px;max-width:640px;margin:16px auto;box-shadow:0 4px 20px rgba(0,0,0,.08)}
h1{text-align:center;color:#2b4acb} h2{color:#2b4acb}
input,select{width:100%;padding:12px;margin:6px 0;border:1px solid #ccd;border-radius:10px;box-sizing:border-box;font-size:16px}
button{background:#2b4acb;color:#fff;border:0;padding:13px 20px;border-radius:10px;font-size:16px;cursor:pointer;width:100%;margin:6px 0}
button.green{background:#1da851} button.orange{background:#f08c00}
.opt{background:#eef2ff;color:#1a2340;text-align:right;border:2px solid #c9d6ff}
.opt:hover{background:#dbe6ff} .pin{font-size:44px;text-align:center;font-weight:bold;letter-spacing:6px;color:#2b4acb}
table{width:100%;border-collapse:collapse} td,th{padding:10px;border-bottom:1px solid #eee;text-align:right}
.msg{text-align:center;font-size:18px;padding:12px}
</style></head><body>
<div class="card" id="app"></div>
<script>
let token=localStorage.getItem('token')||'', role=localStorage.getItem('role')||'';
let pin='', playerId='', timer=null, answeredFor=-1;
const app=document.getElementById('app');
async function api(path,method,data){
  const r=await fetch(path,{method:method||'GET',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:data?JSON.stringify(data):undefined});
  return r.json();
}
function loginView(){
  app.innerHTML='<h1>🏆 مسابقات بن سالم</h1>'+
  '<input id="u" placeholder="اسم المستخدم">'+
  '<input id="p" type="password" placeholder="كلمة المرور">'+
  '<button onclick="doLogin()">تسجيل الدخول</button>'+
  '<p class="msg">المدير: admin / admin123<br>الطالب: student / 1234</p>';
}
async function doLogin(){
  const r=await api('/api/login','POST',{username:u.value.trim(),password:p.value});
  if(r.error)return alert(r.error);
  token=r.token; role=r.role;
  localStorage.setItem('token',token); localStorage.setItem('role',role);
  role==='admin'?adminView():studentView();
}
async function adminView(){
  const qs=await api('/api/questions');
  app.innerHTML='<h1>لوحة المدير</h1><h2>بنك الأسئلة ('+qs.length+')</h2>'+
  qs.map((q,i)=>'<p>'+(i+1)+'. '+q.text+'</p>').join('')+
  '<h2>إضافة سؤال</h2><input id="qt" placeholder="نص السؤال">'+
  '<input id="o0" placeholder="الخيار الأول"><input id="o1" placeholder="الخيار الثاني">'+
  '<input id="o2" placeholder="الخيار الثالث"><input id="o3" placeholder="الخيار الرابع">'+
  '<select id="qc"><option value="0">الإجابة الصحيحة: الأول</option><option value="1">الثاني</option><option value="2">الثالث</option><option value="3">الرابع</option></select>'+
  '<button onclick="addQ()">إضافة السؤال</button>'+
  '<h2>إنشاء مسابقة مباشرة</h2><input id="title" placeholder="عنوان المسابقة" value="مسابقة اليوم">'+
  '<button class="green" onclick="createQuiz()">إنشاء المسابقة</button>'+
  '<button class="orange" onclick="logout()">تسجيل الخروج</button>';
}
async function addQ(){
  const r=await api('/api/questions','POST',{text:qt.value,options:[o0.value,o1.value,o2.value,o3.value],correct:+qc.value});
  if(r.error)return alert(r.error); adminView();
}
async function createQuiz(){
  const r=await api('/api/quiz/create','POST',{title:title.value});
  if(r.error)return alert(r.error); pin=r.pin; hostView();
}
function hostView(){
  clearInterval(timer);
  const draw=async()=>{
    const s=await api('/api/quiz/'+pin+'/state');
    let h='<h1>'+s.title+'</h1><p class="msg">رمز الدخول للطلاب:</p><div class="pin">'+pin+'</div>';
    h+='<p class="msg">الطلاب المنضمون: '+s.players.length+'</p>';
    if(s.status==='lobby')h+='<button class="green" onclick="hostAct(\\'start\\')">بدء المسابقة</button>';
    if(s.status==='question'){
      h+='<h2>السؤال '+(s.index+1)+' من '+s.total+'</h2><p class="msg">'+s.question.text+'</p>';
      h+='<p class="msg">أجاب: '+s.answeredCount+' من '+s.players.length+'</p>';
      h+='<button onclick="hostAct(\\'next\\')">'+(s.index+1<s.total?'السؤال التالي':'إنهاء وعرض الترتيب')+'</button>';
    }
    if(s.status==='finished')h+=board(s.players)+'<button onclick="adminView()">مسابقة جديدة</button>';
    app.innerHTML=h;
  };
  draw(); timer=setInterval(draw,2000);
}
async function hostAct(a){ await api('/api/quiz/'+pin+'/'+a,'POST',{}); hostView(); }
function board(players){
  const sorted=[...players].sort((a,b)=>b.score-a.score);
  return '<h2>🏆 الترتيب النهائي</h2><table><tr><th>#</th><th>الاسم</th><th>النقاط</th></tr>'+
  sorted.map((p,i)=>'<tr><td>'+(i+1)+'</td><td>'+p.name+'</td><td>'+p.score+'</td></tr>').join('')+'</table>';
}
function studentView(){
  app.innerHTML='<h1>الانضمام لمسابقة</h1>'+
  '<input id="nm" placeholder="اسمك"><input id="pn" placeholder="رمز المسابقة" inputmode="
