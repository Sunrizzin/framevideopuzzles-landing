const slider=document.querySelector('#depth'),sheets=document.querySelectorAll('.stack img'),out=document.querySelector('output')
const names=['Traveler','Sky','Sun','Hills','Shore and trees','Lighthouse','Boat','Light']
let manual=false
function reveal(){
 const n=Number(slider.value)
 sheets.forEach((s,i)=>{
  s.style.setProperty('--rise',(3+i*1.6)+'%')
  s.classList.toggle('off',i!==7&&i>=n-1)
 })
 out.textContent=n+' / 8 · '+Frame.t(names[n-1])
 slider.setAttribute('aria-valuetext',Frame.t(names[n-1])+', '+n+' / 8')
}
slider.oninput=()=>{manual=true;reveal()}
function scrollLayers(){
 if(manual||!Frame.motion())return
 const r=document.querySelector('.stack').getBoundingClientRect()
 slider.value=1+Math.round(7*Math.min(1,Math.max(0,(innerHeight-r.top)/Math.min(innerHeight,r.height+80))))
 reveal()
}
reveal()
{
 window.addEventListener('scroll',scrollLayers,{passive:true});scrollLayers()
}
const times=document.querySelector('#times'),bay=document.querySelector('#bay')
const evenings=['Rose dusk','Apricot evening','Blue hour','Winter light']
evenings.forEach((label,i)=>{
 const b=document.createElement('button')
 b.textContent=label;b.setAttribute('aria-pressed',!i)
 b.onclick=()=>{
  if(Frame.motion()){
   const before=bay.cloneNode()
   before.removeAttribute('id');before.alt='';before.className='bayBefore'
   bay.after(before)
   before.animate([{opacity:1},{opacity:0}],{duration:600}).onfinish=()=>before.remove()
  }
  bay.src='bay'+i+'.svg';bay.alt=Frame.t(label)
  Array.from(times.children).forEach(t=>t.setAttribute('aria-pressed',t===b))
 }
 times.append(b)
})
const bayFrame=document.createElement('div');bayFrame.className='bayFrame';bay.before(bayFrame);bayFrame.append(bay)
const range=document.querySelector('#compare')
range.oninput=()=>{
 document.querySelector('.compare').style.setProperty('--divide',range.value+'%')
 range.setAttribute('aria-valuetext',Frame.t('Early illustration')+' '+range.value+'%')
}
const compare=document.querySelector('.compare')
function compareAt(value){
 range.value=value;range.oninput()
}
document.querySelector('#early').onclick=()=>compareAt(100)
document.querySelector('#late').onclick=()=>compareAt(0)
compare.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 compare.setPointerCapture(e.pointerId)
 range.focus({preventScroll:true})
 moveDivider(e)
}
function moveDivider(e){
 const r=compare.getBoundingClientRect()
 compareAt(Math.round((e.clientX-r.left)*100/r.width))
}
compare.onpointermove=e=>{if(compare.hasPointerCapture(e.pointerId))moveDivider(e)}

window.addEventListener('frame-lang',()=>{range.oninput();reveal();Array.from(times.children).forEach((el,i)=>{
 el.textContent=Frame.t(evenings[i])
 if(el.getAttribute('aria-pressed')==='true')bay.alt=el.textContent
})})
