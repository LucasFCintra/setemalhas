import React, { useEffect, useState } from 'react';
import { Calendar, Download, FileText, PlusCircle, Printer, RefreshCw, History, ClipboardCheck, User, UserCircle, FileBarChart, ArrowRight, ClipboardList } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/DateRangePicker";
import { ActionButton } from "@/components/ActionButton";
import { useFechamentoSemanal } from '@/hooks/use-fechamento-semanal';
import { RelatorioFechamento } from '@/components/fechamento/RelatorioFechamento';
import { DetalheFechamentoBanca } from '@/components/fechamento/DetalheFechamentoBanca';
import { FechamentoBanca, RelatorioSemanal } from '@/types/fechamento';
import { useToast } from '@/hooks/use-toast';
import { useNotificationToast } from '@/hooks/useNotificationToast';
import { getCurrentWeekRange } from '@/utils/dateUtils';
import { DateRange } from "react-day-picker";
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function FechamentoSemanal() {
  const { 
    relatorio, 
    historicoFechamentos,
    isLoading, 
    isLoadingHistorico,
    gerarFechamento, 
    carregarHistorico,
    buscarFechamentoHistorico,
    finalizarFechamento, 
    finalizarBanca, 
    imprimirComprovante 
  } = useFechamentoSemanal();
  
  const [selectedFechamento, setSelectedFechamento] = useState<FechamentoBanca | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>({
    from: getCurrentWeekRange().start,
    to: getCurrentWeekRange().end
  });
  const { toast: toastHook } = useToast();
  const { showSuccess, showError, showWarning, showInfo } = useNotificationToast();
  
  // Estado para controlar a aba ativa
  const [activeTab, setActiveTab] = useState<'atual' | 'historico'>('atual');
  
  // Estado para controlar o relatório histórico selecionado
  const [selectedHistoricoRelatorio, setSelectedHistoricoRelatorio] = useState<RelatorioSemanal | null>(null);
  const [isHistoricoDetailOpen, setIsHistoricoDetailOpen] = useState(false);
  const [isGerandoRelatorio, setIsGerandoRelatorio] = useState(false);

  // Gera o fechamento inicial ao carregar a página
  useEffect(() => {
    if (activeTab === 'atual') {
      handleGerarFechamento();
    }
  }, [activeTab]);

  // Carrega o histórico sempre que a página é carregada
  useEffect(() => {
    carregarHistorico();
  }, []);

  // Manipulador para gerar um novo fechamento
  const handleGerarFechamento = async () => {
    if (!dateRange.from || !dateRange.to) {
      showWarning("Selecione um período completo para gerar o fechamento.", {
        description: "Período incompleto"
      });
      return;
    }

    await gerarFechamento(dateRange.from, dateRange.to);
  };

  // Manipulador para ver detalhes do fechamento de uma banca
  const handleVerDetalhesBanca = (fechamento: FechamentoBanca) => {
    console.log("Abrindo detalhes da banca:", fechamento);
    
    // Primeiro definimos o fechamento selecionado
    setSelectedFechamento(fechamento);
    
    // Depois abrimos o modal após uma pequena pausa para garantir que o estado foi atualizado
    setTimeout(() => {
      setIsDetailOpen(true);
      console.log("Modal aberto:", { isDetailOpen: true, selectedFechamento: fechamento.id });
    }, 10);
  };

  // Manipulador para fechar o modal de detalhes
  const handleCloseDetails = () => {
    setIsDetailOpen(false);
    setSelectedFechamento(null);
  };
  
  // Manipulador para ver detalhes do relatório histórico
  const handleVerDetalhesHistorico = async (relatorio: RelatorioSemanal) => {
    console.log("Abrindo detalhes do relatório histórico:", relatorio);
    
    try {
      // Buscar detalhes completos do fechamento
      const fechamentoCompleto = await buscarFechamentoHistorico(relatorio.id);
      
      if (fechamentoCompleto) {
        setSelectedHistoricoRelatorio(fechamentoCompleto);
        setIsHistoricoDetailOpen(true);
      } else {
        showError("Não foi possível carregar os detalhes do fechamento.", {
          description: "Erro ao carregar detalhes"
        });
      }
    } catch (error) {
      console.error('Erro ao buscar detalhes do fechamento:', error);
      showError("Ocorreu um erro ao carregar os detalhes do fechamento.", {
        description: "Erro ao carregar detalhes"
      });
    }
  };
  
  // Manipulador para fechar o modal de detalhes do histórico
  const handleCloseHistoricoDetails = () => {
    setIsHistoricoDetailOpen(false);
    setSelectedHistoricoRelatorio(null);
  };
  
  // Manipulador para finalizar o fechamento de uma banca específica
  const handleFinalizarFechamentoBanca = async (idBanca: string) => {
    const resultado = await finalizarBanca(idBanca);
    
    if (resultado) {
      showSuccess("O fechamento da banca foi finalizado com sucesso.", {
        description: "Fechamento finalizado"
      });
    } else {
      showError("Ocorreu um erro ao finalizar o fechamento da banca.", {
        description: "Erro ao finalizar"
      });
    }
  };
  
  // Manipulador para imprimir o comprovante de uma banca
  const handleImprimirComprovante = async (fechamento: FechamentoBanca) => {
    try {
      const resultado = await imprimirComprovante(fechamento);
      
      if (resultado) {
        showSuccess(`O comprovante para ${fechamento.nomeBanca} foi gerado com sucesso.`, {
          description: "Comprovante gerado"
        });
      }
    } catch (error) {
      showError("Não foi possível gerar o comprovante de fechamento.", {
        description: "Erro ao gerar comprovante"
      });
    }
  };
  
  // Função para gerar relatório histórico detalhado
  const handleGerarRelatorioHistorico = async (relatorio: RelatorioSemanal) => {
    setIsGerandoRelatorio(true);
    try {
      // Importar bibliotecas dinamicamente
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      
      // Definir nome do arquivo
      const dataAtual = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
      const nomeArquivo = `Relatorio_Historico_${relatorio.semana}_${dataAtual}`;
      
      // Criar um novo documento PDF
      const doc = new jsPDF();
      
      // Adicionar título
      doc.setFontSize(16);
      doc.text('RELATÓRIO HISTÓRICO DE FECHAMENTO SEMANAL', 105, 15, { align: 'center' });
      
      // Informações do relatório
      doc.setFontSize(12);
      doc.text(`Período: ${relatorio.dataInicio} a ${relatorio.dataFim} (Semana ${relatorio.semana})`, 14, 30);
      doc.text(`Status: ${
        relatorio.status === 'aberto' 
          ? 'Em aberto' 
          : relatorio.status === 'pago' 
            ? 'Pago' 
            : 'Fechado'
      }`, 14, 38);
      doc.text(`Data de criação: ${relatorio.dataCriacao}`, 14, 46);
      
      // Resumo geral
      doc.setFillColor(240, 240, 240);
      doc.rect(14, 55, 182, 25, 'F');
      doc.setFontSize(12);
      doc.text('Resumo Geral', 14, 61);
      doc.text(`Total de Bancas: ${relatorio.fechamentos.length}`, 14, 69);
      doc.text(`Total de Peças: ${relatorio.totalPecas}`, 95, 69);
      doc.text(`Valor Total: ${formatarMoeda(relatorio.valorTotal)}`, 14, 77);
      
      // Tabela detalhada de bancas
      doc.addPage();
      doc.setFontSize(14);
      doc.text('DETALHAMENTO POR BANCA', 105, 15, { align: 'center' });
      
      // Prepara dados para a tabela
      const dadosBancas = relatorio.fechamentos.map(fechamento => [
        fechamento.nomeBanca,
        fechamento.totalPecas.toString(),
        formatarMoeda(fechamento.valorTotal),
        fechamento.status === 'pendente' ? 'Pendente' : 
          fechamento.status === 'pago' ? 'Pago' : 'Cancelado',
        fechamento.dataPagamento || '-'
      ]);
      
      // Adiciona a tabela de bancas
      autoTable(doc, {
        startY: 25,
        head: [['Banca', 'Peças Entregues', 'Valor Pago', 'Status', 'Data Pagamento']],
        body: dadosBancas,
        theme: 'striped',
        headStyles: { fillColor: [66, 66, 66] }
      });
      
      // Adiciona gráficos/estatísticas
      if (relatorio.fechamentos.length > 0) {
        doc.addPage();
        doc.setFontSize(14);
        doc.text('ANÁLISE ESTATÍSTICA DO FECHAMENTO', 105, 15, { align: 'center' });
        
        // Bancas com maiores valores
        const bancasOrdenadasPorValor = [...relatorio.fechamentos].sort((a, b) => b.valorTotal - a.valorTotal);
        
        doc.setFontSize(12);
        doc.text('Distribuição de Valores por Banca', 14, 30);
        
        const dadosValoresBancas = bancasOrdenadasPorValor.map(banca => [
          banca.nomeBanca,
          formatarMoeda(banca.valorTotal),
          `${((banca.valorTotal / relatorio.valorTotal) * 100).toFixed(2)}%`
        ]);
        
        autoTable(doc, {
          startY: 35,
          head: [['Banca', 'Valor', '% do Total']],
          body: dadosValoresBancas,
          theme: 'striped',
          headStyles: { fillColor: [66, 66, 66] }
        });
        
        // Seção de Chaves PIX
        const bancasComPix = relatorio.fechamentos.filter(f => f.chave_pix);
        if (bancasComPix.length > 0) {
          const finalY = (doc as any).lastAutoTable.finalY + 15;
          doc.text('Chaves PIX para Pagamento', 14, finalY);
          
          const dadosPix = bancasComPix.map(banca => [
            banca.nomeBanca,
            formatarMoeda(banca.valorTotal),
            banca.chave_pix,
            banca.status === 'pendente' ? 'Pendente' : 
              banca.status === 'pago' ? 'Pago' : 'Cancelado'
          ]);
          
          autoTable(doc, {
            startY: finalY + 5,
            head: [['Banca', 'Valor', 'Chave PIX', 'Status']],
            body: dadosPix,
            theme: 'striped',
            headStyles: { fillColor: [66, 66, 66] },
            styles: { overflow: 'linebreak' },
            columnStyles: {
              2: { cellWidth: 60 } // Largura maior para coluna da chave PIX
            }
          });
        }
      }
      
      // Adicionar rodapé em todas as páginas
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text('Sete Malhas - Gestão & Produção', 105, 285, { align: 'center' });
        doc.text(`Página ${i} de ${pageCount}`, 195, 285, { align: 'right' });
        doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR')}`, 14, 285);
      }
      
      // Salvar o PDF
      doc.save(`${nomeArquivo}.pdf`);
      
      showSuccess(`O relatório "${nomeArquivo}.pdf" foi gerado com sucesso.`, {
        description: "Relatório histórico gerado"
      });
    } catch (error) {
      console.error('Erro ao gerar relatório histórico:', error);
      showError("Ocorreu um erro ao gerar o relatório histórico.", {
        description: "Erro ao gerar relatório"
      });
    } finally {
      setIsGerandoRelatorio(false);
    }
  };

  // Verifica se todas as bancas estão pagas e com dataPagamento
  const todasBancasPagas = relatorio && relatorio.fechamentos.length > 0 &&
    relatorio.fechamentos.every(fechamento => fechamento.status === 'pago' && fechamento.dataPagamento);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header com Ações Rápidas - Padronizado com Fichas / Dashboard */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Fechamento Semanal</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              {relatorio ? `${relatorio.totalPecas.toLocaleString('pt-BR')} Peças` : 'Semana Ativa'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Gestão de pagamentos, acertos semanais e histórico de produções das bancas
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
          {activeTab === 'atual' && (
            <Button
              size="sm"
              onClick={handleGerarFechamento}
              disabled={isLoading}
              className="h-9 px-4 text-xs font-semibold bg-[#003D9B] hover:bg-[#002D73] text-white flex items-center gap-1.5 shadow-sm transition-all hover:shadow-md"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Gerar Fechamento
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards Interativos de Navegação (Pattern Dashboard/Fichas) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card 1: Fechamento Atual */}
        <Card 
          className={`border-l-4 border-l-[#003D9B] bg-card hover:shadow-md transition-all cursor-pointer ${activeTab === "atual" ? "ring-2 ring-[#003D9B]" : ""}`}
          onClick={() => setActiveTab('atual')}
        >
          <CardContent className="p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="text-[11px] font-semibold text-[#003D9B] dark:text-blue-400 uppercase tracking-wider">Fechamento Atual</p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {relatorio ? formatarMoeda(relatorio.valorTotal) : 'R$ 0,00'}
                </h3>
              </div>
              <div className="p-2 bg-blue-100 dark:bg-blue-950/60 rounded-lg text-[#003D9B] dark:text-blue-400">
                <ClipboardCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="flex justify-between items-center text-xs font-medium text-blue-600 dark:text-blue-400">
              <span>{relatorio ? `${relatorio.totalPecas.toLocaleString('pt-BR')} peças entregues` : 'Nenhum fechamento gerado'}</span>
              <span className="flex items-center">
                {activeTab === "atual" ? "Visualizando" : "Ver fechamento"} <ArrowRight className="ml-1 h-3 w-3" />
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Histórico de Fechamentos */}
        <Card 
          className={`border-l-4 border-l-[#722ED1] bg-card hover:shadow-md transition-all cursor-pointer ${activeTab === "historico" ? "ring-2 ring-[#722ED1]" : ""}`}
          onClick={() => setActiveTab('historico')}
        >
          <CardContent className="p-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="text-[11px] font-semibold text-[#722ED1] dark:text-purple-400 uppercase tracking-wider">Histórico de Fechamentos</p>
                <h3 className="text-2xl font-bold text-foreground mt-1">
                  {historicoFechamentos.length} <span className="text-xs font-normal text-muted-foreground">registros</span>
                </h3>
              </div>
              <div className="p-2 bg-purple-100 dark:bg-purple-950/60 rounded-lg text-purple-600 dark:text-purple-400">
                <History className="h-5 w-5" />
              </div>
            </div>
            <div className="flex justify-between items-center text-xs font-medium text-purple-600 dark:text-purple-400">
              <span>Fechamentos anteriores salvos</span>
              <span className="flex items-center">
                {activeTab === "historico" ? "Visualizando" : "Ver histórico"} <ArrowRight className="ml-1 h-3 w-3" />
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Conteúdo da aba ativa */}
      {activeTab === 'atual' ? (
        <div className="space-y-6">
          {/* Período de fechamento em linha - idêntico ao print de referência */}
          <Card className="border border-border p-4 rounded-xl shadow-xs">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="text-base font-semibold text-foreground">Período de Fechamento</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Selecione o período para gerar o fechamento
                </p>
              </div>
              <DateRangePicker
                date={dateRange}
                onChange={setDateRange}
              />
            </div>
          </Card>

          {/* Relatório de fechamento atual */}
          {relatorio ? (
            <RelatorioFechamento 
              relatorio={relatorio}
              onFinalizar={finalizarFechamento}
              onVerDetalhesBanca={handleVerDetalhesBanca}
              onFinalizarBanca={handleFinalizarFechamentoBanca}
              onImprimirComprovante={handleImprimirComprovante}
              isLoading={isLoading}
            />
          ) : (
            <Card className="border border-border hover:shadow-md transition-all animate-in fade-in duration-1000 dark:shadow-lg dark:shadow-black/20 dark:hover:shadow-xl dark:hover:shadow-black/30">
              <CardContent className="p-8 text-center">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <Calendar className="h-12 w-12 text-muted-foreground" />
                  <h3 className="text-lg font-medium text-foreground">Nenhum fechamento gerado</h3>
                  <p className="text-sm text-muted-foreground">
                    Selecione um período e clique em "Gerar Fechamento" para criar um novo relatório.
                  </p>
                  <Button 
                    onClick={handleGerarFechamento}
                    disabled={isLoading}
                    className="bg-primary hover:bg-primary/90"
                  >
                    Gerar Fechamento Agora
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {todasBancasPagas && relatorio && relatorio.status === 'aberto' && (
            <div className="flex justify-end mt-4">
              <Button
                variant="default"
                disabled={isLoading}
                onClick={finalizarFechamento}
                className="bg-primary hover:bg-primary/90"
              >
                Finalizar Fechamento
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Histórico de fechamentos */}
          <Card className="border border-border hover:shadow-md transition-all animate-in fade-in duration-1000 dark:shadow-lg dark:shadow-black/20 dark:hover:shadow-xl dark:hover:shadow-black/30">
            <CardHeader className="bg-muted/30 border-b border-border dark:bg-muted/20">
              <CardTitle className="text-xl font-bold flex items-center text-foreground">
                <History className="h-5 w-5 text-purple-600 dark:text-purple-400 mr-2" />
                Histórico de Fechamentos
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Visualize todos os fechamentos semanais anteriores
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingHistorico ? (
                <div className="p-8 text-center">
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <RefreshCw className="h-12 w-12 text-muted-foreground animate-spin" />
                    <h3 className="text-lg font-medium text-foreground">Carregando histórico...</h3>
                  </div>
                </div>
              ) : historicoFechamentos.length > 0 ? (
                <div className="space-y-4">
                  {historicoFechamentos.map((relatorio) => (
                    <Card key={relatorio.id} className="overflow-hidden border border-border hover:shadow-md transition-all dark:shadow-lg dark:shadow-black/20 dark:hover:shadow-xl dark:hover:shadow-black/30">
                      <CardHeader className="bg-muted/30 border-b border-border dark:bg-muted/20 pb-3">
                        <div className="flex justify-between items-center">
                          <div>
                            <CardTitle className="text-lg text-foreground">Semana {relatorio.semana}</CardTitle>
                            <CardDescription className="text-muted-foreground">
                              Período: {relatorio.dataInicio} a {relatorio.dataFim}
                            </CardDescription>
                          </div>
                          <Badge 
                            className={relatorio.status === 'aberto' 
                              ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-900/50 dark:text-yellow-200 dark:hover:bg-yellow-900/50' 
                              : relatorio.status === 'pago'
                                ? 'bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900/50 dark:text-green-200 dark:hover:bg-green-900/50'
                                : 'bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-900/50 dark:text-blue-200 dark:hover:bg-blue-900/50'
                            }
                          >
                            {relatorio.status === 'aberto' ? 'Em aberto' : 
                             relatorio.status === 'pago' ? 'Pago' : 'Fechado'}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <div className="p-3 bg-muted/50 rounded-md border border-border dark:bg-muted/30">
                            <div className="text-sm text-muted-foreground">Total de Bancas</div>
                            <div className="text-lg font-bold text-foreground">{relatorio.fechamentos.length}</div>
                          </div>
                          
                          <div className="p-3 bg-muted/50 rounded-md border border-border dark:bg-muted/30">
                            <div className="text-sm text-muted-foreground">Total de Peças</div>
                            <div className="text-lg font-bold text-foreground">{relatorio.totalPecas.toLocaleString()}</div>
                          </div>
                          
                          <div className="p-3 bg-muted/50 rounded-md border border-border dark:bg-muted/30">
                            <div className="text-sm text-muted-foreground">Valor Total</div>
                            <div className="text-lg font-bold text-primary">{formatarMoeda(relatorio.valorTotal)}</div>
                          </div>
                        </div>
                        
                        <div className="flex justify-end space-x-2 mt-4">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleVerDetalhesHistorico(relatorio)}
                            className="border-border hover:bg-accent hover:text-accent-foreground"
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            Ver Detalhes
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleGerarRelatorioHistorico(relatorio)}
                            disabled={isGerandoRelatorio}
                            className="border-border hover:bg-accent hover:text-accent-foreground"
                          >
                            <Printer className="h-4 w-4 mr-2" />
                            {isGerandoRelatorio ? 'Gerando...' : 'Imprimir'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="flex flex-col items-center justify-center space-y-4">
                    <ClipboardList className="h-12 w-12 text-muted-foreground" />
                    <h3 className="text-lg font-medium text-foreground">Nenhum histórico encontrado</h3>
                    <p className="text-sm text-muted-foreground">
                      Não há registros de fechamentos anteriores.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal de detalhes de banca */}
      {selectedFechamento && (
        <DetalheFechamentoBanca
          key={selectedFechamento.id}
          fechamento={selectedFechamento}
          isOpen={isDetailOpen}
          onClose={handleCloseDetails}
          onFinalizarBanca={handleFinalizarFechamentoBanca}
          onImprimirComprovante={handleImprimirComprovante}
        />
      )}
      
      {/* Modal de detalhes do relatório histórico */}
      {selectedHistoricoRelatorio && (
        <Dialog open={isHistoricoDetailOpen} onOpenChange={(open) => {
          if (!open) handleCloseHistoricoDetails();
        }}>
          <DialogContent className="sm:max-w-6xl max-w-[95vw] max-h-[95vh] p-0 w-full overflow-hidden border border-border bg-background dark:shadow-xl dark:shadow-black/30 flex flex-col">
            <DialogHeader className="p-4 sm:p-6 space-y-3 flex-shrink-0 border-b border-border">
              <DialogTitle className="text-lg sm:text-xl font-semibold text-foreground">
                Detalhes do Fechamento - Semana {selectedHistoricoRelatorio.semana}
              </DialogTitle>
              <div className="space-y-1 text-sm text-muted-foreground">
                <div>Período: {selectedHistoricoRelatorio.dataInicio} a {selectedHistoricoRelatorio.dataFim}</div>
                <div>Status: {selectedHistoricoRelatorio.status === 'aberto' ? 'Em aberto' : 
                         selectedHistoricoRelatorio.status === 'pago' ? 'Pago' : 'Fechado'}</div>
              </div>
            </DialogHeader>
            
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-4">
                <div className="p-3 sm:p-4 bg-muted/50 rounded-md border border-border dark:bg-muted/30">
                  <div className="text-xs sm:text-sm text-muted-foreground">Total de Bancas</div>
                  <div className="text-lg sm:text-xl font-bold text-foreground">{selectedHistoricoRelatorio.fechamentos.length}</div>
                </div>
                
                <div className="p-3 sm:p-4 bg-muted/50 rounded-md border border-border dark:bg-muted/30">
                  <div className="text-xs sm:text-sm text-muted-foreground">Total de Peças</div>
                  <div className="text-lg sm:text-xl font-bold text-foreground">{selectedHistoricoRelatorio.totalPecas.toLocaleString()}</div>
                </div>
                
                <div className="p-3 sm:p-4 bg-muted/50 rounded-md border border-border dark:bg-muted/30 sm:col-span-2 lg:col-span-1">
                  <div className="text-xs sm:text-sm text-muted-foreground">Valor Total</div>
                  <div className="text-lg sm:text-xl font-bold text-primary">{formatarMoeda(selectedHistoricoRelatorio.valorTotal)}</div>
                </div>
              </div>
              
              <div className="space-y-3">
                <h3 className="text-base sm:text-lg font-medium text-foreground">Detalhamento por Banca</h3>
                <div className="overflow-hidden border border-border rounded-md bg-background">
                  <div className="overflow-x-auto">
                    <div className="overflow-y-auto max-h-[300px] sm:max-h-[400px]">
                      <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50 dark:bg-muted/30 sticky top-0 z-10">
                          <tr>
                            <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Banca</th>
                            <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Peças</th>
                            <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Valor</th>
                            <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                            <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Data Pagamento</th>
                          </tr>
                        </thead>
                        <tbody className="bg-background divide-y divide-border">
                          {selectedHistoricoRelatorio.fechamentos.map((fechamento) => (
                            <tr key={fechamento.id} className="hover:bg-muted/30 transition-colors">
                              <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm font-medium text-foreground">
                                {fechamento.nomeBanca}
                              </td>
                              <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-muted-foreground">
                                {fechamento.totalPecas}
                              </td>
                              <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-muted-foreground">
                                {formatarMoeda(fechamento.valorTotal)}
                              </td>
                              <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-muted-foreground">
                                <Badge 
                                  className={
                                    fechamento.status === 'pendente' 
                                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200 text-xs' 
                                      : fechamento.status === 'pago'
                                        ? 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200 text-xs'
                                        : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200 text-xs'
                                  }
                                >
                                  {fechamento.status === 'pendente' ? 'Pendente' : 
                                   fechamento.status === 'pago' ? 'Pago' : 'Cancelado'}
                                </Badge>
                              </td>
                              <td className="px-3 sm:px-6 py-2 sm:py-4 whitespace-nowrap text-xs sm:text-sm text-muted-foreground">
                                {fechamento.dataPagamento || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 sm:p-6 pt-4 border-t border-border flex-shrink-0 bg-background">
              <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleGerarRelatorioHistorico(selectedHistoricoRelatorio)}
                  disabled={isGerandoRelatorio}
                  className="border-border hover:bg-accent hover:text-accent-foreground"
                >
                  <Printer className="h-4 w-4 mr-2" />
                  {isGerandoRelatorio ? 'Gerando...' : 'Imprimir Relatório'}
                </Button>
                <Button 
                  variant="secondary"
                  onClick={handleCloseHistoricoDetails}
                  className="bg-muted hover:bg-muted/80 text-muted-foreground"
                >
                  Fechar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// Função auxiliar para formatação de moeda
function formatarMoeda(valor: number) {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
} 