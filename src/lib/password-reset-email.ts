/**
 * Локальная email-заглушка для этапа 2.
 * В production обязательно подключить SMTP/почтового провайдера и заменить эту функцию.
 */
export async function sendPasswordResetEmail(input: {
  email: string;
  resetUrl: string;
}) {
  if (process.env.NODE_ENV === 'production' || process.env.EMAIL_STUB_ENABLED !== 'true') {
    throw new Error('EMAIL_TRANSPORT_NOT_CONFIGURED');
  }

  console.info('\n[САДОВЫЙ ДВОР · EMAIL STUB] Запрос на восстановление пароля');
  console.info(`Получатель: ${input.email}`);
  console.info(`Ссылка для сброса пароля (действительна 30 минут): ${input.resetUrl}\n`);
}
