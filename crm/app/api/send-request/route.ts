import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase-admin';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { contact, experience, role, story } = body;

    if (!contact || !story) {
      return NextResponse.json({ error: 'contact and story are required' }, { status: 400 });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
    if (!botToken || !chatId) {
      return NextResponse.json(
        { error: 'Telegram env is not configured' },
        { status: 500 }
      );
    }

    let supabase;
    try {
      supabase = createAdminClient();
    } catch (e) {
      console.error(e);
      return NextResponse.json(
        { error: 'Supabase admin client is not configured' },
        { status: 500 }
      );
    }

    const { data: row, error: insertError } = await supabase
      .from('profiles')
      .insert({
        contact,
        story,
        experience: experience ?? null,
        role: role ?? null,
        is_approved: false,
      })
      .select('id')
      .single();

    if (insertError || !row?.id) {
      console.error('Supabase insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to save request', details: insertError?.message },
        { status: 500 }
      );
    }

    const userId = row.id as string;

    const message = `
<b>📩 Новая заявка в sokiwrld</b>
<b>ID:</b> <code>${userId}</code>
<b>👤 Контакт:</b> ${contact}
${experience != null && experience !== '' ? `<b>🎮 Опыт:</b> ${experience}\n` : ''}${role != null && role !== '' ? `<b>🛠 Роль:</b> ${role}\n` : ''}<b>📝 О себе:</b> ${story}
`.trim();

    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '✅ Одобрить',
                callback_data: `approve_${userId}`,
              },
              {
                text: '❌ Отклонить',
                callback_data: `reject_${userId}`,
              },
            ],
          ],
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('TG Error:', data);
      return NextResponse.json({ error: 'Failed to send to Telegram' }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: userId });
  } catch (error) {
    console.error('Server Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
