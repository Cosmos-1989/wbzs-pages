(() => {
  const quiz = document.querySelector('.qb-quiz')
  if (quiz) {
    const keys = Array.from(quiz.querySelectorAll('[aria-pressed]'))
    const check = quiz.querySelector('.qb-check')
    const out = quiz.querySelector('output')
    const selection = () => keys.filter(key => key.getAttribute('aria-pressed') === 'true').map(key => key.textContent).join('')
    for (const key of keys) key.addEventListener('click', () => {
      const active = key.getAttribute('aria-pressed') === 'true'
      if (quiz.dataset.kind === '单选') keys.forEach(k => k.setAttribute('aria-pressed', 'false'))
      key.setAttribute('aria-pressed', String(!active))
      out.textContent = ''
      check.disabled = !selection()
    })
    check.addEventListener('click', () => {
      const correct = selection() === quiz.dataset.answer
      out.classList.toggle('retry', !correct)
      out.textContent = correct ? '回答正确。' : '所选答案有误，可重新选择或展开解析。'
    })
  }
  const form = document.querySelector('.qb-filter')
  if (form) {
    const rows = document.querySelectorAll('.qb-row')
    const packs = document.querySelectorAll('.qb-pack')
    function filter() {
      const params = new URLSearchParams()
      for (const [key, val] of new FormData(form)) if (val.trim()) params.set(key, val.trim())
      const words = (params.get('q') || '').toLowerCase().split(/\s+/)
      let count = 0
      for (const row of rows) {
        row.hidden = !words.every(q => row.dataset.name.toLowerCase().includes(q)) ||
          ['volume','level','kind','source'].some(k => params.has(k) && params.get(k) !== row.dataset[k]) ||
          (params.has('studied') && !row.querySelector('.done'))
        if (!row.hidden) count++
      }
      packs.forEach(p => p.hidden = !p.querySelector('.qb-row:not([hidden])'))
      form.querySelector('output').textContent = count ? '共 ' + count + ' 题' : '没有符合条件的习题'
      const url = new URL(location.href)
      url.search = params.toString()
      if (url.protocol !== 'file:' && url.href !== location.href) history.replaceState(null, '', url)
    }
    for (const [k, value] of new URLSearchParams(location.search)) {
      const field = form.elements.namedItem(k)
      if (!field) continue
      if (field.type === 'checkbox') field.checked = value === '1'
      else field.value = value
    }
    filter()
    form.addEventListener('input', filter)
    form.addEventListener('submit', e => { e.preventDefault(); filter() })
    form.addEventListener('reset', () => requestAnimationFrame(filter))
    window.addEventListener('storage', filter)
    window.addEventListener('pageshow', filter)
  }

  // Put unusually wide, indivisible inline expressions on their own scrollable line.
  const lecture = document.querySelector('.bj .qb-text')
  if (lecture) {
    const spans = [...document.querySelectorAll('.bj .qb-text .katex:not(.katex-display *)')]
    let scheduled = false
    function fit() {
      if (scheduled) return
      scheduled = true
      requestAnimationFrame(() => {
        scheduled = false
        for (const el of spans) {
          const parent = el.parentElement
          if (parent.classList.contains('bj-scroll')) parent.replaceWith(el)
        }
        const wide = spans.filter(el => {
          const area = el.closest('p, figcaption, .qb-sub > span, h3')
          if (!area || !area.clientWidth) return false
          return [...el.querySelectorAll('.katex-html > .base')].some(b => b.offsetWidth > area.clientWidth - 2)
        })
        for (const el of wide) {
          const wrap = document.createElement('span')
          wrap.className = 'bj-scroll'
          wrap.tabIndex = 0
          el.replaceWith(wrap)
          wrap.append(el)
        }
      })
    }
    document.fonts.ready.then(fit)
    document.addEventListener('toggle', fit, true)
    window.addEventListener('resize', fit)
  }
  const solutions = [...document.querySelectorAll('details.qb-solve')]
  if (solutions.length) {
    function reveal() {
      const el = document.getElementById(location.hash.slice(1))
      const parent = el?.closest('details.qb-solve')
      if (parent) {
        parent.open = true
        el.scrollIntoView()
      }
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    let states
    window.addEventListener('beforeprint', () => {
      states = solutions.map(el => el.open)
      for (const el of solutions) el.open = true
    })
    window.addEventListener('afterprint', () => {
      if (states) solutions.forEach((el,i) => el.open = states[i])
    })
  }
})()
