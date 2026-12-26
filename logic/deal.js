// DEALT DICE (Jake, Dec 25 2026), Orb Psalm only: four cards dealt face down, then turned over left to right. A card takes exactly the space of a die, so no window changes size. New Scolos keeps the slot machine.
// The player's pick is kept in this browser ("ns.dice": "" = dealt, "classic" = the slot machine).
export const DICE_KEY = "ns.dice";
export const dealtDice = (game, pick) => game === "orb" && pick !== "classic";
export const diceLabel = (pick) => `dice: ${pick === "classic" ? "classic" : "dealt"}`;
export const diceStep = (pick) => pick === "classic" ? "" : "classic";
// ms: between cards, a card sliding in, a card turning over; the first card turns at `first`, the rest every `step`. About a second in all
// (Jake, Dec 25: "it just needs to be faster"; it was 2.2). The panel and the pop-up use the same beat.
export const DEAL = { gap: 55, slide: 170, flip: 160, first: 400, step: 160 };
export const dealtDone = (n = 4) => DEAL.first + (n - 1) * DEAL.step + DEAL.flip; // the last card is up: show the total
export const dealtBy = (n = 4) => (n - 1) * DEAL.gap + DEAL.slide; // every card is on the table by then

// Put cards face down; turnCard shows one. els = the .die boxes that are already on the page.
export const dealCards = (els) => els.forEach((e, i) => { e.className = "die back deal"; e.textContent = ""; e.style.animationDelay = i * DEAL.gap + "ms"; });
export function turnCard(el, d, wait = setTimeout) {
  el.style.animationDelay = ""; el.className = "die back flip";
  wait(() => { el.className = `die flip2 ${d > 0 ? "p" : d < 0 ? "m" : ""}`; el.textContent = d > 0 ? "+" : d < 0 ? "\u2212" : ""; }, DEAL.flip / 2);
}
export const DEAL_CSS = `
  body.orb.dealt .die { position:relative; isolation:isolate; border-color:transparent !important; background:none !important; }
  body.orb.dealt .die::before { content:""; position:absolute; z-index:-1; inset:-2px calc(12% - 2px); box-sizing:border-box; border:2px solid currentColor; border-radius:3px; background:#101010; }
  body.orb.dealt .hl .die::before, body.orb.dealt .line .die::before { inset:-1.5px calc(12% - 1.5px); border-width:1.5px; }
  body.orb.dealt .die.p, body.orb.dealt .die.m { -webkit-text-fill-color:transparent; } /* the letter stays for copying; the shape below is what shows */
  body.orb.dealt .die.p::after, body.orb.dealt .die.m::after { content:""; position:absolute; inset:0; margin:auto; width:.62em; height:.62em; background:currentColor; }
  body.orb.dealt .die.p::after { clip-path:polygon(38% 0, 62% 0, 62% 38%, 100% 38%, 100% 62%, 62% 62%, 62% 100%, 38% 100%, 38% 62%, 0 62%, 0 38%, 38% 38%); }
  body.orb.dealt .die.m::after { clip-path:inset(38% 0); }
  body.orb.dealt .die.back::before { background:#3a0d14; border-color:#8a2230; }
  body.orb.dealt .die.back::after { content:""; width:28%; height:28%; background:#c9606c; transform:rotate(45deg); }
  body.orb.dealt .die.deal { animation:nsDeal ${DEAL.slide}ms cubic-bezier(.2,.8,.3,1) both; }
  body.orb.dealt .die.flip { animation:nsFlip ${DEAL.flip / 2}ms ease-in both; } body.orb.dealt .die.flip2 { animation:nsFlip2 ${DEAL.flip / 2}ms ease-out both; }
  @keyframes nsDeal { from { opacity:0; transform:translate(46px,-10px) rotate(14deg); } 30% { opacity:1; } to { transform:none; } }
  @keyframes nsFlip { to { transform:scaleX(0); } } @keyframes nsFlip2 { from { transform:scaleX(0); } to { transform:none; } }
  @media (prefers-reduced-motion: reduce) { body.orb.dealt .die { animation:none !important; } }`;
