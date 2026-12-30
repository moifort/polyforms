// The contact button, in the footer: on a click its envelope sits back, leaps out of the button and is gone in half a
// second, the mail app opens, and another envelope drops into its place.
{
  const footer = document.getElementById('contact')
  const mail = footer.querySelector('.mail')
  const post = mail.querySelector('.post')
  const button = document.getElementById('lang')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!still) {
    // The button rises when the footer arrives.
    footer.classList.add('moving')
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.6) footer.classList.add('here')
      else if (!entry.isIntersecting) footer.classList.remove('here')
    }, { threshold: [0, 0.6] }).observe(footer)

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const clamp = (value) => Math.min(1, Math.max(0, value))
    const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t) }
    const CROUCH = 90
    const FLIGHT = 400
    // The envelope at a time in ms: it sits back, jumps up out of the button towards us, then veers right
    // and shrinks away.
    const pose = (t, reach) => {
      const back = smooth(t / CROUCH) * (1 - smooth((t - CROUCH) / 130))
      const along = clamp((t - CROUCH) / FLIGHT) ** 1.5
      const size = (1 + 0.95 * Math.sin(Math.PI * Math.min(1, along * 1.25)) ** 0.8) * (1 - 0.1 * back)
      const turn = -12 * back - 22 * smooth(along / 0.3) * (1 - along) + 16 * along
      return {
        transform: `translate(${reach * along ** 1.7 - 4 * back}px,${-0.9 * reach * along ** 0.85 + 2 * back}px) rotate(${turn}deg) scale(${size})`,
        opacity: 1 - smooth((along - 0.72) / 0.28),
      }
    }

    let away = false
    const send = async () => {
      away = true
      const letter = post.firstElementChild
      const total = CROUCH + FLIGHT
      const reach = Math.min(170, innerWidth * 0.36)
      const frames = Array.from({ length: 31 }, (_, i) => pose((i / 30) * total, reach))
      letter.classList.add('sent')
      const gone = letter.animate(frames, { duration: total, fill: 'forwards' })
      // Two faint copies a few ms late: the blur of a fast object.
      for (const [i, opacity] of [0.32, 0.16].entries()) {
        const ghost = letter.cloneNode(true)
        ghost.classList.remove('sent')
        post.append(ghost)
        ghost.animate(frames.map((frame) => ({ ...frame, opacity: frame.opacity * opacity })), { duration: total, delay: 22 * (i + 1), fill: 'both' }).finished.then(() => ghost.remove())
      }
      // The button gives under the leap.
      mail.animate({ scale: [1, 0.95, 1.03, 1], offset: [0, 0.22, 0.6, 1] }, { duration: 460, easing: 'ease-out' })
      await wait(total - 80)
      location.href = mail.href
      await gone.finished
      await wait(380)
      letter.classList.remove('sent')
      gone.cancel()
      await letter.animate([{ opacity: 0, transform: 'translateY(-.8em) rotate(-16deg) scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' }).finished
      away = false
    }
    mail.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      event.preventDefault()
      if (!away) send()
    })

    // The letters of the language button turn over on hover, and once by themselves on arrival.
    const turn = () => {
      for (const [i, letter] of [...button.querySelectorAll('.flap i')].entries())
        letter.animate([{ translate: '0 0', easing: 'cubic-bezier(.5,0,.8,.4)' }, { translate: '0 -40px', offset: 0.4, easing: 'steps(1,end)' }, { translate: '0 40px', offset: 0.401, easing: 'cubic-bezier(.2,.9,.3,1.1)' }, { translate: '0 0' }], { duration: 560, delay: i * 80, fill: 'backwards' })
    }
    button.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') turn() })
    setTimeout(turn, 1600)
  }
}
