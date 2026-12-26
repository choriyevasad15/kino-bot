
const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');

const TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = 7110228169;
const CHANNEL = '@Azzer_712';
const ARCHIVE_CHANNEL = '-1005606046688';
const INSTAGRAM = 'https://instagram.com/the.asad_ake';

if (!TOKEN) process.exit(1);

const bot = new TelegramBot(TOKEN, { polling: true });

let movies = {};
try {
  movies = JSON.parse(fs.readFileSync('movies.json', 'utf8'));
} catch {
  movies = {};
}

function saveMovies() {
  fs.writeFileSync('movies.json', JSON.stringify(movies, null, 2));
}

function normalizeLink(link) {
  try {
    const url = new URL(link);
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return link.trim().replace(/\/$/, '');
  }
}

async function isSubscribed(id) {
  try {
    const member = await bot.getChatMember(CHANNEL, id);
    return ['member', 'administrator', 'creator'].includes(member.status);
  } catch {
    return false;
  }
}

async function askJoin(chatId) {
  return bot.sendMessage(chatId,
    '🎬 Botdan foydalanish uchun kanalga obuna bo‘ling va Instagram sahifamizni kuzating.',
    {
      reply_markup: {
        inline_keyboard: [
          [{ text: '📢 Telegram kanal', url: 'https://t.me/Azzer_712' }],
          [{ text: '📸 Instagram', url: INSTAGRAM }],
          [{ text: '✅ Obunani tekshirish', callback_data: 'check' }]
        ]
      }
    }
  );
}

bot.onText(/\/start/, async (msg) => {
  if (msg.from.id === ADMIN_ID) {
    return bot.sendMessage(msg.chat.id,
      '👑 KinoPrem Admin panel.\n\nKinoni Instagram Reel havolasi bilan birga video qilib yuboring.'
    );
  }

  if (!(await isSubscribed(msg.from.id))) {
    return askJoin(msg.chat.id);
  }

  bot.sendMessage(msg.chat.id,
    '🎬 KinoPrem ga xush kelibsiz!\n\nInstagram Reel havolasini yuboring.'
  );
});

bot.on('callback_query', async (query) => {
  if (query.data === 'check') {
    const ok = await isSubscribed(query.from.id);
    await bot.answerCallbackQuery(query.id);

    if (ok) {
      bot.sendMessage(query.message.chat.id,
        '✅ Obuna tasdiqlandi! Endi Instagram havolasini yuboring.'
      );
    } else {
      askJoin(query.message.chat.id);
    }
  }
});

bot.on('video', async (msg) => {
  if (msg.from.id !== ADMIN_ID) return;

  const match = msg.caption?.match(/https?:\/\/\S+/);
  if (!match || !match[0].includes('instagram.com')) {
    return bot.sendMessage(msg.chat.id,
      'Videoning izohiga Instagram Reel havolasini yozing.'
    );
  }

  try {
    const link = normalizeLink(match[0]);
    const saved = await bot.copyMessage(
      ARCHIVE_CHANNEL,
      msg.chat.id,
      msg.message_id
    );

    movies[link] = saved.message_id;
    saveMovies();

    bot.sendMessage(msg.chat.id, '✅ Kino bazaga saqlandi!');
  } catch (error) {
    console.error(error);
    bot.sendMessage(msg.chat.id,
      '❌ Xatolik. Botning kino kanalidagi admin huquqlarini tekshiring.'
    );
  }
});

bot.on('message', async (msg) => {
  if (!msg.text || msg.text.startsWith('/')) return;
  if (msg.from.id === ADMIN_ID) return;

  if (!(await isSubscribed(msg.from.id))) {
    return askJoin(msg.chat.id);
  }

  const link = normalizeLink(msg.text.trim());

  if (!link.includes('instagram.com/')) {
    return bot.sendMessage(msg.chat.id,
      'Instagram Reel havolasini yuboring.'
    );
  }

  const messageId = movies[link];

  if (messageId) {
    try {
      return await bot.copyMessage(
        msg.chat.id,
        ARCHIVE_CHANNEL,
        messageId
      );
    } catch (error) {
      console.error(error);
    }
  }

  bot.sendMessage(msg.chat.id,
    '❌ Bu havola bo‘yicha kino topilmadi.'
  );
});

console.log('KinoPrem bot ishga tushdi!');
