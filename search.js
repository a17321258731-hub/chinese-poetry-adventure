// Index each poem separately to keep searches independent of the study records.
function fold(s){
 return s.toLowerCase().normalize('NFKD').replace(/u\u0308/g,'v').replace(/[^a-z0-9\u3400-\u9fff]/g,'')
}
function indexPoem(p,n){
 const lines=p.l.map(fold)
 const syll=p.p.map(s=>s.split(' ').filter(x=>x!=='-').map(fold))
 const title=fold(p.t),author=fold(p.a),body=lines.join('')
 const parts=[syll[0],syll[1],syll.slice(2).flat()]
 return {n,title,author,body,lines,py:parts.map(a=>a.join('')),initials:parts.map(a=>a.map(w=>w[0]).join('')),syll:syll.slice(2)}
}
function gapMatch(s,q){
 let pos=-1,start
 for(const c of q){
  pos=s.indexOf(c,pos+1)
  if(pos<0)return false
  if(start===undefined)start=pos
 }
 return pos-start+1<=q.length*3+2
}
// Accept one substituted, swapped or extra character. Missing letters use gapMatch.
function near(s,q){
 if(q.length<3)return false
 for(let i=0;i<q.length;i++){
  const a=q.slice(0,i),b=q.slice(i+1)
  if(s.includes(a+b))return true
  if(i+1<q.length&&s.includes(a+b[0]+q[i]+b.slice(1)))return true
  for(let j=0;j+q.length<=s.length;j++)
   if(s.startsWith(a,j)&&s.startsWith(b,j+i+1))return true
 }
 return false
}
function matchTerm(o,q){
 const {title,author,body}=o
 if(/^\d+$/.test(q))return Number(q)===o.n+1?1:0
 if(title===q)return 100
 if(author===q||author.slice(1)===q)return 99
 if(title.includes(q))return 95
 if(author.includes(q))return 94
 if(body.includes(q))return 90
 if((author+title).includes(q)||(title+author).includes(q)||(author+body).includes(q))return 86
 if(/^[a-z]{2,}$/.test(q)){
  for(const x of [q,q.replaceAll('v','u')]){
   if(o.py[0]===x||o.py[1].endsWith(x))return 98
   if(o.initials[0]===x||o.initials[1].endsWith(x))return 89
   if(o.py.some(w=>w.includes(x)||w.replaceAll('v','u').includes(x)))return 84
   if(x.length>=3&&o.initials[2].includes(x))return 78
  }
  return 0
 }
 if([title,author,body].some(s=>gapMatch(s,q)))return 72
 if(/[a-z]/.test(q))return 0
 if(near(title,q)||near(author,q))return 56
 if(near(body,q))return 45
 return 0
}
function searchPoems(index,query){
 const compact=fold(query)
 const terms=/^[a-z]{2,}$/.test(compact)?[compact]:query.trim().split(/\s+/).map(fold).filter(Boolean)
 const found=[]
 for(const o of index){
  const scores=terms.map(q=>matchTerm(o,q))
  if(scores.includes(0))continue
  let line=0,span=1
  for(const q of terms){
   let pos=o.body.indexOf(q)
   if(pos>=0){
    while(line<o.lines.length-1&&pos>=o.lines[line].length)pos-=o.lines[line++].length
    if(pos+q.length>o.lines[line].length)span=2
    break
   }
   let j=o.lines.findIndex((s,k)=>gapMatch(s,q)||o.syll[k].join('').includes(q)||o.syll[k].map(t=>t[0]).join('').includes(q))
   if(j<0)j=o.lines.findIndex(s=>near(s,q))
   if(j>=0){line=j;break}
  }
  found.push({n:o.n,line,span,score:scores.reduce((a,b)=>a+b,0),approx:scores.some(v=>v<70)})
 }
 if(/^[a-z]{2,}$/.test(compact)&&found.some(x=>x.score>=89))return found.filter(x=>x.score>=89).sort((a,b)=>b.score-a.score)
 return found.filter(x=>!x.approx||!found.some(y=>!y.approx)).sort((a,b)=>b.score-a.score||a.n-b.n)
}
