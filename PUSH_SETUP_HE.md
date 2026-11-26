# חיבור התראות Push – הגל הירוק

הקבצים כוללים את צד הדפדפן ואת פונקציית Supabase. כדי שההתראות יעבדו צריך לפרוס גם את עדכון האתר ב-Netlify וגם את פונקציית השרת ב-Supabase.

## 1. SQL
ב-Supabase > SQL Editor להריץ את כל התוכן של `push_setup.sql`.

## 2. Secrets ב-Supabase
ב-Supabase > Project Settings > Edge Functions > Secrets (או Edge Functions > Secrets) להוסיף:
- `VAPID_PUBLIC_KEY` = `BAV5j18vmY5Em4LeSsq1Ec18KiQfJmKrC78_0sifDj6KqkyjJ-jQpl16qOQ8YtZWUPMz2nLm7bi3IAqcpP6u--o`
- `VAPID_PRIVATE_KEY` = `H7jh4Dm8tHlu6MFoZ4zDdB21qvDna12C-LMJJC7y594`
אין להכניס את המפתח הפרטי לקובץ האתר או ל-Netlify.

## 3. Edge Function
יש ליצור פונקציה בשם `send-push` ולהעלות אליה את `supabase/functions/send-push/index.ts`, ואז לפרוס (Deploy). פונקציות Supabase מקבלות אוטומטית את `SUPABASE_URL`, `SUPABASE_ANON_KEY` ו-`SUPABASE_SERVICE_ROLE_KEY` בסביבת הריצה. השארת Verify JWT פעילה היא הכרחית.

## 4. Netlify
להעלות את תוכן התיקייה המעודכנת לאתר Netlify (כולל `app.js`, `sw.js`, וכל יתר הקבצים) ולבצע Deploy.

## 5. בדיקה
לפתוח את כתובת ה-Netlify ב-Chrome באנדרואיד, ללחוץ על הפעלת התראות ולאשר. לאחר מכן להתחבר כמנהל ולפרסם פוסט חדש. המכשיר אמור לקבל התראה.

הערות: התראות Web Push עובדות באתר HTTPS. באייפון יש להוסיף את האתר למסך הבית ולפתוח כאפליקציה; תמיכה בהתראות Web Push דורשת iOS/iPadOS 16.4 ומעלה.
