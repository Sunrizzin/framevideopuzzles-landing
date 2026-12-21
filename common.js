'use strict';
(()=>{
 const trailer=document.querySelector('#trailer')
 const media=trailer.querySelector('video')
 const opener=document.querySelector('#watch')
 opener.onclick=()=>{trailer.showModal();media.play().catch(()=>{})}
 trailer.querySelector('button').onclick=()=>trailer.close()
 trailer.onclose=()=>{media.pause();opener.focus({preventScroll:true})}
 const films=document.querySelectorAll('video.film')
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)e.target.pause()}))
 films.forEach(f=>observer.observe(f))
 document.addEventListener('play',e=>{if(e.target.tagName==='VIDEO'&&!e.target.hidden)document.querySelectorAll('video:not([hidden])').forEach(v=>{if(v!==e.target)v.pause()})},true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)document.querySelectorAll('video').forEach(v=>v.pause())})
 const store=document.querySelector('#store')
 // Supply both values only once the store listing and official localized badge are available.
 const listing={url:'',badge:''}
 if(store&&listing.url.startsWith('https://apps.apple.com/')&&listing.badge){
 const a=document.createElement('a'),img=new Image()
 a.href=listing.url;img.alt='Download on the App Store';img.src=listing.badge
 img.onload=()=>{a.append(img);store.append(a)}
 }
})()
