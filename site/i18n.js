// The page is written in French; this carries the English and the language switch.
{
  const en = {
    'meta.description': 'Polyforms makes apps for iPhone, Android and Mac: reading, wine, cooking, voice dictation and Mac monitoring.',
    skip: 'Skip to the apps',
    'nav.apps': 'Apps',
    'hero.text': 'Simple apps for iPhone, Android and Mac.',
    'hero.alt': 'Six pieces of glass that form the letter P',
    boukin: 'All your books, and far more than a shelf.',
    dictate: 'Stop typing. Talking is faster.',
    shuhari: 'Your recipes, refined until they are perfect.',
    vinarium: 'Your wine cellar: every bottle in its place, opened at the right time.',
    stats: 'Slow Mac? One glance and you know why.',
    'play.soon': '* Soon on Google Play',
    'on.macfree': 'Mac, free and open source',
    'contact.hello': 'Hello,',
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

  // The glass moves only while it is on screen, and never when motion is reduced or data is to be saved:
  // its still picture then stays in place.
  const video = document.querySelector('.mark')
  if (!calm && !navigator.connection?.saveData)
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {})
      else video.pause()
    }).observe(video)
}
