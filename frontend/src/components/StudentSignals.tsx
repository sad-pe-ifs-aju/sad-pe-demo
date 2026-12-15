import { GraduationCap, Scale } from "lucide-react";
import type { StudentEvidenceDetail } from "../services/api";

const formatNumber = (value: number) =>
  value.toLocaleString("pt-BR", {
    maximumFractionDigits: 2,
  });

const formatGrade = (value: number | null) => (value === null ? "—" : formatNumber(value));
const urgencyColors = { Crítica: "red", Alta: "amber", Atenção: "blue" };

export function StudentSignals({ evidence }: { evidence: StudentEvidenceDetail }) {
  const { student, criteria, disciplines } = evidence;

  return (
    <section className="panel signals-panel">
      <div className="panel-heading">
        <div>
          <h2>Estudante #{student.id}</h2>
          <p>
            {student.course}
            {student.year === null ? "" : ` · ${student.year}ª série`} · Execução{" "}
            {student.academicYear}, {student.bimester}º bimestre · Posição {student.position}
          </p>
        </div>
        <div className="student-evidence-summary">
          <span>Score</span>
          <strong>{formatNumber(student.score)}</strong>
          <span className={`badge ${urgencyColors[student.urgency]}`}>{student.urgency}</span>
        </div>
      </div>

      <section className="grade-evidence" aria-labelledby="student-disciplines-title">
        <div className="evidence-section-heading">
          <GraduationCap size={16} aria-hidden="true" />
          <h3 id="student-disciplines-title">Notas e frequência por disciplina</h3>
        </div>
        {disciplines.length === 0 ? (
          <p className="evidence-empty" role="status">
            A API não retornou evidências de disciplinas para este estudante.
          </p>
        ) : (
          <>
            <p className="evidence-caption">“—” indica nota bimestral ausente na resposta da API.</p>
            <div className="table-scroll">
              <table className="evidence-table">
                <caption className="sr-only">
                  Notas B1 a B4, frequência e situação por disciplina
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Disciplina</th>
                    <th scope="col">B1</th>
                    <th scope="col">B2</th>
                    <th scope="col">B3</th>
                    <th scope="col">B4</th>
                    <th scope="col">Frequência</th>
                    <th scope="col">Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {disciplines.map((discipline) => (
                    <tr key={discipline.code}>
                      <th scope="row">
                        <div>{discipline.name}</div>
                        <small className="font-normal text-[#687873]">{discipline.code}</small>
                      </th>
                      <td>{formatGrade(discipline.b1)}</td>
                      <td>{formatGrade(discipline.b2)}</td>
                      <td>{formatGrade(discipline.b3)}</td>
                      <td>{formatGrade(discipline.b4)}</td>
                      <td>{formatNumber(discipline.frequencyPct)}%</td>
                      <td>{discipline.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="criteria-evidence" aria-labelledby="student-criteria-title">
        <div className="evidence-section-heading">
          <Scale size={16} aria-hidden="true" />
          <h3 id="student-criteria-title">Critérios e contribuições</h3>
        </div>
        {criteria.length === 0 ? (
          <p className="evidence-empty" role="status">
            A API não retornou critérios para este estudante.
          </p>
        ) : (
          <ul>
            {criteria.map((criterion) => (
              <li key={criterion.code}>
                <span>
                  <strong>{criterion.name}</strong> ({criterion.code}) · Nota{" "}
                  {formatNumber(criterion.score)} · Peso {formatNumber(criterion.weight)}
                </span>
                <small>
                  Contribuição: <strong>{formatNumber(criterion.contribution)}</strong>
                </small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
