import type { IndicadoresComplementares } from "../../services/api";

export function FrequenciaIndicador({
  dados,
}: {
  dados: IndicadoresComplementares["frequenciaFilaAtual"];
}) {
  const {
    anoLetivo,
    frequenciaPonderadaMediaPct,
    estudantesComDados,
    estudantesNaFila,
    coberturaPct,
  } = dados;

  return (
    <section className="rounded-xl border border-[#e3e9e6] p-4">
      <h3 className="font-semibold">Frequência média ponderada da fila atual</h3>
      {anoLetivo !== null && (
        <p className="text-sm text-[#486257]">Ano letivo da execução: {anoLetivo}</p>
      )}
      {estudantesNaFila === 0 ? (
        <p className="mt-3 text-sm text-[#486257]">Nenhum estudante na fila atual.</p>
      ) : (
        <>
          <p className="mt-3 font-semibold">
            {frequenciaPonderadaMediaPct === null
              ? "Sem dados de frequência"
              : `${frequenciaPonderadaMediaPct.toLocaleString("pt-BR")}%`}
          </p>
          <p className="mt-1 text-sm text-[#486257]">
            Cobertura: {estudantesComDados.toLocaleString("pt-BR")} de{" "}
            {estudantesNaFila.toLocaleString("pt-BR")} estudantes na fila
            {coberturaPct !== null && ` (${coberturaPct.toLocaleString("pt-BR")}%)`}.
          </p>
        </>
      )}
    </section>
  );
}
