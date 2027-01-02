// How tall a message card on the map is (Dec 31, Jake: "the window should expand to show all text"). Pure.
export const MSG_TOP = 74;
// h: the card now. need: how tall it must be for all its text. vh: the screen. top: where the card starts. Never smaller than it opened.
export const msgCardH = (h, need, vh, top = MSG_TOP) => Math.max(h, Math.min(Math.ceil(need), Math.max(h, Math.round(vh) - top - 24)));
// Where a private card goes: under the table's banner, unless the banner is so tall that the card would fall off the screen
export const msgBelow = (bannerH, vh, top = MSG_TOP) => bannerH ? Math.max(top, Math.min(top + bannerH + 8, Math.round(vh) - 240)) : top;
// A fading card stays long enough to read: about 18 letters a second, a minute at most (Jan 1). 0: it doesn't fade
export const msgReadMs = (fade, letters) => fade ? Math.max(fade, Math.min(60e3, 4000 + letters * 55)) : 0;
