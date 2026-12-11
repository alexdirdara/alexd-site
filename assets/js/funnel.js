/* Quiz funnel for /quiz
   Ten screens: seven agree/disagree statements with three scenarios mixed in.
   Scoring stays hidden from the visitor:
     statements: Strongly disagree 1 ... Strongly agree 5   (7 to 35)
     scenario 1 (car): A 3, B 0
     scenario 2 (client praise): A 3, B 0
     scenario 3 (low-value task): A 2, B 3
   20 or more shows the main results page (The Nitrous Loop), 19 or less Steady Progress. */
(function () {
  'use strict';

  var PASS_MARK = 20;
  var MAX_SCORE = 44;
  var CALENDLY = 'https://calendly.com/dirdara/gapmap';
  var CAL_STYLE = 'hide_gdpr_banner=1&background_color=fbf8f2&text_color=1e2620&primary_color=2f4a3a';
  // Form messages are sent through FormSubmit (formsubmit.co). The first message triggers an activation email.
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/hello@alexdirdara.com';
  var CONTACT_EMAIL = 'hello@alexdirdara.com';

  var LIKERT = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

  var ITEMS = [
    { type: 'likert', text: 'I have a lot of things I’m excited for in the future, and my business is how I plan to make them happen.' },
    { type: 'likert', text: 'I want to do far more with my life than most of the people around me.' },
    { type: 'scenario', n: 1,
      lead: 'You’re planning to buy a car. It’s not urgent, just time for an upgrade.',
      ask: 'Are you more likely to:',
      opts: [
        ['Spend a few months researching every trim, review, and deal until you find the exact one that speaks to you.', 3],
        ['Focus on driving it as soon as possible and pick a solid option after a weekend of research.', 0]
      ] },
    { type: 'likert', text: 'It’s important to me that I actually feel inspired by the work I’m doing.' },
    { type: 'likert', text: 'When I can clearly see how today’s tasks connect to the future I want, I tear through my to-do list.' },
    { type: 'scenario', n: 2,
      lead: 'You get a glowing note from a client.',
      ask: 'Which compliment is it more likely to be?',
      opts: [
        ['“You recognized opportunities and angles nobody else noticed.”', 3],
        ['“You cut straight through the noise and got it shipped faster than anyone thought possible.”', 0]
      ] },
    { type: 'likert', text: 'Solving a complex problem nobody else could crack gives me more energy than anything else on my list.' },
    { type: 'likert', text: 'I do my best work when I have the freedom to figure things out my own way.' },
    { type: 'scenario', n: 3,
      lead: 'You’re staring at a task on your list that doesn’t feel worth doing.',
      ask: 'How does it actually get done?',
      opts: [
        ['My discipline takes over, even if I have to grit my teeth through it, it’ll get done as soon as possible.', 2],
        ['I set it aside until there’s a clear reason to do it. I’m far more efficient when the work actually matters.', 3]
      ] },
    { type: 'likert', text: 'My biggest wins have come from pushing through long after most people would have stopped.' }
  ];

  var stage = document.getElementById('stage');
  var bar = document.querySelector('.q2-progress');
  var barFill = bar ? bar.querySelector('span') : null;
  var state = { i: 0, answers: [] };
  var advanceTimer = null;

  document.documentElement.classList.remove('no-js');

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function setProgress(n) {
    if (!bar) return;
    bar.setAttribute('aria-valuenow', n);
    barFill.style.width = (n / ITEMS.length * 100) + '%';
  }

  function score() {
    var total = 0;
    ITEMS.forEach(function (item, i) {
      var a = state.answers[i];
      if (a == null) return;
      total += item.type === 'likert' ? a + 1 : item.opts[a][1];
    });
    return total;
  }

  function focusTitle() {
    var t = stage.querySelector('[data-focus]');
    if (t) t.focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------- Questions */
  function renderQuestion() {
    var i = state.i, item = ITEMS[i], picked = state.answers[i];
    document.body.classList.remove('report-mode', 'report-full');
    setProgress(i);
    var eyebrow = item.type === 'scenario' ? 'Scenario ' + item.n + ' of 3' : 'How much do you agree?';
    var html = '<div class="screen">' +
      '<div class="q-eyebrow"><span class="phase">' + eyebrow + '</span><span class="count">' + (i + 1) + ' / ' + ITEMS.length + '</span></div>';

    if (item.type === 'likert') {
      html += '<h1 class="q-title" tabindex="-1" data-focus>“' + esc(item.text) + '”</h1>' +
        '<div class="likert" role="group" aria-label="How much do you agree?">' +
        LIKERT.map(function (label, k) {
          return '<button type="button" class="opt" data-pick="' + k + '" aria-pressed="' + (picked === k) + '">' +
            '<span class="key" aria-hidden="true">' + (k + 1) + '</span>' + label + '</button>';
        }).join('') + '</div>';
    } else {
      html += '<h1 class="q-title" tabindex="-1" data-focus>' + esc(item.lead) + '</h1>' +
        '<p class="scenario-lead">' + esc(item.ask) + '</p>' +
        '<div class="options">' +
        item.opts.map(function (o, k) {
          return '<button type="button" class="opt" data-pick="' + k + '" aria-pressed="' + (picked === k) + '">' +
            '<span class="key" aria-hidden="true">' + 'AB'[k] + '</span><span>' + esc(o[0]) + '</span></button>';
        }).join('') + '</div>';
    }

    html += '<div class="q-actions">' +
      (i > 0 ? '<button type="button" class="back-btn" data-back>&larr; Back</button>' : '<span></span>') +
      '</div></div>';
    stage.innerHTML = html;
    window.scrollTo(0, 0);
    focusTitle();
  }

  function pick(k) {
    clearTimeout(advanceTimer);
    state.answers[state.i] = k;
    stage.querySelectorAll('[data-pick]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-pick')) === k));
    });
    setProgress(state.i + 1);
    // A short pause so the choice registers before the next screen
    advanceTimer = setTimeout(function () {
      if (state.i < ITEMS.length - 1) { state.i++; renderQuestion(); }
      else renderResult();
    }, 320);
  }

  /* --------------------------------------------------------------- Results */
  var LOGOS = [
    ['microsoft.svg', 'Microsoft', 'height:30px'],
    ['amazon.svg', 'Amazon', 'height:30px;margin-top:8px'],
    ['kpmg.svg', 'KPMG', 'height:32px'],
    ['morganstanley.svg', 'Morgan Stanley', 'height:24px'],
    ['grandio.png', 'Groupe Grandio', 'height:50px'],
    ['ups.svg', 'UPS', 'height:46px'],
    ['ycombinator.svg', 'Y Combinator', 'height:38px']
  ];

  function logoList(hidden) {
    return '<ul class="marquee-list"' + (hidden ? ' aria-hidden="true"' : '') + '>' +
      LOGOS.map(function (l) {
        return '<li><img src="assets/img/logos/' + l[0] + '" alt="' + (hidden ? '' : l[1]) + '" style="' + l[2] + '"></li>';
      }).join('') + '</ul>';
  }

  function paras(list) {
    return list.map(function (p) { return '<p>' + p + '</p>'; }).join('');
  }

  /* ------------------------------------------------------- Result card + gauge
     A dial from 0 to 44: under 20 is green (Steady Progress), 20 and over is yellow
     (The Nitrous Loop). No red, so nothing reads as danger. */
  var G = { cx: 150, cy: 140, R: 100, r: 80, labelR: 127 };

  function gPoint(rad, v) {
    var a = (135 + 270 * v / MAX_SCORE) * Math.PI / 180;
    return (G.cx + rad * Math.cos(a)).toFixed(2) + ' ' + (G.cy + rad * Math.sin(a)).toFixed(2);
  }
  function gArc(rad, v0, v1) {
    var large = 270 * (v1 - v0) / MAX_SCORE > 180 ? 1 : 0;
    return 'M' + gPoint(rad, v0) + ' A' + rad + ' ' + rad + ' 0 ' + large + ' 1 ' + gPoint(rad, v1);
  }

  function gaugeSVG(s) {
    var g = Math.min(s, PASS_MARK);
    var labels = [0, 10, 20, 30, 40].map(function (v) {
      var xy = gPoint(G.labelR, v).split(' ');
      return '<text class="g-label" x="' + xy[0] + '" y="' + xy[1] + '">' + v + '</text>';
    }).join('');
    return '<svg class="gauge" viewBox="0 0 300 248" aria-hidden="true">' +
      '<path class="g-track" d="' + gArc(G.R, 0, MAX_SCORE) + '"/>' +
      '<path class="g-zone green" d="' + gArc(G.r, 0, PASS_MARK) + '"/>' +
      '<path class="g-zone yellow" d="' + gArc(G.r, PASS_MARK, MAX_SCORE) + '"/>' +
      '<path class="g-fill green" pathLength="1" d="' + gArc(G.R, 0, g) + '"/>' +
      (s > PASS_MARK ? '<path class="g-fill yellow" pathLength="1" d="' + gArc(G.R, PASS_MARK, s) + '"/>' : '') +
      '<g class="g-needle"><path d="M' + gPoint(G.R - 15, 0) + ' L' + gPoint(G.R + 15, 0) + '"/></g>' +
      labels +
      '<text class="g-num" x="150" y="140">0</text>' +
      '<text class="g-of" x="150" y="186">out of ' + MAX_SCORE + '</text>' +
    '</svg>';
  }

  function resultCard(s, pass) {
    var name = pass ? 'The Nitrous Loop' : 'Steady Progress';
    return '<section class="fun-result" aria-label="Your result">' +
      '<span class="fun-result-eyebrow">Your result</span>' +
      '<h1 class="fun-result-title" tabindex="-1" data-focus>' + name + '</h1>' +
      '<div class="gauge-wrap" role="img" aria-label="Your score is ' + s + ' out of ' + MAX_SCORE + '. Under ' + PASS_MARK + ' is Steady Progress, ' + PASS_MARK + ' and over is The Nitrous Loop.">' +
        gaugeSVG(s) +
      '</div>' +
    '</section>';
  }

  // Sweep the dial up to the score: green first, then yellow, with the needle and number in step
  function animateGauge(root, s) {
    var svg = root.querySelector('.gauge');
    if (!svg) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var D = reduce ? 0 : 1500;
    var g = Math.min(s, PASS_MARK);
    var green = svg.querySelector('.g-fill.green'), yellow = svg.querySelector('.g-fill.yellow');
    var needle = svg.querySelector('.g-needle'), num = svg.querySelector('.g-num');
    green.style.transition = 'stroke-dashoffset ' + (D * g / s) + 'ms linear';
    if (yellow) yellow.style.transition = 'stroke-dashoffset ' + (D * (s - g) / s) + 'ms linear ' + (D * g / s) + 'ms';
    needle.style.transition = 'transform ' + D + 'ms linear';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        green.style.strokeDashoffset = '0';
        if (yellow) yellow.style.strokeDashoffset = '0';
        needle.style.transform = 'rotate(' + (270 * s / MAX_SCORE) + 'deg)';
      });
    });
    if (!D) { num.textContent = s; return; }
    var t0 = null;
    (function tick(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / D);
      num.textContent = Math.round(s * k);
      if (k < 1) requestAnimationFrame(tick);
    })(performance.now());
  }

  /* --------------------------------------------- The Nitrous Loop vs steady progress
     Left: two timelines on the same three bands (forcing, progress, burnout), drawn
     in a 640 x 240 space; the curve goes through every point listed.
     Right: progress over the same stretch of time, both lines on one chart (400 x 260).
     The Nitrous Loop builds fast while forcing, slowly while falling off and not at all
     in burnout; steady progress builds a little every day. Nitrous gets ahead for a
     while, steady progress ends up ahead. */
  var CHART_W = 640, CHART_H = 240, PROG_W = 400, PROG_H = 260;

  function smoothPath(pts) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      var c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      var c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ' C' + c1[0].toFixed(1) + ' ' + c1[1].toFixed(1) + ' ' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1) + ' ' + p2[0] + ' ' + p2[1];
    }
    return d;
  }
  function linePath(pts) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ');
  }
  function at(x, y, w, h) {
    w = w || CHART_W; h = h || CHART_H;
    return 'left:' + (x / w * 100).toFixed(2) + '%;top:' + (y / h * 100).toFixed(2) + '%';
  }

  function loopChart(o) {
    return '<div class="tline ' + o.tone + '">' +
      '<div class="tline-head"><h3>' + o.title + '</h3><p>' + o.sub + '</p></div>' +
      '<div class="tline-body">' +
        '<div class="tline-axis" aria-hidden="true"><span>Forcing</span><span>Progress</span><span>Burnout</span></div>' +
        '<div class="tline-chart">' +
          '<div class="tline-bands" aria-hidden="true"><i></i><i></i><i></i></div>' +
          '<svg viewBox="0 0 ' + CHART_W + ' ' + CHART_H + '" preserveAspectRatio="none" aria-hidden="true">' +
            '<path d="' + smoothPath(o.pts) + '" vector-effect="non-scaling-stroke"/>' +
          '</svg>' +
          o.dots.map(function (p) { return '<span class="tline-dot" style="' + at(p[0], p[1]) + '"></span>'; }).join('') +
          o.notes.map(function (n) { return '<span class="tline-note ' + n[3] + '" style="' + at(n[0], n[1]) + '">' + n[2] + '</span>'; }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Progress over time. Points are [x, y] in the 400 x 260 space (y grows downward).
  // Nitrous: slow while falling off, a big jump during the push, flat in burnout, and it
  // finishes a little over half as high as steady progress.
  var PROG_NITROUS = [[0, 245], [82.5, 223], [125, 219], [175, 133], [187.5, 129], [280, 129], [342.5, 126], [368.8, 125], [400, 120]];
  // Steady: a gentle ebb and flow (small dips line up with the dips on its timeline), always heading up.
  var PROG_STEADY = [[0, 245], [45, 213], [85, 203], [125, 206], [165, 173], [200, 149], [240, 153], [280, 115], [315, 87], [350, 90], [380, 50], [400, 20]];

  function progressChart() {
    function pAt(x, y) { return at(x, y, PROG_W, PROG_H); }
    return '<div class="tprog">' +
      '<div class="tline-head"><h3>Progress over time</h3></div>' +
      '<div class="tprog-legend" aria-hidden="true"><span class="nitrous">The Nitrous Loop</span><span class="steady">The Alternative</span></div>' +
      '<div class="tprog-chart">' +
        '<span class="tprog-y" aria-hidden="true">Progress &uarr;</span>' +
        '<svg viewBox="0 0 ' + PROG_W + ' ' + PROG_H + '" preserveAspectRatio="none" aria-hidden="true">' +
          '<path class="nitrous" d="' + linePath(PROG_NITROUS) + '" vector-effect="non-scaling-stroke"/>' +
          '<path class="steady" d="' + smoothPath(PROG_STEADY) + '" vector-effect="non-scaling-stroke"/>' +
        '</svg>' +
        '<span class="tline-dot nitrous" style="' + pAt(400, 120) + '"></span>' +
        '<span class="tline-dot steady" style="' + pAt(400, 20) + '"></span>' +
      '</div>' +
      '<div class="tprog-x" aria-hidden="true">Time &rarr;</div>' +
    '</div>';
  }

  function loopsFigure() {
    return '<figure class="tlines" aria-label="Two timelines and a progress chart. The Nitrous Loop: drive falls off, gets forced back up with a big push, then crashes into burnout for days before climbing back. The Alternative: drive stays in the progress band and small dips come back quickly. Over time, the Nitrous Loop gets ahead during its push, makes no progress during burnout, and The Alternative ends up further ahead.">' +
      '<div class="tlines-left">' +
        loopChart({
          tone: 'nitrous', title: 'The Nitrous Loop', sub: 'Big vision &rarr; high friction &rarr; nitrous push &rarr; burnout',
          pts: [[0, 110], [45, 100], [90, 118], [132, 150], [155, 170], [185, 158], [212, 80], [240, 26], [268, 48], [300, 150], [332, 212], [372, 222], [412, 216], [448, 170], [478, 120], [515, 106], [548, 126], [580, 160], [608, 96], [630, 40], [640, 30]],
          dots: [[132, 150], [240, 26], [580, 160]],
          notes: [[132, 196, 'Fall-off point', 'c'], [226, 24, 'Nitrous push', 'l'], [392, 188, 'Burnout: days lost', 'c']]
        }) +
        loopChart({
          tone: 'steady', title: 'The Alternative', sub: 'Big vision &rarr; low friction &rarr; steady daily momentum',
          pts: [[0, 110], [40, 100], [80, 114], [120, 102], [160, 112], [195, 140], [228, 106], [268, 96], [308, 110], [348, 98], [388, 110], [425, 138], [458, 104], [498, 94], [538, 108], [578, 96], [618, 104], [640, 100]],
          dots: [[195, 140], [425, 138]],
          notes: [[195, 180, 'Fall-off point, quick return', 'c'], [330, 44, 'Steady daily momentum', 'c']]
        }) +
        '<div class="tprog-x" aria-hidden="true">Time &rarr;</div>' +
      '</div>' +
      progressChart() +
    '</figure>';
  }
  // Draw the lines once the figure scrolls into view
  function watchLoops(root) {
    var fig = root.querySelector('.tlines');
    if (!fig) return;
    if (!('IntersectionObserver' in window)) { fig.classList.add('drawn'); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { fig.classList.add('drawn'); io.disconnect(); }
      });
    }, { threshold: 0.35 });
    io.observe(fig);
  }

  /* ------------------------------------------------------------- Main result */
  var MAIN_COPY_1 = [
    'Based on your answers, let me try to guess what kind of person you are.',
    'You’re a 29-52 year old founder or executive, earning anywhere from $150K to $1M+.',
    '<strong>You’re ambitious, hold high standards, and observe things most people miss.</strong>',
    'When you’re solving a real problem, or when you can clearly see how today’s to-do list connects to the future you’re building, <strong>you’re a machine.</strong>',
    'The problem is the rest of the time, when things start to feel… off.',
    '<strong>Everything gets heavy.</strong> You feel guilty when you want to take a break.',
    'You’re viscerally aware of <strong>the money and impact you’re leaving on the table</strong> while waiting for the spark to re-ignite.',
    'Externally, those around you watch you succeed and deliver.',
    'Internally, <strong>you feel the friction and what it took to get there.</strong>'
  ];
  var INTRO_COPY = [
    'My name is Alex Dirdara. I’ve spent thousands of hours talking to founders and executives, and I kept coming across <strong>the exact same pattern.</strong>',
    'The same internal wiring that drives them to reach for higher standards <strong>uses those standards to make them feel behind</strong>, and the work to feel heavy.'
  ];
  var MAIN_COPY_2 = [
    'Grit, discipline, willpower: those are like <strong>running nitrous in a car.</strong> They boost them over a difficult period, but often run out by the next obstacle.',
    'Nearly every single one of my private clients started off with the belief that discipline is necessary and the ups and downs are simply part of what they’re building.',
    'Meanwhile, they were <strong>losing hours, days, or even weeks to burnout</strong> from forcing themselves through those heavy off-days.',
    'What I taught them was <strong>an alternative to discipline.</strong>'
  ];
  var MAIN_COPY_3 = [
    'One that made it possible to <strong>act daily and build momentum without force</strong>, where the off feeling was far less potent and they no longer needed to wrestle with it.',
    'Experience it for yourself when you scroll down and <strong>book a quick, free 30 minute call.</strong>',
    'I’ll walk you through something I’ve only ever given to private clients in the past: <strong>a roadmap for reaching the next stage of what you’re building</strong> faster and with minimal internal friction.',
    'Most people who learn this alternative to discipline <strong>immediately understand where that feeling of friction was coming from</strong> and exactly what to do about it.',
    'If you’re interested in ongoing support, we can talk about what that looks like at the end of the call, it’ll be your choice.',
    'Either way, you’ll walk away with a different perspective on discipline and <strong>something you’ll be excited to test for yourself</strong> the moment you hang up.'
  ];

  function chev() {
    return '<span class="chev" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg></span>';
  }

  function renderMain(s) {
    var calUrl = CALENDLY + '?' + CAL_STYLE + '&utm_source=quiz&utm_content=score-' + s;
    stage.innerHTML =
      '<div class="screen fun-report">' +
        '<div class="fun-col">' +
          resultCard(s, true) +
          paras(MAIN_COPY_1) +
          '<div class="fun-intro">' +
            '<img src="assets/img/alex-portrait.jpg" alt="Alex Dirdara" width="900" height="900">' +
            '<div>' + paras(INTRO_COPY) + '</div>' +
          '</div>' +
          paras(MAIN_COPY_2) +
          loopsFigure() +
          paras(MAIN_COPY_3) +
        '</div>' +
        '<div class="fun-logos">' +
          '<p class="logos-title">I’ve worked with people from</p>' +
          '<div class="marquee"><div class="marquee-track">' + logoList(false) + logoList(true) + '</div></div>' +
        '</div>' +
        '<section class="fun-book" id="book" aria-label="Book your free call">' +
          '<div class="cal-card"><div class="cal-embed" data-cal="' + esc(calUrl) + '"></div></div>' +
          '<p class="book-fallback">Calendar not loading? <a href="' + esc(calUrl) + '" target="_blank" rel="noopener">Open it in a new tab</a>.</p>' +
        '</section>' +
        '<div class="fun-col">' +
          '<details class="faq-item fun-alt">' +
            '<summary>No good times?' + chev() + '</summary>' +
            '<div class="faq-answer">' +
              '<p>Send me a note and I’ll get back to you to find a time that works.</p>' +
              '<form class="fun-form" novalidate>' +
                '<label>Name<input type="text" name="name" autocomplete="name" required></label>' +
                '<label>Email<input type="email" name="email" autocomplete="email" required></label>' +
                '<label>Message<textarea name="message" rows="4" required></textarea></label>' +
                '<input type="text" name="_honey" class="fun-honey" tabindex="-1" autocomplete="off" aria-hidden="true">' +
                '<button type="submit" class="btn btn-primary">Send <span class="arrow" aria-hidden="true">&rarr;</span></button>' +
                '<p class="fun-status" role="status"></p>' +
              '</form>' +
            '</div>' +
          '</details>' +
        '</div>' +
      '</div>';

    animateGauge(stage, s);
    watchLoops(stage);
    initCalendly(stage.querySelector('[data-cal]'), 0);
    wireForm(stage.querySelector('.fun-form'), s);
  }

  function renderFail(s) {
    stage.innerHTML =
      '<div class="screen fun-report">' +
        '<div class="fun-col">' +
          resultCard(s, false) +
          paras([
            'Based on your answers, it sounds like you’re <strong>consistently getting the work done without needing to force yourself</strong> or deal with much internal friction. Awesome!',
            'The people I work with typically have big goals and high standards, and when they see how today’s work connects to their vision, <strong>they’re a machine.</strong>',
            'The problem is the rest of the time, when things start to feel off and heavy.',
            'They end up relying on grit and discipline like <strong>running nitrous in a car</strong>, losing hours, days, or even weeks to burnout just trying to push through.',
            'After we work together, they have <strong>an alternative to discipline.</strong> They can act daily and build momentum without force, and that off feeling is far less potent.',
            'If I got it wrong and this is something you’d like to explore, you can still <a class="fun-link" href="' + CALENDLY + '?utm_source=quiz&amp;utm_content=score-' + s + '" target="_blank" rel="noopener">book a free 30 minute call here &rarr;</a>',
            'Otherwise, feel free to:'
          ]) +
          '<div class="fun-actions">' +
            '<a class="btn btn-outline" href="/">Check out my site</a>' +
            '<button type="button" class="btn btn-outline" data-share>Share this quiz</button>' +
          '</div>' +
          '<p class="fun-status" data-share-status role="status"></p>' +
        '</div>' +
      '</div>';
    animateGauge(stage, s);
  }

  function renderResult() {
    var s = score();
    var pass = s >= PASS_MARK;
    setProgress(ITEMS.length);
    document.body.classList.add('report-mode');
    document.body.classList.toggle('report-full', pass);
    if (pass) renderMain(s); else renderFail(s);
    window.scrollTo(0, 0);
    focusTitle();
  }

  /* Calendly's script loads async; the embed is added after page load, so start it by hand */
  function initCalendly(el, tries) {
    if (!el) return;
    if (window.Calendly && window.Calendly.initInlineWidget) {
      window.Calendly.initInlineWidget({ url: el.getAttribute('data-cal'), parentElement: el });
    } else if (tries < 40) {
      setTimeout(function () { initCalendly(el, tries + 1); }, 250);
    }
  }

  function wireForm(form, s) {
    if (!form) return;
    var status = form.querySelector('.fun-status');
    var btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements; // form.name would be the form's own name attribute, so read fields from .elements
      var data = {
        name: f['name'].value.trim(),
        email: f['email'].value.trim(),
        message: f['message'].value.trim()
      };
      if (!data.name || !data.email || !data.message || !f['email'].checkValidity()) {
        status.textContent = 'Please fill in your name, a valid email and a message.';
        status.className = 'fun-status err';
        return;
      }
      if (f['_honey'].value) { // a bot filled the hidden field
        status.textContent = 'Thanks, your message is on its way.';
        status.className = 'fun-status ok';
        return;
      }
      btn.disabled = true;
      status.textContent = 'Sending…';
      status.className = 'fun-status';
      fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          message: data.message,
          score: s + ' / ' + MAX_SCORE,
          _subject: 'quiz result',
          _replyto: data.email,
          _template: 'table',
          _captcha: 'false'
        })
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && String(res.success) === 'true') {
          form.reset();
          status.textContent = 'Thanks, your message is on its way. I’ll get back to you by email.';
          status.className = 'fun-status ok';
        } else { throw new Error('not sent'); }
      }).catch(function () {
        btn.disabled = false;
        status.innerHTML = 'Something went wrong sending that. You can email me directly at <a href="mailto:' + CONTACT_EMAIL + '?subject=quiz%20result">' + CONTACT_EMAIL + '</a>.';
        status.className = 'fun-status err';
      });
    });
  }

  function share(statusEl) {
    var url = location.origin + location.pathname;
    var payload = { title: 'A quiz for founders and executives', text: 'Ten quick questions about how you do your best work.', url: url };
    if (navigator.share) {
      navigator.share(payload).catch(function () {});
      return;
    }
    var done = function () { statusEl.textContent = 'Link copied: ' + url; statusEl.className = 'fun-status ok'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { statusEl.textContent = url; });
    } else {
      statusEl.textContent = url;
    }
  }

  /* ---------------------------------------------------------------- Events */
  stage.addEventListener('click', function (e) {
    var p = e.target.closest('[data-pick]');
    if (p) { pick(Number(p.getAttribute('data-pick'))); return; }
    if (e.target.closest('[data-back]')) {
      clearTimeout(advanceTimer);
      if (state.i > 0) { state.i--; renderQuestion(); }
      return;
    }
    if (e.target.closest('[data-share]')) share(stage.querySelector('[data-share-status]'));
  });

  // Number keys 1 to 5 answer a statement; A and B answer a scenario
  document.addEventListener('keydown', function (e) {
    if (document.body.classList.contains('report-mode') || e.metaKey || e.ctrlKey || e.altKey) return;
    var item = ITEMS[state.i];
    if (!item) return;
    var k = -1;
    if (item.type === 'likert' && /^[1-5]$/.test(e.key)) k = Number(e.key) - 1;
    if (item.type === 'scenario' && /^[abAB]$/.test(e.key)) k = e.key.toLowerCase() === 'a' ? 0 : 1;
    if (k >= 0) pick(k);
  });

  var restart = document.querySelector('[data-restart]');
  if (restart) restart.addEventListener('click', function () {
    clearTimeout(advanceTimer);
    state = { i: 0, answers: [] };
    renderQuestion();
  });

  // The header button scrolls down to the calendar on the results page
  var headBook = document.querySelector('.quiz-book');
  if (headBook) headBook.addEventListener('click', function (e) {
    var target = document.getElementById('book');
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  renderQuestion();
})();
