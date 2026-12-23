const http=require('node:http'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const questions=require('./questions.json'), rooms=new Map();
const party=require('./party.js');
const uid=()=>crypto.randomBytes(18).toString('hex');
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
function begin(r){r.round++;r.phase='write';r.question=r.deck[(r.round-1)%r.deck.length];r.answers=[];r.votes={};r.readIndex=0;r.readings=[];r.result=[];r.deadline=Date.now()+r.seconds*1000;}
function reading(r){r.deadline=null;if(r.answers.length<2){r.phase='result';r.result=[];return;}const a=shuffle(r.answers);r.readings=a.map((x,i)=>({reader:a[(i+1)%a.length].author,answer:x.id}));r.readIndex=0;r.phase='read';}
function voting(r){r.phase='vote';r.deadline=Date.now()+45000;r.answers=shuffle(r.answers);}
function score(r){if(r.phase!=='vote')return;const counts=r.answers.map(a=>({...a,votes:Object.values(r.votes).filter(v=>v===a.id).length}));const max=Math.max(0,...counts.map(a=>a.votes));r.result=counts.map(a=>{const bonus=max>0&&a.votes===max?2:0;const points=a.votes+bonus;r.players.find(p=>p.id===a.author).score+=points;return {...a,bonus,points}}).sort((a,b)=>b.points-a.points);r.phase='result';r.deadline=null;}
function tick(r){if(r.phase==='write'&&r.deadline<=Date.now())reading(r);if(r.phase==='vote'&&r.deadline<=Date.now())score(r);}
function view(r,p){tick(r);const names=Object.fromEntries(r.players.map(x=>[x.id,x.name]));const rd=r.readings[r.readIndex];const current=rd&&r.answers.find(a=>a.id===rd.answer);return {code:r.code,phase:r.phase,me:p.id,host:r.host,players:r.players.map(({id,name,score})=>({id,name,score})),round:r.round,rounds:r.rounds,seconds:r.seconds,question:r.question,deadline:r.deadline,serverNow:Date.now(),submitted:r.answers.some(a=>a.author===p.id),submittedCount:r.answers.length,ownAnswer:r.answers.find(a=>a.author===p.id)?.text,read:r.phase==='read'?{reader:rd.reader,readerName:names[rd.reader],index:r.readIndex+1,total:r.readings.length,text:p.id===rd.reader?current.text:null}:null,answers:r.phase==='vote'?r.answers.map(a=>({id:a.id,text:a.text,own:a.author===p.id})):[],voted:!!r.votes[p.id],votedCount:Object.keys(r.votes).length,result:r.phase==='result'?r.result.map(a=>({text:a.text,name:names[a.author],votes:a.votes,bonus:a.bonus,points:a.points})):[]};}
function player(name){name=clean(name,24);if(!name)fail('اكتب اسمك أول');return {id:uid(),token:uid(),name,score:0};}
function send(res,obj,status=200){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));}
async function body(req){let raw='';for await(const c of req){raw+=c;if(raw.length>20000)fail('الطلب كبير',413)}try{return JSON.parse(raw||'{}')}catch{fail('طلب غير صالح')}}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&['/','/taqtaga'].includes(url.pathname)){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});return res.end(fs.readFileSync(path.join(__dirname,url.pathname==='/taqtaga'?'public/index.html':(url.searchParams.get('demo')==='1'?'public/index.html':'public/thursday.html'))))}
 if(req.method==='POST'&&url.pathname==='/party-api')return send(res,party.handle(await body(req)));
 if(req.method==='GET'&&url.pathname==='/screen'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});return res.end(fs.readFileSync(path.join(__dirname,'public/screen.html')))}
 if((req.method==='GET'||req.method==='HEAD')&&['/assets/mascot-logo.webp','/assets/mascot-expressions.webp'].includes(url.pathname)){const name=url.pathname.split('/').pop();const file=fs.readFileSync(path.join(__dirname,'public',name));res.writeHead(200,{'Content-Type':'image/webp','Content-Length':file.length,'Cache-Control':'public, max-age=86400'});return res.end(req.method==='HEAD'?undefined:file)}
 if(req.method==='GET'&&url.pathname==='/health')return send(res,{ok:true});
 if(req.method!=='POST'||url.pathname!=='/api')return send(res,{error:'غير موجود'},404);
 const b=await body(req);let r,p;
 if(b.action==='create'){if(rooms.size>=1000)fail('الخادم ممتلئ',503);p=player(b.name);let code;do{code=String(crypto.randomInt(100000,1000000))}while(rooms.has(code));r={code,host:p.id,players:[p],phase:'lobby',round:0,rounds:5,seconds:45,deck:shuffle(questions),answers:[],votes:{},readings:[],readIndex:0,result:[],deadline:null,updated:Date.now()};rooms.set(code,r);return send(res,{token:p.token,state:view(r,p)});}
 r=rooms.get(String(b.code));if(!r)fail('الغرفة غير موجودة أو انتهت',404);tick(r);
 if(b.action==='join'){if(r.phase!=='lobby')fail('اللعبة بدأت، انتظر غرفة جديدة');if(r.players.length>=12)fail('الغرفة ممتلئة');p=player(b.name);if(r.players.some(x=>x.name===p.name))fail('الاسم مستخدم، اختر اسمًا آخر');r.players.push(p);r.updated=Date.now();return send(res,{token:p.token,state:view(r,p)});}
 p=r.players.find(x=>x.token===b.token);if(!p)fail('انضم للغرفة أولًا',401);r.updated=Date.now();const host=p.id===r.host;
 switch(b.action){
 case 'state':break;
 case 'start':if(!host||r.phase!=='lobby')fail('الهوست فقط يقدر يبدأ');if(r.players.length<3)fail('تحتاجون ٣ لاعبين على الأقل');r.rounds=[3,5,10].includes(b.rounds)?b.rounds:5;r.seconds=[30,45,60,90].includes(b.seconds)?b.seconds:45;{const custom=Array.isArray(b.custom)?b.custom.map(x=>clean(x,200)).filter(Boolean).slice(0,50):[];r.deck=[...shuffle(custom),...shuffle(questions)]}begin(r);break;
 case 'answer':if(r.phase!=='write')fail('انتهى وقت الإجابة');if(r.answers.some(a=>a.author===p.id))fail('أرسلت إجابتك مسبقًا');{const t=clean(b.text,240);if(!t)fail('اكتب إجابة');r.answers.push({id:uid(),author:p.id,text:t})}if(r.answers.length===r.players.length)reading(r);break;
 case 'skipwrite':if(!host||r.phase!=='write')fail('غير متاح');reading(r);break;
 case 'nextread':if(r.phase!=='read'||(!host&&r.readings[r.readIndex].reader!==p.id))fail('مو دورك');if(b.index!==r.readIndex+1)fail('تم الانتقال مسبقًا');if(++r.readIndex>=r.readings.length)voting(r);break;
 case 'vote':if(r.phase!=='vote')fail('التصويت انتهى');if(r.votes[p.id])fail('صوّت مرة واحدة');{const a=r.answers.find(a=>a.id===b.answer);if(!a||a.author===p.id)fail('ما تقدر تصوّت لنفسك');r.votes[p.id]=a.id}if(Object.keys(r.votes).length===r.players.length)score(r);break;
 case 'skipvote':if(!host||r.phase!=='vote')fail('غير متاح');score(r);break;
 case 'next':if(!host||r.phase!=='result')fail('غير متاح');if(r.round>=r.rounds){r.phase='final'}else begin(r);break;
 case 'restart':if(!host||r.phase!=='final')fail('غير متاح');r.phase='lobby';r.round=0;r.question=null;r.answers=[];r.result=[];r.votes={};r.readings=[];r.deadline=null;r.players.forEach(x=>x.score=0);break;
 default:fail('طلب غير معروف');}
 return send(res,{state:view(r,p)});
 }catch(e){if(!e.status)console.error(e);send(res,{error:e.status?e.message:'صار خطأ، حاول مرة ثانية'},e.status||500)}});
setInterval(()=>{for(const [code,r] of rooms){tick(r);if(Date.now()-r.updated>4*3600000)rooms.delete(code)}},1000).unref();
if(require.main===module)server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Taqtaga ready'));module.exports=server;
