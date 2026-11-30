import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  LogMailTransport,
  MailModule as NestMailModule,
} from '@nestjs/mail';
import { MailService } from './mail.service.js';
import { MailjetTransport } from './mailjet.transport.js';
import {
  AccountDeletionOtpMail,
  EveningDigestMail,
  GroupInvitationMail,
  LoginOtpMail,
  WelcomeMail,
} from './mail.templates.js';

@Module({
  imports: [
    NestMailModule.forRootAsync({
      isGlobal: false,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isDevelopment = config.get('NODE_ENV') === 'development';
        const sender = config.get<string>('MAIL_SENDER')?.trim();
        const options = {
          from: {
            name: config.get<string>('MAIL_FROM_NAME') ?? 'Teamflow',
            address: sender || 'teamflow@example.test',
          },
          retry: false as const,
        };
        if (isDevelopment) {
          return { ...options, transport: new LogMailTransport() };
        }

        const apiKey = config.get<string>('MAILJET_API_KEY')?.trim();
        const secretKey = config.get<string>('MAILJET_SECRET_KEY')?.trim();
        if (!apiKey || !secretKey || !sender) {
          throw new Error('MAILJET_API_KEY, MAILJET_SECRET_KEY and MAIL_SENDER are required.');
        }
        return { ...options, transport: new MailjetTransport(apiKey, secretKey) };
      },
    }),
  ],
  providers: [
    MailService,
    AccountDeletionOtpMail,
    GroupInvitationMail,
    LoginOtpMail,
    WelcomeMail,
    EveningDigestMail,
  ],
  exports: [MailService],
})
export class MailModule {}
