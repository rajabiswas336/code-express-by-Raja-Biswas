// Starter programs. Each one has a small mission; `won` looks at a finished run and decides
// whether the mission is done. `run` = { status, out, steps, ops, code }.

const lines = (run) => run.out.trim().split('\n')
const count = (run, kind) => run.ops.filter((op) => op[0] === kind).length

export const GROUPS = ['First rides', 'Loops and choices', 'Drawing', 'Big adventures']

export const RIDES = [
  {
    id: 'hello',
    group: 0,
    title: 'Say hello',
    about: 'Make words appear on the board.',
    code: `print("Hello!")
print("I am learning to code.")
print("Choo choo!")
`,
    mission: 'Add one more **print** line that says your name.',
    won: (run) => lines(run).length >= 4,
  },
  {
    id: 'boxes',
    group: 0,
    title: 'Boxes that remember',
    about: 'Put numbers in boxes and add them up.',
    code: `apples = 3
oranges = 4
fruit = apples + oranges
print("I have", fruit, "pieces of fruit")
`,
    mission: 'Change the apples so you have exactly 10 pieces of fruit.',
    won: (run) => /\b10 pieces/.test(run.out),
  },
  {
    id: 'bug',
    group: 0,
    title: 'The broken signal',
    about: 'This program has a mistake. Can you find it?',
    code: `score = 5
bonus = 2
score = score + bonus
print("Your score is", scroe)
`,
    mission: 'Press Go, read the clue, and fix the spelling.',
    won: (run) => /Your score is 7/.test(run.out),
  },
  {
    id: 'rocket',
    group: 1,
    title: 'Rocket countdown',
    about: 'Go round a loop until the rocket is ready.',
    code: `count = 3
while count > 0:
    print(count)
    count = count - 1
print("Blast off!")
`,
    mission: 'Start the countdown from 5.',
    won: (run) => /^5\n4\n3\n2\n1\nBlast off/.test(run.out),
  },
  {
    id: 'jumps',
    group: 1,
    title: 'Jumping frog',
    about: 'Repeat something as many times as you like.',
    code: `for jump in range(1, 5):
    print("Jump number", jump)
print("Phew!")
`,
    mission: 'Make the frog jump 8 times.',
    won: (run) => (run.out.match(/Jump number/g) || []).length === 8,
  },
  {
    id: 'choice',
    group: 1,
    title: 'Which way?',
    about: 'The track splits. Which way will the train go?',
    code: `height = 110
if height > 120:
    print("You can ride the roller coaster!")
else:
    print("You can ride the teacups!")
print("Have fun!")
`,
    mission: 'Change the height so the train takes the **yes** track.',
    won: (run) => run.steps.some((s) => s.res === 'yes') && /Have fun/.test(run.out),
  },
  {
    id: 'party',
    group: 1,
    title: 'Party train',
    about: 'A list is a train, and every wagon holds something.',
    code: `friends = ["Mia", "Leo", "Zara"]
friends.append("Sam")
for friend in friends:
    print("Hello", friend)
print(len(friends), "friends are coming!")
`,
    mission: 'Invite two more friends, so 6 are coming.',
    won: (run) => /^6 friends/m.test(run.out),
  },
  {
    id: 'square',
    group: 2,
    title: 'Draw a square',
    about: 'Tell a turtle where to walk. It draws as it goes.',
    code: `import turtle

t = turtle.Turtle()
t.color("red")
t.pensize(6)
for side in range(4):
    t.forward(100)
    t.right(90)
`,
    mission: 'Draw a triangle: 3 sides, and turn 120 each time.',
    won: (run) => {
      const walked = run.ops.filter((op) => op[0] === 'L')
      const end = walked.at(-1)
      return walked.length === 3 && Math.hypot(end[4], end[5]) < 1
    },
  },
  {
    id: 'rainbow',
    group: 2,
    title: 'Rainbow spiral',
    about: 'A loop, six colours and one very busy turtle.',
    speed: 3,
    code: `import turtle

t = turtle.Turtle()
t.pensize(4)
colors = ["red", "orange", "gold", "green", "blue", "purple"]
for i in range(48):
    t.color(colors[i % 6])
    t.forward(i * 4)
    t.right(61)
`,
    mission: 'Change the 61 to another number and see what it draws.',
    won: (run) => count(run, 'L') >= 20 && !/right\(61\)/.test(run.code),
  },
  {
    id: 'flowers',
    group: 2,
    title: 'Flower garden',
    about: 'Teach the turtle a trick, then use it again and again.',
    speed: 3,
    code: `import turtle

t = turtle.Turtle()
turtle.bgcolor("lightcyan")

def flower(x, y, color):
    t.penup()
    t.goto(x, y)
    t.pendown()
    for petal in range(6):
        t.color(color)
        t.begin_fill()
        t.circle(25)
        t.end_fill()
        t.left(60)
    t.dot(30, "gold")

flower(-70, 0, "hotpink")
flower(70, 30, "orange")
t.hideturtle()
`,
    mission: 'Plant a third flower somewhere else.',
    won: (run) => count(run, 'D') >= 3,
  },
  {
    id: 'talk',
    group: 3,
    title: 'Talk to me',
    about: 'The program asks, and you answer.',
    code: `name = input("What is your name? ")
age = int(input("How old are you? "))
next_year = age + 1
print("Hi", name)
print("Next year you will be", next_year)
`,
    mission: 'Ask one more question, like a favourite animal.',
    won: (run) => (run.code.match(/input\(/g) || []).length >= 3 && run.steps.filter((s) => /^You (typed|answered)/.test(s.say)).length >= 3,
  },
  {
    id: 'cheer',
    group: 3,
    title: 'Teach a trick',
    about: 'Give a job a name. Then just call it.',
    code: `def cheer(name):
    print("Go,", name)
    print("Go go go!")

cheer("Mia")
cheer("Leo")
`,
    mission: 'Cheer for two more people.',
    won: (run) => (run.out.match(/^Go, /gm) || []).length >= 4,
  },
  {
    id: 'machine',
    group: 3,
    title: 'Number machine',
    about: 'Put a number in, get a bigger one back.',
    code: `def double(n):
    answer = n * 2
    return answer

a = double(4)
b = double(a)
print(b)
`,
    mission: 'Make the machine print 40.',
    won: (run) => run.out.trim() === '40' && /double\(a\)/.test(run.code),
  },
  {
    id: 'tables',
    group: 3,
    title: 'Loop inside a loop',
    about: 'Build a times table, row by row.',
    speed: 2,
    code: `for row in range(1, 4):
    line = ""
    for col in range(1, 6):
        line = line + str(row * col) + " "
    print(line)
`,
    mission: 'Make it print 5 rows.',
    won: (run) => lines(run).length === 5 && /^5 10 15/m.test(run.out),
  },
  {
    id: 'guess',
    group: 3,
    title: 'Guess the number',
    about: 'A real game. The answer is hiding in a box.',
    code: `import random

secret = random.randint(1, 10)
guess = 0
while guess != secret:
    guess = int(input("Guess a number from 1 to 10: "))
    if guess < secret:
        print("Too small!")
    if guess > secret:
        print("Too big!")
print("You got it!")
`,
    mission: 'Win with your first guess. Peeking in the boxes is allowed!',
    won: (run) => /You got it/.test(run.out) && !/Too (small|big)/.test(run.out),
  },
]
