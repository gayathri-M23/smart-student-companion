"""Seed data for Phase 4: achievement badges, platform challenges, chapter quizzes, and study materials."""

from typing import Any


SEED_CHALLENGES = [
    (
        "weekly_concept_map",
        "Weekly Challenge: Teach It Simply",
        "Pick one concept you learned this week and summarize it in 3 clear sentences as if explaining to a younger student.",
        50,
        "weekly",
    ),
    (
        "weekly_problem_sprint",
        "Weekly Challenge: 5-Problem Practice Sprint",
        "Solve 5 practice problems without looking at the solution first, then note one mistake you corrected.",
        50,
        "weekly",
    ),
    (
        "creative_study_note",
        "Creative Activity: Visual Revision Card",
        "Create a structured flashcard or mnemonic for a formula, grammar rule, or historical timeline and write it out here.",
        15,
        "creative",
    ),
]

# (code, title, education_level, class_label, subject, chapter, description, pass_pct, questions)
# Each question: (question_text, [opt0, opt1, opt2, opt3], correct_index, explanation)
SEED_QUIZZES = [
    (
        "kg5_math_numbers",
        "Numbers, Place Value & Basic Sums",
        "kg_to_5",
        "Grade 1–5",
        "Mathematics",
        "Chapter 1: Number Sense",
        "Practice place value, addition, and simple word problems.",
        60,
        [
            (
                "What is the place value of 7 in the number 472?",
                ["7", "70", "700", "40"],
                1,
                "In 472, 7 is in the tens place, so its value is 70.",
            ),
            (
                "If Mia has 18 stickers and gets 14 more, how many stickers does she have in total?",
                ["30", "32", "34", "22"],
                1,
                "18 + 14 = 32.",
            ),
            (
                "Which shape has 3 sides and 3 corners?",
                ["Square", "Circle", "Triangle", "Rectangle"],
                2,
                "A triangle always has 3 straight sides and 3 corners.",
            ),
            (
                "What number comes right after 299?",
                ["298", "300", "301", "310"],
                1,
                "Adding 1 to 299 gives 300.",
            ),
        ],
    ),
    (
        "g68_science_matter",
        "States of Matter & Separation",
        "grade_6_to_8",
        "Grade 6–8",
        "Science",
        "Chapter 2: Matter Around Us",
        "Test your understanding of solids, liquids, gases, and separation techniques.",
        60,
        [
            (
                "Which state of matter has a definite volume but no fixed shape?",
                ["Solid", "Liquid", "Gas", "Plasma"],
                1,
                "Liquids take the shape of their container while keeping a fixed volume.",
            ),
            (
                "The process of changing liquid water directly into water vapour below its boiling point is called:",
                ["Condensation", "Evaporation", "Freezing", "Sublimation"],
                1,
                "Evaporation occurs at the surface of a liquid below its boiling point.",
            ),
            (
                "Which method is best to separate sand mixed in water?",
                ["Filtration", "Magnetism", "Sublimation", "Churning"],
                0,
                "Insoluble sand particles are trapped by filter paper during filtration.",
            ),
            (
                "Which gas makes up about 78% of Earth's atmosphere?",
                ["Oxygen", "Carbon dioxide", "Nitrogen", "Argon"],
                2,
                "Dry air is approximately 78% nitrogen and 21% oxygen.",
            ),
        ],
    ),
    (
        "g910_physics_motion",
        "Laws of Motion & Kinematics",
        "grade_9_to_10",
        "Grade 9–10",
        "Physics",
        "Chapter 3: Force & Motion",
        "Check your grasp of velocity, acceleration, and Newton's laws.",
        60,
        [
            (
                "What is the SI unit of acceleration?",
                ["m/s", "m/s²", "N·m", "kg·m/s"],
                1,
                "Acceleration is change in velocity per unit time: (m/s)/s = m/s².",
            ),
            (
                "According to Newton's First Law, an object at rest stays at rest unless acted upon by:",
                ["Balanced forces", "Zero friction", "An unbalanced external force", "Inertia"],
                2,
                "An unbalanced external force is required to change an object's state of motion.",
            ),
            (
                "A car accelerates uniformly from 0 to 20 m/s in 5 seconds. What is its acceleration?",
                ["2 m/s²", "4 m/s²", "5 m/s²", "100 m/s²"],
                1,
                "a = (v - u) / t = (20 - 0) / 5 = 4 m/s².",
            ),
            (
                "Which quantity is a scalar (has magnitude only, no direction)?",
                ["Velocity", "Displacement", "Force", "Speed"],
                3,
                "Speed has magnitude only, whereas velocity, displacement, and force are vectors.",
            ),
        ],
    ),
    (
        "g1112_math_calculus",
        "Limits & Derivatives Foundations",
        "grade_11_to_12",
        "Grade 11–12",
        "Mathematics",
        "Chapter 5: Differential Calculus",
        "Mini test on standard limits, derivatives, and rates of change.",
        60,
        [
            (
                "What is the derivative of f(x) = 3x² + 5x - 7 with respect to x?",
                ["6x + 5", "3x + 5", "6x - 7", "x² + 5"],
                0,
                "Using the power rule: d/dx(3x²) = 6x, d/dx(5x) = 5, d/dx(-7) = 0.",
            ),
            (
                "What is the limit of (sin x) / x as x approaches 0 (with x in radians)?",
                ["0", "1", "Infinity", "Undefined"],
                1,
                "The standard trigonometric limit lim(x->0) sin(x)/x equals 1.",
            ),
            (
                "What is the derivative of e^(2x) with respect to x?",
                ["e^(2x)", "2e^x", "2e^(2x)", "2x·e^(2x-1)"],
                2,
                "By the chain rule, d/dx(e^(2x)) = 2·e^(2x).",
            ),
            (
                "At a local maximum of a smooth differentiable function f(x), f'(x) equals:",
                ["1", "-1", "0", "f''(x)"],
                2,
                "At a stationary point (local max or min) of a differentiable curve, the tangent slope f'(x) is 0.",
            ),
        ],
    ),
    (
        "post12_college_python",
        "Python Fundamentals & Problem Solving",
        "college",
        "College / Post-12",
        "Computer Science",
        "Module 1: Core Python",
        "Essential check on data structures, loops, functions, and complexity.",
        60,
        [
            (
                "Which Python data structure stores unique elements with O(1) average lookup?",
                ["list", "tuple", "set", "str"],
                2,
                "A set uses a hash table internally for unique elements and O(1) average membership checks.",
            ),
            (
                "What is the output of len({'a': 1, 'b': 2, 'a': 3})?",
                ["1", "2", "3", "TypeError"],
                1,
                "Dictionary keys are unique; 'a' is overwritten, leaving 2 keys: 'a' and 'b'.",
            ),
            (
                "Which keyword is used to handle exceptions in Python?",
                ["catch", "except", "error", "rescue"],
                1,
                "Python uses try / except blocks for exception handling.",
            ),
            (
                "What is the time complexity of binary search on a sorted list of n items?",
                ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
                1,
                "Binary search halves the search interval at each step, taking O(log n) time.",
            ),
        ],
    ),
    (
        "grad_aptitude_logic",
        "Analytical & Quantitative Aptitude",
        "graduate",
        "Graduates / Placement",
        "Aptitude & Logic",
        "Module 1: Reasoning",
        "Sharpen quantitative reasoning and logical deduction for interviews and exams.",
        60,
        [
            (
                "If a train travels 180 km in 3 hours, what is its average speed in m/s?",
                ["16.67 m/s", "20 m/s", "60 m/s", "15 m/s"],
                0,
                "60 km/h × (5/18) = 300/18 = 16.67 m/s.",
            ),
            (
                "Find the next number in the sequence: 2, 6, 12, 20, 30, ...",
                ["36", "40", "42", "44"],
                2,
                "Differences increase by 2 (+4, +6, +8, +10, +12), so 30 + 12 = 42.",
            ),
            (
                "A price increases by 20% and then decreases by 20%. The net change is:",
                ["0% (no change)", "4% decrease", "4% increase", "2% decrease"],
                1,
                "100 -> 120 -> 120 × 0.8 = 96, which is a 4% net decrease.",
            ),
            (
                "If all engineers are problem-solvers and some problem-solvers are writers, which MUST be true?",
                [
                    "All engineers are writers",
                    "Some writers are problem-solvers",
                    "No writers are engineers",
                    "All problem-solvers are engineers",
                ],
                1,
                "From 'some problem-solvers are writers', it directly follows that 'some writers are problem-solvers'.",
            ),
        ],
    ),
]


SEED_STUDY_MATERIALS = [
    (
        "kg5_place_value_notes",
        "Place Value & Mental Math Visual Guide",
        "notes",
        "kg_to_5",
        "Grade 1–5",
        "Mathematics",
        "Chapter 1: Number Sense",
        "English",
        "Step-by-step guide to ones, tens, and hundreds with quick mental addition tricks.",
        "1. Every digit has a place: Hundreds (100s), Tens (10s), and Ones (1s).\n2. Example: 472 = 400 + 70 + 2.\n3. Mental Addition Tip: Break numbers into tens and ones. For 18 + 14, add 10 + 10 = 20, then 8 + 4 = 12, total = 32.\n4. Practice Activity: Write down 5 three-digit numbers from around your home and expand each into hundreds, tens, and ones.",
        "Open-Access Foundation Curriculum",
    ),
    (
        "g68_matter_worksheet",
        "States of Matter & Separation Worksheet",
        "worksheet",
        "grade_6_to_8",
        "Grade 6–8",
        "Science",
        "Chapter 2: Matter Around Us",
        "English",
        "Printable practice questions covering evaporation, condensation, and filtration.",
        "Key Concepts:\n- Solids have fixed shape and volume because particles are tightly packed.\n- Liquids have fixed volume but flow to match their container.\n- Gases expand to fill the entire space available.\n\nPractice Questions:\n1. Why do clothes dry faster on a windy sunny day?\n2. Name the method used to separate tea leaves from brewed tea.\n3. Compare boiling and evaporation in two bullet points.",
        "Open Science Practice Resource",
    ),
    (
        "g910_newton_notes",
        "Laws of Motion — Quick Revision Notes",
        "revision",
        "grade_9_to_10",
        "Grade 9–10",
        "Physics",
        "Chapter 3: Force & Motion",
        "English",
        "Concise formulas, SI units, and exam-ready definitions for Newton's 3 laws.",
        "Key Equations:\n- Velocity: v = Δs / Δt (m/s)\n- Acceleration: a = (v - u) / t (m/s²)\n- Force: F = m × a (Newton, N)\n- Momentum: p = m × v (kg·m/s)\n\nNewton's Laws Summary:\n1st Law (Inertia): An object maintains rest or uniform motion unless an unbalanced external force acts on it.\n2nd Law: Rate of change of momentum is proportional to applied force (F = ma).\n3rd Law: Every action has an equal and opposite reaction acting on two different bodies.",
        "Standard Secondary Physics Guide",
    ),
    (
        "g910_sample_paper",
        "Grade 10 Mathematics Sample Question Paper",
        "sample_paper",
        "grade_9_to_10",
        "Grade 9–10",
        "Mathematics",
        "Full Syllabus Practice",
        "English",
        "Structured Section A–C sample paper covering algebra, geometry, and trigonometry.",
        "Section A (1 Mark Each):\n1. Find the discriminant of x² - 5x + 6 = 0.\n2. If sin θ = 1/2 for acute θ, find cos θ.\n\nSection B (2 Marks Each):\n3. Solve the pair of linear equations: 2x + y = 7 and x - y = 2.\n4. Find the 10th term of the AP: 3, 7, 11, 15, ...\n\nSection C (3 Marks Each):\n5. Prove that the lengths of tangents drawn from an external point to a circle are equal.",
        "Sample Exam Blueprint",
    ),
    (
        "g1112_calculus_textbook",
        "Differential Calculus — Core Textbook Chapter",
        "textbook",
        "grade_11_to_12",
        "Grade 11–12",
        "Mathematics",
        "Chapter 5: Differential Calculus",
        "English",
        "Standard derivative rules, chain rule, product rule, and solved examples.",
        "Core Derivative Rules:\n- Constant Rule: d/dx(c) = 0\n- Power Rule: d/dx(x^n) = n·x^(n-1)\n- Product Rule: (fg)' = f'g + fg'\n- Quotient Rule: (f/g)' = (f'g - fg') / g²\n- Chain Rule: d/dx[f(g(x))] = f'(g(x)) · g'(x)\n\nSolved Example:\nDifferentiate y = (3x² + 1)⁴.\nLet u = 3x² + 1, so du/dx = 6x.\ndy/dx = 4(3x² + 1)³ · 6x = 24x(3x² + 1)³.",
        "Senior Secondary Open Textbook",
    ),
    (
        "g1112_prev_year_chem",
        "Grade 12 Organic Chemistry — Important Previous Questions",
        "previous_paper",
        "grade_11_to_12",
        "Grade 11–12",
        "Chemistry",
        "Haloalkanes & Alcohols",
        "English",
        "Frequently asked board exam mechanisms, IUPAC naming, and conversions.",
        "High-Yield Board Questions:\n1. Distinguish between SN1 and SN2 mechanisms with stereochemistry.\n2. Why are alcohols more soluble in water than corresponding haloalkanes?\n3. Write the reaction for Williamson ether synthesis and state one limitation.\n4. Explain why phenol is more acidic than ethanol using resonance structures.",
        "Board Exam Archive Practice",
    ),
    (
        "post12_python_notes",
        "Python & Data Structures Starter Handbook",
        "reference",
        "completed_grade_12",
        "Post-12 / College",
        "Computer Science",
        "Module 1: Core Python",
        "English",
        "Clean reference covering Python lists, dicts, sets, functions, and Big-O basics.",
        "Core Built-in Collections:\n- List []: Ordered, mutable sequence. Append is O(1) amortized; lookup by value is O(n).\n- Tuple (): Ordered, immutable sequence.\n- Set {}: Unordered unique items with O(1) average membership test.\n- Dict {k: v}: Key-value hash map with O(1) average lookup.\n\nClean Function Pattern:\ndef count_words(text: str) -> dict[str, int]:\n    counts = {}\n    for word in text.lower().split():\n        counts[word] = counts.get(word, 0) + 1\n    return counts",
        "Open CS Reference Guide",
    ),
    (
        "college_dbms_important",
        "DBMS & SQL Important Interview & Exam Questions",
        "important_questions",
        "college",
        "College Year 1–4",
        "Computer Science",
        "Relational Databases",
        "English",
        "Normalization (1NF–BCNF), ACID properties, indexing, and join queries.",
        "Must-Know Concepts:\n1. ACID Properties: Atomicity, Consistency, Isolation, Durability.\n2. Normalization: 1NF (atomic values), 2NF (no partial dependency), 3NF (no transitive dependency), BCNF (every determinant is a candidate key).\n3. SQL Query Tip: Use INNER JOIN for matching rows across tables and LEFT JOIN when preserving all rows from the primary table.\n4. Indexing: B-Tree indexes speed up WHERE/JOIN lookups at the cost of extra write overhead.",
        "College Engineering Reference",
    ),
    (
        "grad_aptitude_revision",
        "Quantitative & Logical Reasoning Formula Sheet",
        "revision",
        "graduate",
        "Graduates",
        "Aptitude & Logic",
        "Module 1: Reasoning",
        "English",
        "Speed-distance-time, percentages, ratios, and logical deduction quick sheet.",
        "Quick Formulas:\n- Speed conversion: km/h × (5/18) = m/s\n- Successive % change of a% and b%: a + b + (ab)/100\n- Simple Interest: (P × R × T) / 100\n- Compound Interest Amount: P(1 + R/100)^T\n\nSyllogism Check:\nAlways draw quick Venn diagrams when testing 'All', 'Some', and 'No' statements to avoid converse fallacies.",
        "Placement Prep Guide",
    ),
    (
        "tamil_study_tips",
        "Effective Study Planning & Note-Taking (Tamil & English)",
        "notes",
        "grade_9_to_10",
        "Grade 9–10",
        "Study Skills",
        "Active Recall & Spaced Repetition",
        "Tamil",
        "Active recall, Pomodoro focus blocks, and bilingual summary techniques.",
        "முக்கிய கற்றல் முறைகள் (Key Study Methods):\n1. Active Recall: புத்தகத்தைப் பார்த்து படிப்பதை விட, படித்ததை நினைவு கூர்ந்து எழுதிப் பாருங்கள்.\n2. Pomodoro (25+5): 25 நிமிடம் முழு கவனத்துடன் படித்து, 5 நிமிடம் ஓய்வு எடுங்கள்.\n3. Spaced Repetition: 1வது நாள், 3வது நாள், 7வது நாள் என மீண்டும் திருப்புதல் செய்யுங்கள்.",
        "Bilingual Study Companion Guide",
    ),
]


def seed_phase4_content(conn: Any) -> None:
    """Insert default Phase 4 achievements, challenges, quizzes, and study materials idempotently."""
    phase4_achievements = [
        (
            "task_finisher",
            "Task Achiever",
            "Completed your first verified study task.",
            "CheckSquare",
            0,
            "tasks",
        ),
        (
            "quiz_pass",
            "Quiz Explorer",
            "Passed a chapter-wise mini test with 60% or higher.",
            "BookOpen",
            0,
            "quizzes",
        ),
        (
            "perfect_scorer",
            "Perfect Score",
            "Scored 100% on a chapter-wise test!",
            "Crown",
            0,
            "quizzes",
        ),
        (
            "challenge_winner",
            "Challenge Completer",
            "Completed a platform weekly challenge or creative activity.",
            "Zap",
            0,
            "challenges",
        ),
    ]

    for code, title, desc, icon, threshold, category in phase4_achievements:
        conn.execute(
            """
            INSERT OR IGNORE INTO achievements (
                code, title, description, icon, points_threshold, category
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (code, title, desc, icon, threshold, category),
        )

    for slug, title, description, points, challenge_type in SEED_CHALLENGES:
        conn.execute(
            """
            INSERT OR IGNORE INTO platform_challenges (
                slug, title, description, points, challenge_type
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (slug, title, description, points, challenge_type),
        )

    for (
        slug,
        title,
        education_level,
        class_label,
        subject,
        chapter,
        description,
        pass_pct,
        questions,
    ) in SEED_QUIZZES:
        conn.execute(
            """
            INSERT OR IGNORE INTO quizzes (
                slug, title, education_level, class_label, subject, chapter, description, pass_percentage
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (slug, title, education_level, class_label, subject, chapter, description, pass_pct),
        )
        quiz_row = conn.execute(
            "SELECT id FROM quizzes WHERE slug = ?", (slug,)
        ).fetchone()
        if quiz_row:
            existing_q = conn.execute(
                "SELECT COUNT(*) AS cnt FROM quiz_questions WHERE quiz_id = ?",
                (quiz_row["id"],),
            ).fetchone()
            if existing_q and existing_q["cnt"] == 0:
                import json

                for q_text, options, correct_idx, explanation in questions:
                    conn.execute(
                        """
                        INSERT INTO quiz_questions (
                            quiz_id, question_text, options_json, correct_option, explanation
                        )
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        (quiz_row["id"], q_text, json.dumps(options), correct_idx, explanation),
                    )

    for (
        slug,
        title,
        material_type,
        education_level,
        class_label,
        subject,
        chapter,
        language,
        summary,
        content_body,
        source_note,
    ) in SEED_STUDY_MATERIALS:
        conn.execute(
            """
            INSERT OR IGNORE INTO study_materials (
                slug, title, material_type, education_level, class_label,
                subject, chapter, language, summary, content_body, source_note
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                slug,
                title,
                material_type,
                education_level,
                class_label,
                subject,
                chapter,
                language,
                summary,
                content_body,
                source_note,
            ),
        )
