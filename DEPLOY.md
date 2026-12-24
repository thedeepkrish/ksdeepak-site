# Deploying `ksdeepak.com` for Free (GitHub Pages)

This folder is a self-contained static website for **ksdeepak.com**, with **Corporate Climb: Dreg to CEO** hosted at `/corporate-climb/`.

## 1. Create a GitHub Repository & Push

1. On GitHub, create a new **public** repository (e.g. `ksdeepak-site`, or `thedeepkrish.github.io`).
   *(GitHub Pages is 100% free for public repositories, including custom domains and HTTPS.)*
2. From this `ksdeepak-site/` folder, initialize git and push:

```bash
cd ksdeepak-site
git init
git add .
git commit -m "Initial ksdeepak.com website with Corporate Climb at /corporate-climb/"
git branch -M main
git remote add origin https://github.com/thedeepkrish/ksdeepak-site.git
git push -u origin main
```

## 2. Enable GitHub Pages

1. Open your repository on GitHub &rarr; **Settings** &rarr; **Pages**.
2. Under **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` / `/ (root)`
3. Click **Save**.
4. Under **Custom domain**, enter `ksdeepak.com` and click **Save** (the `CNAME` file is already included).

## 3. Point `ksdeepak.com` DNS to GitHub Pages

At your domain registrar (where you bought `ksdeepak.com`), configure these DNS records:

| Type  | Host / Name | Value |
|-------|-------------|-------|
| `A`   | `@`         | `185.199.108.153` |
| `A`   | `@`         | `185.199.109.153` |
| `A`   | `@`         | `185.199.110.153` |
| `A`   | `@`         | `185.199.111.153` |
| `CNAME` | `www`     | `thedeepkrish.github.io` |

Once DNS propagates (usually 5–30 minutes), return to **Settings &rarr; Pages** and check **Enforce HTTPS** (free Let's Encrypt SSL certificate).

## 4. Updating the Game Later

Whenever you update `www/` in the `Dreg to CEO` repo, run:

```bash
./ksdeepak-site/sync-game.sh
```

Then commit and push `ksdeepak-site/` to update `https://ksdeepak.com/corporate-climb/`.
