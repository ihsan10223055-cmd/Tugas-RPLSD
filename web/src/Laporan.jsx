import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Laporan() {
  const [tarif, setTarif] = useState([])
  const [hasil, setHasil] = useState('')
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data, error } = await supabase.from('tarif').select('*').order('jenis_kendaraan')
    if (error) return setPesan(error.message)
    setTarif(data)
  }

  useEffect(() => { muat() }, [])

  async function simpan(e, jenis_kendaraan) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    const { error } = await supabase.from('tarif').upsert({ jenis_kendaraan, ...isi })
    setPesan(error ? error.message : `Tarif ${jenis_kendaraan} tersimpan`)
    muat()
  }

  async function lihat(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    const dari = new Date(f.get('dari') + 'T00:00:00')
    const sampai = new Date(f.get('sampai') + 'T23:59:59.999')
    if (dari > sampai) return setHasil('Rentang tanggal tidak valid')
    const { data, error } = await supabase.from('transaksi_parkir').select('biaya')
      .gte('waktu_keluar', dari.toISOString())
      .lte('waktu_keluar', sampai.toISOString())
    if (error) return setHasil(error.message)
    const total = data.reduce((jumlah, t) => jumlah + (t.biaya || 0), 0)
    setHasil(`${data.length} transaksi, total Rp${total.toLocaleString('id-ID')}`)
  }

  return (
    <section>
      <h3>Tarif</h3>
      {tarif.map(t => (
        <form key={t.jenis_kendaraan} onSubmit={e => simpan(e, t.jenis_kendaraan)}>
          <b>{t.jenis_kendaraan}</b>{' '}
          Per jam <input name="tarif_per_jam" type="number" min="0" defaultValue={t.tarif_per_jam} required />
          {' '}Maks harian <input name="tarif_maks_harian" type="number" min="0" defaultValue={t.tarif_maks_harian} required />
          <button>Simpan</button>
        </form>
      ))}
      <p>{pesan}</p>
      <h3>Laporan Pendapatan</h3>
      <form onSubmit={lihat}>
        Dari <input name="dari" type="date" required />
        {' '}Sampai <input name="sampai" type="date" required />
        <button>Lihat</button>
      </form>
      <p>{hasil}</p>
    </section>
  )
}