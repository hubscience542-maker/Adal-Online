# Adal Online website

Static site with Decap CMS at `/admin`. Editable content lives in `content/*.json`.

## Deploy
Push this folder to GitHub, then Netlify > Add new project > Import from Git. Leave the build command empty and publish directory `.`

## CMS login
GitHub OAuth app (callback https://api.netlify.com/auth/done), then Netlify > Project configuration > Access & security > OAuth > Install provider > GitHub.

## AI assistant (Ask AI page)
Netlify > Project configuration > Environment variables > add ANTHROPIC_API_KEY (from console.anthropic.com). Optional: AI_MODEL. Then redeploy.
