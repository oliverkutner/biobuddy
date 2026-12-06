# Biobuddy clarity redesign

## Intent
Make Biobuddy instantly understandable and replayable for its audience (tech/AI people, vibecoders,
X writers, hustlers, wellness and longevity fans): a short 3-act satirical run where every system has a
clear job, your choices visibly write the finale, and your body and scenario change how the world treats you.

## What already exists (kept)
- 6 scenarios, each with 3 acts, a rival, win goals and a day-45 deadline (`sim/stories.ts`).
- Stocks + crypto market with news shocks (`sim/markets.ts`, `sim/events.ts`).
- Connections with concrete perks at bond 70+: Maya freelance referral, Kyle side-flip cash, Mom
  interest-free emergency money (`sim/social.ts`). These are the "useful connections"; unchanged.
- Shop (delivery, gear, room upgrades), mirror/wardrobe, avatar builder (height, muscle, body fat).
- Daily Protocol, disguised/escalation cards, delayed reveals (previous pass).

## Problems and decisions (builder's calls, user said "just dive in")
1. **Time runs on its own** (live clock with pause/1x/2x) while actions also spend hours: two clocks,
   unclear what to do. **Decision:** turn-based days. The clock only moves when you act; each action's
   hours apply the same hourly needs drain the live tick used. Remove the speed control and the
   "+7 days" skip (it skips the very choices the story is made of). Show "hours left today".
2. **Choices don't reach the finale.** The ending title is computed from stats only.
   **Decision:** every dilemma choice, chat reply and card decision records a *path* point on three
   satirical axes: **Hustle vs Rest**, **Hype vs Skeptic**, **Leverage vs Cash**. The finale epilogue adds
   three lines that quote your dominant path ("You took Pay-in-4 four times…"), and the ending title is
   chosen from path + stats.
3. **Sex missing; body barely matters.** **Decision:** add sex (female / male / unspecified) to the
   avatar builder. It and height/body fat change ad *targeting* (the satire is the ad auction, not the
   player): heightmaxx insoles chase short players, flat-tummy tea and looksmaxx jaw kits are
   demographic-targeted, etc. Body type keeps its starting-stat differences.
4. **Real names.** Rename BitCoin, Solana-ish, Ozempik, the Bryan-47 stack, and "Twitter" mentions to
   fictional equivalents. Internal `pixel-btn-klarna` class becomes `pixel-btn-paylater`.

## Non-goals
- No rewrite of the 3D scene or a new UI framework; no new backend.
- No new currencies or meters (the goal is fewer things to track, not more).

## Anti-goals
- Satire that punches at a gender or body instead of at the advertisers targeting it.
- Any system that exists only as decoration.

## Approaches considered
- **Rebuild the game UI from scratch:** cleanest slate, but discards a polished, tested 3D/HUD layer and
  would take many sessions. Rejected.
- **Rework in place, phase by phase (chosen):** each phase tested, browser-checked on desktop, tablet and
  mobile, committed to PR #1.

## Left to the builder
Exact path thresholds, epilogue copy, and which cards get demographic targeting weights.
