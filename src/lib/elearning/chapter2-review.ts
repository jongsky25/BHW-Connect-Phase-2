import {createHash} from 'node:crypto';

// Only match an exact question identity and wording from the reviewed bank.
// These are teaching notes authored later, never grading inputs.
const explanations: Record<string, {key:string; en:string; fil:string}> = {
  "ff8754742bda7a5bdfc2d4ed530b5b4aaee976b94314a19ca6aa27b7acc1dd32": {"key": "prepare-a-response", "en": "Respecting the requested time lets Rosa decide when she can take part.", "fil": "Iginalang ang oras na pinili ni Rosa para siya ang makapagpasya kung kailan makikilahok."},
  "b2c008fee687023c82441363e519573db1765cad647c1678f7ef1fbc006f0973": {"key": "agree-the-next-step", "en": "Naming the first action and who will take it lets Ben check the agreement.", "fil": "Malinaw kay Ben ang kasunduan kapag sinabi kung sino ang unang kikilos at ano ang gagawin."},
  "89c50deec50210a855bf30c69ca3703342bb8525aba5002cfaff551050aca9d7": {"key": "effective-safe-person-centered", "en": "An accurate schedule alone does not remove a physical barrier or address an unheard concern.", "fil": "Kahit tama ang iskedyul, kailangan pa ring ayusin ang daanan at pakinggan ang alalahanin."},
  "97960a82e9f47bbf487cad376f4990de0abd4fd8e4795a93f294a9797a127b69": {"key": "timely-integrated-service", "en": "Coordinate with the team before changing forms so required information is preserved.", "fil": "Makipag-ugnayan muna sa pangkat bago baguhin ang mga form upang manatili ang kailangang impormasyon."},
  "9d83b50e2258bbbe374dbf85e81b1104c225d6c57fdc1436133a44d8b6fa3bda": {"key": "infection-control-levels", "en": "Ventilation helps reduce the buildup of particles in an enclosed room.", "fil": "Nakatutulong ang maayos na daloy ng hangin para mabawasan ang naiipong partikulo sa loob."},
  "773e62a539a29feb1816e02858457c11797febfdfc2dd5a4147f448e1e758e0b": {"key": "cough-etiquette", "en": "Disposing of a tissue leaves the hands to be cleaned after contact with secretions.", "fil": "Matapos itapon ang tissue, linisin ang kamay na nadikitan ng sipon o plema."},
  "21e1d7b4486fdb35bd9db84a3b28f058e51913c758e9d54d5a48d2e24d334060": {"key": "scene-help-referral", "en": "Responders need a location and observable facts to plan their response.", "fil": "Kailangan ng tagatugon ang lokasyon at mga aktuwal na napansin para makapaghanda."},
  "20c1fca792777db9f801ef2ed037d27ed11c7cfa36da60bc8f9085498cd0bdba": {"key": "wounds-bleeding", "en": "The exercise checks that help is called and pressure continues without disturbing the first cloth.", "fil": "Sinusuri sa pagsasanay ang pagpapatawag ng tulong at pagpapanatili ng diin nang hindi inaalis ang unang tela."},
  "98b6debfa051ee6a3f78a91032e186751d18ad514af7d716fdfbd549583c3a71": {"key": "tsaang-gubat", "en": "A shared local name cannot confirm a plant’s identity. Seek qualified advice.", "fil": "Hindi sapat ang lokal na pangalan para matiyak ang halaman. Sumangguni sa kwalipikadong propesyonal."},
  "d804079347c435d5f593b267c2c2daf3495e2a709d8c9fb2877c9e4de384251e": {"key": "niyog-niyogan", "en": "A suspected condition in a child requires assessment. A yard plant has no verified identity or dose.", "fil": "Kailangang masuri ang bata. Hindi tiyak ang uri o dosis ng halamang pinitas sa bakuran."},
  "94b4627a8570fa86ae928e24921804d54f2c4ddf826d3f03308232113a4e1511": {"key": "invite-and-remove-barriers", "en": "Check who can receive messages before choosing a channel that might exclude families.", "fil": "Alamin muna kung sino ang makatatanggap ng mensahe upang walang pamilyang maiwan."},
  "e91b244a6a49ced5b18ddd04cd006f37a2d235eec23600b324ab61aa14033b9e": {"key": "trust-and-core-group", "en": "Clarifying existing responsibilities prevents duplicated work and helps the group agree on roles.", "fil": "Linawin ang kasalukuyang tungkulin upang maiwasan ang dobleng gawain at mapagkasunduan ang mga papel."},
  "d745284e7eaa1c155f10d008c81133385e193fff2635b2316f2f418678ad5cec": {"key": "evacuation-contacts", "en": "A practice map needs local verification before people rely on its routes or shelter locations.", "fil": "Kailangang masuri ng lokal na pangkat ang mapa bago pagkatiwalaan ang mga ruta at silungan."},
  "d8dc7c52441dd234904478746b175e2f2773e2f7dd664aa544b81f5a68a5bc6a": {"key": "bhert-coordination", "en": "Reporting location, needs, action and time helps the next responder continue care.", "fil": "Makapagpapatuloy ang susunod na tagatugon kapag alam ang lugar, pangangailangan, ginawa at oras."},
};

export function chapter2Explanation(id: string | null, prompt: string | null) {
  if (!id || !prompt) return undefined;
  return explanations[createHash('sha256').update(id+'|'+prompt).digest('hex')];
}
