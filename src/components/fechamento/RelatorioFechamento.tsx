import React, { useState, useMemo } from 'react';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Printer, Eye, Pencil, Receipt, ChevronLeft, ChevronRight, Copy, Check } from "lucide-react";
import { FechamentoBanca, RelatorioSemanal } from '@/types/fechamento';
import { useToast } from '@/hooks/use-toast';

interface RelatorioFechamentoProps {
  relatorio: RelatorioSemanal;
  onFinalizar: () => void;
  onVerDetalhesBanca: (fechamento: FechamentoBanca) => void;
  onFinalizarBanca: (idBanca: string) => void;
  onImprimirComprovante: (fechamento: FechamentoBanca) => void;
  isLoading: boolean;
}

export const RelatorioFechamento: React.FC<RelatorioFechamentoProps> = ({
  relatorio,
  onFinalizar,
  onVerDetalhesBanca,
  onFinalizarBanca,
  onImprimirComprovante,
  isLoading
}) => {
  const [isImprimindo, setIsImprimindo] = useState(false);
  const { toast } = useToast();

  // Estados de paginação
  const [bancasCurrentPage, setBancasCurrentPage] = useState(1);
  const BANCAS_PER_PAGE = 5;

  const [pixCurrentPage, setPixCurrentPage] = useState(1);
  const PIX_PER_PAGE = 4;

  const [copiedPixId, setCopiedPixId] = useState<string | null>(null);

  // Copiar Chave PIX
  const handleCopyPix = (chave: string, id: string) => {
    navigator.clipboard.writeText(chave);
    setCopiedPixId(id);
    toast({
      title: "Chave PIX copiada!",
      description: `A chave PIX "${chave}" foi copiada para a área de transferência.`,
    });
    setTimeout(() => setCopiedPixId(null), 2000);
  };

  // Verifica se todas as bancas estão com status "pago"
  const todasBancasPagas = useMemo(() => {
    return relatorio.fechamentos.length > 0 && 
           relatorio.fechamentos.every(fechamento => fechamento.status === 'pago');
  }, [relatorio.fechamentos]);

  // Verifica se há alguma banca pendente
  const existemBancasPendentes = useMemo(() => {
    return relatorio.fechamentos.some(fechamento => fechamento.status === 'pendente');
  }, [relatorio.fechamentos]);

  // Contadores para status das bancas
  const contadorStatus = useMemo(() => {
    const total = relatorio.fechamentos.length;
    const pagas = relatorio.fechamentos.filter(f => f.status === 'pago').length;
    const pendentes = relatorio.fechamentos.filter(f => f.status === 'pendente').length;
    
    return {
      total,
      pagas,
      pendentes,
      percentualConcluido: total > 0 ? Math.round((pagas / total) * 100) : 0
    };
  }, [relatorio.fechamentos]);

  // Dados paginados para a Tabela de Bancas
  const totalBancasPages = Math.ceil(relatorio.fechamentos.length / BANCAS_PER_PAGE) || 1;
  const paginatedFechamentos = useMemo(() => {
    const start = (bancasCurrentPage - 1) * BANCAS_PER_PAGE;
    return relatorio.fechamentos.slice(start, start + BANCAS_PER_PAGE);
  }, [relatorio.fechamentos, bancasCurrentPage]);

  // Dados paginados para as Chaves PIX
  const fechamentosComPix = useMemo(() => {
    return relatorio.fechamentos.filter(f => f.chave_pix);
  }, [relatorio.fechamentos]);

  const totalPixPages = Math.ceil(fechamentosComPix.length / PIX_PER_PAGE) || 1;
  const paginatedPix = useMemo(() => {
    const start = (pixCurrentPage - 1) * PIX_PER_PAGE;
    return fechamentosComPix.slice(start, start + PIX_PER_PAGE);
  }, [fechamentosComPix, pixCurrentPage]);

  // Função para formatar valor em reais
  const formatarMoeda = (valor: number) => {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  // Função para imprimir o relatório geral
  const handleImprimirRelatorioGeral = async () => {
    setIsImprimindo(true);
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      
      const dataAtual = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
      const nomeArquivo = `Relatorio_Geral_Fechamento_Semanal_${relatorio.semana}_${dataAtual}`;
      
      const doc = new jsPDF();
      
      doc.setFontSize(16);
      doc.text('RELATÓRIO GERAL DE FECHAMENTO SEMANAL', 105, 15, { align: 'center' });
      
      doc.setFontSize(12);
      doc.text(`Período: ${relatorio.dataInicio} a ${relatorio.dataFim} (Semana ${relatorio.semana})`, 14, 30);
      doc.text(`Status: ${relatorio.status === 'aberto' ? 'Em aberto' : 'Fechado'}`, 14, 38);
      doc.text(`Data de criação: ${relatorio.dataCriacao}`, 14, 46);
      
      doc.setFillColor(240, 240, 240);
      doc.rect(14, 55, 182, 25, 'F');
      doc.setFontSize(12);
      doc.text('Resumo Geral', 14, 61);
      doc.text(`Total de Bancas: ${relatorio.fechamentos.length}`, 14, 69);
      doc.text(`Total de Peças: ${relatorio.totalPecas}`, 95, 69);
      doc.text(`Valor Total: ${formatarMoeda(relatorio.valorTotal)}`, 14, 77);
      
      doc.addPage();
      doc.setFontSize(14);
      doc.text('FECHAMENTO POR BANCA', 105, 15, { align: 'center' });
      
      const dadosBancas = relatorio.fechamentos.map(fechamento => [
        fechamento.nomeBanca,
        fechamento.totalPecas.toString(),
        formatarMoeda(fechamento.valorTotal),
        fechamento.status === 'pendente' ? 'Pendente' : 
        fechamento.status === 'pago' ? 'Pago' : 'Cancelado'
      ]);
      
      autoTable(doc, {
        startY: 25,
        head: [['Banca', 'Peças Entregues', 'Valor a Pagar', 'Status']],
        body: dadosBancas,
        theme: 'striped',
        headStyles: { fillColor: [66, 66, 66] }
      });
      
      doc.save(`${nomeArquivo}.pdf`);
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast({
        title: "Erro ao gerar relatório",
        description: "Ocorreu um erro ao gerar o relatório geral de fechamento.",
        variant: "destructive",
      });
    } finally {
      setIsImprimindo(false);
    }
  };

  return (
    <Card className="border border-border shadow-sm hover:shadow-md transition-all">
      <CardHeader className="bg-muted/20 border-b border-border pb-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
          <div>
            <CardTitle className="text-xl font-bold text-foreground">
              Relatório de Fechamento Semanal
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Período: {relatorio.dataInicio} a {relatorio.dataFim} (Semana {relatorio.semana})
            </CardDescription>
          </div>
          <Badge 
            variant="outline"
            className={
              relatorio.status === 'aberto' 
                ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' 
                : relatorio.status === 'pago'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
            }
          >
            {relatorio.status === 'aberto' ? 'Em aberto' : 
             relatorio.status === 'pago' ? 'Pago' : 'Fechado'}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="pt-6 space-y-6">
        {/* Resumo Geral com Visual Exato da Referência */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Total de Bancas */}
          <div className="p-4 bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-900/50 rounded-xl transition-all">
            <p className="text-[11px] font-semibold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">Total de Bancas</p>
            <h3 className="text-2xl font-bold text-cyan-900 dark:text-cyan-100 mt-1">{relatorio.fechamentos.length}</h3>
            <p className="text-xs text-cyan-700 dark:text-cyan-400 mt-1">Bancas com fechamento</p>
          </div>
          
          {/* Total de Peças */}
          <div className="p-4 bg-cyan-50/70 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-900/50 rounded-xl transition-all">
            <p className="text-[11px] font-semibold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">Total de Peças</p>
            <h3 className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1">{relatorio.totalPecas.toLocaleString('pt-BR')}</h3>
            <p className="text-xs text-cyan-700 dark:text-cyan-400 mt-1">Peças entregues</p>
          </div>
          
          {/* Valor Total */}
          <div className="p-4 bg-muted/40 dark:bg-muted/20 border border-border rounded-xl transition-all">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Valor Total</p>
            <h3 className="text-2xl font-bold text-foreground mt-1">{formatarMoeda(relatorio.valorTotal)}</h3>
            <p className="text-xs text-muted-foreground mt-1">Valor a receber</p>
          </div>
        </div>
        
        {/* Tabela de Fechamentos por Banca */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">Fechamento por Banca</h3>
            <span className="text-xs text-muted-foreground font-medium">
              {contadorStatus.pagas} de {contadorStatus.total} bancas pagas
            </span>
          </div>

          <div className="bg-card border border-border rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 dark:bg-muted/20 border-b border-border">
                    <TableHead className="text-xs uppercase font-semibold text-muted-foreground py-3">Banca</TableHead>
                    <TableHead className="text-xs uppercase font-semibold text-muted-foreground py-3">Peças Entregues</TableHead>
                    <TableHead className="text-xs uppercase font-semibold text-muted-foreground py-3">Valor a Pagar</TableHead>
                    <TableHead className="text-xs uppercase font-semibold text-muted-foreground py-3">Status</TableHead>
                    <TableHead className="text-right text-xs uppercase font-semibold text-muted-foreground py-3 pr-4">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedFechamentos.map((fechamento) => (
                    <TableRow key={fechamento.id} className="hover:bg-muted/30 transition-colors border-b border-border/50">
                      <TableCell className="font-medium text-foreground text-sm py-3.5">{fechamento.nomeBanca}</TableCell>
                      <TableCell className="text-muted-foreground text-sm py-3.5">{fechamento.totalPecas.toLocaleString('pt-BR')}</TableCell>
                      <TableCell className="text-foreground font-semibold text-sm py-3.5">{formatarMoeda(fechamento.valorTotal)}</TableCell>
                      <TableCell className="py-3.5">
                        <Badge 
                          variant="outline"
                          className={
                            fechamento.status === 'pendente' 
                              ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' 
                              : fechamento.status === 'pago'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                          }
                        >
                          {fechamento.status === 'pendente' ? 'Pendente' : 
                           fechamento.status === 'pago' ? 'Pago' : 'Cancelado'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right py-3.5 pr-4">
                        <div className="flex justify-end gap-1.5">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                            onClick={() => onVerDetalhesBanca(fechamento)}
                            title="Visualizar detalhes"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                            onClick={() => onFinalizarBanca(fechamento.idBanca)}
                            title="Realizar pagamento/acerto"
                            disabled={relatorio.status === 'fechado' || fechamento.status === 'pago'}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                            onClick={() => onImprimirComprovante(fechamento)}
                            title="Imprimir comprovante"
                          >
                            <Printer className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Paginação da Tabela de Bancas */}
            {totalBancasPages > 1 && (
              <div className="flex items-center justify-between px-4 py-2.5 bg-muted/20 border-t border-border text-xs text-muted-foreground">
                <span>
                  Mostrando {((bancasCurrentPage - 1) * BANCAS_PER_PAGE) + 1} até {Math.min(bancasCurrentPage * BANCAS_PER_PAGE, relatorio.fechamentos.length)} de {relatorio.fechamentos.length} bancas
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={bancasCurrentPage === 1}
                    onClick={() => setBancasCurrentPage(prev => Math.max(prev - 1, 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Anterior
                  </Button>
                  <span className="font-medium text-foreground">
                    {bancasCurrentPage} / {totalBancasPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={bancasCurrentPage === totalBancasPages}
                    onClick={() => setBancasCurrentPage(prev => Math.min(prev + 1, totalBancasPages))}
                  >
                    Próxima <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Seção de Chaves PIX para Pagamento */}
        {fechamentosComPix.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-foreground">Chaves PIX para Pagamento</h3>
              <span className="text-xs text-muted-foreground">
                {fechamentosComPix.length} bancas com chave PIX cadastrada
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {paginatedPix.map((fechamento) => (
                <div key={fechamento.id} className="p-4 bg-card rounded-xl border border-border hover:shadow-md transition-all flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-semibold text-foreground text-sm truncate max-w-[140px]" title={fechamento.nomeBanca}>
                        {fechamento.nomeBanca}
                      </h4>
                      <Badge 
                        variant="outline"
                        className={
                          fechamento.status === 'pendente' 
                            ? 'bg-amber-50 text-amber-800 border-amber-200 text-[10px] px-1.5 py-0' 
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] px-1.5 py-0'
                        }
                      >
                        {fechamento.status === 'pendente' ? 'Pendente' : 'Pago'}
                      </Badge>
                    </div>
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold mt-1">
                      Valor: {formatarMoeda(fechamento.valorTotal)}
                    </p>
                  </div>

                  <div className="p-2.5 bg-muted/40 dark:bg-muted/30 rounded-lg border border-border/60">
                    <p className="text-[10px] uppercase font-semibold text-muted-foreground mb-0.5 tracking-wider">CHAVE PIX:</p>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-medium text-foreground truncate" title={fechamento.chave_pix}>
                        {fechamento.chave_pix}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground hover:bg-background"
                        onClick={() => handleCopyPix(fechamento.chave_pix!, fechamento.id)}
                        title="Copiar Chave PIX"
                      >
                        {copiedPixId === fechamento.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Paginação do Grid de Chaves PIX */}
            {totalPixPages > 1 && (
              <div className="flex items-center justify-between px-2 py-1 text-xs text-muted-foreground mt-2">
                <span>
                  Mostrando PIX {((pixCurrentPage - 1) * PIX_PER_PAGE) + 1} até {Math.min(pixCurrentPage * PIX_PER_PAGE, fechamentosComPix.length)} de {fechamentosComPix.length}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={pixCurrentPage === 1}
                    onClick={() => setPixCurrentPage(prev => Math.max(prev - 1, 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Anterior
                  </Button>
                  <span className="font-medium text-foreground">
                    {pixCurrentPage} / {totalPixPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={pixCurrentPage === totalPixPages}
                    onClick={() => setPixCurrentPage(prev => Math.min(prev + 1, totalPixPages))}
                  >
                    Próxima <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
      
      <CardFooter className="flex justify-between items-center pt-4 pb-4 border-t border-border bg-muted/20">
        <Button 
          variant="outline" 
          size="sm" 
          disabled={isLoading || isImprimindo}
          onClick={handleImprimirRelatorioGeral}
          className="h-9 text-xs font-medium border-border hover:bg-accent flex items-center gap-1.5"
        >
          <Printer className="h-3.5 w-3.5 text-muted-foreground" />
          {isImprimindo ? 'Gerando...' : 'Imprimir Relatório'}
        </Button>

        <Button 
          variant="default"
          size="sm"
          disabled={isLoading || relatorio.status !== 'aberto' || !todasBancasPagas || existemBancasPendentes}
          onClick={onFinalizar}
          className="h-9 px-4 text-xs font-semibold bg-[#003D9B] hover:bg-[#002D73] text-white transition-all shadow-xs"
          title={!todasBancasPagas ? "Todas as bancas devem estar pagas para finalizar o fechamento" : ""}
        >
          {todasBancasPagas 
            ? "Finalizar Fechamento" 
            : `Aguardando Bancas (${contadorStatus.pagas}/${contadorStatus.total})`}
        </Button>
      </CardFooter>
    </Card>
  );
};