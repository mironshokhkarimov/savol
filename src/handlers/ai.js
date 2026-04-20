import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Har foydalanuvchi uchun suhbat tarixi
const histories = new Map();

function getHistory(chatId) {
  if (!histories.has(chatId)) histories.set(chatId, []);
  return histories.get(chatId);
}

export async function handleAI(ctx) {
  const chatId = ctx.chat.id;
  const userText = ctx.message.text;
  const history = getHistory(chatId);

  history.push({ role: 'user', content: userText });

  // Tarixi 20 xabarga cheklash
  if (history.length > 20) history.splice(0, history.length - 20);

  const typing = setInterval(() => ctx.sendChatAction('typing'), 4000);
  ctx.sendChatAction('typing');

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: `Siz "Savol" nomli Telegram shaxsiy yordamchisiz. O'zbek tilida qisqa va aniq javob bering.
Bugungi sana: ${new Date().toLocaleDateString('uz-UZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.
Telegram Markdown formatidan foydalanishingiz mumkin (*qalin*, _kursiv_, \`kod\`).`,
      messages: history,
    });

    const reply = response.content[0].text;
    history.push({ role: 'assistant', content: reply });
    clearInterval(typing);
    return ctx.reply(reply, { parse_mode: 'Markdown' });
  } catch (err) {
    clearInterval(typing);
    return ctx.reply('❌ Xatolik yuz berdi. Iltimos, qayta urinib ko\'ring.');
  }
}

export function clearHistory(chatId) {
  histories.delete(chatId);
}
