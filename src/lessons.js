// What the six experiments say. The rules that mark them live in engine/lab.js,
// and test/lab.test.js checks every line here against those rules.
export const CALM = 'Nothing much';
export const FEELS = ['Anxious', 'Angry', 'Sad', 'Guilty', CALM];

export const MOMENTS = [
  { event: 'You wave at a friend across the street. They don’t wave back.', thoughts: [
    { t: 'They’re angry with me about something.', feel: 'Anxious', then: 'You replay the last week, looking for what you did.' },
    { t: 'They didn’t see me.', feel: CALM, then: 'You carry on, and text them later.' },
    { t: 'They should have the manners to wave back.', feel: 'Angry', then: 'You decide not to wave next time.' },
    { t: 'Nobody ever notices me.', feel: 'Sad', then: 'You go home and cancel your plans.' },
  ] },
  { event: 'Your manager writes: “Can we talk tomorrow?”', thoughts: [
    { t: 'I’m going to lose my job.', feel: 'Anxious', then: 'You barely sleep, and read the message eleven times.' },
    { t: 'It’s probably about the new project.', feel: CALM, then: 'You put it in the calendar.' },
    { t: 'She should say what it’s about.', feel: 'Angry', then: 'You reply with one word.' },
    { t: 'The client was unhappy and it’s my fault.', feel: 'Guilty', then: 'You write a long apology at midnight.' },
  ] },
  { event: 'A friend had a party yesterday. You find out from the photos.', thoughts: [
    { t: 'I told her I was busy this week.', feel: CALM, then: 'You ask how it was.' },
    { t: 'Nobody wants me around.', feel: 'Sad', then: 'You stop replying in the group chat.' },
    { t: 'They should have told me.', feel: 'Angry', then: 'You write a message, delete it, and write it again.' },
    { t: 'I never call her. This is my fault.', feel: 'Guilty', then: 'You message her to say sorry for going quiet.' },
  ] },
];

export const SPOT = [
  { t: 'My neighbour thinks I’m strange.', trap: 'mindread', not: ['fortune', 'should'] },
  { t: 'I won’t enjoy it anyway.', trap: 'fortune', not: ['compare', 'personal'] },
  { t: 'I forgot her birthday. I’m a terrible friend.', trap: 'label', not: ['fortune', 'compare'] },
  { t: 'This always happens to me.', trap: 'general', not: ['label', 'should'] },
  { t: 'I only passed because I got lucky.', trap: 'discount', not: ['catastrophe', 'mindread'] },
  { t: 'I should be able to do this without help.', trap: 'should', not: ['mindread', 'filter'] },
  { t: 'If it isn’t perfect, it’s pointless.', trap: 'absolute', not: ['mindread', 'personal'] },
  { t: 'The team lost because of me.', trap: 'personal', not: ['emotional', 'discount'] },
  { t: 'Nine people liked it, but all I can think about is that one comment.', trap: 'filter', not: ['should', 'fortune'] },
  { t: 'I feel stupid, so I must be stupid.', trap: 'emotional', not: ['fortune', 'compare'] },
  { t: 'If I miss this payment, I’ll lose everything.', trap: 'catastrophe', not: ['mindread', 'discount'] },
  { t: 'Everyone else my age has it figured out.', trap: 'compare', not: ['personal', 'emotional'] },
];

export const DEFUSE = [
  { t: 'I always mess everything up.', keep: 'getting things wrong', about: /\b(mess|messed|messing|mistakes?|wrong|error|errors|broke|spilled|spilt|burnt|forgot|missed)\b/, one: 'I made two mistakes this week.' },
  { t: 'My friends don’t really like me.', keep: 'your friends', about: /\bfriends?\b/, one: 'My friends haven’t called since Sunday.' },
  { t: 'I’m such an idiot for forgetting her birthday.', keep: 'the birthday', about: /\bbirthday\b/, one: 'I forgot her birthday and I want to make it up to her.' },
  { t: 'I should be further ahead by now.', keep: 'how far you’ve come', about: /\b(ahead|further|far|progress|degree|career|finish|finished|plan|planned|hoped|wanted|behind)\b/, one: 'I had hoped to finish my degree this year, and I have two courses left.' },
  { t: 'I’ll fail the interview and end up with nothing.', keep: 'the interview', about: /\binterview\b/, one: 'The interview is on Friday and it matters to me.' },
];
export const TRY = ['What if they all laugh at me?', 'My sister never listens to anyone.', 'I got a B in maths.', 'I feel like a fraud at work.', 'He didn’t reply, so he must hate me.'];

export const BINS = [
  { id: 'fact', name: 'It happened, or was said', kinds: ['observed', 'reported'] },
  { id: 'feeling', name: 'It’s a feeling', kinds: ['feeling'] },
  { id: 'guess', name: 'It’s a guess', kinds: ['guess', 'prediction'] },
];
export const SORT = {
  thought: 'My neighbour dislikes me.',
  cards: [
    { t: 'She thinks I’m too loud.', side: 'for', bin: 'guess' },
    { t: 'She said good morning on Tuesday.', side: 'against', bin: 'fact' },
    { t: 'I just feel it when we pass on the stairs.', side: 'for', bin: 'feeling' },
    { t: 'She asked me to turn the music down in March.', side: 'for', bin: 'fact' },
    { t: 'She’ll complain to the landlord.', side: 'for', bin: 'guess' },
    { t: 'She took in my parcel last week.', side: 'against', bin: 'fact' },
    { t: 'It feels awkward in the lift.', side: 'for', bin: 'feeling' },
    { t: 'She probably hates my dog.', side: 'for', bin: 'guess' },
    { t: 'She waved at my son yesterday.', side: 'against', bin: 'fact' },
  ],
};

export const CASES = [
  { id: 'meera', who: 'Meera', thought: 'My manager thinks I’m useless.', ev: [
    ['for', 'She looked at her phone while I was speaking'], ['for', 'I just feel it in every meeting'],
    ['against', 'She asked me to lead the client call'], ['against', 'She said my last report was clear']],
    try: 'Switch off everything her manager said or asked for. What is left holding the thought up?' },
  { id: 'dev', who: 'Dev', thought: 'I’m failing chemistry.', ev: [
    ['for', 'I got 38 and 41 on the last two tests'], ['for', 'My teacher emailed me about my marks'],
    ['against', 'I passed the lab module']],
    try: 'Try to argue Dev out of it. Which evidence would you have to ignore?' },
  { id: 'ana', who: 'Ana', thought: 'He’s going to leave me.', ev: [
    ['for', 'We argued twice this week'], ['for', 'He went to bed early on Sunday'],
    ['against', 'He booked our train tickets for June'], ['against', 'He told me he’s tired from work']],
    try: 'It sits in the middle. Which single fact tips it, and does that settle anything?' },
];

export const WORRY = {
  thought: 'If I speak up, they’ll laugh at me.',
  avoid: ['You stay quiet. Relief, straight away.', 'You let someone else ask it. Relief again.', 'You keep your camera off. Safe.', 'You nod along. Nothing happens.'],
  fine: ['You ask a question. Someone answers it.', 'You disagree. Two people think about it.', 'You say one sentence. The meeting moves on.', 'You make a point. Someone writes it down.', 'Your voice shakes. Nobody mentions it.'],
  bad: ['Someone smirks. It stings, and the meeting moves on.', 'You lose your thread and someone laughs. By lunch it’s forgotten.'],
};

export const LESSONS = [
  { id: 'moment', name: 'One moment, four thoughts', title: 'Why does the same moment feel so different to different people?', lead: 'The event below never changes. Only the thought does. For each thought, choose what you would feel.',
    seen: 'The moment never changed. The thought did, the feeling followed it, and what you did next followed the feeling. That gives you somewhere to work: you often can’t change the moment, but you can look again at the thought.',
    src: ['The cognitive model, Baylor University open textbook', 'https://openbooks.library.baylor.edu/understandingpsychdisorders/chapter/the-cognitive-model/'] },
  { id: 'traps', name: 'The twelve traps', title: 'How does a sentence trick you?', lead: 'Painful thoughts reuse the same twelve shapes. Pick the one you see. You don’t need to know them already: that’s what this is for.',
    seen: 'Everyone’s mind does all twelve. They are shortcuts, not faults, and a sentence shaped like a trap can still be true. Spotting the shape only tells you it’s worth a second look.',
    src: ['Unhelpful thinking styles, Psychology Tools', 'https://www.psychologytools.com/articles/unhelpful-thinking-styles-cognitive-distortions-in-cbt%20/'] },
  { id: 'defuse', name: 'Defuse a sentence', title: 'Can you take the charge out and keep the truth?', lead: 'The harder the wording pushes, the heavier the sentence is written. Edit it until nothing is marked. It has to stay about the same thing.',
    seen: 'The plain versions aren’t cheerful. They are just the size of what happened. That is all a fair thought is, and it’s why it holds up on a bad day when a slogan doesn’t.',
    src: ['Thought records in CBT, Psychology Tools', 'https://www.psychologytools.com/articles/thought-records-in-cbt-10-things-therapists-need-to-know'] },
  { id: 'sort', name: 'Weigh, don’t count', title: 'Why do nine reasons feel like proof?', lead: 'Someone has nine pieces of evidence about their neighbour. Sort each one by what it really is.',
    seen: 'A worried mind is good at producing reasons, so counting them favours the worry. Things that happened weigh more than feelings and guesses about them.',
    src: ['Thought record, NHS Every Mind Matters', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record'] },
  { id: 'cases', name: 'When the thought is right', title: 'What if the painful thought is true?', lead: 'Three people, three thoughts. Switch their evidence on and off and watch what a fair thought turns into.',
    seen: 'Testing a thought isn’t a way to win an argument against it. Sometimes it’s wrong, sometimes it’s right, and sometimes nobody knows yet. Each one leads somewhere different: let it go, make a plan, or find out.',
    src: ['Thought records in CBT, Psychology Tools', 'https://www.psychologytools.com/articles/thought-records-in-cbt-10-things-therapists-need-to-know'] },
  { id: 'avoid', name: 'Ten days with a worry', title: 'Why does avoiding something keep it scary?', lead: 'You have ten meetings and one worry. Each day, stay quiet or speak up. The number is how strongly you believe the worry.',
    seen: 'Staying quiet feels like it works, because relief arrives at once. But it brings no new information, so the worry stays exactly as big. Only trying gives the belief something to learn from, even on days it goes badly.',
    src: ['Facing your fears, NHS Every Mind Matters', 'https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/facing-your-fears'] },
];
