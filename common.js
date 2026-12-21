'use strict';
(()=>{
 const trailer=document.querySelector('#trailer')
 const media=trailer.querySelector('video')
 const opener=document.querySelector('#watch')
 opener.onclick=()=>{trailer.showModal();media.play().catch(()=>{})}
 trailer.querySelector('button').onclick=()=>trailer.close()
 trailer.onclose=()=>{media.pause();opener.focus({preventScroll:true})}
 // Inline scenes may share the viewport. Only a modal obscures them both.
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const films=document.querySelectorAll('video.film')
 const visible=new Set()
 const pausedByVisitor=new Set()
 function updateFilm(film){
  const show=visible.has(film)&&!document.hidden&&!document.querySelector('dialog[open]')
  if(!show){
   film.pause()
  }else if(!motion.matches&&!pausedByVisitor.has(film)&&film.paused){
   film.muted=true
   film.play().catch(()=>{}) // Native controls or the scene button remain available.
  }
 }
 function updateFilms(){films.forEach(updateFilm)}
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const film=entry.target
   if(entry.isIntersecting)visible.add(film)
   else visible.delete(film)
   updateFilm(film)
  }
 })
 films.forEach(film=>{
  film.addEventListener('pause',()=>{
   if(!motion.matches&&film.paused&&visible.has(film)&&!document.hidden&&!document.querySelector('dialog[open]')){
    pausedByVisitor.add(film)
   }
  })
  film.addEventListener('play',()=>pausedByVisitor.delete(film))
  observer.observe(film)
 })
 const modalObserver=new MutationObserver(updateFilms)
 document.querySelectorAll('dialog').forEach(d=>modalObserver.observe(d,{attributeFilter:['open']}))
 motion.addEventListener('change',()=>{
  if(motion.matches)films.forEach(f=>f.pause())
  else updateFilms()
 })
 const interrupted=new Set()
 document.addEventListener('visibilitychange',()=>{
  updateFilms()
  // The puzzle and its full-screen ending have their own shared play button.
  if(document.hidden){
   document.querySelectorAll('#viewer video,#trailer video').forEach(v=>{
    if(!v.paused){interrupted.add(v);v.pause()}
   })
  }else{
   interrupted.forEach(v=>{
    if(!v.hidden&&v.closest('dialog').open)v.play().catch(()=>{})
   })
   interrupted.clear()
  }
 })
 const store=document.querySelector('#store')
 // Supply both values only once the store listing and official localized badge are available.
 const listing={url:'',badge:''}
 if(store&&listing.url.startsWith('https://apps.apple.com/')&&listing.badge){
 const a=document.createElement('a'),img=new Image()
 a.href=listing.url;img.alt='Download on the App Store';img.src=listing.badge
 img.onload=()=>{a.append(img);store.append(a)}
 }
})()
