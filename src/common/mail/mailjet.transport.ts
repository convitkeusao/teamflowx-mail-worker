import {
  MailMessageError,
  MailProviderError,
  MailTransport,
  type MailAddress,
  type MailMessage,
  type MailTransportSendOptions,
} from '@nestjs/mail';

function mailjetAddress({ address, name }: MailAddress) {
  return { Email: address, Name: name };
}

export class MailjetTransport extends MailTransport {
  private readonly authorization: string;

  constructor(apiKey: string, secretKey: string) {
    super();
    this.authorization = 'Basic ' + Buffer.from(apiKey + ':' + secretKey).toString('base64');
  }

  async send(message: MailMessage, { signal, idempotencyKey }: MailTransportSendOptions) {
    if (!message.to.length) throw new MailMessageError('to', 'is required by Mailjet');
    if (message.attachments.length || message.replyTo.length > 1) {
      throw new MailMessageError('message', 'uses unsupported attachments or multiple reply-to addresses');
    }

    const response = await fetch('https://api.mailjet.com/v3.1/send', {
      method: 'POST',
      redirect: 'error',
      headers: {
        authorization: this.authorization,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        Messages: [{
          From: mailjetAddress(message.from),
          To: message.to.map(mailjetAddress),
          ...(message.cc.length && { Cc: message.cc.map(mailjetAddress) }),
          ...(message.bcc.length && { Bcc: message.bcc.map(mailjetAddress) }),
          ReplyTo: message.replyTo[0] && mailjetAddress(message.replyTo[0]),
          Subject: message.subject,
          HTMLPart: message.html,
          TextPart: message.text,
          Headers: message.headers,
          CustomID: idempotencyKey,
        }],
      }),
      signal,
    });

    if (!response.ok) {
      throw new MailProviderError({ provider: 'mailjet', status: response.status });
    }

    const result = await response.json() as {
      Messages?: Array<{
        Status: string;
        To?: Array<{ MessageUUID?: string }>;
        Errors?: Array<{ StatusCode?: number }>;
      }>;
    };
    const delivery = result?.Messages?.[0];
    if (delivery?.Status !== 'success') {
      throw new MailProviderError({
        provider: 'mailjet',
        status: delivery?.Errors?.[0]?.StatusCode ?? 502,
      });
    }

    return {
      accepted: message.envelope.to,
      providerMessageId: delivery.To?.[0]?.MessageUUID,
    };
  }
}
