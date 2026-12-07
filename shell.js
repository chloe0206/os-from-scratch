{
const {$,$$}=OS.h,GAME='game/';
const ORDER=OS.UNITS.map(u=>u[0]),UN={};OS.UNITS.forEach(([k,n],i)=>UN[k]=`Unit ${i+1} · ${n}`);
const L=OS.L.map((l,i)=>[l,i]).sort((a,b)=>ORDER.indexOf(a[0].u)-ORDER.indexOf(b[0].u)||a[1]-b[1]).map(x=>x[0]);
let done=new Set();try{done=new Set(JSON.parse(localStorage.getItem('oslearn-done')||'[]'))}catch(e){}
const save=()=>{try{localStorage.setItem('oslearn-done',JSON.stringify([...done]))}catch(e){}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function nav(cur){
  let h=`<a href="#review" class="${cur=='review'?'on':''}"><span class="d">★</span>Final review quiz</a>`,u='';
  L.forEach((l,i)=>{if(l.u!=u){u=l.u;h+=`<h3>${UN[u]}</h3>`}h+=`<a href="#${l.id}" class="${l.id==cur?'on':''}" ${l.id==cur?'aria-current="page"':''}><span class="d${done.has(l.id)?' y':''}">${done.has(l.id)?'✓':''}</span>${i+1}. ${l.t}</a>`});
  h+=`<h3>More practice</h3><a href="${GAME}"><span class="d">▶</span>Memory, storage &amp; files game</a>`;
  $('#side').innerHTML=h;const n=L.filter(l=>done.has(l.id)).length;$('#pt').textContent=`${n} of ${L.length} lessons`;$('#pm').style.width=n/L.length*100+'%';
  const on=$('#side a.on');if(on&&innerWidth<=900)on.scrollIntoView({block:'nearest',inline:'center'});
}
/* a check question; c = [question, [correct, ...wrong], explanation] */
const chk=(c,qi,extra='')=>{const o=shuffle(c[1].map((t,j)=>[t,j]));return`<div class="chk" data-q="${qi}"><p class="q">${qi+1}. ${c[0]}</p><div class="o">${o.map(([t,j])=>`<button data-j="${j}">${t}</button>`).join('')}</div><p class="e" hidden></p>${extra}</div>`};
const bind=(root,list,onAnswer)=>$$('.chk',root).forEach(box=>{const qi=+box.dataset.q,c=list[qi];
  $$('.o button',box).forEach(b=>b.onclick=()=>{if(box.dataset.done)return;box.dataset.done=1;const j=+b.dataset.j;
    $$('.o button',box).forEach(x=>{x.disabled=true;if(+x.dataset.j==0)x.classList.add('r')});if(j!=0)b.classList.add('w');
    const e=$('.e',box);e.hidden=false;e.innerHTML=`<span class="${j==0?'ok':'bad'}">${j==0?'Right.':'Not quite.'}</span> ${c[2]}`;onAnswer(qi,j==0)})});
let rv={units:new Set(ORDER),n:10};
function review(){
  const pool=shuffle(L.filter(l=>rv.units.has(l.u)).flatMap(l=>l.checks.map(c=>({c,l})))).slice(0,rv.n);let right=0,ans=0;
  $('#main').innerHTML=`<div class="crumb">Whole course</div><h2 class="t">Final review quiz</h2><p class="lede">Random questions from the units you pick. Each answer links back to its lesson, so you know what to reread.</p>
  <div class="chips">${OS.UNITS.map(([k],i)=>`<button class="chip" data-u="${k}" aria-pressed="${rv.units.has(k)}">${UN[k].replace(/^Unit \d+ · /,'')}</button>`).join('')}</div>
  <div class="ctl"><label>Questions<select data-n>${[10,20,40].map(n=>`<option${n==rv.n?' selected':''}>${n}</option>`).join('')}</select></label><button class="btn" data-new>New set</button></div>
  <div class="out" data-sc style="position:sticky;top:0;z-index:2">Answered 0 of ${pool.length}</div>
  <div>${pool.map((p,i)=>chk(p.c,i,`<p style="margin:8px 0 0;font-size:14px"><a href="#${p.l.id}">${UN[p.l.u].replace(/^Unit \d+ · /,'')} → ${p.l.t}</a></p>`)).join('')}</div>
  <div class="row" style="margin-top:16px"><button class="btn" data-new2>New set</button></div>`;
  bind($('#main'),pool.map(p=>p.c),(qi,ok)=>{ans++;if(ok)right++;$('[data-sc]').innerHTML=`Answered ${ans} of ${pool.length} · <b>${right} right</b>${ans==pool.length?` (${Math.round(right/ans*100)}%)`:''}`});
  $$('[data-u]').forEach(b=>b.onclick=()=>{const k=b.dataset.u;if(rv.units.has(k)){if(rv.units.size>1)rv.units.delete(k)}else rv.units.add(k);review()});
  $('[data-n]').onchange=e=>{rv.n=+e.target.value;review()};$('[data-new]').onclick=review;$('[data-new2]').onclick=()=>{review();scrollTo(0,0)};
  nav('review');document.title='Final review · OS from Scratch';
}
const hwl=l=>{const from=L.filter(x=>x.rel&&x.rel.includes(l.id)),to=(l.rel||[]).map(id=>L.find(x=>x.id==id)).filter(Boolean);
  if(from.length)return`<div class="hwlink"><b>From your homework and labs:</b> ${from.map(x=>`<a href="#${x.id}">${x.t}</a>`).join(' · ')}</div>`;
  if(to.length)return`<div class="hwlink"><b>Review the lessons first:</b> ${to.map(x=>`<a href="#${x.id}">${x.t}</a>`).join(' · ')}</div>`;return''};
function show(){
  const id=location.hash.slice(1);if(id=='review'){review();scrollTo(0,0);return}
  const i=Math.max(0,L.findIndex(l=>l.id==id)),l=L[i],ans=l.checks.map(()=>null);
  $('#main').innerHTML=`<div class="crumb">${UN[l.u]} · Lesson ${i+1} of ${L.length}</div><h2 class="t">${l.t}</h2><p class="lede">${l.lede}</p>
  ${hwl(l)}<h3 class="s">The idea</h3><div class="idea">${l.idea}</div>
  ${l.lab?'<section class="lab lab-in" id="lab"></section>':''}
  <h3 class="s">Key terms</h3><dl class="terms">${l.terms.map(t=>`<div><dt>${t[0]}</dt><dd>${t[1]}</dd></div>`).join('')}</dl>
  <h3 class="s">On the exam</h3><div class="exam"><ul>${l.exam.map(e=>`<li>${e}</li>`).join('')}</ul></div>
  <h3 class="s">Check yourself</h3><div id="ck">${l.checks.map((c,qi)=>chk(c,qi)).join('')}</div>
  <div class="nav">${i>0?`<a class="btn g" href="#${L[i-1].id}">← ${L[i-1].t}</a>`:'<span></span>'}${i<L.length-1?`<a class="btn" href="#${L[i+1].id}">Next: ${L[i+1].t} →</a>`:`<a class="btn" href="#review">Finished. Take the final review →</a>`}</div>`;
  if(l.lab){try{OS.LAB[l.lab]($('#lab'),l)}catch(e){$('#lab').innerHTML='<p>This simulator could not start.</p>';console.error(e)}}
  bind($('#ck'),l.checks,(qi,ok)=>{ans[qi]=ok;if(ans.every(a=>a!=null)){done.add(l.id);save();nav(l.id)}});
  nav(l.id);document.title=`${l.t} · OS from Scratch`;scrollTo(0,0);
}
addEventListener('hashchange',show);show();
}
