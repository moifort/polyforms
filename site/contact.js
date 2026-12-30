// The contact section: the letters rise, the six pieces of glass come together into the P,
// and fly apart again while the address is pointed at, or when the P is touched.
{
  const section = document.getElementById('contact')
  const mail = section.querySelector('.mail')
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

  if (still) section.classList.add('here')
  else {
    section.classList.add('moving', 'apart')
    let timer
    const apart = (ms) => {
      clearTimeout(timer)
      section.classList.add('apart')
      if (ms) timer = setTimeout(() => section.classList.remove('apart'), ms)
    }
    const together = () => { clearTimeout(timer); section.classList.remove('apart') }
    // The pieces are seen apart for a moment, then gather. All stops once the section is off screen.
    new IntersectionObserver(([entry]) => {
      const seen = entry.intersectionRatio >= 0.35
      if (seen && !section.classList.contains('here')) { section.classList.add('here'); apart(900) }
      else if (!entry.isIntersecting) { section.classList.remove('here'); apart() }
    }, { threshold: [0, 0.35] }).observe(section)

    const wave = () => { mail.classList.remove('wave'); mail.offsetWidth; mail.classList.add('wave') }
    mail.addEventListener('animationend', (event) => { if (event.target === mail.lastChild) mail.classList.remove('wave') })
    mail.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { apart(); wave() } })
    mail.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') together() })
    mail.addEventListener('focus', () => { if (mail.matches(':focus-visible')) { apart(1300); wave() } })
    section.querySelector('.shards').addEventListener('click', () => apart(1300))

    // The letters of the language button turn over on hover, and once by themselves on arrival.
    const turn = () => {
      for (const [i, letter] of [...button.querySelectorAll('.flap i')].entries())
        letter.animate([{ translate: '0 0', easing: 'cubic-bezier(.5,0,.8,.4)' }, { translate: '0 -40px', offset: 0.4, easing: 'steps(1,end)' }, { translate: '0 40px', offset: 0.401, easing: 'cubic-bezier(.2,.9,.3,1.1)' }, { translate: '0 0' }], { duration: 560, delay: i * 80, fill: 'backwards' })
    }
    button.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') turn() })
    setTimeout(turn, 1600)
  }
}
