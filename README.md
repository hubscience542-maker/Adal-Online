# Adal Online website

Static site with Decap CMS at `/admin` (git-gateway with Netlify Identity).

## Content
Each entry is its own file inside a folder: `content/subjects/`, `content/courses/`, `content/updates/`, `content/past-papers/`.
On every deploy `node build.js` turns them into `data/*.json`. In `/admin`, click the small + next to a section to add an entry.

## Forms (Netlify Forms)
Contact, enrolment, sign-up and login-help forms are sent with Netlify Forms.
1. Netlify > Project configuration > Forms > make sure form detection is enabled, then redeploy.
2. Project configuration > Notifications > Form submission notifications > Add notification > Email.
   Choose a form and an email address. Suggested: `contact` and `login-help` to hubscience542@gmail.com; `registration` and `enrolment` to mahdiyussuf11@gmail.com.

## Learner login (Netlify Identity)
1. Identity > Registration preferences: Invite only.
2. Give yourself the role `admin` (Identity > Users > your user > Edit), then Identity > Services > Git Gateway > Edit settings > Roles: `admin`.
   Test /admin in a private window before you invite anyone.
3. To approve a learner: Identity > Invite users, then set the role `learner` on that user.

## AI assistant (Ask AI page)
Netlify > Environment variables: ANTHROPIC_API_KEY (optional AI_MODEL), then redeploy.
