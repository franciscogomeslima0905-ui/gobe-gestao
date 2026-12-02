import { useEffect, useState } from 'react';
import { SITE } from '../../config/site';
import { buscarCardapioSistema } from '../../utils/sistema';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const SEM_ENTREGA = []; // dias sem entrega (getDay: 0 = domingo). Hoje: entrega todos os dias

/** Data de hoje (AAAA-MM-DD) no horário de Tramandaí - RS */
const hojeISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: SITE.fusoHorario }).format(new Date());

const somarDias = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const diaSemana = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Sem o sistema: próximo dia de entrega a partir de amanhã (1 dia de antecedência) */
function calcularLocal() {
  let d = somarDias(hojeISO(), 1);
  while (SEM_ENTREGA.includes(diaSemana(d))) d = somarDias(d, 1);
  return d;
}

/** Selo "Próxima entrega: sábado, 29/11 · peça até sexta" */
export default function ProximaEntrega({ className = '' }) {
  const [data, setData] = useState(calcularLocal);

  useEffect(() => {
    // O sistema também sabe quais dias já estão lotados
    buscarCardapioSistema().then((d) => {
      const livre = d?.dias.find((x) => !x.full);
      if (livre?.date) setData(String(livre.date).slice(0, 10));
    });
  }, []);

  const hoje = hojeISO();
  const limite = somarDias(data, -1);
  const pecaAte = limite === hoje ? 'hoje' : limite === somarDias(hoje, 1) ? 'amanhã' : DIAS[diaSemana(limite)];
  const quando = data === somarDias(hoje, 1) ? 'amanhã' : DIAS[diaSemana(data)];

  return (
    <p
      role="status"
      className={`inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full bg-[#E6E4E1] px-4 py-2 text-[13px] font-semibold text-[#2B2B2B] ${className}`}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22A55B] opacity-60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#22A55B]" />
      </span>
      Próxima entrega: {quando}, {ddmm(data)}
      <span className="font-normal text-[#5E5E5E]">· peça até {pecaAte}</span>
    </p>
  );
}
