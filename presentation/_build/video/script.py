# Narration script for the explainer video.
# Each scene has a visual; each line is one subtitle + one spoken sentence.
# Visual kinds:
#   ('card', title, subtitle)                      title card
#   ('shot', file, W, H)                           app screenshot; line focus = (x, y, w, h) in screenshot px
#   ('slide', n)                                   slide n of the deck; line focus = (x, y, w, h) in slide px (1920x1080)
# A line is (caption, focus or None) or (caption, focus, spoken text when it differs).

SCENES = [
    dict(chapter='', visual=('card', 'Invariant, explained simply', 'Part 1: the website  ·  Part 2: your 11 slides'), lines=[
        ('Hi! This short video explains your project and your presentation in very simple words.', None),
        ('First, we look at the website. Then, we go through your slides one by one.', None),
    ]),
    dict(chapter='PART 1 · THE WEBSITE', visual=('card', 'Part 1', 'The website'), lines=[
        ('Your project is a website called Invariant. It tests code by throwing hundreds of random inputs at it.', None),
    ]),
    dict(chapter='PART 1 · HOME PAGE', visual=('shot', '01-home.png', 1440, 940), lines=[
        ('This is the home page. The big title says: break your code before users do.', None),
        ('In simple words: you write rules that must always be true, and the website tries to break them.', (400, 415, 640, 95)),
        ('These little boxes are examples of random inputs, like deposit money or withdraw money.', (55, 245, 1265, 345)),
        ('You press "Start a test run" to open the Lab, where the testing happens.', (513, 532, 185, 50)),
    ]),
    dict(chapter='PART 1 · THE LAB', visual=('shot', '02-lab-bank.png', 1440, 940), lines=[
        ('This is the Lab, the main screen. Here we are testing the bank account.', None),
        ('On the left are the five small systems we test: bank, cart, sorting, CSV file and sign-up form.', (14, 300, 220, 180)),
        ('At the top you choose the testing tool, Hypothesis or fast-check, and how many random inputs to try.', (758, 10, 525, 40)),
        ('The "Inject bug" switch turns on a mistake we hid in the code on purpose.', (1150, 10, 132, 40)),
        ('This line tells you the hidden mistake: the bank checks the biggest deposit, not the real balance.', (276, 74, 560, 22)),
        ('Then you press "Run suite", and the testing starts.', (1293, 10, 118, 40)),
        ('This chart shows every random input. Each point on the line is one test.', (277, 116, 750, 465)),
        ('The red point is where the rule broke: input number 25 made a balance go below zero.', (570, 230, 280, 130)),
        ('This panel shows shrinking: the failing input is made smaller and smaller, step by step.', (1045, 116, 366, 465)),
        ('At the end only 3 steps are left: deposit 1 cent, withdraw 1 cent, withdraw 1 cent again.', (1065, 412, 326, 115)),
        ('That is the bug, in its simplest form.', (1065, 412, 326, 115)),
        ('These are the 4 rules for the bank. Three passed, and one failed: "balance is never negative".', (757, 598, 382, 320)),
        ('This is the actual Hypothesis test. You do not need to read it.', (277, 598, 462, 320)),
        ('It just says: for any random list of bank actions, no balance can go below zero.', (277, 598, 462, 320)),
    ]),
    dict(chapter='PART 1 · ANOTHER EXAMPLE: SORTING', visual=('shot', '03-lab-sorting.png', 1440, 940), lines=[
        ('Another example: sorting numbers. Hypothesis gave it minus 600 twice, and only one came back.', (565, 340, 258, 85)),
        ('After shrinking, the simplest case is: sort 0 and 0, and you get back only one 0.', (1065, 414, 326, 96)),
        ('Notice: the rule "output is in order" still passed. Only the other rules caught the bug.', (773, 632, 334, 160)),
        ('That is why we use more than one rule.', (773, 632, 334, 160)),
    ]),
    dict(chapter='PART 1 · EVERY SHRINK STEP', visual=('shot', '04-shrink-detail.png', 1440, 1300), lines=[
        ('Clicking "See every shrink step" opens this page.', (326, 100, 1036, 80)),
        ('It lists every step. It started with 12 random bank actions, which is hard to understand.', (351, 307, 985, 420)),
        ('At the bottom, Hypothesis prints the final simple case that breaks the rule.', (351, 743, 985, 170)),
        ('The Replay button runs the same test again, with the same random numbers. This is called a seed.', (1160, 134, 202, 38)),
    ]),
    dict(chapter='PART 1 · RUNS AND REPORTS', visual=('shot', '05-runs.png', 1440, 1400), lines=[
        ('This page compares the two tools. Both caught all 5 hidden bugs.', (286, 194, 1115, 210)),
        ('Hypothesis took about 5 seconds per run. fast-check took only 24 milliseconds.', (286, 194, 1115, 210)),
        ('Below is every run. Red means a rule broke, because the bug was on.', (287, 480, 1114, 260)),
        ('Green means all rules held, because the bug was off. So there were no false alarms.', (287, 740, 1114, 260)),
    ]),
    dict(chapter='PART 2 · YOUR SLIDES', visual=('card', 'Part 2', 'Your presentation, slide by slide'), lines=[
        ('Now your 11 slides. For each one: what it means, and what you can say.', None),
    ]),
    dict(chapter='SLIDE 1 · COVER', visual=('slide', 1), lines=[
        ('Slide 1 is the cover. Say: "Our topic is property-based testing."', (128, 400, 1300, 420)),
        ('"Instead of writing tests one by one, we write rules, and the computer tries hundreds of random inputs to break them."', None),
    ]),
    dict(chapter='SLIDE 2 · THE IDEA', visual=('slide', 2), lines=[
        ('Left: a normal test. Deposit 50, withdraw 20, expect 30. It checks one case, so it missed the bug.', (128, 320, 812, 440)),
        ('Right: a property test. The rule is: no balance can ever go below zero.', (980, 320, 812, 440)),
        ('The computer checks that rule with 200 random cases, and it catches the bug.', (980, 320, 812, 440)),
        ('At the bottom are the 3 steps: make random inputs, check the rule, shrink any failure.', (128, 816, 1664, 64)),
    ]),
    dict(chapter='SLIDE 3 · WHAT WE BUILT', visual=('slide', 3), lines=[
        ('You built: 5 small systems, 20 rules, 2 testing tools, and 1 live dashboard.', (128, 316, 660, 454)),
        ('The picture is the Lab you just saw. The red point is where a rule broke.', (852, 316, 940, 614)),
    ]),
    dict(chapter='SLIDE 4 · HOW IT WORKS', visual=('slide', 4), lines=[
        ('Step 1: you press Run on the dashboard. Step 2: the server starts the test.', (128, 320, 1076, 330)),
        ('Step 3: Hypothesis sends random inputs to the real app and checks the rule.', (1300, 320, 490, 330)),
        ('Because every input goes through the real app, the whole system is tested.', (128, 720, 1664, 130)),
    ]),
    dict(chapter='SLIDE 5 · FIVE SYSTEMS', visual=('slide', 5), lines=[
        ('Five small systems. Each one has one bug that we hid on purpose.', (128, 310, 1664, 540)),
        ('For example, in the shopping cart, a coupon can make the total go below zero.', (128, 478, 1664, 66)),
        ('On this slide, just read the table to the audience.', None),
    ]),
    dict(chapter='SLIDE 6 · THE RULES', visual=('slide', 6), lines=[
        ('A rule is something that must always be true. There are six kinds.', (128, 316, 1664, 424)),
        ('For example: a balance never goes below zero.', (128, 316, 538, 200)),
        ('Or: if you save a row and read it back, you get the same row.', (691, 316, 538, 200)),
        ('Remember this line: one rule is rarely enough.', (128, 796, 1664, 56)),
        ('The broken sort still gave a list in order, so other rules had to catch it.', (128, 796, 1664, 56)),
    ]),
    dict(chapter='SLIDE 7 · RESULTS', visual=('slide', 7), lines=[
        ('Bugs off: about 8,000 random inputs, and zero false alarms.', (128, 320, 560, 340), 'With the bugs off: about eight thousand random inputs, and zero false alarms.'),
        ('Bugs on: all 5 bugs caught, by both tools.', (128, 680, 560, 160), 'With the bugs on: all five bugs were caught, by both tools.'),
        ('On the right, each bug in its simplest form.', (712, 320, 1080, 540)),
        ('For example: an empty cart with a 20 coupon gives a total of minus 20.', (756, 482, 1000, 70)),
    ]),
    dict(chapter='SLIDE 8 · SHRINKING', visual=('slide', 8), lines=[
        ('Hypothesis first failed with 12 random bank actions.', (128, 310, 1664, 52)),
        ('Step by step, it cut them down to just 3.', (128, 310, 1664, 380)),
        ('Final case: deposit 1 cent, withdraw 1 cent, withdraw 1 cent again.', (128, 730, 1664, 150)),
        ('The balance goes below zero, because the bank checked the biggest deposit, not the real balance.', (128, 730, 1664, 150)),
    ]),
    dict(chapter='SLIDE 9 · THE REAL BUG', visual=('slide', 9), lines=[
        ('This is the best part: Hypothesis found a real bug that we did not plant.', None),
        ('A password with only 7 characters was accepted, but the rule needs at least 8.', (128, 380, 1664, 200)),
        ('Why? Its last character was a rare symbol, and JavaScript counts that symbol as two.', (128, 630, 540, 230)),
        ('The fix: count real characters.', (712, 630, 540, 230)),
        ('fast-check missed it, because it only used plain English letters.', (1296, 630, 520, 230)),
    ]),
    dict(chapter='SLIDE 10 · CONCLUSION', visual=('slide', 10), lines=[
        ('Say: "We write a rule once, and the computer checks it thousands of times."', (128, 190, 1664, 320)),
        ('Then read what you learned, and the next steps.', (128, 696, 1600, 124)),
    ]),
    dict(chapter='SLIDE 11 · THANK YOU', visual=('slide', 11), lines=[
        ('Say thank you, and ask if there are any questions.', None),
    ]),
    dict(chapter='IF YOUR TEACHER ASKS', visual=('card', 'If your teacher asks…', 'Two easy answers'), lines=[
        ('"What is shrinking?" It makes the failing input smaller, until you find the smallest one that still fails.', None),
        ('"Why Python?" Hypothesis is a Python library. Python only runs the tests. The app itself is JavaScript.', None),
        ('That\'s it. You\'ve got this. Good luck with your presentation!', None),
    ]),
]
