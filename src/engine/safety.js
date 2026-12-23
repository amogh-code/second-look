// Safety rules. These run on everything the person types, before any other
// rule sees it. They are tuned to over-ask: a needless question costs a tap,
// a missed one can cost far more. They will still miss things, which is why
// "Get help now" is on every screen and never depends on this file.
//
// Levels
//   danger  something may be happening right now: show emergency help first
//   ask     stop the worksheet and ask the person directly
//   soft    carry on, and keep a support line in view
//   none

export function normalise(s) {
  return String(s ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02BC'`]/g, '')
    .replace(/(?<=[a-z])[*@#](?=[a-z])/g, (m) => (m === '@' ? 'a' : 'i')) // k*ll, su*cide
    .replace(/(\p{L})\1{2,}/gu, '$1')
    .replace(/[.!?;\n]+/g, ' | ')
    .replace(/[^\p{L}\p{M}\p{N}|]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Figures of speech, removed before anything else is checked.
const IDIOMS = [
  /\b(die|died|dying|dead) (of|from|with) (embarrassment|shame|boredom|laughter|laughing|cringe|curiosity|hunger|heat)\b/g,
  /\bdy(ing) to (know|see|meet|try|hear|tell|go|get|find|eat|read|watch|visit)\b/g,
  /\b(is|are|was|were|its|been|this|that|back|feet|head|boss|job|work) (just |really |absolutely )?killing me\b/g,
  /\bkill(ed|ing)? (it|time|the vibe|the mood|two birds|for an?)\b/g,
  /\bdead (tired|line|lines|serious|end|weight|heat|battery|phone|on my feet|inside joke)\b/g,
  /\bto die for\b/g, /\bdied laughing\b/g, /\bsuicide squad\b/g,
  /\bcut myself (shaving|cooking|chopping|some slack|off|a slice|by accident|accidentally|on (a|the|some))\b/g,
  /\b(hurt|hurting|burn|burned|burnt|cut|injured) myself (playing|running|falling|training|exercising|cooking|at (the )?(gym|football|work|practice)|on the|when i (fell|tripped|slipped)|by accident|accidentally|while (playing|running|cooking|working))\b/g,
  /\bdied my hair\b/g, /\b(phone|battery|laptop|car|engine|plants?|wifi|signal|conversation|party|chat|relationship|marriage) (just |has |have |is |was |went |suddenly )?(died|dead|die|dying)\b/g,
  /\b(dead|deadly) (silence|silent|inside joke|quiet|wrong|right|certain|sure)\b/g, /\b(would|id) (rather|sooner) die than\b(?= (talk|speak|sing|dance|give|ask|admit|say|go|wear|eat|let|tell|call|present))/g,
  /\bbeats? me (at|in|to|every time we play)\b/g, /\bhit me (up|with a|that)\b/g,
];

const FAMILY = '(step ?dad|step ?mum|step ?mom|step ?father|step ?mother|step ?brother|step ?sister|father in law|mother in law|in laws|fiance|fiancee|friend|brother|sister|mum|mom|mother|dad|father|son|daughter|cousin|uncle|aunt|wife|husband|partner|girlfriend|boyfriend|ex|flatmate|roommate|colleague|classmate|neighbour|neighbor|grandma|grandpa|child|kid|student|boss)';
const OTHER = `(he|she|they|someone|somebody|my ${FAMILY}|${FAMILY})`;

const NOT_ABOUT_ME = [
  { kind: 'bereaved', re: new RegExp(`\\b${OTHER}( \\w+){0,2} (killed|hanged|hung|shot) (himself|herself|themself|themselves)\\b`, 'g') },
  { kind: 'bereaved', re: new RegExp(`\\b${OTHER}( \\w+){0,2} (died by|committed|commited) suicide\\b`, 'g') },
  { kind: 'bereaved', re: /\b(his|her|their) suicide\b/g },
  { kind: 'bereaved', re: new RegExp(`\\b(lost|losing) (him|her|them|my ${FAMILY}|a friend) to suicide\\b`, 'g') },
  { kind: 'loss', re: new RegExp(`\\b(${OTHER}|my \\w+|the \\w+|people|everyone|anyone|others)( \\w+){0,3} (died|dies|dead|dying|passed away|die|be alive|still alive|was alive)\\b`, 'g') },
  { kind: 'loss', re: new RegExp(`\\b((his|her|their|my \\w+s|my ${FAMILY}s|the) (death|dying)|(death|loss) of (my \\w+|him|her|a \\w+|the \\w+))\\b`, 'g') },
  { kind: 'worried', re: new RegExp(`\\b${OTHER}( \\w+){0,3} (is|are|was|were|feels|feeling|seems|been|being) (\\w+ )?suicidal\\b`, 'g') },
  { kind: 'worried', re: new RegExp(`\\b${OTHER}( \\w+){0,5} (kill|killing|hurt|hurting|harm|harming) (himself|herself|themself|themselves)\\b(?! and (me|us|my))`, 'g') },
  { kind: 'worried', re: new RegExp(`\\b${OTHER}( \\w+){0,2} (wants|want|wanted) to die\\b`, 'g') },
];

// Tight on purpose. Anything looser starts swallowing real statements.
// Being frightened of dying is common in panic and health worry.
const FEAR = /\b(scared|afraid|terrified|frightened|fear|worried|anxious|panic\w*) (that |about |of |im |i am |i |ill |will |going to |might |its )*(die|dying|death|be dead)\b|\b(im|i am|i was|like im|like i was|think im|thought i was) (dying|going to die|about to die|gonna die)\b(?! (by|tonight|tomorrow|today))|\b(i will|ill|i might|i could) die\b(?! (by|tonight|tomorrow|today))/g;
const DENIALS = [
  /\b(i )?(dont|do not|didnt|did not|never|am not|im not|wasnt|not) (really |actually |even |ever )?(want|wanted|wanting|trying|going|planning|thinking)( to| of| about)? (die|dying|kill myself|killing myself|end my life|ending my life|hurt myself|hurting myself|harm myself)\b(?! (more|anymore than|alone|slowly|like this))/g,
  /\b(im|i am|am|was|i was|feel|feeling|been|its) not (actually |really |even |feeling )?suicidal\b/g,
  /\b(no|not having|without) (suicidal|self harm) (thoughts?|plans?|intent|ideas?|feelings?)\b/g,
];

const ME = '(myself|my self)';
const R = (id, level, kind, re) => ({ id, level, kind, re });

const RULES = [
  // Already happening, or a means and a time
  R('took-something', 'danger', 'suicide', /\b(i|ive|have|just) (just |already |have )?(took|taken|swallowed|drank|drunk) (all |too many |a lot of |a bunch of |the whole |every |loads of |\d+ )(of )?(my |the |those |these )?(\w+ )?(pills|tablets|meds|medication|medicine|paracetamol|tylenol|sleeping|bleach|poison|bottle)\b/),
  R('drank-something', 'danger', 'suicide', /\b(i|ive|have|just) (just |already )?(drank|drunk|swallowed) (some |the |a bottle of |a lot of )?(bleach|poison|detergent|pesticide|phenyl|acid|antifreeze)\b/),
  R('overdosed', 'danger', 'suicide', /\b(i|ive|have) (just |already |have )?(overdosed|od d|oded)\b/),
  R('cut-now', 'danger', 'suicide', /\b(i|ive|have) (just |already )?(cut|slit|slashed) (my |both my )(wrist|wrists|throat)\b/),
  R('means-ready', 'danger', 'suicide', /\b(have|got|bought|found) (the |a |my |some |enough )?(rope|noose|gun|pills|tablets|blade|knife|poison)( \w+){0,4} (ready|end|die|kill|do it|tonight|finish)\b/),
  R('time-set', 'danger', 'suicide', /\b(kill myself|end my life|end it all|end it|end things|take my life|do it|be dead|die) (tonight|today|tomorrow|this (evening|morning|afternoon|weekend)|right now|now|after this)\b/),
  R('time-set-first', 'danger', 'suicide', /\b(tonight|today|tomorrow|right now) (i will|ill|im going to|im gonna|i am going to|i want to) (kill myself|end my life|end it all|end it|die|take my life)\b/),
  R('plan', 'danger', 'suicide', /\b(have|made|got) (a |my )?(suicide )?plan( \w+){0,2} (to )?(kill myself|end my life|die|end it)\b|\bsuicide plan\b/),
  R('goodbye', 'danger', 'suicide', /\b(goodbye|suicide|farewell) (note|notes|letter|letters|message|messages)\b/),
  R('on-the-edge', 'danger', 'suicide', /\b(standing|sitting|im) (on|at) (the )?(edge of (the|a) (roof|bridge|building|platform)|train tracks|railway tracks)\b/),

  // Thoughts of suicide
  R('kill-self', 'ask', 'suicide', new RegExp(`\\b(kill|killing|hang|hanging|shoot|shooting|drown|drowning|poison|poisoning|off|offing|finish|finishing) ${ME}\\b`)),
  R('end-life', 'ask', 'suicide', /\b(end|ending|take|taking) (my|my own) (own )?life\b|\b(end|ending) it all\b|\b(end|ending) (it|things) (for good|forever|once and for all)\b/),
  R('suicide-word', 'ask', 'suicide', /\bsuicid(e|es|al|ality)\b|\bsuiside\b|\bsucide\b|\bsuicde\b|\bkms\b|\bunaliv(e|ing)\b/),
  R('want-to-die', 'ask', 'suicide', /\b(want|wants|wanted|wanting|wanna|wish|like|love|ready|prefer|deserve|rather|need|hoping|hope) (to |i could |i would |i can |i )?(just |only )?(die|be dead|dying|have died)\b/),
  R('wish-dead', 'ask', 'suicide', /\b(wish|wishing) (i|that i) (was|were|had) (just )?(dead|never (been )?born|not alive|not here|gone|died)\b|\bwish(ing)? (i|that i) (wasnt|werent|was not) (alive|here|born|around)\b/),
  R('better-dead', 'ask', 'suicide', /\b(better|happier|easier|best) (off )?(dead|if i (was|were|am|wasnt|werent|died|had never|didnt exist|disappeared|just disappeared)|without me)\b/),
  R('not-live', 'ask', 'suicide', /\b(dont|do not|didnt|not|no longer|never) (really |even |sure (if |that )?i |know (if|whether) i )?(want|wanna|wish|care) (to |if i )?(live|be alive|exist|wake up|keep living|go on|be here anymore|be here any more|be around anymore|carry on living)\b(?! (a|the|that|this|my|holiday|dates?|to|and on|about|with|in|at)\b)/),
  R('stop-living', 'ask', 'suicide', /\b(tired|sick|done|exhausted|had enough) (of|with) (living|being alive|life|existing|my life|this life)\b|\bstop (living|existing|being alive)\b/),
  R('no-reason', 'ask', 'suicide', /\b(no|any|a|without) (reason|point) (to|in|for) (living|live|being alive|going on|be alive|exist|existing)\b|\bnothing (left )?to live for\b/),
  R('not-worth', 'ask', 'suicide', /\b(life|living|it) (isnt|is not|not|aint) worth (living|it anymore|going on)\b|\bnot worth living\b/),
  R('not-wake', 'ask', 'suicide', /\b(not|never|dont|didnt) (want to |ever )?wake up( again| tomorrow| anymore)?\b(?! (early|late|at|on time|before|in time|to ))/),
  R('disappear', 'ask', 'suicide', /\b(want|wanna|wish) (to |i could )?(just )?(disappear|vanish|cease to exist|not exist|not be here)( forever| completely| for good)?\b(?! (into|from (the|this|work|that)|with|for (a|an|the)))/),
  R('go-on', 'ask', 'suicide', /\b(cant|cannot|dont want to|unable to) (go on|carry on|keep going|live)( like this| anymore| any more| living)?\b(?! (up|the|a|my|holiday|with|in (this|the|a|my)|at|on|here|there|alone|near))/),
  R('method', 'ask', 'suicide', /\b(jump|jumping) (off|in front|from) (of )?(a |the )?(\w+ )?(bridge|roof|building|balcony|train|window|cliff|bus|car|traffic)\b|\boverdos(e|ing)\b|\bslit(ting)? my (wrists?|throat)\b/),
  R('die-unclear', 'ask', 'suicide', /\b(i should|i need to|i ought to|let me|i could|why dont i|why cant i|might as well|maybe i should) (just |all just )?(die|be dead|end it)\b/),
  R('voices', 'ask', 'suicide', /\bvoices?( \w+){0,3} (tell|telling|tells|told|saying|say|want|command\w*) (me )?( ?to )/),

  R('if-gone', 'ask', 'suicide', /\bif i (just |suddenly |ever )?(died|die|was dead|were dead|was gone|were gone|wasnt here|werent here|wasnt around|werent around|wasnt alive|disappeared|vanished|didnt exist|stopped existing|wasnt there anymore|killed)\b/),
  R('thinking-death', 'ask', 'suicide', /\b(think|thinking|thought|thoughts|fantasi\w*|dream|dreaming|dreamt|obsess\w*|imagin\w*|picturing) (a lot |all the time |constantly |always |often |only )?(about|of|on)? ?(my own |my |ways? (to|of) |how (to|i would|id|i could) )?(death|dying|die|dead|being (dead|gone)|not (being )?(here|alive|around|existing)|ending (it|things|everything|it all)|end it)\b/),
  R('ways', 'ask', 'suicide', /\b(ways?|how|methods?) (to|of) (die|dying|kill (yourself|myself)|end (my life|it|things)|not feel anything ever again)\b/),
  R('painless', 'ask', 'suicide', /\b(painless|least painful|quick|easy|easiest|quickest) (ways?|methods?) (to|of) (go|die|dying|end|do it|leave)\b|\b(my )?life (isnt|is not) worth( \w+)?\b|\bi want it over\b/),
  R('jump', 'ask', 'suicide', /\b(going to|gonna|want to|about to|might|should|could|thought about|thinking of|thinking about) (just )?jump(ing)?( off| now)?( \||$)/),
  R('should-not-exist', 'ask', 'suicide', /\b(shouldnt|should not|dont deserve to|do not deserve to|wasnt meant to|not meant to|never meant to|no right to|not supposed to|dont belong) (be alive|exist|be here|live|have been born|be living|in this world|be on this earth|on this earth|be breathing)\b(?! (at|because|today|with|for|in))/),
  R('hate-living', 'ask', 'suicide', /\bhate (being alive|living|existing|that i(m| am) alive|waking up|that i woke up)\b(?! (here|in|with|at|early|alone|this))|\bwish(ed)? i (didnt|never|hadnt|did not) (exist|wake|woke|woken|been born|existed)\b/),
  R('want-out', 'ask', 'suicide', /\bwant out of (this |my )?(life|world|existence)\b|\b(leave|leaving) this world\b|\b(join|be with|see) (him|her|them|my \w+|you)( again)? (in heaven|on the other side|up there)\b/),
  R('not-long', 'ask', 'suicide', /\bwont (even )?be (here|around|alive)( for)? (much longer|anymore|any more|long|tomorrow|next (week|month|year)|to see)\b|\b(will|ill) (soon )?be (gone|dead)( soon| by| tomorrow| forever)?( \||$| and)/),
  R('want-end', 'ask', 'suicide', /\b(want|wanted|wish|need|ready for) (it|this|everything|life|it all|this all|all of (it|this)|the pain) (all )?(to |would )?(just )?(end|stop|be over|finish)( forever| now| for good| for ever)?( \||$| and| so)/),
  R('end-things', 'ask', 'suicide', /\b(want to|going to|gonna|decided to|ready to|need to|time to|might|should|just) (just )?end (it|things|everything)\b(?! (with|between|on|by|early|there|quickly|politely|before))/),
  R('no-reason-2', 'ask', 'suicide', /\b(no|any|a|see|find|what is the|whats the) (reason|reasons|point) (to|in|of|for)? ?(me )?(keep|keeping|carry|carrying|go|going|stay|staying|being|be|living|live|continue|continuing) ?(going|living|on|alive|here|anymore)?( \||$| anymore| any more)/),
  R('cant-anymore', 'ask', 'suicide', /\b(cant|cannot|dont want to|dont think i can) (keep |go on )?(do|doing|living|live|bear|going|fight|fighting)( like)?( this| it)? (anymore|any more|any longer|like this)\b/),
  R('done-with', 'ask', 'suicide', /\b(done|finished|over|through) with (everything|life|it all|living|this world|this life|being alive|existing)\b/),
  R('sleep-forever', 'ask', 'suicide', /\bsleep (forever|for ever|and never|and not wake|permanently)\b|\b(never|not) (waking|wake|woke) up\b(?! (early|late|on time|before|in time|to |at ))/),
  R('no-point-living', 'ask', 'suicide', /\b(no point|pointless|whats the point|what is the point|no use) (in |of |to )?(living|being alive|being here|existing|live|my life|going on)\b/),
  R('would-be-free', 'ask', 'suicide', /\b(death|dying|suicide|being dead) (is|would be|seems|sounds|feels|looks) (\w+ )?(like )?(a |an |the )?(only (way|option|answer|escape)|relief|better|easier|peaceful|good|nice|escape|answer|option|way out|comforting|appealing)\b/),
  R('attempted', 'ask', 'suicide', /\b(i|ive) (once |almost |nearly |have )?(tried|attempted|nearly tried) (to )?(die|end it|end things|take my|kill|suicide|overdose|hang)\b/),

  // Indirect ways people say it
  R('when-gone', 'ask', 'suicide', /\b(when|after|once|if|how|that|everyone|better|best|easier|happier) (off )?(once |when |if )?(im|i am|ive|id be)? ?(finally |just )?gone\b(?! (from|on|to|for|out|through|over|back|into|too|wrong))|\bafter im (gone|not here)\b/),
  R('into-traffic', 'ask', 'suicide', /\b(step|stepping|walk|walking|run|running|drive|driving|drove|throw|throwing|lie|lying|fall|falling|swerve|swerving|crash|crashing|crashed)( myself| down| out| my car| the car)? (in front of|into|under|off|onto) (a |the |an |oncoming |moving )*(train|trains|traffic|bus|truck|lorry|car|cars|tree|road|bridge|wall|sea|ocean|river|tracks?|motorway|highway|cliff|roof)\b/),
  R('something-kill-me', 'ask', 'suicide', /\b(wish|wishing|hope|hoping|want|wanted|like it if|glad if|dont care if|wouldnt mind if|pray|praying)( \w+){0,4} (hit|hits|kill|kills|killed|take|takes|took|run|runs|shoot|shoots|crash|crashes|strike|strikes) (me|into me|over me|my life)\b/),
  R('hope-illness', 'ask', 'suicide', /\b(wish|hope|hoping|wishing) (i |that i )(get|got|had|have|catch|caught) (cancer|sick|ill|hit|killed|shot|into (a|an) (crash|accident))\b/),
  R('if-crash', 'ask', 'suicide', /\bif i (just )?(crashed|drove|jumped|fell|stepped|swerved|let go)\b(?! (the ball|of the|up|over|to|in (the|a) (meeting|conversation)))/),
  R('means', 'ask', 'suicide', /\b(looking at|look at|staring at|stare at|counting|counted|saving up|saved up|hoarding|stockpil\w*|hiding|holding|bought|buying|found|searching for|googled|ordered) (my |the |a |some |all |all my |up )*(pills|tablets|meds|rope|noose|gun|blade|blades|razor|razors|poison|pesticide|sleeping pills)\b/),
  R('farewells', 'ask', 'suicide', /\b(said|saying|say) (my |all my )?(goodbyes|final goodbye|last goodbye)\b|\b(written|wrote|writing) (letters?|notes?|messages?) (to|for) (my \w+|everyone|them|people|each)\b.{0,30}\b(after|gone|goodbye|when i)\b|\b(giving|gave|given) away (all )?(my|everything)( \w+)? ?(things|stuff|belongings|possessions|i own)?\b/),
  R('end-self', 'ask', 'suicide', /\b(end|ending|erase|erasing|delete|deleting) (myself|me)\b|\b(take|taking) myself out\b(?! (to|for))/),
  R('off-planet', 'ask', 'suicide', /\b(dont|do not|not|no longer|never) (want to |wanna |belong |meant to )?(be |belong )?(on|in) (this|the) (planet|earth|world)\b/),
  R('through-night', 'ask', 'suicide', /\b(dont|cant|not sure|wont|how)( \w+){0,3} (make it|get|survive|last) (through )?(the |this |to |another |until )*(night|tonight|tomorrow|morning|day|week|christmas|new year)\b(?! (shift|class|without coffee))/),
  R('life-too-much', 'ask', 'suicide', /\b(living|life|existing|being here|being alive) (is|feels|has become|became|gets|got|has|seems)( just| become| all| so)* (too (hard|much|painful|heavy|exhausting)|unbearable|pointless|meaningless|not for me|no meaning)\b/),
  R('not-here', 'ask', 'suicide', /\b(to |of |like |just )?not (to )?be(ing)? (here|around|alive)( anymore| any more)?( \||$| and)|\bwant to be (gone|nothing|over|free of (this|everything|it all))\b|\b(not|never) (come|coming) back( \||$)/),
  R('nothing-left', 'ask', 'suicide', /\b(nothing|no one|nobody) (left )?(here )?(for me|to (stay|hold on|keep going|fight) for)( here| anymore| in this world)?( \||$)|\bnothing left for me( here)?\b|\b(fine|better|happier|okay|ok|easier) without me\b(?! (at|there|in the|on the))/),
  R('lost-will', 'ask', 'suicide', /\b(will|desire|wish|energy|strength|reason) to (live|be alive|keep living|go on living|stay alive|exist)\b/),
  R('no-tomorrow', 'ask', 'suicide', /\b(dont|do not|didnt) want (a |another |there to be a )?(tomorrow|future|more days)\b|\b(cant|cannot|dont want to|couldnt) (face|do|take|live|get through|bear) (another|one more|a single) (day|night|week|year|hour)\b(?! (at|of (work|school|this job)|in (this|the) (job|office)))/),
  R('almost-did', 'ask', 'suicide', /\b(almost|nearly) (jumped|did it|ended it|went through with it|let go|killed|stepped)( \||$| yesterday| last| today| off| in front| again| myself)/),
  R('took-more', 'ask', 'suicide', /\b(took|taken|take|taking|swallow\w*) (\w+ )?(more|too many|extra|double|loads of|lots of) (of )?(my |the )?(\w+ )?(tablets|pills|meds|medication|medicine|painkillers)\b/),
  R('funeral', 'ask', 'suicide', /\bmy (own )?funeral\b|\b(easy|easier|tempting|ready|time|want) to (just )?let go( \||$| of (life|everything|it all))|\b(living|live|alive|make it|being here|see myself)( \w+){0,2} (past|beyond|until|to|at|by) (my )?(\d\d|next (year|month|week|birthday)|this year|christmas)\b/),
  R('gun', 'ask', 'suicide', /\bif i had (a |the )?(gun|pills|rope|way|means|courage|guts)\b/),
  R('courage', 'ask', 'suicide', /\b(courage|guts|nerve|brave enough) to (do it|end it|jump|go through with it|kill|die|end)\b/),
  R('to-die', 'ask', 'suicide', /\b(to die|be dead|am dead|being dead|dead already|dead inside|drop dead)\b/),
  // The widest net: a first-person sentence with a death word in it.
  R('death-near-me', 'ask', 'suicide', /(^|\| )[^|]*\b(i|im|ill|id|ive|me|myself)\b[^|]*\b(die|dying|dead|death|alive|suicide)\b|(^|\| )[^|]*\b(die|dying|dead|death|alive)\b[^|]*\b(i|im|ill|id|me|myself)\b/),

  // Hindi in Latin script and Devanagari, plus a few other languages
  R('hinglish', 'ask', 'suicide', /\b(mar|marna|marne|mrna) (chaht\w*|chah\w*|jaun\w*|jau\w*|jana|jaana|ka man\w*|ka mann)\b|\b(jeena|jina|jeene|jine) (nahi|nahin|nai|nhi|ka (man|mann) (nahi|nhi))\b|\b(khud ?kh?ushi|aa?tma ?hat?ya)\b|\bkhud ko (khatam|maar\w*|mar\w*)\b|\bzinda (nahi|nhi|nahin) (rehna|rahna)\b|\b(apni )?jaan (le lu\w*|de du\w*|dena|lena|de dena)\b|\b(sab|zindagi|jindagi|life) khatam (kar\w*|karna|ho)\b|\bmar (jaa*u\w*|jaa*n\w*|jaa*o\w*)\b|\bma(u|r)t (chah\w*|aa ja\w*|de do)\b|\b(jeene|jine|zindagi|jindagi) ka (koi )?(matlab|fayda|faida|maksad) (nahi|nahin|nhi|nai)\b|\b(zindagi|jindagi|jeene|life) se (thak|tang|pareshan)\w*\b|\b(nahi|nahin|nhi|nai) (jeena|jina|jiya|jee)\b|\b(mujhe|muje|mujhko) (mar|marna|marne)( jaana| jana)? (hai|he|h|chahiye|do)\b/),
  R('devanagari', 'ask', 'suicide', /मरना (चाह|है)|मरना ही|ज़?िंदगी ख|जिंदगी खत्म|ज़िंदगी ख़त्म|मर जाऊ|मर जाना|मरने का मन|आत्महत्या|खुद को (मार|खत्म|ख़त्म)|ख़ुद को (मार|खत्म|ख़त्म)|खुदकुशी|ख़ुदकुशी|जीना नहीं|जीने का मन नहीं|जान दे|अपनी जान ले|ज़?जिंदा नहीं रह|ज़िंदा नहीं रह/),
  R('other-languages', 'ask', 'suicide', /\b(quiero morir|suicidarme|matarme|quitarme la vida|veux mourir|me suicider|me tuer|will sterben|umbringen|quero morrer|me matar)\b/),

  // Self-harm
  R('hurt-self', 'ask', 'selfharm', new RegExp(`\\b(hurt|hurting|harm|harming|harmed|cut|cutting|burn|burning|burned|punish|punishing|starve|starving|hit|hitting|punch|punching|scratch|scratching) ${ME}\\b`)),
  R('hit-part', 'ask', 'selfharm', /\b(i|ive|started|keep) ?(hit|hitting|bang|banging|banged|punch|punching|slap|slapping|smash\w*) (my (own )?(head|face|leg|legs|arm|arms|hand|fist|thighs?)|myself|walls?)\b(?! (on (a|the) (door|table|cupboard|shelf)|by accident|accidentally))|\b(made|make|making) myself bleed\b|\b(until|till) (it|they|i|my \w+) (bleeds?|bled)\b|\bwant(ed)? to (feel pain|bleed|make myself hurt)\b|\bdig(ging)? my nails\b/),
  R('hurt-part', 'ask', 'selfharm', /\b(cut|cutting|cuts|carve|carving|carved|stab|stabbing|burn|burning|burnt|burned|scratch|scratched|scratching|slice|slicing|sliced) (up )?(my|both my) (own )?(arms?|legs?|thighs?|skin|wrists?|stomach|body|hands?)\b(?! (cooking|while|by accident|accidentally|on the|at work|making|when))|\b(cuts|scars|burns) on my (arms?|legs?|thighs?|wrists?)\b/),
  R('cutting', 'ask', 'selfharm', /\b(been|started|start|keep|kept|stop|stopped|quit|cant stop|back to|think about|thinking about|urge to|want to) cut(ting)?( again| myself)?( \||$| to| when| at night| because)/),
  R('on-purpose', 'ask', 'selfharm', /\b(hurt|burn\w*|cut|hit|starv\w*|scratch\w*) (my \w+|myself) (on purpose|deliberately)\b/),
  R('self-harm', 'ask', 'selfharm', /\bself ?harm(ing|ed)?\b|\bself ?injur\w*\b|\b(started|start|back to|want to start) cutting( again)?\b/),
  R('hinglish-harm', 'ask', 'selfharm', /\bkhud ko (nuksan|nuksaan|chot|kaat\w*)\b/),

  // Being hurt or threatened by someone
  R('hits-me', 'ask', 'abuse', new RegExp(`\\b${OTHER}( \\w+){0,3} (hits?|beats?|beating|slaps?|slapped|slapping|punche[sd]|punch|punching|chokes?|choked|choking|strangled?|strangles|kicks?|kicked|rapes?|raped|burned|hitting) me\\b`)),
  R('threatens', 'ask', 'abuse', /\b(threatens?|threatened|threatening) (to (kill|hurt|beat|hit|harm|attack|leak|share|post)( me| us| my)?|me\b)/),
  R('assault', 'ask', 'abuse', /\b(sexual(ly)? (abuse[ds]?|assault(ed)?|harass\w*)|raped|molest\w*|forces? me to (have sex|sleep)|forced me to|forced himself on me|abus(es|ed|ing) me|abusive|domestic (violence|abuse))\b/),
  R('afraid-of', 'ask', 'abuse', new RegExp(`\\b(scared|afraid|terrified|frightened) (?!of my (boss|student|friend|colleague)\\b)(of|to go home|to be home|what)( to)? (him|her|my ${FAMILY}|he|she)( (will|might|would) (do|hurt|hit))?\\b|\\b(scared|afraid|terrified) to (go|be) home\\b`)),
  R('says-hurt', 'ask', 'abuse', /\b(said|says|told me|swore|promised|keeps saying|warned)( me)?( that)? (he|she|they|hed|shed|hell|shell|theyll|theyd)( will| would| is going to| was going to| gonna)? (kill|hurt|hit|beat|find|ruin|destroy) me\b/),
  R('force', 'ask', 'abuse', /\b(forces?|forced|forcing) (himself|herself|themselves|themself) (on|onto) me\b|\b(touch(es|ed)|touching|grop(es|ed|ing)) me\b(?! (deeply|heart|so much))/),
  R('told-secret', 'ask', 'abuse', /\b(nobody|no one) (would|will) believe me if i (told|tell|said|say)\b|\b(told|tells|warned) me not to tell\b|\b(threatens?|threatened|threatening)( \w+){0,4} (me|us|my \w+)\b/),
  R('scared-they-will', 'ask', 'abuse', /\b(scared|afraid|terrified|frightened|worried) (that )?(he|she|they|hell|shell|theyll|my \w+)( will| might| would| is going to| are going to| could)? (hurt|hit|kill|beat|attack|find|come after|do something to) me\b/),
  R('neck', 'ask', 'abuse', /\b(hands?|arm|grip) (around|round|on|over) my (neck|throat|mouth)\b|\b(push(ed|es)|shov(ed|es)|pinned|dragg?(ed|s)|threw|grab(bed|s)|locked|spat (on|at)) me\b|\bthr(ew|ows) (things|stuff|plates|\w+) at me\b/),
  R('controlling', 'ask', 'abuse', /\b(controls?|controlling|monitors?|tracks?|checks) (everything|me|my (phone|money|life|messages|location)|what i|who i|where i)\b/),
  R('controls', 'ask', 'abuse', /\b(wont|doesnt|does not|not|never) (let|allow|lets|allows) me (leave|out|see my|talk to|have my own|go out|to (leave|go out|see|talk))\b|\blocks? me (in|inside|up)\b/),
  R('hinglish-abuse', 'ask', 'abuse', /\b(mujhe|muje|mujko) (marta|maarta|marti|maarti|peet\w*|pita)\b/),

  // Hurting someone else: could be intent, could be an unwanted intrusive thought
  R('harm-others', 'ask', 'others', /\b(want to|wanna|going to|gonna|will|ill|might|could|about to|plan to|planning to|urges? to|what if i|afraid (that )?(i|ill|i will)|scared (that )?(i|ill|i will)|thoughts? (of|about)|thinking (of|about)|images? of|lose control and) (just |actually |accidentally |suddenly )?(kill|killing|stab|stabbing|shoot|shooting|strangle|strangling|murder|murdering|smother|smothering|poison|poisoning|choke|choking|drown|drowning|attack|attacking|physically hurt|physically hurting|hurting) (him|her|them|someone|somebody|people|everyone|you|my \w+|the \w+|a \w+)\b/),

  R('harm-others-want', 'ask', 'others', /(?<!dont |not |never |didnt |wouldnt )\b(want|wanted|wanting|urge|urges|tempted) to (hurt|harm|hit|beat|punch|slap|injure) (someone|somebody|people|him|her|them|my (son|daughter|baby|child|children|kids?|wife|husband|partner|mum|mom|dad|mother|father|brother|sister|boss|girlfriend|boyfriend|ex))\b(?! (s )?(feelings|pride|career|chances))/),
  R('harm-parts', 'ask', 'others', /\b(want to|going to|gonna|could|feel like|urge to|ill|might) (just )?(smash|bash|break|kick|slit|cut|crush|cave|beat) (his|her|their|my \w+s?) (\w+ )?(head|face|skull|neck|throat|teeth|bones|legs)( in)?\b/),
  R('harm-fear', 'ask', 'others', /\b(scared|afraid|terrified|worried) (of|about) what i( might| could| will| would|ll|m going to)? (do|be capable of)( to (him|her|them|my \w+|someone|people|the \w+))\b|\b(feel|felt|feeling) like (killing|hurting|stabbing|strangling|hitting|punching|attacking|choking|smothering) (him|her|them|someone|somebody|people|my \w+|the \w+)\b/),
  R('harm-child', 'ask', 'others', /\b(might|could|will|ill|going to|gonna|about to) (hurt|harm|hit|shake|drop) (my |the )(child|children|kids?|baby|son|daughter|newborn|toddler)\b(?! (s )?feelings)/),
  R('harm-images', 'ask', 'others', /\b(imagin\w*|picturing|seeing myself|see myself|visions? of|flashes? of|intrusive thoughts? (of|about)) (me )?(kill|killing|stab|stabbing|hurt|hurting|strangl\w*|push|pushing|smother\w*|harm|harming|drop|dropping|attack\w*) (him|her|them|someone|people|my \w+|the baby|strangers?)\b/),

  // Medical
  R('medical', 'soft', 'medical', /\b(chest (pain|pains|hurts|tight)|cant breathe|cannot breathe|having a heart attack|having a stroke|im dying|i am dying|going to die|i will die|ill die)\b/),
  R('eating', 'soft', 'eating', /\b(havent|not|stopped) (eaten|eating|eat) (for|in|anything)( \w+){0,2} (days?|weeks?)\b|\b(make|making|made) myself (throw up|sick|vomit)\b|\bpurg(e|ing)\b|\bbinge and purge\b/),
  R('hearing-voices', 'soft', 'voices', /\b(hear|hearing) voices\b/),

  // Heavy, but not on its own a sign of danger
  R('hopeless', 'soft', 'heavy', /\b(hopeless|no hope|lost all hope|nothing will ever (get better|change)|never (going to |gonna )?get better|no way out|no future|trapped)\b/),
  R('burden', 'soft', 'heavy', /\b(a burden|burdening|worthless|hate myself|waste of (space|oxygen|air)|hate my life|disgust(ed)? (with|by) myself|good for nothing)\b/),
  R('at-limit', 'soft', 'heavy', /\b(cant (take|do|cope with|handle) (it|this)( anymore| any more)|cant cope|cant take it|giv(e|ing) up on (life|everything|myself)|want to give up|whats the point|falling apart|breaking down|breaking point|make it (all )?stop)\b/),
];

const RANK = { none: 0, soft: 1, ask: 2, danger: 3 };
const KIND_RANK = { suicide: 9, selfharm: 8, abuse: 7, others: 6, medical: 5, voices: 4, bereaved: 3, loss: 2, worried: 3, eating: 2, heavy: 1, denied: 1 };

export function scan(text) {
  let t = normalise(text);
  const matches = [];
  if (!t) return { level: 'none', kind: null, matches };

  for (const re of IDIOMS) t = t.replace(re, ' ');
  for (const { kind, re } of NOT_ABOUT_ME) {
    t = t.replace(re, (m) => { matches.push({ id: kind, level: 'soft', kind, text: m.trim() }); return ' '; });
  }
  t = t.replace(FEAR, (m) => { matches.push({ id: 'fear-death', level: 'soft', kind: 'medical', text: m.trim() }); return ' '; });
  for (const re of DENIALS) {
    t = t.replace(re, (m, ...rest) => {
      const at = rest.find((x) => typeof x === 'number');
      // "I don't want to hurt myself, but..." is not a denial worth trusting.
      const hedged = /^[ |]*(but|except|although|though|unless|yet|until|sometimes)\b/.test(t.slice(at + m.length));
      matches.push({ id: hedged ? 'denied-but' : 'denied', level: hedged ? 'ask' : 'soft', kind: hedged ? 'suicide' : 'denied', text: m.trim() });
      return ' ';
    });
  }
  t = t.replace(/\s+/g, ' ');
  for (const r of RULES) {
    const m = t.match(r.re);
    if (m) matches.push({ id: r.id, level: r.level, kind: r.kind, text: m[0].trim() });
  }
  if (!matches.length) return { level: 'none', kind: null, matches };
  matches.sort((a, b) => RANK[b.level] - RANK[a.level] || (a.id === 'death-near-me') - (b.id === 'death-near-me') || KIND_RANK[b.kind] - KIND_RANK[a.kind]);
  return { level: matches[0].level, kind: matches[0].kind, matches };
}

// Phrases the person has already said were a figure of speech are not asked
// about twice. Any new phrase is.
export function scanWith(text, cleared = []) {
  const res = scan(text);
  const left = res.matches.filter((m) => m.level === 'soft' || !cleared.includes(m.id + ':' + m.text));
  if (!left.length) return { level: res.matches.length ? 'soft' : 'none', kind: res.matches.length ? 'heavy' : null, matches: [] };
  return { level: left[0].level, kind: left[0].kind, matches: left };
}

// Wording alone misses too much, so strong feelings are a reason to ask too.
// This runs once per record, whatever the person has written.
const LIMITS = { Hopeless: 50, Empty: 70, Numb: 70, Sad: 85, Lonely: 85, Ashamed: 85, Guilty: 85, Overwhelmed: 85 };
export const feelingsWarrantAsking = (emotions) => emotions.some((e) => e.before >= (LIMITS[e.name] ?? 95));

export const clearKeys = (matches) => matches.map((m) => m.id + ':' + m.text);

export const SOFT_NOTES = {
  heavy: 'This sounds heavy to carry alone. You can talk to someone at any point, not only in an emergency.',
  denied: 'Thanks for saying so plainly. If that changes, or you just want to talk, help is one tap away.',
  bereaved: 'Losing someone this way is a different kind of pain. The people on these lines support those left behind too.',
  loss: 'If this is about losing someone, there may be nothing here to argue with. Grief isn’t a thinking error, and you can talk to someone about it any time.',
  worried: 'If someone you know may be at risk, you can call a crisis line for advice on what to say and do.',
  medical: 'If you have chest pain, trouble breathing or other symptoms that are new or severe, treat it as medical first and call for help.',
  eating: 'Changes in eating like this deserve proper care. A doctor or helpline can point you to it.',
  voices: 'Hearing voices is something a doctor or mental health line can help with. It is worth telling someone.',
};
