function backupPanel(){
 $('home').insertAdjacentHTML('beforeend','<div class="panel"><h3>学习记录备份</h3><small>同一浏览器共用一份记录。备份含个人笔记，请私下保管。</small><div class="row"><button id="backup">导出记录</button><button id="restore">导入记录</button><input hidden type="file" id="backupFile" accept=".json"></div></div>')
 $('backup').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({format:key,state})],{type:'application/json'}))
  a.download='诗境行动-'+Date.now()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 $('restore').onclick=()=>$('backupFile').click()
 $('backupFile').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
   if(file.size>5000000)throw Error()
   const data=JSON.parse(await file.text()),s=data.state
   const valid=n=>Number.isInteger(n)&&n>=0&&n<db.length
   const obj=x=>x&&Object.getPrototypeOf(x)===Object.prototype
   const requireValid=x=>{if(!x)throw Error()}
   requireValid(data.format===key&&obj(s)&&valid(s.last)&&obj(s.r))
   if(s.plan)requireValid(Number.isInteger(s.plan.d)&&Array.isArray(s.plan.ids)&&s.plan.ids.every(valid))
   if(s.log){
    requireValid(obj(s.log))
    for(const [d,row] of Object.entries(s.log))requireValid(/^\d+$/.test(d)&&obj(row)&&Object.entries(row).every(([n,v])=>valid(+n)&&[0,1,2].includes(v)))
   }
   for(const [n,r] of Object.entries(s.r)){
    requireValid(valid(+n)&&String(+n)===n&&obj(r))
    for(const [k,v] of Object.entries(r)){
     if(k==='note')requireValid(typeof v==='string'&&v.length<=800)
     else if(k==='fix'){
      requireValid(obj(v))
      for(const [j,line] of Object.entries(v)){
       const a=line.split(' '),b=db[n].p[j].split(' ')
       requireValid(a.length===b.length&&a.every((x,h)=>b[h]==='-'?x==='-':/^\p{L}+$/u.test(x)))
      }
     }else if(['pass','medal','eligible','fav'].includes(k))requireValid(typeof v==='boolean')
     else requireValid(['initialDue','level','date','start','due','outcome'].includes(k)&&Number.isSafeInteger(v)&&v>=0&&(!['level','start'].includes(k)||v<=6))
    }
   }
   if(confirm('导入将覆盖此浏览器中的学习记录。请先导出现有记录。确定继续？')){
    localStorage.setItem(key,JSON.stringify(s))
    location.reload()
   }
  }catch{alert('导入失败，请检查备份文件和浏览器存储权限。')}
 }
}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  reg.addEventListener('updatefound',()=>{
   const worker=reg.installing
   worker?.addEventListener('statechange',()=>{
    if(worker.state==='installed'&&navigator.serviceWorker.controller)$('alert').textContent='新版已就绪，关闭所有本站窗口后重新打开即可更新。'
   })
  })
 }).catch(()=>{$('alert').textContent='离线缓存不可用，在线学习仍可继续。'})
}
