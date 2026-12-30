// The contact section: the letters rise and an envelope opens on a letter. A click on it, or on the
// address, closes the envelope, which loops the loop and flies off, then the mail app opens.
//
// The way out is computed, not drawn: every movement below is a function of time, sampled into
// keyframes, so that the browser plays it without this script.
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
    let seen = false
    // Out of sight the envelope is shut and its letter still: nothing moves where no one looks.
    const settle = () => {
      section.classList.toggle('here', seen)
      envelope.classList.toggle('open', seen)
    }
    section.classList.add('moving')
    new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.35) seen = true
      else if (!entry.isIntersecting) seen = false
      else return
      if (!away) settle()
    }, { threshold: [0, 0.35] }).observe(section)

    const part = (name) => envelope.querySelector(name)
    const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))
    const smooth = (value) => { const t = clamp(value); return t * t * (3 - 2 * t) }

    // A movement: `frame` gives the styles at a time in ms, one sample every 60th of a second.
    const sample = (duration, frame) => {
      const count = Math.ceil(duration / 16.7)
      return Array.from({ length: count + 1 }, (_, i) => frame((i / count) * duration))
    }
    const play = (element, duration, frame, delay = 0) =>
      element.animate(Array.isArray(frame) ? frame : sample(duration, frame), { duration, delay, fill: 'both' })

    // A fall from 1 to 0 in `time` ms, then rebounds, each [height, time].
    const fall = (time, ...rebounds) => (t) => {
      if (t < time) return 1 - (t / time) ** 2
      let start = time
      for (const [height, length] of rebounds) {
        const u = (t - start) / length
        if (u < 1) return height * 4 * u * (1 - u)
        start += length
      }
      return 0
    }
    // The envelope gives under a blow at `start`, and springs back.
    const blow = (t, start) => (t < start ? 0 : Math.exp((start - t) / 70) * Math.sin((t - start) / 32))

    // The letter gets a little lift, then drops in; the flap falls on it, bounces, and stays shut.
    const LANDED = 400
    const SHUT = 760
    const CLOSED = 980
    const close = () => {
      const height = part('.letter').offsetHeight
      const from = new DOMMatrix(getComputedStyle(part('.letter')).transform).f / height
      play(part('.letter'), CLOSED, (t) => {
        const y = t < 150 ? from - 0.05 * smooth(t / 150) : (from - 0.05) * (1 - clamp((t - 150) / (LANDED - 150)) ** 2)
        return { transform: `translateY(${y * 100}%) rotate(${-1.6 * Math.sin(clamp(t / LANDED) * Math.PI)}deg)` }
      })
      const drop = fall(SHUT - 330, [0.13, 130], [0.03, 70])
      const angle = (t) => 180 * (t < 330 ? 1 : drop(t - 330))
      const hinge = (degrees) => `perspective(40em) rotateX(${degrees}deg)`
      play(part('.flap-inside'), CLOSED, (t) => ({ transform: hinge(Math.max(90, angle(t))), opacity: angle(t) > 90 ? 1 : 0 }))
      play(part('.flap-outside'), CLOSED, (t) => ({ transform: hinge(Math.min(90, angle(t))), opacity: angle(t) > 90 ? 0 : 1 }))
      for (const dim of envelope.querySelectorAll('.dim'))
        play(dim, CLOSED, (t) => ({ opacity: 0.26 * Math.sin((angle(t) * Math.PI) / 180) }))
    }

    // The flight, for an envelope `size` wide leaving for the corner (x, y): its path is stepped like that
    // of a plane. It gives up speed as it climbs and gets it back on the way down, and it never turns
    // sharply: the curve tightens, holds, tightest at the top, and loosens towards the corner.
    const fly = (size, x, y) => {
      const step = size / 80
      const out = 2 * Math.PI + clamp(Math.atan2(-y, x), 0.45, 1.1)
      const release = 2 * Math.PI - 0.55
      const points = []
      let [px, py, heading, length, time, free] = [0, 0, 0, 0, 0, 0]
      while (points.length < 4000 && px < x + size && py > y - size) {
        const push = 0.03 + 0.97 * smooth(length / (size * 0.5))
        const speed = Math.sqrt(clamp(push + 0.62 * (py / size) + 0.55 * (free / size), 0.03, 9))
        points.push({ time, x: px, y: py, heading, speed, free: free / size })
        time += step / speed
        length += step
        const bend = 1 / (size * (0.52 + 0.14 * Math.cos(heading)))
        if (heading < release) heading += step * bend * smooth(length / (size * 0.7))
        else {
          heading += step * bend * Math.sqrt(Math.max(0, out - heading) / (out - release))
          free += step
        }
        px += step * Math.cos(heading)
        py -= step * Math.sin(heading)
      }
      return points
    }

    const send = async () => {
      away = true
      const clicked = performance.now()
      close()
      const { left, top, width } = envelope.getBoundingClientRect()
      const points = fly(width, innerWidth - left - width / 2, -top - width / 3)
      const pace = 1500 / points.at(-1).time // the flight lasts 1.5 s, whatever the window
      const crouch = 230
      const at = (t) => points.find((point) => point.time * pace >= t) ?? points.at(-1)

      // Asked for by the envelope, its light, its shadow and its four copies: worked out once per instant.
      const poses = new Map()
      const attitude = (t) => poses.get(t) ?? poses.set(t, stance(t)).get(t)
      const stance = (t) => {
        const point = at(t - crouch)
        const { heading, free } = point
        // It sits back before the jump, and lets go of that pose in the first moments of the flight.
        const back = smooth(t / crouch) * (1 - smooth((t - crouch) / 200))
        const flying = smooth((t - crouch) / 260)
        const flutter = flying * Math.sin(t / 34) * 3.2 * point.speed
        return {
          x: point.x - width * 0.09 * back,
          y: point.y + width * 0.035 * back,
          turn: (-heading * 180) / Math.PI - 7 * back,
          tilt: 30 * Math.sin(heading / 2) * (heading < 2 * Math.PI ? 1 : 0.6) + flutter,
          roll: flying * -20 * Math.sin(heading) + flutter * 0.7,
          size: (1 + 0.1 * Math.sin(Math.min(heading, 2 * Math.PI) / 2) - 0.2 * smooth(heading / 6)) * (1 - 0.42 * smooth(free / 4)),
          squash: 0.05 * back,
        }
      }
      const pose = (t) => {
        const { x, y, turn, tilt, roll, size, squash } = attitude(t)
        return { transform: `translate3d(${x}px,${y}px,0) perspective(${width * 3.2}px) rotateZ(${turn}deg) rotateX(${tilt}deg) rotateY(${roll}deg) scale(${size * (1 + squash)},${size * (1 - squash)})` }
      }
      const total = crouch + 1500

      play(flight, CLOSED, (t) => {
        const hit = blow(t, LANDED) * 0.5 + blow(t, SHUT)
        return { transform: `translateY(${hit * 2.4}%) scale(${1 + hit * 0.022},${1 - hit * 0.045})` }
      })
      // The flight is worked out while the envelope closes, which the browser plays by itself: when it
      // takes off, every frame is ready, and none is late on a slow device.
      await wait(120)
      const path = sample(total, pose)
      const light = sample(total, (t) => {
        const { turn, tilt } = attitude(t)
        return { opacity: 0.05 * (1 - Math.cos((turn * Math.PI) / 180)) + 0.0014 * Math.abs(tilt) }
      })
      // Its shadow stays on the ground: it follows, spreads and fades as the envelope climbs.
      const shadow = sample(total, (t) => {
        const { x, y } = attitude(t)
        const height = Math.max(0, -y / width)
        return { transform: `translateX(${x}px) scale(${1 + height * 0.5},${1 + height * 0.3})`, opacity: clamp(1 - height * 1.25) ** 2 }
      })
      // A few faint copies a few ms late: the blur of a fast object.
      const blur = [0.3, 0.22, 0.15, 0.08].map((opacity) => path.map((frame, i) => ({ ...frame, opacity: opacity * smooth(((i / (path.length - 1)) * total - crouch) / 200) })))
      await wait(CLOSED - (performance.now() - clicked))
      const gone = play(flight, total, path)
      play(part('.light'), total, light)
      play(part('.ground'), total, shadow)
      const ghosts = blur.map((frames, i) => {
        const ghost = document.createElement('i')
        ghost.className = 'ghost'
        flight.before(ghost)
        play(ghost, total, frames, 8 * (i + 1))
        return ghost
      })

      await wait(total - 330)
      location.href = mail.href
      await gone.finished
      envelope.classList.remove('open')
      await wait(1000)
      for (const ghost of ghosts) ghost.remove()
      for (const animation of envelope.getAnimations({ subtree: true })) if (!(animation instanceof CSSTransition)) animation.cancel()
      // Another one drops on the ground, ready for the next message.
      const drop = fall(300, [0.16, 210], [0.03, 100])
      play(part('.ground'), 700, (t) => ({ opacity: clamp(1 - drop(t)) ** 2, transform: `scale(${1 + drop(t) * 0.4})` }))
      await play(flight, 700, (t) => {
        const hit = blow(t, 300)
        return { opacity: smooth(t / 160), transform: `translateY(${-drop(t) * 62 + hit * 3}%) rotate(${-5 * drop(t)}deg) scale(${1 + hit * 0.03},${1 - hit * 0.06})` }
      }).finished
      for (const animation of envelope.getAnimations({ subtree: true })) if (!(animation instanceof CSSTransition)) animation.cancel()
      away = false
      settle()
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
