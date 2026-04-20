import { getReminders, addReminder, deleteReminder } from '../db.js';

const MONTHS = ['yanvar','fevral','mart','aprel','may','iyun','iyul','avgust','sentabr','oktabr','noyabr','dekabr'];

function fmt(dt) {
  const d = new Date(dt.replace(' ', 'T'));
  return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function parseDateTime(input) {
  // Format: DD.MM.YYYY HH:MM  yoki  DD.MM HH:MM (joriy yil)
  const full = input.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})$/);
  if (full) {
    const [, d, m, y, h, min] = full;
    return new Date(+y, +m - 1, +d, +h, +min);
  }
  const short = input.match(/^(\d{1,2})\.(\d{1,2})\s+(\d{1,2}):(\d{2})$/);
  if (short) {
    const [, d, m, h, min] = short;
    return new Date(new Date().getFullYear(), +m - 1, +d, +h, +min);
  }
  // Format: ertaga/bugun soat HH:MM
  const relative = input.toLowerCase().match(/^(bugun|ertaga)\s+(?:soat\s+)?(\d{1,2}):(\d{2})$/);
  if (relative) {
    const [, day, h, min] = relative;
    const base = new Date();
    if (day === 'ertaga') base.setDate(base.getDate() + 1);
    base.setHours(+h, +min, 0, 0);
    return base;
  }
  return null;
}

function toSqlite(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:00`;
}

function buildRemindersMessage(chatId) {
  const reminders = getReminders(chatId);
  if (!reminders.length) return { text: '⏰ Hozircha eslatmalar yo\'q.\n\n➕ Yangi eslatma qo\'shish uchun /remind yozing.', keyboard: null };

  const text = '⏰ *Eslatmalar*\n\n' +
    reminders.map((r) => `🔔 ${r.title}\n   📅 ${fmt(r.remind_at)}`).join('\n\n');

  const buttons = reminders.map((r) => [
    { text: `🗑️ ${r.title}`, callback_data: `rem_del_${r.id}` },
  ]);

  return { text, keyboard: { inline_keyboard: buttons } };
}

export function registerReminderHandlers(bot, userState) {
  bot.command('reminders', (ctx) => {
    const { text, keyboard } = buildRemindersMessage(ctx.chat.id);
    return ctx.reply(text, { parse_mode: 'Markdown', reply_markup: keyboard || undefined });
  });

  bot.command('remind', (ctx) => {
    userState.set(ctx.chat.id, { step: 'reminder_title' });
    return ctx.reply(
      '🔔 *Eslatma qo\'shish*\n\nEslatma matnini yozing:',
      { parse_mode: 'Markdown' }
    );
  });

  bot.action(/^rem_del_(\d+)$/, (ctx) => {
    const id = parseInt(ctx.match[1]);
    deleteReminder(id, ctx.chat.id);
    const { text, keyboard } = buildRemindersMessage(ctx.chat.id);
    return ctx.editMessageText(text, { parse_mode: 'Markdown', reply_markup: keyboard || undefined });
  });
}

export function handleReminderState(ctx, state, userState) {
  const chatId = ctx.chat.id;
  const text = ctx.message.text;

  if (state.step === 'reminder_title') {
    userState.set(chatId, { step: 'reminder_time', title: text });
    return ctx.reply(
      `📅 *Vaqtni kiriting:*\n\nFormatlar:\n• \`bugun soat 14:30\`\n• \`ertaga soat 09:00\`\n• \`25.04 18:00\`\n• \`25.04.2026 18:00\``,
      { parse_mode: 'Markdown' }
    );
  }

  if (state.step === 'reminder_time') {
    const date = parseDateTime(text);
    if (!date || date <= new Date()) {
      return ctx.reply('❌ Noto\'g\'ri vaqt formati yoki o\'tgan vaqt.\n\nQayta kiriting (masalan: `ertaga soat 10:00`)', { parse_mode: 'Markdown' });
    }
    addReminder(chatId, state.title, toSqlite(date));
    userState.delete(chatId);
    return ctx.reply(
      `✅ Eslatma qo\'shildi!\n\n🔔 *${state.title}*\n📅 ${fmt(toSqlite(date))}`,
      { parse_mode: 'Markdown' }
    );
  }
}
