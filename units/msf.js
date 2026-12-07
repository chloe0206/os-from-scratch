{
const {$,$$,seg,onSeg,fmtB}=OS.h;
/* ================= LESSONS ================= */
OS.add([
{id:'addresses',u:'mem',t:'Logical vs physical addresses',
lede:'Every program thinks it owns memory starting at address 0. The OS and hardware quietly move those addresses to wherever the program really lives in RAM.',
idea:`<p>When a program says "read address 500", that is a <b>logical</b> (virtual) address: a location in the program's own private view of memory. The RAM chip only understands <b>physical</b> addresses. Something has to translate, on every single memory access, so it has to be hardware: the <b>MMU</b> (memory-management unit).</p>
<p>The simplest MMU has two registers. The <b>base</b> (relocation) register holds where the process starts in RAM. The <b>limit</b> register holds how big it is. For each access the hardware checks <code>logical &lt; limit</code> (protection) and then adds <code>base + logical</code> (relocation). If the check fails, the hardware traps to the OS and the process usually gets killed (that is your "segmentation fault").</p>`,
lab:'reloc',terms:[['Logical address','The address the CPU generates; what the program sees.'],['Physical address','The real location in RAM.'],['MMU','Hardware that translates logical → physical at run time.'],['Base / limit registers','Where the process starts, and how big it is. Loaded by the OS on every context switch.']],
exam:['Know the two-step check: compare with limit first, then add base.','"Address binding at execution time" = needs MMU hardware. Compile-time binding = absolute code; load-time = relocatable code.'],
checks:[['A process has base 3000 and limit 1200. It issues logical address 1500. What happens?',['A trap to the OS: the address is out of bounds','It reaches physical address 4500','It reaches physical address 1500','It reaches physical address 2700'],'1500 is not less than the limit of 1200, so the hardware traps before it ever adds the base.'],
['Who translates logical addresses to physical ones while the program runs?',['The MMU, in hardware','The compiler','The linker','The file system'],'It happens on every memory access, so only hardware is fast enough.']]},

{id:'contiguous',u:'mem',t:'Contiguous allocation and fragmentation',
lede:'The oldest approach: give each process one unbroken chunk of RAM. Simple, but memory ends up full of awkward gaps.',
idea:`<p>As processes start and finish, free memory becomes a set of <b>holes</b> of different sizes scattered between running processes. When a new process needs <i>n</i> KB, the OS must choose a hole:</p>
<ul><li><b>First fit</b>: the first hole that is big enough (fast).</li><li><b>Best fit</b>: the smallest hole that is big enough (leaves the smallest leftover).</li><li><b>Worst fit</b>: the largest hole (leaves the biggest, most useful leftover).</li></ul>
<p>Over time, leftovers pile up. <b>External fragmentation</b> is when there is enough free memory in total, but no single hole is big enough. <b>Internal fragmentation</b> is wasted space <i>inside</i> an allocated block, for example when memory is handed out in fixed-size pieces and a process does not use all of its piece. <b>Compaction</b> (sliding processes together) fixes external fragmentation, but it is slow and needs run-time relocation.</p>`,
lab:'fit',terms:[['Hole','A block of free memory.'],['External fragmentation','Free memory exists but is split into pieces too small to use.'],['Internal fragmentation','Unused space inside an allocated block.'],['Compaction','Moving processes together to merge holes.']],
exam:['Classic question: given holes and requests, show where first, best and worst fit put each one. Process the requests in order and shrink the holes as you go.','First fit and best fit both beat worst fit in simulations; first fit is usually fastest.'],
checks:[['Holes, in order: 200 KB, 500 KB, 300 KB. Where does best fit place a 250 KB request?',['The 300 KB hole','The 500 KB hole','The 200 KB hole','Nowhere, no hole fits'],'Best fit picks the smallest hole that is still big enough: 300 KB. First fit and worst fit would both pick 500 KB.'],
['Free memory totals 400 KB, yet a 150 KB request fails. Why?',['External fragmentation: every hole is smaller than 150 KB','Internal fragmentation inside allocated blocks','The TLB is full','The page size is too small'],'The space exists in total but is not contiguous.']]},

{id:'paging',u:'mem',t:'Paging',
lede:'Paging chops memory into equal-sized pieces so a process no longer needs one unbroken chunk. Any free piece fits any page.',
idea:`<p>Split the program's logical memory into fixed-size <b>pages</b>, and physical RAM into <b>frames</b> of the same size. Pages can go into any free frames, in any order. A per-process <b>page table</b> records which frame each page is in.</p>
<p>Translation splits the logical address in two. Because the page size is a power of 2 (say 2<sup>k</sup> bytes), the low <i>k</i> bits are the <b>offset</b> within the page, and the remaining high bits are the <b>page number</b>. Look up the page number in the page table to get a frame number, then glue the same offset on the end:</p>
<p><code>page = address ÷ page size</code> (whole number) · <code>offset = address mod page size</code> · <code>physical = frame × page size + offset</code></p>
<p>No external fragmentation, since all frames are identical. Some internal fragmentation remains: a process's last page is usually only partly used.</p>`,
lab:'paging',terms:[['Page / frame','Fixed-size block of logical / physical memory. Same size.'],['Page table','Maps page number → frame number, plus a valid bit and protection bits.'],['Offset','Position inside the page. Copied unchanged into the physical address.'],['PTBR','Page-table base register: points at the current process\'s page table.']],
exam:['Bit counting: 2<sup>k</sup>-byte pages → k offset bits. A 32-bit address with 4 KB (2<sup>12</sup>) pages has 12 offset bits and 20 page-number bits, so 2<sup>20</sup> page-table entries.','Page-table size = number of entries × entry size. 2<sup>20</sup> × 4 B = 4 MB, which is why multi-level page tables exist.'],
checks:[['Pages are 1 KB (1024 bytes). Logical address 3080 is in which page, at what offset?',['Page 3, offset 8','Page 2, offset 1032','Page 3, offset 80','Page 30, offset 80'],'3080 ÷ 1024 = 3 remainder 8.'],
['A 32-bit logical address with 4 KB pages has how many offset bits?',['12','20','32','4'],'4 KB = 2<sup>12</sup> bytes, so 12 bits pick a byte inside the page. The other 20 bits are the page number.'],
['Paging eliminates which kind of fragmentation?',['External','Internal','Both','Neither'],'Any free frame fits any page, so no external fragmentation. The last page can still be partly empty (internal).']]},

{id:'tlb',u:'mem',t:'The TLB and effective access time',
lede:'Paging has a hidden cost: every memory access needs a second memory access to read the page table. A small cache called the TLB hides most of that cost.',
idea:`<p>The page table lives in RAM. So to load one byte you would first read the page-table entry (one memory access), then the byte itself (a second one). That doubles memory time.</p>
<p>The <b>TLB</b> (translation lookaside buffer) is a tiny, very fast cache of recent page → frame translations. On a <b>TLB hit</b>, the frame number comes straight from the TLB: one memory access. On a <b>TLB miss</b>, the hardware reads the page table in RAM (an extra memory access) and stores the translation in the TLB for next time. A TLB miss is <i>not</i> a page fault: the page is still in RAM.</p>
<p>The <b>effective access time</b> weights both cases by how often they happen:</p>
<p><code>EAT = h × (t + m) + (1 − h) × (t + 2m)</code> where <i>h</i> is the hit ratio, <i>t</i> the TLB lookup time and <i>m</i> one memory access. Many problems say to ignore <i>t</i>; then it is just <code>h·m + (1−h)·2m</code>.</p>`,
lab:'eat',terms:[['TLB','Associative cache of page → frame translations.'],['Hit ratio','Fraction of lookups found in the TLB.'],['ASID','Address-space ID in TLB entries so it need not be flushed on every context switch.']],
exam:['Read carefully whether the TLB lookup time is given or should be ignored.','With a two-level page table, a miss costs two extra memory accesses (t + 3m).'],
checks:[['Hit ratio 90%, memory access 100 ns, TLB time ignored. What is the EAT?',['110 ns','100 ns','190 ns','200 ns'],'0.9 × 100 + 0.1 × 200 = 90 + 20 = 110 ns.'],
['On a TLB miss, where the page is still in RAM, what happens?',['The page table in RAM is read and the TLB is updated','A page fault reads the page from disk','The process is terminated','The CPU cache is flushed'],'A TLB miss only costs one extra memory access. A disk read happens only on a page fault.']]},

{id:'virtual',u:'mem',t:'Virtual memory and page faults',
lede:'A process does not need all its pages in RAM to run. Keep only the ones in use, and fetch the rest from disk when they are touched.',
idea:`<p>With <b>demand paging</b>, a page is loaded only when it is first used. Each page-table entry has a <b>valid bit</b>: 1 means "in RAM", 0 means "not in RAM (or not a legal page)". Touching an invalid page causes a <b>page fault</b>, a trap to the OS, which then loads the page from <b>backing store</b> (swap space on disk).</p>
<p>When RAM is full, the OS must choose a <b>victim</b> page to throw out (next lesson). If the victim was modified since it was loaded, its <b>dirty bit</b> is set and it must be written back to disk first; a clean page can just be overwritten.</p>
<p>Page faults are extremely expensive (milliseconds versus nanoseconds), so even a tiny fault rate dominates performance. <b>Copy-on-write</b> is a related trick: after <code>fork()</code>, parent and child share pages until one of them writes, and only then is that page copied.</p>`,
lab:'fault',terms:[['Demand paging','Load a page only when it is referenced.'],['Valid bit','Says whether the page is in memory.'],['Dirty (modify) bit','Set when the page is written; dirty victims must be saved to disk.'],['Backing store / swap','Disk area holding pages that are not in RAM.']],
exam:['Know the page-fault steps in order; they are a common short-answer question.','EAT with faults: EAT = (1 − p) × m + p × fault time. With p = 0.001 and an 8 ms fault, EAT goes from 200 ns to about 8.2 µs.'],
checks:[['Which event requires reading from disk?',['A page fault','A TLB miss','A TLB hit','Updating the dirty bit'],'Only a page fault means the page is not in RAM.'],
['What is the dirty bit for?',['To know whether a victim must be written back before its frame is reused','To mark pages that belong to the kernel','To count references for LRU','To mark illegal addresses'],'Clean pages already match the copy on disk, so they can be dropped for free.']]},

{id:'replacement',u:'mem',t:'Page replacement: FIFO, LRU, OPT',
lede:'When memory is full and a new page is needed, which page do you evict? The answer decides how many page faults you take.',
idea:`<p><b>FIFO</b> evicts the page that has been in memory the longest. It is simple, but it can throw out a page that is still heavily used. A hit does <i>not</i> refresh a page's place in line.</p>
<p><b>LRU</b> (least recently used) evicts the page whose last use was furthest in the past. It assumes the recent past predicts the near future, and works well. Real hardware approximates it with a reference bit (the <b>clock</b> or second-chance algorithm).</p>
<p><b>OPT</b> (optimal) evicts the page that will not be needed for the longest time in the future. It gives the fewest faults possible, but needs to see the future, so it is only a yardstick for comparing other algorithms.</p>
<p><b>Belady's anomaly</b>: with FIFO, giving a process <i>more</i> frames can cause <i>more</i> faults. LRU and OPT never do this (they are "stack algorithms").</p>`,
lab:'repl',terms:[['Reference string','The sequence of pages a process touches.'],['Victim','The page chosen for eviction.'],['Clock / second chance','Hand sweeps frames; reference bit 1 → clear it and skip; bit 0 → evict.'],['Belady\'s anomaly','More frames, more faults; only FIFO-style algorithms.']],
exam:['Draw the frame table column by column exactly like this simulator. Count the first loads into empty frames as faults (unless told otherwise).','Textbook string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 frames: FIFO 15, LRU 12, OPT 9. Use it to check your hand method.'],
checks:[['Reference string 1 2 3 1 4, three frames, FIFO. Which page is evicted when 4 arrives?',['Page 1','Page 2','Page 3','No eviction needed'],'Page 1 was loaded first. The hit on 1 at step 4 does not change FIFO order.'],
['Same string, 1 2 3 1 4, three frames, but LRU. Which page is evicted?',['Page 2','Page 1','Page 3','Page 4'],'Page 1 was just used, so the least recently used page is 2.'],
['Which algorithm can show Belady\'s anomaly?',['FIFO','LRU','OPT','All three'],'Only FIFO. Try the anomaly example in the simulator: 3 frames give 9 faults, 4 frames give 10.']]},

{id:'thrashing',u:'mem',t:'Thrashing and the working set',
lede:'If processes do not have enough frames for the pages they are actively using, they fault constantly and the whole machine grinds to a halt.',
idea:`<p>Imagine the OS sees low CPU use and starts more processes. Each one gets fewer frames, so they all fault more, so they all wait on the disk, so CPU use falls further, so the OS starts even more processes. That spiral is <b>thrashing</b>: the system spends its time moving pages instead of doing work.</p>
<p>The <b>working set</b> of a process is the set of pages it used in its last Δ (delta) references: roughly, its current needs. If the sum of all working sets is bigger than the available frames, thrashing is coming, and the OS should <b>suspend</b> (swap out) a process. Another approach watches the <b>page-fault frequency</b>: too many faults, give the process more frames; too few, take some away.</p>
<p><b>Locality</b> is why this works at all: programs use a small group of pages for a while (a loop, a function), then move to another group.</p>`,
lab:'thrash',terms:[['Thrashing','More time paging than executing.'],['Working set WS(Δ)','Pages referenced in the last Δ references.'],['Degree of multiprogramming','How many processes are in memory.'],['Page-fault frequency (PFF)','Fault rate used to grow or shrink a process\'s frame allocation.']],
exam:['The fix for thrashing is to lower the degree of multiprogramming, not raise it.','Working-set questions: list the distinct pages inside the window of the last Δ references.'],
checks:[['CPU utilization collapses as processes are added, and the disk is busy nonstop. Best fix?',['Suspend a process to lower the degree of multiprogramming','Add more processes to keep the CPU busy','Make the TLB larger','Switch to FIFO replacement'],'Fewer processes means more frames each, so their working sets fit.'],
['With Δ = 4, the last references were … 2 6 1 5 7 7 7 5. What is the working set?',['{5, 7}','{1, 5, 7}','{2, 6, 1, 5, 7}','{7}'],'The last 4 references are 7, 7, 7, 5. The distinct pages among them are 5 and 7.']]},

{id:'disks',u:'sto',t:'How a hard disk works (and SSDs)',
lede:'A hard drive is spinning platters with a moving arm. Most of the time spent reading is waiting for mechanical parts, not moving data.',
idea:`<p>Data sits on circular <b>tracks</b>, divided into <b>sectors</b>. The same track on every platter forms a <b>cylinder</b>. To read a sector the drive must:</p>
<ol><li><b>Seek</b>: move the arm to the right cylinder (several ms).</li><li><b>Rotational latency</b>: wait for the sector to spin under the head. On average half a rotation: <code>0.5 × 60 000 / RPM</code> ms.</li><li><b>Transfer</b>: actually read the bits (fast).</li></ol>
<p><b>Access time = seek + rotational latency + transfer</b>. Because seek dominates, the OS reorders requests to reduce arm movement (next lesson).</p>
<p><b>SSDs</b> (flash) have no moving parts, so there is no seek or rotation, and access time is nearly the same for any block. The OS usually just uses FCFS for them. Flash has its own quirks: you can only write to erased blocks, erasing happens in big chunks, and each block wears out after a limited number of erase cycles (so the drive does <b>wear leveling</b>).</p>`,
lab:'dtime',terms:[['Seek time','Moving the arm to the right cylinder.'],['Rotational latency','Waiting for the sector to come around; average is half a turn.'],['Transfer time','Time to read or write the data.'],['DMA','Device copies data into RAM by itself and interrupts the CPU once at the end.']],
exam:['7200 RPM → 8.33 ms per rotation → 4.17 ms average latency. 15 000 RPM → 2 ms average.','Units trap: transfer rate is often in MB/s, block size in KB. Convert before dividing.'],
checks:[['Average rotational latency at 10 000 RPM?',['3 ms','6 ms','10 ms','1.5 ms'],'One rotation = 60 000 / 10 000 = 6 ms. On average you wait half of it: 3 ms.'],
['Which parts of access time do SSDs eliminate?',['Seek time and rotational latency','Transfer time','Controller overhead','All of it'],'No arm and no platter, so no mechanical delays. Data transfer still takes time.']]},

{id:'scheduling',u:'sto',t:'Disk scheduling',
lede:'Given a queue of requests for different cylinders, what order should the arm visit them in? The answer can halve the distance it travels.',
idea:`<ul><li><b>FCFS</b>: serve in arrival order. Fair, but the arm swings wildly.</li>
<li><b>SSTF</b> (shortest seek time first): always go to the closest pending request. Much less movement, but far-away requests can <b>starve</b>.</li>
<li><b>SCAN</b> ("elevator"): move in one direction serving everything, go all the way to the end of the disk, then reverse.</li>
<li><b>C-SCAN</b> (circular): serve in one direction only; at the end, jump back to the other end without serving, and sweep again. More uniform wait times.</li>
<li><b>LOOK</b> / <b>C-LOOK</b>: same as SCAN / C-SCAN, but the arm only goes as far as the last request, not the edge of the disk.</li></ul>
<p>"Total head movement" is the sum of the distances between consecutive stops.</p>`,
lab:'sched',terms:[['Starvation','A request waits indefinitely (SSTF).'],['Elevator algorithm','Another name for SCAN.'],['Return sweep','C-SCAN and C-LOOK\'s jump back. Courses differ on whether to count it.']],
exam:['Always note the starting direction for SCAN, LOOK and their C- versions; it changes the answer.','Check whether your course counts the C-SCAN return jump. The simulator shows both totals.','Textbook example (head 53, queue 98 183 37 122 14 124 65 67): FCFS 640, SSTF 236, SCAN toward 0: 236.'],
checks:[['Which algorithm can starve requests far from the head?',['SSTF','FCFS','C-SCAN','LOOK'],'SSTF keeps choosing nearby requests if new ones keep arriving near the head.'],
['Head at 50, moving toward 199. Requests: 20, 90, 150. What order does LOOK use?',['50 → 90 → 150 → 20','50 → 20 → 90 → 150','50 → 90 → 150 → 199 → 20','50 → 150 → 90 → 20'],'LOOK serves upward to the last request (150), then reverses. SCAN would go on to 199 first.'],
['Head at 50, FCFS, queue 20, 90, 150. Total head movement?',['160','130','100','230'],'|50−20| + |20−90| + |90−150| = 30 + 70 + 60 = 160.']]},

{id:'raid',u:'sto',t:'RAID',
lede:'RAID combines several disks into one, for speed (striping), safety (redundancy), or both.',
idea:`<p><b>Striping</b> spreads consecutive blocks across disks so they can be read in parallel. <b>Mirroring</b> keeps identical copies. <b>Parity</b> stores the XOR of the data blocks in a stripe, which lets you rebuild any one lost block: XOR the survivors together.</p>
<p>Parity example: D1 = <code>1011</code>, D2 = <code>0110</code>, so P = D1 ⊕ D2 = <code>1101</code>. Lose D2? D1 ⊕ P = <code>0110</code>. Back again.</p>
<ul><li><b>RAID 0</b>: striping only. Fast, full capacity, no protection. One failure loses everything.</li>
<li><b>RAID 1</b>: mirroring. Half the capacity, survives a disk failure.</li>
<li><b>RAID 5</b>: striping with parity spread over all disks. Capacity n − 1 disks, survives one failure. (RAID 4 is the same with one dedicated parity disk, which becomes a bottleneck.)</li>
<li><b>RAID 6</b>: two parity blocks (P and Q) per stripe. Capacity n − 2, survives two failures.</li>
<li><b>RAID 10</b> (1+0): mirrored pairs, striped together. Half capacity, survives one failure per pair.</li></ul>`,
lab:'raid',terms:[['Striping','Splitting data across disks for parallel I/O.'],['Mirroring','Full duplicate copy.'],['Parity','XOR of the data blocks in a stripe; rebuilds one lost block.'],['Small-write penalty','RAID 5 must read old data and parity to update one block.']],
exam:['Capacity questions: RAID 0 = n, RAID 1 = n/2, RAID 5 = n − 1, RAID 6 = n − 2 disks of space.','RAID protects against disk failure, not against deleting a file by mistake. It is not a backup.'],
checks:[['Six 2 TB disks in RAID 5. Usable capacity?',['10 TB','12 TB','8 TB','6 TB'],'One disk\'s worth goes to parity: (6 − 1) × 2 = 10 TB.'],
['Which level has no redundancy?',['RAID 0','RAID 1','RAID 5','RAID 6'],'RAID 0 only stripes.'],
['D1 = 1100 and D2 = 1010. What is the parity block?',['0110','1110','1000','0010'],'XOR bit by bit: 1⊕1=0, 1⊕0=1, 0⊕1=1, 0⊕0=0 → 0110.']]},

{id:'fs-basics',u:'fs',t:'Files, directories and mounting',
lede:'A file system turns a disk full of numbered blocks into named files in folders, with permissions and metadata.',
idea:`<p>A <b>file</b> is a named collection of data plus metadata: size, owner, permissions, timestamps and where its blocks are. A <b>directory</b> is itself just a special file: a table that maps names to files.</p>
<p>Directory structures, from simplest up: <b>single-level</b> (one directory for everyone, names must be unique), <b>two-level</b> (one directory per user), <b>tree</b> (subdirectories, absolute and relative paths), <b>acyclic graph</b> (a tree plus links so a file can appear in two places, but no loops), and a <b>general graph</b> (loops allowed, needs garbage collection).</p>
<p>When a program calls <code>open()</code>, the OS searches the directory once and puts the file's metadata in an <b>open-file table</b>. It returns a small number (a <b>file descriptor</b>) that later <code>read()</code> and <code>write()</code> calls use, so they never search again.</p>
<p><b>Mounting</b> attaches a whole file system (a USB drive, a partition) at a directory, the <b>mount point</b>. Anything already in that directory is hidden until the volume is unmounted. The <b>VFS</b> layer lets the same system calls work on ext4, FAT, NFS and others.</p>`,
lab:null,terms:[['File descriptor','Index into the per-process open-file table.'],['Open-file table','System-wide (and per-process) tables of open files: position, mode, count.'],['Mount point','Directory where another file system is attached.'],['VFS','Common interface (inode, file, superblock objects) over many file-system types.']],
exam:['Know the trade-offs of each directory structure: naming, grouping and sharing.','Access methods: sequential (tapes, logs), direct / random (databases), indexed.'],
checks:[['Two users each want a file called notes.txt. What is the simplest structure that allows it?',['Two-level directory (one per user)','Single-level directory','None: names must be globally unique','FAT'],'Each user gets their own namespace.'],
['What does open() return, and why?',['A file descriptor, so later calls skip the directory search','The whole file\'s contents','The disk block number of the inode','A copy of the directory'],'The lookup is done once and cached in the open-file table.'],
['After mounting a USB drive at /mnt/usb, the files that were already in /mnt/usb…',['Are hidden until it is unmounted','Are deleted','Are copied to the drive','Merge with the drive\'s files'],'They are still on disk, just covered up.']]},

{id:'allocation',u:'fs',t:'Allocating blocks to files',
lede:'A disk is a long row of numbered blocks. How does the file system record which blocks belong to which file?',
idea:`<p><b>Contiguous</b>: a file occupies consecutive blocks. The directory stores the start and length. Reading block <i>k</i> is easy (start + k), but files cannot grow easily, and you get external fragmentation, just like contiguous memory.</p>
<p><b>Linked</b>: each block holds a pointer to the next. No fragmentation and easy growth, but reading block <i>k</i> means following <i>k</i> pointers, and one bad pointer loses the rest of the file.</p>
<p><b>FAT</b> (file allocation table): linked allocation, but the next-pointers live in one table at the start of the disk. The table can be cached in RAM, so following the chain is fast.</p>
<p><b>Indexed</b>: each file has an <b>index block</b> listing all its data blocks. Direct access to any block, no external fragmentation, but every file pays for an index block, even tiny ones. Unix inodes are a refined version (next lesson).</p>`,
lab:'alloc',terms:[['Contiguous','Start + length. Fast, fragments.'],['Linked','Pointer in each block. No random access.'],['FAT','Linked, pointers kept in a table.'],['Indexed','Index block lists all data blocks.']],
exam:['Typical question: "how many disk reads to get block k?" Contiguous 1, linked k + 1, indexed 2 (index block, then data).','Know which methods support direct access well: contiguous and indexed yes, linked no.'],
checks:[['Which needs the fewest disk reads to get block 40 of a file?',['Contiguous allocation','Linked allocation','Indexed allocation with the index block not cached','They are all equal'],'Contiguous computes the address directly: 1 read. Indexed needs 2; linked needs 41.'],
['FAT is…',['Linked allocation with the next-pointers kept in a table','Contiguous allocation with a length field','Indexed allocation with one index per disk','A free-space bitmap'],'The links move out of the data blocks into one cacheable table.'],
['Which method suffers from external fragmentation?',['Contiguous','Linked','Indexed','FAT'],'Only contiguous needs runs of free blocks.']]},

{id:'inodes',u:'fs',t:'Inodes and maximum file size',
lede:'Unix keeps every file\'s metadata and block pointers in a fixed-size record called an inode, with a clever multi-level layout.',
idea:`<p>An <b>inode</b> stores a file's type, permissions, owner, size, timestamps, link count, and pointers to its data blocks. It does <b>not</b> store the file's name: names live in directories, which map name → inode number.</p>
<p>A typical inode has 12 <b>direct</b> pointers (straight to data blocks), then one <b>single indirect</b> pointer (to a block full of pointers), one <b>double indirect</b> (a block of pointers to pointer blocks) and one <b>triple indirect</b>. Small files only use direct pointers and are fast; huge files are still possible.</p>
<p>The key number: one block of size <i>B</i> holds <code>P = B ÷ pointer size</code> pointers. Then max file size = <code>(12 + P + P² + P³) × B</code>.</p>`,
lab:'inode',terms:[['Inode','Per-file record: metadata plus block pointers. No name.'],['Direct pointer','Points straight at a data block.'],['Indirect block','A data block filled with pointers.'],['Link count','How many directory entries name this inode.']],
exam:['Do the max-size calculation in powers of 2: 4 KB blocks, 4 B pointers → P = 2<sup>10</sup>. Single indirect = 2<sup>10</sup> × 2<sup>12</sup> = 4 MB.','"How many disk reads for byte X?" Work out which level covers it, then count pointer blocks + 1.'],
checks:[['Blocks are 4 KB and pointers are 4 bytes. How many pointers fit in one indirect block?',['1024','4096','512','256'],'4096 ÷ 4 = 1024.'],
['12 direct pointers with 4 KB blocks address how much data?',['48 KB','12 KB','4 KB','4 MB'],'12 × 4 KB = 48 KB.'],
['Which of these is NOT in the inode?',['The file name','The file size','The permissions','The link count'],'Names are in directory entries. That is what makes hard links possible.']]},

{id:'links',u:'fs',t:'Hard links vs symbolic links',
lede:'Two ways for one file to have two names. They behave very differently when the original is deleted.',
idea:`<p>A <b>hard link</b> is just a second directory entry pointing at the same inode. Both names are equally "real"; there is no original. The inode keeps a <b>link count</b>, and the file's data is freed only when the count reaches 0 (and no process has it open). Hard links cannot cross file systems (inode numbers are local) and usually cannot point at directories (that could create loops).</p>
<p>A <b>symbolic (soft) link</b> is a tiny file that contains a <i>path</i>. Opening it makes the OS look that path up again. If the target is deleted, the symlink <b>dangles</b>. If a new file is later created at that path, the symlink now points at the new file. Symlinks can cross file systems and point to directories.</p>`,
lab:'links',terms:[['Hard link','Another name for the same inode. Increments the link count.'],['Symbolic link','A file holding a path. Has its own inode.'],['Dangling link','A symlink whose target path no longer exists.']],
exam:['"rm" really means "unlink": remove one name and decrement the count.','Symlink deletion never affects the target. Deleting the target breaks the symlink.'],
checks:[['You delete the original file name. The hard link…',['Still works; the inode survives until its count reaches 0','Breaks (dangles)','Is deleted too','Becomes a symbolic link'],'Both names point to the same inode; removing one leaves the other.'],
['Which kind of link can point across file systems or at a directory?',['A symbolic link','A hard link','Both','Neither'],'A symlink stores a path, which can lead anywhere.'],
['ls -l shows a link count of 3. That means…',['Three directory entries name this inode','Three symbolic links point at it','Three processes have it open','It uses 3 data blocks'],'Link count counts hard links only.']]},

{id:'consistency',u:'fs',t:'Free space and journaling',
lede:'The file system must track which blocks are free, and keep its own bookkeeping correct even if power is cut halfway through an update.',
idea:`<p><b>Free-space tracking</b>: a <b>bitmap</b> (bit vector) uses one bit per block, which makes finding runs of free blocks easy, but costs space on big disks. A <b>free list</b> links free blocks together; <b>grouping</b> and <b>counting</b> (start + run length) are compact variations.</p>
<p><b>The consistency problem</b>: adding one block to a file needs several separate writes (bitmap, inode, data). A crash between them leaves the disk inconsistent. Old systems ran <code>fsck</code> on reboot, scanning the whole disk, which takes ages.</p>
<p><b>Journaling</b> (ext3/4, NTFS) writes the planned changes into a <b>log</b> first, then a <b>commit</b> record, and only then makes the real changes (<b>checkpoint</b>). After a crash: a committed transaction is <b>replayed</b>; an uncommitted one is <b>thrown away</b>. Either way the disk is consistent, and recovery only reads the log.</p>`,
lab:'journal',terms:[['Bitmap','One bit per block: 1 = in use (or free, by convention).'],['fsck','Full scan that repairs inconsistencies after a crash.'],['Journal / log','Area where updates are written before being applied.'],['Commit record','Marks a transaction as complete in the log.']],
exam:['Bitmap size = number of blocks bits. 1 TB ÷ 4 KB = 2<sup>28</sup> blocks → 2<sup>28</sup> bits = 32 MB.','Know what replay does with committed versus uncommitted transactions.'],
checks:[['A crash happens after the commit record is written, before checkpointing. On reboot…',['The transaction is replayed from the journal','The transaction is discarded','fsck must scan the whole disk','The file is deleted'],'Committed means "promised". Recovery redoes it.'],
['A crash happens before the commit record is written. On reboot…',['The partial transaction is ignored; the disk looks as before','It is replayed','The disk is corrupted','The bitmap is rebuilt from scratch'],'Nothing was applied in place yet, so dropping the log entry is safe.'],
['How big is a bitmap for a 1 TB disk with 4 KB blocks?',['32 MB','256 MB','4 MB','1 GB'],'2<sup>40</sup> ÷ 2<sup>12</sup> = 2<sup>28</sup> bits = 2<sup>25</sup> bytes = 32 MB.']]}
]);

/* ================= LABS ================= */
const LAB=OS.LAB;
LAB.reloc=el=>{
  el.innerHTML=`<h3>Try it: base and limit</h3><p class="how">Change the registers or the address. Watch the hardware check, then add.</p>
  <div class="ctl"><label>Base register<input type="number" id="rb" value="14000"></label><label>Limit register<input type="number" id="rl" value="3000"></label><label>Logical address<input type="number" id="ra" value="1250"></label></div><div class="out" id="ro"></div>`;
  const go=()=>{const b=+$('#rb',el).value,l=+$('#rl',el).value,a=+$('#ra',el).value,ok=a>=0&&a<l,tot=b+l+4000;
    $('#ro',el).innerHTML=`<div class="mbar"><div class="u" style="flex:${b}">other memory</div><div class="pick" style="flex:${l}">process</div><div class="u" style="flex:4000">other memory</div></div>
    <p style="margin:6px 0">Step 1: is ${a} &lt; limit ${l}? <span class="${ok?'ok':'bad'}">${ok?'Yes':'No'}</span></p>
    ${ok?`<p style="margin:6px 0">Step 2: physical = base + logical = ${b} + ${a}</p><div class="big">Physical address ${b+a}</div>`:`<div class="big" style="color:var(--bad)">Trap: addressing error</div><p style="margin:6px 0">The OS gets control and usually ends the process.</p>`}`};
  $$('input',el).forEach(i=>i.oninput=go);go();
};
LAB.fit=el=>{
  const segs=[['u','OS',100],['h','',120],['u','P1',80],['h','',300],['u','P2',60],['h','',180],['u','P3',70],['h','',90]];let alg='first';
  el.innerHTML=`<h3>Try it: where does the request go?</h3><p class="how">Memory is 1000 KB. Grey blocks are in use, white are holes (120, 300, 180 and 90 KB). Pick a strategy and a request size. Try 350 KB: 690 KB is free in total, but…</p>
  <div class="ctl"><label>Request (KB)<input type="number" id="fq" value="150" min="1"></label><label>Strategy ${seg('a',[['first','First fit'],['best','Best fit'],['worst','Worst fit']],alg)}</label></div><div id="fo"></div>`;
  const go=()=>{const q=+$('#fq',el).value||0,holes=segs.map((s,i)=>s[0]=='h'?i:-1).filter(i=>i>=0),fits=holes.filter(i=>segs[i][2]>=q);
    let c=-1;if(fits.length){c=alg=='first'?fits[0]:fits.reduce((a,b)=>alg=='best'?(segs[b][2]<segs[a][2]?b:a):(segs[b][2]>segs[a][2]?b:a))}
    $('#fo',el).innerHTML=`<div class="mbar">${segs.map((s,i)=>i==c?`<div class="pick" style="flex:${q}">new ${q}</div><div class="h" style="flex:${s[2]-q}">${s[2]-q>40?s[2]-q:''}</div>`:`<div class="${s[0]}" style="flex:${s[2]}">${s[0]=='u'?s[1]:s[2]}</div>`).join('')}</div>
    <div class="out">${c<0?`<b class="bad">No hole is big enough.</b> Total free is 690 KB, but the biggest single hole is 300 KB. That is <b>external fragmentation</b>. Compaction would fix it.`:`<b>${{first:'First',best:'Best',worst:'Worst'}[alg]} fit</b> chooses the ${segs[c][2]} KB hole, leaving a ${segs[c][2]-q} KB sliver behind.${alg=='best'?' It looks for the tightest fit.':alg=='worst'?' It takes the biggest hole so the leftover stays usable.':' It takes the first hole that fits, scanning from address 0.'}`}</div>`};
  onSeg(el,'a',v=>{alg=v;$$('[data-seg=a] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));go()});$('#fq',el).oninput=go;go();
};
LAB.paging=el=>{
  const pt=[5,2,7,0,null,3,1,null];let ps=1024;
  el.innerHTML=`<h3>Try it: translate an address</h3><p class="how">This process has 8 pages. Its page table is on the right. Pages 4 and 7 are not in memory. Enter any logical address and follow the translation.</p>
  <div class="ctl"><label>Page size ${seg('p',[[256,'256 B'],[1024,'1 KB'],[4096,'4 KB']],ps)}</label><label>Logical address<input type="number" id="pa" value="2100" min="0"></label></div>
  <div class="two"><div class="out" id="po"></div><div class="out"><b>Page table</b><table style="margin-top:8px;width:100%" id="ptb"></table></div></div>`;
  const go=()=>{const k=Math.log2(ps),a=Math.max(0,Math.floor(+$('#pa',el).value||0)),max=8*ps;
    if(a>=max){$('#po',el).innerHTML=`<b class="bad">Out of range.</b> The process is only ${max} bytes (8 pages × ${ps} B). Try something below ${max}.`;$('#ptb',el).innerHTML='';return}
    const p=Math.floor(a/ps),o=a%ps,f=pt[p],bin=a.toString(2).padStart(3+k,'0');
    $('#ptb',el).innerHTML=`<tr><th>Page</th><th>Frame</th><th>Valid</th></tr>`+pt.map((fr,i)=>`<tr style="${i==p?'background:var(--soft);font-weight:600':''}"><td>${i}</td><td>${fr??'–'}</td><td>${fr==null?0:1}</td></tr>`).join('');
    $('#po',el).innerHTML=`<div>Logical ${a} in binary (${3+k} bits):</div><div class="bits">${[...bin].map((b,i)=>`<span class="${i<3?'bp':'bo'}">${b}</span>`).join('')}</div>
    <div style="font-size:14px;color:var(--mut)">Top 3 bits = page number (8 pages). Low ${k} bits = offset (${ps} = 2<sup>${k}</sup>).</div>
    <p style="margin:10px 0 4px">Page = ⌊${a} ÷ ${ps}⌋ = <b>${p}</b>, offset = ${a} mod ${ps} = <b>${o}</b></p>
    ${f==null?`<div class="big" style="color:var(--bad)">Page fault</div><p style="margin:4px 0">Page ${p} has valid bit 0: it is not in RAM. The OS must load it from disk (lesson 5).</p>`:
    `<p style="margin:4px 0">Page table: page ${p} → frame <b>${f}</b></p><div class="bits">${[...((f*ps+o).toString(2).padStart(3+k,'0'))].map((b,i)=>`<span class="${i<3?'bp':'bo'}">${b}</span>`).join('')}</div>
    <div class="big">Physical ${f} × ${ps} + ${o} = ${f*ps+o}</div><p style="margin:4px 0;font-size:14px;color:var(--mut)">The offset bits are copied unchanged; only the top bits are swapped.</p>`}`};
  onSeg(el,'p',v=>{ps=+v;$$('[data-seg=p] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));go()});$('#pa',el).oninput=go;go();
};
LAB.eat=el=>{
  el.innerHTML=`<h3>Try it: what does the hit ratio buy you?</h3><p class="how">Drag the sliders. Watch how close to plain memory speed the TLB gets you.</p>
  <div class="ctl"><label>TLB hit ratio <b id="eh"></b><input type="range" id="er" min="0" max="100" value="90"></label><label>Memory access (ns)<input type="number" id="em" value="100"></label><label>TLB lookup (ns, 0 = ignore)<input type="number" id="et" value="0"></label></div><div class="out" id="eo"></div>`;
  const go=()=>{const h=+$('#er',el).value/100,m=+$('#em',el).value||0,t=+$('#et',el).value||0,e=h*(t+m)+(1-h)*(t+2*m),no=2*m,mx=Math.max(e,no,1);
    $('#eh',el).textContent=Math.round(h*100)+'%';
    $('#eo',el).innerHTML=`<div class="big">EAT = ${+e.toFixed(2)} ns</div><p style="margin:6px 0"><code>${h.toFixed(2)} × (${t} + ${m}) + ${(1-h).toFixed(2)} × (${t} + 2×${m})</code></p>
    <div class="rows"><div class="r"><span>Ideal (no paging)</span><span class="bar"><i style="width:${m/mx*100}%"></i></span><span class="v">${m} ns</span></div>
    <div class="r"><span>With this TLB</span><span class="bar"><i style="width:${e/mx*100}%"></i></span><span class="v">${+e.toFixed(1)} ns</span></div>
    <div class="r"><span>No TLB at all</span><span class="bar"><i style="width:${no/mx*100}%"></i></span><span class="v">${no} ns</span></div></div>
    <p style="margin:6px 0 0">That is a ${m?Math.round((e/m-1)*100):0}% slowdown compared with no paging.</p>`};
  $$('input',el).forEach(i=>i.oninput=go);go();
};
LAB.fault=el=>{
  const S=['The CPU references an address. Its page-table entry has <b>valid bit = 0</b>.','The MMU <b>traps</b> to the operating system (a page-fault trap).','The OS checks the reference. Illegal address? Kill the process. Legal but not loaded? Continue.','The OS finds a <b>free frame</b>. If none is free, it runs page replacement to pick a victim, writing the victim to disk first if it is dirty.','The OS schedules a <b>disk read</b> of the page into that frame. The process waits; the CPU runs other processes meanwhile.','When the read finishes, the OS updates the page table: frame number filled in, <b>valid bit = 1</b>.','The OS <b>restarts the instruction</b> that faulted. This time the access succeeds.'];let k=0;
  el.innerHTML=`<h3>Walk through: handling a page fault</h3><p class="how">Step through what the hardware and OS do, in order.</p><ol class="steps" id="fs"></ol><div class="ctl" style="margin-top:12px"><button class="btn g" id="fb">Back</button><button class="btn" id="fn">Next step</button></div>`;
  const go=()=>{$('#fs',el).innerHTML=S.map((s,i)=>`<li class="${i<=k?'on':''}${i==k?' now':''}"><b>${i+1}.</b> ${s}</li>`).join('');$('#fb',el).disabled=k==0;$('#fn',el).textContent=k==S.length-1?'Start over':'Next step'};
  $('#fb',el).onclick=()=>{k--;go()};$('#fn',el).onclick=()=>{k=k==S.length-1?0:k+1;go()};go();
};
function simRepl(ref,n,alg){const s=Array(n).fill(null),ld=Array(n).fill(-1),us=Array(n).fill(-1);
  return ref.map((p,i)=>{let j=s.indexOf(p),why,fault=false;
    if(j>=0){us[j]=i;why=`Page ${p} is already in frame ${j}: a <b>hit</b>.${alg=='FIFO'?' (FIFO does not care that it was used.)':''}`}
    else{fault=true;j=s.indexOf(null);
      if(j>=0)why=`Page ${p} is not in memory: <b>fault</b>. Frame ${j} is empty, so it goes there.`;
      else{let v;
        if(alg=='FIFO'){j=ld.indexOf(Math.min(...ld));v=`page ${s[j]} has been in memory longest (loaded at step ${ld[j]+1})`}
        else if(alg=='LRU'){j=us.indexOf(Math.min(...us));v=`page ${s[j]} was used least recently (step ${us[j]+1})`}
        else{const nx=s.map(q=>{const x=ref.indexOf(q,i+1);return x<0?Infinity:x});let b=0;nx.forEach((x,q)=>{if(x>nx[b]||(x==nx[b]&&ld[q]<ld[b]))b=q});j=b;v=nx[j]==Infinity?`page ${s[j]} is never used again`:`page ${s[j]} is not needed until step ${nx[j]+1}, the furthest away`}
        why=`Page ${p} is not in memory: <b>fault</b>. Memory is full. Evict page ${s[j]} because ${v}.`}
      s[j]=p;ld[j]=i;us[j]=i}
    return{p,fault,slot:j,frames:s.slice(),why}})}
LAB.repl=el=>{
  let st={ref:'7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1',n:3,alg:'FIFO',k:0};
  el.innerHTML=`<h3>Try it: step through page replacement</h3><p class="how">Press Next to process one reference at a time. Blue cells are newly loaded pages; F marks a fault. Edit the string, or load an example.</p>
  <div class="ctl"><label>Reference string<input class="wide" id="rs" value="${st.ref}"></label><label>Frames<select id="rn">${[1,2,3,4,5,6].map(n=>`<option${n==3?' selected':''}>${n}</option>`).join('')}</select></label></div>
  <div class="ctl">${seg('al',[['FIFO','FIFO'],['LRU','LRU'],['OPT','OPT']],st.alg)}<button class="btn g" id="rx1">Textbook example</button><button class="btn g" id="rx2">Belady's anomaly example</button></div>
  <div class="scroll"><table class="rt" id="rtab"></table></div>
  <div class="out" style="margin-top:12px" id="rw"></div>
  <div class="ctl" style="margin-top:12px"><button class="btn g" id="rp">Back</button><button class="btn" id="rnx">Next</button><button class="btn g" id="ra">Show all</button><button class="btn g" id="r0">Reset</button></div>
  <div id="rc" style="font-size:15px"></div>`;
  const parse=()=>$('#rs',el).value.split(/[\s,]+/).filter(Boolean).map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<100).slice(0,30);
  const go=()=>{const ref=parse(),S=simRepl(ref,st.n,st.alg),k=Math.min(st.k,ref.length);
    let h=`<tr><th>Reference</th>${ref.map((r,i)=>`<td class="${i==k-1?'cur':''}" style="font-weight:700">${r}</td>`).join('')}</tr>`;
    for(let r=0;r<st.n;r++)h+=`<tr><th>Frame ${r}</th>${ref.map((_,i)=>{if(i>=k)return'<td></td>';const s=S[i],v=s.frames[r];return`<td class="${s.fault&&s.slot==r?'nw':''}">${v??''}</td>`}).join('')}</tr>`;
    h+=`<tr><th>Fault?</th>${ref.map((_,i)=>`<td class="fl">${i<k&&S[i].fault?'F':''}</td>`).join('')}</tr>`;
    $('#rtab',el).innerHTML=h;const fc=S.slice(0,k).filter(s=>s.fault).length;
    $('#rw',el).innerHTML=k?`<b>Step ${k}:</b> ${S[k-1].why}<div style="margin-top:6px;color:var(--mut)">Faults so far: <b style="color:var(--ink)">${fc}</b>${k==ref.length?` (final, ${st.alg} with ${st.n} frames)`:''}</div>`:'Press <b>Next</b> to process the first reference.';
    $('#rp',el).disabled=k==0;$('#rnx',el).disabled=k>=ref.length;
    const tot=a=>simRepl(ref,st.n,a).filter(s=>s.fault).length,tot2=a=>simRepl(ref,st.n+1,a).filter(s=>s.fault).length;
    $('#rc',el).innerHTML=k==ref.length?`<p>Totals with ${st.n} frames: FIFO <b>${tot('FIFO')}</b> · LRU <b>${tot('LRU')}</b> · OPT <b>${tot('OPT')}</b>. With ${st.n+1} frames, FIFO gives ${tot2('FIFO')}${tot2('FIFO')>tot('FIFO')?' <b class="bad">(more faults with more frames: Belady\'s anomaly!)</b>':''}.</p>`:''};
  onSeg(el,'al',v=>{st.alg=v;$$('[data-seg=al] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));go()});
  $('#rs',el).oninput=()=>{st.k=0;go()};$('#rn',el).onchange=e=>{st.n=+e.target.value;go()};
  $('#rp',el).onclick=()=>{st.k--;go()};$('#rnx',el).onclick=()=>{st.k++;go()};$('#ra',el).onclick=()=>{st.k=99;go()};$('#r0',el).onclick=()=>{st.k=0;go()};
  $('#rx1',el).onclick=()=>{$('#rs',el).value='7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1';st.n=3;$('#rn',el).value=3;st.k=0;go()};
  $('#rx2',el).onclick=()=>{$('#rs',el).value='1 2 3 4 1 2 5 1 2 3 4 5';st.n=3;$('#rn',el).value=3;st.alg='FIFO';$$('[data-seg=al] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v=='FIFO'));st.k=99;go()};
  go();
};
LAB.thrash=el=>{
  el.innerHTML=`<h3>The thrashing curve</h3><p class="how">CPU use climbs as you add processes, until their working sets no longer fit in memory. Then it falls off a cliff.</p>
  <svg viewBox="0 0 440 240" style="width:100%;max-width:560px;display:block;background:var(--bg);border-radius:8px;border:1.5px solid var(--line)" role="img" aria-label="CPU utilization rises with more processes, then collapses at the thrashing point">
  <line x1="50" y1="200" x2="420" y2="200" stroke="currentColor" opacity=".5"/><line x1="50" y1="20" x2="50" y2="200" stroke="currentColor" opacity=".5"/>
  <path d="M50 190 C 110 120, 170 50, 240 45 C 270 44, 285 70, 300 130 C 315 180, 360 192, 420 195" fill="none" stroke="var(--co2)" stroke-width="4"/>
  <line x1="262" y1="30" x2="262" y2="200" stroke="var(--bad)" stroke-dasharray="5 5"/>
  <text x="270" y="38" font-size="13" fill="var(--bad)" font-family="Inter">thrashing begins</text>
  <text x="235" y="226" font-size="13" text-anchor="middle" fill="currentColor" font-family="Inter">Degree of multiprogramming →</text>
  <text x="20" y="110" font-size="13" text-anchor="middle" fill="currentColor" font-family="Inter" transform="rotate(-90 20 110)">CPU utilization →</text></svg>`;
};
LAB.dtime=el=>{
  el.innerHTML=`<h3>Try it: where does the time go?</h3><p class="how">Set up a drive and a read. The bars show which part of the access time dominates.</p>
  <div class="ctl"><label>Spindle speed<select id="dr">${[5400,7200,10000,15000].map(r=>`<option${r==7200?' selected':''}>${r}</option>`).join('')}</select></label><label>Avg seek (ms)<input type="number" id="ds" value="9" step="0.5"></label><label>Transfer rate (MB/s)<input type="number" id="dt" value="150"></label><label>Read size (KB)<input type="number" id="db" value="4"></label></div><div class="out" id="do"></div>`;
  const go=()=>{const r=+$('#dr',el).value,s=+$('#ds',el).value||0,rate=+$('#dt',el).value||1,kb=+$('#db',el).value||0,rot=30000/r,tr=kb/1024/rate*1000,tot=s+rot+tr,mx=Math.max(s,rot,tr,.001);
    $('#do',el).innerHTML=`<div class="big">Access time ≈ ${tot.toFixed(2)} ms</div><div class="rows">
    <div class="r"><span>Seek</span><span class="bar"><i style="width:${s/mx*100}%"></i></span><span class="v">${s.toFixed(2)} ms</span></div>
    <div class="r"><span>Rotational latency</span><span class="bar"><i style="width:${rot/mx*100}%"></i></span><span class="v">${rot.toFixed(2)} ms</span></div>
    <div class="r"><span>Transfer</span><span class="bar"><i style="width:${tr/mx*100}%"></i></span><span class="v">${tr.toFixed(3)} ms</span></div></div>
    <p style="margin:6px 0 0;font-size:15px">Latency = ½ × 60 000 / ${r} = ${rot.toFixed(2)} ms. Transfer = ${kb} KB ÷ ${rate} MB/s = ${tr.toFixed(3)} ms. Mechanical delays are ${Math.round((s+rot)/tot*100)}% of the total.</p>`};
  $$('input,select',el).forEach(i=>i.oninput=go);go();
};
function schedPath(head,req,alg,dir,max=199){
  const up=req.filter(r=>r>=head).sort((a,b)=>a-b),dn=req.filter(r=>r<head).sort((a,b)=>b-a);let p=[head],J=new Set();
  const add=(...xs)=>xs.forEach(x=>{if(p[p.length-1]!==x)p.push(x)});
  const A=dir=='up'?up:dn,B=dir=='up'?dn:up,edge=dir=='up'?max:0,other=dir=='up'?0:max;
  if(alg=='FCFS')p.push(...req);
  else if(alg=='SSTF'){let c=head,l=req.slice();while(l.length){l.sort((a,b)=>Math.abs(a-c)-Math.abs(b-c)||a-b);c=l.shift();p.push(c)}}
  else if(alg=='SCAN'){add(...A);if(B.length){add(edge);add(...B)}}
  else if(alg=='LOOK'){add(...A,...B)}
  else if(alg=='C-SCAN'){add(...A);if(B.length){add(edge);add(other);J.add(p.length-1);add(...B.slice().reverse())}}
  else if(alg=='C-LOOK'){add(...A);if(B.length){const rb=B.slice().reverse();add(rb[0]);J.add(p.length-1);add(...rb.slice(1))}}
  let tot=0,jt=0;for(let i=1;i<p.length;i++){const d=Math.abs(p[i]-p[i-1]);tot+=d;if(J.has(i))jt+=d}
  return{p,J,tot,jt};
}
LAB.sched=el=>{
  let alg='FCFS',dir='down';
  el.innerHTML=`<h3>Try it: watch the arm move</h3><p class="how">Each dot is a stop; time runs downward. Cylinders 0–199. Change the queue, head position, algorithm and direction.</p>
  <div class="ctl"><label>Head starts at<input type="number" id="sh" value="53" min="0" max="199"></label><label>Request queue (arrival order)<input class="wide" id="sq" value="98 183 37 122 14 124 65 67"></label></div>
  <div class="ctl">${seg('sa',['FCFS','SSTF','SCAN','C-SCAN','LOOK','C-LOOK'].map(a=>[a,a]),alg)}<label>Direction (SCAN family) ${seg('sd',[['down','Toward 0'],['up','Toward 199']],dir)}</label></div>
  <div class="fig"><svg id="sv" role="img" aria-label="Disk head path"></svg></div><div class="out" style="margin-top:12px" id="so"></div>`;
  const s=$('#sv',el);
  const draw=()=>{const head=Math.min(199,Math.max(0,+$('#sh',el).value||0)),req=$('#sq',el).value.split(/[\s,]+/).filter(Boolean).map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=199).slice(0,20);
    const R=schedPath(head,req,alg,dir),W=s.clientWidth,H=s.clientHeight;if(!W)return;const L=24,Rr=24,T=34,B=16,X=c=>L+c/199*(W-L-Rr),Y=i=>T+i*(H-T-B)/Math.max(R.p.length-1,1);
    const ticks=(W<520?[0,199]:[0,50,100,150,199]);
    let g=ticks.map(t=>`<line x1="${X(t)}" x2="${X(t)}" y1="${T-8}" y2="${H-B}" stroke="currentColor" opacity=".12"/><text x="${X(t)}" y="${T-14}" font-size="12" text-anchor="middle" fill="currentColor" opacity=".7" font-family="Inter">${t}</text>`).join('');
    for(let i=1;i<R.p.length;i++)g+=`<line x1="${X(R.p[i-1])}" y1="${Y(i-1)}" x2="${X(R.p[i])}" y2="${Y(i)}" stroke="${R.J.has(i)?'var(--mut)':'var(--co2)'}" stroke-width="2.5" ${R.J.has(i)?'stroke-dasharray="6 5"':''}/>`;
    g+=R.p.map((c,i)=>{const right=X(c)<W-60;return`<circle cx="${X(c)}" cy="${Y(i)}" r="${i?5:7}" fill="${i?'var(--co2)':'var(--warn)'}"/><text x="${X(c)+(right?9:-9)}" y="${Y(i)+4}" font-size="12" text-anchor="${right?'start':'end'}" fill="currentColor" font-family="Inter">${c}</text>`}).join('');
    s.innerHTML=g;
    $('#so',el).innerHTML=`<div class="big">${R.tot} cylinders</div><p style="margin:6px 0">Order: ${R.p.join(' → ')}</p>${R.jt?`<p style="margin:0;font-size:15px">This total includes the dashed return jump of ${R.jt}. If your course does not count it: <b>${R.tot-R.jt}</b>.</p>`:''}${alg=='SSTF'?'<p style="margin:0;font-size:15px">Ties go to the lower cylinder.</p>':''}${['FCFS','SSTF'].includes(alg)?'<p style="margin:0;font-size:15px;color:var(--mut)">Direction does not matter for this algorithm.</p>':''}`};
  const ro=new ResizeObserver(draw);ro.observe(s);
  onSeg(el,'sa',v=>{alg=v;$$('[data-seg=sa] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));draw()});
  onSeg(el,'sd',v=>{dir=v;$$('[data-seg=sd] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));draw()});
  $$('input',el).forEach(i=>i.oninput=draw);draw();
};
LAB.raid=el=>{
  let lvl='5',n=4,failed=new Set();const MIN={0:2,1:2,10:4,5:3,6:4};
  el.innerHTML=`<h3>Try it: build an array, then break it</h3><p class="how">Pick a level and disk count. Click a disk's name to make it fail, and see whether the data survives. Each disk is 2 TB.</p>
  <div class="ctl"><label>Level ${seg('rl',[['0','RAID 0'],['1','RAID 1'],['5','RAID 5'],['6','RAID 6'],['10','RAID 10']],lvl)}</label><label>Disks<select id="rd"></select></label></div><div id="rg"></div>`;
  const go=()=>{const opts=lvl=='1'?[2]:lvl=='10'?[4,6,8]:[2,3,4,5,6,7,8].filter(x=>x>=MIN[lvl]);if(!opts.includes(n))n=opts[0];
    $('#rd',el).innerHTML=opts.map(o=>`<option${o==n?' selected':''}>${o}</option>`).join('');
    const rows=[];let blk=1;
    for(let r=0;r<4;r++){const row=Array(n);
      if(lvl=='0')for(let d=0;d<n;d++)row[d]=['D'+blk++,''];
      else if(lvl=='1'){row[0]=row[1]=['D'+blk++,'']}
      else if(lvl=='10'){for(let d=0;d<n;d+=2){row[d]=row[d+1]=['D'+blk++,'']}}
      else{const P=(n-1-r%n+n)%n,Q=lvl=='6'?(P+1)%n:-1;for(let d=0;d<n;d++)row[d]=d==P?['P'+(r+1),'par']:d==Q?['Q'+(r+1),'par']:['D'+blk++,'']}
      rows.push(row)}
    const cap={0:n,1:1,10:n/2,5:n-1,6:n-2}[lvl]*2,f=[...failed].filter(d=>d<n);
    let ok;if(lvl=='0')ok=!f.length;else if(lvl=='1')ok=f.length<2;else if(lvl=='5')ok=f.length<=1;else if(lvl=='6')ok=f.length<=2;else ok=!f.some(d=>f.includes(d^1));
    const why=!f.length?'All disks healthy.':ok?{0:'',1:'The mirror still has every block.',10:'Every mirrored pair still has at least one working disk.',5:'Each stripe lost at most one block, and XOR of the survivors rebuilds it.',6:'Each stripe lost at most two blocks, and P plus Q can rebuild two.'}[lvl]:{0:'RAID 0 has no redundancy. Every file had blocks on the failed disk.',1:'Both copies are gone.',10:'Both disks of one mirrored pair failed.',5:'Two blocks in the same stripe are gone, and one parity block can only rebuild one.',6:'Three failures is one more than two parity blocks can fix.'}[lvl];
    $('#rg',el).innerHTML=`<div class="scroll"><table style="width:100%"><tr>${Array.from({length:n},(_,d)=>`<th style="text-align:center"><button class="btn ${f.includes(d)?'':'g'}" data-d="${d}" style="min-height:36px;padding:4px 10px;${f.includes(d)?'background:var(--bad);border-color:var(--bad)':''}">${f.includes(d)?'✕ ':''}Disk ${d}</button></th>`).join('')}</tr>
    ${rows.map(row=>`<tr>${row.map((c,d)=>`<td class="mono" style="background:${f.includes(d)?'light-dark(#e5e7ee,#22283d)':c[1]?'var(--soft)':'var(--bg)'};${f.includes(d)?'text-decoration:line-through;opacity:.5':''}">${c[0]}</td>`).join('')}</tr>`).join('')}</table></div>
    <div class="out" style="margin-top:12px"><div class="big" style="color:var(--${ok?'ok':'bad'})">${ok?'Data intact':'Data lost'}</div><p style="margin:4px 0">${why}</p>
    <p style="margin:4px 0;font-size:15px">Usable capacity: <b>${cap} TB</b> of ${n*2} TB raw (${Math.round(cap/(n*2)*100)}%). Survives: ${{0:'no failures',1:'1 failure',10:'1 failure for sure (up to one per pair)',5:'1 failure',6:'any 2 failures'}[lvl]}.</p></div>`;
    $$('[data-d]',el).forEach(b=>b.onclick=()=>{const d=+b.dataset.d;failed.has(d)?failed.delete(d):failed.add(d);go()})};
  onSeg(el,'rl',v=>{lvl=v;failed.clear();$$('[data-seg=rl] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));go()});
  $('#rd',el).onchange=e=>{n=+e.target.value;failed.clear();go()};go();
};
LAB.alloc=el=>{
  let m='contig',k=2;const other=[2,3,4,5,20,21,22,27,28,30],chain=[9,16,1,10,25],cont=[9,10,11,12,13];
  el.innerHTML=`<h3>Try it: one file, four layouts</h3><p class="how">A 32-block disk holds <code>notes.txt</code> (5 blocks). Grey blocks belong to other files. Switch methods, then choose a block of the file to read and count the disk reads.</p>
  <div class="ctl">${seg('am',[['contig','Contiguous'],['linked','Linked'],['fat','FAT'],['index','Indexed']],m)}<label>Read file block<select id="ak">${[0,1,2,3,4].map(i=>`<option${i==k?' selected':''}>${i}</option>`).join('')}</select></label></div><div id="ao"></div>`;
  const go=()=>{const blocks=m=='contig'?cont:chain,read=[];
    if(m=='contig')read.push(blocks[k]);else if(m=='linked')read.push(...blocks.slice(0,k+1));else if(m=='fat')read.push(blocks[k]);else read.push(19,blocks[k]);
    const cell=b=>{const i=blocks.indexOf(b);let cls='',txt='';
      if(i>=0){cls='f';txt=`notes #${i}`+(m=='linked'?`<br>next → ${chain[i+1]??'end'}`:'')}else if(m=='index'&&b==19){cls='x';txt='index'}else if(other.includes(b)&&!blocks.includes(b))cls='o';
      return`<div class="blk ${cls}${read.includes(b)?' hl':''}"><b>${b}</b>${txt}</div>`};
    const dir={contig:'notes.txt → start 9, length 5',linked:'notes.txt → first block 9, last block 25',fat:'notes.txt → first block 9 (chain continues in the FAT)',index:'notes.txt → index block 19'}[m];
    const exp={contig:`Block ${k} is at start + ${k} = ${9+k}. One calculation, <b>1 disk read</b>.`,linked:`You must read blocks ${chain.slice(0,k+1).join(' → ')} to follow the pointers: <b>${k+1} disk read${k?'s':''}</b>.`,fat:`Walk the FAT (cached in RAM) ${k} step${k==1?'':'s'}: ${chain.slice(0,k+1).join(' → ')}, then read block ${chain[k]}: <b>1 disk read</b>.`,index:`Read index block 19, look up entry ${k} (= ${chain[k]}), then read it: <b>2 disk reads</b> (1 if the index is cached).`}[m];
    $('#ao',el).innerHTML=`<div class="grid">${Array.from({length:32},(_,b)=>cell(b)).join('')}</div>
    <div class="two" style="margin-top:12px"><div class="out"><b>Directory entry</b><p class="mono" style="margin:6px 0 0;font-size:14px">${dir}</p>${m=='index'?`<p class="mono" style="margin:6px 0 0;font-size:14px">block 19 = [${chain.join(', ')}]</p>`:''}${m=='fat'?`<p class="mono" style="margin:6px 0 0;font-size:14px">FAT: ${chain.map((b,i)=>`${b}→${chain[i+1]??'EOF'}`).join(' · ')}</p>`:''}</div><div class="out"><b>Reading block ${k}</b><p style="margin:6px 0 0">${exp}</p></div></div>`};
  onSeg(el,'am',v=>{m=v;$$('[data-seg=am] button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));go()});$('#ak',el).onchange=e=>{k=+e.target.value;go()};go();
};
LAB.inode=el=>{
  el.innerHTML=`<h3>Try it: how big can a file get?</h3><p class="how">Change the block and pointer sizes. Then type a byte offset to see which pointer reaches it.</p>
  <div class="ctl"><label>Block size<select id="ib">${[512,1024,2048,4096,8192].map(b=>`<option value="${b}"${b==4096?' selected':''}>${fmtB(b)}</option>`).join('')}</select></label><label>Pointer size<select id="ip"><option value="4" selected>4 bytes</option><option value="8">8 bytes</option></select></label><label>Byte offset in file<input type="number" id="io" value="100000" min="0" style="width:170px"></label></div><div class="out" id="iout"></div>`;
  const go=()=>{const B=+$('#ib',el).value,ps=+$('#ip',el).value,P=B/ps,lv=[['12 direct pointers',12*B,'12 × B'],['Single indirect',P*B,'P × B'],['Double indirect',P*P*B,'P² × B'],['Triple indirect',P*P*P*B,'P³ × B']],tot=lv.reduce((a,l)=>a+l[1],0);
    let n=Math.floor(Math.max(0,+$('#io',el).value||0)/B),where;
    if(n<12)where=`direct pointer ${n}. <b>1 read</b> (just the data block).`;
    else if((n-=12)<P)where=`the single-indirect block, entry ${n}. <b>2 reads</b>.`;
    else if((n-=P)<P*P)where=`double indirect: entry ${Math.floor(n/P)} of the first block, then entry ${n%P}. <b>3 reads</b>.`;
    else if((n-=P*P)<P*P*P)where=`triple indirect: three levels of pointer blocks. <b>4 reads</b>.`;else where='<span class="bad">beyond the maximum file size</span>.';
    $('#iout',el).innerHTML=`<p style="margin:0 0 8px">P = ${B} ÷ ${ps} = <b>${P}</b> pointers per block.</p><div class="rows">${lv.map(l=>`<div class="r"><span>${l[0]}</span><span class="bar"><i style="width:${Math.max(1.5,Math.log2(l[1])/Math.log2(tot)*100)}%"></i></span><span class="v">${fmtB(l[1])}</span></div>`).join('')}</div>
    <p style="margin:4px 0;font-size:13px;color:var(--mut)">Bars are on a log scale; each level is P times bigger than the last.</p>
    <div class="big">Max file ≈ ${fmtB(tot)}</div><p style="margin:8px 0 0">That byte is in file block ${Math.floor((+$('#io',el).value||0)/B)}, reached through ${where} (Counting from an inode already in memory.)</p>`};
  $$('input,select',el).forEach(i=>i.oninput=go);go();
};
LAB.links=el=>{
  let D,I,log;const reset=()=>{D=[{n:'notes.txt',h:42}];I={42:{c:1,d:'"Exam is Thursday"'}};log=[]};reset();
  const find=n=>D.find(e=>e.n==n);
  const cat=n=>{let e=find(n),hops=0;while(e&&e.s&&hops<5){e=find(e.s);hops++}return e&&e.h!=null&&I[e.h]?I[e.h].d:null};
  const cmds=[['ln notes.txt hard.txt',()=>find('notes.txt')&&!find('hard.txt'),()=>{const e=find('notes.txt');D.push({n:'hard.txt',h:e.h});I[e.h].c++}],
    ['ln -s notes.txt soft.txt',()=>!find('soft.txt'),()=>D.push({n:'soft.txt',s:'notes.txt'})],
    ['rm notes.txt',()=>find('notes.txt'),()=>{const e=find('notes.txt');D=D.filter(x=>x!==e);if(e.h!=null&&--I[e.h].c==0)delete I[e.h]}],
    ['echo "New file" > notes.txt',()=>!find('notes.txt'),()=>{D.push({n:'notes.txt',h:77});I[77]={c:1,d:'"New file"'}}]];
  el.innerHTML=`<h3>Try it: make links, then delete things</h3><p class="how">Run the commands in any order and watch the directory, the inodes and what <code>cat</code> prints for each name. Suggested order: hard link, soft link, rm, then echo.</p>
  <div class="ctl" id="lc"></div><div class="two"><div class="out"><b>Directory</b><table style="width:100%;margin-top:6px" id="ld"></table></div><div class="out"><b>Inodes</b><table style="width:100%;margin-top:6px" id="li"></table></div></div>
  <div class="out" style="margin-top:12px"><b>cat each name</b><div id="lo"></div></div>`;
  const go=()=>{$('#lc',el).innerHTML=cmds.map((c,i)=>`<button class="btn g mono" data-c="${i}" ${c[1]()?'':'disabled'}>$ ${c[0]}</button>`).join('')+'<button class="btn g" id="lr">Reset</button>';
    $$('[data-c]',el).forEach(b=>b.onclick=()=>{cmds[+b.dataset.c][2]();log.push(cmds[+b.dataset.c][0]);go()});$('#lr',el).onclick=()=>{reset();go()};
    $('#ld',el).innerHTML='<tr><th>Name</th><th>Points to</th></tr>'+(D.map(e=>`<tr><td class="mono">${e.n}</td><td>${e.h!=null?`inode ${e.h}`:`path "${e.s}" (symlink)`}</td></tr>`).join('')||'<tr><td colspan="2">empty</td></tr>');
    $('#li',el).innerHTML='<tr><th>Inode</th><th>Links</th><th>Data</th></tr>'+(Object.entries(I).map(([k,v])=>`<tr><td>${k}</td><td>${v.c}</td><td>${v.d}</td></tr>`).join('')||'<tr><td colspan="3">none (data freed)</td></tr>');
    $('#lo',el).innerHTML=D.map(e=>{const r=cat(e.n);return`<p class="mono" style="margin:6px 0;font-size:14px">$ cat ${e.n} → ${r?r:'<span class="bad">No such file or directory (dangling link)</span>'}</p>`}).join('')+(log.length?`<p style="margin:8px 0 0;font-size:14px;color:var(--mut)">History: ${log.join(' ; ')}</p>`:'')};
  go();
};
LAB.journal=el=>{
  let a=1,b=1;
  const NJ=['Mark block 57 used in the bitmap','Point the inode at block 57, update size','Write the data into block 57'];
  const NJr=['Nothing was written. Consistent.','<b class="bad">Space leak.</b> The bitmap says block 57 is used, but no file owns it. Only a full fsck scan finds it.','<b class="bad">Garbage in the file.</b> The inode points to block 57, but the data never arrived, so the file shows old leftover bytes.','All three writes landed. Consistent.'];
  const J=['Write all three updates into the journal','Write the commit record','Checkpoint: apply the updates in place','Free the journal entry'];
  const Jr=['Crash before anything: consistent.','Journal entry has no commit record. Recovery <b>discards</b> it. Disk looks exactly as before: <b class="ok">consistent</b>.','Transaction is committed. Recovery <b>replays</b> all three updates from the journal: <b class="ok">consistent</b>.','Committed, maybe partly applied. Recovery <b>replays</b> it (redoing a write is harmless): <b class="ok">consistent</b>.','All done: consistent.'];
  el.innerHTML=`<h3>Try it: pull the plug</h3><p class="how">Appending one block to a file takes three writes. Choose when the power fails, with and without a journal.</p><div class="two"><div class="out" id="j1"></div><div class="out" id="j2"></div></div>`;
  const go=()=>{$('#j1',el).innerHTML=`<b>No journal</b><ol class="steps" style="margin-top:8px">${NJ.map((s,i)=>`<li class="${i<a?'on':''}">${s}</li>`).join('')}</ol><label style="display:grid;gap:4px;margin:10px 0;font-size:13px;color:var(--mut)">Crash after step<select id="ja">${[0,1,2,3].map(i=>`<option${i==a?' selected':''}>${i}</option>`).join('')}</select></label><p style="margin:0">${NJr[a]}</p>`;
    $('#j2',el).innerHTML=`<b>With a journal</b><ol class="steps" style="margin-top:8px">${J.map((s,i)=>`<li class="${i<b?'on':''}">${s}</li>`).join('')}</ol><label style="display:grid;gap:4px;margin:10px 0;font-size:13px;color:var(--mut)">Crash after step<select id="jb">${[0,1,2,3,4].map(i=>`<option${i==b?' selected':''}>${i}</option>`).join('')}</select></label><p style="margin:0">${Jr[b]}</p>`;
    $('#ja',el).onchange=e=>{a=+e.target.value;go()};$('#jb',el).onchange=e=>{b=+e.target.value;go()}};
  go();
};

}
