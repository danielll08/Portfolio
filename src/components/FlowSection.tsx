import { formatCopy, useLanguage } from '../content/language';
import { projects } from '../content/projects';
import { redesignCopy } from '../content/redesign-copy';

const orderLabel = (value: number) => String(value).padStart(2, '0');

export function FlowSection() {
  const { language, localize } = useLanguage();
  const copy = redesignCopy[language].flow;
  const totalSteps = projects.reduce((total, project) => total + project.machine.length, 0);

  return (
    <section className="section flow-section" id="flow" aria-labelledby="flow-title">
      <div className="shell">
        <header className="section-head" data-reveal>
          <p className="eyebrow mono"><span className="eyebrow-tick" aria-hidden="true" />{copy.eyebrow}</p>
          <div className="section-head-row">
            <h2 className="section-title" id="flow-title">
              {copy.title} <em>{copy.titleAccent}</em>
            </h2>
            <p className="section-lede">{copy.lede}</p>
          </div>
          <div className="flow-summary mono">
            <span>{copy.scrollHint}</span>
            <span className="flow-summary-rule" aria-hidden="true" />
            <span>{orderLabel(projects.length)} {language === 'vi' ? 'luồng' : 'flows'}</span>
            <span>{orderLabel(totalSteps)} {language === 'vi' ? 'bước' : 'steps'}</span>
          </div>
        </header>

        <div className="flow-stack">
          {projects.map((project) => (
            <article className="flow-case" id={`flow-${project.id}`} key={project.id} aria-labelledby={`flow-${project.id}-title`}>
              <header className="flow-case-head" data-reveal>
                <div className="flow-case-title">
                  <span className="flow-case-order mono">{orderLabel(project.order)}</span>
                  <h3 id={`flow-${project.id}-title`}>{project.name}</h3>
                </div>
                <p className="flow-case-role">{localize(project.role)}</p>
                <span className="sim-chip mono"><i aria-hidden="true" />{copy.simulation}</span>
              </header>

              <ol className="machine-flow" aria-label={formatCopy(copy.flowAria, { name: project.name })}>
                {project.machine.map((step, stepIndex) => (
                  <li className="flow-station" key={step.id} data-reveal>
                    <div className="flow-station-rail" aria-hidden="true">
                      <span className="flow-dot" />
                      <span className="flow-line" />
                    </div>
                    <div className="flow-station-head mono">
                      <span>{formatCopy(copy.step, { index: orderLabel(stepIndex + 1) })}</span>
                      <span>{orderLabel(stepIndex + 1)} / {orderLabel(project.machine.length)}</span>
                    </div>
                    <h4>{localize(step.title)}</h4>
                    <p className="flow-station-body">{localize(step.body)}</p>
                    <dl className="flow-io">
                      <div>
                        <dt className="mono">{copy.input}</dt>
                        <dd>{localize(step.input)}</dd>
                      </div>
                      <div>
                        <dt className="mono">{copy.output}</dt>
                        <dd>{localize(step.output)}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ol>

              <footer className="flow-case-foot">
                <p className="flow-note mono"><span aria-hidden="true">*</span> {localize(project.visualizationNote)}</p>
                <a className="text-link" href={`#project-${project.id}`}>
                  {redesignCopy[language].flow.openProject} <span aria-hidden="true">↑</span>
                </a>
              </footer>
            </article>
          ))}
        </div>

        <section className="system-ledger" aria-labelledby="ledger-title" data-reveal>
          <header className="ledger-head">
            <p className="eyebrow mono"><span className="eyebrow-tick" aria-hidden="true" />Archive / {orderLabel(projects.length)}</p>
            <div className="ledger-title-row">
              <h3 id="ledger-title">{copy.ledgerTitle}</h3>
              <p>{copy.ledgerLede}</p>
            </div>
          </header>

          <div className="ledger-scroll">
            <table className="ledger-table">
              <caption className="sr-only">{copy.ledgerAria}</caption>
              <thead>
                <tr>
                  <th scope="col">{copy.ledgerCols.system}</th>
                  <th scope="col">{copy.ledgerCols.role}</th>
                  <th scope="col">{copy.ledgerCols.result}</th>
                  <th scope="col">{copy.ledgerCols.steps}</th>
                  <th scope="col"><span className="sr-only">{language === 'vi' ? 'Liên kết' : 'Links'}</span></th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const finalStep = project.machine[project.machine.length - 1];
                  return (
                    <tr key={project.id}>
                      <th scope="row" data-label={copy.ledgerCols.system}>
                        <span className="ledger-order mono">{orderLabel(project.order)}</span>
                        <strong>{project.name}</strong>
                      </th>
                      <td data-label={copy.ledgerCols.role}>{localize(project.role)}</td>
                      <td data-label={copy.ledgerCols.result}>{localize(finalStep.output)}</td>
                      <td data-label={copy.ledgerCols.steps} className="ledger-steps mono">
                        {orderLabel(project.machine.length)}
                      </td>
                      <td className="ledger-actions">
                        <a href={`#project-${project.id}`} aria-label={`${copy.openProject}: ${project.name}`}>{copy.openProject} <span aria-hidden="true">↑</span></a>
                        <a href={`#flow-${project.id}`} aria-label={`${copy.openFlow}: ${project.name}`}>{copy.openFlow} <span aria-hidden="true">↗</span></a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="ledger-foot mono">
            <span>{formatCopy(copy.systemsCount, { count: orderLabel(projects.length) })}</span>
            <span>{formatCopy(copy.totalSteps, { count: orderLabel(totalSteps) })}</span>
          </p>
        </section>
      </div>
    </section>
  );
}
