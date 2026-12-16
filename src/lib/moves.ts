import type { Exercise } from './content'

/**
 * Extra, correctly named moves used by the plan builder and the plan library.
 * They sit beside the seed catalogue (content.ts) and are merged into it by remote.ts.
 * Line format: id|name|R or T|category|equipment|targets|cue
 */
const RAW = `
G01|Barbell Back Squat|R|L|barbell|quads, glutes|Bar on your upper back, brace, sit between your hips, drive up through mid-foot.
G02|Goblet Squat|R|L|dumbbell|quads, glutes|Hold one dumbbell at your chest, elbows inside your knees, chest tall.
G03|Leg Press|R|L|machine|quads, glutes|Feet shoulder width, lower to about 90 degrees at the knee, never lock out.
G04|Romanian Deadlift|R|L|barbell|hamstrings, glutes|Soft knees, push hips back, bar slides down your thighs, flat back.
G05|Conventional Deadlift|R|L|barbell|back, hamstrings, glutes|Bar over mid-foot, brace hard, push the floor away, lock out with your hips.
G06|Barbell Hip Thrust|R|L|barbell|glutes|Upper back on a bench, chin tucked, drive hips up and squeeze at the top.
G07|Seated Leg Curl|R|L|machine|hamstrings|Pad above your heels, curl smoothly, lower for a slow count of three.
G08|Leg Extension|R|L|machine|quads|Squeeze at the top for a beat, lower with control.
G09|Machine Calf Raise|R|L|machine|calves|Full stretch at the bottom, rise high on your toes, pause at the top.
G10|Barbell Bench Press|R|U|barbell|chest, triceps|Shoulder blades pinched, feet planted, lower to mid chest, press up.
G11|Incline Dumbbell Press|R|U|dumbbell|upper chest, shoulders|Bench at 30 degrees, press up and slightly in, control the way down.
G12|Dumbbell Bench Press|R|U|dumbbell|chest, triceps|Wrists stacked over elbows, deep controlled stretch, press to the top.
G13|Cable Fly|R|U|cable|chest|Soft elbows, hug a big tree, squeeze your chest at the middle.
G14|Low-to-High Cable Fly|R|U|cable|upper chest|Start cables low, sweep up to eye level, squeeze the upper chest.
G15|High-to-Low Cable Fly|R|U|cable|lower chest|Start cables high, sweep down to your belt line, squeeze the lower chest.
G16|Machine Chest Press|R|U|machine|chest, triceps|Handles at mid chest, press smoothly, do not slam the stack.
G17|Barbell Overhead Press|R|U|barbell|shoulders, triceps|Glutes tight, ribs down, press the bar in a straight line over your head.
G18|Seated Dumbbell Shoulder Press|R|U|dumbbell|shoulders|Back supported, press up and slightly in, lower to ear level.
G19|Dumbbell Lateral Raise|R|U|dumbbell|side delts|Lead with your elbows, raise to shoulder height, no swinging.
G20|Rear Delt Fly|R|B|dumbbell|rear delts|Hinge forward, raise arms out wide, squeeze the back of your shoulders.
G21|Lat Pulldown|R|B|cable|lats|Chest up, pull the bar to your upper chest, drive elbows down.
G22|Seated Cable Row|R|B|cable|mid back|Tall chest, pull the handle to your belly, squeeze shoulder blades together.
G23|Barbell Bent-Over Row|R|B|barbell|back, biceps|Hinge to about 45 degrees, flat back, pull the bar to your lower ribs.
G24|One-Arm Dumbbell Row|R|B|dumbbell|lats, mid back|Hand on a bench, pull the dumbbell to your hip, no twisting.
G25|Face Pull|R|B|cable|rear delts, upper back|Rope at face height, pull toward your eyes, elbows high.
G26|Assisted Pull-Up|R|B|machine|lats, biceps|Pull your chest to the bar, lower all the way with control.
G27|Pull-Up|R|B|bar|lats, biceps|Start from a full hang, pull your chin over the bar, lower slowly.
G28|Dumbbell Biceps Curl|R|B|dumbbell|biceps|Elbows pinned to your sides, curl up, lower for three seconds.
G29|Hammer Curl|R|B|dumbbell|biceps, forearms|Palms facing each other, curl without swinging.
G30|Triceps Rope Pushdown|R|U|cable|triceps|Elbows at your sides, spread the rope at the bottom.
G31|Overhead Triceps Extension|R|U|dumbbell|triceps|Elbows point forward, lower behind your head, extend fully.
G32|Treadmill Brisk Walk|T|F|machine|cardio|Steady brisk pace, tall posture, you can still talk in short sentences.
G33|Stationary Bike|T|F|machine|cardio, legs|Smooth pedal circles, seat at hip height, moderate resistance.
G34|Rowing Machine|T|F|machine|cardio, back, legs|Legs, then hips, then arms. Reverse on the way back.
G35|Cable Crunch|R|C|cable|abs|Kneel, curl your ribs toward your hips, do not pull with your arms.
G36|Hanging Knee Raise|R|C|bar|lower abs|Hang long, curl your knees up with your abs, no swinging.
G37|Box Squat|R|L|box|quads, glutes|Sit back until you touch a box or bench, pause lightly, stand up. Controlled depth.
G38|Dumbbell Step-Up|R|L|dumbbell|quads, glutes|Whole foot on the step, drive through the heel, lower slowly.
G39|Chest-Supported Row|R|B|machine|mid back, lats|Chest on the pad, pull elbows back, no low back strain.
G40|Incline Treadmill Walk|T|F|machine|cardio, glutes|8 to 12 percent incline, no holding the rails, steady pace.
G41|Elliptical|T|F|machine|cardio|Smooth strides, low impact, upright posture.
G42|Pec Deck|R|U|machine|chest|Elbows slightly below shoulders, bring arms together, squeeze.
G43|Farmer's Carry|T|F|dumbbell|grip, core, traps|Heavy dumbbells at your sides, tall posture, short steady steps.
G44|Cable Pallof Press|R|C|cable|obliques, core|Stand side-on to the cable, press out and resist the twist.
G45|Straight-Arm Pulldown|R|B|cable|lats|Arms nearly straight, sweep the bar to your thighs.
G46|Dumbbell Romanian Deadlift|R|L|dumbbell|hamstrings, glutes|Dumbbells slide down your legs, hips back, flat back.
H01|Dumbbell Floor Press|R|U|dumbbell|chest, triceps|Lie on the floor, lower until your upper arms touch down, press up.
H02|Band Row|R|B|band|mid back, lats|Anchor the band, pull to your ribs, pause and squeeze.
H03|Band Pull-Apart|R|B|band|rear delts, upper back|Arms straight, pull the band apart to your chest.
H04|Band Chest Press|R|U|band|chest, triceps|Band behind your back, press forward, control the return.
H05|Band Lateral Walk|R|L|band|glute medius|Band above your knees, small steps sideways, stay low.
H06|Chin-Up|R|B|bar|lats, biceps|Palms facing you, pull your chin over the bar, lower fully.
H07|Negative Pull-Up|R|B|bar|lats, biceps|Jump to the top, lower yourself for five slow seconds.
H08|Dumbbell Reverse Lunge|R|L|dumbbell|quads, glutes|Step back, back knee hovers over the floor, drive up through the front heel.
H09|Single-Leg Romanian Deadlift|R|L|none|hamstrings, glutes, balance|Hinge on one leg, back leg reaches behind, hips stay square.
H10|Marching in Place|T|F|none|cardio|Lift your knees to hip height, swing your arms, low impact.
H11|Band Face Pull|R|B|band|rear delts, upper back|Pull the band to your face, elbows high and wide.
H12|Band Biceps Curl|R|B|band|biceps|Stand on the band, elbows pinned, curl up slowly.
H13|Band Triceps Pushdown|R|U|band|triceps|Anchor high, elbows at your sides, push down and squeeze.
H14|Dumbbell Pullover|R|U|dumbbell|lats, chest|Lie back, arc one dumbbell over your head, feel the stretch.
H15|Wall Push-Up|R|U|none|chest, triceps|Hands on a wall, body in one line, lower your chest to the wall.
H16|Scapular Push-Up|R|U|none|serratus, shoulders|Arms straight, only your shoulder blades move together and apart.
H17|Band Shoulder Press|R|U|band|shoulders|Stand on the band, press overhead, ribs down.
H18|Bodyweight Good Morning|R|L|none|hamstrings, lower back|Hands behind your head, soft knees, hinge at the hips.
H19|Hollow Hold|T|C|none|abs|Lower back pressed down, arms and legs long, breathe.
H20|Forearm Plank|T|C|none|core, shoulders|Elbows under shoulders, body in one line, squeeze glutes.
H21|Standing Knee Drive|T|F|none|cardio, core|Drive each knee up, stay tall, low impact rhythm.
H22|Band Squat|R|L|band|quads, glutes|Stand on the band, hold the ends at your shoulders, squat to parallel.
H23|Band Glute Kickback|R|L|band|glutes|Band around your feet, kick back, squeeze for one second.
H24|Dumbbell Glute Bridge|R|L|dumbbell|glutes|Dumbbell on your hips, drive up, squeeze at the top.
H25|Kneeling Band Pulldown|R|B|band|lats|Anchor high, pull your elbows to your ribs.
H26|Dead Hang|T|B|bar|grip, shoulders, lats|Full hang, shoulders active, breathe calmly.
H28|Tempo Squat|R|L|none|quads, glutes|Lower for three seconds, pause one second, stand up fast.
H29|Single-Leg Calf Raise|R|L|none|calves|Hold a wall for balance, rise high, lower slowly.
H30|Low Step-Up|R|L|none|quads, glutes|Use a sturdy chair or step, drive through the heel.
W08|Shoulder Rolls|T|W|none|shoulders|Big slow circles, forward then backward.
W09|Wrist Circles|T|W|none|wrists|Slow circles in both directions, fingers relaxed.
W10|Ankle Circles|T|W|none|ankles|Lift one foot, draw slow circles with your toes.
W11|Leg Swings|R|W|none|hips, hamstrings|Hold a wall, swing the leg front to back with control.
W12|Scapular Wall Slides|R|W|none|shoulders, upper back|Back against the wall, slide your arms up and down.
M12|Neck Side Stretch|T|M|none|neck|Ear toward shoulder, gentle, no pulling.
M13|Wrist Flexor Stretch|T|M|none|wrists, forearms|Arm straight, palm up, pull fingers back gently.
M14|Lat Stretch|T|M|none|lats|Hold a pole or door frame, sit your hips back.
M15|Doorway Chest Stretch|T|M|none|chest, front shoulders|Forearm on the frame, turn your body away slowly.
M16|Figure-Four Stretch|T|M|none|glutes, hips|On your back, ankle over knee, draw the leg toward you.
M17|Calf Stretch|T|M|none|calves|Hands on a wall, back heel down, lean forward.
M18|Triceps Stretch|T|M|none|triceps|Elbow overhead, press it gently back.
M19|90/90 Hip Switch|R|M|none|hips|Sit tall, rotate both knees from one side to the other.
M20|Seated Spinal Twist|T|M|none|spine, glutes|Sit tall, twist from your ribs, breathe out into the twist.
`

const CAT_BASE: Record<string, { sets: number; reps: number; seconds: number; rest: number }> = {
  L: { sets: 3, reps: 10, seconds: 30, rest: 75 }, U: { sets: 3, reps: 10, seconds: 30, rest: 75 }, B: { sets: 3, reps: 10, seconds: 30, rest: 75 },
  C: { sets: 3, reps: 12, seconds: 30, rest: 45 }, F: { sets: 1, reps: 0, seconds: 600, rest: 0 }, W: { sets: 1, reps: 10, seconds: 30, rest: 5 }, M: { sets: 1, reps: 8, seconds: 30, rest: 5 },
}

export const EXTRA_MOVES: Exercise[] = RAW.trim().split('\n').map((line, i) => {
  const [id, name, type, cat, equipment, targets, cue] = line.split('|')
  const base = CAT_BASE[cat] ?? CAT_BASE.L
  return {
    id, name: { en: name }, cue: { en: cue }, tip: { en: 'Stop the set if you feel sharp pain. Quality beats quantity.' },
    type: type as 'R' | 'T', category: cat, defaults: { ...base }, videoUrl: '', posterUrl: '', order: 500 + i, equipment, targets,
  }
})
