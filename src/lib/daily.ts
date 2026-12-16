/** 30 days of small daily habits, 3 per day (90 in total). Pure data: picked by day of year modulo 30. */
export const DAILY: [string, string, string][] = [
  ['Go for a 20 minute walk today.', 'By the way, make sure you take a shower too.', 'If you slept under seven hours last night, go to bed earlier tonight.'],
  ['Drink a full glass of water right after you wake up.', 'Stand up and stretch for one minute every hour you sit.', 'Put your phone away 30 minutes before bed.'],
  ['Add one extra vegetable to your biggest meal today.', 'Take the stairs at least once, no elevator excuses.', 'Write down one thing that went well today.'],
  ['Do 10 slow deep breaths before your first coffee.', 'Walk while you take your next phone call.', 'Set out tomorrow\'s workout clothes before you sleep.'],
  ['Swap one sugary drink for water or tea.', 'Roll your shoulders back ten times. Your desk posture says thanks.', 'Try lights out at the same time as yesterday.'],
  ['Eat a protein rich breakfast, eggs, yogurt or beans.', 'Take a 10 minute walk after your biggest meal.', 'Spend five minutes stretching your hips before bed.'],
  ['Carry a water bottle with you all day.', 'Do 20 bodyweight squats while the kettle boils.', 'Skip screens in bed tonight and read a few pages instead.'],
  ['Get 10 minutes of daylight before noon.', 'Chew slowly at lunch. Yes, put the fork down between bites.', 'Think of three things you are grateful for before you sleep.'],
  ['Do a plank for as long as you can, then beat it tomorrow.', 'Eat one piece of fruit as a snack today.', 'Keep your room cool and dark tonight for deeper sleep.'],
  ['Park farther away or get off one stop early.', 'Have a glass of water before each meal.', 'If your shoulders feel tight, do ten wall slides.'],
  ['Do a 5 minute mobility flow while you wait for something.', 'Cook one meal at home today.', 'Wind down with slow breathing: in for 4, out for 6.'],
  ['Stand while you work or study for at least 30 minutes.', 'Pick the whole grain option once today.', 'No caffeine after 2 pm, your sleep will thank you.'],
  ['Do 15 push-ups, in sets if you need to.', 'Smile at one stranger. It counts as mindset training.', 'Journal for two minutes about how you feel.'],
  ['Walk for 15 minutes after dinner.', 'Pack a healthy snack so you do not buy a random one.', 'Go to bed 30 minutes earlier than last night.'],
  ['Stretch your hamstrings for 30 seconds each leg.', 'Drink two big glasses of water before noon.', 'Tidy your bedroom. A calm room helps a calm sleep.'],
  ['Try one new healthy recipe today.', 'Do a one minute wall sit while you wait for coffee.', 'Skip the late night snack and drink water instead.'],
  ['Take a quick 5 minute walk every time you feel sleepy.', 'Add a handful of nuts to your day.', 'Take a warm shower before bed to relax your body.'],
  ['Do 10 glute bridges as you get out of bed.', 'Eat slowly and stop when you feel 80 percent full.', 'Say no to one thing today that drains you.'],
  ['Spend 10 minutes outside, no phone allowed.', 'Choose the stairs again, you are getting good at it.', 'Stretch your neck gently left and right before bed.'],
  ['Eat your colors: put three different colored foods on your plate.', 'Do 30 seconds of jumping jacks to wake up your blood flow.', 'Dim the lights an hour before sleep.'],
  ['Walk and talk with a friend instead of texting today.', 'Finish your water bottle by 3 pm.', 'Plan tomorrow\'s workout so you do not have to think.'],
  ['Hold a deep squat for 30 seconds and breathe.', 'Replace one snack with a piece of fruit.', 'Take 5 slow breaths with your eyes closed before sleeping.'],
  ['Do a posture check: ears over shoulders, shoulders over hips.', 'Drink a glass of water before you scroll your phone.', 'Aim for lights out before 11 pm tonight.'],
  ['Take a 20 minute walk and leave your headphones at home.', 'Eat a proper breakfast, not just coffee.', 'Write down your top three goals for tomorrow.'],
  ['Do 3 sets of 10 calf raises while brushing your teeth.', 'Have a protein snack after you train, greek yogurt works.', 'Stretch your back with child\'s pose for one minute.'],
  ['Break up sitting with 2 minutes of movement every hour.', 'Add a salad or a veggie side to dinner.', 'Keep your phone charger away from your bed tonight.'],
  ['Do a 10 minute easy jog or brisk walk, any pace is fine.', 'Sip water all afternoon instead of chugging it at once.', 'Reflect: what made you feel strong this week?'],
  ['Do a one minute plank, split it up if needed.', 'Swap white rice or bread for a whole grain once today.', 'Go to bed at the same time you plan to tomorrow.'],
  ['Try a new stretch you have never done before.', 'Celebrate one small win from this week out loud.', 'Take a slow evening walk to let your day settle.'],
  ['Do 5 minutes of gentle yoga or stretching.', 'Pick one thing to drink only water with today.', 'Sleep in a dark room tonight and notice how you feel tomorrow.'],
]
if (DAILY.length !== 30) throw new Error('DAILY must hold 30 days')

export const dayOfYear = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000)
export const dailyIndex = (d = new Date()) => dayOfYear(d) % 30
export const dailyFor = (d = new Date()): string[] => [...DAILY[dailyIndex(d)]]

const GREETS = [
  'Hey {name}, ready to move?', 'Welcome back, {name}!', 'Good to see you, {name}.', 'Let us make today count, {name}.', 'Small steps today, {name}.',
  'You showed up, {name}. That is the hard part.', 'Time to shine, {name}.',
]
/** Greeting that rotates by day, so Home never feels stale. */
export const greetingFor = (name: string, d = new Date()) => GREETS[dayOfYear(d) % GREETS.length].replace('{name}', name || 'friend')
