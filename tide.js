const $=s=>document.querySelector(s),board=$('#board'),guide=$('#guide'),dialog=$('#trailer')
const scenes=[
 ['Ocean','Find the','whale.','a-whale-below',[3,4],'The whale is whole again. Watch it swim past the diver.',''],
 ['Lantern Lane','Light the','lane.','lantern-lane',[1,7],'The street is glowing. Can you spot the red scarf?','lane'],
 ['Orbit','Back in','orbit.','a-walk-in-orbit',[4,5],'The rings line up. Follow the little satellite.','orbit']
]
let reduce=!Frame.motion(),words=dictionary[Frame.lang]
const saved=Frame.get('game',{})
const layouts=[[[3,4]],[[1,2],[9,13]],[[2,16],[11,12],[18,23]]]
let turns=[],size,tiles=[],index,order,pick=-1,solved=false,preview=false,playing=!reduce&&!Frame.slow,visible=false,frame,source
let historyStack=[]
const clips=new Map()
function cue(id){
 if($('#sounds').getAttribute('aria-pressed')!=='true'||document.hidden)return
 if(!clips.has(id))clips.set(id,new Audio('media/cue-'+id+'.wav'))
 const audio=clips.get(id)
 audio.volume=id===6?.35:.5
 audio.currentTime=0
 audio.play().catch(()=>{})
}
function silence(){clips.forEach(a=>a.pause())}
$('#sounds').onclick=e=>{
 const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true'
 b.setAttribute('aria-pressed',on)
 if(on)cue(11);else silence()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
function neighbors(i,j,n=size){
 return i>=0&&j>=0&&Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))===1
}
function remember(){
 historyStack.push([order.slice(),turns.slice()])
 if(historyStack.length>100)historyStack.shift()
}
function undo(){
 if(!historyStack.length||preview||solved||drag)return
 ;[order,turns]=historyStack.pop()
 pick=-1;cue(11);persist();render()
}
$('#undo').onclick=undo
$('#stage').addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'){
  e.preventDefault();undo()
 }
})
function remix(world){
 const n=world+3,ids=Array.from({length:n*n},(_,i)=>i),angles=ids.map(()=>0)
 const moves=[],pool=ids.slice()
 const take=arr=>arr[Math.floor(Math.random()*arr.length)]
 for(let k=0;k<world+2;k++){
  const i=take(pool)
  pool.splice(pool.indexOf(i),1)
  if(world===2){
   angles[i]=1+Math.floor(Math.random()*3)
   moves.push([i,angles[i]])
  }else{
   const available=pool.filter(j=>world===0||neighbors(i,j,n))
   if(!available.length)continue
   const j=take(available)
   pool.splice(pool.indexOf(j),1)
   ;[ids[i],ids[j]]=[ids[j],ids[i]]
   moves.push([i,j])
  }
 }
 return {order:ids,turns:angles,moves}
}
function makeTiles(){
 size=index+3
 board.classList.toggle("turning",index===2)
 board.style.setProperty('--size',size)
 board.replaceChildren()
 tiles=Array.from({length:size*size},(_,i)=>{
 const b=document.createElement('button')
 b.style.left=i%size*100/size+'%';b.style.top=Math.floor(i/size)*100/size+'%'
 const c=document.createElement('canvas')
 c.width=c.height=1080/size;b.append(c)
 b.onclick=()=>choose(i)
 board.append(b);return b
 })
}
const title=()=>{
 const [,a,b]=scenes[index]
 const h=$('h1')
 if(Frame.lang==='en'||Frame.lang.startsWith('en-'))h.innerHTML=a+' <span>'+b+'</span>'
 else h.textContent=Frame.t(a+' '+b)
}
function labels(){
 words=dictionary[Frame.lang]
 for(const [id,title] of [['undo',words.undo],['sounds',words.tileSound]]){
  const b=$('#'+id);b.title=title;b.setAttribute('aria-label',title)
 }
 $('#next').textContent=(won.size===3?Frame.t('Explore Frame'):words.next)+' →'
 $('.exit').textContent=words.backToPuzzle
 tabs.forEach((b,i)=>{b.lastChild.textContent=Frame.t(scenes[i][0]);b.classList.toggle('won',won.has(i))
 b.setAttribute('aria-label',b.lastChild.textContent+(won.has(i)?' · '+words.solved:''))})
 title()
}
const movie=document.createElement('video');movie.muted=true;movie.loop=true;movie.playsInline=true;movie.hidden=true;document.body.append(movie)
const tabs=scenes.map(([name],i)=>{
 const b=document.createElement('button');const thumb=document.createElement('canvas'),caption=document.createElement('span')
 thumb.width=thumb.height=144
 const still=new Image()
 still.onload=()=>{b.still=still;if(i!==index||movie.readyState<2)thumb.getContext('2d').drawImage(still,0,0,144,144)}
 still.src='press/covers/'+(i+2)+'.webp?v=2'
 b.append(thumb,caption);b.onclick=()=>{if(index!==i)load(i)}
 $('#picker').append(b);return b
})
const finish=$('#finish'),big=finish.querySelector('video'),won=new Set(saved.won||[])
let timer,drag,preload,token=0
function scenery(){
 const sky=$('#water')
 const prev=[...sky.children]
 const layer=document.createElement('div')
 layer.innerHTML=[0,3].map(n=>'<img alt="" src="scenery/'+index+'-'+n+(n?'.png':'.jpg')+'">').join('')
 sky.append(layer)
 Promise.all([...layer.children].map(im=>im.decode().catch(()=>{}))).then(()=>{
  if(!layer.isConnected)return
  if(reduce){layer.style.opacity=1;prev.forEach(el=>el.remove());return}
  layer.style.opacity=1;layer.animate([{opacity:0},{opacity:1}],{duration:500}).onfinish=()=>prev.forEach(el=>el.remove())
 })
}
window.addEventListener('scroll',()=>{
 $('#water').style.setProperty('--shift',(reduce?0:Math.min(scrollY,innerHeight)*90/innerHeight)+'px')
},{passive:true})
const shot=$('.shot'),still=shot.querySelector('canvas'),endBar=$('.ending')
let revealTimer
function revealEnd(){
 clearTimeout(revealTimer)
 endBar.classList.remove('waiting')
}
function celebrate(keyboard){
 const r=board.getBoundingClientRect()
 const all=won.size===3
 finish.querySelector('p').textContent=Frame.t(scenes[index][5])
 $('.advance').textContent=all?Frame.t('Explore Frame')+' →':words.next+' →'
 $('.again').textContent=words.reshuffle
 resumeGame=playing
 const autoplay=playing&&!reduce&&!Frame.slow
 const g=still.getContext('2d')
 g.clearRect(0,0,1080,1080)
 tiles.forEach((b,k)=>g.drawImage(b.firstChild,k%size*1080/size,Math.floor(k/size)*1080/size))
 shot.classList.remove('running')
 shot.style.transformOrigin=['40% 40%','50% 62%','43% 26%'][index]
 $('.stop').hidden=false
 big.src='media/finale-'+index+'.mp4'
 big.preload=autoplay?'auto':'none'
 playing=autoplay
 finish.showModal()
 $('.advance').focus({preventScroll:true})
 if(autoplay&&!keyboard){
  endBar.classList.add('waiting')
  revealTimer=setTimeout(revealEnd,2100)
 }
 sync()
 const side=Math.min(innerHeight,innerWidth)
 if(!reduce)shot.animate([{transform:'translate('+(r.left+r.width/2-innerWidth/2)+'px,'+(r.top+r.height/2-innerHeight/2)+'px) scale('+r.width/side+')',borderRadius:'4%'},{transform:'none',borderRadius:0}],{duration:570,easing:'cubic-bezier(.22,.7,.25,1)'})
}
big.onplaying=()=>{
 if(!finish.open)return
 const show=()=>{
  if(!finish.open||big.paused)return
  shot.classList.add('running')
  if(endBar.classList.contains('waiting')){
   clearTimeout(revealTimer);revealTimer=setTimeout(revealEnd,2080)
  }
 }
 if(big.requestVideoFrameCallback)big.requestVideoFrameCallback(show)
 else requestAnimationFrame(show)
}
big.onended=()=>{playing=false;revealEnd();sync()}
big.onerror=()=>{
 if(!finish.open)return
 shot.classList.remove('running')
 playing=false;revealEnd();sync()
 $('.stop').hidden=true
}
finish.onkeydown=finish.onpointerdown=revealEnd
finish.onpointermove=e=>{if(e.movementX||e.movementY)revealEnd()}
function flyOut(){
 if(reduce)return
 const r=board.getBoundingClientRect()
 const panel=document.createElement('div')
 panel.className='curtain';panel.inert=true
 if(finish.open){
  const from=shot.getBoundingClientRect()
  panel.animate([{transform:'translate('+(from.x+from.width/2-r.x-r.width/2)+'px,'+(from.y+from.height/2-r.y-r.height/2)+'px) scale('+from.width/r.width+')'},{transform:'none'}],{duration:320,easing:'ease-out'})
 }
 Object.assign(panel.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',overflow:'visible'})
 const img=finish.open&&big.readyState>=2?big:movie.readyState>=2?movie:source
 const zoom=img===big?(new DOMMatrix(getComputedStyle(big).transform)).a:1
 const crop=540*(1-1/zoom)
 const [ox,oy]=getComputedStyle(big).transformOrigin.split(' ').map(parseFloat)
 const sidePx=big.clientWidth||1
 if(!img.videoWidth&&!img.naturalWidth)return
 const side=1080/size
 const animations=[]
 for(let k=0;k<size*size;k++){
  const c=document.createElement('canvas'),x=k%size,y=Math.floor(k/size)
  c.width=c.height=side
  c.getContext('2d').drawImage(img,2*crop*ox/sidePx+x*side/zoom,2*crop*oy/sidePx+y*side/zoom,side/zoom,side/zoom,0,0,side,side)
  Object.assign(c.style,{position:'absolute',width:100/size+'%',height:100/size+'%',left:x*100/size+'%',top:y*100/size+'%'})
  panel.append(c)
  animations.push(c.animate([{transform:'none',opacity:1},{transform:'translate('+((1-x)*15)+'%,-28%) scale(.91)',opacity:1,offset:.3},{transform:'translate('+((size/2-x)*60)+'%,-135%) rotate('+(k%2?13:-12)+'deg) scale(.24)',opacity:0}],{delay:55*(x+y)+k%3*24,duration:540,easing:'ease-in',fill:'both'}).finished)
 }
 document.body.append(panel)
 Promise.allSettled(animations).then(()=>panel.remove())
 const interrupt=()=>panel.remove()
 board.addEventListener('pointerdown',interrupt,{once:true})
 Promise.allSettled(animations).then(()=>board.removeEventListener('pointerdown',interrupt))
}
function advance(){
 const i=[1,2,3].map(n=>(index+n)%3).find(n=>!won.has(n))
 if(i==null){
  finish.close()
  const heading=$('#discover h2')
  heading.tabIndex=-1;heading.focus({preventScroll:true})
  $('#discover').scrollIntoView()
  return
 }
 flyOut()
 finish.close()
 load(i,true)
 tiles[layouts[index][0][0]].focus({preventScroll:true})
}
$('.exit').onclick=()=>finish.close()
$('.advance').onclick=advance
$('.again').onclick=()=>{finish.close();reset('shuffle');tiles[0].focus({preventScroll:true})}
finish.onclose=()=>{
 revealEnd();big.pause();big.removeAttribute('src');big.load()
 shot.classList.remove('running')
 playing=resumeGame
 sync()
}
$('.stop').onclick=()=>{playing=!playing;if(big.ended)big.currentTime=0;sync()}
let resumeGame=false
dialog.addEventListener('close',sync)
$('#watch').addEventListener('click',sync)
function warm(){
 if(Frame.slow||!playing||!visible||document.hidden||reduce)return
 const incoming='press/covers/'+((index+1)%3+2)+'.webp?v=2'
 if(preload?.getAttribute('src')===incoming)return
 preload=new Image();preload.src=incoming
}
movie.oncanplay=()=>{clearTimeout(timer);timer=setTimeout(warm,1800)}
function paint(){
 const src=movie.readyState>=2?movie:source
 if(src.videoWidth||src.naturalWidth)tabs[index].firstChild.getContext('2d').drawImage(src,0,0,144,144)
 const w=(src.videoWidth||src.naturalWidth)/size
 if(!w)return
 tiles.forEach((b,i)=>{
 const n=preview?i:order[i]
 const c=b.firstChild,g=c.getContext('2d')
 g.save()
 g.translate(c.width/2,c.height/2)
 g.rotate((preview?0:turns[i])*Math.PI/2)
 g.drawImage(src,n%size*w,Math.floor(n/size)*w,w,w,-c.width/2,-c.height/2,c.width,c.height)
 g.restore()
 })
}
function loop(){
 if(movie.paused)return
 paint()
 frame=movie.requestVideoFrameCallback?.(loop)??requestAnimationFrame(loop)
}
movie.onplaying=()=>{
 if(movie.cancelVideoFrameCallback)movie.cancelVideoFrameCallback(frame)
 else cancelAnimationFrame(frame)
 loop()
}
movie.onloadeddata=paint
function sync(){
 const btn=$('#motion')
 btn.setAttribute('aria-label',playing?words.pause:words.resume)
 btn.title=btn.getAttribute('aria-label')
 btn.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M9 5V19M15 5V19':'M7 4L20 12 7 20Z')+'"/></svg>'
 $('.stop').textContent=playing?words.pause:words.resume
 if(finish.open&&playing&&!document.hidden)big.play().catch(e=>{if(finish.open&&e.name!=='AbortError'){playing=false;revealEnd();sync()}})
 else big.pause()
 if(!finish.open&&playing&&visible&&!document.hidden&&!dialog.open)movie.play().catch(e=>{if(e.name==='NotAllowedError'){playing=false;sync()}})
 else movie.pause()
}
function render(){
 $('#undo').disabled=!historyStack.length||solved||preview
 $('#undo').hidden=solved
 const resetTitle=solved?words.reshuffle:words.playAgain
 $('#reset').title=resetTitle;$('#reset').setAttribute('aria-label',resetTitle)
 $('#reset path').setAttribute('d',solved?'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c6 0 6-12 12-12h3m-3-3 3 3-3 3':'M4 10A8.5 8.5 0 1 1 5 17M4 4V10H10')
 board.classList.toggle('whole',(solved&&!board.classList.contains('joining'))||preview)
 $('#peek').setAttribute('aria-pressed',preview)
 const peek=$('#peek')
 peek.title=preview?words.backToPuzzle:Frame.t('Preview the picture')
 peek.setAttribute('aria-label',peek.title)
 peek.querySelector('svg').innerHTML=preview?'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>':'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.2"/>'
 $('#peek').hidden=solved;$('#next').hidden=!solved
 tiles.forEach((b,i)=>{
 const wrong=i!==order[i]||turns[i]!==0
 b.className=preview||solved?'':(wrong?'mark ':'')+(i===pick?'chosen':'')
 b.classList.toggle('neighbor',!preview&&index===1&&neighbors(i,pick))
 b.disabled=solved||preview
 b.setAttribute('aria-pressed',pick===i)
 b.setAttribute('aria-label',(i+1)+(wrong?' • '+(index===2?words.turnHelp:words.swapToSolve):' ✓'))
 })
 const count=order.filter((n,i)=>n!==i||turns[i]).length
 guide.textContent=solved?Frame.t(scenes[index][5]):preview?'':index===2?words.turnHelp:index===1?words.nearHelp:pick!==-1&&count===2?words.welcomeOther:count===2?words.welcomeSwap:words.swapToSolve
 $('#progress').textContent=won.size+' / 3'
 paint()
}
function persist(){
 saved[index]={order,turns,historyStack}
 saved.current=index;saved.won=[...won]
 Frame.save('game',saved)
}
function choose(i,origin){
 if(solved||preview)return
 board.classList.remove('hint')
 const keyboard=tiles[i].matches(':focus-visible')&&document.activeElement===tiles[i]
 if(index===2){
  remember()
  turns[i]=(turns[i]+1)%4
  if(!reduce)tiles[i].animate([{rotate:'-90deg'},{rotate:'0deg'}],{duration:300,easing:'ease-out'})
 }else{
  if(pick===i||pick===-1){pick=pick===i?-1:i;cue(11);render();return}
  const j=pick;pick=-1
  const dx=j%size-i%size,dy=Math.floor(j/size)-Math.floor(i/size)
  if(index===1&&Math.abs(dx)+Math.abs(dy)!==1){
   pick=j;render()
   guide.textContent='';requestAnimationFrame(()=>{if(index===1&&pick===j)guide.textContent=words.nearHelp})
   if(!reduce)board.querySelectorAll('.neighbor').forEach(b=>b.animate([{opacity:1},{opacity:.64},{opacity:1}],{duration:280}))
   return
  }
  remember()
  ;[order[i],order[j]]=[order[j],order[i]]
  if(!reduce)for(const [a,sign] of [[i,1],[j,-1]]){
   const unit=board.offsetWidth/size
   const x=sign*dx*unit+(a===i&&origin?origin.x:0),y=sign*dy*unit+(a===i&&origin?origin.y:0)
   tiles[a].animate([{transform:'translate('+x+'px,'+y+'px) scale(.97)',zIndex:3},{transform:'none',zIndex:3}],{duration:390,easing:'cubic-bezier(.22,.75,.23,1.08)'})
  }
 }
 solved=order.every((n,k)=>k===n&&!turns[k])
 if(solved){
  const turn=token
  won.add(index);labels()
  if(!reduce){
   board.classList.add('joining')
   setTimeout(()=>{if(turn!==token)return;board.classList.remove('joining');if(solved)board.classList.add('whole')},375)
  }
  setTimeout(()=>{if(turn===token&&solved&&!dialog.open&&!document.hidden)celebrate(keyboard)},reduce?0:735)
 }
 cue(solved?6:10)
 persist();render()
 if(solved&&keyboard)$('#next').focus({preventScroll:true})
}
function reset(restore=false){
 board.classList.remove('joining');cancelContact();token++
 tiles.forEach(t=>t.getAnimations().forEach(a=>a.cancel()))
 order=tiles.map((_,i)=>i)
 turns=order.map(()=>0)
 historyStack=[]
 if(restore==='shuffle'){
  const mix=remix(index);order=mix.order;turns=mix.turns
 }else if(restore===true&&saved[index]?.order?.length===tiles.length){
  historyStack=saved[index].historyStack||[];order=saved[index].order;turns=saved[index].turns
 }else if(index===2){
  turns[7]=3;turns[12]=2;turns[18]=3
 }else for(const [a,b] of layouts[index])[order[a],order[b]]=[b,a]
 solved=order.every((n,k)=>n===k&&!turns[k])
 preview=false;pick=-1;board.classList.toggle('hint',!solved&&!reduce)
 persist();render()
}
function load(i,fromWin=false){
 silence();cancelContact();clearTimeout(timer)
 const current=board.cloneNode(true)
 current.removeAttribute('id')
 if(index!=null&&!reduce&&!fromWin){
  const r=board.getBoundingClientRect()
  current.className='curtain'; current.inert=true
  current.querySelectorAll('canvas').forEach((el,k)=>el.getContext('2d').drawImage(tiles[k].firstChild,0,0))
  Object.assign(current.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
  document.body.append(current)
  current.animate([{opacity:1},{opacity:0}],{duration:480}).onfinish=()=>current.remove()
 }

 if(index!=null&&tabs[index].still)tabs[index].firstChild.getContext('2d').drawImage(tabs[index].still,0,0,144,144)
 index=i;makeTiles();scenery();const [,one,two,file,,,cls]=scenes[i]
 document.body.className=cls
 labels()
 tabs.forEach((t,j)=>t.setAttribute('aria-current',i===j))
 source=new Image();source.onload=paint;source.src='press/covers/'+(i+2)+'.webp?v=2'
 movie.pause();movie.preload=visible&&playing?'auto':'none';movie.src='press/loops/'+file+'.mp4';movie.load()
 reset(true);sync()
 if(!reduce&&!fromWin)board.animate([{opacity:.3,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'})
}
$('#motion').onclick=()=>{playing=!playing;sync()}
$('#reset').onclick=()=>{silence();reset(solved?'shuffle':false)}
$('#peek').onclick=()=>{preview=!preview;render()}
$('#next').onclick=advance
window.addEventListener('blur',cancelContact)
window.addEventListener('resize',cancelContact)
document.addEventListener('visibilitychange',sync)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(board)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&preview&&!document.querySelector('dialog[open]')){
  preview=false;render();$('#peek').focus({preventScroll:true})
 }
})
// Allow a normal swipe to scroll. Claim only a deliberate long press.
let contact
function cancelContact(){
 clearTimeout(contact?.timer);contact=null
 if(drag)drop({pointerId:drag.id,type:'pointercancel'})
}
board.addEventListener('touchstart',e=>{
 cancelContact()
 const b=e.target.closest('button')
 if(index===2||!b||b.disabled||e.touches.length!==1)return
 const {clientX:x,clientY:y}=e.touches[0]
 contact={x,y,timer:setTimeout(()=>{
  drag={id:'finger',x,y,b}
  b.classList.add('held')
 },240)}
},{passive:true})
board.addEventListener('touchmove',e=>{
 if(!contact)return
 const {clientX,clientY}=e.touches[0]
 if(!drag||drag.id!=='finger'){
  if(Math.hypot(clientX-contact.x,clientY-contact.y)>6)cancelContact()
  return
 }
 if(!e.cancelable)return cancelContact()
 e.preventDefault()
 board.onpointermove({pointerId:'finger',clientX,clientY})
},{passive:false})
board.addEventListener('touchend',e=>{
 if(drag?.id==='finger'){
  const {clientX,clientY}=e.changedTouches[0]
  if(drag.moved&&e.cancelable)e.preventDefault()
  drop({pointerId:'finger',type:'pointerup',clientX,clientY})
 }
 cancelContact()
},{passive:false})
board.addEventListener('touchcancel',cancelContact)
board.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||drag)return
 const button=e.target.closest('button')
 if(index!==2&&button&&!button.disabled&&e.isPrimary&&e.button===0){
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,b:button}
 button.setPointerCapture(e.pointerId)
 }
})
board.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<7)return
 if(!drag.moved){
  pick=tiles.indexOf(drag.b);render()
  drag.b.classList.add('lift');cue(11)
 }
 drag.moved=true
 Object.assign(drag.b.style,{translate:dx+'px '+dy+'px',zIndex:5,pointerEvents:'none'})
 const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')
 const j=tiles.indexOf(target)
 board.querySelector('.target')?.classList.remove('target')
 if(j>=0&&j!==pick&&(index===0||neighbors(j,pick)))target.classList.add('target')
}
let blockClick=false
board.addEventListener('click',e=>{if(blockClick&&e.detail){e.stopImmediatePropagation();blockClick=false}},true)
function drop(e){
 if(!drag||drag.id!==e.pointerId)return
 const {b,moved,x:dragX,y:dragY}=drag;drag=null
 b.classList.remove('held','lift')
 board.querySelector('.target')?.classList.remove('target')
 if(!moved)return
 const j=e.type!=='pointerup'?-1:tiles.indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('button'))
 Object.assign(b.style,{translate:'',zIndex:'',pointerEvents:''})
 blockClick=true;setTimeout(()=>blockClick=false,50)
 if(e.type==='pointerup'&&j>=0&&tiles[j]!==b){pick=tiles.indexOf(b);choose(j,{x:e.clientX-dragX,y:e.clientY-dragY})}
 else{pick=-1;render()}
}
board.onpointerup=board.onpointercancel=drop

board.addEventListener('keydown',e=>{
 const i=tiles.indexOf(e.target)
 if(i<0)return
 if(e.key==='Escape'){pick=-1;render();return}
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-size,ArrowDown:size}[e.key]
 if(!delta)return
 e.preventDefault()
 if(Math.abs(delta)===1&&Math.floor((i+delta)/size)!==Math.floor(i/size))return
 tiles[i+delta]?.focus()
})
window.addEventListener('frame-lang',()=>{labels();render();sync()})
window.addEventListener('frame-motion',()=>{reduce=!Frame.motion();playing=!reduce;resumeGame=playing;if(reduce)revealEnd();sync()})
load(scenes[saved.current]?saved.current:0)
if(!reduce&&!Frame.get('introduced',false)){
 Frame.save('introduced',true)
 const entrances=tiles.map((b,i)=>b.animate([{opacity:.35,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:285,delay:(i%size+Math.floor(i/size))*24,fill:'backwards',easing:'ease-out'}))
 const stop=()=>entrances.forEach(a=>a.cancel())
 board.addEventListener('pointerdown',stop,{once:true})
 board.addEventListener('keydown',stop,{once:true})
}
