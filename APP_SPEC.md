# Pulad Body+ : complete product prompt and technical spec

Use this document as the full prompt to rebuild Pulad Body+ (for example as a React Native / Expo app). It describes every screen, rule, number and style as the web app implements them today. The live web app is https://randomgay.whop.site.

## 1. Product
A fitness app. Free tier plus a paid "Pulad Body+" subscription (Whop plans: 1 month $9.99, 6 months $29.99, 12 months $49.99) and one-time paid courses. Users build personal training plans (Gym or Home), run guided workouts with 9:16 videos, earn XP, streaks and ranks (animals), and get up to three notifications a day.

## 2. Design system
- Dark first. Tokens: background #101012, surface #222225, elevated #2b2b2f, accent amber #FFB23F, text #F5F5F5, secondary text #A3A3A8, danger #E5484D. Light theme: background #f6f6f4, surface #fff, text #141416, accent #e89a1a.
- Fonts: Inter (body), Archivo 800 (headings and numbers), Caveat not used any more.
- Radii 12/16/20/pill. Buttons: height 42 (small 34, big 48), pill, primary = amber with dark text. Options (pills) 48 high. Cards: translucent charcoal glass with a 1px border.
- Bottom: a dock bar with four icons (Home, Programs, Rank trophy, Profile) and a round bubble under the active one. A strong dark gradient (about 210px) sits behind it.
- Top: every page has a blurred fade strip at the top. Tab pages have a large title that shrinks to a small centered title while scrolling and content blurs away beneath it. Home has a minimal header: PB monogram (two overlapped letters in a ring) on the left; on the right a small streak (flame + number) and one small outlined capsule "Get PRO | profile icon". No backgrounds.
- Background: 8 tiny soft white glowing dots that drift slowly upward, each with a different duration (14 to 41 s) so the loop is not noticeable. Can be switched off from admin.
- Haptics: very soft tick on buttons, options, tabs (Vibration API; iOS switch-input trick on Safari).
- Motion: gentle fades, 400ms eases, no heavy glows.

## 3. App start
1. Splash (3.5 s): black screen, fades in. Wordmark "PuladBody" ("Pulad" white, "Body" amber), Archivo 800 stretched, tracking-in with blur, one white light sweep right to left across the text, a faint amber glow, then fade out. Shown once per session.
2. Onboarding (dark, conversational, one question per screen, orb with the app icon on top, thin progress bar). After every answer a short reaction appears: an accent-colored number or stat that pops in (numbers count up), a small caption, and one short sentence typed word by word.
   Steps: welcome, name (button sits directly under the field, above the keyboard), goal (lose fat / build muscle / six-pack / strong and athletic / just feel better), gender, age ruler, height ruler (reaction = percentile vs world height by gender: male mean 171 sd 7.5, female 159 sd 7, other 165 sd 9), weight ruler (reaction = BMI value and range), training place (home, home with some equipment, gym), two level checks (push-ups in a row, how often you move), days per week (2 to 6) plus preferred time (morning, afternoon, evening), plan-building animation, summary (starting level, recommended program, sessions per week), sign in (Google, email, or later), reminders.
   Starting level = placement(pushups x3 + activity): score <=4 beginner, <=8 intermediate, else advanced. XP starts at 0 / 600 / 1800.
   Short reaction sentences, e.g. goal lose fat: "3 to 4x sessions a week. You can't pick where fat goes, but regular sessions plus walking work."

## 4. Navigation and screens
Tabs: Home, Programs, Rank, Profile. Sub-pages push on a stack with a round back button.
### Home
Greeting, Day Streak card (streak number + XP ring toward next rank), "Today's Session" card split into two halves: Gym Workout and Home Workout, each with a centered Start button (it glows softly when a plan exists and says Continue) plus a "Today's plan" button. Courses coverflow (3D carousel), Quick Workouts grid (2 per row, square). An optional admin-set background image fills the top and fades out.
### Plans (Gym / Home)
Free users: 1 plan. Plus: up to 3 plans. Wizard: goal (lose weight, six-pack, build muscle, stamina) > equipment (with / none) > focus (full body, upper, lower, core). Options are 1:1 tiles, two per row, with admin-replaceable images. Result page: Start workout button on top inside the details card, per week count, 8 weeks, minutes, week-1 session list. Hub lists plans as glowing buttons with progress and a three-dot menu (Details, Reset progress with confirmation, Delete with confirmation). Goal step has "Reset my current plan" with a confirmation.
Plan session generator is deterministic: sessions per week 3 or 4, 30 to 40 minutes, warm-up (3 moves), main moves from category pools by focus, cool-down (2 moves). Equipment and week 5+ raise difficulty by stepping to harder variants.
### Workout player (full-screen reel)
Each move fills the screen with its 9:16 looping video (no "coming soon" text when missing). Swipe up for next move, swipe down for previous (also wheel and arrow keys). Top-left: small round back button and the countdown number in bold with a faint mirrored reflection. Top-right: restart. Bottom-left info: move name and target. Bottom bar: rest, total reps, pause, stop. Timed moves auto-advance; in the last 5 seconds a soft tick sounds each second and the number turns amber. Rep moves count by tapping. Position is saved so the app resumes at the same move. Finish screen shows XP gained.
### Programs
Courses (paid), Programs (horizontal 4:5 cards), Quick Workouts. Program detail with phases and a calendar of days.
### Rank
Six animal ranks: Fox, Wolf, Eagle, Tiger, Lion, Dragon (XP thresholds 0, 600, 1800, 4000, 8000, 15000). Full-screen themed page per rank with a different background color and a few tiny glowing particles of its own style (embers, frost, dust, sparks, gold, flame). Title, "Owned by N%" pill (real share of players when 20+ players exist), swipeable carousel (center large, neighbors small and blurred), a small highlighted "You are here" tag on the user's rank, short description, perks (profile frames etc.) as small glowing lines, and a progress pill (XP / threshold, percent). Pictures (png, gif, jpg) for every rank, names, colors, descriptions and perks are editable in the admin.
### Profile
Avatar with a frame that depends on rank (higher ranks glow; Dragon has an animated fire frame), name, rank chip, XP bar, four small stats (workouts, minutes, streak, plans), last-4-weeks activity grid, weight log with a small chart (free users see the last 5), Pulad Body+ card, a small settings button in the header.
### Settings
Theme (dark, light, auto), units, reminders switch and best time, plans shortcut, offline videos (Plus), subscription management, account (email, sign out, or sign in), help links, delete account and data.
### Plus and purchases
Whop checkout embedded (themed dark/light) with loading state and a "Pay on Whop's secure page" fallback. Access is read from Whop memberships.

## 5. Accounts
Sign-in with Whop OAuth (PKCE) with Google and email buttons. Progress syncs to a Whop database collection `users`. Guests keep data on device. Admin is separate (see 7).

## 6. Notifications
Up to three per day at three times chosen by the preferred time (morning 8/12/18, afternoon 11/15/20, evening 14/18/21): 1) plan reminder naming the user's plan, 2) a funny line, 3) a motivational line. Sent via the service worker when the app is installed or open. A native build should schedule local notifications or push from a server.

## 7. Admin panel (/admin)
Protected by a password (env ADMIN_PASSWORD, cookie session). Sections: Dashboard, Exercises (video per move, names, cues), Bulk upload, Programs, Courses (create paid courses with Whop plan/product), Quick Workouts, Levels and XP (XP rules, thresholds, rank editor: picture, name, color, how to reach it, perks), Users, Branding and Settings (name, welcome text, colors, backgrounds, Home background image + dim + particles toggle, plan option images), Messages (banner).

## 8. Data model (state)
xp, level, streak, lastActiveDate, workouts[], weights[], plans[{id, kind gym|home, goal, equip, focus, createdAt, done, lastAt}], resume{key:{pos,item,total}}, notifyLog, reminders, prefTime, units, theme, isPremium, owned[], courseDone, remote(site settings).
XP per session = min(140, 40 + 3 x activeMinutes) x (1 + min(0.5, floor(streak/7) x 0.1)); comeback bonus 25 after more than 2 idle days; missed day penalty 30 XP with one free streak freeze per 7 days.

## 9. Tech used on the web
TanStack Start + React 19 on Cloudflare Workers via Whop hosting, Whop Elements checkout, whop-database, Whop OAuth. Secrets: ADMIN_PASSWORD, ADMIN_COOKIE_SECRET.
