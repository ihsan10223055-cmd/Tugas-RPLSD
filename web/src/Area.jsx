import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function Area({ admin }) {
  const [areas, setAreas] = useState([])
  const [pesan, setPesan] = useState('')

  async function muat() {
    const { data, error } = await supabase
      .from('area_parkir')
      .select('kode_area, nama, kapasitas, slot_parkir(id, nomor_slot, status)')
      .order('kode_area')
    if (error) return setPesan(error.message)
    setAreas(data)
  }

  useEffect(() => { muat() }, [])

  async function jalankan(query) {
    const { error } = await query
    setPesan(error ? error.message : '')
    muat()
  }

  function tambah(e, tabel, tetap = {}) {
    e.preventDefault()
    const isi = Object.fromEntries(new FormData(e.target))
    jalankan(supabase.from(tabel).insert({ ...tetap, ...isi }))
    e.target.reset()
  }

  return (
    <section>
      <h3>Area dan Slot Parkir</h3>
      {admin && (
        <form onSubmit={e => tambah(e, 'area_parkir')}>
          <input name="kode_area" placeholder="Kode (A)" required />
          <input name="nama" placeholder="Nama area" required />
          <input name="kapasitas" type="number" min="1" placeholder="Kapasitas" required />
          <button>Tambah area</button>
        </form>
      )}
      <p>{pesan}</p>
      {areas.map(a => (
        <div key={a.kode_area}>
          <h4>{a.kode_area} - {a.nama}</h4>
          <p>
            Kosong: {a.slot_parkir.filter(s => s.status === 'kosong').length},
            Terisi: {a.slot_parkir.filter(s => s.status === 'terisi').length},
            Kapasitas: {a.kapasitas}
          </p>
          <p>{a.slot_parkir.map(s => `${s.nomor_slot} (${s.status})`).join(', ')}</p>
          {admin && (
            <form onSubmit={e => tambah(e, 'slot_parkir', { kode_area: a.kode_area })}>
              <input name="nomor_slot" placeholder="Nomor slot (A-01)" required />
              <button>Tambah slot</button>
            </form>
          )}
        </div>
      ))}
    </section>
  )
}