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
  {
    section: "math",
    topic: "Geometry",
    level: "Easy",
    prompt: "A right triangle has legs of length 6 and 8. What is the length of its hypotenuse?",
    choices: ["10", "12", "14", "48"],
    answer: "A",
    explanation:
      "Use the Pythagorean theorem: 6² + 8² = 36 + 64 = 100, and √100 = 10. Shortcut: 6-8-10 is just the famous 3-4-5 triangle doubled. The SAT loves 3-4-5 and 5-12-13 triangles, so learn to spot them.",
  },
  {
    section: "math",
    topic: "Exponential growth",
    level: "Medium",
    prompt: "A colony of 500 bacteria doubles in size every 3 hours. How many bacteria will there be after 9 hours?",
    choices: ["1,500", "2,000", "4,000", "13,500"],
    answer: "C",
    explanation:
      "9 hours is 9 ÷ 3 = 3 doubling periods. Doubling three times means multiplying by 2 × 2 × 2 = 8, so 500 × 8 = 4,000. Choice A multiplies by 3 instead of doubling three times, and D triples instead of doubles.",
  },
  {
    section: "math",
    topic: "Statistics",
    level: "Medium",
    prompt: "The mean of four numbers is 15. When a fifth number is added, the mean of all five numbers becomes 16. What is the fifth number?",
    choices: ["16", "17", "20", "21"],
    answer: "C",
    explanation:
      "Work with totals, not means. Four numbers with a mean of 15 add up to 4 × 15 = 60. Five numbers with a mean of 16 add up to 5 × 16 = 80. The fifth number is the difference: 80 − 60 = 20.",
  },
  {
    section: "math",
    topic: "Circles",
    level: "Easy",
    prompt: "In the xy-plane, a circle has the equation (x − 3)² + (y + 2)² = 25. What is the radius of the circle?",
    choices: ["3", "5", "12.5", "25"],
    answer: "B",
    explanation:
      "A circle's equation is (x − h)² + (y − k)² = r². Here r² = 25, so r = 5. The trap is choice D: 25 is the radius squared, not the radius. (The center is (3, −2).)",
  },
  {
    section: "math",
    topic: "Trigonometry",
    level: "Medium",
    prompt: "In right triangle ABC, angle C measures 90°, and sin A = 3/5. What is the value of cos B?",
    choices: ["3/5", "4/5", "3/4", "5/3"],
    answer: "A",
    explanation:
      "In a right triangle, A and B add up to 90°. The side opposite A is the same side that is adjacent to B, so sin A = cos B. That means cos B = 3/5, no calculating needed. This sin–cos swap shows up on the SAT a lot.",
  },
  {
    section: "math",
    topic: "Linear equations",
    level: "Easy",
    prompt: "A phone plan costs $20 per month plus $0.10 for each text message. Sam's bill for one month was $27.50. How many text messages did Sam send that month?",
    choices: ["65", "75", "275", "750"],
    answer: "B",
    explanation:
      "Write the equation 20 + 0.10t = 27.50. Subtract 20: 0.10t = 7.50. Divide by 0.10: t = 75. Choice C (275) forgets to subtract the $20 monthly fee first.",
  },
  {
    section: "rw",
    topic: "Boundaries",
    level: "Medium",
    passage:
      "The music festival attracted thousands of visitors ______ local businesses reported their best sales of the year.",
    prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
    choices: ["visitors, local", "visitors; local", "visitors local", "visitors, and, local"],
    answer: "B",
    explanation:
      "Both halves are complete sentences (\"The music festival attracted thousands of visitors\" and \"local businesses reported...\"). Two complete sentences can be joined with a semicolon. A comma alone (A) creates a comma splice, C has no punctuation at all, and D puts an extra comma after \"and.\"",
  },
  {
    section: "rw",
    topic: "Rhetorical synthesis",
    level: "Medium",
    passage:
      "While researching a topic, a student has taken the following notes:\n• The Great Wall of China is more than 13,000 miles long, counting all of its sections.\n• Work on the earliest walls began in the 7th century BCE.\n• The walls were built to protect against invasions from the north.",
    prompt: "The student wants to emphasize the size of the Great Wall of China. Which choice most effectively uses relevant information from the notes to accomplish this goal?",
    choices: [
      "Work on the earliest sections of the Great Wall of China began in the 7th century BCE.",
      "Counting all of its sections, the Great Wall of China stretches more than 13,000 miles.",
      "The Great Wall of China was built to protect against invasions from the north.",
      "The Great Wall of China, which was built for protection, has a long history.",
    ],
    answer: "B",
    explanation:
      "The goal is the wall's size, and only choice B mentions its length (more than 13,000 miles). The other choices are true, but they talk about when or why it was built. On these questions, match the goal first and ignore everything else.",
  },
  {
    section: "rw",
    topic: "Verb tense",
    level: "Easy",
    passage:
      "Last summer, the research team ______ water samples from more than forty lakes across northern Canada.",
    prompt: "Which choice completes the text so that it conforms to the conventions of Standard English?",
    choices: ["collects", "will collect", "collected", "has been collecting"],
    answer: "C",
    explanation:
      "\"Last summer\" tells you the action is finished and in the past, so you need the simple past tense: \"collected.\" Always look for time clues like \"last,\" \"currently,\" or \"next year\" before choosing a tense.",
  },
  {
    section: "rw",
    topic: "Transitions",
    level: "Easy",
    passage:
      "Octopuses have no bones in their bodies. ______, they can squeeze through almost any opening that is larger than their hard beak.",
    prompt: "Which choice completes the text with the most logical transition?",
    choices: ["However", "As a result", "In contrast", "Nevertheless"],
    answer: "B",
    explanation:
      "Having no bones is the reason octopuses can squeeze through tiny openings. That's cause and effect, so you need a result word: \"As a result.\" The other three choices all signal a contrast, but nothing here is being contrasted.",
  },
  {
    section: "rw",
    topic: "Words in context",
    level: "Easy",
    passage:
      "Although the novel's plot is simple, its characters are remarkably ______: each one has hopes, fears, and contradictions that make them feel like real people.",
    prompt: "Which choice completes the text with the most logical and precise word?",
    choices: ["shallow", "complex", "brief", "silent"],
    answer: "B",
    explanation:
      "\"Although\" sets up a contrast with the simple plot, and the part after the colon describes characters with many layers (hopes, fears, contradictions). That's \"complex.\" \"Shallow\" means the opposite of what the colon describes.",
  },
];
