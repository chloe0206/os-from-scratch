{
const {$,$$,seg,onSeg}=OS.h;
OS.add([
{id:'processes',u:'proc',t:'Processes, states and the PCB',
lede:'A program is a file sitting on disk. A process is that program running: its code plus its current state, and the OS keeps track of every one.',
idea:`<p>A <b>process</b> is a program in execution. In memory it has a <b>text</b> section (the code), a <b>data</b> section (global variables), a <b>heap</b> (memory from <code>malloc</code>/<code>new</code>, growing up) and a <b>stack</b> (function calls and local variables, growing down). Two people running the same program are two separate processes.</p>
<p>Each process is in one of five <b>states</b>: <b>new</b> (being created), <b>ready</b> (could run, waiting for a CPU), <b>running</b> (on a CPU now), <b>waiting</b> (blocked until some I/O or event happens), <b>terminated</b> (finished). On one CPU core, only one process is running at a time; the rest are ready or waiting.</p>
<p>The OS stores everything about a process in its <b>process control block (PCB)</b>: state, process ID, program counter, CPU registers, scheduling info (priority), memory-management info (page table pointer), accounting info, and the list of open files. A context switch saves the CPU's state into the PCB and restores it later.</p>
<p>Schedulers: the <b>short-term (CPU) scheduler</b> picks which ready process runs next, many times a second. The <b>long-term scheduler</b> decides which jobs are admitted to memory at all. The <b>medium-term scheduler</b> swaps processes out of memory and back in to reduce load.</p>`,
lab:'pstate',terms:[['Process','A program in execution, with its own state.'],['PCB','Process control block: everything the OS knows about one process.'],['Ready queue','Processes ready to run, waiting for a CPU.'],['I/O-bound vs CPU-bound','Mostly waits on I/O with short CPU bursts, versus long CPU bursts.']],
exam:['Know the state diagram by heart, including which transitions do NOT exist (waiting → running, ready → waiting).','Typical question: "what is saved in the PCB?"'],
checks:[['A running process asks to read from the disk. What state does it move to?',['Waiting','Ready','Terminated','New'],'It cannot continue until the data arrives, so it blocks.'],
['The disk read finishes. Where does the process go?',['Ready','Running','Waiting','New'],'It is runnable again, but has to wait its turn for the CPU.'],
['Which of these is NOT kept in the PCB?',['The program\'s source code','The program counter','The list of open files','The process state'],'The PCB holds the state needed to stop and resume the process. Source code is not involved at run time.']]},

{id:'fork',u:'proc',t:'Creating processes: fork, exec, wait',
lede:'On Unix, every process is created by copying an existing one with fork(). It is the source of some of the most common exam questions.',
idea:`<p><code>fork()</code> creates a <b>child</b> that is a copy of the parent: same code, a copy of the memory, the same open files. Both continue from the line right after the fork. The only difference is the return value: <code>fork()</code> returns <b>0 in the child</b>, the <b>child's PID in the parent</b>, and −1 if it failed.</p>
<p><code>exec()</code> (<code>execlp</code>, <code>execvp</code>…) replaces the calling process's program with a new one. It does not return if it succeeds. A shell runs a command by forking, and having the child exec the command.</p>
<p><code>wait()</code> makes the parent block until a child exits, and collects its exit status. A child that has exited but has not been waited for is a <b>zombie</b> (its PCB is kept so the parent can read the status). A child whose parent exited first is an <b>orphan</b>, and gets adopted by <code>init</code>/<code>systemd</code>.</p>
<p>Counting trick: every process that reaches a <code>fork()</code> splits in two. So <i>n</i> forks in a row (or in a loop) give 2<sup><i>n</i></sup> processes in total.</p>`,
lab:'fork',terms:[['fork()','Creates a child copy. Returns 0 in the child, the child PID in the parent.'],['exec()','Replaces the program in the current process.'],['wait()','Parent blocks until a child exits.'],['Zombie','Exited, but the parent has not called wait() yet.'],['Orphan','Parent exited first; adopted by init.']],
exam:['"How many processes are created?" Count the original separately: n forks in a loop create 2<sup>n</sup> − 1 new processes, 2<sup>n</sup> in total.','Watch for short-circuit tricks with && and ||, and for fork() inside if statements.'],
checks:[['for (i = 0; i < 3; i++) fork(); How many processes exist in total, including the original?',['8','3','4','6'],'Each fork doubles the count: 2 → 4 → 8.'],
['What does fork() return in the child?',['0','The child\'s PID','The parent\'s PID','−1'],'The parent gets the child\'s PID; the child gets 0.'],
['A process has exited, but its parent has not called wait(). It is…',['A zombie','An orphan','Blocked','Ready'],'Its PCB stays around so the parent can collect the exit status.']]},

{id:'ipc',u:'proc',t:'Context switches and inter-process communication',
lede:'Switching between processes costs time, and processes that need to cooperate need a way to share data.',
idea:`<p>A <b>context switch</b> happens when the CPU moves from one process to another. The kernel saves the old process's state (registers, program counter) into its PCB and loads the new one's. This is pure <b>overhead</b>: no useful work happens during it. How long it takes depends on the hardware, and switching address spaces can also cost TLB and cache misses afterwards.</p>
<p>Processes are isolated from each other, so to cooperate they need <b>IPC</b> (inter-process communication). There are two models:</p>
<ul><li><b>Shared memory</b>: the processes map the same region of memory. After setup, there are no system calls, so it is fast for large data. But the programs must synchronize access themselves (the producer-consumer problem).</li>
<li><b>Message passing</b>: <code>send()</code> and <code>receive()</code> through the kernel. Simpler, no conflicts, works across machines, but every message costs a system call. Options: direct or indirect (mailboxes / ports), <b>blocking</b> (synchronous) or <b>non-blocking</b> (asynchronous), and buffer capacity of zero, bounded or unbounded.</li></ul>
<p><b>Pipes</b>: an <b>ordinary pipe</b> is one-way, and only works between related processes (parent and child). A <b>named pipe</b> (FIFO) has a name in the file system, can be bidirectional, and works between unrelated processes. Sockets and RPC are used across a network.</p>`,
lab:'steps',steps:{t:'Walk through: a context switch',how:'Process P0 is running when the timer goes off. Step through the switch to P1.',items:['P0 is running in user mode.','The <b>timer interrupt</b> fires. The CPU switches to kernel mode and jumps to the handler.','The kernel <b>saves P0\'s state</b> (program counter, registers) into PCB<sub>0</sub>, and marks P0 ready.','The <b>scheduler</b> picks the next process from the ready queue: P1.','The kernel <b>loads P1\'s state</b> from PCB<sub>1</sub> and switches to P1\'s address space (page table; the TLB may be flushed).','Return from the interrupt: P1 resumes in user mode, exactly where it left off. Steps 2 to 5 were overhead.']},
terms:[['Context switch','Saving one process\'s state and loading another\'s.'],['Shared memory','Processes share a memory region; fast but needs synchronization.'],['Message passing','send/receive via the kernel.'],['Ordinary pipe','One-way, parent-child only.'],['Named pipe','Has a file-system name; unrelated processes can use it.']],
exam:['Compare shared memory and message passing: speed, ease of use, distributed systems.','Blocking send + blocking receive is called a rendezvous.'],
checks:[['Which IPC model is fastest for moving lots of data between processes on one machine?',['Shared memory','Message passing','Named pipes over a network','Signals'],'After setup, reads and writes are plain memory accesses with no system calls.'],
['An ordinary (anonymous) pipe…',['Is one-way and needs a parent-child relationship','Works between any two processes on a network','Is always bidirectional','Needs a name in the file system'],'Named pipes remove those limits.'],
['During a context switch, the CPU is…',['Doing pure overhead, with no user work','Running both processes at once','Running the new process at half speed','Idle'],'That is why switches should not happen too often.']]},

{id:'threads',u:'proc',t:'Threads and multicore',
lede:'A thread is a single sequence of execution inside a process. Several threads can share one process\'s memory and run at the same time.',
idea:`<p>Each <b>thread</b> has its own <b>program counter, registers and stack</b>. Threads of the same process <b>share</b> the code, global data, heap, and open files. So creating a thread is much cheaper than creating a process, and threads can share data directly.</p>
<p>Benefits: <b>responsiveness</b> (the UI keeps working while another thread loads a file), <b>resource sharing</b>, <b>economy</b> and <b>scalability</b> on multicore machines. <b>Concurrency</b> means several tasks make progress (possibly by taking turns on one core); <b>parallelism</b> means they literally run at the same time on different cores.</p>
<p><b>User threads</b> are managed by a library; <b>kernel threads</b> are managed by the OS. Mapping models:</p><ul><li><b>Many-to-one</b>: many user threads on one kernel thread. If one blocks, they all block, and there is no parallelism.</li><li><b>One-to-one</b>: each user thread gets a kernel thread (Linux, Windows). Real parallelism; more kernel threads to manage.</li><li><b>Many-to-many</b>: many user threads multiplexed onto a smaller or equal number of kernel threads.</li></ul>
<p><b>Amdahl's law</b> limits the payoff. If a fraction <i>S</i> of the work is serial (cannot be parallelized), then with <i>N</i> cores, <code>speedup ≤ 1 / (S + (1 − S) / N)</code>. As N grows, speedup approaches <code>1 / S</code>, no matter how many cores you add.</p>`,
lab:'amdahl',terms:[['Thread','Own PC, registers, stack; shares code, data, heap and files.'],['Concurrency vs parallelism','Making progress together versus running at the same instant.'],['Kernel thread','Scheduled by the OS.'],['Amdahl\'s law','Speedup ≤ 1 / (S + (1 − S)/N).'],['Thread pool','Pre-created threads that wait for work, saving creation cost.']],
exam:['Amdahl calculations: plug in carefully, and remember the limit 1/S.','"What do threads share?" Not the stack or registers.'],
checks:[['What do threads of the same process share?',['Global data and the heap','Their stacks','Their program counters','Their registers'],'Each thread needs its own stack and registers to run independently.'],
['25% of a program is serial. What is the best speedup on 4 cores?',['About 2.29×','4×','3×','About 1.33×'],'1 / (0.25 + 0.75/4) = 1 / 0.4375 ≈ 2.29.'],
['In the many-to-one model, one thread makes a blocking system call. What happens?',['The whole process blocks','Only that thread blocks','The kernel creates a new kernel thread','The call fails'],'There is only one kernel thread, and it is now blocked.']]}
]);

const LAB=OS.LAB;
LAB.pstate=el=>{
  const S=['new','ready','running','waiting','terminated'];
  const E=[['Admit','new','ready','The OS admits it: it gets a PCB and memory, and joins the ready queue.'],
  ['Scheduler dispatch','ready','running','The CPU scheduler picks it, and the dispatcher loads its state onto the CPU.'],
  ['Timer interrupt','running','ready','Its time slice ran out, so it goes back to the ready queue. This is preemption.'],
  ['Wait for I/O or an event','running','waiting','It cannot continue until the I/O finishes, so it gives up the CPU.'],
  ['I/O or event completes','waiting','ready','It can run again, but must wait its turn. It does not jump straight to running.'],
  ['Exit','running','terminated','It finished. The OS reclaims its resources; the PCB stays until the parent collects the exit status.']];
  let cur='new',path=['new'],msg='The process is being created. Fire an event.';
  el.innerHTML=`<h3>Try it: drive a process through its life</h3><p class="how">Fire events. Only some are legal from each state; try an illegal one to see why.</p><div class="states"></div><div class="ctl" style="margin-top:14px" data-e></div><div class="out" data-o></div>`;
  const go=()=>{
    $('.states',el).innerHTML=S.map(s=>`<span class="st${s==cur?' on':''}">${s}</span>`).join('');
    $('[data-e]',el).innerHTML=E.map((e,i)=>`<button class="btn g" data-i="${i}">${e[0]}</button>`).join('')+(cur=='terminated'?'<button class="btn" data-r>Start a new process</button>':'');
    $('[data-o]',el).innerHTML=`<p style="margin:0">${msg}</p><p style="margin:8px 0 0;font-size:14px;color:var(--mut)">Path: ${path.join(' → ')}</p>`;
    $$('[data-i]',el).forEach(b=>b.onclick=()=>{const e=E[+b.dataset.i];
      if(e[1]==cur){cur=e[2];path.push(cur);msg=`<b class="ok">${e[0]}:</b> ${e[1]} → ${e[2]}. ${e[3]}`}
      else msg=`<b class="bad">Not possible.</b> "${e[0]}" only happens to a <b>${e[1]}</b> process, and this one is <b>${cur}</b>.${cur=='waiting'&&e[2]=='running'?' A waiting process must become ready first.':''}`;go()});
    const r=$('[data-r]',el);if(r)r.onclick=()=>{cur='new';path=['new'];msg='A new process. Fire an event.';go()};
  };go();
};
LAB.fork=el=>{
  let mode='loop',n=3,id=0;
  const loopTree=()=>{id=0;const mk=(lvl,by,at)=>{const me={n:'P'+id++,note:by==null?'the original':`created by ${by} when i = ${at}`,k:[]};for(let j=lvl;j<n;j++)me.k.push(mk(j+1,me.n,j));return me};return mk(0,null)};
  const P={
    loop:()=>({code:`for (int i = 0; i &lt; ${n}; i++)\n    fork();\nprintf("hi\\n");`,tree:loopTree(),out:`"hi" is printed <b>${2**n}</b> times.`,why:`Every process alive at iteration i forks once, so the count doubles each time: 2<sup>${n}</sup> = <b>${2**n}</b> processes in total, ${2**n-1} of them new.`}),
    and:()=>({code:`fork() &amp;&amp; fork();\nprintf("x\\n");`,tree:{n:'P0',note:'the original: first fork returns a PID (non-zero), so it calls the second fork',k:[{n:'P1',note:'from the first fork: it got 0, so && stops here',k:[]},{n:'P2',note:'from the second fork: it got 0',k:[]}]},out:'"x" is printed <b>3</b> times.',why:'In C, <code>a &amp;&amp; b</code> skips b when a is 0. The child of the first fork sees 0, so it never reaches the second fork. Only the parent forks twice.'}),
    or:()=>({code:`fork() || fork();\nprintf("x\\n");`,tree:{n:'P0',note:'the original: first fork returns non-zero, so || stops',k:[{n:'P1',note:'got 0 from the first fork, so it calls the second fork',k:[{n:'P2',note:'created by P1',k:[]}]}]},out:'"x" is printed <b>3</b> times.',why:'<code>a || b</code> skips b when a is non-zero. The parent stops after one fork; the child (which got 0) forks again.'}),
    wait:()=>({code:`pid_t pid = fork();\nif (pid == 0) {\n    printf("child\\n");\n} else {\n    wait(NULL);\n    printf("parent, child was %d\\n", pid);\n}`,tree:{n:'P0',note:'parent: fork returned the child\'s PID, so it takes the else branch and waits',k:[{n:'P1',note:'child: fork returned 0, so it prints "child" and exits',k:[]}]},out:'Always prints "child" first, then "parent…".',why:'Without the <code>wait(NULL)</code>, the two lines could come out in either order: the scheduler decides.'})};
  el.innerHTML=`<h3>Try it: count the processes</h3><p class="how">Pick a snippet. The tree shows every process, and who created whom.</p>
  <div class="ctl">${seg('fm',[['loop','fork() in a loop'],['and','fork() && fork()'],['or','fork() || fork()'],['wait','fork + wait']],mode)}<label data-nl>Loop count n<select>${[1,2,3,4,5].map(i=>`<option${i==n?' selected':''}>${i}</option>`).join('')}</select></label></div><div class="two"><pre class="code" data-c></pre><div class="out" data-o></div></div>`;
  const li=t=>`<li><b>${t.n}</b> <span style="color:var(--mut);font-size:14px">${t.note}</span>${t.k.length?`<ul>${t.k.map(li).join('')}</ul>`:''}</li>`;
  const go=()=>{const r=P[mode]();$('[data-nl]',el).style.display=mode=='loop'?'':'none';$('[data-c]',el).innerHTML=r.code;
    $('[data-o]',el).innerHTML=`<ul class="tree">${li(r.tree)}</ul><p style="margin:10px 0 4px">${r.out}</p><p style="margin:0;font-size:15px">${r.why}</p>`};
  onSeg(el,'fm',v=>{mode=v;go()});$('[data-nl] select',el).onchange=e=>{n=+e.target.value;go()};go();
};
LAB.amdahl=el=>{
  el.innerHTML=`<h3>Try it: how much do more cores help?</h3><p class="how">Set how much of the program must run serially. Watch the speedup hit a ceiling.</p>
  <div class="ctl"><label>Serial fraction S: <b data-sv></b><input type="range" min="0" max="80" value="25" data-s></label><label>Cores N: <b data-nv></b><input type="range" min="1" max="64" value="4" data-n></label></div><div class="out" data-o></div>`;
  const sp=(S,N)=>1/(S+(1-S)/N);
  const go=()=>{const S=+$('[data-s]',el).value/100,N=+$('[data-n]',el).value,cap=S>0?1/S:64;$('[data-sv]',el).textContent=Math.round(S*100)+'%';$('[data-nv]',el).textContent=N;
    $('[data-o]',el).innerHTML=`<div class="big">Speedup ≈ ${sp(S,N).toFixed(2)}×</div><p style="margin:6px 0"><code>1 / (${S.toFixed(2)} + ${(1-S).toFixed(2)} / ${N})</code></p>
    <div class="rows">${[1,2,4,8,16,64].map(c=>`<div class="r"><span>${c} core${c>1?'s':''}</span><span class="bar"><i style="width:${Math.min(100,sp(S,c)/Math.max(cap,sp(S,64))*100)}%"></i></span><span class="v">${sp(S,c).toFixed(2)}×</span></div>`).join('')}</div>
    <p style="margin:6px 0 0">${S>0?`Even with infinite cores, the limit is 1 / S = <b>${(1/S).toFixed(2)}×</b>.`:'With no serial part, speedup equals the number of cores. Real programs always have some serial part.'}</p>`};
  $$('input',el).forEach(i=>i.oninput=go);go();
};
}
