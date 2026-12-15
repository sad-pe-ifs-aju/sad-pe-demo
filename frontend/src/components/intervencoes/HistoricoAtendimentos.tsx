import type { Atendimento } from "../../services/intervencoes";

const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });

export function HistoricoAtendimentos({ atendimentos }: { atendimentos: Atendimento[] }) {
  return (
    <section className="panel p-5" aria-label="Histórico de atendimentos">
      <h2>Histórico de atendimentos</h2>
      {atendimentos.length === 0 ? (
        <p className="mt-2 text-sm text-[#486257]">
          Sem atendimentos registrados para este estudante.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#e3e9e6]">
          {atendimentos.map((atendimento) => (
            <li key={atendimento.idAtendimento} className="py-3">
              <h3 className="font-semibold">
                {atendimento.codigoIntervencao} · {atendimento.intervencao}
              </h3>
              <p className="text-sm text-[#486257]">{atendimento.executor}</p>
              <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-semibold">Início</dt>
                  <dd>
                    <time dateTime={atendimento.dataInicio}>
                      {data.format(new Date(atendimento.dataInicio))}
                    </time>
                  </dd>
                </div>
                {atendimento.dataFim && (
                  <div>
                    <dt className="font-semibold">Conclusão</dt>
                    <dd>
                      <time dateTime={atendimento.dataFim}>
                        {data.format(new Date(atendimento.dataFim))}
                      </time>
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="font-semibold">Situação</dt>
                  <dd>{atendimento.situacao}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Resultado</dt>
                  <dd>{atendimento.resultado}</dd>
                </div>
              </dl>
              {atendimento.observacao && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm">
                  {atendimento.observacao}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
