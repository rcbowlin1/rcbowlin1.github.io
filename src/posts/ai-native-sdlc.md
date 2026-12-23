---
title: "Notes on the AI-Native SDLC Playbook"
date: 2026-12-23
category: Learning
track: Work
description: "My key takeaways from Claude Academy's AI-native SDLC playbook, and what I think it changes most for PMs."
---

I'm using this space to document what I learned from [The AI-native SDLC playbook](https://academy.claude.com/courses/ai-native-sdlc-playbook), a Claude Academy course. SDLC is the software development life cycle, the path software takes from idea to production. The PM section is my own take.

The premise is simple. AI sped up writing code, and the process around the code hasn't kept up. The course answers with twelve plays across six stages. The orange ones have no prerequisites, so you start with any of them.

<figure class="diagram"><img src="/img/ai-native-sdlc-plays.png" style="border-radius: 16px" alt="Claude Academy chart of the twelve plays in the AI-native SDLC. Six have no prerequisites: capture intent, CLAUDE.md, skills, feedback loop, hooks, and plan mode. They lead to subagents, evals, requirements and design, PR review, CI/CD, and finally closing the loop." /><figcaption>Source: <a href="https://academy.claude.com/courses/ai-native-sdlc-playbook">The AI-native SDLC playbook</a>, Claude Academy.</figcaption></figure>

Here are my key takeaways from the course:

- **Documents carry the work.** One file says what you want and why, the next says what to build, and the third says how. Each feeds the next.
- **Rules get written down once.** A skill tells the AI how your company does something. A hook enforces the rules that have to hold every time.
- **The AI checks its work, and evals check the AI.** Tests run during the task. Evals rerun real past tasks whenever you change the AI's instructions.
- **People keep the judgment calls.** AI reviews every change, and a person still approves it.
- **Production starts the next round.** When a metric leaves its normal range, the AI diagnoses it and writes up the next piece of work.

So what does this mean for PMs? Claude drafts the spec now, and the product owner reviews it. That moves the job from writing to deciding, and the hardest part of deciding is spotting what isn't there.

The course's own example shows why. An insurer wants customers to see their claim status online. The spec lists four statuses: received, in review, approved, and paid. There's no "denied." The plan tests the same four, so those tests would pass. Every step matches the one before it, and a customer with a denied claim still has to call.

That leaves PMs with three jobs that matter more than they used to:

1. **Write the intent.** Name the customer and the problem clearly enough that nobody has to guess.
2. **Turn your standards into skills.** A rule in your head doesn't shape a spec. A rule in a file shapes every one.
3. **Define "good."** Pick the evals and the metrics. An error rate won't notice the denied claim. Calls about claim status will.

I wrote before that the goal is to [get the human out of the loop](/posts/human-in-the-loop-design-smell/) wherever a mistake is cheap to undo. This course sharpened that for me. Building the wrong thing is the expensive mistake, so that's where the PM stays.
