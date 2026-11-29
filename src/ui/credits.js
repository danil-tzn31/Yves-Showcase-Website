/** Credits: a small link on the ring that opens a sheet naming everyone whose work is on the site. */
const FONTS = [
  { name: 'Barber', family: "'Barber'", by: 'Giang Nguyen & Minh Nguyen', from: 'Behalf Studio · Republish', url: 'https://republi.sh' },
  { name: 'Finesse', family: "'Finesse'", style: 'italic', by: 'Hoang Le', from: 'Behalf Studio · Republish', url: 'https://republi.sh' },
  { name: 'Patriot', family: "'Patriot'", by: 'Hoang Le', from: 'Behalf Studio · Republish', url: 'https://republi.sh' },
  { name: 'Mini Mochi', family: "'Mini Mochi'", by: 'Gabriel Drozdov', from: 'Too Much Type · OFL', url: 'https://toomuchtype.com' },
  { name: 'Paint', family: "'Paint'", by: 'Gabriel Drozdov', from: 'Too Much Type · OFL', url: 'https://toomuchtype.com' },
  { name: 'Caffeine', family: "'Caffeine'", by: 'Gabriel Drozdov', from: 'Too Much Type · OFL', url: 'https://toomuchtype.com' },
  { name: 'Parasitype', family: "'Parasitype'", by: 'Hannah Loose, Muskan Jaffer, Justyna Zukovska & Nelle Picard', from: 'ESA le 75 · OFL', url: 'http://typotheque.le75.be' },
  { name: 'Don Graffiti', family: "'Don Graffiti'", by: 'Don Marciano', from: 'hellodonmarciano.com', url: 'https://hellodonmarciano.com' }
]

export function initCredits() {
  const btn = document.createElement('button')
  btn.className = 'credits-btn label'
  btn.type = 'button'
  btn.textContent = 'credits'
  btn.setAttribute('aria-haspopup', 'dialog')

  const sheet = document.createElement('dialog')
  sheet.className = 'credits'
  sheet.setAttribute('aria-labelledby', 'credits-title')
  sheet.innerHTML = `
    <div class="credits__inner">
      <header class="credits__head">
        <h2 id="credits-title" class="credits__title">Credits</h2>
        <button class="credits__close label" type="button">close ✕</button>
      </header>
      <div class="credits__grid">
        <section class="credits__block">
          <h3 class="credits__k label">Photos</h3>
          <p class="credits__v">Paix Per Mil<span class="credits__note">Yves' company. All official photos belong to them.</span></p>
        </section>
        <section class="credits__block">
          <h3 class="credits__k label">Scans</h3>
          <p class="credits__v">@pikachuuves<span class="credits__note">on X / Twitter</span></p>
        </section>
        <section class="credits__block credits__block--fonts">
          <h3 class="credits__k label">Fonts</h3>
          <ul class="credits__fonts">
            ${FONTS.map(f => `<li>
              <a class="credits__font" href="${f.url}" target="_blank" rel="noopener" style="font-family:${f.family};${f.style ? `font-style:${f.style}` : ''}">${f.name}</a>
              <span class="credits__by label">${f.by} · ${f.from}</span>
            </li>`).join('')}
          </ul>
        </section>
      </div>
      <p class="credits__foot label">An unofficial fan site, made with love. Not affiliated with Yves or Paix Per Mil.</p>
    </div>`

  document.body.append(btn, sheet)
  btn.addEventListener('click', () => sheet.showModal())
  sheet.querySelector('.credits__close').addEventListener('click', () => sheet.close())
  // a click on the backdrop area outside the sheet closes it too
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close() })
  // keep Escape from also leaving the room behind it
  sheet.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopPropagation() })
  sheet.addEventListener('close', () => btn.focus())
}
