# ☀️ Dinachari (दिनचरी)

One app for the whole day: **plan → focus → learn → build → showcase**, plus the job hunt.

**Open it:** https://bamini-varalaxmi.github.io/dinachari/

## What's inside
| Tab | What it does |
|---|---|
| **Today** | A plan that fits the hours you really have (weekday / weekend), a focus timer with a **Focus mode** that hides everything else, sleep and energy log, habits, Naukri refresh reminder, end-of-day review |
| **Learn** | Five tracks: C++ (scratch → advanced), Maths for ML, Machine Learning & Data, GenAI & LLMs, Android & QNX depth. Finished modules come back for review on days 1, 3, 7, 14 and 30 |
| **Build** | Learn → Build → Showcase checklist for each project in `applied-ml-genai-lab` |
| **Jobs** | Application tracker with the resume version you sent, status, next steps, interview prep |
| **Stats** | Streak, focus minutes and sleep for the last 7 days, recent reviews |
| **Settings** | Name, study hours, focus length, habits, backup export / import |

Progress is saved **only on the device** (browser storage). Use *Settings → Export backup* to move it between phone and laptop.

## Android app
Every push to `main` builds an APK in the cloud (`.github/workflows/android.yml`). On your phone, open this repository's **Releases** page, download the newest `Dinachari.apk`, open it and allow the install.

You can also open the website on your phone and choose **Add to Home screen**.

## Files
| File | What it holds |
|---|---|
| `index.html`, `style.css`, `app.js` | The app |
| `data.js` | Tracks, modules, projects, resume versions, habits: edit this to change the defaults |
| `manifest.webmanifest`, `icon.svg` | Install on the home screen |
| `package.json`, `capacitor.config.json`, `scripts/build-www.js` | Android build |

## Run locally
Open `index.html` in a browser. Nothing to install.
