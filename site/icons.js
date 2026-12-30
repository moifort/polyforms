// The dock's icons play a short scene under the mouse: the book's pages turn, a bottle fills the glass, the
// flask is stirred, the voice waves move, and a pie chart becomes bars, then the curve. Each scene is drawn
// over its icon, cut to its outline, and ends on the icon's own picture.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const leaf = 'M51 24Q66 19 80 23V68Q66 64 51 69Z'
  const bowl = 'M-17 -31C-25 -10 -15 8 0 8C15 8 25 -10 17 -31Z'
  // A smooth line through the points of the icon's curve.
  const points = [[10, 65], [16, 61], [22, 63], [30, 57], [36, 59], [45, 51], [54, 29], [62, 47], [69, 53], [76, 49], [83, 57], [91, 54]]
  const curve = points.map(([x, y], i) => {
    if (!i) return `M${x} ${y}`
    const [before, from, after] = [points[i - 2] ?? points[i - 1], points[i - 1], points[i + 1] ?? points[i]]
    return `C${from[0] + (x - before[0]) / 6} ${from[1] + (y - before[1]) / 6} ${x - (after[0] - from[0]) / 6} ${y - (after[1] - from[1]) / 6} ${x} ${y}`
  }).join('')
  const scenes = {
    boukin: `<defs><linearGradient id="paper" x1="0" x2="1"><stop stop-color="#e4e7ef"/><stop offset=".3" stop-color="#fff"/></linearGradient></defs>
      ${[0, 1, 2, 3].map((i) => `<path class="leaf" style="--i:${i}" fill="url(#paper)" d="${leaf}"/>`).join('')}
      <path fill="#e8402e" d="M49.600 27h3.200V84l-1.600-2-1.600 2Z"/>`,
    vinarium: `<defs><linearGradient id="cellar" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d42c5d"/><stop offset=".45" stop-color="#b31a50"/><stop offset="1" stop-color="#45062b"/></linearGradient><clipPath id="bowl"><path d="${bowl}"/></clipPath></defs>
      <rect width="100" height="100" fill="url(#cellar)"/>
      <g transform="translate(58 20)"><g class="bottle"><path fill="#16241a" d="M-2.600 0H2.600V-13C2.600 -19 8 -20 8 -27V-56Q8 -59 5 -59H-5Q-8 -59 -8 -56V-27C-8 -20 -2.600 -19 -2.600 -13Z"/><path fill="#f3ead8" d="M-8 -48H8V-34H-8Z"/><path fill="#fff" opacity=".2" d="M-5.500 -56h2v26h-2Z"/><path fill="#7a0f2e" d="M-2.900 -6h5.800v6h-5.800Z"/></g></g>
      <rect class="stream" x="57" y="20" width="2" height="30" rx="1" fill="#8a1234"/>
      <g transform="translate(46 51) rotate(17)">
        <path d="${bowl}" fill="#f6dbe3" opacity=".8"/>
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
      <g class="pie"><circle cx="50" cy="50" r="22" fill="#fff" opacity=".35"/><circle class="wedge" cx="50" cy="50" r="11" fill="none" stroke="#fff" stroke-width="22" transform="rotate(-90 50 50)"/></g>
      ${[18, 30, 46, 26, 22].map((height, i) => `<rect class="bar" style="--i:${i}" x="${22 + i * 12}" y="${76 - height}" width="8" height="${height}" rx="2" fill="#fff"/>`).join('')}
      <path class="curve" d="${curve}" pathLength="1" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  }
  // Dictate's three voices, as the app draws them: frequency, speed, phase.
  const voices = [[2, 6.6, 2.6], [1.5, -4.3, 1.3], [1, 5.5, 0]]
  const speak = (svg, link) => {
    const paths = svg.querySelectorAll('.voice')
    const start = performance.now()
    const frame = (now) => {
      if (!link.classList.contains('plays')) return
      const time = (now - start) / 600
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
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }

  if (!still && matchMedia('(hover: hover)').matches)
    for (const link of document.querySelectorAll('.dock a')) {
      const img = link.querySelector('img')
      const name = img.getAttribute('src').match(/(\w+)\.webp$/)[1]
      let svg = null
      link.addEventListener('pointerenter', () => {
        if (link.classList.contains('plays')) return
        if (!svg) {
          // Drawn at the first visit only.
          link.insertAdjacentHTML('beforeend', `<svg class="scene ${name}" viewBox="0 0 100 100" aria-hidden="true" style="-webkit-mask-image:url(${img.src});mask-image:url(${img.src})">${scenes[name]}</svg>`)
          svg = link.lastChild
          svg.addEventListener('animationend', (event) => { if (event.target === svg) link.classList.remove('plays') })
          svg.getBoundingClientRect()
        }
        link.classList.add('plays')
        if (name === 'dictate') speak(svg, link)
      })
    }
}
