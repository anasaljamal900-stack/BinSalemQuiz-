const H=require('http'),C=require('crypto'),P=process.env.PORT||3000;
const users={admin:{p:'admin123',r:'admin'},student:{p:'1234',r:'student'}};
const ses={},quizzes={};let qid=4;
let qs=[{t:'ما عاصمة اليمن؟',o:['عدن','صنعاء','تعز','الحديدة'],c:1},
{t:'كم ناتج 7 × 8؟',o:['54','56','64','48'],c:1},
{t:'ما أكبر كوكب؟',o:['زحل','الأرض','المريخ','المشتري'],c:3}];
function send(r,code,d,type){r.writeHead(code,{'Content-Type':type||'application/json; charset=utf-8'});r.end(type?d:JSON.stringify(d));}
function body(req){return new Promise(f=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{f(JSON.parse(d||'{}'))}catch(e){f({})}});});}
function auth(req){return ses[(req.headers.authorization||'').replace('Bearer ','')]||null;}
const page=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>مسابقات بن سالم</title>
<style>body{font-family:Tahoma;background:#f0f4ff;padding:16px}.card{background:#fff;border-radius:16px;padding:20px;max-width:620px;margin:auto}
h1,h2{color:#2b4acb;text-align:center}input,select{width:100%;padding:12px;margin:6px 0;border:1px solid #ccd;border-radius:10px;box-sizing:border-box}
button{background:#2b4acb;color:#fff;border:0;padding:13px;border-radius:10px;width:100%;margin:6px 0;font-size:16px}
.green{background:#1da851}.orange{background:#f08c00}.opt{background:#eef2ff;color:#123;text-align:right}
.pin{font-size:42px;text-align:center;font-weight:bold;color:#2b4acb;letter-spacing:5px}.msg{text-align:center;font-size:18px}
table{width:100%}td{padding:9px;border-bottom:1px solid #eee}</style></head>
<body><div class="card" id="app"></div><script>
let tok=localStorage.t||'',role=localStorage.r||'',pin='',pid='',tm=null,ans=-1;
const app=document.getElementById('app');
async function api(p,m,d){let r=await fetch(p,{method:m||'GET',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tok},body:d?JSON.stringify(d):undefined});return r.json();}
function login(){app.innerHTML='<h1>🏆 مسابقات بن سالم</h1><input id=u placeholder="اسم المستخدم"><input id=p type=password placeholder="كلمة المرور"><button onclick=doLogin()>دخول</button><p class=msg>المدير admin / admin123<br>الطالب student / 1234</p>';}
async function doLogin(){let r=await api('/api/login','POST',{u:u.value.trim(),p:p.value});if(r.error)return alert(r.error);tok=r.token;role=r.role;localStorage.t=tok;localStorage.r=role;role=='admin'?admin():student();}
async function admin(){let q=await api('/api/qs');app.innerHTML='<h1>لوحة المدير</h1><h2>بنك الأسئلة ('+q.length+')</h2>'+q.map((x,i)=>'<p>'+(i+1)+'. '+x.t+'</p>').join('')+'<h2>إضافة سؤال</h2><input id=qt placeholder="السؤال"><input id=o0 placeholder="الخيار الأول"><input id=o1 placeholder="الخيار الثاني"><input id=o2 placeholder="الخيار الثالث"><input id=o3 placeholder="الخيار الرابع"><select id=qc><option value=0>الصح: الأول</option><option value=1>الصح: الثاني</option><option value=2>الصح: الثالث</option><option value=3>الصح: الرابع</option></select><button onclick=addQ()>إضافة</button><h2>مسابقة مباشرة</h2><input id=title value="مسابقة اليوم"><button class=green onclick=create()>إنشاء المسابقة</button><button class=orange onclick=out()>خروج</button>';}
async function addQ(){let r=await api('/api/qs','POST',{t:qt.value,o:[o0.value,o1.value,o2.value,o3.value],c:+qc.value});if(r.error)return alert(r.error);admin();}
async function create(){let r=await api('/api/create','POST',{title:title.value});if(r.error)return alert(r.error);pin=r.pin;host();}
function board(pl){return '<h2>🏆 الترتيب</h2><table>'+pl.slice().sort((a,b)=>b.score-a.score).map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+x.name+'</td><td>'+x.score+'</td></tr>').join('')+'</table>';}
function host(){clearInterval(tm);let draw=async()=>{let s=await api('/api/z/'+pin+'/state');let h='<h1>'+s.title+'</h1><p class=msg>رمز الطلاب</p><div class=pin>'+pin+'</div><p class=msg>المنضمون: '+s.players.length+'</p>';
if(s.st=='lobby')h+='<button class=green onclick="act(\\'start\\')">بدء المسابقة</button>';
if(s.st=='q')h+='<h2>السؤال '+(s.i+1)+' من '+s.total+'</h2><p class=msg>'+s.q.t+'</p><p class=msg>أجاب '+s.done+' من '+s.players.length+'</p><button onclick="act(\\'next\\')">'+(s.i+1<s.total?'التالي':'إنهاء وعرض الترتيب')+'</button>';
if(s.st=='end')h+=board(s.players)+'<button onclick=admin()>مسابقة جديدة</button>';app.innerHTML=h;};draw();tm=setInterval(draw,2000);}
async function act(a){await api('/api/z/'+pin+'/'+a,'POST',{});host();}
function student(){app.innerHTML='<h1>الانضمام لمسابقة</h1><input id=nm placeholder="اسمك"><input id=pn placeholder="رمز المسابقة" inputmode=numeric><button class=green onclick=join()>دخول</button><button class=orange onclick=out()>خروج</button>';}
async function join(){pin=pn.value.trim();let r=await api('/api/z/'+pin+'/join','POST',{name:nm.value.trim()});if(r.error)return alert(r.error);pid=r.pid;ans=-1;play();}
function play(){clearInterval(tm);let draw=async()=>{let s=await api('/api/z/'+pin+'/state');if(s.error){clearInterval(tm);return student();}
if(s.st=='lobby')app.innerHTML='<h1>'+s.title+'</h1><p class=msg>⏳ بانتظار البدء... المنضمون: '+s.players.length+'</p>';
else if(s.st=='q'){if(ans==s.i)return;app.innerHTML='<h2>السؤال '+(s.i+1)+' من '+s.total+'</h2><p class=msg>'+s.q.t+'</p>'+s.q.o.map((o,i)=>'<button class=opt onclick="answer('+i+','+s.i+')">'+o+'</button>').join('');}
else{clearInterval(tm);app.innerHTML=board(s.players)+'<button onclick=student()>مسابقة أخرى</button>';}};draw();tm=setInterval(draw,1500);}
async function answer(i,idx){ans=idx;let r=await api('/api/z/'+pin+'/answer','POST',{pid:pid,choice:i});app.innerHTML='<p class=msg>'+(r.ok?'🎉 صحيحة! +1000':'❌ خاطئة')+'<br>بانتظار التالي...</p>';}
function out(){localStorage.clear();tok='';clearInterval(tm);login();}
tok&&role=='admin'?admin():tok?student():login();
</script></body></html>`;
const S=H.createServer(async(req,res)=>{
const path=new URL(req.url,'http://x').pathname;
if(path=='/')return send(res,200,page,'text/html; charset=utf-8');
if(path=='/api/login'){let b=await body(req),u=users[b.u];
if(!u||u.p!=b.p)return send(res,401,{error:'بيانات الدخول غير صحيحة'});
let t=C.randomBytes(16).toString('hex');ses[t]={r:u.r};return send(res,200,{token:t,role:u.r});}
if(path=='/api/qs'&&req.method=='GET'){let s=auth(req);
if(!s||s.r!='admin')return send(res,403,{error:'للمدير فقط'});return send(res,200,qs);}
if(path=='/api/qs'){let s=auth(req),b=await body(req);
if(!s||s.r!='admin')return send(res,403,{error:'للمدير فقط'});
if(!b.t||b.o.some(x=>!x))return send(res,400,{error:'املأ السؤال والخيارات'});
qs.push({t:b.t,o:b.o,c:b.c});return send(res,200,{ok:1});}
if(path=='/api/create'){let s=auth(req),b=await body(req);
if(!s||s.r!='admin')return send(res,403,{error:'للمدير فقط'});
let pin;do{pin=String(100000+Math.floor(Math.random()*900000));}while(quizzes[pin]);
quizzes[pin]={title:b.title||'مسابقة',qs:qs.slice(),i:0,st:'lobby',pl:{}};
return send(res,200,{pin});}
let m=path.match(/^\/api\/z\/(\d+)\/(state|join|start|next|answer)$/);
if(m){let z=quizzes[m[1]],a=m[2];if(!z)return send(res,404,{error:'الرمز غير صحيح'});
let players=Object.values(z.pl).map(p=>({name:p.name,score:p.score}));
if(a=='state'){let q=z.qs[z.i];return send(res,200,{title:z.title,st:z.st,i:z.i,total:z.qs.length,players:players,
done:Object.values(z.pl).filter(p=>p.a[z.i]!==undefined).length,
q:z.st=='q'?{t:q.t,o:q.o}:null});}
if(a=='join'){let b=await body(req);if(!b.name)return send(res,400,{error:'اكتب اسمك'});
let pid=C.randomBytes(8).toString('hex');z.pl[pid]={name:b.name,score:0,a:{}};
return send(res,200,{pid});}
if(a=='start'||a=='next'){let s=auth(req);
if(!s||s.r!='admin')return send(res,403,{error:'للمدير فقط'});
if(a=='start')z.st='q';else if(z.i+1<z.qs.length)z.i++;else z.st='end';
return send(res,200,{ok:1});}
if(a=='answer'){let b=await body(req),p=z.pl[b.pid];
if(!p||z.st!='q'||p.a[z.i]!==undefined)return send(res,400,{error:'لا يمكن الإجابة'});
p.a[z.i]=b.choice;let ok=b.choice==z.qs[z.i].c;if(ok)p.score+=1000;
return send(res,200,{ok:ok});}}
send(res,404,{error:'غير موجود'});});
S.listen(P,()=>console.log('Running on '+P));
