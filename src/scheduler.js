import cron from 'node-cron';
import { getDueReminders, markReminderSent } from './db.js';

export function startScheduler(bot) {
  // Har daqiqada tekshiradi
  cron.schedule('* * * * *', async () => {
    const due = getDueReminders();
    for (const r of due) {
      try {
        await bot.telegram.sendMessage(
          r.chat_id,
          `🔔 *Eslatma!*\n\n${r.title}`,
          { parse_mode: 'Markdown' }
        );
        markReminderSent(r.id);
      } catch (err) {
        console.error(`Eslatma yuborishda xato (id=${r.id}):`, err.message);
      }
    }
  });
}
