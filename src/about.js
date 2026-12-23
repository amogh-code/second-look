import { h } from './ui.js';
export const SOURCES = [
  ['The cognitive model', 'Baylor University open textbook', 'https://openbooks.library.baylor.edu/understandingpsychdisorders/chapter/the-cognitive-model/', 'The idea behind the first experiment: the same event, read differently, leads to different feelings and actions.'],
  ['Unhelpful thinking styles', 'Psychology Tools', 'https://www.psychologytools.com/articles/unhelpful-thinking-styles-cognitive-distortions-in-cbt%20/', 'The thinking traps in the second experiment.'],
  ['Self-help CBT techniques: facing your fears', 'NHS Every Mind Matters', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/facing-your-fears', 'Why avoiding brings relief now and keeps the worry later. The numbers in the sixth experiment are made up to show the idea.'],
  ['Self-help CBT techniques: thought record', 'NHS Every Mind Matters', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record', 'The seven-part structure this worksheet follows.'],
  ['Thought records in CBT: 10 things therapists need to know', 'Psychology Tools', 'https://www.psychologytools.com/articles/thought-records-in-cbt-10-things-therapists-need-to-know', 'Testing one “hot” thought at a time, rating belief, aiming for balanced and not positive, and what to do when little changes.'],
  ['Safety Planning Intervention', 'Stanley and Brown, 2012', 'https://www.rcpsych.ac.uk/docs/default-source/improving-care/nccmh/suicide-prevention/monthly-clinic/safety-planning-intervention_stanley_brown-2012.pdf', 'The order of the safety plan on the help screen.'],
  ['Does asking about suicide and related behaviours induce suicidal ideation?', 'Dazzi and others, 2014', 'https://www.cambridge.org/core/product/FCAEE9E5BC840D76CF10AEBECD921AC9', 'Why the worksheet asks directly instead of hinting.'],
  ['Help for suicidal thoughts', 'NHS', 'https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/behaviours/help-for-suicidal-thoughts/', 'The “next ten minutes” advice and the UK numbers.'],
  ['Symptoms of OCD', 'NHS', 'https://www.nhs.uk/mental-health/conditions/obsessive-compulsive-disorder-ocd/symptoms/', 'Why unwanted violent thoughts are handled separately.'],
];
export function about(link) {
  const S = (t, ...k) => h('section', { class: 'block' }, h('h2', {}, t), ...k);
  const P = (x) => h('p', {}, x);
  return h('div', { class: 'about' }, h('h1', { tabindex: -1 }, 'How it works'),
    h('p', { class: 'lede' }, 'Six experiments show how a painful thought works. A CBT thought record then takes you through one of your own. The same rule engine runs both. It asks, sorts and rephrases. You decide what is true.'),
    S('How the experiments work', P('You act first, and the explanation comes after. The words you see marked, the weights and the fair thoughts are worked out on the spot by the same rules that read your own thought, so what you learn in one place holds in the other.'), P('“Ten days with a worry” is a simple model with made-up numbers. It shows why avoiding keeps a belief in place. It doesn’t predict how fast yours would change.')),
    S('What the rules do', h('ol', { class: 'now' },
      h('li', {}, h('b', {}, 'Check on you.'), ' Everything you type is compared with a list of phrases about suicide, self-harm, abuse and danger. A match pauses the worksheet and asks you directly. Very strong or hopeless feelings do the same, whatever you wrote.'),
      h('li', {}, h('b', {}, 'Find a thought that can be tested.'), ' Grammar rules turn “What if I fail?” into “I will fail”, separate feelings from thoughts, and split several thoughts into one at a time.'),
      h('li', {}, h('b', {}, 'Read the wording.'), ' Twelve thinking traps each have their own word patterns. You see which words set one off, and you can say it doesn’t fit.'),
      h('li', {}, h('b', {}, 'Choose the next question.'), ' About fifty questions are scored against your thought, the traps you confirmed, the area of life and how balanced your evidence is. The best one is asked, with the reason shown.'),
      h('li', {}, h('b', {}, 'Weigh the evidence.'), ' Things that happened or were said start heavy. Feelings, guesses and predictions start light. You can change every weight.'),
      h('li', {}, h('b', {}, 'Build a fairer thought.'), ' It fills sentence frames with your own evidence and never adds facts. If your evidence supports the thought, it stops arguing and turns to what you can do.'))),
    S('What it can’t do', P('It matches wording and does not understand meaning. It will miss things, including signs of danger, and it will sometimes ask when nothing is wrong. That is why the help button never depends on the rules.'), P('The thinking rules work in English. The safety rules also know some Hindi, in both scripts, and a few phrases in other languages.'), P('It hasn’t been tested in a clinical study or reviewed by a clinician. If low mood or worry has lasted more than two weeks, or gets in the way of daily life, talk to a doctor or therapist. You can print a record and take it with you.')),
    S('When not to use it', P('Leave it for another time if you are in crisis, being hurt by someone, or in the first days after a trauma or a death. If you notice you are testing the same thought over and over, stop: that can become a form of checking.')),
    S('What it is based on', h('ul', { class: 'sources' }, SOURCES.map(([t, w, u, why]) => h('li', {}, link(t, u), h('span', {}, `, ${w}. ${why}`))))));
}
