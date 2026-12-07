{
const {$,$$,seg,onSeg,gantt,COL}=OS.h;
OS.add([
{id:'sched-basics',u:'cpu',t:'Scheduling goals, FCFS and SJF',
lede:'When several processes are ready, the CPU scheduler picks which one runs next. Different choices give very different waiting times.',
idea:`<p>Processes alternate between <b>CPU bursts</b> and <b>I/O bursts</b>. The scheduler runs when a process switches from running to waiting, from running to ready (interrupt), from waiting to ready, or terminates. If it only runs at the first and last of those, the scheduling is <b>non-preemptive</b>; otherwise it is <b>preemptive</b> (the OS can take the CPU away). The <b>dispatcher</b> does the actual switch; the time it takes is the <b>dispatch latency</b>.</p>
<p>What we measure, per process:</p><ul><li><b>Turnaround time</b> = completion time − arrival time.</li><li><b>Waiting time</b> = turnaround − burst time (time spent in the ready queue).</li><li><b>Response time</b> = first time on the CPU − arrival time.</li></ul><p>Plus, overall: <b>CPU utilization</b> and <b>throughput</b> (processes finished per unit of time).</p>
<p><b>FCFS</b> (first come, first served): run in arrival order, non-preemptive. Simple, but one long job in front makes everyone wait: the <b>convoy effect</b>.</p>
<p><b>SJF</b> (shortest job first): run the shortest next CPU burst. It gives the <b>minimum average waiting time</b> (provably optimal), but the OS cannot know the next burst, so it predicts it with an <b>exponential average</b>: <code>τ<sub>n+1</sub> = α·t<sub>n</sub> + (1 − α)·τ<sub>n</sub></code>. The preemptive version is <b>SRTF</b> (shortest remaining time first): a new arrival with a shorter burst than what is left of the current one takes over.</p>`,
lab:'cpu',labArg:'SRTF',terms:[['Preemptive','The OS can take the CPU from a running process.'],['Turnaround time','Completion − arrival.'],['Waiting time','Turnaround − burst.'],['Response time','First run − arrival.'],['Convoy effect','Short jobs stuck behind a long one (FCFS).']],
exam:['Gantt-chart questions: draw the chart, then compute the waiting time per process and the average. Use this simulator to check your hand work.','Read whether SJF is preemptive (SRTF) or not.','Exponential average: with α = 0.5, the new guess is halfway between the last actual burst and the last guess.'],
checks:[['P1, P2 and P3 all arrive at time 0 with bursts 24, 3 and 3, run FCFS in that order. Average waiting time?',['17','3','13','27'],'Waits are 0, 24 and 27; (0 + 24 + 27) / 3 = 17.'],
['Same processes, but with SJF. Average waiting time?',['3','17','6','10'],'Order P2, P3, P1: waits 0, 3 and 6; 9 / 3 = 3.'],
['The previous prediction was τ = 10, the actual burst was 6, and α = 0.5. Next prediction?',['8','6','10','16'],'0.5 × 6 + 0.5 × 10 = 8.'],
['Turnaround time is…',['Completion time − arrival time','Burst time − waiting time','First run − arrival time','Completion time − burst time'],'Waiting time is turnaround minus burst.']]},

{id:'rr-priority',u:'cpu',t:'Round robin, priority and multilevel queues',
lede:'Round robin takes turns in small time slices, which keeps the system responsive. Priority scheduling serves the most important work first, but needs care to avoid starvation.',
idea:`<p><b>Round robin (RR)</b>: each process gets a <b>time quantum</b> <i>q</i> (say 10–100 ms), then goes to the back of the ready queue. Response time is good and nobody starves. If <i>q</i> is huge, RR turns into FCFS; if <i>q</i> is tiny, the CPU spends most of its time on context switches. A rule of thumb: about 80% of CPU bursts should be shorter than <i>q</i>.</p>
<p><b>Priority scheduling</b>: run the highest-priority process (in most textbooks, a <b>smaller number means higher priority</b>). It can be preemptive or not. Low-priority processes may wait forever: <b>starvation</b>. The fix is <b>aging</b>: gradually raise the priority of processes that have waited a long time. SJF is priority scheduling where the priority is the predicted burst.</p>
<p><b>Multilevel queue</b>: separate ready queues (for example system, interactive, batch), each with its own algorithm, and a fixed priority between queues. <b>Multilevel feedback queue (MLFQ)</b>: processes move between queues. A process that uses its whole quantum is CPU-bound, so it drops to a lower queue (with a longer quantum); I/O-bound and interactive processes stay high. Aging can move processes back up.</p>`,
lab:'cpu',labArg:'RR',terms:[['Time quantum','How long a process runs before RR preempts it.'],['Starvation','A process never gets the CPU.'],['Aging','Raising priority the longer a process waits.'],['MLFQ','Several queues; processes move down if CPU-heavy, up if they wait long.']],
exam:['RR convention: when a new process arrives at the same moment one is preempted, the new arrival joins the queue first. Check what your course uses.','Count the context switches: they are the cost of a small quantum.'],
checks:[['RR with q = 4. P1, P2, P3 arrive at 0 with bursts 24, 3, 3. Average waiting time?',['5.67','17','4','7.33'],'P1 runs 0–4, P2 4–7, P3 7–10, then P1 until 30. Waits: P1 6, P2 4, P3 7 → 17 / 3 ≈ 5.67.'],
['What does RR become with a very large quantum?',['FCFS','SJF','Priority scheduling','Nothing changes'],'Every process finishes its burst before the quantum expires.'],
['Which technique prevents starvation in priority scheduling?',['Aging','A larger quantum','Shorter bursts','The convoy effect'],'A long wait slowly raises a process\'s priority.'],
['In an MLFQ, a process uses its entire quantum. What usually happens?',['It moves down to a lower-priority queue','It moves up a queue','It is terminated','It stays exactly where it is'],'Using the full quantum suggests a CPU-bound process.']]},

{id:'sched-advanced',u:'cpu',t:'Multiprocessor and real-time scheduling',
lede:'With several cores, the scheduler must also balance work between them. In real-time systems, finishing before a deadline matters more than average speed.',
idea:`<p><b>Multiprocessor scheduling.</b> In <b>SMP</b> (symmetric multiprocessing) every core schedules itself, usually from its own run queue. <b>Load balancing</b> evens out the queues: <b>push migration</b> (a task moves overloaded queues) or <b>pull migration</b> (an idle core steals work). <b>Processor affinity</b> works against it: a process that stays on the same core keeps its cache warm. <b>Soft affinity</b> means the OS tries to keep it there; <b>hard affinity</b> means it must stay. On <b>NUMA</b> machines, memory close to a core is faster, which adds another reason to stay put.</p>
<p><b>Real-time scheduling.</b> A <b>hard</b> real-time system must meet every deadline (airbag); a <b>soft</b> one gives critical tasks priority but promises nothing. Periodic tasks have a period <i>p</i> and a burst <i>t</i>, so CPU utilization is <i>t / p</i>.</p>
<ul><li><b>Rate-monotonic (RM)</b>: static priorities, where a <b>shorter period means a higher priority</b>. It is guaranteed to meet all deadlines if total utilization is at most <code>N(2<sup>1/N</sup> − 1)</code>: 82.8% for 2 tasks, about 69% as N grows. Above that bound it may or may not work.</li>
<li><b>Earliest deadline first (EDF)</b>: dynamic priorities; whoever's deadline is closest runs. It works whenever total utilization is at most 100%.</li></ul>`,
lab:'rt',terms:[['Processor affinity','Keeping a process on the same core for cache reasons.'],['Load balancing','Spreading work evenly across cores.'],['Rate-monotonic','Static priority: shorter period = higher priority.'],['EDF','Dynamic priority: earliest deadline first.']],
exam:['Know the RM bound formula and the two-task value, 0.828.','Typical question: a task set with U between the RM bound and 1. RM misses a deadline; EDF does not. Draw both timelines.'],
checks:[['Under rate-monotonic scheduling, which task gets the higher priority?',['The one with the shorter period','The one with the longer burst','The one that arrived first','The one with the later deadline'],'Shorter period means it needs the CPU more often.'],
['P1: period 50, burst 20. P2: period 100, burst 35. Is RM guaranteed to meet every deadline?',['Yes: U = 0.75, under the bound of 0.83','No: U = 0.75 exceeds the bound','No: U is over 1','Only EDF can schedule this'],'20/50 + 35/100 = 0.75 ≤ 2(√2 − 1) ≈ 0.828.'],
['Why do schedulers use processor affinity?',['A process that stays on one core keeps its cache warm','To spread work evenly','To meet real-time deadlines','To reduce power use'],'Moving to another core means refilling caches.']]}
]);

/* ---------- CPU scheduling simulator ---------- */
function simCPU(ps,alg,q){
  const n=ps.length,rem=ps.map(p=>p.b),first=Array(n).fill(-1),comp=Array(n).fill(0),seg=[];let t=0,doneN=0,last=null,sw=0;
  const push=(i,s,e)=>{if(e<=s)return;const L=seg[seg.length-1];if(L&&L.i===i&&L.e===s)L.e=e;else{if(L&&L.i!=null&&i!=null)sw++;seg.push({i,s,e})}};
  const avail=()=>ps.map((_,i)=>i).filter(i=>rem[i]>0&&ps[i].a<=t);
  const nextArr=()=>Math.min(...ps.map((p,i)=>rem[i]>0?p.a:Infinity));
  const key={FCFS:i=>[ps[i].a,i],SJF:i=>[ps[i].b,ps[i].a,i],SRTF:i=>[rem[i],i===last?0:1,ps[i].a,i],PRI:i=>[ps[i].p,ps[i].a,i],PPRI:i=>[ps[i].p,i===last?0:1,ps[i].a,i]};
  const best=c=>c.sort((x,y)=>{const a=key[alg](x),b=key[alg](y);for(let k=0;k<a.length;k++)if(a[k]!=b[k])return a[k]-b[k];return 0})[0];
  if(alg=='RR'){
    const order=ps.map((_,i)=>i).sort((x,y)=>ps[x].a-ps[y].a||x-y);let k=0;const Q=[];
    const arrive=()=>{while(k<order.length&&ps[order[k]].a<=t)Q.push(order[k++])};arrive();
    while(doneN<n){if(!Q.length){const nt=ps[order[k]].a;push(null,t,nt);t=nt;arrive();continue}
      const i=Q.shift();if(first[i]<0)first[i]=t;const run=Math.min(q,rem[i]);push(i,t,t+run);t+=run;rem[i]-=run;arrive();
      if(rem[i]>0)Q.push(i);else{comp[i]=t;doneN++}}
  }else if(alg=='SRTF'||alg=='PPRI'){
    let g=0;while(doneN<n&&g++<20000){const c=avail();if(!c.length){const nt=nextArr();push(null,t,nt);t=nt;last=null;continue}
      const i=best(c);if(first[i]<0)first[i]=t;push(i,t,t+1);t++;last=i;if(--rem[i]==0){comp[i]=t;doneN++;last=null}}
  }else{
    while(doneN<n){const c=avail();if(!c.length){const nt=nextArr();push(null,t,nt);t=nt;continue}
      const i=best(c);first[i]=t;push(i,t,t+rem[i]);t+=rem[i];rem[i]=0;comp[i]=t;doneN++}
  }
  return{seg,sw,rows:ps.map((p,i)=>({...p,c:comp[i],tat:comp[i]-p.a,w:comp[i]-p.a-p.b,r:first[i]-p.a}))};
}
OS.simCPU=simCPU;
const PRESETS={text:[['P1',0,8,3],['P2',1,4,1],['P3',2,9,4],['P4',3,5,2]],convoy:[['P1',0,24,3],['P2',0,3,1],['P3',0,3,2]],mix:[['P1',0,10,3],['P2',0,1,1],['P3',0,2,4],['P4',0,1,5],['P5',0,5,2]]};
OS.LAB.cpu=(el,l)=>{
  let alg=l.labArg||'FCFS',q=4,ps=PRESETS.text.map(([n,a,b,p])=>({n,a,b,p}));
  const AL=[['FCFS','FCFS'],['SJF','SJF'],['SRTF','SRTF'],['PRI','Priority'],['PPRI','Priority (preemptive)'],['RR','Round robin']];
  el.innerHTML=`<h3>Try it: CPU scheduling simulator</h3><p class="how">Edit the processes, pick an algorithm, and read the Gantt chart and the times. For priority, a smaller number means a higher priority. Ties go to the earlier arrival.</p>
  <div class="ctl">${seg('ca',AL,alg)}<label data-ql>Quantum<input type="number" min="1" value="${q}" data-q style="width:90px"></label></div>
  <div class="scroll"><table class="mx" data-t></table></div>
  <div class="ctl" style="margin-top:10px"><button class="btn g" data-add>Add process</button><button class="btn g" data-p="text">Textbook set</button><button class="btn g" data-p="convoy">Convoy effect</button><button class="btn g" data-p="mix">Priority set</button></div>
  <div data-g></div><div class="scroll"><table data-r style="width:100%"></table></div><div data-s style="margin-top:10px"></div>`;
  const table=()=>{$('[data-t]',el).innerHTML=`<tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Priority</th><th></th></tr>`+ps.map((p,i)=>`<tr><td><span class="sw" style="background:${COL[i%8]}"></span>${p.n}</td>${['a','b','p'].map(k=>`<td><input type="number" min="${k=='b'?1:0}" value="${p[k]}" data-i="${i}" data-k="${k}" aria-label="${p.n} ${k}"></td>`).join('')}<td>${ps.length>1?`<button class="btn g" data-x="${i}" style="min-height:36px;padding:2px 10px" aria-label="Remove ${p.n}">✕</button>`:''}</td></tr>`).join('');
    $$('[data-k]',el).forEach(inp=>inp.oninput=()=>{const v=Math.floor(+inp.value);if(Number.isFinite(v)){ps[+inp.dataset.i][inp.dataset.k]=inp.dataset.k=='b'?Math.max(1,v):Math.max(0,v);run()}});
    $$('[data-x]',el).forEach(b=>b.onclick=()=>{ps.splice(+b.dataset.x,1);ps.forEach((p,i)=>p.n='P'+(i+1));table();run()});
    $('[data-add]',el).disabled=ps.length>=8};
  const run=()=>{$('[data-ql]',el).style.display=alg=='RR'?'':'none';
    const R=simCPU(ps,alg,q),name=i=>ps[i].n,col=i=>COL[i%8],avg=k=>(R.rows.reduce((s,r)=>s+r[k],0)/R.rows.length);
    $('[data-g]',el).innerHTML=`<p style="margin:16px 0 4px;font-weight:600">Gantt chart</p>`+gantt(R.seg,name,col);
    $('[data-r]',el).innerHTML=`<tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Completion</th><th>Turnaround</th><th>Waiting</th><th>Response</th></tr>`+R.rows.map(r=>`<tr><td style="text-align:left">${r.n}</td><td>${r.a}</td><td>${r.b}</td><td>${r.c}</td><td>${r.tat}</td><td>${r.w}</td><td>${r.r}</td></tr>`).join('')+`<tr style="font-weight:700"><td style="text-align:left">Average</td><td></td><td></td><td></td><td>${+avg('tat').toFixed(2)}</td><td>${+avg('w').toFixed(2)}</td><td>${+avg('r').toFixed(2)}</td></tr>`;
    const all=AL.map(([k,lab])=>[lab,simCPU(ps,k,q).rows.reduce((s,r)=>s+r.w,0)/ps.length]),mx=Math.max(...all.map(a=>a[1]),.01);
    $('[data-s]',el).innerHTML=`<div class="big">Average waiting time: ${+avg('w').toFixed(2)}</div><p style="margin:4px 0 8px;font-size:15px;color:var(--mut)">Context switches between processes: ${R.sw}. Waiting time = turnaround − burst.</p><p style="margin:12px 0 4px;font-weight:600">Same processes, every algorithm${alg=='RR'||true?` (RR with q = ${q})`:''}</p><div class="rows">${all.map(([lab,w])=>`<div class="r"><span>${lab}</span><span class="bar"><i style="width:${w/mx*100}%"></i></span><span class="v">${+w.toFixed(2)}</span></div>`).join('')}</div>`};
  onSeg(el,'ca',v=>{alg=v;run()});$('[data-q]',el).oninput=e=>{q=Math.max(1,Math.floor(+e.target.value)||1);run()};
  $('[data-add]',el).onclick=()=>{ps.push({n:'P'+(ps.length+1),a:ps.length,b:3,p:3});table();run()};
  $$('[data-p]',el).forEach(b=>b.onclick=()=>{ps=PRESETS[b.dataset.p].map(([n,a,b,p])=>({n,a,b,p}));table();run()});
  table();run();
};

/* ---------- real-time: RM vs EDF ---------- */
function simRT(tasks,alg,H){
  const n=tasks.length,rem=Array(n).fill(0),dl=Array(n).fill(0),seg=[],miss=[];
  const push=(i,s,e)=>{const L=seg[seg.length-1];if(L&&L.i===i&&L.e===s)L.e=e;else seg.push({i,s,e})};
  for(let t=0;t<H;t++){
    tasks.forEach((k,i)=>{if(t%k.p==0){if(rem[i]>0)miss.push({t,label:`${k.n} missed its deadline at ${t}`});rem[i]=k.b;dl[i]=t+k.p}});
    const c=tasks.map((_,i)=>i).filter(i=>rem[i]>0);
    if(!c.length){push(null,t,t+1);continue}
    const i=c.sort((x,y)=>alg=='RM'?(tasks[x].p-tasks[y].p||x-y):(dl[x]-dl[y]||x-y))[0];push(i,t,t+1);rem[i]--;
  }
  tasks.forEach((k,i)=>{if(rem[i]>0&&H%k.p==0)miss.push({t:H,label:`${k.n} missed its deadline at ${H}`})});
  return{seg,miss};
}
OS.LAB.rt=el=>{
  let tasks=[{n:'T1',p:50,b:25},{n:'T2',p:80,b:35}];
  el.innerHTML=`<h3>Try it: rate-monotonic vs EDF</h3><p class="how">Each task needs <i>burst</i> time units every <i>period</i>; its deadline is the start of its next period. Red ✕ marks a missed deadline.</p>
  <div class="scroll"><table class="mx" data-t></table></div><div class="ctl" style="margin-top:10px"><button class="btn g" data-p="1">RM fails, EDF works</button><button class="btn g" data-p="2">Both work</button></div><div data-o></div>`;
  const lcm=(a,b)=>{const g=(x,y)=>y?g(y,x%y):x;return a/g(a,b)*b};
  const table=()=>{$('[data-t]',el).innerHTML='<tr><th>Task</th><th>Period</th><th>Burst</th><th>Utilization</th></tr>'+tasks.map((k,i)=>`<tr><td><span class="sw" style="background:${COL[i]}"></span>${k.n}</td><td><input type="number" min="1" value="${k.p}" data-i="${i}" data-k="p"></td><td><input type="number" min="1" value="${k.b}" data-i="${i}" data-k="b"></td><td data-u="${i}"></td></tr>`).join('');
    $$('[data-k]',el).forEach(inp=>inp.oninput=()=>{const v=Math.max(1,Math.floor(+inp.value)||1);tasks[+inp.dataset.i][inp.dataset.k]=v;run()})};
  const run=()=>{tasks.forEach((k,i)=>$(`[data-u="${i}"]`,el).textContent=(k.b/k.p).toFixed(3));
    const U=tasks.reduce((s,k)=>s+k.b/k.p,0),N=tasks.length,bd=N*(2**(1/N)-1),H=Math.min(tasks.reduce((a,k)=>lcm(a,k.p),1),400);
    const rm=simRT(tasks,'RM',H),ed=simRT(tasks,'EDF',H),name=i=>tasks[i].n,col=i=>COL[i];
    $('[data-o]',el).innerHTML=`<div class="out" style="margin-top:12px"><div class="big">U = ${U.toFixed(3)}</div><p style="margin:6px 0 0">RM bound for ${N} tasks: ${N}(2<sup>1/${N}</sup> − 1) = <b>${bd.toFixed(3)}</b>. ${U<=bd?'U is under the bound, so RM is <b class="ok">guaranteed</b> to work.':U<=1?'U is above the RM bound but at most 1: RM is <b>not guaranteed</b> (see the timeline), EDF is.':'<b class="bad">U is over 1: no algorithm can meet every deadline.</b>'}</p></div>
    <p style="margin:16px 0 0;font-weight:600">Rate-monotonic (${rm.miss.length?`<span class="bad">${rm.miss.length} missed deadline${rm.miss.length>1?'s':''}</span>`:'<span class="ok">all deadlines met</span>'})</p>${gantt(rm.seg,name,col,rm.miss)}
    <p style="margin:0;font-weight:600">EDF (${ed.miss.length?`<span class="bad">${ed.miss.length} missed</span>`:'<span class="ok">all deadlines met</span>'})</p>${gantt(ed.seg,name,col,ed.miss)}
    <p style="margin:0;font-size:14px;color:var(--mut)">Showing time 0 to ${H}${H==400?' (capped)':' (one full cycle)'}.</p>`};
  $$('[data-p]',el).forEach(b=>b.onclick=()=>{tasks=b.dataset.p=='1'?[{n:'T1',p:50,b:25},{n:'T2',p:80,b:35}]:[{n:'T1',p:50,b:20},{n:'T2',p:100,b:35}];table();run()});
  table();run();
};
}
