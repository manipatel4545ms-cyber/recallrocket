
'use strict';
const AUTH_USERS='rr.users', AUTH_SESSION='rr.session';
let currentUser=null, storagePrefix='';
const $=s=>document.querySelector(s);
function readUsers(){try{return JSON.parse(localStorage.getItem(AUTH_USERS)||'[]')}catch{return []}}
function showAuth(mode){
  $('#auth').hidden=false;$('#app').hidden=true;
  const login=mode==='login';
  $('#loginForm').hidden=!login;$('#registerForm').hidden=login;
  $('#showLogin').classList.toggle('active',login);$('#showRegister').classList.toggle('active',!login);
  $('#authMessage').textContent='';
}
function enterApp(user){
  currentUser=user;storagePrefix='rr.user.'+user.email.toLowerCase()+'.';
  localStorage.setItem(AUTH_SESSION,user.email.toLowerCase());
  $('#auth').hidden=true;$('#app').hidden=false;
  $('#welcomeUser').textContent='Hi, '+user.name;
  initApp();
}
$('#showLogin').onclick=()=>showAuth('login');
$('#showRegister').onclick=()=>showAuth('register');
$('#loginForm').addEventListener('submit',e=>{
  e.preventDefault();
  const email=$('#loginEmail').value.trim().toLowerCase(), password=$('#loginPassword').value;
  const user=readUsers().find(u=>u.email===email && u.password===password);
  if(!user){$('#authMessage').textContent='Invalid email or password. Please try again.';return;}
  enterApp(user);
});
$('#registerForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#regName').value.trim(),email=$('#regEmail').value.trim().toLowerCase();
  const password=$('#regPassword').value,confirm=$('#regConfirm').value;
  if(password.length<6){$('#authMessage').textContent='Password must contain at least 6 characters.';return;}
  if(password!==confirm){$('#authMessage').textContent='Passwords do not match.';return;}
  const users=readUsers();
  if(users.some(u=>u.email===email)){$('#authMessage').textContent='An account with this email already exists. Please log in.';return;}
  const user={name,email,password};users.push(user);
  try{localStorage.setItem(AUTH_USERS,JSON.stringify(users));enterApp(user);}
  catch(err){$('#authMessage').textContent='Could not save your account in this browser. Check available storage.';}
});
$('#logout').onclick=()=>{localStorage.removeItem(AUTH_SESSION);currentUser=null;storagePrefix='';location.hash='#home';showAuth('login');};
function initApp(){
'use strict';
const today=()=>new Date().toISOString().slice(0,10);           // UTC YYYY-MM-DD
const addDays=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const SEED=`Algorithms|Time complexity of QuickSort?|O(n log n) average, O(n²) worst case
Algorithms|Time complexity of binary search?|O(log n) on a sorted array
Algorithms|Merge sort space complexity?|O(n) auxiliary space
Algorithms|What is dynamic programming?|Solving overlapping subproblems once and caching results
Algorithms|BFS vs DFS data structure?|BFS uses a queue, DFS uses a stack or recursion
Algorithms|Dijkstra's algorithm requires what?|Non-negative edge weights
Algorithms|What is a greedy algorithm?|Picks the locally best choice at each step
Algorithms|Two-pointer technique use?|Scan sorted arrays or pairs in O(n)
Algorithms|Master theorem solves what?|Recurrences like T(n)=aT(n/b)+f(n)
Algorithms|Amortized cost of dynamic array append?|O(1)
Data Structures|Hash table average lookup?|O(1), worst case O(n) with collisions
Data Structures|Stack ordering?|LIFO
Data Structures|Queue ordering?|FIFO
Data Structures|Heap insert complexity?|O(log n)
Data Structures|BST in-order traversal gives?|Sorted order
Data Structures|Balanced BST height?|O(log n)
Data Structures|Trie is best for?|Prefix search on strings
Data Structures|Linked list vs array access?|List O(n), array O(1) by index
Data Structures|Union-Find purpose?|Track disjoint sets with near O(1) operations
Data Structures|Graph adjacency list space?|O(V + E)
Systems|Process vs thread?|Processes have separate memory, threads share it
Systems|What is a deadlock?|Tasks wait on each other's resources forever
Systems|ACID stands for?|Atomicity, Consistency, Isolation, Durability
Systems|CAP theorem?|Choose two of consistency, availability, partition tolerance
Systems|TCP vs UDP?|TCP is reliable and ordered, UDP is fast and connectionless
Systems|What does an index do in a database?|Speeds reads at the cost of slower writes
Systems|REST idempotent methods?|GET, PUT, DELETE
Systems|What is a race condition?|Result depends on unsynchronised timing
Systems|Cache eviction policy LRU?|Evicts the least recently used entry
Systems|Big-O of sorting by comparison, lower bound?|Ω(n log n)`;

/* SM-2: grade 0-5. Below 3 restarts; EF floor 1.3 */
function sm2(c,g){
  let {ef,interval,reps}=c;
  if(g<3){reps=0;interval=1}
  else{reps++;interval=reps===1?1:reps===2?6:Math.round(interval*ef)}
  ef=Math.max(1.3,ef+0.1-(5-g)*(0.08+(5-g)*0.02));
  return {ef,interval,reps,next:addDays(today(),interval)};
}
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(storagePrefix+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(storagePrefix+k,JSON.stringify(v))}catch{}};
let cards=load('rr.cards',null)||SEED.split('\n').map((l,i)=>{const[d,q,a]=l.split('|');return{id:i,deck:d,q,a,ef:2.5,interval:0,reps:0,next:today(),known:false}});
let log=load('rr.log',{});   // {date:{n,good}}
let queue=[],cur=null;

const streak=()=>{let d=log[today()]?today():addDays(today(),-1),n=0;while(log[d]){n++;d=addDays(d,-1)}return n};
const dueCards=()=>cards.filter(c=>c.next<=today()&&(!$('#deckSel').value||c.deck===$('#deckSel').value));
const persist=()=>{save('rr.cards',cards);save('rr.log',log)};

function stats(){$('#streakN').textContent=streak();$('#dueN').textContent=cards.filter(c=>c.next<=today()).length}
function route(){const h=(location.hash||'#home').slice(1);
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id===h));
  if(h==='study')startSession();if(h==='gallery')gallery();if(h==='board')board();stats()}
function decks(){return[...new Set(cards.map(c=>c.deck))]}
function fillDecks(){const s=$('#deckSel'),v=s.value;s.innerHTML='<option value="">All decks</option>'+decks().map(d=>`<option>${d}</option>`).join('');s.value=v}

function startSession(){queue=dueCards();next()}
function next(){
  $('#card').classList.remove('flip');cur=queue.shift();
  document.querySelectorAll('#rate button').forEach(b=>b.disabled=true);
  $('#prog').textContent=`${queue.length+(cur?1:0)} due`;
  if(!cur){$('#qf').textContent='All caught up for today.';$('#af').textContent='';$('#msg').textContent=`Streak: ${streak()} day(s). Next cards are scheduled by SM-2.`;return}
  $('#qf').textContent=cur.q;$('#af').textContent=cur.a;$('#msg').textContent='';
}
function flip(){if(!cur)return;$('#card').classList.toggle('flip');
  if($('#card').classList.contains('flip'))document.querySelectorAll('#rate button').forEach(b=>b.disabled=false)}
function rate(g){
  if(!cur||!$('#card').classList.contains('flip'))return;
  const before=streak(),r=sm2(cur,g);Object.assign(cur,r);cur.known=r.reps>=3;
  const e=log[today()]||(log[today()]={n:0,good:0});e.n++;if(g>=3)e.good++;
  persist();$('#msg').textContent=`Next review in ${r.interval} day(s) · EF ${r.ef.toFixed(2)}`;
  if(streak()>before){const f=$('.flame');f.classList.remove('pop');void f.offsetWidth;f.classList.add('pop')}
  stats();setTimeout(next,700);
}
$('#rate').innerHTML=[0,1,2,3,4,5].map(i=>`<button data-g="${i}" disabled>${i}</button>`).join('');
$('#rate').onclick=e=>{if(e.target.dataset.g)rate(+e.target.dataset.g)};
$('#card').onclick=flip;
$('#shuffle').onclick=()=>{queue.sort(()=>Math.random()-.5);if(cur)queue.push(cur);next()};
$('#deckSel').onchange=startSession;
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea')||!$('#study').classList.contains('on'))return;
  if(e.code==='Space'){e.preventDefault();flip()}else if(/^[0-5]$/.test(e.key))rate(+e.key)});

function gallery(){$('#grid').innerHTML=decks().map(d=>{const c=cards.filter(x=>x.deck===d);
  return`<div class="tile"><h3>${d}</h3><small>${c.length} cards · ${c.filter(x=>x.next<=today()).length} due · <span class="known">${c.filter(x=>x.known).length} known</span></small></div>`}).join('')}

function board(){
  const days=Object.keys(log),n=days.reduce((s,d)=>s+log[d].n,0),good=days.reduce((s,d)=>s+log[d].good,0);
  const me={name:'You',n,s:streak(),ret:n?Math.round(good/n*100):0,me:1};
  const peers=[['Asha',212,9,88],['Ravi',160,14,81],['Meera',95,3,76],['Kiran',60,1,70]].map(([name,n,s,ret])=>({name,n,s,ret}));
  const pts=p=>p.n+p.s*10+p.ret;
  $('#lb').innerHTML=[me,...peers].sort((a,b)=>pts(b)-pts(a)).map((p,i)=>
   `<li class="${p.me?'me':''}"><span>#${i+1} ${p.name}</span><span>${p.n} reviewed · 🔥${p.s} · ${p.ret}% retained · ${pts(p)} pts</span></li>`).join('')}

const dlg=$('#dlg');
$('#newBtn').onclick=()=>dlg.showModal();
['fq','fa'].forEach(id=>$(('#'+id)).oninput=()=>{$('#pq').textContent=$('#fq').value||'Question preview';$('#pa').textContent=$('#fa').value||'Answer preview'});
$('#f').onsubmit=e=>{if(e.submitter.value!=='ok')return;
  cards.push({id:Date.now(),deck:$('#fd').value.trim(),q:$('#fq').value.trim(),a:$('#fa').value.trim(),ef:2.5,interval:0,reps:0,next:today(),known:false});
  persist();fillDecks();$('#f').reset();gallery();stats()};
$('#theme').onclick=()=>{const d=document.documentElement,t=d.dataset.theme==='dark'?'light':'dark';d.dataset.theme=t;save('rr.theme',t)};
document.documentElement.dataset.theme=load('rr.theme',matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
window.addEventListener('hashchange',route);fillDecks();route();

}

(function restoreSession(){
  const email=localStorage.getItem(AUTH_SESSION);
  const user=readUsers().find(u=>u.email===email);
  if(user) enterApp(user); else showAuth('login');
})();
