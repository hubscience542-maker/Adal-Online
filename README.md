# Adal Online website

Static site with Decap CMS at `/admin` (git-gateway with Netlify Identity).

## How content works
Every entry is its own file inside a folder:
- `content/subjects/`, `content/courses/`, `content/updates/`, `content/past-papers/`
- Settings stay in `content/site.json` and `content/faq.json`

On every Netlify deploy, `node build.js` turns those folders into `data/*.json`, which the pages read (latest first).
In `/admin`, click the small **+** next to Subjects, Courses, Updates or Past papers to add a new entry.

## AI assistant (Ask AI page)
Netlify > Project configuration > Environment variables: add ANTHROPIC_API_KEY (optional AI_MODEL), then redeploy.
