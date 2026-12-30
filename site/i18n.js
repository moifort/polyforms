// The page is written in French; this carries the English and the language switch.
{
  const en = {
    'meta.description': 'Polyforms makes apps for iPhone, Android and Mac: reading, wine, cooking, voice dictation and Mac monitoring.',
    skip: 'Skip to the apps',
    'nav.apps': 'Apps',
    'nav.projects': 'Projects',
    'hero.text': 'Simple apps for iPhone, Android and Mac.',
    'hero.alt': 'Six pieces of glass that form the letter P',
    boukin: 'One photo, and the book joins the library.',
    dictate: 'Speech becomes clean text, right at the cursor.',
    shuhari: 'The recipe gets better with every attempt.',
    vinarium: 'The wine cellar, tidied bottle by bottle.',
    stats: 'The state of the Mac, live in the menu bar.',
    'play.soon': 'Coming soon to Google Play',
    'on.macfree': 'Mac, free and open source',
    'projects.text': 'Tools, a game and connected objects, all with public code.',
    'p.seestar': 'Images from the Seestar S30 telescope in full screen, on Apple TV, iPad and iPhone.',
    'p.moyo': 'Go on the Mac against sixteen opponents, from beginner to dan, with no connection.',
    'p.label': '3D-printable labels for Gridfinity storage bins.',
    'p.virt': 'A pixel-art fishing island to explore in the browser.',
    'p.stock': 'A sensor for Apple Home that warns when a jar is running low.',
    'p.fan': 'CREATE ceiling fans in the Home app, without the cloud.',
    'p.audible': 'A TypeScript client for the Audible library and catalogue.',
    'p.kindle': 'A TypeScript client that reads a Kindle library.',
  }
  const root = document.documentElement
  const button = document.getElementById('lang')
  const description = document.querySelector('meta[name="description"]')
  const texts = [...document.querySelectorAll('[data-i18n]')].map((el) => [el, el.dataset.i18n, el.textContent])
  const labels = [...document.querySelectorAll('[data-i18n-aria]')].map((el) => [el, el.dataset.i18nAria, el.ariaLabel])
  const frenchDescription = description.content

  const show = (lang) => {
    const english = lang === 'en'
    root.lang = lang
    for (const [el, key, fr] of texts) el.textContent = english ? en[key] : fr
    for (const [el, key, fr] of labels) el.ariaLabel = english ? en[key] : fr
    description.content = english ? en['meta.description'] : frenchDescription
    button.lang = english ? 'fr' : 'en'
    button.setAttribute('aria-label', english ? 'Passer en français' : 'Switch to English')
  }

  let saved = null
  try { saved = localStorage.getItem('lang') } catch {}
  show(saved ?? (navigator.language.startsWith('fr') ? 'fr' : 'en'))

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  button.addEventListener('click', () => {
    const next = root.lang === 'fr' ? 'en' : 'fr'
    show(next) // the button's own letters turn over with the language, in style.css
    // The texts on screen come in one after the other, from top to bottom.
    if (!calm)
      for (const [el] of texts) {
        const { top, bottom, height } = el.getBoundingClientRect()
        if (height && bottom > 0 && top < innerHeight)
          el.animate([{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: (top / innerHeight) * 180, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })
      }
    try { localStorage.setItem('lang', next) } catch {}
  })

  // The glass moves only while it is on screen, and never when motion is reduced.
  const video = document.querySelector('.mark')
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {})
      else video.pause()
    }).observe(video)
}
