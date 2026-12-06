# PixelFX initial feedback

Baseline 4c1e77cfd458461e537ce29afcae0165db093767. Actual MIT PixelFX 0.3.1 vendored, one short effect recolored. Trigger only after successful task creation, transition to Done or reflection save; no task migration or external network. Toggle stored separately from task backup. Reduced motion, no pointer interception, one canvas only. Acceptance: successful writes show feedback; storage failure, already Done, reload and disabled motion do not; 320/390px layout, keyboard, backups unchanged. CI includes renderer test; browser and real iPhone QA pending. HOLD production; revert PR to roll back.

## v2
Eight distinct upstream effects, shared with Max Learning. Note uses Achievement on Done, Collect burst for save, Mana burst for selected focus / doing, Exclamation for blocked, Healing bloom on saved reflection. Demo linked in appearance settings, no task data changed by demo. Check status transitions and write failures, keyboard, reduced motion, mobile and demo. New CI pending.
