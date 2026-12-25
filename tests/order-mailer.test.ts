// A failed customer copy is logged with the AWS error, emails redacted, and
// does not fail the order the shop already received.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn();
vi.mock("@aws-sdk/client-sesv2", () => ({
  SESv2Client: class {
    send = send;
  },
  SendEmailCommand: class {
    constructor(public input: unknown) {}
  },
}));

const { sendOrderEmail } = await import("../lib/order-mailer");

const content = { subject: "Order SP-1", text: "text", html: "<p>html</p>" };

describe("sendOrderEmail customer copy", () => {
  beforeEach(() => {
    vi.stubEnv("ORDER_TO_EMAIL", "shop@example.sg");
    vi.stubEnv("ORDER_FROM_EMAIL", "orders@example.sg");
    vi.stubEnv("ORDER_EMAIL_MODE", "");
    send.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("logs the error name and redacted AWS message when the copy fails", async () => {
    const denied = Object.assign(
      new Error("User is not authorized to perform ses:SendEmail on identity/buyer@example.com"),
      { name: "AccessDeniedException" },
    );
    send.mockResolvedValueOnce({}).mockRejectedValueOnce(denied);
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    await expect(
      sendOrderEmail({ ...content, replyTo: "buyer@example.com", customerCopy: { ...content, to: "buyer@example.com" } }),
    ).resolves.toBeUndefined();

    expect(send).toHaveBeenCalledTimes(2);
    const logged = JSON.parse(info.mock.calls[0][0] as string);
    expect(logged).toEqual({
      event: "customer_copy_email_failed",
      error: "AccessDeniedException",
      detail: "User is not authorized to perform ses:SendEmail on identity/<email>",
    });
    expect(info.mock.calls[0][0]).not.toContain("buyer@example.com");
  });
});
