import { useRef, useState } from "react";
import emailjs from "@emailjs/browser";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    lastName: "",
    email: "",
    orderId: "",
    inquiry: "",
  });
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const sendingRef = useRef(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || isSending) return;

    setFeedback(null);

    const firstName = formData.name.trim();
    const lastName = formData.lastName.trim();
    const email = formData.email.trim();
    const orderId = formData.orderId.trim();
    const inquiry = formData.inquiry.trim();

    if (!firstName) {
      setFeedback({ type: "error", text: "Please enter your first name." });
      return;
    }

    if (!EMAIL_REGEX.test(email)) {
      setFeedback({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    if (!inquiry) {
      setFeedback({ type: "error", text: "Please enter your inquiry message." });
      return;
    }

    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      setFeedback({
        type: "error",
        text: "Email service is not configured. Please set VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY.",
      });
      return;
    }

    sendingRef.current = true;
    setIsSending(true);

    const templateParams = {
      first_name: firstName,
      last_name: lastName,
      from_email: email,
      message: inquiry,
      customer_name: `${firstName} ${lastName}`.trim(),
      email_address: email,
      order_id: orderId || "(not provided)",
      time_submitted: new Date().toLocaleString(),
    };

    try {
      await emailjs.send(serviceId, templateId, templateParams, publicKey);
      setFeedback({
        type: "success",
        text: "Message sent — thank you! Our concierge team will respond shortly.",
      });
      setFormData({ name: "", lastName: "", email: "", orderId: "", inquiry: "" });
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to send message. Please try again later.",
      });
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  return (
    <main className="grow bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased flex items-center justify-center min-h-screen py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl w-full overflow-hidden rounded-3xl border border-[var(--border-primary)] bg-[var(--surface-card)] shadow-[var(--shadow-hover)] transition duration-300 hover:shadow-[var(--shadow-soft)]">
        <div className="bg-[var(--bg-section)] border-b border-[var(--border-primary)] px-8 py-12 text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-secondary)]">
            Customer care
          </p>
          <h1 className="mx-auto max-w-2xl text-4xl font-light leading-tight tracking-tight text-[var(--text-primary)] md:text-5xl">
            Inquiries, styling, and tailored service.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-[var(--text-secondary)]">
            Reach out for order support, styling advice, and bespoke delivery details. Our quiet luxury concierge is available daily.
          </p>
          <p className="mt-8 text-sm text-[var(--text-muted)]">
            Business Hours: Monday – Sunday, 7 AM – 10 PM ·
            <a
              href="mailto:info@dripkart.com"
              className="ml-1 font-medium text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)]"
            >
              info@dripkart.com
            </a>
          </p>
        </div>

        <div className="p-8 sm:p-12">
          {feedback && (
            <div
              role="status"
              className={`mb-8 rounded-2xl border p-4 text-sm ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <form className="space-y-8" onSubmit={handleSubmit} noValidate>
            <div className="grid gap-6 sm:grid-cols-2">
              {/* First Name */}
              <div className="flex flex-col gap-2">
                <label htmlFor="name" className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-secondary)]">
                  First Name <span className="text-[var(--accent)]">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Your name"
                  className="luxury-input p-4 text-sm placeholder:text-[var(--text-muted)]"
                />
              </div>

              {/* Last Name */}
              <div className="flex flex-col gap-2">
                <label htmlFor="lastName" className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-secondary)]">
                  Last Name
                </label>
                <input
                  type="text"
                  id="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Your last name"
                  className="luxury-input p-4 text-sm placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              {/* Email */}
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-secondary)]">
                  Your Email <span className="text-[var(--accent)]">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Your email address"
                  className="luxury-input p-4 text-sm placeholder:text-[var(--text-muted)]"
                />
              </div>

              {/* Optional Order Reference */}
              <div className="flex flex-col gap-2">
                <label htmlFor="orderId" className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-secondary)]">
                  Order Reference (Optional)
                </label>
                <input
                  type="text"
                  id="orderId"
                  value={formData.orderId}
                  onChange={handleChange}
                  placeholder="e.g. DK-20261208-XXXXXX"
                  className="luxury-input p-4 text-sm placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            {/* Inquiry */}
            <div className="flex flex-col gap-2">
              <label htmlFor="inquiry" className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--text-secondary)]">
                Your Inquiry <span className="text-[var(--accent)]">*</span>
              </label>
              <textarea
                id="inquiry"
                rows={6}
                value={formData.inquiry}
                onChange={handleChange}
                required
                placeholder="Enter your inquiry"
                className="luxury-input min-h-[170px] p-4 text-sm placeholder:text-[var(--text-muted)] resize-none"
              ></textarea>
            </div>

            {/* Submit Button */}
            <div className="flex justify-center pt-2">
              <button
                type="submit"
                disabled={isSending}
                aria-busy={isSending}
                className="luxury-button-primary w-full max-w-xs px-10 py-4 text-sm font-semibold uppercase tracking-[0.3em]"
              >
                {isSending ? "Sending..." : "Send Message"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
