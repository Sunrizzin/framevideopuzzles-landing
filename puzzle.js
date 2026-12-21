const $ = selector => document.querySelector(selector)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const board = $('#board')
const ending = $('#film')
const waiting = $('#waiting')
let film = waiting
const trailer = $('dialog')
const movie = $('dialog video')
const motion = $('#motion')
const peek = $('#peek')
const start = $('#start')
const poster = new Image()
const lit = new Image()
let order = [8,1,2,3,4,5,6,7,0]
let selected = null
let solved = false
let preview = false
let playing = !reduced
let visible = false
let started = false
let frame
const tiles = order.map((_, i) => {
  const tile = document.createElement('button')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 400
  tile.append(canvas)
  board.append(tile)
  tile.onclick = () => swap(i)
  let origin
  tile.onpointerdown = event => {
    origin = event.pointerId
    tile.setPointerCapture(origin)
  }
  tile.onpointerup = event => {
    if (origin !== event.pointerId || solved || preview) return
    const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('button')
    const j = tiles.findIndex(item => item.tile === target)
    if (j >= 0 && i !== j) {
      selected = i
      swap(j)
      tile.onclick = null
      setTimeout(() => tile.onclick = () => swap(i), 0)
    }
  }
  return {tile, ctx:canvas.getContext('2d',{alpha:false})}
})

function draw(){
  const source = solved && (film.error || (reduced && !playing)) && lit.naturalWidth ? lit :
    film.readyState >= 2 ? film : poster
  const side = (source.videoWidth || source.naturalWidth) / 3
  if (!side) return
  tiles.forEach(({ctx},i) => {
    const n = preview ? i : order[i]
    ctx.drawImage(source,n%3*side,Math.floor(n/3)*side,side,side,0,0,400,400)
  })
}
function update(){
  board.classList.toggle('done', solved || preview)
  board.classList.toggle('ready', !started)
  tiles.forEach(({tile},i) => {
    tile.setAttribute('aria-pressed',String(selected===i))
    tile.setAttribute('aria-label','Position '+(i+1)+', piece '+(preview?i+1:order[i]+1))
    tile.disabled = solved || preview
  })
  peek.hidden = !started || solved
  peek.setAttribute('aria-pressed',String(preview))
  peek.setAttribute('aria-label',preview?'Return to puzzle':'Show picture')
  $('#prompt').textContent = solved ? 'Puzzle complete!' : preview ? 'Tap the eye to return' :
    selected!==null ? 'Pick a second tile' : started ? 'Swap two tiles' : 'Light the lighthouse'
  start.querySelector('span').textContent = solved ? 'Play again' : started ? 'Keep playing' : 'Play a puzzle'
  draw()
}
function swap(i){
  if (solved || preview) return
  started = true
  if (selected === null) selected = i
  else {
    const other = selected
    selected = null
    const a = tiles[i].tile.getBoundingClientRect()
    const b = tiles[other].tile.getBoundingClientRect()
    ;[order[i],order[other]] = [order[other],order[i]]
    solved = order.every((n,j)=>n===j)
    if (!reduced && i!==other) {
      for (const [j,sign] of [[i,1],[other,-1]]) {
        tiles[j].tile.animate([{transform:'translate('+sign*(b.x-a.x)+'px,'+sign*(b.y-a.y)+'px)',zIndex:3},{transform:'none',zIndex:2}],{duration:480,easing:'cubic-bezier(.2,.8,.25,1)'})
      }
    }
    if (solved) {
      lit.src=new URL('lit.jpg',film.poster).href
      const t = Math.min(waiting.currentTime,6.8-waiting.currentTime)
      waiting.pause()
      film = ending
      if (ending.readyState>=1) ending.currentTime=Math.max(0,t)
      motion.hidden=reduced && !playing
      sync()
    }
  }
  update()
}
function shuffle(){
  motion.hidden=false
  do {
    for(let i=8;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[order[i],order[j]] = [order[j],order[i]]
    }
  } while(order.every((n,i)=>n===i))
  selected = null
  started = true
  solved = preview = false
  ending.pause()
  film = waiting
  update()
  sync()
}
$('#again').onclick = shuffle
start.onclick = () => {
  if(solved) shuffle()
  started=true
  preview=false
  update()
  $('#demo').scrollIntoView({block:'center'})
  tiles[0].tile.focus({preventScroll:true})
}
peek.onclick = () => {preview=!preview;selected=null;update()}
function icon(button,active,name){
  button.querySelector('use').setAttribute('href', active?'#pause':'#play')
  button.setAttribute('aria-label',(active?'Pause ':'Play ')+name)
}
function sync(){
  icon(motion,playing,'motion')
  if (visible && playing && !document.hidden && !trailer.open && !(solved && film.ended)) {
    film.play().catch(e=>{if(e.name!=='AbortError'){playing=false;sync();draw()}})
  } else film.pause()
}
function tick(){
  if (film.paused) return
  draw()
  frame=requestAnimationFrame(tick)
}
for (const clip of [waiting,ending]) {
  clip.onplaying = () => {cancelAnimationFrame(frame);tick()}
  clip.onloadeddata=clip.onseeked=draw
  clip.onerror=()=>{if(clip===film){motion.hidden=true;draw()}}
}
ending.onended = () => {if(solved){motion.hidden=true;draw()}}
motion.onclick = () => {playing=!playing;sync()}
poster.onload=lit.onload=draw
poster.src=film.poster
const scenes = [...document.querySelectorAll('.stories video')].map((video,i)=>{
  const button=video.nextElementSibling
  let inView=false, enabled=!reduced
  const name=i?'whale scene':'train scene'
  function refresh(){
    if(inView && enabled && !document.hidden && !trailer.open){
      if(!video.src) video.src=video.dataset.src
      video.play().catch(e=>{if(e.name!=='AbortError'){enabled=false;icon(button,false,name)}})
    }else video.pause()
    icon(button,enabled,name)
  }
  button.onclick=()=>{enabled=!enabled;refresh()}
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;refresh()}).observe(video)
  return refresh
})
function refreshAll(){sync();scenes.forEach(refresh=>refresh())}
$('#watch').onclick=()=>{
  trailer.showModal()
  refreshAll()
  movie.currentTime=0
  movie.play().catch(()=>{})
}
$('#close').onclick=()=>trailer.close()
trailer.onclick=e=>{if(e.target===trailer)trailer.close()}
trailer.onclose=()=>{movie.pause();refreshAll()}
document.addEventListener('visibilitychange',refreshAll)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(board)
update()

const stars=$('#stars')
new ResizeObserver(()=>{
  stars.width=stars.clientWidth*2
  stars.height=stars.clientHeight*2
  const c=stars.getContext('2d')
  let seed=927
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<stars.width*stars.height/18000;i++){
    const x=random()*stars.width,y=random()*stars.height
    c.fillStyle='rgba(255,230,195,'+(.12+random()*.51)+')'
    if(i%18===0){c.font='23px serif';c.fillText('✦',x,y)}
    else {c.beginPath();c.arc(x,y,.6+random()*1.8,0,7);c.fill()}
  }
}).observe(stars)
