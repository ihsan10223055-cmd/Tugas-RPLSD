import { useEffect, useState } from 'react'
import { supabase, berbayar } from './supabase'

export default function Transaksi({ petugas, onUbah }) {
  const [kendaraan, setKendaraan] = useState([])
  const [slots, setSlots] = useState([])
  const [riwayat, setRiwayat] = useState([])
  const [pesan, setPesan] = useState('')

  async function muat() {
    const [k, s, t] = await Promise.all([
      supabase.from('kendaraan').select('plat_nomor'),
      supabase.from('slot_parkir').select('*').eq('status', 'kosong').order('nomor_slot'),
      supabase.from('transaksi_parkir')
        .select('*, slot_parkir(nomor_slot)').order('waktu_masuk', { ascending: false }),
    ])
    const error = k.error || s.error || t.error
    if (error) return setPesan(error.message)
    setKendaraan(k.data); setSlots(s.data); setRiwayat(t.data)
  }

  useEffect(() => { muat() }, [])

  async function masuk(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const { error } = await supabase.from('transaksi_parkir').insert({
      plat_nomor: f.get('plat').trim().toUpperCase(),
      slot_id: f.get('slot'),
    })
    if (error?.code === '23505') setPesan('Ditolak: kendaraan masih parkir atau slot terisi')
    else if (error?.code === '23503') setPesan('Ditolak: plat belum terdaftar')
    else if (error) setPesan(error.message)
    else { setPesan('Kendaraan masuk'); e.target.reset() }
    muat(); onUbah()
  }

  async function keluar(id) {
    const { data, error } = await supabase.from('transaksi_parkir')
      .update({ waktu_keluar: new Date().toISOString() })
      .eq('id', id).select().single()
    if (error) setPesan(error.message)
    else setPesan(berbayar ? `Kendaraan keluar. Biaya: Rp${data.biaya?.toLocaleString('id-ID')}` : 'Kendaraan keluar')
    muat(); onUbah()
  }

  const waktu = w => w ? new Date(w).toLocaleString('id-ID') : '-'

  return (
    <section>
      <h3>Kendaraan Masuk dan Keluar</h3>
      {petugas && (
        <form onSubmit={masuk}>
          <input name="plat" list="plat" placeholder="Plat nomor" required />
          <datalist id="plat">
            {kendaraan.map(k => <option key={k.plat_nomor} value={k.plat_nomor} />)}
          </datalist>
          <select name="slot" required>
            <option value="">Pilih slot</option>
            {slots.map(s => <option key={s.id} value={s.id}>{s.nomor_slot}</option>)}
          </select>
          <button>Catat masuk</button>
        </form>
      )}
      <p>{pesan}</p>
      <h4>Riwayat</h4>
      {riwayat.map(r => (
        <p key={r.id}>
          {r.plat_nomor} | {r.slot_parkir.nomor_slot} | masuk {waktu(r.waktu_masuk)} | keluar {waktu(r.waktu_keluar)}
          {berbayar && r.biaya != null && ` | Rp${r.biaya.toLocaleString('id-ID')}`}{' '}
          {petugas && !r.waktu_keluar && <button onClick={() => keluar(r.id)}>Keluar</button>}
        </p>
      ))}
    </section>
  )
}