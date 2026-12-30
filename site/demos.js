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
  const slide = { duration: 720, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' }
  const clip = (top, radius, bottom = top) => ({ clipPath: `inset(${top}% 0% ${bottom}% 0% round ${radius}px)` })
  // The page left behind shrinks around the island, so the one drawn on its capture stays under the phone's.
  const back = (page, scale, light, reverse) => {
    const steps = [{ transform: 'none', filter: 'brightness(1)', ...clip(0, 33) }, { transform: `scale(${scale})`, filter: `brightness(${light})`, ...clip(0, 38) }]
    for (const step of steps) step.transformOrigin = '50% 3.7%'
    page.animate(reverse ? steps.reverse() : steps, slide)
  }
  // The top of the growing page, with its status bar, shows only once it is in place.
  const grow = (page) => {
    page.animate([{ transform: 'scale(.34)', transformOrigin: '50% 50%' }, { transform: 'none', transformOrigin: '50% 50%' }], slide)
    page.animate([clip(20, 64), { ...clip(7, 36, 0), offset: 0.45 }, clip(0, 33)], { ...slide, easing: 'linear' })
    page.animate([{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1 }], { ...slide, easing: 'linear' })
  }
  const shrink = (page) => {
    page.animate([{ transform: 'none', transformOrigin: '50% 50%' }, { transform: 'scale(.34)', transformOrigin: '50% 50%' }], slide)
    page.animate([clip(0, 33), { ...clip(7, 36, 0), offset: 0.08 }, { ...clip(20, 64), offset: 0.5 }, clip(20, 64)], { ...slide, easing: 'linear' })
    page.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.6 }, { opacity: 0 }], { ...slide, easing: 'linear' })
  }
  // The sheet stops under the status bar.
  const rise = (page, reverse) => {
    const shape = { opacity: 1, clipPath: 'inset(6.7% 0% 0% 0% round 24px 24px 33px 33px)' }
    const steps = [{ transform: 'translateY(95%)', ...shape }, { transform: 'none', ...shape }]
    page.animate(reverse ? steps.reverse() : steps, slide)
  }

  // The card's icon flies to the phone's home screen, then grows into the app, as on iOS.
  const phone = (card, stage, name) => {
    const icon = card.querySelector('.icon img')
    const body = el('div', 'phone', stage)
    const screen = el('div', 'screen', body)
    el('img', 'wallpaper', screen).src = icon.src
    const app = el('div', 'launch', screen)
    const shots = [1, 2, 3].map((n) => {
      const shot = el('img', 'shot', app)
      shot.src = `screens/${name}-${n}.webp`
      shot.alt = ''
      return shot
    })
    el('img', 'splash', app).src = icon.src
    el('i', 'island', screen)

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
      const [home, detail, sheet] = shots
      for (const shot of shots) for (const animation of shot.getAnimations()) animation.cancel()
      if (still) return
      await wait(2900, signal)
      for (;;) {
        // A page opens from the middle, a second one rises from the bottom, then each goes back where it came from.
        back(home, 0.93, 0.4)
        grow(detail)
        await wait(2500, signal)
        back(detail, 0.91, 0.5)
        rise(sheet)
        await wait(2700, signal)
        back(detail, 0.91, 0.5, true)
        rise(sheet, true)
        await wait(1100, signal)
        back(home, 0.93, 0.4, true)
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
