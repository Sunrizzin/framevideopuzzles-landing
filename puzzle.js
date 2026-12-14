const board = document.querySelector('#board')
const video = document.querySelector('video')
const promptLine = document.querySelector('#prompt')
const motion = document.querySelector('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const poster = new Image()
let order = [0,4,2,6,1,5,3,7,8]
let selected = null
let solved = false
let moving = !reduced
let visible = false
const tiles = order.map((_, i) => {
  const tile = document.createElement('button')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 320
  tile.append(canvas)
  board.append(tile)
  tile.onclick = () => swap(i)
  return {tile, ctx:canvas.getContext('2d',{alpha:false})}
})
function render(){
  const source = video.readyState >= 2 ? video : poster
  const side = (source.videoWidth || source.naturalWidth) / 3
  if (!side) return
  tiles.forEach(({ctx},i) => {
    const n = order[i]
    ctx.drawImage(source,n%3*side,Math.floor(n/3)*side,side,side,0,0,320,320)
  })
}
function update(){
  solved = order.every((n,i)=>n===i)
  board.classList.toggle('done', solved)
  tiles.forEach(({tile},i) => {
    tile.setAttribute('aria-pressed',String(selected===i))
    tile.setAttribute('aria-label','Position '+(i+1)+', piece '+(order[i]+1))
    tile.disabled = solved
  })
  promptLine.textContent = solved ? 'Sunset complete!' : selected===null ? 'Tap two tiles to swap them' : 'Choose a second tile'
  render()
}
function swap(i){
  if (solved) return
  if (selected === null) selected = i
  else {
    const other = selected
    selected = null
    const a = tiles[i].tile.getBoundingClientRect()
    const b = tiles[other].tile.getBoundingClientRect()
    ;[order[i],order[other]] = [order[other],order[i]]
    if (!reduced && i!==other) {
      for (const [j,sign] of [[i,1],[other,-1]]) {
        const tile = tiles[j].tile
        tile.animate([{transform:'translate('+sign*(b.x-a.x)+'px,'+sign*(b.y-a.y)+'px)',zIndex:3},{transform:'none',zIndex:2}],{duration:360,easing:'cubic-bezier(.2,.8,.25,1)'})
      }
    }
  }
  update()
}
document.querySelector('#again').onclick = () => {
  do {
    for(let i=8;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[order[i],order[j]] = [order[j],order[i]]
    }
  } while(order.every((n,i)=>n===i))
  selected = null
  update()
}
function sync(){
  motion.textContent = moving ? 'Ⅱ' : '▶'
  motion.setAttribute('aria-label',moving?'Pause video':'Play video')
  if (visible && moving && !document.hidden) {
    video.play().catch(e=>{if(e.name!=='AbortError'){moving=false;sync()}})
  } else video.pause()
}
let handle
function tick(){
  if (video.paused) return
  render()
  handle = requestAnimationFrame(tick)
}
video.onplaying = () => {cancelAnimationFrame(handle);tick()}
motion.onclick = () => {moving=!moving;sync()}
poster.onload=render
poster.src=video.poster
video.onloadeddata=render
document.addEventListener('visibilitychange',sync)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(board)
update()
