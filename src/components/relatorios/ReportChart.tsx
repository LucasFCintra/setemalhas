import { useMemo, useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { fichasService } from "@/services/fichasService";
import { Scissors, AlertTriangle, Package, Store, TrendingUp, BarChart3, CheckCircle } from "lucide-react";

interface ReportChartProps {
  type: "pecas-cortadas" | "pecas-perdidas" | "pecas-recebidas";
  dateRange?: DateRange;
}

// Tooltip Personalizado de Alta Fidelidade
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover/95 backdrop-blur-md border border-border p-3 rounded-xl shadow-xl transition-all">
        <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">{label}</p>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: payload[0].color || payload[0].fill }} />
          <span className="text-sm font-bold text-foreground">
            {payload[0].value.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">unidades</span>
          </span>
        </div>
      </div>
    );
  }
  return null;
};

export function ReportChart({ type, dateRange }: ReportChartProps) {
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const dataInicio = dateRange?.from ? dateRange.from.toISOString().split('T')[0] : '';
        const dataFim = dateRange?.to ? dateRange.to.toISOString().split('T')[0] : '';
        
        let data;
        
        if (type === "pecas-cortadas") {
          data = await fichasService.buscarCortadasUltimosMeses(dataInicio, dataFim);
          setChartData(data.map(item => ({ 
            name: item.mes, 
            quantidade: Number(item.total_cortada) || 0,
            bancas: item.bancas || 'N/A',
            total_bancas: Number(item.total_bancas) || 0
          })));
        } else if (type === "pecas-recebidas") {
          data = await fichasService.buscarRecebidosUltimosMeses(dataInicio, dataFim);
          setChartData(data.map(item => ({ 
            name: item.mes, 
            quantidade: Number(item.total_recebido) || 0,
            bancas: item.bancas || 'N/A',
            total_bancas: Number(item.total_bancas) || 0
          })));
        } else if (type === "pecas-perdidas") {
          data = await fichasService.buscarPerdidasUltimosMeses(dataInicio, dataFim);
          setChartData(data.map(item => ({ 
            name: item.mes, 
            quantidade: Number(item.total_perdido) || 0,
            bancas: item.bancas || 'N/A',
            total_bancas: Number(item.total_bancas) || 0
          })));
        }
      } catch (e) {
        console.error('ReportChart - Erro ao buscar dados do gráfico:', e);
        setChartData([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [type, dateRange]);

  const getChartData = useMemo(() => {
    if ((type === "pecas-cortadas" || type === "pecas-recebidas" || type === "pecas-perdidas") && chartData.length > 0) {
      return chartData;
    }
    return [];
  }, [type, chartData]);

  const renderChart = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-72">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-xs text-muted-foreground">Carregando métricas do gráfico...</p>
          </div>
        </div>
      );
    }

    if (!loading && chartData.length === 0) {
      return (
        <div className="flex items-center justify-center h-72 border border-dashed border-border rounded-xl">
          <div className="text-center p-6">
            <BarChart3 className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-sm font-medium text-foreground mb-1">Nenhum dado disponível para o período</p>
            <p className="text-xs text-muted-foreground">Selecione um intervalo de datas diferente para visualizar os gráficos</p>
          </div>
        </div>
      );
    }
    
    switch (type) {
      case "pecas-cortadas":
        return (
          <ResponsiveContainer width="100%" height={360}>
            <BarChart
              data={getChartData}
              margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="gradientCortadas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#003D9B" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#002D73" stopOpacity={0.65} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={false} 
                tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.7 }} 
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.7 }}
                tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="quantidade" 
                name="Peças Cortadas" 
                fill="url(#gradientCortadas)" 
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );
      case "pecas-perdidas":
        return (
          <ResponsiveContainer width="100%" height={360}>
            <BarChart
              data={getChartData}
              margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="gradientPerdidas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E63946" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#B81D2A" stopOpacity={0.65} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={false} 
                tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.7 }} 
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.7 }}
                tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="quantidade" 
                name="Peças Perdidas" 
                fill="url(#gradientPerdidas)" 
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        );
      case "pecas-recebidas":
        return (
          <ResponsiveContainer width="100%" height={360}>
            <AreaChart
              data={getChartData}
              margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
            >
              <defs>
                <linearGradient id="gradientRecebidas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#389E0D" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#389E0D" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={false} 
                tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.7 }} 
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tick={{ fill: 'currentColor', fontSize: 12, opacity: 0.7 }}
                tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="quantidade" 
                name="Peças Recebidas" 
                stroke="#389E0D" 
                strokeWidth={3}
                fill="url(#gradientRecebidas)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        );
      default:
        return null;
    }
  };

  // Informações adicionais padronizadas com os cartões de acento lateral (border-l-4)
  const getAdditionalInfo = () => {
    if (chartData.length === 0) return null;

    switch (type) {
      case "pecas-cortadas": {
        const totalCortadas = chartData.reduce((acc, item) => acc + (item.quantidade || 0), 0);
        const mediaCortadas = chartData.length > 0 ? Math.round(totalCortadas / chartData.length) : 0;
        const maiorCorte = chartData.reduce((max, item) => item.quantidade > max ? item.quantidade : max, 0);
        
        const bancasUnicas = new Set<string>();
        chartData.forEach(item => {
          if (item.bancas && item.bancas !== 'N/A') {
            item.bancas.split(', ').forEach((banca: string) => bancasUnicas.add(banca.trim()));
          }
        });
        
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#003D9B] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#003D9B] dark:text-blue-400 uppercase tracking-wider">Total Cortadas</p>
                <div className="p-1.5 bg-blue-100 dark:bg-blue-950/60 rounded-md text-[#003D9B] dark:text-blue-400">
                  <Scissors className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {totalCortadas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un.</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#389E0D] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#389E0D] dark:text-emerald-400 uppercase tracking-wider">Média Mensal</p>
                <div className="p-1.5 bg-emerald-100 dark:bg-emerald-950/60 rounded-md text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {mediaCortadas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un./mês</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#722ED1] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#722ED1] dark:text-purple-400 uppercase tracking-wider">Maior Produção</p>
                <div className="p-1.5 bg-purple-100 dark:bg-purple-950/60 rounded-md text-purple-600 dark:text-purple-400">
                  <BarChart3 className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {maiorCorte.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un.</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#D48806] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#D48806] dark:text-amber-400 uppercase tracking-wider">Bancas Ativas</p>
                <div className="p-1.5 bg-amber-100 dark:bg-amber-950/60 rounded-md text-amber-600 dark:text-amber-400">
                  <Store className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">{bancasUnicas.size} bancas</h4>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {Array.from(bancasUnicas).slice(0, 3).join(', ')}
                {bancasUnicas.size > 3 && '...'}
              </p>
            </div>
          </div>
        );
      }

      case "pecas-perdidas": {
        const totalPerdidas = chartData.reduce((acc, item) => acc + (item.quantidade || 0), 0);
        const mediaPerdidas = chartData.length > 0 ? Math.round(totalPerdidas / chartData.length) : 0;
        const maiorPerda = chartData.reduce((max, item) => item.quantidade > max ? item.quantidade : max, 0);
        
        const bancasUnicas = new Set<string>();
        chartData.forEach(item => {
          if (item.bancas && item.bancas !== 'N/A') {
            item.bancas.split(', ').forEach((banca: string) => bancasUnicas.add(banca.trim()));
          }
        });
        
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#E63946] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#E63946] dark:text-rose-400 uppercase tracking-wider">Total Perdidas</p>
                <div className="p-1.5 bg-rose-100 dark:bg-rose-950/60 rounded-md text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {totalPerdidas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un.</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#D48806] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#D48806] dark:text-amber-400 uppercase tracking-wider">Média Mensal</p>
                <div className="p-1.5 bg-amber-100 dark:bg-amber-950/60 rounded-md text-amber-600 dark:text-amber-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {mediaPerdidas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un./mês</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#003D9B] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#003D9B] dark:text-blue-400 uppercase tracking-wider">Pico de Perdas</p>
                <div className="p-1.5 bg-blue-100 dark:bg-blue-950/60 rounded-md text-[#003D9B] dark:text-blue-400">
                  <BarChart3 className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {maiorPerda.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un.</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#722ED1] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#722ED1] dark:text-purple-400 uppercase tracking-wider">Bancas com Perdas</p>
                <div className="p-1.5 bg-purple-100 dark:bg-purple-950/60 rounded-md text-purple-600 dark:text-purple-400">
                  <Store className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">{bancasUnicas.size} bancas</h4>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {Array.from(bancasUnicas).slice(0, 3).join(', ')}
                {bancasUnicas.size > 3 && '...'}
              </p>
            </div>
          </div>
        );
      }

      case "pecas-recebidas": {
        const totalRecebidas = chartData.reduce((acc, item) => acc + (item.quantidade || 0), 0);
        const mediaRecebidas = chartData.length > 0 ? Math.round(totalRecebidas / chartData.length) : 0;
        const maiorRecebimento = chartData.reduce((max, item) => item.quantidade > max ? item.quantidade : max, 0);
        
        const bancasUnicas = new Set<string>();
        chartData.forEach(item => {
          if (item.bancas && item.bancas !== 'N/A') {
            item.bancas.split(', ').forEach((banca: string) => bancasUnicas.add(banca.trim()));
          }
        });
        
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#389E0D] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#389E0D] dark:text-emerald-400 uppercase tracking-wider">Total Recebidas</p>
                <div className="p-1.5 bg-emerald-100 dark:bg-emerald-950/60 rounded-md text-emerald-600 dark:text-emerald-400">
                  <Package className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {totalRecebidas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un.</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#003D9B] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#003D9B] dark:text-blue-400 uppercase tracking-wider">Média Mensal</p>
                <div className="p-1.5 bg-blue-100 dark:bg-blue-950/60 rounded-md text-[#003D9B] dark:text-blue-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {mediaRecebidas.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un./mês</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#722ED1] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#722ED1] dark:text-purple-400 uppercase tracking-wider">Maior Retorno</p>
                <div className="p-1.5 bg-purple-100 dark:bg-purple-950/60 rounded-md text-purple-600 dark:text-purple-400">
                  <CheckCircle className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">
                {maiorRecebimento.toLocaleString('pt-BR')} <span className="text-xs font-normal text-muted-foreground">un.</span>
              </h4>
            </div>

            <div className="p-4 bg-card rounded-xl border border-border border-l-4 border-l-[#D48806] hover:shadow-md transition-all">
              <div className="flex justify-between items-start mb-1">
                <p className="text-[11px] font-semibold text-[#D48806] dark:text-amber-400 uppercase tracking-wider">Bancas Entregadoras</p>
                <div className="p-1.5 bg-amber-100 dark:bg-amber-950/60 rounded-md text-amber-600 dark:text-amber-400">
                  <Store className="h-4 w-4" />
                </div>
              </div>
              <h4 className="text-xl font-bold text-foreground">{bancasUnicas.size} bancas</h4>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {Array.from(bancasUnicas).slice(0, 3).join(', ')}
                {bancasUnicas.size > 3 && '...'}
              </p>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="space-y-2">
      {renderChart()}
      {getAdditionalInfo()}
    </div>
  );
}
