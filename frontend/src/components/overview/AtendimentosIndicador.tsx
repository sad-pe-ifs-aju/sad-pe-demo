import type { IndicadoresComplementares } from "../../services/api";

export function AtendimentosIndicador({
  dados,
}: {
  dados: IndicadoresComplementares["atendimentos"];
}) {
  const { totalRegistros, porSituacao, porResultado, taxaMelhora } = dados;
  const { comMelhora, denominador, taxaPct } = taxaMelhora;

  return (
    <section className="rounded-xl border border-[#e3e9e6] p-4">
      <h3 className="font-semibold">Atendimentos</h3>
      <p className="text-sm text-[#486257]">Acumulado de todos os períodos</p>
      {totalRegistros === 0 ? (
        <p className="mt-3 text-sm text-[#486257]">Sem atendimentos registrados</p>
      ) : (
        <>
          <p className="mt-3 font-semibold">{totalRegistros.toLocaleString("pt-BR")} registros</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {[
              { titulo: "Por situação", contagens: porSituacao },
              { titulo: "Por resultado", contagens: porResultado },
            ].map(({ titulo, contagens }) => (
              <div key={titulo}>
                <h4 className="mb-1 text-sm font-semibold">{titulo}</h4>
                <dl className="space-y-1 text-sm text-[#486257]">
                  {contagens.map(({ descricao, total }) => (
                    <div key={descricao} className="flex justify-between gap-2">
                      <dt>{descricao}</dt>
                      <dd>{total.toLocaleString("pt-BR")}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
          <div className="mt-4 border-t border-[#e3e9e6] pt-3">
            <h4 className="text-sm font-semibold">Proporção com melhora</h4>
            <p className="mt-1 text-sm text-[#486257]">
              {denominador === 0 || taxaPct === null
                ? "Sem dados para calcular a taxa."
                : `${taxaPct.toLocaleString("pt-BR")}% · ${comMelhora.toLocaleString("pt-BR")} de ${denominador.toLocaleString("pt-BR")} atendimentos concluídos com resultado avaliado.`}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
