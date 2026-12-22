import type {PracticeCase} from '@/components/elearning/guided-practice';

// The guide selects only its own scene using the first published lesson key.
const scenes: Record<string, PracticeCase> = {
  'services-by-facility': {
    scene: ['Mila needs a service listed on an old poster. What comes first?', 'Kailangan ni Mila ang serbisyong nasa lumang poster. Ano ang uunahin?'],
    options: [['Use the hours on the poster', 'Sundin ang oras sa poster'], ['Verify the service and hours with the facility', 'Kumpirmahin sa pasilidad ang serbisyo at oras']],
    correct: 1, why: ['Confirm who can receive Mila before she spends time and money on travel.', 'Alamin kung sino ang tatanggap kay Mila bago siya gumugol ng oras at pamasahe.'],
  },
  'hepo-role-and-determinants': {
    scene: ['Market vendors missed a morning meeting. How would you plan the next one?', 'Hindi nakadalo sa pulong sa umaga ang mga tindera. Paano mo ihahanda ang susunod?'],
    options: [['Ask about their working hours', 'Alamin ang oras ng trabaho nila'], ['Repeat the invitation for the same time', 'Ulitin ang imbitasyon sa parehong oras']],
    correct: 0, why: ['A work schedule can make a meeting hard to attend. Let the group suggest a time.', 'Maaaring hadlang ang oras ng trabaho. Hayaan silang magmungkahi ng oras.'],
  },
  'nutrition-and-activity-conversation': {
    scene: ['A family says the foods on a sample menu cost too much. What could you ask?', 'Mahal daw ang pagkain sa halimbawang menu. Ano ang puwedeng itanong sa pamilya?'],
    options: [['Which foods are affordable nearby?', 'Ano ang abot-kayang pagkain sa malapit?'], ['Why haven’t you followed the menu?', 'Bakit hindi ninyo sinunod ang menu?']],
    correct: 0, why: ['Start with available choices and bring specific dietary concerns to the nutrition team.', 'Magsimula sa mga mapagpipilian at idulog sa pangkat sa nutrisyon ang partikular na alalahanin.'],
  },
  'environmental-health': {
    scene: ['Two families report a change in the smell of their water. What should the team hear?', 'Napansin ng dalawang pamilya na nagbago ang amoy ng tubig. Ano ang ipaaalam sa pangkat?'],
    options: [['A guess about the cause', 'Hula tungkol sa sanhi'], ['The source, time and reported change', 'Ang pinagmulan, oras at iniulat na pagbabago']],
    correct: 1, why: ['Send specific observations promptly to the sanitation team for verification.', 'Ipaabot agad sa pangkat ng sanitasyon ang mga napansin upang masuri.'],
  },
  'childhood-immunization-follow-up': {
    scene: ['A date on a child’s vaccine card is unreadable. What is the next step?', 'Hindi mabasa ang petsa sa kard ng bakuna ng bata. Ano ang susunod?'],
    options: [['Ask the vaccinator to check the record', 'Ipasuri ang tala sa bakunador'], ['Copy the date from a sibling’s card', 'Kopyahin ang petsa sa kard ng kapatid']],
    correct: 0, why: ['Only the child’s verified record and current guidance can inform the next appointment.', 'Gamitin ang nakumpirmang tala ng bata at kasalukuyang gabay para sa susunod na pagbisita.'],
  },
  'tobacco-control': {
    scene: ['Ben mentions wanting to stop smoking while neighbours are listening. How can you help?', 'Gustong tumigil ni Ben sa paninigarilyo. May mga kapitbahay na nakikinig. Paano ka tutulong?'],
    options: [['Ask neighbours for their opinions', 'Tanungin ang mga kapitbahay'], ['Offer a private conversation', 'Mag-alok ng pribadong pag-uusap']],
    correct: 1, why: ['Let Ben choose where to talk and whether to discuss support services.', 'Hayaan si Ben na pumili kung saan mag-uusap at kung nais niyang malaman ang mga serbisyo.'],
  },
  'mental-wellbeing-and-stigma': {
    scene: ['A resident is afraid of being judged for seeking help. How do you begin?', 'Natatakot ang isang residente na husgahan siya sa paghingi ng tulong. Paano ka magsisimula?'],
    options: [['Suggest a diagnosis', 'Magbigay ng hula sa kondisyon'], ['Listen and ask what help they want', 'Makinig at itanong kung anong tulong ang nais niya']],
    correct: 1, why: ['A respectful conversation can help the person connect with trained support.', 'Ang magalang na pakikipag-usap ay makakatulong sa paglapit sa sinanay na tagapagbigay ng suporta.'],
  },
  'adolescent-srh-and-sti': {
    scene: ['A young person asks about a sensitive service. What should you explain before hearing details?', 'May kabataang nagtatanong tungkol sa sensitibong serbisyo. Ano ang ipaliliwanag bago marinig ang mga detalye?'],
    options: [['Privacy and its limits', 'Ang pagkapribado at mga hangganan nito'], ['That everything will always stay secret', 'Na lahat ay mananatiling lihim anuman ang mangyari']],
    correct: 0, why: ['Explain the local safeguarding rules and offer a safe place to talk.', 'Ipaliwanag ang lokal na patakaran sa pagprotekta at mag-alok ng ligtas na lugar para mag-usap.'],
  },
  'violence-and-safe-referral': {
    scene: ['A resident asks for help but says a call home may be unsafe. What do you check?', 'Humihingi ng tulong ang residente pero maaaring delikado ang pagtawag sa bahay. Ano ang aalamin?'],
    options: [['When the whole family will be there', 'Kung kailan kumpleto ang pamilya'], ['Whether any contact method is safe', 'Kung may ligtas na paraan ng pakikipag-ugnayan']],
    correct: 1, why: ['Prioritise immediate safety and follow the approved protection and referral procedure.', 'Unahin ang agarang kaligtasan at sundin ang aprubadong proseso ng proteksyon at referral.'],
  },
  'bp-measurement-and-handover': {
    scene: ['A practice record has a number without a unit. What should the observer ask for?', 'May bilang na walang yunit sa tala ng pagsasanay. Ano ang hihilingin ng tagamasid?'],
    options: [['Verify the reading and unit with the trainer', 'Tiyakin ang sukat at yunit kasama ng tagapagsanay'], ['Assume the usual unit', 'Ipagpalagay na karaniwang yunit iyon']],
    correct: 0, why: ['The team needs an accurate record. A trainer must observe the practical skill separately.', 'Kailangan ng pangkat ang tumpak na tala. Hiwalay na pagmamasdan ng tagapagsanay ang aktuwal na kasanayan.'],
  },
  'record-purposes-and-privacy': {
    scene: ['Two fictional entries have the same name. What should you do before counting?', 'Magkapangalan ang dalawang kathang-isip na tala. Ano ang gagawin bago magbilang?'],
    options: [['Remove one entry', 'Alisin ang isang tala'], ['Check the permitted identifiers privately', 'Suriin nang pribado ang pinahihintulutang pagkakakilanlan']],
    correct: 1, why: ['Matching names alone cannot establish that the records belong to one person.', 'Hindi sapat ang magkaparehong pangalan para masabing iisa ang tao.'],
  },
  'bhs-services-and-standards': {
    scene: ['The shelf count differs from the practice stock card. What comes first?', 'Magkaiba ang bilang sa estante at sa stock card ng pagsasanay. Ano ang uunahin?'],
    options: [['Recount and flag the difference to the supervisor', 'Bilangin muli at iulat sa tagapangasiwa ang agwat'], ['Change the card to match the shelf', 'Palitan ang tala upang tumugma sa estante']],
    correct: 0, why: ['Preserve the record so the team can trace the difference.', 'Panatilihin ang tala para matunton ng pangkat ang pinagmulan ng agwat.'],
  },
};

export function chapter3Practice(key: string) {
  return Object.hasOwn(scenes, key) ? scenes[key] : undefined;
}
