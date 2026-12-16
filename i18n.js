// ======================================== ЯЗЫК ИНТЕРФЕЙСА (16 языков) ========================================
// Подключается в index.html до app.js. Тексты в игре написаны по-русски; этот файл переводит их «на лету»,
// поэтому остальной код игры не затрагивается. Новый текст в игре = добавь строку в словарь DICT ниже (ru, uk, en) и в файлы i18n/<язык>.js (остальные 13 языков, ключ = русская строка; пока перевода нет, показывается английский).
(function () {
  "use strict";

  // --- Настройки и флаги ---
  var I18N_ENABLED = true;           // false = переводы и кнопка языка полностью выключены
  var AUTO_DETECT = true;            // автоопределение языка, если игрок сам ещё не выбирал
  var IP_DETECT_ENABLED = true;      // запасной вариант: страна по IP, только если язык не удалось понять по телефону и Telegram
  var IP_GEO_URL = "https://kadenuk-checkers.lostbirdsoft.workers.dev/geo"; // эндпоинт нашего воркера: отдаёт страну по IP
  var IP_TIMEOUT_MS = 2500;
  var FALLBACK_LANG = "ru";          // язык, пока ничего не определилось
  var IP_COUNTRY_LANG = { UA: "uk", RU: "ru", BY: "ru", KZ: "ru" }; // остальные страны мира = en
  var LANG_FADE_ENABLED = true;      // при смене языка текст быстро затухает и появляется уже новым (false = менять мгновенно)
  var LANG_FADE_MS = 140;            // длительность затухания в одну сторону, мс
  var STORAGE_KEY = "checkers_lang"; // сюда пишется ручной выбор игрока
  var LANGS = ["ru", "uk", "en", "es", "pt", "de", "fr", "it", "tr", "pl", "ar", "id", "hi", "vi", "ja", "ko"]; // порядок в списке
  var NAMES = { ru: "Русский", uk: "Українська", en: "English", es: "Español", pt: "Português", de: "Deutsch", fr: "Français", it: "Italiano", tr: "Türkçe", pl: "Polski", ar: "العربية", id: "Bahasa Indonesia", hi: "हिन्दी", vi: "Tiếng Việt", ja: "日本語", ko: "한국어" };
  var SHORT = { ru: "RU", uk: "UK", en: "EN", es: "ES", pt: "PT", de: "DE", fr: "FR", it: "IT", tr: "TR", pl: "PL", ar: "AR", id: "ID", hi: "HI", vi: "VI", ja: "JA", ko: "KO" };
  var PACK_VER = "10";                // версия файлов i18n/<язык>.js (менять вместе с ?v= в index.html)

  if (!I18N_ENABLED) { window.I18N = { lang: "ru", set: function () {}, picker: function () { return document.createElement("span"); }, tr: function (s) { return s; } }; return; }

  // --- Словарь: [русский, украинский, английский, часть?]. «часть» = true: ищется внутри строки (для текстов со вставками). ---
  var DICT = [
    ["Шашки онлайн", "Шашки онлайн", "Checkers Online"],
    ["Классика", "Класика", "Classic"],
    ["Поддавки", "Піддавки", "Giveaway"],
    ["ПОДДАВКИ: побеждает тот, кто остался без шашек или ходов", "ПІДДАВКИ: перемагає той, хто залишився без шашок або ходів", "GIVEAWAY: whoever runs out of pieces or moves wins"],
    ["Турбо", "Турбо", "Turbo"],
    ["ТУРБО: на ход ", "ТУРБО: на хід ", "TURBO: per move ", true],
    [" секунд", " секунд", " seconds", true],
    ["Чапаев", "Чапаєв", "Chapaev"],
    ["Лёгкий", "Легкий", "Easy", true],
    ["Средний", "Середній", "Medium", true],
    ["Сильный", "Сильний", "Strong", true],
    ["Ошибка игрового сервера", "Помилка ігрового сервера", "Game server error"],
    ["Не удалось связаться с игровым сервером.", "Не вдалося зв'язатися з ігровим сервером.", "Couldn't reach the game server."],
    ["Игровой сервер не ответил вовремя.", "Ігровий сервер не відповів вчасно.", "The game server didn't respond in time."],
    ["Соединение с игровым сервером потеряно.", "З'єднання з ігровим сервером втрачено.", "Connection to the game server was lost."],
    ["Настройки", "Налаштування", "Settings"],
    ["Закрыть", "Закрити", "Close"],
    ["Закрыть через ", "Закрити через ", "Close in ", true],
    ["ТЕСТОВАЯ РЕКЛАМА", "ТЕСТОВА РЕКЛАМА", "TEST AD"],
    ["Звук", "Звук", "Sound"],
    ["Громкость", "Гучність", "Volume"],
    ["В главное меню", "До головного меню", "To main menu"],
    ["История ходов", "Історія ходів", "Move history"],
    ["Ходов пока нет.", "Ходів поки немає.", "No moves yet."],
    ["История ходов недоступна.", "Історія ходів недоступна.", "Move history isn't available."],
    ["Время на ход вышло.", "Час на хід вийшов.", "Time for the move is up."],
    ["Зрители: ", "Глядачі: ", "Spectators: ", true],
    ["Ничья", "Нічия", "Draw"],
    ["Победил: ", "Переміг: ", "Winner: ", true],
    ["красные", "червоні", "red", true],
    ["чёрные", "чорні", "black", true],
    ["Красные", "Червоні", "Red"],
    ["Чёрные", "Чорні", "Black"],
    ["Не удалось определить комнату. Откройте приглашение из группы.", "Не вдалося визначити кімнату. Відкрийте запрошення з групи.", "Couldn't determine the room. Open the invitation from the group."],
    ["Откройте игру внутри Telegram через кнопку приглашения.", "Відкрийте гру в Telegram через кнопку запрошення.", "Open the game inside Telegram via the invitation button."],
    ["Игрок", "Гравець", "Player"],
    ["Игрок ", "Гравець ", "Player ", true],
    ["Вы", "Ви", "You"],
    ["МЕНЮ", "МЕНЮ", "MENU"],
    ["Ожидание игрока", "Очікування гравця", "Waiting for player"],
    ["ПОДКЛЮЧЁН", "ПІДКЛЮЧЕНО", "CONNECTED"],
    ["ОЖИДАНИЕ", "ОЧІКУВАННЯ", "WAITING"],
    ["ИДЁТ ИГРА", "ГРА ТРИВАЄ", "IN PROGRESS"],
    ["ЗАВЕРШЕНА", "ЗАВЕРШЕНО", "FINISHED"],
    ["НИЧЬЯ", "НІЧИЯ", "DRAW"],
    ["ПОДКЛЮЧЕНИЕ", "ПІДКЛЮЧЕННЯ", "CONNECTING"],
    ["Подключение к игре...", "Підключення до гри...", "Connecting to the game..."],
    ["Подключение...", "Підключення...", "Connecting..."],
    ["Ожидаем второго игрока", "Чекаємо на другого гравця", "Waiting for the second player"],
    ["Отправьте приглашение в группу. Партия начнётся автоматически, когда присоединится соперник.", "Надішліть запрошення в групу. Партія почнеться автоматично, коли приєднається суперник.", "Send the invitation to the group. The game starts automatically when an opponent joins."],
    ["Ход: ", "Хід: ", "Turn: ", true],
    [" предлагает ничью. Нажмите «Предложить ничью», чтобы принять её.", " пропонує нічию. Натисніть «Запропонувати нічию», щоб прийняти її.", " offers a draw. Press “Offer a draw” to accept.", true],
    ["Принять ничью", "Прийняти нічию", "Accept draw"],
    ["Предложение ничьей отправлено. Ожидаем ответа соперника.", "Пропозицію нічиєї надіслано. Чекаємо відповіді суперника.", "Draw offer sent. Waiting for the opponent's reply."],
    ["Отменить предложение", "Скасувати пропозицію", "Cancel offer"],
    ["Предложить ничью", "Запропонувати нічию", "Offer a draw"],
    ["Сейчас ход ", "Зараз хід ", "Now it's the turn of ", true],
    ["Ваш ход. Выберите шашку.", "Ваш хід. Оберіть шашку.", "Your turn. Select a piece."],
    ["Победил: ", "Переміг: ", "Winner: ", true],
    ["Партия завершена", "Партію завершено", "Game over"],
    ["Партия завершена. Можно сыграть реванш.", "Партію завершено. Можна зіграти реванш.", "Game over. You can play a rematch."],
    ["Ничья", "Нічия", "Draw"],
    ["Партия завершилась вничью.", "Партія завершилася внічию.", "The game ended in a draw."],
    ["Реванш", "Реванш", "Rematch"],
    ["Ожидаем соперника...", "Чекаємо на суперника...", "Waiting for the opponent..."],
    ["Сейчас ход соперника.", "Зараз хід суперника.", "It's the opponent's turn."],
    ["Выберите свою шашку.", "Оберіть свою шашку.", "Select your piece."],
    ["Есть обязательное взятие. Выберите шашку, которой можно бить.", "Є обов'язкове взяття. Оберіть шашку, якою можна бити.", "A capture is mandatory. Select a piece that can capture."],
    ["У этой шашки сейчас нет доступных ходов.", "У цієї шашки зараз немає доступних ходів.", "This piece has no available moves right now."],
    ["Этой шашкой сейчас нельзя ходить.", "Цією шашкою зараз не можна ходити.", "This piece can't move right now."],
    ["Такой ход сейчас недоступен.", "Такий хід зараз недоступний.", "That move isn't available right now."],
    ["Ход отправлен.", "Хід надіслано.", "Move sent."],
    ["Сервер не принял ход.", "Сервер не прийняв хід.", "The server didn't accept the move."],
    ["Подключаемся к комнате...", "Підключаємося до кімнати...", "Joining the room..."],
    ["Комната заполнена. Вы наблюдаете за партией.", "Кімната заповнена. Ви спостерігаєте за партією.", "The room is full. You're watching the game."],
    ["Вы играете красными.", "Ви граєте червоними.", "You're playing red."],
    ["Вы играете чёрными.", "Ви граєте чорними.", "You're playing black."],
    ["Сессия устарела. Введите ник заново.", "Сесія застаріла. Введіть нікнейм заново.", "Session expired. Enter your nickname again."],
    ["Не удалось подключиться к комнате.", "Не вдалося підключитися до кімнати.", "Couldn't join the room."],
    ["Вы действительно хотите сдаться? Соперник победит.", "Ви дійсно хочете здатися? Суперник переможе.", "Do you really want to resign? Your opponent will win."],
    ["Не удалось завершить партию.", "Не вдалося завершити партію.", "Couldn't finish the game."],
    ["Не удалось отправить предложение ничьей.", "Не вдалося надіслати пропозицію нічиєї.", "Couldn't send the draw offer."],
    ["Запрос на реванш отправлен. Нужен ответ соперника.", "Запит на реванш надіслано. Потрібна відповідь суперника.", "Rematch request sent. Waiting for the opponent's reply."],
    ["Не удалось запросить реванш.", "Не вдалося запросити реванш.", "Couldn't request a rematch."],
    ["Поддавки: ", "Піддавки: ", "Giveaway: ", true],
    [" остался без шашек и победил.", " залишився без шашок і переміг.", " has no pieces left and wins.", true],
    [" остался без ходов и победил.", " залишився без ходів і переміг.", " has no moves left and wins.", true],
    ["У соперника не осталось шашек.", "У суперника не залишилося шашок.", "The opponent has no pieces left."],
    ["У соперника не осталось доступных ходов.", "У суперника не залишилося доступних ходів.", "The opponent has no available moves."],
    ["Ничья: позиция повторилась три раза.", "Нічия: позиція повторилася тричі.", "Draw: the position repeated three times."],
    ["Ничья: 80 полуходов без взятия или превращения в дамку.", "Нічия: 80 напівходів без взяття чи перетворення на дамку.", "Draw: 80 half-moves without a capture or promotion."],
    ["Партия не создана.", "Партію не створено.", "The game hasn't been created."],
    ["Партия уже завершена.", "Партію вже завершено.", "The game is already over."],
    ["Недопустимый ход.", "Недопустимий хід.", "Invalid move."],
    ["Вы сдались.", "Ви здалися.", "You resigned."],
    ["Игроки согласились на ничью.", "Гравці погодилися на нічию.", "The players agreed to a draw."],
    ["Компьютер отклонил предложение ничьей.", "Комп'ютер відхилив пропозицію нічиєї.", "The computer declined the draw offer."],
    ["Неизвестное действие.", "Невідома дія.", "Unknown action."],
    ["Компьютер (", "Комп'ютер (", "Computer (", true],
    ["С КОМПЬЮТЕРОМ", "З КОМП'ЮТЕРОМ", "VS COMPUTER"],
    ["Компьютер", "Комп'ютер", "Computer"],
    ["Сдаться", "Здатися", "Resign"],
    ["Сдаться?", "Здатися?", "Resign?"],
    ["Ждём соперника… Код комнаты: ", "Чекаємо на суперника… Код кімнати: ", "Waiting for the opponent… Room code: ", true],
    ["Летят шашки…", "Летять шашки…", "Pieces are flying…"],
    ["Ход красных", "Хід червоних", "Red's turn"],
    ["Ход чёрных", "Хід чорних", "Black's turn"],
    ["Бонусный удар!", "Бонусний удар!", "Bonus shot!"],
    ["Ваш ход: оттяните шашку назад и отпустите", "Ваш хід: відтягніть шашку назад і відпустіть", "Your turn: pull a piece back and release", true],
    ["Соперник бьёт ещё раз…", "Суперник б'є ще раз…", "The opponent shoots again…"],
    ["Ход соперника…", "Хід суперника…", "Opponent's turn…"],
    ["Ход компьютера…", "Хід комп'ютера…", "Computer's turn…"],
    [": оттяните шашку назад и отпустите", ": відтягніть шашку назад і відпустіть", ": pull a piece back and release", true],
    ["Компьютер победил", "Комп'ютер переміг", "The computer won"],
    ["Вы победили!", "Ви перемогли!", "You won!"],
    ["Победили красные", "Перемогли червоні", "Red wins"],
    ["Победили чёрные", "Перемогли чорні", "Black wins"],
    [": чистый удар, бонусный удар!", ": чистий удар, бонусний удар!", ": clean hit, bonus shot!", true],
    ["Не удалось сделать удар.", "Не вдалося зробити удар.", "The shot failed."],
    ["Вы проиграли", "Ви програли", "You lost"],
    ["Ждём соперника…", "Чекаємо на суперника…", "Waiting for the opponent…"],
    ["Ещё раз", "Ще раз", "Again"],
    ["В меню", "У меню", "Menu"],
    ["Меню", "Меню", "Menu"],
    ["Заново", "Заново", "Restart"],
    ["Соединение закрыто.", "З'єднання закрито.", "Connection closed."],
    ["КОД ", "КОД ", "CODE ", true],
    ["Выйти в меню? Текущая партия будет потеряна.", "Вийти в меню? Поточну партію буде втрачено.", "Exit to the menu? The current game will be lost."],
    ["Сдаться и выйти в меню?", "Здатися і вийти в меню?", "Resign and exit to the menu?"],
    ["Код комнаты", "Код кімнати", "Room code"],
    ["Отправьте код или ссылку другу, чтобы он присоединился.", "Надішліть код або посилання другу, щоб він приєднався.", "Send the code or link to a friend so they can join."],
    ["Поделиться", "Поділитися", "Share"],
    ["Ссылка для браузера", "Посилання для браузера", "Browser link"],
    ["Ссылка скопирована", "Посилання скопійовано", "Link copied"],
    ["Скопировать код", "Скопіювати код", "Copy code"],
    ["Код скопирован", "Код скопійовано", "Code copied"],
    ["Код: ", "Код: ", "Code: ", true],
    ["Сыграем в шашки? Код комнаты: ", "Зіграємо в шашки? Код кімнати: ", "Shall we play checkers? Room code: ", true], // текст сообщения при «Поделиться»
    ["Рейтинг", "Рейтинг", "Leaderboard"],
    ["Профиль", "Профіль", "Profile"],
    ["Партий", "Партій", "Games"],
    ["Побед", "Перемог", "Wins"],
    ["Поражений", "Поразок", "Losses"],
    ["Ничьих", "Нічиїх", "Draws"],
    ["Процент побед", "Відсоток перемог", "Win rate"],
    ["Время в игре", "Час у грі", "Time played"],
    ["Любимый режим", "Улюблений режим", "Favorite mode"],
    ["В игре с", "У грі з", "Playing since"],
    ["Тесты активированы", "Тести активовано", "Tests enabled"],
    ["Вы тестер, тесты выключены", "Ви тестувальник, тести вимкнені", "You are a tester, tests are off"],
    ["Выбери аватар", "Обери аватар", "Choose your avatar"],
    ["Моё фото", "Моє фото", "My photo"],
    ["Место", "Місце", "Rank"],
    ["Не удалось загрузить профиль.", "Не вдалося завантажити профіль.", "Couldn’t load the profile."],
    ["Сыграй первую партию, и здесь появится твоя статистика.", "Зіграй першу партію, і тут з’явиться твоя статистика.", "Play your first game and your stats will show up here."],
    ["Очки идут за победы в онлайн-партиях.", "Очки нараховуються за перемоги в онлайн-партіях.", "Points are earned for wins in online games."],
    ["Назад", "Назад", "Back"],
    ["Загрузка…", "Завантаження…", "Loading…"],
    ["Загрузка...", "Завантаження...", "Loading..."],
    ["Победа +", "Перемога +", "Win +", true],
    [", поражение −", ", поразка −", ", loss −", true],
    [" (ниже нуля не опускается). Считаются онлайн-партии.", " (нижче нуля не опускається). Враховуються онлайн-партії.", " (never drops below zero). Online games count.", true],
    ["Пока никого. Сыграйте онлайн и станьте первым!", "Поки нікого. Зіграйте онлайн і станьте першим!", "Nobody yet. Play online and be the first!"],
    [" очк.", " очк.", " pts", true],
    [" побед / ", " перемог / ", " wins / ", true],
    [" поражений · ", " поразок · ", " losses · ", true],
    [" поражений", " поразок", " losses", true],
    ["Вы: ", "Ви: ", "You: ", true],
    [" очк. · ", " очк. · ", " pts · ", true],
    [" побед, ", " перемог, ", " wins, ", true],
    ["место ", "місце ", "rank ", true],
    ["вне топа", "поза топом", "outside the top", true],
    ["Вы пока не играли рейтинговых партий.", "Ви поки не грали рейтингових партій.", "You haven't played any ranked games yet."],
    ["Не удалось загрузить рейтинг.", "Не вдалося завантажити рейтинг.", "Couldn't load the leaderboard."],
    ["Побеждает тот, кто выбил все шашки соперника.", "Перемагає той, хто вибив усі шашки суперника.", "The winner is whoever knocks out all of the opponent's pieces."],
    ["Соперник", "Суперник", "Opponent"],
    ["Компьютер", "Комп'ютер", "Computer"],
    ["Вдвоём", "Удвох", "Two players"],
    ["Сложность компьютера", "Складність комп'ютера", "Computer difficulty"],
    ["Начать игру", "Почати гру", "Start game"],
    ["Настройки", "Налаштування", "Settings"],
    ["Включён", "Увімкнено", "On"],
    ["Выключен", "Вимкнено", "Off"],
    ["Интерфейс", "Інтерфейс", "Interface"],
    ["Анимации: вкл", "Анімації: увімк.", "Animations: on"],
    ["Анимации: выкл", "Анімації: вимк.", "Animations: off"],
    ["Язык", "Мова", "Language"],
    ["Аккаунт", "Акаунт", "Account"],
    ["из Telegram", "з Telegram", "from Telegram"],
    ["имя не задано", "ім'я не задано", "name not set"],
    ["Изменить имя", "Змінити ім'я", "Change name"],
    ["Задать имя", "Задати ім'я", "Set name"],
    ["Приложение", "Застосунок", "App"],
    ["Обновить игру", "Оновити гру", "Update game"],
    ["Обновляем…", "Оновлюємо…", "Updating…"],
    ["Политика конфиденциальности", "Політика конфіденційності", "Privacy policy"],
    ["Играть с компьютером", "Грати з комп'ютером", "Play vs computer"],
    ["Играть онлайн", "Грати онлайн", "Play online"],
    ["Чапаев", "Чапаєв", "Chapaev"],
    ["Рейтинг", "Рейтинг", "Leaderboard"],
    ["Как тебя зовут?", "Як тебе звати?", "What's your name?"],
    ["Играть можно и без Telegram: ник хранится в этом браузере.", "Грати можна і без Telegram: нікнейм зберігається в цьому браузері.", "You can play without Telegram: the nickname is stored in this browser."],
    ["Ник", "Нікнейм", "Nickname"],
    ["Ник: от 2 до 20 символов (буквы, цифры, пробел, _ . -).", "Нікнейм: від 2 до 20 символів (літери, цифри, пробіл, _ . -).", "Nickname: 2 to 20 characters (letters, digits, space, _ . -)."],
    ["Входим…", "Входимо…", "Signing in…"],
    ["Не удалось войти. Попробуйте ещё раз.", "Не вдалося увійти. Спробуйте ще раз.", "Couldn't sign in. Please try again."],
    ["Нет связи с сервером.", "Немає зв'язку із сервером.", "No connection to the server."],
    ["Не удалось войти.", "Не вдалося увійти.", "Couldn't sign in."],
    ["Играть", "Грати", "Play"],
    ["Игра с компьютером", "Гра з комп'ютером", "Game vs computer"],
    ["Сложность", "Складність", "Difficulty"],
    ["Ваш цвет (красные ходят первыми)", "Ваш колір (червоні ходять першими)", "Your color (red moves first)"],
    ["Красные", "Червоні", "Red"],
    ["Чёрные", "Чорні", "Black"],
    ["Режим", "Режим", "Mode"],
    ["только что", "щойно", "just now"],
    [" мин назад", " хв тому", " min ago", true],
    ["Комнаты", "Кімнати", "Rooms"],
    ["Создай комнату, введи код или выбери из списка", "Створи кімнату, введи код або обери зі списку", "Create a room, enter a code or pick from the list"],
    [" · сменить ник", " · змінити нікнейм", " · change nickname", true],
    ["Создать комнату", "Створити кімнату", "Create room"],
    ["Открытая", "Відкрита", "Public"],
    ["Закрытая", "Закрита", "Private"],
    ["Открытая видна в списке, закрытая – только по коду.", "Відкрита видима в списку, закрита – лише за кодом.", "Public rooms appear in the list; private ones are code-only."],
    ["Войти по коду", "Увійти за кодом", "Join by code"],
    ["КОД", "КОД", "CODE"],
    ["Код состоит из 5 символов (буквы и цифры, без 0, 1, O, I, L).", "Код складається з 5 символів (літери та цифри, без 0, 1, O, I, L).", "The code has 5 characters (letters and digits, no 0, 1, O, I, L)."],
    ["Войти", "Увійти", "Join"],
    ["Открытые комнаты", "Відкриті кімнати", "Public rooms"],
    ["Пока никого. Создай открытую комнату, и она появится здесь.", "Поки нікого. Створи відкриту кімнату, і вона з'явиться тут.", "Nobody yet. Create a public room and it will appear here."],
    ["ждёт соперника", "чекає на суперника", "waiting for opponent", true],
    ["идёт партия", "триває партія", "game in progress", true],
    ["партия завершена", "партію завершено", "game over", true],
    ["код ", "код ", "code ", true],
    ["Смотреть", "Дивитися", "Watch"],
    ["Не удалось загрузить список. Попробуйте ещё раз.", "Не вдалося завантажити список. Спробуйте ще раз.", "Couldn't load the list. Please try again."],
    ["Обновить список", "Оновити список", "Refresh list"],
    // Сообщения сервера (воркера)
    ["Сессия гостя не распознана или устарела. Войдите заново.", "Сесію гостя не розпізнано або вона застаріла. Увійдіть заново.", "Guest session not recognized or expired. Please sign in again."],
    ["Не получены данные Telegram. Откройте Mini App из Telegram.", "Не отримано дані Telegram. Відкрийте Mini App з Telegram.", "No Telegram data received. Open the Mini App from Telegram."],
    ["Отсутствует подпись Telegram.", "Відсутній підпис Telegram.", "Telegram signature is missing."],
    ["Не удалось подтвердить подлинность Telegram.", "Не вдалося підтвердити автентичність Telegram.", "Couldn't verify Telegram authenticity."],
    ["Данные Telegram устарели. Закройте и снова откройте игру.", "Дані Telegram застаріли. Закрийте і знову відкрийте гру.", "Telegram data expired. Close and reopen the game."],
    ["Telegram не передал профиль пользователя.", "Telegram не передав профіль користувача.", "Telegram didn't pass the user profile."],
    ["Не удалось определить Telegram ID.", "Не вдалося визначити Telegram ID.", "Couldn't determine the Telegram ID."],
    ["Некорректный запрос.", "Некоректний запит.", "Invalid request."],
    ["Слишком много попыток. Попробуйте через ", "Забагато спроб. Спробуйте через ", "Too many attempts. Try again in ", true],
    [" мин.", " хв.", " min.", true],
    ["Повреждено состояние доски.", "Пошкоджено стан дошки.", "The board state is corrupted."],
    ["Комнату с таким кодом не найдено. Проверьте код.", "Кімнату з таким кодом не знайдено. Перевірте код.", "No room with that code was found. Check the code."],
    ["У вас уже есть открытые комнаты. Подождите или закройте старые.", "У вас уже є відкриті кімнати. Зачекайте або закрийте старі.", "You already have open rooms. Wait or close the old ones."],
    ["Зритель", "Глядач", "Spectator"],
    ["Вы наблюдаете за игрой и не можете в ней действовать.", "Ви спостерігаєте за грою і не можете в ній діяти.", "You're watching the game and can't take actions."],
    ["Вы не зарегистрированы в этой комнате. Откройте приглашение заново.", "Ви не зареєстровані в цій кімнаті. Відкрийте запрошення заново.", "You're not registered in this room. Open the invitation again."],
    ["Партия ещё не создана.", "Партію ще не створено.", "The game hasn't been created yet."],
    ["Во время партии выйти нельзя: сначала сдайтесь.", "Під час партії вийти не можна: спершу здайтеся.", "You can't leave during a game: resign first."],
    ["Некорректные координаты хода.", "Некоректні координати ходу.", "Invalid move coordinates."],
    ["Недопустимый ход. Обновите страницу и попробуйте снова.", "Недопустимий хід. Оновіть сторінку і спробуйте знову.", "Invalid move. Refresh the page and try again."],
    ["Это не «Чапаев».", "Це не «Чапаєв».", "This isn't Chapaev."],
    ["Недопустимый удар.", "Недопустимий удар.", "Invalid shot."],
    ["Слишком слабый удар.", "Занадто слабкий удар.", "The shot is too weak."],
    ["Ничья: все шашки вылетели с доски.", "Нічия: усі шашки вилетіли з дошки.", "Draw: all pieces flew off the board."],
    [" выбиты с доски.", " вибито з дошки.", " are knocked off the board.", true],
    [" сдался.", " здався.", " resigned.", true],
    ["Время на ход вышло: ", "Час на хід вийшов: ", "Time's up: ", true],
    ["Время на ход ещё не вышло.", "Час на хід ще не вийшов.", "Time for the move isn't up yet."],
    ["Реванш доступен после завершения партии.", "Реванш доступний після завершення партії.", "Rematch is available after the game ends."],
    // «Чапаев»: короткая суть и окно правил
    ["Оттяни шашку назад, как рогатку, и отпусти: выбей шашки соперника с доски.", "Відтягни шашку назад, як рогатку, і відпусти: вибий шашки суперника з дошки.", "Pull a piece back like a slingshot and release: knock the opponent's pieces off the board."],
    ["Правила игры", "Правила гри", "Game rules"],
    ["У каждого игрока ", "У кожного гравця ", "Each player has ", true],
    [" шашек.", " шашок.", " pieces.", true],
    ["Оттяни свою шашку назад, как рогатку, и отпусти. Выбей шашки соперника с доски.", "Відтягни свою шашку назад, як рогатку, і відпусти. Вибий шашки суперника з дошки.", "Pull your piece back like a slingshot and release. Knock the opponent's pieces off the board."],
    ["Выбил чужую шашку и не потерял свою: получаешь бонусный удар (не больше ", "Вибив чужу шашку і не втратив свою: отримуєш бонусний удар (не більше ", "Knock out an enemy piece without losing yours and you get a bonus shot (no more than ", true],
    [" ударов подряд).", " ударів поспіль).", " shots in a row).", true],
    ["Вылетела своя шашка: она выбывает.", "Вилетіла своя шашка: вона вибуває.", "If your own piece falls off, it's out."],
    ["Боковые борта отбивают шашки, вылететь можно только через верх и низ.", "Бічні борти відбивають шашки, вилетіти можна лише через верх і низ.", "The side walls bounce pieces back; they can only fall off through the top and bottom."],
    ["Все шашки игрока ", "Усі шашки гравця ", "All pieces of player ", true],
    ["Все шашки соперника выбиты с доски.", "Усі шашки суперника вибито з дошки.", "All of the opponent's pieces are knocked off the board."],
    // Статичный текст index.html (экран партии)
    ["КОМНАТА", "КІМНАТА", "ROOM"],
    ["ЧЁРНЫЕ · ИГРОК 2", "ЧОРНІ · ГРАВЕЦЬ 2", "BLACK · PLAYER 2"],
    ["КРАСНЫЕ · ИГРОК 1", "ЧЕРВОНІ · ГРАВЕЦЬ 1", "RED · PLAYER 1"],
    ["ТЕКУЩАЯ ПАРТИЯ", "ПОТОЧНА ПАРТІЯ", "CURRENT GAME"],
    ["Дамка", "Дамка", "King"],
    ["Классические шашки · 8 × 8", "Класичні шашки · 8 × 8", "Classic checkers · 8 × 8"],
    ["Игроки", "Гравці", "Players"],
    ["Игровая доска 8 на 8", "Ігрова дошка 8 на 8", "Game board 8 by 8"]
  ];

  // --- Подготовка таблиц ---
  var CYR = /[\u0400-\u04FF]/;
  var EXACT = {}, FRAG = {}, fragKeys = [];
  function nk(s) { return String(s).replace(/\s+/g, " "); }
  // Эмодзи и значки (⚡ 🏆 ← ✓ …) в словарь не входят: игра может заменить их картинками или отрезать от текста.
  // Перед переводом они отделяются от фразы и возвращаются на своё место без изменений.
  var SYM = "[\\u2190-\\u21FF\\u2300-\\u2BFF\\uFE0E\\uFE0F\\u200D\\u{1F000}-\\u{1FFFF}]";
  var LEAD = new RegExp("^(?:" + SYM + "+\\s*)+", "u"), TRAIL = new RegExp("(?:\\s*" + SYM + "+)+$", "u");
  function bare(t) { return String(t).replace(LEAD, "").replace(TRAIL, ""); }
  DICT.forEach(function (e) {
    var k = nk(bare(e[0]));
    e[1] = bare(e[1]); e[2] = bare(e[2]);
    EXACT[k.trim()] = e;
    if (e[3]) { FRAG[k] = e; fragKeys.push(k); }
  });
  fragKeys.sort(function (a, b) { return b.length - a.length; });
  var fragRe = fragKeys.length ? new RegExp(fragKeys.map(function (k) {
    return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  }).join("|"), "g") : null;

  // Обратный словарь (украинский/английский -> русский): нужен, чтобы вернуть исходный текст узла, если игра
  // разрезала его (иконки вместо эмодзи) и мы потеряли запись о переводе.
  var REV = {};
  DICT.forEach(function (e) {
    if (e[3]) return;
    var ru = nk(bare(e[0])).trim();
    [1, 2].forEach(function (i) {
      var x = nk(bare(e[i])).trim();
      if (x && x !== ru && !REV[x]) REV[x] = ru;
    });
  });
  function untr(s) {
    if (!s || !/\p{L}/u.test(s)) return s; // любая письменность, не только латиница и кириллица
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    var r = REV[nk(m[2])];
    if (r) return m[1] + r + m[3];
    var mid = bare(m[2]);
    if (mid !== m[2]) {
      r = REV[nk(mid).trim()];
      if (r) { var at = m[2].indexOf(mid); return m[1] + m[2].slice(0, at) + r + m[2].slice(at + mid.length) + m[3]; }
    }
    return s;
  }

  var lang = FALLBACK_LANG;
  // Перевод записи словаря на текущий язык: ru = исходник, uk и en лежат в самой записи, остальные языки подгружаются из i18n/<язык>.js
  function val(e) { return lang === "uk" ? e[1] : (e.t && e.t[lang] !== undefined ? e.t[lang] : e[2]); }
  var packsLoaded = {}, packQueue = {};
  function needPack(l) { return l !== "ru" && l !== "uk" && l !== "en"; }
  function addPack(l) {
    var p = window.I18N_PACKS && window.I18N_PACKS[l];
    if (!p) return false;
    DICT.forEach(function (e) {
      var t = p[e[0]];
      if (t === undefined) return;
      t = bare(t);
      (e.t = e.t || {})[l] = t;
      if (e[3]) return;
      var ru = nk(bare(e[0])).trim(), x = nk(t).trim();
      if (x && x !== ru && !REV[x]) REV[x] = ru;
    });
    packsLoaded[l] = true;
    return true;
  }
  function ensurePack(l, cb) {
    if (!needPack(l) || packsLoaded[l]) { cb(); return; }
    if (packQueue[l]) { packQueue[l].push(cb); return; }
    packQueue[l] = [cb];
    var sc = document.createElement("script");
    function done() { var q = packQueue[l]; delete packQueue[l]; q.forEach(function (f) { try { f(); } catch (e) {} }); }
    sc.onload = function () { addPack(l); done(); };
    sc.onerror = function () { done(); }; // нет файла или нет сети: останется английский
    sc.src = "i18n/" + l + ".js?v=" + PACK_VER;
    document.head.appendChild(sc);
  }

  function fastOn() { try { return localStorage.getItem("checkers_fast_menu") === "1"; } catch (e) { return false; } }

  var shimmers = [];
  function shimmer(on) {
    shimmers.forEach(function (a) { a.cancel(); });
    shimmers = [];
    if (!on) return;
    var els = document.querySelectorAll("#mainMenu .ui-panel > *");
    for (var i = 0; i < els.length; i++) {
      if (els[i].animate) shimmers.push(els[i].animate([{ opacity: 1 }, { opacity: 0.45 }, { opacity: 1 }], { duration: 900, iterations: Infinity }));
    }
  }

  function tr(s) {
    if (lang === "ru" || !s || !CYR.test(s)) return s;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    var core = nk(m[2]), e = EXACT[core];
    if (e) return m[1] + val(e).trim() + m[3];
    var mid = bare(m[2]);
    if (mid !== m[2]) { // фраза с эмодзи/значком по краям: переводим саму фразу, значки возвращаем на место
      e = EXACT[nk(mid).trim()];
      if (e) { var at = m[2].indexOf(mid); return m[1] + m[2].slice(0, at) + val(e).trim() + m[2].slice(at + mid.length) + m[3]; }
    }
    return fragRe ? s.replace(fragRe, function (k) {
      var f = FRAG[nk(k)], args = arguments, at = args[args.length - 2], full = args[args.length - 1];
      if (!f) return k;
      // не трогаем совпадение внутри чужого слова (например «место » в «вместо »)
      if (/[\u0400-\u04FF]/.test(k.charAt(0)) && at > 0 && /[\u0400-\u04FF]/.test(full.charAt(at - 1))) return k;
      return val(f);
    }) : s;
  }

  // --- Применение перевода к DOM (с запоминанием исходного русского текста) ---
  var textRec = new WeakMap(), attrRec = new WeakMap();
  var ATTRS = ["aria-label", "title", "placeholder", "alt"];

  // dry = true: ничего не меняем, только собираем элементы, чей текст изменится (для плавной смены)
  function doText(n, full, dry, list) {
    var v = n.nodeValue, r = textRec.get(n);
    var src = (r && v === r.out) ? r.src : ((full || lang !== "ru") ? untr(v) : v);
    if (!CYR.test(src)) { if (!dry && r) textRec.delete(n); return; }
    var out = lang === "ru" ? src : tr(src);
    if (dry) { if (out !== v && n.parentElement) list.push(n.parentElement); return; }
    textRec.set(n, { src: src, out: out });
    if (out !== v) n.nodeValue = out;
  }
  function doAttr(el, a, full) {
    var v = el.getAttribute(a);
    if (v == null) return;
    var rec = attrRec.get(el); if (!rec) { rec = {}; attrRec.set(el, rec); }
    var r = rec[a], src = (r && v === r.out) ? r.src : ((full || lang !== "ru") ? untr(v) : v);
    if (!CYR.test(src)) { delete rec[a]; return; }
    var out = lang === "ru" ? src : tr(src);
    rec[a] = { src: src, out: out };
    if (out !== v) el.setAttribute(a, out);
  }
  function walk(root, full, dry, list) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root, full, dry, list); return; }
    if (root.nodeType !== 1) return;
    var tag = root.tagName;
    if (tag === "SCRIPT" || tag === "STYLE") return;
    if (!dry) ATTRS.forEach(function (a) { if (root.hasAttribute(a)) doAttr(root, a, full); });
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c, full, dry, list);
  }
  function applyAll() {
    document.documentElement.lang = lang;
    if (document.body) walk(document.body, true);
    var t = document.title, tt = tr(untr(t));
    if (lang === "ru") { if (document.title !== "Шашки онлайн") document.title = "Шашки онлайн"; }
    else if (CYR.test(t) && tt !== t) document.title = tt;
  }

  var observer = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "characterData") doText(m.target, false);
      else if (m.type === "attributes") doAttr(m.target, m.attributeName, false);
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j], false);
    }
    ensureMenuButton();
  });

  // --- Определение языка: ручной выбор > язык телефона > язык Telegram > страна по IP ---
  function supported(code) {
    var c = String(code || "").toLowerCase().split(/[-_]/)[0];
    if (c === "ua") c = "uk";
    return LANGS.indexOf(c) >= 0 ? c : null;
  }
  function saved() { try { return supported(localStorage.getItem(STORAGE_KEY)); } catch (e) { return null; } }
  function detectLocal() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length; i++) { var s = supported(list[i]); if (s) return s; }
    try {
      var u = window.Telegram.WebApp.initDataUnsafe.user;
      var t = u && supported(u.language_code); if (t) return t;
    } catch (e) {}
    return null;
  }
  function detectByIp(done) {
    try {
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, IP_TIMEOUT_MS);
      fetch(IP_GEO_URL, ctl ? { signal: ctl.signal } : undefined)
        .then(function (r) { return r.json(); })
        .then(function (j) {
          clearTimeout(timer);
          var c = j && j.country ? String(j.country).toUpperCase() : "";
          done(c ? (IP_COUNTRY_LANG[c] || "en") : null);
        })
        .catch(function () { clearTimeout(timer); done(null); });
    } catch (e) { done(null); }
  }

  var listeners = [], changeCbs = [];
  function paintLang() {
    applyAll();
    var btn = document.getElementById("i18nLangBtn");
    if (btn) btn.firstChild.textContent = "🌐 " + SHORT[lang];
    listeners = listeners.filter(function (f) { return f(); });
    changeCbs.forEach(function (f) { try { f(); } catch (e) {} });
  }
  var fadeTimer = 0, fadeEls = [];
  function fadeRestore(clearTransition) {
    fadeEls.forEach(function (el) {
      var p = el.__i18nPrev; if (!p) return;
      if (clearTransition) { el.style.transition = p.t; delete el.__i18nPrev; } else el.style.color = p.c;
    });
    if (clearTransition) fadeEls = [];
  }
  var wantLang = "";
  function setLang(l, persist) {
    l = supported(l); if (!l) return;
    if (persist) { try { localStorage.setItem(STORAGE_KEY, l); } catch (e) {} }
    wantLang = l;
    if (persist && l !== lang && window.SMOOTH && window.SMOOTH("P") && blinkLang(l, persist)) return;
    if (fastOn()) shimmer(needPack(l) && !packsLoaded[l]); // у тестеров карточка мерцает, пока язык скачивается
    ensurePack(l, function () { if (wantLang === l) { shimmer(false); applyLang(l, persist); } }); // файл перевода подгружается один раз, потом язык меняется мгновенно
  }
  // Мигает только текст внутри карточки (цвет букв): сама карточка, кнопки и фон не затухают.
  // Пока текст гаснет, параллельно грузятся перевод и шрифт; замена в момент, когда букв не видно.
  var blink = null;
  function textEls(root) {
    return Array.prototype.filter.call(root.querySelectorAll("*"), function (e) {
      return e.getClientRects().length && Array.prototype.some.call(e.childNodes, function (c) { return c.nodeType === 3 && c.nodeValue.trim(); });
    });
  }
  function fadeText(els, ms, out) {
    var colors = els.map(function (e) { return getComputedStyle(e).color; }); // сначала все цвета, потом анимации: иначе дети унаследуют промежуточный
    return els.map(function (e, i) {
      var frames = [{ color: colors[i] }, { color: "transparent" }];
      return out ? e.animate(frames, { duration: ms, iterations: Infinity, direction: "alternate", easing: "ease-in-out" })
        : e.animate(frames.reverse(), { duration: ms, easing: "ease-in-out" });
    });
  }
  // Вариант "opacity": каждая надпись временно в своём слое, видеокарта меняет только прозрачность, буквы не перерисовываются.
  // Обёртки и will-change живут только пока идёт мигание.
  function liftText(root) {
    var els = [], undo = [];
    var found = textEls(root).map(function (e) {
      var cs = getComputedStyle(e);
      var plain = !e.childElementCount && cs.backgroundColor === "rgba(0, 0, 0, 0)" && cs.backgroundImage === "none" && parseFloat(cs.borderTopWidth) === 0;
      return { e: e, plain: plain, inline: cs.display === "inline" };
    });
    found.forEach(function (f) {
      var e = f.e;
      if (f.plain) { // у элемента нет своей подложки: гасим его целиком, без обёртки
        var will = e.style.willChange, display = e.style.display;
        e.style.willChange = "opacity";
        if (f.inline) e.style.display = "inline-block";
        els.push(e);
        undo.push(function () { e.style.willChange = will; e.style.display = display; });
        return;
      }
      Array.prototype.slice.call(e.childNodes).forEach(function (n) {
        if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
        var s = document.createElement("span");
        s.style.cssText = "display:inline-block;max-width:100%;will-change:opacity";
        if (/^\s/.test(n.nodeValue)) s.style.marginLeft = ".28em"; // пробел на краю обёртки иначе пропадает
        if (/\s$/.test(n.nodeValue)) s.style.marginRight = ".28em";
        e.replaceChild(s, n);
        s.appendChild(n);
        els.push(s);
        undo.push(function () {
          if (!s.parentNode) return;
          while (s.firstChild) s.parentNode.insertBefore(s.firstChild, s);
          s.remove();
        });
      });
    });
    return { els: els, undo: undo };
  }
  function startFade(panel, ms, out) {
    var lifted = window.SMOOTH("O") ? liftText(panel) : null, anims;
    if (lifted) anims = lifted.els.map(function (e) {
      return e.animate(out ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }],
        { duration: ms, iterations: out ? Infinity : 1, direction: out ? "alternate" : "normal", easing: "ease-in-out" });
    });
    else anims = fadeText(textEls(panel), ms, out);
    return { anims: anims, stop: function () {
      anims.forEach(function (a) { a.cancel(); });
      if (lifted) lifted.undo.forEach(function (u) { u(); });
      lifted = null;
    } };
  }
  function blinkLang(l, persist) {
    var panel = document.querySelector("#mainMenu .ui-panel"), cfg = window.BLINK;
    if (!panel || !panel.animate || !cfg) return false;
    if (blink) blink.stop();
    var run = blink = startFade(panel, cfg.ms, true);
    if (!run.anims.length) { run.stop(); return false; }
    if (window.UI_BUSY) window.UI_BUSY(cfg.ms * 4);
    var pack = new Promise(function (r) { ensurePack(l, r); });
    var font = document.fonts && document.fonts.load
      ? Promise.all([400, 600, 700].map(function (w) { return document.fonts.load(w + " 16px " + getComputedStyle(panel).fontFamily, NAMES[l]); })).catch(function () {})
      : Promise.resolve();
    var limit = new Promise(function (r) { setTimeout(r, 1500); }); // медленный шрифт не держит экран
    var min = new Promise(function (r) { setTimeout(r, cfg.ms); });
    Promise.all([pack, Promise.race([font, limit]), min]).then(function () {
      var full = cfg.ms * 2, wait = (cfg.ms - ((run.anims[0].currentTime || 0) % full) + full) % full; // до ближайшего «букв не видно»
      if (wait > full - 60) wait = 0;
      setTimeout(function () {
        if (wantLang !== l || blink !== run) return;
        run.stop();
        applyLang(l, persist);
        var back = blink = startFade(panel, cfg.ms, false);
        setTimeout(function () { back.stop(); }, cfg.ms + 30);
      }, wait);
    });
    return true;
  }
  function applyLang(l, persist) {
    var changed = l !== lang;
    clearTimeout(fadeTimer);
    if (fadeEls.length) { fadeRestore(false); fadeRestore(true); } // прошлая смена не закончилась: вернуть всё как было
    lang = l;
    if (!changed || !LANG_FADE_ENABLED || !persist || !document.body) { paintLang(); return; }
    if (window.SMOOTH && window.SMOOTH("P")) { paintLang(); return; } // мигание делает blinkLang, здесь только замена текста
    var card = fastOn() && document.querySelector("#mainMenu .ui-panel");
    if (card) {
      if (!document.getElementById("i18nFadeCss")) {
        var st = document.createElement("style"); st.id = "i18nFadeCss";
        st.textContent = ".i18n-fade,.i18n-fade *{transition:color .14s linear!important}.i18n-out,.i18n-out *{color:transparent!important;transition:none!important}";
        document.head.appendChild(st);
      }
      // текст меняется сразу, пока он прозрачен, и в следующем кадре плавно проявляется (без паузы перед сменой)
      clearTimeout(fadeTimer);
      card.classList.remove("i18n-fade");
      card.classList.add("i18n-out");
      paintLang();
      requestAnimationFrame(function () {
        card.classList.add("i18n-fade");
        card.classList.remove("i18n-out");
        fadeTimer = setTimeout(function () { card.classList.remove("i18n-fade"); }, 170);
      });
      return;
    }
    // плавная смена: быстро гасим только слова, которые изменятся, меняем текст и показываем снова
    var list = [];
    walk(document.body, true, true, list);
    var seen = [];
    list.forEach(function (el) {
      if (seen.indexOf(el) >= 0 || el === document.body || el === document.documentElement || el.children.length > 6) return;
      seen.push(el);
    });
    if (!seen.length) { paintLang(); return; }
    fadeEls = seen;
    var tr0 = "color " + LANG_FADE_MS + "ms ease";
    seen.forEach(function (el) {
      el.__i18nPrev = { c: el.style.color, t: el.style.transition };
      el.style.transition = el.style.transition ? el.style.transition + ", " + tr0 : tr0;
      el.style.color = "transparent";
    });
    fadeTimer = setTimeout(function () {
      paintLang();
      fadeRestore(false);
      fadeTimer = setTimeout(function () { fadeRestore(true); }, LANG_FADE_MS + 40);
    }, LANG_FADE_MS);
  }

  // --- Переключатель языка: одно поле-селектор с поиском (для настроек) ---
  var ENG = { ru: "Russian", uk: "Ukrainian", en: "English", es: "Spanish", pt: "Portuguese", de: "German", fr: "French", it: "Italian", tr: "Turkish", pl: "Polish", ar: "Arabic", id: "Indonesian", hi: "Hindi", vi: "Vietnamese", ja: "Japanese", ko: "Korean" };
  var SEARCH_PH = { ru: "Поиск языка", uk: "Пошук мови" };
  function picker() {
    var box = document.createElement("div");
    box.style.cssText = "margin-top:8px;position:relative";
    var head = document.createElement("button");
    head.type = "button";
    head.style.cssText = "display:flex;justify-content:space-between;align-items:center;width:100%;padding:12px 14px;border-radius:12px;font-size:15px;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:var(--panel-2,#222733);color:var(--text,#f4f5f7)";
    var headText = document.createElement("span");
    var arrow = document.createElement("span");
    arrow.textContent = "▾"; arrow.style.cssText = "opacity:.7;margin-left:8px";
    head.append(headText, arrow);
    var drop = document.createElement("div");
    drop.style.cssText = "display:none;margin-top:6px;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:var(--panel-2,#222733);padding:6px";
    var inp = document.createElement("input");
    inp.type = "text"; inp.autocomplete = "off"; inp.spellcheck = false;
    inp.style.cssText = "width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;font-size:15px;border:1px solid rgba(255,255,255,.14);background:var(--panel,#1a1e27);color:var(--text,#f4f5f7);outline:none";
    var list = document.createElement("div");
    list.style.cssText = "max-height:220px;overflow-y:auto;margin-top:6px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain";
    drop.append(inp, list);
    box.append(head, drop);
    var items = LANGS.map(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = NAMES[c];
      b.style.cssText = "display:block;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:8px;background:none;font-size:15px;cursor:pointer";
      b.addEventListener("click", function () { drop.style.display = "none"; setLang(c, true); });
      list.appendChild(b);
      return [c, b];
    });
    function filter() {
      var q = inp.value.trim().toLowerCase();
      items.forEach(function (p) {
        var c = p[0];
        var hit = !q || (NAMES[c] + " " + ENG[c] + " " + c).toLowerCase().indexOf(q) !== -1;
        p[1].style.display = hit ? "block" : "none";
      });
    }
    inp.addEventListener("input", filter);
    head.addEventListener("click", function () {
      var open = drop.style.display === "none";
      drop.style.display = open ? "block" : "none";
      if (open) { inp.value = ""; filter(); inp.placeholder = SEARCH_PH[lang] || "Search language";
        if (!fastOn()) inp.focus(); // у тестеров без автофокуса: клавиатура меняла высоту экрана
      }
    });
    function paint() {
      if (listeners.length > 0 && box.__seen && !box.isConnected) return false; // окно закрыли: подписка больше не нужна
      if (box.isConnected) box.__seen = true;
      headText.textContent = "🌐  " + NAMES[lang];
      items.forEach(function (p) {
        var on = p[0] === lang;
        p[1].style.background = on ? "var(--accent,#d9b56d)" : "none";
        p[1].style.color = on ? "#1a1e27" : "var(--text,#f4f5f7)";
      });
      return true;
    }
    paint(); listeners.push(paint);
    return box;
  }

  // --- Кнопка языка справа вверху главного меню ---
  function ensureMenuButton() {
    var menu = document.getElementById("mainMenu");
    if (!menu || document.getElementById("i18nLangBtn")) return;
    var wrap = document.createElement("div");
    wrap.id = "i18nLangBtn";
    wrap.style.cssText = "position:fixed;right:12px;z-index:9600;top:calc(env(safe-area-inset-top,0px) + var(--tg-content-safe-area-inset-top,0px) + 12px)";
    var btn = document.createElement("button");
    btn.type = "button"; btn.textContent = "🌐 " + SHORT[lang];
    btn.setAttribute("aria-label", "Language");
    btn.style.cssText = "height:38px;padding:0 12px;border-radius:19px;border:1px solid rgba(255,255,255,.12);background:var(--panel-2,#222733);color:var(--text,#f4f5f7);font-size:14px;font-weight:600;cursor:pointer";
    var list = document.createElement("div");
    list.style.cssText = "display:none;position:absolute;right:0;top:44px;min-width:150px;max-height:min(60vh,420px);overflow-y:auto;background:var(--panel,#1a1e27);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:6px;box-shadow:0 10px 30px rgba(0,0,0,.5)";
    LANGS.forEach(function (c) {
      var it = document.createElement("button");
      it.type = "button";
      it.style.cssText = "display:block;width:100%;text-align:left;padding:11px 12px;border:0;border-radius:10px;background:none;color:var(--text,#f4f5f7);font-size:15px;cursor:pointer";
      it.textContent = NAMES[c];
      it.addEventListener("click", function (e) { e.stopPropagation(); list.style.display = "none"; setLang(c, true); mark(); });
      list.appendChild(it);
    });
    function mark() {
      Array.prototype.forEach.call(list.children, function (it, i) {
        it.style.color = LANGS[i] === lang ? "var(--accent,#d9b56d)" : "var(--text,#f4f5f7)";
        it.style.fontWeight = LANGS[i] === lang ? "700" : "400";
      });
    }
    btn.addEventListener("click", function (e) { e.stopPropagation(); mark(); list.style.display = list.style.display === "none" ? "block" : "none"; });
    document.addEventListener("click", function () { list.style.display = "none"; });
    wrap.appendChild(btn); wrap.appendChild(list);
    menu.appendChild(wrap);
    listeners.push(function () { if (!wrap.isConnected) return false; mark(); return true; });
  }

  // --- Системные окна: alert/confirm и Telegram showAlert/showConfirm/showPopup ---
  try {
    var _alert = window.alert, _confirm = window.confirm;
    window.alert = function (m) { return _alert.call(window, tr(String(m))); };
    window.confirm = function (m) { return _confirm.call(window, tr(String(m))); };
  } catch (e) {}
  try {
    var W = window.Telegram.WebApp;
    ["showAlert", "showConfirm"].forEach(function (n) {
      var f = W[n]; if (typeof f !== "function") return;
      W[n] = function (m) { var a = Array.prototype.slice.call(arguments); a[0] = tr(String(m)); return f.apply(W, a); };
    });
    var _popup = W.showPopup;
    if (typeof _popup === "function") W.showPopup = function (p) {
      try {
        p = Object.assign({}, p);
        if (p.title) p.title = tr(p.title);
        if (p.message) p.message = tr(p.message);
        if (p.buttons) p.buttons = p.buttons.map(function (b) { return Object.assign({}, b, b.text ? { text: tr(b.text) } : {}); });
      } catch (e) {}
      return _popup.apply(W, [p].concat(Array.prototype.slice.call(arguments, 1)));
    };
  } catch (e) {}

  // --- Старт ---
  var forced = saved();
  lang = forced || (AUTO_DETECT ? detectLocal() : null) || FALLBACK_LANG;
  var needIp = !forced && AUTO_DETECT && IP_DETECT_ENABLED && !(detectLocal());

  // Язык для сообщений бота: ручной выбор в игре, иначе язык телефона (любой, не только 3 языка игры), иначе язык Telegram.
  function preferred() {
    var s = saved(); if (s) return s;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length; i++) {
      var c = String(list[i] || "").toLowerCase().split(/[-_]/)[0];
      if (/^[a-z]{2}$/.test(c)) return c === "ua" ? "uk" : c;
    }
    try {
      var tg = String(window.Telegram.WebApp.initDataUnsafe.user.language_code || "").toLowerCase().split(/[-_]/)[0];
      if (/^[a-z]{2}$/.test(tg)) return tg;
    } catch (e) {}
    return "";
  }
  window.I18N = { get lang() { return lang; }, set: function (l) { setLang(l, true); }, picker: picker, tr: tr, preferred: preferred,
    onChange: function (fn) { changeCbs.push(fn); } };

  ensurePack(lang, function () { if (document.body) paintLang(); }); // язык телефона не из тройки ru/uk/en: подгрузить его перевод
  function start() {
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    applyAll(); ensureMenuButton();
    if (needIp) detectByIp(function (l) { if (l && !saved()) setLang(l, false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
