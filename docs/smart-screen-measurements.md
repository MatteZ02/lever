# Smart Screen measurements

A checklist for measuring the Train-Tech Smart Screen at the layout. Lever cannot read the screen
back, so the screen profile (`src/model/smartScreen/profiles/train-tech-smart-screen.json`) only
knows what is measured here. Write each result on the **Result:** line (or next to it) and send
the file back. Where a step says "film", a phone video of the screen while the keys go out is
the easiest way to count characters afterwards.

Nothing here changes the screen's programming or clock address. The only address set is the
**control address** (M13), which the screen does not have yet. Slot **A** (the test message) is
overwritten; that is fine.

## Results so far

- **M1:** switching a function **on and switching it off both** step the menu (one change = one
  key press). Not yet checked for every key, for example opening the menu (F8 on 55).
- **M2:** the slot selection **starts at A**; **F5 goes forward**. Wrapping from J to A: not
  known.
- **M4:** the full character set, stepping with F4 from a new position; it **wraps** from the
  space back to A:

  `A–Z Ä Ö Ü ß 0–9 _ ╲ + ← ! | \ ^ ↓ & • ( ) # + , - . : ; < = > @ (space)`

  (`╲` is like a backslash, but more diagonal.) **+ is listed twice:** is one of them another
  symbol? **Result:**

- **M7:** the cursor reaches the bottom line by moving past the end of the top line.
- **DR5000:** it drops some commands, so a pre-computed key sequence cannot be trusted. Lever
  therefore never types by itself: the operator enters messages with the **screen remote**
  (named keys, one press each, screen in view).

**Still useful** for the screen remote and the address wizard, in order: M5 (lower case, ä ö ü),
M3 (where a new position starts), M7 (top-line widths with and without the clock), M14 (which
direction is A, and whether the same direction again shows it again), M13 (what an address entry
shows first, and where F6 leaves you), M12 (shortest power-off that leaves a menu), M2.6 (slot
wrapping), M6 (where F6 leaves the cursor), M16, M17. The rest is nice to know.

These can now be done with the **Screens** drawer (the screen remote) instead of the keypad,
once a screen is added to the project; the keypad still works for anything else.

## Before you start

1. Connect Lever to the DR5000 as usual. Turn on **Settings → Developer tools**, then open
   **Screen keypad** in the top bar.
2. **Track power on.** The screen is powered from the track.
3. Make sure **no loco on the layout uses address 55, 56 or 9902**, and nobody drives those
   addresses from Throttle, the Z21 app or a handset during the session.
4. In the keypad: **Loco address 55**, **Pause 400 ms**, **Key sends: Press (on, then off)**,
   unless a step says otherwise.
5. Leave **Protocol log** off unless asked (M16).

How the keypad works:

- Each click sends one key. Clicks made quickly are queued and sent one after another with the
  pause between commands, so "click F4 ten times" sends ten presses in a row at the set pace.
- **Press** sends _on_, then _off_ (two commands). **On** / **Off** send one command each.
- Under each key, "last sent" is what Lever sent last, not what the screen did.
- **Pause** / **Stop sending** stop the queue; STOP and track power off always stop it too.

**If the screen is stuck in a menu:** switch track power off, wait 10 s, switch it on. (M12
measures this.)

---

## M1 Does a key react to "on" only, or to every change?

This decides whether every key press needs _on + off_ (twice the time) or a single command.

1. Address 55, **Key sends: Off**, click **F8**. (Makes sure F8 is off. Watch the screen.)
   Did anything happen? **Result:**
2. **Key sends: On**, click **F8**. The menu should open. **Result:**
3. **Key sends: Off**, click **F8**. Did anything happen (menu closed, changed, nothing)?
   **Result:**
4. **Key sends: Press**, click **F8**. What happened? **Result:**
5. **Key sends: Toggle**, click **F8** twice, slowly. What happened each time? **Result:**

**Conclusion** (on only / every change): **Result:**

If you are now in a menu, leave it as described above (power off 10 s) before going on, and note
what the screen showed when power came back. **Result:**

## M2 The top menu

Back to **Key sends: Press** (use Press from here on, unless M1 showed that one command is enough).

1. Click **F8**. What does the screen show? **Result:**
2. Click **F4** (Edit message). What does it show? Which slot is selected first?
   **Result:**
3. Click **F5** three times. Which slot is selected after each? **Result:**
4. Click **F4** once. Does it go back one slot? **Result:**
5. Go forward to **J** with F5, then press **F5** once more. Does it wrap to A, stay on J, or
   something else? **Result:**
6. From **A**, press **F4**. Wrap to J, stay on A, or something else? **Result:**
7. Power off 10 s / on. Open the menu again (F8, F4). Does it start at **A** again, or at the slot
   used last? **Result:**

## M3 The message editor: first look

1. In Edit message, select **A** and click **F6** (open). What does the screen show, and where is
   the cursor? **Result:**
2. Click **F9** (erase). What happens: whole message cleared, top line only, a confirmation?
   Where is the cursor afterwards? **Result:**
3. Which character does the empty first position show (a space, a block, a letter)?
   **Result:**

## M4 The character set (stepping up)

The most important measurement. Film it.

1. On the empty first position, set **Pause 400**, and click **F4** (character up) **20 times**
   quickly. Note the 20 characters in order (from the film). **Result:**
2. Keep clicking F4 in batches of 20 until the character comes back to where it started, or stops
   changing. Write down **every character in order**, including spaces and symbols.
   **Result (full list):**
3. Did it **wrap** back to the first character, or stop at the last? **Result:**
4. Where in the list are **ä, ö, å, ü, ß, é** and other accented letters, if they exist at all?
   **Result:**

## M5 Stepping down, and case (F5)

1. Erase (F9). On the empty first position click **F3** (character down) once. What appears: the
   last character of the M4 list, nothing, or something else? **Result:**
2. Step to a lower-case letter (e.g. **a**) with F4, then click **F5**. What happens: the same
   letter in upper case, or a different set? **Result:**
3. After F5, click **F4** 20 times and note the characters. Is it the same order in upper case?
   Do **Ä, Ö, Å, Ü** exist? Does **ß** change? **Result:**
4. Click **F5** again. Back to lower case? Does F5 change only this character, or also the
   characters typed after it? **Result:**
5. On a digit or a symbol, click **F5**. What happens? **Result:**

## M6 Moving the cursor, duplicate and delete

1. Type one letter (e.g. **K**). Click **F1** (cursor right). Which character does the **new
   position** start with: the same as M3.3, the letter before it, or something else?
   **Result:**
2. Click **F2** (cursor left). Does the cursor go back onto K? **Result:** Try **F12** instead
   of F2: the same? **Result:**
3. With the cursor on K, click **F6** (insert duplicate). What is inserted, and where is the
   cursor afterwards (on the copy, after it, still on K)? **Result:**
4. Click **F7** (delete). Which character is removed, and where does the cursor go? **Result:**
5. Move the cursor right past the last character several times (F1). Does every F1 create a new
   position, or does it stop at the end? **Result:**

## M7 Top line width, and getting to the bottom line

1. Erase (F9). Without the clock: type a letter and then click **F6** repeatedly (duplicates are
   the fastest way to fill), counting the clicks, until the cursor moves to the **bottom line**.
   How many characters fit on the top line? **Result:**
2. Erase (F9). Type a short top line (two letters), then click **F1** repeatedly. Does the cursor
   reach the bottom line after the end of the top line (as you described)? After how many F1
   presses? **Result:**
3. Erase. Click **F0** (clock). Where does the clock appear? Does the cursor move? **Result:**
   Repeat the count from step 1 with the clock on: how many characters fit before the cursor moves
   to the bottom line? **Result:**
4. Click **F0** again: is the clock removed? Does **F10** do the same as F0? **Result:**

## M8 Bottom line length and scrolling

This takes a few minutes (about 140 presses).

1. On the bottom line, type a letter and click **F6** until the screen stops adding characters,
   counting the clicks (ten batches of 14 is easy to count). How many characters fit? The manual
   says 137. **Result:**
2. What happens at the limit: nothing, the last character replaced, a jump somewhere?
   **Result:**

## M9 Saving

1. Erase, type **TEST** on the top line and **12345** on the bottom line, then click **F8**
   (save). What does the screen show right after: the menu, the message, the normal display?
   **Result:**
2. Does the bottom line scroll when it is short (12345)? **Result:**
3. Power off 10 s / on. Is the message still in slot A? **Result:**

## M10 Erase behaviour (F9) on a saved message

1. Open slot A again (F8, F4, select A, F6). Is the cursor at the start of the top line?
   **Result:**
2. Click **F9**. Is everything erased, including the clock flag? **Result:**
3. Click **F8** (save) on the empty message. What does slot A show now? **Result:**

## M11 Message slots and the normal display

1. Program slot **B** with **B** on the top line (F8, F4, F5 to B, F6, F9, type B, F8).
   **Result:**
2. Without a control address, what does the screen show normally: A, the last saved, cycling?
   **Result:**

## M12 Leaving a menu by removing power

1. Open the editor on slot A, type a few characters, do **not** save. Switch track power off for
   **2 s**, then on. Is the editor gone? Were the characters saved? **Result:**
2. Repeat with **5 s** and **10 s**. **Result:**
3. Which is the shortest power-off that reliably leaves the menu without saving? **Result:**

## M13 Control address

1. Click **F8**, then **F5** (Edit controls). What does the screen show? **Result:**
2. Click **F4** (Loco). What does the screen show: an address entry, a mode setting? If an address
   entry, what does it **show first** (0000, 0003, the current address)? **Result:**
3. Enter **9902**: **F4** changes the digit (does it go up? wrap 9 → 0?), **F5** moves to the
   next digit, **F6** saves. Write down every key you pressed and what the screen showed.
   **Result:**
4. After F6: back in the menu, or the normal display? **Result:**
5. Open Edit controls → Loco again. Does the entry now show **9902** first? Leave it with power
   off 10 s (do not change it). **Result:**

## M14 Showing messages from the control address

Set the keypad's **Loco address to 9902**.

1. Click **Direction forward**. Which message shows? **Result:**
2. Click **Direction backwards**. Which message shows? **Result:**
3. Click **Direction backwards** again (no change of direction). Does anything happen?
   **Result:**
4. **Key sends: On**, click **F1**. Which message shows (C expected)? **Result:**
5. **Key sends: Off**, click **F1**. Does anything happen? **Result:**
6. **Key sends: On**, click **F2** (F1 is off now). D? **Result:** Then **On F1** while F2 is
   still on: C? **Result:**
7. **Key sends: Press**, click **F3**: E? **Result:** Click **F3** again with Press: does E show
   again (useful if another message was shown in between, e.g. after a direction change)?
   **Result:**

## M15 Clock address

Set the keypad's **Loco address to 56**. **Never send F5 four times after a time**: that makes
the screen keep the time at every power-up.

1. Set a time a minute or two ahead, e.g. **14:37**: click **F1 F4 F3 F7** (F0 = 0 … F9 = 9),
   with the Key sends mode found in M1. Does the clock show 14:37? When does it change: after the
   4th digit, or later? **Result:**
2. Try a time with a repeated digit, e.g. **11:22** (F1 F1 F2 F2). Correct? **Result:**
3. Send only **two** digits and wait a minute. What happens? Then send four digits again: does the
   screen take them as a new time? **Result:**
4. Does the clock keep running correctly for 10 minutes? **Result:**

## M16 The DR5000 and these addresses

1. While the keypad sends to 55 and 9902: does the DR5000 (or its handset, or the Z21 app) show
   these addresses as locos, or complain about them (loco slots full, etc.)? **Result:**
2. Turn **Protocol log** on, send one key to 9902, and look for an incoming line (`<<`) ending in
   `(locoInfo)` right after it. Did one come? **Result:**
3. Does anyone's Throttle or Z21 app show loco 9902 in its list afterwards? **Result:**

## M17 Shortest reliable pause on the DR5000

1. Open the message editor on a scratch slot (e.g. I) and erase it.
2. With **Pause 400**, click **F4** exactly **20 times** quickly. Did the character move 20 steps?
   (Compare with the M4 list.) **Result:**
3. Erase, and repeat with **300, 200, 150, 100** and, if that works, **75** ms. Note for each
   pause whether all 20 steps arrived. **Result:**
4. With the shortest pause that worked, repeat twice more while someone drives a train with
   Throttle. Still 20? **Result:**
5. Leave the menu with power off 10 s.

**Shortest reliable pause** (Lever will use a margin above it): **Result:**

---

## Anything else

Anything that behaved differently from the manual, or surprised you: **Result:**

---

## Layout test of the screen features

After (or together with) the measurements above. Use a copy of the club project. Note anything
unexpected on the **Result:** lines.

**T1 Add the screen.** **Screens → Add screen**, name it. Check that **Screen settings →
Addresses** shows 55 / 56 / not set, and that no loco in the loco list uses 9900–9902.
**Result:**

**T2 Address wizard, step 1 (control address).** **Address wizard…**: it proposes 9900 for the
control address. Press the listed keys (Open menu, Edit controls, Loco), enter 9 9 0 0 with
Change digit / Next digit / Save address. Note what the entry showed first and where Save left
you. **Show A on the new address**: does A show? Confirm. **Result:**

**T3 Step 2 (clock address, 9901).** Same, through Settings → Clock address. **Set the clock on
the new address**: is the time right? Confirm. **Result:**

**T4 Step 3 (programming address, 9902).** Same, through Settings → Programming address. **Open
the menu on the new address**: does the menu open? Confirm. Leave the menu with **Track power off
for 5 s, then on…** (it asks first). Does the screen come back without the menu? **Result:**

**T5 Messages.** Write A: top `RAIDE 1` with the clock, bottom `JUNA SAAPUU` (or your own text).
Check the preview and the text checks. **Screen remote…**, slot A: follow the steps, and compare
the hints (presses per character) with the screen. **Saved – mark as entered**. **Result:**

**T6 Message J.** In the remote, choose **J (empty)**: open it, erase, save. Mark as entered.
**Result:**

**T7 Showing.** Close the remote. **Show A**, **J – empty**, **Show A** again (does the same
direction twice work?), **Show C** (if C has a text). **Result:**

**T8 Clock.** Switch track power off and on: after a few seconds the clock is set (check the time
on the screen and "Clock last set at" in the settings). **Result:**

**T9 STOP while entering.** Open the remote, start entering, press **STOP** (Esc). Lever stops
sending at once. Power on, then use the power cycle to leave the menu. **Result:**

**T10 Marker and release rule.** In the station editor, place a **Platform screen** marker beside
the platform track and choose the screen. In the screen's settings, turn on **Show J (empty) when
a route past this screen ends**. In operating mode, **Show A**, set a route over that track,
release it: J shows. Try **Undo last route** too. Clicking the marker opens the screen's panel.
**Result:**

**T11 Own window.** **Open in new window** from the message panel; show a message from there.
Close Lever and start it again: does the window come back? **Result:**
