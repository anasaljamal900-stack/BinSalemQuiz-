const H=require('http'),C=require('crypto'),P=process.env.PORT||3000;
const page=require('./page');
const ses={},quizzes={};let qid=4;
let students=[{name:'طالب تجريبي',code:'1001',pass:'1234',grade:1}];
let qs=[{id:1,grade:1,subject:'رياضيات',t:'كم ناتج 2 + 3؟',o:['4','5','6','7'],c:1},
{id:2,grade:1,subject:'لغة عربية',t:'ما أول حرف في كلمة كتاب؟',o:['ب','ت','ك','ا'],c:2},
{id:3,grade:1,subject:'قرآن كريم',t:'ما أول سورة في المصحف؟',o:['البقرة','الفاتحة','الإخلاص','الفلق'],c:1}];
function send(r,code,d,type){r.writeHead(code,{'Content-Type':type||'application/json; charset=utf-8'});r.end(type?d:JSON.stringify(d));}
function body(req){return new Promise(f=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{f(JSON.parse(d||'{}'))}catch(e){f({})}});});}
function auth(req){return ses[(req.headers.authorization||'').replace('Bearer ','')]||null;}
function isAdmin(req){let s=auth(req);return s&&s.role=='admin';}
const S=H.createServer(async(req,res)=>{
const path=new URL(req.url,'http://x').pathname;
if(path=='/')return send(res,200,page,'text/html; charset=utf-8');
if(path=='/api/login'){let b=await body(req),user=null;
if(b.u=='admin'&&b.p=='admin123')user={role:'admin',name:'المدير',code:'admin'};
else{let st=students.find(s=>s.code==b.u&&s.pass==b.p);
if(st)user={role:'student',name:st.name,code:st.code,grade:st.grade};}
if(!user)return send(res,401,{error:'الرمز أو كلمة المرور غير صحيحة'});
let t=C.randomBytes(16).toString('hex');ses[t]=user;
return send(res,200,{token:t,role:user.role,name:user.name});}
if(path=='/api/data'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
return send(res,200,{students:students.map(s=>({name:s.name,code:s.code,grade:s.grade})),questions:qs});}
if(path=='/api/students'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);
if(!b.name||!b.code||!b.pass)return send(res,400,{error:'املأ اسم الطالب ورمزه وكلمة مروره'});
if(b.code=='admin'||students.some(s=>s.code==b.code))return send(res,400,{error:'هذا الرمز مستخدم لطالب آخر'});
students.push({name:b.name,code:b.code,pass:b.pass,grade:b.grade});
return send(res,200,{ok:1});}
if(path=='/api/students/del'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);students=students.filter(s=>s.code!=b.code);
return send(res,200,{ok:1});}
if(path=='/api/qs'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);
if(!b.t||!b.o||b.o.some(x=>!x))return send(res,400,{error:'املأ السؤال والخيارات الأربعة'});
qs.push({id:qid++,grade:b.grade,subject:b.subject,t:b.t,o:b.o,c:b.c});
return send(res,200,{ok:1});}
if(path=='/api/qs/del'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);qs=qs.filter(q=>q.id!=b.id);
return send(res,200,{ok:1});}
if(path=='/api/create'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);
let list=qs.filter(q=>q.grade==b.grade&&q.subject==b.subject);
if(!list.length)return send(res,400,{error:'لا توجد أسئلة لهذا الصف والمادة، أضف سؤالًا أولًا'});
let pin;do{pin=String(100000+Math.floor(Math.random()*900000));}while(quizzes[pin]);
quizzes[pin]={title:b.title||'مسابقة',grade:b.grade,subject:b.subject,qs:list,i:0,st:'lobby',pl:{}};
return send(res,200,{pin});}
let m=path.match(/^\/api\/z\/(\d+)\/(state|join|start|next|answer)$/);
if(m){let z=quizzes[m[1]],a=m[2];if(!z)return send(res,404,{error:'رمز المسابقة غير صحيح'});
let players=Object.values(z.pl).map(p=>({name:p.name,score:p.score}));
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
if(a=='start'||a=='next'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
if(a=='start')z.st='q';else if(z.i+1<z.qs.length)z.i++;else z.st='end';
return send(res,200,{ok:1});}
if(a=='answer'){let b=await body(req),p=z.pl[b.pid];
if(!p||z.st!='q'||p.a[z.i]!==undefined)return send(res,400,{error:'لا يمكن الإجابة الآن'});
p.a[z.i]=b.choice;let ok=b.choice==z.qs[z.i].c;if(ok)p.score+=1000;
return send(res,200,{ok:ok});}}
send(res,404,{error:'غير موجود'});});
S.listen(P,()=>console.log('Running on '+P));
