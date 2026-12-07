// ============================================================
//  UPSCORE PRACTICE QUESTIONS
//  To add a question, copy one block { ... }, paste it at the end
//  of the list, and change the text. "answer" is the letter of the
//  correct choice: "A", "B", "C" or "D".
//  section: "math" or "rw" (Reading & Writing)
// ============================================================

window.UPSCORE_QUESTIONS = [
  {
    section: "math",
    topic: "Algebra",
    level: "Easy",
    prompt: "If 3x + 7 = 22, what is the value of 6x − 4?",
    choices: ["11", "22", "26", "30"],
    answer: "C",
    explanation:
      "Subtract 7 from both sides: 3x = 15. Notice that 6x is just 2 × 3x, so 6x = 30. Then 6x − 4 = 30 − 4 = 26. Tip: you didn't even need to find x. Look for shortcuts like this on the SAT.",
  },
  {
    section: "math",
    topic: "Linear functions",
    level: "Easy",
    prompt: "A line passes through the points (2, 5) and (6, 13). What is the slope of the line?",
    choices: ["1/2", "2", "4", "8"],
    answer: "B",
    explanation:
      "Slope = (change in y) ÷ (change in x) = (13 − 5) ÷ (6 − 2) = 8 ÷ 4 = 2. Choice D (8) is only the change in y; don't forget to divide.",
  },
  {
    section: "math",
    topic: "Percentages",
    level: "Medium",
    prompt:
      "A jacket costs $80. The store raises the price by 25%, then later lowers the new price by 20%. What is the final price of the jacket?",
    choices: ["$76", "$80", "$84", "$85"],
    answer: "B",
    explanation:
      "Increase by 25%: 80 × 1.25 = $100. Decrease by 20%: 100 × 0.80 = $80. The trap is thinking +25% and −20% gives +5% ($84). Percent changes multiply, they don't add.",
  },
  {
    section: "math",
    topic: "Systems of equations",
    level: "Easy",
    prompt: "If x + y = 10 and x − y = 4, what is the value of x?",
    choices: ["3", "6", "7", "14"],
    answer: "C",
    explanation:
      "Add the two equations: (x + y) + (x − y) = 10 + 4, so 2x = 14 and x = 7. (Then y = 3, which is the trap in choice A.)",
  },
  {
    section: "math",
    topic: "Quadratics",
    level: "Hard",
    prompt: "What is the sum of the solutions to x² − 5x + 6 = 0?",
    choices: ["−6", "−5", "5", "6"],
    answer: "C",
    explanation:
      "Factor: x² − 5x + 6 = (x − 2)(x − 3), so x = 2 or x = 3, and 2 + 3 = 5. Shortcut: for x² + bx + c = 0, the solutions always add up to −b. Here b = −5, so the sum is 5.",
  },
  {
    section: "rw",
    topic: "Grammar: agreement",
    level: "Easy",
    passage:
      "The museum's newest exhibit, which features more than 200 ancient coins, ______ visitors from around the world.",
    prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
    choices: ["attract", "attracts", "are attracting", "have attracted"],
    answer: "B",
    explanation:
      "Cross out the extra clause between the commas (\"which features more than 200 ancient coins\"). The subject is \"exhibit,\" which is singular, so the verb must be singular: \"attracts.\" The plural \"coins\" is a trap.",
  },
  {
    section: "rw",
    topic: "Punctuation",
    level: "Medium",
    passage:
      "Marie Curie was the first person to win two Nobel ______ one in physics and one in chemistry.",
    prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
    choices: ["Prizes;", "Prizes:", "Prizes", "Prizes, and"],
    answer: "B",
    explanation:
      "What follows the blank (\"one in physics and one in chemistry\") is not a full sentence; it explains which two prizes. A colon is the punctuation that introduces an explanation or list. A semicolon (A) needs a complete sentence on both sides, C runs the ideas together with no punctuation, and \"and\" in D makes it sound like a new idea instead of an explanation.",
  },
  {
    section: "rw",
    topic: "Transitions",
    level: "Easy",
    passage:
      "Many people assume that bats are blind. ______, most bat species can see quite well, and some can even see in color.",
    prompt: "Which choice completes the text with the most logical transition?",
    choices: ["Similarly", "Therefore", "However", "For example"],
    answer: "C",
    explanation:
      "The first sentence gives a common belief; the second shows it is wrong. That is a contrast, so you need a contrast word: \"However.\" \"Similarly\" and \"For example\" continue the same idea, and \"Therefore\" shows a result.",
  },
  {
    section: "rw",
    topic: "Words in context",
    level: "Easy",
    passage:
      "The scientist's findings were at first met with skepticism. But after other laboratories repeated her experiments and got the same results, the scientific community came to ______ her conclusions.",
    prompt: "Which choice completes the text with the most logical and precise word?",
    choices: ["dispute", "accept", "ignore", "question"],
    answer: "B",
    explanation:
      "\"But\" signals a change from skepticism. Once other labs got the same results, the community would trust the conclusions, so \"accept\" fits. \"Dispute\" and \"question\" mean the same as skepticism, the opposite of the shift.",
  },
  {
    section: "rw",
    topic: "Reading for detail",
    level: "Medium",
    passage:
      "Honeybees tell each other where to find food using a movement called the \"waggle dance.\" The angle of the dance compared to straight up shows the direction of the food compared to the sun, while the length of each waggle run shows how far away the food is.",
    prompt: "Based on the text, what does the length of a waggle run communicate?",
    choices: [
      "The direction of the food compared to the sun",
      "The distance to the food",
      "The amount of food available",
      "The type of flower the food comes from",
    ],
    answer: "B",
    explanation:
      "The last part of the text says the length of each waggle run \"shows how far away the food is,\" which means distance. Choice A describes the angle, not the length. C and D are never mentioned, so they can't be supported.",
  },
];
