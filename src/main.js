import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'

import { ERAS } from './data/eras.js'
import { register, start } from './router.js'
import { boot } from './ui/boot.js'
import { initCursor } from './ui/cursor.js'
import { initHud } from './ui/hud.js'
import { createRing } from './rooms/ring.js'
import { createPlaceholder } from './rooms/placeholder.js'

register(createRing())
ERAS.forEach(e => register(createPlaceholder(e.id)))

initHud()
initCursor()
start(document.getElementById('app'))
boot()
