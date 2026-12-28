/* ============================================================
   The words. Volumes open at an amount of Knowledge and make every
   shelf a tenth faster, for good. Letters come from Sentiment.
   ============================================================ */

export const VOLUMES = [
    { at: 1e3,  title: 'On arriving',            text: 'You came in with nothing. Veritasan did not ask your name. He handed you a lamp and pointed at the shelves.' },
    { at: 1e4,  title: 'On Resource',            text: 'He carries books here from every corner of the world. He has never read one. He says that is what you are for.' },
    { at: 1e7,  title: 'On the Medic',           text: 'She mends torn pages and tired readers. Lately she looks at you a little longer than the others.' },
    { at: 1e10, title: 'On finding things',      text: 'The Guardian of the Archives knows where every volume is. She will not tell you. Looking, she says, is most of it.' },
    { at: 1e12, title: '',                       text: '', blank: true },
    { at: 1e14, title: 'On the gods',            text: 'The Priestess says the gods are older than the Archive. Veritasan says two of them are older than the rest, and were friends once.' },
    { at: 1e16, title: 'On a generous friend',   text: 'Some of these books are dated next year. A friend dropped them off, Veritasan says. The friend has already seen how you get on with them.' },
    { at: 1e18, title: 'On the only law',        text: 'Syntinomos wrote one rule for all of Sagacity: nothing may be forgotten. The volume with no title is filed under exceptions.' },
    { at: 1e21, title: 'On the back door',       text: 'The Warrior has never fought anybody. He stands at the door that is always cold, and he asks you to speak quietly near it.' },
    { at: 1e24, title: 'On being asked',         text: 'Veritasan asked what you have learned. You talked until the lamp went out. He looked proud, and then he looked sorry.' },
    { at: 1e27, title: 'On leaving',             text: 'There is a road south, and somebody singing at the far end of it. The Leader holds the gate open. He will not say what happens to the shelves.' },
];

/* Read when you have left Sagacity this many times. */
export const LETTERS = [
    { ended: 1,  text: 'Sentira is smaller than you expected. Call me Senti, she says, and asks what you brought. You had something. You cannot remember what.' },
    { ended: 2,  text: 'She stops halfway through a song. Did something just end, she asks. Then she laughs, and starts again from the beginning.' },
    { ended: 4,  text: 'She is the youngest of them. She once tried to make a whole town happy, and it rained for a month. She is getting better, she says.' },
    { ended: 7,  text: 'She has a friend made of light, and the friend has a brother. He does not visit. Senti has knitted him a scarf anyway.' },
    { ended: 11, text: 'You walk in and she is already crying. She cannot say why. It is always just before you arrive.' },
    { ended: 16, text: 'She and the god of wit once planted a tree together. It is a very good tree. Lately it has been dropping leaves out of season.' },
    { ended: 24, text: 'She asks how many times you have been here. You say a number. She counts on her fingers, runs out, and holds your hand instead.' },
    { ended: 35, text: 'Somebody has been leaving footprints by her door, very neat ones, all pointing away. She thinks he is shy.' },
    { ended: 50, text: 'If you ever meet him, she says, the one who tidies up after everything, will you tell him thank you? Nobody does.' },
];

export const volumesRead = (everMost) => VOLUMES.filter((one) => everMost.gte(one.at)).length;


/* What each of the Syntis says when they join, and what they say once a
   world has ended. They are not supposed to remember. */
export const VOICES = {
    resource:  { first: 'I found these on the road. Some of them might even be for you.', again: 'You again. I mean, hello.' },
    medic:     { first: 'Sit down. The shelves will still be there.',                     again: 'You look tired, for somebody who has just arrived.' },
    archivist: { first: 'I have moved something. Tell me when you see it.',               again: 'You are getting faster at this. Have you done it before?' },
    priestess: { first: 'Give it gladly or not at all.',                                  again: 'I have said a prayer for you. I do not know why I knew the name.' },
    law:       { first: 'Choose one. The others will complain, and that is allowed.',     again: 'You are in the register twice. I have decided not to ask.' },
    warrior:   { first: 'Stand with me for a minute. Touch nothing.',                     again: 'It was colder the last time you left.' },
    leader:    { first: 'Nobody here works alone.',                                       again: 'Welcome back. I am not supposed to say that.' },
};
