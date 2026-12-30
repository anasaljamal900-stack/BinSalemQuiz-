const H=require('http'),C=require('crypto'),P=process.env.PORT||3000;
const page=require('./page');
const ses={},quizzes={},results=[];let qid=4;
let teachers=[{name:'مدرس تجريبي',code:'teacher1',pass:'1234',subject:'رياضيات'}];
let students=[{name:'طالب تجريبي',code:'1001',pass:'1234',grade:1}];
let qs=[{id:1,grade:1,subject:'رياضيات',t:'كم ناتج 2 + 3؟',o:['4','5','6','7'],c:1},
{id:2,grade:1,subject:'لغة عربية',t:'ما أول حرف في كلمة كتاب؟',o:['ب','ت','ك','ا'],c:2},
{id:3,grade:1,subject:'قرآن كريم',t:'ما أول سورة في المصحف؟',o:['البقرة','الفاتحة','الإخلاص','الفلق'],c:1}];
function send(r,code,d,type){r.writeHead(code,{'Content-Type':type||'application/json; charset=utf-8'});r.end(type?d:JSON.stringify(d));}
function body(req){return new Promise(f=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{f(JSON.parse(d||'{}'))}catch(e){f({})}});});}
function auth(req){return ses[(req.headers.authorization||'').replace('Bearer ','')]||null;}
function isAdmin(req){let s=auth(req);return s&&s.role=='admin';}
function isStaff(req){let s=auth(req);return s&&(s.role=='admin'||s.role=='teacher');}
const S=H.createServer(async(req,res)=>{
const path=new URL(req.url,'http://x').pathname;
if(path=='/')return send(res,200,page,'text/html; charset=utf-8');
if(path=='/api/login'){let b=await body(req),user=null;
if(b.role=='admin'&&b.u=='admin'&&b.p=='admin123')user={role:'admin',name:'المدير',code:'admin'};
else if(b.role=='teacher'){let t=teachers.find(x=>x.code==b.u&&x.pass==b.p);
if(t)user={role:'teacher',name:t.name,code:t.code};}
else if(b.role=='student'){let st=students.find(x=>x.code==b.u&&x.pass==b.p);
if(st)user={role:'student',name:st.name,code:st.code,grade:st.grade};}
if(!user)return send(res,401,{error:'الرمز أو كلمة المرور غير صحيحة لهذا النوع من الدخول'});
let t=C.randomBytes(16).toString('hex');ses[t]=user;
return send(res,200,{token:t,role:user.role,name:user.name});}
if(path=='/api/data'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let s=auth(req);
return send(res,200,{role:s.role,name:s.name,
teachers:s.role=='admin'?teachers.map(t=>({name:t.name,code:t.code,subject:t.subject})):[],
students:students.map(x=>({name:x.name,code:x.code,grade:x.grade})),
questions:qs,results:results});}
if(path=='/api/teachers'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);
if(!b.name||!b.code||!b.pass)return send(res,400,{error:'املأ اسم المدرس ورمزه وكلمة مروره'});
if(b.code=='admin'||teachers.some(t=>t.code==b.code))return send(res,400,{error:'هذا الرمز مستخدم'});
teachers.push({name:b.name,code:b.code,pass:b.pass,subject:b.subject||''});
return send(res,200,{ok:1});}
if(path=='/api/teachers/del'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);teachers=teachers.filter(t=>t.code!=b.code);
return send(res,200,{ok:1});}
if(path=='/api/students'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
if(!b.name||!b.code||!b.pass)return send(res,400,{error:'املأ اسم الطالب ورمزه وكلمة مروره'});
if(b.code=='admin'||students.some(s=>s.code==b.code))return send(res,400,{error:'هذا الرمز مستخدم لطالب آخر'});
students.push({name:b.name,code:String(b.code),pass:String(b.pass),grade:+b.grade||1});
return send(res,200,{ok:1});}
if(path=='/api/students/import'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),added=0,skipped=0;
(b.list||[]).forEach(x=>{let code=String(x.code||'').trim();
if(!x.name||!code||!x.pass||code=='admin'||students.some(s=>s.code==code)){skipped++;return;}
students.push({name:String(x.name).trim(),code:code,pass:String(x.pass),grade:+x.grade||1});added++;});
return send(res,200,{added:added,skipped:skipped});}
if(path=='/api/students/edit'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),st=students.find(s=>s.code==b.oldCode);
if(!st)return send(res,404,{error:'الطالب غير موجود'});
if(b.code!=b.oldCode&&students.some(s=>s.code==b.code))return send(res,400,{error:'الرمز الجديد مستخدم'});
st.name=b.name;st.code=String(b.code);st.grade=+b.grade||st.grade;
if(b.pass)st.pass=String(b.pass);
return send(res,200,{ok:1});}
if(path=='/api/students/del'){if(!isAdmin(req))return send(res,403,{error:'حذف الطالب للمدير فقط'});
let b=await body(req);students=students.filter(s=>s.code!=b.code);
return send(res,200,{ok:1});}
if(path=='/api/qs'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
if(!b.t||!b.o||b.o.some(x=>!x))return send(res,400,{error:'املأ السؤال والخيارات الأربعة'});
qs.push({id:qid++,grade:+b.grade,subject:b.subject,t:b.t,o:b.o,c:+b.c});
return send(res,200,{ok:1});}
if(path=='/api/qs/edit'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),q=qs.find(x=>x.id==b.id);
if(!q)return send(res,404,{error:'السؤال غير موجود'});
if(!b.t||b.o.some(x=>!x))return send(res,400,{error:'املأ السؤال والخيارات'});
q.grade=+b.grade;q.subject=b.subject;q.t=b.t;q.o=b.o;q.c=+b.c;
return send(res,200,{ok:1});}
if(path=='/api/qs/del'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);qs=qs.filter(q=>q.id!=b.id);
return send(res,200,{ok:1});}
if(path=='/api/create'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
let list=qs.filter(q=>q.grade==b.grade&&q.subject==b.subject);
if(!list.length)return send(res,400,{error:'لا توجد أسئلة لهذا الصف والمادة، أضف سؤالًا أولًا'});
let pin;do{pin=String(100000+Math.floor(Math.random()*900000));}while(quizzes[pin]);
quizzes[pin]={title:b.title||'مسابقة',grade:+b.grade,subject:b.subject,qs:list,i:0,st:'lobby',pl:{},saved:false};
return send(res,200,{pin});}
let m=path.match(/^\/api\/z\/(\d+)\/(state|join|start|next|answer)$/);
if(m){let z=quizzes[m[1]],a=m[2];if(!z)return send(res,404,{error:'رمز المسابقة غير صحيح'});
let players=Object.values(z.pl).map(p=>({name:p.name,code:p.code,score:p.score}));
if(a=='state'){let q=z.qs[z.i];
return send(res,200,{title:z.title,grade:z.grade,subject:z.subject,st:z.st,i:z.i,total:z.qs.length,players:players,
done:Object.values(z.pl).filter(p=>p.a[z.i]!==undefined).length,
q:z.st=='q'?{t:q.t,o:q.o}:null});}
if(a=='join'){let s=auth(req);
if(!s||s.role!='student')return send(res,403,{error:'سجّل دخولك كطالب أولًا'});
let old=Object.keys(z.pl).find(k=>z.pl[k].code==s.code);
if(old)return send(res,200,{pid:old});
let pid=C.randomBytes(8).toString('hex');
z.pl[pid]={name:s.name,code:s.code,score:0,a:{}};
return send(res,200,{pid});}
if(a=='start'||a=='next'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
if(a=='start')z.st='q';
else if(z.i+1<z.qs.length)z.i++;
else{z.st='end';
if(!z.saved){z.saved=true;
results.unshift({title:z.title,grade:z.grade,subject:z.subject,
date:new Date().toLocaleString('ar'),players:players.slice().sort((x,y)=>y.score-x.score)});}}
return send(res,200,{ok:1});}
if(a=='answer'){let b=await body(req),p=z.pl[b.pid];
if(!p||z.st!='q'||p.a[z.i]!==undefined)return send(res,400,{error:'لا يمكن الإجابة الآن'});
p.a[z.i]=b.choice;let ok=b.choice==z.qs[z.i].c;if(ok)p.score+=1000;
return send(res,200,{ok:ok});}}
send(res,404,{error:'غير موجود'});});
S.listen(P,()=>console.log('Running on '+P));
