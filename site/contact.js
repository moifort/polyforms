// The contact section: the letters rise and an envelope opens on a letter. A click on it, or on the
// address, closes the envelope, which loops the loop and flies off, then the mail app opens.
{
  const section = document.getElementById('contact')
  const mail = section.querySelector('.mail')
  const envelope = section.querySelector('.envelope')
  const button = document.getElementById('lang')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  // One span per letter; the whole word stays what a screen reader says.
  for (const line of section.querySelectorAll('.letters')) {
    const word = line.textContent
    if (line === mail) line.ariaLabel = word
    const letters = [...word].map((letter, i) => {
      const span = document.createElement('span')
      span.textContent = letter
      span.style.setProperty('--i', i)
      if (line === mail) span.ariaHidden = 'true'
      return span
    })
    line.replaceChildren(...letters)
  }

  if (still) envelope.classList.add('open')
  else {
    const flight = envelope.querySelector('.flight')
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    let away = false
    section.classList.add('moving')
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.35) {
        section.classList.add('here')
        if (!away) envelope.classList.add('open')
      } else if (!entry.isIntersecting && !away) {
        section.classList.remove('here')
        envelope.classList.remove('open')
      }
    }, { threshold: [0, 0.35] }).observe(section)

    // The way out, as keyframes: it leans back, loops the loop, then leaves for the point (x, y). The
    // envelope always points where it goes, and like a plane it slows down at the top of the loop.
    const loop = (x, y, radius) => {
      const steps = 36
      const path = [{ x: 0, y: 0, turn: 0, speed: 0.25 }, { x: -radius * 0.25, y: radius * 0.06, turn: -5, speed: 0.12 }]
      for (let i = 0; i <= steps; i++) {
        const angle = (i / steps) * 2 * Math.PI
        path.push({
          x: radius * (Math.sin(angle) + 0.5 * (i / steps)),
          y: radius * (Math.cos(angle) - 1),
          turn: (-360 * i) / steps,
          speed: 0.72 + 0.28 * Math.cos(angle),
          scale: 1 - (0.28 * i) / steps,
        })
      }
      // A curve that starts flat, as the loop ends, and climbs to the corner.
      const from = path.at(-1).x
      const bend = from + (x - from) * 0.55
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const dx = 2 * (1 - t) * (bend - from) + 2 * t * (x - bend)
        path.push({
          x: (1 - t) ** 2 * from + 2 * t * (1 - t) * bend + t * t * x,
          y: t * t * y,
          turn: -360 + (Math.atan2(2 * t * y, dx) * 180) / Math.PI,
          speed: 1 + 1.4 * t,
          scale: 0.72 - 0.3 * t,
        })
      }
      let time = 0
      const times = path.map((point, i) => {
        const last = path[i - 1]
        return last ? (time += Math.hypot(point.x - last.x, point.y - last.y) / ((point.speed + last.speed) / 2)) : 0
      })
      return path.map(({ x, y, turn, scale = 1 }, i) => ({
        transform: `translate3d(${x}px,${y}px,0) rotate(${turn}deg) scale(${scale})`,
        offset: times[i] / time,
      }))
    }

    const send = async () => {
      away = true
      envelope.classList.remove('open')
      await wait(700) // the letter goes in, the flap comes down
      const { left, top, width } = envelope.getBoundingClientRect()
      const ground = envelope.querySelector('.ground')
      ground.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.5)' }], { duration: 400, delay: 200, fill: 'forwards' })
      for (const [i, wind] of flight.querySelectorAll('.wind').entries())
        wind.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)', offset: 0.2 }, { opacity: 1, transform: 'scaleX(1)', offset: 0.7 }, { opacity: 0, transform: 'scaleX(1.3)' }], { duration: 1500, delay: 320 + i * 50, fill: 'both' })
      const gone = flight.animate(loop(innerWidth - left - width * 0.4, -top - width, width * 0.55), { duration: 2000, fill: 'forwards' })
      await wait(1600)
      location.href = mail.href
      await gone.finished
      await wait(900)
      // Another one is laid down, ready for the next message.
      for (const animation of envelope.getAnimations({ subtree: true })) if (!(animation instanceof CSSTransition)) animation.cancel()
      envelope.animate([{ opacity: 0, transform: 'translateY(-40px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,1.2,.4,1)' })
      await wait(500)
      away = false
      if (section.classList.contains('here')) envelope.classList.add('open')
    }
    for (const link of [envelope, mail])
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return
        event.preventDefault()
        if (!away) send()
      })

    const wave = () => { mail.classList.remove('wave'); mail.offsetWidth; mail.classList.add('wave') }
    mail.addEventListener('animationend', (event) => { if (event.target === mail.lastChild) mail.classList.remove('wave') })
    mail.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') wave() })
    mail.addEventListener('focus', () => { if (mail.matches(':focus-visible')) wave() })

    // The letters of the language button turn over on hover, and once by themselves on arrival.
    const turn = () => {
      for (const [i, letter] of [...button.querySelectorAll('.flap i')].entries())
        letter.animate([{ translate: '0 0', easing: 'cubic-bezier(.5,0,.8,.4)' }, { translate: '0 -40px', offset: 0.4, easing: 'steps(1,end)' }, { translate: '0 40px', offset: 0.401, easing: 'cubic-bezier(.2,.9,.3,1.1)' }, { translate: '0 0' }], { duration: 560, delay: i * 80, fill: 'backwards' })
    }
    button.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') turn() })
    setTimeout(turn, 1600)
  }
}
