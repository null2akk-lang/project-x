/* =====================================================================
   Project X — локализация (RU / EN).
   Подключается ПЕРЕД основным скриптом index.html.

   Как это работает
   - Все тексты интерфейса лежат в словарях DICT.en / DICT.ru ниже.
   - TX('ключ', арг0, арг1…) возвращает строку на текущем языке;
     в строке {0}, {1}… заменяются аргументами.
   - Статичная вёрстка помечена атрибутами:
       data-i18n="ключ"        → textContent
       data-i18n-html="ключ"   → innerHTML (только доверенные строки из словаря)
       data-i18n-aria="ключ"   → aria-label,  data-i18n-title="ключ" → title
   - setLang('ru'|'en') сохраняет выбор (localStorage 'escSet' → поле lang),
     обновляет всю разметку и шлёт событие window 'langchange', по которому
     динамические части (кнопки настроек, окно персонажей и т.п.) перерисовываются.
     Перезагрузка не нужна.
   - Язык по умолчанию при первом запуске — английский.
   - Чтобы добавить язык: добавь объект в DICT, код языка в LANGS и кнопку
     в #langRow (index.html). Недостающие ключи берутся из английского словаря.
   ===================================================================== */
(function () {
  'use strict';
  const LANGS = ['en', 'ru'];
  const DEFAULT_LANG = 'en';

  const DICT = {
  en: {
    // --- nav ---
    "nav.back": "Back",
    // --- menu ---
    "menu.play": "Play",
    "menu.coop": "Co-op (Wi-Fi)",
    "menu.settings": "Settings",
    "menu.enter": "Enter",
    "menu.back": "← Back",
    "menu.tagline": "Play with headphones, in the dark and in silence",
    // --- help ---
    "help.kb": "WASD — move · Shift — run · mouse — look · LMB/F — use item · 1–6 — slot · R — reload (ammo required) · Space — jump (costs stamina, lets you vault over a desk) · C / Ctrl — crouch (quieter and harder to spot) · V — third-person view (Survivor character) · energy drink (kiosk in the lobby): E — pick up, LMB/F — drink → speed ×1.5 for 8 s<br>E — pick up / interact (hold: break boards, repair, search a wooden crate) · H or E next to a locker/desk — hide · Q (or X) — drop an item (makes noise) · Esc — pause · E at a classroom door — open/close (stays as you left it)<br>The stairs are real: climb them on foot. Find 3 keys in the teachers' rooms and open the roof door (now a real swing door) on the left staircase of the 4th floor. The roof is as big as a corridor and half covered with solar panels — find the basement key among 5 fuel barrels and go down into the cave, find 3 bombs in the building (on the floors) and plant them at the wall panels (connect the cables: 1=red, 2=blue, 3=green), then escape through the hatch at the end of the cave within 5 minutes!<br>From a locker you can look outside through the slits: in metal ones through the grille, in wooden ones through the gap between the doors. Ventilation grilles in the walls between rooms: E — crawl into the next room (it is noisy). The maniac roams the floors and chases you up and down the stairs.",
    "help.touch": "Left stick — move · right part of the screen — look · on the right: FIRE, JUMP, CROUCH (toggle), RUN (toggle), ACT (hold — break/repair/search a crate/pick up), DROP (drop an item), FIRE with a can in hand — drink the energy drink (×1.5 speed, 8 s), at the bottom: R — reload, VIEW (3rd person) · slots — tap the list on the right. Best in landscape orientation.",
    "help.credits": "PS1 style · textures: Poly Haven (CC0), loaded from the network at launch. Models: Green Giant (маньяк), Survivor (character).",
    // --- ch ---
    "ch.title": "CHARACTERS",
    "ch.select": "Select",
    "ch.btn": "Characters: {0}",
    "ch.buffs": "Buffs:",
    "ch.debuffs": "Debuffs:",
    "ch.loading": "Loading model…",
    "ch.failed": "Model failed to load",
    "ch.needNet": "(internet required)",
    // --- char ---
    "char.strong.role": "Strong",
    "char.strong.buff": "Breaks boards without a crowbar",
    "char.strong.debuff": "Low stamina",
    "char.smart.role": "Smart",
    "char.smart.buff": "Repairs the lights",
    "char.smart.debuff": "Cannot break boards without a crowbar",
    "char.wide.role": "Wide",
    "char.wide.buff": "6 HP",
    "char.wide.debuff": "Can only hide in double lockers",
    "char.mid.role": "Medium",
    "char.mid.buff": "Standard stats",
    "char.mid.debuff": "Only 4 inventory slots",
    // --- set ---
    "set.lang": "Language",
    "set.controls": "Controls: {0}",
    "set.touch": "touch",
    "set.kbm": "keyboard + mouse",
    "set.fps": "Show FPS: {0}",
    "set.hud": "HUD buttons",
    "set.hfx": "Horror filter: {0}",
    "set.on": "on",
    "set.off": "off",
    // --- hed ---
    "hed.drag": "Drag a button · size:",
    "hed.opacity": "· transparency:",
    "hed.reset": "Reset",
    "hed.done": "Done",
    // --- hud ---
    "hud.fire": "FIRE",
    "hud.jump": "JUMP",
    "hud.act": "ACT",
    "hud.crouch": "CROUCH",
    "hud.drop": "DROP",
    "hud.run": "RUN",
    "hud.r": "R",
    "hud.view": "VIEW",
    // --- item ---
    "item.shotgun": "Shotgun",
    "item.sawed": "Sawed-off shotgun",
    "item.flare": "Flare gun",
    "item.taser": "Taser",
    "item.bandage": "Bandage",
    "item.medkit": "Medkit",
    "item.flash": "Flashlight",
    "item.crowbar": "Crowbar",
    "item.axe": "Axe",
    "item.bottle": "Bottle",
    "item.can": "Energy drink",
    "item.ammo": "12-gauge shells",
    "item.batt": "Taser battery",
    "item.fshell": "Flare cartridges",
    "item.bkey": "Basement key",
    "item.charge": "Charge",
    "item.wrench": "Wrench",
    "item.screwdriver": "Screwdriver",
    "item.key": "Key",
    // --- ammo ---
    "ammo.ammo": "12ga shells",
    "ammo.fshell": "flares",
    "ammo.batt": "batteries",
    // --- hud ---
    "hud.floor": "Floor {0}",
    "hud.basement": "Basement −1",
    "hud.keys": "keys {0}/3",
    "hud.bkey": "basement",
    "hud.stamina": "stamina",
    "hud.chase": "HE IS CHASING YOU",
    "hud.boost": "speed ×1.5: {0} s",
    "hud.flashOn": "on",
    "hud.reloading": "reloading…",
    "hud.player": "Player {0}",
    "hud.caught": "caught",
    "hud.onRoof": "on the roof",
    // --- near ---
    "near.take": "E: {0}",
    "near.exit": "E: climb out",
    "near.revive": "E (hold 5 s): revive player {0} with a medkit",
    "near.reviveNeed": "Player {0} is caught — you need a medkit to revive them",
    "near.fixLight": "Hold E: fix the lights",
    "near.panel": "Fuse box (Sndx can fix it)",
    "near.breakBare": "Hold E: tear the boards off by hand",
    "near.breakTool": "Hold E: break the boards",
    "near.boarded": "Boarded up — you need a crowbar/axe",
    "near.search": "Hold E: search the crate",
    "near.readNote": "E: read the note",
    "near.genRunning": "Generator running: lights stay on for {0} more s",
    "near.genFix": "Hold E: fix the generator with the wrench",
    "near.gen": "Generator (needs a wrench)",
    "near.gate": "E: Gate",
    "near.doorClose": "E: close the door",
    "near.doorOpen": "E: open the door",
    "near.mainClose": "E: close the main door",
    "near.mainOpen": "E: open the main door",
    "near.vent": "E: crawl into the vent → room {0}",
    "near.roofKeys": "Roof door: 3 keys needed ({0}/3)",
    "near.roofClose": "E: close the roof door",
    "near.roofOpen": "E: open the roof door",
    "near.sealed": "The door is welded shut — the entrance is on the other side",
    "near.ironOpen": "E: open the iron door",
    "near.ironKey": "Iron door — you need the basement key",
    "near.plant": "E: plant the bomb ({0}/3)",
    "near.needBomb": "You need a bomb — find one in the building ({0}/3 planted)",
    "near.hatchOpen": "E: OPEN THE HATCH — ESCAPE!",
    "near.hatchLocked": "Hatch locked — plant 3 charges",
    "near.locker": "E: climb into the locker",
    "near.desk": "E: hide under the desk",
    // --- msg ---
    "msg.loaded": "Already loaded",
    "msg.noAmmoFind": "Out of ammo: {0} — look around the floors",
    "msg.start": "Find 3 keys. Don't run unless you have to — the maniac can hear you.",
    "msg.lightsOut": "The lights went out…",
    "msg.inLocker": "You are in the locker — E: climb out",
    "msg.noFit": "You don't fit in here",
    "msg.underDesk": "You are under the desk",
    "msg.hit": "The maniac hit you!",
    "msg.found": "You have been found!",
    "msg.blocked": "Something is in the way",
    "msg.crate": "In the crate: {0}",
    "msg.keyCount": "Key {0}/3",
    "msg.bkeyFound": "Basement key! Head down to the cave",
    "msg.ammoPlus": "{0} +{1} (R — reload)",
    "msg.invFull": "Inventory full",
    "msg.canHint": "Energy drink: F or click to drink (speed ×1.5 for 8 s)",
    "msg.onlySndx": "Only Sndx can fix the lights",
    "msg.lightOn": "The lights are on",
    "msg.lightFixed": "Lights fixed",
    "msg.needTool": "Boarded up — you need a crowbar or an axe",
    "msg.boardsBroken": "Boards broken",
    "msg.needWrench": "You need a wrench",
    "msg.genDone": "The generator is already fixed",
    "msg.genFixed": "Generator fixed — lights stay on for 1:30",
    "msg.gateCode": "The gate is locked with a combination lock.",
    "msg.gateHeavy": "The gate is locked with a heavy padlock.",
    "msg.need3keys": "3 keys needed",
    "msg.roofOpened": "Door open — head up to the roof!",
    "msg.sealed": "This door is welded shut. The basement entrance is at the other end",
    "msg.needBKey": "You need the basement key — look on the roof",
    "msg.ironOpened": "Door open — enter the cave",
    "msg.needBomb": "You need a bomb! Find one on the building floors and bring it here",
    "msg.puzzleBusy": "You are already solving the puzzle",
    "msg.hatchLocked": "Hatch locked: plant all 3 charges (wall panels)",
    "msg.chargeSet": "Charge {0}/3 planted!",
    "msg.timer": "5 MINUTE TIMER — RUN!",
    "msg.boost": "Energy drink! Speed ×1.5 for {0} s",
    "msg.empty": "Empty — out of ammo: {0}",
    "msg.stunned": "The maniac is stunned for {0} s!",
    "msg.miss": "Missed!",
    "msg.healed": "Health restored",
    "msg.flashOn": "Flashlight on",
    "msg.flashOff": "Flashlight off",
    "msg.bottle": "Crash! The maniac heard that",
    "msg.reloaded": "Loaded",
    "msg.roof1": "You are on the roof! Find the basement key among the barrels and go down into the cave",
    "msg.roof2": "Plant all 3 charges in the basement!",
    "msg.roof3": "Run to the hatch at the end of the cave!",
    "msg.needMedkit": "You need a medkit",
    "msg.revived": "Player {0} revived",
    "msg.revivedMe": "You were revived! Your items stayed where you fell — pick them up again",
    "msg.caughtMe": "You have been caught. Your items dropped. A teammate with a medkit can revive you (5 s)",
    "msg.left": "Player {0} disconnected",
    "msg.hostLost": "Connection to the host lost",
    "msg.stepsAbove": "Heavy footsteps above…",
    "msg.stepsBelow": "Heavy footsteps from below…",
    // --- end ---
    "end.restart": "Press R or tap the screen to restart",
    "end.boom": "EXPLOSION! YOU RAN OUT OF TIME",
    "end.win": "YOU ESCAPED THROUGH THE HATCH!",
    "end.lose": "THE MANIAC CAUGHT YOU",
    "end.subLose": "He is still waiting in the corridors.",
    "end.subWin": "Dawn. But the school will remember you.",
    // --- intro ---
    "intro.l2": "SCHOOL · NIGHT",
    "intro.l3": "He is already here. Stay quiet.",
    // --- note ---
    "note.title": "Note",
    "note.main": "<p>In the daytime, the maniac brutally killed our friend named Dauren. And at night, when there are no witnesses, my friends and I decided to put an end to this maniac.</p><p><b>BUT WE FORGOT ONE THING:</b> at night he grows even stronger.</p><p>And our mission now is to <span class=\"ntR\">SURVIVE</span><img id=\"ntHand\" alt=\"\"></p>",
    "note.gen": "<p>The generator can be repaired with a <b>wrench</b> (any player can do it) — the lights will stop going out for <b>1 minute 30 seconds</b>.</p>",
    "note.close": "Close (E)",
    // --- pz ---
    "pz.title": "CONNECT THE CABLES",
    "pz.hint": "Tap a cable on the left, then on the right",
    // --- co ---
    "co.host": "You are the host",
    "co.code": "Room code:",
    "co.copy": "Copy code",
    "co.start": "Start game",
    "co.joinTitle": "Joining a room",
    "co.enterCode": "Enter the room code:",
    "co.join": "Join",
    "co.create": "Create a room",
    "co.joinRoom": "Join a room",
    "co.info": "The host creates a room and gives friends an 8-character code. The internet is only needed to enter the code — after that the game runs directly between devices.",
    "co.nobody": "No one yet",
    "co.netErr": "network error",
    "co.noPeer": "An internet connection is required for room codes (PeerJS failed to load)",
    "co.code8": "The code must be 8 characters",
    "co.connecting": "Connecting…",
    "co.failFull": "Could not connect. Check the code and your internet connection.",
    "co.notFound": "Room not found",
    "co.netErrT": "Network error: {0}",
    "co.connected": "Connected! Waiting for the host to start…",
    "co.fail": "Could not connect",
    // --- sign ---
    "sign.school": "School",
    "sign.college": "COLLEGE",
    "sign.main": "MAIN ENTRANCE",
    "sign.roof": "ROOF",
    "sign.basement": "BASEMENT",
    "sign.floor": "FLOOR {0}",
    "sign.room": "ROOM {0}",
    "sign.hall": "ENTRANCE HALL",
    "sign.guard": "SECURITY",
    "sign.kiosk": "KIOSK",
    "sign.hatch": "HATCH — EXIT",
    "sign.sealed": "WELDED SHUT",
    "sign.tech": "UTILITY ROOM",
    "sign.solar": "SOLAR PANELS",
    // --- word ---
    "word.0": "SURVIVE",
    "word.1": "HE NEVER SLEEPS",
    "word.2": "DON'T RUN",
    "word.3": "DAUREN",
    "word.4": "HE SEES YOU",
    "word.5": "QUIET",
    "word.6": "XASAN",
    "word.7": "DON'T HIDE HERE",
  },
  ru: {
    // --- nav ---
    "nav.back": "Назад",
    // --- menu ---
    "menu.play": "Играть",
    "menu.coop": "Кооператив (Wi-Fi)",
    "menu.settings": "Настройки",
    "menu.enter": "Войти",
    "menu.back": "← Назад",
    "menu.tagline": "Играй в наушниках, в темноте и в тишине",
    // --- help ---
    "help.kb": "WASD — ходьба · Shift — бег · мышь — обзор · ЛКМ/F — применить предмет · 1–6 — слот · R — перезарядка (нужен боезапас) · Пробел — прыжок (тратит стамину, можно перепрыгнуть парту) · C / Ctrl — присесть (тише и хуже заметен) · V — вид от 3-го лица (персонаж Survivor) · банка-энергетик (ларёк в холле): E — взять, ЛКМ/F — выпить → скорость ×1.5 на 8 с<br>E — взять/действие (удерживать: ломать, чинить, обыскать деревянный ящик) · H или E рядом со шкафом/партой — спрятаться · Q (или X) — выбросить предмет (шум) · Esc — пауза · E у двери класса — открыть/закрыть (остаётся как оставил)<br>Лестницы настоящие: поднимайся пешком. Найди 3 ключа в преподавательских и открой дверь на крышу (теперь это настоящая распашная дверь) на левой лестнице 4 этажа. На крыше — размером с коридор, наполовину занятой солнечными панелями — среди 5 бочек с бензином найди ключ от подвала и спустись в пещеру, найди в здании 3 бомбы (на этажах) и заложи их у щитков (соедини кабели: 1=красный, 2=синий, 3=зелёный) и сбеги через люк в конце пещеры за 5 минут!<br>Из шкафа можно смотреть наружу через щели: в железных — через решётку, в деревянных — через зазор между дверцами. Вентиляционные решётки в стенах между комнатами: E — проползти в соседнюю комнату (это шумно). Маньяк ходит по этажам и гонится за тобой по лестницам.",
    "help.touch": "Левый стик — ходьба · правая часть экрана — обзор · справа: ОГОНЬ, ПРЫЖОК, ПРИСЕСТЬ (вкл/выкл), БЕГ (вкл/выкл), ДЕЙСТВ. (держать — ломать/чинить/обыскать ящик/взять), БРОСИТЬ (выбросить предмет), ОГОНЬ с банкой в руке — выпить энергетик (×1.5 скорость, 8 с), внизу: R — перезарядка, ВИД (3-е лицо) · слоты — касание списка справа. Лучше в горизонтальной ориентации.",
    "help.credits": "Стиль PS1 · текстуры: Poly Haven (CC0), подгружаются из сети при запуске. Модели: Зелёный гигант (маньяк), Survivor (персонаж).",
    // --- ch ---
    "ch.title": "ПЕРСОНАЖИ",
    "ch.select": "Выбрать",
    "ch.btn": "Персонажи: {0}",
    "ch.buffs": "Бафы:",
    "ch.debuffs": "Дебафы:",
    "ch.loading": "Загрузка модели…",
    "ch.failed": "Модель не загрузилась",
    "ch.needNet": "(нужен интернет)",
    // --- char ---
    "char.strong.role": "Сильный",
    "char.strong.buff": "Ломает доски без лома",
    "char.strong.debuff": "Мало стамины",
    "char.smart.role": "Умный",
    "char.smart.buff": "Чинит свет",
    "char.smart.debuff": "Без лома доски не сломать",
    "char.wide.role": "Широкий",
    "char.wide.buff": "6 HP",
    "char.wide.debuff": "Прячется только в двойных шкафах",
    "char.mid.role": "Средний",
    "char.mid.buff": "Стандартные характеристики",
    "char.mid.debuff": "Только 4 слота инвентаря",
    // --- set ---
    "set.lang": "Язык",
    "set.controls": "Управление: {0}",
    "set.touch": "сенсорное",
    "set.kbm": "клавиатура + мышь",
    "set.fps": "Показ FPS: {0}",
    "set.hud": "Кнопки HUD",
    "set.hfx": "Хоррор-фильтр: {0}",
    "set.on": "вкл",
    "set.off": "выкл",
    // --- hed ---
    "hed.drag": "Перетащи кнопку · размер:",
    "hed.opacity": "· прозрачность:",
    "hed.reset": "Сброс",
    "hed.done": "Готово",
    // --- hud ---
    "hud.fire": "ОГОНЬ",
    "hud.jump": "ПРЫЖОК",
    "hud.act": "ДЕЙСТВ.",
    "hud.crouch": "ПРИСЕСТЬ",
    "hud.drop": "БРОСИТЬ",
    "hud.run": "БЕГ",
    "hud.r": "R",
    "hud.view": "ВИД",
    // --- item ---
    "item.shotgun": "Дробовик",
    "item.sawed": "Обрез",
    "item.flare": "Сигнальный пистолет",
    "item.taser": "Шокер",
    "item.bandage": "Бинт",
    "item.medkit": "Аптечка",
    "item.flash": "Фонарик",
    "item.crowbar": "Монтировка",
    "item.axe": "Топор",
    "item.bottle": "Бутылка",
    "item.can": "Энергетик",
    "item.ammo": "Патроны 12 калибра",
    "item.batt": "Батарея шокера",
    "item.fshell": "Сигнальные патроны",
    "item.bkey": "Ключ от подвала",
    "item.charge": "Заряд",
    "item.wrench": "Гаечный ключ",
    "item.screwdriver": "Отвёртка",
    "item.key": "Ключ",
    // --- ammo ---
    "ammo.ammo": "патроны 12к",
    "ammo.fshell": "сигнальные",
    "ammo.batt": "батареи",
    // --- hud ---
    "hud.floor": "{0}-й этаж",
    "hud.basement": "Подвал −1",
    "hud.keys": "ключи {0}/3",
    "hud.bkey": "подвал",
    "hud.stamina": "стамина",
    "hud.chase": "ОН ГОНИТСЯ",
    "hud.boost": "скорость ×1.5: {0} с",
    "hud.flashOn": "вкл",
    "hud.reloading": "перезарядка…",
    "hud.player": "Игрок {0}",
    "hud.caught": "пойман",
    "hud.onRoof": "на крыше",
    // --- near ---
    "near.take": "E: {0}",
    "near.exit": "E: вылезти",
    "near.revive": "E (держать 5 с): оживить игрока {0} аптечкой",
    "near.reviveNeed": "Игрок {0} пойман — нужна аптечка, чтобы оживить",
    "near.fixLight": "Держи E: починить свет",
    "near.panel": "Щиток (чинит «Sndx»)",
    "near.breakBare": "Держи E: выломать доски руками",
    "near.breakTool": "Держи E: выломать доски",
    "near.boarded": "Заколочено — нужна монтировка/топор",
    "near.search": "Держи E: обыскать ящик",
    "near.readNote": "E: прочитать записку",
    "near.genRunning": "Генератор работает: свет не гаснет ещё {0} с",
    "near.genFix": "Держи E: починить генератор ключом",
    "near.gen": "Генератор (нужен гаечный ключ)",
    "near.gate": "E: Ворота",
    "near.doorClose": "E: закрыть дверь",
    "near.doorOpen": "E: открыть дверь",
    "near.mainClose": "E: закрыть главную дверь",
    "near.mainOpen": "E: открыть главную дверь",
    "near.vent": "E: в вентиляцию → комната {0}",
    "near.roofKeys": "Дверь на крышу: нужно 3 ключа ({0}/3)",
    "near.roofClose": "E: закрыть дверь на крышу",
    "near.roofOpen": "E: открыть дверь на крышу",
    "near.sealed": "Дверь заварена — вход с другой стороны",
    "near.ironOpen": "E: открыть железную дверь",
    "near.ironKey": "Железная дверь — нужен ключ от подвала",
    "near.plant": "E: заложить бомбу ({0}/3)",
    "near.needBomb": "Нужна бомба — найди её в здании ({0}/3 заложено)",
    "near.hatchOpen": "E: ОТКРЫТЬ ЛЮК — СБЕЖАТЬ!",
    "near.hatchLocked": "Люк заперт — заложи 3 заряда",
    "near.locker": "E: залезть в шкаф",
    "near.desk": "E: спрятаться под партой",
    // --- msg ---
    "msg.loaded": "Уже заряжено",
    "msg.noAmmoFind": "Нет патронов: {0} — ищи на этажах",
    "msg.start": "Найди 3 ключа. Не бегай без нужды — маньяк слышит.",
    "msg.lightsOut": "Свет погас…",
    "msg.inLocker": "Ты в шкафу — E: вылезти",
    "msg.noFit": "Здесь не помещаешься",
    "msg.underDesk": "Ты под партой",
    "msg.hit": "Маньяк ударил!",
    "msg.found": "Тебя нашли!",
    "msg.blocked": "Что-то мешает",
    "msg.crate": "В ящике: {0}",
    "msg.keyCount": "Ключ {0}/3",
    "msg.bkeyFound": "Ключ от подвала! Спустись в пещеру",
    "msg.ammoPlus": "{0} +{1} (R — перезарядка)",
    "msg.invFull": "Инвентарь полон",
    "msg.canHint": "Энергетик: F или клик — выпить (скорость ×1.5 на 8 с)",
    "msg.onlySndx": "Свет чинит только Sndx",
    "msg.lightOn": "Свет горит",
    "msg.lightFixed": "Свет починен",
    "msg.needTool": "Заколочено — нужна монтировка или топор",
    "msg.boardsBroken": "Доски сломаны",
    "msg.needWrench": "Нужен гаечный ключ",
    "msg.genDone": "Генератор уже починен",
    "msg.genFixed": "Генератор починен — свет не гаснет 1:30",
    "msg.gateCode": "Ворота закрыты на кодовый замок.",
    "msg.gateHeavy": "Ворота закрыты на тяжёлый замок.",
    "msg.need3keys": "Нужно 3 ключа",
    "msg.roofOpened": "Дверь открыта — поднимайся на крышу!",
    "msg.sealed": "Эта дверь заварена. Вход в подвал — с другого конца",
    "msg.needBKey": "Нужен ключ от подвала — ищи на крыше",
    "msg.ironOpened": "Дверь открыта — входи в пещеру",
    "msg.needBomb": "Нужна бомба! Найди её на этажах здания и принеси сюда",
    "msg.puzzleBusy": "Уже решаешь головоломку",
    "msg.hatchLocked": "Люк заперт: заложи все 3 заряда (щитки на стене)",
    "msg.chargeSet": "Заряд {0}/3 установлен!",
    "msg.timer": "ТАЙМЕР 5 МИНУТ — БЕГИ!",
    "msg.boost": "Энергетик! Скорость ×1.5 на {0} с",
    "msg.empty": "Пусто — нет патронов: {0}",
    "msg.stunned": "Маньяк оглушён на {0} с!",
    "msg.miss": "Мимо!",
    "msg.healed": "Здоровье восстановлено",
    "msg.flashOn": "Фонарик включён",
    "msg.flashOff": "Фонарик выключен",
    "msg.bottle": "Звон! Маньяк услышал",
    "msg.reloaded": "Заряжено",
    "msg.roof1": "Ты на крыше! Найди ключ от подвала среди бочек и спустись в пещеру",
    "msg.roof2": "Заложи все 3 заряда в подвале!",
    "msg.roof3": "Беги к люку в конце пещеры!",
    "msg.needMedkit": "Нужна аптечка",
    "msg.revived": "Игрок {0} оживлён",
    "msg.revivedMe": "Тебя оживили! Вещи остались там, где ты упал — подбери их заново",
    "msg.caughtMe": "Тебя поймали. Вещи выпали. Напарник с аптечкой может оживить тебя (5 с)",
    "msg.left": "Игрок {0} отключился",
    "msg.hostLost": "Связь с хостом потеряна",
    "msg.stepsAbove": "Сверху — тяжёлые шаги…",
    "msg.stepsBelow": "Снизу доносятся тяжёлые шаги…",
    // --- end ---
    "end.restart": "Нажми R или коснись экрана, чтобы начать заново",
    "end.boom": "ВЗРЫВ! НЕ УСПЕЛ",
    "end.win": "ТЫ СБЕЖАЛ ЧЕРЕЗ ЛЮК!",
    "end.lose": "МАНЬЯК ТЕБЯ ПОЙМАЛ",
    "end.subLose": "Он всё ещё ждёт в коридорах.",
    "end.subWin": "Рассвет. Но школа запомнит тебя.",
    // --- intro ---
    "intro.l2": "ШКОЛА · НОЧЬ",
    "intro.l3": "Он уже здесь. Не шуми.",
    // --- note ---
    "note.title": "Записка",
    "note.main": "<p>Днём маньяк жестоко убил нашего друга по имени Даурен. И ночью, когда свидетелей нет, мы с друзьями решили покончить с этим маньяком.</p><p><b>НО МЫ НЕ УЧЛИ ОДНОГО:</b> ночью он становится ещё сильнее.</p><p>И наша миссия теперь — <span class=\"ntR\">ВЫЖИТЬ</span><img id=\"ntHand\" alt=\"\"></p>",
    "note.gen": "<p>Генератор можно починить <b>гаечным ключом</b> (чинить может любой игрок) — свет перестанет гаснуть на <b>1,30 минуты</b>.</p>",
    "note.close": "Закрыть (E)",
    // --- pz ---
    "pz.title": "СОЕДИНИ КАБЕЛИ",
    "pz.hint": "Нажми на кабель слева, затем справа",
    // --- co ---
    "co.host": "Ты — хост",
    "co.code": "Код комнаты:",
    "co.copy": "Копировать код",
    "co.start": "Начать игру",
    "co.joinTitle": "Вход в комнату",
    "co.enterCode": "Введи код комнаты:",
    "co.join": "Войти",
    "co.create": "Создать комнату",
    "co.joinRoom": "Войти в комнату",
    "co.info": "Хост создаёт комнату и сообщает друзьям 8-значный код. Нужен интернет только для ввода кода — дальше игра идёт напрямую между устройствами.",
    "co.nobody": "Пока никого",
    "co.netErr": "ошибка сети",
    "co.noPeer": "Для кода комнаты нужен интернет (не загрузился PeerJS)",
    "co.code8": "Код — 8 символов",
    "co.connecting": "Подключаемся…",
    "co.failFull": "Не удалось подключиться. Проверь код и интернет.",
    "co.notFound": "Комната не найдена",
    "co.netErrT": "Ошибка сети: {0}",
    "co.connected": "Подключено! Ждём старта от хоста…",
    "co.fail": "Не удалось подключиться",
    // --- sign ---
    "sign.school": "Школа",
    "sign.college": "КОЛЛЕДЖ",
    "sign.main": "ГЛАВНЫЙ ВХОД",
    "sign.roof": "КРЫША",
    "sign.basement": "ПОДВАЛ",
    "sign.floor": "{0} ЭТАЖ",
    "sign.room": "КАБ. {0}",
    "sign.hall": "ВХОДНОЙ ХОЛЛ",
    "sign.guard": "ОХРАНА",
    "sign.kiosk": "ЛАРЁК",
    "sign.hatch": "ЛЮК — ВЫХОД",
    "sign.sealed": "ЗАВАРЕНО",
    "sign.tech": "ТЕХ. ПОМЕЩЕНИЕ",
    "sign.solar": "СОЛНЕЧНЫЕ ПАНЕЛИ",
    // --- word ---
    "word.0": "ВЫЖИВИ",
    "word.1": "ОН НЕ СПИТ",
    "word.2": "НЕ БЕГИ",
    "word.3": "ДАУРЕН",
    "word.4": "ОН ВИДИТ ТЕБЯ",
    "word.5": "ТИШЕ",
    "word.6": "XASAN",
    "word.7": "НЕ ПРЯЧЬСЯ ТУТ",
  }
  };

  let LANG = DEFAULT_LANG;
  try {
    const s = JSON.parse(localStorage.getItem('escSet') || '{}');
    if (s && LANGS.indexOf(s.lang) >= 0) LANG = s.lang;
  } catch (e) { /* нет localStorage — остаётся язык по умолчанию */ }

  function TX(key) {
    let s = (DICT[LANG] || {})[key];
    if (s == null) s = DICT[DEFAULT_LANG][key];
    if (s == null) { if (window.console) console.warn('i18n: нет ключа', key); return key; }
    if (arguments.length > 1) {
      const a = arguments;
      s = s.replace(/\{(\d+)\}/g, function (m, i) { const v = a[+i + 1]; return v == null ? m : v; });
    }
    return s;
  }

  function applyI18n(root) {
    root = root || document;
    const q = function (sel, fn) { root.querySelectorAll(sel).forEach(fn); };
    q('[data-i18n]', function (e) { e.textContent = TX(e.getAttribute('data-i18n')); });
    q('[data-i18n-html]', function (e) { e.innerHTML = TX(e.getAttribute('data-i18n-html')); });
    q('[data-i18n-aria]', function (e) { e.setAttribute('aria-label', TX(e.getAttribute('data-i18n-aria'))); });
    q('[data-i18n-title]', function (e) { e.setAttribute('title', TX(e.getAttribute('data-i18n-title'))); });
    if (root === document) document.documentElement.lang = LANG;
  }

  function mark() {
    document.querySelectorAll('#langRow [data-lang]').forEach(function (b) {
      const on = b.getAttribute('data-lang') === LANG;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function save() {
    try {
      if (typeof SET !== 'undefined' && typeof saveSet === 'function') { SET.lang = LANG; saveSet(); return; }
    } catch (e) { /* SET ещё не создан */ }
    try {
      const s = JSON.parse(localStorage.getItem('escSet') || '{}') || {};
      s.lang = LANG; localStorage.setItem('escSet', JSON.stringify(s));
    } catch (e) { /* ignore */ }
  }

  function setLang(l) {
    if (LANGS.indexOf(l) < 0) l = DEFAULT_LANG;
    LANG = l; save(); applyI18n(); mark();
    window.dispatchEvent(new CustomEvent('langchange', { detail: { lang: LANG } }));
  }

  window.TX = TX;
  window.getLang = function () { return LANG; };
  window.setLang = setLang;
  window.applyI18n = applyI18n;
  window.I18N_DICT = DICT;

  // Первичное применение: скрипт стоит в <body> после разметки меню.
  function init() {
    applyI18n(); mark();
    document.querySelectorAll('#langRow [data-lang]').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
