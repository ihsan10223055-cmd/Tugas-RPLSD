import { useEffect, useState } from 'react'
import { supabase, berbayar } from './supabase'

export default function Transaksi({ petugas, onUbah }) {
  const [kendaraan, setKendaraan] = useState([])
  const [slots, setSlots] = useState([])
  const [transaksi, setTransaksi] = useState([])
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
    setKendaraan(k.data); setSlots(s.data); setTransaksi(t.data)
  }

  useEffect(() => { muat() }, [])

  async function masuk(e) {
    e.preventDefault()
    const form = e.target
    const f = new FormData(form)
    const { error } = await supabase.from('transaksi_parkir').insert({
      plat_nomor: f.get('plat').trim().toUpperCase(),
      slot_id: f.get('slot'),
    })
    if (error?.code === '23505') setPesan('Ditolak: kendaraan masih parkir atau slot terisi')
    else if (error?.code === '23503') setPesan('Ditolak: plat belum terdaftar')
    else if (error) setPesan(error.message)
    else { setPesan('Kendaraan masuk'); form.reset() }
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

  const waktu = w => new Date(w).toLocaleString('id-ID')
  const parkir = transaksi.filter(t => !t.waktu_keluar)
  const selesai = transaksi.filter(t => t.waktu_keluar)

  return (
    <>
      {petugas && (
        <section>
          <h3>Kendaraan Masuk</h3>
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
        </section>
      )}
      <section>
        <h3>Sedang Parkir ({parkir.length})</h3>
        <p>{pesan}</p>
        {parkir.length === 0 && <p>Tidak ada kendaraan yang parkir.</p>}
        {parkir.map(t => (
          <div key={t.id}>
            <p>
              <b>{t.plat_nomor}</b> · Slot {t.slot_parkir.nomor_slot} · masuk {waktu(t.waktu_masuk)}{' '}
              {petugas && <button onClick={() => keluar(t.id)}>Keluar</button>}
            </p>
          </div>
        ))}
      </section>
      <section>
        <h3>Riwayat</h3>
        {selesai.length === 0 && <p>Belum ada riwayat.</p>}
        {selesai.map(t => (
          <div key={t.id}>
            <p>
              <b>{t.plat_nomor}</b> · Slot {t.slot_parkir.nomor_slot}<br />
              {waktu(t.waktu_masuk)} → {waktu(t.waktu_keluar)}
              {berbayar && t.biaya != null && ` · Rp${t.biaya.toLocaleString('id-ID')}`}
            </p>
          </div>
        ))}
      </section>
    </>
  )
}