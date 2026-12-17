# Kelly Pang Manicurist bank vs. Nail Exam Practice

> Two independent reviews were run. See **Second review** at the end: review 1 undercounted coverage. Best estimate: about 200–210 truly new questions (120 certain).

Compared all 566 Kelly Pang questions against the 2,210 approved questions in Nail Exam Practice (Official 100, Practice Banks A/B/C 348, Kelly Nail School 89, Milady Review 1,148, Exam Topics 525).

- **Same**: we already ask this and key the same answer (wording may differ).
- **Related**: we test the same fact from another angle. Looser; some are only the same subject.
- **Conflict**: same question, different keyed answer.
- **New**: not covered.

## Totals (review 1)

| Same | Related | Conflict | New |
|---|---|---|---|
| 134 | 160 | 1 | 271 |

## By section

| Section | Total | Same | Related | Conflict | New |
|---|---|---|---|---|---|
| Infection Control and Safety | 103 | 27 | 32 | 0 | 44 |
| Anatomy, Physiology and Nail Conditions | 138 | 52 | 30 | 1 | 55 |
| Nail Product Chemistry | 65 | 24 | 22 | 0 | 19 |
| Client Consultation and Pre-service Preparation | 25 | 1 | 5 | 0 | 19 |
| Tools and Equipment | 55 | 7 | 16 | 0 | 32 |
| Manicures, Pedicures and Massage | 79 | 14 | 28 | 0 | 37 |
| Artificial Nail Enhancements and Extensions | 87 | 8 | 26 | 0 | 53 |
| Post-service Procedures | 14 | 1 | 1 | 0 | 12 |

## Where the matches are

| Bank | Same | Related |
|---|---|---|
| Official | 7 | 9 |
| Practice A/B/C | 22 | 29 |
| Kelly Nail School | 13 | 17 |
| Milady Review | 30 | 31 |
| Exam Topics | 62 | 74 |

## Items to check

- **M26-124** (conflict): How long does a toenail usually take to replace itself completely? → About 12–18 months. Ours `milady-review-nails-04-025`: How long does it take for a toenail to be fully replaced? → 9 to 12 months. **Resolved 2026-12-16:** the user chose 12–18 months; Milady Review nails-04-025 now keys "12 to 18 months" (was "9 to 12 months", the book's answer), and Prov topic nic-2a-18's explanation says the same.
- **M26-275** (related): Is a nail-care solution with a pH of 5 acidic, neutral, or alkaline? → Acidic. Ours `milady-review-foundations-06-025`: If your client requests that you use a solution that is neutral to his skin, which of the following pHs should you be using? → A pH of 5.
- **M26-040** (related): Which documents or regulations govern chemical waste disposal? → Waste regulations, label, and SDS. Ours `milady-review-foundations-06-034`: _____ for the disposal of many of the chemicals used in salons or spas. → Most states and counties do not have regulations in place.

Per-question results: `overlap.json`.

## Second review

An independent reviewer (Opus 5.5, high effort) judged all 566 again without seeing review 1, and searched every existing question rather than only the shortlist.

| | Same | Related | Conflict | New |
|---|---|---|---|---|
| Review 1 | 134 | 160 | 1 | 271 |
| Review 2 | 213 | 222 | 5 | 126 |

Agreement on covered vs. new:

| | Review 2 covered | Review 2 new |
|---|---|---|
| Review 1 covered | 289 | 6 |
| Review 1 new | 151 | 120 |

- **Certain new:** 120 (both reviews).
- **Certain covered:** 289 (both reviews).
- **Disputed:** 157, almost all called new by review 1 and matched by review 2. A spot check found most of review 2's 22 "same" calls correct, but only about a third of a 25-question sample of its "related" calls were really the same fact.
- **Best estimate:** about 200–210 truly new; about 355–365 already covered in some form.

## Conflicts (answers that disagree)

| Kelly Pang | Ours | Notes |
|---|---|---|
| M26-124 toenail regrows in 12–18 months | milady-review-nails-04-025: 9–12 months | Found by both reviews. |
| M26-527 gel cure time: manufacturer's instructions | milady-review-nails-12-001: 1–2 minutes, marks "time specified by the manufacturer" wrong | kelly-069 agrees with Kelly Pang. |
| M26-383 e-file on callus: follow device instructions | practice-nail-test-q201, milady-review-nails-08-036: skin must be dry | |
| M26-233 lifts foot to shin: tibialis anterior | nic-2d-09: extensor digitorum longus; official-practice-010 marks tibialis anterior wrong | Both muscles do this; soft conflict. |
| M26-495 hybrid gel: sculpting, lamp-cured | nic-7c-05: gel polish that comes off with remover | Same name, different products. |

## Problems found in our own banks

- **milady-review-nails-02-039** asks for "the extensor muscles of the wrist" and keys **flexors**. Wrong; nic-2d-07 says extensors straighten the wrist.
- **milady-review-nails-04-018** marks "softens the cuticle" wrong; **kelly-008** keys "Soften dead skin". Inconsistent.
- **kelly-059** says blood-contaminated metal tools must be **sterilized**; **nic-1d-10** and official-practice-009 say clean then **disinfect**.

`overlap.json` holds both reviews per question (`verdict` = review 1, `review2` = review 2, `reviewsAgree`).

## By bank on the Nail Exam Practice page (review 3)

Each of the 566 questions was checked against every bank separately (Opus 5.5, high effort), so a question found in several banks counts in each one.

| Page row | Questions in bank | Same | Close version | Different answer | Found only here |
|---|---|---|---|---|---|
| Prov Exam Topics (Practice Test draws from these) | 525 | 147 | 186 | 2 | 62 |
| Official | 100 | 37 | 53 | 1 | 5 |
| Bank A | 156 | 59 | 62 | 1 | 13 |
| Bank B | 28 | 11 | 29 | 0 | 0 |
| Bank C | 164 | 26 | 37 | 0 | 0 |
| Kelly Nail School | 89 | 41 | 66 | 2 | 4 |
| Milady Review | 1,148 | 86 | 162 | 3 | 34 |

Across all banks: 229 are the same question somewhere, 183 only have a close version, 6 have a different answer, and **148 are in no bank**.

Bank C's questions are copies of Milady Review's "comprehensive" questions.

Extra conflict found: **kelly-041** says to put on gloves first when a client bleeds; Kelly Pang M26-030, nic-1b-18 and practice-nail-test-q071 say stop the service first.

Per-question, per-bank results: `overlap-by-bank.json`.
