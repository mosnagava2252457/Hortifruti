import { useState, useMemo } from 'react'
import productsData from '../products.json'

function formatBR(value){
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export default function Home(){
  const [quantities, setQuantities] = useState(() => (
    Object.fromEntries(productsData.map(p => [p.id, 0]))
  ))
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  const totals = useMemo(()=>{
    return productsData.map(p => ({
      ...p,
      qty: Number(quantities[p.id] || 0),
      lineTotal: Number((Number(quantities[p.id] || 0) * p.price).toFixed(2))
    }))
  }, [quantities])

  const grandTotal = totals.reduce((s,i)=>s + i.lineTotal, 0)

  function handleQtyChange(id, value){
    const qty = Math.max(0, Math.floor(Number(value) || 0))
    setQuantities(prev => ({ ...prev, [id]: qty }))
  }

  async function submitOrder(){
    const items = totals.filter(t => t.qty > 0)
    if(items.length === 0){
      setMessage('Escolha ao menos um item e quantidade.')
      return
    }
    setSending(true)
    setMessage('')
    try{
      const res = await fetch('/api/saveOrder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, total: grandTotal })
      })
      const data = await res.json()
      if(res.ok){
        setMessage('Pedido enviado com sucesso!')
        setQuantities(Object.fromEntries(productsData.map(p => [p.id, 0])))
      } else {
        setMessage(data?.error || 'Erro ao enviar pedido')
      }
    }catch(err){
      setMessage('Erro de conexão: ' + String(err))
    }finally{setSending(false)}
  }

  return (
    <div style={{ maxWidth: 820, margin: '32px auto', padding: 16, fontFamily: 'Arial, sans-serif' }}>
      <h1>Hortifruti - Fazer Pedido</h1>
      <p>Edite os preços em <strong>products.json</strong> antes de enviar para produção. Para integração com Supabase veja o README.</p>

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
            <th>Produto</th>
            <th>Preço</th>
            <th>Quantidade (un)</th>
            <th>Valor</th>
          </tr>
        </thead>
        <tbody>
          {totals.map(p=> (
            <tr key={p.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
              <td style={{ padding: '8px 4px' }}>{p.name}</td>
              <td style={{ padding: '8px 4px' }}>{formatBR(p.price)}</td>
              <td style={{ padding: '8px 4px', width: 140 }}>
                <input type="number" min="0" value={p.qty} onChange={e=>handleQtyChange(p.id, e.target.value)} style={{ width: '80px' }} />
              </td>
              <td style={{ padding: '8px 4px' }}>{formatBR(p.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={3} style={{ textAlign: 'right', paddingTop: 12 }}><strong>Total:</strong></td>
            <td style={{ paddingTop: 12 }}><strong>{formatBR(grandTotal)}</strong></td>
          </tr>
        </tfoot>
      </table>

      <div style={{ marginTop: 16 }}>
        <button onClick={submitOrder} disabled={sending} style={{ padding: '8px 14px', fontSize: 16 }}>
          {sending ? 'Enviando...' : 'Enviar Pedido'}
        </button>
      </div>

      {message && <p style={{ marginTop: 12 }}>{message}</p>}

      <hr style={{ margin: '24px 0' }} />
      <p>Deploy: envie este repositório para GitHub e faça deploy no Vercel. Se desejar salvar pedidos no Supabase, configure as variáveis de ambiente descritas no README.</p>
    </div>
  )
}
