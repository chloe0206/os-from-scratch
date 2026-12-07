{
const {$,$$,seg,onSeg}=OS.h;
const code=s=>`<pre class="code">${s.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</pre>`;
const work=(q,a)=>`<details class="wk"><summary>${q}</summary><div>${a}</div></details>`;
OS.add([
{id:'hw1',u:'hw',t:'HW 1: fork(), PIDs and zombies',rel:['fork','processes','ipc'],
lede:'Homework 1 was all about what fork() copies, what it returns, and what happens to a child that exits before its parent waits. Try each question before you open the answer.',
idea:`<p>The questions below are rebuilt from your HW 1 answers. Open each one to see the worked answer.</p>
${work('Q1. <code>value</code> starts at 5. The program forks; the child adds 15 to <code>value</code> and returns; the parent calls <code>wait()</code>, then prints <code>PARENT: value = …</code>. What does it print?',`<p><b>PARENT: value = 5.</b> After <code>fork()</code>, the child has its own <i>copy</i> of the parent's memory. Changing the child's copy does nothing to the parent's. (Threads would share it; processes do not.)</p>`)}
${work('Q2. A program calls <code>fork()</code> three times in a row. How many processes are there, including the original?',`<p><b>8.</b> Every process that reaches a fork becomes two: 1 → 2 → 4 → 8. So 2<sup>n</sup> in total, 2<sup>n</sup> − 1 of them new.</p>`)}
${work('Q3. Describe what the kernel does to context-switch between processes.',`<p>An interrupt or system call gives the kernel control. It saves the running process's state (registers, program counter, and so on) into that process's <b>PCB</b>. The CPU scheduler picks the next process from the ready queue, and the kernel loads <i>its</i> state from its PCB. Then it returns to user mode, and the new process continues where it left off.</p>`)}
${work('Q5. The parent\'s PID is 2600 and the child\'s is 2603. The program does <code>pid = fork()</code>, then each process sets <code>pid1 = getpid()</code> and prints both. What are the four values?',`<p>A) child <code>pid</code> = <b>0</b> (fork returns 0 in the child) · B) child <code>pid1</code> = <b>2603</b> (its own PID) · C) parent <code>pid</code> = <b>2603</b> (fork returns the child's PID to the parent) · D) parent <code>pid1</code> = <b>2600</b>.</p>`)}
<p><b>Q6, the zombie program.</b> The child prints its PID and exits right away. The parent prints its PID, then sleeps for 30 seconds without ever calling <code>wait()</code>:</p>
${code(`pid_t pid = fork();
if (pid < 0) {
    fprintf(stderr, "Fork Failed");
    return 1;
} else if (pid == 0) {
    printf("Child pid: %d\\n", getpid());
    exit(0);
} else {
    printf("Parent pid: %d\\n", getpid());
    sleep(30);
}`)}
<p>While the parent sleeps, <code>ps -l</code> shows the child with state <b>Z</b>: a zombie. It has finished, but its entry in the process table is kept, because its parent might still ask for its exit status.</p>`,
lab:'steps',steps:{t:'Walk through: how a zombie is made and cleaned up',how:'Follow the zombie program over its 30 seconds. The PIDs come from your HW run.',items:['You run <code>./zombie &amp;</code>. The shell starts the parent: PID 798.','The parent calls <code>fork()</code>. The child, PID 800, is created. Both are in the ready queue.','The child prints "Child pid: 800" and calls <code>exit(0)</code>. Its memory is freed, but its <b>PCB and exit status stay</b> in the process table.','The parent prints its PID, then calls <code>sleep(30)</code>. It never calls <code>wait()</code>, so nobody collects the child\'s exit status.','<code>ps -l</code> now shows the parent in state <b>S</b> (sleeping) and the child in state <b>Z</b> (zombie, often shown as &lt;defunct&gt;).','After 30 seconds the parent returns from <code>main</code> and exits. The zombie\'s parent is gone, so it is <b>re-parented to init</b> (PID 1, or systemd).','init regularly calls <code>wait()</code> on its children, so it <b>reaps</b> the zombie, and its process-table entry is finally freed.']},
terms:[['Zombie','Exited, but its parent has not called wait() yet. State Z in ps.'],['Orphan','Its parent exited first; adopted by init.'],['Reaping','A parent calling wait() to collect a child\'s exit status, freeing its entry.'],['getpid()','Returns the calling process\'s own PID.']],
exam:['Expect a fork program with printf lines and be asked for the output, the number of processes, or what a variable holds in parent vs child.','Remember: fork returns 0 to the child and the child\'s PID to the parent. getpid() always returns your own PID.'],
checks:[['int x = 10; fork(); then the child sets x = 20. What does the parent see if it prints x afterwards?',['10','20','30','It depends on the scheduler'],'The child changed its own copy only.'],
['In the zombie program, what state does ps show for the child while the parent sleeps?',['Z (zombie)','S (sleeping)','R (running)','T (stopped)'],'It has exited, but nobody has waited for it.'],
['Which change would stop the zombie from appearing?',['The parent calls wait(NULL) before sleeping','The child calls sleep(30) instead','The parent calls exit(0) after sleeping','The child calls getpid() twice'],'wait() reaps the child as soon as it exits.']]},

{id:'hw2',u:'hw',t:'HW 2: Amdahl\'s law, threads and shared memory',rel:['threads','ipc','classic-sync'],
lede:'Homework 2 had two Amdahl\'s law problems that run the formula backwards, some thread theory, and a producer-consumer pair talking through POSIX shared memory.',
idea:`<p>For Amdahl problems with times, use the time form: <code>T(N) = T(1) × (S + (1 − S) / N)</code>, where S is the serial fraction.</p>
${work('Q1. 80% of a program is parallel and 20% is serial. It takes 20 s on 4 cores. How many cores are needed to cut the runtime by 2 seconds (to 18 s)?',`<p>Step 1, find T(1): 20 = T(1) × (0.2 + 0.8/4) = T(1) × 0.4, so <b>T(1) = 50 s</b>.</p><p>Step 2, solve for N: 18 = 50 × (0.2 + 0.8/N) → 0.36 = 0.2 + 0.8/N → 0.8/N = 0.16 → <b>N = 5 cores</b>.</p><p class="flag">Your HW reached the right answer (5), but two lines in the working used the wrong parallel term: <code>(1 − 0.8)/4</code> and <code>0.5/N</code>. Both should be <code>0.8/N</code>. Worth fixing in your notes so you do not copy the slip on the exam.</p>`)}
${work('Q2. One third of a program is parallelizable. It takes 60 s on 1 core. (a) What is the minimum possible runtime? (b) How long on 12 cores?',`<p>S = 2/3 (serial), P = 1/3.</p><p>(a) As N → ∞, the parallel part vanishes: T = 60 × 2/3 = <b>40 s</b> (maximum speedup 1.5×).</p><p>(b) T(12) = 60 × (2/3 + (1/3)/12) = 60 × 0.6944 = <b>41.67 s</b>. Twelve cores barely beat infinitely many, because the serial part dominates.</p>`)}
${work('Q3. Which parts of program state are shared across threads: register values, heap memory, global variables, stack memory?',`<p><b>Heap memory and global variables.</b> Each thread has its own registers and its own stack.</p>`)}
${work('Q4. Chrome opens each tab in a separate process. Would separate threads give the same benefits?',`<p><b>No.</b> Threads share one address space, so a crash (or a security exploit) in one tab's thread could take down or read every other tab. Separate processes isolate the tabs from each other: one tab crashing does not affect the others.</p>`)}
${work('Q5. Can you have concurrency without parallelism?',`<p><b>Yes.</b> On a single core, the OS switches between tasks so they all make progress (concurrency), but only one runs at any instant (no parallelism).</p>`)}
<p><b>The producer-consumer programs.</b> The producer creates a POSIX shared-memory object, sizes it, and maps it. The first two ints are the <code>in</code> and <code>out</code> indexes; after them comes a 5-character circular buffer:</p>
${code(`int fd = shm_open(SHM_NAME, O_CREAT | O_RDWR, 0666);
ftruncate(fd, SHM_SIZE);
char *shared = mmap(NULL, SHM_SIZE, PROT_READ | PROT_WRITE, MAP_SHARED, fd, 0);
int *in  = (int *) shared;
int *out = (int *) (shared + sizeof(int));
char *buffer = shared + 2 * sizeof(int);

// producer: wait while full, then write and advance in
while (((*in + 1) % BUFFER_SIZE) == *out) ;
buffer[*in] = item;
*in = (*in + 1) % BUFFER_SIZE;

// consumer: wait while empty, then read and advance out
while (*in == *out) ;
item = buffer[*out];
*out = (*out + 1) % BUFFER_SIZE;`)}
<p>Two exam-worthy details. First, <code>in == out</code> means empty and <code>(in + 1) % size == out</code> means full, so this buffer can only ever hold <b>BUFFER_SIZE − 1 = 4</b> items; one slot is always left empty to tell "full" from "empty". Second, both sides <b>busy-wait</b> (spin in an empty loop), which wastes CPU. Semaphores (<code>empty</code>, <code>full</code>, <code>mutex</code>) fix that, and also make it safe with more than one producer or consumer.</p>`,
lab:'hw2lab',terms:[['shm_open','Creates or opens a named POSIX shared-memory object; returns a file descriptor.'],['ftruncate','Sets the object\'s size.'],['mmap','Maps it into the process\'s address space; MAP_SHARED makes writes visible to other processes.'],['Busy waiting','Looping until a condition changes, using CPU the whole time.']],
exam:['Amdahl, backwards: first solve for T(1) from the time you know, then solve for N or for the new time.','Know why the in/out circular buffer holds only size − 1 items.'],
checks:[['A program is 25% serial and takes 100 s on 1 core. How long on 4 cores?',['43.75 s','25 s','31.25 s','56.25 s'],'100 × (0.25 + 0.75/4) = 100 × 0.4375 = 43.75 s.'],
['A circular buffer uses in == out for empty and (in + 1) % 8 == out for full. How many items can it hold?',['7','8','9','4'],'One slot is always left empty to tell full from empty.'],
['What makes the producer\'s writes visible to the consumer process?',['mmap with MAP_SHARED on the same shared-memory object','Calling fork() first','Using a global variable','ftruncate'],'With MAP_PRIVATE, each process would get its own copy.']]},

{id:'lab2',u:'hw',t:'Lab 2: parallel merge sort with pthreads',rel:['threads'],
lede:'Lab 2 split an array into one chunk per thread, sorted the chunks in parallel, then merged them. The timings showed exactly where threads stop helping.',
idea:`<p>Each thread gets a struct describing its piece of the shared array, and <code>pthread_create</code> starts it running <code>thread_sort</code>:</p>
${code(`typedef struct { int *arr; int left; int right; } thread_args_t;

void *thread_sort(void *arg) {
    thread_args_t *targs = (thread_args_t *)arg;
    merge_sort(targs->arr, targs->left, targs->right);
    return NULL;
}

int base_size = n / num_threads, remainder = n % num_threads;
for (int i = 0; i < num_threads; i++) {
    int chunk_size = base_size + (i < remainder ? 1 : 0);
    targs[i] = (thread_args_t){ arr, current, current + chunk_size - 1 };
    pthread_create(&threads[i], NULL, thread_sort, &targs[i]);
    current += chunk_size;
}
for (int i = 0; i < num_threads; i++) pthread_join(threads[i], NULL);
// then merge chunk 0 with chunk 1, the result with chunk 2, and so on`)}
<p>Things to notice:</p><ul>
<li>Each thread gets <b>its own</b> <code>targs[i]</code>. Passing <code>&amp;i</code> or one shared struct would be a classic bug: the loop changes it before the thread reads it.</li>
<li>The threads never touch the same elements, so sorting needs no lock. They share the array (heap memory), but their index ranges do not overlap.</li>
<li><code>pthread_join</code> waits for every thread before merging, since you cannot merge chunks that are still being sorted.</li>
<li>The final merges run on <b>one</b> thread, and they get longer as threads are added: with k chunks, the main thread re-copies the growing front of the array k − 1 times. That serial part is Amdahl's law in action.</li></ul>
<p><b>What your results showed.</b> For small arrays, the parallel version was no faster: thread creation and merging cost more than they saved. From about 10,000,000 elements, parallel clearly won. Performance improved up to about <b>8 threads</b>, then got worse at 16, 32 and beyond. Your machine (in WSL) had 16 logical cores, so extra threads just competed for them, causing more context switches, and the final merge had more chunks to combine.</p>`,
lab:'chunks',terms:[['pthread_create','Starts a new thread running a function with one void* argument.'],['pthread_join','Waits for a thread to finish.'],['Diminishing returns','Each extra thread helps less, then hurts.'],['Logical cores','What the OS can schedule on, including hyper-threads.']],
exam:['Explain why more threads than cores does not help, using context switching and the serial merge (Amdahl).','Spot the bug of passing the same argument pointer to every thread.'],
checks:[['n = 10 elements, 4 threads, using base_size = n / k and giving the first n % k chunks one extra. What are the chunk sizes?',['3, 3, 2, 2','2, 2, 3, 3','3, 3, 3, 1','2, 2, 2, 4'],'base 2, remainder 2: the first two chunks get 3.'],
['Why did your sort get slower past about 8 to 16 threads?',['Threads compete for cores and the serial final merge grows','The array no longer fits in memory','pthread_join stops working','Merge sort is not parallelizable'],'More threads than cores adds switching overhead, and more chunks mean a longer single-threaded merge.'],
['The threads sort different ranges of the same array with no lock. Why is that safe?',['Their index ranges never overlap','Arrays are thread-safe in C','pthread_create adds a lock automatically','Only one thread runs at a time'],'A race needs two threads touching the same data, with at least one writing.']]},

{id:'lab3',u:'hw',t:'Lab 3: the dining philosophers',rel:['classic-sync','semaphores','deadlock-basics','deadlock-detect'],
lede:'Lab 3 turned the dining philosophers into real pthreads and semaphores, and used a "room" semaphore to make deadlock impossible.',
idea:`<p>Each philosopher is a thread, and each chopstick is a semaphore that starts at 1. The extra <b>room</b> semaphore starts at <b>N − 1</b>, so at most N − 1 philosophers can be reaching for chopsticks at once:</p>
${code(`int left = id, right = (id + 1) % N;
while (!done) {
    random_sleep();                  // think
    sem_wait(&room);                 // at most N-1 at the table
    sem_wait(&chopstick[left]);
    sem_wait(&chopstick[right]);
    random_sleep();                  // eat
    sem_post(&chopstick[left]);
    sem_post(&chopstick[right]);
    sem_post(&room);
}`)}
<p><b>Why no deadlock:</b> deadlock needs a circular wait in which all N philosophers hold their left chopstick. With at most N − 1 at the table, there are N chopsticks for N − 1 people, so (pigeonhole) at least one of them can get both chopsticks, eat, and release them. That breaks the cycle.</p>
<p><b>Why no starvation:</b> eating time is bounded, and everyone always releases their chopsticks and room slot, so anyone waiting eventually gets a turn. (Strictly, this relies on the semaphores waking waiters fairly; Linux semaphores are close to FIFO in practice.) Your logs agreed: every philosopher's eat count kept rising, and the lines stayed close together.</p>
<p><b>Other synchronization in the program:</b> a mutex per philosopher protects that philosopher's eat count and wait time, because the logger thread reads them while the philosopher updates them. <code>rand_lock</code> exists because <code>rand()</code> is not thread-safe. The <code>done</code> flag is <code>volatile int</code>; that works here, but strictly the C standard says a flag shared between threads should be an atomic variable (or protected by a lock).</p>
<p><b>Your results:</b> with more philosophers, each one ate less and waited longer (about 10,500 meals each at N = 4, about 8,000 at N = 16), because more neighbours compete for the same chopsticks. The table as a whole still ate more in total, since more philosophers can eat at the same time.</p>`,
lab:'phil',terms:[['Room (or butler) semaphore','Limits how many philosophers try at once; breaks circular wait.'],['Circular wait','Every philosopher holds one chopstick and waits for the next.'],['Starvation-free','Everyone who is hungry eventually eats.'],['volatile','Stops the compiler caching a variable; not a synchronization tool.']],
exam:['Explain how N − 1 in the room prevents deadlock (pigeonhole argument), and name another fix (asymmetric pick-up order, or pick up both chopsticks atomically).','Distinguish deadlock (nobody can move) from starvation (some never get a turn).'],
checks:[['With 5 philosophers, what should the room semaphore start at?',['4','5','1','0'],'N − 1 guarantees that at least one philosopher can get both chopsticks.'],
['Which deadlock condition does the room semaphore break?',['Circular wait','Mutual exclusion','No preemption','Hold and wait'],'Philosophers still hold one chopstick while waiting, but the cycle can no longer close.'],
['Why does the program lock rand_lock around rand()?',['rand() keeps hidden shared state and is not thread-safe','rand() is a system call','To slow the threads down evenly','To prevent deadlock'],'Two threads calling it at once can corrupt its internal state.']]},

{id:'hw4',u:'hw',t:'HW 4: race conditions, locks and deadlock',rel:['race','locks','deadlock-basics','bankers','deadlock-detect'],
lede:'Homework 4 covered a race in an auction system, a compare-and-swap mutex, deadlock in traffic and in code, six resource-allocation graphs, and two single-resource Banker\'s problems.',
idea:`${work('Q1. <code>bid(amount)</code> does <code>if (amount &gt; highestBid) highestBid = amount;</code>. How can a race happen, and how do you prevent it?',`<p>Two bidders call <code>bid()</code> at once. Thread A (bid 100) checks <code>100 &gt; highestBid</code> (say 50): true. A is preempted before its write. Thread B (bid 200) checks, passes, and sets <code>highestBid = 200</code>. A resumes and sets <code>highestBid = 100</code>. The higher bid is lost, because A's check was stale.</p><p>Fix: make the check <i>and</i> the write one critical section: <code>acquire(&amp;lock); if (amount &gt; highestBid) highestBid = amount; release(&amp;lock);</code>. Locking only the write would not help, because the stale check is the problem.</p>`)}
${work('Q2. Implement <code>acquire()</code> and <code>release()</code> for <code>typedef struct { int available; } lock;</code> (1 = free) using <code>compare_and_swap()</code>.',`${code(`void acquire(lock *mutex) {
    while (compare_and_swap(&mutex->available, 1, 0) != 1)
        ;   /* spin: someone else holds the lock */
}

void release(lock *mutex) {
    mutex->available = 1;
}`)}<p><code>compare_and_swap(&amp;v, expected, new)</code> atomically sets v to new only if v equals expected, and always returns v's <b>old</b> value. If it returns 1, the lock was free and is now ours (we set it to 0). If it returns 0, someone holds it, so we loop. This is a spinlock.</p><p class="flag">Your HW described this correctly in words but did not write the functions. The question says "illustrate how the functions can be implemented", so the code above is most likely what was expected. Be ready to write it on the final.</p>`)}
${work('Q3. The traffic gridlock: show the four deadlock conditions hold, and give a rule that avoids it.',`<p><b>Mutual exclusion:</b> one car per section of road. <b>Hold and wait:</b> each car occupies a section while waiting for the one ahead. <b>No preemption:</b> a car cannot be removed from its spot. <b>Circular wait:</b> the four lines of cars each wait on the next, closing a loop.</p><p>Rule: <b>do not enter the intersection unless you can get all the way through it</b> ("don't block the box"). A car never holds a section of the intersection while waiting, which breaks hold and wait.</p>`)}
${work('Q4 and Q5. Thread one locks <code>first_mutex</code> then <code>second_mutex</code>; thread two locks <code>second_mutex</code> then <code>first_mutex</code>. Draw the deadlock, and say whether it always happens.',`${code(`/* thread one */                      /* thread two */
pthread_mutex_lock(&first_mutex);      pthread_mutex_lock(&second_mutex);
pthread_mutex_lock(&second_mutex);     pthread_mutex_lock(&first_mutex);`)}<p>Graph: first_mutex → thread one (held), thread one → second_mutex (waiting), second_mutex → thread two (held), thread two → first_mutex (waiting). A cycle with single instances: deadlock. Your drawing was right.</p><p><b>It does not always deadlock.</b> It only happens if the scheduler switches threads after each has taken its first lock. If one thread gets both locks before the other starts, everything finishes. That timing dependence is what makes these bugs hard to find. The fix is <b>lock ordering</b>: both threads lock first_mutex before second_mutex.</p>`)}
${work('Q6. Which of the six resource-allocation graphs are deadlocked?',`<p><b>Deadlocked: (b) and (d).</b> (b): T1 → R3 → T3 → R1 → T1, single instances; T2 is also stuck, waiting for R3. (d): no free instances, and every thread is waiting (for example T1 → R2 → T3 → R1 → T1).</p><p><b>Not deadlocked:</b> (a) T2, then T1 and T3 in either order (each needs R2 in turn) · (c) T2 and T3 (any order), then T1 · (e) T2 first, then T1 or T3, then the rest (for example T2, T1, T3, T4) · <b>(f)</b> R3 has a free instance, so T4 gets it and finishes, freeing an R2. Then T1 gets R2 and finishes, freeing R1, and T2 gets R2 too. T3 then gets R1. Order: <b>T4, T1, T2, T3</b>.</p><p class="flag">Your HW listed (f) as not deadlocked but did not give its completion order, which the question asked for. The simulator below reduces all six graphs step by step.</p>`)}
${work('Q7. 15 resources, 4 threads. Max / allocation: T0 7/4, T1 10/6, T2 6/2, T3 4/1. Is there a safe sequence?',`<p>Allocated = 13, so Available = 2. Need: T0 3, T1 4, T2 4, T3 3. Nobody's need is ≤ 2, so nobody can be guaranteed to finish: <b>unsafe, no safe sequence.</b> (Your HW labelled the last thread T4; it is T3.)</p>`)}
${work('Q8. 10 resources, 3 threads. Max / allocation: T0 4/3, T1 5/3, T2 10/3.',`<p>Available = 1. Need: T0 1, T1 2, T2 7. T0 (1 ≤ 1) finishes → 4 free. T1 (2 ≤ 4) → 7 free. T2 (7 ≤ 7) → 10. <b>Safe: ⟨T0, T1, T2⟩.</b></p>`)}`,
lab:'rag6',terms:[['compare_and_swap','Atomically: if v == expected, set v = new. Always returns the old value.'],['Lock ordering','Every thread takes locks in the same global order; prevents circular wait.'],['Graph reduction','Repeatedly let a thread whose requests can be met finish and release everything.']],
exam:['Write the CAS spinlock from memory: while (compare_and_swap(&available, 1, 0) != 1);','For a "will it always deadlock?" question: it depends on interleaving; name the exact switch that causes it.','For graphs with multiple instances, turn the graph into Allocation and Request tables and reduce.'],
checks:[['In the CAS acquire loop, when does a thread get the lock?',['When compare_and_swap returns 1 (the old value was free)','When it returns 0','When available becomes 1','After exactly one call'],'The old value 1 means it was free, and the CAS just set it to 0 for us.'],
['How do you fix the two-mutex program so it can never deadlock?',['Make both threads lock first_mutex before second_mutex','Add a sleep() between the two locks','Unlock in the opposite order','Use more threads'],'A single global lock order makes a cycle impossible.'],
['12 resources. T0 holds 5 (max 10), T1 holds 2 (max 4), T2 holds 2 (max 9). Safe sequence?',['⟨T1, T0, T2⟩','⟨T0, T1, T2⟩','⟨T2, T0, T1⟩','None, unsafe'],'Available 3: T1 needs 2 → 5 free; T0 needs 5 → 10 free; T2 needs 7.']]},

{id:'lab4',u:'hw',t:'Lab 4: system calls with secretcopy and strace',rel:['os-intro','fs-basics','links'],
lede:'Lab 4 copied files using only raw system calls (open, read, write, lseek, close), then used strace to watch every call the program made.',
idea:`<p><code>secretcopy FILE</code> copies a file to a hidden <code>.FILE</code>, readable only by its owner. <code>mycp_range SRC DST START LEN</code> copies just a range of bytes. Both are built from the same loop:</p>
${code(`fd_in  = open(infile, O_RDONLY);
fd_out = open(outname, O_WRONLY | O_CREAT | O_TRUNC, 0400);
// mycp_range also does: lseek(src_fd, start, SEEK_SET);
while (1) {
    ssize_t n = read(fd_in, buf, BUF_SIZE);       // 4096
    if (n < 0) { if (errno == EINTR) continue; fail("read"); }
    if (n == 0) break;                              // end of file
    ssize_t done = 0;
    while (done < n) {                              // writes can be short
        ssize_t w = write(fd_out, buf + done, n - done);
        if (w < 0) { if (errno == EINTR) continue; fail("write"); }
        done += w;
    }
}
close(fd_in); close(fd_out);`)}
<ul>
<li><b>open()</b> returns a <b>file descriptor</b>: a small int indexing the process's open-file table. 0, 1 and 2 are already taken (stdin, stdout, stderr), so the first file opened usually gets 3, and the next 4. It returns −1 and sets <code>errno</code> on failure. On Linux, strace shows it as <code>openat</code>.</li>
<li><code>O_WRONLY | O_CREAT | O_TRUNC</code>: open for writing only, create the file if missing, empty it if it exists. The mode <b>0400</b> means owner-read only, which is why <code>ls -l</code> showed <code>-r--------</code> for <code>.hamlet.txt</code>.</li>
<li><b>read()</b> returns the number of bytes actually read: 4096 for full chunks, less for the last piece (3310 in your trace), and <b>0 at end of file</b>.</li>
<li><b>write()</b> can write fewer bytes than asked (a short write), hence the inner loop. <b>EINTR</b> means a signal interrupted the call, so you just retry.</li>
<li><b>close()</b> returns 0 on success. Errors are printed with <code>write(2, …)</code> because printf was not allowed.</li>
<li><b>lseek(fd, start, SEEK_SET)</b> moves the file offset, so the next read starts at byte <code>start</code>.</li></ul>
<p><b>strace</b>: the first system call is always <b>execve</b>, which loads the program into the process. <code>strace -c</code> summarized your run as 129 calls of 18 different kinds; most were the program's own read and write calls, and the rest (mmap, mprotect, brk, …) were the loader and C library starting up. Comparing the MD5 hashes of the original and the copy proved they were byte-for-byte identical.</p>`,
lab:'sys',terms:[['File descriptor','Small int that names an open file in a process.'],['O_CREAT / O_TRUNC','Create if missing / empty if present.'],['Short write','write() returns fewer bytes than requested.'],['EINTR','A signal interrupted the call; retry it.'],['strace','Shows every system call a program makes, with arguments and return values.']],
exam:['Read strace lines: the value after "=" is the return value (a descriptor, a byte count, 0 for EOF, or −1 with an error name).','Decode permission bits: 0644 = rw-r--r--, 0400 = r--------, 0755 = rwxr-xr-x.'],
checks:[['A program has only stdin, stdout and stderr open, then calls open() twice. Which descriptors does it usually get?',['3 and 4','0 and 1','1 and 2','4 and 5'],'The lowest free descriptors are used, and 0–2 are taken.'],
['read() returns 0. What does that mean?',['End of file','An error occurred','The buffer was empty','Try again later'],'Errors return −1.'],
['A file is created with mode 0640. What does ls -l show?',['-rw-r-----','-rw-rw----','-r--r-----','-rwxr-----'],'6 = rw- (owner), 4 = r-- (group), 0 = --- (others).'],
['What is the first system call strace shows for any program?',['execve','open','read','fork'],'execve replaces the process image with the program being traced.']]},

{id:'hw5',u:'hw',t:'HW 5: paging, TLBs and page faults',rel:['paging','tlb','virtual','replacement'],
lede:'Homework 5 was the big memory set: bit counting, address translation in decimal and hex, TLB scenarios, copy-on-write, and the row-major vs column-major page-fault problem.',
idea:`${work('Q1. Why are page sizes always powers of 2?',`<p>With a 2<sup>n</sup>-byte page, the low n bits of an address are the offset and the high bits are the page number. Splitting bits is free in hardware; dividing would be slow.</p>`)}
${work('Q2. What happens if two page-table entries point to the same frame?',`<p>Both pages share one physical copy: a write through either is seen by both. To "copy" a large region you can just point the page-table entries at the existing frames instead of copying bytes. (Copy-on-write builds on this.)</p>`)}
${work('Q3. 24-bit virtual address, 20-bit physical address, 4 KB pages. (a) How many entries in a single-level page table? (b) Maximum physical memory?',`<p>4 KB = 2<sup>12</sup>, so 12 offset bits.</p><p>(a) 24 − 12 = 12 page-number bits → <b>2<sup>12</sup> = 4096 entries</b>. One entry per <i>virtual</i> page, so the virtual size decides this.</p><p>(b) 2<sup>20</sup> bytes = <b>1 MB</b> (256 frames of 4 KB).</p>`)}
${work('Q4. 1 KB pages. Page number and offset for 21205, 164250, 121357, 16479315 and 27253187?',`<p>page = address div 1024, offset = address mod 1024.</p><p>21205 → page <b>20</b>, offset <b>725</b> · 164250 → <b>160</b>, <b>410</b> · 121357 → <b>118</b>, <b>525</b> · 16479315 → <b>16093</b>, <b>83</b> · 27253187 → <b>26614</b>, <b>451</b>.</p><p class="flag">Your HW wrote "Page 266144" for the last one: a typo for 26614. The working above it was right.</p>`)}
${work('Q5. 2048 virtual pages of 4 KB, mapped onto 512 frames. Bits in the virtual and physical addresses?',`<p>Virtual: 2048 = 2<sup>11</sup> → 11 + 12 = <b>23 bits</b>. Physical: 512 = 2<sup>9</sup> → 9 + 12 = <b>21 bits</b>.</p>`)}
${work('Q6. 32-bit virtual address, 8 KB pages, 1 GB of RAM. Entries in a single-level page table?',`<p>8 KB = 2<sup>13</sup> → 32 − 13 = 19 bits → <b>2<sup>19</sup> = 524,288 entries</b>. The 1 GB of RAM is a distractor: the table has one entry per virtual page.</p>`)}
${work('Q7. Why page the page table?',`<p>So the page table does not need one huge contiguous block of memory. It is split into page-sized pieces placed in any free frames, tracked by an outer page table, and pieces for unused parts of the address space need not exist at all.</p>`)}
${work('Q8. TLB miss / hit, with / without a page fault: when can each happen?',`<p><b>Miss, no fault:</b> the page is in RAM but its translation is not cached. <b>Miss, fault:</b> the page is not in RAM (so not in the TLB either). <b>Hit, no fault:</b> the normal fast case. <b>Hit with fault: impossible</b>, since the TLB only caches translations for pages that are in memory (the entry is removed when the page is evicted).</p>`)}
${work('Q9. What is copy-on-write, when does it help, and what hardware does it need?',`<p>Processes share pages, marked read-only, until one writes; the write faults and the OS copies just that page. It makes <code>fork()</code> cheap (especially when followed by exec) and saves memory for shared read-only data. It needs <b>protection bits</b> in page-table entries, a <b>fault on writes to read-only pages</b>, and a way to update or flush the TLB when permissions change.</p>`)}
${work('Q10. 12-bit addresses, 256-byte pages, free frames used in the order 9, F, D. Translate 0x2A1, 0x4E6, 0x94A, 0x316.',`<p>256 = 2<sup>8</sup>: the last two hex digits are the offset and the first hex digit is the page.</p><p>0x2A1 → page 2 → frame A → <b>0xAA1</b> · 0x4E6 → page 4 not loaded → fault, gets frame 9 → <b>0x9E6</b> · 0x94A → page 9 → frame 1 → <b>0x14A</b> · 0x316 → page 3 not loaded → fault, gets frame F → <b>0xF16</b>. It is a single-level table: one lookup indexed by page number. Try it in the simulator below.</p>`)}
${work('Q11. int A[100][100] at address 200, 200-byte pages, 3 frames (one always holds the code), LRU. Page faults for the column-by-column loop (a) and the row-by-row loop (b)?',`<p>A page holds 200/4 = 50 ints, half a row, so the array spans 200 pages. C stores arrays <b>row-major</b>: A[i][0..99] are next to each other.</p><p>(a) <code>for j … for i … A[i][j] = 0;</code> walks down a column: each access is in a different row, so a different page. 100 different pages per column with only 2 data frames → every access faults: <b>10,000 faults</b>.</p><p>(b) <code>for i … for j …</code> walks along rows in memory order: one fault per page, then 49 hits: <b>200 faults</b>.</p><p>The same result, 50 times fewer faults, just by looping in memory order. The simulator below runs both loops for real.</p>`)}`,
lab:'hw5lab',terms:[['Row-major','C stores A[i][0], A[i][1], … next to each other.'],['Outer page table','Maps the pieces of a paged page table.'],['Protection bits','Read/write/execute permission per page-table entry.']],
exam:['Bit counting: the virtual address size decides the number of page-table entries; physical memory size is often a distractor.','Hex translation: with 2<sup>8</sup>-byte pages, the offset is exactly the last two hex digits. With 2<sup>10</sup>, it is not hex-aligned, so convert to binary first.','Loop order matters: walking an array against its storage order multiplies page faults.'],
checks:[['16-bit virtual addresses with 512-byte pages. How many page-table entries?',['128','512','65,536','9'],'512 = 2<sup>9</sup> → 16 − 9 = 7 page bits → 2<sup>7</sup> = 128.'],
['Using the HW 5 page table (page 1 → frame B), what is the physical address of 0x1C4?',['0xBC4','0x1C4','0xCB4','0xB1C'],'Page 1 → frame B; the offset C4 is unchanged.'],
['Which combination can never happen?',['A TLB hit together with a page fault','A TLB miss with no page fault','A TLB miss with a page fault','A TLB hit with no page fault'],'The TLB only holds translations for pages in memory.'],
['Same array as Q11 but with 4 frames (3 for data). Faults for the row-by-row loop?',['200','10,000','100','400'],'Row order touches each page once, so extra frames do not matter: still 200.']]},

{id:'hw6',u:'hw',t:'HW 6: RAID, disks, SSDs and allocation I/O',rel:['raid','disks','allocation'],
lede:'Homework 6 asked when RAID 1 beats RAID 0 at reads, had you compute real drive numbers, and ended with the classic count-the-disk-I/Os allocation problem.',
idea:`${work('Q1. Can RAID 1 serve reads faster than RAID 0?',`<p><b>Yes.</b> Every disk in a mirror has a full copy, so the controller can send different read requests to different disks at the same time, and send each request to whichever disk's head is closer.</p>`)}
${work('Q2. A 5400 RPM drive (your Seagate BarraCuda 4 TB). Average rotational latency?',`<p>One rotation = 60 / 5400 = 11.1 ms. Average latency = half a rotation = <b>5.56 ms</b>.</p>`)}
${work('Q3. WD Blue SATA SSD: random 95K IOPS read / 84K IOPS write; sequential 560 / 530 MB/s. Which is faster, and how long to write 50 GB?',`<p>Convert IOPS with the block size: 95,000 × 4 KB ≈ <b>380 MB/s</b> random read; 84,000 × 4 KB ≈ <b>336 MB/s</b> random write. <b>Sequential is faster</b> (560 and 530 MB/s): large sequential transfers keep the SSD's flash chips busy in parallel, while random 4 KB requests each carry per-request overhead. It connects over <b>SATA</b>, which caps it near 600 MB/s anyway.</p><p>50 GB at 530 MB/s: 50,000 / 530 ≈ <b>94 seconds</b>.</p>`)}
<p><b>Q4, the allocation problem.</b> A file has 200 blocks. The file-control block (and, for indexed allocation, the index block) is already in memory. Contiguous files have room to grow only at the end. How many disk I/Os does each operation take? Click any cell in the simulator below for the reasoning.</p>
<p class="flag">Your linked and indexed answers match the textbook solution exactly. For contiguous allocation, though, the textbook counts <b>two</b> I/Os for every block that has to be moved (one read and one write), while your HW counted one. For example, adding at the beginning is 200 reads + 200 writes + 1 new write = <b>401</b> in the textbook, versus your 201. Check your graded HW to see which way your professor counts, and use that on the final.</p>`,
lab:'alloc6',terms:[['IOPS','I/O operations per second; × block size = throughput.'],['Sequential vs random','Large contiguous transfers vs many small scattered ones.'],['File-control block','Per-file metadata (the inode, in Unix).']],
exam:['Rotational latency = ½ × 60 / RPM seconds. Memorize 5400 → 5.56 ms, 7200 → 4.17 ms, 15000 → 2 ms.','Allocation I/O: state your assumptions (what is in memory, read+write per moved block), then count.'],
checks:[['A 7200 RPM drive. Average rotational latency?',['4.17 ms','8.33 ms','7.2 ms','2.08 ms'],'60 / 7200 = 8.33 ms per turn; half of that is 4.17 ms.'],
['An SSD does 50,000 random-write IOPS with 4 KB blocks. Roughly what throughput is that?',['200 MB/s','50 MB/s','12.5 MB/s','4 GB/s'],'50,000 × 4 KB = 200,000 KB ≈ 200 MB/s.'],
['Linked allocation, 200 blocks, no tail pointer: how many I/Os to remove the last block?',['200','1','2','100'],'Read 199 blocks to reach the second-to-last, then write it with a null pointer.'],
['Indexed allocation with the index block in memory: removing a block from the middle costs…',['0 disk I/Os','1','100','2'],'Just update the in-memory index.']]}
]);

const LAB=OS.LAB;
LAB.hw2lab=el=>{
  el.innerHTML=`<h3>Try it: Amdahl's law, backwards</h3><p class="how">Enter what the problem gives you. The solver finds T(1), then the cores needed.</p>
  <div class="ctl"><label>Parallel fraction<input type="number" step="0.05" min="0" max="1" value="0.8" data-p></label><label>Known time (s)<input type="number" value="20" data-t></label><label>…on this many cores<input type="number" min="1" value="4" data-n></label><label>Target time (s)<input type="number" value="18" data-g></label></div><div class="out" data-o></div>
  <h3 style="margin-top:24px">Try it: the shared-memory circular buffer</h3><p class="how">The same logic as your producer and consumer, with BUFFER_SIZE = 5. Fill it up and see how many items fit.</p><div data-b></div>`;
  const go=()=>{const P=+$('[data-p]',el).value,S=1-P,T=+$('[data-t]',el).value,N0=+$('[data-n]',el).value,G=+$('[data-g]',el).value;
    const T1=T/(S+P/N0),r=G/T1,N=P/(r-S),min=T1*S;
    $('[data-o]',el).innerHTML=`<p style="margin:0">1. ${T} = T(1) × (${S.toFixed(2)} + ${P}/${N0}) → <b>T(1) = ${T1.toFixed(2)} s</b></p><p style="margin:6px 0 0">2. ${G} = ${T1.toFixed(2)} × (${S.toFixed(2)} + ${P}/N) → ${r.toFixed(4)} = ${S.toFixed(2)} + ${P}/N</p>
    ${r<=S?`<div class="big" style="color:var(--bad)">Impossible</div><p style="margin:4px 0 0">The best possible time, with infinite cores, is T(1) × S = ${min.toFixed(2)} s.</p>`:`<div class="big">N = ${(+N.toFixed(3))} → ${Math.ceil(N-1e-9)} cores</div><p style="margin:4px 0 0">Minimum time with infinite cores: ${min.toFixed(2)} s.</p>`}`};
  $$('[data-p],[data-t],[data-n],[data-g]',el).forEach(i=>i.oninput=go);go();
  const SZ=5;let b,inn,out,next,log;const reset=()=>{b=Array(SZ).fill('_');inn=0;out=0;next=0;log=[]};reset();
  const draw=()=>{const full=(inn+1)%SZ==out,empty=inn==out;
    $('[data-b]',el).innerHTML=`<div class="slots" style="grid-template-columns:repeat(5,minmax(0,1fr))">${b.map((c,i)=>`<div class="slot${c!='_'?' on':''}"><div class="mono" style="font-size:20px">${c}</div><div style="font-size:12px">[${i}]${i==inn?' ← in':''}${i==out?' ← out':''}</div></div>`).join('')}</div>
    <div class="ctl" style="margin-top:10px"><button class="btn" data-pr ${full?'disabled':''}>Produce</button><button class="btn" data-co ${empty?'disabled':''}>Consume</button><button class="btn g" data-rs>Reset</button></div>
    <div class="out"><p style="margin:0">in = ${inn}, out = ${out} · ${full?'<b class="bad">FULL</b>: (in + 1) % 5 == out, so the producer would spin. Only 4 slots are in use.':empty?'<b>EMPTY</b>: in == out, so the consumer would spin.':`${(inn-out+SZ)%SZ} item(s) in the buffer.`}</p>${log.length?`<p style="margin:6px 0 0;font-size:14px;color:var(--mut)">${log.slice(-4).join(' · ')}</p>`:''}</div>`;
    $('[data-pr]',el).onclick=()=>{const c=String.fromCharCode(65+next++%26);b[inn]=c;inn=(inn+1)%SZ;log.push('produced '+c);draw()};
    $('[data-co]',el).onclick=()=>{const c=b[out];b[out]='_';out=(out+1)%SZ;log.push('consumed '+c);draw()};
    $('[data-rs]',el).onclick=()=>{reset();draw()}};
  draw();
};
LAB.chunks=el=>{
  el.innerHTML=`<h3>Try it: how the array is split and merged</h3><p class="how">Set the array size and thread count, as on your command line: <code>./parallel_mergesort n threads</code>.</p>
  <div class="ctl"><label>Array size n<input type="number" min="1" value="10000000" data-n style="width:150px"></label><label>Threads<select data-k>${[1,2,4,8,16,32,64,128].map(k=>`<option${k==8?' selected':''}>${k}</option>`).join('')}</select></label></div><div data-o></div>`;
  const go=()=>{const n=Math.max(1,Math.floor(+$('[data-n]',el).value)||1);let k=+$('[data-k]',el).value;if(k>n)k=n;
    const base=Math.floor(n/k),rem=n%k,ch=[];let cur=0;for(let i=0;i<k;i++){const s=base+(i<rem?1:0);ch.push([cur,cur+s-1]);cur+=s}
    let copied=0;for(let i=1;i<k;i++)copied+=ch[i][1]+1;
    const perThread=Math.ceil(n/k)*Math.log2(Math.max(2,n/k)),sortSerial=n*Math.log2(Math.max(2,n));
    const show=ch.slice(0,8).map((c,i)=>`<tr><td>thread ${i}</td><td>${c[0].toLocaleString()}</td><td>${c[1].toLocaleString()}</td><td>${(c[1]-c[0]+1).toLocaleString()}</td></tr>`).join('');
    $('[data-o]',el).innerHTML=`<p style="margin:0 0 6px">base_size = ${n.toLocaleString()} / ${k} = ${base.toLocaleString()}, remainder = ${rem}: the first ${rem} chunk(s) get one extra element.</p>
    <div class="scroll"><table><tr><th>Thread</th><th>left</th><th>right</th><th>size</th></tr>${show}${k>8?`<tr><td colspan="4">… ${k-8} more</td></tr>`:''}</table></div>
    <div class="rows" style="margin-top:12px"><div class="r"><span>Each thread's sort</span><span class="bar"><i style="width:${Math.min(100,perThread/sortSerial*100)}%"></i></span><span class="v">${(perThread/sortSerial*100).toFixed(1)}%</span></div>
    <div class="r"><span>Final merges (1 thread)</span><span class="bar"><i style="width:${Math.min(100,copied/sortSerial*100)}%"></i></span><span class="v">${(copied/sortSerial*100).toFixed(1)}%</span></div></div>
    <p style="margin:6px 0 0;font-size:15px">Rough work, as a share of a single-threaded merge sort (n log n). The final merges re-copy ${copied.toLocaleString()} elements: that serial part ${k<=8?'is still small':'is now bigger than each thread\'s whole sort'}. ${k>16?'And with more threads than cores, they no longer even run at the same time.':''}</p>`};
  $$('input,select',el).forEach(i=>i.oninput=go);go();
};
LAB.phil=el=>{
  let N=5,room=true,ticks=[],k=0;
  const sim=()=>{const st=Array(N).fill('hungry'),chop=Array(N).fill(null),ate=Array(N).fill(0);let r=N-1;const T=[{st:st.slice(),chop:chop.slice(),note:`All ${N} philosophers get hungry at the same moment.${room?` Room semaphore = ${N-1}.`:' No room semaphore.'}`}];
    for(let t=0;t<40;t++){let moved=false,notes=[];
      for(let i=0;i<N;i++){const L=i,R=(i+1)%N;
        if(st[i]=='hungry'){if(!room||r>0){if(room)r--;st[i]='want left';moved=true}}
        else if(st[i]=='want left'){if(chop[L]==null){chop[L]=i;st[i]='want right';moved=true}}
        else if(st[i]=='want right'){if(chop[R]==null){chop[R]=i;st[i]='eating';moved=true;notes.push(`P${i} eats`)}}
        else if(st[i]=='eating'){chop[L]=chop[R]=null;if(room)r++;ate[i]++;st[i]='done';moved=true;notes.push(`P${i} finishes and puts both down`)}}
      const all=st.every(s=>s=='done');
      T.push({st:st.slice(),chop:chop.slice(),note:!moved?'<b class="bad">Deadlock.</b> Every philosopher holds their left chopstick and waits for their right one, which a neighbour holds. Nobody can ever move.':all?'<b class="ok">Everyone has eaten once.</b> No deadlock.':(notes.join('. ')||'Philosophers pick up what they can.')+(room&&st.includes('hungry')?` (${st.filter(s=>s=='hungry').length} waiting outside for a room slot.)`:'')});
      if(!moved||all)break}
    return T};
  el.innerHTML=`<h3>Try it: everyone gets hungry at once</h3><p class="how">Step through the worst case: every philosopher grabs for chopsticks at the same moment. Compare with and without the room semaphore.</p>
  <div class="ctl"><label>Philosophers<select data-n>${[4,5,6].map(n=>`<option${n==N?' selected':''}>${n}</option>`).join('')}</select></label>${seg('rm',[['1','With room = N − 1'],['0','Without room']],1)}</div>
  <div class="two"><div data-svg></div><div><div class="out" data-o style="margin-bottom:10px"></div><div class="ctl"><button class="btn g" data-b>Back</button><button class="btn" data-f>Next step</button></div></div></div>`;
  const C={'hungry':'var(--mut)','want left':'var(--warn)','want right':'var(--warn)','eating':'var(--ok)','done':'var(--co)'};
  const draw=()=>{const s=ticks[k],cx=150,cy=150,R=100;
    let g=`<circle cx="${cx}" cy="${cy}" r="62" fill="var(--zone)" stroke="var(--line)" stroke-width="2"/>`;
    for(let j=0;j<N;j++){const a=((j-.5)/N)*2*Math.PI-Math.PI/2,x=cx+Math.cos(a)*62*0.72,y=cy+Math.sin(a)*62*0.72,h=s.chop[j];
      g+=`<line x1="${x-Math.cos(a)*14}" y1="${y-Math.sin(a)*14}" x2="${x+Math.cos(a)*14}" y2="${y+Math.sin(a)*14}" stroke="${h==null?'var(--mut)':'var(--co2)'}" stroke-width="${h==null?3:6}" stroke-linecap="round"/>`;
      if(h!=null)g+=`<text x="${cx+Math.cos(a)*30}" y="${cy+Math.sin(a)*30+4}" font-size="11" text-anchor="middle" fill="currentColor" font-family="Inter">P${h}</text>`}
    for(let i=0;i<N;i++){const a=(i/N)*2*Math.PI-Math.PI/2,x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R;
      g+=`<circle cx="${x}" cy="${y}" r="22" fill="${C[s.st[i]]}"/><text x="${x}" y="${y+5}" text-anchor="middle" fill="#fff" font-size="14" font-weight="600" font-family="Inter">P${i}</text>`}
    $('[data-svg]',el).innerHTML=`<svg viewBox="0 0 300 300" style="width:100%;max-width:320px;display:block" role="img" aria-label="Round table with ${N} philosophers">${g}</svg>`;
    $('[data-o]',el).innerHTML=`<p style="margin:0"><b>Step ${k}</b>: ${s.note}</p><p style="margin:8px 0 0;font-size:14px">${s.st.map((x,i)=>`P${i}: ${x}`).join(' · ')}</p><p style="margin:8px 0 0;font-size:13px;color:var(--mut)">Grey: waiting for a room slot · amber: reaching for chopsticks · green: eating · blue: done. Thick chopsticks are held.</p>`;
    $('[data-b]',el).disabled=k==0;$('[data-f]',el).disabled=k==ticks.length-1};
  const reset=()=>{ticks=sim();k=0;draw()};
  $('[data-n]',el).onchange=e=>{N=+e.target.value;reset()};onSeg(el,'rm',v=>{room=v=='1';reset()});
  $('[data-b]',el).onclick=()=>{k--;draw()};$('[data-f]',el).onclick=()=>{k++;draw()};reset();
};
LAB.sys=el=>{
  el.innerHTML=`<h3>Try it: trace the copy loop</h3><p class="how">Pick a file size and buffer size to see what read() and write() would return, call by call.</p>
  <div class="ctl"><label>File size (bytes)<input type="number" min="0" value="20000" data-f style="width:140px"></label><label>BUF_SIZE<select data-b>${[512,1024,4096,8192].map(b=>`<option${b==4096?' selected':''}>${b}</option>`).join('')}</select></label></div><div class="out" data-o></div>
  <h3 style="margin-top:24px">Try it: decode a permission mode</h3><p class="how">Type an octal mode like the one passed to open().</p><div class="ctl"><label>Mode<input value="0400" data-m style="width:110px" class="mono"></label></div><div class="out" data-p></div>`;
  const go=()=>{const F=Math.max(0,Math.floor(+$('[data-f]',el).value)||0),B=+$('[data-b]',el).value,full=Math.floor(F/B),last=F%B,reads=full+(last?1:0)+1;
    const lines=[`openat(AT_FDCWD, "notes.txt", O_RDONLY) = 3`,`openat(AT_FDCWD, ".notes.txt", O_WRONLY|O_CREAT|O_TRUNC, 0400) = 4`];
    if(full)lines.push(`read(3, …, ${B}) = ${B}`,`write(4, …, ${B}) = ${B}`);if(full>1)lines.push(`… ${full-1} more pair(s) like that …`);
    if(last)lines.push(`read(3, …, ${B}) = ${last}`,`write(4, …, ${last}) = ${last}`);lines.push(`read(3, …, ${B}) = 0        ← end of file`,`close(3) = 0`,`close(4) = 0`);
    $('[data-o]',el).innerHTML=`<pre class="code" style="margin:0 0 8px">${lines.join('\n')}</pre><p style="margin:0">${F.toLocaleString()} bytes = ${full} full chunk(s)${last?` + ${last} leftover bytes`:''}. That is <b>${reads} read() calls</b> (the last returns 0) and <b>${reads-1} write() calls</b>, assuming no short writes.</p>`;
    const m=$('[data-m]',el).value.trim();
    if(!/^0?[0-7]{3}$/.test(m)){$('[data-p]',el).innerHTML='Enter three octal digits, like 0644.';return}
    const d=m.slice(-3).split('').map(Number),rwx=x=>(x&4?'r':'-')+(x&2?'w':'-')+(x&1?'x':'-'),who=['owner','group','others'];
    $('[data-p]',el).innerHTML=`<div class="big mono">-${d.map(rwx).join('')}</div><p style="margin:6px 0 0">${d.map((x,i)=>`${who[i]} ${x} = ${rwx(x)} (${[x&4?'read':'',x&2?'write':'',x&1?'execute':''].filter(Boolean).join(', ')||'nothing'})`).join(' · ')}</p><p style="margin:6px 0 0;font-size:14px;color:var(--mut)">Each digit is read (4) + write (2) + execute (1). The real mode is also reduced by the umask.</p>`};
  $$('input,select',el).forEach(i=>i.oninput=go);go();
};
LAB.hw5lab=el=>{
  const BASE=[4,0xB,0xA,null,null,2,null,0,0xC,1],FREE=[9,0xF,0xD];let pt,free,log;const reset=()=>{pt=BASE.slice();free=FREE.slice();log=[]};reset();
  const hx=(n,w)=>'0x'+n.toString(16).toUpperCase().padStart(w,'0');
  el.innerHTML=`<h3>Try it: the Q10 page table</h3><p class="how">12-bit addresses, 256-byte pages. Translate addresses in order; a fault takes the next free frame (9, then F, then D) and updates the table. Try 2A1, 4E6, 94A, 316.</p>
  <div class="ctl"><label>Virtual address (hex)<input value="2A1" data-a style="width:110px" class="mono"></label><button class="btn" data-go>Translate</button><button class="btn g" data-r>Reset table</button></div><div class="two"><div class="out" data-o></div><div class="out"><table data-t style="width:100%"></table></div></div>
  <h3 style="margin-top:24px">Try it: the Q11 array loops</h3><p class="how">Actually runs both loops over int A[100][100] with LRU, and counts the page faults.</p>
  <div class="ctl"><label>Page size (bytes)<select data-ps>${[100,200,400,800].map(p=>`<option${p==200?' selected':''}>${p}</option>`).join('')}</select></label><label>Frames for data<select data-fr>${[1,2,3,4,8].map(p=>`<option${p==2?' selected':''}>${p}</option>`).join('')}</select></label></div><div class="out" data-q></div>`;
  const table=()=>{$('[data-t]',el).innerHTML='<tr><th>Page</th><th>Frame</th></tr>'+pt.map((f,i)=>`<tr><td>${i}</td><td class="mono">${f==null?'–':hx(f,1)}</td></tr>`).join('')+`<tr><td colspan="2" style="font-size:13px">Free frames left: ${free.map(f=>hx(f,1)).join(', ')||'none'}</td></tr>`};
  $('[data-go]',el).onclick=()=>{const s=$('[data-a]',el).value.trim().replace(/^0x/i,'');let h;
    if(!/^[0-9a-f]{1,3}$/i.test(s))h='Enter up to three hex digits, like 2A1.';
    else{const a=parseInt(s,16),p=a>>8,o=a&255;h=`<p style="margin:0">${hx(a,3)} → page <b>${p}</b> (first hex digit), offset <b>${hx(o,2)}</b> (last two)</p>`;
      if(p>=pt.length)h+=`<p class="bad" style="margin:6px 0 0">The table only covers pages 0–9.</p>`;
      else{if(pt[p]==null){if(!free.length){h+='<p class="bad" style="margin:6px 0 0">Page fault, and no free frames left. (A real OS would now pick a victim.)</p>';$('[data-o]',el).innerHTML=h;return}const f=free.shift();pt[p]=f;h+=`<p style="margin:6px 0 0"><b class="bad">Page fault:</b> page ${p} is not in memory. Load it into the next free frame, ${hx(f,1)}, and update the table.</p>`;table()}
        else h+=`<p style="margin:6px 0 0">Page ${p} is in frame ${hx(pt[p],1)}.</p>`;
        h+=`<div class="big mono">${hx((pt[p]<<8)|o,3)}</div>`}}
    $('[data-o]',el).innerHTML=h};
  $('[data-r]',el).onclick=()=>{reset();table();$('[data-o]',el).innerHTML='Table reset.'};
  const run=()=>{const ps=+$('[data-ps]',el).value,fr=+$('[data-fr]',el).value,per=ps/4;
    const count=colMajor=>{let fr_=[],f=0;for(let x=0;x<100;x++)for(let y=0;y<100;y++){const i=colMajor?y:x,j=colMajor?x:y,pg=Math.floor((200+(i*100+j)*4)/ps),at=fr_.indexOf(pg);if(at>=0){fr_.splice(at,1);fr_.push(pg)}else{f++;fr_.push(pg);if(fr_.length>fr)fr_.shift()}}return f};
    const a=count(true),b=count(false);
    $('[data-q]',el).innerHTML=`<div class="rows"><div class="r"><span>(a) column by column</span><span class="bar"><i style="width:100%"></i></span><span class="v">${a.toLocaleString()}</span></div><div class="r"><span>(b) row by row</span><span class="bar"><i style="width:${Math.max(1,b/a*100)}%"></i></span><span class="v">${b.toLocaleString()}</span></div></div><p style="margin:6px 0 0;font-size:15px">${per} ints per page; the array spans ${Math.ceil(40000/ps)} pages. Row order faults once per page; column order ${a>=10000?'faults on every single access':'re-faults whenever a column needs more pages than there are frames'}.</p>`};
  $$('[data-ps],[data-fr]',el).forEach(s=>s.onchange=run);table();$('[data-o]',el).innerHTML='Press Translate.';run();
};
LAB.rag6=el=>{
  const G={a:{R:{R1:1,R2:1},T:{T1:[{R1:1},{R2:1}],T2:[{R2:1},{}],T3:[{},{R2:1}]}},
    b:{R:{R1:1,R2:1,R3:1},T:{T1:[{R1:1},{R3:1}],T2:[{R2:1},{R3:1}],T3:[{R3:1},{R1:1}]}},
    c:{R:{R1:2,R2:2},T:{T1:[{},{R1:1,R2:1}],T2:[{R1:1,R2:1},{}],T3:[{R1:1,R2:1},{}]}},
    d:{R:{R1:2,R2:2},T:{T1:[{R1:1},{R2:1}],T2:[{R1:1},{R2:1}],T3:[{R2:1},{R1:1}],T4:[{R2:1},{R1:1}]}},
    e:{R:{R1:2,R2:2},T:{T1:[{R1:1},{R2:1}],T2:[{R2:1},{}],T3:[{R1:1},{R2:1}],T4:[{R2:1},{R1:1}]}},
    f:{R:{R1:1,R2:2,R3:2},T:{T1:[{R1:1},{R2:1}],T2:[{R3:1},{R2:1}],T3:[{R2:1},{R1:1}],T4:[{R2:1},{R3:1}]}}};
  let k='f';
  el.innerHTML=`<h3>Try it: reduce the six HW 4 graphs</h3><p class="how">Each graph is turned into tables: what each thread holds (assignment edges) and what it is waiting for (request edges). Then any thread whose requests can be met finishes and releases everything.</p><div class="ctl">${seg('g6','abcdef'.split('').map(x=>[x,'('+x+')']),k)}</div><div data-o></div>`;
  const go=()=>{const g=G[k],R=Object.keys(g.R),T=Object.keys(g.T),fmt=o=>R.filter(r=>o[r]).map(r=>o[r]>1?o[r]+'×'+r:r).join(', ')||'–';
    let av={};R.forEach(r=>av[r]=g.R[r]-T.reduce((s,t)=>s+(g.T[t][0][r]||0),0));
    const avs=a=>R.map(r=>`${r}: ${a[r]}`).join(', '),log=[`Free instances: ${avs(av)}`],fin=new Set(),seq=[];let again=true;
    while(again){again=false;for(const t of T){if(fin.has(t))continue;const req=g.T[t][1];if(R.every(r=>(req[r]||0)<=av[r])){R.forEach(r=>av[r]+=g.T[t][0][r]||0);fin.add(t);seq.push(t);log.push(`${t} wants ${fmt(req)}: available, so it finishes and releases ${fmt(g.T[t][0])}. Free: ${avs(av)}`);again=true}}}
    const stuck=T.filter(t=>!fin.has(t));
    $('[data-o]',el).innerHTML=`<div class="scroll"><table style="width:100%"><tr><th>Thread</th><th>Holds</th><th>Waiting for</th></tr>${T.map(t=>`<tr><td>${t}</td><td>${fmt(g.T[t][0])}</td><td>${fmt(g.T[t][1])}</td></tr>`).join('')}<tr><td colspan="3" style="text-align:left;font-size:14px">Instances: ${R.map(r=>`${r} × ${g.R[r]}`).join(', ')}</td></tr></table></div>
    <div class="out" style="margin-top:12px"><div class="big" style="color:var(--${stuck.length?'bad':'ok'})">${stuck.length?'Deadlocked':'No deadlock'}</div><ol style="margin:8px 0 0;padding-left:20px;font-size:15px">${log.map(x=>`<li>${x}</li>`).join('')}</ol><p style="margin:8px 0 0">${stuck.length?`Stuck forever: <b>${stuck.join(', ')}</b>.`:`One completion order: <b>${seq.join(', ')}</b>. Others may also work.`}</p></div>`};
  onSeg(el,'g6',v=>{k=v;go()});go();
};
LAB.alloc6=el=>{
  let n=200,cell=null;
  const OPS=['Add at the beginning','Add in the middle','Add at the end','Remove from the beginning','Remove from the middle','Remove from the end'],M=['Contiguous','Linked','Indexed'];
  const YOU=[[201,1,1],[101,102,1],[1,3,1],[199,1,0],[100,102,0],[0,200,0]];
  const calc=(o,m)=>{const h=n/2;
    if(m==0)return[[2*n+1,`Shift all ${n} blocks one place toward the end (${n} reads + ${n} writes), then write the new block: ${2*n+1}.`],[n+1,`Shift the back half, ${h} blocks (${h} reads + ${h} writes), then write the new block: ${n+1}.`],[1,'There is room at the end: just write the new block.'],[2*(n-1),`Shift the remaining ${n-1} blocks forward (${n-1} reads + ${n-1} writes): ${2*(n-1)}. (Some courses accept 0: just move the start pointer in the FCB.)`],[2*(h-1),`Removing block ${h+1} leaves ${h-1} blocks after it to shift forward (${h-1} reads + ${h-1} writes): ${2*(h-1)}.`],[0,'Just shrink the length in the in-memory FCB.']][o];
    if(m==1)return[[1,'Write the new block, pointing at the old first block. The head pointer is in the in-memory FCB.'],[h+2,`Read ${h} blocks to reach the one before the insertion point, write the new block, then rewrite the previous block's pointer: ${h}+1+1.`],[3,'The tail pointer is in the FCB: read the last block, write the new block, rewrite the old last block\'s pointer.'],[1,'Read the first block to learn the second block\'s address, then update the FCB (in memory).'],[h+2,`Read ${h} blocks to reach the one before the middle block, read the middle block for its next pointer, and rewrite the previous block: ${h}+1+1.`],[n,`Read ${n-1} blocks to find the second-to-last block, then write it with a null pointer: ${n}.`]][o];
    return[[1,'Write the new block; update the in-memory index block.'],[1,'Write the new block; update the in-memory index block.'],[1,'Write the new block; update the in-memory index block.'],[0,'Just remove the entry from the in-memory index block.'],[0,'Just remove the entry from the in-memory index block.'],[0,'Just remove the entry from the in-memory index block.']][o]};
  el.innerHTML=`<h3>Try it: count the disk I/Os</h3><p class="how">Textbook counting: every moved block costs a read and a write. Click a cell for the reasoning. Change the file size to check other versions of the question.</p>
  <div class="ctl"><label>File size (blocks)<select data-n>${[100,200,500].map(x=>`<option${x==n?' selected':''}>${x}</option>`).join('')}</select></label></div><div class="scroll"><table data-t style="width:100%"></table></div><div class="out" data-o style="margin-top:12px">Click any number.</div>`;
  const go=()=>{$('[data-t]',el).innerHTML=`<tr><th>Operation</th>${M.map(m=>`<th style="text-align:center">${m}</th>`).join('')}${n==200?'<th style="text-align:center">Your HW (C / L / I)</th>':''}</tr>`+OPS.map((op,o)=>`<tr><td style="text-align:left">${op}</td>${M.map((_,m)=>`<td><button class="btn g mono" data-c="${o},${m}" style="min-height:36px;padding:2px 12px;${cell==o+','+m?'background:var(--soft)':''}">${calc(o,m)[0]}</button></td>`).join('')}${n==200?`<td class="mono">${YOU[o].map((v,m)=>v==calc(o,m)[0]?v:`<span class="bad">${v}</span>`).join(' / ')}</td>`:''}</tr>`).join('');
    $$('[data-c]',el).forEach(b=>b.onclick=()=>{cell=b.dataset.c;const [o,m]=cell.split(',').map(Number),r=calc(o,m);$('[data-o]',el).innerHTML=`<b>${M[m]}, ${OPS[o].toLowerCase()}: ${r[0]}</b><p style="margin:6px 0 0">${r[1]}</p>`;go()})};
  $('[data-n]',el).onchange=e=>{n=+e.target.value;cell=null;$('[data-o]',el).innerHTML='Click any number.';go()};go();
};
}
