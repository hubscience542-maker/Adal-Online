# Adal Online website

Static site with Decap CMS at `/admin` (git-gateway with Netlify Identity).

## How content is organised
- Subjects: `content/subjects/mathematics/` and `content/subjects/chemistry/` (two branches)
- Courses: one folder per subject and qualification, for example `content/courses/mathematics-edexcel/`
- Updates: `content/updates/`   Past papers: `content/past-papers/`
- Settings: `content/site.json`, `content/faq.json`
- Images uploaded in the admin go to `images/uploads/`

On every Netlify deploy `node build.js` turns these folders into `data/*.json`, which the pages read (newest first).
In `/admin`, use the small **+** next to a branch to add an entry to that branch.

## AI assistant (Ask AI page)
Netlify > Project configuration > Environment variables: ANTHROPIC_API_KEY (optional AI_MODEL). Redeploy after adding it.
