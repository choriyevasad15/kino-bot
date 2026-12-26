
const TelegramBot = require('node-telegram-bot-api');

const TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = 7110228169;
const CHANNEL = '@Azzer_712';
const INSTAGRAM = 'https://instagram.com/the.asad_ake';

if (!TOKEN) process.exit(1);

const bot = new TelegramBot(TOKEN, { polling: true });
const movies = new Map();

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
    '🎬 Botdan foydalanish uchun kanalimizga obuna bo‘ling va Instagram sahifamizni kuzating.',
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
      '👑 Admin panel.\n\nKinoni Instagram Reel havolasi bilan birga video ko‘rinishida yuboring.'
    );
  }

  if (!(await isSubscribed(msg.from.id))) {
    return askJoin(msg.chat.id);
  }

  bot.sendMessage(msg.chat.id,
    '🎬 Xush kelibsiz!\nInstagram kino havolasini yuboring.'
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

  const link = msg.caption?.match(/https?:\/\/\S+/)?.[0];

  if (!link || !link.includes('instagram.com')) {
    return bot.sendMessage(msg.chat.id,
      'Videoga Instagram Reel havolasini izoh (caption) qilib yozib yuboring.'
    );
  }

  movies.set(link.replace(/\/$/, ''), msg.video.file_id);
  bot.sendMessage(msg.chat.id, '✅ Kino saqlandi!');
});

bot.on('message', async (msg) => {
  if (!msg.text || msg.text.startsWith('/')) return;
  if (msg.from.id === ADMIN_ID) return;

  if (!(await isSubscribed(msg.from.id))) {
    return askJoin(msg.chat.id);
  }

  const link = msg.text.trim().replace(/\/$/, '');
  const fileId = movies.get(link);

  if (fileId) {
    return bot.sendVideo(msg.chat.id, fileId);
  }

  bot.sendMessage(msg.chat.id,
    '❌ Bu havola bo‘yicha kino topilmadi.'
  );
});

console.log('Kino bot ishga tushdi!');
