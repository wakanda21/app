"""Email notifications via Resend (optional; no-op if not configured)."""
import os
import asyncio
import logging
import resend

logger = logging.getLogger(__name__)


def _enabled() -> bool:
    return bool(os.environ.get("RESEND_API_KEY"))


async def send_email(to: str, subject: str, html: str) -> bool:
    if not _enabled():
        logger.info(f"[email skipped - no key] to={to} subject={subject}")
        return False
    resend.api_key = os.environ["RESEND_API_KEY"]
    sender = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
    params = {"from": sender, "to": [to], "subject": subject, "html": html}
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {to}: {subject}")
        return True
    except Exception as e:
        logger.error(f"Email send failed: {e}")
        return False


def application_received_html(name: str, job_title: str, company: str) -> str:
    return f"""
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
      <h2 style="color:#002FA7;margin:0 0 16px">Application Received</h2>
      <p>Hi {name},</p>
      <p>Thank you for applying to <strong>{job_title}</strong> at <strong>{company}</strong>.</p>
      <p>We've received your application and will review it shortly. You can track your application status by logging into your account.</p>
      <p style="margin-top:24px;color:#666;font-size:12px">— The Hiring Team</p>
    </div>
    """


def status_update_html(name: str, job_title: str, status: str) -> str:
    return f"""
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
      <h2 style="color:#002FA7;margin:0 0 16px">Application Update</h2>
      <p>Hi {name},</p>
      <p>Your application for <strong>{job_title}</strong> has been updated.</p>
      <p>New status: <strong style="text-transform:capitalize">{status}</strong></p>
      <p style="margin-top:24px;color:#666;font-size:12px">— The Hiring Team</p>
    </div>
    """
