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
  const details = document.querySelector('#solution')
  if (details) {
    function reveal() {
      const el = document.getElementById(location.hash.slice(1))
      if (el && details.contains(el)) {
        details.open = true
        el.scrollIntoView()
      }
    }
    reveal()
    window.addEventListener('hashchange', reveal)
    let open
    window.addEventListener('beforeprint', () => { open = details.open; details.open = true })
    window.addEventListener('afterprint', () => { details.open = open })
  }
})()
