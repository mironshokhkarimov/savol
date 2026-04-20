import { getTasks, addTask, toggleTask, deleteTask } from '../db.js';

function buildTasksMessage(chatId) {
  const tasks = getTasks(chatId);
  if (!tasks.length) return { text: '📋 Hozircha vazifalar yo\'q.\n\n➕ Yangi vazifa qo\'shish uchun /addtask yozing.', keyboard: null };

  const pending = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  let text = '📋 *Vazifalar ro\'yxati*\n\n';
  if (pending.length) {
    text += pending.map((t) => `⬜ ${t.title}`).join('\n') + '\n';
  }
  if (done.length) {
    text += '\n✅ *Bajarilganlar:*\n' + done.map((t) => `~~${t.title}~~`).join('\n');
  }

  const buttons = tasks.map((t) => [
    { text: t.done ? `✅ ${t.title}` : `⬜ ${t.title}`, callback_data: `task_toggle_${t.id}` },
    { text: '🗑️', callback_data: `task_del_${t.id}` },
  ]);

  return { text, keyboard: { inline_keyboard: buttons } };
}

export function registerTaskHandlers(bot, userState) {
  bot.command('tasks', (ctx) => {
    const { text, keyboard } = buildTasksMessage(ctx.chat.id);
    return ctx.reply(text, { parse_mode: 'Markdown', reply_markup: keyboard || undefined });
  });

  bot.command('addtask', (ctx) => {
    const title = ctx.message.text.replace('/addtask', '').trim();
    if (title) {
      addTask(ctx.chat.id, title);
      const { text, keyboard } = buildTasksMessage(ctx.chat.id);
      return ctx.reply(`✅ Vazifa qo'shildi!\n\n${text}`, { parse_mode: 'Markdown', reply_markup: keyboard || undefined });
    }
    userState.set(ctx.chat.id, { step: 'adding_task' });
    return ctx.reply('📝 Vazifa matnini yozing:');
  });

  // Inline: toggle
  bot.action(/^task_toggle_(\d+)$/, (ctx) => {
    const id = parseInt(ctx.match[1]);
    toggleTask(id, ctx.chat.id);
    const { text, keyboard } = buildTasksMessage(ctx.chat.id);
    return ctx.editMessageText(text, { parse_mode: 'Markdown', reply_markup: keyboard || undefined });
  });

  // Inline: delete
  bot.action(/^task_del_(\d+)$/, (ctx) => {
    const id = parseInt(ctx.match[1]);
    deleteTask(id, ctx.chat.id);
    const { text, keyboard } = buildTasksMessage(ctx.chat.id);
    return ctx.editMessageText(text, { parse_mode: 'Markdown', reply_markup: keyboard || undefined });
  });
}
