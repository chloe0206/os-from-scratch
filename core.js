window.OS={L:[],LAB:{},h:{},
UNITS:[['basics','OS basics'],['proc','Processes and threads'],['cpu','CPU scheduling'],['sync','Synchronization'],['dead','Deadlocks'],['mem','Memory'],['sto','Storage'],['fs','File systems'],['prot','Protection, security and virtualization'],['hw','Homework and labs']],
add(ls){this.L.push(...ls)}};
{
const h=OS.h;
h.$=(s,r=document)=>r.querySelector(s);
h.$$=(s,r=document)=>[...r.querySelectorAll(s)];
h.fmtB=b=>{const u=['B','KB','MB','GB','TB','PB','EB'];let i=0;while(b>=1024&&i<6){b/=1024;i++}return(+b.toFixed(2)).toLocaleString()+' '+u[i]};
h.seg=(name,opts,val)=>`<div class="seg" data-seg="${name}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${String(v)==String(val)}">${l}</button>`).join('')}</div>`;
h.onSeg=(el,name,fn)=>{const bs=h.$$(`[data-seg="${name}"] button`,el);bs.forEach(b=>b.onclick=()=>{bs.forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v)})};
h.COL=['#1240e0','#0d7a45','#b4471b','#7a3fb0','#0e7490','#a1186b','#5b6b00','#8a5a00'];
/* Gantt chart: seg = [{i,s,e}] (i null = idle) */
h.gantt=(seg,name,col,marks=[])=>{
  if(!seg.length)return'';const T0=seg[0].s,T=seg[seg.length-1].e-T0||1,pc=x=>(x-T0)/T*100;
  let ticks=[],last=-1e9;for(const s of seg){if(pc(s.s)-last>=4.5){ticks.push(s.s);last=pc(s.s)}}
  const end=seg[seg.length-1].e;if(pc(end)-last<4.5)ticks.pop();ticks.push(end);
  return`<div class="gantt">${seg.map(s=>`<div class="g${s.i==null?' idle':''}" style="left:${pc(s.s)}%;width:${(s.e-s.s)/T*100}%;${s.i==null?'':`background:${col(s.i)}`}" title="${s.i==null?'idle':name(s.i)}: ${s.s}–${s.e}">${(s.e-s.s)/T>.035?(s.i==null?'idle':name(s.i)):''}</div>`).join('')}
  ${marks.map(m=>`<div class="miss" style="left:${pc(m.t)}%" title="${m.label}">✕</div>`).join('')}
  ${ticks.map(t=>`<span class="tk" style="left:${pc(t)}%">${t}</span>`).join('')}</div>`};

/* generic lab: step-through list.  lesson.steps = {t, how, items:[html]} */
OS.LAB.steps=(el,l)=>{
  const S=l.steps;let k=0;
  el.innerHTML=`<h3>${S.t}</h3><p class="how">${S.how}</p>${S.code?`<pre class="code">${S.code}</pre>`:''}<ol class="steps"></ol><div class="ctl" style="margin-top:12px"><button class="btn g" data-b>Back</button><button class="btn" data-n>Next step</button></div>`;
  const go=()=>{h.$('.steps',el).innerHTML=S.items.map((s,i)=>`<li class="${i<=k?'on':''}${i==k?' now':''}"><b>${i+1}.</b> ${s}</li>`).join('');h.$('[data-b]',el).disabled=k==0;h.$('[data-n]',el).textContent=k==S.items.length-1?'Start over':'Next step'};
  h.$('[data-b]',el).onclick=()=>{k--;go()};h.$('[data-n]',el).onclick=()=>{k=k==S.items.length-1?0:k+1;go()};go();
};
/* generic lab: sort items into categories.  lesson.sort = {t, how, cats:[..], items:[[text, catIndex, why]]} */
OS.LAB.sort=(el,l)=>{
  const S=l.sort,ans=S.items.map(()=>null);
  el.innerHTML=`<h3>${S.t}</h3><p class="how">${S.how}</p><div class="sorts"></div><p class="sc" style="margin:12px 0 0;font-weight:600"></p><button class="btn g" data-r style="margin-top:8px">Start over</button>`;
  const go=()=>{
    h.$('.sorts',el).innerHTML=S.items.map((it,i)=>`<div class="sortrow"><div><b>${it[0]}</b>${ans[i]!=null?`<div style="font-size:15px;margin-top:4px"><span class="${ans[i]==it[1]?'ok':'bad'}">${ans[i]==it[1]?'Right.':'No: '+S.cats[it[1]]+'.'}</span> ${it[2]}</div>`:''}</div><div class="seg">${S.cats.map((c,j)=>`<button type="button" data-i="${i}" data-j="${j}" aria-pressed="${ans[i]==j}" ${ans[i]!=null?'disabled':''}>${c}</button>`).join('')}</div></div>`).join('');
    h.$$('[data-i]',el).forEach(b=>b.onclick=()=>{ans[+b.dataset.i]=+b.dataset.j;go()});
    const n=ans.filter(a=>a!=null).length,r=ans.filter((a,i)=>a===S.items[i][1]).length;
    h.$('.sc',el).textContent=n?`${r} of ${n} right${n==S.items.length?' (all done)':''}`:'';
  };
  h.$('[data-r]',el).onclick=()=>{ans.fill(null);go()};go();
};
}
