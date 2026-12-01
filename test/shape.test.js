import test from 'node:test';
import assert from 'node:assert/strict';
import { recastShape, screenOnShape } from '../src/shape.js';
import { catalogue, SCREENS } from '../screens/index.js';

const CAT = catalogue();

/* The studio's "Filmed on" picker was an instruction to the model and nothing
 * else, so choosing "a laptop" and getting a phone video was an ordinary
 * outcome rather than a bug anybody could see. These cover the swap that now
 * happens to the shot list itself, after the model has written it. */

const PHONE_RECIPE = {
  video: 'x',
  shots: [
    { screen: 'home', duration: 2, actions: [{ at: 1, do: 'tap', target: 'create-invoice-cta' }] },
    { screen: 'create-bill', duration: 2, actions: [{ at: 1, do: 'tap', target: 'add-items' }] },
    { screen: 'create-invoice', duration: 3, actions: [{ at: 1.5, do: 'tap', target: 'generate-bill' }] },
    { screen: 'invoice-created', duration: 2, actions: [{ at: 1, do: 'tap', target: 'share' }] }
  ]
};

test('asking for a laptop puts the laptop screens in the shot list', () => {
  const { recipe } = recastShape(PHONE_RECIPE, 'laptop', CAT);
  const screens = recipe.shots.map(s => s.screen);
  assert.ok(screens.includes('mbb-desktop-create-invoice'));
  assert.ok(screens.includes('mbb-desktop-invoice'));
  assert.ok(!screens.some(s => ['create-bill', 'create-invoice', 'invoice-created'].includes(s)));
});

test('a screen with no laptop version is left as it is', () => {
  /* WhatsApp is somebody else's app and is only ever drawn as a phone. A clip
     that passes through it should keep it rather than fail or silently lose
     the beat.

     This test used to say that of Scan & Record, on the grounds that a laptop
     does that feature through Mira's panel rather than a screen of its own.
     That was wrong: the laptop app has the whole flow, and a clip that cut
     away to a phone to scan a bill was showing a different story from the one
     the script asked for. */
  /* It used to say this of WhatsApp, on the grounds that WhatsApp is somebody
     else's app and only ever a phone. That was wrong too, and expensively: a
     screen recording of the real thing shows the desktop app's share opening
     WhatsApp WEB in a browser tab on the same machine. Believing otherwise
     left a laptop clip with nowhere to finish, and the sharing beat - the
     point of the video - was dropped rather than drawn. */
  assert.equal(screenOnShape('wa-chat', 'laptop'), 'wa-web');
  assert.equal(screenOnShape('wa-web', 'phone'), 'wa-chat');

  /* The customer's own phone ringing is a phone and nothing else: there is no
     desk version of being telephoned. */
  assert.equal(screenOnShape('mcf-ai-ringing', 'laptop'), 'mcf-ai-ringing');
  const { recipe } = recastShape(
    { video: 'x', shots: [{ screen: 'mcf-ai-ringing', duration: 2, actions: [] }] },
    'laptop',
    CAT
  );
  assert.equal(recipe.shots[0].screen, 'mcf-ai-ringing');
});

test('Scan & Record is the whole flow on a laptop too', () => {
  /* Same beats as the phone, in the interface a desk gives you. The laptop has
     no camera worth pointing at a bill, so the phone's "open the camera" step
     becomes "send the photo over from your phone" - the same step of the same
     flow - and both land on the same page, which is why two shots in a row
     become one. */
  assert.equal(screenOnShape('scan-bills', 'laptop'), 'mbb-desktop-scan');
  assert.equal(screenOnShape('scan-camera', 'laptop'), 'mbb-desktop-scan');
  assert.equal(screenOnShape('scan-reading', 'laptop'), 'mbb-desktop-scan-reading');
  assert.equal(screenOnShape('scan-done', 'laptop'), 'mbb-desktop-scan-done');

  const { recipe, dropped } = recastShape({
    video: 'x',
    shots: [
      { screen: 'scan-bills', duration: 2, actions: [{ at: 0.5, do: 'tap', target: 'upload-pdf' }] },
      { screen: 'scan-camera', duration: 2, actions: [{ at: 0.5, do: 'tap', target: 'open-camera' }] },
      { screen: 'scan-reading', duration: 2, actions: [] },
      { screen: 'scan-done', duration: 2, actions: [] }
    ]
  }, 'laptop', CAT);

  assert.deepEqual(dropped, [], 'every step of the scan survives the recast');
  assert.deepEqual(
    recipe.shots.map(s => s.screen),
    ['mbb-desktop-scan', 'mbb-desktop-scan-reading', 'mbb-desktop-scan-done'],
    'the two ways in are one page on a laptop, so those shots join'
  );

  const taps = recipe.shots[0].actions.map(a => a.target);
  assert.deepEqual(taps, ['upload-file', 'add-from-phone'], 'both ways in survive, renamed');
});

test('the dashboard and the sales list have laptop versions of their own', () => {
  /* Both were missing, so a laptop clip could not start where a phone clip
     starts, nor show the day's takings at all. */
  assert.equal(screenOnShape('home', 'laptop'), 'mbb-desktop-dashboard');
  assert.equal(screenOnShape('sales-list', 'laptop'), 'mbb-desktop-sales-list');
  assert.equal(screenOnShape('mbb-desktop-dashboard', 'phone'), 'home');
  assert.equal(screenOnShape('mbb-desktop-sales-list', 'phone'), 'sales-list');
});

test('a tap follows its button to the other screen', () => {
  const { recipe } = recastShape(PHONE_RECIPE, 'laptop', CAT);
  const form = recipe.shots.find(s => s.screen === 'mbb-desktop-create-invoice');
  const targets = form.actions.map(a => a.target);
  /* "Add Items" and "Generate Bill" are "Add item" and "Save" on a laptop. */
  assert.ok(targets.includes('add-item'), targets.join(', '));
  assert.ok(targets.includes('save'), targets.join(', '));
  for (const shot of recipe.shots) {
    for (const action of shot.actions ?? []) {
      if (!action.target) continue;
      assert.ok(CAT[shot.screen].includes(action.target),
        `${shot.screen} has no "${action.target}"`);
    }
  }
});

test('two phone screens that are one laptop screen become one shot', () => {
  /* Cutting from a screen to itself reads as the video having stalled. */
  const { recipe } = recastShape(PHONE_RECIPE, 'laptop', CAT);
  const forms = recipe.shots.filter(s => s.screen === 'mbb-desktop-create-invoice');
  assert.equal(forms.length, 1);
  assert.equal(forms[0].duration, 5, 'the two durations are added up');
  /* The later shot's actions move along by the first shot's length, or they
     would all fire in the opening seconds. */
  assert.deepEqual(forms[0].actions.map(a => a.at), [1, 3.5]);
});

test('a tap with no equivalent is reported rather than quietly dropped', () => {
  const { recipe, dropped } = recastShape(
    { video: 'x', shots: [{ screen: 'parties', duration: 2, actions: [
      { at: 0.5, do: 'tap', target: 'party-row-0' },
      { at: 1.2, do: 'tap', target: 'send-reminder-0' }
    ] }] },
    'laptop',
    CAT
  );
  const targets = recipe.shots[0].actions.map(a => a.target);
  assert.deepEqual(targets, ['party-row-0'], 'the row survives');
  assert.ok(dropped.some(d => d.includes('send-reminder-0')), dropped.join('; '));
});

test('asking for a phone takes a laptop shot list back to phone screens', () => {
  const { recipe } = recastShape(
    { video: 'x', shots: [
      { screen: 'mbb-desktop-items', duration: 2, actions: [{ at: 1, do: 'tap', target: 'create-item' }] },
      { screen: 'mcf-desktop', duration: 2, actions: [{ at: 1, do: 'tap', target: 'setup-automation' }] }
    ] },
    'phone',
    CAT
  );
  assert.deepEqual(recipe.shots.map(s => s.screen), ['items', 'mcf-parties']);
  assert.equal(recipe.shots[0].actions[0].target, 'create-new-item');
  assert.equal(recipe.shots[1].actions[0].target, 'setup-automation');
});

test('letting the script decide changes nothing at all', () => {
  for (const shape of ['', undefined, 'tablet']) {
    const { recipe, dropped } = recastShape(PHONE_RECIPE, shape, CAT);
    assert.deepEqual(recipe, PHONE_RECIPE);
    assert.deepEqual(dropped, []);
  }
});

test('every screen a recast can produce is one the renderer can draw', () => {
  /* A typo in either table would name a screen that does not exist, and the
     recipe would only fail at render time, after the studio had accepted it. */
  for (const screen of Object.keys(CAT)) {
    for (const shape of ['laptop', 'phone']) {
      assert.ok(CAT[screenOnShape(screen, shape)], `${screen} -> ${shape}`);
    }
  }
});

test('a recast recipe still passes the renderer\'s own validator', async () => {
  const { parse } = await import('../src/recipe.js');
  const { dump } = await import('js-yaml');
  const { recipe } = recastShape(PHONE_RECIPE, 'laptop', CAT);
  const { errors } = parse(dump(recipe), CAT, {});
  assert.equal(errors, undefined, JSON.stringify(errors));
});

test('every phone screen a laptop can show has a laptop screen to show it on', () => {
  /* The rule for these laptop screens is that only the interface changes, so a
     feature the phone has should not vanish when a script says "on a laptop".
     The ones left out are left out on purpose: Scan & Record is Mira's panel
     on the bill form rather than a screen, and WhatsApp itself is not a
     myBillBook screen in either shape. */
  const PHONE_ONLY = [
    'scan-bills', 'scan-camera', 'scan-reading', 'scan-done',
    'wa-attach', 'wa-chat', 'create-bill',
    'mcf-party', 'mcf-new-automation',
    /* A call is a call: these three are a phone ringing in somebody's hand,
         not a page of an app, so there is nothing for a laptop to show. */
      'mcf-tally', 'mcf-ai-call', 'mcf-ai-ringing', 'mcf-ai-noanswer',
    'create-purchase', 'invoice-created', 'create-invoice'
  ];
  const missing = [];
  for (const name of Object.keys(CAT)) {
    const screen = SCREENS[name];
    if (screen.device === 'desktop') continue;
    if (PHONE_ONLY.includes(name)) continue;
    if (screenOnShape(name, 'laptop') === name) missing.push(name);
  }
  assert.deepEqual(missing, [], 'these phone screens have no laptop version: ' + missing.join(', '));
});

test('Tally stays a desktop window whichever shape the reel is', () => {
  /* A phone reel that needs Tally cuts away to the computer - which is what
     actually happens, because Tally is not on the phone. So recasting must
     leave it alone in BOTH directions rather than hunting for a phone
     counterpart that cannot exist. */
  assert.equal(screenOnShape('tally-receivables', 'phone'), 'tally-receivables');
  assert.equal(screenOnShape('tally-receivables', 'laptop'), 'tally-receivables');
});

test('the myCashFlo process exists in both shapes', () => {
  /* A collections clip is a process, not a screen: what is stuck, who is
     worst, the automation set up, and the thing still running afterwards. The
     laptop had only the parties table, so a laptop clip had to start half way
     through its own story and stop before anything had been set up. */
  assert.equal(screenOnShape('mcf-dashboard', 'laptop'), 'mcf-desktop-dashboard');
  assert.equal(screenOnShape('mcf-parties', 'laptop'), 'mcf-desktop');
  assert.equal(screenOnShape('mcf-automations', 'laptop'), 'mcf-desktop-automations');

  /* and back the other way, so a laptop script recast to a phone lands on the
     page that matches rather than on the parties table every time */
  assert.equal(screenOnShape('mcf-desktop-dashboard', 'phone'), 'mcf-dashboard');
  assert.equal(screenOnShape('mcf-desktop-automations', 'phone'), 'mcf-automations');
});

test('adding a party, and theming a bill, work in both shapes', () => {
  /* Both were buttons with nothing behind them: "Create Party" on the parties
     screen in either shape, and the theme strip on the laptop's invoice. A
     clip could show the tap and then had nowhere to cut to. */
  assert.equal(screenOnShape('create-party', 'laptop'), 'mbb-desktop-create-party');
  assert.equal(screenOnShape('theme-store', 'laptop'), 'mbb-desktop-theme-store');
  assert.equal(screenOnShape('mbb-desktop-create-party', 'phone'), 'create-party');
  assert.equal(screenOnShape('mbb-desktop-theme-store', 'phone'), 'theme-store');
});

/* Sharing a bill is the one flow where the two shapes are genuinely different
 * products, not the same page at two widths. The phone opens a share sheet,
 * picks a contact, composes a caption and sends. The laptop opens a menu on
 * the invoice itself and picks WhatsApp, and that is the whole of it.
 *
 * Recast without knowing that, a laptop clip cut from the share menu to a
 * PHONE's attach sheet - which tells the viewer the owner gave up on the
 * computer and finished the job on his handset, in a video whose point is
 * that he did not have to. */
test('a laptop share is the laptop share, not the phone one', () => {
  const phone = {
    video: 't',
    shots: [
      { screen: 'invoice-created', duration: 3.2, actions: [{ at: 2.2, do: 'tap', target: 'share' }] },
      { screen: 'share-sheet', duration: 3.0, actions: [
        { at: 1.0, do: 'tap', target: 'contact-0' }, { at: 2.2, do: 'tap', target: 'send' }] },
      { screen: 'wa-attach', duration: 3.2, actions: [{ at: 2.6, do: 'tap', target: 'send' }] },
      { screen: 'wa-chat', duration: 2.6, actions: [] }
    ]
  };

  const { recipe, dropped } = recastShape(phone, 'laptop', CAT);
  const screens = recipe.shots.map(s => s.screen);

  assert.deepEqual(screens, ['mbb-desktop-invoice', 'wa-web'],
    'the laptop shares on the invoice, then hands over to WhatsApp Web');

  /* Both halves of the menu land in the one shot, in order: the menu has to be
     open before the option in it can be chosen. */
  const taps = recipe.shots[0].actions.filter(a => a.do === 'tap').map(a => a.target);
  assert.deepEqual(taps, ['share', 'share-whatsapp']);
  const [open, pick] = recipe.shots[0].actions.filter(a => a.do === 'tap');
  assert.ok(pick.at > open.at, 'the option is chosen after the menu is opened');

  assert.ok(dropped.some(d => d.includes('wa-attach')),
    'the studio should say the attach sheet was left out, not drop it silently');

  /* The WhatsApp beat stays - it is the payoff - and on a laptop it is the
     browser tab, not a handset appearing in the middle of a desk recording. */
  assert.ok(screens.includes('wa-web'));
});

test('a phone share is left alone', () => {
  const phone = {
    video: 't',
    shots: [
      { screen: 'wa-attach', duration: 3.2, actions: [{ at: 2.6, do: 'tap', target: 'send' }] },
      { screen: 'wa-chat', duration: 2.6, actions: [] }
    ]
  };
  const { recipe, dropped } = recastShape(phone, 'phone', CAT);
  assert.deepEqual(recipe.shots.map(s => s.screen), ['wa-attach', 'wa-chat']);
  assert.deepEqual(dropped, []);
});

/* The fault as it actually reached a video: the model wrote the laptop
 * invoice, tapped Share on it, and then cut to the PHONE's share sheet,
 * because the sharing rule it was given is a phone sequence. On camera the
 * Share button was pressed and the picture became a phone - the laptop's own
 * menu, the thing the tap had just opened, was never seen.
 *
 * The shape picker did not catch it because the picker was never set: with no
 * shape asked for, nothing recasts anything and the clip renders as written.
 * So the repair runs on every path, not only when recasting. */
test('a laptop that reaches for the phone share sheet is put back', async () => {
  const { foldLaptopShare } = await import('../src/shape.js');

  const written = {
    video: 't',
    shots: [
      { screen: 'mbb-desktop-invoice', duration: 3.0, actions: [{ at: 1.6, do: 'tap', target: 'share' }] },
      { screen: 'share-sheet', duration: 3.0, actions: [
        { at: 1.0, do: 'tap', target: 'contact-0' },
        { at: 2.2, do: 'tap', target: 'send' }] },
      { screen: 'wa-chat', duration: 2.6, actions: [] }
    ]
  };

  const { recipe, folded } = foldLaptopShare(written);
  assert.deepEqual(recipe.shots.map(s => s.screen), ['mbb-desktop-invoice', 'wa-chat']);
  assert.deepEqual(folded, ['share-sheet']);

  const shot = recipe.shots[0];
  assert.equal(shot.duration, 6.0, 'the folded shot carries both durations');
  assert.deepEqual(shot.actions.map(a => a.target), ['share', 'share-whatsapp'],
    'the contact row becomes the menu row - same choice, different interface');
  /* Moved along by the first shot's length, so the menu is open before the
     option in it is chosen. */
  assert.equal(shot.actions[1].at, 4.0);
  /* "Send" has no laptop step and is left out rather than aimed at whatever
     happens to be nearby. */
  assert.ok(!shot.actions.some(a => a.target === 'send'));
});

test('a phone clip keeps its own share sheet', async () => {
  const { foldLaptopShare } = await import('../src/shape.js');
  const phone = {
    video: 't',
    shots: [
      { screen: 'invoice-created', duration: 3.0, actions: [{ at: 1.6, do: 'tap', target: 'share' }] },
      { screen: 'share-sheet', duration: 3.0, actions: [{ at: 1.0, do: 'tap', target: 'contact-0' }] }
    ]
  };
  const { recipe, folded } = foldLaptopShare(phone);
  assert.deepEqual(recipe.shots.map(s => s.screen), ['invoice-created', 'share-sheet']);
  assert.deepEqual(folded, []);
});

/* The fault that survived four rounds of fixing the renderer.
 *
 * "Tap Share, then tap WhatsApp" is naturally written as two shots of one
 * screen, and that is what the model writes. A shot's screen state starts
 * fresh, so the menu opened by the tap at the end of the first shot was shut
 * again by the start of the second: on camera the menu never opened, and the
 * ring aimed at WhatsApp landed on the bill behind where the menu should have
 * been. Every coordinate was right. Every test passed.
 *
 * joinRepeats already existed to join two shots of one screen, and it was
 * reachable only through recastShape - which returns early unless the studio
 * has been told a shape, and usually it has not. */
test('two shots of one screen become one, so a menu outlives the cut', async () => {
  const { parse } = await import('../src/recipe.js');
  const { scrollables } = await import('../screens/index.js');
  const { stateAt } = await import('../src/timeline.js');

  const text = [
    'video: t',
    'business:',
    '  name: SHREE KIRANA STORE',
    'party:',
    '  name: RAKESH KUMAR TRADERS',
    'items:',
    '  - { name: SUGAR 5KG, rate: 230, qty: 2 }',
    'shots:',
    '  - screen: mbb-desktop-invoice',
    '    duration: 3.0',
    '    actions:',
    '      - { at: 1.6, do: tap, target: share }',
    '  - screen: mbb-desktop-invoice',
    '    duration: 3.0',
    '    actions:',
    '      - { at: 1.0, do: tap, target: share-whatsapp }',
    ''
  ].join('\n');

  const { recipe, errors } = parse(text, CAT, { scrollable: scrollables() });
  assert.equal(errors, undefined, 'the recipe should be valid');

  assert.equal(recipe.shots.length, 1, 'one screen, one shot');
  assert.equal(recipe.shots[0].duration, 6.0);
  /* The second tap moved along by the first shot's length, so it still
     happens when it was written to happen. */
  assert.deepEqual(recipe.shots[0].actions.map(a => `${a.target}@${a.at}`),
    ['share@1.6', 'share-whatsapp@4']);

  /* What the camera sees: the menu is open when the WhatsApp ring lands on
     it, which is the whole beat. */
  const menuAt = t => SCREENS['mbb-desktop-invoice']
    .render(recipe, stateAt(recipe, t).screenState).includes('mb-sharemenu');

  assert.ok(!menuAt(1.0), 'shut before Share is pressed');
  assert.ok(menuAt(2.0), 'open once Share is pressed');
  assert.ok(menuAt(3.2), 'still open across what used to be a shot boundary');
  assert.ok(menuAt(4.2), 'still open while WhatsApp is being pressed');

  const ring = stateAt(recipe, 4.2).ripple;
  assert.ok(ring, 'the WhatsApp tap should be drawing a ring at 4.2s');
  const whatsapp = SCREENS['mbb-desktop-invoice'].targets['share-whatsapp'];
  assert.deepEqual({ x: ring.x, y: ring.y }, whatsapp, 'and it is on the WhatsApp row');
});

/* The fault the studio showed on screen: "shot 1, say 2: needs words to say,
 * got {"0":"—","1":" ","2":"a",...,"at":null}".
 *
 * A spoken line may be written as a plain string - that is the form the
 * briefing teaches and the form the model writes. Joining two shots of one
 * screen spread every line as if it were a mapping, so a string became an
 * object of its own letters and its "at" became NaN, which JSON prints as
 * null. The validator then refused the whole recipe, naming a line the author
 * had written perfectly well. Nothing was wrong with the script.
 *
 * A joined line is PLACED, not merely carried: once two shots are one, an
 * unplaced line would be spread across the combined length and drift away
 * from the screen it belongs to. */
test('plain spoken lines survive two shots of one screen being joined', async () => {
  const { joinRepeats } = await import('../src/shape.js');

  const joined = joinRepeats([
    { screen: 'mbb-desktop-godowns', duration: 4, say: ['Godown select karo', 'Stock saamne'] },
    { screen: 'mbb-desktop-godowns', duration: 3, say: [{ at: 1, text: 'Transfer Stock dabao' }] }
  ]);

  assert.equal(joined.length, 1, 'one screen, one shot');
  assert.equal(joined[0].duration, 7);

  const said = joined[0].say;
  assert.deepEqual(said.map(s => s.text),
    ['Godown select karo', 'Stock saamne', 'Transfer Stock dabao'],
    'every line still has its words');
  assert.ok(said.every(s => Number.isFinite(s.at)),
    `every line still has a time, got ${JSON.stringify(said)}`);

  /* In order, inside the joined shot, and the placed one moved along by the
     first shot's length so it still lands where it was written to. */
  assert.deepEqual(said.map(s => s.at), [0.4, 2.2, 5]);
});

test('a joined shot says nothing the author did not write', async () => {
  const { joinRepeats } = await import('../src/shape.js');

  const joined = joinRepeats([
    { screen: 'home', duration: 2 },
    { screen: 'home', duration: 2, say: ['Yahan tap karo'] }
  ]);

  assert.deepEqual(joined[0].say.map(s => s.text), ['Yahan tap karo']);
  assert.equal(joined[0].say[0].at, 2.4, "the lone line keeps the second shot's lead-in");
});
