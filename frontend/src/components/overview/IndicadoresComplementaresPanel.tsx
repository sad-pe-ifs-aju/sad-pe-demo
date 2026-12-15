import { useEffect, useState } from "react";
import { fetchIndicadoresComplementares, type IndicadoresComplementares } from "../../services/api";
import { AtendimentosIndicador } from "./AtendimentosIndicador";
import { FrequenciaIndicador } from "./FrequenciaIndicador";

type Estado =
  | { status: "carregando" }
  | { status: "erro" }
  | { status: "pronto"; dados: IndicadoresComplementares };

export function IndicadoresComplementaresPanel() {
  const [estado, setEstado] = useState<Estado>({ status: "carregando" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchIndicadoresComplementares(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setEstado({ status: "pronto", dados });
      })
      .catch(() => {
        if (!controller.signal.aborted) setEstado({ status: "erro" });
      });
    return () => controller.abort();
  }, [tentativa]);

  return (
    <section className="panel mt-5" aria-labelledby="indicadores-complementares">
      <div className="panel-heading">
        <h2 id="indicadores-complementares">Indicadores complementares</h2>
      </div>
      {estado.status === "carregando" && (
        <p role="status" className="px-5 pb-5 text-sm text-[#486257]">
          Carregando indicadores complementares…
        </p>
      )}
      {estado.status === "erro" && (
        <div className="px-5 pb-5">
          <p role="alert" className="text-sm text-red-700">
            Não foi possível carregar os indicadores complementares.
          </p>
          <button
            type="button"
            className="button secondary mt-3"
            onClick={() => {
              setEstado({ status: "carregando" });
              setTentativa((valor) => valor + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {estado.status === "pronto" && (
        <div className="grid gap-4 px-5 pb-5 lg:grid-cols-2">
          <FrequenciaIndicador dados={estado.dados.frequenciaFilaAtual} />
          <AtendimentosIndicador dados={estado.dados.atendimentos} />
        </div>
      )}
    </section>
  );
}
