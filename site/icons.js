// The dock's icons play a short scene under the mouse: the book's pages turn over its ribbon, a bottle fills
// the glass, the flask is stirred, the voice waves move, and a pie chart becomes bars, then the curve. Each
// scene is drawn over its icon, cut to its outline, and ends on the icon's own picture.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const steps = (count) => Array.from({ length: count }, (_, i) => i / (count - 1))
  const mix = (from, to, t) => from + (to - from) * t
  const between = (from, to, t) => [mix(from[0], to[0], t), mix(from[1], to[1], t)]
  const span = (time, start, length) => Math.min(1, Math.max(0, (time - start) / length))
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
  const settle = (t) => 1 - (1 - t) ** 3
  const trace = (shape) => `M${shape.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`
  const tone = (from, to, t) => `rgb(${from.map((channel, i) => Math.round(mix(channel, to[i], t))).join(',')})`

  // A page of the book lying on the right, as the icon draws it: how far from the fold, then how high.
  const head = (d) => 20.3 + 8.7 * Math.max(0, 1 - d / 20) ** 2.2
  const foot = (d) => 68.2 + 9.3 * Math.max(0, 1 - d / 22) ** 2.2
  const corner = steps(5).map((u) => (u * Math.PI) / 2)
  const page = [
    ...steps(9).map((u) => [u * 25.2, head(u * 25.2)]),
    ...corner.slice(1).map((a) => [25.2 + 4.5 * Math.sin(a), 24.8 - 4.5 * Math.cos(a)]),
    ...corner.map((a) => [25.2 + 4.5 * Math.cos(a), 63.7 + 4.5 * Math.sin(a)]),
    ...steps(9).slice(1).map((u) => [(1 - u) * 25.2, foot((1 - u) * 25.2)]),
  ]
  // Where a point of the page shows once the page has turned by an angle. The paper bends: near the fold
  // it lags behind its edge. What rises comes towards the eye, so it shows higher and larger.
  const lag = (angle) => angle - 0.6 * Math.sin(angle)
  const turn = ([d, y], angle, height) => {
    const u = d / 29.7
    const x = 29.7 * (u * (1 - u) * Math.cos(lag(angle)) + u * u * Math.cos(angle))
    const z = 29.7 * (u * (1 - u) * Math.sin(lag(angle)) + u * u * Math.sin(angle)) * height
    return [50 + x, 47 + (y - 47) * (1 + 0.004 * z) - 0.3 * z]
  }
  const book = (svg) => {
    const [right, left] = svg.querySelectorAll('.right,.left')
    // Drawn from the last page to the first, which lies on top of the right-hand pile.
    const leaves = [...svg.querySelectorAll('.leaf')].reverse()
    const paper = leaves.map((_, i) => svg.querySelector(`#book-paper${i}`))
    const ribbon = svg.querySelector('.ribbon')
    const turned = leaves.map(() => false)
    return (time) => {
      leaves.forEach((leaf, i) => {
        const angle = Math.PI * ease(span(time, 100 + i * 240, 620))
        const [up, over] = [Math.sin(angle), angle > Math.PI / 2]
        leaf.style.display = angle > 0 && angle < Math.PI ? '' : 'none'
        // A page that has passed the fold lies over those turned before it.
        if (over !== turned[i]) (over ? left.append(leaf) : right.prepend(leaf))
        turned[i] = over
        const [shadow, sheet] = leaf.children
        shadow.setAttribute('d', trace(page.map((point) => { const [x, y] = turn(point, angle, 0); return [x + 1.4 * up, y + 1.9 * up] })))
        shadow.setAttribute('opacity', 0.34 * up)
        sheet.setAttribute('d', trace(page.map((point) => turn(point, angle, 1))))
        sheet.setAttribute('stroke-opacity', Math.min(1, 3 * up) * 0.85)
        // The paper darkens towards the fold, and its back is in its own shade.
        paper[i].setAttribute('x1', over ? 1 : 0)
        paper[i].setAttribute('x2', over ? 0 : 1)
        paper[i].firstChild.setAttribute('stop-color', tone([233, 235, 240], over ? [178, 185, 201] : [192, 198, 212], up))
        paper[i].lastChild.setAttribute('stop-color', tone([255, 255, 255], over ? [228, 231, 239] : [244, 246, 250], up))
      })
      // The ribbon lies on the first page and goes over with it, under the pages. It is laid back on the last.
      const laid = span(time, 1360, 380)
      const lean = laid ? (Math.PI / 2) * (1 - settle(laid)) : lag(Math.PI * ease(span(time, 100, 620)))
      const [across, up] = [Math.cos(lean), Math.sin(lean)]
      ribbon.style.display = across > 0.01 ? '' : 'none'
      ribbon.setAttribute('transform', `matrix(${across.toFixed(4)} ${(-0.3 * up).toFixed(4)} 0 1 ${(50 * (1 - across)).toFixed(3)} ${(15 * up).toFixed(3)})`)
    }
  }

  // Minimal Stats' three charts are five shapes that never leave the screen: slices, then bars, then the
  // five lengths of the curve. Each shape is four sides of twenty-four points, so that one can slide into the next.
  const heights = [18, 30, 46, 26, 22]
  const side = (at) => Array.from({ length: 24 }, (_, i) => at(i / 24))
  const sides = (corners, ends = []) => corners.flatMap((from, i) => ends[i] ?? side((u) => between(from, corners[(i + 1) % 4], u)))
  const rim = (angle, radius = 21.2, [x, y] = [50, 50]) => [x + radius * Math.cos(angle), y + radius * Math.sin(angle)]
  const bars = heights.map((height, i) => sides([[22.8 + i * 12, 76.8 - height], [29.2 + i * 12, 76.8 - height], [29.2 + i * 12, 75.2], [22.8 + i * 12, 75.2]]))
  // The pie opens at the bottom and goes round by the left, so that its slices already stand in the order of the bars.
  const slices = heights.map((height, i) => {
    const share = (count) => Math.PI / 2 + (2 * Math.PI * heights.slice(0, count).reduce((sum, value) => sum + value, 0)) / 142
    const [from, to] = [share(i), share(i + 1)]
    const [start, middle, end] = [from + 0.061, (from + to) / 2, to - 0.061]
    const tip = rim(middle, 1.3 / Math.sin((to - from) / 2))
    return [...side((u) => rim(mix(start, middle, u))), ...side((u) => rim(mix(middle, end, u))), ...side((u) => between(rim(end), tip, u)), ...side((u) => between(tip, rim(start), u))]
  })
  // A smooth line through points read on the icon's curve, then that line as a few hundred points.
  const points = [[10.5, 64.3], [15, 61.6], [17.2, 60.5], [19.4, 61.4], [23.9, 63.8], [28.3, 60], [32.8, 56.5], [37.3, 59.4], [39.5, 59.2], [44, 53.6], [48.4, 42.9], [50.7, 36.2], [54, 30.1], [57.4, 35.7], [61.8, 45.5], [66.3, 51.8], [68.5, 53.3], [73, 51.1], [75.2, 50.2], [79.7, 54.9], [84.2, 57.4], [86.4, 56.7], [89.5, 54.8]]
  const along = points.slice(1).flatMap((to, i) => {
    const [before, from, after] = [points[i - 1] ?? points[i], points[i], points[i + 2] ?? to]
    const bend = [from, [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6], [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6], to]
    return steps(9).slice(i ? 1 : 0).map((t) => [0, 1].map((axis) => (1 - t) ** 3 * bend[0][axis] + 3 * (1 - t) ** 2 * t * bend[1][axis] + 3 * (1 - t) * t ** 2 * bend[2][axis] + t ** 3 * bend[3][axis]))
  })
  const end = along.length - 1
  const spot = (place) => { const at = Math.min(end - 1, Math.floor(place)); return between(along[at], along[at + 1], place - at) }
  const slope = (place) => { const [a, b] = [along[Math.max(0, Math.round(place) - 2)], along[Math.min(end, Math.round(place) + 2)]]; return Math.atan2(b[1] - a[1], b[0] - a[0]) }
  const edge = (place, way) => rim(slope(place) + (way * Math.PI) / 2, 1.4, spot(place))
  const cap = (place, from) => side((u) => rim(slope(place) + from + u * Math.PI, 1.4, spot(place)))
  const lengths = heights.map((_, i) => {
    // Each length runs a little into its neighbours, and the two ends of the curve are round.
    const [first, last] = [Math.max(0, (i * end) / 5 - 3), Math.min(end, ((i + 1) * end) / 5 + 3)]
    return sides([edge(first, -1), edge(last, -1), edge(last, 1), edge(first, 1)], [
      side((u) => edge(mix(first, last, u), -1)),
      i === 4 ? cap(last, -Math.PI / 2) : null,
      side((u) => edge(mix(last, first, u), 1)),
      i ? null : cap(first, Math.PI / 2),
    ])
  })
  // A shape starts from the side that brings it nearest to the bar, so that it never turns inside out.
  const apart = (shape, other) => shape.reduce((sum, [x, y], i) => sum + (x - other[i][0]) ** 2 + (y - other[i][1]) ** 2, 0)
  const facing = (shape, other) => [0, 24, 48, 72].map((start) => [...shape.slice(start), ...shape.slice(0, start)]).sort((a, b) => apart(a, other) - apart(b, other))[0]
  const [fromSlices, toLengths] = [slices, lengths].map((shapes) => shapes.map((shape, i) => facing(shape, bars[i])))
  const chart = (svg) => {
    const parts = [...svg.querySelectorAll('.part')]
    return (time) => parts.forEach((part, i) => {
      const [grown, stood, drawn] = [settle(span(time, 60 + i * 60, 440)), ease(span(time, 850 + i * 35, 560)), ease(span(time, 1700 + i * 30, 560))]
      const [from, to, t] = drawn ? [bars[i], toLengths[i], drawn] : [fromSlices[i], bars[i], stood]
      // A slice grows out of the middle of the pie as it comes round.
      const [cos, sin] = [Math.cos((grown - 1) * 0.9), Math.sin((grown - 1) * 0.9)]
      part.setAttribute('d', trace(from.map((point, n) => {
        const [x, y] = between(point, to[n], t)
        return grown < 1 ? [50 + grown * ((x - 50) * cos - (y - 50) * sin), 50 + grown * ((x - 50) * sin + (y - 50) * cos)] : [x, y]
      })))
      part.setAttribute('opacity', grown ? mix([0.55, 0.8, 1, 0.7, 0.42][i], 1, stood) : 0)
    })
  }

  // Dictate's three voices, as the app draws them: frequency, speed, phase.
  const voices = [[2, 6.6, 2.6], [1.5, -4.3, 1.3], [1, 5.5, 0]]
  const voice = (svg) => {
    const paths = svg.querySelectorAll('.voice')
    return (elapsed) => {
      const time = elapsed / 600
      const syllable = Math.max(0, Math.sin(time * 9) * 0.6 + Math.sin(time * 13.7) * 0.4)
      voices.forEach(([frequency, speed, phase], n) => {
        const amplitude = 27 * (0.3 + 0.7 * Math.min(1, [0.3, 0.45, 0.4][n] + syllable * [0.6, 0.8, 0.9][n]))
        let d = 'M0 50'
        for (let x = 0; x <= 100; x += 2) {
          const v = x / 100
          d += `L${x} ${(50 - amplitude * (4 * v * (1 - v)) ** 1.5 * Math.sin(2 * Math.PI * frequency * v + phase + time * speed)).toFixed(1)}`
        }
        paths[n].setAttribute('d', d)
      })
    }
  }

  const bowl = 'M-17 -31C-25 -10 -15 8 0 8C15 8 25 -10 17 -31Z'
  // The book is the icon's own picture, three times over: its left margin, shifted then mirrored, hides the
  // ribbon, and its red alone is the ribbon that moves.
  const scenes = {
    boukin: `<defs>
        <filter id="book-ribbon" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 4 0 -4 0 -.6"/></filter>
        <filter id="book-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><feGaussianBlur stdDeviation="1.3"/></filter>
        <linearGradient id="book-seam" gradientUnits="userSpaceOnUse" x1="41.5" x2="42.5"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
        <mask id="book-margin" maskUnits="userSpaceOnUse" x="41.500" y="20" width="8" height="66"><rect x="41.500" y="20" width="8" height="66" fill="url(#book-seam)"/></mask>
        <clipPath id="book-fold"><rect x="47.700" y="20" width="1.700" height="66"/></clipPath>
        ${[0, 1, 2, 3].map((i) => `<linearGradient id="book-paper${i}"><stop/><stop offset=".5"/></linearGradient>`).join('')}
      </defs>
      <image href="icons/boukin.webp" width="100" height="100" transform="translate(1.500 0)" clip-path="url(#book-fold)"/>
      <image href="icons/boukin.webp" width="100" height="100" transform="matrix(-1 0 0 1 100 0)" mask="url(#book-margin)"/>
      <g class="right">${[3, 2, 1, 0].map((i) => `<g class="leaf"><path fill="#0a1030" filter="url(#book-shadow)"/><path fill="url(#book-paper${i})" stroke="#77829c" stroke-width=".6" stroke-linejoin="round"/></g>`).join('')}</g><g class="left"></g>
      <image class="ribbon" href="icons/boukin.webp" width="100" height="100" filter="url(#book-ribbon)"/>`,
    vinarium: `<defs><linearGradient id="cellar" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d42c5d"/><stop offset=".45" stop-color="#b31a50"/><stop offset="1" stop-color="#45062b"/></linearGradient><clipPath id="bowl"><path d="${bowl}"/></clipPath></defs>
      <rect width="100" height="100" fill="url(#cellar)"/>
      <path d="${bowl}" fill="#f6dbe3" opacity=".8" transform="translate(46 51) rotate(17)"/>
      <path class="stream" d="M63 18.400Q57.800 19.200 57.400 27V54" pathLength="1" fill="none" stroke="#8f1638" stroke-width="2.200"/>
      <g transform="translate(46 51) rotate(17)">
        <g clip-path="url(#bowl)"><g transform="rotate(-17)"><g class="wine"><path fill="#7d0f2f" d="M-40 -15H40V30H-40Z"/><path fill="#c23a5c" d="M-40 -15H40V-13.500H-40Z"/></g></g></g>
        <ellipse cy="-31" rx="17" ry="2.200" fill="#fff"/>
        <path fill="#fff" d="M-1.400 7h2.800v24h-2.800Z"/><ellipse cy="32" rx="12" ry="3.200" fill="#fff"/>
      </g>`,
    shuhari: `<ellipse class="swirl" cx="51" cy="54" rx="9" ry="1.5" fill="none" stroke="#fff3cf" stroke-width="1"/>
      ${[[44, 0], [56, 1], [49, 2], [59, 3], [41, 4], [53, 5]].map(([x, i]) => `<circle class="bubble" style="--i:${i}" cx="${x}" cy="72" r="${1.2 + (i % 3) * 0.4}" fill="#fff"/>`).join('')}
      <path class="rod" d="M56 0L45 68" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`,
    dictate: `<defs><linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e3e5ef"/><stop offset="1" stop-color="#c4c7d8"/></linearGradient>
      ${[['#14d1cc', '#8cf5eb'], ['#1a6bf2', '#80b3ff'], ['#ed17c7', '#ff80e0']].map(([edge, middle], i) => `<linearGradient id="voice${i}"><stop stop-color="${edge}"/><stop offset=".5" stop-color="${middle}"/><stop offset="1" stop-color="${edge}"/></linearGradient>`).join('')}</defs>
      <rect width="100" height="100" fill="url(#desk)"/>
      ${[0, 1, 2].map((i) => `<path class="voice" fill="url(#voice${i})" fill-opacity=".16" stroke="url(#voice${i})" stroke-width="2.4" stroke-linejoin="round"/>`).join('')}`,
    stats: `<rect width="100" height="100" fill="#1c1c1e"/>
      <path d="M10 24H90M10 41H90M10 58H90M10 76H90" stroke="#fff" stroke-width=".7" opacity=".14"/>
      ${heights.map(() => '<path class="part" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>').join('')}`,
  }
  // What leaves the icon: the bottle comes from outside it, neck first.
  const outside = {
    vinarium: `<g transform="translate(60.500 16.500)"><g class="bottle">
      <path fill="#1b3122" d="M-3 0H3V-19C3 -27 9.500 -27 9.500 -36V-75Q9.500 -78 6.500 -78H-6.500Q-9.500 -78 -9.500 -75V-36C-9.500 -27 -3 -27 -3 -19Z"/>
      <path fill="#fff" opacity=".22" d="M-7.300 -75h2.200v38h-2.200ZM-1.900 -18h1.400v11h-1.400Z"/>
      <path fill="#f3ead8" d="M-9.500 -66H9.500V-45H-9.500Z"/><path fill="#7a0f2e" d="M-9.500 -58H9.500V-55.500H-9.500Z"/>
      <path fill="#7a0f2e" d="M-3.400 -9H3.400V0H-3.400Z"/>
    </g></g>`,
  }
  const draws = { boukin: book, dictate: voice, stats: chart }
  // A drawn scene reads the time on the clock of its own fade: it stays in step with it, whatever the frame rate.
  const follow = (link, svg, draw) => {
    const clock = svg.getAnimations?.().find((animation) => animation.animationName === 'act')
    const start = performance.now()
    const frame = () => {
      if (!link.classList.contains('plays')) return
      draw(clock?.currentTime ?? performance.now() - start)
      requestAnimationFrame(frame)
    }
    frame()
  }

  if (!still && matchMedia('(hover: hover)').matches) {
    const builds = []
    for (const link of document.querySelectorAll('.dock a')) {
      const img = link.querySelector('img')
      const name = img.getAttribute('src').match(/(\w+)\.webp$/)[1]
      let svg = null
      let draw = null
      const build = () => {
        if (svg) return
        const sheet = (kind, content, style = '') => `<svg class="act ${kind} ${name}" viewBox="0 0 100 100" aria-hidden="true"${style}>${content}</svg>`
        link.insertAdjacentHTML('beforeend', sheet('in', scenes[name], ` style="-webkit-mask-image:url(${img.src});mask-image:url(${img.src})"`) + (outside[name] ? sheet('out', outside[name]) : ''))
        svg = link.querySelector('.act')
        draw = draws[name]?.(svg)
        svg.addEventListener('animationend', (event) => { if (event.target === svg) link.classList.remove('plays') })
        svg.getBoundingClientRect()
      }
      builds.push(build)
      link.addEventListener('pointerenter', () => {
        if (link.classList.contains('plays')) return
        build()
        link.classList.add('plays')
        if (draw) follow(link, svg, draw)
      })
    }
    // Drawn one by one in idle moments, so that the first visit starts as fast as the next ones.
    const rest = window.requestIdleCallback ?? ((task) => setTimeout(task, 300))
    const ahead = () => {
      const build = builds.shift()
      if (!build) return
      build()
      rest(ahead)
    }
    const later = () => setTimeout(() => rest(ahead), 1500)
    if (document.readyState === 'complete') later()
    else addEventListener('load', later)
  }
}
