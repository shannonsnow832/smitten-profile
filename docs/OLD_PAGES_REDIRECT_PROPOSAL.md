# Old pages redirect proposal (staging branch only, NOT merged, NOT deployed)
Source: lead row 054df2e6, Shannon's voice call row f014f773.
What changes: vercel.json adds temporary (302) redirects so index.html, event-matching.html and events.html (and their short paths) go to https://members.smittensingles.com.
Untouched and still live: admin-profiles.html and the /admin-profiles rewrite. admin.html, pick.html, profile-app, 404.html and every file are untouched; the files stay in the repo.
Why: event-matching.html calls the Edge Function event-login (line 197), which is being retired (410). Redirecting the page avoids a broken sign in screen.
Rollback: remove the "redirects" block from vercel.json.
Not decided: admin.html (waiting on row f014f773), pick.html (not in the lead list, left alone).
Merging to main needs Shannon's typed words in the Smitten code chat.
