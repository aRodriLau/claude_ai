# Gestione Ore

Applicazione web per la gestione di ore lavorate, ferie e permessi dei dipendenti.

## Funzionalità

- **Registro ore**: i dipendenti inseriscono, modificano ed eliminano le ore lavorate giorno per giorno.
- **Ferie e permessi**: richieste di ferie, permessi, malattia; l'amministratore approva o rifiuta.
- **Ruoli**: dipendente (gestisce i propri dati) e amministratore (vede tutti i dipendenti, gestisce account, approva richieste).
- **Report**: somma automatica delle ore per dipendente e periodo, con filtri per data e dipendente.
- **Export Excel**: esportazione del report (riepilogo, ore giornaliere, ferie/permessi) in formato `.xlsx`.
- **Notifiche email** (opzionali): se viene configurato un server SMTP, vengono inviate email quando un dipendente invia una richiesta e quando viene approvata/rifiutata. Senza configurazione SMTP l'app funziona comunque normalmente, saltando l'invio.

## Stack tecnico

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- [Prisma](https://www.prisma.io) + SQLite (nessun database esterno da configurare)
- [Auth.js (NextAuth v5)](https://authjs.dev) per l'autenticazione (email + password)
- [Tailwind CSS](https://tailwindcss.com)
- [ExcelJS](https://github.com/exceljs/exceljs) per l'export
- [Nodemailer](https://nodemailer.com) per le email opzionali

## Avvio in locale

1. Installa le dipendenze:

   ```bash
   npm install
   ```

2. Copia il file d'esempio delle variabili d'ambiente e personalizzalo:

   ```bash
   cp .env.example .env
   ```

   In particolare, genera un valore casuale per `AUTH_SECRET` (es. `openssl rand -base64 32`). Le variabili `SMTP_*` sono opzionali: se lasciate vuote, le email vengono semplicemente saltate.

3. Crea il database e applica lo schema:

   ```bash
   npx prisma migrate dev
   ```

4. Crea l'utente amministratore iniziale:

   ```bash
   npx prisma db seed
   ```

   Di default crea `admin@azienda.it` con password `admin123` (personalizzabile con le variabili `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`). **Cambia la password al primo accesso.**

5. Avvia il server di sviluppo:

   ```bash
   npm run dev
   ```

   Apri [http://localhost:3000](http://localhost:3000).

## Gestione utenti

I nuovi dipendenti vengono creati dall'amministratore dalla sezione **Dipendenti** (`/admin/employees`), impostando nome, email e una password iniziale.

## Note

- Il database di sviluppo è un file SQLite locale (`prisma/dev.db`), non incluso nel repository.
- Per un ambiente di produzione multi-utente, valuta di passare a un database come PostgreSQL modificando il `provider` in `prisma/schema.prisma` e la variabile `DATABASE_URL`.
