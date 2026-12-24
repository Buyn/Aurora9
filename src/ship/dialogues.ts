import { shipTelemetry } from './telemetry';

export interface DialogueChoice {
  label: string;
  nextNodeId: string | null;
  actionEvent?: string;
}

export interface DialogueNode {
  id: string;
  text: string | (() => string);
  choices: DialogueChoice[];
}

export interface CrewCharacterProfile {
  id: string;
  name: string;
  role: string;
  accent: string;
  photoUrl: string;
  chromaKey: 'green' | 'magenta';
  startNodeId: string;
  nodes: Record<string, DialogueNode>;
}

export const CREW_PROFILES: Record<string, CrewCharacterProfile> = {
  anna: {
    id: 'anna',
    name: 'Анна Волкова',
    role: 'Капитан «Авроры-9»',
    accent: '#38bdf8',
    photoUrl: '/src/assets/images/crew_anna_captain_1798111898907.jpg',
    chromaKey: 'green',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Добро пожаловать на мостик! Реактор держит ${Math.round(shipTelemetry.reactorTemp)} K, курс на Туманность Авроры стабилен. Чем могу помочь?`,
        choices: [
          { label: 'Расскажите о маршруте корабля', nextNodeId: 'route' },
          { label: 'Запустить пробный гиперпрыжок!', nextNodeId: 'jump', actionEvent: 'ship-hyperjump' },
          { label: 'Какие отсеки стоит посетить?', nextNodeId: 'tour' },
        ],
      },
      route: {
        id: 'route',
        text: 'Мы находимся на орбите газового гиганта в секторе Лебедя. За панорамным иллюминатором — система Авроры, наша главная исследовательская цель.',
        choices: [
          { label: 'Как чувствует себя экипаж?', nextNodeId: 'crew' },
          { label: 'Проверим гипердвигатель прямо сейчас', nextNodeId: 'jump', actionEvent: 'ship-hyperjump' },
          { label: 'Спасибо, капитан', nextNodeId: null },
        ],
      },
      jump: {
        id: 'jump',
        text: () =>
          `Импульс гипердвигателя активирован! Поток подскочил до ${shipTelemetry.hyperFlux.toFixed(1)} ТВт — смотрите на звёзды за лобовым стеклом!`,
        choices: [
          { label: 'Впечатляет! Что ещё на борту?', nextNodeId: 'tour' },
          { label: 'Отлично, пойду осматривать палубы', nextNodeId: null },
        ],
      },
      tour: {
        id: 'tour',
        text: 'Слева от мостика — наш огромный биокупол с холмами, лесом и озером. Справа — обсерватория, а по коридору открыт уютный камбуз.',
        choices: [
          { label: 'Кто заведует садом?', nextNodeId: 'crew' },
          { label: 'Обязательно загляну туда!', nextNodeId: null },
        ],
      },
      crew: {
        id: 'crew',
        text: 'Кира ухаживает за ботаническим парком, Елена изучает звёзды в обсерватории, Игорь следит за реактором, а Максим и Мария ждут всех в камбузе.',
        choices: [
          { label: 'Вернуться к началу', nextNodeId: 'greet' },
          { label: 'До встречи, капитан', nextNodeId: null },
        ],
      },
    },
  },

  kira: {
    id: 'kira',
    name: 'Кира Савельева',
    role: 'Главный ботаник',
    accent: '#34d399',
    photoUrl: '/src/assets/images/crew_kira_botanist_1798111901566.jpg',
    chromaKey: 'magenta',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Привет! Ты в нашем новом биокуполе. Сейчас здесь ${shipTelemetry.gardenTemp.toFixed(1)} °C, кислород ${shipTelemetry.gardenO2.toFixed(1)}%, режим: «${shipTelemetry.getGardenMode().name}».`,
        choices: [
          { label: 'Какие зоны есть в этом парке?', nextNodeId: 'zones' },
          { label: 'Переключи освещение биокупола', nextNodeId: 'light', actionEvent: 'ship-cycle-garden' },
          { label: 'Можно подняться на холмы?', nextNodeId: 'hills' },
        ],
      },
      zones: {
        id: 'zones',
        text: 'Мы разделили парк на 4 биома: тенистая Зона леса на северо-западе, цветущая Зона полей с гидропоникой, Зона воды с лагуной и высокие Холмы на юго-западе!',
        choices: [
          { label: 'Как работает экосистема?', nextNodeId: 'eco' },
          { label: 'Давай сменим освещение купола', nextNodeId: 'light', actionEvent: 'ship-cycle-garden' },
          { label: 'Пойду гулять по зонам!', nextNodeId: null },
        ],
      },
      light: {
        id: 'light',
        text: () =>
          `Готово! Включила режим «${shipTelemetry.getGardenMode().name}». Обрати внимание, как графики кислорода и влажности сразу реагируют на смену спектра.`,
        choices: [
          { label: 'Включи следующий режим света', nextNodeId: 'light', actionEvent: 'ship-cycle-garden' },
          { label: 'Расскажи про 4 зоны сада', nextNodeId: 'zones' },
          { label: 'Очень красиво, спасибо!', nextNodeId: null },
        ],
      },
      hills: {
        id: 'hills',
        text: 'Конечно! Просто наведи луч телепортации прямо на склон или вершину холма на юго-западе — оттуда открывается потрясающий вид на озеро и весь купол.',
        choices: [
          { label: 'А что выращиваете на полях?', nextNodeId: 'eco' },
          { label: 'Сейчас телепортируюсь наверх!', nextNodeId: null },
        ],
      },
      eco: {
        id: 'eco',
        text: 'Гидропонные башни вдоль северной террасы дают свежую зелень и мяту для камбуза Максима, а озерцо поддерживает идеальную влажность воздуха.',
        choices: [
          { label: 'Вернуться в начало', nextNodeId: 'greet' },
          { label: 'Отличная работа, Кира!', nextNodeId: null },
        ],
      },
    },
  },

  elena: {
    id: 'elena',
    name: 'Елена Морозова',
    role: 'Астрофизик',
    accent: '#818cf8',
    photoUrl: '/src/assets/images/crew_elena_astrophysicist_1798111900880.jpg',
    chromaKey: 'green',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Здравствуй! Сейчас на голографическом планетарии открыта «${shipTelemetry.getCurrentOrrery().name}». Наблюдаем за кольцами гиганта.`,
        choices: [
          { label: 'Что это за планета за куполом?', nextNodeId: 'planet' },
          { label: 'Как переключить звёздную систему?', nextNodeId: 'orrery' },
          { label: 'Ты давно в экспедиции?', nextNodeId: 'story' },
        ],
      },
      planet: {
        id: 'planet',
        text: 'Это Аврора-IV — голубой газовый гигант с ледяными кольцами и крошечной луной. Его гравитация идеальна для нашего орбитального привала.',
        choices: [
          { label: 'Как управлять планетарием?', nextNodeId: 'orrery' },
          { label: 'Красивое зрелище, спасибо!', nextNodeId: null },
        ],
      },
      orrery: {
        id: 'orrery',
        text: 'Просто нажми прямо на голограмму звёзд в центре зала — она переключит проекцию между Системой Авроры, Кеплер-186 и Туманностью Ориона.',
        choices: [
          { label: 'А как тебе новый купол?', nextNodeId: 'story' },
          { label: 'Попробую прямо сейчас!', nextNodeId: null },
        ],
      },
      story: {
        id: 'story',
        text: 'Уже третий год на борту. После реконструкции купола обзор стал безупречным — ни одна перегородка не мешает смотреть в глубокий космос.',
        choices: [
          { label: 'Вернуться к началу', nextNodeId: 'greet' },
          { label: 'Удачи в наблюдениях, Елена!', nextNodeId: null },
        ],
      },
    },
  },

  maksim: {
    id: 'maksim',
    name: 'Максим Белов',
    role: 'Шеф-повар камбуза',
    accent: '#fbbf24',
    photoUrl: '/src/assets/images/crew_maksim_chef_1798111900874.jpg',
    chromaKey: 'green',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Проходи, располагайся! На стойке сейчас «${shipTelemetry.getCurrentDrink().name}» (${shipTelemetry.galleyTemp.toFixed(0)} °C). Угостить чем-нибудь горячим?`,
        choices: [
          { label: 'Приготовь другой напиток!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Откуда вы берёте свежие продукты?', nextNodeId: 'garden' },
          { label: 'Что обсуждает экипаж?', nextNodeId: 'gossip' },
        ],
      },
      brew: {
        id: 'brew',
        text: () =>
          `Секундочку... Готово! Подаю «${shipTelemetry.getCurrentDrink().name}» — ${shipTelemetry.getCurrentDrink().desc.toLowerCase()}. Аромат на весь камбуз!`,
        choices: [
          { label: 'Давай попробуем ещё один вкус!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Откуда берётся мята и зелень?', nextNodeId: 'garden' },
          { label: 'Спасибо, Максим, очень вкусно!', nextNodeId: null },
        ],
      },
      garden: {
        id: 'garden',
        text: 'Всё свежее прямо из нашего ботанического парка! Кира каждое утро приносит мяту, пряные травы и ягоды с северных гидропонных террас.',
        choices: [
          { label: 'Приготовь мне напиток', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Замечательно, зайду в сад позже', nextNodeId: null },
        ],
      },
      gossip: {
        id: 'gossip',
        text: 'Игорь спорит с Анной, выдержит ли реактор 120% форсажа, а Мария уговаривает всех чаще гулять на холмах в биокуполе ради свежего воздуха.',
        choices: [
          { label: 'Налей чего-нибудь горячего!', nextNodeId: 'brew', actionEvent: 'ship-brew-drink' },
          { label: 'Спасибо за беседу!', nextNodeId: null },
        ],
      },
    },
  },

  maria: {
    id: 'maria',
    name: 'Мария Лебедева',
    role: 'Бортовой врач',
    accent: '#22d3ee',
    photoUrl: '/src/assets/images/crew_maria_doctor_1798111902477.jpg',
    chromaKey: 'green',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Привет! Рада видеть тебя в кают-компании. В криоотсеке сейчас ${shipTelemetry.cryoTemp.toFixed(1)} °C — показатели всех капсул идеальны.`,
        choices: [
          { label: 'Как здоровье команды в полёте?', nextNodeId: 'health' },
          { label: 'Как работают криокапсулы?', nextNodeId: 'cryo' },
          { label: 'Какой напиток посоветуешь?', nextNodeId: 'tea' },
        ],
      },
      health: {
        id: 'health',
        text: () =>
          `Отлично! После расширения ботанического парка уровень кислорода вырос до ${shipTelemetry.gardenO2.toFixed(1)}%, и экипаж стал спать гораздо крепче.`,
        choices: [
          { label: 'Расскажи про криоотсек', nextNodeId: 'cryo' },
          { label: 'Приятно слышать, спасибо!', nextNodeId: null },
        ],
      },
      cryo: {
        id: 'cryo',
        text: 'За южной дверью находятся 6 стазис-капсул и мед-дрон «Пульс». Если нажать на любую капсулу, на терминале сразу отобразится живая кардиограмма.',
        choices: [
          { label: 'Какой чай здесь лучший?', nextNodeId: 'tea' },
          { label: 'Пойду проверю криоотсек!', nextNodeId: null },
        ],
      },
      tea: {
        id: 'tea',
        text: 'Однозначно мятный чай из сада! Попроси Максима или нажми кнопку на стойке камбуза — после прогулки по кораблю это лучший отдых.',
        choices: [
          { label: 'Вернуться к началу', nextNodeId: 'greet' },
          { label: 'Спасибо за совет, Мария!', nextNodeId: null },
        ],
      },
    },
  },

  igor: {
    id: 'igor',
    name: 'Игорь Громов',
    role: 'Главный инженер',
    accent: '#f59e0b',
    photoUrl: '/src/assets/images/crew_igor_engineer_1798111902455.jpg',
    chromaKey: 'green',
    startNodeId: 'greet',
    nodes: {
      greet: {
        id: 'greet',
        text: () =>
          `Здорово! Слышишь ровный гул ядра? Сейчас ${Math.round(shipTelemetry.reactorTemp)} K, мощность ${shipTelemetry.reactorPower.toFixed(0)}% (${shipTelemetry.reactorMw} МВт).`,
        choices: [
          { label: 'Переключи режим мощности реактора!', nextNodeId: 'cycle', actionEvent: 'ship-cycle-reactor' },
          { label: 'Безопасно ли стоять так близко?', nextNodeId: 'safety' },
          { label: 'Тебе принести кофе из камбуза?', nextNodeId: 'coffee' },
        ],
      },
      cycle: {
        id: 'cycle',
        text: () =>
          `Переключаю контур на «${shipTelemetry.getReactorMode().name}»! Гляди на термограф на пульте — температура и вращение колец уже меняются в реальном времени.`,
        choices: [
          { label: 'Переключи ещё раз!', nextNodeId: 'cycle', actionEvent: 'ship-cycle-reactor' },
          { label: 'А магнитная защита надёжна?', nextNodeId: 'safety' },
          { label: 'Мощная машина, Игорь!', nextNodeId: null },
        ],
      },
      safety: {
        id: 'safety',
        text: 'Абсолютно! Три противовращающихся магнитных кольца и кварцевый кожух держат плазму намертво. Даже на форсаже давление в норме.',
        choices: [
          { label: 'Попробуем другой режим реактора', nextNodeId: 'cycle', actionEvent: 'ship-cycle-reactor' },
          { label: 'Буду спокоен, спасибо!', nextNodeId: null },
        ],
      },
      coffee: {
        id: 'coffee',
        text: 'Ха, от двойного эспрессо «Аврора» я никогда не откажусь! Передавай Максиму привет — скоро поднимусь в камбуз на пересменку.',
        choices: [
          { label: 'Вернуться к началу', nextNodeId: 'greet' },
          { label: 'Договорились, до встречи!', nextNodeId: null },
        ],
      },
    },
  },
};
