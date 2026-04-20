import 'dotenv/config';
import { Telegraf } from 'telegraf';
import { registerTaskHandlers } from './handlers/tasks.js';
import { registerReminderHandlers, handleReminderState } from './handlers/reminders.js';
import { handleAI, clearHistory } from './handlers/ai.js';
import { startScheduler } from './scheduler.js';

const bot = new Telegraf(process.env.BOT_TOKEN);

// Foydalanuvchi holati (vazifa/eslatma qo'shish jarayoni)
const userState = new Map();

const DAYS = ['Yakshanba','Dushanba','Seshanba','Chorshanba','Payshanba','Juma','Shanba'];
const MONTHS = ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];

function nowUz() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `🗓 *${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}*\n⏰ Soat: *${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}*`;
}

// ── /start ────────────────────────────────────────────
bot.start((ctx) => {
  clearHistory(ctx.chat.id);
  userState.delete(ctx.chat.id);
  return ctx.reply(
    `👋 Assalomu alaykum, *${ctx.from.first_name}*!\n\nMen *Savol* — sizning shaxsiy yordamchingizman.\n\n` +
    `📋 /tasks — Vazifalar\n` +
    `➕ /addtask — Yangi vazifa\n` +
    `⏰ /reminders — Eslatmalar\n` +
    `🔔 /remind — Yangi eslatma\n` +
    `🕐 /time — Hozirgi vaqt\n` +
    `🔄 /reset — Suhbatni tozalash\n` +
    `❓ /help — Yordam\n\n` +
    `💬 Yoki shunchaki menga savol bering — AI sifatida javob beraman!`,
    { parse_mode: 'Markdown' }
  );
});

// ── /help ─────────────────────────────────────────────
bot.help((ctx) =>
  ctx.reply(
    `*Savol Bot — Buyruqlar*\n\n` +
    `📋 /tasks — Barcha vazifalarni ko'rish\n` +
    `➕ /addtask [matn] — Tez vazifa qo'shish\n` +
    `⏰ /reminders — Eslatmalarni ko'rish\n` +
    `🔔 /remind — Yangi eslatma qo'shish\n` +
    `🕐 /time — Hozirgi sana va vaqt\n` +
    `🔄 /reset — AI suhbat tarixini tozalash\n\n` +
    `💬 Boshqa xabar yuborish — Claude AI bilan suhbat`,
    { parse_mode: 'Markdown' }
  )
);

// ── /time ─────────────────────────────────────────────
bot.command('time', (ctx) => ctx.reply(nowUz(), { parse_mode: 'Markdown' }));

// ── /reset ────────────────────────────────────────────
bot.command('reset', (ctx) => {
  clearHistory(ctx.chat.id);
  userState.delete(ctx.chat.id);
  return ctx.reply('🔄 Suhbat tarixi tozalandi.');
});

// ── Task va Reminder handlerlar ───────────────────────
registerTaskHandlers(bot, userState);
registerReminderHandlers(bot, userState);

// ── Matn xabarlari ────────────────────────────────────
bot.on('text', async (ctx) => {
  const chatId = ctx.chat.id;
  const state = userState.get(chatId);

  // Vazifa qo'shish jarayoni
  if (state?.step === 'adding_task') {
    const { addTask } = await import('./db.js');
    const { getTasks } = await import('./db.js');
    addTask(chatId, ctx.message.text.trim());
    userState.delete(chatId);
    const tasks = getTasks(chatId);
    const pending = tasks.filter((t) => !t.done);
    return ctx.reply(`✅ Vazifa qo'shildi!\n\nJami: ${pending.length} ta bajarilmagan vazifa.`);
  }

  // Eslatma qo'shish jarayoni
  if (state?.step === 'reminder_title' || state?.step === 'reminder_time') {
    const { handleReminderState } = await import('./handlers/reminders.js');
    return handleReminderState(ctx, state, userState);
  }

  // AI chat
  return handleAI(ctx);
});

// ── Ishga tushirish ───────────────────────────────────
startScheduler(bot);

bot.launch().then(() => console.log('✅ Savol bot ishga tushdi!'));

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
