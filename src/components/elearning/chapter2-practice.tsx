import {GuidedPractice, type PracticeCase} from './guided-practice';

const cases: PracticeCase[] = [
  {scene:['Rina asks to talk later. What should the BHW do?', 'Gustong makipag-usap ni Rina mamaya. Ano ang gagawin ng BHW?'],
    options:[['Finish the interview now','Tapusin ngayon ang panayam'], ['Agree on a suitable time','Magkasundo sa oras na maginhawa']],
    correct:1, why:['A visit requires permission. Confirm the time with Rina.', 'Kailangan ang pahintulot. Kumpirmahin kay Rina ang oras.']},
  {scene:['People in the queue can hear a private conversation. What should you look for?', 'Naririnig ng mga nakapila ang pribadong usapan. Ano ang dapat mong hanapin?'],
    options:[['A more private place','Mas pribadong lugar'], ['A shorter interview in the queue','Mas maikling panayam sa pila']],
    correct:0, why:['Even a brief conversation can expose private details.', 'Kahit maikling usapan ay maaaring maglantad ng pribadong detalye.']},
  {scene:['In a hand hygiene demonstration, the observer missed the first step. What can be recorded?', 'Sa demonstrasyon ng paglilinis ng kamay, hindi nakita ng tagamasid ang unang hakbang. Ano ang maitatala?'],
    options:[['All steps were shown','Naipakita ang lahat'], ['Only the steps seen','Ang mga nakitang hakbang lamang']],
    correct:1, why:['Ask for another demonstration to check missing evidence.', 'Magpaulit ng demonstrasyon para makita ang kulang.']},
  {scene:['In a road exercise, vehicles are still moving. The learner wants to approach. What comes first?', 'Sa pagsasanay sa kalsada, gumagalaw pa ang mga sasakyan. Lalapit na ang mag-aaral. Ano ang uunahin?'],
    options:[['Start timing the response','Simulan ang pag-oras'], ['Pause and check scene safety','Huminto at suriin ang kaligtasan ng lugar']],
    correct:1, why:['Stop an unsafe exercise before continuing. Use a safe simulated location.', 'Itigil muna ang delikadong gawain. Gumamit ng ligtas na lugar para sa pagsasanay.']},
  {scene:['A trainee brings a plant from home to a card exercise. Which material should be used?', 'Nagdala ng halaman mula sa bahay ang kalahok. Ano ang gagamitin sa pagsasanay?'],
    options:[['The approved study card','Ang aprubadong kard'], ['The plant for a taste test','Ang halaman para tikman']],
    correct:0, why:['The exercise checks use of references. It cannot confirm a specimen or authorize treatment.', 'Paggamit ng sanggunian ang sinusuri. Hindi nito mapatutunayan ang halaman o pahihintulutan ang paggamot.']},
  {scene:['Only two of ten families saw a message online. How can the team improve reach?', 'Dalawa lang sa sampung pamilya ang nakakita ng mensahe online. Ano ang magagawa ng pangkat?'],
    options:[['Ask families which other channels work','Itanong sa mga pamilya kung paano pa sila maaabot'], ['Send the same post again','Ulitin ang parehong post']],
    correct:0, why:['Check access with those missed before choosing another method.', 'Alamin muna kung paano maaabot ang mga hindi nakatanggap.']},
  {scene:['A practice map marks a shelter. Who should verify it before use?', 'May markang silungan sa mapa ng pagsasanay. Sino ang dapat magpatunay bago gamitin ito?'],
    options:[['The exercise participants alone','Mga kalahok lamang'], ['Local disaster and health teams','Mga lokal na pangkat sa sakuna at kalusugan']],
    correct:1, why:['A practice map cannot confirm a safe route or an open shelter.', 'Hindi patunay ang mapa sa pagsasanay na ligtas ang ruta o bukas ang silungan.']},
];

export function Chapter2Practice({locale}: {locale:string}) {
  return <GuidedPractice locale={locale} chapter={2} cases={cases}/>;
}
