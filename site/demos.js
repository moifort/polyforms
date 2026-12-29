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

  // The card's icon flies to the phone's home screen, then grows into the app, as on iOS.
  const phone = (card, stage, name) => {
    const icon = card.querySelector('.icon img')
    const body = el('div', 'phone', stage)
    const screen = el('div', 'screen', body)
    el('img', 'wallpaper', screen).src = icon.src
    el('i', 'island', screen)
    const app = el('div', 'launch', screen)
    const shots = [1, 2, 3].map((n) => {
      const shot = el('img', 'shot', app)
      shot.src = `screens/${name}-${n}.webp`
      shot.alt = ''
      return shot
    })
    el('img', 'splash', app).src = icon.src

    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect()
      body.style.setProperty('--ry', `${((event.clientX - box.left) / box.width - 0.5) * 16}deg`)
      body.style.setProperty('--rx', `${((event.clientY - box.top) / box.height - 0.5) * -9}deg`)
    })
    return async (signal) => {
      const size = screen.offsetWidth * 0.29
      const left = (screen.offsetWidth - size) / 2
      const top = screen.offsetHeight * 0.3
      const holder = icon.parentElement
      app.style.setProperty('--from', `translate(${left}px,${top}px) scale(${size / screen.offsetWidth})`)
      app.style.setProperty('--crop', `${screen.offsetHeight - screen.offsetWidth}px`)
      const target = body.offsetTop + screen.offsetTop + top + size / 2
      holder.style.setProperty('--fly', `translateY(${target - holder.offsetTop - icon.offsetHeight / 2}px) scale(${size / icon.offsetWidth})`)
      for (const [i, shot] of shots.entries()) shot.className = i ? 'shot' : 'shot now'
      if (still) return
      await wait(3000, signal)
      for (let i = 1; ; i += 1) {
        const [last, next] = [shots[(i - 1) % 3], shots[i % 3]]
        for (const shot of shots) if (shot !== last) shot.className = 'shot'
        next.offsetWidth // the next screen starts from the right edge
        last.className = 'shot before'
        next.className = 'shot now'
        await wait(2100, signal)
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
        draw(time, level)
        requestAnimationFrame(frame)
      }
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
    stage.innerHTML = `<div class="menubar"><canvas width="96" height="36"></canvas><b></b><time>9:41</time></div>
      <div class="popover"><div><span>CPU</span><b></b></div><canvas width="560" height="190"></canvas>
      <div><span>RAM</span><b></b></div><meter min="0" max="16"></meter></div>`
    const [small, large] = stage.querySelectorAll('canvas')
    const [bar, cpu, ram] = stage.querySelectorAll('b')
    const meter = stage.querySelector('meter')
    const load = Array.from({ length: 48 }, (_, i) => 14 + 8 * Math.sin(i / 3) + 5 * Math.sin(i * 1.7))
    let burst = 6
    let memory = 10.8
    const area = (canvas, slide) => {
      const ink = canvas.getContext('2d')
      const { width, height } = canvas
      const step = width / (load.length - 3)
      const y = (value) => height - 3 - (height - 8) * (value / 100)
      ink.clearRect(0, 0, width, height)
      ink.beginPath()
      ink.moveTo(-step, height)
      load.forEach((value, i) => {
        const x = (i - 1 - slide) * step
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
      area(small, 0)
      area(large, 0)
      if (still) return
      let since = performance.now()
      const frame = (time) => {
        if (signal.aborted) return
        while (time - since > 420) {
          since += 420
          if (burst > 0) burst -= 1
          else if (Math.random() < 0.2) burst = 5
          const goal = burst > 0 ? 55 + Math.random() * 38 : 8 + Math.random() * 16
          load.push(load.at(-1) + (goal - load.at(-1)) * 0.5)
          load.shift()
          memory = Math.min(13, Math.max(9.5, memory + (Math.random() - 0.48) * 0.3))
          figures()
        }
        area(small, Math.max(0, (time - since) / 420))
        area(large, Math.max(0, (time - since) / 420))
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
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
      card.classList.add('live')
      run(playing.signal).catch(() => {})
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
