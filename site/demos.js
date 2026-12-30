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
  // A wait that ends takes its listener away: a demo left running for minutes keeps none of them.
  const wait = (ms, signal) =>
    new Promise((resolve, reject) => {
      const stop = () => { clearTimeout(timer); reject(signal.reason) }
      const timer = setTimeout(() => { signal.removeEventListener('abort', stop); resolve() }, ms)
      signal.addEventListener('abort', stop, { once: true })
    })
  // The time at the next frame.
  const nextFrame = (signal) =>
    new Promise((resolve, reject) => {
      requestAnimationFrame((time) => (signal.aborted ? reject(signal.reason) : resolve(time)))
    })

  // Each phone goes through its app as a finger would. A page is pushed from the right over the last one, a
  // sheet rises from the bottom. A tap or a swipe is [x, y] in % of the screen.
  // Only `transform` and `opacity` move inside the app: the graphics chip does all the work, so a phone keeps up.
  const tours = {
    boukin: {
      pages: ['statistics', 'home', 'library', 'book', 'series'],
      sheet: 'player',
      tabs: true,
      async play(ios) {
        await ios.stay(1400)
        await ios.present()
        await ios.stay(1200)
        ios.show('home') // out of sight, under the player
        await ios.dismiss([50, 18])
        await ios.stay(600)
        ios.lower() // down to the tab bar
        await ios.stay(880)
        await ios.push('library', [33, 93])
        await ios.stay(800)
        ios.raise(310)
        await ios.push('book', [47, 73])
        await ios.stay(1100)
        await ios.push('series', [30, 46.7])
        await ios.stay(1300)
        // Back the way it came, then round to the statistics: the tour never leaves the app.
        await ios.pop([9.5, 9.5])
        await ios.stay(500)
        ios.lower()
        await ios.pop([9.5, 9.5])
        await ios.stay(450)
        await ios.tab('home', [16, 93])
        ios.raise(250)
        await ios.stay(1300)
        await ios.push('statistics', [17, 10])
      },
    },
    vinarium: {
      pages: ['1', '2', '3'],
      async play(ios) {
        await ios.stay(1400)
        await ios.push('2', [42, 49])
        await ios.stay(1400)
        await ios.pop([9, 9.6])
        await ios.stay(600)
        await ios.push('3', [89, 67.5])
        await ios.stay(1300)
        await ios.pop()
      },
    },
    shuhari: {
      pages: ['1', '2', '3'],
      async play(ios) {
        await ios.stay(1400)
        await ios.push('2')
        await ios.stay(1200)
        await ios.pop()
        await ios.stay(600)
        await ios.push('3')
        await ios.stay(1200)
        await ios.pop()
      },
    },
  }

  // The card's icon flies to the phone's home screen, then grows into the app, as on iOS.
  const phone = (card, stage, name) => {
    const tour = tours[name]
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
    el('i', 'wallpaper', screen)
    const app = el('div', 'launch', screen)
    const under = el('div', 'under', app)
    const page = (id, parent) => {
      const node = el('div', 'page', parent)
      picture(`screens/${name}-${id}.webp`, 'full', node)
      return { node, shade: el('i', 'shade', node) }
    }
    const pages = Object.fromEntries(tour.pages.map((id) => [id, page(id, under)]))
    // The tab bar is on its own, for it stays in place while the pages slide under it.
    const tabs = tour.tabs && Object.fromEntries(tour.pages.map((id) => [id, picture(`screens/${name}-${id}-tabs.webp`, 'tabbar', under)]))
    const veil = el('i', 'shade', under)
    const sheet = tour.sheet && page(tour.sheet, app).node
    sheet?.classList.add('sheet')
    const splash = picture(icon.src, 'splash', app)
    picture('screens/status.webp', 'status', screen)
    el('i', 'island', screen)
    const finger = el('i', 'finger', screen)
    // Decoded ahead, so that no page is decoded in the middle of a move.
    const ready = Promise.all([...stage.querySelectorAll('img')].map((img) => img.decode().catch(() => {})))

    const stack = [] // the pages open, the last one in front
    let size = [0, 0]
    let low = 0
    const slide = { duration: 540, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' }
    const move = (node, frames, options) => node.animate(frames, { ...slide, ...options })
    const across = (part) => `translate3d(${part}%,0,0)`
    // A page is painted only while it is in the pile: the others cost the graphics chip no memory.
    const paint = (node, on) => { node.style.visibility = on ? 'visible' : 'hidden' }
    const show = (id) => {
      stack.splice(0, stack.length, id)
      for (const key of tour.pages) {
        paint(pages[key].node, key === id)
        move(pages[key].node, [{ transform: across(0), opacity: key === id ? 1 : 0 }], { duration: 0 })
        move(pages[key].shade, [{ opacity: 0 }], { duration: 0 })
        if (tabs) move(tabs[key], [{ opacity: key === id ? 1 : 0 }], { duration: 0 })
      }
    }
    const actions = (signal) => {
      const stay = (ms) => wait(ms, signal)
      const at = ([x, y]) => `translate3d(${(x / 100) * size[0]}px,${(y / 100) * size[1]}px,0)`
      const tap = async (point) => {
        if (!point) return
        const spot = at(point)
        move(finger, [
          { transform: `${spot} scale(1.5)`, opacity: 0 },
          { transform: `${spot} scale(1)`, opacity: 1, offset: 0.4 },
          { transform: `${spot} scale(.8)`, opacity: 1, offset: 0.6 },
          { transform: `${spot} scale(1.25)`, opacity: 0 },
        ], { duration: 520, easing: 'ease-out' })
        await stay(310)
      }
      // The finger goes along with what it drags.
      const drag = (from, to) =>
        move(finger, [{ transform: at(from), opacity: 0 }, { transform: at(from), opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.4 }, { transform: at(to), opacity: 0, offset: 0.62 }, { transform: at(to), opacity: 0 }])
      return {
        stay,
        show,
        // The page behind goes a third of the way out, darker, as in every iOS navigation.
        async push(id, point) {
          paint(pages[id].node, true) // before the tap: it is drawn by the time it slides in
          await tap(point)
          const last = stack.at(-1)
          move(pages[last].node, [{ transform: across(0) }, { transform: across(-30) }])
          move(pages[last].shade, [{ opacity: 0 }, { opacity: 0.35 }])
          move(pages[id].node, [{ transform: across(100), opacity: 1 }, { transform: across(0), opacity: 1 }])
          if (tabs) move(tabs[id], [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' })
          stack.push(id)
          await stay(slide.duration)
        },
        // Back by the button, or by a swipe from the edge.
        async pop(point) {
          await tap(point)
          const id = stack.pop()
          const last = stack.at(-1)
          const options = point ? {} : { duration: 640, easing: 'cubic-bezier(.4,.1,.1,1)' }
          if (!point) drag([3, 58], [82, 56])
          move(pages[id].node, [{ transform: across(0), opacity: 1 }, { transform: across(100), opacity: 1, offset: 0.999 }, { transform: across(100), opacity: 0 }], options)
          move(pages[last].node, [{ transform: across(-30) }, { transform: across(0) }], options)
          move(pages[last].shade, [{ opacity: 0.35 }, { opacity: 0 }], options)
          if (tabs) move(tabs[id], [{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'linear' })
          await stay(options.duration ?? slide.duration)
          paint(pages[id].node, false)
        },
        async present() {
          paint(sheet, true)
          move(under, [{ transform: 'none' }, { transform: 'scale(.92)' }], { duration: 640 })
          move(veil, [{ opacity: 0 }, { opacity: 0.5 }], { duration: 640 })
          move(sheet, [{ transform: 'translate3d(0,100%,0)', opacity: 1 }, { transform: across(0), opacity: 1 }], { duration: 640 })
          await stay(640)
        },
        async dismiss([x, y]) {
          const options = { duration: 700, easing: 'cubic-bezier(.4,.1,.1,1)' }
          drag([x, y], [x, 88])
          move(under, [{ transform: 'scale(.92)' }, { transform: 'none' }], options)
          move(veil, [{ opacity: 0.5 }, { opacity: 0 }], options)
          move(sheet, [{ transform: across(0), opacity: 1 }, { transform: 'translate3d(0,100%,0)', opacity: 1 }], options)
          await stay(options.duration)
          paint(sheet, false)
        },
        // The card shows the top of the phone: the phone slides up to show the foot of its screen, over the buttons.
        lower() {
          const stores = card.querySelector('.stores')
          low = Math.min(0, stores.offsetTop + 14 - body.offsetTop - screen.offsetTop - size[1] * 0.975)
          move(body, [{ translate: '0 0' }, { translate: `0 ${low}px` }], { duration: 760, easing: 'cubic-bezier(.45,0,.15,1)' })
        },
        raise: (delay) => move(body, [{ translate: `0 ${low}px` }, { translate: '0 0' }], { duration: 760, delay, easing: 'cubic-bezier(.45,0,.15,1)' }),
        // Another tab comes at once, as on iOS.
        async tab(id, point) {
          await tap(point)
          show(id)
        },
      }
    }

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
      size = [width, height]
      const side = width * 0.29
      const left = (width - side) / 2
      const top = (height - side) / 2
      const holder = icon.parentElement
      const target = body.offsetTop + screen.offsetTop + top + side / 2
      const fly = `translateY(${target - holder.offsetTop - icon.offsetHeight / 2}px) scale(${side / icon.offsetWidth})` // read before any write
      const from = `translate(${left}px,${top}px) scale(${side / width})`
      if (app.style.getPropertyValue('--from') !== from) {
        app.style.setProperty('--from', from)
        app.style.setProperty('--crop', `${height - width}px`)
        for (const animation of app.getAnimations()) animation.finish() // on the icon at once, not on its way there
      }
      holder.style.setProperty('--fly', fly)
      const moves = (node, options) => node.getAnimations(options).filter((animation) => !(animation instanceof CSSTransition))
      for (const animation of [...moves(under, { subtree: true }), ...(sheet ? moves(sheet, { subtree: true }) : [])]) animation.cancel()
      show(tour.pages[0])
      if (sheet) paint(sheet, false)
      if (still) return
      // Left in the middle of the tour, the app closes from where it is.
      signal.addEventListener('abort', () => {
        const { translate } = getComputedStyle(body)
        for (const node of [finger, body]) for (const animation of moves(node)) animation.cancel()
        if (translate !== 'none') move(body, [{ translate }, { translate: '0 0' }], { duration: 400, fill: 'none' })
      }, { once: true })
      await Promise.all([wait(500, signal), ready])
      const ios = actions(signal)
      for (;;) await tour.play(ios)
    }
  }

  // Dictate as on the Mac: the pill listens, then the clean sentence lands at the cursor.
  const mail = {
    fr: { title: 'Nouveau message', to: 'À :', subject: 'Objet :', topic: 'Les toupies', hello: 'Bonjour Arthur,', text: 'Je voulais te dire que les toupies sont arrivées. On peut les essayer samedi si tu veux.' },
    en: { title: 'New message', to: 'To:', subject: 'Subject:', topic: 'The spinning tops', hello: 'Hi Arthur,', text: 'I wanted to tell you that the spinning tops are here. We can try them on Saturday if you like.' },
  }
  // The app's three waves: colours, frequency, speed, phase and resting centre.
  const waves = [['#14d1cc', '#8cf5eb', 2, 6.6, 2.6, 0.6], ['#1a6bf2', '#80b3ff', 1.5, -4.3, 1.3, 0.5], ['#ed17c7', '#ff80e0', 1, 5.5, 0, 0.4]]
  const dictate = (card, stage) => {
    stage.innerHTML = `<div class="scene voice"></div>
      <div class="compose"><div class="title"><i></i><i></i><i></i><span></span></div>
        <div class="line"><span></span><em>Arthur G.</em></div><div class="line"><span></span><b></b></div>
        <p class="text"></p><div class="pill"><canvas width="188" height="68"></canvas><i class="spinner"></i></div></div>`
    const [title, to, subject] = stage.querySelectorAll('.compose span')
    const topic = stage.querySelector('.compose b')
    const text = stage.querySelector('.text')
    const pill = stage.querySelector('.pill')
    const canvas = stage.querySelector('canvas')
    const ink = canvas.getContext('2d')
    const { width, height } = canvas
    const paints = waves.map(([edge, middle]) => {
      const paint = ink.createLinearGradient(0, 0, width, 0)
      paint.addColorStop(0, edge)
      paint.addColorStop(0.5, middle)
      paint.addColorStop(1, edge)
      return paint
    })
    // Someone talking: syllables as bursts, the three voices moving apart.
    const levels = [0, 0, 0]
    const draw = (time) => {
      const syllable = Math.max(0, Math.sin(time * 9) * 0.6 + Math.sin(time * 13.7) * 0.4)
      const goals = [0.15 + syllable * 0.6 + 0.2 * Math.sin(time * 11 + 2), 0.3 + syllable * 0.8 + 0.15 * Math.sin(time * 7.3 + 1), 0.25 + syllable * 0.9]
      ink.clearRect(0, 0, width, height)
      waves.forEach(([, , frequency, speed, phase, center], n) => {
        levels[n] += (Math.max(0, Math.min(1, goals[n])) - levels[n]) * 0.25
        const amplitude = height * 0.42 * (0.08 + 0.92 * levels[n])
        const warp = Math.log(0.5) / Math.log(center + 0.12 * Math.sin(time * 1.1))
        ink.beginPath()
        for (let x = 0; x <= width; x += 2) {
          const v = (x / width) ** warp
          ink.lineTo(x, height / 2 - amplitude * (4 * v * (1 - v)) ** 1.5 * Math.sin((2 * Math.PI * frequency * x) / width + phase + time * speed))
        }
        ink.strokeStyle = ink.fillStyle = paints[n]
        ink.globalAlpha = 0.16
        ink.fill()
        ink.globalAlpha = 1
        ink.lineWidth = 2.4
        ink.stroke()
      })
    }
    return async (signal) => {
      let listening = false
      const frame = (time) => {
        if (signal.aborted) return
        if (listening) draw(time / 600)
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
      for (;;) {
        const words = mail[document.documentElement.lang === 'en' ? 'en' : 'fr']
        title.textContent = words.title
        to.textContent = words.to
        subject.textContent = words.subject
        topic.textContent = words.topic
        const written = `${words.hello}\n\n`
        text.textContent = still ? written + words.text : written
        pill.className = 'pill'
        listening = false
        if (still) return
        await wait(900, signal)
        pill.classList.add('listens')
        listening = true
        await wait(1900, signal)
        pill.classList.replace('listens', 'reviews')
        listening = false
        await wait(1200, signal)
        pill.classList.remove('reviews')
        // A letter every 16 ms by the clock, written once per frame: a slow frame is caught up, not added.
        const start = await nextFrame(signal)
        for (let shown = 0; shown < words.text.length; ) {
          const count = Math.min(words.text.length, 1 + Math.floor(((await nextFrame(signal)) - start) / 16))
          if (count > shown) text.textContent = written + words.text.slice(0, (shown = count))
        }
        await wait(2800, signal)
      }
    }
  }

  // Minimal Stats as on the Mac: four small charts in the menu bar, and the app's own panel under them.
  const stats = (card, stage) => {
    const icon = (path) => `<svg viewBox="0 0 16 16" aria-hidden="true">${path}</svg>`
    const row = (path, name) => `<div class="row">${icon(path)}<span>${name}</span><b></b></div>`
    stage.innerHTML = `<div class="mac"><div class="bar">
        <span class="menus"><span></span><span></span><span></span></span>
        <span class="widgets">${[36, 36, 9, 22].map((w) => `<canvas width="${w * 2}" height="44" style="width:${w}px"></canvas>`).join('')}</span>
        <svg class="battery" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.4" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="16" height="8" rx="2" fill="currentColor"/><path d="M24 4v4c.9-.3 1.5-1.1 1.5-2S24.9 4.3 24 4Z" fill="currentColor" opacity=".5"/></svg>
        <time>9:41</time></div>
      <div class="panel">
        ${row('<rect x="4" y="4" width="8" height="8" rx="1.5"/><path d="M6 1.500V4M10 1.500V4M6 12v2.500M10 12v2.500M1.5 6H4M1.5 10H4M12 6h2.500M12 10h2.5"/>', 'CPU')}
        ${row('<rect x="1.5" y="4" width="13" height="7.5" rx="1.5"/><path d="M4.5 11.500v2M8 11.500v2M11.5 11.500v2"/>', 'Memory')}
        ${row('<circle cx="8" cy="8" r="6.3"/><path d="M1.7 8h12.600M8 1.700c-4 4-4 8.6 0 12.600M8 1.700c4 4 4 8.6 0 12.6"/>', 'Network')}
        ${row('<path d="M1.5 10 4 4h8l2.5 6v2.500h-13Z M1.5 10h13"/>', 'Disk')}
        <hr><div class="tabs"><span>CPU</span><span>Memory</span><span>Network</span><span>Disk</span></div>
        <div class="task"><span>Xcode</span><i></i></div><div class="task"><span>Safari</span><i></i></div><div class="task"><span>Music</span><i></i></div>
      </div>
      <svg class="cursor" viewBox="0 0 17 24"><path d="M1.5 1.500v17.200l4.1-3.8 2.7 6.3 3-1.3-2.7-6.100h5.700Z" fill="#000" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg></div>`
    const mac = stage.querySelector('.mac')
    const inks = [...stage.querySelectorAll('canvas')].map((canvas) => canvas.getContext('2d'))
    const menus = stage.querySelectorAll('.menus span')
    const values = stage.querySelectorAll('.row b')
    const tasks = stage.querySelectorAll('.task i')
    // Calm readings, with now and then a burst, like a Mac at work.
    const cpu = []
    const down = []
    const up = []
    let burst = 0
    let memory = 0.69
    const read = () => {
      if (burst > 0) burst -= 1
      else if (Math.random() < 0.05) burst = 4
      const before = cpu.at(-1) ?? 18
      cpu.push(before + ((burst ? 45 + Math.random() * 45 : 8 + Math.random() * 14) - before) * 0.45)
      down.push(burst ? 2e6 + Math.random() * 6e6 : 4e4 + Math.random() * 2.6e5)
      up.push(down.at(-1) * (0.08 + Math.random() * 0.2))
      for (const series of [cpu, down, up]) if (series.length > 36) series.shift()
      memory = Math.min(0.82, Math.max(0.6, memory + (Math.random() - 0.5) * 0.01))
    }
    for (let i = 0; i < 36; i += 1) read()
    const area = (ink, series, edge, reach) => {
      ink.beginPath()
      ink.moveTo(0, edge)
      series.forEach((value, i) => ink.lineTo((i / (series.length - 1)) * ink.canvas.width, edge + reach(value)))
      ink.lineTo(ink.canvas.width, edge)
      ink.fill()
    }
    const rate = (value) => (value >= 1e6 ? `${(value / 1e6).toFixed(1)}MB/s` : `${Math.round(value / 1e3)}KB/s`)
    // Drawn as the app draws them, in the menu bar's own colour.
    const show = () => {
      const [load, net, ram, disk] = inks
      for (const ink of inks) {
        ink.clearRect(0, 0, ink.canvas.width, 44)
        ink.fillStyle = '#fff'
      }
      area(load, cpu, 40, (value) => -36 * (value / 100) - 1)
      const peak = Math.sqrt(Math.max(...down, 1e5))
      area(net, up, 4, (value) => (18 * Math.sqrt(value)) / peak)
      area(net, down, 40, (value) => (-18 * Math.sqrt(value)) / peak)
      ram.save()
      ram.beginPath()
      ram.roundRect(2, 4, 14, 36, 6)
      ram.clip()
      ram.globalAlpha = 0.35
      ram.fillRect(0, 0, 18, 44)
      ram.globalAlpha = 1
      ram.fillRect(0, 4 + 36 * (1 - memory), 18, 44)
      ram.restore()
      const part = (turn, alpha) => {
        disk.globalAlpha = alpha
        disk.beginPath()
        disk.moveTo(22, 22)
        disk.arc(22, 22, 17, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * turn)
        disk.fill()
      }
      part(1, 0.35)
      part(280 / 494, 1)
      const now = cpu.at(-1)
      const figures = [`${Math.round(now)}%`, `${(memory * 16).toFixed(1)}GB / 16GB`, `↓ ${rate(down.at(-1))}  ↑ ${rate(up.at(-1))}`, '280GB / 494GB']
      figures.forEach((figure, i) => { values[i].textContent = figure })
      ;[0.52, 0.2, 0.06].forEach((share, i) => { tasks[i].textContent = `${(now * share).toFixed(1)}%` })
    }
    // Drawn once ahead: a canvas gets its surface at its first stroke, which is too late once the Mac is coming in.
    show()
    return async (signal) => {
      const names = document.documentElement.lang === 'en' ? ['Go', 'Window', 'Help'] : ['Aller', 'Fenêtre', 'Aide']
      names.forEach((name, i) => { menus[i].textContent = name })
      mac.className = still ? 'mac open' : 'mac'
      show()
      if (still) return
      const live = (async () => {
        for (;;) {
          await wait(700, signal)
          read()
          show()
        }
      })()
      live.catch(() => {}) // left before the panel opens, it ends with the rest
      // The pointer goes to the four charts and clicks: the panel opens under them.
      await wait(800, signal)
      mac.classList.add('aims')
      await wait(1000, signal)
      mac.classList.add('clicks')
      await wait(130, signal)
      mac.classList.remove('clicks')
      mac.classList.add('open')
      await live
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
  // And one at a time while the page rests, once it has loaded: none is then built in the middle of a scroll.
  // Not on a connection that asks to save data, where a screen is fetched only if its card is reached.
  const rest = window.requestIdleCallback ?? ((task) => setTimeout(task, 250))
  const ahead = () => {
    const card = cards.find((card) => !card.play)
    if (!card) return
    prepare(card)
    near.unobserve(card)
    rest(ahead, { timeout: 1500 })
  }
  const link = navigator.connection
  if (!link?.saveData && !/2g/.test(link?.effectiveType ?? '')) addEventListener('load', () => setTimeout(() => rest(ahead, { timeout: 1500 }), 700))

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
