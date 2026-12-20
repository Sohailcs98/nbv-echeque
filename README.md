# NBV E-Cheque Book: demo

Multi Code Tech Solutions · www.mctsolution.com

| Folder | What it is |
|---|---|
| `web/` | Clickable web demo. Live at **https://nbv.mctsolution.com** and uploaded automatically on every push |
| `mobile/` | The real iPhone/Android app (React Native + Expo). See `mobile/README.md` to run and publish it |

Sample data only. No real money moves.

## How the automatic upload works

Any change to `web/` pushed to the `main` branch runs **.github/workflows/deploy-web.yml**, which uploads the files to the subdomain by FTP. You can watch it under the **Actions** tab.

### One-time setup (in this repository on GitHub)

**Settings → Secrets and variables → Actions**

Under *Secrets*, add:

| Name | Value |
|---|---|
| `FTP_SERVER` | Your FTP host, e.g. `ftp.mctsolution.com` |
| `FTP_USERNAME` | FTP username |
| `FTP_PASSWORD` | FTP password |

Under *Variables*, add these only if needed:

| Name | When to set it |
|---|---|
| `FTP_SERVER_DIR` | If the FTP account opens at your main folder, set the subdomain folder with a slash at the end, e.g. `nbv.mctsolution.com/`. Leave it out if the FTP account opens straight in the subdomain folder |
| `FTP_PROTOCOL` | Set to `ftp` only if your host doesn't support secure FTPS |

**Tip:** in cPanel, go to **FTP Accounts** and create an account whose directory is the subdomain's folder. Then no `FTP_SERVER_DIR` is needed, and the account can't touch the rest of your website.

To run an upload by hand, go to **Actions → Deploy web demo → Run workflow**.
