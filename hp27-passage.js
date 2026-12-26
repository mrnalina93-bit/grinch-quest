function show(p,h,id='stage'){
  const main=document.querySelector('main')
  const first=!page
  const room=page!==p || !!main.querySelector('.hero,.entry') || h.includes('panel entry') || h.includes('panel hallpanel') && id==='stage' && p==='hall' && !main.querySelector('.hallpanel')
  const repeat=(main.querySelector('.piece') && h.includes('class="piece"')) ||
    (main.querySelector('.checklist') && h.includes('panel checklist'))
  function render(){
    if(page!==p){
      page=p
      $('bg').style.backgroundImage='linear-gradient(0deg,#040916ef,transparent 64%,#060b17b8),url('+I[p]+')'
    }
    $('bg').className=p==='hall'?'hall':''
    for(const child of main.children){child.hidden=true;child.innerHTML=''}
    $(id).hidden=false
    $(id).innerHTML=h
    tick()
    scrollTo(0,0)
    if(typeof bindFields==='function')bindFields()
  }
  if(first){for(const key of new Set([...pics,"hall"])){const img=new Image();img.src=I[key]}}
  if(first || repeat || matchMedia('(prefers-reduced-motion: reduce)').matches)return render()
  if(!document.startViewTransition){
    render()
    main.animate?.([{opacity:0},{opacity:1}],room?650:260)
    return
  }
  document.documentElement.dataset.travel=room?'room':'sheet'
  document.startViewTransition(render)
}
