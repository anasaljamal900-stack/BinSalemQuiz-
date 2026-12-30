const H=require('http'),C=require('crypto'),P=process.env.PORT||3000;
const page=require('./page');
const ses={},quizzes={},results=[];let qid=4,hwid=1;
let subjList=['رياضيات','لغة عربية','قرآن كريم','علوم','لغة إنجليزية','اجتماعيات'];
let teachers=[{name:'مدرس تجريبي',code:'teacher1',pass:'1234',subjects:['رياضيات','علوم'],gender:'ذكر',fails:0,locked:false,photo:''}];
let students=[{name:'طالب تجريبي',code:'1001',pass:'1234',grade:1,fails:0,locked:false,photo:''}];
let qs=[{id:1,grade:1,subject:'رياضيات',t:'كم ناتج 2 + 3؟',o:['4','5','6','7'],c:1},
{id:2,grade:1,subject:'لغة عربية',t:'ما أول حرف في كلمة كتاب؟',o:['ب','ت','ك','ا'],c:2},
{id:3,grade:1,subject:'قرآن كريم',t:'ما أول سورة في المصحف؟',o:['البقرة','الفاتحة','الإخلاص','الفلق'],c:1}];
let homeworks=[];
function send(r,code,d,type){r.writeHead(code,{'Content-Type':type||'application/json; charset=utf-8'});r.end(type?d:JSON.stringify(d));}
function body(req){return new Promise(f=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>{try{f(JSON.parse(d||'{}'))}catch(e){f({})}});});}
function auth(req){return ses[(req.headers.authorization||'').replace('Bearer ','')]||null;}
function isAdmin(req){let s=auth(req);return s&&s.role=='admin';}
function isStaff(req){let s=auth(req);return s&&(s.role=='admin'||s.role=='teacher');}
function mySubjects(req){let s=auth(req);
if(!s||s.role!='teacher')return null;
let t=teachers.find(x=>x.code==s.code);return t?t.subjects:[];}
function canSubject(req,subject){let list=mySubjects(req);
return !list||list.includes(subject);}
const Z=require('zlib');
function crc32(buf){let table=crc32.t;
if(!table){table=crc32.t=[];for(let n=0;n<256;n++){let c=n;
for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;table[n]=c;}}
let crc=0xFFFFFFFF;
for(let i=0;i<buf.length;i++)crc=table[(crc^buf[i])&0xFF]^(crc>>>8);
return (crc^0xFFFFFFFF)>>>0;}
function pngChunk(type,data){let len=Buffer.alloc(4);len.writeUInt32BE(data.length);
let td=Buffer.concat([Buffer.from(type),data]);
let crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(td));
return Buffer.concat([len,td,crc]);}
function makeIcon(size){let raw=Buffer.alloc(size*(size*4+1));
for(let y=0;y<size;y++){let row=y*(size*4+1);raw[row]=0;
for(let x=0;x<size;x++){let i=row+1+x*4;
let dx=x-size/2,dy=y-size/2,dist=Math.sqrt(dx*dx+dy*dy);
let gold=dist<size*0.30,white=dist<size*0.16;
raw[i]=white?255:gold?255:70;
raw[i+1]=white?255:gold?190:23;
raw[i+2]=white?255:gold?0:143;raw[i+3]=255;}}
let ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);
ihdr[8]=8;ihdr[9]=6;
return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
pngChunk('IHDR',ihdr),pngChunk('IDAT',Z.deflateSync(raw)),pngChunk('IEND',Buffer.alloc(0))]);}
const S=H.createServer(async(req,res)=>{
const url=new URL(req.url,'http://x'),path=url.pathname;
if(path=='/manifest.json')return send(res,200,JSON.stringify({
name:'Bin Salem Quiz',short_name:'BinSalemQuiz',start_url:'/',scope:'/',
display:'standalone',dir:'rtl',lang:'ar',
background_color:'#46178f',theme_color:'#46178f',
icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'}]}),
'application/manifest+json; charset=utf-8');
if(path=='/sw.js')return send(res,200,
"self.addEventListener('install',e=>self.skipWaiting());"+
"self.addEventListener('activate',e=>e.waitUntil(clients.claim()));"+
"self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request).catch(()=>caches.match('/')));});",
'text/javascript; charset=utf-8');
if(path=='/icon-192.png'||path=='/icon-512.png'){
let size=path.includes('512')?512:192;
return send(res,200,makeIcon(size),'image/png');}
if(path=='/')return send(res,200,page,'text/html; charset=utf-8');
if(path=='/api/login'){let b=await body(req),user=null;
if(b.role=='admin'&&b.u=='admin'&&b.p=='admin123')user={role:'admin',name:'المدير',code:'admin'};
else if(b.role=='teacher'){let t=teachers.find(x=>x.code==b.u);
if(t&&t.locked)return send(res,403,{error:'هذا الحساب محظور، راجع المدير لفك الحظر'});
if(t&&t.pass!=b.p){t.fails=(t.fails||0)+1;if(t.fails>=12)t.locked=true;
return send(res,401,{error:t.locked?'تم حظر حسابك بعد 12 محاولة خاطئة، راجع المدير':'كلمة المرور خطأ، المحاولات المتبقية '+(12-t.fails)});}
if(t){t.fails=0;user={role:'teacher',name:t.name,code:t.code};}}
else if(b.role=='student'){let st=students.find(x=>x.code==b.u);
if(st&&st.locked)return send(res,403,{error:'هذا الحساب محظور، راجع المدير لفك الحظر'});
if(st&&st.pass!=b.p){st.fails=(st.fails||0)+1;if(st.fails>=12)st.locked=true;
return send(res,401,{error:st.locked?'تم حظر حسابك بعد 12 محاولة خاطئة، راجع المدير':'كلمة المرور خطأ، المحاولات المتبقية '+(12-st.fails)});}
if(st){st.fails=0;user={role:'student',name:st.name,code:st.code,grade:st.grade};}}
if(!user)return send(res,401,{error:'الرمز أو كلمة المرور غير صحيحة لهذا النوع من الدخول'});
let t=C.randomBytes(16).toString('hex');ses[t]=user;
return send(res,200,{token:t,role:user.role,name:user.name});}
if(path=='/api/data'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let s=auth(req);
return send(res,200,{role:s.role,name:s.name,mySubjects:mySubjects(req),subjects:subjList,
teachers:s.role=='admin'?teachers.map(t=>({name:t.name,code:t.code,subjects:t.subjects,pass:t.pass,photo:t.photo||'',gender:t.gender||'ذكر',locked:!!t.locked,fails:t.fails||0})):[],
students:students.map(x=>({name:x.name,code:x.code,grade:x.grade,pass:x.pass,photo:x.photo||'',locked:!!x.locked,fails:x.fails||0})),
questions:qs,results:results,
homeworks:homeworks.filter(h=>s.role=='admin'||h.teacherCode==s.code)});}
if(path=='/api/subjects'){if(!isAdmin(req))return send(res,403,{error:'إضافة المواد للمدير فقط'});
let b=await body(req),name=String(b.name||'').trim();
if(!name)return send(res,400,{error:'اكتب اسم المادة'});
if(subjList.includes(name))return send(res,400,{error:'هذه المادة موجودة أصلًا'});
subjList.push(name);return send(res,200,{ok:1});}
if(path=='/api/subjects/del'){if(!isAdmin(req))return send(res,403,{error:'حذف المواد للمدير فقط'});
let b=await body(req);
if(qs.some(q=>q.subject==b.name))return send(res,400,{error:'لا يمكن حذف مادة عليها أسئلة، احذف أسئلتها أولًا'});
if(teachers.some(t=>t.subjects.includes(b.name)))return send(res,400,{error:'لا يمكن حذف مادة مسندة لمدرس، عدّل مواد المدرس أولًا'});
subjList=subjList.filter(s=>s!=b.name);return send(res,200,{ok:1});}
if(path=='/api/teachers'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);
if(!b.name||!b.code||!b.pass)return send(res,400,{error:'املأ اسم المدرس ورمزه وكلمة مروره'});
if(!b.subjects||!b.subjects.length)return send(res,400,{error:'اختر مادة واحدة على الأقل للمدرس'});
if(b.code=='admin'||teachers.some(t=>t.code==b.code))return send(res,400,{error:'هذا الرمز مستخدم'});
teachers.push({name:b.name,code:b.code,pass:b.pass,subjects:b.subjects,gender:b.gender||'ذكر',fails:0,locked:false,photo:''});
return send(res,200,{ok:1});}
if(path=='/api/teachers/edit'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req),t=teachers.find(x=>x.code==b.oldCode);
if(!t)return send(res,404,{error:'المدرس غير موجود'});
if(b.code!=b.oldCode&&(b.code=='admin'||teachers.some(x=>x.code==b.code)))
return send(res,400,{error:'الرمز الجديد مستخدم'});
t.name=b.name;t.code=String(b.code);
if(b.subjects&&b.subjects.length)t.subjects=b.subjects;
t.gender=b.gender||t.gender;if(b.pass)t.pass=String(b.pass);
return send(res,200,{ok:1});}
if(path=='/api/teachers/del'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let b=await body(req);teachers=teachers.filter(t=>t.code!=b.code);
return send(res,200,{ok:1});}
if(path=='/api/students'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
if(!b.name||!b.code||!b.pass)return send(res,400,{error:'املأ اسم الطالب ورمزه وكلمة مروره'});
if(b.code=='admin'||students.some(s=>s.code==b.code))return send(res,400,{error:'هذا الرمز مستخدم لطالب آخر'});
students.push({name:b.name,code:String(b.code),pass:String(b.pass),grade:+b.grade||1,fails:0,locked:false,photo:''});
return send(res,200,{ok:1});}
if(path=='/api/students/import'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),added=0,skipped=0;
(b.list||[]).forEach(x=>{let code=String(x.code||'').trim();
if(!x.name||!code||!x.pass||code=='admin'||students.some(s=>s.code==code)){skipped++;return;}
students.push({name:String(x.name).trim(),code:code,pass:String(x.pass),grade:+x.grade||1,fails:0,locked:false,photo:''});added++;});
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
if(path=='/api/unlock'){if(!isAdmin(req))return send(res,403,{error:'فك الحظر للمدير فقط'});
let b=await body(req);
let p=b.type=='teacher'?teachers.find(x=>x.code==b.code):students.find(x=>x.code==b.code);
if(!p)return send(res,404,{error:'الحساب غير موجود'});
p.locked=false;p.fails=0;return send(res,200,{ok:1});}
if(path=='/api/photo'){let b=await body(req);
if(b.type=='teacher'){if(!isAdmin(req))return send(res,403,{error:'للمدير فقط'});
let t=teachers.find(x=>x.code==b.code);
if(!t)return send(res,404,{error:'المدرس غير موجود'});t.photo=b.photo;}
else{if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let st=students.find(x=>x.code==b.code);
if(!st)return send(res,404,{error:'الطالب غير موجود'});st.photo=b.photo;}
return send(res,200,{ok:1});}
if(path=='/api/qs'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
if(!canSubject(req,b.subject))return send(res,403,{error:'هذه المادة ليست من موادك'});
if(!b.t||!b.o||b.o.some(x=>!x))return send(res,400,{error:'املأ السؤال والخيارات الأربعة'});
qs.push({id:qid++,grade:+b.grade,subject:b.subject,t:b.t,o:b.o,c:+b.c});
return send(res,200,{ok:1});}
if(path=='/api/qs/edit'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),q=qs.find(x=>x.id==b.id);
if(!q)return send(res,404,{error:'السؤال غير موجود'});
if(!canSubject(req,b.subject))return send(res,403,{error:'هذه المادة ليست من موادك'});
if(!b.t||b.o.some(x=>!x))return send(res,400,{error:'املأ السؤال والخيارات'});
q.grade=+b.grade;q.subject=b.subject;q.t=b.t;q.o=b.o;q.c=+b.c;
return send(res,200,{ok:1});}
if(path=='/api/qs/del'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);qs=qs.filter(q=>q.id!=b.id);
return send(res,200,{ok:1});}
if(path=='/api/homework'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),s=auth(req);
if(!canSubject(req,b.subject))return send(res,403,{error:'هذه المادة ليست من موادك'});
if(!b.title||!b.question)return send(res,400,{error:'املأ عنوان الواجب ونص السؤال'});
homeworks.unshift({id:hwid++,title:b.title,subject:b.subject,grade:+b.grade||1,
question:b.question,deadline:b.deadline||'',teacherCode:s.code,teacherName:s.name,answers:{}});
return send(res,200,{ok:1});}
if(path=='/api/homework/del'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),s=auth(req);
homeworks=homeworks.filter(h=>!(h.id==b.id&&(s.role=='admin'||h.teacherCode==s.code)));
return send(res,200,{ok:1});}
if(path=='/api/homework/grade'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req),s=auth(req);
let h=homeworks.find(x=>x.id==b.id);
if(!h)return send(res,404,{error:'الواجب غير موجود'});
if(s.role!='admin'&&h.teacherCode!=s.code)return send(res,403,{error:'هذا الواجب لمدرس آخر'});
let a=h.answers[b.code];
if(!a)return send(res,404,{error:'إجابة الطالب غير موجودة'});
a.score=b.score;a.feedback=b.feedback||'';
return send(res,200,{ok:1});}
if(path=='/api/myhomework'){let s=auth(req);
if(!s||s.role!='student')return send(res,403,{error:'للطالب فقط'});
return send(res,200,{homeworks:homeworks.filter(h=>h.grade==s.grade)
.map(h=>({id:h.id,title:h.title,subject:h.subject,grade:h.grade,question:h.question,
deadline:h.deadline,teacherName:h.teacherName,mine:h.answers[s.code]||null}))});}
if(path=='/api/homework/answer'){let s=auth(req);
if(!s||s.role!='student')return send(res,403,{error:'للطالب فقط'});
let b=await body(req);
let h=homeworks.find(x=>x.id==b.id);
if(!h||h.grade!=s.grade)return send(res,404,{error:'الواجب غير موجود لصفك'});
if(h.deadline&&Date.now()>new Date(h.deadline).getTime())
return send(res,400,{error:'انتهى موعد تسليم هذا الواجب'});
if(!String(b.text||'').trim())return send(res,400,{error:'اكتب إجابتك أولًا'});
let old=h.answers[s.code];
if(old&&old.score!==null&&old.score!==undefined&&old.score!=='')
return send(res,400,{error:'تم تصحيح إجابتك، لا يمكن تعديلها'});
h.answers[s.code]={name:s.name,text:String(b.text).trim(),
at:new Date().toLocaleString('ar'),score:null,feedback:''};
return send(res,200,{ok:1});}
if(path=='/api/create'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
if(!canSubject(req,b.subject))return send(res,403,{error:'هذه المادة ليست من موادك'});
let list=qs.filter(q=>q.grade==b.grade&&q.subject==b.subject);
if(!list.length)return send(res,400,{error:'لا توجد أسئلة لهذا الصف والمادة، أضف سؤالًا أولًا'});
let pin;do{pin=String(100000+Math.floor(Math.random()*900000));}while(quizzes[pin]);
quizzes[pin]={title:b.title||'مسابقة',grade:+b.grade,subject:b.subject,qs:list,i:0,st:'lobby',
time:+b.time||0,qStart:0,pl:{},banned:{},kicked:{},saved:false};
return send(res,200,{pin});}
let m=path.match(/^\/api\/z\/(\d+)\/(state|join|start|next|answer|kick)$/);
if(m){let z=quizzes[m[1]],a=m[2];if(!z)return send(res,404,{error:'رمز المسابقة غير صحيح'});
let players=Object.values(z.pl).map(p=>({name:p.name,code:p.code,score:p.score}));
if(a=='state'){let q=z.qs[z.i],myPid=url.searchParams.get('pid')||'';
let remain=z.time&&z.st=='q'?Math.max(0,Math.ceil(z.time-(Date.now()-z.qStart)/1000)):null;
return send(res,200,{title:z.title,grade:z.grade,subject:z.subject,st:z.st,i:z.i,total:z.qs.length,players:players,
kicked:!!z.kicked[myPid],time:z.time,remain:remain,
done:Object.values(z.pl).filter(p=>p.a[z.i]!==undefined).length,
q:z.st=='q'?{t:q.t,o:q.o}:null});}
if(a=='join'){let s=auth(req);
if(!s||s.role!='student')return send(res,403,{error:'سجّل دخولك كطالب أولًا'});
if(z.banned[s.code])return send(res,403,{error:'تم طردك من هذه المسابقة، لا يمكنك الانضمام من جديد'});
let old=Object.keys(z.pl).find(k=>z.pl[k].code==s.code);
if(old)return send(res,200,{pid:old});
let pid=C.randomBytes(8).toString('hex');
z.pl[pid]={name:s.name,code:s.code,score:0,a:{}};
return send(res,200,{pid});}
if(a=='kick'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
let b=await body(req);
let pid=Object.keys(z.pl).find(k=>z.pl[k].code==b.code);
if(pid){delete z.pl[pid];z.kicked[pid]=1;}
z.banned[b.code]=1;
return send(res,200,{ok:1});}
if(a=='start'||a=='next'){if(!isStaff(req))return send(res,403,{error:'للمدير والمدرس فقط'});
if(a=='start'){z.st='q';z.qStart=Date.now();}
else if(z.i+1<z.qs.length){z.i++;z.qStart=Date.now();}
else{z.st='end';
if(!z.saved){z.saved=true;
results.unshift({title:z.title,grade:z.grade,subject:z.subject,
date:new Date().toLocaleString('ar'),players:players.slice().sort((x,y)=>y.score-x.score)});}}
return send(res,200,{ok:1});}
if(a=='answer'){let b=await body(req),p=z.pl[b.pid];
if(!p||z.st!='q'||p.a[z.i]!==undefined)return send(res,400,{error:'لا يمكن الإجابة الآن'});
let elapsed=(Date.now()-z.qStart)/1000;
if(z.time&&elapsed>z.time)return send(res,400,{error:'انتهى وقت هذا السؤال'});
p.a[z.i]=b.choice;let ok=b.choice==z.qs[z.i].c,pts=0;
if(ok){pts=z.time?Math.round(500+500*Math.max(0,(z.time-elapsed)/z.time)):1000;p.score+=pts;}
return send(res,200,{ok:ok,pts:pts});}}
send(res,404,{error:'غير موجود'});});
S.listen(P,()=>console.log('Running on '+P));
