# threads-cli 🧵

A CLI tool for the Meta Threads API. Post, query, and manage your Threads directly from the terminal.

```
  _____ _                        _     
 |_   _| |_ _ _ ___ __ _ _ __  | |___ 
   | | | ' \ '_/ -_) _` | '_ \ | (_-< 
   |_| |_||_|_| \___\__,_|_.__/ |_/__/ 
```

---

## Install

```bash
npm install -g threads-cli
# or
git clone https://github.com/you/threads-cli && cd threads-cli
npm install && npm link
```

## Quick Start

```bash
# 1. Get a Meta App (see setup below)
# 2. Login
threads auth login --app-id YOUR_APP_ID --app-secret YOUR_APP_SECRET

# 3. Check your profile
threads profile me

# 4. Post something
threads post create --text "Hello from the terminal!"

# 5. Run diagnostics
threads doctor
```

---

## Meta App Setup

1. Go to https://developers.facebook.com/apps and create a **New App**
2. Select **Business** app type
3. In the app dashboard, add the **Threads API** product
4. Go to **App Settings → Basic** to copy your `App ID` and `App Secret`
5. Add `http://localhost:8788/callback` to **OAuth Redirect URLs** under Threads API settings
6. Add these permissions:
   - `threads_basic`
   - `threads_content_publish`
   - `threads_manage_replies`
   - `threads_read_replies`
   - `threads_manage_insights`

---

## Commands

### 🔑 auth

```bash
threads auth login                          # OAuth login via browser
threads auth login --app-id X --app-secret Y
threads auth status                         # Check current auth status
threads auth refresh                        # Refresh long-lived token
threads auth logout                         # Clear saved credentials
```

### 📝 post

```bash
threads post create --text "Hello!"                             # Text post
threads post create --text "Look at this" --image-url URL      # Image post
threads post create --video-url URL                            # Video post
threads post list                                              # List recent posts
threads post list --limit 20 --table                          # Table view
threads post get <id>                                          # Get post details
threads post delete <id>                                       # Delete a post
```

### 💬 replies

```bash
threads replies list <post-id>              # List replies
threads replies list <post-id> --table      # Table view
threads replies reply <post-id> --text "Nice!" # Reply to a post
threads replies hide <reply-id>             # Hide a reply
threads replies unhide <reply-id>           # Unhide a reply
```

### 📊 insights

```bash
threads insights user                       # Your account insights (today)
threads insights user --period week         # Weekly insights
threads insights user --period days_28      # 28-day insights
threads insights post <id>                  # Per-post insights
```

Periods: `day`, `week`, `days_28`, `month`, `lifetime`

### 👤 profile

```bash
threads profile me                          # Your profile info
threads profile me --json                   # JSON output
```

### 🩺 doctor

```bash
threads doctor                              # Run all diagnostics
```

---

## Global Flags

| Flag     | Description              |
|----------|--------------------------|
| `--json` | Output raw JSON          |
| `--table`| Display as table (lists) |
| `--help` | Show help for any command|

---

## Environment Variables

| Variable            | Description              |
|---------------------|--------------------------|
| `THREADS_APP_ID`    | Meta App ID              |
| `THREADS_APP_SECRET`| Meta App Secret          |

---

## Config File

Stored at `~/.threads-cli/config.json`:

```json
{
  "app_id": "...",
  "app_secret": "...",
  "access_token": "...",
  "user_id": "...",
  "username": "yourhandle",
  "token_expiry": "2026-12-01T00:00:00.000Z"
}
```

Tokens never appear in CLI output — only the first 12 characters are shown in `doctor`.

---

## License

MIT
