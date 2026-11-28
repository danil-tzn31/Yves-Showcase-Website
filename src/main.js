import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'

import { ERAS } from './data/eras.js'
import { register, start } from './router.js'
import { boot } from './ui/boot.js'
import { initCursor } from './ui/cursor.js'
import { initHud } from './ui/hud.js'
import { initCredits } from './ui/credits.js'
import { createRing } from './rooms/ring.js'
import { createLoop } from './rooms/loop.js'
import { createIdid } from './rooms/idid.js'
import { createSoft } from './rooms/soft.js'
import { createNail } from './rooms/nail.js'
import { createPlaceholder } from './rooms/placeholder.js'

const built = { loop: createLoop, idid: createIdid, soft: createSoft, nail: createNail }

register(createRing())
ERAS.forEach(e => register(built[e.id] ? built[e.id]() : createPlaceholder(e.id)))

initHud()
initCredits()
initCursor()
start(document.getElementById('app'))
boot()
