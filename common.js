'use strict'
const Frame=(()=>{
 const get=(key,fallback)=>{try{return JSON.parse(sessionStorage.getItem('frame.'+key))??fallback}catch{return fallback}}
 const save=(key,value)=>{try{sessionStorage.setItem('frame.'+key,JSON.stringify(value))}catch{}}
 const slow=!!navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'')
 const system=matchMedia('(prefers-reduced-motion: reduce)')
 let active=get('motion',!system.matches)
 const root=document.documentElement
 const base=new URL('.',document.currentScript.src)
 const menu=document.querySelector('#menu'),nav=document.querySelector('#nav')
 function toggleMenu(open){
  menu.setAttribute('aria-expanded',open)
  nav.classList.toggle('open',open)
 }
 menu.onclick=()=>toggleMenu(!nav.classList.contains('open'))
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggleMenu(false);menu.focus()}})
 document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)})
 const language=document.querySelector('#language')
 // Only reviewed translations participate in automatic detection.
 function matchLocale(value){
  if(!value)return
  const lower=value.toLowerCase()
  const exact=Object.keys(dictionary).find(k=>k.toLowerCase()===lower)
  if(exact)return exact
  if(/^zh(-|$)/.test(lower))return /^zh-(tw|hk|mo|hant)(-|$)/.test(lower)?'zh-Hant':'zh-Hans'
  const root=lower.split('-')[0]
  if(Object.hasOwn(dictionary,root))return root
 }
 function preferred(){
  const link=matchLocale(new URLSearchParams(location.search).get('lang'))
  if(link)return link
  const visit=matchLocale(get('visitLanguage',null))
  if(visit)return visit
  try{
   const stored=matchLocale(localStorage.getItem('frame.language'))
   if(stored)return stored
  }catch{}
  return navigator.languages.map(matchLocale).find(k=>/^(en|ru)(-|$)/.test(k))||'en'
 }
 const lang=preferred()
 for(const code of Object.keys(dictionary)){
  const name=new Intl.DisplayNames([code],{type:'language'}).of(code)
  language.add(new Option(name,code,false,code===lang))
 }
 let strings={}
 const t=key=>strings[key]||key
 const api={get,save,slow,lang,t,motion:()=>active,base}
 const texts=[],attrs=[]
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){
  const node=walker.currentNode
  if(node.textContent.trim()&&!node.parentElement.closest('script,select,.brand,.signature,.social,[data-english],#guide,#demo h1'))texts.push([node,node.textContent])
 }
 for(const el of document.querySelectorAll('[aria-label],[alt],[title]')){
  for(const key of ['aria-label','alt','title'])if(el.getAttribute(key))attrs.push([el,key,el.getAttribute(key)])
 }
 const originalTitle=document.title
 async function localize(code){
  const key=code.split('-')[0]
  const file=key==='nb'?'no':key
  let data={}
  try{
   if(file!=='en'){
    const response=await fetch(new URL('languages/'+(code==='zh-Hant'?code:file)+'.json',base))
    if(!response.ok)throw Error()
    data=await response.json()
   }
  }catch{language.value=api.lang;return}
  if(code!==language.value)return
  strings=data;api.lang=code
  root.lang=code==='en'?'en-US':code;root.dir=['ar','he','ur'].includes(code)?'rtl':'ltr'
  document.title=t(originalTitle)
  for(const [node,original] of texts)node.nodeValue=original.replace(original.trim(),()=>t(original.trim()))
  for(const [el,key,value] of attrs)el.setAttribute(key,t(value))
  window.dispatchEvent(new Event('frame-lang'))
 }
 language.onchange=()=>{
  const url=new URL(location.href);url.searchParams.delete('lang');history.replaceState(null,'',url)
  const value=language.value
  return localize(value).then(()=>{
   if(api.lang!==value)return
   try{localStorage.setItem('frame.language',value);save('visitLanguage',null)}
   catch{save('visitLanguage',value)}
  })
 }
 window.addEventListener('DOMContentLoaded',()=>localize(lang))
 window.addEventListener('pageshow',e=>{
  if(e.persisted){language.value=preferred();localize(language.value);setMotion(get('motion',active))}
 })
 const hour=new Date().getHours()
 root.dataset.light=hour>=7&&hour<18?'day':'night'
 const master=document.querySelector('#allMotion')
 function setMotion(value){
  active=value
  root.classList.toggle('still',!active)
  master.title=t(active?'Pause all motion':'Allow motion')
  master.setAttribute('aria-label',master.title)
  master.setAttribute('aria-pressed',!active)
  master.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(active?'M4 8Q8 3 12 8T20 8M4 15Q8 10 12 15T20 15':'M8 5V19M16 5V19')+'"/></svg>'
  window.dispatchEvent(new Event('frame-motion'))
 }
 master.onclick=()=>{save('motion',!active);setMotion(!active)}
 system.onchange=()=>setMotion(!system.matches)
 setMotion(active)
 const trailer=document.querySelector('#trailer')
 const media=trailer.querySelector('video')
 const opener=document.querySelector('#watch')
 opener.onclick=()=>{trailer.showModal();media.play().catch(()=>{})}
 trailer.querySelector('button').onclick=()=>trailer.close()
 trailer.onclose=()=>{media.pause();opener.focus({preventScroll:true})}
 const films=new Map()
 const near=new IntersectionObserver(entries=>{
  for(const {target:v,isIntersecting} of entries){
   if(isIntersecting&&!slow&&active&&v.readyState===0)v.preload='metadata'
  }
 },{rootMargin:'280px'})
 const view=new IntersectionObserver(entries=>{
  for(const {target:v,isIntersecting} of entries){
   films.get(v).visible=isIntersecting
   update(v)
  }
 })
 function update(v){
  const s=films.get(v)
  const modal=document.querySelector('dialog[open]')
  if(document.hidden||(!s.visible&&!s.dialog.open)||(modal&&!s.dialog.open)){
   v.pause();return
  }
  if(active&&!slow&&!s.manual&&!v.ended&&v.paused)v.play().catch(()=>s.show())
 }
 function button(parent,name,icon){
  const b=document.createElement('button')
  b.setAttribute('aria-label',t(name))
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg>'
  parent.append(b);return b
 }
 for(const v of document.querySelectorAll('video.film')){
  const host=document.createElement('div'),dialog=document.createElement('dialog')
  v.controls=false;v.muted=true
  host.className='screen'+(v.classList.contains('wide')?' horizon':'')+(v.classList.contains('last')?' last':'')
  v.classList.remove('last')
  v.before(host);host.append(v)
  dialog.className='expanded';document.body.append(dialog)
  const stage=document.createElement('div')
  stage.className='stageFilm';host.append(stage);stage.append(v)
  const cover=new Image();cover.alt='';cover.src=v.poster;cover.loading='lazy';stage.append(cover)
  const bar=document.createElement('div');bar.className='bar';stage.append(bar)
  const play=button(bar,'Play scene',''),expand=button(bar,'Full screen','')
  let timer
  function show(){
   clearTimeout(timer);stage.classList.remove('quiet')
   if(!v.paused)timer=setTimeout(()=>stage.classList.add('quiet'),2200)
  }
  const s={dialog,manual:false,visible:false,show,cover}
  films.set(v,s)
  function controls(){
   play.setAttribute('aria-label',t(v.paused?'Play scene':'Pause scene'))
   play.querySelector('path').setAttribute('d',v.paused?'M7 4L20 12 7 20Z':'M9 5V19M15 5V19')
   expand.setAttribute('aria-label',t(dialog.open?'Close':'Full screen'))
   expand.querySelector('path').setAttribute('d',dialog.open?'M5 5L19 19M19 5L5 19':'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14')
   show()
  }
  play.onclick=()=>{s.manual=!v.paused;if(s.manual)v.pause();else v.play().catch(show)}
  stage.onpointermove=stage.onpointerdown=stage.onfocusin=show
  stage.onclick=e=>{if(e.target===v||e.target===cover)show()}
  expand.onclick=()=>{
   if(dialog.open)return dialog.close()
   const running=!v.paused
   dialog.append(stage);dialog.showModal();controls()
   if(running)v.play().catch(show)
   expand.focus()
  }
  dialog.onclose=()=>{
   const running=!v.paused
   host.append(stage);controls();expand.focus({preventScroll:true})
   if(running&&s.visible)v.play().catch(show)
   update(v)
  }
  v.onplaying=()=>{stage.classList.add('playing');controls()}
  v.onpause=controls
  v.onemptied=()=>stage.classList.remove('playing')
  window.addEventListener('frame-lang',controls)
  controls();view.observe(v);near.observe(v)
 }
 api.changeFilm=(v,src,poster)=>{
  const s=films.get(v);s.manual=false;s.cover.src=v.poster=poster
  v.src=src;v.load();update(v)
 }
 const updateAll=()=>films.forEach((s,v)=>update(v))
 const observer=new MutationObserver(updateAll)
 document.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributeFilter:['open']}))
 window.addEventListener('frame-motion',()=>films.forEach((s,v)=>active?update(v):v.pause()))
 window.addEventListener('frame-lang',()=>{master.title=t(active?'Pause all motion':'Allow motion');master.setAttribute('aria-label',master.title)})
 const interrupted=new Set()
 document.addEventListener('visibilitychange',()=>{
  updateAll()
  if(document.hidden){
   document.querySelectorAll('#viewer video,#trailer video').forEach(v=>{
    if(!v.paused){interrupted.add(v);v.pause()}
   })
  }else{
   interrupted.forEach(v=>{if(!v.hidden&&v.closest('dialog').open)v.play().catch(()=>{})})
   interrupted.clear()
  }
 })
 const store=document.querySelector('#store')
 // Supply both values only once the store listing and official localized badge are available.
 const listing={url:'',badge:''}
 if(store&&listing.url.startsWith('https://apps.apple.com/')&&listing.badge){
 const a=document.createElement('a'),img=new Image()
 a.href=listing.url;img.alt='Download on the App Store';img.src=listing.badge
 img.onload=()=>{img.width=155;a.append(img);store.append(a);document.querySelector('#prelaunch').hidden=true}
 }
 return api
})()
