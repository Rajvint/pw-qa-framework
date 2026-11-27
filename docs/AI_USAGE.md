# AI usage

## Tools and what they were used for

- **Claude Code (Anthropic)**, an agent working in this repository. I used it to:
  - read the assignment and propose the folder layout and fixture design;
  - write throwaway Playwright scripts that explored the live sites (Sauce Demo `data-test`
    ids, error messages, cookie lifetime, `problem_user` behaviour, `performance_glitch_user`
    timings) and Restful-Booker status codes via `curl`;
  - draft the page objects, fixtures, specs, CI workflow and these docs;
  - run typecheck, ESLint, Prettier and the suite, and fix what failed.
- I reviewed every file, ran everything locally, and own every decision recorded in the README.

## Where the AI output was wrong or weak, and how it was caught

1. **The login helper never opened the login page.** The first version of the per-worker
   session cache created a page and filled in the username and password straight away, on
   `about:blank`. It typechecked and looked plausible. The first full run caught it: every
   test that used a logged-in role timed out in `beforeEach`, and the error pointed at the
   cache's `context.close()`. Fixed by adding `loginPage.goto()`.
2. **A green suite that proves nothing.** `test.fail()` passes for _any_ failure, including a
   wrong locator, so a passing problem_user file doesn't prove the bugs exist. I re-ran the
   same six assertions as `standard_user` without `test.fail()`. All six passed, which shows
   the locators work and each failure is the real bug.
3. **Smaller slips caught by tooling:** API calls inherited a 10 s action timeout that is too
   short for the sleeping Heroku dyno (caught by the first run); a regex in the ESLint config
   was escaped wrongly (caught by ESLint itself); and the CI blob reports would all have been
   named `report.zip` and overwritten each other when merged. I found that by reading
   Playwright's blob reporter source, then checked the fix with a simulated `CI=1` run and
   `merge-reports`.

## Where it saved real time, and how the result was verified

- **Finding `problem_user` defects.** A short exploratory script logged in as `problem_user`,
  clicked through and printed what happened. In a few minutes it found six defects (same
  broken image everywhere, Z-A sort ignored, three items can't be added, Backpack can't be
  removed, product links open the wrong item, last name writes into the first name field).
  Verified by the control run above: each assertion passes for `standard_user` and fails
  only for `problem_user`.
- **The junior PR review.** The AI listed the problems in the flaky spec quickly. I didn't take
  its explanation of why the spec "passes locally" on trust. I ran the original spec
  unchanged: the second test fails every time because of context isolation. TRIAGE.md is
  written from that observed behaviour.
- **Reliability.** `--repeat-each=5 --workers=4` across all projects: 175/175 passed.
