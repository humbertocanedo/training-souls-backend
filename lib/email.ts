import nodemailer from 'nodemailer';

// Create reusable transporter
const transporter = nodemailer.createTransporter({
  host: process.env.EMAIL_SERVER_HOST,
  port: parseInt(process.env.EMAIL_SERVER_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_SERVER_USER,
    pass: process.env.EMAIL_SERVER_PASSWORD,
  },
});

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Send an email using Nodemailer
 */
export async function sendEmail(options: SendEmailOptions): Promise<void> {
  // Check if email is configured
  if (!process.env.EMAIL_SERVER_HOST || !process.env.EMAIL_SERVER_USER) {
    console.warn('Email not configured. Skipping email send.');
    console.log('Email would have been sent to:', options.to);
    console.log('Subject:', options.subject);
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@2hlabs.com',
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    console.log('Email sent successfully to:', options.to);
  } catch (error) {
    console.error('Failed to send email:', error);
    throw new Error('Failed to send email');
  }
}

/**
 * Send magic link email for passwordless authentication
 */
export async function sendMagicLinkEmail(
  email: string,
  token: string,
  baseUrl: string
): Promise<void> {
  const magicLink = `${baseUrl}/api/mobile/v1/auth/verify-magic-link?token=${token}`;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Sign in to 2HLABS</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f4f4f4;
            margin: 0;
            padding: 0;
          }
          .container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          .header {
            background: linear-gradient(135deg, #00E5FF 0%, #FF00E5 100%);
            padding: 30px 20px;
            text-align: center;
          }
          .header h1 {
            color: #ffffff;
            margin: 0;
            font-size: 28px;
            font-weight: bold;
          }
          .content {
            padding: 40px 30px;
          }
          .button {
            display: inline-block;
            padding: 14px 32px;
            background: linear-gradient(135deg, #00E5FF 0%, #FF00E5 100%);
            color: #ffffff;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 16px;
            margin: 20px 0;
          }
          .footer {
            background: #f9f9f9;
            padding: 20px 30px;
            text-align: center;
            font-size: 12px;
            color: #666;
          }
          .warning {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 12px 16px;
            margin: 20px 0;
            border-radius: 4px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔥 2HLABS</h1>
          </div>
          <div class="content">
            <h2>Sign in to your account</h2>
            <p>Click the button below to sign in to your 2HLABS account. This link will expire in 15 minutes.</p>
            <center>
              <a href="${magicLink}" class="button">Sign In</a>
            </center>
            <p style="margin-top: 30px; font-size: 14px; color: #666;">
              Or copy and paste this URL into your browser:<br>
              <code style="background: #f4f4f4; padding: 8px 12px; border-radius: 4px; display: inline-block; margin-top: 8px; word-break: break-all;">${magicLink}</code>
            </p>
            <div class="warning">
              <strong>⚠️ Security Notice:</strong> If you didn't request this email, please ignore it. The link will expire automatically.
            </div>
          </div>
          <div class="footer">
            <p>2HLABS - Find Your Perfect Pre-Workout Match</p>
            <p>This email was sent to ${email}</p>
          </div>
        </div>
      </body>
    </html>
  `;

  const text = `
    Sign in to 2HLABS

    Click this link to sign in to your account:
    ${magicLink}

    This link will expire in 15 minutes.

    If you didn't request this email, please ignore it.

    2HLABS - Find Your Perfect Pre-Workout Match
  `;

  await sendEmail({
    to: email,
    subject: 'Sign in to 2HLABS',
    html,
    text,
  });
}
