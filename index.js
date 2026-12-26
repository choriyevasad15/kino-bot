const TelegramBot = require('node-telegram-bot-api');

const TOKEN = process.env.BOT_TOKEN;

if (!TOKEN) {
  console.error('BOT_TOKEN topilmadi!');
  process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });

bot.onText(/\/start/, (msg) => {
  bot.sendMessage(
    msg.chat.id,
    '🎬 Kino botimizga xush kelibsiz!\n\nKino topish uchun Instagram video havolasini yuboring.'
  );
});

bot.on('message', (msg) => {
  if (msg.text && !msg.text.startsWith('/')) {
    bot.sendMessage(
      msg.chat.id,
      'Havolangiz qabul qilindi. Kino bazasidan qidirish tizimi keyingi bosqichda ulanadi.'
    );
  }
});

console.log('Kino bot ishga tushdi!');
