const HASHTAG_DATABASE: Record<string, string[]> = {
  ciberseguridad: ['#Ciberseguridad', '#SeguridadInformatica', '#ProteccionDeDatos', '#SistekHonduras', '#TecnologiaHN', '#HackingEtico'],
  cloud: ['#CloudComputing', '#Nube', '#MigracionCloud', '#SistekHonduras', '#TecnologiaHN', '#AWS', '#Azure'],
  redes: ['#Redes', '#InfraestructuraTI', '#Networking', '#SistekHonduras', '#TecnologiaHN', '#Conectividad'],
  soporte: ['#SoporteTecnico', '#HelpDesk', '#ITSupport', '#SistekHonduras', '#TecnologiaHN', '#ServicioTecnico'],
  pymes: ['#PYME', '#PequenasEmpresas', '#EmprendimientoHN', '#SistekHonduras', '#TecnologiaHN', '#Digitalizacion'],
  innovacion: ['#Innovacion', '#TransformacionDigital', '#FuturoDigital', '#SistekHonduras', '#TecnologiaHN', '#TechTrends'],
  honduras: ['#Honduras', '#TecnologiaHN', '#EmpresasHonduras', '#SistekHonduras', '#HechoEnHonduras', '#SPS', '#TGU'],
  default: ['#SistekHonduras', '#TecnologiaHN', '#Innovacion', '#EmpresasHonduras', '#TechHN', '#SolucionesTI'],
};

export class HashtagsService {
  suggest(topic: string): { topic: string; hashtags: string[] } {
    const normalized = topic.toLowerCase().trim();
    let hashtags = HASHTAG_DATABASE.default;

    for (const [key, tags] of Object.entries(HASHTAG_DATABASE)) {
      if (normalized.includes(key) || key.includes(normalized)) {
        hashtags = [...new Set([...tags, ...HASHTAG_DATABASE.default])];
        break;
      }
    }

    return { topic, hashtags: hashtags.slice(0, 8) };
  }
}

export const hashtagsService = new HashtagsService();
