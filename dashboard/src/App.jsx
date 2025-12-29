import { useState, useEffect } from 'react'
import './App.css'
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart
} from 'recharts'
import {
  BookOpen, TrendingUp, Package, BarChart3, Award, DollarSign,
  ShoppingCart, AlertTriangle, Layers, Calendar, FileText, Settings,
  Download, Archive, XCircle
} from 'lucide-react'
import * as XLSX from 'xlsx'

const COLORS = ['#8b4513', '#556b2f', '#d2691e', '#cd853f', '#8fbc8f', '#a0522d', '#deb887', '#6b8e23']

function formatCurrency(value) {
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(value)
}

function formatNumber(value) {
  return new Intl.NumberFormat('es-CO').format(value)
}

function downloadExcel(data, filename) {
  if (!data || data.length === 0) {
    console.warn('❌ No data to download')
    alert('No hay datos para exportar')
    return
  }

  try {
    console.log('📊 Excel Export Started')
    console.log('  - Data rows:', data.length)
    console.log('  - Filename:', filename)
    console.log('  - First row keys:', Object.keys(data[0]))

    // Debug XLSX object structure
    console.log('📦 XLSX Library Check:')
    console.log('  - typeof XLSX:', typeof XLSX)
    console.log('  - XLSX keys:', Object.keys(XLSX))

    // Handle different import structures (Vite/Rollup compatibility)
    const xlsxUtils = XLSX.utils || (XLSX.default && XLSX.default.utils)
    const xlsxWriteFile = XLSX.writeFile || (XLSX.default && XLSX.default.writeFile)

    console.log('  - xlsxUtils found:', !!xlsxUtils)
    console.log('  - xlsxWriteFile found:', !!xlsxWriteFile)

    if (!xlsxUtils || !xlsxWriteFile) {
      console.error('❌ XLSX library not correctly loaded')
      console.error('XLSX object:', XLSX)
      alert('Error: La librería de Excel no se cargó correctamente.\n\nPor favor:\n1. Abre la consola del navegador (F12)\n2. Copia los mensajes de error\n3. Recarga la página (Ctrl+F5)')
      return
    }

    console.log('✅ XLSX library loaded successfully')

    // Create a new workbook
    console.log('📝 Creating workbook...')
    const wb = xlsxUtils.book_new()
    console.log('  ✓ Workbook created')

    // Convert data to worksheet
    console.log('📄 Converting data to worksheet...')
    const ws = xlsxUtils.json_to_sheet(data)
    console.log('  ✓ Worksheet created')

    // Add worksheet to workbook
    console.log('📋 Adding worksheet to workbook...')
    xlsxUtils.book_append_sheet(wb, ws, 'Datos')
    console.log('  ✓ Worksheet added')

    // Generate Excel file and trigger download
    console.log('💾 Triggering download...')
    xlsxWriteFile(wb, filename)
    console.log('✅ DOWNLOAD TRIGGERED!')
    console.log('👉 Check your Downloads folder for:', filename)

  } catch (error) {
    console.error('❌ Export failed with error:')
    console.error('  - Message:', error.message)
    console.error('  - Stack:', error.stack)
    alert('Error al exportar a Excel:\n' + error.message + '\n\nRevisa la consola del navegador (F12) para más detalles.')
  }
}

function App() {
  const [data, setData] = useState(null)
  const [activeTab, setActiveTab] = useState('dashboard')
  const [loading, setLoading] = useState(true)
  const [minStockAge, setMinStockAge] = useState(365)
  const [topSellersLimit, setTopSellersLimit] = useState(10)

  useEffect(() => {
    fetch('/data.json')
      .then(res => res.json())
      .then(json => {
        setData(json)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error loading data:', err)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner"></div>
      </div>
    )
  }

  if (!data) {
    return <div className="loading">Error cargando datos</div>
  }

  const { kpis, monthlySales, topSellers, categories, publishers, stockProducts, stockControl } = data

  // Filter dead stock and over stock based on the threshold
  const filteredDeadStock = stockControl ? stockControl.deadStock.filter(p => p.stockAge >= minStockAge) : []
  const filteredOverStock = stockControl ? stockControl.overStock.filter(p => p.stockAge >= minStockAge) : []
  // Prepare monthly chart data
  const monthlyChartData = monthlySales.map(m => ({
    name: m.month.charAt(0).toUpperCase() + m.month.slice(1, 3),
    ventas: m.totalQuantity,
    ingresos: m.totalAmount,
    productos: m.uniqueProducts
  }))

  // Calculate YoY trends (mock comparison with average)
  const avgMonthlyQty = kpis.totalSalesQuantity / 12
  const avgMonthlyRevenue = kpis.totalSalesAmount / 12

  // Stock rotation KPI (sales vs stock)
  const stockRotation = kpis.totalStock > 0 ? (kpis.totalSalesQuantity / kpis.totalStock).toFixed(2) : 0

  return (
    <div className="app">
      <header className="header">
        <h1><BookOpen style={{ display: 'inline', marginRight: '10px', verticalAlign: 'middle' }} size={40} /> Panel de Análisis Wilborada</h1>
        <p>Gestión de Librería &bull; Año 2025</p>
      </header>

      <div className="tabs">
        <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          <TrendingUp size={18} /> Dashboard
        </button>
        <button className={`tab-btn ${activeTab === 'sales' ? 'active' : ''}`} onClick={() => setActiveTab('sales')}>
          <DollarSign size={18} /> Análisis de Ventas
        </button>
        <button className={`tab-btn ${activeTab === 'stock' ? 'active' : ''}`} onClick={() => setActiveTab('stock')}>
          <Package size={18} /> Análisis de Stock
        </button>
        <button className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`} onClick={() => setActiveTab('reports')}>
          <FileText size={18} /> Reportes
        </button>
      </div>

      {activeTab === 'dashboard' && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Ventas Totales (Unidades)</div>
              <div className="kpi-value accent">{formatNumber(kpis.totalSalesQuantity)}</div>
            </div>
            <div className="kpi-card success">
              <div className="kpi-label">Ingresos Totales</div>
              <div className="kpi-value">{formatCurrency(kpis.totalSalesAmount)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Unidades en Stock</div>
              <div className="kpi-value">{formatNumber(kpis.totalStock)}</div>
            </div>
            <div className="kpi-card warning">
              <div className="kpi-label">Valor del Inventario</div>
              <div className="kpi-value">{formatCurrency(kpis.totalStockValue)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Productos en Catálogo</div>
              <div className="kpi-value accent">{formatNumber(kpis.uniqueProductsInStock)}</div>
            </div>
            <div className="kpi-card success">
              <div className="kpi-label">Ingreso Promedio Mensual</div>
              <div className="kpi-value">{formatCurrency(kpis.averageMonthlyRevenue)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Ticket Promedio</div>
              <div className="kpi-value">{formatCurrency(kpis.totalSalesAmount / kpis.totalSalesQuantity)}</div>
            </div>
            <div className="kpi-card warning">
              <div className="kpi-label">Rotación de Stock</div>
              <div className="kpi-value">{stockRotation}x</div>
            </div>
          </div>

          <div className="charts-section">
            <div className="chart-card chart-full">
              <h3><TrendingUp className="icon" /> Tendencia de Ventas Mensuales</h3>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={monthlyChartData}>
                  <defs>
                    <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b4513" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8b4513" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#556b2f" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#556b2f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fill: '#a0a0a0' }} />
                  <YAxis yAxisId="left" tick={{ fill: '#a0a0a0' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fill: '#a0a0a0' }} tickFormatter={(v) => `$${(v / 1000000).toFixed(0)}M`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    formatter={(value, name) => [name === 'ingresos' ? formatCurrency(value) : formatNumber(value), name === 'ventas' ? 'Unidades' : 'Ingresos']}
                  />
                  <Legend />
                  <Area yAxisId="left" type="monotone" dataKey="ventas" stroke="#8b4513" fill="url(#colorVentas)" name="Unidades Vendidas" />
                  <Area yAxisId="right" type="monotone" dataKey="ingresos" stroke="#556b2f" fill="url(#colorIngresos)" name="Ingresos ($)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="table-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}><Award className="icon" style={{ verticalAlign: 'middle', marginRight: '8px' }} /> Top {topSellersLimit} Productos Más Vendidos</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem', color: '#a0a0a0' }}>Mostrar:</span>
                <select
                  value={topSellersLimit}
                  onChange={(e) => setTopSellersLimit(Number(e.target.value))}
                  style={{
                    background: '#1a1a2e',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    cursor: 'pointer'
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Título</th>
                  <th>Autor</th>
                  <th>Unidades</th>
                  <th>Ingresos</th>
                </tr>
              </thead>
              <tbody>
                {topSellers.slice(0, topSellersLimit).map((p, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{p.title}</td>
                    <td>{p.author}</td>
                    <td>{formatNumber(p.quantity)}</td>
                    <td>{formatCurrency(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'sales' && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Mejor Mes (Unidades)</div>
              <div className="kpi-value accent">
                {monthlySales.reduce((max, m) => m.totalQuantity > max.totalQuantity ? m : max, monthlySales[0]).month}
              </div>
            </div>
            <div className="kpi-card success">
              <div className="kpi-label">Mejor Mes (Ingresos)</div>
              <div className="kpi-value">
                {monthlySales.reduce((max, m) => m.totalAmount > max.totalAmount ? m : max, monthlySales[0]).month}
              </div>
            </div>
            <div className="kpi-card warning">
              <div className="kpi-label">Peor Mes (Unidades)</div>
              <div className="kpi-value">
                {monthlySales.reduce((min, m) => m.totalQuantity < min.totalQuantity ? m : min, monthlySales[0]).month}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Variación Mensual Promedio</div>
              <div className="kpi-value accent">
                {(() => {
                  const variations = monthlySales.slice(1).map((m, i) =>
                    monthlySales[i].totalQuantity > 0
                      ? ((m.totalQuantity - monthlySales[i].totalQuantity) / monthlySales[i].totalQuantity * 100)
                      : 0
                  )
                  return (variations.reduce((a, b) => a + b, 0) / variations.length).toFixed(1) + '%'
                })()}
              </div>
            </div>
          </div>

          <div className="charts-section">
            <div className="chart-card">
              <h3><BarChart3 className="icon" /> Ventas por Mes (Unidades)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fill: '#a0a0a0' }} />
                  <YAxis tick={{ fill: '#a0a0a0' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    formatter={(value) => [formatNumber(value), 'Unidades']}
                  />
                  <Bar dataKey="ventas" fill="#8b4513" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h3><DollarSign className="icon" /> Ingresos por Mes</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fill: '#a0a0a0' }} />
                  <YAxis tick={{ fill: '#a0a0a0' }} tickFormatter={(v) => `$${(v / 1000000).toFixed(0)}M`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    formatter={(value) => [formatCurrency(value), 'Ingresos']}
                  />
                  <Bar dataKey="ingresos" fill="#556b2f" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="table-section">
            <h3><Calendar className="icon" style={{ verticalAlign: 'middle', marginRight: '8px' }} /> Detalle Mensual</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th>Unidades Vendidas</th>
                  <th>Ingresos</th>
                  <th>Productos Únicos</th>
                  <th>Ticket Promedio</th>
                </tr>
              </thead>
              <tbody>
                {monthlySales.map((m, i) => (
                  <tr key={i}>
                    <td style={{ textTransform: 'capitalize' }}>{m.month}</td>
                    <td>{formatNumber(m.totalQuantity)}</td>
                    <td>{formatCurrency(m.totalAmount)}</td>
                    <td>{formatNumber(m.uniqueProducts)}</td>
                    <td>{formatCurrency(m.totalQuantity > 0 ? m.totalAmount / m.totalQuantity : 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'stock' && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Total Categorías</div>
              <div className="kpi-value accent">{formatNumber(categories.length)}</div>
            </div>
            <div className="kpi-card success">
              <div className="kpi-label">Total Editoriales</div>
              <div className="kpi-value">{formatNumber(publishers.length)}</div>
            </div>
            <div className="kpi-card warning">
              <div className="kpi-label">Cobertura de Stock</div>
              <div className="kpi-value">
                {(kpis.totalStock / (kpis.totalSalesQuantity / 12)).toFixed(1)} meses
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Valor Promedio por Unidad</div>
              <div className="kpi-value accent">{formatCurrency(kpis.totalStockValue / kpis.totalStock)}</div>
            </div>
          </div>

          <div className="charts-section">
            <div className="chart-card">
              <h3><Layers className="icon" /> Stock por Categoría (Top 10)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={categories.slice(0, 10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" tick={{ fill: '#a0a0a0' }} />
                  <YAxis dataKey="name" type="category" width={150} tick={{ fill: '#a0a0a0', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    formatter={(value) => [formatNumber(value), 'Unidades']}
                  />
                  <Bar dataKey="stock" fill="#556b2f" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h3><BookOpen className="icon" /> Stock por Editorial (Top 10)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={publishers.slice(0, 8)}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="stock"
                    nameKey="name"
                    label={({ name, percent }) => `${name.substring(0, 12)}${name.length > 12 ? '...' : ''} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {publishers.slice(0, 8).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    formatter={(value) => [formatNumber(value), 'Unidades en Stock']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="table-section">
            <h3><Archive className="icon" style={{ verticalAlign: 'middle', marginRight: '8px' }} /> Detalle por Categoría</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Categoría</th>
                  <th>Títulos</th>
                  <th>Unidades en Stock</th>
                  <th>Valor del Stock</th>
                </tr>
              </thead>
              <tbody>
                {categories.slice(0, 15).map((c, i) => (
                  <tr key={i}>
                    <td>{c.name}</td>
                    <td>{formatNumber(c.count)}</td>
                    <td>{formatNumber(c.stock)}</td>
                    <td>{formatCurrency(c.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'reports' && (
        <div className="reports-section">
          <h3><Download className="icon" style={{ verticalAlign: 'middle', marginRight: '10px' }} /> Descargar Reportes</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Descarga los datos en formato Excel (.xlsx) para análisis externo. Los archivos están en un formato universal compatible con Excel, LibreOffice y Google Sheets.
          </p>

          <div className="stock-filter-section" style={{ background: '#1a1a2e', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem', border: '1px solid rgba(255,255,255,0.05)' }}>
            <h3 style={{ marginTop: 0 }}><Settings className="icon" style={{ verticalAlign: 'middle', marginRight: '8px' }} /> Configuración de Reportes</h3>
            <div className="filter-control">
              <label htmlFor="deadStockDays" style={{ display: 'block', marginBottom: '0.5rem', color: '#a0a0a0' }}>
                Días Mínimos en Inventario (Stock Muerto y Sobre-Stock): <strong style={{ color: '#fff' }}>{minStockAge} días</strong>
              </label>
              <input
                type="range"
                id="deadStockDays"
                min="30"
                max="1095"
                step="30"
                value={minStockAge}
                onChange={(e) => setMinStockAge(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#ef4444' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#666', marginTop: '0.25rem' }}>
                <span>30 días</span>
                <span>1 año (365)</span>
                <span>2 años (730)</span>
                <span>3 años+</span>
              </div>
            </div>
          </div>

          <div className="reports-grid">
            <div className="report-card" onClick={() => downloadExcel(
              monthlySales.map(m => ({
                Mes: m.month,
                'Unidades Vendidas': m.totalQuantity,
                'Ingresos (COP)': m.totalAmount,
                'Productos Únicos': m.uniqueProducts,
                'Ticket Promedio': m.totalQuantity > 0 ? Math.round(m.totalAmount / m.totalQuantity) : 0
              })),
              'reporte_ventas_mensuales.xlsx'
            )}>
              <h4><BarChart3 size={18} /> Ventas Mensuales</h4>
              <p>Resumen de ventas e ingresos por mes</p>
            </div>

            <div className="report-card" onClick={() => downloadExcel(
              topSellers.map((p, i) => ({
                Ranking: i + 1,
                ISBN: p.isbn,
                Título: p.title,
                Autor: p.author,
                'Unidades Vendidas': p.quantity,
                'Ingresos (COP)': p.total
              })),
              'reporte_top_productos.xlsx'
            )}>
              <h4><Award size={18} /> Top Productos</h4>
              <p>Los 20 productos más vendidos del año</p>
            </div>

            <div className="report-card" onClick={() => downloadExcel(
              categories.map(c => ({
                Categoría: c.name,
                'Número de Títulos': c.count,
                'Unidades en Stock': c.stock,
                'Valor del Stock (COP)': c.value
              })),
              'reporte_categorias.xlsx'
            )}>
              <h4><Layers size={18} /> Stock por Categoría</h4>
              <p>Distribución del inventario por categoría</p>
            </div>

            <div className="report-card" onClick={() => downloadExcel(
              publishers.map(p => ({
                Editorial: p.name,
                'Número de Títulos': p.count,
                'Unidades en Stock': p.stock,
                'Valor del Stock (COP)': p.value
              })),
              'reporte_editoriales.xlsx'
            )}>
              <h4><BookOpen size={18} /> Stock por Editorial</h4>
              <p>Distribución del inventario por editorial</p>
            </div>

            <div className="report-card" onClick={() => downloadExcel(
              stockProducts.with(0, {}).map(p => ({
                ISBN: p.isbn,
                Título: p.title,
                Autor: p.author,
                Editorial: p.publisher,
                Categoría: p.category,
                'Precio (COP)': p.price,
                'Stock Actual': p.stock
              })).slice(1),
              'reporte_inventario_completo.xlsx'
            )}>
              <h4><Archive size={18} /> Inventario Completo</h4>
              <p>Listado detallado de todos los productos en stock</p>
            </div>

            <div className="report-card" onClick={() => {
              const kpiData = [{
                'Ventas Totales (Unidades)': kpis.totalSalesQuantity,
                'Ingresos Totales (COP)': kpis.totalSalesAmount,
                'Ingreso Promedio Mensual (COP)': Math.round(kpis.averageMonthlyRevenue),
                'Ticket Promedio (COP)': Math.round(kpis.totalSalesAmount / kpis.totalSalesQuantity),
                'Unidades en Stock': kpis.totalStock,
                'Valor del Inventario (COP)': kpis.totalStockValue,
                'Productos en Catálogo': kpis.uniqueProductsInStock,
                'Rotación de Stock': stockRotation
              }]
              downloadExcel(kpiData, 'reporte_kpis.xlsx')
            }}>
              <h4><TrendingUp size={18} /> Resumen KPIs</h4>
              <p>Indicadores clave de rendimiento</p>
            </div>

            {/* Stock Control Reports */}
            <div className="report-card" onClick={() => downloadExcel(
              filteredOverStock.map(p => ({
                ISBN: p.isbn,
                Título: p.title,
                Autor: p.author,
                Categoría: p.category,
                Editorial: p.publisher,
                'Stock Actual': p.stock,
                'Precio (COP)': p.price,
                'Valor del Stock (COP)': p.stockValue,
                'Ventas Anuales': p.annualSales,
                'Ventas Mensuales Promedio': p.monthlySalesRate,
                'Meses de Inventario': p.monthsOfInventory,
                'Días de Inventario': p.daysOfInventory
              })),
              'reporte_sobre_stock.xlsx'
            )}>
              <h4><AlertTriangle size={18} color="var(--status-warning)" /> Sobre-Stock</h4>
              <p>{filteredOverStock.length} productos ({'>'}{minStockAge} días)</p>
            </div>

            <div className="report-card" onClick={() => downloadExcel(
              filteredDeadStock.map(p => ({
                ISBN: p.isbn,
                Título: p.title,
                Autor: p.author,
                Categoría: p.category,
                Editorial: p.publisher,
                'Stock Actual': p.stock,
                'Precio (COP)': p.price,
                'Valor del Stock (COP)': p.stockValue,
                'Ventas Anuales': p.annualSales,
                'Meses de Inventario': p.monthsOfInventory,
                'Días de Inventario': p.daysOfInventory
              })),
              'reporte_stock_muerto.xlsx'
            )}>
              <h4><XCircle size={18} color="var(--status-danger)" /> Stock Muerto</h4>
              <p>{filteredDeadStock.length} productos sin ventas ({'>'}{minStockAge} días)</p>
            </div>

            <div className="report-card" onClick={() => downloadExcel(
              stockControl.underStock.map(p => ({
                ISBN: p.isbn,
                Título: p.title,
                Autor: p.author,
                Categoría: p.category,
                Editorial: p.publisher,
                'Stock Actual': p.stock,
                'Precio (COP)': p.price,
                'Valor del Stock (COP)': p.stockValue,
                'Ventas Anuales': p.annualSales,
                'Ventas Mensuales Promedio': p.monthlySalesRate,
                'Meses de Inventario': p.monthsOfInventory,
                'Días de Inventario': p.daysOfInventory
              })),
              'reporte_bajo_stock.xlsx'
            )}>
              <h4>🔴 Bajo Stock</h4>
              <p>{stockControl.underStockCount} productos con menos de 2 meses de inventario</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App

