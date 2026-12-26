const $=selector=>document.querySelector(selector)
const $$=selector=>[...document.querySelectorAll(selector)]
const base=document.body.dataset.base
const home=!base
const menu=$('#menu'),nav=$('nav'),dialog=$('dialog'),query=$('#query')
function element(tag,text,href){
  const node=document.createElement(tag)
  node.textContent=text
  if(href) node.href=href
  return node
}
function toggleMenu(open){
  nav.classList.toggle('visible',open)
  menu.setAttribute('aria-expanded',open)
}
menu.onclick=()=>toggleMenu(!nav.classList.contains('visible'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)})
$('#theme').onclick=()=>{
  const root=document.documentElement
  root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
  try{localStorage.zyTheme=root.dataset.theme}catch{}
}
function onScroll(){
  if(home) $('header').classList.toggle('solid',scrollY>40)
  else $('.progress').style.width=Math.min(100,100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+'%'
}
addEventListener('scroll',onScroll,{passive:true})
addEventListener('resize',onScroll)
onScroll()

function search(){
  const matches=$('#matches')
  matches.replaceChildren()
  const terms=query.value.trim().toLowerCase().split(/\s+/)
  for(const post of posts){
    const source=[post.title,post.category,...post.tags,post.summary,post.body,post.date].join(' ').toLowerCase()
    if(!terms.every(word=>source.includes(word)))continue
    const a=element('a',post.title,base+'posts/'+post.id+'.html')
    a.append(element('small',post.category+' · '+post.date))
    matches.append(a)
  }
  if(!matches.childElementCount)matches.append(element('p',posts.length?'没有找到文章，换个关键词试试。':'暂时还没有文章'))
}
$('#search').onclick=()=>{
  query.value=''
  search()
  dialog.showModal()
  query.focus()
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
query.oninput=search
query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#matches a')?.click()}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')toggleMenu(false)
  if(e.key==='/'&&!dialog.open&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    e.preventDefault()
    $('#search').click()
  }
})
if(home){
  const list=$('#list'),cards=$$('.card'),options=$('#options')
  const tags=[...new Set(posts.flatMap(post=>post.tags))]
  const categories=[...new Set(posts.map(post=>post.category))]
  const link=(mode,value)=>'#'+mode+'/'+encodeURIComponent(value)
  for(const tag of tags)$('.topics .chips').append(element('a',tag,link('tags',tag)))
  function route(initial){
    const [mode,raw]=location.hash.slice(1).split('/')
    let value=''
    try{value=decodeURIComponent(raw||'')}catch{}
    const titles={archive:'时间轴',categories:'分类',tags:'标签'}
    const filter=mode==='categories'||mode==='tags'
    const choices=mode==='tags'?tags:categories
    if(!filter||!choices.includes(value))value=''
    const visible=posts.filter(post=>!value||(mode==='tags'?post.tags.includes(value):post.category===value))
    for(const a of $$('nav a')){
      const active=a.dataset.nav===(Object.hasOwn(titles,mode)?mode:'home')
      a.classList.toggle('active',active)
      if(active)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    $('#label').textContent=Object.hasOwn(titles,mode)?titles[mode]:'最近文章'
    $('#count').textContent='共 '+visible.length+' 篇'
    options.replaceChildren()
    if(filter&&posts.length){
      const chips=element('div','')
      chips.className='chips'
      for(const choice of ['',...choices]){
        const a=element('a',choice||'全部',choice?link(mode,choice):'#'+mode)
        if(choice===value){a.className='selected';a.setAttribute('aria-current','true')}
        chips.append(a)
      }
      options.append(chips)
    }
    if(posts.length)list.replaceChildren()
    if(mode==='archive'&&posts.length){
      let year=''
      list.className='timeline'
      for(const post of posts){
        if(year!==post.date.slice(0,4)){
          year=post.date.slice(0,4)
          list.append(element('h3',year))
        }
        const a=element('a',post.title,'posts/'+post.id+'.html')
        a.prepend(element('time',post.date.slice(5)))
        list.append(a)
      }
    }else{
      list.className=''
      visible.forEach(post=>list.append(cards[posts.indexOf(post)]))
    }
    if(filter||mode==='archive'||mode==='notes')$('#notes').scrollIntoView({behavior:initial?'instant':'auto'})
    else if(!initial)scrollTo(0,0)
    onScroll()
  }
  route(true)
  addEventListener('hashchange',()=>route(false))
  document.addEventListener('click',e=>{
    const a=e.target.closest('a')
    if(a&&a.hash&&a.hash===location.hash&&a.pathname===location.pathname){e.preventDefault();route(false)}
  })
}else{
  const rate=$('#lr')
  if(rate){
    function updateStep(){
      const lr=rate.valueAsNumber
      const w=1+8*lr
      const loss=(2*w-4)**2
      const relative=Math.round(100*(loss/4-1))
      const fmt=n=>Number(n.toFixed(4))
      $('#rate').value=fmt(lr)
      $('#loss').textContent=fmt(loss)
      const max=Math.max(4,loss)
      $('.loss-row i').style.width=400/max+'%'
      $('#loss-bar').style.width=100*loss/max+'%'
      $('#loss-bar').classList.toggle('higher',relative>0)
      let note='损失下降 '+Math.abs(relative)+'%。'
      if(!lr)note='学习率为零，参数不动。'
      else if(lr===0.125)note='刚好到达最低点，损失为零。'
      else if(lr===0.25)note='越过了最低点，损失仍是 4。再走一步又会回到 1。'
      else if(relative>0)note='步子过大，损失上升了 '+relative+'%。'
      $('#lr-note').textContent='w = '+fmt(w)+'，'+note
    }
    rate.oninput=updateStep
    updateStep()
    addEventListener('pageshow',updateStep)
  }
  const stock=$('#stock')
  if(stock)stock.oninput=()=>{
    const n=stock.valueAsNumber
    $('#qty').value=n+' 盒'
    $('#result').textContent=n+(n<5?' < 5，库存偏低，请复核。':n===5?' = 5，未低于预警线，无需预警。':' > 5，高于预警线，无需预警。')
  }
  $$('.copy').forEach(button=>button.onclick=async()=>{
    const code=button.closest('.snippet').querySelector('code')
    try{
      await navigator.clipboard.writeText(code.textContent)
      button.textContent='已复制'
    }catch{
      const range=document.createRange()
      range.selectNodeContents(code)
      const selection=getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      button.textContent='请手动复制'
    }
    setTimeout(()=>button.textContent='复制代码',2000)
  })
}
