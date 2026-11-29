/**
 * Os botões do canto do relatório: imprimir e baixar a planilha.
 * (Os dois somem no papel: veja .acoes-do-relatorio no @media print.)
 */
export default function AcoesDoRelatorio({ planilha }) {
  return (
    <div className="acoes-do-relatorio">
      {/* window.print() abre a janela de impressão do navegador, a
          mesma do Ctrl+P. Lá dá para escolher "Salvar como PDF". */}
      <button type="button" className="secundario" onClick={() => window.print()}>
        Imprimir
      </button>
      {/* Um <a> comum, e não fetch: quem baixa o arquivo é o próprio
          navegador (o cookie de login vai junto sozinho). O Flask
          responde com "attachment", então a página não muda. */}
      <a className="botao secundario" href={planilha} download>
        Baixar planilha (CSV)
      </a>
    </div>
  )
}
