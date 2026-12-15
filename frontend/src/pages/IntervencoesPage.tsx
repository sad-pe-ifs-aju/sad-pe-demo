import { useEffect, useState } from "react";
import { HistoricoAtendimentos } from "../components/intervencoes/HistoricoAtendimentos";
import { RegistrarAtendimentoForm } from "../components/intervencoes/RegistrarAtendimentoForm";
import { ApiError } from "../services/api";
import {
  buscarHistorico,
  listarIntervencoes,
  type Atendimento,
  type Intervencao,
} from "../services/intervencoes";

type Consulta<T> =
  | { status: "carregando" }
  | { status: "erro"; mensagem: string }
  | { status: "pronto"; dados: T };

function AtendimentoDoAluno({ idAluno, catalogo }: { idAluno: string; catalogo: Intervencao[] }) {
  const [historico, setHistorico] = useState<Consulta<Atendimento[]>>({ status: "carregando" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    buscarHistorico(idAluno, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setHistorico({ status: "pronto", dados });
      })
      .catch((erro) => {
        if (controller.signal.aborted) return;
        setHistorico({
          status: "erro",
          mensagem:
            erro instanceof ApiError && erro.status === 404
              ? "Estudante não encontrado."
              : "Não foi possível consultar o histórico de atendimentos.",
        });
      });
    return () => controller.abort();
  }, [idAluno, tentativa]);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <h2>Estudante #{idAluno}</h2>
        {historico.status === "pronto" && (
          <button
            type="button"
            className="text-button"
            onClick={() => setTentativa((valor) => valor + 1)}
          >
            Atualizar histórico
          </button>
        )}
      </div>
      {historico.status === "carregando" && (
        <p role="status">Carregando histórico de atendimentos…</p>
      )}
      {historico.status === "erro" && (
        <div className="panel p-5">
          <p role="alert">{historico.mensagem}</p>
          <button
            type="button"
            className="button secondary mt-3"
            onClick={() => {
              setHistorico({ status: "carregando" });
              setTentativa((valor) => valor + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {historico.status === "pronto" && (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <HistoricoAtendimentos atendimentos={historico.dados} />
          {catalogo.length > 0 && (
            <RegistrarAtendimentoForm
              idAluno={idAluno}
              catalogo={catalogo}
              onRegistro={(atendimento) =>
                setHistorico((atual) =>
                  atual.status === "pronto"
                    ? { status: "pronto", dados: [atendimento, ...atual.dados] }
                    : atual,
                )
              }
            />
          )}
        </div>
      )}
    </>
  );
}

export function IntervencoesPage({ alunoInicial }: { alunoInicial: string | null }) {
  const [busca, setBusca] = useState(alunoInicial ?? "");
  const [idAluno, setIdAluno] = useState(alunoInicial);
  const [catalogo, setCatalogo] = useState<Consulta<Intervencao[]>>({ status: "carregando" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listarIntervencoes(controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setCatalogo({ status: "pronto", dados });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCatalogo({
            status: "erro",
            mensagem: "Não foi possível carregar o catálogo de intervenções.",
          });
        }
      });
    return () => controller.abort();
  }, [tentativa]);

  const itens = catalogo.status === "pronto" ? catalogo.dados : [];

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Intervenções</h1>
          <p>Consulte o histórico do estudante e registre um atendimento.</p>
        </div>
      </div>

      <section className="panel p-5" aria-label="Catálogo de intervenções">
        <h2>Catálogo de intervenções</h2>
        {catalogo.status === "carregando" && <p role="status">Carregando intervenções…</p>}
        {catalogo.status === "erro" && (
          <>
            <p role="alert">{catalogo.mensagem}</p>
            <button
              type="button"
              className="button secondary mt-3"
              onClick={() => {
                setCatalogo({ status: "carregando" });
                setTentativa((valor) => valor + 1);
              }}
            >
              Tentar novamente
            </button>
          </>
        )}
        {catalogo.status === "pronto" &&
          (itens.length === 0 ? (
            <p>Nenhuma intervenção ativa no catálogo.</p>
          ) : (
            <details className="mt-2">
              <summary className="cursor-pointer text-sm font-semibold">
                Ver intervenções disponíveis
              </summary>
              <ul className="mt-2 grid gap-3 sm:grid-cols-2">
                {itens.map((item) => (
                  <li
                    key={item.idIntervencao}
                    className="rounded-md border border-[#e3e9e6] p-3 text-sm"
                  >
                    <strong>
                      {item.codigo} · {item.nome}
                    </strong>
                    <p className="text-[#486257]">{item.executor}</p>
                    <p className="text-[#486257]">{item.descricaoGatilho}</p>
                  </li>
                ))}
              </ul>
            </details>
          ))}
      </section>

      <form
        className="panel mt-4 flex flex-wrap items-end gap-3 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!event.currentTarget.reportValidity()) return;
          setIdAluno(busca.trim().replace(/^0+(?=\d)/, ""));
        }}
      >
        <label className="grid gap-1 text-sm font-semibold">
          Identificador do estudante
          <input
            inputMode="numeric"
            pattern="[0-9]{1,19}"
            maxLength={19}
            required
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            className="min-h-11 rounded-md border border-[#81978b] px-3"
          />
        </label>
        <button type="submit" className="button secondary">
          Consultar histórico
        </button>
      </form>

      {idAluno && <AtendimentoDoAluno key={idAluno} idAluno={idAluno} catalogo={itens} />}
    </>
  );
}
