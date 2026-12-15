import { useState, type FormEvent } from "react";
import { ApiError } from "../../services/api";
import {
  registrarAtendimento,
  type Atendimento,
  type Intervencao,
} from "../../services/intervencoes";

export function RegistrarAtendimentoForm({
  idAluno,
  catalogo,
  onRegistro,
}: {
  idAluno: string;
  catalogo: Intervencao[];
  onRegistro: (atendimento: Atendimento) => void;
}) {
  const [idIntervencao, setIdIntervencao] = useState("");
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [registrado, setRegistrado] = useState(false);
  const intervencao = catalogo.find((item) => String(item.idIntervencao) === idIntervencao);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!intervencao || salvando) return;
    setSalvando(true);
    setErro("");
    setRegistrado(false);
    try {
      const atendimento = await registrarAtendimento(
        idAluno,
        intervencao.idIntervencao,
        observacao,
      );
      onRegistro(atendimento);
      setIdIntervencao("");
      setObservacao("");
      setRegistrado(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErro(
          "A intervenção selecionada não está mais disponível. Consulte o catálogo novamente.",
        );
      } else if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
        setErro("Confira o identificador do estudante, a intervenção e o tamanho da observação.");
      } else {
        setErro(
          "Não foi possível confirmar o registro. Confira o histórico antes de tentar novamente.",
        );
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="panel p-5" aria-label="Registrar atendimento">
      <h2>Registrar atendimento</h2>
      <form className="mt-4 grid gap-3" onSubmit={enviar}>
        <label className="grid gap-1 text-sm font-semibold">
          Intervenção
          <select
            value={idIntervencao}
            onChange={(event) => setIdIntervencao(event.target.value)}
            disabled={salvando}
            required
            className="rounded-md border border-[#81978b] p-2"
          >
            <option value="">Selecione uma intervenção</option>
            {catalogo.map((item) => (
              <option key={item.idIntervencao} value={item.idIntervencao}>
                {item.codigo} · {item.nome}
              </option>
            ))}
          </select>
        </label>
        {intervencao && <p className="text-sm text-[#486257]">Executor: {intervencao.executor}</p>}
        <label className="grid gap-1 text-sm font-semibold">
          Observação (opcional)
          <textarea
            rows={3}
            maxLength={500}
            value={observacao}
            onChange={(event) => setObservacao(event.target.value)}
            disabled={salvando}
            className="rounded-md border border-[#81978b] p-2"
          />
        </label>
        <button
          type="submit"
          className="button primary justify-self-start"
          disabled={!intervencao || salvando}
        >
          {salvando ? "Registrando…" : "Registrar atendimento"}
        </button>
        {erro && (
          <p role="alert" className="text-sm text-red-700">
            {erro}
          </p>
        )}
        {registrado && (
          <p role="status" className="text-sm text-[#246c56]">
            Atendimento registrado.
          </p>
        )}
      </form>
    </section>
  );
}
