const slider=document.querySelector('#depth'),sheets=document.querySelectorAll('.stack img'),out=document.querySelector('output')
const names=['Traveler','Sky','Sun','Hills','Shore and trees','Lighthouse','Boat','Light']
let manual=false
function reveal(){
 const n=Number(slider.value)
 sheets.forEach((s,i)=>s.classList.toggle('off',i!==7&&i>=n-1))
 out.textContent=n+' / 8 · '+names[n-1]
 slider.setAttribute('aria-valuetext',names[n-1]+', '+n+' of 8')
}
slider.oninput=()=>{manual=true;reveal()}
function scrollLayers(){
 if(manual)return
 const r=document.querySelector('.stack').getBoundingClientRect()
 slider.value=1+Math.round(7*Math.min(1,Math.max(0,(innerHeight-r.top)/Math.min(innerHeight,r.height+80))))
 reveal()
}
reveal()
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 window.addEventListener('scroll',scrollLayers,{passive:true});scrollLayers()
}
const times=document.querySelector('#times'),bay=document.querySelector('#bay')
;['Rose dusk','Apricot evening','Blue hour','Winter light'].forEach((label,i)=>{
 const b=document.createElement('button')
 b.textContent=label;b.setAttribute('aria-pressed',!i)
 b.onclick=()=>{
  bay.src='bay'+i+'.svg';bay.alt='Coastal study — '+label
  Array.from(times.children).forEach(t=>t.setAttribute('aria-pressed',t===b))
 }
 times.append(b)
})
const range=document.querySelector('#compare')
range.oninput=()=>{
 document.querySelector('.compare').style.setProperty('--divide',range.value+'%')
 range.setAttribute('aria-valuetext',range.value+'% early illustration')
}
