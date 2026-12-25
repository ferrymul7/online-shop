// Sends the order email with Amazon SES (API v2). Credentials come from the
// environment's execution role through the default Node.js provider chain; no
// keys in code or environment variables.
//
// ORDER_EMAIL_MODE=dry-run skips SES and only logs that an email would be sent.
// It exists for the preview environment until the SES identity is verified
// (Task 8.3), and must not be set in production.

import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import type { OrderEmail } from "./order-email";
import { errorDetail } from "./order-service";

type MailerConfig = {
  region: string;
  from: string;
  to: string;
  mode: "ses" | "dry-run";
};

let client: SESv2Client | null = null;

export function readMailerConfig(env: NodeJS.ProcessEnv = process.env): MailerConfig {
  const missing = ["ORDER_TO_EMAIL", "ORDER_FROM_EMAIL"].filter((k) => !env[k]);
  if (missing.length > 0) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
  return {
    region: env.SES_REGION || "ap-southeast-1",
    from: env.ORDER_FROM_EMAIL!,
    to: env.ORDER_TO_EMAIL!,
    mode: env.ORDER_EMAIL_MODE === "dry-run" ? "dry-run" : "ses",
  };
}

export async function sendOrderEmail(
  email: OrderEmail & { replyTo: string; customerCopy?: OrderEmail & { to: string } },
): Promise<void> {
  const config = readMailerConfig();
  if (config.mode === "dry-run") {
    console.info(JSON.stringify({ event: "order_email_dry_run", bytes: email.html.length + email.text.length }));
    return;
  }
  client ??= new SESv2Client({ region: config.region, maxAttempts: 3 });
  const send = (to: string, replyTo: string, content: OrderEmail) =>
    client!.send(
      new SendEmailCommand({
        FromEmailAddress: config.from.includes("<") ? config.from : `Seven Petals <${config.from}>`,
        Destination: { ToAddresses: [to] },
        ReplyToAddresses: [replyTo],
        Content: {
          Simple: {
            Subject: { Data: content.subject, Charset: "UTF-8" },
            Body: {
              Text: { Data: content.text, Charset: "UTF-8" },
              Html: { Data: content.html, Charset: "UTF-8" },
            },
          },
        },
      }),
      { abortSignal: AbortSignal.timeout(15_000) },
    );
  await send(config.to, email.replyTo, email);
  if (email.customerCopy) {
    // A failed customer copy must not fail the order the shop already received.
    try {
      await send(email.customerCopy.to, config.to, email.customerCopy);
    } catch (error) {
      // Same shape as order_email_failed: error name plus the AWS message with
      // email addresses redacted, so the refusing check is visible in the logs.
      console.info(
        JSON.stringify({
          event: "customer_copy_email_failed",
          error: error instanceof Error ? error.name : "UnknownError",
          detail: errorDetail(error),
        }),
      );
    }
  }
}
