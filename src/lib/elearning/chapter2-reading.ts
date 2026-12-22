import passages from './chapter2-passages.json';
import {type ManualSection} from './chapter1-manual-reference';

// Resolve one lesson on the server. Never send the chapter inventory to the reader.
type Entry = [section: string, label: string, fil: string, en: string, topicPages?: number[]];
const lessons: Record<string, Entry> = {
  'prepare-a-response': ['2.1', 'Permission', 'Pahintulot. Magtanong muna kung puwedeng makipag-usap at igalang ang sagot.', 'Ask whether the person is willing to talk and respect their answer.'],
  'listen-and-clarify': ['2.1', 'Summarize', 'Ibuod. Sabihin sa sarili mong salita ang pangunahing narinig mo at itanong kung tama ito.', 'Repeat the main concern in your own words and check that you understood.'],
  'agree-the-next-step': ['2.1', 'Follow-up', 'Balikan ang napag-usapan. Linawin kung sino ang kikilos at kailan kayo muling mag-uusap.', 'Agree on who will act and when you will check back together.'],
  'report-and-reflect': ['2.1', 'Handover', 'Pagpasa ng mahahalagang detalye sa tamang kasamahan para maituloy ang tulong.', 'Share the necessary facts with the appropriate colleague so support can continue.'],
  'effective-safe-person-centered': ["2.2", "Person-centred", "Iayon sa tao. Alamin ang mahalaga sa kanya at pakinggan ang sagot.", "Ask what matters to the person and make room for their answer."],
  'privacy-and-inclusion': ["2.2", "Privacy", "Pagkapribado. Gumamit ng lugar kung saan walang ibang makakarinig ng usapan.", "Choose a place where others cannot overhear a private conversation."],
  'timely-integrated-service': ["2.2", "Integrated service", "Magkaugnay na serbisyo. Pag-ugnayin ang mga hakbang para hindi paulit-ulit ang paghingi ng impormasyon.", "Connect service steps so people do not have to repeat the same information."],
  'seven-s-improvement': ["2.2", "Sustain", "Panatilihin. Isama sa araw-araw na gawain ang pag-aayos at pagtingin kung ligtas ang lugar.", "Make tidying and checking for hazards part of the daily routine."],
  'infection-routes': ["2.3.1", "Transmission", "Pagkalat. Ang paraan ng paglipat ng mikrobyo mula sa pinagmulan nito.", "How germs travel from their source."],
  'infection-control-levels': ["2.3.2", "Control", "Hakbang para mabawasan ang panganib ng pagkalat sa isang lugar.", "A measure that reduces the risk of spread in a setting."],
  'hand-hygiene': ["2.3.3", "Hand hygiene", "Paglilinis ng kamay. Sa pagsasanay, ipakita ang mga hakbang at ipasuri sa tagapagsanay.", "Keeping hands clean. Demonstrate the steps for a trainer to check."],
  'cough-etiquette': ["2.3.4", "Cough etiquette", "Mga nakagawian para maprotektahan ang iba kapag umuubo o bumabahing.", "Habits that protect people nearby when someone coughs or sneezes."],
  'food-water-sanitation': ["2.3.5", "Sanitation", "Pagpapanatiling malinis at ligtas ng tubig, pagkain at paligid.", "Keeping food, water and surroundings clean and safe."],
  'bhs-ipc-policies': ["2.3.6", "IPC", "Pag-iwas at pagkontrol sa impeksiyon. Alamin ang kasalukuyang patakaran sa inyong health station.", "Infection prevention and control. Check the current rules at your health station."],
  'ipc-monitor-and-improve': ["2.3.6", "Monitoring", "Regular na pagtingin kung nasusunod ang napagkasunduan at kung ano ang kailangan pang ayusin.", "Checking regularly what is being done and what still needs attention."],
  'scene-help-referral': ["2.4", "Referral", "Pag-uugnay sa tamang serbisyong pangkalusugan para maipagpatuloy ang pangangalaga.", "Connecting someone to the right health service for further care.", [38]],
  'child-danger-signs': ["2.4", "Danger sign", "Palatandaang kailangang humingi agad ng tulong sa propesyonal na pangkalusugan.", "A warning that professional help is needed urgently.", [39]],
  'child-cough-breathing': ["2.4", "Breathing difficulty", "Hirap sa paghinga. Iulat ang napansin nang walang hula sa sanhi.", "Trouble breathing. Report what you observed without guessing the cause.", [39]],
  'diarrhea-dehydration': ["2.4", "Dehydration", "Kakulangan ng tubig sa katawan. Ipaalam ang mga napansing pagbabago sa health worker.", "When the body has too little fluid. Report observed changes to the health worker.", [40]],
  'convulsion-response': ["2.4", "Convulsion", "Kombulsyon. Biglaang paggalaw o paninigas ng katawan na hindi makontrol.", "Sudden movements or stiffening that a person cannot control.", [41]],
  'shock-loss-consciousness': ["2.4", "Responsiveness", "Pagtugon. Ilarawan sa tumutulong kung tumutugon ang tao kapag kinakausap.", "Whether someone responds when spoken to. Describe this to the responder.", [41]],
  'cpr-bls-orientation': ["2.4", "BLS", "Basic life support. Mga kasanayang kailangang ituro at suriin ng kwalipikadong tagapagsanay.", "Basic life support. These skills require instruction and assessment by a qualified trainer.", [42]],
  'drowning-response': ["2.4", "Water rescue", "Pagsagip sa tubig. Sa pagsasanay, tukuyin kung sino ang bihasang tagasagip.", "Rescue from water. In the exercise, identify the trained rescuer.", [43]],
  'poisoning-response': ["2.4", "Exposure", "Pagkalantad. Itala kung anong sangkap ang posibleng nakasalamuha at kailan.", "Contact with a substance. Record what the substance might have been and when contact occurred.", [43]],
  'wounds-bleeding': ["2.4", "Bleeding", "Pagdurugo. Ilarawan ang nakita at anong tulong na ang naitawag.", "Loss of blood. Describe what you saw and which help has been called.", [43, 44]],
  'fracture-dislocation': ["2.4", "Fracture", "Bali sa buto. Ang pinsalang pinaghihinalaan ay kailangan pang masuri ng propesyonal.", "A broken bone. A suspected injury needs professional assessment.", [45]],
  'insect-bites-stings': ["2.4", "Sting", "Turok ng insekto. Iulat kung kailan nangyari at kung ano ang nagbago pagkatapos.", "An injury from an insect’s stinger. Report the time and subsequent changes.", [46]],
  'snakebite-response': ["2.4", "Urgent transport", "Agarang pagdadala sa pagamutan. Alamin kung sinong lokal na tagatugon ang tatawagan.", "Getting someone to care quickly. Identify the local responder to contact.", [46]],
  'burn-response': ["2.4", "Burn", "Paso. Sa pagsasanay, ilarawan ang sanhi at bahaging naapektuhan.", "An injury such as a burn from heat. In practice, describe the cause and affected area.", [46]],
  'choking-response': ["2.4", "Choking", "Pagkabulon. Ang pagsasanay ng pisikal na hakbang ay sa manikin lamang kasama ang tagapagsanay.", "An obstructed airway. Practise physical techniques only with a trainer and a manikin.", [47]],
  'chest-pain-referral': ["2.4", "Chest pain", "Pananakit ng dibdib. Ipaabot agad ang reklamo sa tagatugon nang walang sariling pagsusuri sa sanhi.", "Pain in the chest. Promptly relay the concern to a responder without diagnosing it.", [48]],
  'first-aid-kit': ["2.4", "Inventory", "Talaan ng laman ng kit, bilang ng gamit at petsa ng pagkapaso ng bisa.", "A list of supplies, quantities and expiry dates.", [48]],
  'incident-handover': ["2.4", "Handover", "Pagpasa ng impormasyon. Kumpirmahin kung sino ang tumanggap ng ulat at anong oras.", "Passing on information. Confirm who received the report and when.", [38]],
  'plant-scope-identification': ["2.5", "Identification", "Pagkilala sa halaman. Maaaring iisa ang lokal na tawag sa magkaibang halaman.", "Establishing which plant it is. Different plants can share a local name.", [48, 49, 50, 51]],
  'akapulko': ["2.5", "Reference card", "Kard na may impormasyon tungkol sa Akapulko. Hindi ito patunay ng pagkakakilanlan ng aktuwal na halaman.", "A study card about Akapulko cannot verify a real specimen.", [48]],
  'ampalaya': ["2.5", "Interaction", "Maaaring magbago ang epekto ng iniinom na gamot dahil sa ibang sangkap. Itanong ito sa health professional.", "Another substance may change how a medicine works. Ask a health professional.", [49]],
  'bawang': ["2.5", "Supplement", "Karagdagang produkto. Isama ito sa listahan ng iniinom na ipapaalam sa clinician.", "An additional product to include when telling a clinician what someone takes.", [49]],
  'bayabas': ["2.5", "Infection", "Impeksiyon. Ang sugat na may nana ay kailangang ipasuri sa health professional.", "An infection can affect a wound. A wound with pus needs professional assessment.", [49]],
  'lagundi': ["2.5", "Warning sign", "Babala. Ang hirap sa paghinga ay nangangailangan ng agarang tulong.", "A sign of danger. Difficulty breathing requires urgent help.", [49]],
  'niyog-niyogan': ["2.5", "Dose", "Dami ng gamot. Ang pagkilala sa pangalan ng halaman ay hindi pahintulot para magbigay ng dosis.", "An amount of medicine. Knowing a plant name does not authorize dosing.", [50]],
  'sambong': ["2.5", "Urinary symptoms", "Mga nararamdaman kapag umiihi. Iulat ang eksaktong reklamo ng tao sa clinician.", "Symptoms when passing urine. Relay the person’s own description to the clinician.", [50]],
  'tsaang-gubat': ["2.5", "Local name", "Pangalan sa komunidad. Maaaring magkaiba ang tinutukoy na halaman sa ibang lugar.", "A name used locally may refer to different plants in other places.", [51]],
  'ulasimang-bato': ["2.5", "Alternative name", "Iba pang tawag. Ang pangalang pansit-pansitan ay makikita rin sa sanggunian para sa Ulasimang Bato.", "Another name. The manual also lists pansit-pansitan for Ulasimang Bato.", [51]],
  'yerba-buena': ["2.5", "Symptom", "Sintomas. Ang sakit na nararamdaman ay reklamo ng tao at kailangan pang alamin ang sanhi.", "Something the person feels. The cause of pain still needs assessment.", [51]],
  'plant-integrated-practice': ["2.5", "Scope of practice", "Hangganan ng tungkulin. Alamin kung alin ang sakop ng iyong pagsasanay at alin ang ipapasa sa propesyonal.", "The limits of your role. Recognize what your training covers and when to refer.", [48, 49, 50, 51]],
  'community-issue': ["2.6", "Mobilization", "Pagkilos ng komunidad. Isali ang mga apektado sa pagpili ng problemang aaksyunan.", "Bringing a community together to act on a concern chosen with those affected."],
  'invite-and-remove-barriers': ["2.6", "Barrier", "Hadlang sa pakikilahok, gaya ng oras ng pulong o kawalan ng internet.", "Something that prevents participation, such as meeting time or lack of internet access."],
  'trust-and-core-group': ["2.6", "Core group", "Maliit na pangkat na tutulong sa pag-uugnay ng mga gawain ng komunidad.", "A small team that helps coordinate community activities."],
  'community-action-followup': ["2.6", "Follow-up", "Pagbalik sa napagkasunduan para tingnan ang resulta at ang susunod na gawain.", "Checking back on an agreement to see what happened and what comes next."],
  'hazards-capacities': ["2.7.1", "Capacity", "Kakayahan at mga mapagkukunan ng komunidad sa panahon ng panganib.", "Skills and resources a community can draw on during a hazard."],
  'evacuation-contacts': ["2.7.1", "Evacuation", "Paglikas. Tiyakin sa lokal na awtoridad ang kasalukuyang ruta at lugar na pupuntahan.", "Moving to safety. Confirm current routes and destinations with local authorities."],
  'go-bag-e-balde': ["2.7.1", "Go bag", "Bag na nakahanda para sa paglikas. Iayon ang laman sa pangangailangan ng pamilya.", "A bag packed for evacuation with the household’s needs in mind."],
  'bhert-coordination': ["2.7.4", "BHERT", "Barangay Health Emergency Response Team. Kumpirmahin kung sino ang kasalukuyang namumuno.", "Barangay Health Emergency Response Team. Confirm who is currently leading it."],
  'essential-health-packages': ["2.7.5", "Essential services", "Mga serbisyong kailangang magpatuloy kahit may sakuna, gaya ng malinis na tubig.", "Services people still need during a disaster, such as access to clean water."],
  'disaster-tabletop': ["2.7.1+2.7.4+2.7.5", "Tabletop exercise", "Pagsasanay sa pag-uusap. Gumamit ng kathang-isip na pangyayari para subukan ang plano.", "A discussion exercise that uses a fictional event to test a plan."],
};

export function chapter2Reading(key: string) {
  if (!Object.hasOwn(lessons, key)) return undefined;
  const [section, label, fil, en, topicPages] = lessons[key];
  const sections = section.split('+').map(id => (passages as Record<string, ManualSection>)[id]);
  return {term: {label, fil, en}, sections, topicPages};
}
