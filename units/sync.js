{
const {$,$$,seg,onSeg}=OS.h;
OS.add([
{id:'race',u:'sync',t:'Race conditions and the critical-section problem',
lede:'When two threads update shared data at the same time, the result can depend on exactly how their instructions interleave. That is a race condition.',
idea:`<p><code>count++</code> looks like one step, but the CPU does it in three: load <code>count</code> into a register, add 1, store it back. If another thread runs <code>count--</code> at the same time, and the scheduler switches between those steps, one of the updates can be lost. Starting from 5, you can end with 4, 5 or 6.</p>
<p>A <b>race condition</b> is when the outcome depends on the order in which threads run. The fix is to make the code that touches shared data a <b>critical section</b>, and make sure only one thread is in it at a time. Every thread follows the same pattern: <b>entry section</b> (ask permission), critical section, <b>exit section</b> (give it back), then the remainder of its code.</p>
<p>Any solution must satisfy three requirements:</p><ol><li><b>Mutual exclusion</b>: at most one thread is in its critical section at a time.</li><li><b>Progress</b>: if nobody is in the critical section, a thread that wants in cannot be kept waiting forever by threads that are not even trying.</li><li><b>Bounded waiting</b>: there is a limit on how many times others can go first after a thread asks to enter (no starvation).</li></ol>`,
lab:'race',terms:[['Race condition','Result depends on the timing of threads.'],['Critical section','Code that accesses shared data.'],['Mutual exclusion','Only one thread in the critical section at a time.'],['Progress','The decision about who enters next cannot be postponed forever.'],['Bounded waiting','A limit on how often others can go first.']],
exam:['Be able to write out an interleaving that loses an update, instruction by instruction.','Know the three requirements by name, and be able to say which one a broken "solution" violates.'],
checks:[['count = 5. One thread runs count++ while another runs count--, with no locking. Which final values are possible?',['4, 5 or 6','Only 5','5 or 6','4 or 6'],'Depending on which store happens last, either update can be lost, or neither.'],
['Which is NOT one of the three critical-section requirements?',['Threads must run in a fixed order','Mutual exclusion','Progress','Bounded waiting'],'Ordering is not required, only safety, progress and no starvation.'],
['A race condition is…',['When the result depends on the timing of concurrent threads','When two threads wait for each other forever','When a thread never gets the CPU','When the CPU runs threads in parallel'],'Waiting forever is deadlock; never running is starvation.']]},

{id:'locks',u:'sync',t:'Peterson\'s solution, atomic instructions and mutex locks',
lede:'How do you build the entry and exit sections? In software alone (Peterson), with special hardware instructions, or with a lock built on top of them.',
idea:`<p><b>Peterson's solution</b> works for two threads using two shared variables: <code>flag[i]</code> ("I want in") and <code>turn</code> ("whose turn it is if we both want in"). Thread <i>i</i> sets its flag, then politely gives the turn to the other thread, then waits while the other one wants in and it is the other one's turn. It meets all three requirements. On modern CPUs, though, instructions may be reordered, so it needs <b>memory barriers</b> to really work.</p>
<p><b>Hardware support</b>: special instructions that are <b>atomic</b> (cannot be interrupted halfway). <code>test_and_set(&amp;lock)</code> sets a flag to true and returns its old value. <code>compare_and_swap(&amp;value, expected, new)</code> sets value to new only if it currently equals expected. A loop around either one makes a simple lock. <b>Atomic variables</b> (like an atomic integer) are built from these.</p>
<p>A <b>mutex lock</b> wraps this up: <code>acquire()</code> before the critical section, <code>release()</code> after. A <b>spinlock</b> busy-waits (loops) until the lock is free. Spinning wastes CPU, but avoids a context switch, so it is the right choice on multicore systems when locks are held only very briefly.</p>`,
lab:'steps',steps:{t:'Walk through: Peterson\'s solution under pressure',how:'Both threads want the critical section at the same moment. Follow the shared variables.',code:'// thread i (the other thread is j)\nflag[i] = true;\nturn = j;\nwhile (flag[j] &amp;&amp; turn == j)\n    ;  // wait\n/* critical section */\nflag[i] = false;',
items:['Start: flag[0] = false, flag[1] = false.','T0 sets <b>flag[0] = true</b>: "I want in."','T1 sets <b>flag[1] = true</b>: "So do I."','T0 sets <b>turn = 1</b>: "You go first."','T1 sets <b>turn = 0</b>: "No, you go first." The last write wins: turn is now 0.','T0 checks <code>flag[1] &amp;&amp; turn == 1</code>: turn is 0, so the test is false. <b>T0 enters</b> the critical section.','T1 checks <code>flag[0] &amp;&amp; turn == 0</code>: both true, so <b>T1 waits</b>. Mutual exclusion holds.','T0 leaves and sets <b>flag[0] = false</b>.','T1\'s test is now false, so <b>T1 enters</b>. It only had to wait for one turn: bounded waiting.']},
terms:[['Atomic','Runs as one uninterruptible step.'],['test_and_set','Sets a flag to true and returns the old value, atomically.'],['compare_and_swap','Writes a new value only if the current value equals the expected one.'],['Spinlock','A lock that busy-waits.'],['Memory barrier','Forces earlier memory operations to finish before later ones.']],
exam:['Explain why Peterson satisfies mutual exclusion: both waiting would require turn to be both 0 and 1.','Know when a spinlock beats a blocking lock (short hold times, multicore).'],
checks:[['In Peterson\'s solution, both threads set turn almost at once. Who enters first?',['The one that wrote turn first','The one that wrote turn last','Thread 0, always','Neither; they deadlock'],'The last writer gave the turn away, so it waits.'],
['Why are test_and_set and compare_and_swap useful for locks?',['They read and update a value in one atomic step','They are faster than ordinary loads','They disable interrupts','They put the thread to sleep'],'Without atomicity, two threads could both see the lock as free.'],
['When is a spinlock a good choice?',['On a multicore system, when locks are held very briefly','On a single-core system with long critical sections','Whenever the critical section does I/O','Never; spinning is always wasteful'],'A short spin is cheaper than two context switches.']]},

{id:'semaphores',u:'sync',t:'Semaphores',
lede:'A semaphore is an integer with two atomic operations. It can act as a lock, count available resources, or force one thing to happen before another.',
idea:`<p>A <b>semaphore</b> S is an integer accessed only through two atomic operations: <code>wait(S)</code> (also called P, or down) and <code>signal(S)</code> (V, or up). In the textbook implementation without busy waiting:</p>
<p><code>wait(S)</code>: decrement S. If S is now negative, block and join S's waiting queue.<br><code>signal(S)</code>: increment S. If S is still ≤ 0, someone was waiting, so wake one waiting process.</p>
<p>So a <b>negative value tells you how many processes are waiting</b>. A <b>binary semaphore</b> (0 or 1) behaves like a mutex. A <b>counting semaphore</b> starts at <i>n</i> to manage <i>n</i> identical resources.</p>
<p>Three classic uses: <b>mutual exclusion</b> (start at 1, wrap the critical section in wait/signal); <b>ordering</b> (start at 0; to make S2 in P2 run after S1 in P1, P1 does <code>S1; signal(s)</code> and P2 does <code>wait(s); S2</code>); <b>resource counting</b> (start at <i>n</i>).</p>
<p>Dangers: using them in the wrong order can cause <b>deadlock</b>; a LIFO wake order can cause <b>starvation</b>; and <b>priority inversion</b> happens when a high-priority process waits for a lock held by a low-priority one, which is pushed aside by a medium-priority one. The fix is <b>priority inheritance</b>: the lock holder temporarily borrows the waiter's priority.</p>`,
lab:'sem',terms:[['wait / P','Decrement; block if negative.'],['signal / V','Increment; wake one waiter if any.'],['Counting semaphore','Starts at n; manages n resources.'],['Priority inversion','High priority stuck behind low priority.'],['Priority inheritance','Holder borrows the waiter\'s priority.']],
exam:['Trace code with semaphores line by line, writing down each value and each queue.','"What does S = −3 mean?" Three processes are blocked on it.'],
checks:[['A semaphore\'s value is −2 (textbook implementation). What does that mean?',['Two processes are waiting on it','Two resources are free','It is broken','It is a binary semaphore'],'Each blocked wait() left the value one lower.'],
['To force S2 (in P2) to run after S1 (in P1), what should semaphore s start at?',['0, with P1: S1; signal(s) and P2: wait(s); S2','1, with both processes calling wait(s) first','0, with P1: wait(s); S1 and P2: S2; signal(s)','n, the number of processes'],'P2 blocks at wait(s) until P1 has finished S1 and signalled.'],
['Which problem does priority inheritance solve?',['Priority inversion','Starvation in round robin','Deadlock','Busy waiting'],'The low-priority holder runs at the higher priority until it releases the lock.']]},

{id:'classic-sync',u:'sync',t:'Classic problems and monitors',
lede:'Three problems test every synchronization tool: the bounded buffer, readers-writers and the dining philosophers. Monitors make the solutions harder to get wrong.',
idea:`<p><b>Bounded buffer</b> (producer-consumer): a buffer of <i>n</i> slots. Use three semaphores: <code>mutex = 1</code> (protects the buffer), <code>empty = n</code> (free slots), <code>full = 0</code> (filled slots). The producer does <code>wait(empty); wait(mutex);</code> add; <code>signal(mutex); signal(full);</code>. The consumer mirrors it with full and empty swapped. The order matters: if the producer locked mutex before waiting on empty, it could sleep while holding the lock, and the consumer could never get in: deadlock.</p>
<p><b>Readers-writers</b>: many readers may read at once, but a writer needs the data alone. The "first" solution uses <code>rw_mutex</code>, <code>mutex</code> and a <code>read_count</code>: the first reader in locks out writers and the last reader out lets them in. Writers can starve if readers keep arriving.</p>
<p><b>Dining philosophers</b>: five philosophers, five chopsticks, each needs both neighbours' chopsticks. If everyone picks up their left chopstick at the same time, nobody can get a right one: deadlock. Fixes: allow at most four at the table; pick up both chopsticks only if both are free; or have odd philosophers pick up left-first and even ones right-first.</p>
<p>A <b>monitor</b> is a language construct (like a Java <code>synchronized</code> class) where only one thread can be active inside at a time. To wait for a condition inside it, use <b>condition variables</b>: <code>x.wait()</code> suspends the thread and releases the monitor; <code>x.signal()</code> wakes exactly one waiting thread, and <b>does nothing if none is waiting</b> (a semaphore's signal would have been remembered).</p>`,
lab:'bbuf',terms:[['Bounded buffer','Producers and consumers share n slots.'],['Readers-writers','Shared readers, exclusive writers.'],['Dining philosophers','Circular need for neighbouring resources.'],['Monitor','Only one thread active inside at a time.'],['Condition variable','wait() releases the monitor and sleeps; signal() wakes one waiter.']],
exam:['Write the bounded-buffer code from memory, with initial values.','Know how the dining philosophers can deadlock and at least one fix.','Monitor signal vs semaphore signal: lost if nobody waits, versus always remembered.'],
checks:[['Bounded buffer with n slots. Initial values of mutex, empty and full?',['1, n, 0','0, 0, n','1, 0, n','n, n, 0'],'All slots start empty; none are full; the lock starts free.'],
['The producer calls wait(mutex) before wait(empty), and the buffer is full. What can happen?',['Deadlock: it sleeps holding the lock, so the consumer can never get in','Nothing; the order does not matter','The buffer overflows','The consumer reads garbage'],'Always wait on the counting semaphore before taking the lock.'],
['In a monitor, x.signal() is called when no thread is waiting on x. What happens?',['Nothing','The next x.wait() returns immediately','x becomes 1','The caller blocks'],'Unlike a semaphore, a condition variable has no memory.']]}
]);

const LAB=OS.LAB;
LAB.race=el=>{
  const A=['register1 = count','register1 = register1 + 1','count = register1'],B=['register2 = count','register2 = register2 − 1','count = register2'];
  let st;const reset=()=>{st={a:0,b:0,r1:null,r2:null,c:5,log:[]}};reset();
  const stepA=()=>{if(st.a==0)st.r1=st.c;else if(st.a==1)st.r1++;else st.c=st.r1;st.log.push(`A: ${A[st.a]}  → ${st.a==2?'count = '+st.c:'register1 = '+st.r1}`);st.a++};
  const stepB=()=>{if(st.b==0)st.r2=st.c;else if(st.b==1)st.r2--;else st.c=st.r2;st.log.push(`B: ${B[st.b]}  → ${st.b==2?'count = '+st.c:'register2 = '+st.r2}`);st.b++};
  el.innerHTML=`<h3>Try it: lose an update</h3><p class="how">count starts at 5. Thread A does <code>count++</code>, thread B does <code>count--</code>. Choose who runs each next machine instruction. The correct result is 5.</p>
  <div class="two"><div class="out" data-a></div><div class="out" data-b></div></div>
  <div class="ctl" style="margin-top:12px"><button class="btn" data-sa>Run next A instruction</button><button class="btn" data-sb>Run next B instruction</button><button class="btn g" data-bad>Show a bad interleaving</button><button class="btn g" data-r>Reset</button></div><div class="out" data-o></div>`;
  const list=(T,k,name,reg)=>`<b>Thread ${name}</b> <span style="color:var(--mut);font-size:14px">${reg} = ${st[name=='A'?'r1':'r2']??'–'}</span><pre class="code" style="margin:8px 0 0">${T.map((x,i)=>`<span class="${i==k?'cl':''}" style="${i<k?'opacity:.45':''}">${i<k?'✓':i==k?'▶':' '} ${x}</span>`).join('\n')}</pre>`;
  const go=()=>{$('[data-a]',el).innerHTML=list(A,st.a,'A','register1');$('[data-b]',el).innerHTML=list(B,st.b,'B','register2');
    $('[data-sa]',el).disabled=st.a>2;$('[data-sb]',el).disabled=st.b>2;const fin=st.a>2&&st.b>2;
    $('[data-o]',el).innerHTML=`<div class="big">count = ${st.c}</div>${fin?`<p style="margin:6px 0">${st.c==5?'<b class="ok">Correct this time.</b> One thread finished its store before the other loaded, or the interleaving happened to work. Try a different order.':`<b class="bad">Race condition: an update was lost.</b> Both threads loaded count before either stored it, so the last store overwrote the other.`}</p>`:''}<pre class="code" style="margin:8px 0 0;font-size:13px">${st.log.join('\n')||'No instructions run yet.'}</pre>`};
  $('[data-sa]',el).onclick=()=>{stepA();go()};$('[data-sb]',el).onclick=()=>{stepB();go()};$('[data-r]',el).onclick=()=>{reset();go()};
  $('[data-bad]',el).onclick=()=>{reset();stepA();stepA();stepB();stepB();stepA();stepB();go()};go();
};
LAB.sem=el=>{
  let S,ps,Q,log;const init=v=>{S=v;ps=['P1','P2','P3','P4'].map(n=>({n,st:'out'}));Q=[];log=[`Semaphore created with value ${v}.`]};init(1);
  el.innerHTML=`<h3>Try it: wait() and signal()</h3><p class="how">Set the starting value, then have processes call wait() to enter and signal() to leave. Watch the value and the queue.</p>
  <div class="ctl"><label>Initial value ${seg('sv',[[0,'0'],[1,'1 (mutex)'],[2,'2'],[3,'3']],1)}</label></div><div data-o></div>`;
  const go=()=>{$('[data-o]',el).innerHTML=`<div class="two"><div class="out"><div class="big">S = ${S}</div><p style="margin:6px 0 0">${S<0?`${-S} process${S<-1?'es':''} waiting.`:`${S} more can enter without blocking.`}</p><p style="margin:6px 0 0">Waiting queue: ${Q.length?Q.join(' ← '):'empty'}</p></div>
    <div class="out">${ps.map((p,i)=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--line)"><span><b>${p.n}</b> <span style="font-size:14px;color:var(--mut)">${{out:'outside',in:'<span class="ok">inside</span>',blocked:'<span class="bad">blocked</span>'}[p.st]}</span></span>${p.st=='out'?`<button class="btn g" data-w="${i}" style="min-height:38px">wait(S)</button>`:p.st=='in'?`<button class="btn" data-s="${i}" style="min-height:38px">signal(S)</button>`:'<span style="font-size:14px;color:var(--mut)">asleep</span>'}</div>`).join('')}</div></div>
    <pre class="code" style="margin-top:12px;font-size:13px">${log.slice(-6).join('\n')}</pre>`;
    $$('[data-w]',el).forEach(b=>b.onclick=()=>{const p=ps[+b.dataset.w];S--;if(S<0){p.st='blocked';Q.push(p.n);log.push(`${p.n}: wait → S = ${S} < 0, so ${p.n} blocks.`)}else{p.st='in';log.push(`${p.n}: wait → S = ${S}, enters.`)}go()});
    $$('[data-s]',el).forEach(b=>b.onclick=()=>{const p=ps[+b.dataset.s];p.st='out';S++;if(S<=0&&Q.length){const w=Q.shift();ps.find(x=>x.n==w).st='in';log.push(`${p.n}: signal → S = ${S} ≤ 0, so ${w} wakes and enters.`)}else log.push(`${p.n}: signal → S = ${S}.`);go()})};
  onSeg(el,'sv',v=>{init(+v);go()});go();
};
LAB.bbuf=el=>{
  const N=3;let buf,empty,full,item,pw,cw,log;const reset=()=>{buf=[];empty=N;full=0;item=1;pw=false;cw=false;log=['Buffer has 3 slots. mutex = 1, empty = 3, full = 0.']};reset();
  const produce=()=>{empty--;buf.push(item);log.push(`Producer: wait(empty) → ${empty}, wait(mutex), add item ${item}, signal(mutex), signal(full) → ${full+1}`);item++;full++};
  const consume=()=>{full--;const x=buf.shift();log.push(`Consumer: wait(full) → ${full}, wait(mutex), remove item ${x}, signal(mutex), signal(empty) → ${empty+1}`);empty++};
  el.innerHTML=`<h3>Try it: producer and consumer</h3><p class="how">Produce until the buffer is full, then try once more. Or consume from an empty buffer. Blocked threads resume automatically when the other side makes room.</p>
  <div class="two"><pre class="code">// producer
wait(empty);
wait(mutex);
  add item to buffer
signal(mutex);
signal(full);</pre><pre class="code">// consumer
wait(full);
wait(mutex);
  remove item
signal(mutex);
signal(empty);</pre></div><div data-o></div>`;
  const go=()=>{$('[data-o]',el).innerHTML=`<div class="slots">${Array.from({length:N},(_,i)=>`<div class="slot${buf[i]!=null?' on':''}">${buf[i]!=null?'item '+buf[i]:'empty'}</div>`).join('')}</div>
    <div class="ctl" style="margin-top:12px"><button class="btn" data-p ${pw?'disabled':''}>Producer: produce</button><button class="btn" data-c ${cw?'disabled':''}>Consumer: consume</button><button class="btn g" data-r>Reset</button></div>
    <div class="out"><p style="margin:0"><b>mutex</b> = 1 · <b>empty</b> = ${empty} · <b>full</b> = ${full}</p>${pw?'<p style="margin:6px 0 0" class="bad">Producer is blocked in wait(empty): no free slots.</p>':''}${cw?'<p style="margin:6px 0 0" class="bad">Consumer is blocked in wait(full): nothing to take.</p>':''}<pre class="code" style="margin:8px 0 0;font-size:13px;white-space:pre-wrap">${log.slice(-5).join('\n')}</pre></div>`;
    $('[data-p]',el).onclick=()=>{if(empty>0){produce();if(cw){cw=false;consume();log.push('…the waiting consumer woke up and took it.')}}else{pw=true;log.push('Producer: wait(empty) with empty = 0, so it blocks.')}go()};
    $('[data-c]',el).onclick=()=>{if(full>0){consume();if(pw){pw=false;produce();log.push('…the waiting producer woke up and filled the slot.')}}else{cw=true;log.push('Consumer: wait(full) with full = 0, so it blocks.')}go()};
    $('[data-r]',el).onclick=()=>{reset();go()}};
  go();
};
}
