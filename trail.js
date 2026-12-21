'use strict'
;(()=>{
 const one=q=>document.querySelector(q)
 const page=document.body.dataset.page
 const footer=one('footer')
 const traveler=one('.traveler')
 if(page==='home'){
  const film=one('#discovery'),title=one('#worldTitle')
  let current=6
  const previous=one('#previous'),stack=[]
  const covers=galleryWorlds.map((world,i)=>{
   const b=document.createElement('button'),img=new Image()
   img.alt='';img.loading='lazy';img.decoding='async'
   img.src='press/covers/'+i+'.webp?v=2'
   b.append(img);b.onclick=()=>select(i)
   one('#filmstrip').append(b)
   return b
  })
  function label(){
   film.setAttribute('aria-label',title.textContent=Frame.t(galleryWorlds[current][1]))
   covers.forEach((b,i)=>{
    b.title=Frame.t(galleryWorlds[i][1])
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',i===current)
   })
   previous.disabled=!stack.length
  }
  function select(i,back=false){
   if(i===current)return
   if(!back)stack.push(current)
   current=i
   Frame.changeFilm(film,'press/loops/'+galleryWorlds[current][0]+'.mp4','press/covers/'+current+'.webp?v=2')
   label()
  }
  label()
  window.addEventListener('frame-lang',label)
  previous.onclick=()=>{if(stack.length)select(stack.pop(),true)}
  one('#random').onclick=()=>select((current+1+Math.floor(Math.random()*(galleryWorlds.length-1)))%galleryWorlds.length)
  const audio=one('audio'),listen=one('#listen')
  const music=()=>{listen.textContent=Frame.t(audio.paused?'Listen to the piano':'Pause music');listen.setAttribute('aria-pressed',!audio.paused)}
  listen.onclick=()=>audio.paused?audio.play().catch(music):audio.pause()
  audio.onplay=audio.onpause=music
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
  audio.ontimeupdate=audio.onloadedmetadata=()=>{
   one('.track time').textContent=clock(audio.currentTime)+' / '+clock(audio.duration||18)
   one('.track progress').value=audio.currentTime
  }
  music()
  window.addEventListener('frame-lang',music)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()})
  one('#watch').addEventListener('click',()=>audio.pause())
  const final=one('#beacon')
  traveler.onclick=()=>{
   final.currentTime=0;final.play().catch(()=>{})
   if(Frame.motion())traveler.animate([{transform:'translateX(0)'},{transform:'translateX(28px) rotate(5deg)'},{transform:'translateX(0)'}],{duration:1100})
  }
  const rail=one('.rail')
  function scrollCoast(){
   const offset=Frame.motion()?Math.max(-1,Math.min(1,rail.getBoundingClientRect().top/innerHeight)):0
   rail.style.setProperty('--coast',offset*12+'px')
  }
  addEventListener('scroll',scrollCoast,{passive:true})
  addEventListener('frame-motion',scrollCoast)
  scrollCoast()
 }
 if(page==='story'){
  const hero=one('.intro img'),secret=document.createElement('button')
  hero.before(secret);secret.append(hero);secret.setAttribute('aria-label',Frame.t('Watch the lighthouse'))
  secret.onclick=()=>{
   const film=one('.screen:last-child video')||[...document.querySelectorAll('video.film')].at(-1)
   film.scrollIntoView({block:'center',behavior:Frame.motion()?'smooth':'instant'})
   film.currentTime=0;film.play().catch(()=>{})
  }
 }
 if(!document.startViewTransition)return
 // Let the browser handle navigation, history, downloads and modified clicks.
 addEventListener('pagereveal',event=>{
  if(!event.viewTransition||!Frame.motion())return
  const grid=document.createElement('div')
  grid.className='pageTiles'
  for(let i=0;i<12;i++){
   const tile=document.createElement('i');grid.append(tile)
   tile.style.animationDelay=(i%4+Math.floor(i/4))*32+'ms'
  }
  footer.after(grid)
  setTimeout(()=>grid.remove(),750)
 })
})()
