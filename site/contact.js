// The contact section: the letters rise and an envelope opens on a letter. A click on it, or on the
// address, closes the envelope and sends it off, then the mail app opens.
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

    const send = async () => {
      away = true
      envelope.classList.remove('open')
      await wait(700) // the letter goes in, the flap comes down
      // It leans back, then leaves for the top right corner of the window.
      const { left, top, width } = envelope.getBoundingClientRect()
      const x = innerWidth - left - width * 0.4
      const y = -top - width * 0.5
      const at = (dx, dy, turn, scale) => `translate3d(${dx}px,${dy}px,0) rotate(${turn}deg) scale(${scale})`
      const ground = envelope.querySelector('.ground')
      ground.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.5)' }], { duration: 500, delay: 260, fill: 'forwards' })
      for (const [i, wind] of flight.querySelectorAll('.wind').entries())
        wind.animate([{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)', offset: 0.4 }, { opacity: 0, transform: 'scaleX(1.3)' }], { duration: 620, delay: 380 + i * 50, fill: 'both' })
      const gone = flight.animate([
        { transform: at(0, 0, 0, 1), easing: 'cubic-bezier(.3,0,.3,1)' },
        { transform: at(-26, 16, -9, 0.96), offset: 0.3, easing: 'cubic-bezier(.6,0,.9,.6)' },
        { transform: at(x * 0.42, y * 0.3, -20, 0.8), offset: 0.7, easing: 'cubic-bezier(.2,.4,.6,1)' },
        { transform: at(x, y, -34, 0.4) },
      ], { duration: 1150, fill: 'forwards' })
      await wait(900)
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
