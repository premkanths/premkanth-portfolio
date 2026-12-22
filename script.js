const find = (selector, root = document) => root.querySelector(selector)
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector))

// Browsers can ignore download attributes on local files. Use the PDF viewer there.
if (location.protocol === 'file:') {
  const pdf = find('#about a[download]')
  pdf.removeAttribute('download')
  find('span', pdf).textContent = 'Open résumé'
  find('use', pdf).setAttribute('href', '#doc')
}

// Header and visitor preferences
const root = document.documentElement
const motion = find('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const allowMotion = () => !reduced.matches && !root.classList.contains('still')

function syncMotion() {
  const label = allowMotion() ? 'Pause animations' : 'Resume animations'
  motion.hidden = reduced.matches
  motion.title = label
  motion.setAttribute('aria-label', label)
  if (!allowMotion()) {
    document.getAnimations().forEach(animation => {
      if (animation.id === 'reveal') animation.cancel()
    })
  }
}
motion.onclick = () => {
  const paused = root.classList.toggle('still')
  syncMotion()
  try {
    localStorage.setItem('effects', paused ? 'off' : 'on')
  } catch { /* Keep the current setting in memory. */ }
}
reduced.addEventListener('change', syncMotion)
syncMotion()

const theme = find('#theme')
theme.setAttribute('aria-pressed', String(root.classList.contains('dark')))
function changeTheme() {
  const enabled = root.classList.toggle('dark')
  theme.setAttribute('aria-pressed', String(enabled))
  try {
    localStorage.setItem('theme', enabled ? 'dark' : 'light')
  } catch { /* Keep the choice for this page when storage is unavailable. */ }
}
theme.onclick = () => {
  if (!document.startViewTransition || !allowMotion()) return changeTheme()
  const box = theme.getBoundingClientRect()
  root.style.setProperty('--origin', (box.left + box.width / 2) + 'px ' + (box.top + box.height / 2) + 'px')
  document.startViewTransition(changeTheme)
}

// Only animate the illustrated sky while it is on screen.
const sky = find('.sky')
const stars = find('.stars')
for (let i = 0; i < 36; i++) {
  const star = document.createElement('span')
  star.style.left = (4 + (i * 47.7) % 89) + '%'
  star.style.top = (4 + (i * 21.4) % 88) + '%'
  star.style.animationDelay = (-i * 0.73) + 's'
  stars.append(star)
}
const fireflies = find('.fireflies')
for (let i = 0; i < 22; i++) {
  const spark = document.createElement('i')
  spark.style.left = (3 + (i * 33.9) % 94) + '%'
  spark.style.top = (5 + (i * 17) % 94) + '%'
  spark.style.animationDelay = (-i * 1.23) + 's'
  spark.style.animationDuration = (5 + i % 5) + 's'
  fireflies.append(spark)
}

function reveal(element, delay = 0, distance = 24) {
  if (!allowMotion() || !element.animate) return
  element.getAnimations().filter(animation => animation.id === 'reveal').forEach(animation => animation.cancel())
  const origin = element.matches('article, .courses a') ? ' scale(.965)' : ''
  element.animate([
    { opacity: 0, transform: 'translateY(' + distance + 'px)' + origin },
    { opacity: 1, transform: 'translateY(0)' }
  ], { id: 'reveal', duration: 540, delay, easing: 'cubic-bezier(.2,.75,.19,1)', fill: 'backwards' })
}

// Content stays visible without JavaScript and when motion is disabled.
if ('IntersectionObserver' in window) {
  const ambient = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('offscreen', !entry.isIntersecting)
  })
  ambient.observe(sky)
  ambient.observe(fireflies)
  const observer = new IntersectionObserver(entries => {
    let delay = 0
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const element = entry.target
      observer.unobserve(element)
      if (entry.boundingClientRect.top < innerHeight * .35) continue
      reveal(element, Math.min(delay, 210))
      delay += 65
    }
  })
  all('.heading, #projects, .about > div, #skills h2, .skills-grid, .timeline > div, .schools > div, .courses a, .contact > div, #contactForm')
    .forEach(element => observer.observe(element))
}

// Tilt only the preview, keeping the project text and buttons stationary.
const pointer = matchMedia('(hover:hover) and (pointer:fine)')
for (const tile of all('article, .courses a')) {
  const surface = find('.preview, .certificate', tile)
  let frame
  tile.addEventListener('pointermove', event => {
    if (!allowMotion() || !pointer.matches) return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const bounds = tile.getBoundingClientRect()
      const x = (event.clientX - bounds.left) / bounds.width
      const y = (event.clientY - bounds.top) / bounds.height
      surface.style.setProperty('--rx', (0.5 - y) * 12 + 'deg')
      surface.style.setProperty('--ry', (x - 0.5) * 16 + 'deg')
      surface.style.setProperty('--glow', x * 100 + '% ' + y * 100 + '%')
    })
  })
  tile.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame)
    surface.style.removeProperty('--rx')
    surface.style.removeProperty('--ry')
    surface.style.removeProperty('--glow')
  })
}

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit'
})
function updateTime() {
  const now = new Date()
  const clock = find('#clock')
  clock.dateTime = now.toISOString()
  clock.textContent = formatter.format(now) + ' IST'
}
updateTime()
setInterval(updateTime, 15000)

const menu = find('#menu')
const nav = find('nav')
const header = find('header')
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
  if (open) find('a', nav).focus({ preventScroll: true })
}
menu.onclick = () => setMenu(!nav.classList.contains('open'))
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && nav.classList.contains('open')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false)
})
matchMedia('(max-width:960px)').onchange = () => setMenu(false)

const navigation = all('nav a').map(link => ({link, section: find(link.hash)}))
const progress = find('.reading-progress')
function trackSection() {
  const length = root.scrollHeight - innerHeight
  progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, scrollY / Math.max(length, 1))) + ')'
  header.classList.toggle('solid', scrollY > 18)
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const current = bottom ? navigation.at(-1) :
    navigation.findLast(({section}) => section.getBoundingClientRect().top <= 115)
  for (const item of navigation) {
    if (item === current) item.link.setAttribute('aria-current', 'location')
    else item.link.removeAttribute('aria-current')
  }
}
addEventListener('scroll', trackSection, { passive: true })
addEventListener('resize', trackSection)
if ('ResizeObserver' in window) new ResizeObserver(trackSection).observe(document.body)
trackSection()

// Native horizontal scrolling keeps touch, trackpad and keyboard navigation in sync.
const cards = all('#projects article')
const track = find('#projects')
const filters = find('#filters')
const arrows = find('#project-arrows')
const left = find('#slide-left')
const right = find('#slide-right')
const dots = find('#project-dots')
const range = find('#project-count')
let matches = cards
let capacity = 0
let last = 0
let position = 0

function indicate(index) {
  position = Math.max(0, Math.min(last, index))
  left.disabled = position === 0
  right.disabled = position === last
  Array.from(dots.children).forEach((dot, i) => {
    if (i === position) dot.setAttribute('aria-current', 'true')
    else dot.removeAttribute('aria-current')
  })
  const end = Math.min(position + capacity, matches.length)
  const message = 'Showing projects ' + (position + 1) + ' to ' + end + ' of ' + matches.length
  if (range.textContent !== message) range.textContent = message
}

function slideTo(index, smooth = true) {
  indicate(index)
  track.scrollTo({
    left: matches[position].offsetLeft,
    behavior: smooth && allowMotion() ? 'smooth' : 'instant'
  })
}

function layoutProjects(start) {
  capacity = Number(getComputedStyle(track).getPropertyValue('--visible'))
  last = Math.max(0, matches.length - capacity)
  dots.hidden = arrows.hidden = last === 0
  dots.replaceChildren()
  for (let i = 0; i <= last; i++) {
    const dot = document.createElement('button')
    dot.setAttribute('aria-label', 'Show projects starting with ' + find('h3', matches[i]).textContent)
    dot.setAttribute('aria-controls', 'projects')
    dot.onclick = () => slideTo(i)
    dots.append(dot)
  }
  slideTo(start, false)
}

filters.hidden = false
track.classList.add('enhanced')
layoutProjects(0)
left.onclick = () => slideTo(position - 1)
right.onclick = () => slideTo(position + 1)
track.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const targets = { ArrowLeft: position - 1, ArrowRight: position + 1, Home: 0, End: last }
  if (!Object.hasOwn(targets, event.key)) return
  event.preventDefault()
  track.focus({preventScroll: true})
  slideTo(targets[event.key])
})
// Keep the target during a smooth slide so rapid arrow presses advance multiple cards.
function syncPosition() {
  const step = matches[1]?.offsetLeft
  if (!step) return
  const index = Math.round(track.scrollLeft / step)
  if (index !== position) indicate(index)
}
if ('onscrollend' in track) {
  track.addEventListener('scrollend', syncPosition)
} else {
  let scrollTimer
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer)
    scrollTimer = setTimeout(syncPosition, 120)
  }, { passive: true })
}
addEventListener('resize', () => {
  if (capacity !== Number(getComputedStyle(track).getPropertyValue('--visible'))) layoutProjects(position)
})

filters.onclick = event => {
  const chosen = event.target.closest('button')
  if (!chosen || chosen.getAttribute('aria-pressed') === 'true') return
  for (const button of all('button', filters)) {
    button.setAttribute('aria-pressed', String(button === chosen))
  }
  const category = chosen.dataset.filter
  cards.forEach(card => {
    card.hidden = category !== 'all' && !card.dataset.category.split(' ').includes(category)
  })
  matches = cards.filter(card => !card.hidden)
  layoutProjects(0)
  matches.slice(0, capacity).forEach((card, i) => reveal(card, i * 40, 12))
}

const project = find('#project')
const search = find('#search')
const photo = find('#photo')
const projectHash = card => '#project/' + card.dataset.key
const projectTitle = card => find('h3', card).textContent
let currentProject
let viewerCards = cards
let returnHash = '#portfolio'
let openedFromPage = false

// An unmatched fragment avoids jumping past the card on file:// and hosted pages.
function openProject(card, collection = cards) {
  if (!project.open) {
    viewerCards = collection
    returnHash = location.hash
    openedFromPage = true
    location.hash = projectHash(card)
  } else {
    history.replaceState(null, '', projectHash(card))
    renderProject(card)
  }
}
function renderProject(card) {
  currentProject = card
  const preview = find('.preview', card).cloneNode(true)
  preview.removeAttribute('style')
  find('img', preview).loading = 'eager'
  const title = document.createElement('h2')
  title.id = 'project-title'
  title.textContent = projectTitle(card)
  const links = find('.links', card).cloneNode(true)
  const overview = document.createElement('div')
  overview.className = 'overview'
  overview.dataset.key = card.dataset.key
  overview.append(preview, title, find('.description small', card).cloneNode(true), links)
  const body = find('#project-body')
  find('#position').textContent = 'Project ' + (viewerCards.indexOf(card) + 1) + ' of ' + viewerCards.length
  body.replaceChildren(overview, find('.story', card).cloneNode(true))
  if (project.open) reveal(body, 0, 9)
  if (!project.open) project.showModal()
  project.scrollTop = 0
}
function syncProject() {
  const card = cards.find(item => projectHash(item) === location.hash)
  if (card) {
    if (!viewerCards.includes(card)) viewerCards = cards
    if (search.open) search.close()
    renderProject(card)
  } else if (project.open) {
    project.close()
    openedFromPage = false
    viewerCards = cards
  }
}
function dismissProject() {
  if (openedFromPage) {
    history.back()
  } else {
    history.replaceState(null, '', returnHash)
    project.close()
    find('#portfolio').scrollIntoView()
  }
}
function moveProject(step) {
  const index = viewerCards.indexOf(currentProject)
  openProject(viewerCards[(index + step + viewerCards.length) % viewerCards.length])
}
if (typeof project.showModal === 'function') {
  const openPhoto = find('#open-photo')
  openPhoto.hidden = false
  openPhoto.onclick = () => photo.showModal()
  find('.project-jump').onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    openProject(find('[data-key="edupulse"]'))
  }
  for (const card of cards) {
    const button = document.createElement('button')
    button.innerHTML = '<svg aria-hidden="true"><use href="#icon-next"/></svg>'
    button.className = 'details-button'
    button.setAttribute('aria-label', 'Details for ' + projectTitle(card))
    button.setAttribute('aria-haspopup', 'dialog')
    button.onclick = () => openProject(card, matches)
    find('.card-title', card).append(button)
    find('details', card).hidden = true
  }
  find('#next').onclick = () => moveProject(1)
  find('#previous').onclick = () => moveProject(-1)
  project.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowRight') moveProject(1)
    if (event.key === 'ArrowLeft') moveProject(-1)
  })
  project.addEventListener('cancel', event => {
    event.preventDefault()
    dismissProject()
  })
  addEventListener('hashchange', syncProject)
  syncProject()
  setupSkills()
  setupSearch()
} else {
  find('.project-jump').href = '#portfolio'
}
for (const dialog of [project, search, photo]) {
  const close = () => dialog === project ? dismissProject() : dialog.close()
  find('.dismiss', dialog).onclick = close
  dialog.onclick = event => {
    if (event.target !== dialog) return
    const box = dialog.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) close()
  }
}

function setupSkills() {
  const picker = find('.skill-picker')
  const panels = all('.skill-panel')
  for (const panel of panels) {
    const button = document.createElement('button')
    button.append(...find('h3', panel).cloneNode(true).childNodes)
    button.setAttribute('aria-controls', panel.id)
    button.setAttribute('aria-pressed', String(panel === panels[0]))
    picker.append(button)
    panel.hidden = panel !== panels[0]
    button.onclick = () => {
      if (!panel.hidden) return
      for (const item of panels) item.hidden = item !== panel
      for (const option of picker.children) option.setAttribute('aria-pressed', String(button === option))
      reveal(panel, 0, 10)
    }

    const examples = document.createElement('div')
    examples.className = 'examples'
    const related = panel.dataset.projects.split(' ').map(key => cards.find(card => card.dataset.key === key))
    for (const card of related) {
      const link = document.createElement('button')
      link.setAttribute('aria-haspopup', 'dialog')
      const thumb = find('img', card).cloneNode()
      thumb.alt = ''
      link.append(thumb, projectTitle(card), find('#next svg').cloneNode(true))
      link.onclick = () => openProject(card, related)
      examples.append(link)
    }
    panel.append(examples)
  }
  picker.hidden = false
}

function setupSearch() {
  const trigger = find('#open-search')
  const query = find('#query')
  const results = find('#results')
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const index = []
  function add(title, group, info, action) {
    index.push({title, group, keywords: normalize([title, group, info].join(' ')), action})
  }
  function jump(target) {
    const section = find(target)
    section.tabIndex = -1
    section.focus({preventScroll:true})
    if (location.hash === target) section.scrollIntoView()
    else location.hash = target
  }
  const resume = find('#home .secondary')
  add('View résumé', 'PDF', 'cv', () => resume.click())
  for (const card of cards) {
    add(projectTitle(card), 'Project', find('.story', card).textContent, () => openProject(card))
  }
  for (const {link} of navigation) {
    const info = ['#about', '#contact', '#experience'].includes(link.hash)
      ? find(link.hash).textContent : ''
    add(link.textContent, 'Section', info, () => jump(link.hash))
  }
  for (const panel of all('.skill-panel')) {
    add(find('h3', panel).textContent.trim(), 'Skills', all('li', panel).map(li => li.textContent).join(' '), () => {
      find('[aria-controls="' + panel.id + '"]').click()
      jump('#skills')
    })
  }
  add('Education', 'Section', find('#education').textContent, () => jump('#education'))
  add('Certifications', 'Section', 'courses', () => jump('#certifications'))
  for (const link of all('.courses a, .timeline a')) {
    const label = find('span', link)?.lastChild.textContent || link.textContent.trim()
    add(label, 'Certificate', link.textContent, () => link.click())
  }
  function renderResults() {
    const words = normalize(query.value.trim()).split(/\s+/)
    const matches = index.filter(item => words.every(word => item.keywords.includes(word)))
    results.replaceChildren()
    find('#result-count').textContent = matches.length + ' results'
    if (!matches.length) results.textContent = 'No matches. Try a project name or a skill.'
    for (const item of matches) {
      const option = document.createElement('button')
      const group = document.createElement('small')
      group.textContent = item.group
      option.append(item.title, group)
      option.onclick = () => {
        search.close()
        item.action()
      }
      results.append(option)
    }
    results.scrollTop = 0
  }
  function openSearch() {
    if (project.open || search.open || photo.open) return
    setMenu(false)
    query.value = ''
    renderResults()
    search.showModal()
  }
  trigger.hidden = false
  trigger.onclick = openSearch
  query.oninput = renderResults
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !project.open && !photo.open) {
      event.preventDefault()
      openSearch()
    }
  })
  search.addEventListener('keydown', event => {
    const items = [query, ...all('button', results)]
    const index = items.indexOf(document.activeElement)
    if (event.key === 'Enter' && index === 0) items[1]?.click()
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      items[(index + step + items.length) % items.length].focus()
    }
  })
}

// Contact: use the published Web3Forms configuration, retaining a local email fallback.
const email = find('#email span').textContent
const copy = find('#copy')
if (navigator.clipboard?.writeText) {
  copy.hidden = false
  let copyTimer
  copy.onclick = async () => {
    const notice = find('#copied')
    try {
      await navigator.clipboard.writeText(email)
      notice.textContent = 'Email address copied'
    } catch {
      notice.textContent = 'Select the email address to copy it.'
    }
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => notice.textContent = '', 3000)
  }
}

const form = find('#contactForm')
const statusText = find('output', form)
const draft = find('#draft')
function updateDraft() {
  const data = new FormData(form)
  const body = data.get('message') + '\n\n' + data.get('name') + '\n' + data.get('email')
  draft.href = 'mailto:' + email + '?subject=' + encodeURIComponent(data.get('subject')) +
    '&body=' + encodeURIComponent(body)
}
form.oninput = () => {
  if (draft.hidden) statusText.textContent = ''
  else updateDraft()
}
form.onsubmit = async event => {
  event.preventDefault()
  const button = find('button', form)
  if (button.disabled) return
  const data = new FormData(form)
  if (data.has('botcheck')) return
  if (['name', 'message', 'subject'].some(key => !data.get(key).trim())) {
    statusText.textContent = 'Please complete every field.'
    return
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  button.disabled = true
  draft.hidden = true
  statusText.textContent = 'Sending…'
  const fields = all('label input, textarea', form)
  fields.forEach(field => field.readOnly = true)
  try {
    const response = await fetch(form.action, {
      method: 'POST', body: data, headers: {Accept: 'application/json'}, signal: controller.signal
    })
    if (!response.ok || (await response.json()).success !== true) throw new Error('Delivery not confirmed')
    form.reset()
    statusText.textContent = 'Message sent. Thanks for reaching out!'
    draft.removeAttribute('href')
  } catch {
    statusText.textContent = 'I couldn’t confirm delivery. Your message is still here.'
    updateDraft()
    draft.hidden = false
  } finally {
    clearTimeout(timer)
    fields.forEach(field => field.readOnly = false)
    button.disabled = false
  }
}
