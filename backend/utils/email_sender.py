"""
utils/email_sender.py
-----------------------
Sends emails using Gmail's free SMTP server.

Needs these in your .env file:
  EMAIL_ADDRESS=youraddress@gmail.com
  EMAIL_APP_PASSWORD=the 16-character app password from Google
  FRONTEND_URL=http://localhost:5173
"""

import os
import smtplib
from email.mime.text import MIMEText
from dotenv import load_dotenv

load_dotenv()

EMAIL_ADDRESS = os.getenv("EMAIL_ADDRESS")
EMAIL_APP_PASSWORD = os.getenv("EMAIL_APP_PASSWORD")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")


def send_password_reset_email(to_email: str, reset_token: str):
    """Sends a password reset link to the given email address."""
    if not EMAIL_ADDRESS or not EMAIL_APP_PASSWORD:
        raise ValueError(
            "EMAIL_ADDRESS / EMAIL_APP_PASSWORD not set in .env. "
            "Get a Gmail App Password at https://myaccount.google.com/apppasswords"
        )

    reset_link = f"{FRONTEND_URL}/reset-password?token={reset_token}"

    body = (
        "You (or someone else) requested a password reset for your "
        "StudyScribe account.\n\n"
        f"Click this link to set a new password:\n{reset_link}\n\n"
        "This link expires in 30 minutes. If you didn't request this, "
        "you can safely ignore this email."
    )

    msg = MIMEText(body)
    msg["Subject"] = "Reset your StudyScribe password"
    msg["From"] = EMAIL_ADDRESS
    msg["To"] = to_email

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
        server.login(EMAIL_ADDRESS, EMAIL_APP_PASSWORD)
        server.send_message(msg)