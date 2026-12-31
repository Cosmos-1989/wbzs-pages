'use strict';
document.documentElement.classList.add('js');
const root = document.body.dataset.root;
const $ = (s, e=document) => e.querySelector(s);
const $$ = (s, e=document) => [...e.querySelectorAll(s)];
// Only follow links already emitted by the static builder.
function openMovedSection() {
  const target = document.getElementById(location.hash.slice(1))
  if (target?.matches('a.moved-fragment')) location.replace(target.href)
}
openMovedSection()
window.addEventListener('hashchange', openMovedSection)
const menu = $('.mobile-menu');
const primaryNav = $('.primary-nav');
function setMenu(open) {
  document.body.classList.toggle('nav-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航');
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
primaryNav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('click', event => { if (!event.target.closest('.site-header')) setMenu(false); });
const menuViewport = matchMedia('(max-width: 760px)');
menuViewport.addEventListener('change', () => setMenu(false));
$('.search-trigger kbd').textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
$('.mobile-toc nav')?.addEventListener('click', event => {
  if (event.target.closest('a')) event.currentTarget.closest('details').open = false;
});
const studyIndex=$('.study-log')?.getAttribute('href')?.split('/')[1];
const studyKey=({'qb26-index':'wbzs-qb26-studied','bjqb1-index':'wbzs-bjqb1-studied'})[studyIndex]||'wbzs-studied';
let completed=[];
try {const data=JSON.parse(localStorage.getItem(studyKey)||'[]');if(Array.isArray(data))completed=data.filter(x=>typeof x==='string');} catch {}
function refreshStudy(){
  refreshDaily();
  const log=$('.study-log');
  log.classList.toggle('has-work',completed.length>0);
  log.title=completed.length?'已研习 '+completed.length+' 道题':'已研习的题目';
  $$('[data-status]').forEach(el=>{const done=completed.includes(el.dataset.status);el.textContent=done?'✓':'○';el.classList.toggle('done',done);el.setAttribute('aria-label',done?'已研习':'尚未标记');});
  $$('.study-toggle').forEach(b=>{const done=completed.includes(b.dataset.problem);b.setAttribute('aria-pressed',String(done));b.innerHTML=done?'✓ 已研习 · 点击撤销':'✓ 标记为已研习';});
}
refreshStudy();
$$('.study-toggle').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.problem;const next=completed.includes(id)?completed.filter(x=>x!==id):[...completed,id];try{localStorage.setItem(studyKey,JSON.stringify(next));completed=next;refreshStudy();}catch{$('.study-actions p').textContent='浏览器存储不可用，未能保存。';}}));
window.addEventListener('pageshow',e=>{
  if(!e.persisted)return;
  try{
    const data=JSON.parse(localStorage.getItem(studyKey)||'[]');
    if(Array.isArray(data)){completed=data;refreshStudy();}
  }catch{}
});
window.addEventListener('storage',e=>{if(e.key===studyKey){try{const data=JSON.parse(e.newValue||'[]');completed=Array.isArray(data)?data.filter(x=>typeof x==='string'):[];refreshStudy();}catch{}}});
// The browser determines the Beijing calendar day. Do not stamp builds with a date.
window.addEventListener('pageshow',event=>{
  if(event.persisted) {
    try{const list=JSON.parse(localStorage.getItem(studyKey)||'[]'); if(Array.isArray(list))completed=list;}catch{}
    refreshStudy();
    $('#study-filter:checked')?.dispatchEvent(new Event('change'));
  }
});
const daily = $('.daily');
function todayInBeijing() { return Math.floor((Date.now()+8*3600_000)/86400_000); }
if (daily) {
  const cards=$$('.pose',daily), stamp=$('#daily-date'), head=$('#daily-title');
  const start=$('.start-problem'), change=$('.another');
  const anchor=Date.UTC(2026,11,24)/86400_000;
  let day, chosen, current;
  function select(i) {
    current=i;
    cards.forEach((card,index)=>card.hidden=index!==i);
    const card=cards[i];
    head.textContent=chosen===i?'每日一题':'换题练习';
    start.setAttribute("href",card.getAttribute("href"));
    start.dataset.pid=card.dataset.pid;
    change.title=chosen===i?'换一题练习':'换一题练习，或回到今日题目';
    $('.back-today').hidden=chosen===i;
    refreshDaily();
  }
  function updateDay() {
    const next=todayInBeijing();
    if(next===day)return;
    day=next;
    const date=new Date(day*86400_000);
    stamp.dateTime=date.toISOString().slice(0,10);
    stamp.textContent=new Intl.DateTimeFormat('zh-CN',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(date).replace('日星','日　星');
    chosen=((day-anchor)%cards.length+cards.length)%cards.length;
    select(chosen);
  }
  change.addEventListener('click',()=>select((current+1)%cards.length));
  $('.back-today').addEventListener('click',()=>{select(chosen);change.focus()});
  updateDay();
  window.addEventListener('pageshow',updateDay);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDay()});
  setInterval(updateDay,60_000);
}
function refreshDaily(){
  const start=$('.start-problem');
  if(start) $('span',start).textContent=completed.includes(start.dataset.pid)?'再做一遍':'开始解题';
}
// Normalise the edition and the original question number, never the text of a title.
function ordinalNumber(text){
  const digits='零一二三四五六七八九'
  if(text.length===1&&text!=='十')return digits.indexOf(text)
  const [tens,ones]=text.split('十')
  return (tens?digits.indexOf(tens):1)*10+(ones?digits.indexOf(ones):0)
}
function queryTerms(value){
  return value.toLowerCase().replace(/[０-９ａ-ｚ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
    .replace(/[－–—]/g,'-')
    .replace(/第\s*([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九])\s*([届题])/g,
      (_,n,unit)=>'第'+ordinalNumber(n)+unit)
    .replace(/第\s*(\d+)\s*届/g,' 第$1届 ')
    .replace(/第\s*(\d+(?:\s*-\s*\d+|\s*[abc]\s*\d*)?)\s*题/g,
      (_,label)=>' 第'+label.replace(/\s/g,'')+'题 ')
    .replace(/((?:19|20)\d{2})\s*年?\s*(?=全国(?:中学生|高中生?)?物理竞赛|cpho|预赛|复赛|决赛)/g,' $1年 ')
    .replace(/全国(?:中学生|高中生?)?物理竞赛|cpho/g,' 全国中学生物理竞赛 ')
    .replace(/(预赛(?:另卷)?|(?:复赛|决赛)(?:实验|理论)?)卷?/g,' $1 ')
    .split(/\s+/).filter(Boolean)
}
const form=$('#problem-filters')
if(form){
  const params=new URLSearchParams(location.search)
  const study=$('#study-filter');
  study.checked=params.get('studied')==='1';
  const rows=$$('#problem-catalog tbody tr')
  const topics=$$('[data-topic]')
  const fields=['q','subject','course','origin','collection','difficulty','sort']
  const old={'真题':'竞赛真题','出版物习题':'书籍习题','思维训练':'专题训练'}
  const inputs=form.elements
  const toggle=$('.filter-toggle')
  toggle.addEventListener('click',()=>{
    toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')==='true'?'false':'true')
  })
  let topic=topics.find(b=>b.dataset.topic===params.get('topic'))?.dataset.topic||''
  for(const name of fields){
    const el=inputs.namedItem(name)
    let val=params.get(name)
    if(name==='origin')val=old[val]||val
    if(val && (el.type==='search'||[...el.options].some(x=>x.value===val)))el.value=val
  }
  const compare={
    course:()=>0,
    id:(a,b)=>a.id.localeCompare(b.id),
    asc:(a,b)=>a.dataset.difficulty-b.dataset.difficulty||a.id.localeCompare(b.id),
    desc:(a,b)=>b.dataset.difficulty-a.dataset.difficulty||a.id.localeCompare(b.id),
    book:(a,b)=>(a.dataset.volume||99999)-(b.dataset.volume||99999)||
      a.dataset.collection.localeCompare(b.dataset.collection)||a.dataset.index-b.dataset.index
  }
  const picker=$('.topic-picker'),findTopic=$('#topic-query')
  const info=rows.map(row=>({row,r:row.dataset,tags:row.dataset.topics.split('|')}))
  const choices=topics.map(button=>({button,key:button.dataset.topic}))
  const tally=new Map()
  let order='course'
  function showTopics(){
    const query=findTopic.value.trim().toLowerCase()
    let matches=0
    for(const {button,key} of choices){
      const n=tally.get(key)
      const show=!key||key===topic||Boolean(n&&key.toLowerCase().includes(query))
      if(button.hidden===show)button.hidden=!show
      if(!show)continue
      button.setAttribute('aria-pressed',String(key===topic))
      if(key){
        if(n&&key.toLowerCase().includes(query))matches++
        const label=key+' · '+(n||0)
        if(button.textContent!==label)button.textContent=label
      }
    }
    $('#topic-count').textContent=matches?matches+' 个考点':'未找到相符的考点'
  }
  findTopic.addEventListener('input',showTopics)
  picker.addEventListener('toggle',()=>{if(picker.open)showTopics()})
  function filter(){
    const vals=Object.fromEntries(fields.map(k=>[k,inputs.namedItem(k).value]))
    const terms=queryTerms(vals.q)
    const selected=['subject','origin','course','difficulty'].filter(k=>vals[k])
    tally.clear()
    let visible=0
    for(const {row,r,tags} of info){
      const inSet=!vals.collection||r.collection===vals.collection||r.phase===vals.collection||
        (vals.collection==='cpho'&&r.phase)
      const eligible=inSet&&(!study.checked||completed.includes(row.id))&&
        selected.every(k=>r[k]===vals[k])&&terms.every(t=>r.query.includes(t))
      if(eligible)for(const k of tags)tally.set(k,(tally.get(k)||0)+1)
      const show=Boolean(eligible&&(!topic||tags.includes(topic)))
      if(row.hidden===show)row.hidden=!show
      if(show)visible++
    }
    if(vals.sort!==order){
      const out=document.createDocumentFragment()
      for(const row of [...rows].sort(compare[vals.sort]))out.append(row)
      $('#problem-catalog tbody').append(out)
      order=vals.sort
    }
    $('#problem-count').textContent='共 '+visible+' 道题目'
    $('#problem-empty').textContent=study.checked&&!completed.length?'还没有研习记录。做完一道题后，选择“标记为已研习”，就能在这里找到它。':'没有符合这些条件的题目。请放宽筛选条件。'
    $('#problem-empty').hidden=visible!==0
    $('#topic-selection').textContent=topic||'全部主题'
    $('#problem-order').textContent=inputs.namedItem('sort').selectedOptions[0].textContent
    $('#filter-summary').textContent=['subject','course','origin','collection','difficulty']
      .filter(k=>vals[k]).map(k=>(k==='difficulty'?'难度 ':'')+inputs.namedItem(k).selectedOptions[0].textContent).join(' · ')
    $('#reset-filters').disabled=!study.checked&&!topic&&fields.every(k=>k==='sort'?vals[k]==='course':!vals[k])
    if(picker.open)showTopics()
    const state=new URLSearchParams()
    for(const k of fields)if(vals[k]&&(k!=='sort'||vals[k]!=='course'))state.set(k,vals[k])
    if(topic)state.set('topic',topic)
    if(study.checked)state.set('studied','1')
    const search=state.size?'?'+state:''
    if(search!==location.search)history.replaceState(null,'',location.pathname+search+location.hash)
  }
  study.addEventListener('change',filter)
  window.addEventListener('storage',e=>{if(e.key===studyKey)filter()})
  form.addEventListener('submit',e=>{e.preventDefault();filter()})
  form.addEventListener('input',e=>{if(e.target.type==='search')filter()})
  form.addEventListener('change',e=>{
    if(e.target.name==='collection'&&e.target.value)inputs.namedItem('sort').value='book'
    filter()
  })
  picker.addEventListener('click',e=>{
    const button=e.target.closest('button[data-topic]')
    if(!button)return
    topic=button.dataset.topic
    findTopic.value=''
    picker.open=false
    filter()
    $('summary',picker).focus()
  })
  $('#reset-filters').addEventListener('click',()=>{
    form.reset()
    study.checked=false
    topic=''
    findTopic.value=''
    filter()
  })
  filter()
}
const kb=$('#note-filter')
if(kb){
  const rows=$$('.field-row'),parts=$$('.book-part'),folds=$$('.book-part,.chapter-fold')
  let previous=null
  const query=()=>{
    const keywords=kb.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if(keywords.length&&!previous)previous=folds.map(q=>q.open)
    let n=0
    for(const row of rows){
      for(const ch of $$('.chapter-fold',row)){
        for(const link of $$('[data-note]',ch)){
          link.hidden=!keywords.every(t=>link.dataset.note.includes(t))
          if(!link.hidden)n++
        }
        ch.hidden=!ch.querySelector('[data-note]:not([hidden])')
        if(keywords.length)ch.open=!ch.hidden
      }
      row.hidden=!row.querySelector('.chapter-fold:not([hidden])')
    }
    for(const group of parts){
      group.hidden=!group.querySelector('.field-row:not([hidden])')
      if(keywords.length)group.open=!group.hidden
    }
    $$('.directory-subject').forEach(h=>h.hidden=!h.querySelector('.field-row:not([hidden])'))
    if(!keywords.length&&previous){folds.forEach((ch,i)=>ch.open=previous[i]);previous=null}
    $('#note-count').textContent=keywords.length?(n?'找到 '+n+' 节':'没有匹配的章节。'):''
  }
  kb.addEventListener('input',query)
  if(kb.value)query()
}
const newsFilters=$$('[data-category]');
if(newsFilters.length){
  const box=$('#news-search'), rows=$$('[data-news-category]')
  let group=''
  function listNews(update){
    const words=box.value.trim().toLowerCase().split(/\s+/)
    for(const b of newsFilters)b.setAttribute('aria-pressed',String(b.dataset.category===group))
    let n=0
    for(const entry of rows){
      entry.hidden=Boolean(group && group!==entry.dataset.newsCategory)||!words.every(w=>entry.dataset.query.includes(w))
      if(!entry.hidden)n++
    }
    $('#news-empty').hidden=n!==0
    $('#news-count').textContent='共 '+n+' 条消息'
    if(update){
      const url=new URL(location.href)
      for(const [k,v]of Object.entries({category:group,q:box.value.trim()})){
        if(v)url.searchParams.set(k,v);else url.searchParams.delete(k)
      }
      history.replaceState(null,'',url)
    }
  }
  function readNews(){
    const params=new URLSearchParams(location.search)
    group=newsFilters.find(b=>b.dataset.category===params.get('category'))?.dataset.category||''
    box.value=params.get('q')||''
    listNews(false)
  }
  newsFilters.forEach(b=>b.addEventListener('click',()=>{group=b.dataset.category;listNews(true)}))
  box.addEventListener('input',()=>listNews(true))
  window.addEventListener('popstate',readNews);readNews()
}

let indexPromise;
function getIndex(){return indexPromise||(indexPromise=fetch(root+'assets/search-index.json').then(r=>{if(!r.ok)throw new Error('index');return r.json();}).catch(e=>{indexPromise=null;throw e;}));}
function search(records,query){
  const full=query.toLowerCase().trim()
  if(!full)return []
  const terms=queryTerms(full)
  return records.map(r=>{
    const id=r.id.toLowerCase(),title=r.title.toLowerCase()
    const equivalents=(r.names||[]).map(t=>t.toLowerCase())
    const heading=[id,title,r.topics,...equivalents].join(' ').toLowerCase()
    const body=[heading,r.text,r.summary].join(' ').toLowerCase()
    if(!terms.every(t=>body.includes(t)))return {r,score:0}
    const exact=id===full?40:title===full?25:equivalents.includes(full)?19:0
    const score=terms.reduce((s,t)=>s+(id===t?20:title.includes(t)?7:heading.includes(t)?5:1),exact)
    return {r,score}
  }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id)).map(x=>x.r)
}
function resultElement(r){const a=document.createElement('a');a.className='search-result';a.href=root+r.id+'/';const type=document.createElement('span');type.textContent=[r.category,r.category==='题目'?r.id:r.field,r.exam].filter(Boolean).join(' · ');const h=document.createElement('h2');h.textContent=r.title;const p=document.createElement('p');p.textContent=r.summary;a.append(type,h,p);return a;}
function message(target,text){const p=document.createElement('p');p.className='muted';p.textContent=text;target.replaceChildren(p);}
const dialog=$('#search-dialog');const quick=$('#global-query');let quickSeq=0;
function openSearch(){setMenu(false);dialog.showModal();quick.focus();}
$('.search-trigger')?.addEventListener('click',openSearch);
$('.close-dialog')?.addEventListener('click',()=>dialog.close());
dialog?.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    dialog.open ? dialog.close() : openSearch();
  } else if (e.key === 'Escape') {
    if (dialog.open) {
      e.preventDefault();
      dialog.close();
    } else if (menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  }
});
quick?.addEventListener('input',async()=>{const seq=++quickSeq;const target=$('#quick-results');const q=quick.value.trim();if(!q){message(target,'输入标题、编号或关键词。');return;}message(target,'正在搜索…');try{const records=await getIndex();if(seq!==quickSeq)return;const found=search(records,q);target.replaceChildren(...found.slice(0,8).map(resultElement));if(!found.length)message(target,'没有找到匹配内容。试试题目编号或更短的关键词。');if(found.length>8){const a=document.createElement('a');a.className='search-result';a.href=root+'search/?q='+encodeURIComponent(q);a.textContent=`查看全部 ${found.length} 条结果 →`;target.append(a);}}catch{if(seq===quickSeq)message(target,'搜索索引暂时无法载入，请稍后重试或前往知识目录。');}});
quick?.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();$('#quick-results a')?.focus();}if(e.key==='Enter'){e.preventDefault();location.href=root+'search/?q='+encodeURIComponent(quick.value);}});
const pageQuery=$('#page-query');
if(pageQuery){
  const results=$('#search-results'),count=$('#search-count')
  const contents=[...results.children]
  pageQuery.value=new URLSearchParams(location.search).get('q')||''
  let seq=0
  function showAll(text){
    results.replaceChildren(...contents)
    count.textContent=text
  }
  async function fullSearch(){
    const key=++seq,q=pageQuery.value.trim()
    history.replaceState(null,'',location.pathname+(q?'?q='+encodeURIComponent(q):''))
    if(!q){showAll('全部内容');return}
    try{
      const records=await getIndex()
      if(key!==seq)return
      const found=search(records,q)
      results.replaceChildren(...found.map(resultElement))
      count.textContent='“'+q+'” · '+found.length+' 条结果'
      if(!found.length)message(results,'没有找到匹配内容，请尝试其他关键词。')
    }catch{
      if(key===seq)showAll('搜索暂时不可用，下方保留全部内容供浏览。')
    }
  }
  $('.full-search').addEventListener('submit',e=>{e.preventDefault();fullSearch()})
  pageQuery.addEventListener('input',fullSearch)
  if(pageQuery.value)fullSearch()
}
/* Direct links work offline. The small dependency index adds an in-place
   path viewer and concept previews, without following unrelated references. */
let lineagePromise
function getLineage(){
  if(!lineagePromise)lineagePromise=fetch(root+'assets/lineage.json').then(r=>{
    if(!r.ok)throw Error(r.status)
    return r.json()
  }).catch(e=>{lineagePromise=null;throw e})
  return lineagePromise
}
function node(tag,text,cls){
  const el=document.createElement(tag)
  if(text!=null)el.textContent=text
  if(cls)el.className=cls
  return el
}
const toggle=$('.trace-toggle'), trace=$('#trace')
if(toggle){
  const steps=[],initial=trace.dataset.deps.split(' ')
  let catalog
  function makeButton(t,fn){
    const b=node('button',t,'under')
    b.type='button';b.addEventListener('click',fn);return b
  }
  function paint(focus=true){
    const here=steps.at(-1),note=catalog[here]
    const nav=node('nav',null,'trace-crumbs');nav.setAttribute('aria-label','已回看的概念')
    nav.append(makeButton('本页先修',()=>{steps.length=0;paint()}))
    steps.forEach((id,i)=>{
      nav.append(document.createTextNode(' / '),makeButton(catalog[id].short,()=>{steps.length=i+1;paint()}))
    })
    trace.replaceChildren(nav)
    if(here){
      const h=node('a',note.title+' ↗','trace-link');h.href=root+here+'/'
      trace.append(h,node('p',note.summary))
      if(note.note!==note.summary)trace.append(node('p',note.note,'trace-observation'))
    }
    const list=here?note.requires:initial
    if(!list.length)trace.append(node('p','已到这条路径的起点。','trace-end'))
    else{
      if(here)trace.append(node('strong','继续回看'))
      const choices=node('ul')
      for(const id of list){
        const li=node('li'),n=catalog[id]
        const link=node('a',n.short);link.href=root+id+'/';link.title=n.title
        const b=makeButton('展开 →',()=>{steps.push(id);paint()});b.setAttribute('aria-label','展开'+n.short)
        li.append(link,node('span',n.course),b)
        choices.append(li)
      }
      trace.append(choices)
    }
    if(focus){
      trace.tabIndex=-1
      trace.focus({preventScroll:true})
    }
    if(!trace.hidden){
      const rect=trace.getBoundingClientRect()
      if(rect.top<0||rect.top>innerHeight*.6){
        toggle.scrollIntoView({block:'start'})
      }
    }
  }
  toggle.addEventListener('click',async()=>{
    const yes=trace.hidden
    toggle.setAttribute('aria-expanded',String(yes));$('span',toggle).textContent=yes?'−':'＋';trace.hidden=!yes
    if(!yes)return
    if(catalog){paint(false);return}
    trace.textContent='正在载入先修关系…'
    try{catalog=await getLineage();paint(false)}
    catch{trace.textContent='逐级浏览暂时不可用。上方的概念链接可以直接打开。'}
  })
}
const peek=$('#ref-preview')
let trigger=null,waiting
function hidePeek(){clearTimeout(waiting);trigger=null;peek.hidden=true}
function placePeek(a){
  const r=a.getBoundingClientRect()
  peek.hidden=false
  const w=peek.offsetWidth,h=peek.offsetHeight
  peek.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width*.5-w*.5))+'px'
  peek.style.top=(r.top>h+14?r.top-h-9:Math.min(innerHeight-h-12,r.bottom+10))+'px'
}
async function revealPeek(a){
  if(trigger!==a)return
  if(a.dataset.ref){
    const target=document.getElementById('formula-'+a.dataset.ref)
    const math=(target?.closest('.lab-equation')||target)?.querySelector('.katex')
    if(!math)return
    const copy=math.cloneNode(true)
    // KaTeX SVGs may have internal IDs. Don't shadow the source equation.
    $$('[id]',copy).forEach(n=>n.removeAttribute('id'))
    peek.replaceChildren(node('strong','式（'+a.dataset.ref+'）'),copy)
    peek.hidden=false
    const available=peek.clientWidth-35
    if(copy.scrollWidth>available){
      copy.style.fontSize=Math.max(13,parseFloat(getComputedStyle(copy).fontSize)*available/copy.scrollWidth)+'px'
    }
  }else{
    try{
      const data=(await getLineage())[a.dataset.concept]
      if(trigger!==a||!data)return
      peek.replaceChildren(node('strong',data.title),node('p',data.summary))
    }catch{return}
  }
  placePeek(a)
}
function showPeek(e){
  const a=e.target.closest('a[data-ref],a[data-concept]')
  if(a===trigger||!a||e.pointerType==='touch')return
  hidePeek();trigger=a;waiting=setTimeout(()=>revealPeek(a),e.type==='focusin'?40:180)
}
document.addEventListener('pointerover',showPeek)
document.addEventListener('focusin',showPeek)
function clearTrigger(e){if(trigger&&trigger.contains(e.target)&&!trigger.contains(e.relatedTarget))hidePeek()}
document.addEventListener('pointerout',clearTrigger);document.addEventListener('focusout',clearTrigger)
window.addEventListener('scroll',hidePeek,{passive:true});window.addEventListener('resize',hidePeek)
document.addEventListener('click',hidePeek)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hidePeek()})
const zoom=$('#figure-dialog')
if(zoom){
  const pad=$('.zoom-scroll',zoom)
  let ratio=1,photo,drag,ignoreClick=false
  const fitWidth=()=>Math.max(1,Math.min(pad.clientWidth-24,(pad.clientHeight-24)*photo.naturalWidth/photo.naturalHeight))
  // Zoom around the chosen symbol. Toolbar and keyboard actions instead keep
  // the centre of the visible region fixed, even after panning.
  const scale=(level,point)=>{
    if(!photo?.naturalWidth||!zoom.open)return
    const frame=pad.getBoundingClientRect(),before=photo.getBoundingClientRect()
    const x=point?.clientX??frame.left+pad.clientWidth/2
    const y=point?.clientY??frame.top+pad.clientHeight/2
    const u=before.width?(x-before.left)/before.width:.5
    const v=before.height?(y-before.top)/before.height:.5
    ratio=Math.max(1,Math.min(6,level))
    photo.style.width=Math.round(fitWidth()*ratio)+'px'
    const after=photo.getBoundingClientRect()
    pad.scrollBy(after.left+u*after.width-x,after.top+v*after.height-y)
    $('.zoom-scale',zoom).value=Math.round(ratio*100)+'%'
    $('[data-zoom=minus]',zoom).disabled=ratio<=1
    $('[data-zoom=plus]',zoom).disabled=ratio>=6
    pad.classList.toggle('enlarged',ratio>1)
  }
  $$('a.figure-zoom').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!zoom.showModal)return
    e.preventDefault()
    ratio=1
    photo=node('img')
    photo.draggable=false
    photo.alt=$('img',a).alt
    photo.addEventListener('load',e=>{
      if(photo!==e.target||!zoom.open)return
      scale(Math.min(1.55,a.clientWidth*1.55/fitWidth()))
      pad.scrollTo((pad.scrollWidth-pad.clientWidth)/2,(pad.scrollHeight-pad.clientHeight)/2)
    },{once:true})
    photo.src=$('img',a).currentSrc||a.href
    $('.original-figure').href=photo.src
    pad.replaceChildren(photo)
    zoom.showModal()
    pad.focus({preventScroll:true})
  }))
  pad.addEventListener('pointerdown',e=>{
    ignoreClick=false
    if(e.button!==0||ratio<=1||e.pointerType==='touch'||e.target!==photo)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:pad.scrollLeft,top:pad.scrollTop}
    photo.setPointerCapture(e.pointerId)
  })
  pad.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=drag.x-e.clientX,dy=drag.y-e.clientY
    if(!ignoreClick&&Math.hypot(dx,dy)<4)return
    ignoreClick=true
    pad.scrollTo(drag.left+dx,drag.top+dy)
  })
  for(const name of ['lostpointercapture','pointercancel','pointerup'])
    pad.addEventListener(name,()=>{drag=null})
  zoom.addEventListener('close',()=>{drag=null;ignoreClick=false})
  zoom.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(['+','=','-','0'].includes(e.key)){
      e.preventDefault()
      scale(e.key==='0'?1:e.key==='-'?ratio/1.4:ratio*1.4)
    }
  })
  zoom.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.zoom
    if(e.target===zoom||action==='close'){zoom.close();return}
    if(!action&&e.target!==photo)return
    if(!action&&ignoreClick){ignoreClick=false;return}
    scale(action==='fit'||(!action&&ratio>=4)?1:action==='minus'?ratio/1.4:ratio*1.4,action?null:e)
  })
  window.addEventListener('resize',()=>{if(zoom.open)scale(ratio)})
}
const switches=$$('[data-inline-switch]')
function setInline(shown){
  document.documentElement.classList.toggle('hide-tags',!shown)
  switches.forEach(b=>{b.setAttribute('aria-pressed',String(shown));$('span',b).textContent=shown?'开':'关'})
}
if(switches.length){
  try{setInline(localStorage.getItem('wbzs-inline-eq')!=='off')}catch{}
  switches.forEach(b=>b.addEventListener('click',()=>{
    let state=b.getAttribute('aria-pressed')==='false'
    setInline(state)
    try{localStorage.setItem('wbzs-inline-eq',state?'on':'off')}catch{}
  }))
}
const solution=$('details.solution')
let jumpToStep=()=>{}
if(solution){
  if(new URLSearchParams(location.search).get('daily')==='1'){
    solution.open=false;
    // Some summaries and section headings give away the central idea.
    document.body.classList.add('practice','practising');
    // These worked diagrams are optional clues, not part of the givens.
    if(['P0027','P0048','P0072','P0085','P0086','P0114','P0118','P0121'].includes(document.body.dataset.page)){
      for(const drawing of $$('#statement figure.problem-figure')){
        const clue=document.createElement('details');
        clue.className='practice-figure';
        clue.append(node('summary','辅助图（含解题线索）'));
        drawing.before(clue);
        clue.append(drawing);
      }
    }
    const hint=$('#hint');
    if(hint){
      const fold=document.createElement('details');
      fold.className='practice-hint';
      fold.append(node('summary','查看提示'));
      hint.before(fold);
      fold.append(hint);
    }
    function revealNotes(){
      document.body.classList.remove('practising');
    }
    solution.addEventListener('toggle',()=>{if(solution.open)revealNotes()});
    if(location.hash==='#method')revealNotes();
    window.addEventListener('hashchange',()=>{if(location.hash==='#method')revealNotes()});
  }
  const parent=$('.solution-body',solution),toggles=$$('[data-study-mode]')
  const stream=[...parent.children]
  let groups=[],step=0,on=false
  for(const el of stream){
    const starts=el.matches('.article-section,.experiment')||
      (el.matches('p')&&groups.length&&groups.at(-1).some(x=>x.matches('.numbered-equation,.equation-row,.article-section')))
    if(!groups.length||starts)groups.push([])
    groups.at(-1).push(el)
  }
  if(groups.length===1&&groups[0].length>2)groups=stream.map(x=>[x])
  const bar=node('div',null,'step-bar')
  const back=node('button','上一步'),next=node('button','下一步 →'),meter=node('span')
  meter.setAttribute('role','status')
  bar.append(back,meter,next);parent.append(bar)
  function update(move=false){
    groups.forEach((g,i)=>g.forEach(x=>x.hidden=on&&i>step))
    bar.hidden=!on
    back.disabled=!step
    next.textContent=step===groups.length-1?'通读解答':'下一步 →'
    meter.textContent=(step+1)+' / '+groups.length
    toggles.forEach(b=>{b.setAttribute('aria-pressed',String(on));b.textContent=on?'通读解答':'逐步读解答'})
    if(on&&move)groups[step][0].scrollIntoView({block:'start'})
  }
  function start(){
    solution.open=true;on=!on;step=0
    if(on)$('.mobile-toc').open=false
    update(on)
  }
  if(groups.length>1){
    toggles.forEach(b=>b.addEventListener('click',start))
    next.addEventListener('click',()=>{if(step===groups.length-1){on=false;update()}else{step++;update(true)}})
    back.addEventListener('click',()=>{if(step){step--;update(true)}})
  }else toggles.forEach(b=>b.hidden=true)
  jumpToStep=t=>{
    if(!on)return
    const i=groups.findIndex(g=>g.some(x=>x===t||x.contains(t)))
    if(i>step){step=i;update()}
  }
  update()
  let prev
  window.addEventListener('beforeprint',()=>{prev=[on,solution.open];solution.open=true;on=false;update()})
  window.addEventListener('afterprint',()=>{if(prev){[on,solution.open]=prev;update()}})
}
function revealHash(){
  if(!location.hash)return
  let target
  try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{return}
  if(!target)return
  if(target.matches('a.unit-link')){location.replace(target.href);return}
  jumpToStep(target)
  let n=target
  while(n){if(n.tagName==='DETAILS')n.open=true;n=n.parentElement}
  target.scrollIntoView({block:'start'})
}
// Keep ordinary anchors (deep links, new tabs and the browser's Back
// command) intact. Two different passages can cite exactly the same
// equation, so remember the link itself and where it was in the viewport.
const trail=[]
const returnLink=node('button','↩ 回到引用处','return-link js-only')
returnLink.type='button'
returnLink.hidden=true
if(document.querySelector('.eq-ref,.fig-ref'))document.body.append(returnLink)
function showReturn(){
  const old=trail.at(-1)
  returnLink.hidden=!old||old.dest!==location.hash
  if(!returnLink.hidden){
    returnLink.setAttribute('aria-label','回到引用'+old.link.textContent+'的位置')
    if(old.keyboard)returnLink.focus({preventScroll:true})
  }
}
function resume(){
  const old=trail.pop()
  if(!old)return
  jumpToStep(old.link)
  const details=old.link.closest('details')
  if(details)details.open=true
  old.link.focus({preventScroll:true})
  hidePeek()
  scrollBy(0,old.link.getBoundingClientRect().top-old.y)
  showReturn()
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a.eq-ref,a.fig-ref')
  if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  if(!document.getElementById(link.hash.slice(1)))return
  const from=location.hash,dest=link.hash
  trail.push({link,from,dest,y:link.getBoundingClientRect().top,keyboard:!e.detail})
  if(dest===from){
    e.preventDefault()
    revealHash()
    showReturn()
  }
})
returnLink.addEventListener('click',()=>{
  const old=trail.at(-1)
  if(!old||old.dest!==location.hash)return
  if(old.from===old.dest)resume()
  else history.back()
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]'))returnLink.hidden=true
})
window.addEventListener('hashchange',e=>{
  const before=new URL(e.oldURL).hash,after=location.hash
  // Native back from a reference should restore the paragraph, even
  // if the original URL had a different, distant chapter fragment.
  while(trail.at(-1)?.from===before&&trail.at(-1)?.dest===before)trail.pop()
  const old=trail.at(-1)
  if(old&&old.dest===before&&old.from===after){resume();return}
  if(!old||old.dest!==after||old.from!==before)trail.length=0
  revealHash()
  showReturn()
})
if(location.hash){revealHash();document.fonts.ready.then(revealHash)}
const headings=$$('.article-rail nav a').map(a=>({a,node:document.getElementById(a.hash.slice(1))})).filter(x=>x.node)
if(headings.length){
  let current=null,queued=false
  const renderToc=()=>{
    queued=false
    let chosen=headings[0].a
    for(const d of headings)if(d.node.getClientRects().length&&d.node.getBoundingClientRect().top<=innerHeight*.28)chosen=d.a
    if(current===chosen)return
    current?.classList.remove('active');current?.removeAttribute('aria-current')
    current=chosen;chosen.classList.add('active');chosen.setAttribute('aria-current','location')
    const parent=chosen.parentElement,r=chosen.getBoundingClientRect(),t=parent.getBoundingClientRect()
    if(r.top<t.top||r.bottom>t.bottom)parent.scrollTop+=r.top-t.top-30
  }
  window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(renderToc)}},{passive:true})
  renderToc()
}
/* Widths of unbreakable groups depend on the math font. A scrollable span
   is needed only for expressions (such as matrices) with no TeX breakpoint. */
function fitMath(){
  const article=$('article.article')
  if(!article)return
  const watch=new ResizeObserver(ask)
  let pending=false
  const list=$$('.prose .math-wrap, .sidenote>.katex, .equation-math',article)
  for(const eq of list.filter(el=>el.matches('.sidenote>.katex'))){
    const span=node('span',null,'math-wrap')
    eq.replaceWith(span);span.append(eq)
    list[list.indexOf(eq)]=span
  }
  function ask(){
    if(pending)return
    pending=true
    requestAnimationFrame(()=>{
      pending=false
      const rules=[]
      for(const el of list){
        if(el.classList.contains('equation-math')){
          if(!el.clientWidth)continue
          const wide=el.scrollWidth>el.clientWidth+2
          if(wide!==el.classList.contains('overflow'))rules.push([el,'overflow',wide])
        }else{
          const column=el.closest('li,p,.sidenote,figcaption')||article
          if(!column.clientWidth)continue
          const wide=$$('.katex-html>.base',el).some(e=>e.offsetWidth>column.clientWidth-4)
          if(wide!==el.classList.contains('wide'))rules.push([el,'wide',wide])
        }
      }
      for(const [el,cl,wide] of rules){
        el.classList.toggle(cl,wide)
        if(wide){el.tabIndex=0;el.title='左右滑动查看完整公式'}
        else {el.removeAttribute('tabindex');el.removeAttribute('title')}
      }
    })
  }
  watch.observe(article)
  document.fonts.ready.then(ask)
  document.addEventListener('toggle',ask,true)
  window.addEventListener('resize',ask,{passive:true})
  article.addEventListener('click',ask)
}
fitMath()
