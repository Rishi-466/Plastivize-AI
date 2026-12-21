// Questions about the app itself, for scripts/eval_help.ts and tests/help.test.ts. HELP_Q was written before any help
// notes were added; HELP_HELD after they were tuned (scored once). Each is labelled with the note that should answer it.
export const HELP_Q: [string, string][] = [
  ['does plastivize work offline', 'offline'],
  ['how do I delete all my data', 'your-data'],
  ['how can I report a bug', 'report'],
  ['do I need to make an account', 'accounts'],
  ['is plastivize free to use', 'accounts'],
  ['how accurate is the plastic scanner', 'accuracy'],
  ['why does the scanner say probably', 'unsure'],
  ['can it recognise number 7 plastics', 'limits'],
  ['what languages does the app support', 'languages'],
  ['can I talk to the chat with my voice', 'voice'],
  ['does the app send my photos to a server', 'privacy'],
  ['how do I download my data', 'your-data'],
  ['how are eco points earned', 'points'],
  ['are eco points worth real money', 'points'],
  ['where does the globe data come from', 'globe'],
  ['how does the footprint calculator work', 'calculator'],
  ['can I install plastivize on my phone', 'offline'],
  ['does this app use chatgpt or some other AI', 'ai'],
  ['what happens when the scanner is not sure', 'unsure'],
  ['who made plastivize', 'author'],
];
// Written after the notes were tuned on HELP_Q, and scored once.
export const HELP_HELD: [string, string][] = [
  ['will the scanner still work on a plane with no signal', 'offline'],
  ['I want to wipe my eco points and start again', 'your-data'],
  ['where do I send a bug report', 'report'],
  ['is there a login', 'accounts'],
  ['what percentage of scans are correct', 'accuracy'],
  ['why did it ask me which plastic it is', 'unsure'],
  ['can the scanner tell me if something is glass', 'limits'],
  ['can I switch the menus to tamil', 'languages'],
  ['will it speak the answer to me', 'voice'],
  ['is there an llm behind the chat', 'ai'],
];
export const HELP_OFF = ['what is the weather in Paris today', 'write me a poem about the sea', 'who won the cricket match yesterday', 'how do I bake a chocolate cake'];
