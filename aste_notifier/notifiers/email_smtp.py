import smtplib
from email.mime.text import MIMEText


def invia_email(
    smtp_host: str,
    smtp_port: int,
    smtp_user: str,
    smtp_pass: str,
    mittente: str,
    destinatario: str,
    oggetto: str,
    corpo: str,
) -> None:
    messaggio = MIMEText(corpo, "plain", "utf-8")
    messaggio["Subject"] = oggetto
    messaggio["From"] = mittente
    messaggio["To"] = destinatario

    with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=20) as server:
        server.login(smtp_user, smtp_pass)
        server.sendmail(mittente, [destinatario], messaggio.as_string())
