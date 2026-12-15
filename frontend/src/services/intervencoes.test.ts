import { beforeEach, describe, expect, it, vi } from "vitest";

const { callApiRpcMock } = vi.hoisted(() => ({ callApiRpcMock: vi.fn() }));

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return { ...actual, callApiRpc: callApiRpcMock };
});

import { buscarHistorico, listarIntervencoes, registrarAtendimento } from "./intervencoes";

beforeEach(() => {
  callApiRpcMock.mockReset();
});

describe("Supabase intervention RPCs", () => {
  it("loads the intervention catalog and forwards cancellation", async () => {
    const interventions = [
      {
        idIntervencao: 1,
        codigo: "INT-1",
        nome: "Acolhimento",
        executor: "Equipe pedagógica",
        descricaoGatilho: "Sinal de atenção",
      },
    ];
    const controller = new AbortController();
    callApiRpcMock.mockResolvedValue(interventions);

    await expect(listarIntervencoes(controller.signal)).resolves.toEqual(interventions);
    expect(callApiRpcMock).toHaveBeenCalledWith("get_intervencoes", undefined, controller.signal);
  });

  it("loads a student's history using the text identifier", async () => {
    callApiRpcMock.mockResolvedValue([]);
    const signal = new AbortController().signal;

    await expect(buscarHistorico("000123", signal)).resolves.toEqual([]);
    expect(callApiRpcMock).toHaveBeenCalledWith(
      "get_atendimentos_aluno",
      { p_id_aluno: "000123" },
      signal,
    );
  });

  it("registers an attendance using the database RPC", async () => {
    const atendimento = {
      idAtendimento: "1",
      codigoIntervencao: "INT-1",
      intervencao: "Acolhimento",
      executor: "Equipe pedagógica",
      situacao: "Em andamento",
      resultado: "Não avaliado",
      dataInicio: "2026-12-15",
      dataFim: null,
      observacao: null,
    };
    callApiRpcMock.mockResolvedValue(atendimento);

    await expect(registrarAtendimento("000123", 1, "")).resolves.toEqual(atendimento);
    expect(callApiRpcMock).toHaveBeenCalledWith("registrar_atendimento", {
      p_id_aluno: "000123",
      p_id_intervencao: 1,
      p_observacao: null,
    });
  });

  it("rejects malformed catalog and history responses", async () => {
    callApiRpcMock.mockResolvedValueOnce([{ idIntervencao: 1 }]);
    callApiRpcMock.mockResolvedValueOnce([{ idAtendimento: "1" }]);

    await expect(listarIntervencoes(new AbortController().signal)).rejects.toThrow(
      "formato inválido",
    );
    await expect(buscarHistorico("1", new AbortController().signal)).rejects.toThrow(
      "formato inválido",
    );
  });
});
