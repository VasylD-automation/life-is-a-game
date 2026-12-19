# Радник Сократ: розгортання (Cloudflare Worker)

Потрібно: безкоштовний акаунт Cloudflare і ключ Anthropic API (console.anthropic.com → API keys; поповнити баланс на $5, цього вистачить надовго: ліміти 30 повідомлень на день для Марка й дешева модель).

1. **Cloudflare → Workers & Pages → Create → Create Worker.** Назва: `socrates`. Натисни Deploy, потім **Edit code**, видали все й встав вміст `worker/worker.js` (без тестів). Deploy.
2. **KV для лімітів:** Workers & Pages → KV → Create namespace `socrates-rate`. У Worker → Settings → Bindings → Add → KV namespace: змінна **RATE**, обери `socrates-rate`.
3. **Змінні (Worker → Settings → Variables and Secrets):**
   - `ANTHROPIC_API_KEY` — тип **Secret**, твій ключ.
   - `FIREBASE_PROJECT` = `life-is-a-game-db2d8`
   - `ALLOWED_ORIGIN` = `https://vasyld-automation.github.io`
   - `KID_UIDS` = UID Марка (Firebase Console → Authentication → Users)
   - `ALLOWED_UIDS` = UID Марка, тата й мами через кому, без пробілів
   - `MODEL` (необов'язково) = `claude-haiku-5-5`
4. Скопіюй адресу Worker (`https://socrates.<твій-акаунт>.workers.dev`) і дай її Claude Code (вона піде в `ai-config.js`).
5. **Перевірка:** у грі відкрий «Спитай радника» й напиши запитання. Якщо відповідь не приходить: Worker → Logs.

**Безпека:** ключ ніде в коді гри не лежить; запит приймається лише з токеном Firebase дозволеного акаунта; ліміт 30 повідомлень на день для Марка й 100 для батьків (`LIMITS` у коді); повідомлення довші за 300 символів обрізаються, пам'ять розмови 6 повідомлень. Оновлення промпта = правка `systemPrompt` у Worker.

**Тести:** `node worker/worker.test.mjs` (підпис токена, ліміти, відмови).
