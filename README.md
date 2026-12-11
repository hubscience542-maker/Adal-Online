# School website

Static site with Decap CMS at `/admin`. Editable content lives in `content/*.json`.

## 1. Push to GitHub
1. Open `admin/config.yml` and replace `YOUR-GITHUB-USERNAME/YOUR-REPO-NAME` with your real repository.
2. Create an empty repository on GitHub, then in this folder run:
   git init
   git add .
   git commit -m "First version"
   git branch -M main
   git remote add origin https://github.com/YOUR-GITHUB-USERNAME/YOUR-REPO-NAME.git
   git push -u origin main

## 2. Deploy on Netlify
Add new project > Import from Git > choose the repository. Leave the build command empty and set the publish directory to `.` (a dot).

## 3. Let the CMS log in with GitHub
1. GitHub > Settings > Developer settings > OAuth Apps > New. Homepage URL: your Netlify address. Callback URL: https://api.netlify.com/auth/done
2. Netlify > Project configuration > Access & security > OAuth > Install provider > GitHub, then paste the Client ID and a new Client secret.
3. Open https://YOUR-SITE/admin and log in with GitHub (the account needs push access to the repository).

Every saved change in the CMS is committed to GitHub and Netlify redeploys automatically.
