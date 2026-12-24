const crypto=require('node:crypto');
const original=require('./questions.json');
const rooms=new Map(), uid=()=>crypto.randomBytes(18).toString('hex');
const shuffle=x=>{x=[...x];for(let i=x.length-1;i>0;i--){let j=crypto.randomInt(i+1);[x[i],x[j]]=[x[j],x[i]]}return x};
const clean=(x,n=240)=>typeof x==='string'?x.trim().slice(0,n):'';
const error=(m,s=400)=>{throw Object.assign(Error(m),{status:s})};
const games={
taqtaga:{name:'طقطقة',icon:'😂',desc:'أضحك إجابة تفوز',min:3},
spy:{name:'المندس',icon:'🕵️',desc:'سؤال مختلف للاعب واحد. اكتشفوه!',min:3},
liar:{name:'صادق ولا نصاب؟',icon:'🤥',desc:'ألّف كذبة مقنعة واكتشف الحقيقة',min:3},
court:{name:'المحكمة',icon:'⚖️',desc:'قضية عبثية ومحامون وهيئة محلفين',min:4},
match:{name:'على نفس الموجة',icon:'🧠',desc:'اكتب نفس إجابة شريكك',min:4},
who:{name:'مين فينا؟',icon:'👀',desc:'صوّت سرًا على أحد الموجودين',min:3},
market:{name:'سوق الهبد',icon:'💰',desc:'سوّق منتجًا عبثيًا واستثمر في الأفضل',min:3},
trap:{name:'ورّط خويك',icon:'🎭',desc:'اكتب ورطة وتصرّف في ورطة غيرك',min:3},
story:{name:'كمل السالفة',icon:'📖',desc:'كل واحد يضيف جملة دون رؤية الباقي',min:3},
guess:{name:'اعرف خويك',icon:'🔍',desc:'خمّن صاحب كل إجابة مجهولة',min:3},
press:{name:'المؤتمر الصحفي',icon:'🎤',desc:'شخصية سرية وأسئلة تكشفها',min:3}
};
const banks={
spy:[['وش أفضل وجبة في الكشتة؟','وش أسوأ وجبة في الكشتة؟'],['وش مكان تروح له إذا طفشت؟','وش مكان مستحيل تروح له؟'],['وش شيء مستحيل تنساه بالسفر؟','وش شيء دايم تنساه بالسفر؟'],['وش أفضل وقت للنوم؟','وش أسوأ وقت للنوم؟'],['وش أكثر شيء تحبه في الصيف؟','وش أكثر شيء تكرهه في الصيف؟'],['وش تشتري لو معك مليون؟','وش ما تشتريه حتى لو معك مليون؟']],
liar:[['وش الحيوان اللي بصمات أصابعه تشبه بصمات الإنسان؟','الكوالا'],['كم قلب عند الأخطبوط؟','ثلاثة قلوب'],['وش أكبر صحراء في العالم؟','القارة القطبية الجنوبية'],['وش الكوكب اللي يومه أطول من سنته؟','الزهرة'],['وش اسم أكبر محيط؟','المحيط الهادئ'],['وش العنصر اللي رمزه Fe؟','الحديد'],['كم عدد عظام جسم الإنسان البالغ عادة؟','206 عظمة'],['وش الغاز الأكثر وجودًا في الغلاف الجوي للأرض؟','النيتروجين']],
court:['أكل آخر قطعة لحم بالعزيمة وأنكر','نام في الكشتة وخلى الربع يفكون العفش','غيّر موعد الطلعة بدون ما يعلم أحد','طلب حساب منفصل بعد ما أكل من صحون الجميع','أرسل استكر بالغلط في قروب العمل'],
match:['أول شيء يخطر ببالك إذا قلت كشتة؟','أشهر أكلة سعودية؟','شيء تلقاه بكل سيارة؟','حيوان يخوفك؟','شيء ما تطلع من البيت بدونه؟','أول شيء تسويه يوم الجمعة؟','شيء ينشرب مع التمر؟'],
who:['مين أكثر واحد يتأخر عن الموعد؟','مين أكثر واحد يضحك في وقت غلط؟','مين أكثر واحد ممكن يصير مشهور؟','مين أكثر واحد ينسى وين وقف سيارته؟','مين أكثر واحد يتحمس للسفر؟','مين أكثر واحد يطلب أكل بعد العشاء؟','مين أكثر واحد يصلح يكون قائد الرحلة؟'],
market:['مكيف يشتغل بالشتاء بس','مظلة مثقوبة','كرسي يصفق إذا جلست','سيارة تمشي للخلف فقط','جوال يشحن نفسه بالكلام','ساعة تصحيك بعد الدوام','نظارة تكبر حجم الفاتورة','ريموت يتحكم في باب الجيران','كوب يشتكي من القهوة','حذاء يصدر صوت تصفيق'],
story:['في ليلة الخميس، طلعنا كشتة وفجأة…','صحيت من النوم ولقيت رسالة غريبة…','دخل خويي المطعم وقال للجرسون…','ركبنا الطيارة وفجأة أعلن الطيار…','كان فيه رجال رايح يشتري قهوة…'],
guess:['وش أغبى شيء شريته وندمت عليه؟','وش موقف محرج صار لك؟','وش أغرب عادة عندك؟','وش وظيفة كنت تحلم فيها وأنت صغير؟','وش شيء ما يعرفه عنك أغلب الربع؟','وش أكلة ما تطيقها؟'],
press:['حلاق قص شعر زبون بالغلط','لاعب ضيع بلنتي في النهائي','شيف احترقت كبسته','مذيع نام على الهواء','سائق تاكسي ضاع في حارته','قائد رحلة نسى مكان الكشتة','مدير شركة تبيع الهواء','بائع عطور فقد حاسة الشم']
};
const norm=s=>clean(s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064b-\u065f\s\p{P}]/gu,'');
function phase(r,p,ids){r.phase=p;r.eligible=ids||r.players.map(x=>x.id);r.inputs={};r.deadline=Date.now()+r.seconds*1000}
function begin(r){r.round++;r.data={};r.reveal=[];r.note='';r.options=[];r.prompt='';r.roles={};r.private={};const ids=r.players.map(p=>p.id), a=shuffle(ids), key=r.game;
let deck=r.deck, item=deck.length?deck[(r.round-1)%deck.length]:null;
if(key==='taqtaga'){r.prompt=item;phase(r,'write')}
if(key==='spy'){r.data.spy=a[0];r.prompt='جاوب على سؤالك بدون ما تكشفه للربع';for(const id of ids)r.private[id]=item[id===a[0]?1:0];r.data.pair=item;phase(r,'write')}
if(key==='liar'){r.prompt=item[0];r.data.truth=item[1];phase(r,'write')}
if(key==='court'){r.prompt='التهمة: '+item;r.roles[a[0]]='المتهم';r.roles[a[1]]='محامي الدفاع';r.roles[a[2]]='المدعي';for(const id of a.slice(3))r.roles[id]='هيئة المحلفين';r.data.court=a;r.data.charge=item;phase(r,'write',a.slice(0,3))}
if(key==='match'){r.prompt=item;r.data.pairs=[];for(let i=0;i<a.length;i+=2){const pair=a.slice(i,i+2);r.data.pairs.push(pair);for(const id of pair)r.private[id]='شريكك: '+(pair.length===2?r.players.find(p=>p.id===pair.find(x=>x!==id)).name:'بدون شريك هذه الجولة')};phase(r,'write')}
if(key==='who'){r.prompt=item;r.options=r.players.map(p=>({id:p.id,text:p.name}));phase(r,'vote')}
if(key==='market'){r.prompt='سوّق منتجك بأفضل إعلان ممكن';for(let i=0;i<a.length;i++)r.private[a[i]]=banks.market[(i+r.round-1)%banks.market.length];phase(r,'write')}
if(key==='trap'){r.prompt='اكتب موقفًا محرجًا تورّط فيه خويك';phase(r,'write')}
if(key==='story'){r.prompt=item;phase(r,'write')}
if(key==='guess'){r.prompt=item;phase(r,'write')}
if(key==='press'){r.data.guest=a[0];r.data.character=item;r.roles[a[0]]='ضيف المؤتمر';for(const id of a.slice(1)){r.roles[id]='صحفي';r.private[id]='الشخصية السرية: '+item};r.prompt='اكتب سؤالًا للضيف يلمح إلى شخصيته دون كشفها';phase(r,'write',a.slice(1))}
}
const person=(r,id)=>r.players.find(x=>x.id===id)?.name||'لاعب';
const add=(r,id,n)=>{let p=r.players.find(p=>p.id===id);if(p)p.score+=n};
function finish(r,note,rows=[]){r.phase='result';r.deadline=null;r.note=note;r.reveal=rows;r.eligible=[];r.inputs={}}
function optionsFrom(entries){return shuffle(entries.map(([author,text])=>({id:uid(),author,text})))}
const ownVote=(o,id)=>o.author===id||o.id===id;
function vote(r,opts,ids){r.options=opts;phase(r,'vote',ids)}
function finishVote(r){let key=r.game, ballots=Object.entries(r.inputs), opts=r.options;
let count=id=>ballots.filter(([,v])=>v===id).length;
if(key==='spy'){let spy=r.data.spy;for(const [id,v] of ballots)if(id!==spy&&v===spy)add(r,id,2);if(!ballots.some(([id,v])=>id!==spy&&v===spy))add(r,spy,3);return finish(r,'المندس: '+person(r,spy),r.data.clues.map(o=>({title:person(r,o.author),text:o.text+' — '+r.data.pair[o.author===spy?1:0]})))}
if(key==='liar'){let truth=opts.find(o=>o.truth);for(const [id,v] of ballots){const o=opts.find(o=>o.id===v);if(o?.truth)add(r,id,2);else if(o?.author)add(r,o.author,1)}return finish(r,'الإجابة الصحيحة: '+truth.text,opts.map(o=>({title:o.truth?'الحقيقة':person(r,o.author),text:o.text+' · '+count(o.id)+' أصوات'})))}
if(key==='court'){let guilty=count('guilty'),not=count('innocent');const a=r.data.court;if(guilty>not)add(r,a[2],2);else if(not>guilty){add(r,a[0],2);add(r,a[1],2)}return finish(r,guilty>not?'الحكم: مذنب':not>guilty?'الحكم: بريء':'الحكم: تعادل',r.data.clues.map(o=>({title:r.roles[o.author]+' · '+person(r,o.author),text:o.text})).concat([{title:'الأصوات',text:'مذنب '+guilty+' — بريء '+not}]))}
if(key==='guess'){let target=r.data.clues[r.data.guessIndex];for(const [id,v] of ballots)if(v===target.author)add(r,id,2);r.data.guessRows.push({title:person(r,target.author),text:target.text+' · '+count(target.author)+' تخمين صحيح'});r.data.guessIndex++;if(r.data.guessIndex<r.data.clues.length)return nextGuess(r);return finish(r,'انكشفت كل الإجابات!',r.data.guessRows)}
let high=Math.max(0,...opts.map(o=>count(o.id)));
return finish(r,key==='who'?'اختيار الربع':'نتائج التصويت',opts.map(o=>{let n=count(o.id),id=o.author||o.id,points=key==='who'?n:key==='market'?n*100:n+(n===high&&n>0?2:0);add(r,id,points);return key==='market'?{title:person(r,id),product:o.product,text:o.text,votes:n,points}:key==='trap'?{title:person(r,id),scenario:o.scenario,text:o.text,votes:n,points}:{title:person(r,id),text:(key==='who'?'':o.text+' · ')+n+' أصوات · +'+points}}).sort((a,b)=>0))
}
function nextGuess(r){let target=r.data.clues[r.data.guessIndex];r.prompt='مين كتب: '+target.text;vote(r,shuffle(r.players.map(p=>({id:p.id,text:p.name}))),r.players.filter(p=>p.id!==target.author).map(p=>p.id));}
function startRead(r,entries){if(entries.length<2)return finish(r,'ما وصلت إجابات كافية');const a=shuffle(entries);r.data.readings=a.map(o=>({o}));r.data.readIndex=0;r.options=a;r.phase='read';r.deadline=null;r.eligible=[];}
function advance(r){const key=r.game, entries=Object.entries(r.inputs), opts=optionsFrom(entries);
if(r.phase==='vote')return finishVote(r);
if(r.phase==='guesschar'){let text=r.inputs[r.data.guest]||'لم يخمّن',correct=norm(text)===norm(r.data.character);if(correct)add(r,r.data.guest,3);return finish(r,'الشخصية: '+r.data.character,[{title:person(r,r.data.guest),text:'تخمينه: '+text+(correct?' ✅':'')},...r.data.clues.map(o=>({title:person(r,o.author),text:o.text}))])}
if(r.phase==='trapanswer'){opts.forEach(o=>o.scenario=r.private[o.author]);r.prompt='صوّت لأفضل تصريفة للورطة';return vote(r,opts);}
if(key==='taqtaga')return startRead(r,opts);
if(key==='spy'){r.data.clues=opts;r.prompt='مين المندس؟ ناقشوا الإجابات وصوّتوا';return vote(r,r.players.map(p=>({id:p.id,text:p.name})))}
if(key==='liar'){const truth={id:uid(),text:r.data.truth,truth:true};return vote(r,shuffle(opts.filter(o=>norm(o.text)!==norm(truth.text)).concat(truth)))}
if(key==='court'){r.data.clues=r.data.court.slice(0,3).map(id=>({author:id,text:r.inputs[id]||'لم تُقدَّم مرافعة'}));r.data.readings=r.data.clues.map(o=>({o}));r.data.readIndex=0;r.phase='read';r.deadline=null;r.eligible=[];r.inputs={};return;}
if(key==='match'){let rows=r.data.pairs.map(pair=>{let texts=pair.map(id=>r.inputs[id]||'');let ok=pair.length===2&&norm(texts[0])&&norm(texts[0])===norm(texts[1]);if(ok)pair.forEach(id=>add(r,id,2));return {title:pair.map(id=>person(r,id)).join(' و '),text:texts.join(' | ')+(ok?' ✅':'')}});return finish(r,'نشوف مين على نفس الموجة',rows)}
if(key==='market'){opts.forEach(o=>o.product=r.private[o.author]);r.prompt='استثمر ١٠٠ ريال افتراضي في أفضل إعلان';return vote(r,opts)}
if(key==='trap'){if(opts.length<2)return finish(r,'ما وصلت ورطات كافية');r.private={};let a=shuffle(opts);a.forEach((o,i)=>{r.private[a[(i+1)%a.length].author]=o.text});r.prompt='وش تصريفك لهذي الورطة؟';return phase(r,'trapanswer',a.map(o=>o.author))}
if(key==='story'){let rows=r.players.filter(p=>Object.hasOwn(r.inputs,p.id)).map(p=>({title:p.name,text:r.inputs[p.id]}));return finish(r,r.prompt+' '+rows.map(o=>o.text).join(' '),rows)}
if(key==='guess'){if(!opts.length)return finish(r,'ما وصلت إجابات');r.data.clues=opts;r.data.guessRows=[];r.data.guessIndex=0;return nextGuess(r)}
if(key==='press'){r.data.clues=opts;r.prompt='يا ضيف المؤتمر، اقرأ الأسئلة وخمّن شخصيتك. تقدر تجاوب شفهيًا قبل التخمين.';return phase(r,'guesschar',[r.data.guest])}
}
function tick(r){if(r.deadline&&Date.now()>=r.deadline){advance(r);bots(r)}}
function state(r,p){tick(r);const k=r.game, rd=r.data?.readings?.[r.data.readIndex], eligible=r.eligible||[];let clue=[];
if(r.phase==='vote'&&(k==='spy'||k==='court'))clue=(r.data.clues||[]).map(o=>({title:k==='court'?r.roles[o.author]+' · '+person(r,o.author):person(r,o.author),text:o.text}));
if(r.phase==='guesschar')clue=(r.data.clues||[]).map(o=>({title:person(r,o.author),text:o.text}));
return {demo:!!r.demo,code:r.code,host:r.host,me:p.id,players:r.players.map(({id,name,score})=>({id,name,score})),phase:r.phase,game:k,round:r.round,rounds:r.rounds,prompt:r.prompt,private:r.private?.[p.id],role:r.roles?.[p.id],deadline:r.deadline,serverNow:Date.now(),eligible:eligible.includes(p.id),done:Object.hasOwn(r.inputs||{},p.id),submitted:Object.keys(r.inputs||{}).length,total:eligible.length,clue,options:r.phase==='vote'?r.options.map(o=>({id:o.id,text:o.text,...(k==='market'?{product:o.product}:k==='trap'?{scenario:o.scenario}:{}),disabled:ownVote(o,p.id)})):[],read:r.phase==='read'?{text:rd.o.text,index:r.data.readIndex+1,total:r.data.readings.length,...(k==='court'?{role:r.roles[rd.o.author],name:person(r,rd.o.author)}:{})}:null,...(k==='court'?{charge:r.data?.charge}: {}),note:r.note,reveal:r.phase==='result'?r.reveal:[]}}
function screenState(r){
const s=state(r,{id:'__display__'});const {private:secret,role,me,eligible,done,...pub}=s;
if(r.phase==='read'){const rd=r.data.readings[r.data.readIndex];pub.read={...s.read,text:rd.o.text};}
if(r.phase==='write'&&r.game==='spy')pub.prompt='كل لاعب يجاوب على سؤاله الخاص في الجوال';
if(r.phase==='write'&&r.game==='press')pub.prompt='الصحفيون يكتبون أسئلتهم للضيف';
pub.options=pub.options.map(({id,text,product,scenario})=>({id,text,...(r.game==='market'?{product}:r.game==='trap'?{scenario}:{})}));
return pub;
}
function make(name){name=clean(name,24);if(!name)error('اكتب اسمك');return {id:uid(),token:uid(),name,score:0}}

const botLines={
taqtaga:['كنت أحسب الموضوع تجريبي','خلوها على الله واطلبوا عشاء','هذا من اختصاص الوالد'],
spy:['الكبسة','البيت','القهوة'],
liar:['أستراليا','البطريق','سبعة عشر'],
court:['أطالب بتعويضي بصحن كبسة','المتهم بريء، والشهود كانوا مشغولين بالقهوة','الأدلة واضحة: آخر قطعة اختفت'],
match:['قهوة','تمر','الجوال'],
market:['عرض الخميس: اشتر واحد وخذ مشكلة مجانية!','منتج يغير حياتك، للأسوأ غالبًا','لا تفكر كثير، الفلوس تروح وتجي'],
trap:['دخلت عزيمة بالغلط وطلبوا منك كلمة','ضعت في البر والجوال ما فيه شحن','أرسلت رسالة خاصة لقروب العائلة'],
story:['طلع من الشنطة ضب لابس نظارة','وفجأة جاء واحد يوزع كبسة على المارة','وفي النهاية اكتشفنا أن كل هذا حلم'],
guess:['شريت جهاز وافل وما استخدمته','كنت أبي أصير طيار','أنسى وين حطيت المفتاح'],
press:['هل شغلك له علاقة بالأكل؟','وش أسوأ يوم مر عليك في شغلك؟','هل الناس يصفقون لك عادة؟']
};
function bots(r){if(!r.demo)return;for(let guard=0;guard<30;guard++){
if(!['write','vote','trapanswer','guesschar'].includes(r.phase))return;
const key=r.game;
for(let i=0;i<r.players.length;i++){let p=r.players[i];if(!p.bot||!r.eligible.includes(p.id)||Object.hasOwn(r.inputs,p.id))continue;
if(r.phase==='vote'){let choices=r.options.filter(o=>!ownVote(o,p.id));if(choices.length)r.inputs[p.id]=choices[(r.round+i)%choices.length].id;}
else if(r.phase==='trapanswer')r.inputs[p.id]=['أقول لهم إني مندوب توصيل وأطلع','أتصل بخويي وأقول له الحقني','أتصرف بثقة كأن كل شيء مخطط له'][i%3];
else if(r.phase==='guesschar')r.inputs[p.id]=r.data.character;
else r.inputs[p.id]=(botLines[key]||botLines.taqtaga)[i%3];}
if(Object.keys(r.inputs).length===r.eligible.length){advance(r);continue}return;
}}

function handle(b){let r,p;
if(b.action==='create'||b.action==='demo'){if(rooms.size>=1000)error('الخادم ممتلئ',503);p=make(b.name);let code;do{code=String(crypto.randomInt(100000,1000000))}while(rooms.has(code));r={code,host:p.id,players:[p],phase:'lobby',game:Object.hasOwn(games,b.game)?b.game:'taqtaga',round:0,rounds:3,seconds:60,inputs:{},eligible:[],updated:Date.now()};if(b.action==='demo'){r.demo=true;r.players.push(...['سعد','نواف','خالد'].map(name=>({...make(name+' (افتراضي)'),bot:true})));}rooms.set(code,r);return {token:p.token,state:state(r,p)}}
r=rooms.get(String(b.code));if(!r)error('الغرفة غير موجودة',404);tick(r);
if(b.action==='screen')return {state:screenState(r)};
r.updated=Date.now();
if(b.action==='join'){if(r.demo)error('هذه غرفة فردية');if(r.phase!=='lobby')error('انتظر حتى يرجع الهوست للغرفة');if(r.players.length>=12)error('الغرفة ممتلئة');p=make(b.name);if(r.players.some(x=>x.name===p.name))error('الاسم مستخدم');r.players.push(p);return {token:p.token,state:state(r,p)}}
p=r.players.find(x=>x.token===b.token);if(!p)error('ادخل الغرفة',401);const host=p.id===r.host;const requireHost=()=>{if(!host)error('الهوست فقط')};
switch(b.action){
case 'state':break;
case 'select':requireHost();if(r.phase!=='lobby'||!Object.hasOwn(games,b.game))error('غير متاح');r.game=b.game;break;
case 'start':requireHost();if(r.phase!=='lobby'||r.players.length<games[r.game].min)error('عدد اللاعبين غير كافٍ');r.rounds=[3,5,10].includes(b.rounds)?b.rounds:3;r.seconds=[30,60,90,120].includes(b.seconds)?b.seconds:60;r.round=0;r.players.forEach(p=>p.score=0);r.deck=shuffle(r.game==='taqtaga'?original:banks[r.game]||[]);begin(r);break;
case 'submit':if(!['write','trapanswer','guesschar','vote'].includes(r.phase)||!r.eligible.includes(p.id)||Object.hasOwn(r.inputs,p.id))error('لا يمكنك الإرسال الآن');if(r.phase==='vote'){let o=r.options.find(x=>x.id===b.value);if(!o)error('اختيار غير صالح');if(ownVote(o,p.id))error('ما تقدر تصوّت لنفسك');r.inputs[p.id]=o.id}else{let value=clean(b.value);if(!value)error('اكتب إجابتك');r.inputs[p.id]=value}if(Object.keys(r.inputs).length===r.eligible.length)advance(r);break;
case 'skip':requireHost();if(!r.deadline)error('غير متاح');advance(r);break;
case 'readnext':if(r.phase!=='read'||!host)error('الهوست فقط ينتقل للإجابة التالية');if(b.index!==r.data.readIndex+1)error('انتقلتم بالفعل');if(++r.data.readIndex>=r.data.readings.length){if(r.game==='court'){r.prompt='بعد سماع المرافعات، ما حكم المحكمة؟';vote(r,[{id:'guilty',text:'مذنب'},{id:'innocent',text:'بريء'}],r.data.court.slice(3));}else vote(r,r.options);}break;
case 'next':requireHost();if(r.phase!=='result')error('غير متاح');if(r.round>=r.rounds){r.phase='final';r.deadline=null}else begin(r);break;
case 'lobby':requireHost();r.phase='lobby';r.round=0;r.deadline=null;r.inputs={};r.eligible=[];r.note='';r.prompt='';r.private={};r.roles={};r.data={};r.players.forEach(p=>p.score=0);break;
default:error('طلب غير صالح')}
bots(r);return {state:state(r,p)}
}
setInterval(()=>{for(const [id,r] of rooms){tick(r);if(Date.now()-r.updated>4*3600000)rooms.delete(id)}},1000).unref();
module.exports={games,handle};
