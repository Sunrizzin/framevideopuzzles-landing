const viewer=document.querySelector('#viewer'),photo=viewer.querySelector('img'),video=viewer.querySelector('video')
const mode=document.querySelector('#mode'),worlds=Array.from(document.querySelectorAll('.gallery figure'))
let current=0,film=false,start
function show(i){
 current=(i+worlds.length)%worlds.length
 const f=worlds[current],downloads=f.querySelectorAll('a')
 photo.hidden=film;video.hidden=!film
 video.pause()
 photo.src=downloads[0].href
 photo.alt=f.querySelector('p').textContent
 video.poster=f.querySelector('img').src
 video.setAttribute('aria-label',photo.alt)
 if(film){
  video.src=downloads[1].href
  video.play().catch(()=>{})
 }
 mode.textContent=Frame.t(film?'View still':'Watch film')
 const take=viewer.querySelector('#take'),bundle=viewer.querySelector('#bundle')
 const asset=downloads[film?1:0]
 take.href=asset.href
 take.textContent=asset.textContent+' '+asset.getAttribute('aria-label').split(', ').at(-1).replace(/(\d)\s+(?=[KM]B)/gi,'$1\u00a0')
 bundle.href=downloads[0].href.replace('/art/','/worlds/').replace(/\.jpg$/,'.zip')
 viewer.querySelector('p').textContent=(current+1)+' / 12 · '+f.querySelector('h3').textContent
}
worlds.forEach((f,i)=>f.querySelector('button').onclick=()=>{film=false;viewer.showModal();show(i)})
mode.onclick=()=>{film=!film;show(current)}
viewer.querySelector('#dismiss').onclick=()=>viewer.close()
viewer.onclose=()=>{video.pause();video.removeAttribute('src');video.load()}
viewer.querySelector('#prev').onclick=()=>show(current-1)
viewer.querySelector('#forward').onclick=()=>show(current+1)
viewer.onkeydown=e=>{
 if(e.target!==video&&['ArrowLeft','ArrowRight'].includes(e.key))show(current+(e.key==='ArrowLeft'?-1:1))
}
viewer.ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null
viewer.ontouchend=e=>{
 const end=e.changedTouches[0]
 if(start&&Math.abs(start.clientX-end.clientX)>Math.max(52,Math.abs(start.clientY-end.clientY)*2))show(current+(end.clientX<start.clientX?1:-1))
 start=null
}
document.querySelectorAll('.copy').forEach(button=>button.onclick=async()=>{
 const p=button.previousElementSibling
 try{await navigator.clipboard.writeText(p.textContent);button.textContent=Frame.t('Copied')}
 catch{const range=document.createRange();range.selectNodeContents(p);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);button.textContent=Frame.t('Text selected. Use Copy.')}
 setTimeout(()=>button.textContent=Frame.t('Copy text'),2800)
})

const hover=document.createElement('video')
hover.muted=true;hover.playsInline=true;hover.loop=true;hover.className='previewFilm'
function endHover(){
 hover.pause();hover.remove();hover.removeAttribute('src');hover.load()
}
worlds.forEach(f=>{
 const button=f.querySelector('button')
 button.onpointerenter=e=>{
  if(e.pointerType!=='mouse'||!Frame.motion()||Frame.slow||viewer.open)return
  hover.src=f.querySelectorAll('a')[1].href
  button.append(hover);hover.play().catch(()=>hover.remove())
 }
 button.onpointerleave=endHover
 button.addEventListener('click',endHover)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)endHover()})
window.addEventListener('frame-motion',endHover)
window.addEventListener('scroll',()=>{
 if(!hover.isConnected)return
 const r=hover.getBoundingClientRect()
 if(r.bottom<0||r.top>innerHeight)endHover()
},{passive:true})
