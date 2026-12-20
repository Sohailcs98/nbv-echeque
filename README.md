# NBV E-Cheque Book: demo

Multi Code Tech Solutions · www.mctsolution.com

| Folder | What it is |
|---|---|
| `web/` | Clickable web demo. Live at **https://nbv.mctsolution.com** and uploaded automatically on every push |
| `mobile/` | The real iPhone/Android app (React Native + Expo). See `mobile/README.md` to run and publish it |

Sample data only. No real money moves.

## Client test version (https://nbv.mctsolution.com)

**What's real:** test logins, data shared between phones, the phone's real Face ID or fingerprint (checked by the server), the camera scanning QR codes, finger signatures saved with each approval, two-director approval for VUV 500,000 or more, and a full history of every step.
**Still test-only:** sample money, and the SMS code is shown on screen instead of sent.

| Login | Who | Can approve? |
|---|---|---|
| `kalo` (rename with `--set-login`) | J. Kalo, Managing Director | Yes |
| `dubois` | M. Dubois, Director | Yes |
| `tari` | S. Tari, Finance Director | Yes |
| `customer` | R. Toka, Account holder (customer login) | No, writes and signs E-Cheques |
| `tom` | Tom N., Driver | No, can only request |

Passwords are created on the server when setup runs. They are never stored in this repository.

### Server commands (cPanel Terminal)

```bash
bash ~/nbv-echeque/deploy.sh                                # update the site from GitHub (first run also creates logins)
php ~/nbv.mctsolution.com/api/setup.php --reset-money       # put balances and cheques back to the start
php ~/nbv.mctsolution.com/api/setup.php --password kalo     # new random password for one user
php ~/nbv.mctsolution.com/api/setup.php --set-login kalo NEWNAME 'PASSWORD'   # choose your own username and password
```

The database is stored in `~/nbv-data/` (outside the website folder). Settings such as the two-director limit are in `web/api/config.php`.
Shop QR codes to scan: **https://nbv.mctsolution.com/qr.html**

## Optional: automatic upload by FTP (GitHub Actions)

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
