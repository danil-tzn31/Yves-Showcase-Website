import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'

import { ERAS, year } from './data/eras.js'
import { picture } from './lib/picture.js'
import { reducedMotion } from './lib/smooth.js'

// Phase 1: token check page. Replaced by the ring hub in Phase 2.
const app = document.getElementById('app')

app.innerHTML = `
  <section class="tokens">
    <h1 class="tokens__title">Yves</h1>
    <ul class="tokens__eras">
      ${ERAS.map(
        (e, i) => `
        <li class="era-chip" data-era="${e.id}" tabindex="0">
          ${picture(e.cover, { sizes: '(max-width: 700px) 45vw, 18vw', className: 'era-chip__img' })}
          <span class="label">0${i + 1} · ${year(e)}</span>
          <strong class="era-chip__name">${e.name}</strong>
        </li>`
      ).join('')}
    </ul>
    <p class="label tokens__hint">hover an era</p>
  </section>
`

// preview the era themes on hover/focus
app.querySelectorAll('.era-chip').forEach(chip => {
  const set = () => (document.body.dataset.era = chip.dataset.era)
  chip.addEventListener('pointerenter', set)
  chip.addEventListener('focus', set)
})
app.querySelector('.tokens__eras').addEventListener('pointerleave', () => (document.body.dataset.era = 'ring'))

// boot screen
const boot = document.getElementById('boot')
const endBoot = () => {
  boot.classList.add('is-gone')
  setTimeout(() => boot.remove(), 1000)
}
boot.addEventListener('click', endBoot)
document.fonts.ready.then(() => setTimeout(endBoot, reducedMotion ? 150 : 1600))
