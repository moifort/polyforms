// The page is written in French; this carries the English and the language switch.
{
  const en = {
    'meta.description': 'Polyforms makes apps for iPhone and Mac: reading, wine, cooking, voice dictation and Mac monitoring.',
    skip: 'Skip to the apps',
    'nav.apps': 'Apps',
    'nav.projects': 'Projects',
    'hero.title': 'Apps for the small things of every day.',
    'hero.text': 'Keeping track of books, organising a wine cellar, improving a recipe, dictating a message. Polyforms is the independent studio of Thibaut Mottet, in Paris.',
    'hero.cta': 'See the apps',
    'hero.alt': 'Five coloured cubes assembled into the letter P',
    boukin: 'One photo of the cover and the book joins the library. An alert announces each new volume of the series being followed.',
    dictate: 'Hold a key, speak, release: clean text appears right where the cursor is.',
    shuhari: 'A cooking notebook where every recipe gets better: a rating, a remark, and the next version is suggested.',
    vinarium: 'A photo of the label fills in the wine’s record. Every bottle has its place in the cellar, shared with the household.',
    stats: 'CPU, network, memory and disk: four small live charts in the menu bar.',
    'on.macfree': 'Mac, free and open source',
    'projects.title': 'Open projects',
    'projects.text': 'Tools, a game and connected objects, all with public code.',
    'p.seestar': 'Images from the Seestar S30 telescope in full screen, on Apple TV, iPad and iPhone.',
    'p.moyo': 'Go on the Mac against sixteen opponents, from beginner to dan, with no connection.',
    'p.label': '3D-printable labels for Gridfinity storage bins.',
    'p.virt': 'A pixel-art fishing island to explore in the browser.',
    'p.stock': 'A sensor for Apple Home that warns when a jar is running low.',
    'p.fan': 'CREATE ceiling fans in the Home app, without the cloud.',
    'p.audible': 'A TypeScript client for the Audible library and catalogue.',
    'p.kindle': 'A TypeScript client that reads a Kindle library.',
    'contact.text': 'A question about an app, a problem, an idea?',
    legal: 'Polyforms, Thibaut Mottet, Paris. Hosted by GitHub, with no cookies and no analytics.',
  }
  const root = document.documentElement
  const button = document.getElementById('lang')
  const description = document.querySelector('meta[name="description"]')
  const texts = [...document.querySelectorAll('[data-i18n]')].map((el) => [el, el.dataset.i18n, el.textContent])
  const alts = [...document.querySelectorAll('[data-i18n-alt]')].map((el) => [el, el.dataset.i18nAlt, el.alt])
  const frenchDescription = description.content

  const show = (lang) => {
    const english = lang === 'en'
    root.lang = lang
    for (const [el, key, fr] of texts) el.textContent = english ? en[key] : fr
    for (const [el, key, fr] of alts) el.alt = english ? en[key] : fr
    description.content = english ? en['meta.description'] : frenchDescription
    button.textContent = english ? 'FR' : 'EN'
    button.lang = english ? 'fr' : 'en'
    button.setAttribute('aria-label', english ? 'Passer en français' : 'Switch to English')
  }

  let saved = null
  try { saved = localStorage.getItem('lang') } catch {}
  show(saved ?? (navigator.language.startsWith('fr') ? 'fr' : 'en'))

  button.addEventListener('click', () => {
    const next = root.lang === 'fr' ? 'en' : 'fr'
    show(next)
    try { localStorage.setItem('lang', next) } catch {}
  })
}
