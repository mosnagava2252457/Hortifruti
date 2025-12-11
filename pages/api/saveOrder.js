import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res){
  if(req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { items, total } = req.body || {}
  if(!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'Pedido vazio' })

  const SUPABASE_URL = process.env.SUPABASE_URL || ''
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || ''

  // If Supabase configured, insert into 'orders' table. You must create tables in Supabase: 'orders' and 'order_items' (see README).
  if(SUPABASE_URL && SUPABASE_SERVICE_KEY){
    try{
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

      // Insert order
      const { data: orderData, error: orderError } = await supabase.from('orders').insert([{ total }]).select().single()
      if(orderError) throw new Error(orderError.message || JSON.stringify(orderError))

      const order_id = orderData?.id
      const itemsToInsert = items.map(i => ({ order_id, product_id: i.id, product_name: i.name, qty: i.qty, price: i.price ?? (i.qty ? Number((i.lineTotal / i.qty).toFixed(2)) : 0), line_total: i.lineTotal }))
      const { error: itemsError } = await supabase.from('order_items').insert(itemsToInsert)
      if(itemsError) throw new Error(itemsError.message || JSON.stringify(itemsError))

      return res.status(200).json({ ok: true, order: orderData })
    }catch(err){
      const msg = err?.message || (typeof err === 'object' ? JSON.stringify(err) : String(err))
      console.error('Supabase error:', err)
      return res.status(500).json({ error: 'Erro salvando no Supabase: ' + msg })
    }
  }

  // If no Supabase configured, just log and return success
  console.log('Pedido recebido (local):', { items, total })
  return res.status(200).json({ ok: true, local: true })
}
