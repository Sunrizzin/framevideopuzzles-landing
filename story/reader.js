const slider=document.querySelector('#layers'),label=document.querySelector('#layerLabel')
const sheets=document.querySelectorAll('.layerbox img')
const names=['Sky','Sun','Hills','Shore','Lighthouse','Boat','Traveler','Light']
function reveal(){
 const n=Number(slider.value)
 sheets.forEach((s,i)=>s.classList.toggle('off',i>=n))
 label.textContent=n+' / 8 · '+names[n-1]
 slider.setAttribute('aria-valuetext',names[n-1]+', layer '+n+' of 8')
}
slider.oninput=reveal
reveal()
let manual=false
slider.addEventListener('pointerdown',()=>manual=true)
slider.addEventListener('keydown',()=>manual=true)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const container=document.querySelector('.layerbox')
 function unfold(){
 if(manual)return
 const top=container.getBoundingClientRect().top
 if(top>innerHeight)return
 slider.value=Math.max(1,Math.min(8,Math.round((1-top/innerHeight)*12)))
 reveal()
 }
 addEventListener('scroll',unfold,{passive:true});unfold()
}
let variation=0
document.querySelector('#change').onclick=()=>{
 variation=(variation+1)%4
 document.querySelector('#variant').src='bay'+variation+'.svg'
 document.querySelector('#variantName').textContent=['Rose dusk','Apricot evening','Blue hour','Winter light'][variation]
}
