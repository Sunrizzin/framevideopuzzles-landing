'use strict'
;(()=>{
 const one=q=>document.querySelector(q)
 const page=document.body.dataset.page
 const footer=one('footer')
 const traveler=one('.traveler')
 if(page==='home'){
  const film=one('#discovery'),title=one('#worldTitle')
  let current=6
  const label=()=>film.setAttribute('aria-label',title.textContent=Frame.t(galleryWorlds[current][1]))
  label()
  window.addEventListener('frame-lang',label)
  one('#random').onclick=()=>{
   current=(current+1+Math.floor(Math.random()*(galleryWorlds.length-1)))%galleryWorlds.length
   Frame.changeFilm(film,'press/loops/'+galleryWorlds[current][0]+'.mp4','press/covers/'+current+'.webp?v=2')
   label()
  }
  const audio=one('audio'),listen=one('#listen')
  const music=()=>{listen.textContent=Frame.t(audio.paused?'Listen to the piano':'Pause music');listen.setAttribute('aria-pressed',!audio.paused)}
  listen.onclick=()=>audio.paused?audio.play().catch(music):audio.pause()
  audio.onplay=audio.onpause=music
  window.addEventListener('frame-lang',music)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()})
  one('#watch').addEventListener('click',()=>audio.pause())
  const final=one('#beacon')
  traveler.onclick=()=>{
   final.currentTime=0;final.play().catch(()=>{})
   if(Frame.motion())traveler.animate([{transform:'translateX(0)'},{transform:'translateX(28px) rotate(5deg)'},{transform:'translateX(0)'}],{duration:1100})
  }
  const marker=document.createElement('img')
  marker.className='walker';marker.alt='';marker.src='press/traveler/snowfall.png'
  one('#content').append(marker)
  const route=()=>{
   const r=one('.rail').getBoundingClientRect(),end=one('#homecoming').getBoundingClientRect()
   const distance=end.top-r.top
   const progress=Math.max(0,Math.min(1,(innerHeight*.65-r.top)/distance))
   marker.hidden=progress===0||progress===1||!Frame.motion()
   if(!marker.hidden)marker.style.transform='translateY('+Math.round(r.top+progress*distance)+'px) rotate('+Math.sin(progress*65)*4+'deg)'
  }
  addEventListener('scroll',route,{passive:true});addEventListener('frame-motion',route);route()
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
