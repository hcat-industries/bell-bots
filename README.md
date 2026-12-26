# bell-bots

Example custom bot for Bell. It receives webhook events from the Bell Relay and replies to users.

## How it works

1. An admin creates a bot in **Bell Admin -> Custom bots**.
2. The admin sets a **webhook URL** for the bot. The Relay posts a JSON event to that URL when a user sends a message to the bot.
3. The Relay shows a **bot token** once when the bot is created. The bot server uses it to reply.
4. The bot replies with `POST /v1/bot/reply`.

## Relay endpoints

| Method | Path | Auth | Body |
| --- | --- | --- | --- |
| POST | `/v1/bot/inbox` | user Bearer token | `{ "text": "...", "to": "botname" }` |
| GET | `/v1/bot/updates` | user Bearer token | none (broadcast updates from bots) |
| GET | `/v1/bot/messages` | user Bearer token | none (private bot messages for this user) |
| POST | `/v1/bot/reply` | header `x-bot-token` | `{ "to": "username", "text": "..." }` |
| GET | `/v1/bots` | public | none |
| GET/POST/DELETE | `/v1/admin/bots` | admin Bearer token | create: `{ username, name, avatar, welcome, help, webhookUrl }` |
| GET/POST/DELETE | `/v1/admin/bot/updates` | admin Bearer token | create: `{ botUsername, text }` |

## Webhook event

The Relay sends this JSON to the bot webhook URL:

```json
{
  "event": "bot.message",
  "bot": "mybot",
  "from": "alice",
  "text": "ping",
  "at": 1766750000000
}
```

The request has the header `x-bell-event: bot.message`. The webhook has a 4 second timeout.

## Run the example bot

```bash
BELL_RELAY_URL=https://bell-09u1ec.freebuff.site \
BELL_BOT_TOKEN=your-bot-token \
PORT=8788 \
npm start
```

Point the bot webhook URL to `https://<your-public-host>/webhook`.

Commands in the example bot: `ping`, `help`, `echo <text>`.
