// Each app card plays its own demo: an iPhone that opens the app, a dictation, the Mac's live figures.
// With a mouse it plays on hover, with a finger when the card reaches the middle of the screen.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = (tag, className, parent) => {
    const node = document.createElement(tag)
    if (className) node.className = className
    parent?.append(node)
    return node
  }
  const wait = (ms, signal) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, ms)
      signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
    })

  // A page of the app opens as on iOS: it grows from the middle, or rises from the bottom over the last one.
  // Only `transform` and `opacity` move here: the graphics chip does all the work, so a phone keeps up.
  const slide = { duration: 720, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' }
  const play = (node, steps, reverse, options) => node.animate(reverse ? [...steps].reverse() : steps, { ...slide, ...options })
  const rest = 'translateZ(0)'
  // The page left behind shrinks around the island (see its transform-origin) and darkens.
  const back = ({ page, shade }, scale, dark, reverse) => {
    play(page, [{ transform: rest }, { transform: `${rest} scale(${scale})` }], reverse)
    play(shade, [{ opacity: 0 }, { opacity: dark }], reverse)
  }
  // The growing page takes over the status bar only once it is in place.
  const grow = ({ page, card, full }) => {
    play(page, [{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1 }], false, { easing: 'linear' })
    play(card, [{ transform: `${rest} scale(.34)` }, { transform: rest }])
    play(full, [{ opacity: 0 }, { opacity: 1 }], false, { duration: 260, delay: 460, easing: 'linear' })
  }
  const shrink = ({ page, card, full }) => {
    play(full, [{ opacity: 1 }, { opacity: 0 }], false, { duration: 60, easing: 'linear' })
    play(card, [{ transform: rest }, { transform: `${rest} scale(.34)` }])
    play(page, [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], false, { easing: 'linear' })
  }
  const rise = ({ page }, reverse) => play(page, [{ transform: 'translate3d(0,101%,0)' }, { transform: rest }], reverse)

  // The card's icon flies to the phone's home screen, then grows into the app, as on iOS.
  const phone = (card, stage, name) => {
    const icon = card.querySelector('.icon img')
    const body = el('div', 'phone', stage)
    const screen = el('div', 'screen', body)
    const picture = (src, className, parent) => {
      const img = el('img', className, parent)
      img.alt = ''
      img.decoding = 'async'
      img.src = src
      return img
    }
    picture(`screens/${name}-bg.webp`, 'wallpaper', screen)
    const app = el('div', 'launch', screen)
    const view = (n, inCard, whole) => {
      const page = el('div', 'page', app)
      const src = `screens/${name}-${n}.webp`
      const card = inCard && picture(src, 'card', page)
      const full = whole && picture(src, 'full', page)
      return { page, card, full, shade: el('i', 'shade', page) }
    }
    const [home, detail, sheet] = [view(1, false, true), view(2, true, true), view(3, true, false)]
    detail.page.classList.add('unseen')
    sheet.page.classList.add('below')
    picture(icon.src, 'splash', app)
    el('i', 'island', screen)
    // Decoded ahead, so that no page is decoded in the middle of a move.
    const ready = Promise.all([...stage.querySelectorAll('img')].map((img) => img.decode().catch(() => {})))

    // The card is measured once per scroll position, not at every move of the mouse.
    let box = null
    let measured = null
    card.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return
      if (measured !== scrollY) [box, measured] = [card.getBoundingClientRect(), scrollY]
      body.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 16}deg`)
      body.style.setProperty('--rx', `${((event.clientY - box.top) / box.height - 0.5) * -9}deg`)
    })
    return async (signal) => {
      const [width, height] = [screen.offsetWidth, screen.offsetHeight]
      const size = width * 0.29
      const left = (width - size) / 2
      const top = (height - size) / 2
      const holder = icon.parentElement
      const target = body.offsetTop + screen.offsetTop + top + size / 2
      const fly = `translateY(${target - holder.offsetTop - icon.offsetHeight / 2}px) scale(${size / icon.offsetWidth})` // read before any write
      const from = `translate(${left}px,${top}px) scale(${size / width})`
      if (app.style.getPropertyValue('--from') !== from) {
        app.style.setProperty('--from', from)
        app.style.setProperty('--crop', `${height - width}px`)
        for (const animation of app.getAnimations()) animation.finish() // on the icon at once, not on its way there
      }
      holder.style.setProperty('--fly', fly)
      for (const { page } of [home, detail, sheet]) for (const animation of page.getAnimations({ subtree: true })) animation.cancel()
      if (still) return
      await Promise.all([wait(2900, signal), ready])
      for (;;) {
        // A page opens from the middle, a second one rises from the bottom, then each goes back where it came from.
        back(home, 0.93, 0.6)
        grow(detail)
        await wait(2500, signal)
        back(detail, 0.91, 0.5)
        rise(sheet)
        await wait(2700, signal)
        back(detail, 0.91, 0.5, true)
        rise(sheet, true)
        await wait(1100, signal)
        back(home, 0.93, 0.6, true)
        shrink(detail)
        await wait(1900, signal)
      }
    }
  }

  // Words in braces are the ones the review takes out.
  const speech = {
    fr: '{euh donc en fait je} je voulais te dire que {la} la réunion est décalée à mardi',
    en: '{um so basically I} I wanted to tell you that {the} the meeting has moved to Tuesday',
  }
  const dictate = (card, stage) => {
    const page = el('div', 'note', stage)
    page.innerHTML = '<span class="lights"><i></i><i></i><i></i></span>'
    const text = el('p', 'said', page)
    const pill = el('div', 'pill', stage)
    el('kbd', '', pill).textContent = '⌃'
    const canvas = el('canvas', '', pill)
    canvas.width = 220
    canvas.height = 60
    const ink = canvas.getContext('2d')
    const waves = [['#ed17c7', 1, 0], ['#3b82f6', 1.35, 2], ['#22d3ee', 0.8, 4]]
    const draw = (time, level) => {
      ink.clearRect(0, 0, 220, 60)
      ink.lineWidth = 3
      for (const [color, speed, shift] of waves) {
        ink.strokeStyle = color
        ink.beginPath()
        for (let x = 0; x <= 220; x += 4) {
          const middle = Math.sin((Math.PI * x) / 220) ** 2
          const beat = 0.68 + 0.32 * Math.sin(time / 210 + shift)
          ink.lineTo(x, 30 + Math.sin(x / 17 + (time / 130) * speed + shift) * 27 * middle * beat * level)
        }
        ink.stroke()
      }
    }
    return async (signal) => {
      let level = 0
      let target = 0
      const frame = (time) => {
        if (signal.aborted) return
        level += (target - level) * 0.12
        if (level > 0.004) draw(time, level) // silent, the line stays flat
        requestAnimationFrame(frame)
      }
      draw(0, 0)
      requestAnimationFrame(frame)
      for (;;) {
        text.replaceChildren()
        text.className = 'said'
        let spare = false
        const words = speech[document.documentElement.lang === 'en' ? 'en' : 'fr'].split(' ').map((word) => {
          if (word.startsWith('{')) spare = true
          const span = document.createElement('span')
          span.textContent = `${word.replace(/[{}]/g, '')} `
          if (spare) span.className = 'spare'
          if (word.endsWith('}')) spare = false
          return span
        })
        const kept = words.filter((word) => !word.className)
        if (!still) {
          await wait(650, signal)
          pill.classList.add('held')
          target = 1
          await wait(350, signal)
          for (const word of words) {
            text.append(word)
            await wait(95 + word.textContent.length * 14, signal)
          }
          await wait(250, signal)
          pill.classList.remove('held')
          target = 0
          text.classList.add('reviewed')
          await wait(850, signal)
          for (const word of words) if (word.className) word.style.width = `${word.offsetWidth}px`
          text.offsetWidth
          text.classList.add('trimmed')
          await wait(420, signal)
        }
        text.replaceChildren(...kept)
        const [first] = kept
        first.textContent = first.textContent[0].toUpperCase() + first.textContent.slice(1)
        kept.at(-1).textContent = `${kept.at(-1).textContent.trim()}.`
        text.classList.add('clean')
        if (still) return
        await wait(2600, signal)
      }
    }
  }

  const stats = (card, stage) => {
    stage.innerHTML = `<div class="menubar"><span class="plot"><canvas width="98" height="36"></canvas></span><b></b><time>9:41</time></div>
      <div class="popover"><div><span>CPU</span><b></b></div><span class="plot"><canvas width="572" height="190"></canvas></span>
      <div><span>RAM</span><b></b></div><meter min="0" max="16"></meter></div>`
    const [small, large] = stage.querySelectorAll('canvas')
    const [bar, cpu, ram] = stage.querySelectorAll('b')
    const meter = stage.querySelector('meter')
    const load = Array.from({ length: 48 }, (_, i) => 14 + 8 * Math.sin(i / 3) + 5 * Math.sin(i * 1.7))
    let burst = 6
    let memory = 10.8
    // The curve is drawn once per reading, one step wider than its window, then slides by that step.
    const area = (canvas) => {
      const ink = canvas.getContext('2d')
      const { width, height } = canvas
      const step = width / (load.length - 2)
      const y = (value) => height - 3 - (height - 8) * (value / 100)
      ink.clearRect(0, 0, width, height)
      ink.beginPath()
      ink.moveTo(-step, height)
      load.forEach((value, i) => {
        const x = (i - 1) * step
        const before = load[Math.max(0, i - 1)]
        ink.bezierCurveTo(x - step / 2, y(before), x - step / 2, y(value), x, y(value))
      })
      ink.lineTo(width + step, height)
      ink.closePath()
      ink.fillStyle = '#1d1d1f'
      ink.fill()
    }
    const figures = () => {
      const now = Math.round(load.at(-2))
      bar.textContent = cpu.textContent = `${now} %`
      ram.textContent = `${memory.toFixed(1)} / 16 GB`
      meter.value = memory
    }
    return async (signal) => {
      figures()
      area(small)
      area(large)
      if (still) return
      let start = null
      for (;;) {
        const slides = [small, large].map((canvas) =>
          canvas.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${-100 / (load.length - 2)}%,0,0)` }], { duration: 420, fill: 'forwards' }),
        )
        await slides[0].ready
        start = start === null || slides[0].startTime - start > 500 ? slides[0].startTime : start + 420
        for (const slide of slides) slide.startTime = start
        await Promise.all([slides[0].finished, wait(0, signal)])
        if (signal.aborted) return
        if (burst > 0) burst -= 1
        else if (Math.random() < 0.2) burst = 5
        const goal = burst > 0 ? 55 + Math.random() * 38 : 8 + Math.random() * 16
        load.push(load.at(-1) + (goal - load.at(-1)) * 0.5)
        load.shift()
        memory = Math.min(13, Math.max(9.5, memory + (Math.random() - 0.48) * 0.3))
        figures()
        area(small)
        area(large)
      }
    }
  }

  const demos = { dictate, stats }
  const cards = [...document.querySelectorAll('.app[data-demo]')]
  const prepare = (card) => {
    if (card.play) return
    const stage = el('div', 'demo')
    stage.setAttribute('aria-hidden', 'true')
    card.prepend(stage)
    const name = card.dataset.demo
    const run = (demos[name] ?? phone)(card, stage, name)
    let playing = null
    card.play = () => {
      if (playing) return
      playing = new AbortController()
      run(playing.signal).catch(() => {}) // first: it sets where the app grows from
      card.classList.add('live')
    }
    card.stop = () => {
      playing?.abort()
      playing = null
      card.classList.remove('live')
    }
  }

  // The screens load a little before the cards come into view.
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) { prepare(target); near.unobserve(target) }
  }, { rootMargin: '500px' })
  for (const card of cards) near.observe(card)

  if (matchMedia('(hover: hover)').matches)
    for (const card of cards) {
      card.addEventListener('pointerenter', () => { prepare(card); card.offsetWidth; card.play() })
      card.addEventListener('pointerleave', () => card.stop())
      card.addEventListener('focusin', (event) => { if (event.target.matches(':focus-visible')) { prepare(card); card.offsetWidth; card.play() } })
      card.addEventListener('focusout', (event) => { if (!card.contains(event.relatedTarget)) card.stop() })
    }
  else if (!still) {
    // Long enough at the middle for the name to be read first.
    const timers = new Map()
    const middle = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        clearTimeout(timers.get(target))
        if (isIntersecting) timers.set(target, setTimeout(() => { prepare(target); target.offsetWidth; target.play() }, 900))
        else target.stop?.()
      }
    }, { rootMargin: '-50% 0px -49% 0px' })
    for (const card of cards) middle.observe(card)
  }
}
