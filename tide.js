const $=s=>document.querySelector(s),board=$('#board'),guide=$('#guide'),dialog=$('#trailer')
const scenes=[
 ['Ocean','Find the','whale.','a-whale-below',[3,4],'The whale is whole again. Watch it swim past the diver.',''],
 ['Lantern Lane','Light the','lane.','lantern-lane',[1,7],'The street is glowing. Can you spot the red scarf?','lane'],
 ['Orbit','Back in','orbit.','a-walk-in-orbit',[4,5],'The rings line up. Follow the little satellite.','orbit']
]
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const language=document.querySelector('#language')
const locale=new URLSearchParams(location.search).get('lang')
const lang=Object.hasOwn(dictionary,locale)?locale:'en'
for(const code of Object.keys(dictionary)){
 const name=new Intl.DisplayNames([code],{type:'language'}).of(code)
 language.add(new Option(name,code,false,code===lang))
}
language.onchange=()=>location.assign('?lang='+language.value+'#scenes')
const words=dictionary[lang]
for(const element of [guide,$('#next'),$('.stop'),$('.exit'),$('#motion'),$('#reset')]){
 element.lang=lang
 element.dir=['ar','he','ur'].includes(lang)?'rtl':'ltr'
}
$('#reset').setAttribute('aria-label',words.playAgain)
$('#next').textContent=words.next+' →'
$('.exit').textContent=words.backToPuzzle
let index,order,pick=-1,solved=false,preview=false,playing=!reduce,visible=false,frame,source
const movie=document.createElement('video');movie.muted=true;movie.loop=true;movie.playsInline=true;movie.hidden=true;document.body.append(movie)
const tiles=Array.from({length:9},(_,i)=>{
 const b=document.createElement('button')
 b.style.left=i%3*100/3+'%';b.style.top=Math.floor(i/3)*100/3+'%'
 b.innerHTML='<canvas width="360" height="360"></canvas>'
 b.onclick=()=>choose(i)
 board.append(b);return b
})
const tabs=scenes.map(([name],i)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>{if(index!==i)load(i)}
 $('#picker').append(b);return b
})
const finish=$('#finish'),big=finish.querySelector('video'),won=new Set()
let timer,drag,preload,token=0
function scenery(){
 const sky=$('#water')
 sky.innerHTML=[0,1,3].map(n=>'<img alt="" src="scenery/'+index+'-'+n+(n?'.png':'.jpg')+'">').join('')
}
if(!reduce)window.addEventListener('scroll',()=>{
 if(scrollY<=innerHeight+100)$('#water').style.setProperty('--shift',Math.min(scrollY,900)+'px')
},{passive:true})
function celebrate(){
 const r=board.getBoundingClientRect()
 finish.querySelector('p').textContent=won.size===3?'Continue through 100 worlds on iPhone and iPad.':scenes[index][5]
 $('.advance').textContent=won.size===3?'Explore Frame →':words.next+' →'
 big.poster=source.src
 big.src=movie.currentSrc||movie.src
 const time=movie.currentTime
 big.currentTime=time
 finish.showModal()
 sync()
 const size=Math.min(innerHeight,innerWidth)
 if(!reduce)big.animate([{transform:'translate('+(r.left+r.width/2-innerWidth/2)+'px,'+(r.top+r.height/2-innerHeight/2)+'px) scale('+r.width/size+')',borderRadius:'4%'},{transform:'none',borderRadius:0}],{duration:630,easing:'cubic-bezier(.22,.7,.25,1)'})
}
function advance(){
 const i=[1,2,3].map(n=>(index+n)%3).find(n=>!won.has(n))
 load(i??(index+1)%3)
 tiles[scenes[index][4][0]].focus({preventScroll:true})
}
$('.exit').onclick=()=>finish.close()
$('.advance').onclick=()=>{
 finish.close()
 if(won.size===3){$('#plus').scrollIntoView();$('#plus h2').tabIndex=-1;$('#plus h2').focus({preventScroll:true})}
 else advance()
}
finish.onclose=()=>{big.pause();if(solved&&big.readyState>=1)movie.currentTime=big.currentTime;sync()}
$('.stop').onclick=()=>{playing=!playing;sync()}
dialog.addEventListener('close',sync)
$('#watch').addEventListener('click',sync)
function warm(){
 if(navigator.connection?.saveData||!visible||document.hidden||reduce)return
 const incoming='press/loops/'+scenes[(index+1)%3][3]+'.mp4'
 if(preload?.getAttribute('src')===incoming)return
 preload=document.createElement('video');preload.preload='auto';preload.muted=true;preload.src=incoming
}
movie.oncanplay=()=>{clearTimeout(timer);timer=setTimeout(warm,1800)}
function paint(){
 const src=movie.readyState>=2?movie:source
 const w=(src.videoWidth||src.naturalWidth)/3
 if(!w)return
 tiles.forEach((b,i)=>{
 const n=preview?i:order[i]
 b.firstChild.getContext('2d').drawImage(src,n%3*w,Math.floor(n/3)*w,w,w,0,0,360,360)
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
 if(finish.open&&playing&&!document.hidden)big.play().catch(()=>{})
 else big.pause()
 if(!finish.open&&playing&&visible&&!document.hidden&&!dialog.open)movie.play().catch(e=>{if(e.name==='NotAllowedError'){playing=false;sync()}})
 else movie.pause()
}
function render(){
 board.classList.toggle('whole',solved||preview)
 $('#peek').setAttribute('aria-pressed',preview)
 $('#peek').hidden=solved;$('#next').hidden=!solved
 tiles.forEach((b,i)=>{
 const wrong=i!==order[i]
 b.className=preview?'':(wrong?'mark ':'')+(i===pick?'chosen':'')
 b.disabled=solved||preview
 b.setAttribute('aria-pressed',pick===i)
 b.setAttribute('aria-label','Tile '+(i+1)+(wrong?', misplaced':''))
 })
 guide.lang=solved?'en':lang
 guide.dir=solved?'ltr':$('#next').dir
 guide.textContent=solved?scenes[index][5]:preview?words.backToPuzzle:pick!==-1?words.welcomeOther:words.welcomeSwap
 paint()
}
function choose(i){
 const keyboard=tiles[i].matches(':focus-visible')
 if(solved||preview)return
 if(pick===i||pick===-1){pick=pick===i?-1:i;render();return}
 const j=pick;pick=-1
 ;[order[i],order[j]]=[order[j],order[i]]
 solved=order.every((n,k)=>k===n)
 render()
 if(!reduce)for(const [a,b] of [[i,j],[j,i]]){
 tiles[a].animate([{transform:'translate('+(b%3-a%3)*100+'%,'+(Math.floor(b/3)-Math.floor(a/3))*100+'%) scale(.97)',zIndex:3},{transform:'none',zIndex:3}],{duration:420,easing:'cubic-bezier(.2,.72,.26,1)'})
 }
 if(solved){won.add(index);const turn=token;setTimeout(()=>{if(turn===token&&solved&&!dialog.open&&!document.hidden)celebrate()},reduce?0:450)}
 if(solved&&keyboard)$('#next').focus({preventScroll:true})
}
function reset(){
 token++;if(drag)Object.assign(drag.b.style,{translate:'',zIndex:'',pointerEvents:''});drag=null
 tiles.forEach(t=>t.getAnimations().forEach(a=>a.cancel()))
 order=tiles.map((_,i)=>i)
 const [a,b]=scenes[index][4]
 ;[order[a],order[b]]=[b,a]
 solved=preview=false;pick=-1;render()
}
function load(i){
 clearTimeout(timer)
 const current=board.cloneNode(true)
 current.removeAttribute('id')
 if(index!=null&&!reduce){
  const r=board.getBoundingClientRect()
  current.className='curtain'; current.inert=true
  current.querySelectorAll('canvas').forEach((el,k)=>el.getContext('2d').drawImage(tiles[k].firstChild,0,0))
  Object.assign(current.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
  document.body.append(current)
  current.animate([{opacity:1},{opacity:0}],{duration:480}).onfinish=()=>current.remove()
 }

 index=i;scenery();const [,one,two,file,,,cls]=scenes[i]
 document.body.className=cls
 $('h1').innerHTML=one+' <span>'+two+'</span>'
 tabs.forEach((t,j)=>t.setAttribute('aria-current',i===j))
 source=new Image();source.onload=paint;source.src='press/covers/'+(i+2)+'.webp?v=2'
 movie.pause();movie.preload=visible?'auto':'none';movie.src='press/loops/'+file+'.mp4';movie.load()
 reset();sync()
 if(!reduce)board.animate([{opacity:.3,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:450,easing:'ease-out'})
}
$('#motion').onclick=()=>{playing=!playing;sync()}
$('#reset').onclick=reset
$('#peek').onclick=()=>{preview=!preview;render()}
$('#next').onclick=advance
document.addEventListener('visibilitychange',sync)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(board)
board.addEventListener('pointerdown',e=>{
 const button=e.target.closest('button')
 if(button&&!button.disabled&&e.isPrimary&&e.button===0){
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,b:button}
 button.setPointerCapture(e.pointerId)
 }
})
board.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<7)return
 drag.moved=true
 Object.assign(drag.b.style,{translate:dx+'px '+dy+'px',zIndex:5,pointerEvents:'none'})
}
let blockClick=false
board.addEventListener('click',e=>{if(blockClick&&e.detail){e.stopImmediatePropagation();blockClick=false}},true)
function drop(e){
 if(!drag||drag.id!==e.pointerId)return
 const {b,moved}=drag;drag=null
 if(!moved)return
 const j=tiles.indexOf(document.elementFromPoint(e.clientX,e.clientY)?.closest('button'))
 Object.assign(b.style,{translate:'',zIndex:'',pointerEvents:''})
 blockClick=true;setTimeout(()=>blockClick=false,50)
 if(e.type==='pointerup'&&j>=0&&tiles[j]!==b){pick=tiles.indexOf(b);choose(j)}
}
board.onpointerup=board.onpointercancel=drop
load(0)

const coast=$('.coast'),beacon=coast.querySelector('video')
function coastControl(){
 coast.setAttribute('aria-label',beacon.paused?'Play lighthouse scene':'Pause lighthouse scene')
 coast.querySelector('path').setAttribute('d',beacon.paused?'M7 4L20 12 7 20Z':'M9 5V19M15 5V19')
}
coast.onclick=()=>beacon.paused?beacon.play().catch(coastControl):beacon.pause()
beacon.onplay=beacon.onpause=coastControl
