# Запекание анимаций Jason

`bake.mjs` читает Mixamo-FBX (`anim/walk.fbx`, `stun.fbx`, `atk1.fbx`, `atk2.fbx`, `combo1.fbx`, `combo2.fbx`, `jump.fbx`) и пишет
`jason-anim.bin` + `jason-anim.meta.json`: мировые дельты поворота 22 костей (int16) и смещение таза. Запуск:
`npm i three@0.160.0 fflate && node bake.mjs`. Результат (base64) вшит в `www/jason-anim.js` вместе с движком (`engine.js`).
Файлы `стан.fbx` и `Dizzy_Idle.fbx` идентичны — используется один клип `stun`.
